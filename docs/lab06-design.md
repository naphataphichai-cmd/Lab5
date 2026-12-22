# Lab 06 — FET Bias & Q-Point Analyzer (Web): Design

> **STATUS: APPROVED v0.1 — 2026-12-22**
> อนุมัติโดยเจ้าของโปรเจกต์แล้ว (ดู §17) — เริ่มเขียนแผนและโค้ดได้

ขอบเขตอ้างอิง: ใบงาน ENG29 2121 Lab 06 — Engineering Requirements: FET Bias & Q-Point
Analyzer (Student-designed Web Interface) — ต่อยอดจาก Repository ของ Lab 05
(`jfet-analyzer` เดิม) โดยไม่แก้ของ Lab 05 ที่ส่งไปแล้ว

---

## 1. Problem Statement

ผู้ใช้ (นักศึกษาวิศวกรรมไฟฟ้าปี 2) ต้องหา Q-point ของวงจรไบอัส FET สามตระกูล
(JFET, d-MOSFET, e-MOSFET) ในสี่วิธีไบอัส (Fixed, Self-Bias, Voltage-Divider,
Drain-to-Gate Feedback) แล้วอธิบายได้ว่าจุด Q เกิดจากจุดตัดของ **Device Transfer
Characteristic** กับ **Bias Relation** และอยู่บน **DC Drain Load Line** อย่างไร

ปัญหาที่ทำให้เข้าใจผิดง่าย: (ก) เครื่องหมายของ `VP < 0` และสมการของแต่ละตระกูล
(Shockley ใช้กับ JFET/d-MOSFET, Square-law + `VT` ใช้กับ e-MOSFET) (ข) การเลือกราก
ทางฟิสิกส์เมื่อสมการกลายเป็น quadratic (ค) การตรวจว่า Q อยู่ใน Saturation จริงหรือ
ไม่ (`VDS ≥ VGS − VP` หรือ `VDS ≥ VGS − VT`) และ (ง) e-MOSFET อาจเป็น Cutoff
เมื่อ `VGS ≤ VT` และ JFET ใช้ `VGS > 0` ไม่ได้

ระบบที่สร้างจึงเป็น **Web App หน้าเดียว** ที่ให้เลือกชนิด FET + วิธีไบอัส (9 กรณี
EE01–EE09), ปรับพารามิเตอร์, เห็นวงจร/สมการ/การแทนค่า, เห็น `IDQ, VGSQ, VDSQ`
พร้อม `VG, VS, VD`, สถานะ/คำเตือน และกราฟสองรูปที่อัปเดตตามค่าจริงทันที

## 2. ผู้ใช้และสถานการณ์ใช้งาน

- **ผู้ใช้:** เจ้าของโปรเจกต์และอาจารย์ผู้ตรวจ (เปิดผ่านลิงก์ GitHub Pages หรือเปิดไฟล์ในเครื่อง)
- **ใช้เมื่อ:** ตรวจการบ้าน EE01–EE09, ทดลองเปลี่ยน `RS`/`VG`/`VT`/`VDD` แล้วดูว่า Q และกราฟขยับอย่างไร
- **ไม่ใช่:** โปรแกรมจำลอง SPICE, เครื่องออกแบบวงจรจริง, ระบบหลายหน้า/มี login

## 3. ขอบเขต

### 3.1 ตาราง 9 กรณีที่ต้องรองรับ (EE01–EE09)

| รหัส | ชนิด FET | วิธีไบอัส | พารามิเตอร์ที่ปรับได้ |
|---|---|---|---|
| EE01 | JFET (N) | Fixed Bias | `VDD, RD, IDSS, VP, VG` (+ `RG` แสดงผลอย่างเดียว) |
| EE02 | JFET (N) | Self-Bias | `VDD, RD, RS, IDSS, VP` |
| EE03 | JFET (N) | Voltage-Divider Bias | `VDD, RD, RS, IDSS, VP, R1, R2` |
| EE04 | d-MOSFET (N) | Fixed Bias | `VDD, RD, IDSS, VP, VG` (+ `RG`) |
| EE05 | d-MOSFET (N) | Self-Bias | `VDD, RD, RS, IDSS, VP` |
| EE06 | d-MOSFET (N) | Voltage-Divider Bias | `VDD, RD, RS, IDSS, VP, R1, R2` |
| EE07 | e-MOSFET (N) | Fixed Bias | `VDD, RD, VT, K, VG` (+ `RG`) |
| EE08 | e-MOSFET (N) | Voltage-Divider Bias | `VDD, RD, RS, VT, K, R1, R2` |
| EE09 | e-MOSFET (N) | Drain-to-Gate Feedback Bias | `VDD, RD, VT, K` (+ `RG` แสดงผลอย่างเดียว) |

- คู่ที่ไม่อยู่ในตาราง (JFET+Feedback, d-MOSFET+Feedback, e-MOSFET+Self) **ปิดปุ่ม** ใน UI
- `RS = 0` ใน Fixed Bias และ Feedback Bias เป็นค่าคงที่ของวงจร (source ต่อกราวด์) ไม่ใช่ input
- `RG` (kΩ) แสดงในวงจร/แผงสมการพร้อมหมายเหตุ "ไม่มีผลต่อ Q ในอุดมคติ `IG ≈ 0`" — ไม่มีช่องกรอก

