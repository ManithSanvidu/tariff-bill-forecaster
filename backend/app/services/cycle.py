"""
Pure billing-cycle calculation logic.
Computes cycle_start, cycle_end, cycle_length_days, days_elapsed,
days_remaining, and cycle_elapsed_pct from a reading_date and billing_day.
"""

from dataclasses import dataclass
from datetime import date, timedelta
import calendar


@dataclass(frozen=True)
class CycleInfo:
    start: date
    end: date
    length_days: int
    days_elapsed: int
    days_remaining: int
    elapsed_pct: float


def _clamp_day(year: int, month: int, billing_day: int) -> date:
    """Return a valid date in (year, month) clamping billing_day to the month's last day."""
    last_day = calendar.monthrange(year, month)[1]
    return date(year, month, min(billing_day, last_day))


def compute_cycle(reading_date: date, billing_day: int = 1) -> CycleInfo:
    """
    Compute billing cycle boundaries and elapsed metrics for `reading_date`
    given `billing_day` (1..31, default 1).

    - cycle_start = most recent occurrence of billing_day on or before reading_date
    - cycle_end   = next occurrence of billing_day minus 1 day
    - length_days = (cycle_end - cycle_start).days + 1
    - days_elapsed = (reading_date - cycle_start).days + 1 (inclusive)
    - days_remaining = length_days - days_elapsed
    - elapsed_pct = days_elapsed / length_days
    """
    if not (1 <= billing_day <= 31):
        raise ValueError(f"billing_day must be between 1 and 31, got {billing_day}")

    candidate_start = _clamp_day(reading_date.year, reading_date.month, billing_day)
    if candidate_start <= reading_date:
        cycle_start = candidate_start
        if reading_date.month == 12:
            next_year, next_month = reading_date.year + 1, 1
        else:
            next_year, next_month = reading_date.year, reading_date.month + 1
        next_billing = _clamp_day(next_year, next_month, billing_day)
    else:
        if reading_date.month == 1:
            prev_year, prev_month = reading_date.year - 1, 12
        else:
            prev_year, prev_month = reading_date.year, reading_date.month - 1
        cycle_start = _clamp_day(prev_year, prev_month, billing_day)
        next_billing = candidate_start

    cycle_end = next_billing - timedelta(days=1)
    length_days = (cycle_end - cycle_start).days + 1
    days_elapsed = (reading_date - cycle_start).days + 1
    days_remaining = max(0, length_days - days_elapsed)
    elapsed_pct = round(days_elapsed / length_days, 4)

    return CycleInfo(
        start=cycle_start,
        end=cycle_end,
        length_days=length_days,
        days_elapsed=days_elapsed,
        days_remaining=days_remaining,
        elapsed_pct=elapsed_pct,
    )
