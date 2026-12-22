# Lab 06 — Engineering Validation: FET Bias & Q-Point Analyzer

> เอกสารหลักฐานการตรวจสอบความถูกต้องของ Web App `FET Bias & Q-Point Analyzer` (Lab 06)
> ครอบคลุมหัวข้อตามใบงาน §09: Coverage, Equation Consistency, Graphical Q-point, Sensitivity, Model Limits
> วันที่ตรวจสอบ: 2026-12-22 · ไฟล์แอป: `index.html`, `web/*.js`

## 1. วิธีตรวจสอบและรัน

| รายการ | วิธีรัน | ผลที่ได้ |
|---|---|---|
| Web App | เปิด `index.html` (double-click หรือ `http://127.0.0.1:8124/index.html`) | หน้าเว็บเริ่มต้นที่ EE02 · JFET · Self-Bias, ไม่มี console error |
| Browser tests | เปิด `web/tests.html` | **38 passed, 0 failed** (`window.__TEST_RESULTS__`) |
| Independent Python cross-check | สคริปต์ Python แยกต่างหาก (ไม่คอมมิต) ใช้การแก้ quadratic แบบ analytic + เลือกรากทางฟิสิกส์ | ตรงกับ JS **9/9 เคส** คลาดเคลื่อนสูงสุด `1.36×10⁻¹²` (tolerance `1e-6`) |
| Lab 05 regression | `python -m unittest discover -s tests -t .` | **42 passed** (ไฟล์ Lab 05 ไม่ถูกแก้) |

- หน่วยทั้งหมดในแอป: `mA`, `kΩ`, `V`, `mA/V²` (`mA × kΩ = V`)
- ตัวเลขใน UI แสดง 3 ตำแหน่ง; การทดสอบใน `web/tests.js` ตรวจที่ tolerance `1e-6`
- ภาพหน้าจอทั้งหมดถ่ายจากแอปจริง (full-page PNG, ความกว้าง 889 px) เก็บใน `docs/evidence/`
- เกณฑ์สถานะ: `SATURATION` เมื่อ `VDSQ ≥ VGSQ − VP` (JFET/d-MOSFET) หรือ `VDSQ ≥ VGSQ − VT` (e-MOSFET) โดย tolerance `VDS_TOL_V = 1e-9 V`; ถ้าไม่ผ่าน → `OHMIC` + `W-02`; `VDSQ < −1e-9 V` → `E-05`; JFET `VGSQ > 0` → `E-04`; input ไม่ถูกต้อง → `E-01`/`E-02`; `VGS ≤ threshold` → `CUTOFF` (ไม่ใช่ error)

## 2. Coverage — EE01–EE09

ทั้ง 9 กรณีเป็น N-channel DC ตามขอบเขต Lab 06; ค่าเริ่มต้นทุกกรณีเป็น `SATURATION` และไม่มีคำเตือน