### 3.2 In scope

- Web App static หน้าเดียว: `index.html` + `web/*.js` + `web/style.css` (ไม่ใช้ framework, ไม่มี build step)
- ฟิสิกส์ของทั้ง 9 กรณี (device model, bias relation, solver, region check, node voltages)
- กราฟ 2 รูปต่อกรณี (SVG): Transfer × Bias Line และ Drain Load Line + Q
- วงจร Schematic 9 แบบ (SVG) ที่ตรงกับชนิดอุปกรณ์ (JFET / d-MOSFET / e-MOSFET) และวิธีไบอัส
- แผงสมการ + การแทนค่า (equation steps) และข้อความสถานะ/คำเตือน
- ชุดทดสอบในเบราว์เซอร์ `web/tests.html` (ไม่ต้องติดตั้งอะไร)
- เอกสาร: `docs/lab06-design.md` (นี้), `docs/lab06-validation.md`,
  `docs/lab06-answers.md` (ตอบคำถาม 5 ข้อท้ายใบงาน), อัปเดต `README.md`
- หลักฐานภาพหน้าจอใน `docs/evidence/` (PNG)

### 3.3 Out of scope (และเหตุผล)

| ไม่ทำ | เหตุผล |
|---|---|
| P-channel, วงจร AC/สัญญาณเล็ก/ชั่วครู่ | ใบงานกำหนด N-channel DC |
| จำลองบริเวณ Ohmic/Triode (แก้สมการใหม่) | แบบจำลอง Shockley/Square-law ใช้ไม่ได้ — ระบบแค่ **เตือน** `W-02` เหมือน Lab 05 |
| กระแสเกตจริง, อุณหภูมิ, พารามิเตอร์غيرอุดมคติ | สมมติฐานอุดมคติของใบงาน |
| Backend/Flask/ฐานข้อมูล/login | เลือก static page + GitHub Pages; ไม่มีอะไรต้องคำนวณฝั่งเซิร์ฟเวอร์ |
| แก้โค้ด/เอกสาร Lab 05 (`jfet_analyzer/`, `docs/design.md`, `docs/validation.md`, `docs/figures/`) | ของ Lab 05 ส่งไปแล้ว ต้องไม่เปลี่ยน |
| เก็บประวัติการคำนวณ / export PDF | ไม่ได้อยู่ในใบงาน — เก็บบางอย่างที่ลดเวลาไม่ได้ |

## 4. หน่วยและนิยามเครื่องหมาย

| ปริมาณ | หน่วย | หมายเหตุ |
|---|---|---|
| `IDSS`, `ID`, `IDQ`, `K` | mA, mA/V² | `K` ของ e-MOSFET เป็น mA/V² |
| `VP`, `VT`, `VGS`, `VDS`, `VDD`, `VG`, `VD`, `VS` | V | |
| `RD`, `RS`, `R1`, `R2`, `RG` | kΩ | `mA × kΩ = V` |

- `VP = VGS(off) < 0` สำหรับ JFET และ d-MOSFET (N-channel)
- `VT > 0` สำหรับ e-MOSFET (N-channel enhancement)
- แรงดันทุกค่าอ้างอิงกราวด์ (GND = 0 V); `VGS = VG − VS`, `VDS = VD − VS`
- ไม่มีชั้นแปลงหน่วย — ค่าที่กรอกต้องเป็นหน่วยนี้เท่านั้น
- ข้อความ UI เป็นภาษาไทย + ศัพท์เทคนิคอังกฤษ (mA, V, kΩ, VGS, Saturation ฯลฯ)

## 5. โมเดลอุปกรณ์และสมการไบอัส

### 5.1 Device Transfer Model

| ตระกูล | สมการ | เงื่อนไข |
|---|---|---|
| JFET (N) | `ID = IDSS (1 − VGS/VP)²` | `VP < VGS ≤ 0`; `VGS ≤ VP` → `ID = 0` (Cutoff); `VGS > 0` → **ไม่รองรับ** (`E-04`) |
| d-MOSFET (N) | `ID = IDSS (1 − VGS/VP)²` | `VGS > VP` (ใช้ได้ทั้ง `VGS` ลบ/ศูนย์/บวก); `VGS ≤ VP` → `ID = 0` (Cutoff) |
| e-MOSFET (N) | `ID = K (VGS − VT)²` | `VGS > VT`; `VGS ≤ VT` → `ID = 0` (Cutoff) |

### 5.2 Bias Relation (ใช้แทน `VGS` ในสมการอุปกรณ์)

| วิธีไบอัส | สูตร | หมายเหตุ |
|---|---|---|
| Fixed | `VGS = VG` | Source ต่อกราวด์ (`RS = 0`); `VG` คือ Gate Bias Voltage ที่กำหนด |
| Self-Bias | `VGS = −ID·RS` | `VG ≈ 0` ผ่าน `RG` |
| Voltage-Divider | `VG = VDD·R2/(R1+R2)`, `VGS = VG − ID·RS` | `R1` จาก `VDD` ไป Gate, `R2` จาก Gate ไปกราวด์ |
| Drain-to-Gate Feedback | `VGS = VDS = VDD − ID·RD` | Gate ต่อ Drain ผ่าน `RG` (`IG ≈ 0`), Source ต่อกราวด์ |

