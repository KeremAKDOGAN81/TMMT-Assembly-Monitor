from __future__ import annotations

from dataclasses import dataclass


@dataclass
class BottleneckResult:
    station_id: str
    station_name: str
    average_cycle_time: float
    target_cycle_time: float
    gap_seconds: float
    kaizen_suggestion: str

    def to_dict(self) -> dict:
        return {
            "station_id": self.station_id,
            "station_name": self.station_name,
            "average_cycle_time": round(self.average_cycle_time, 2),
            "target_cycle_time": round(self.target_cycle_time, 2),
            "gap_seconds": round(self.gap_seconds, 2),
            "kaizen_suggestion": self.kaizen_suggestion,
        }


def analyze_bottleneck(stations: list[dict]) -> dict:
    if not stations:
        return {"bottleneck": None, "ranking": []}
    ranked = sorted(
        stations,
        key=lambda station: station.get("average_cycle_time", 0) - station.get("target_cycle_time", 0),
        reverse=True,
    )
    worst = ranked[0]
    gap = worst.get("average_cycle_time", 0) - worst.get("target_cycle_time", 0)
    suggestion = _build_kaizen_suggestion(worst, gap)
    bottleneck = BottleneckResult(
        station_id=worst["id"],
        station_name=worst["name"],
        average_cycle_time=worst.get("average_cycle_time", 0),
        target_cycle_time=worst.get("target_cycle_time", 0),
        gap_seconds=gap,
        kaizen_suggestion=suggestion,
    )
    ranking = [
        {
            "station_id": station["id"],
            "station_name": station["name"],
            "gap_seconds": round(station.get("average_cycle_time", 0) - station.get("target_cycle_time", 0), 2),
        }
        for station in ranked
    ]
    return {"bottleneck": bottleneck.to_dict(), "ranking": ranking}


def _build_kaizen_suggestion(station: dict, gap: float) -> str:
    name = station.get("name", "Station")
    if station.get("id") == "phev_battery":
        return (
            f"Review PHEV checklist execution at {name}; prioritize HV connector torque "
            "and insulation resistance verification to reduce rework."
        )
    if gap <= 0:
        return f"No major bottleneck at {name}; maintain standard work and monitor takt compliance."
    if station.get("downtime_seconds", 0) > 60:
        return (
            f"Implement preventive maintenance and SMED activities at {name}; "
            f"current cycle gap is {gap:.1f}s above target."
        )
    return (
        f"Balance workload and reduce non-value-added motion at {name}; "
        f"current cycle gap is {gap:.1f}s above target."
    )