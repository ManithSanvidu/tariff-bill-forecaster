"""
Solar Savings Calculator for Sri Lankan Solar Schemes.

Compares Net Metering, Net Accounting, and Net Plus using the existing
TariffEngine for all LKR bill calculations.
"""

from datetime import date
from typing import Any, Dict, Optional

from app.tariff_engine.engine import TariffEngine


class SolarSavingsCalculator:
    """Compares solar schemes and estimates savings and payback periods."""

    # Typical Sri Lankan residential yield (~120 kWh/month per kWp)
    DEFAULT_MONTHLY_YIELD_PER_KWP = 120.0

    def __init__(self, tariff_engine: Optional[TariffEngine] = None):
        self.tariff_engine = tariff_engine or TariffEngine()

    def compare_schemes(
        self,
        monthly_usage_kwh: float,
        system_size_kwp: float,
        system_cost_lkr: float = 0.0,
        export_rate_lkr: float = 37.0,
        monthly_yield_per_kwp: Optional[float] = None,
        provider: str = "CEB",
        as_of_date: Optional[date] = None,
    ) -> Dict[str, Any]:
        """
        Compare Net Metering, Net Accounting, and Net Plus for a household.

        All LKR bill amounts are computed via TariffEngine.
        """
        usage = max(0.0, float(monthly_usage_kwh))
        kwp = max(0.0, float(system_size_kwp))
        yield_rate = monthly_yield_per_kwp or self.DEFAULT_MONTHLY_YIELD_PER_KWP
        generated_kwh = round(kwp * yield_rate, 2)
        calc_date = as_of_date or date.today()

        baseline_bill = self.tariff_engine.price(
            usage, as_of_date=calc_date, utility="electricity", provider=provider
        ).total_bill

        net_import_kwh = max(0.0, usage - generated_kwh)
        exported_kwh = max(0.0, generated_kwh - usage)

        net_import_bill = self.tariff_engine.price(
            net_import_kwh, as_of_date=calc_date, utility="electricity", provider=provider
        ).total_bill

        # 1. Net Metering: excess kWh carried forward (no cash payout)
        nm_savings = max(0.0, baseline_bill - net_import_bill)

        # 2. Net Accounting: excess kWh paid at export_rate_lkr
        na_net_bill = net_import_bill - (exported_kwh * export_rate_lkr)
        na_savings = max(0.0, baseline_bill - na_net_bill)

        # 3. Net Plus: full consumption billed, all generation paid at export_rate_lkr
        np_credit = generated_kwh * export_rate_lkr
        np_savings = max(0.0, np_credit)

        def _build_scheme(name: str, label: str, monthly_bill: float, monthly_savings: float) -> Dict[str, Any]:
            annual_savings = round(monthly_savings * 12.0, 2)
            payback = (
                round(system_cost_lkr / annual_savings, 1)
                if system_cost_lkr > 0 and annual_savings > 0
                else None
            )
            return {
                "scheme": name,
                "label": label,
                "estimated_monthly_bill_lkr": round(monthly_bill, 2),
                "monthly_savings_lkr": round(monthly_savings, 2),
                "annual_savings_lkr": annual_savings,
                "payback_years": payback,
            }

        schemes = [
            _build_scheme("net_metering", "Net Metering", net_import_bill, nm_savings),
            _build_scheme("net_accounting", "Net Accounting", na_net_bill, na_savings),
            _build_scheme("net_plus", "Net Plus", baseline_bill - np_credit, np_savings),
        ]

        return {
            "monthly_usage_kwh": round(usage, 2),
            "system_size_kwp": round(kwp, 2),
            "estimated_generation_kwh": generated_kwh,
            "baseline_monthly_bill_lkr": round(baseline_bill, 2),
            "schemes": schemes,
        }
