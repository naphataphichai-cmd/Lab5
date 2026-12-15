"""Input validation for the JFET analyzer.

The whole project uses one unit set: mA, kΩ, V.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Sequence

IDSS_MA_MAX = 50.0
VP_V_MIN = -20.0
VDD_V_MAX = 50.0
RD_KOHM_MAX = 100.0
RS_KOHM_MAX = 100.0
POINTS_MIN = 3
POINTS_MAX = 2001


class InputError(ValueError):
    """Raised when the user input is outside the input contract."""


@dataclass(frozen=True)
class TransferInput:
    idss_ma: float
    vp_v: float
    vgs_min_v: float
    vgs_max_v: float
    points: int
    probe_vgs_v: tuple[float, ...] = ()


@dataclass(frozen=True)
class SelfBiasInput:
    idss_ma: float
    vp_v: float
    vdd_v: float
    rd_kohm: float
    rs_kohm: float


@dataclass(frozen=True)
class OperatingPoint:
    idq_ma: float
    vgsq_v: float
    vdsq_v: float
    vd_v: float
    vs_v: float
    region: str
    warnings: tuple[str, ...] = ()


def parse_float(raw: str, field: str) -> float:
    try:
        value = float(raw)
    except (TypeError, ValueError):
        raise InputError(f"E-01: {field} must be a number, got {raw!r}") from None
    if not math.isfinite(value):
        raise InputError(f"E-01: {field} must be finite, got {raw!r}")
    return value


def _check_idss(idss_ma: float) -> None:
    if not 0.0 < idss_ma <= IDSS_MA_MAX:
        raise InputError(f"E-02: IDSS must be 0 < IDSS <= {IDSS_MA_MAX:g} mA")


def _check_vp(vp_v: float) -> None:
    if not VP_V_MIN <= vp_v < 0.0:
        raise InputError(f"E-02: VP must be {VP_V_MIN:g} <= VP < 0 V (N-channel)")


def validate_transfer(
    idss_ma: float,
    vp_v: float,
    vgs_min_v: float | None,
    vgs_max_v: float | None,
    points: int,
    probe_vgs_v: Sequence[float] = (),
) -> TransferInput:
    _check_idss(idss_ma)
    _check_vp(vp_v)
    if not POINTS_MIN <= points <= POINTS_MAX:
        raise InputError(f"E-03: points must be {POINTS_MIN}..{POINTS_MAX}")
    if (vgs_min_v is None) != (vgs_max_v is None):
        raise InputError("E-03: give both VGS bounds or neither")
    if vgs_min_v is None:
        vgs_min_v, vgs_max_v = vp_v, 0.0
    if not vp_v <= vgs_min_v <= vgs_max_v <= 0.0:
        raise InputError(
            f"E-03: sweep must satisfy VP <= min <= max <= 0 V, got "
            f"[{vgs_min_v}, {vgs_max_v}] V"
        )
    probes = tuple(probe_vgs_v)
    for probe in probes:
        if not vp_v <= probe <= 0.0:
            raise InputError(f"E-03: VGS probe {probe} V is outside [VP, 0]")
    return TransferInput(idss_ma, vp_v, vgs_min_v, vgs_max_v, points, probes)


def validate_self_bias(
    idss_ma: float,
    vp_v: float,
    vdd_v: float,
    rd_kohm: float,
    rs_kohm: float,
) -> SelfBiasInput:
    _check_idss(idss_ma)
    _check_vp(vp_v)
    if not 0.0 < vdd_v <= VDD_V_MAX:
        raise InputError(f"E-02: VDD must be 0 < VDD <= {VDD_V_MAX:g} V")
    if not 0.0 <= rd_kohm <= RD_KOHM_MAX:
        raise InputError(f"E-02: RD must be 0 <= RD <= {RD_KOHM_MAX:g} kΩ")
    if not 0.0 < rs_kohm <= RS_KOHM_MAX:
        raise InputError(f"E-02: RS must be 0 < RS <= {RS_KOHM_MAX:g} kΩ")
    return SelfBiasInput(idss_ma, vp_v, vdd_v, rd_kohm, rs_kohm)
