"""
B2B Multi-Property & Tenant Sub-Metering Portal API.
Allows landlords and SMEs to manage organizations, properties, sub-meters,
and export deterministic tenant utility statements via TariffEngine.
"""

import csv
import io
import uuid
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.models import Household, MeterReading, Organization, Property, User
from app.db.session import get_db
from app.tariff_engine.engine import TariffEngine, TariffNotFoundError

router = APIRouter(prefix="/b2b", tags=["b2b"])

_tariff_engine = TariffEngine()


class OrganizationCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    plan_tier: str = Field(default="b2b")


class PropertyCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    address: Optional[str] = None
    district: str = "Colombo"


class SubMeterAttachRequest(BaseModel):
    unit_label: str = Field(..., min_length=1, max_length=100)
    electricity_provider: str = "CEB"
    water_provider: str = "NWSDB"
    target_slab_electricity: int = 60
    existing_household_id: Optional[str] = None


def _compute_cycle_consumption(
    db: Session,
    household_id: str,
    utility_type: str,
    start_date: date,
    end_date: date,
) -> float:
    """Compute consumed units in a billing window from cumulative readings."""
    readings = (
        db.query(MeterReading)
        .filter(
            MeterReading.household_id == household_id,
            MeterReading.utility_type == utility_type,
            MeterReading.reading_date >= start_date,
            MeterReading.reading_date <= end_date,
        )
        .order_by(MeterReading.reading_date.asc(), MeterReading.created_at.asc())
        .all()
    )
    if len(readings) < 2:
        return 0.0
    delta = readings[-1].cumulative_reading - readings[0].cumulative_reading
    return round(max(0.0, delta), 2)


def _authorize_org_access(db: Session, org_id: str, user: User) -> Organization:
    org = db.query(Organization).filter_by(id=org_id).first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found.")
    if org.owner_user_id != user.id and user.role != "system_admin":
        raise HTTPException(status_code=403, detail="Not authorized for this organization.")
    return org


@router.get("/organizations")
def list_organizations(
    q: Optional[str] = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Organization).filter_by(owner_user_id=user.id)
    if q and q.strip():
        query = query.filter(Organization.name.ilike(f"%{q.strip()}%"))
    orgs = query.all()
    return {
        "organizations": [
            {"id": o.id, "name": o.name, "plan_tier": o.plan_tier}
            for o in orgs
        ]
    }


