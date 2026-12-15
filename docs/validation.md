# Validation — Lab 05 JFET Analyzer

ผลรันจริงจาก `python -m jfet_analyzer ...` บนเครื่องผู้จัดทำ (Python 3.12.7,
matplotlib 3.11.2) วันที่ 2026-12-15 — Expected อ้างจาก `docs/design.md §7`

| Case | Input (คำสั่ง) | Expected | Observed | PASS/FAIL |
|---|---|---|---|---|
| J1 | `transfer --idss 8 --vp -4 --vgs 0` | `ID = 8.000 mA` | `ID = 8.000 mA` | PASS |
| J2 | `transfer --idss 8 --vp -4 --vgs -4` | `ID = 0.000 mA` (cutoff) | `ID = 0.000 mA` | PASS |
| J3 | `transfer --idss 8 --vp -4 --vgs -2` | `ID = 2.000 mA` | `ID = 2.000 mA` | PASS |
| J4 | `selfbias --vdd 15 --rd 2 --rs 1 --idss 8 --vp -4` | `IDQ=2.000 mA`, `VGSQ=-2.000 V`, `VDSQ=9.000 V`, `SATURATION` | `IDQ=2.000 mA`, `VGSQ=-2.000 V`, `VDSQ=9.000 V`, `SATURATION` | PASS |
| J5 | `selfbias --vdd 6 --rd 2 --rs 1 --idss 8 --vp -4` | `VDSQ=0.000 V`, `OHMIC` + `W-02` | `VDSQ=0.000 V`, `OHMIC (model not applicable)`, `WARNING W-02` | PASS |
| J6 | `transfer --idss 8 --vp 4` | error ชัดเจน, exit 2, ไม่มีผลลัพธ์ | `ERROR E-02: VP must be -20 <= VP < 0 V (N-channel)`, exit 2 | PASS |

ผลรันดิบของ J4:

```text
VDD = 15.000 V, RD = 2.000 kohm, RS = 1.000 kohm, IDSS = 8.000 mA, VP = -4.000 V
IDQ  = 2.000 mA
VGSQ = -2.000 V
VDSQ = 9.000 V
VD   = 11.000 V
VS   = 2.000 V
Status: SATURATION (model valid)
```

ผลรันดิบของ J5:

```text
VDSQ = 0.000 V
Status: OHMIC (model not applicable)
WARNING W-02: VDSQ=0.000 V < VGSQ - VP=2.000 V -> ohmic region, Shockley model not applicable
```

## Hand calculation — Transfer (J3)

```text
ID = IDSS (1 - VGS/VP)^2
   = 8 mA * (1 - (-2 V)/(-4 V))^2
   = 8 mA * (1 - 0.5)^2
   = 8 mA * 0.25
   = 2.000 mA          → ตรงกับ Observed
```

## Hand calculation — Self-Bias (J4)

```text
VGS = -ID*RS  (RS = 1 kΩ, ID เป็น mA จึงได้ V)
ID  = 8 (1 - ID/4)^2
ID  = 8 (1 - ID/2 + ID^2/16)
ID  = 8 - 4 ID + 0.5 ID^2
0.5 ID^2 - 5 ID + 8 = 0
ID^2 - 10 ID + 16 = 0
ID  = (10 ± sqrt(100 - 64)) / 2 = (10 ± 6) / 2
ID  = 8 mA  หรือ  2 mA

ราก 8 mA → VGS = -8 V < VP (-4 V) → รากลวง (นอกช่วงฟิสิกส์) → reject
ราก 2 mA → VGS = -2 V อยู่ใน [VP, 0]                  → ใช้ได้

VDSQ = VDD - IDQ (RD + RS) = 15 - 2 (2 + 1) = 9.000 V
VGSQ - VP = -2 - (-4) = 2 V ; VDSQ = 9 V >= 2 V → SATURATION
```

J5 เปลี่ยน `VDD = 6 V`: `VDSQ = 6 - 2(2+1) = 0 V < 2 V` → โปรแกรมต้องเตือน
`OHMIC` และไม่เรียกว่า Q-point ที่ใช้ได้ (ผลรันตรงตามนี้)
