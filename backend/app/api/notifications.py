"""
Notification Preferences, Dispatch & WhatsApp/Telegram Webhook API.
"""

import uuid
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db.models import Household, NotificationLog, NotificationPreference
from app.db.session import get_db
from app.services.notifications import dispatch_household_alert, handle_bot_command

router = APIRouter(prefix="/notifications", tags=["notifications"])


class NotificationPreferenceRequest(BaseModel):
    household_id: str
    channel: str = Field(..., pattern="^(whatsapp|telegram)$")
    recipient_address: str = Field(..., min_length=3, max_length=100)
    enabled_alerts: str = "ANTI_SLAB_WARNING,ANOMALY,BUDGET"


class DispatchAlertRequest(BaseModel):
    household_id: str
    alert_type: str = "ANTI_SLAB_WARNING"
    message: str = Field(..., min_length=3)


class TelegramWebhookPayload(BaseModel):
    chat_id: str
    text: str


class WhatsAppWebhookPayload(BaseModel):
    from_number: str
    text: str


@router.post("/preferences", status_code=status.HTTP_201_CREATED)
def upsert_notification_preference(
    req: NotificationPreferenceRequest,
    db: Session = Depends(get_db),
):
    hh = db.query(Household).filter_by(id=req.household_id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found.")

    existing = (
        db.query(NotificationPreference)
        .filter_by(household_id=req.household_id, channel=req.channel)
        .first()
    )
    if existing:
        existing.recipient_address = req.recipient_address.strip()
        existing.enabled_alerts = req.enabled_alerts
        existing.is_active = True
        db.commit()
        db.refresh(existing)
        pref = existing
    else:
        pref = NotificationPreference(
            id=str(uuid.uuid4()),
            household_id=req.household_id,
            channel=req.channel,
            recipient_address=req.recipient_address.strip(),
            enabled_alerts=req.enabled_alerts,
            is_active=True,
        )
        db.add(pref)
        db.commit()
        db.refresh(pref)

    return {
        "id": pref.id,
        "household_id": pref.household_id,
        "channel": pref.channel,
        "recipient_address": pref.recipient_address,
        "enabled_alerts": pref.enabled_alerts,
        "is_active": pref.is_active,
    }


@router.get("/preferences/{household_id}")
def get_notification_preferences(household_id: str, db: Session = Depends(get_db)):
    prefs = db.query(NotificationPreference).filter_by(household_id=household_id).all()
    logs = (
        db.query(NotificationLog)
        .filter_by(household_id=household_id)
        .order_by(NotificationLog.created_at.desc())
        .limit(20)
        .all()
    )
    return {
        "household_id": household_id,
        "preferences": [
            {
                "id": p.id,
                "channel": p.channel,
                "recipient_address": p.recipient_address,
                "enabled_alerts": p.enabled_alerts,
                "is_active": p.is_active,
            }
            for p in prefs
        ],
        "recent_logs": [
            {
                "id": l.id,
                "channel": l.channel,
                "alert_type": l.alert_type,
                "delivery_status": l.delivery_status,
                "message": l.message,
                "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ],
    }


@router.post("/dispatch")
def dispatch_alert(req: DispatchAlertRequest, db: Session = Depends(get_db)):
    results = dispatch_household_alert(
        db=db,
        household_id=req.household_id,
        alert_type=req.alert_type,
        message=req.message,
    )
    return {
        "household_id": req.household_id,
        "dispatched_count": len(results),
        "deliveries": results,
    }


@router.post("/webhooks/telegram")
def telegram_webhook(payload: TelegramWebhookPayload, db: Session = Depends(get_db)):
    reply = handle_bot_command(
        db=db,
        channel="telegram",
        sender_address=payload.chat_id,
        text=payload.text,
    )
    return {"status": "ok", "reply": reply}


@router.post("/webhooks/whatsapp")
def whatsapp_webhook(payload: WhatsAppWebhookPayload, db: Session = Depends(get_db)):
    reply = handle_bot_command(
        db=db,
        channel="whatsapp",
        sender_address=payload.from_number,
        text=payload.text,
    )
    return {"status": "ok", "reply": reply}
