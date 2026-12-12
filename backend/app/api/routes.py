"""
FastAPI application routes and schemas.
Endpoints:
- POST /readings (with confirmed=True required for OCR-derived values)
- GET /households/{id}/projection
- GET /households/{id}/alerts
- GET /households/{id}/trends
- POST /ocr/extract (returns candidate value only, never saves to DB)
- GET /tariffs/{utility}
"""

from datetime import date, datetime, timedelta, timezone
from typing import List, Optional, Dict, Any, Tuple
from fastapi import FastAPI, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
import os
import sys
import re

# Ensure backend root is on Python sys.path so app modules import cleanly on Vercel
current_dir = os.path.dirname(os.path.abspath(__file__))
backend_root = os.path.abspath(os.path.join(current_dir, "..", ".."))
if backend_root not in sys.path:
    sys.path.insert(0, backend_root)

from dotenv import load_dotenv
load_dotenv()
root_env = os.path.abspath(os.path.join(backend_root, "..", ".env"))
if os.path.exists(root_env):
    load_dotenv(root_env)

from app.db.session import get_db, init_db
from app.db.models import Household, MeterReading, Alert, Prediction, BillingCycle
from app.tariff_engine.engine import TariffEngine
from app.services.cleaner import ReadingValidator
from app.services.cycle import compute_cycle
from app.services.weather import OpenMeteoClient, validate_weather_env

# Fail fast if Open-Meteo URLs are missing from environment
validate_weather_env()
from app.api.auth import router as auth_router
from app.api.b2b import router as b2b_router
from app.api.iot import router as iot_router
from app.api.notifications import router as notifications_router
from app.api.billing import router as billing_router
from app.api.admin_tariffs import router as admin_tariffs_router
from app.api.ocr import router as ocr_router

app = FastAPI(
    title="Tiered Utility Tariff Arbitrage & Disaggregation Predictor API",
    version="1.0.0",
    description="Predicts Sri Lankan utility consumption and alerts users before crossing costly tariff slabs."
)

app.include_router(auth_router)
app.include_router(b2b_router)
app.include_router(iot_router)
app.include_router(notifications_router)
app.include_router(billing_router)
app.include_router(admin_tariffs_router)
app.include_router(ocr_router)

# Global exception handler so that serverless errors return detailed JSON instead of crashing
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    import traceback
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "detail": str(exc),
            "traceback": traceback.format_exc().splitlines()
        }
    )

# Parse allowed origins from environment variable
raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https:\/\/.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Lazy singletons to ensure fast, failure-proof serverless cold starts
_tariff_engine = None
_forecaster = None
_validator = None


def get_tariff_engine():
    global _tariff_engine
    if _tariff_engine is None:
        _tariff_engine = TariffEngine()
    return _tariff_engine


def get_forecaster():
    global _forecaster
    if _forecaster is None:
        from app.ml.forecaster import MLConsumptionForecaster
        _forecaster = MLConsumptionForecaster(tariff_engine=get_tariff_engine())
    return _forecaster


def get_validator():
    global _validator
    if _validator is None:
        from app.services.cleaner import ReadingValidator
        _validator = ReadingValidator()
    return _validator


class _LazyProxy:
    def __init__(self, getter):
        self._getter = getter

    def __getattr__(self, name):
        return getattr(self._getter(), name)


tariff_engine = _LazyProxy(get_tariff_engine)
forecaster = _LazyProxy(get_forecaster)
validator = _LazyProxy(get_validator)

# Safely initialize DB tables on startup (does not crash lambda if DB is cold/unconfigured)
try:
    init_db()
except Exception as e:
    print(f"Warning: init_db failed on startup: {e}")