| รหัส | Device · Bias | Inputs (mA, kΩ, V) | IDQ (mA) | VGSQ (V) | VDSQ (V) | VG (V) | VS (V) | VD (V) | Status | หลักฐาน |
|---|---|---|---|---|---|---|---|---|---|---|
| EE01 | JFET · Fixed | VDD=15, RD=2, IDSS=8, VP=−4, VG=−2 | 2.000 | −2.000 | 11.000 | −2.000 | 0.000 | 11.000 | SATURATION | [EE01.png](evidence/EE01.png) |
| EE02 | JFET · Self | VDD=15, RD=2, RS=1, IDSS=8, VP=−4 | 2.000 | −2.000 | 9.000 | 0.000 | 2.000 | 11.000 | SATURATION | [EE02.png](evidence/EE02.png) |
| EE03 | JFET · Divider | VDD=15, RD=1, RS=1, IDSS=8, VP=−4, R1=400, R2=100 | 4.127 | −1.127 | 6.746 | 3.000 | 4.127 | 10.873 | SATURATION | [EE03.png](evidence/EE03.png) |
| EE04 | d-MOSFET · Fixed | VDD=15, RD=0.5, IDSS=8, VP=−4, VG=+1 | 12.500 | 1.000 | 8.750 | 1.000 | 0.000 | 8.750 | SATURATION | [EE04.png](evidence/EE04.png) |
| EE05 | d-MOSFET · Self | VDD=12, RD=1.5, RS=1, IDSS=8, VP=−4 | 2.000 | −2.000 | 7.000 | 0.000 | 2.000 | 9.000 | SATURATION | [EE05.png](evidence/EE05.png) |
| EE06 | d-MOSFET · Divider | VDD=15, RD=0.5, RS=0.2, IDSS=8, VP=−4, R1=400, R2=100 | 11.266 | 0.747 | 7.114 | 3.000 | 2.253 | 9.367 | SATURATION | [EE06.png](evidence/EE06.png) |
| EE07 | e-MOSFET · Fixed | VDD=15, RD=2, VT=2, K=1, VG=+4 | 4.000 | 4.000 | 7.000 | 4.000 | 0.000 | 7.000 | SATURATION | [EE07.png](evidence/EE07.png) |
| EE08 | e-MOSFET · Divider | VDD=15, RD=2, RS=0.5, VT=2, K=0.5, R1=200, R2=100 | 2.000 | 4.000 | 10.000 | 5.000 | 1.000 | 11.000 | SATURATION | [EE08.png](evidence/EE08.png) |
| EE09 | e-MOSFET · Feedback | VDD=12, RD=2, VT=2, K=1 | 4.000 | 4.000 | 4.000 | 4.000 | 0.000 | 4.000 | SATURATION | [EE09.png](evidence/EE09.png) |

- คู่ที่ไม่มีในชุด EE01–EE09 ถูกปิดใน UI: JFET/d-MOSFET + Feedback และ e-MOSFET + Self (`disabled`)
- ภาพหน้าจอแต่ละภาพแสดง Device & Bias, ค่า `IDQ/VGSQ/VDSQ/VG/VS/VD`, สถานะ, วงจร SVG, สมการ และกราฟ A/B ของกรณีนั้นจริง

## 3. Equation Consistency — อย่างน้อย 3 ตัวอย่าง ครบ 3 ตระกูล

### 3.1 EE03 — JFET · Voltage-Divider Bias

- สมการไบอัส: `VG = VDD·R2/(R1+R2) = 15×100/(400+100) = 3.000 V`
- `VGS = VG − ID·RS = 3.000 − ID×1`
- สมการอุปกรณ์ (Shockley): `ID = IDSS(1 − VGS/VP)² = 8(1 − (3 − ID)/(−4))² = 0.5(7 − ID)²`
- จัดรูป: `ID = 0.5(49 − 14ID + ID²)` → `0.5ID² − 8ID + 24.5 = 0` → `ID² − 16ID + 49 = 0`
- ราก: `ID = 8 ± √15` → `4.127017 mA` และ `11.872983 mA`
- **เลือกรากทางฟิสิกส์:** ราก `11.873 mA` ให้ `VGS = 3 − 11.873 = −8.873 V < VP = −4 V` (อยู่นอกช่วงนำกระแส) และ `ID > IDSS = 8 mA` จึงไม่ใช่รากฟิสิกส์; ราก `4.127017 mA` ให้ `VGSQ = 3 − 4.127017 = −1.127017 V > VP` ✓
- โหนด: `VS = IDQ·RS = 4.127017 V`; `VD = VDD − IDQ·RD = 15 − 4.127017 = 10.872983 V`; `VDSQ = VD − VS = 6.745967 V`
- ตรวจ Saturation: `VGSQ − VP = −1.127017 − (−4) = 2.872983 V`; `VDSQ = 6.745967 ≥ 2.872983` ✓ → `SATURATION`
- ตรงกับแอป: `IDQ = 4.127 mA`, `VGSQ = −1.127 V`, `VDSQ = 6.746 V`, `VG = 3.000 V`, `VS = 4.127 V`, `VD = 10.873 V` ([EE03.png](evidence/EE03.png))

