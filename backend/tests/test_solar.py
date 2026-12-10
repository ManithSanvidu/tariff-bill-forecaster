import sys
from pathlib import Path
from datetime import date
import pytest

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.services.solar import SolarSavingsCalculator
from app.tariff_engine.engine import TariffEngine


@pytest.fixture
def calculator():
    engine = TariffEngine(tariffs_dir=backend_dir / "tariffs")
    return SolarSavingsCalculator(tariff_engine=engine)


def test_solar_compare_schemes_returns_all_three(calculator):
    res = calculator.compare_schemes(
        monthly_usage_kwh=180.0,
        system_size_kwp=3.0,
        system_cost_lkr=900000.0,
        as_of_date=date(2023, 10, 1),
    )
    assert res["estimated_generation_kwh"] == 360.0
    assert len(res["schemes"]) == 3
    names = {s["scheme"] for s in res["schemes"]}
    assert names == {"net_metering", "net_accounting", "net_plus"}
    for s in res["schemes"]:
        assert s["monthly_savings_lkr"] > 0
        assert s["payback_years"] is not None and s["payback_years"] > 0


def test_net_accounting_beats_net_metering_when_exporting_excess(calculator):
    res = calculator.compare_schemes(
        monthly_usage_kwh=100.0,
        system_size_kwp=3.0,  # 360 kWh > 100 kWh usage -> 260 kWh exported
        system_cost_lkr=900000.0,
        as_of_date=date(2023, 10, 1),
    )
    nm = next(s for s in res["schemes"] if s["scheme"] == "net_metering")
    na = next(s for s in res["schemes"] if s["scheme"] == "net_accounting")
    assert na["monthly_savings_lkr"] > nm["monthly_savings_lkr"]
    assert na["payback_years"] < nm["payback_years"]
