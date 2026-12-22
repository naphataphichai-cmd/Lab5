# Lab 06 — FET Bias & Q-Point Analyzer (Web App)

เว็บแอป Static (HTML + CSS + JavaScript ล้วน ไม่มี framework/build/backend/dependencies)
สำหรับวิเคราะห์ **Q-point ของ FET แบบ N-channel DC** ครบ 3 ตระกูล × 4 วิธีไบอัส
ครอบคลุมกรณีใบงาน **EE01–EE09** พร้อมกราฟ Transfer × Bias, Drain Load Line, วงจร SVG,
สมการแทนค่า, สถานะ/คำเตือน และการปรับค่าพารามิเตอร์แบบทันที

- **เปิดออนไลน์ (GitHub Pages):** <https://naphataphichai-cmd.github.io/Lab5/>
  - เปิดใช้ครั้งแรก: repo → **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**
- **เปิดในเครื่อง (ไม่ต้องติดตั้ง ไม่ต้องมี server):** ดับเบิลคลิก [`index.html`](index.html)
  (ใช้ classic script ไม่ใช่ ES module จึงทำงานบน `file://` ได้)
- เอกสารประกอบ:
  - แบบออกแบบ/สเปก: [`docs/lab06-design.md`](docs/lab06-design.md)
  - หลักฐานตรวจสอบ (Coverage, Equation Consistency, Graphical Q-point, Sensitivity, Model Limits): [`docs/lab06-validation.md`](docs/lab06-validation.md)
  - คำตอบคำถามสรุปการเรียนรู้ 5 ข้อ: [`docs/lab06-answers.md`](docs/lab06-answers.md)
  - ภาพหน้าจอ 14 ภาพ: [`docs/evidence/`](docs/evidence/)

## ความสามารถ

- **Device × Bias ที่รองรับ (9 กรณี):**

  | Device | Fixed | Self | Divider | Feedback |
  |---|---|---|---|---|
  | JFET | EE01 | EE02 | EE03 | — (ปิดใน UI) |
  | d-MOSFET | EE04 | EE05 | EE06 | — (ปิดใน UI) |
  | e-MOSFET | EE07 | — (ปิดใน UI) | EE08 | EE09 |

- **แบบจำลองอุปกรณ์:** JFET/d-MOSFET `ID = IDSS(1 − VGS/VP)²` (`VP < 0`; d-MOSFET ยอม `VGS > 0`, JFET `VGS > 0` → `E-04`);
  e-MOSFET `ID = K(VGS − VT)²` (`K` หน่วย mA/V², `VGS ≤ VT` = Cutoff)
- **สมการไบอัส:** Fixed `VGS = VG`; Self `VGS = −ID·RS`; Divider `VG = VDD·R2/(R1+R2)`, `VGS = VG − ID·RS`;
  Feedback `VGS = VDS = VDD − ID·RD`
- **ผลลัพธ์:** `IDQ`, `VGSQ`, `VDSQ`, `VG`, `VS`, `VD` (หน่วย mA / V), Device & Bias, Operating Status
  (`SATURATION` / `OHMIC` + `W-02` / `CUTOFF` / `ERROR E-01, E-02, E-04, E-05`) — ตัวเลข กราฟ และสถานะมาจากผลคำนวณชุดเดียวกัน
- **กราฟ 2 แบบ:** (A) Transfer Characteristic × Bias Line บนแกน `VGS–ID` พร้อมจุด Q;
  (B) DC Drain Load Line + Q บนแกน `VDS–ID` (ไม่นำ Shockley ไปตัดกับ Load Line บนแกนเดียวกัน)
- **วงจร SVG** แยกสัญลักษณ์ JFET / d-MOSFET / e-MOSFET และต่อตามวิธีไบอัสจริง;
  แสดง `RG = 1 MΩ` คงที่พร้อมหมายเหตุ `IG ≈ 0` (ไม่มีช่องกรอก)
- **ปรับค่าได้ทันที:** แก้ `VDD, RD, RS, R1, R2, VG, IDSS, VP, VT, K` แล้วตัวเลข กราฟ วงจร และสถานะอัปเดตพร้อมกัน;
  ปุ่ม "โหลดค่าอ้างอิง" คืนค่าเริ่มต้นของกรณีนั้น; ข้อมูลไม่ถูกต้องจะล้างตัวเลข/กราฟเดิมทันที
- **หน่วย:** `mA`, `kΩ`, `V`, `mA/V²` (แสดงหน่วยทุกช่อง)

## วิธีรันเทสต์

| ชุดทดสอบ | วิธีรัน | ผล |
|---|---|---|
| Web app (physics, cases, schematic, plots) | เปิด [`web/tests.html`](web/tests.html) ในเบราว์เซอร์ | **38 passed, 0 failed** (ดู `window.__TEST_RESULTS__`) |
| Lab 05 (Python) | `python -m unittest discover -s tests -t .` | **42 passed** |

## ไฟล์ของ Lab 06

