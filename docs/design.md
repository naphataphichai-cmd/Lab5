# Lab 05 — JFET Analyzer: Design

> **STATUS: APPROVED v0.2 — 2026-12-15**
> อนุมัติโดยเจ้าของโปรเจกต์แล้ว (ดู §14) — ยังไม่มีการเขียนโค้ด ณ วันอนุมัติ

ขอบเขตอ้างอิง: ใบงาน ENG29 2121 Lab 05 (Individual JFET Project) — N-channel JFET,
DC Transfer Characteristic + DC Self-Bias ตามแบบจำลอง Shockley, `VP < 0`

---

## 1. Problem Statement

นักศึกษาวิศวกรรมไฟฟ้าปี 2 ต้องหาจุดทำงาน Q ของ N-channel JFET แบบ self-bias
ด้วยมือ แต่พลาดได้ง่ายสามจุด: (ก) เครื่องหมายของ `VP` ที่เป็นลบ, (ข) ช่วง `VGS`
ที่สมการ Shockley ใช้ได้จริง, และ (ค) การตรวจว่า JFET ยังอยู่ในบริเวณที่
แบบจำลองอ้างได้ (`VDS >= VGS - VP`) หรือไม่

โปรแกรมนี้จึงรับพารามิเตอร์ของ JFET และวงจร แล้วคืน (1) ตาราง/กราฟ
Transfer Characteristic `ID`–`VGS` ที่มีหน่วยกำกับทุกค่า (2) จุด Q
`IDQ, VGSQ, VDSQ` ที่แก้จากสมการ Shockley ร่วมกับ `VGS = -ID*RS`
และ (3) สถานะ/คำเตือนเมื่อคำตอบหลุดขอบเขตของแบบจำลอง เพื่อให้ตรวจย้อนกลับ
ด้วยมือได้ทุกค่า

## 2. ผู้ใช้และสถานการณ์ใช้งาน

- **ผู้ใช้:** เจ้าของโปรเจกต์ (นักศึกษา) ในคาบ Lab 3 ชั่วโมง
- **ใช้เมื่อ:** ตรวจการบ้าน/ผลวัด ว่า Q-point ที่คำนวณมือถูกหรือไม่ และดูรูปร่าง
  เส้น Transfer เมื่อเปลี่ยน `IDSS` / `VP`
- **ไม่ใช่:** เครื่องออกแบบวงจร, เครื่องมือจำลองอุปกรณ์จริง

## 3. ขอบเขต

### 3.1 In scope

- N-channel JFET หนึ่งอุปกรณ์, แบบจำลอง Shockley (DC, อุดมคติ, อุณหภูมิคงที่)
- Transfer Characteristic: ค่า `ID` ที่ `VGS` ใด ๆ รวมถึง sweep เพื่อวาดกราฟ
- DC Self-Bias (gate ต่อกราวด์ผ่าน `RG`, `IG ≈ 0`): จุด Q + region check
- CLI (Python standard library) + กราฟ PNG หนึ่งไฟล์ (`matplotlib`)
- เอกสาร `docs/ideas.md`, `docs/design.md`, `docs/validation.md`

### 3.2 Out of scope (และเหตุผล)

| ไม่ทำ | เหตุผล |
|---|---|
| P-channel JFET, MOSFET | เปลี่ยนเครื่องหมาย/สมการ ไม่เพิ่มคุณค่าต่อ CLO3 ใน 3 ชม. |
| AC / small-signal / transient | ใบงานกำหนด DC เท่านั้น |
| จำลองบริเวณ Triode/Ohmic | สมการ Shockley ใช้ไม่ได้ — เราแค่ **เตือน** ไม่แก้สมการใหม่ |
| Gate current, temperature, รุ่นอุปกรณ์จริง | สมมติฐานอุดมคติของใบงาน |
| Web UI, Flask, GUI, ngspice, pandas, SciPy | ใบงานไม่บังคับ และเพิ่มเวลา/dependency โดยไม่จำเป็น |
| Unit-test framework (pytest) | ใบงานระบุไม่ต้องใช้สัปดาห์นี้ — ใช้ `validation.md` แทน |
| แก้ไข Repository BJT เดิม | ห้ามตามใบงาน — โปรเจกต์นี้เป็น repo ใหม่แยกต่างหาก |

