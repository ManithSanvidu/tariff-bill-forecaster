from datetime import date
import pytest
from app.services.cycle import compute_cycle


def test_dec_10_2026_billing_day_1():
    c = compute_cycle(date(2026, 12, 10), billing_day=1)
    assert c.start == date(2026, 12, 1)
    assert c.end == date(2026, 12, 31)
    assert c.length_days == 31
    assert c.days_elapsed == 10
    assert c.days_remaining == 21
    assert c.elapsed_pct == round(10 / 31, 4)


def test_dec_10_2026_billing_day_15():
    c = compute_cycle(date(2026, 12, 10), billing_day=15)
    assert c.start == date(2026, 11, 15)
    assert c.end == date(2026, 12, 14)
    assert c.length_days == 30
    assert c.days_elapsed == 26
    assert c.days_remaining == 4
    assert c.elapsed_pct == round(26 / 30, 4)


def test_leap_year_feb():
    c = compute_cycle(date(2024, 2, 29), billing_day=1)
    assert c.start == date(2024, 2, 1)
    assert c.end == date(2024, 2, 29)
    assert c.length_days == 29
    assert c.days_elapsed == 29
    assert c.days_remaining == 0


def test_reading_on_billing_day():
    c = compute_cycle(date(2026, 12, 15), billing_day=15)
    assert c.start == date(2026, 12, 15)
    assert c.end == date(2027, 1, 14)
    assert c.length_days == 31
    assert c.days_elapsed == 1
    assert c.days_remaining == 30


def test_year_rollover():
    c = compute_cycle(date(2027, 1, 5), billing_day=15)
    assert c.start == date(2026, 12, 15)
    assert c.end == date(2027, 1, 14)
    assert c.length_days == 31
    assert c.days_elapsed == 22
    assert c.days_remaining == 9