### 5.3 Node Voltages หลังได้ `IDQ`

```
VS  = IDQ · RS            (RS = 0 สำหรับ Fixed / Feedback)
VD  = VDD − IDQ · RD
VDSQ = VD − VS = VDD − IDQ (RD + RS)
VG  = VDD·R2/(R1+R2)      (Divider)
    = VG (input)          (Fixed)
    = 0                    (Self-Bias)
    = VD = VGSQ            (Feedback)
VGSQ = bias relation ที่ IDQ   (และต้องเท่ากับค่าที่ทำให้ ID อุปกรณ์ = IDQ)
```

## 6. วิธีแก้สมการ (Solver)

หลักการเดียวกับ Lab 05: **ไม่แก้ quadratic แล้วเลือกราก** แต่ใช้ **bisection บนช่วงที่
บังคับขอบเขตฟิสิกส์อยู่แล้ว** ทำให้รากลวงถูกตัดออกตั้งแต่ต้น และได้รากเดียว

นิยาม residual: `f(ID) = ID_device(VGS(ID)) − ID` โดย `VGS(ID)` มาจาก bias relation

| วิธีไบอัส | ช่วง `[lo, hi]` | เหตุผล |
|---|---|---|
| Fixed (รวม Divider ที่ `RS = 0`) | ไม่ต้อง bisection: `VGS = VG`, `ID = ID_device(VG)` | ค่าคงที่ |
| Self-Bias | `[0, min(IDSS, abs(VP)/RS)]` | `f(0) = IDSS > 0`; ที่ `hi` อุปกรณ์ cutoff → `f = −hi ≤ 0` |
| Voltage-Divider (`RS > 0`) | `[0, (VG − VP)/RS]` (JFET/d-MOSFET) หรือ `[0, (VG − VT)/RS]` (e-MOSFET) | ที่ `hi` ได้ `VGS = VP`/`VT` → `ID_device = 0` → `f = −hi < 0` |
| Feedback | `[0, (VDD − VT)/RD]` | ที่ `hi` ได้ `VGS = VT` → `ID_device = 0` → `f = −hi < 0` |

- Bisection: สูงสุด 200 รอบ, หยุดเมื่อ `hi − lo < 1e-12` mA, คืน `(lo+hi)/2`
- เงื่อนไข cutoff ตรวจก่อนแก้: ถ้า `VGS(ID=0)` (คือ `VG` ของ Fixed/Divider, `VDD` ของ Feedback,
  `0` ของ Self-Bias) ทำให้อุปกรณ์ cutoff → สถานะ `CUTOFF` ทันที ไม่เรียก bisection
  (Self-Bias พิสูจน์แล้วว่าไม่มี cutoff เมื่อ `RS > 0` และ `IDSS > 0`)
- หลังได้ `IDQ` คำนวณ `VDSQ` แล้ว snap ค่าใกล้ศูนย์ด้วย `VDS_TOL_V = 1e-9` V (เหมือน Lab 05)
  เพื่อไม่ให้ `VDSQ = −0.000` หรือ `VDSQ = 0` พลาดขอบเขตด้วย floating-point noise

## 7. สถานะ คำเตือน และ Error Taxonomy

### 7.1 ผลลัพธ์ (Result) — เรียงตามลำดับที่ตรวจ

| ลำดับ | เงื่อนไข | `status` | สิ่งที่แสดง |
|---|---|---|---|
| 1 | input ผิดกฎ (§7.2) | `ERROR` | รหัส + ข้อความ, **ไม่แสดงตัวเลข/กราฟ** (ไม่ค้างคำตอบเดิม) |
| 2 | อุปกรณ์ cutoff ที่ `ID = 0` (§6) | `CUTOFF` | `IDQ = 0`, `VGSQ = VGS(ID=0)`, `VDSQ = VDD`, `VD = VDD`, `VS = 0` — ไม่ใช่ error |
| 3 | JFET และ `VGSQ > 0` | `ERROR E-04` | "JFET N-channel ใช้ VGS > 0 ไม่ได้ (gate junction forward-biased)" |
| 4 | `VDSQ < −VDS_TOL_V` | `ERROR E-05` | "VDSQ < 0 → แบบจำลองใช้ไม่ได้ ไม่มี physical operating point" |
| 5 | `VDSQ < Vov − VDS_TOL_V` โดย `Vov = VGSQ − VP` (JFET/d-MOSFET) หรือ `VGSQ − VT` (e-MOSFET) | `OHMIC` + `W-02` | แสดงค่าดิบพร้อมเตือน "ohmic/triode region — Shockley/square-law model not applicable" (ไม่เรียกว่า Q-point ที่ใช้ได้) |
| 6 | นอกนั้น | `SATURATION` | "model valid" |

### 7.2 Error Codes (input)

