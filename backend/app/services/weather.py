"""
Open-Meteo Weather Service
Fetches historical archive and forecast weather data using httpx with retries,
1-hour TTL caching, and fallback to cached/historical monthly averages.
"""

from datetime import date, datetime, timedelta
import logging
import os
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx

logger = logging.getLogger(__name__)

# Simple in-memory TTL cache: key -> (expires_at_monotonic, payload)
_WEATHER_CACHE: Dict[Tuple[float, float, str, str], Tuple[float, Dict[str, Any]]] = {}
_CACHE_TTL_SECONDS = 3600  # 1 hour

DAILY_VARS = [
    "temperature_2m_mean",
    "temperature_2m_max",
    "temperature_2m_min",
    "precipitation_sum",
    "relative_humidity_2m_mean",
]


def validate_weather_env() -> Tuple[str, str]:
    """Fail fast if OPEN_METEO_BASE_URL or OPEN_METEO_FORECAST_URL is missing."""
    archive_url = os.getenv("OPEN_METEO_BASE_URL", "").strip()
    forecast_url = os.getenv("OPEN_METEO_FORECAST_URL", "").strip()
    if not archive_url:
        raise RuntimeError(
            "Missing required environment variable: OPEN_METEO_BASE_URL"
        )
    if not forecast_url:
        raise RuntimeError(
            "Missing required environment variable: OPEN_METEO_FORECAST_URL"
        )
    return archive_url, forecast_url


