# JFET Analyzer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** CLI คำนวณ N-channel JFET transfer curve ตาม Shockley และแก้จุด Q ของ DC self-bias พร้อมตรวจบริเวณทำงานและแสดงหน่วย/คำเตือน

**Architecture:** แพ็กเกจ `jfet_analyzer/` แยก 5 โมดูลหน้าที่เดียว: `inputs` (validate) → `transfer` (สมการ + sweep) / `selfbias` (bisection + region) → `plotting` (PNG) โดย `cli` ทำหน้าที่ wiring เท่านั้น ทุกค่าคำนวณด้วยหน่วย mA, kΩ, V

**Tech Stack:** Python 3.10+ (standard library), matplotlib, `unittest`

**Spec:** `docs/design.md` (APPROVED v0.2)

## Global Constraints

- หน่วยเดียวตลอดระบบ: **mA, kΩ, V** — ห้ามรับ A/Ω และห้ามแปลงกลางทาง; ชื่อตัวแปรที่มีปริมาณทางกายภาพลงท้ายด้วย `_ma`, `_v`, `_kohm`, `_points`
- รันจาก repo root เท่านั้น: `python -m jfet_analyzer <transfer|selfbias> ...`
- dependency ภายนอกมีเพียง `matplotlib`; test ใช้ `unittest` (stdlib)
- อินพุตไม่ผ่าน → ข้อความ `ERROR <code>: ...` ทาง stderr, `exit 2`, **ห้ามพิมพ์ผลลัพธ์หรือสร้างไฟล์กราฟ**
- อินพุตผ่านแต่ `VDSQ < VGSQ − VP` → พิมพ์ค่าดิบ + `WARNING W-02`, `exit 0`
- ช่วงที่ยอมรับ: `0 < IDSS ≤ 50` mA, `−20 ≤ VP < 0` V, `0 < VDD ≤ 50` V, `0 ≤ RD ≤ 100` kΩ, `0 < RS ≤ 100` kΩ, `3 ≤ points ≤ 2001`
- bisection: bracket `[0, min(IDSS, |VP|/RS)]`, tol `1e-12` mA, สูงสุด 200 รอบ
- ฟังก์ชัน ≤ 20 บรรทัด, หนึ่งหน้าที่ต่อโมดูล
- ห้ามแก้ไข `C:\Users\B6618070\Documents\Default Project` (repo BJT เดิม)

## Review Focus

1. **`RS` ใหญ่ (IDQ → 0):** bisection ต้องลู่เข้าใกล้ `|VP|/RS` จากด้านใน ไม่หารด้วยศูนย์ และไม่รายงาน cutoff — Task 4 (`test_large_rs_shrinks_current`, `test_result_always_within_physical_band`)
2. **`VDD` เล็ก:** `VDD=6` ต้องได้ `VDSQ=0` → OHMIC + W-02 (ไม่ใช่ error, ไม่เรียกว่า Q-point); `VDD=5` ต้องได้ `VDSQ=−1` → E-05 — Task 4 (`test_j5_is_ohmic_warning`, `test_operating_point_rejects_negative_vds`), Task 5 (`test_j5_cli_warns`)
3. **ขอบเขตพอดี `VGS=0` และ `VGS=VP`:** ต้องได้ `8.0` และ `0.0` แบบ float ไม่คลาด — Task 2 (`test_zero_vgs_gives_idss`, `test_pinch_off_gives_zero`)
4. **อินพุตผิดชนิด/ผิดเครื่องหมาย:** `VP=+4`, `IDSS=0` ต้อง `exit 2` พร้อมรหัส error ไม่มี traceback และไม่มีผลลัพธ์ — Task 1, Task 3 (`test_invalid_vp_exits_2_without_result`)
5. **ช่วง/จุด sweep ผิด:** `points=1`, `min>max`, probe นอก `[VP,0]` ต้องถูกปฏิเสธ ไม่ clamp เงียบ ๆ — Task 1 (`test_points_out_of_range_is_rejected`, `test_unordered_range_is_rejected`, `test_probe_outside_band_is_rejected`)

---

## File Structure

```text
jfet-analyzer/
├── .gitignore
├── jfet_analyzer/
│   ├── __init__.py
│   ├── __main__.py      # raise SystemExit(main())
│   ├── inputs.py        # InputError, dataclasses, validate_*
│   ├── transfer.py      # drain_current_ma, sweep_vgs
│   ├── selfbias.py      # solve_idq_ma, classify_region, operating_point
│   ├── plotting.py      # plot_transfer (Agg backend)
│   └── cli.py           # argparse + printing + exit codes
├── tests/
│   ├── __init__.py
│   ├── test_inputs.py
│   ├── test_transfer.py
│   ├── test_plotting.py
│   ├── test_cli.py
│   └── test_selfbias.py
├── docs/{ideas,design,validation}.md
└── outputs/             # PNG ที่ commit เป็นหลักฐาน (ไม่ ignore)
```