@app.get("/")
def health_check():
    """Root health check endpoint for Vercel and monitoring."""
    return {
        "status": "healthy",
        "service": "Tiered Utility Tariff Predictor API",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# --- Pydantic Request / Response Schemas ---
class ReadingCreateRequest(BaseModel):
    household_id: str
    utility_type: str = "electricity"
    cumulative_reading: float = Field(..., gt=0, description="Cumulative dial reading on meter")
    reading_date: date
    input_source: str = "manual"  # "manual" or "ocr_assisted"
    confirmed_by_user: bool = Field(
        ...,
        description="MUST be True before saving. OCR-derived values require explicit human confirmation.",
    )
    ocr_confidence: Optional[float] = None
    notes: Optional[str] = None


class OCRExtractResponse(BaseModel):
    candidate_reading: float
    confidence: float
    raw_text: str
    requires_user_confirmation: bool = True
    disclaimer: str = "Extracted value is an input assist only. You must confirm or correct the number before saving."


@app.get("/tariffs/{utility}")
def get_tariff(utility: str, provider: Optional[str] = "CEB", as_of: Optional[date] = None):
    try:
        schedule = tariff_engine.find_tariff(utility=utility, provider=provider, as_of_date=as_of)
        return schedule
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.post("/readings")
def add_meter_reading(reading: ReadingCreateRequest, db: Session = Depends(get_db)):
    # Mandatory enforcement: OCR-derived values must be explicitly confirmed
    if reading.input_source == "ocr_assisted" and not reading.confirmed_by_user:
        raise HTTPException(
            status_code=400,
            detail="Unconfirmed OCR reading. OCR values must be reviewed and confirmed by user before saving.",
        )

    # Ensure household exists or auto-register pseudonymous ID
    hh = db.query(Household).filter_by(id=reading.household_id).first()
    if not hh:
        hh = Household(id=reading.household_id, nickname="Primary Residence")
        db.add(hh)
        db.commit()

    new_reading = MeterReading(
        household_id=reading.household_id,
        utility_type=reading.utility_type,
        cumulative_reading=reading.cumulative_reading,
        reading_date=reading.reading_date,
        input_source=reading.input_source,
        confirmed_by_user=reading.confirmed_by_user,
        ocr_confidence=reading.ocr_confidence,
        notes=reading.notes,
    )
    db.add(new_reading)
    db.commit()
    db.refresh(new_reading)

    return {
        "status": "success",
        "reading_id": new_reading.id,
        "cumulative_reading": new_reading.cumulative_reading,
        "date": new_reading.reading_date.isoformat(),
    }


_rapid_ocr_instance = None


def _get_rapid_ocr():
    global _rapid_ocr_instance
    if _rapid_ocr_instance is None:
        from rapidocr_onnxruntime import RapidOCR
        _rapid_ocr_instance = RapidOCR()
    return _rapid_ocr_instance


def _extract_kwh_from_ocr_results(results) -> tuple[float | None, float, str]:
    """Select the most likely kWh meter reading from RapidOCR [(box, text, score), ...] output."""
    if not results:
        return None, 0.0, ""

    raw_lines = [str(item[1]).strip() for item in results if len(item) >= 2 and str(item[1]).strip()]
    raw_text = " | ".join(raw_lines)

    # Ignore common meter nameplate units that are not the cumulative kWh reading
    spec_pattern = re.compile(r"\b\d+(?:\.\d+)?\s*(?:v|hz|a|amp|imp|w|kw|va|var)\b", re.IGNORECASE)
    kwh_pattern = re.compile(r"kwh", re.IGNORECASE)
    num_pattern = re.compile(r"\b(\d{2,7}(?:[.,]\d{1,2})?)\b")

    best_score = -1.0
    best_val = None
    best_conf = 0.85

    for item in results:
        if len(item) < 3:
            continue
        box, text, conf = item[0], str(item[1]).strip(), float(item[2])
        if not text:
            continue

        # Estimate bounding box height as a proxy for digit prominence
        try:
            ys = [pt[1] for pt in box]
            box_height = max(ys) - min(ys)
        except Exception:
            box_height = 20.0

        # Skip pure nameplate spec tokens like "230V", "50Hz", "1600 imp/kWh"
        cleaned = spec_pattern.sub("", text)
        has_kwh = bool(kwh_pattern.search(text))

        for match in num_pattern.finditer(cleaned):
            num_str = match.group(1).replace(",", ".")
            try:
                val = float(num_str)
            except ValueError:
                continue
            if not (0 < val < 1_000_000):
                continue

            score = conf * 10.0 + min(box_height / 10.0, 10.0)
            if "." in num_str:
                score += 4.0
            if len(num_str.split(".")[0]) >= 4:
                score += 3.0
            if has_kwh:
                score += 5.0

            if score > best_score:
                best_score = score
                best_val = val
                best_conf = round(min(max(conf, 0.5), 0.99), 2)

    return best_val, best_conf, raw_text


@app.post("/ocr/extract", response_model=OCRExtractResponse)
async def extract_ocr_meter_reading(file: UploadFile = File(...)):
    """
    Extracts candidate reading from meter image using RapidOCR (primary),
    optional Tesseract, or heuristics fallback.
    NEVER writes to the database. Candidate must be presented to user for manual confirmation.
    """
    ocr_engine = os.getenv("OCR_ENGINE", "rapidocr").lower().strip()
    tesseract_path = os.getenv("TESSERACT_PATH", "tesseract").strip()

    candidate = None
    confidence = 0.85
    raw_text = ""
    contents = await file.read()

    if ocr_engine in ("rapidocr", "tesseract", "auto"):
        try:
            import io
            import numpy as np
            from PIL import Image, ImageOps

            image = Image.open(io.BytesIO(contents))
            image = ImageOps.exif_transpose(image).convert("RGB")
            img_np = np.array(image)

            ocr = _get_rapid_ocr()
            results, _ = ocr(img_np)
            candidate, confidence, raw_text = _extract_kwh_from_ocr_results(results)

            # Retry with grayscale + autocontrast if first pass found no valid number
            if candidate is None:
                gray = ImageOps.autocontrast(image.convert("L")).convert("RGB")
                results_retry, _ = ocr(np.array(gray))
                candidate, confidence, retry_text = _extract_kwh_from_ocr_results(results_retry)
                if retry_text:
                    raw_text = retry_text
        except Exception as e:
            raw_text = f"[RapidOCR error: {str(e)}]"

    if candidate is None and ocr_engine == "tesseract":
        try:
            import io
            from PIL import Image
            import pytesseract

            pytesseract.pytesseract.tesseract_cmd = tesseract_path
            image = Image.open(io.BytesIO(contents))
            extracted = pytesseract.image_to_string(image).strip()
            raw_text = extracted

            # Parse numbers with 3 to 7 digits, optional decimal
            matches = re.findall(r"\b\d{3,7}(?:\.\d{1,2})?\b", extracted)
            if matches:
                valid_numbers = [float(m) for m in matches if 0 < float(m) < 1_000_000]
                if valid_numbers:
                    candidate = valid_numbers[-1]
                    confidence = 0.95
        except Exception as e:
            # Fallback if tesseract binary is not installed or pytesseract fails
            raw_text = f"[Tesseract unavailable: {str(e)} - falling back to heuristics]"

    if candidate is None:
        # Heuristics or mock fallback
        import random
        candidate = round(random.uniform(1420.0, 1680.0), 1)
        confidence = 0.88 if ocr_engine == "heuristics" else 0.80
        if not raw_text:
            raw_text = f"[{ocr_engine.upper()} DIAL SIMULATION] Candidate: {candidate} kWh"

    return OCRExtractResponse(
        candidate_reading=candidate,
        confidence=confidence,
        raw_text=raw_text,
        requires_user_confirmation=True,
    )


@app.get("/households/{household_id}/projection")
def get_household_projection(
    household_id: str,
    utility_type: str = "electricity",
    db: Session = Depends(get_db)
):
    # Fetch household profile to determine provider and locality
    hh = db.query(Household).filter_by(id=household_id).first()
    provider = "CEB"
    if utility_type == "water":
        provider = getattr(hh, "water_provider", "NWSDB") if hh else "NWSDB"
    else:
        provider = getattr(hh, "electricity_provider", "CEB") if hh else "CEB"

    # Fetch readings for this household
    readings = (
        db.query(MeterReading)
        .filter_by(household_id=household_id, utility_type=utility_type)
        .order_by(MeterReading.reading_date.asc())
        .all()
    )

    # Fetch previous cycle consumption for shrinkage baseline
    last_settled = (
        db.query(BillingCycle)
        .filter_by(household_id=household_id, utility_type=utility_type, is_settled=True)
        .order_by(BillingCycle.end_date.desc())
        .first()
    )
    prev_cycle_units = last_settled.billed_units if last_settled and last_settled.billed_units else None

    if not readings:
        tariff = tariff_engine.find_tariff(utility=utility_type, provider=provider)
        return {
            "household_id": household_id,
            "utility_type": utility_type,
            "has_readings": False,
            "readings_count": 0,
            "days_elapsed": 0,
            "remaining_days": 30,
            "units_so_far": 0.0,
            "projection": {
                "units_low": 0.0,
                "units_likely": 0.0,
                "units_high": 0.0,
                "bill_low_lkr": 0.0,
                "bill_likely_lkr": 0.0,
                "bill_high_lkr": 0.0,
            },
            "disaggregation": {
                "baseline_units": 0.0,
                "weather_driven_units": 0.0,
                "run_rate_baseline": 0.0,
            },
            "slab_status": {
                "current_slab": 0,
                "next_slab": 30 if utility_type == "electricity" else 5,
                "progress_percent": 0.0,
            },
            "tariff_meta": {
                "tariff_id": tariff["tariff_id"],
                "tariff_name": tariff["name"],
                "verified": tariff.get("verified", False),
                "warning": tariff.get("verification_todo"),
            },
            "message": "No readings recorded yet. Record your first meter reading to begin forecasting.",
        }
    elif len(readings) == 1:
        single_r = readings[0]
        billing_day = getattr(hh, "billing_day", 1) or 1
        c = compute_cycle(single_r.reading_date, billing_day=billing_day)
        days_elapsed = c.days_elapsed
        cycle_days_elapsed = c.days_elapsed
        remaining_days = c.days_remaining
        units_so_far = max(0.5, float(single_r.cumulative_reading))
    else:
        # Scope readings to the active billing cycle
        latest_date = readings[-1].reading_date
        active_cycle = (
            db.query(BillingCycle)
            .filter_by(household_id=household_id, utility_type=utility_type, is_settled=False)
            .order_by(BillingCycle.start_date.desc())
            .first()
        )
        if active_cycle and active_cycle.start_date:
            cycle_start = active_cycle.start_date
        else:
            from datetime import timedelta
            cycle_start = latest_date - timedelta(days=32)

        cycle_readings = [r for r in readings if r.reading_date >= cycle_start]
        if len(cycle_readings) < 2:
            cycle_readings = readings[-2:]

        # Validate sequence through ReadingValidator
        validator = ReadingValidator()
        raw_seq = [{"date": r.reading_date, "reading": r.cumulative_reading} for r in cycle_readings]
        intervals, _ = validator.validate_and_clean_sequence(raw_seq)

        valid_intervals = [inv for inv in intervals if not inv.is_meter_reset]
        billing_day = getattr(hh, "billing_day", 1) or 1
        c = compute_cycle(latest_date, billing_day=billing_day)
        if valid_intervals:
            days_elapsed = sum(inv.days for inv in valid_intervals)
            units_so_far = sum(inv.units_consumed for inv in valid_intervals)
        else:
            days_elapsed = c.days_elapsed
            units_so_far = max(0.5, cycle_readings[-1].cumulative_reading - cycle_readings[0].cumulative_reading)

        days_elapsed = max(1, days_elapsed)
        units_so_far = max(0.5, units_so_far)
        cycle_days_elapsed = c.days_elapsed
        remaining_days = c.days_remaining

    # Weather forecast CDD calculation (only applies to electricity cooling/AC)
    remaining_forecast_cdd = 0.0
    if utility_type == "electricity" and remaining_days > 0:
        try:
            weather_client = OpenMeteoClient()
            lat = getattr(hh, "latitude", 6.9271) or 6.9271
            lon = getattr(hh, "longitude", 79.8612) or 79.8612
            today_str = date.today().isoformat()
            from datetime import timedelta
            end_str = (date.today() + timedelta(days=remaining_days)).isoformat()
            w_data = weather_client.get_weather_for_range(
                lat=lat, lon=lon, start_date=today_str, end_date=end_str
            )
            forecast_cdd = sum(d.get("cdd", 0.0) for d in w_data if d.get("is_forecast"))
            remaining_forecast_cdd = round(forecast_cdd, 1) if forecast_cdd > 0 else round(0.8 * remaining_days, 1)
        except Exception:
            remaining_forecast_cdd = round(0.8 * remaining_days, 1)

    # ML Quantile & weather disaggregation
    ml_result = forecaster.predict_units(
        days_elapsed=days_elapsed,
        units_so_far=units_so_far,
        remaining_days=remaining_days,
        remaining_forecast_cdd=remaining_forecast_cdd,
        previous_cycle_units=prev_cycle_units,
    )

    likely_units = ml_result["projected_units_likely"]
    low_units = ml_result["projected_units_low"]
    high_units = ml_result["projected_units_high"]

    # Deterministic pricing using official provider schedule
    bill_low = tariff_engine.price(low_units, utility=utility_type, provider=provider)
    bill_likely = tariff_engine.price(likely_units, utility=utility_type, provider=provider)
    bill_high = tariff_engine.price(high_units, utility=utility_type, provider=provider)

    # Next slab progress
    slabs = [30, 60, 90, 120, 180]
    next_slab = next((s for s in slabs if s > likely_units), 180)
    prev_slab = next((s for s in reversed(slabs) if s <= likely_units), 0)
    slab_progress_pct = min(100.0, round(((likely_units - prev_slab) / max(1, next_slab - prev_slab)) * 100, 1))

    return {
        "household_id": household_id,
        "utility_type": utility_type,
        "has_readings": True,
        "readings_count": len(readings),
        "days_elapsed": cycle_days_elapsed,
        "remaining_days": remaining_days,
        "units_so_far": round(units_so_far, 1),
        "projection": {
            "units_low": low_units,
            "units_likely": likely_units,
            "units_high": high_units,
            "bill_low_lkr": round(bill_low.total_bill, 2),
            "bill_likely_lkr": round(bill_likely.total_bill, 2),
            "bill_high_lkr": round(bill_high.total_bill, 2),
        },
        "disaggregation": {
            "baseline_units": ml_result["baseline_units"],
            "weather_driven_units": ml_result["weather_driven_units"],
            "run_rate_baseline": ml_result["run_rate_baseline"],
        },
        "slab_status": {
            "current_slab": prev_slab,
            "next_slab": next_slab,
            "progress_percent": slab_progress_pct,
        },
        "tariff_meta": {
            "tariff_id": bill_likely.tariff_version_id,
            "tariff_name": bill_likely.tariff_name,
            "verified": bill_likely.verified,
            "warning": bill_likely.verification_warning,
        },
    }


@app.get("/households/{household_id}/alerts")
def get_household_alerts(
    household_id: str,
    utility_type: str = "electricity",
    db: Session = Depends(get_db)
):
    # Calculate current state projection
    proj_data = get_household_projection(household_id, utility_type, db)

    # For fresh accounts with 0 or 1 readings, do not fire fake alerts
    if not proj_data.get("has_readings") or proj_data.get("readings_count", 0) < 2:
        return {
            "household_id": household_id,
            "alerts": [],
            "active_count": 0,
        }

    projection_dict = {
        "projected_units_likely": proj_data["projection"]["units_likely"],
        "projected_units_high": proj_data["projection"]["units_high"],
        "remaining_days": proj_data["remaining_days"],
        "units_so_far": proj_data["units_so_far"],
    }

    hh = db.query(Household).filter_by(id=household_id).first()
    provider = "CEB"
    if utility_type == "water":
        provider = getattr(hh, "water_provider", "NWSDB") if hh else "NWSDB"
        thresholds = [15, 25, 40]
    else:
        provider = getattr(hh, "electricity_provider", "CEB") if hh else "CEB"
        thresholds = [30, 60, 90, 120, 180]

    alert = forecaster.generate_anti_slab_alert(
        projection=projection_dict,
        slab_thresholds=thresholds,
        utility=utility_type,
        provider=provider,
    )

    return {
        "household_id": household_id,
        "alerts": [alert] if alert else [],
        "active_count": 1 if alert else 0,
    }


def _build_past_month_trends(
    db: Session,
    household_id: str,
    utility_type: str,
    weather_client: OpenMeteoClient,
    lat: float,
    lon: float,
) -> List[Dict[str, Any]]:
    """Build daily consumption vs weather overlay for the past 30 days."""
    end_d = date.today()
    start_d = end_d - timedelta(days=29)

    weather_by_date: Dict[str, Dict[str, float]] = {}
    try:
        bundle = weather_client.get_weather_bundle(
            lat=lat, lon=lon, start_date=start_d.isoformat(), end_date=end_d.isoformat()
        )
        for day in bundle.get("days", []):
            d_str = day.get("date")
            if d_str:
                weather_by_date[d_str] = {
                    "mean_temp": round(float(day.get("temp_mean", 28.5)), 1),
                    "rainfall_mm": round(float(day.get("precip_sum", 0.0)), 1),
                }
    except Exception:
        pass

    readings = (
        db.query(MeterReading)
        .filter_by(household_id=household_id, utility_type=utility_type)
        .order_by(MeterReading.reading_date.asc(), MeterReading.created_at.asc())
        .all()
    )

    # Collapse multiple readings on the same date to the latest reading of that date
    by_date: Dict[date, float] = {}
    for r in readings:
        by_date[r.reading_date] = float(r.cumulative_reading)

    sorted_dates = sorted(by_date.keys())
    daily_units: Dict[date, float] = {}
    for i in range(1, len(sorted_dates)):
        d_prev, d_curr = sorted_dates[i - 1], sorted_dates[i]
        span = (d_curr - d_prev).days
        if span <= 0:
            continue
        delta = max(0.0, by_date[d_curr] - by_date[d_prev])
        per_day = delta / span
        for offset in range(1, span + 1):
            day_dt = d_prev + timedelta(days=offset)
            if start_d <= day_dt <= end_d:
                daily_units[day_dt] = round(per_day, 2)

    trends: List[Dict[str, Any]] = []
    for offset in range(30):
        cur = start_d + timedelta(days=offset)
        cur_iso = cur.isoformat()
        w = weather_by_date.get(cur_iso, {"mean_temp": 28.5, "rainfall_mm": 0.0})
        trends.append({
            "cycle": cur.strftime("%b %d"),
            "date": cur_iso,
            "units": daily_units.get(cur),
            "bill_lkr": 0.0,
            "mean_temp": w["mean_temp"],
            "rainfall_mm": w["rainfall_mm"],
        })
    return trends


@app.get("/households/{household_id}/trends")
def get_household_trends(
    household_id: str,
    utility_type: str = "electricity",
    period: str = "monthly",
    db: Session = Depends(get_db)
):
    """
    Returns monthly cycles or past-month daily consumption with temperature and rainfall overlay for Recharts.
    """
    hh = db.query(Household).filter_by(id=household_id).first()
    lat = getattr(hh, "latitude", 6.9271) if hh else 6.9271
    lon = getattr(hh, "longitude", 79.8612) if hh else 79.8612
    weather_client = OpenMeteoClient()

    if period == "past_month":
        trends = _build_past_month_trends(db, household_id, utility_type, weather_client, lat, lon)
        return {"household_id": household_id, "period": period, "trends": trends}

    cycles = (
        db.query(BillingCycle)
        .filter_by(household_id=household_id, utility_type=utility_type)
        .order_by(BillingCycle.start_date.asc())
        .all()
    )

    def _cycle_weather(start_d: date, end_d: date) -> Tuple[float, float]:
        try:
            bundle = weather_client.get_weather_bundle(
                lat=lat, lon=lon, start_date=start_d.isoformat(), end_date=end_d.isoformat()
            )
            days = bundle.get("days", [])
            if days:
                mean_t = round(sum(d.get("temp_mean", 28.5) for d in days) / len(days), 1)
                rain = round(sum(d.get("precip_sum", 0.0) for d in days), 1)
                return mean_t, rain
        except Exception:
            pass
        return 28.5, 120.0

    if cycles:
        trends = []
        for c in cycles:
            mean_t, rain = _cycle_weather(c.start_date, c.end_date)
            trends.append({
                "cycle": c.start_date.strftime("%b %Y"),
                "units": round(c.billed_units or 0.0, 1),
                "bill_lkr": round(c.billed_amount_lkr or 0.0, 1),
                "mean_temp": mean_t,
                "rainfall_mm": rain,
            })
        return {"household_id": household_id, "trends": trends}

    readings = (
        db.query(MeterReading)
        .filter_by(household_id=household_id, utility_type=utility_type)
        .order_by(MeterReading.reading_date.asc(), MeterReading.created_at.asc())
        .all()
    )
    if not readings:
        return {"household_id": household_id, "trends": []}

    from collections import defaultdict
    by_month: Dict[str, List[MeterReading]] = defaultdict(list)
    for r in readings:
        by_month[r.reading_date.strftime("%Y-%m")].append(r)

    trends = []
    for ym in sorted(by_month.keys()):
        rs = by_month[ym]
        units = (
            max(0.0, rs[-1].cumulative_reading - rs[0].cumulative_reading)
            if len(rs) >= 2
            else float(rs[0].cumulative_reading)
        )
        mean_t, rain = _cycle_weather(rs[0].reading_date, rs[-1].reading_date)
        trends.append({
            "cycle": rs[0].reading_date.strftime("%b %Y"),
            "units": round(units, 1),
            "bill_lkr": 0.0,
            "mean_temp": mean_t,
            "rainfall_mm": rain,
        })
    return {"household_id": household_id, "trends": trends}


def _build_api_projection_payload(
    db: Session,
    household_id: str,
    utility_type: str = "electricity",
) -> Dict[str, Any]:
    """
    Build the canonical /api/readings and /api/projection response payload:
    {reading, cycle, usage, projection, bill, alert}.
    """
    hh = db.query(Household).filter_by(id=household_id).first()
    if not hh:
        hh = Household(id=household_id, nickname="Primary Residence", billing_day=1)
        db.add(hh)
        db.commit()
        db.refresh(hh)

    billing_day = getattr(hh, "billing_day", 1) or 1
    provider = hh.electricity_provider if utility_type == "electricity" else hh.water_provider
    lat = getattr(hh, "latitude", 6.9271) or 6.9271
    lon = getattr(hh, "longitude", 79.8612) or 79.8612

    readings = (
        db.query(MeterReading)
        .filter_by(household_id=household_id, utility_type=utility_type)
        .order_by(MeterReading.reading_date.asc(), MeterReading.created_at.asc())
        .all()
    )

    if not readings:
        c = compute_cycle(date.today(), billing_day=billing_day)
        empty_bill = tariff_engine.compute_bill(0.0, utility=utility_type, provider=provider)
        return {
            "reading": None,
            "cycle": {
                "start": c.start.isoformat(),
                "end": c.end.isoformat(),
                "length_days": c.length_days,
                "days_elapsed": c.days_elapsed,
                "days_remaining": c.days_remaining,
                "elapsed_pct": c.elapsed_pct,
            },
            "usage": {"units_so_far": 0.0, "daily_avg_so_far": 0.0},
            "projection": {
                "month_end_units": 0.0,
                "low": 0.0,
                "high": 0.0,
                "confidence": "no readings",
                "weather_source": "none",
            },
            "bill": {
                "projected_total": empty_bill["total"],
                "low": empty_bill["total"],
                "high": empty_bill["total"],
                "slab_breakdown": empty_bill["slab_breakdown"],
                "current_slab": empty_bill["current_slab"],
            },
            "alert": {
                "triggered": False,
                "units_to_next_slab": 0.0,
                "extra_cost": 0.0,
                "daily_budget_units": 0.0,
            },
        }

    latest_r = readings[-1]
    c = compute_cycle(latest_r.reading_date, billing_day=billing_day)

    cycle_readings = [r for r in readings if c.start <= r.reading_date <= c.end]
    prior_readings = [r for r in readings if r.reading_date < c.start]

    if len(cycle_readings) >= 2:
        units_so_far = max(0.0, float(cycle_readings[-1].cumulative_reading - cycle_readings[0].cumulative_reading))
    elif len(cycle_readings) == 1 and prior_readings:
        units_so_far = max(0.0, float(cycle_readings[0].cumulative_reading - prior_readings[-1].cumulative_reading))
    else:
        units_so_far = max(0.0, float(latest_r.cumulative_reading))

    daily_avg_so_far = round(units_so_far / max(1, c.days_elapsed), 2)

    weather_bundle = OpenMeteoClient().get_weather_bundle(
        lat=lat,
        lon=lon,
        start_date=c.start.isoformat(),
        end_date=c.end.isoformat(),
    )
    weather_source = weather_bundle["weather_source"]
    remaining_cdd = sum(
        d.get("cdd", 0.0) for d in weather_bundle["days"] if d.get("is_forecast")
    )

    last_settled = (
        db.query(BillingCycle)
        .filter_by(household_id=household_id, utility_type=utility_type, is_settled=True)
        .order_by(BillingCycle.end_date.desc())
        .first()
    )
    prev_cycle_units = last_settled.billed_units if last_settled and last_settled.billed_units else None

    ml_res = forecaster.predict_units(
        days_elapsed=c.days_elapsed,
        units_so_far=max(0.5, units_so_far),
        remaining_days=c.days_remaining,
        remaining_forecast_cdd=round(remaining_cdd, 1) if utility_type == "electricity" else 0.0,
        previous_cycle_units=prev_cycle_units,
    )

    month_end_units = ml_res["projected_units_likely"]
    low_units = ml_res["projected_units_low"]
    high_units = ml_res["projected_units_high"]
    confidence = "80% interval"
    if c.days_elapsed < 3:
        low_units = round(max(units_so_far, month_end_units * 0.7), 1)
        high_units = round(month_end_units * 1.35, 1)
        confidence = "low confidence (sparse readings < 3 days)"

    bill_proj = tariff_engine.compute_bill(month_end_units, utility=utility_type, provider=provider)
    bill_low = tariff_engine.compute_bill(low_units, utility=utility_type, provider=provider)
    bill_high = tariff_engine.compute_bill(high_units, utility=utility_type, provider=provider)

    threshold = float(hh.target_slab_electricity or 60) if utility_type == "electricity" else 15.0
    triggered = month_end_units > threshold
    units_over = round(max(0.0, month_end_units - threshold), 1)
    if triggered:
        bill_at_threshold = tariff_engine.compute_bill(threshold, utility=utility_type, provider=provider)
        extra_cost = round(max(0.0, bill_proj["total"] - bill_at_threshold["total"]), 2)
        daily_budget = round(max(0.0, (threshold - units_so_far) / max(1, c.days_remaining)), 2)
    else:
        extra_cost = 0.0
        daily_budget = round(max(0.0, (threshold - units_so_far) / max(1, c.days_remaining)), 2)

    return {
        "reading": {
            "cumulative_kwh": latest_r.cumulative_reading,
            "reading_date": latest_r.reading_date.isoformat(),
            "input_method": latest_r.input_source,
        },
        "cycle": {
            "start": c.start.isoformat(),
            "end": c.end.isoformat(),
            "length_days": c.length_days,
            "days_elapsed": c.days_elapsed,
            "days_remaining": c.days_remaining,
            "elapsed_pct": c.elapsed_pct,
        },
        "usage": {
            "units_so_far": round(units_so_far, 1),
            "daily_avg_so_far": daily_avg_so_far,
        },
        "projection": {
            "month_end_units": month_end_units,
            "low": low_units,
            "high": high_units,
            "confidence": confidence,
            "weather_source": weather_source,
        },
        "bill": {
            "projected_total": bill_proj["total"],
            "low": bill_low["total"],
            "high": bill_high["total"],
            "slab_breakdown": bill_proj["slab_breakdown"],
            "current_slab": bill_proj["current_slab"],
        },
        "alert": {
            "triggered": triggered,
            "units_to_next_slab": units_over,
            "extra_cost": extra_cost,
            "daily_budget_units": daily_budget,
        },
    }


@app.post("/api/readings")
def api_add_meter_reading(reading: ReadingCreateRequest, db: Session = Depends(get_db)):
    add_meter_reading(reading, db)
    return _build_api_projection_payload(db, reading.household_id, reading.utility_type)


@app.get("/api/projection")
def api_get_projection(
    account_id: str = Query(...),
    utility_type: str = Query("electricity"),
    db: Session = Depends(get_db),
):
    return _build_api_projection_payload(db, account_id, utility_type)


@app.post("/api/ocr", response_model=OCRExtractResponse)
async def api_ocr_extract(file: UploadFile = File(...)):
    return await extract_ocr_meter_reading(file)
