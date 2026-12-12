"""
Subscription Tiers, PayHere/Stripe Webhook Hooks & Partner Referral Leads API.
"""

import hashlib
import hmac
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Dict, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db.models import Household, ReferralLead, Subscription, User
from app.db.session import get_db

router = APIRouter(prefix="/billing", tags=["billing"])

PLANS: Dict[str, dict] = {
    "free": {
        "plan_tier": "free",
        "name": "Free Plan",
        "price_lkr": 0,
        "features": ["manual_ocr_readings", "basic_forecast", "in_app_anti_slab_alerts"],
    },
    "pro": {
        "plan_tier": "pro",
        "name": "Pro Household",
        "price_lkr": 490,
        "features": [
            "manual_ocr_readings",
            "basic_forecast",
            "in_app_anti_slab_alerts",
            "appliance_disaggregation",
            "what_if_simulator",
            "whatsapp_telegram_alerts",
            "solar_roi_calculator",
        ],
    },
    "b2b": {
        "plan_tier": "b2b",
        "name": "Business & Landlord",
        "price_lkr_range": "2500-10000",
        "features": [
            "multi_property_portal",
            "tenant_bill_splitting_exports",
            "iot_webhook_ingestion",
            "whatsapp_telegram_alerts",
            "solar_roi_calculator",
        ],
    },
}


class CheckoutRequest(BaseModel):
    user_id: str
    plan_tier: str = Field(..., pattern="^(pro|b2b)$")
    payment_provider: str = Field(default="payhere", pattern="^(payhere|stripe)$")
    organization_id: Optional[str] = None


class PayHereWebhookRequest(BaseModel):
    merchant_id: str
    order_id: str
    payhere_amount: str
    payhere_currency: str = "LKR"
    status_code: int
    md5sig: str
    custom_1: str  # user_id
    custom_2: str = "pro"  # plan_tier


class ReferralCreateRequest(BaseModel):
    household_id: str
    partner_type: str = Field(..., pattern="^(solar|appliance|iot)$")
    partner_name: str = Field(..., min_length=2, max_length=150)
    estimated_monthly_kwh: Optional[float] = None
    contact_note: Optional[str] = None


def verify_payhere_signature(
    merchant_id: str,
    order_id: str,
    amount: str,
    currency: str,
    status_code: int,
    md5sig: str,
    merchant_secret: str,
) -> bool:
    secret_md5 = hashlib.md5(merchant_secret.encode("utf-8")).hexdigest().upper()
    raw = f"{merchant_id}{order_id}{amount}{currency}{status_code}{secret_md5}"
    expected = hashlib.md5(raw.encode("utf-8")).hexdigest().upper()
    return hmac.compare_digest(expected, md5sig.upper())