---

### Task 1: Repo skeleton + input validation

**Files:**
- Create: `.gitignore`, `jfet_analyzer/__init__.py`, `jfet_analyzer/inputs.py`, `tests/__init__.py`, `tests/test_inputs.py`

**Interfaces:**
- Produces: `InputError(ValueError)`; `TransferInput(idss_ma, vp_v, vgs_min_v, vgs_max_v, points, probe_vgs_v=())`; `SelfBiasInput(idss_ma, vp_v, vdd_v, rd_kohm, rs_kohm)`; `OperatingPoint(idq_ma, vgsq_v, vdsq_v, vd_v, vs_v, region, warnings)` (dataclass, `warnings: tuple[str, ...]`); `parse_float(raw: str, field: str) -> float`; `validate_transfer(idss_ma: float, vp_v: float, vgs_min_v: float | None, vgs_max_v: float | None, points: int, probe_vgs_v: Sequence[float] = ()) -> TransferInput`; `validate_self_bias(idss_ma: float, vp_v: float, vdd_v: float, rd_kohm: float, rs_kohm: float) -> SelfBiasInput`

- [ ] **Step 1: เริ่ม repo ใหม่**

```bash
git init
git branch -M main
```

`.gitignore`:

```text
__pycache__/
*.pyc
.venv/
```

- [ ] **Step 2: เขียนเทสต์ที่ยังไม่ผ่าน**

`tests/test_inputs.py`:

```python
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
```

- [ ] **Step 3: รันให้เห็นว่า FAIL**

Run: `python -m unittest tests.test_inputs -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'jfet_analyzer'`

- [ ] **Step 4: เขียน `jfet_analyzer/inputs.py`**

ข้อกำหนด: ค่าคงที่ช่วงตาม Global Constraints; ข้อความ error ขึ้นต้นด้วยรหัส — E-01 (`parse_float`), E-02 (ช่วง/เครื่องหมาย), E-03 (ช่วง sweep/probe/points); `probe_vgs_v` เก็บเป็น `tuple[float, ...]`; `vgs_min_v is None` XOR `vgs_max_v is None` → E-03; ทั้งคู่ `None` → ใช้ `(vp_v, 0.0)`

- [ ] **Step 5: รันให้ PASS**

Run: `python -m unittest tests.test_inputs -v`
Expected: PASS 13 tests

- [ ] **Step 6: Commit**

```bash
git add .gitignore jfet_analyzer tests
git commit -m "feat: input validation and dataclasses for JFET analyzer"
```

> ถ้า commit ไม่ได้เพราะไม่มี identity: `git config user.name "..."` และ `git config user.email "..."`

---

### Task 2: Transfer model (Shockley)

**Files:**
- Create: `jfet_analyzer/transfer.py`, `tests/test_transfer.py`

**Interfaces:**
- Consumes: `InputError`, `TransferInput`, `validate_transfer`
- Produces: `drain_current_ma(idss_ma: float, vp_v: float, vgs_v: float) -> float`; `sweep_vgs(inp: TransferInput) -> list[tuple[float, float]]` (คืน `(vgs_v, id_ma)`, เรียงจาก `vgs_min_v` ถึง `vgs_max_v`)

- [ ] **Step 1: เขียนเทสต์ที่ยังไม่ผ่าน**

`tests/test_transfer.py`:

```python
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
```

- [ ] **Step 2: รันให้เห็นว่า FAIL**

Run: `python -m unittest tests.test_transfer -v`
Expected: FAIL — `ImportError: cannot import name 'drain_current_ma'`

- [ ] **Step 3: เขียน `jfet_analyzer/transfer.py`**

ลำดับเงื่อนไขที่ฟังก์ชันต้องทำ (ห้ามสลับ): `vp_v >= 0` → `InputError` E-02; `vgs_v > 0` → `InputError` E-04; `vgs_v <= vp_v` → `0.0`; นอกนั้น `idss_ma * (1 - vgs_v / vp_v) ** 2`
`sweep_vgs` สร้างจุดเท่ากันในช่วงด้วย `points` จุด (`vgs_min_v + i*(vgs_max_v-vgs_min_v)/(points-1)`) แล้วเรียก `drain_current_ma` ต่อจุด

