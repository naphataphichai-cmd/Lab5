import unittest

from jfet_analyzer.inputs import (
    InputError, parse_float, validate_self_bias, validate_transfer,
)


class TestValidateTransfer(unittest.TestCase):
    def test_missing_range_defaults_to_vp_and_zero(self):
        inp = validate_transfer(8.0, -4.0, None, None, 101, ())
        self.assertEqual((inp.vgs_min_v, inp.vgs_max_v), (-4.0, 0.0))

    def test_single_bound_of_range_is_rejected(self):
        with self.assertRaises(InputError):
            validate_transfer(8.0, -4.0, -2.0, None, 101, ())

    def test_positive_vp_is_rejected(self):
        with self.assertRaises(InputError):
            validate_transfer(8.0, 4.0, None, None, 101, ())

    def test_unordered_range_is_rejected(self):
        with self.assertRaises(InputError):
            validate_transfer(8.0, -4.0, 0.0, -2.0, 101, ())

    def test_range_below_pinch_off_is_rejected(self):
        with self.assertRaises(InputError):
            validate_transfer(8.0, -4.0, -6.0, 0.0, 101, ())

    def test_probe_outside_band_is_rejected(self):
        for bad in (-5.0, 1.0):
            with self.assertRaises(InputError):
                validate_transfer(8.0, -4.0, None, None, 101, (bad,))

    def test_points_out_of_range_is_rejected(self):
        for bad in (1, 5000):
            with self.assertRaises(InputError):
                validate_transfer(8.0, -4.0, None, None, bad, ())


class TestValidateSelfBias(unittest.TestCase):
    def test_rd_zero_is_allowed(self):
        self.assertEqual(validate_self_bias(8.0, -4.0, 15.0, 0.0, 1.0).rd_kohm, 0.0)

    def test_zero_idss_is_rejected(self):
        with self.assertRaises(InputError):
            validate_self_bias(0.0, -4.0, 15.0, 2.0, 1.0)

    def test_zero_rs_is_rejected(self):
        with self.assertRaises(InputError):
            validate_self_bias(8.0, -4.0, 15.0, 2.0, 0.0)

    def test_negative_vdd_is_rejected(self):
        with self.assertRaises(InputError):
            validate_self_bias(8.0, -4.0, -1.0, 2.0, 1.0)


class TestParseFloat(unittest.TestCase):
    def test_rejects_text(self):
        with self.assertRaises(InputError):
            parse_float("abc", "vp_v")

    def test_accepts_negative_number(self):
        self.assertEqual(parse_float("-4", "vp_v"), -4.0)