## 4. Functional Requirements

| ID | Requirement | Input | Output |
|---|---|---|---|
| FR-01 | รับและตรวจพารามิเตอร์ Transfer | `IDSS` (mA), `VP` (V), ช่วง/รายการ `VGS` (V), จำนวนจุด | `TransferInput` ที่ผ่านการตรวจ หรือ error |
| FR-02 | รับและตรวจพารามิเตอร์ Self-Bias | `VDD` (V), `RD` (kΩ), `RS` (kΩ), `IDSS` (mA), `VP` (V) | `SelfBiasInput` ที่ผ่านการตรวจ หรือ error |
| FR-03 | คำนวณ `ID` ที่ `VGS` หนึ่งค่า | `IDSS, VP, VGS` | `ID` (mA) ตาม Shockley; `0` เมื่อ `VGS <= VP`; ปฏิเสธ `VGS > 0` |
| FR-04 | สร้างชุดข้อมูล sweep + กราฟ | `TransferInput` | ตาราง `VGS, ID` และ PNG `ID (mA)` vs `VGS (V)` |
| FR-05 | แก้จุด Q ของ self-bias | `SelfBiasInput` | `IDQ` (mA), `VGSQ` (V), `VDSQ` (V), `VD, VS` (V) |
| FR-06 | ตรวจบริเวณทำงาน + คำเตือน | `VGSQ, VDSQ, VP` | `SATURATION` / `OHMIC (WARNING)` / `CUTOFF` + ข้อความ |
| FR-07 | แสดงผลแบบทำซ้ำได้ | คำสั่งเดียว | ตารางบน stdout, PNG ใน `outputs/`, exit code 0/2 |

## 5. Non-functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | ทุกค่าที่พิมพ์ต้องมีหน่วยติด (`mA`, `V`, `kΩ`) และชื่อตัวแปรในโค้ดต้องมีหน่วยต่อท้าย (`idss_ma`, `vp_v`, `rs_kohm`) — CLI พิมพ์หน่วยเป็น ASCII `kohm` เพราะ console Windows (cp874) เข้ารหัส `Ω` ไม่ได้เมื่อ pipe ผลลัพธ์ |
| NFR-02 | ถ้าอินพุตไม่ผ่าน validation ต้อง **ไม่** พิมพ์ผลลัพธ์ใด ๆ ที่ดูเหมือนคำตอบสำเร็จ — พิมพ์เฉพาะ error และ `exit 2` |
| NFR-03 | ทำงานด้วย Python 3.10+ และ dependency ภายนอกเพียง `matplotlib`; รันจบใน < 2 วินาทีสำหรับ 101 จุด |
| NFR-04 | ผลลัพธ์ต้องทำซ้ำได้ (deterministic) ไม่มีค่าสุ่ม ไม่เรียกเครือข่าย |
| NFR-05 | ฟังก์ชันย่อยต้องสั้นและมีหน้าที่เดียว (ตั้งเป้า ≤ 20 บรรทัด/ฟังก์ชัน) อ่านแล้วตอบได้ว่า "รับอะไร คืนอะไร หน่วยอะไร" |

## 6. Input / Output Contract

### 6.1 ข้อตกลงหน่วย — **เลือกชุดเดียวตลอดระบบ: mA, kΩ, V**

เหตุผล: `mA × kΩ = V` ทำให้สมการทุกตัวใช้ค่าดิบได้โดยไม่ต้องแปลง
และตรงกับตัวเลขในใบงาน/กราฟที่ต้องแสดง `ID` เป็น mA

**กฎ:** ห้ามนำค่าที่หน่วยต่างกันมาคำนวณปนกัน ถ้าอนาคตมี input เป็น A หรือ Ω
ต้องแปลงเป็น mA/kΩ **ก่อน** เข้าฟังก์ชันใด ๆ (ตอนนี้ contract ไม่รับ A/Ω เลย)