| รหัส | เงื่อนไข |
|---|---|
| `E-01` | ค่าที่กรอกไม่ใช่ตัวเลขหรือไม่ finite |
| `E-02` | ค่านอกช่วง: `IDSS ≤ 0`, `VP ≥ 0`, `VT ≤ 0`, `K ≤ 0`, `VDD ≤ 0`, `RD < 0`, `RS < 0`, `R1 ≤ 0`, `R2 ≤ 0`, `RS = 0` ใน Self-Bias, `RD = 0` ใน Feedback, `RS < 0`/`RD < 0` |
| `E-04` | JFET: `VGSQ > 0` (Fixed Bias ที่ `VG > 0`, หรือ Divider ที่ได้ `VGS > 0`) |
| `E-05` | `VDSQ < 0` |

- ข้อความ error ภาษาไทย/อังกฤษปนกันได้ แต่ต้องมีรหัสขึ้นต้นเสมอ
- ไม่มี `E-03` ใน Lab 06 (ไม่มีช่วง sweep ให้ตรวจ)

## 8. สถาปัตยกรรม

Static web app ล้วน — ไม่มี backend, ไม่มี build, ไม่มี dependency ภายนอก
ใช้ **classic script** (ไม่ใช่ ES module) เพื่อให้เปิดผ่าน `file://` ได้ด้วย (Chrome
บล็อก ES module บน `file://`) แต่ละไฟล์ห่อ IIFE แล้วแนบ namespace เดียวบน `window`

```mermaid
flowchart LR
    U[ผู้ใช้] -->|เลือก device/bias, แก้ค่า| APP[web/app.js<br/>state + wiring]
    APP -->|params| PHY[web/physics.js<br/>device model + bias + bisection + region]
    PHY -->|Result| APP
    APP --> SCH[web/schematic.js<br/>SVG วงจรตามกรณี]
    APP --> PLT[web/plots.js<br/>SVG กราฟ A/B]
    APP --> DOM[DOM: ผลลัพธ์ + สมการ + status]
    CASES[web/cases.js<br/>EE01–EE09 defaults] --> APP
    T[tests.html + tests.js] --> PHY
```

```
index.html  ──loads──▶ web/style.css
            ──loads──▶ web/cases.js ─▶ web/physics.js ─▶ web/schematic.js ─▶ web/plots.js ─▶ web/app.js
web/tests.html ──loads──▶ web/physics.js ─▶ web/tests.js   (ไม่โหลด DOM app)
```

### 8.1 ไฟล์และหน้าที่

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | โครงหน้า (header, ตัวเลือก device/bias, แผงพารามิเตอร์/วงจร/ผลลัพธ์/กราฟ) + `<script>` ตามลำดับ |
| `web/style.css` | ธีมเดียวกับ Lab 05 (`#103658`, teal `#07766e`, brown `#a65a2c`, blue `#2a5d9f`) |
| `web/physics.js` | ฟิสิกส์ล้วน — ไม่แตะ DOM: device models, bias relations, validation, solver, region, node voltages, formatting |
| `web/cases.js` | นิยาม EE01–EE09: รหัส, ชื่อ, device, bias, ค่าเริ่มต้น (ค่าอ้างอิงใบงาน), รายการ field ที่แสดง |
| `web/schematic.js` | สร้าง SVG วงจรของแต่ละกรณี (สัญลักษณ์ JFET / d-MOSFET / e-MOSFET แยกกันชัดเจน) |
| `web/plots.js` | สร้าง SVG กราฟ A (Transfer × Bias Line) และ B (Drain Load Line + Q) |
| `web/app.js` | state `{caseId, params}`, event wiring, เรียก physics → วาดทุกอย่าง, จัดการ error/clear |
| `web/tests.html` + `web/tests.js` | test runner เล็ก ๆ ในเบราว์เซอร์ (ไม่ต้องติดตั้ง) + ชุดทดสอบ |

### 8.2 API ของ `web/physics.js` (namespace `FETPhysics`)

```js
// device models
shockleyCurrentMa(idss, vp, vgs)        // VGS <= VP → 0; else IDSS(1−VGS/VP)^2
squareLawCurrentMa(k, vt, vgs)          // VGS <= VT → 0; else K(VGS−VT)^2
deviceCurrentMa(device, params, vgs)    // dispatch: 'jfet' | 'dmosfet' → shockley; 'emosfet' → squareLaw

// solver หลัก
solveCase(device, bias, params) -> Result
// Result (สำเร็จ):
// { ok: true, status: 'SATURATION' | 'OHMIC' | 'CUTOFF',
//   idqMa, vgsqV, vdsqV, vgV, vsV, vdV, vovV,
//   warnings: string[],            // W-02 ถ้า OHMIC
//   steps: { biasLine: string, deviceEq: string, substitution: string, check: string } }
// Result (ล้มเหลว):
// { ok: false, error: { code: 'E-01'|'E-02'|'E-04'|'E-05', message: string } }
```

- `params` เป็น object ของค่าตัวเลขตามหน่วยใน §4: `{vdd, rd, rs, r1, r2, idss, vp, vt, k, vg}`
  (field ที่กรณีนั้นไม่ใช้ เป็น `undefined`/ไม่ส่ง)
- `solveCase` ตรวจ validation เองทั้งหมด — UI แค่ส่งค่าดิบเข้ามา
- `steps` เป็นข้อความพร้อมตัวเลข 3 ตำแหน่งสำหรับแผง "สมการและการแทนค่า"
  เช่น `VGS = VG − ID·RS = 3.000 − ID·1.000`, `ID = IDSS(1 − VGS/VP)² = 8.000(1 − VGS/(−4.000))²`,
  `IDQ = 4.127 mA → VGSQ = 3.000 − 4.127×1.000 = −1.127 V`, `ตรวจ: 8(1 − (−1.127)/(−4))² = 4.127 mA ✓`

