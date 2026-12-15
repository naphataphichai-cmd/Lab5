"""Command line interface: wiring only, no electrical equations."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from .inputs import InputError, parse_float, validate_self_bias, validate_transfer
from .plotting import plot_transfer
from .selfbias import operating_point
from .transfer import drain_current_ma, sweep_vgs

DEFAULT_TABLE_ROWS = 21


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="jfet-analyzer",
        description="N-channel JFET transfer and self-bias analyzer (mA, kohm, V)",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    transfer = sub.add_parser("transfer", help="transfer characteristic ID vs VGS")
    transfer.add_argument("--idss", required=True, help="IDSS in mA")
    transfer.add_argument("--vp", required=True, help="VP in V (must be negative)")
    transfer.add_argument("--points", type=int, default=101, help="sweep points")
    transfer.add_argument("--vgs", nargs="+", default=None,
                          help="probe VGS values in V")
    transfer.add_argument("--vgs-min", default=None,
                          help="sweep start in V (default VP)")
    transfer.add_argument("--vgs-max", default=None,
                          help="sweep end in V (default 0)")
    transfer.add_argument("--out", default="outputs/transfer_curve.png",
                          help="PNG output path")
    selfbias = sub.add_parser("selfbias", help="DC self-bias Q-point and region check")
    selfbias.add_argument("--vdd", required=True, help="VDD in V")
    selfbias.add_argument("--rd", required=True, help="RD in kohm")
    selfbias.add_argument("--rs", required=True, help="RS in kohm")
    selfbias.add_argument("--idss", required=True, help="IDSS in mA")
    selfbias.add_argument("--vp", required=True, help="VP in V (must be negative)")
    selfbias.add_argument("--show-q", action="store_true",
                          help="overlay the Q-point on the transfer curve")
    selfbias.add_argument("--out", default="outputs/q_point.png",
                          help="PNG output path for --show-q")
    return parser


def _probe_values(raw: list[str] | None) -> tuple[float, ...]:
    if raw is None:
        return ()
    return tuple(parse_float(value, "vgs_v") for value in raw)


def _optional_float(raw: str | None, field: str) -> float | None:
    return None if raw is None else parse_float(raw, field)


def _table_rows(
    inp, pairs: list[tuple[float, float]]
) -> list[tuple[float, float]]:
    if inp.probe_vgs_v:
        return [
            (vgs_v, drain_current_ma(inp.idss_ma, inp.vp_v, vgs_v))
            for vgs_v in inp.probe_vgs_v
        ]
    step = max(1, (len(pairs) - 1) // (DEFAULT_TABLE_ROWS - 1))
    return pairs[::step]


def _format_transfer(inp, pairs: list[tuple[float, float]]) -> str:
    lines = [
        f"IDSS = {inp.idss_ma:.3f} mA, VP = {inp.vp_v:+.3f} V",
        "VGS (V)   ID (mA)",
    ]
    for vgs_v, id_ma in _table_rows(inp, pairs):
        lines.append(f"{vgs_v:8.3f}  {id_ma:8.3f}")
    return "\n".join(lines)


def _cmd_transfer(args: argparse.Namespace) -> int:
    inp = validate_transfer(
        parse_float(args.idss, "idss_ma"),
        parse_float(args.vp, "vp_v"),
        _optional_float(args.vgs_min, "vgs_min_v"),
        _optional_float(args.vgs_max, "vgs_max_v"),
        args.points,
        _probe_values(args.vgs),
    )
    pairs = sweep_vgs(inp)
    print(_format_transfer(inp, pairs))
    out = Path(args.out)
    plot_transfer(pairs, inp.idss_ma, inp.vp_v, out)
    print(f"Plot: {out}")
    return 0


def _format_selfbias(inp, op) -> str:
    lines = [
        f"VDD = {inp.vdd_v:.3f} V, RD = {inp.rd_kohm:.3f} kohm, "
        f"RS = {inp.rs_kohm:.3f} kohm, IDSS = {inp.idss_ma:.3f} mA, "
        f"VP = {inp.vp_v:+.3f} V",
        f"IDQ  = {op.idq_ma:.3f} mA",
        f"VGSQ = {op.vgsq_v:.3f} V",
        f"VDSQ = {op.vdsq_v:.3f} V",
        f"VD   = {op.vd_v:.3f} V",
        f"VS   = {op.vs_v:.3f} V",
    ]
    if op.region == "SATURATION":
        lines.append("Status: SATURATION (model valid)")
    else:
        lines.append("Status: OHMIC (model not applicable)")
        lines.extend(op.warnings)
    return "\n".join(lines)


def _cmd_selfbias(args: argparse.Namespace) -> int:
    inp = validate_self_bias(
        parse_float(args.idss, "idss_ma"),
        parse_float(args.vp, "vp_v"),
        parse_float(args.vdd, "vdd_v"),
        parse_float(args.rd, "rd_kohm"),
        parse_float(args.rs, "rs_kohm"),
    )
    op = operating_point(inp)
    print(_format_selfbias(inp, op))
    if args.show_q:
        sweep = validate_transfer(inp.idss_ma, inp.vp_v, None, None, 101, ())
        out = Path(args.out)
        plot_transfer(sweep_vgs(sweep), inp.idss_ma, inp.vp_v, out, q=op)
        print(f"Plot: {out}")
    return 0


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    handlers = {"transfer": _cmd_transfer, "selfbias": _cmd_selfbias}
    try:
        return handlers[args.command](args)
    except InputError as exc:
        print(f"ERROR {exc}", file=sys.stderr)
        return 2