def verify_stripe_signature(payload_bytes: bytes, sig_header: str, webhook_secret: str) -> bool:
    parts = dict(item.split("=", 1) for item in sig_header.split(",") if "=" in item)
    timestamp = parts.get("t")
    signature = parts.get("v1")
    if not timestamp or not signature:
        return False
    signed_payload = f"{timestamp}.{payload_bytes.decode('utf-8')}".encode("utf-8")
    expected = hmac.new(webhook_secret.encode("utf-8"), signed_payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def _activate_subscription(
    db: Session,
    user_id: str,
    plan_tier: str,
    provider: str,
    external_id: str,
) -> Subscription:
    user = db.query(User).filter_by(id=user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    sub = db.query(Subscription).filter_by(user_id=user_id, status="active").first()
    period_end = datetime.now(timezone.utc) + timedelta(days=30)
    if sub:
        sub.plan_tier = plan_tier
        sub.payment_provider = provider
        sub.external_subscription_id = external_id
        sub.current_period_end = period_end
    else:
        sub = Subscription(
            id=str(uuid.uuid4()),
            user_id=user_id,
            plan_tier=plan_tier,
            status="active",
            payment_provider=provider,
            external_subscription_id=external_id,
            current_period_end=period_end,
        )
        db.add(sub)

    user.role = "b2b_admin" if plan_tier == "b2b" else "pro"
    db.commit()
    db.refresh(sub)
    return sub


@router.get("/plans")
def list_plans():
    return {"plans": list(PLANS.values())}


@router.get("/subscription/{user_id}")
def get_user_subscription(user_id: str, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(id=user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    sub = (
        db.query(Subscription)
        .filter_by(user_id=user_id)
        .order_by(Subscription.created_at.desc())
        .first()
    )
    tier = sub.plan_tier if sub and sub.status == "active" else "free"
    return {
        "user_id": user_id,
        "role": user.role,
        "plan_tier": tier,
        "status": sub.status if sub else "active",
        "features": PLANS.get(tier, PLANS["free"])["features"],
        "current_period_end": sub.current_period_end.isoformat() if sub and sub.current_period_end else None,
    }


@router.post("/checkout", status_code=status.HTTP_201_CREATED)
def create_checkout(req: CheckoutRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(id=req.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    order_id = f"TIQ-{uuid.uuid4().hex[:10].upper()}"
    amount = 490.0 if req.plan_tier == "pro" else 2500.0
    return {
        "order_id": order_id,
        "payment_provider": req.payment_provider,
        "plan_tier": req.plan_tier,
        "amount_lkr": amount,
        "currency": "LKR",
        "checkout_url": f"https://sandbox.{req.payment_provider}.lk/pay/{order_id}",
    }


@router.post("/webhooks/payhere")
def payhere_webhook(req: PayHereWebhookRequest, db: Session = Depends(get_db)):
    secret = os.getenv("PAYHERE_MERCHANT_SECRET")
    if secret and not verify_payhere_signature(
        merchant_id=req.merchant_id,
        order_id=req.order_id,
        amount=req.payhere_amount,
        currency=req.payhere_currency,
        status_code=req.status_code,
        md5sig=req.md5sig,
        merchant_secret=secret,
    ):
        raise HTTPException(status_code=401, detail="Invalid PayHere signature.")

    if req.status_code != 2:
        return {"status": "ignored", "reason": f"PayHere status_code={req.status_code}"}

    sub = _activate_subscription(
        db=db,
        user_id=req.custom_1,
        plan_tier=req.custom_2,
        provider="payhere",
        external_id=req.order_id,
    )
    return {"status": "activated", "subscription_id": sub.id, "plan_tier": sub.plan_tier}


@router.post("/webhooks/stripe")
async def stripe_webhook(
    request: Request,
    stripe_signature: Optional[str] = Header(default=None, alias="Stripe-Signature"),
    db: Session = Depends(get_db),
):
    raw_body = await request.body()
    secret = os.getenv("STRIPE_WEBHOOK_SECRET")
    if secret:
        if not stripe_signature or not verify_stripe_signature(raw_body, stripe_signature, secret):
            raise HTTPException(status_code=401, detail="Invalid Stripe signature.")

    payload = await request.json()
    user_id = payload.get("user_id")
    plan_tier = payload.get("plan_tier", "pro")
    event_id = payload.get("event_id", f"evt_{uuid.uuid4().hex[:8]}")
    if not user_id:
        raise HTTPException(status_code=400, detail="Missing user_id in Stripe webhook payload.")

    sub = _activate_subscription(
        db=db,
        user_id=user_id,
        plan_tier=plan_tier,
        provider="stripe",
        external_id=event_id,
    )
    return {"status": "activated", "subscription_id": sub.id, "plan_tier": sub.plan_tier}


@router.post("/referrals", status_code=status.HTTP_201_CREATED)
def create_referral_lead(req: ReferralCreateRequest, db: Session = Depends(get_db)):
    hh = db.query(Household).filter_by(id=req.household_id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found.")

    lead = ReferralLead(
        id=str(uuid.uuid4()),
        household_id=req.household_id,
        partner_type=req.partner_type,
        partner_name=req.partner_name.strip(),
        estimated_monthly_kwh=req.estimated_monthly_kwh,
        contact_note=req.contact_note,
        status="pending",
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return {
        "lead_id": lead.id,
        "household_id": lead.household_id,
        "partner_type": lead.partner_type,
        "partner_name": lead.partner_name,
        "status": lead.status,
    }


@router.get("/referrals/{household_id}")
def list_household_referrals(household_id: str, db: Session = Depends(get_db)):
    leads = db.query(ReferralLead).filter_by(household_id=household_id).all()
    return {
        "household_id": household_id,
        "referrals": [
            {
                "lead_id": l.id,
                "partner_type": l.partner_type,
                "partner_name": l.partner_name,
                "estimated_monthly_kwh": l.estimated_monthly_kwh,
                "status": l.status,
                "created_at": l.created_at.isoformat(),
            }
            for l in leads
        ],
    }
