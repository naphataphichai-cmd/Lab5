import tempfile
import unittest
from pathlib import Path

from jfet_analyzer.plotting import plot_transfer


class TestPlotTransfer(unittest.TestCase):
    def test_writes_png(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "curve.png"
            plot_transfer([(-4.0, 0.0), (0.0, 8.0)], 8.0, -4.0, path)
            self.assertGreater(path.stat().st_size, 1000)

    def test_labels_carry_units(self):
        with tempfile.TemporaryDirectory() as d:
            fig = plot_transfer([(-4.0, 0.0), (0.0, 8.0)], 8.0, -4.0,
                                Path(d) / "c.png")
            ax = fig.axes[0]
            self.assertEqual(ax.get_xlabel(), "V_GS (V)")
            self.assertEqual(ax.get_ylabel(), "I_D (mA)")