### 3.2 EE06 — d-MOSFET · Voltage-Divider Bias

- สมการไบอัส: `VG = 15×100/(400+100) = 3.000 V`; `VGS = 3.000 − 0.2ID`
- สมการอุปกรณ์ (Shockley): `ID = 8(1 − (3 − 0.2ID)/(−4))² = 0.5(7 − 0.2ID)²`
- จัดรูป: `ID = 24.5 − 1.4ID + 0.02ID²` → `0.02ID² − 2.4ID + 24.5 = 0` → `ID² − 120ID + 1225 = 0`
- ราก: `ID = 60 ± √2375` → `11.266028 mA` และ `108.733972 mA`
- **เลือกรากทางฟิสิกส์:** ราก `108.734 mA` ให้ `VGS = 3 − 0.2×108.734 = −18.747 V < VP = −4 V` (cutoff, ไม่ใช่รากฟิสิกส์); ราก `11.266028 mA` ให้ `VGSQ = 3 − 0.2×11.266028 = +0.746794 V` — เป็นค่าบวกที่ **ใช้ได้กับ d-MOSFET** (depletion-mode ยอมให้ `VGS > 0` และ `ID > IDSS`)
- โหนด: `VS = 0.2×11.266028 = 2.253206 V`; `VD = 15 − 0.5×11.266028 = 9.366986 V`; `VDSQ = 9.366986 − 2.253206 = 7.113780 V`
- ตรวจ Saturation: `VGSQ − VP = 0.746794 + 4 = 4.746794 V`; `VDSQ = 7.113780 ≥ 4.746794` ✓ → `SATURATION`
- ตรงกับแอป: `IDQ = 11.266 mA`, `VGSQ = 0.747 V`, `VDSQ = 7.114 V`, `VG = 3.000 V`, `VS = 2.253 V`, `VD = 9.367 V` ([EE06.png](evidence/EE06.png))

### 3.3 EE09 — e-MOSFET · Drain-to-Gate Feedback Bias

- สมการไบอัส: `VGS = VDS = VDD − ID·RD = 12 − 2ID` (Source ลงกราวด์, `IG ≈ 0` ผ่าน `RG = 1 MΩ`)
- สมการอุปกรณ์ (square-law): `ID = K(VGS − VT)² = 1×(12 − 2ID − 2)² = (10 − 2ID)²`
- จัดรูป: `ID = 100 − 40ID + 4ID²` → `4ID² − 41ID + 100 = 0`
- ราก: `ID = (41 ± √81)/8` → `6.250 mA` และ `4.000 mA`
- **เลือกรากทางฟิสิกส์:** ราก `6.25 mA` ให้ `VGS = 12 − 2×6.25 = −0.5 V < VT = 2 V` (อุปกรณ์อยู่ใน cutoff; สมการ square-law ใช้ไม่ได้ในช่วงนี้) จึงไม่ใช่รากฟิสิกส์; ราก `4.000 mA` ให้ `VGSQ = 12 − 2×4 = 4.000 V > VT` ✓
- โหนด: `VDSQ = VGSQ = 4.000 V`; `VD = VG = 4.000 V`; `VS = 0.000 V`; `IDQ = 4.000 mA`
- ตรวจ Saturation: `VGSQ − VT = 4.000 − 2.000 = 2.000 V`; `VDSQ = 4.000 ≥ 2.000` ✓ → `SATURATION`
- ตรงกับแอป: `IDQ = 4.000 mA`, `VGSQ = VDSQ = VG = 4.000 V`, `VS = 0.000 V` ([EE09.png](evidence/EE09.png))

### 3.4 EE08 — e-MOSFET · Voltage-Divider Bias (ตรวจเพิ่ม)

