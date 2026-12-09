"""
Notification Dispatcher & Conversational Bot Handler for WhatsApp and Telegram.
"""

import os
import uuid
from datetime import date
from typing import Dict, List, Optional

import requests
from sqlalchemy.orm import Session

from app.db.models import Household, MeterReading, NotificationLog, NotificationPreference
from app.tariff_engine.engine import TariffEngine, TariffNotFoundError

_tariff_engine = TariffEngine()


def send_channel_message(channel: str, recipient_address: str, message: str) -> str:
    """
    Dispatch a message via Telegram Bot API or WhatsApp Cloud API.
    Returns delivery status ('sent', 'queued_dry_run', or 'failed').
    """
    if channel == "telegram":
        token = os.getenv("TELEGRAM_BOT_TOKEN")
        if not token:
            return "queued_dry_run"
        try:
            resp = requests.post(
                f"https://api.telegram.org/bot{token}/sendMessage",
                json={"chat_id": recipient_address, "text": message},
                timeout=5,
            )
            return "sent" if resp.ok else "failed"
        except Exception:
            return "failed"

    if channel == "whatsapp":
        token = os.getenv("WHATSAPP_TOKEN")
        phone_number_id = os.getenv("WHATSAPP_PHONE_NUMBER_ID")
        if not token or not phone_number_id:
            return "queued_dry_run"
        try:
            resp = requests.post(
                f"https://graph.facebook.com/v19.0/{phone_number_id}/messages",
                headers={"Authorization": f"Bearer {token}"},
                json={
                    "messaging_product": "whatsapp",
                    "to": recipient_address,
                    "type": "text",
                    "text": {"body": message},
                },
                timeout=5,
            )
            return "sent" if resp.ok else "failed"
        except Exception:
            return "failed"

    return "queued_dry_run"


def dispatch_household_alert(
    db: Session,
    household_id: str,
    alert_type: str,
    message: str,
) -> List[Dict[str, str]]:
    """Send alert to all active notification channels configured for a household."""
    prefs = (
        db.query(NotificationPreference)
        .filter_by(household_id=household_id, is_active=True)
        .all()
    )
    results: List[Dict[str, str]] = []
    for pref in prefs:
        enabled = {item.strip().upper() for item in (pref.enabled_alerts or "").split(",") if item.strip()}
        if enabled and alert_type.upper() not in enabled:
            continue

        status_str = send_channel_message(pref.channel, pref.recipient_address, message)
        log = NotificationLog(
            id=str(uuid.uuid4()),
            household_id=household_id,
            channel=pref.channel,
            recipient_address=pref.recipient_address,
            alert_type=alert_type,
            message=message,
            delivery_status=status_str,
        )
        db.add(log)
        results.append(
            {
                "channel": pref.channel,
                "recipient": pref.recipient_address,
                "status": status_str,
            }
        )
    db.commit()
    return results


def handle_bot_command(
    db: Session,
    channel: str,
    sender_address: str,
    text: str,
) -> str:
    """Process conversational commands (/status, bill, help) from WhatsApp/Telegram."""
    cleaned = (text or "").strip()
    parts = cleaned.split()
    cmd = parts[0].lower() if parts else ""

    if cmd in {"/start", "/help", "help"}:
        return (
            "TariffIQ Bot Commands:\n"
            "- /status [household_id] : Check current cycle units & estimated bill\n"
            "- bill : Same as /status for your linked household"
        )

    if cmd in {"/status", "status", "bill", "/bill"}:
        household_id: Optional[str] = parts[1] if len(parts) > 1 else None
        if not household_id:
            pref = (
                db.query(NotificationPreference)
                .filter_by(channel=channel, recipient_address=sender_address, is_active=True)
                .first()
            )
            if pref:
                household_id = pref.household_id

        if not household_id:
            return "No household linked to this chat. Send '/status <HOUSEHOLD_ID>' or link in TariffIQ settings."

        hh = db.query(Household).filter_by(id=household_id).first()
        if not hh:
            return f"Household '{household_id}' not found."

        today = date.today()
        cycle_start = today.replace(day=1)
        readings = (
            db.query(MeterReading)
            .filter(
                MeterReading.household_id == hh.id,
                MeterReading.utility_type == "electricity",
                MeterReading.reading_date >= cycle_start,
            )
            .order_by(MeterReading.reading_date.asc())
            .all()
        )
        units = 0.0
        if len(readings) >= 2:
            units = round(max(0.0, readings[-1].cumulative_reading - readings[0].cumulative_reading), 2)

        try:
            breakdown = _tariff_engine.price(
                units=units,
                as_of_date=today,
                utility="electricity",
                provider=hh.electricity_provider,
            )
            bill_str = f"LKR {breakdown.total_bill:.2f}"
        except TariffNotFoundError:
            bill_str = "Unavailable"

        return (
            f"TariffIQ Status ({hh.nickname}):\n"
            f"Cycle Units: {units} kWh\n"
            f"Estimated Bill to Date: {bill_str}\n"
            f"Target Slab Limit: {hh.target_slab_electricity} kWh"
        )

    return "Unknown command. Send /help for available commands."