| ไฟล์ | หน้าที่ |
|---|---|
| [`index.html`](index.html) | หน้าเว็บหลัก (UI ภาษาไทย + คำศัพท์เทคนิคอังกฤษ) |
| [`web/style.css`](web/style.css) | ธีมและ layout |
| [`web/physics.js`](web/physics.js) | แบบจำลองอุปกรณ์, สมการไบอัส, bisection หา Q, ตรวจ region/error, จัดรูปแบบหน่วย |
| [`web/cases.js`](web/cases.js) | ค่าเริ่มต้น EE01–EE09 และการรองรับ device × bias |
| [`web/schematic.js`](web/schematic.js) | วงจร SVG ตาม device/bias |
| [`web/plots.js`](web/plots.js) | กราฟ SVG: Transfer × Bias และ Drain Load Line |
| [`web/app.js`](web/app.js) | state, การผูก event และการอัปเดต DOM |
| [`web/tests.html`](web/tests.html), [`web/tests.js`](web/tests.js) | ชุดทดสอบในเบราว์เซอร์ 38 เทสต์ |

> ไฟล์ Lab 05 (`jfet_analyzer/`, `docs/design.md`, `docs/validation.md`, `docs/figures/`, `docs/ideas.md`, `tests/`) คงไว้ไม่แก้ไข

---

# Lab 05 — N-channel JFET Transfer & DC Self-Bias (CLI)

เครื่องมือ CLI ขนาดเล็กสำหรับคำนวณ **Transfer Characteristic** ตามสมการ Shockley
และ **จุดทำงาน Q ของวงจร DC Self-Bias** ของ N-channel JFET พร้อมตรวจว่าคำตอบอยู่
ในบริเวณที่แบบจำลองอ้างได้ (`VDSQ >= VGSQ - VP`) หรือไม่

- หลักการทำงานและข้อตกลงหน่วย: [`docs/design.md`](docs/design.md)
- ไอเดียก่อนใช้ AI และผล review: [`docs/ideas.md`](docs/ideas.md)
- ผลตรวจ 6 กรณี (J1–J6): [`docs/validation.md`](docs/validation.md)

## ข้อกำหนด

- Python 3.10 ขึ้นไป
- `matplotlib` (ตัวเดียว) — ติดตั้งด้วย `python -m pip install matplotlib`
- ไม่ต้องติดตั้งแพ็กเกจอื่น ไม่ต้องใช้ Flask/ngspice

## หน่วยที่ใช้ทั้งระบบ

| ปริมาณ | หน่วย |
|---|---|
| กระแส `IDSS`, `ID` | mA |
| แรงดัน `VP`, `VGS`, `VDD`, `VDS` | V |
| ความต้านทาน `RD`, `RS` | kΩ (พิมพ์ใน CLI ว่า `kohm`) |

`mA × kΩ = V` จึงคำนวณด้วยค่าดิบได้โดยไม่ต้องแปลงหน่วย — โปรแกรมจะไม่รับค่า
ที่เป็น A หรือ Ω และไม่มีโค้ดแปลงหน่วยภายใน

## สมการและภาพอ้างอิง (ไว้ตรวจโปรแกรม)

![วงจร DC self-bias และกราฟ transfer characteristic พร้อมจุด Q ของเคส J4](docs/figures/selfbias-transfer.svg)

*ภาพที่ 1 — วงจร DC Self-Bias (ซ้าย) และ Transfer Characteristic พร้อมจุด Q (ขวา)
ใช้ค่าจริงของเคส J4 ใน [`docs/validation.md`](docs/validation.md): `IDSS = 8 mA`, `VP = −4 V`,
`VDD = 15 V`, `RD = 2 kΩ`, `RS = 1 kΩ` → `IDQ = 2 mA`, `VGSQ = −2 V`, `VDSQ = 9 V` (SATURATION)*

อยากลองปรับค่าเอง: โหลด [`docs/figures/explore.html`](docs/figures/explore.html) แล้วเปิดในเบราว์เซอร์
(ไฟล์เดียว ไม่ต้องติดตั้งอะไร ไม่ต้องมี server) เลื่อนสไลเดอร์ `IDSS`/`VP`/`VDD`/`RD`/`RS`
แล้ว `IDQ`, `VGSQ`, `VDSQ`, จุด Q และสถานะ SATURATION/OHMIC จะอัปเดตสด มีปุ่ม preset
J4, J5 (`VDD = 6 V`) และ `RS = 10 kΩ` — ตรวจเทียบกับ CLI แล้ว 5 ชุด ตรงกันถึงทศนิยม 9 ตำแหน่ง

Shockley transfer characteristic (ใช้เมื่อ `VP ≤ VGS ≤ 0`):

$$I_D = I_{DSS}\left(1 - \frac{V_{GS}}{V_P}\right)^2$$

Self-bias equations (DC):

$$V_G \approx 0 \qquad V_S = I_D R_S \qquad V_{GS} = -I_D R_S$$

$$V_D = V_{DD} - I_D R_D \qquad V_{DS} = V_{DD} - I_D (R_D + R_S)$$

แทน `VGS = −ID·RS` ลงใน Shockley แล้วแก้หา `ID`:

$$I_D = I_{DSS}\left(1 - \frac{I_D R_S}{\lvert V_P \rvert}\right)^2$$

