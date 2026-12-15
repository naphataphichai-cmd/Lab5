"""Shockley transfer characteristic for an N-channel JFET (units: mA, V)."""

from __future__ import annotations

from .inputs import InputError, TransferInput


def drain_current_ma(idss_ma: float, vp_v: float, vgs_v: float) -> float:
    """Return ID in mA for one VGS in V; 0 in cutoff, error outside the model."""
    if vp_v >= 0.0:
        raise InputError(
            f"E-02: VP must be negative for an N-channel JFET, got {vp_v} V"
        )
    if vgs_v > 0.0:
        raise InputError(
            f"E-04: VGS={vgs_v} V is outside the model range (VGS > 0)"
        )
    if vgs_v <= vp_v:
        return 0.0
    ratio = 1.0 - vgs_v / vp_v
    return idss_ma * ratio * ratio


def sweep_vgs(inp: TransferInput) -> list[tuple[float, float]]:
    """Return (VGS, ID) pairs from VGS(min) to VGS(max)."""
    step = (inp.vgs_max_v - inp.vgs_min_v) / (inp.points - 1)
    pairs: list[tuple[float, float]] = []
    for index in range(inp.points):
        vgs_v = inp.vgs_min_v + step * index
        if index == inp.points - 1:
            vgs_v = inp.vgs_max_v
        pairs.append((vgs_v, drain_current_ma(inp.idss_ma, inp.vp_v, vgs_v)))
    return pairs
