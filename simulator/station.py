from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from random import gauss, random
from typing import Optional


class StationStatus(str, Enum):
    RUNNING = "running"
    IDLE = "idle"
    DOWN = "down"
    JIDOKA_STOP = "jidoka_stop"


@dataclass
class StationConfig:
    id: str
    name: str
    target_cycle_time: float
    defect_rate: float = 0.02
    downtime_probability: float = 0.01
    jidoka_defect_threshold: float = 0.08


@dataclass
class Station:
    config: StationConfig
    status: StationStatus = StationStatus.RUNNING
    units_processed: int = 0
    defects: int = 0
    downtime_seconds: float = 0.0
    last_cycle_time: float = 0.0
    total_cycle_time: float = 0.0
    jidoka_triggered: bool = False
    checklist: list[str] = field(default_factory=list)
    _down_until: Optional[float] = None

    @property
    def defect_rate(self) -> float:
        if self.units_processed == 0:
            return 0.0
        return self.defects / self.units_processed

    @property
    def average_cycle_time(self) -> float:
        if self.units_processed == 0:
            return 0.0
        return self.total_cycle_time / self.units_processed

    def process_unit(self, takt_time: float, now: float) -> dict:
        if self._down_until and now < self._down_until:
            self.status = StationStatus.DOWN
            return {"processed": False, "defect": False, "cycle_time": 0.0}
        if self.status == StationStatus.JIDOKA_STOP:
            return {"processed": False, "defect": False, "cycle_time": 0.0}

        self.status = StationStatus.RUNNING
        variation = gauss(0, self.config.target_cycle_time * 0.08)
        cycle_time = max(0.5, self.config.target_cycle_time + variation)
        self.last_cycle_time = cycle_time
        self.total_cycle_time += cycle_time
        self.units_processed += 1

        defect = random() < self.config.defect_rate
        if defect:
            self.defects += 1
            if self.defect_rate >= self.config.jidoka_defect_threshold:
                self.status = StationStatus.JIDOKA_STOP
                self.jidoka_triggered = True

        if random() < self.config.downtime_probability:
            downtime = gauss(8, 2)
            self.downtime_seconds += max(2.0, downtime)
            self._down_until = now + max(2.0, downtime)
            self.status = StationStatus.DOWN

        return {"processed": True, "defect": defect, "cycle_time": cycle_time, "takt_ok": cycle_time <= takt_time}

    def reset_jidoka(self) -> None:
        self.status = StationStatus.RUNNING
        self.jidoka_triggered = False

    def to_dict(self) -> dict:
        return {
            "id": self.config.id,
            "name": self.config.name,
            "status": self.status.value,
            "units_processed": self.units_processed,
            "defects": self.defects,
            "defect_rate": round(self.defect_rate, 4),
            "average_cycle_time": round(self.average_cycle_time, 2),
            "last_cycle_time": round(self.last_cycle_time, 2),
            "target_cycle_time": self.config.target_cycle_time,
            "downtime_seconds": round(self.downtime_seconds, 1),
            "jidoka_triggered": self.jidoka_triggered,
            "checklist": self.checklist,
        }