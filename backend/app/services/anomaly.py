"""
Unusual-Usage (Anomaly) Detector.

Detects abnormal spikes in daily utility consumption compared to a
household's own historical baseline. Operates strictly on consumption units.
"""

from statistics import median
from typing import Any, Dict, List


class UsageAnomalyDetector:
    """Flags unusual daily consumption spikes relative to household baseline."""

    def __init__(self, spike_ratio: float = 1.5, min_delta_units: float = 1.0):
        self.spike_ratio = spike_ratio
        self.min_delta_units = min_delta_units

    def detect(self, intervals: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyze daily consumption intervals and return detected anomalies.

        Args:
            intervals: List of dicts with `date` (str or date) and `daily_units` (float).
        """
        valid = [
            {"date": str(item["date"]), "daily_units": max(0.0, float(item["daily_units"]))}
            for item in intervals
            if item.get("daily_units") is not None
        ]

        if len(valid) < 3:
            return {
                "baseline_daily_units": round(median([v["daily_units"] for v in valid]), 2) if valid else 0.0,
                "anomalies": [],
            }

        baseline = median([v["daily_units"] for v in valid])
        anomalies: List[Dict[str, Any]] = []

        for item in valid:
            daily = item["daily_units"]
            delta = daily - baseline
            if baseline > 0:
                ratio = daily / baseline
                pct_above = round((ratio - 1.0) * 100.0, 1)
            else:
                ratio = float("inf") if daily > 0 else 1.0
                pct_above = 100.0 if daily > 0 else 0.0

            if ratio >= self.spike_ratio and delta >= self.min_delta_units:
                severity = "high" if ratio >= 2.0 else "medium"
                anomalies.append({
                    "date": item["date"],
                    "daily_units": round(daily, 2),
                    "baseline_daily_units": round(baseline, 2),
                    "pct_above_baseline": pct_above,
                    "severity": severity,
                    "reason": f"Daily usage ({daily:.1f} units) is {pct_above:.0f}% above your typical {baseline:.1f} units/day.",
                })

        return {
            "baseline_daily_units": round(baseline, 2),
            "anomalies": anomalies,
        }