- `VG = 15×100/(200+100) = 5.000 V`; `VGS = 5.000 − 0.5ID`
- `ID = 0.5(VGS − 2)² = 0.5(3 − 0.5ID)²` → `0.125ID² − 2.5ID + 4.5 = 0` → `ID² − 20ID + 36 = 0` → ราก `18` และ `2`
- ราก `18 mA` ให้ `VGS = 5 − 9 = −4 V < VT` (cutoff, ไม่ใช่รากฟิสิกส์); ราก `2.000 mA` ให้ `VGSQ = 5 − 0.5×2 = 4.000 V` ✓
- `VS = 1.000 V`, `VD = 15 − 2×2 = 11.000 V`, `VDSQ = 10.000 V`; `VDSQ = 10.000 ≥ VGSQ − VT = 2.000` ✓ → `SATURATION` ([EE08.png](evidence/EE08.png))

### 3.5 Fixed-bias cases (ตรวจตรงจากสมการ)

| กรณี | สมการอุปกรณ์ → IDQ | VDSQ = VDD − IDQ·RD | ตรวจ Saturation |
|---|---|---|---|
| EE01 | `8(1 − (−2)/(−4))² = 8(0.5)² = 2.000 mA` | `15 − 2×2 = 11.000 V` | `11.000 ≥ −2 − (−4) = 2.000` ✓ |
| EE04 | `8(1 − 1/(−4))² = 8(1.25)² = 12.500 mA` | `15 − 12.5×0.5 = 8.750 V` | `8.750 ≥ 1 − (−4) = 5.000` ✓ |
| EE07 | `1×(4 − 2)² = 4.000 mA` | `15 − 4×2 = 7.000 V` | `7.000 ≥ 4 − 2 = 2.000` ✓ |

## 4. Graphical Q-point

กราฟทั้งสองใช้ `result` ชุดเดียวกับตัวเลขและสถานะ (เรียก `FETPhysics.solveCase` ครั้งเดียวต่อการอัปเดต)

### 4.1 กราฟ A — Transfer Characteristic × Bias Line

- จุดตัดของเส้น Transfer (Shockley หรือ square-law) กับเส้น Bias Line คือ `(VGSQ, IDQ)` ตามตัวเลขที่แสดง
- **EE02** ([EE02.png](evidence/EE02.png)): Shockley `ID = 8(1 − VGS/(−4))²` ตัดกับ `VGS = −ID×1 kΩ` ที่ `(−2.000 V, 2.000 mA)` ตรงกับ `VGSQ = −2.000 V`, `IDQ = 2.000 mA`
- **EE03** ([EE03.png](evidence/EE03.png)): Shockley ตัดกับ `VGS = 3.000 − ID×1 kΩ` ที่ `(−1.127 V, 4.127 mA)` ตรงกับตัวเลข
- **EE09** ([EE09.png](evidence/EE09.png)): square-law `ID = (VGS − 2)²` ตัดกับ `VGS = 12.000 − ID×2 kΩ` ที่ `(4.000 V, 4.000 mA)` ตรงกับตัวเลข

### 4.2 กราฟ B — DC Drain Load Line + Q

- เส้นโหลด `VDS = VDD − ID·(RD + RS)`; จุด Q ต้องอยู่บนเส้นนี้เสมอ
- **EE02** ([EE02.png](evidence/EE02.png)): `VDS = 15 − ID×3 kΩ`; ที่ `IDQ = 2.000 mA` → `VDS = 15 − 6 = 9.000 V = VDSQ` ✓
- **EE03** ([EE03.png](evidence/EE03.png)): `VDS = 15 − ID×2 kΩ`; ที่ `IDQ = 4.127 mA` → `VDS = 15 − 8.254 = 6.746 V = VDSQ` ✓
- **EE09** ([EE09.png](evidence/EE09.png)): `VDS = 12 − ID×2 kΩ`; ที่ `IDQ = 4.000 mA` → `VDS = 12 − 8 = 4.000 V = VDSQ` ✓

