"""Transfer-curve plotting on the non-interactive Agg backend."""

from __future__ import annotations

from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.figure import Figure  # noqa: E402

from .inputs import OperatingPoint  # noqa: E402


def plot_transfer(
    points: list[tuple[float, float]],
    idss_ma: float,
    vp_v: float,
    path: Path,
    q: OperatingPoint | None = None,
) -> Figure:
    """Save ID (mA) vs VGS (V) to ``path`` and return the figure."""
    vgs_v = [point[0] for point in points]
    drain_ma = [point[1] for point in points]
    fig, ax = plt.subplots(figsize=(7.0, 4.5))
    ax.plot(vgs_v, drain_ma, color="#07766e", linewidth=2, label="Shockley model")
    ax.axvline(vp_v, color="#486275", linestyle="--", linewidth=1)
    ax.axhline(idss_ma, color="#486275", linestyle=":", linewidth=1)
    if q is not None and q.vgsq_v < 0.0:
        ax.plot([0.0, q.vgsq_v], [0.0, q.idq_ma], "--",
                color="#a65a2c", linewidth=1, label="VGS = -ID*RS")
        ax.plot([q.vgsq_v], [q.idq_ma], "o", color="#a65a2c", markersize=8)
        ax.annotate(
            f"Q ({q.vgsq_v:.3f} V, {q.idq_ma:.3f} mA)",
            (q.vgsq_v, q.idq_ma),
            textcoords="offset points",
            xytext=(10, 8),
            color="#815025",
        )
    ax.set_xlabel("V_GS (V)")
    ax.set_ylabel("I_D (mA)")
    ax.set_title("N-channel JFET transfer characteristic")
    ax.set_xlim(min(vp_v, min(vgs_v)), max(0.0, max(vgs_v)))
    ax.set_ylim(-0.05 * idss_ma, 1.10 * idss_ma)
    ax.grid(True, alpha=0.3)
    ax.legend(loc="lower right")
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, dpi=140, bbox_inches="tight")
    return fig
