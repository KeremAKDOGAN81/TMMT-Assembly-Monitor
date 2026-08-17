from __future__ import annotations

from dataclasses import dataclass


@dataclass
class OEEResult:
    availability: float
    performance: float
    quality: float
    oee: float

    def to_dict(self) -> dict:
        return {
            "availability": round(self.availability, 4),
            "performance": round(self.performance, 4),
            "quality": round(self.quality, 4),
            "oee": round(self.oee, 4),
            "oee_percent": round(self.oee * 100, 2),
        }


def calculate_oee(
    planned_production_time: float,
    downtime: float,
    ideal_cycle_time: float,
    total_units: int,
    good_units: int,
) -> OEEResult:
    operating_time = max(planned_production_time - downtime, 0.0)
    availability = operating_time / planned_production_time if planned_production_time else 0.0
    performance = (ideal_cycle_time * total_units) / operating_time if operating_time else 0.0
    performance = min(performance, 1.0)
    quality = good_units / total_units if total_units else 1.0
    oee = availability * performance * quality
    return OEEResult(
        availability=max(0.0, min(availability, 1.0)),
        performance=max(0.0, min(performance, 1.0)),
        quality=max(0.0, min(quality, 1.0)),
        oee=max(0.0, min(oee, 1.0)),
    )


def calculate_station_oee(station: dict, takt_time: float, planned_time: float = 3600.0) -> dict:
    total_units = station.get("units_processed", 0)
    defects = station.get("defects", 0)
    good_units = max(total_units - defects, 0)
    downtime = station.get("downtime_seconds", 0.0)
    ideal_cycle = station.get("target_cycle_time", takt_time)
    result = calculate_oee(
        planned_production_time=planned_time,
        downtime=downtime,
        ideal_cycle_time=ideal_cycle,
        total_units=total_units,
        good_units=good_units,
    )
    return {
        "station_id": station.get("id"),
        "station_name": station.get("name"),
        **result.to_dict(),
    }


def calculate_line_oee(stations: list[dict], takt_time: float, planned_time: float = 3600.0) -> dict:
    if not stations:
        empty = OEEResult(0, 0, 0, 0).to_dict()
        return {"line": empty, "stations": []}
    station_results = [calculate_station_oee(station, takt_time, planned_time) for station in stations]
    avg_oee = sum(item["oee"] for item in station_results) / len(station_results)
    avg_availability = sum(item["availability"] for item in station_results) / len(station_results)
    avg_performance = sum(item["performance"] for item in station_results) / len(station_results)
    avg_quality = sum(item["quality"] for item in station_results) / len(station_results)
    return {
        "line": {
            "availability": round(avg_availability, 4),
            "performance": round(avg_performance, 4),
            "quality": round(avg_quality, 4),
            "oee": round(avg_oee, 4),
            "oee_percent": round(avg_oee * 100, 2),
        },
        "stations": station_results,
    }