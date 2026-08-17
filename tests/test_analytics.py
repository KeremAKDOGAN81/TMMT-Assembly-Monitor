from analytics.bottleneck import analyze_bottleneck
from analytics.oee import calculate_oee
from analytics.spc import build_spc_series, evaluate_andon_level


def test_calculate_oee():
    result = calculate_oee(
        planned_production_time=3600,
        downtime=300,
        ideal_cycle_time=20,
        total_units=150,
        good_units=145,
    )
    assert 0 <= result.oee <= 1
    assert result.quality == 145 / 150


def test_build_spc_series():
    values = [10, 10, 10, 10, 10, 10]
    series = build_spc_series(values)
    assert len(series["xbar"]) == 6
    assert series["summary"]["center"] == 10


def test_analyze_bottleneck():
    stations = [
        {"id": "assembly", "name": "Montaj", "average_cycle_time": 34, "target_cycle_time": 28, "downtime_seconds": 90},
        {"id": "paint", "name": "Boya", "average_cycle_time": 22, "target_cycle_time": 22, "downtime_seconds": 10},
    ]
    result = analyze_bottleneck(stations)
    assert result["bottleneck"]["station_id"] == "assembly"


def test_evaluate_andon_level():
    assert evaluate_andon_level(80, 0.01, False) == "green"
    assert evaluate_andon_level(70, 0.05, False) == "yellow"
    assert evaluate_andon_level(55, 0.02, True) == "red"