import contextlib
import io
import tempfile
import unittest
from pathlib import Path

from jfet_analyzer.cli import main


class TestTransferCli(unittest.TestCase):
    def test_probe_point_prints_expected_current(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / "c.png"
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                code = main(["transfer", "--idss", "8", "--vp", "-4",
                             "--vgs", "-2", "--out", str(out)])
            self.assertEqual(code, 0)
            self.assertIn("-2.000", buf.getvalue())
            self.assertIn("2.000", buf.getvalue())
            self.assertIn("mA", buf.getvalue())
            self.assertTrue(out.exists())

    def test_vgs_range_is_wired_to_the_sweep(self):
        with tempfile.TemporaryDirectory() as d:
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                code = main(["transfer", "--idss", "8", "--vp", "-4",
                             "--vgs-min", "-3", "--vgs-max", "-1",
                             "--out", str(Path(d) / "c.png")])
            out = buf.getvalue()
            self.assertEqual(code, 0)
            self.assertIn("-3.000", out)
            self.assertIn("-1.000", out)
            self.assertNotIn("0.000", out)

    def test_invalid_vp_exits_2_without_result(self):
        err = io.StringIO()
        with contextlib.redirect_stderr(err):
            code = main(["transfer", "--idss", "8", "--vp", "4"])
        self.assertEqual(code, 2)
        self.assertIn("E-02", err.getvalue())


class TestSelfBiasCli(unittest.TestCase):
    def test_j4_cli(self):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = main(["selfbias", "--vdd", "15", "--rd", "2", "--rs", "1",
                         "--idss", "8", "--vp", "-4"])
        out = buf.getvalue()
        self.assertEqual(code, 0)
        self.assertIn("2.000 mA", out)
        self.assertIn("-2.000 V", out)
        self.assertIn("9.000 V", out)
        self.assertIn("SATURATION", out)

    def test_j5_cli_warns(self):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = main(["selfbias", "--vdd", "6", "--rd", "2", "--rs", "1",
                         "--idss", "8", "--vp", "-4"])
        out = buf.getvalue()
        self.assertEqual(code, 0)
        self.assertIn("OHMIC", out)
        self.assertIn("W-02", out)

    def test_output_is_ascii_for_windows_console(self):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            main(["selfbias", "--vdd", "15", "--rd", "2", "--rs", "1",
                  "--idss", "8", "--vp", "-4"])
        buf.getvalue().encode("ascii")

    def test_show_q_writes_plot(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / "q.png"
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                code = main(["selfbias", "--vdd", "15", "--rd", "2", "--rs", "1",
                             "--idss", "8", "--vp", "-4", "--show-q",
                             "--out", str(out)])
            self.assertEqual(code, 0)
            self.assertTrue(out.exists())