| สมการ | ฟังก์ชันในโค้ด |
|---|---|
| `ID(VGS)` ตาม Shockley | `transfer.drain_current_ma()` |
| `VGS = −ID·RS` แทนค่าลงในสมการ | `selfbias._residual_ma()` |
| หา `IDQ` ด้วย bisection บน `[0, min(IDSS, abs(VP)/RS)]` | `selfbias.solve_idq_ma()` |
| `VG`, `VS`, `VD`, `VGSQ`, `VDSQ` | `selfbias.operating_point()` |
| `VDSQ ≥ VGSQ − VP` → SATURATION / OHMIC | `selfbias.classify_region()` |

โปรแกรมไม่แก้สมการกำลังสองแล้วเลือกราก แต่ใช้ bisection บนช่วงที่บังคับขอบเขตฟิสิกส์ไว้แล้ว
(`0 ≤ ID ≤ min(IDSS, abs(VP)/RS)`) รากลวงที่อยู่นอกช่วงจึงถูกตัดออกตั้งแต่ต้น — เคส J4
สมการกำลังสองให้ราก `ID = 2 mA` และ `8 mA` โดยราก 8 mA ให้ `VGS = −8 V < VP` จึงเป็นรากลวง

## วิธีรัน

### 1) Transfer curve

```bash
python -m jfet_analyzer transfer --idss 8 --vp -4
```

สร้าง `outputs/transfer_curve.png` และพิมพ์ตาราง 21 แถวกระจายในช่วง `VP..0`

กำหนดช่วง sweep เองได้ (ค่าเริ่มต้นคือ `VP..0`):

```bash
python -m jfet_analyzer transfer --idss 8 --vp -4 --vgs-min -3 --vgs-max -1
```

ตรวจจุดเดียวตามใบงาน (J1–J3):

```bash
python -m jfet_analyzer transfer --idss 8 --vp -4 --vgs 0 -2 -4
```

```text
IDSS = 8.000 mA, VP = -4.000 V
VGS (V)   ID (mA)
   0.000     8.000
  -2.000     2.000
  -4.000     0.000
Plot: outputs\transfer_curve.png
```

### 2) Self-bias Q-point

```bash
python -m jfet_analyzer selfbias --vdd 15 --rd 2 --rs 1 --idss 8 --vp -4
```

```text
VDD = 15.000 V, RD = 2.000 kohm, RS = 1.000 kohm, IDSS = 8.000 mA, VP = -4.000 V
IDQ  = 2.000 mA
VGSQ = -2.000 V
VDSQ = 9.000 V
VD   = 11.000 V
VS   = 2.000 V
Status: SATURATION (model valid)
```

กรณีที่แบบจำลองใช้ไม่ได้ (`VDD = 6 V` ให้ `VDSQ = 0 V < VGSQ - VP = 2 V`):

```bash
python -m jfet_analyzer selfbias --vdd 6 --rd 2 --rs 1 --idss 8 --vp -4
```

```text
Status: OHMIC (model not applicable)
WARNING W-02: VDSQ=0.000 V < VGSQ - VP=2.000 V -> ohmic region, Shockley model not applicable
```

เพิ่ม `--show-q` เพื่อวาดจุด Q และเส้น self-bias ทับบนกราฟ Transfer
(ไฟล์ `outputs/q_point.png`)

## ขอบเขตของแบบจำลอง

- ใช้ได้เฉพาะ N-channel JFET, DC, อุดมคติ (อุณหภูมิคงที่, `IG ≈ 0`)
- Shockley ใช้ในช่วง `VP <= VGS <= 0`; `VGS <= VP` คือ cutoff (`ID = 0`)
- `VGS > 0` และ `VP >= 0` ถูกปฏิเสธ (`E-02`/`E-04`) ไม่ใช่คำตอบที่ใช้ได้
- Self-bias ไม่มีสถานะ cutoff: เมื่อ `RS` จำกัด ระบบมีรากเดียวที่ `VGS > VP` เสมอ
- ถ้า `VDSQ < VGSQ - VP` โปรแกรมจะพิมพ์ค่าดิบพร้อม `WARNING W-02` และไม่ถือว่า
  เป็น Q-point ที่ใช้ได้ (ไม่จำลองบริเวณ triode)
- ถ้า `VDSQ < 0` ถือว่าแบบจำลองใช้ไม่ได้ (`E-05`, exit 2)

## เทสต์

```bash
python -m unittest discover -s tests -t . -v
```

42 เทสต์ (stdlib `unittest` ไม่ต้องติดตั้งเพิ่ม)

## โครงสร้าง

```text
jfet_analyzer/
├── inputs.py      # ตรวจชนิด/ช่วง/หน่วย + dataclass
├── transfer.py    # สมการ Shockley + sweep VGS
├── selfbias.py    # bisection หา IDQ + ตรวจ region
├── plotting.py    # กราฟ PNG (Agg backend)
├── cli.py         # argparse + แสดงผล + exit code
└── __main__.py
tests/             # unittest
outputs/           # transfer_curve.png, q_point.png
docs/              # ideas.md, design.md, validation.md, figures/
```