## 9. UI (หน้าเดียว, ออกแบบเอง)

### 9.1 Wireframe (เดสก์ท็อป ≥ 1000 px; จอแคบเรียงเป็นคอลัมน์เดียว)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ FET Bias & Q-Point Analyzer — Lab 06            หน่วย: mA · kΩ · V · mA/V²  │
├──────────────────────────────────────────────────────────────────────────────┤
│ Device: [JFET] [d-MOSFET] [e-MOSFET]   Bias: [Fixed][Self][Divider][Feedback]│
│ EE02 · JFET · Self-Bias · ค่าอ้างอิงใบงาน [โหลดค่าอ้างอิง]                    │
├──────────────┬─────────────────────────────┬────────────────────────────────┤
│ พารามิเตอร์   │ วงจร (SVG)                  │ ผลลัพธ์                         │
│ IDSS [8.0] mA│  (สัญลักษณ์อุปกรณ์ + R +   │ [SATURATION]                   │
│ VP  [-4.0] V │   ค่าที่ตั้งอยู่บนวงจร)      │ IDQ  2.000 mA                  │
│ VDD [15.0] V │                             │ VGSQ −2.000 V                  │
│ RD  [2.0] kΩ │ สมการและการแทนค่า            │ VDSQ 9.000 V                   │
│ RS  [1.0] kΩ │  VGS = −ID·RS              │ VG 0.000 V · VS 2.000 V · VD 11.000 V │
│              │  ID = IDSS(1−VGS/VP)²       │ Device: JFET · Bias: Self-Bias │
│              │  IDQ = 2.000 mA → ...       │ (คำเตือน W-02 ถ้ามี)            │
├──────────────┴─────────────────────────────┴────────────────────────────────┤
│ A · Transfer Characteristic × Bias Line  │  B · DC Drain Load Line + Q     │
│ (SVG กราฟ)                                │  (SVG กราฟ)                     │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 9.2 พฤติกรรม

- **เลือก device/bias:** ปุ่ม 3 + 4; คู่ที่ไม่มีใน EE01–EE09 ปิด (`disabled`) พร้อม `title` อธิบาย
  การเลือกคู่ใหม่ = โหลดค่าเริ่มต้นของเคสนั้น (ค่าอ้างอิงใบงาน) แล้วคำนวณใหม่ทันที
- **แก้ค่า:** `<input type="number">` ทุกช่อง มีหน่วยต่อท้ายใน label; event `input` → validate → คำนวณ → วาดใหม่ทันที (ไม่ต้องกดปุ่ม)
- **ค่าอ้างอิง:** ปุ่ม "โหลดค่าอ้างอิง EE0x" คืนค่าเริ่มต้นของเคสปัจจุบัน
- **input ไม่ผ่าน:** แสดงกล่อง error (รหัส + ข้อความ) แทนที่แผงผลลัพธ์ และ **ล้างกราฟ/ตัวเลขเดิม**
  (ไม่แสดงคำตอบเก่าค้าง — ER-02)
- **RG:** แสดงในวงจรเป็น `RG = 1 MΩ` (ค่าคงที่) + หมายเหตุ "ไม่มีผลต่อ Q ในอุดมคติ IG ≈ 0"
- **โหลดครั้งแรก:** EE02 (เคสเดียวกับ Lab 05)

## 10. กราฟ (SVG, วาดสดทุกครั้งที่ค่าเปลี่ยน)

### 10.1 กราฟ A — Transfer Characteristic × Bias Line (แกน `VGS (V)` × `ID (mA)`)

| ชนิด | ช่วงแกน x | ช่วงแกน y |
|---|---|---|
| JFET | `[VP, 0]` | `[0, max(IDSS·1.1, IDQ·1.3)]` |
| d-MOSFET | `[VP, xmax]`, `xmax = max(0, VG, VGSQ) + |VP|/4` | `[0, max(ID_device(xmax)·1.1, IDQ·1.3)]` |
| e-MOSFET | `[0, xmax]`, `xmax = max(VT·1.5, VGSQ·1.25, VG·1.25)` | `[0, max(ID_device(xmax)·1.1, IDQ·1.3)]` |

- **Cutoff Q ต้องอยู่ในกรอบเสมอ:** ถ้า `VGSQ` อยู่นอกช่วง x ด้านบน (เกิดได้เฉพาะ Fixed Bias ตอน Cutoff เช่น JFET/d-MOSFET `VG ≤ VP` หรือ e-MOSFET `VG < 0`) ให้ขยายขอบแกน x ไปทางนั้นให้ครอบ `VGSQ` แล้วเผื่อ padding 5% — เส้นอุปกรณ์ในช่วง Cutoff เป็นศูนย์ราบ และ bias line ยังวาดที่ `VGS = VG` ตามจริง (ไม่ clip จุด Q ทิ้ง)