> **หมายเหตุ ER-04:** กราฟ B ตรวจความสัมพันธ์ `VDS–ID` (Drain Load Line) เท่านั้น ไม่ใช่การนำ Shockley ไปตัดกับ Load Line บนแกนเดียวกัน — กราฟ A ใช้แกน `VGS–ID` สำหรับ Transfer × Bias ส่วนกราฟ B ใช้แกน `VDS–ID` สำหรับ Load Line × Q

<img src="evidence/EE02.png" width="430" alt="EE02: กราฟ A Transfer × Bias และกราฟ B Drain Load Line ที่ Q = (−2.000 V, 2.000 mA) และ (9.000 V, 2.000 mA)">
<img src="evidence/EE09.png" width="430" alt="EE09: กราฟ A และ B ของ e-MOSFET Feedback ที่ Q = (4.000 V, 4.000 mA)">

## 5. Sensitivity — เปลี่ยนค่าที่มีผลต่อ Q

### 5.1 EE02: เปลี่ยน `RS` 1 → 2 kΩ (JFET Self-Bias)

| ค่า | RS = 1 kΩ (ค่าอ้างอิง) | RS = 2 kΩ | หลักฐาน |
|---|---|---|---|
| IDQ (mA) | 2.000 | 1.219 | [EE02.png](evidence/EE02.png) → [EE02-rs2.png](evidence/EE02-rs2.png) |
| VGSQ (V) | −2.000 | −2.438 | |
| VDSQ (V) | 9.000 | 10.123 | |
| VS (V) | 2.000 | 2.438 | |
| VD (V) | 11.000 | 12.562 | |

- **ทิศทางและเหตุผล:** สมการไบอัส `VGS = −ID·RS` — เมื่อ `RS` เพิ่มเป็น 2 เท่า ความชัน `−1/RS` ชันขึ้น (เส้น Bias หมุนชันลง) จุดตัดกับ Shockley เลื่อนไปทาง `ID` ต่ำลงและ `VGS` ลบมากขึ้น (`−2.000 → −2.438 V`); กระแสที่ลดลงทำให้แรงดันตกคร่อม `RD + RS` น้อยลง (`ID×(RD+RS)`: `6.000 → 4.877 V`) ดังนั้น `VDSQ = VDD − ID(RD+RS)` เพิ่มขึ้น `9.000 → 10.123 V` และ `VS = ID·RS` ยังเพิ่มขึ้นเล็กน้อย (`2.000 → 2.438 V`) เพราะ `RS` โตกว่า `ID` ที่ลดลง — `RS` ทำหน้าที่ negative feedback ช่วย stabilize Q
- ตรวจกราฟ A ใน `EE02-rs2.png`: เส้น Bias `VGS = −ID×2 kΩ` ชันขึ้นและตัด Shockley ที่ `(−2.438 V, 1.219 mA)`; กราฟ B: เส้นโหลด `VDS = 15 − ID×4 kΩ` โดย `RD + RS = 4 kΩ` และ Q อยู่ที่ `(10.123 V, 1.219 mA)` บนเส้น

### 5.2 EE07: เปลี่ยน `VG` 4 → 3 → 1 V (e-MOSFET Fixed Bias)

| VG (V) | IDQ (mA) | VGSQ (V) | VDSQ (V) | VD (V) | Status | หลักฐาน |
|---|---|---|---|---|---|---|
| 4 | 4.000 | 4.000 | 7.000 | 7.000 | SATURATION | [EE07.png](evidence/EE07.png) |
| 3 | 1.000 | 3.000 | 13.000 | 13.000 | SATURATION | [EE07-vg3.png](evidence/EE07-vg3.png) |
| 1 | 0.000 | 1.000 | 15.000 | 15.000 | CUTOFF | [EE07-cutoff.png](evidence/EE07-cutoff.png) |

