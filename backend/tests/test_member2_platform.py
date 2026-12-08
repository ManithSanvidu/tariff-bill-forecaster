"""
Integration & unit tests for Member 2 Backend Platform, FinTech & Integrations:
- RBAC & Auth Dependencies
- B2B Multi-Property & Deterministic Tenant Statements (JSON + CSV)
- IoT Device Registration & Authenticated Webhook Ingestion
- WhatsApp / Telegram Notification Preferences, Dispatch & Bot Commands
- Subscription Tiers, PayHere Signature Verification & Referral Leads
- Admin Tariff Governance
"""

import hashlib
import json
import sys
import uuid
from datetime import date, timedelta
from pathlib import Path

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.api.admin_tariffs import (
    TariffBlockSchema,
    TariffCreateRequest,
    TariffVerifyRequest,
    create_tariff_version,
    list_tariff_versions,
    verify_tariff_version,
)
from app.api.b2b import (
    OrganizationCreateRequest,
    PropertyCreateRequest,
    SubMeterAttachRequest,
    attach_sub_meter,
    create_organization,
    create_property,
    export_tenant_statements,
    get_organization_summary,
)
from app.api.billing import (
    CheckoutRequest,
    PayHereWebhookRequest,
    ReferralCreateRequest,
    create_checkout,
    create_referral_lead,
    get_user_subscription,
    list_household_referrals,
    list_plans,
    payhere_webhook,
    verify_payhere_signature,
)
from app.api.dependencies import extract_user_id_from_headers, require_roles
from app.api.iot import (
    IoTDeviceRegisterRequest,
    IoTReadingWebhookRequest,
    ingest_iot_reading,
    list_iot_devices,
    register_iot_device,
)
from app.api.notifications import (
    DispatchAlertRequest,
    NotificationPreferenceRequest,
    TelegramWebhookPayload,
    dispatch_alert,
    get_notification_preferences,
    telegram_webhook,
    upsert_notification_preference,
)
from app.db.models import Base, Household, MeterReading, User


@pytest.fixture()
def db_session():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


def _create_user(db_session, role="free", email="user@example.com"):
    user = User(id=str(uuid.uuid4()), email=email, role=role)
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def test_rbac_header_extraction_and_role_check(db_session):
    free_user = _create_user(db_session, role="free", email="free@test.lk")
    admin_user = _create_user(db_session, role="b2b_admin", email="admin@test.lk")

    assert extract_user_id_from_headers(authorization=f"Bearer mock_jwt_token_{free_user.id}") == free_user.id
    assert extract_user_id_from_headers(x_user_id=admin_user.id) == admin_user.id

    checker = require_roles("b2b_admin", "system_admin")
    assert checker(user=admin_user).id == admin_user.id
    with pytest.raises(HTTPException) as exc:
        checker(user=free_user)
    assert exc.value.status_code == 403


def test_b2b_multi_property_and_tenant_statements(db_session):
    owner = _create_user(db_session, role="free", email="landlord@test.lk")
    org = create_organization(OrganizationCreateRequest(name="Colombo Heights"), user=owner, db=db_session)
    assert owner.role == "b2b_admin"

    prop = create_property(
        org_id=org["id"],
        req=PropertyCreateRequest(name="Tower A", district="Colombo"),
        user=owner,
        db=db_session,
    )
    meter = attach_sub_meter(
        property_id=prop["id"],
        req=SubMeterAttachRequest(unit_label="Apt 4B"),
        user=owner,
        db=db_session,
    )

    today = date.today()
    cycle_start = today.replace(day=1)
    db_session.add_all(
        [
            MeterReading(
                household_id=meter["household_id"],
                utility_type="electricity",
                cumulative_reading=1000.0,
                reading_date=cycle_start,
                confirmed_by_user=True,
            ),
            MeterReading(
                household_id=meter["household_id"],
                utility_type="electricity",
                cumulative_reading=1060.0,
                reading_date=today,
                confirmed_by_user=True,
            ),
        ]
    )
    db_session.commit()

    summary = get_organization_summary(org_id=org["id"], utility_type="electricity", user=owner, db=db_session)
    assert summary["property_count"] == 1
    assert summary["meter_count"] == 1
    assert summary["total_units"] == 60.0
    assert summary["total_bill_lkr"] > 0

    json_export = export_tenant_statements(
        org_id=org["id"],
        utility_type="electricity",
        start_date=cycle_start,
        end_date=today,
        format="json",
        user=owner,
        db=db_session,
    )
    assert json_export["count"] == 1
    assert json_export["statements"][0]["unit_label"] == "Apt 4B"

    csv_resp = export_tenant_statements(
        org_id=org["id"],
        utility_type="electricity",
        start_date=cycle_start,
        end_date=today,
        format="csv",
        user=owner,
        db=db_session,
    )
    assert csv_resp.media_type == "text/csv"


