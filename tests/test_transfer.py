import unittest

from jfet_analyzer.inputs import InputError, validate_transfer
from jfet_analyzer.transfer import drain_current_ma, sweep_vgs


class TestDrainCurrent(unittest.TestCase):
    def test_zero_vgs_gives_idss(self):
        self.assertAlmostEqual(drain_current_ma(8.0, -4.0, 0.0), 8.0, places=12)

    def test_pinch_off_gives_zero(self):
        self.assertAlmostEqual(drain_current_ma(8.0, -4.0, -4.0), 0.0, places=12)

    def test_half_pinch_off_gives_quarter_idss(self):
        self.assertAlmostEqual(drain_current_ma(8.0, -4.0, -2.0), 2.0, places=12)

    def test_below_pinch_off_is_cutoff(self):
        self.assertEqual(drain_current_ma(8.0, -4.0, -5.0), 0.0)

    def test_positive_vgs_is_rejected(self):
        with self.assertRaises(InputError):
            drain_current_ma(8.0, -4.0, 0.5)

    def test_positive_vp_is_rejected(self):
        with self.assertRaises(InputError):
            drain_current_ma(8.0, 4.0, -2.0)


class TestSweepVgs(unittest.TestCase):
    def test_endpoints_and_count(self):
        pts = sweep_vgs(validate_transfer(8.0, -4.0, None, None, 5, ()))
        self.assertEqual(len(pts), 5)
        self.assertAlmostEqual(pts[0][0], -4.0)
        self.assertAlmostEqual(pts[0][1], 0.0)
        self.assertAlmostEqual(pts[-1][0], 0.0)
        self.assertAlmostEqual(pts[-1][1], 8.0)

    def test_id_is_non_decreasing(self):
        ids = [i for _, i in sweep_vgs(validate_transfer(8.0, -4.0, None, None, 101, ()))]
        self.assertTrue(all(b >= a for a, b in zip(ids, ids[1:])))