- [ ] **Step 4: รันให้ PASS**

Run: `python -m unittest tests.test_transfer -v`
Expected: PASS 8 tests

- [ ] **Step 5: Commit**

```bash
git add jfet_analyzer/transfer.py tests/test_transfer.py
git commit -m "feat: Shockley transfer model and VGS sweep"
```

---

### Task 3: Transfer plot + `transfer` CLI

**Files:**
- Create: `jfet_analyzer/plotting.py`, `jfet_analyzer/cli.py`, `jfet_analyzer/__main__.py`, `tests/test_plotting.py`, `tests/test_cli.py`

**Interfaces:**
- Consumes: `TransferInput`, `OperatingPoint`, `validate_transfer`, `parse_float`, `sweep_vgs`
- Produces: `plot_transfer(points: list[tuple[float, float]], idss_ma: float, vp_v: float, path: Path, q: OperatingPoint | None = None) -> matplotlib.figure.Figure`; `build_parser() -> argparse.ArgumentParser`; `main(argv: list[str] | None = None) -> int`

- [ ] **Step 1: เขียนเทสต์ที่ยังไม่ผ่าน**

`tests/test_plotting.py`:

```python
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
```

`tests/test_cli.py`:

```python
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
```

- [ ] **Step 2: รันให้เห็นว่า FAIL**

Run: `python -m unittest tests.test_plotting tests.test_cli -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'jfet_analyzer.plotting'`

- [ ] **Step 3: เขียน `plotting.py`, `cli.py`, `__main__.py`**

`plotting.py`: `matplotlib.use("Agg")` ก่อน import pyplot; เส้น `ID` ต่อ `VGS`; vline `VP` แบบ dashed, hline `IDSS` แบบ dashed; แกน `V_GS (V)` / `I_D (mA)`; ถ้าส่ง `q` มาให้วาด marker `Q` และเส้น self-bias `ID = -VGS / RS`; `path.parent.mkdir(parents=True, exist_ok=True)`; คืน `Figure` (ผู้เรียกไม่ต้องใช้ แต่ให้เทสต์ตรวจ label ได้)
`cli.py` — subcommand `transfer`:

| flag | ค่าเริ่มต้น | แปลงด้วย |
|---|---|---|
| `--idss` | required | `parse_float` |
| `--vp` | required | `parse_float` |
| `--points` | 101 | `int` |
| `--vgs` | `None` (`nargs="+"`) | `parse_float` ต่อค่า |
| `--out` | `outputs/transfer_curve.png` | `Path` |

พิมพ์หัว `IDSS = 8.000 mA, VP = -4.000 V`; ตารางหัว `VGS (V)` / `ID (mA)` — ถ้ามี `--vgs` แสดงเฉพาะจุดที่ขอ ถ้าไม่มีแสดง 21 แถวกระจายเท่ากัน; ท้าย `Plot: <path>`; จับ `InputError` แล้วพิมพ์ `ERROR <code>: ...` ทาง stderr คืน 2; สำเร็จคืน 0
`__main__.py`: `from .cli import main` แล้ว `raise SystemExit(main())`

- [ ] **Step 4: รันให้ PASS**

Run: `python -m unittest tests.test_plotting tests.test_cli -v`
Expected: PASS 4 tests

- [ ] **Step 5: รัน CLI จริง (Step 5 ของใบงาน)**

Run: `python -m jfet_analyzer transfer --idss 8 --vp -4 --vgs 0 -2 -4`
Expected: แถว `0.000 → 8.000`, `-2.000 → 2.000`, `-4.000 → 0.000` และมีไฟล์ `outputs/transfer_curve.png`

- [ ] **Step 6: Commit**

```bash
git add jfet_analyzer tests outputs
git commit -m "feat: transfer curve plot and transfer CLI"
```

---

### Task 4: Self-bias solver + region check

**Files:**
- Create: `jfet_analyzer/selfbias.py`, `tests/test_selfbias.py`

**Interfaces:**
- Consumes: `InputError`, `SelfBiasInput`, `OperatingPoint`, `validate_self_bias`
- Produces:
  - `solve_idq_ma(idss_ma: float, vp_v: float, rs_kohm: float, tol_ma: float = 1e-12) -> float`
  - `classify_region(vgsq_v: float, vdsq_v: float, vp_v: float) -> tuple[str, tuple[str, ...]]` — คืน `"SATURATION"` หรือ `"OHMIC"`; `vdsq_v < 0` → `InputError` E-05
  - `operating_point(inp: SelfBiasInput) -> OperatingPoint`