### 6.2 Input

| ชื่อ | หน่วย | ช่วงที่ยอมรับ | หมายเหตุ |
|---|---|---|---|
| `idss_ma` | mA | `0 < IDSS <= 50` | ต้องมากกว่าศูนย์ |
| `vp_v` | V | `-20 <= VP < 0` | **ต้องเป็นลบ**; ค่าบวก = error (E-02) |
| `vgs` (จุดเดี่ยว) | V | `VP <= VGS <= 0` | `VGS > 0` = นอกขอบเขต (E-04) |
| `vgs_min`, `vgs_max` | V | อยู่ภายใน `[VP, 0]` | ค่าเริ่มต้น = `[VP, 0]` |
| `points` | จุด | `3 <= points <= 2001` | ค่าเริ่มต้น 101 |
| `vdd_v` | V | `0 < VDD <= 50` | |
| `rd_kohm` | kΩ | `0 <= RD <= 100` | `RD = 0` อนุญาต (drain ต่อ VDD ตรง) |
| `rs_kohm` | kΩ | `0 < RS <= 100` | `RS = 0` ไม่อยู่ใน scope (ไม่ใช่ self-bias) |

### 6.3 Output

| ค่า | หน่วย | เงื่อนไขการแสดง |
|---|---|---|
| ตาราง `VGS` → `ID` | V, mA | แสดงทุก ๆ จุดที่กำหนด + จุดที่ขอผ่าน `--vgs` |
| `IDQ` | mA | แสดงเสมอเมื่อแก้ได้ (พร้อม warning ถ้า region ไม่ผ่าน) |
| `VGSQ` | V | เช่นเดียวกัน |
| `VDSQ` | V | เช่นเดียวกัน |
| `status` | — | `SATURATION` / `OHMIC (model not applicable)` — self-bias ไม่มีสถานะ `CUTOFF` (ดู §11) |
| `outputs/transfer_curve.png` | — | แกนมีหน่วย `V_GS (V)`, `I_D (mA)` |

### 6.4 กรณีที่ให้คำตอบอย่างน่าเชื่อถือไม่ได้

- `VGS > 0` → ไม่ใช้สมการกำลังสองต่อ (ประตู junction forward bias) → error
- `VDSQ < VGSQ - VP` → คำตอบคณิตศาสตร์ยังถูก แต่ **ไม่ใช่ Q-point ในบริเวณ
  saturation** → พิมพ์ค่าดิบพร้อม `WARNING W-02` ห้ามเรียกว่า Q-point ที่ใช้ได้
- `VDSQ < 0` → ขัดกับฟิสิกส์ → error E-05 (โมเดลใช้ไม่ได้)

## 7. Acceptance Criteria

ตัวเลขคาดหวังคำนวณมือไว้แล้ว (ตรวจซ้ำได้ใน `validation.md`)

| ID | Input | Expected |
|---|---|---|
| AC-01 (=J1) | `IDSS=8 mA, VP=-4 V, VGS=0` | `ID = 8.000 mA` |
| AC-02 (=J2) | `IDSS=8, VP=-4, VGS=-4` | `ID = 0.000 mA` (cutoff) |
| AC-03 (=J3) | `IDSS=8, VP=-4, VGS=-2` | `ID = 2.000 mA` |
| AC-04 (=J4) | `VDD=15, RD=2 kΩ, RS=1 kΩ, IDSS=8 mA, VP=-4 V` | `IDQ=2.000 mA`, `VGSQ=-2.000 V`, `VDSQ=9.000 V`, `status=SATURATION` |
| AC-05 (=J5) | J4 แต่ `VDD=6 V` | `IDQ=2.000 mA`, `VDSQ=0.000 V`, `status=OHMIC` + `WARNING W-02` (ไม่เรียกว่า Q-point) |
| AC-06 (=J6) | `VP=+4 V` หรือ `VGS=+1 V` | error ชัดเจน, exit code 2, ไม่มีผลลัพธ์ |

