# jfet-analyzer — N-channel JFET Transfer & DC Self-Bias (Lab 05)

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

38 เทสต์ (stdlib `unittest` ไม่ต้องติดตั้งเพิ่ม)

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
docs/              # ideas.md, design.md, validation.md
```