- **ทิศทางและเหตุผล:** `VGS = VG` และ `ID = K(VGS − VT)² = (VG − 2)²`; ลด `VG` ทำให้ overdrive `VGS − VT` ลดลง และ `ID` ลดลงแบบยกกำลังสอง (`4.000 → 1.000 → 0.000 mA`); กระแสที่ลดลงทำให้แรงดันตกคร่อม `RD` น้อยลง (`8.000 → 2.000 → 0 V`) จึง `VDSQ = 15 − ID×2` เพิ่มขึ้น (`7.000 → 13.000 → 15.000 V`) จนถึง `VG = 1 V < VT = 2 V` อุปกรณ์เข้า Cutoff (`IDQ = 0`, `VDSQ = VDD = 15.000 V`)
- ตรวจกราฟ A ใน `EE07-cutoff.png`: เส้น Bias ตั้งที่ `VGS = 1.000 V` ตัดแกน `ID = 0` ที่ `Q — CUTOFF (1.000 V, 0.000 mA)`; กราฟ B: Q อยู่ที่ `(15.000 V, 0.000 mA)` ปลายล่างของเส้นโหลด

### 5.3 EE08: เปลี่ยน `VT` 2 → 3 V (e-MOSFET Divider Bias)

| ค่า | VT = 2 V (ค่าอ้างอิง) | VT = 3 V | หลักฐาน |
|---|---|---|---|
| IDQ (mA) | 2.000 | 1.072 | [EE08.png](evidence/EE08.png) → [EE08-vt3.png](evidence/EE08-vt3.png) |
| VGSQ (V) | 4.000 | 4.464 | |
| VDSQ (V) | 10.000 | 12.321 | |
| VS (V) | 1.000 | 0.536 | |
| VD (V) | 11.000 | 12.856 | |

- **ทิศทางและเหตุผล:** `VT` สูงขึ้นทำให้ overdrive `VGS − VT` ที่ `VGS` เดิมลดลง → `ID = K(VGS − VT)²` ลดลง (`2.000 → 1.072 mA`); กระแสที่ลดลงทำให้ `VS = ID·RS` ลดลง (`1.000 → 0.536 V`) และเนื่องจาก `VG = 5.000 V` คงที่ `VGS = VG − VS` จึงเพิ่มขึ้น (`4.000 → 4.464 V`) มาชดเชยบางส่วน; แรงดันตกคร่อม `RD + RS` น้อยลง (`5.000 → 2.679 V`) → `VDSQ = 15 − ID×(RD+RS)` เพิ่มขึ้น (`10.000 → 12.321 V`)
- ตรวจกราฟ A ใน `EE08-vt3.png`: เส้น Transfer เลื่อนขวา (เริ่มนำกระแสที่ `VGS = VT = 3 V`) ตัด Bias Line ที่ `(4.464 V, 1.072 mA)`; กราฟ B: Q อยู่ที่ `(12.321 V, 1.072 mA)` บนเส้นโหลด `VDS = 15 − ID×2.5 kΩ`

## 6. Model Limits — ตัวอย่างนอกช่วงแบบจำลอง

### 6.1 OHMIC: EE02 ที่ `VDD = 6 V`

- ค่าที่ได้: `IDQ = 2.000 mA`, `VGSQ = −2.000 V`, `VDSQ = 0.000 V`, `VG = 0.000 V`, `VS = 2.000 V`, `VD = 2.000 V`
- ตรวจ: `VGSQ − VP = −2.000 − (−4) = 2.000 V`; `VDSQ = 0.000 V < 2.000 V` → **OHMIC** + คำเตือน `W-02: VDSQ = 0.000 V < VGSQ − VP = 2.000 V → ohmic/triode region; Shockley/square-law model not applicable`
- ทั้งกราฟ A และ B แสดงแบนเนอร์ `model not applicable (OHMIC)` และสถานะ `OHMIC` (สี amber) — ตัวเลข Q ยังแสดงตามสมการ Shockley แต่ **ไม่ใช่ Q-point ใน Saturation ที่ใช้งานได้**
- **ทำไมต้องเตือน:** สมการ Shockley `ID = IDSS(1 − VGS/VP)²` ใช้ได้เมื่อ channel pinch-off ที่ drain (`VDS ≥ VGS − VP`); เมื่อ `VDS` ต่ำกว่านั้นอุปกรณ์อยู่ใน ohmic/triode region ซึ่ง `ID` จริงขึ้นกับทั้ง `VGS` และ `VDS` (ไม่ใช่แค่ `VGS`) ค่า `2.000 mA` จาก Shockley จึงสูงกว่ากระแสจริงและใช้ยืนยัน Q-point ไม่ได้ — ระบบต้องเตือนไม่ให้ผู้ใช้เข้าใจผิด
- หลักฐาน: [EE02-ohmic.png](evidence/EE02-ohmic.png)

