"""DC self-bias solution and operating-region check (units: mA, kΩ, V)."""

from __future__ import annotations

from .inputs import InputError, OperatingPoint, SelfBiasInput

BISECTION_ITERATIONS = 200
VDS_TOL_V = 1e-9


def _residual_ma(
    id_ma: float, idss_ma: float, vp_v: float, rs_kohm: float
) -> float:
    ratio = 1.0 - id_ma * rs_kohm / abs(vp_v)
    return idss_ma * ratio * ratio - id_ma


def solve_idq_ma(
    idss_ma: float, vp_v: float, rs_kohm: float, tol_ma: float = 1e-12
) -> float:
    """Return the physical IDQ in mA by bisection on the self-bias bracket."""
    lo_ma = 0.0
    hi_ma = min(idss_ma, abs(vp_v) / rs_kohm)
    for _ in range(BISECTION_ITERATIONS):
        if hi_ma - lo_ma < tol_ma:
            break
        mid_ma = 0.5 * (lo_ma + hi_ma)
        if _residual_ma(mid_ma, idss_ma, vp_v, rs_kohm) > 0.0:
            lo_ma = mid_ma
        else:
            hi_ma = mid_ma
    return 0.5 * (lo_ma + hi_ma)


def _snap_zero(voltage_v: float) -> float:
    """Collapse floating-point noise around 0 V so 'VDSQ = -0.000 V' cannot happen."""
    return 0.0 if abs(voltage_v) < VDS_TOL_V else voltage_v


def classify_region(
    vgsq_v: float, vdsq_v: float, vp_v: float
) -> tuple[str, tuple[str, ...]]:
    """Return (region, warnings); ohmic means the Shockley model does not apply."""
    if vdsq_v < -VDS_TOL_V:
        raise InputError(
            f"E-05: VDSQ={vdsq_v:.3f} V is negative; model not applicable"
        )
    limit_v = vgsq_v - vp_v
    if vdsq_v < limit_v - VDS_TOL_V:
        warning = (
            f"WARNING W-02: VDSQ={vdsq_v:.3f} V < VGSQ - VP={limit_v:.3f} V "
            "-> ohmic region, Shockley model not applicable"
        )
        return "OHMIC", (warning,)
    return "SATURATION", ()


def operating_point(inp: SelfBiasInput) -> OperatingPoint:
    idq_ma = solve_idq_ma(inp.idss_ma, inp.vp_v, inp.rs_kohm)
    vgsq_v = -idq_ma * inp.rs_kohm
    vdsq_v = _snap_zero(inp.vdd_v - idq_ma * (inp.rd_kohm + inp.rs_kohm))
    region, warnings = classify_region(vgsq_v, vdsq_v, inp.vp_v)
    return OperatingPoint(
        idq_ma=idq_ma,
        vgsq_v=vgsq_v,
        vdsq_v=vdsq_v,
        vd_v=inp.vdd_v - idq_ma * inp.rd_kohm,
        vs_v=idq_ma * inp.rs_kohm,
        region=region,
        warnings=warnings,
    )
