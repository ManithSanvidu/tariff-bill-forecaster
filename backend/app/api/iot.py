"""
Smart Meter & IoT Webhook Ingestion API.
Supports device registration with hashed API keys and authenticated automated
meter reading ingestion (bypassing manual OCR confirmation).
"""

import hashlib
import secrets
import uuid
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db.models import Household, IoTDevice, MeterReading
from app.db.session import get_db
from app.services.cleaner import ReadingValidator

router = APIRouter(prefix="/iot", tags=["iot"])

_validator = ReadingValidator()


def hash_device_key(raw_key: str) -> str:
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()


class IoTDeviceRegisterRequest(BaseModel):
    household_id: str
    device_name: str = Field(..., min_length=2, max_length=150)
    provider: str = Field(default="shelly", description="shelly, tuya, esp32, generic")
    utility_type: str = Field(default="electricity")


class IoTReadingWebhookRequest(BaseModel):
    cumulative_reading: float = Field(..., gt=0)
    reading_date: Optional[date] = None
    notes: Optional[str] = None


@router.post("/devices", status_code=status.HTTP_201_CREATED)
def register_iot_device(
    req: IoTDeviceRegisterRequest,
    db: Session = Depends(get_db),
):
    hh = db.query(Household).filter_by(id=req.household_id).first()
    if not hh:
        hh = Household(id=req.household_id, nickname="Primary Residence")
        db.add(hh)
        db.flush()

    raw_key = f"tiq_iot_{secrets.token_urlsafe(24)}"
    device = IoTDevice(
        id=str(uuid.uuid4()),
        household_id=hh.id,
        device_name=req.device_name.strip(),
        provider=req.provider.lower().strip(),
        utility_type=req.utility_type.lower().strip(),
        api_key_hash=hash_device_key(raw_key),
        is_active=True,
    )
    db.add(device)
    db.commit()
    db.refresh(device)

    return {
        "device_id": device.id,
        "household_id": device.household_id,
        "device_name": device.device_name,
        "provider": device.provider,
        "utility_type": device.utility_type,
        "device_api_key": raw_key,
        "note": "Store this API key securely; it will not be shown again.",
    }


@router.get("/devices/{household_id}")
def list_iot_devices(household_id: str, db: Session = Depends(get_db)):
    devices = db.query(IoTDevice).filter_by(household_id=household_id).all()
    return {
        "household_id": household_id,
        "devices": [
            {
                "device_id": d.id,
                "device_name": d.device_name,
                "provider": d.provider,
                "utility_type": d.utility_type,
                "is_active": d.is_active,
                "last_seen_at": d.last_seen_at.isoformat() if d.last_seen_at else None,
            }
            for d in devices
        ],
    }


@router.post("/readings", status_code=status.HTTP_201_CREATED)
def ingest_iot_reading(
    req: IoTReadingWebhookRequest,
    x_device_key: Optional[str] = Header(default=None, alias="X-Device-Key"),
    db: Session = Depends(get_db),
):
    if not x_device_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing X-Device-Key header.",
        )

    device = (
        db.query(IoTDevice)
        .filter_by(api_key_hash=hash_device_key(x_device_key.strip()), is_active=True)
        .first()
    )
    if not device:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or inactive IoT device API key.",
        )

    reading_day = req.reading_date or date.today()
    prev_reading = (
        db.query(MeterReading)
        .filter(
            MeterReading.household_id == device.household_id,
            MeterReading.utility_type == device.utility_type,
        )
        .order_by(MeterReading.reading_date.desc(), MeterReading.created_at.desc())
        .first()
    )

    warning_msg: Optional[str] = None
    if prev_reading is not None:
        _, warnings = _validator.validate_and_clean_sequence(
            [
                {"date": prev_reading.reading_date, "reading": prev_reading.cumulative_reading},
                {"date": reading_day, "reading": req.cumulative_reading},
            ]
        )
        if warnings:
            warning_msg = "; ".join(warnings)

    reading = MeterReading(
        id=str(uuid.uuid4()),
        household_id=device.household_id,
        utility_type=device.utility_type,
        cumulative_reading=req.cumulative_reading,
        reading_date=reading_day,
        input_source="iot_webhook",
        confirmed_by_user=True,
        notes=req.notes or f"Auto-ingested from {device.provider} ({device.device_name})",
    )
    device.last_seen_at = datetime.now(timezone.utc)
    db.add(reading)
    db.commit()
    db.refresh(reading)

    return {
        "status": "ingested",
        "reading_id": reading.id,
        "household_id": device.household_id,
        "utility_type": device.utility_type,
        "cumulative_reading": reading.cumulative_reading,
        "reading_date": reading.reading_date.isoformat(),
        "input_source": reading.input_source,
        "warning": warning_msg,
    }
