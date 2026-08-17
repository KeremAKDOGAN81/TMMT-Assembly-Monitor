from __future__ import annotations

from dataclasses import dataclass, field
from time import time
from typing import Iterator

from simulator.events import AndonLevel, LineEvent
from simulator.station import Station, StationConfig, StationStatus

DEFAULT_STATIONS = [
    StationConfig("press", "Pres", target_cycle_time=12.0, defect_rate=0.015),
    StationConfig("welding", "Kaynak", target_cycle_time=18.0, defect_rate=0.025),
    StationConfig("paint", "Boya", target_cycle_time=22.0, defect_rate=0.02),
    StationConfig("assembly", "Montaj", target_cycle_time=28.0, defect_rate=0.035, downtime_probability=0.015),
    StationConfig("quality", "Kalite", target_cycle_time=15.0, defect_rate=0.01),
    StationConfig("phev_battery", "PHEV Batarya", target_cycle_time=20.0, defect_rate=0.018, jidoka_defect_threshold=0.06),
]

PHEV_CHECKLIST = [
    "HV connector torque check",
    "Cell voltage balance verification",
    "Thermal sensor calibration",
    "Insulation resistance test",
    "BMS firmware handshake",
]


@dataclass
class LineSnapshot:
    timestamp: float
    takt_time: float
    line_running: bool
    stations: list[dict]
    events: list[dict]
    units_completed: int

    def to_dict(self) -> dict:
        return {
            "timestamp": self.timestamp,
            "takt_time": self.takt_time,
            "line_running": self.line_running,
            "stations": self.stations,
            "events": self.events,
            "units_completed": self.units_completed,
        }


@dataclass
class AssemblyLine:
    takt_time: float = 30.0
    stations: list[Station] = field(default_factory=list)
    events: list[LineEvent] = field(default_factory=list)
    units_completed: int = 0
    line_running: bool = True
    _current_index: int = 0

    @classmethod
    def create_default(cls, takt_time: float = 30.0) -> "AssemblyLine":
        stations = []
        for config in DEFAULT_STATIONS:
            station = Station(config=config)
            if config.id == "phev_battery":
                station.checklist = PHEV_CHECKLIST.copy()
            stations.append(station)
        return cls(takt_time=takt_time, stations=stations)

    def tick(self) -> LineSnapshot:
        now = time()
        new_events: list[LineEvent] = []
        if not self.line_running:
            return self._snapshot(now, new_events)

        station = self.stations[self._current_index]
        result = station.process_unit(self.takt_time, now)

        if station.status == StationStatus.JIDOKA_STOP:
            self.line_running = False
            new_events.append(LineEvent.create(station.config.id, "jidoka_stop", f"Jidoka stop at {station.config.name}", AndonLevel.RED, {"defect_rate": station.defect_rate}))

        if station.status == StationStatus.DOWN:
            new_events.append(LineEvent.create(station.config.id, "downtime", f"Downtime detected at {station.config.name}", AndonLevel.YELLOW))

        if result.get("processed"):
            if not result.get("takt_ok"):
                new_events.append(LineEvent.create(station.config.id, "takt_miss", f"Takt time missed at {station.config.name}", AndonLevel.YELLOW, {"cycle_time": result["cycle_time"], "takt_time": self.takt_time}))
            if result.get("defect"):
                level = AndonLevel.YELLOW if station.defect_rate < station.config.jidoka_defect_threshold else AndonLevel.RED
                new_events.append(LineEvent.create(station.config.id, "defect", f"Defect recorded at {station.config.name}", level, {"defect_rate": station.defect_rate}))

        self._current_index = (self._current_index + 1) % len(self.stations)
        if self._current_index == 0 and result.get("processed"):
            self.units_completed += 1

        self.events.extend(new_events)
        self.events = self.events[-100:]
        return self._snapshot(now, new_events)

    def run(self, steps: int) -> Iterator[LineSnapshot]:
        for _ in range(steps):
            yield self.tick()

    def reset_jidoka(self, station_id: str | None = None) -> None:
        targets = self.stations if station_id is None else [s for s in self.stations if s.config.id == station_id]
        for station in targets:
            if station.status == StationStatus.JIDOKA_STOP:
                station.reset_jidoka()
        self.line_running = True
        self.events.append(LineEvent.create(station_id or "line", "jidoka_reset", "Jidoka condition cleared, line restarted", AndonLevel.GREEN))

    def inject_scenario(self, scenario: str) -> None:
        if scenario == "bottleneck":
            assembly = next(s for s in self.stations if s.config.id == "assembly")
            assembly.config.target_cycle_time = 35.0
            assembly.config.downtime_probability = 0.04
        elif scenario == "jidoka":
            quality = next(s for s in self.stations if s.config.id == "quality")
            quality.defects = max(quality.defects, 3)
            quality.units_processed = max(quality.units_processed, 10)
            quality.status = StationStatus.JIDOKA_STOP
            quality.jidoka_triggered = True
            self.line_running = False
        elif scenario == "spc_drift":
            paint = next(s for s in self.stations if s.config.id == "paint")
            paint.config.target_cycle_time = 26.0
            paint.config.defect_rate = 0.06

    def _snapshot(self, now: float, new_events: list[LineEvent]) -> LineSnapshot:
        return LineSnapshot(
            timestamp=now,
            takt_time=self.takt_time,
            line_running=self.line_running,
            stations=[station.to_dict() for station in self.stations],
            events=[event.to_dict() for event in new_events],
            units_completed=self.units_completed,
        )