- **Device curve** (teal, เส้นทึบ): sample 60 จุดตามสมการของตระกูลนั้น (e-MOSFET เห็นชัดว่าเป็น 0 จนถึง `VT` แล้วค่อยโค้งขึ้น)
- **Bias line** (brown, เส้นประ): ตัดกับขอบ plot box
  - Fixed: เส้นตั้ง `VGS = VG`
  - Self: `VGS = −ID·RS` (ผ่านจุดกำเนิด)
  - Divider: `VGS = VG − ID·RS`
  - Feedback: `VGS = VDD − ID·RD`
- **Q** (จุด brown + เส้นประลงแกนทั้งสอง + ป้าย `Q (VGSQ, IDQ)`)
- Legend ข้อความ: `Shockley model` / `Square-law model`, `Bias line: VGS = ...`, `Q`
- ถ้า `CUTOFF`: จุด Q อยู่ที่ `(VG, 0)` (หรือ `(0,0)` สำหรับ Self) และป้าย `Q — CUTOFF`
- ถ้า `OHMIC`: วาดกราฟตามค่าดิบแต่ติดป้ายเตือนเหนือกราฟ "model not applicable (OHMIC)"
- ถ้า error: ไม่วาดกราฟ

### 10.2 กราฟ B — DC Drain Load Line + Q (แกน `VDS (V)` × `ID (mA)`)

- ช่วง x: `[0, max(VDD, VDSQ·1.1)]`; ช่วง y: `[0, max(IDQ·1.3, VDD/(RD+RS)·1.1)]` (ถ้า `RD+RS > 0`)
- **Load line** (blue, เส้นทึบ): `VDS = VDD − ID·(RD + RS)` จาก `(VDD, 0)` ถึง `(0, VDD/(RD+RS))` (clip กับกรอบ)
- **Q** ที่ `(VDSQ, IDQ)` + เส้นประลงแกน + ป้าย `Q (VDSQ, IDQ)`
- Legend: `VDS = VDD − ID(RD+RS)` พร้อมตัวเลขจริง
- โน้ตในกราฟ: "กราฟ B ตรวจความสัมพันธ์ VDS–ID ไม่ใช่การนำ Shockley ไปตัดกับ Load Line บนแกนเดียวกัน" (ตาม ER-04)

## 11. วงจร Schematic (SVG) — กฎการวาด

### 11.1 สัญลักษณ์อุปกรณ์ (ต้องแยกให้ชัด — ER-05)

| อุปกรณ์ | ลักษณะที่วาด |
|---|---|
| JFET N-channel | แท่ง channel ต่อเนื่อง, แท่ง gate ขนานชิด, **ลูกศรที่ lead ของ gate ชี้เข้า channel**, ไม่มีฉนวนคั่น |
| d-MOSFET N-channel | แท่ง channel ต่อเนื่อง (depletion), แผ่น gate แยกด้วยช่องว่าง (insulated), ลูกศร substrate ชี้เข้า channel, substrate ต่อกับ source |
| e-MOSFET N-channel | แท่ง channel **ขาดเป็นช่วง** (enhancement), แผ่น gate แยกช่องว่าง, ลูกศร substrate ชี้เข้า channel, substrate ต่อกับ source |

### 11.2 การต่อสายตามวิธีไบอัส

| วิธี | วงจร |
|---|---|
| Fixed | `VDD` → `RD` → Drain; Source → GND; Gate → node `VG` (ป้ายค่า) และ `RG` → GND |
| Self-Bias | `VDD` → `RD` → Drain; Source → `RS` → GND; Gate → `RG` → GND (ป้าย `VG ≈ 0`) |
| Voltage-Divider | `VDD` → `R1` → Gate node → `R2` → GND; `VDD` → `RD` → Drain; Source → `RS` → GND |
| Feedback (e-MOSFET) | `VDD` → `RD` → Drain; Source → GND; Gate → `RG` → Drain (เส้นลากจาก gate ไป drain) |

- ทุกวงจรมี `+VDD` ด้านบน, GND ด้านล่าง, ค่าที่ตั้งอยู่กำกับ component (`RD 2 kΩ`, `RS 1 kΩ`, ...)
- วงจรต้องตรงกับสมการที่ใช้: เช่น Divider ต้องมี `R1` จาก `VDD` ถึง Gate และ `R2` จาก Gate ถึง GND

## 12. ค่าอ้างอิง EE01–EE09 (ค่าเริ่มต้น + ค่าที่ต้องได้)

ค่าของ EE02, EE03, EE04, EE06, EE07, EE08, EE09 มาจากตารางใบงาน §08;
EE01 และ EE05 เป็นค่าที่เจ้าของเลือก (ใบงานให้เลือกเอง) โดยอิงจาก EE02/EE04