- [ ] **Step 1: เขียนเทสต์ที่ยังไม่ผ่าน**

`tests/test_selfbias.py`:

```python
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
```

- [ ] **Step 2: รันให้เห็นว่า FAIL**

Run: `python -m unittest tests.test_selfbias -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'jfet_analyzer.selfbias'`

- [ ] **Step 3: เขียน `jfet_analyzer/selfbias.py`**

อัลกอริทึม bisection (เจตนาของ bracket คือบังคับช่วงฟิสิกส์โดยไม่ต้องเลือกราก):

```text
upper = min(idss_ma, abs(vp_v) / rs_kohm)
g(id) = idss_ma * (1 - id * rs_kohm / abs(vp_v)) ** 2 - id
g(0) = idss_ma > 0 ; g(upper) <= 0
lo, hi = 0.0, upper
ทำซ้ำไม่เกิน 200 รอบ: mid = (lo+hi)/2 ; ถ้า g(mid) > 0 → lo = mid ไม่งั้น hi = mid
หยุดเมื่อ (hi-lo) < tol_ma ; คืน (lo+hi)/2
```

`operating_point`: `idq_ma = solve_idq_ma(...)`, `vgsq_v = -idq_ma * rs_kohm`, `vs_v = idq_ma * rs_kohm`, `vd_v = vdd_v - idq_ma * rd_kohm`, `vdsq_v = vdd_v - idq_ma * (rd_kohm + rs_kohm)` แล้วเรียก `classify_region`
ข้อความ W-02 ต้องมีรูปแบบ: `WARNING W-02: VDSQ=0.000 V < VGSQ - VP=2.000 V -> ohmic region, Shockley model not applicable`

- [ ] **Step 4: รันให้ PASS**

Run: `python -m unittest tests.test_selfbias -v`
Expected: PASS 9 tests

- [ ] **Step 5: Commit**

```bash
git add jfet_analyzer/selfbias.py tests/test_selfbias.py
git commit -m "feat: self-bias bisection solver and region check"
```

---

### Task 5: `selfbias` CLI + `--show-q`

**Files:**
- Modify: `jfet_analyzer/cli.py` (เพิ่ม subparser `selfbias` และ arg `--show-q`, `--out`)
- Modify: `tests/test_cli.py`

**Interfaces:**
- Consumes: `validate_self_bias`, `operating_point`, `plot_transfer`, `sweep_vgs`, `validate_transfer`
- Produces: `python -m jfet_analyzer selfbias --vdd 15 --rd 2 --rs 1 --idss 8 --vp -4 [--show-q] [--out PATH]`

- [ ] **Step 1: เขียนเทสต์ที่ยังไม่ผ่าน (ต่อท้ายไฟล์เดิม)**

```python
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
```

- [ ] **Step 2: รันให้เห็นว่า FAIL**

Run: `python -m unittest tests.test_cli -v`
Expected: FAIL — argparse error เพราะยังไม่มี subcommand `selfbias` (`SystemExit: 2`)

- [ ] **Step 3: เพิ่ม subcommand `selfbias` ใน `cli.py`**

flag: `--vdd`, `--rd`, `--rs`, `--idss`, `--vp` (required, `parse_float`), `--show-q` (store_true), `--out` (default `outputs/q_point.png`)
รูปแบบผลลัพธ์ (คงชื่อฟิลด์ให้เทสต์ด้านบนจับได้):

```text
VDD = 15.000 V, RD = 2.000 kΩ, RS = 1.000 kΩ, IDSS = 8.000 mA, VP = -4.000 V
IDQ  = 2.000 mA
VGSQ = -2.000 V
VDSQ = 9.000 V
VD   = 11.000 V
VS   = 2.000 V
Status: SATURATION (model valid)
```

ถ้า `region == "OHMIC"` ให้บรรทัด `Status:` ต่อด้วย warning จาก `op.warnings` (มี W-02) และยังคืน 0
`--show-q` → เรียก `plot_transfer(sweep_vgs(validate_transfer(idss, vp, None, None, 101, ())), idss, vp, out, q=op)`
ถ้าไม่มี `--show-q` และมี `--out` → ไม่เขียนไฟล์ (กันการสร้างกราฟตอนตรวจ Q อย่างเดียว)

- [ ] **Step 4: รันให้ PASS**

Run: `python -m unittest discover -s tests -t . -v`
Expected: PASS ทั้งหมด (37 tests)

- [ ] **Step 5: รัน CLI จริง (Step 6 ของใบงาน)**