<img src="evidence/EE02-ohmic.png" width="430" alt="EE02 VDD=6: OHMIC + W-02 และแบนเนอร์ model not applicable บนกราฟ A และ B">

### 6.2 ERROR E-05: EE02 ที่ `VDD = 3 V`

- `IDQ = 2.000 mA` ตาม Shockley, `VS = 2.000 V`, `VD = 3 − 2×2 = −1.000 V` → `VDSQ = −3.000 V < −1e-9 V` → **ERROR E-05** (`VDSQ ติดลบ → แบบจำลองใช้ไม่ได้ ไม่มี physical operating point`)
- ตรวจแล้วว่า `E-05` มาก่อน `OHMIC` (เมื่อ `VDSQ` ติดลบชัดเจน ต้องเป็น error ไม่ใช่แค่ `W-02`) — มีเทสต์ใน `web/tests.js` (`VDD = 6 − 1e-6`)
- UI แสดง `ERROR E-05`, ตัวเลขทุกช่องเป็น `—`, ล้างกราฟเดิมทั้งสอง (ไม่มี `<svg>` ค้าง) — ตรวจด้วย browser probe 7

### 6.3 CUTOFF: EE07 ที่ `VG = 1 V` (`< VT = 2 V`)

- ค่าที่ได้: `IDQ = 0.000 mA`, `VGSQ = 1.000 V`, `VDSQ = 15.000 V`, `VG = 1.000 V`, `VS = 0.000 V`, `VD = 15.000 V`, สถานะ **CUTOFF** (ไม่ใช่ error)
- **ทำไม:** e-MOSFET เป็น enhancement-mode (normally-off) — เมื่อ `VGS ≤ VT` ไม่มี inversion channel จึง `ID = 0` และไม่มีแรงดันตกคร่อม `RD` → `VDS = VDD = 15.000 V`; กราฟ A แสดงจุด `Q — CUTOFF (1.000 V, 0.000 mA)` ที่ `ID = 0` (แกน x ครอบ `VG = 1 V`) และกราฟ B แสดง Q ที่ `(15.000 V, 0.000 mA)` ปลายเส้นโหลด
- หลักฐาน: [EE07-cutoff.png](evidence/EE07-cutoff.png)

<img src="evidence/EE07-cutoff.png" width="430" alt="EE07 VG=1: CUTOFF, IDQ=0, VDSQ=15 V และกราฟ A/B แสดง Q — CUTOFF">

### 6.4 ข้อจำกัดแบบจำลองอื่นที่ตรวจในเทสต์