| เคส | Device · Bias | Input | IDQ (mA) | VGSQ (V) | VDSQ (V) | VG (V) | VS (V) | VD (V) | Status |
|---|---|---|---|---|---|---|---|---|---|
| EE01 | JFET · Fixed | VDD=15, RD=2, IDSS=8, VP=−4, VG=−2 | 2.000 | −2.000 | 11.000 | −2.000 | 0.000 | 11.000 | SATURATION |
| EE02 | JFET · Self | VDD=15, RD=2, RS=1, IDSS=8, VP=−4 | 2.000 | −2.000 | 9.000 | 0.000 | 2.000 | 11.000 | SATURATION |
| EE03 | JFET · Divider | VDD=15, RD=1, RS=1, IDSS=8, VP=−4, R1=400, R2=100 | 4.127 | −1.127 | 6.746 | 3.000 | 4.127 | 10.873 | SATURATION |
| EE04 | d-MOSFET · Fixed | VDD=15, RD=0.5, IDSS=8, VP=−4, VG=+1 | 12.500 | 1.000 | 8.750 | 1.000 | 0.000 | 8.750 | SATURATION |
| EE05 | d-MOSFET · Self | VDD=12, RD=1.5, RS=1, IDSS=8, VP=−4 | 2.000 | −2.000 | 7.000 | 0.000 | 2.000 | 9.000 | SATURATION |
| EE06 | d-MOSFET · Divider | VDD=15, RD=0.5, RS=0.2, IDSS=8, VP=−4, R1=400, R2=100 | 11.266 | 0.747 | 7.114 | 3.000 | 2.253 | 9.367 | SATURATION |
| EE07 | e-MOSFET · Fixed | VDD=15, RD=2, VT=2, K=1, VG=+4 | 4.000 | 4.000 | 7.000 | 4.000 | 0.000 | 7.000 | SATURATION |
| EE08 | e-MOSFET · Divider | VDD=15, RD=2, RS=0.5, VT=2, K=0.5, R1=200, R2=100 | 2.000 | 4.000 | 10.000 | 5.000 | 1.000 | 11.000 | SATURATION |
| EE09 | e-MOSFET · Feedback | VDD=12, RD=2, VT=2, K=1 | 4.000 | 4.000 | 4.000 | 4.000 | 0.000 | 4.000 | SATURATION |

- ค่าที่แสดงใน UI ปัด 3 ตำแหน่ง; ค่าที่ทดสอบใน `tests.js` ใช้ `toBeCloseTo(actual, expected, 6)` (ทศนิยม 6 ตำแหน่ง)
- EE07 ที่ `VG = 1 V` (< `VT = 2 V`) ต้องได้ `CUTOFF`: `IDQ = 0`, `VGSQ = 1.000`, `VDSQ = 15.000`, `VD = 15.000`
- d-MOSFET Voltage-Divider ไม่มีทาง Cutoff เพราะ `VG = VDD·R2/(R1+R2) > 0 > VP` เสมอ — เคส Cutoff ของ d-MOSFET จึงทดสอบผ่าน Fixed Bias (`VG ≤ VP`) แทน
- EE02 ที่ `VDD = 6 V` ต้องได้ `OHMIC` + `W-02` (`VDSQ = 0 < VGSQ − VP = 2`); ที่ `VDD = 3 V` ต้องได้ `E-05`

## 13. แผนตรวจสอบและหลักฐาน

1. **ชุดทดสอบในเบราว์เซอร์** `web/tests.html` (เปิดไฟล์ตรง ๆ) — test runner เล็ก
   (ไม่ใช้ dependency): แสดง PASS/FAIL ต่อข้อ + สรุป `N passed, M failed`
   ครอบคลุม:
   - EE01–EE09: `IDQ, VGSQ, VDSQ, VG, VS, VD, status` ตามตาราง §12 (9 เคส)
   - Node voltages ของ Divider (EE03: `VG = 3.000` ไม่เท่ากับ `VGSQ = −1.127`)
   - Cutoff: EE07 `VG = 1` → `CUTOFF`; d-MOSFET Fixed `VG = VP` (และ `VG < VP`) → `CUTOFF`;
     e-MOSFET Divider `R1 = 400, R2 = 50` (`VG = 1.667 < VT = 2`) → `CUTOFF`
   - Region: EE02 `VDD = 6` → `OHMIC` + `W-02`; EE02 `VDD = 3` → `E-05`
   - Invalid: JFET Fixed `VG = +1` → `E-04`; `IDSS = 0`, `VP = +4`, `K = 0`, `VT = −1`, `VDD = 0`,
     Self-Bias `RS = 0`, Feedback `RD = 0`, `R1 = 0` → `E-02`; non-numeric → `E-01`
   - ขอบเขต (ใช้ `VDS_TOL_V = 1e-9 V` เดียวกับ Lab 05): `VDSQ = VGSQ − VP` พอดี → `SATURATION`;
     `VDSQ = VGSQ − VP − 1e-6` → `OHMIC`; ส่วนต่าง `1e-12 V` ยังถือเป็น `SATURATION` เพราะอยู่ใน tolerance
   - Bisection: `RS` ใหญ่ (เช่น `RS = 100`) ไม่หารด้วยศูนย์ และ `IDQ ≤ min(IDSS, |VP|/RS)`
   - Physical root: EE03 ต้องได้ราก `4.127 mA` ไม่ใช่รากลวง `11.873 mA`
   - d-MOSFET `VGS > 0` ต้องผ่าน (EE04 = 12.500 mA)
2. **เทียบค่าอิสกากับ Python** — ระหว่างพัฒนา ผมจะคำนวณ EE01–EE09 ด้วย Python แยก
   (ไม่คอมมิต) แล้วเทียบกับผล JS ผ่าน browser evaluate; บันทึกผลใน `docs/lab06-validation.md`
