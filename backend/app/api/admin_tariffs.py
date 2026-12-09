"""
Admin Tariff Governance API.
Manage versioned CEB/LECO/NWSDB tariff schedules and verification audit trails.
"""

import json
from datetime import date
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.db.models import TariffVersion, User
from app.db.session import get_db
from app.tariff_engine.engine import TariffEngine

router = APIRouter(prefix="/admin/tariffs", tags=["admin-tariffs"])

_tariff_engine = TariffEngine()


class TariffBlockSchema(BaseModel):
    from_unit: int = Field(..., ge=0)
    to_unit: Optional[int] = None
    rate_lkr: float = Field(..., ge=0)
    fixed_charge_lkr: float = Field(default=0.0, ge=0)


class TariffCreateRequest(BaseModel):
    id: str = Field(..., min_length=3, max_length=100)
    utility: str = Field(..., pattern="^(electricity|water)$")
    provider: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=3, max_length=255)
    effective_from: date
    effective_to: Optional[date] = None
    verification_source: Optional[str] = None
    blocks: List[TariffBlockSchema] = Field(..., min_length=1)


class TariffVerifyRequest(BaseModel):
    verified: bool
    verification_source: str = Field(..., min_length=3, max_length=500)


@router.get("")
def list_tariff_versions(db: Session = Depends(get_db)):
    db_versions = db.query(TariffVersion).order_by(TariffVersion.effective_from.desc()).all()
    return {
        "db_versions": [
            {
                "id": t.id,
                "utility": t.utility,
                "provider": t.provider,
                "name": t.name,
                "effective_from": t.effective_from.isoformat(),
                "effective_to": t.effective_to.isoformat() if t.effective_to else None,
                "verified": t.verified,
                "verification_source": t.verification_source,
            }
            for t in db_versions
        ],
        "loaded_file_schedules": [
            {
                "id": s.get("tariff_id") or s.get("id"),
                "utility": s.get("utility"),
                "provider": s.get("provider"),
                "name": s.get("name"),
                "verified": s.get("verified", False),
            }
            for s in _tariff_engine._schedules
        ],
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_tariff_version(
    req: TariffCreateRequest,
    _admin: User = Depends(require_roles("b2b_admin", "system_admin")),
    db: Session = Depends(get_db),
):
    existing = db.query(TariffVersion).filter_by(id=req.id).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Tariff version '{req.id}' already exists.")

    schedule_payload: Dict[str, Any] = {
        "tariff_id": req.id,
        "utility": req.utility,
        "provider": req.provider,
        "name": req.name,
        "effective_from": req.effective_from.isoformat(),
        "effective_to": req.effective_to.isoformat() if req.effective_to else None,
        "verified": False,
        "blocks": [b.model_dump() for b in req.blocks],
    }

    record = TariffVersion(
        id=req.id,
        utility=req.utility,
        provider=req.provider,
        name=req.name,
        effective_from=req.effective_from,
        effective_to=req.effective_to,
        verified=False,
        verification_source=req.verification_source,
        raw_schedule_json=json.dumps(schedule_payload),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {
        "id": record.id,
        "utility": record.utility,
        "provider": record.provider,
        "verified": record.verified,
        "effective_from": record.effective_from.isoformat(),
    }


@router.patch("/{tariff_id}/verify")
def verify_tariff_version(
    tariff_id: str,
    req: TariffVerifyRequest,
    _admin: User = Depends(require_roles("b2b_admin", "system_admin")),
    db: Session = Depends(get_db),
):
    record = db.query(TariffVersion).filter_by(id=tariff_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Tariff version not found.")

    record.verified = req.verified
    record.verification_source = req.verification_source
    db.commit()
    db.refresh(record)
    return {
        "id": record.id,
        "verified": record.verified,
        "verification_source": record.verification_source,
    }
