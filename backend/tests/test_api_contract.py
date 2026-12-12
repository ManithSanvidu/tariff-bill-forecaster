from datetime import date
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.api.routes import app
from app.tariff_engine.engine import TariffEngine


client = TestClient(app)


def test_slab_boundaries_decimal_compute_bill():
    engine = TariffEngine()
    b60 = engine.compute_bill(60.0, utility="electricity", provider="CEB")
    b61 = engine.compute_bill(61.0, utility="electricity", provider="CEB")
    assert b61["total"] > b60["total"]
    assert isinstance(b60["slab_breakdown"], list)
    assert len(b60["slab_breakdown"]) >= 1
    assert b60["current_slab"] != ""


def test_post_api_readings_with_mocked_open_meteo():
    mock_bundle = {
        "days": [
            {"date": "2026-12-01", "temp_mean": 28.0, "cdd": 3.0, "is_forecast": False},
            {"date": "2026-12-10", "temp_mean": 29.0, "cdd": 4.0, "is_forecast": True},
            {"date": "2026-12-11", "temp_mean": 29.5, "cdd": 4.5, "is_forecast": True},
        ],
        "weather_source": "open-meteo",
    }

    import uuid
    hh_id = f"CONTRACT_TEST_HH_{uuid.uuid4().hex[:8]}"

    with patch("app.api.routes.OpenMeteoClient.get_weather_bundle", return_value=mock_bundle):
        res = client.post(
            "/api/readings",
            json={
                "household_id": hh_id,
                "utility_type": "electricity",
                "cumulative_reading": 45.0,
                "reading_date": "2026-12-10",
                "input_source": "manual",
                "confirmed_by_user": True,
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["reading"]["cumulative_kwh"] == 45.0
        assert data["reading"]["reading_date"] == "2026-12-10"
        assert data["cycle"]["length_days"] == 31
        assert data["cycle"]["days_elapsed"] == 10
        assert data["cycle"]["days_remaining"] == 21
        assert data["usage"]["units_so_far"] == 45.0
        assert data["projection"]["month_end_units"] > 45.0
        assert data["projection"]["weather_source"] == "open-meteo"
        assert data["bill"]["projected_total"] > 0
        assert "slab_breakdown" in data["bill"]
        assert "triggered" in data["alert"]

        get_res = client.get(f"/api/projection?account_id={hh_id}&utility_type=electricity")
        assert get_res.status_code == 200
        assert get_res.json()["cycle"]["days_elapsed"] == 10