3. **หลักฐานใน `docs/lab06-validation.md`** (ตามหัวข้อใบงาน §09):
   - Coverage: ตาราง EE01–EE09 พร้อมค่าที่รันได้จริง + screenshot
   - Equation Consistency: ≥ 3 ตัวอย่างครอบคลุม 3 ตระกูล (JFET EE03, d-MOSFET EE06, e-MOSFET EE09)
     พร้อมการแทนค่าและคำนวณมือ
   - Graphical Q-point: screenshot กราฟ A/B ของ EE02, EE03, EE09
   - Sensitivity: `RS` (EE02: 1→2 kΩ), `VG` (EE07: 4→3→1), `VT` (EE08: 2→3) พร้อมทิศทางที่เปลี่ยน
   - Model Limits: EE02 `VDD = 6` (OHMIC) และ EE07 `VG = 1` (CUTOFF) + คำอธิบาย
4. **ภาพหน้าจอ** ใน `docs/evidence/*.png` (จับจาก browser tool ตอนพัฒนา)
5. **`docs/lab06-answers.md`** ตอบคำถาม 5 ข้อท้ายใบงาน (จุดตัด Transfer×Bias, ทำไม e-MOSFET ต้องคิด VT,
   ผลของ RS ต่อ Bias line/Q, Feedback vs Self-Bias, ทำไม Q จากสมการเดียวอาจใช้ไม่ได้จริง)
6. **`README.md`** — เพิ่มหัวข้อ Lab 06: วิธีเปิด (เปิด `index.html` ในเบราว์เซอร์ หรือ GitHub Pages URL),
   รายการ 9 เคส, ไฟล์, วิธีรันเทสต์ (`web/tests.html`)

## 14. GitHub Pages และวิธีส่ง

- แอปอยู่ที่ `index.html` ที่ root ของ repo → เปิด GitHub Pages แบบ "Deploy from a branch: `main` / `(root)`"
  ได้ URL `https://naphataphichai-cmd.github.io/Lab5/`
- **ต้องให้เจ้าของกดเปิด Pages เอง** (Settings → Pages → Source: Deploy from a branch → main / (root) → Save)
  เพราะผมไม่มีสิทธิ์แก้ repo settings; หลังเปิดแล้ว URL อาจใช้เวลา 1–2 นาทีจึงขึ้น
- ระหว่างรอ Pages ใช้เปิด `index.html` ในเครื่องได้ทันที (double-click)
- ส่ง Moodle: repo URL + GitHub Pages URL + commit SHA ล่าสุด

## 15. ทางเลือกที่พิจารณา (Approaches)

| ทางเลือก | ข้อดี | ข้อเสีย | สรุป |
|---|---|---|---|
| **A. Static page + GitHub Pages** (เลือก) | เปิดได้ทันทีทั้งในเครื่องและลิงก์สาธารณะ; ไม่มี dependency; grader เห็นทันที; ต่อยอดจาก `explore.html` ของ Lab 05 | ฟิสิกส์เขียนซ้ำใน JS (กันด้วย `tests.html` + เทียบ Python) | **เลือก** |
| B. Python backend (stdlib http.server) + หน้าเว็บ | physics ชุดเดียวกับ CLI เดิม | ต้องรัน server ก่อนดู; ส่งลิงก์ให้ grader ดูไม่ได้ | ไม่เลือก |
| C. Static page + CLI Python ใหม่ | มีทั้งหน้าเว็บและ CLI | งานเพิ่มเกือบเท่าตัว ไม่มีในใบงาน | ไม่เลือก |

## 16. การตัดสินใจที่ผมเลือกไว้ (builder/owner ตรวจได้)

| เรื่อง | ข้อสรุป | เหตุผล |
|---|---|---|
| EE01, EE05 values | EE01: VDD=15, RD=2, IDSS=8, VP=−4, VG=−2; EE05: VDD=12, RD=1.5, RS=1, IDSS=8, VP=−4 | ใบงานให้เลือกเอง; EE05 ตั้งใจให้ VDS ต่างจาก EE02 (7 V vs 9 V) |
| ภาษา UI | ไทย + ศัพท์เทคนิคอังกฤษ | ตรงกับใบงาน/เอกสารเดิม |
| `RG` | แสดงในวงจรเป็นค่าคงที่ 1 MΩ + หมายเหตุ ไม่มีช่องกรอก | ไม่มีผลต่อ Q ในอุดมคติ (IG≈0) |
| ไม่ใช้ ES module | classic script + namespace `FETPhysics` | เปิดผ่าน `file://` ได้ |
| ทศนิยมแสดงผล | 3 ตำแหน่ง (เหมือน Lab 05) | ตรงกับ validation เดิม |
| สถานะ | `SATURATION`, `OHMIC` (+`W-02`), `CUTOFF`, `ERROR` (`E-01/02/04/05`) | ต่อจาก taxonomy ของ Lab 05 |

## 17. Approval

- [x] เจ้าของอ่านและอนุมัติ design v0.1 นี้ (2026-12-22 ผ่านแชต)
- เหตุผลการอนุมัติ: อนุมัติตามข้อเสนอ v0.1 — เริ่มเขียนแผนและโค้ดได้ทันที
