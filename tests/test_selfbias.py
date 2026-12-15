import unittest

from jfet_analyzer.inputs import InputError, validate_self_bias
from jfet_analyzer.selfbias import classify_region, operating_point, solve_idq_ma


class TestSolveIdq(unittest.TestCase):
    def test_lab_case_j4(self):
        self.assertAlmostEqual(solve_idq_ma(8.0, -4.0, 1.0), 2.0, places=9)

    def test_large_rs_shrinks_current(self):
        self.assertAlmostEqual(solve_idq_ma(8.0, -4.0, 10.0), 0.32, places=6)

    def test_result_always_within_physical_band(self):
        for rs in (0.1, 1.0, 10.0, 100.0):
            idq = solve_idq_ma(8.0, -4.0, rs)
            self.assertGreaterEqual(-idq * rs, -4.0 - 1e-9)
            self.assertLessEqual(idq, 8.0)


class TestClassifyRegion(unittest.TestCase):
    def test_j4_is_saturation(self):
        region, warnings = classify_region(-2.0, 9.0, -4.0)
        self.assertEqual(region, "SATURATION")
        self.assertEqual(warnings, ())

    def test_j5_is_ohmic_warning(self):
        region, warnings = classify_region(-2.0, 0.0, -4.0)
        self.assertEqual(region, "OHMIC")
        self.assertTrue(any("W-02" in w for w in warnings))

    def test_negative_vds_is_error(self):
        with self.assertRaises(InputError):
            classify_region(-2.0, -1.0, -4.0)


class TestOperatingPoint(unittest.TestCase):
    def test_j4_full_point(self):
        op = operating_point(validate_self_bias(8.0, -4.0, 15.0, 2.0, 1.0))
        self.assertAlmostEqual(op.idq_ma, 2.0, places=9)
        self.assertAlmostEqual(op.vgsq_v, -2.0, places=9)
        self.assertAlmostEqual(op.vdsq_v, 9.0, places=9)
        self.assertAlmostEqual(op.vd_v, 11.0, places=9)
        self.assertAlmostEqual(op.vs_v, 2.0, places=9)
        self.assertEqual(op.region, "SATURATION")

    def test_rd_does_not_change_idq(self):
        a = operating_point(validate_self_bias(8.0, -4.0, 15.0, 2.0, 1.0))
        b = operating_point(validate_self_bias(8.0, -4.0, 15.0, 5.0, 1.0))
        self.assertAlmostEqual(a.idq_ma, b.idq_ma, places=9)
        self.assertNotAlmostEqual(a.vdsq_v, b.vdsq_v, places=3)

    def test_operating_point_rejects_negative_vds(self):
        with self.assertRaises(InputError):
            operating_point(validate_self_bias(8.0, -4.0, 5.0, 2.0, 1.0))

    def test_j5_vdsq_is_exactly_zero(self):
        op = operating_point(validate_self_bias(8.0, -4.0, 6.0, 2.0, 1.0))
        self.assertEqual(op.vdsq_v, 0.0)

    def test_vds_within_tolerance_of_limit_is_saturation(self):
        region, warnings = classify_region(-2.0, 2.0 - 1e-12, -4.0)
        self.assertEqual(region, "SATURATION")
        self.assertEqual(warnings, ())

    def test_tiny_negative_vds_is_not_an_error(self):
        region, _ = classify_region(-2.0, -1e-12, -4.0)
        self.assertEqual(region, "OHMIC")
