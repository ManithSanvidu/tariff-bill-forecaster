"""
Appliance-Use Disaggregation Estimator.

Estimates how electricity consumption (kWh) is distributed across major
Sri Lankan household appliance groups. Estimates ONLY units (kWh) — never
calculates LKR bills directly (bill calculation stays in TariffEngine).
"""

from typing import Dict, Any, List, Optional


class ApplianceDisaggregator:
    """Estimates kWh breakdown across major household appliance groups."""

    DEFAULT_WEIGHTS = {
        "refrigeration_always_on": 0.35,
        "water_heating_cooking": 0.25,
        "lighting_electronics_other": 0.40,
    }

    def estimate(
        self,
        total_units: float,
        weather_driven_units: float = 0.0,
        appliance_profile: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Disaggregate total electricity units (kWh) into appliance groups.

        Args:
            total_units: Total consumption in kWh for the period.
            weather_driven_units: Weather-driven kWh (e.g. from CDD).
            appliance_profile: Optional dict with booleans like
                `has_ac`, `has_electric_water_heater`.
        """
        total = max(0.0, float(total_units))
        if total == 0.0:
            groups = [
                {"group": "cooling_ac", "label": "Cooling & AC", "units_kwh": 0.0, "share_pct": 0.0},
                {"group": "refrigeration_always_on", "label": "Refrigeration & Always-On", "units_kwh": 0.0, "share_pct": 0.0},
                {"group": "water_heating_cooking", "label": "Water Heating & Cooking", "units_kwh": 0.0, "share_pct": 0.0},
                {"group": "lighting_electronics_other", "label": "Lighting, Fans & Electronics", "units_kwh": 0.0, "share_pct": 0.0},
            ]
            return {"total_units_kwh": 0.0, "groups": groups}

        profile = appliance_profile or {}
        has_ac = profile.get("has_ac", weather_driven_units > 0.0)
        has_water_heater = profile.get("has_electric_water_heater", True)

        # Cooling / AC comes from weather-driven units, bounded by total_units
        cooling_units = min(total, max(0.0, float(weather_driven_units)))
        if has_ac and cooling_units == 0.0:
            cooling_units = round(total * 0.10, 2)

        remaining = max(0.0, total - cooling_units)

        weights = dict(self.DEFAULT_WEIGHTS)
        if not has_water_heater:
            weights["water_heating_cooking"] = 0.10
            weights["lighting_electronics_other"] = 0.55

        weight_sum = sum(weights.values())
        refrig_units = remaining * (weights["refrigeration_always_on"] / weight_sum)
        heating_units = remaining * (weights["water_heating_cooking"] / weight_sum)
        other_units = remaining - refrig_units - heating_units

        raw_groups: List[Dict[str, Any]] = [
            {"group": "cooling_ac", "label": "Cooling & AC", "units_kwh": cooling_units},
            {"group": "refrigeration_always_on", "label": "Refrigeration & Always-On", "units_kwh": refrig_units},
            {"group": "water_heating_cooking", "label": "Water Heating & Cooking", "units_kwh": heating_units},
            {"group": "lighting_electronics_other", "label": "Lighting, Fans & Electronics", "units_kwh": other_units},
        ]

        groups = []
        for g in raw_groups:
            u = round(g["units_kwh"], 2)
            pct = round((u / total) * 100.0, 1)
            groups.append({
                "group": g["group"],
                "label": g["label"],
                "units_kwh": u,
                "share_pct": pct,
            })

        return {
            "total_units_kwh": round(total, 2),
            "groups": groups,
        }
