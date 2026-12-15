"""Command line interface: wiring only, no electrical equations."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from .inputs import InputError, parse_float, validate_transfer
from .plotting import plot_transfer
from .transfer import drain_current_ma, sweep_vgs

DEFAULT_TABLE_ROWS = 21


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="jfet-analyzer",
        description="N-channel JFET transfer and self-bias analyzer (mA, kΩ, V)",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    transfer = sub.add_parser("transfer", help="transfer characteristic ID vs VGS")
    transfer.add_argument("--idss", required=True, help="IDSS in mA")
    transfer.add_argument("--vp", required=True, help="VP in V (must be negative)")
    transfer.add_argument("--points", type=int, default=101, help="sweep points")
    transfer.add_argument("--vgs", nargs="+", default=None,
                          help="probe VGS values in V")
    transfer.add_argument("--out", default="outputs/transfer_curve.png",
                          help="PNG output path")
    return parser


def _probe_values(raw: list[str] | None) -> tuple[float, ...]:
    if raw is None:
        return ()
    return tuple(parse_float(value, "vgs_v") for value in raw)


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
        None,
        None,
        args.points,
        _probe_values(args.vgs),
    )
    pairs = sweep_vgs(inp)
    print(_format_transfer(inp, pairs))
    out = Path(args.out)
    plot_transfer(pairs, inp.idss_ma, inp.vp_v, out)
    print(f"Plot: {out}")
    return 0


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    handlers = {"transfer": _cmd_transfer}
    try:
        return handlers[args.command](args)
    except InputError as exc:
        print(f"ERROR {exc}", file=sys.stderr)
        return 2