def test_iot_device_registration_and_webhook_ingestion(db_session):
    reg = register_iot_device(
        IoTDeviceRegisterRequest(
            household_id="HH-IOT-001",
            device_name="Shelly EM Main",
            provider="shelly",
            utility_type="electricity",
        ),
        db=db_session,
    )
    raw_key = reg["device_api_key"]
    assert raw_key.startswith("tiq_iot_")

    devices = list_iot_devices("HH-IOT-001", db=db_session)
    assert len(devices["devices"]) == 1
    assert "api_key_hash" not in devices["devices"][0]

    with pytest.raises(HTTPException) as bad_auth:
        ingest_iot_reading(
            IoTReadingWebhookRequest(cumulative_reading=250.0),
            x_device_key="invalid_key",
            db=db_session,
        )
    assert bad_auth.value.status_code == 401

    ingested = ingest_iot_reading(
        IoTReadingWebhookRequest(cumulative_reading=250.0, reading_date=date.today() - timedelta(days=2)),
        x_device_key=raw_key,
        db=db_session,
    )
    assert ingested["status"] == "ingested"
    assert ingested["input_source"] == "iot_webhook"

    saved = db_session.query(MeterReading).filter_by(id=ingested["reading_id"]).first()
    assert saved is not None
    assert saved.confirmed_by_user is True


def test_notifications_dispatch_and_telegram_bot(db_session):
    hh = Household(id="HH-BOT-001", nickname="Kandy Villa", electricity_provider="CEB")
    db_session.add(hh)
    db_session.commit()

    pref = upsert_notification_preference(
        NotificationPreferenceRequest(
            household_id="HH-BOT-001",
            channel="telegram",
            recipient_address="tg_chat_999",
        ),
        db=db_session,
    )
    assert pref["channel"] == "telegram"

    res = dispatch_alert(
        DispatchAlertRequest(
            household_id="HH-BOT-001",
            alert_type="ANTI_SLAB_WARNING",
            message="You are 5 kWh away from the 90 kWh slab.",
        ),
        db=db_session,
    )
    assert res["dispatched_count"] == 1
    assert res["deliveries"][0]["status"] == "queued_dry_run"

    prefs_and_logs = get_notification_preferences("HH-BOT-001", db=db_session)
    assert len(prefs_and_logs["recent_logs"]) == 1

    bot_reply = telegram_webhook(
        TelegramWebhookPayload(chat_id="tg_chat_999", text="/status"),
        db=db_session,
    )
    assert "Kandy Villa" in bot_reply["reply"]
    assert "Estimated Bill to Date" in bot_reply["reply"]


def test_billing_payhere_webhook_and_referrals(db_session, monkeypatch):
    user = _create_user(db_session, role="free", email="pro_buyer@test.lk")
    hh = Household(id="HH-BILL-001", user_id=user.id, nickname="Colombo Flat")
    db_session.add(hh)
    db_session.commit()

    assert len(list_plans()["plans"]) == 3
    checkout = create_checkout(CheckoutRequest(user_id=user.id, plan_tier="pro"), db=db_session)
    assert checkout["amount_lkr"] == 490.0

    secret = "test_payhere_secret"
    monkeypatch.setenv("PAYHERE_MERCHANT_SECRET", secret)
    secret_md5 = hashlib.md5(secret.encode("utf-8")).hexdigest().upper()
    valid_sig = hashlib.md5(
        f"1211149{checkout['order_id']}490.00LKR2{secret_md5}".encode("utf-8")
    ).hexdigest().upper()

    assert verify_payhere_signature("1211149", checkout["order_id"], "490.00", "LKR", 2, valid_sig, secret)

    with pytest.raises(HTTPException) as bad_sig:
        payhere_webhook(
            PayHereWebhookRequest(
                merchant_id="1211149",
                order_id=checkout["order_id"],
                payhere_amount="490.00",
                status_code=2,
                md5sig="BAD_SIG",
                custom_1=user.id,
                custom_2="pro",
            ),
            db=db_session,
        )
    assert bad_sig.value.status_code == 401

    activated = payhere_webhook(
        PayHereWebhookRequest(
            merchant_id="1211149",
            order_id=checkout["order_id"],
            payhere_amount="490.00",
            status_code=2,
            md5sig=valid_sig,
            custom_1=user.id,
            custom_2="pro",
        ),
        db=db_session,
    )
    assert activated["status"] == "activated"

    sub_info = get_user_subscription(user.id, db=db_session)
    assert sub_info["plan_tier"] == "pro"
    assert sub_info["role"] == "pro"

    lead = create_referral_lead(
        ReferralCreateRequest(
            household_id="HH-BILL-001",
            partner_type="solar",
            partner_name="Lanka Solar Solutions",
            estimated_monthly_kwh=220.0,
        ),
        db=db_session,
    )
    assert lead["status"] == "pending"
    assert len(list_household_referrals("HH-BILL-001", db=db_session)["referrals"]) == 1


def test_admin_tariff_governance(db_session):
    admin = _create_user(db_session, role="system_admin", email="sysadmin@test.lk")
    created = create_tariff_version(
        TariffCreateRequest(
            id="ceb_domestic_2026_test",
            utility="electricity",
            provider="CEB",
            name="CEB Domestic 2026 Draft",
            effective_from=date(2026, 1, 1),
            blocks=[TariffBlockSchema(from_unit=0, to_unit=60, rate_lkr=12.0, fixed_charge_lkr=150.0)],
        ),
        _admin=admin,
        db=db_session,
    )
    assert created["verified"] is False

    verified = verify_tariff_version(
        tariff_id="ceb_domestic_2026_test",
        req=TariffVerifyRequest(verified=True, verification_source="PUCSL Gazette 2026"),
        _admin=admin,
        db=db_session,
    )
    assert verified["verified"] is True

    all_tariffs = list_tariff_versions(db=db_session)
    assert any(t["id"] == "ceb_domestic_2026_test" for t in all_tariffs["db_versions"])