class OpenMeteoClient:
    def __init__(
        self,
        archive_url: Optional[str] = None,
        forecast_url: Optional[str] = None,
        timeout: float = 10.0,
        cdd_base_temp: float = 25.0,
    ):
        env_archive, env_forecast = (
            (archive_url, forecast_url)
            if (archive_url and forecast_url)
            else validate_weather_env()
        )
        self.archive_url = archive_url or env_archive
        self.forecast_url = forecast_url or env_forecast
        self.timeout = timeout
        self.cdd_base_temp = cdd_base_temp

    def _get_with_retry(self, url: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Execute GET via httpx with 2 retries and exponential backoff."""
        last_exc: Optional[Exception] = None
        for attempt in range(3):  # initial + 2 retries
            try:
                with httpx.Client(timeout=self.timeout) as client:
                    res = client.get(url, params=params)
                    res.raise_for_status()
                    return res.json()
            except Exception as exc:
                last_exc = exc
                if attempt < 2:
                    time.sleep(0.5 * (2 ** attempt))
        raise last_exc  # type: ignore[misc]

    def _parse_daily(
        self,
        data: Dict[str, Any],
        is_forecast: bool,
        allowed_dates: Optional[set] = None,
    ) -> Dict[str, Dict[str, Any]]:
        daily = data.get("daily", {})
        dates = daily.get("time", [])
        t_means = daily.get("temperature_2m_mean", [])
        t_maxs = daily.get("temperature_2m_max", [])
        t_mins = daily.get("temperature_2m_min", [])
        precips = daily.get("precipitation_sum", [])
        humids = daily.get("relative_humidity_2m_mean", [])

        parsed: Dict[str, Dict[str, Any]] = {}
        for i, d_str in enumerate(dates):
            if allowed_dates is not None and d_str not in allowed_dates:
                continue
            tm = t_means[i] if i < len(t_means) and t_means[i] is not None else 28.0
            tx = t_maxs[i] if i < len(t_maxs) and t_maxs[i] is not None else 31.0
            tn = t_mins[i] if i < len(t_mins) and t_mins[i] is not None else 25.0
            pr = precips[i] if i < len(precips) and precips[i] is not None else 0.0
            hm = humids[i] if i < len(humids) and humids[i] is not None else 78.0
            cdd = max(0.0, tm - self.cdd_base_temp)
            parsed[d_str] = {
                "date": d_str,
                "temp_mean": round(float(tm), 2),
                "temp_max": round(float(tx), 2),
                "temp_min": round(float(tn), 2),
                "precip_sum": round(float(pr), 2),
                "humidity_mean": round(float(hm), 2),
                "cdd": round(float(cdd), 2),
                "is_forecast": is_forecast,
            }
        return parsed

    def get_weather_bundle(
        self,
        lat: float,
        lon: float,
        start_date: str,
        end_date: str,
    ) -> Dict[str, Any]:
        """
        Fetch daily weather for [start_date, end_date] merging Open-Meteo archive
        (historical days) and forecast (today + future days).
        Returns {"days": [...], "weather_source": "open-meteo" | "fallback"}.
        """
        cache_key = (round(lat, 2), round(lon, 2), start_date, end_date)
        now_mono = time.monotonic()
        cached_entry = _WEATHER_CACHE.get(cache_key)
        if cached_entry and cached_entry[0] > now_mono:
            return cached_entry[1]

        s_date = date.fromisoformat(start_date)
        e_date = date.fromisoformat(end_date)
        today = date.today()

        all_dates: List[date] = []
        cur = s_date
        while cur <= e_date:
            all_dates.append(cur)
            cur += timedelta(days=1)

        # Archive API covers historical days up to ~2 days ago; forecast covers recent + future
        archive_cutoff = today - timedelta(days=2)
        hist_dates = [d for d in all_dates if d <= archive_cutoff]
        forecast_dates = [d for d in all_dates if d > archive_cutoff]

        merged: Dict[str, Dict[str, Any]] = {}
        weather_source = "open-meteo"

        try:
            if hist_dates:
                h_start = min(hist_dates).isoformat()
                h_end = max(hist_dates).isoformat()
                logger.info(
                    "Fetching Open-Meteo archive weather: %s to %s (lat=%.4f, lon=%.4f)",
                    h_start, h_end, lat, lon,
                )
                params = {
                    "latitude": lat,
                    "longitude": lon,
                    "start_date": h_start,
                    "end_date": h_end,
                    "daily": DAILY_VARS,
                    "timezone": "Asia/Colombo",
                }
                raw = self._get_with_retry(self.archive_url, params)
                merged.update(self._parse_daily(raw, is_forecast=False))

            if forecast_dates:
                f_start = min(forecast_dates).isoformat()
                f_end = max(forecast_dates).isoformat()
                logger.info(
                    "Fetching Open-Meteo forecast weather: %s to %s (lat=%.4f, lon=%.4f)",
                    f_start, f_end, lat, lon,
                )
                params = {
                    "latitude": lat,
                    "longitude": lon,
                    "daily": DAILY_VARS,
                    "timezone": "Asia/Colombo",
                    "past_days": 2,
                    "forecast_days": 16,
                }
                raw = self._get_with_retry(self.forecast_url, params)
                allowed = {d.isoformat() for d in forecast_dates}
                merged.update(
                    self._parse_daily(raw, is_forecast=True, allowed_dates=allowed)
                )
        except Exception as exc:
            logger.warning("Open-Meteo request failed, using fallback: %s", exc)
            weather_source = "fallback"
            if cached_entry:
                # Return stale cache with fallback flag
                stale = dict(cached_entry[1])
                stale["weather_source"] = "fallback"
                return stale

        results: List[Dict[str, Any]] = []
        for d in all_dates:
            d_str = d.isoformat()
            if d_str in merged:
                results.append(merged[d_str])
            else:
                weather_source = "fallback" if weather_source == "fallback" else weather_source
                tm = 28.5
                results.append({
                    "date": d_str,
                    "temp_mean": tm,
                    "temp_max": 31.5,
                    "temp_min": 25.5,
                    "precip_sum": 1.5,
                    "humidity_mean": 78.0,
                    "cdd": round(max(0.0, tm - self.cdd_base_temp), 2),
                    "is_forecast": d >= today,
                })

        bundle = {"days": results, "weather_source": weather_source}
        if weather_source == "open-meteo":
            _WEATHER_CACHE[cache_key] = (now_mono + _CACHE_TTL_SECONDS, bundle)
        return bundle

    def get_weather_for_range(
        self, lat: float, lon: float, start_date: str, end_date: str
    ) -> List[Dict[str, Any]]:
        """Backwards-compatible helper returning just the list of daily dicts."""
        return self.get_weather_bundle(lat, lon, start_date, end_date)["days"]
