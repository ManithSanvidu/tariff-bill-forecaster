import sys
from pathlib import Path
import pytest

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.ml.disaggregator import ApplianceDisaggregator


@pytest.fixture
def disaggregator():
    return ApplianceDisaggregator()


def test_zero_units_returns_zero_breakdown(disaggregator):
    res = disaggregator.estimate(total_units=0.0, weather_driven_units=0.0)
    assert res["total_units_kwh"] == 0.0
    assert all(g["units_kwh"] == 0.0 for g in res["groups"])
    assert all(g["share_pct"] == 0.0 for g in res["groups"])


def test_disaggregation_sums_to_total_units(disaggregator):
    res = disaggregator.estimate(total_units=120.0, weather_driven_units=24.0)
    assert res["total_units_kwh"] == 120.0
    summed = sum(g["units_kwh"] for g in res["groups"])
    assert abs(summed - 120.0) <= 0.05

    cooling = next(g for g in res["groups"] if g["group"] == "cooling_ac")
    assert cooling["units_kwh"] == 24.0
    assert cooling["share_pct"] == 20.0


def test_weather_units_clamped_to_total_units(disaggregator):
    res = disaggregator.estimate(total_units=50.0, weather_driven_units=80.0)
    cooling = next(g for g in res["groups"] if g["group"] == "cooling_ac")
    assert cooling["units_kwh"] == 50.0
    assert sum(g["units_kwh"] for g in res["groups"]) == 50.0


def test_profile_without_electric_water_heater_reduces_heating_share(disaggregator):
    with_heater = disaggregator.estimate(
        total_units=100.0,
        weather_driven_units=0.0,
        appliance_profile={"has_ac": False, "has_electric_water_heater": True},
    )
    without_heater = disaggregator.estimate(
        total_units=100.0,
        weather_driven_units=0.0,
        appliance_profile={"has_ac": False, "has_electric_water_heater": False},
    )
    h_with = next(g for g in with_heater["groups"] if g["group"] == "water_heating_cooking")
    h_without = next(g for g in without_heater["groups"] if g["group"] == "water_heating_cooking")
    assert h_without["units_kwh"] < h_with["units_kwh"]
