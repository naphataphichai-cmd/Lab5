"use strict";

(function () {
  const VDS_TOL_V = 1e-9;
  const BISECTION_TOL_MA = 1e-12;
  const BISECTION_MAX_ITER = 200;

  const DEVICES = ["jfet", "dmosfet", "emosfet"];
  const BIASES = ["fixed", "self", "divider", "feedback"];
  const SUPPORTED = {
    jfet: ["fixed", "self", "divider"],
    dmosfet: ["fixed", "self", "divider"],
    emosfet: ["fixed", "divider", "feedback"],
  };

  function shockleyCurrentMa(idss, vp, vgs) {
    if (vgs <= vp) return 0;
    const ratio = 1 - vgs / vp;
    return idss * ratio * ratio;
  }

  function squareLawCurrentMa(k, vt, vgs) {
    if (vgs <= vt) return 0;
    const overdrive = vgs - vt;
    return k * overdrive * overdrive;
  }

  function deviceCurrentMa(device, params, vgs) {
    if (device === "emosfet") return squareLawCurrentMa(params.k, params.vt, vgs);
    return shockleyCurrentMa(params.idss, params.vp, vgs);
  }

  function thresholdOf(device, params) {
    return device === "emosfet" ? params.vt : params.vp;
  }

  function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function errorResult(code, message) {
    return { ok: false, error: { code: code, message: code + ": " + message } };
  }

  function validateInputs(device, bias, params) {
    if (!DEVICES.includes(device) || !BIASES.includes(bias) || !SUPPORTED[device] || !SUPPORTED[device].includes(bias)) {
      return { code: "E-02", message: "device/bias combination not supported: " + device + " + " + bias };
    }
    if (!params || typeof params !== "object") {
      return { code: "E-01", message: "params must be an object" };
    }

    const required = ["vdd", "rd"];
    if (bias === "self" || bias === "divider") required.push("rs");
    if (bias === "divider") required.push("r1", "r2");
    if (bias === "fixed") required.push("vg");
    if (device === "emosfet") required.push("vt", "k");
    else required.push("idss", "vp");

    for (const field of required) {
      if (!isFiniteNumber(params[field])) {
        return { code: "E-01", message: "ค่า " + field + " ต้องเป็นตัวเลข finite" };
      }
    }

    const rangeChecks = [
      ["vdd", params.vdd > 0, "VDD ต้องมากกว่า 0 V"],
      ["rd", params.rd >= 0, "RD ต้องไม่ติดลบ"],
      ["rd", !(bias === "feedback" && params.rd <= 0), "Feedback Bias ต้องมี RD > 0 kΩ"],
      ["r1", bias !== "divider" || params.r1 > 0, "R1 ต้องมากกว่า 0 kΩ"],
      ["r2", bias !== "divider" || params.r2 > 0, "R2 ต้องมากกว่า 0 kΩ"],
      ["rs", bias !== "self" || params.rs > 0, "Self-Bias ต้องมี RS > 0 kΩ"],
      ["rs", bias !== "divider" || params.rs >= 0, "RS ต้องไม่ติดลบ"],
    ];

    if (device === "emosfet") {
      rangeChecks.push(["vt", params.vt > 0, "VT ต้องมากกว่า 0 V"]);
      rangeChecks.push(["k", params.k > 0, "K ต้องมากกว่า 0 mA/V²"]);
    } else {
      rangeChecks.push(["idss", params.idss > 0, "IDSS ต้องมากกว่า 0 mA"]);
      rangeChecks.push(["vp", params.vp < 0, "VP ต้องติดลบ (V)"]);
    }

    for (const [field, ok, message] of rangeChecks) {
      if (!ok) return { code: "E-02", message: field + ": " + message };
    }
    return null;
  }

  function bisect(residual, lo, hi) {
    let a = lo;
    let b = hi;
    for (let i = 0; i < BISECTION_MAX_ITER && (b - a) >= BISECTION_TOL_MA; i++) {
      const mid = 0.5 * (a + b);
      if (residual(mid) > 0) a = mid;
      else b = mid;
    }
    return 0.5 * (a + b);
  }

  function snapZero(value) {
    return Math.abs(value) < VDS_TOL_V ? 0 : value;
  }

  function formatNum(x, digits) {
    const d = digits === undefined ? 3 : digits;
    if (!Number.isFinite(x)) return "—";
    const factor = Math.pow(10, d);
    const v = Math.abs(x) < 0.5 / factor ? 0 : x;
    return v.toFixed(d).replace("-", "−");
  }

  function formatWithUnit(x, unit, digits) {
    return formatNum(x, digits) + " " + unit;
  }

  function buildSteps(device, bias, params, state) {
    const f = (x) => formatNum(x, 3);
    const threshold = state.threshold;
    const thresholdName = device === "emosfet" ? "VT" : "VP";
    const rs = (bias === "self" || bias === "divider") ? params.rs : 0;

    let biasLine;
    if (bias === "fixed") {
      biasLine = "VGS = VG = " + f(params.vg) + " V";
    } else if (bias === "self") {
      biasLine = "VGS = −ID·RS = −ID·" + f(rs) + " kΩ";
    } else if (bias === "divider") {
      biasLine = "VG = VDD·R2/(R1+R2) = " + f(params.vdd) + "×" + f(params.r2) +
        "/(" + f(params.r1) + "+" + f(params.r2) + ") = " + f(state.vgCalc) +
        " V; VGS = VG − ID·RS = " + f(state.vgCalc) + " − ID·" + f(rs) + " kΩ";
    } else {
      biasLine = "VGS = VDS = VDD − ID·RD = " + f(params.vdd) + " − ID·" + f(params.rd) + " kΩ";
    }

    const deviceEq = device === "emosfet"
      ? "ID = K(VGS − VT)² = " + f(params.k) + "(VGS − " + f(params.vt) + ")² mA"
      : "ID = IDSS(1 − VGS/VP)² = " + f(params.idss) + "(1 − VGS/(" + f(params.vp) + "))² mA";

    let substitution;
    if (state.cutoff) {
      substitution = "IDQ = 0 mA (Cutoff: VGS = " + f(state.vgsqV) + " V ≤ " + thresholdName + " = " + f(threshold) + " V)";
    } else if (bias === "fixed") {
      substitution = "VGSQ = VG = " + f(params.vg) + " V → IDQ = " + f(state.idqMa) + " mA";
    } else if (bias === "self") {
      substitution = "IDQ = " + f(state.idqMa) + " mA → VGSQ = −IDQ·RS = −" + f(state.idqMa) +
        "×" + f(rs) + " = " + f(state.vgsqV) + " V";
    } else if (bias === "divider") {
      substitution = "IDQ = " + f(state.idqMa) + " mA → VGSQ = VG − IDQ·RS = " + f(state.vgCalc) +
        " − " + f(state.idqMa) + "×" + f(rs) + " = " + f(state.vgsqV) + " V";
    } else {
      substitution = "IDQ = " + f(state.idqMa) + " mA → VGSQ = VDSQ = VDD − IDQ·RD = " + f(params.vdd) +
        " − " + f(state.idqMa) + "×" + f(params.rd) + " = " + f(state.vgsqV) + " V";
    }

    let check;
    if (state.cutoff) {
      check = "Cutoff: VGS = " + f(state.vgsqV) + " V ≤ " + thresholdName + " = " + f(threshold) +
        " V → ID = 0, VDSQ = VDD = " + f(state.vdsqV) + " V";
    } else if (state.status === "OHMIC") {
      check = "ตรวจ Saturation: VDSQ = " + f(state.vdsqV) + " V < VGSQ − " + thresholdName +
        " = " + f(state.vovV) + " V → OHMIC (W-02: model not applicable)";
    } else {
      check = "ตรวจ Saturation: VDSQ = " + f(state.vdsqV) + " V ≥ VGSQ − " + thresholdName +
        " = " + f(state.vovV) + " V ✓";
    }

    return { biasLine, deviceEq, substitution, check };
  }

  function solveCase(device, bias, params) {
    const validationError = validateInputs(device, bias, params);
    if (validationError) return { ok: false, error: validationError };

    const threshold = thresholdOf(device, params);
    const rs = (bias === "self" || bias === "divider") ? params.rs : 0;

    let vg = 0;
    let vgCalc = 0;
    let idq = 0;
    let vgsq = 0;
    let cutoff = false;

    if (bias === "fixed") {
      vg = params.vg;
      vgCalc = vg;
      vgsq = vg;
      idq = deviceCurrentMa(device, params, vgsq);
      cutoff = idq === 0;
    } else if (bias === "self") {
      vg = 0;
      vgCalc = 0;
      const hi = Math.min(params.idss, Math.abs(params.vp) / rs);
      idq = bisect((id) => deviceCurrentMa(device, params, -id * rs) - id, 0, hi);
      vgsq = -idq * rs;
    } else if (bias === "divider") {
      vg = params.vdd * params.r2 / (params.r1 + params.r2);
      vgCalc = vg;
      if (rs === 0) {
        vgsq = vg;
        idq = deviceCurrentMa(device, params, vgsq);
        cutoff = idq === 0;
      } else if (vg <= threshold) {
        idq = 0;
        vgsq = vg;
        cutoff = true;
      } else {
        const hi = (vg - threshold) / rs;
        idq = bisect((id) => deviceCurrentMa(device, params, vg - id * rs) - id, 0, hi);
        vgsq = vg - idq * rs;
      }
    } else {
      if (params.vdd <= params.vt) {
        idq = 0;
        vgsq = params.vdd;
        cutoff = true;
      } else {
        const hi = (params.vdd - params.vt) / params.rd;
        idq = bisect((id) => deviceCurrentMa("emosfet", params, params.vdd - id * params.rd) - id, 0, hi);
        vgsq = params.vdd - idq * params.rd;
      }
    }

    if (cutoff) {
      const vdsq = snapZero(params.vdd);
      const vd = snapZero(params.vdd);
      let vgOut;
      if (bias === "fixed") vgOut = params.vg;
      else if (bias === "self") vgOut = 0;
      else if (bias === "divider") vgOut = vg;
      else vgOut = vd;

      const result = {
        ok: true,
        status: "CUTOFF",
        idqMa: 0,
        vgsqV: snapZero(vgsq),
        vdsqV: vdsq,
        vgV: snapZero(vgOut),
        vsV: 0,
        vdV: vd,
        vovV: 0,
        warnings: [],
      };
      result.steps = buildSteps(device, bias, params, {
        ...result,
        cutoff: true,
        threshold: threshold,
        vgCalc: vgCalc,
      });
      return result;
    }

    const vs = snapZero(idq * rs);
    const vd = snapZero(params.vdd - idq * params.rd);
    let vdsq = snapZero(vd - vs);
    let vgOut;
    if (bias === "fixed") vgOut = params.vg;
    else if (bias === "self") vgOut = 0;
    else if (bias === "divider") vgOut = vg;
    else vgOut = vd;
    if (bias === "feedback") vgsq = vdsq;

    if (device === "jfet" && vgsq > 0) {
      return errorResult("E-04", "JFET N-channel ใช้ VGS > 0 ไม่ได้ (gate junction forward-biased); VGSQ = " + formatNum(vgsq) + " V");
    }
    if (vdsq < -VDS_TOL_V) {
      return errorResult("E-05", "VDSQ = " + formatNum(vdsq) + " V ติดลบ → แบบจำลองใช้ไม่ได้ ไม่มี physical operating point");
    }

    const vov = vgsq - threshold;
    const thresholdName = device === "emosfet" ? "VT" : "VP";
    const warnings = [];
    let status;
    if (vdsq < vov - VDS_TOL_V) {
      status = "OHMIC";
      warnings.push("W-02: VDSQ = " + formatNum(vdsq) + " V < VGSQ − " + thresholdName +
        " = " + formatNum(vov) + " V → ohmic/triode region; Shockley/square-law model not applicable");
    } else {
      status = "SATURATION";
    }

    const result = {
      ok: true,
      status: status,
      idqMa: idq,
      vgsqV: snapZero(vgsq),
      vdsqV: vdsq,
      vgV: snapZero(vgOut),
      vsV: vs,
      vdV: vd,
      vovV: vov,
      warnings: warnings,
    };
    result.steps = buildSteps(device, bias, params, {
      ...result,
      cutoff: false,
      threshold: threshold,
      vgCalc: vgCalc,
    });
    return result;
  }

  window.FETPhysics = {
    VDS_TOL_V: VDS_TOL_V,
    BISECTION_TOL_MA: BISECTION_TOL_MA,
    BISECTION_MAX_ITER: BISECTION_MAX_ITER,
    shockleyCurrentMa: shockleyCurrentMa,
    squareLawCurrentMa: squareLawCurrentMa,
    deviceCurrentMa: deviceCurrentMa,
    validateInputs: validateInputs,
    solveCase: solveCase,
    formatNum: formatNum,
    formatWithUnit: formatWithUnit,
  };
})();
