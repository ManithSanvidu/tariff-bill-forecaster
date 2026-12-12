import sys
from pathlib import Path
import pytest

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.services.anomaly import UsageAnomalyDetector


@pytest.fixture
def detector():
    return UsageAnomalyDetector()


def test_sparse_history_returns_no_anomalies(detector):
    res = detector.detect([
        {"date": "2026-01-01", "daily_units": 3.0},
        {"date": "2026-01-02", "daily_units": 9.0},
    ])
    assert res["anomalies"] == []


def test_normal_variation_not_flagged(detector):
    res = detector.detect([
        {"date": "2026-01-01", "daily_units": 3.0},
        {"date": "2026-01-02", "daily_units": 3.4},
        {"date": "2026-01-03", "daily_units": 2.8},
        {"date": "2026-01-04", "daily_units": 3.2},
    ])
    assert res["baseline_daily_units"] == 3.1
    assert res["anomalies"] == []


def test_high_spike_is_flagged_with_severity(detector):
    res = detector.detect([
        {"date": "2026-01-01", "daily_units": 3.0},
        {"date": "2026-01-02", "daily_units": 3.2},
        {"date": "2026-01-03", "daily_units": 3.1},
        {"date": "2026-01-04", "daily_units": 7.5},
    ])
    assert len(res["anomalies"]) == 1
    a = res["anomalies"][0]
    assert a["date"] == "2026-01-04"
    assert a["severity"] == "high"
    assert a["pct_above_baseline"] > 100.0
