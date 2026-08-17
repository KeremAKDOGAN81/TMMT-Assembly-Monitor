from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from time import time
from typing import Optional


class AndonLevel(str, Enum):
    GREEN = "green"
    YELLOW = "yellow"
    RED = "red"


@dataclass
class LineEvent:
    timestamp: float
    station_id: str
    event_type: str
    message: str
    andon_level: AndonLevel = AndonLevel.GREEN
    metadata: Optional[dict] = None

    @classmethod
    def create(cls, station_id: str, event_type: str, message: str, andon_level: AndonLevel = AndonLevel.GREEN, metadata: Optional[dict] = None) -> "LineEvent":
        return cls(timestamp=time(), station_id=station_id, event_type=event_type, message=message, andon_level=andon_level, metadata=metadata or {})

    def to_dict(self) -> dict:
        return {
            "timestamp": self.timestamp,
            "station_id": self.station_id,
            "event_type": self.event_type,
            "message": self.message,
            "andon_level": self.andon_level.value,
            "metadata": self.metadata or {},
        }