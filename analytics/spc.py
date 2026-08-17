from __future__ import annotations

from dataclasses import dataclass

import numpy as np


@dataclass
class SPCPoint:
    index: int
    value: float
    ucl: float
    lcl: float
    center: float
    out_of_control: bool


def build_spc_series(values: list[float]) -> dict:
    if not values:
        return {"xbar": [], "r_chart": [], "summary": {}}
    arr = np.array(values, dtype=float)
    center = float(np.mean(arr))
    std = float(np.std(arr, ddof=1)) if len(arr) > 1 else 0.0
    ucl = center + 3 * std
    lcl = max(0.0, center - 3 * std)
    xbar = []
    for index, value in enumerate(arr, start=1):
        xbar.append(
            SPCPoint(
                index=index,
                value=float(value),
                ucl=ucl,
                lcl=lcl,
                center=center,
                out_of_control=bool(value > ucl or value < lcl),
            ).__dict__
        )
    ranges = [abs(arr[i] - arr[i - 1]) for i in range(1, len(arr))]
    r_center = float(np.mean(ranges)) if ranges else 0.0
    r_chart = [
        {"index": index + 1, "range": float(value), "center": r_center}
        for index, value in enumerate(ranges)
    ]
    return {
        "xbar": xbar,
        "r_chart": r_chart,
        "summary": {
            "center": round(center, 3),
            "ucl": round(ucl, 3),
            "lcl": round(lcl, 3),
            "out_of_control_count": sum(1 for point in xbar if point["out_of_control"]),
        },
    }


def evaluate_andon_level(oee_percent: float, defect_rate: float, jidoka: bool) -> str:
    if jidoka or defect_rate >= 0.08 or oee_percent < 60:
        return "red"
    if defect_rate >= 0.04 or oee_percent < 75:
        return "yellow"
    return "green"