Run: `python -m jfet_analyzer selfbias --vdd 15 --rd 2 --rs 1 --idss 8 --vp -4 --show-q`
Expected: `IDQ 2.000 mA`, `VGSQ -2.000 V`, `VDSQ 9.000 V`, `SATURATION`, ไฟล์ `outputs/q_point.png`

Run: `python -m jfet_analyzer selfbias --vdd 6 --rd 2 --rs 1 --idss 8 --vp -4`
Expected: `VDSQ 0.000 V`, `OHMIC`, มี `W-02`, exit 0

- [ ] **Step 6: Commit**

```bash
git add jfet_analyzer/cli.py tests/test_cli.py outputs
git commit -m "feat: self-bias CLI with optional Q-point overlay"
```

---

### Task 6: README + validation evidence

**Files:**
- Create: `README.md`, `docs/validation.md`
- Modify: `docs/design.md` (เฉพาะบรรทัดเหตุผลใน §14 ที่เจ้าของต้องเขียนเอง)

**Interfaces:**
- Consumes: CLI ทั้งสอง subcommand จาก Task 3 และ Task 5
- Produces: เอกสารที่ทำให้รันซ้ำได้ + ตาราง J1–J6 ที่มี Observed จากผลรันจริง

- [ ] **Step 1: รัน 6 เคสและเก็บผลจริง**

```bash
python -m jfet_analyzer transfer --idss 8 --vp -4 --vgs 0
python -m jfet_analyzer transfer --idss 8 --vp -4 --vgs -4
python -m jfet_analyzer transfer --idss 8 --vp -4 --vgs -2
python -m jfet_analyzer selfbias --vdd 15 --rd 2 --rs 1 --idss 8 --vp -4
python -m jfet_analyzer selfbias --vdd 6 --rd 2 --rs 1 --idss 8 --vp -4
python -m jfet_analyzer transfer --idss 8 --vp 4
```

Expected: เคส 1–5 คืน 0 พร้อมค่าตาม `docs/design.md §7`; เคส 6 คืน 2 พร้อม `E-02`

- [ ] **Step 2: เขียน `docs/validation.md`**

ตารางคอลัมน์ `Case | Input | Expected | Observed | PASS/FAIL` 6 แถว (J1–J6) โดย `Expected` คัดจาก `docs/design.md §7` และ `Observed` คัดจากผลรันจริงใน Step 1 — **ห้ามคัดลอก Expected ลง Observed**; เพิ่มหัวข้อ "Hand calculation" ที่แสดงการแทนค่า Transfer 1 กรณี (`VGS=-2` → `2.000 mA`) และ Self-Bias 1 กรณี (สมการ `ID² - 10·ID + 16 = 0`, เหตุผลที่ reject ราก `8 mA`)

- [ ] **Step 3: เขียน `README.md`**

หัวข้อ: ภาพรวม, ข้อกำหนด (Python 3.10+, `pip install matplotlib`), คำสั่งรัน 2 รูปแบบพร้อมตัวอย่าง output, ตารางหน่วย input/output, ขอบเขตแบบจำลอง (saturation only, `VGS>0` ไม่รองรับ), วิธีรันเทสต์ `python -m unittest discover -s tests -t . -v`

- [ ] **Step 4: ตรวจว่า README รันได้จริงจาก shell ใหม่**

Run: `python -m unittest discover -s tests -t . -v` แล้วสั่งตาม README ทุกคำสั่ง
Expected: PASS ทั้งหมด และ output ตรงกับที่ README แสดง (ตัวเลขเดียวกัน)

- [ ] **Step 5: Commit + เก็บ SHA**

```bash
git add README.md docs outputs
git commit -m "docs: README and validation evidence for lab 5"
git rev-parse HEAD
```

---

## Self-Review (บันทึกไว้ในแผน)

- **Spec coverage:** FR-01/FR-02 → Task 1; FR-03/FR-04 (ข้อมูล) → Task 2; FR-04 (กราฟ) + FR-07 → Task 3; FR-05/FR-06 → Task 4; FR-07 (self-bias output) → Task 5; NFR-01…NFR-05 ผ่าน Global Constraints; AC-01…AC-06 → Task 6 Step 1 (และ unit tests ใน Task 2/4/5)
- **Type consistency:** `TransferInput`/`SelfBiasInput`/`OperatingPoint` ใช้ชื่อฟิลด์เดียวกับ `docs/design.md §10`; `plot_transfer` รับ `q: OperatingPoint | None` และถูกเรียกจาก Task 5 ตามนั้น
- **Review Focus:** แต่ละข้อมีเทสต์ระบุชื่อในหัวข้อ Review Focus ด้านบน
