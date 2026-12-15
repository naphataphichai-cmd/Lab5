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

    def test_invalid_vp_exits_2_without_result(self):
        err = io.StringIO()
        with contextlib.redirect_stderr(err):
            code = main(["transfer", "--idss", "8", "--vp", "4"])
        self.assertEqual(code, 2)
        self.assertIn("E-02", err.getvalue())