เพิ่มเติม (ตรวจได้จากคำสั่งเดียว): กราฟมีแกน `I_D (mA)` และ `V_GS (V)`,
ช่วงแกน x ครอบ `[VP, 0]`, และกราฟเปลี่ยนจริงเมื่อแก้ `IDSS`

## 8. Design Decisions และทางเลือกที่ตัดออก

| # | ตัดสินใจ | ทางเลือกที่ตัดออก | เหตุผล |
|---|---|---|---|
| D1 | หน่วย `mA, kΩ, V` ตลอดระบบ | SI (A, Ω, V) + แปลงที่ขอบ | `mA×kΩ=V` จึงไม่มีโค้ดแปลงเลย = ไม่มีจุดพลาด 1000×; ตรงกับกราฟและตัวเลขใบงาน ความเสี่ยงค่าหน่วยผิดถูกกันด้วยชื่อตัวแปรที่มีหน่วย (NFR-01) และช่วงที่ validate |
| D2 | แก้จุด Q ด้วย **bisection** บน `ID ∈ [0, min(IDSS, |VP|/RS)]` | (ก) สูตร quadratic ปิด (ข) `scipy.optimize` | bracket นี้บังคับช่วงฟิสิกส์ให้เอง: ปลายล่าง `f(0)=IDSS>0`, ปลายบน `f<=0`, และ `f` ลดลงแบบ monotone ในช่วงนี้ → รากเดียว ไม่ต้อง "เลือกราก" เลย; ตรงกับที่ใบงานแนะนำ bisection; ไม่ต้องเพิ่ม dependency |
| D3 | แพ็กเกจ `jfet_analyzer/` รันด้วย `python -m jfet_analyzer` | ไฟล์แบนที่ root / ติดตั้ง package | รันจาก repo root ได้ทันที ไม่ต้องตั้ง `PYTHONPATH` และแยกหน้าที่ได้ชัด |
| D4 | Q marker บนกราฟเป็น **option** (`--show-q`) | บังคับวาดทุกครั้ง | Step 5 ต้องได้กราฟ Transfer ล้วนก่อน; การ overlay ทำทีหลังได้โดยใช้ฟังก์ชันเดิม |
| D5 | ช่วง sweep นอก `[VP, 0]` = **ปฏิเสธ** | clamp/ตัดช่วงให้เงียบ ๆ | ใบงานให้กราฟครอบ `VP..0`; การเดาแทนผู้ใช้ทำให้ตรวจย้อนกลับยาก |
| D6 | ไม่มีไฟล์ `units.py` | ชั้นแปลงหน่วยกลาง | เมื่อเลือก D1 แล้วไม่มีอะไรให้แปลง — เพิ่มไฟล์จะเป็นการเพิ่มจุดผิดโดยไม่มีประโยชน์ |

หมายเหตุเชิงสมการ (ใช้ตรวจ D2): แทน `VGS = -ID*RS` ลง Shockley ด้วย `IDSS=8 mA,
VP=-4 V, RS=1 kΩ` ได้ `ID² - 10·ID + 16 = 0` → `ID = 2` หรือ `8 mA`
ราก `8 mA` ให้ `VGS = -8 V < VP` จึงเป็นรากลวง; bracket ของ D2 ได้ `2 mA` โดยตรง

## 9. Architecture / Data Flow

```mermaid
flowchart TD
    A["CLI args<br/>transfer | selfbias"] --> B["Validate<br/>type · range · units"]
    B -- "invalid E-01..E-05" --> X["stderr message<br/>exit 2 · no result"]
    B -- "TransferInput" --> T["Transfer Model<br/>drain_current_ma()<br/>sweep_vgs()"]
    B -- "SelfBiasInput" --> S["Self-Bias Solver<br/>solve_idq_ma() bisection<br/>bracket 0..min(IDSS, |VP|/RS)"]
    T --> RT["Table<br/>VGS (V) → ID (mA)"]
    S --> Q["Q-point<br/>IDQ mA · VGSQ V · VDSQ V"]
    Q --> C{"classify_region()<br/>VDSQ >= VGSQ - VP ?"}
    C -- yes --> OK["SATURATION<br/>model valid"]
    C -- no --> W["OHMIC<br/>WARNING W-02"]
    RT --> P["plot_transfer()<br/>ID (mA) vs VGS (V)<br/>outputs/transfer_curve.png"]
    OK --> P2["--show-q:<br/>Q marker + self-bias line"]
    W --> P2
    RT --> V["Verification<br/>docs/validation.md<br/>J1–J6 + hand calc"]
    Q --> V
```