@router.post("/organizations", status_code=status.HTTP_201_CREATED)
def create_organization(
    req: OrganizationCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    org = Organization(
        id=str(uuid.uuid4()),
        name=req.name.strip(),
        owner_user_id=user.id,
        plan_tier=req.plan_tier,
    )
    if user.role == "free":
        user.role = "b2b_admin"
    db.add(org)
    db.commit()
    db.refresh(org)
    return {
        "id": org.id,
        "name": org.name,
        "owner_user_id": org.owner_user_id,
        "plan_tier": org.plan_tier,
    }


@router.post("/organizations/{org_id}/properties", status_code=status.HTTP_201_CREATED)
def create_property(
    org_id: str,
    req: PropertyCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _authorize_org_access(db, org_id, user)
    prop = Property(
        id=str(uuid.uuid4()),
        organization_id=org_id,
        name=req.name.strip(),
        address=req.address,
        district=req.district,
    )
    db.add(prop)
    db.commit()
    db.refresh(prop)
    return {
        "id": prop.id,
        "organization_id": prop.organization_id,
        "name": prop.name,
        "address": prop.address,
        "district": prop.district,
    }


@router.post("/properties/{property_id}/meters", status_code=status.HTTP_201_CREATED)
def attach_sub_meter(
    property_id: str,
    req: SubMeterAttachRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prop = db.query(Property).filter_by(id=property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found.")
    _authorize_org_access(db, prop.organization_id, user)

    if req.existing_household_id:
        meter = db.query(Household).filter_by(id=req.existing_household_id).first()
        if not meter:
            raise HTTPException(status_code=404, detail="Existing household not found.")
        meter.property_id = prop.id
        meter.unit_label = req.unit_label
    else:
        meter = Household(
            id=f"HH-B2B-{uuid.uuid4().hex[:8].upper()}",
            user_id=user.id,
            property_id=prop.id,
            unit_label=req.unit_label,
            nickname=f"{prop.name} - {req.unit_label}",
            district=prop.district,
            electricity_provider=req.electricity_provider,
            water_provider=req.water_provider,
            target_slab_electricity=req.target_slab_electricity,
        )
        db.add(meter)

    db.commit()
    db.refresh(meter)
    return {
        "household_id": meter.id,
        "property_id": meter.property_id,
        "unit_label": meter.unit_label,
        "district": meter.district,
    }


def _build_tenant_statements(
    db: Session,
    org_id: str,
    utility_type: str,
    start_date: date,
    end_date: date,
) -> List[dict]:
    properties = db.query(Property).filter_by(organization_id=org_id).all()
    statements: List[dict] = []
    for prop in properties:
        meters = db.query(Household).filter_by(property_id=prop.id).all()
        for meter in meters:
            units = _compute_cycle_consumption(db, meter.id, utility_type, start_date, end_date)
            provider = meter.electricity_provider if utility_type == "electricity" else meter.water_provider
            try:
                breakdown = _tariff_engine.price(
                    units=units,
                    as_of_date=end_date,
                    utility=utility_type,
                    provider=provider,
                )
                bill_lkr = round(breakdown.total_bill, 2)
                tariff_id = breakdown.tariff_version_id
            except TariffNotFoundError:
                bill_lkr = 0.0
                tariff_id = "unavailable"

            statements.append(
                {
                    "property_id": prop.id,
                    "property_name": prop.name,
                    "household_id": meter.id,
                    "unit_label": meter.unit_label or meter.nickname,
                    "utility_type": utility_type,
                    "period_start": start_date.isoformat(),
                    "period_end": end_date.isoformat(),
                    "units_consumed": units,
                    "total_bill_lkr": bill_lkr,
                    "tariff_version_id": tariff_id,
                }
            )
    return statements


@router.get("/organizations/{org_id}/summary")
def get_organization_summary(
    org_id: str,
    utility_type: str = Query(default="electricity"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    org = _authorize_org_access(db, org_id, user)
    today = date.today()
    cycle_start = today.replace(day=1)
    statements = _build_tenant_statements(db, org_id, utility_type, cycle_start, today)
    props = db.query(Property).filter_by(organization_id=org.id).all()
    return {
        "organization_id": org.id,
        "organization_name": org.name,
        "utility_type": utility_type,
        "property_count": len(props),
        "meter_count": len(statements),
        "total_units": round(sum(s["units_consumed"] for s in statements), 2),
        "total_bill_lkr": round(sum(s["total_bill_lkr"] for s in statements), 2),
        "properties": [
            {"id": p.id, "name": p.name, "address": p.address}
            for p in props
        ],
        "meters": statements,
    }


@router.get("/organizations/{org_id}/tenant-statements")
def export_tenant_statements(
    org_id: str,
    utility_type: str = Query(default="electricity"),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    format: str = Query(default="json", pattern="^(json|csv)$"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _authorize_org_access(db, org_id, user)
    today = date.today()
    period_start = start_date or today.replace(day=1)
    period_end = end_date or today

    statements = _build_tenant_statements(db, org_id, utility_type, period_start, period_end)

    if format == "csv":
        buf = io.StringIO()
        fieldnames = [
            "property_id",
            "property_name",
            "household_id",
            "unit_label",
            "utility_type",
            "period_start",
            "period_end",
            "units_consumed",
            "total_bill_lkr",
            "tariff_version_id",
        ]
        writer = csv.DictWriter(buf, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(statements)
        buf.seek(0)
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=tenant_statements_{org_id}.csv"},
        )

    return {
        "organization_id": org_id,
        "period_start": period_start.isoformat(),
        "period_end": period_end.isoformat(),
        "count": len(statements),
        "statements": statements,
    }