- **JFET `VGS > 0` → `E-04`**: JFET N-channel เป็น depletion-mode ที่ gate เป็น p-n junction; `VGS > 0` ทำให้ gate junction forward-biased เกินขอบเขตแบบจำลอง เช่น JFET Fixed `VG = +1 V` หรือ JFET Divider `R1 = 100, R2 = 400` (`VG = 12 V > 0`) → `ERROR E-04` (ไม่คืน Q-point)
- **d-MOSFET Voltage-Divider ไม่มีทาง Cutoff**: `VG = VDD·R2/(R1+R2) > 0 > VP` เสมอเมื่อ `VDD, R1, R2 > 0` จึงไม่สามารถทำให้ `VGS ≤ VP` ด้วย divider ได้ — เคส Cutoff ของ d-MOSFET ทดสอบผ่าน Fixed Bias (`VG = VP` หรือต่ำกว่า) แทน; ส่วน d-MOSFET ยอมให้ `VGS > 0` (EE04, EE06) เพราะเป็น depletion-mode ที่นำกระแสได้ทั้งสองโพลาริตีของ `VGS`
- **Input ไม่ถูกต้อง → `E-01`/`E-02`**: ช่องว่างหรือไม่ใช่ตัวเลข (`NaN`) → `E-01`; ค่านอกช่วง เช่น `VDD ≤ 0`, `IDSS ≤ 0`, `VP ≥ 0`, `RD < 0`, `RS ≤ 0` (Self), `R1/R2 ≤ 0` (Divider), `K ≤ 0`, `VT ≤ 0` → `E-02`; คู่ device/bias ที่ไม่รองรับ → `E-02`; error ทุกกรณีล้างตัวเลขและกราฟเดิมทันที (ตรวจด้วย browser probe 5 และ 7)

## 7. Independent Verification — Python vs JavaScript

- **JS (แอปจริง):** `FETPhysics.solveCase` ใช้ bisection บน physical bracket สูงสุด 200 รอบ, tolerance `1e-12 mA`
- **Python (อิสระ):** แก้สมการ quadratic แบบ analytic (`a·ID² + b·ID + c = 0`) แล้วเลือกรากทางฟิสิกส์ด้วยเงื่อนไข `VGS > threshold`, `ID ≥ 0` (และ JFET `VGS ≤ 0`) — เป็นขั้นตอนวิธีคนละแบบกับ JS

| กรณี | max &#124;Python − JS&#124; | Status (Python / JS) | ผล |
|---|---|---|---|
| EE01 | 0.000×10⁰ | SATURATION / SATURATION | MATCH |
| EE02 | 1.364×10⁻¹² | SATURATION / SATURATION | MATCH |
| EE03 | 1.483×10⁻¹³ | SATURATION / SATURATION | MATCH |
| EE04 | 0.000×10⁰ | SATURATION / SATURATION | MATCH |
| EE05 | 1.137×10⁻¹² | SATURATION / SATURATION | MATCH |
| EE06 | 5.507×10⁻¹⁴ | SATURATION / SATURATION | MATCH |
| EE07 | 0.000×10⁰ | SATURATION / SATURATION | MATCH |
| EE08 | 2.842×10⁻¹³ | SATURATION / SATURATION | MATCH |
| EE09 | 1.137×10⁻¹³ | SATURATION / SATURATION | MATCH |

- ค่าคลาดเคลื่อนสูงสุด `1.364×10⁻¹²` (ที่ `EE02.vdsqV`) ต่ำกว่า tolerance `1e-6` มาก → ยืนยันว่าผลจากสองวิธีตรงกันทั้ง 9/9 กรณี
- `web/tests.html`: **38 passed, 0 failed** (physics 26, cases 5, schematic 2, plots 5) — ครอบคลุม EE01–EE09, boundary tolerance `1e-9 V`, `E-01/E-02/E-04/E-05`, `W-02`, Cutoff, load line `RD+RS = 0`, และ Cutoff Q นอกแกน x
- Lab 05 tests (`tests/`): **42 passed** — ไม่มีการแก้ไฟล์ Lab 05

### รายการภาพหลักฐานทั้งหมด (`docs/evidence/`)

| กลุ่ม | ไฟล์ |
|---|---|
| Coverage EE01–EE09 | `EE01.png`, `EE02.png`, `EE03.png`, `EE04.png`, `EE05.png`, `EE06.png`, `EE07.png`, `EE08.png`, `EE09.png` |
| Sensitivity | `EE02-rs2.png`, `EE07-vg3.png`, `EE08-vt3.png` |
| Model Limits | `EE02-ohmic.png`, `EE07-cutoff.png` |