```text
CLI args ──► [Validate] ──invalid──► stderr + exit 2
                │
        ┌───────┴─────────┐
        ▼                 ▼
 [Transfer Model]   [Self-Bias Solver]
   ID(VGS) sweep      bisection → Q
        │                 │
        │           [classify_region]
        │            │            │
        │        SATURATION    OHMIC → WARNING
        ▼                 ▼
   table + plot ◄──── Q marker (--show-q)
        │
        ▼
  docs/validation.md  (J1–J6)
```

**หน้าที่ของแต่ละโมดูล**

| Module | หน้าที่ (ทำอย่างเดียว) | ไม่ทำ |
|---|---|---|
| `inputs.py` | ตรวจชนิด/ช่วง/ความสอดคล้องของหน่วย แล้วคืน dataclass | ไม่คำนวณ ID, ไม่พิมพ์ผล |
| `transfer.py` | สมการ Shockley + สร้างชุดจุด sweep | ไม่รู้จัก VDD/RD/RS, ไม่วาดกราฟ |
| `selfbias.py` | bisection หา `IDQ`, คำนวณ `VGSQ/VDSQ`, จำแนก region | ไม่วาดกราฟ, ไม่ parse argv |
| `plotting.py` | วาด/บันทึก PNG จากชุดจุด (+ Q ถ้าส่งมา) | ไม่คำนวณไฟฟ้า |
| `cli.py` / `__main__.py` | parse argv, เรียกโมดูล, จัดรูปแบบข้อความ, exit code | ไม่มีสมการ |

## 10. Function Inventory

| ฟังก์ชัน | Input (หน่วย) | Output (หน่วย) | หมายเหตุ |
|---|---|---|---|
| `validate_transfer(raw)` | dict ดิบ | `TransferInput` | โยน `InputError` |
| `validate_self_bias(raw)` | dict ดิบ | `SelfBiasInput` | โยน `InputError` |
| `drain_current_ma(idss_ma, vp_v, vgs_v)` | mA, V, V | mA | `VGS<=VP`→0; `VGS>0`→`InputError` |
| `sweep_vgs(vp_v, vgs_min_v, vgs_max_v, points)` | V, V, V, จุด | `list[tuple[VGS, ID]]` | ใช้ `drain_current_ma` |
| `solve_idq_ma(idss_ma, vp_v, rs_kohm)` | mA, V, kΩ | mA | bisection, tol 1e-12 mA |
| `operating_point(sb)` | `SelfBiasInput` | `OperatingPoint` dataclass: `idq_ma, vgsq_v, vdsq_v, vd_v, vs_v, region, warnings` | เรียก `solve_idq_ma` + `classify_region` |
| `parse_float(raw, field)` | str, ชื่อฟิลด์ | float | แปลง argv → float, โยน `InputError` (E-01) |
| `classify_region(vgsq_v, vdsq_v, vp_v)` | V, V, V | `("SATURATION"/"OHMIC"/"CUTOFF", [warnings])` | เกณฑ์เดียวในโค้ด |
| `plot_transfer(points, idss_ma, vp_v, q=None, path=...)` | จุด, mA, V, Q | path ของ PNG | ไม่คำนวณไฟฟ้า |
| `build_parser()`, `main(argv)` | argv | exit code | wiring เท่านั้น |

## 11. Error / Warning Taxonomy

| Code | ชนิด | เงื่อนไข | พฤติกรรม |
|---|---|---|---|
| E-01 | error | ค่าที่รับมาไม่ใช่ตัวเลข | exit 2 |
| E-02 | error | `IDSS<=0`, `VP>=0`, `VDD<=0`, `RS<=0`, `RD<0` | exit 2 |
| E-03 | error | ช่วง sweep หลุด `[VP, 0]` หรือ `points` นอกช่วง | exit 2 |
| E-04 | error | `VGS > 0` (นอกขอบเขตแบบจำลอง) | exit 2 |
| E-05 | error | `VDSQ < 0` | exit 2 |
| W-02 | warning | `VDSQ < VGSQ - VP` (ohmic) | พิมพ์ค่าดิบ + เตือน, exit 0 |

**ไม่มีสถานะ CUTOFF สำหรับ self-bias:** เมื่อ `RS` มีค่าจำกัด ระบบสมการมีรากเดียว
ที่ `VGS > VP` เสมอ (`IDQ → 0` และ `VGS → VP` เฉพาะเมื่อ `RS → ∞`) จึงไม่กำหนด W-03
— `CUTOFF` เป็นสถานะของเส้น Transfer เท่านั้น

## 12. Verification Plan

การทดสอบอัตโนมัติใน repo ใช้ `unittest` ของ standard library (ไม่เพิ่ม dependency)
ส่วน `validation.md` ยังเป็นหลักฐานตามใบงาน

`docs/validation.md` ต้องมีอย่างน้อย 4 แถว (ใช้ J1, J3, J4, J5 เป็นหลัก
และเพิ่ม J2, J6 ถ้ามีเวลา) โดยแต่ละแถวมี `Input → Expected → Observed → PASS/FAIL`
จากผลรันจริง พร้อมแสดงการแทนค่าในสมการอย่างน้อยหนึ่งกรณี Transfer และ
หนึ่งกรณี Self-Bias

การตรวจซ้ำด้วยมือ (ใช้เป็น Expected):

```text
Transfer   : ID = IDSS (1 - VGS/VP)^2
             VGS=-2, IDSS=8, VP=-4 → 8(1-0.5)^2 = 2.000 mA

Self-bias  : VGS = -ID*RS, RS=1 kΩ
             ID^2 - 10 ID + 16 = 0 → ID = 2 mA (ราก 8 mA ถูก reject เพราะ VGS=-8 V < VP)
             VGSQ = -2 V, VDSQ = 15 - 2(2+1) = 9 V
             VGSQ - VP = 2 V → 9 >= 2 → SATURATION
             VDD=6 V → VDSQ = 0 V < 2 V → OHMIC / WARNING
```

## 13. เรื่องที่ยังต้องตัดสิน (owner)

1. **ยืนยันหน่วย `mA, kΩ, V`** (D1) — ถ้าต้องการ SI ต้องแก้ทั้ง contract, ชื่อตัวแปร,
   และตัวเลข acceptance ก่อนเริ่มโค้ด
2. **ยืนยัน bisection + bracket** (D2) แทนสูตร quadratic
3. **ยืนยันว่า `--vgs` จุดเดี่ยวยังต้องมี** (ใช้ตอบ J1–J3 ให้ตรงใบงาน) หรือจะใช้
   sweep อย่างเดียวแล้วอ่านค่าจากตาราง
4. **`--show-q`** (D4) จะทำในรอบแรกหรือเก็บไว้ทีหลังถ้าเวลาเหลือ

## 14. Approval

```text
Design reviewed and approved by me: เจ้าของโปรเจกต์อนุมัติใน OpenCode session 2026-12-15
อนุมัติ: D1–D6 ใน §8 (หน่วย mA/kΩ/V, bisection, คง --vgs, --show-q เป็น option)
เหตุผลที่เลือกโครงสร้างนี้: [เติมด้วยคำของคุณเอง 1–2 บรรทัดก่อน commit]
```

> บรรทัดลายเซ็นบันทึกจากการอนุมัติของผู้เรียนใน session นี้ — เหตุผลให้เจ้าของเติมเอง
> เพื่อให้ตรงข้อกำหนดใบงาน (ผู้เรียนเป็นผู้อนุมัติและอธิบายเหตุผล)
