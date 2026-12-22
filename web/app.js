"use strict";

(function () {
  const DEVICE_LABELS = {
    jfet: "JFET",
    dmosfet: "d-MOSFET",
    emosfet: "e-MOSFET",
  };

  const BIAS_LABELS = {
    fixed: "Fixed Bias",
    self: "Self-Bias",
    divider: "Voltage-Divider Bias",
    feedback: "Drain-to-Gate Feedback Bias",
  };

  const FIELD_SPECS = {
    idss: { label: "IDSS", unit: "mA" },
    vp: { label: "VP", unit: "V" },
    vt: { label: "VT", unit: "V" },
    k: { label: "K", unit: "mA/V²" },
    vdd: { label: "VDD", unit: "V" },
    rd: { label: "RD", unit: "kΩ" },
    rs: { label: "RS", unit: "kΩ" },
    r1: { label: "R1", unit: "kΩ" },
    r2: { label: "R2", unit: "kΩ" },
    vg: { label: "VG", unit: "V" },
  };

  const state = { caseId: "EE02", params: {} };
  const els = {};

  function cacheElements() {
    const ids = {
      deviceButtons: "device-buttons",
      biasButtons: "bias-buttons",
      caseId: "case-id",
      caseTitle: "case-title",
      reloadDefaults: "reload-defaults",
      paramFields: "param-fields",
      schematic: "schematic",
      equations: "equations",
      statusBadge: "status-badge",
      statusNote: "status-note",
      errorBox: "error-box",
      warnings: "warnings",
      valIdq: "val-idq",
      valVgsq: "val-vgsq",
      valVdsq: "val-vdsq",
      valVg: "val-vg",
      valVs: "val-vs",
      valVd: "val-vd",
      valDeviceBias: "val-device-bias",
      graphTransfer: "graph-transfer",
      graphLoadline: "graph-loadline",
    };
    for (const key of Object.keys(ids)) {
      els[key] = document.getElementById(ids[key]);
    }
  }

  function parseInput(raw) {
    if (typeof raw !== "string" || raw.trim() === "") return NaN;
    return Number(raw);
  }

  function fieldsFor(c) {
    const fields = c.device === "emosfet" ? ["vt", "k"] : ["idss", "vp"];
    fields.push("vdd", "rd");
    if (c.bias === "self" || c.bias === "divider") fields.push("rs");
    if (c.bias === "divider") fields.push("r1", "r2");
    if (c.bias === "fixed") fields.push("vg");
    return fields;
  }

  function renderParamFields() {
    const c = FETCases.byId[state.caseId];
    els.paramFields.innerHTML = "";
    for (const field of fieldsFor(c)) {
      const spec = FIELD_SPECS[field];

      const label = document.createElement("label");
      label.className = "param-field";
      label.htmlFor = "param-" + field;

      const name = document.createElement("span");
      name.className = "param-name";
      name.textContent = spec.label;

      const control = document.createElement("span");
      control.className = "param-control";

      const input = document.createElement("input");
      input.type = "number";
      input.step = "any";
      input.inputMode = "decimal";
      input.id = "param-" + field;
      input.dataset.field = field;
      const value = state.params[field];
      input.value = typeof value === "number" && Number.isFinite(value) ? String(value) : "";
      input.addEventListener("input", function () {
        state.params[field] = parseInput(input.value);
        update();
      });

      const unit = document.createElement("span");
      unit.className = "param-unit";
      unit.textContent = spec.unit;

      control.appendChild(input);
      control.appendChild(unit);
      label.appendChild(name);
      label.appendChild(control);
      els.paramFields.appendChild(label);
    }
  }

  function syncButtons() {
    const c = FETCases.byId[state.caseId];

    for (const btn of els.deviceButtons.querySelectorAll("button[data-device]")) {
      const active = btn.dataset.device === c.device;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    }

    for (const btn of els.biasButtons.querySelectorAll("button[data-bias]")) {
      const bias = btn.dataset.bias;
      const supported = FETCases.isSupported(c.device, bias);
      const active = bias === c.bias;
      btn.disabled = !supported;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      if (!supported) {
        btn.title = c.device === "emosfet"
          ? "ไม่รองรับใน Lab 06: e-MOSFET ใช้ Fixed, Divider หรือ Feedback (ไม่มี Self-Bias)"
          : "ไม่รองรับใน Lab 06: " + DEVICE_LABELS[c.device] + " ใช้ Fixed, Self หรือ Divider (ไม่มี Feedback Bias)";
      } else {
        btn.removeAttribute("title");
      }
    }
  }

  function updateCaseBanner() {
    const c = FETCases.byId[state.caseId];
    els.caseId.textContent = c.id;
    els.caseTitle.textContent = c.title;
    els.reloadDefaults.textContent = "โหลดค่าอ้างอิง " + c.id;
  }

  function setResultsUnavailable() {
    const targets = [
      els.valIdq, els.valVgsq, els.valVdsq,
      els.valVg, els.valVs, els.valVd, els.valDeviceBias,
    ];
    for (const el of targets) el.textContent = "—";
  }

  function showGraphsEmpty() {
    const empty = '<p class="empty">ไม่แสดงกราฟเมื่อข้อมูลไม่ถูกต้อง</p>';
    els.graphTransfer.innerHTML = empty;
    els.graphLoadline.innerHTML = empty;
  }

  function appendEquationRow(labelText, text, isError) {
    const row = document.createElement("div");
    row.className = isError ? "eq-row error" : "eq-row";

    const label = document.createElement("span");
    label.className = "eq-label";
    label.textContent = labelText;

    const content = document.createElement("span");
    content.className = "eq-text";
    content.textContent = text;

    row.appendChild(label);
    row.appendChild(content);
    els.equations.appendChild(row);
  }

  function renderEquations(result) {
    els.equations.innerHTML = "";
    appendEquationRow("Bias", result.steps.biasLine, false);
    appendEquationRow("Device", result.steps.deviceEq, false);
    appendEquationRow("Result", result.steps.substitution, false);
    appendEquationRow("Check", result.steps.check, false);
  }

  function update() {
    const c = FETCases.byId[state.caseId];
    const result = FETPhysics.solveCase(c.device, c.bias, state.params);

    // The same result object feeds the schematic, results panel, and both graphs.
    els.schematic.innerHTML = FETSchematic.render(
      c.device,
      c.bias,
      state.params,
      result.ok ? result : null
    );

    if (!result.ok) {
      const code = result.error.code;
      const message = result.error.message;

      els.statusBadge.textContent = "ERROR " + code;
      els.statusBadge.className = "badge err";
      els.statusNote.textContent = "ข้อมูลไม่ถูกต้อง — ไม่แสดง Q-point, ตัวเลข หรือกราฟ";
      els.errorBox.hidden = false;
      els.errorBox.textContent = message;
      els.warnings.innerHTML = "";
      setResultsUnavailable();

      els.equations.innerHTML = "";
      appendEquationRow("Error", message, true);
      showGraphsEmpty();
      return result;
    }

    els.errorBox.hidden = true;
    els.errorBox.textContent = "";

    if (result.status === "SATURATION") {
      els.statusBadge.textContent = "SATURATION";
      els.statusBadge.className = "badge sat";
      els.statusNote.textContent = "Saturation — แบบจำลอง " +
        (c.device === "emosfet" ? "square-law" : "Shockley") + " ใช้ได้กับ Q-point นี้";
    } else if (result.status === "OHMIC") {
      els.statusBadge.textContent = "OHMIC";
      els.statusBadge.className = "badge ohmic";
      els.statusNote.textContent = "OHMIC — อยู่นอกช่วง Saturation; Shockley/square-law model not applicable";
    } else {
      els.statusBadge.textContent = "CUTOFF";
      els.statusBadge.className = "badge cutoff";
      els.statusNote.textContent = "Cutoff — ID ≈ 0 ไม่ใช่ error; อุปกรณ์ไม่นำกระแส";
    }

    els.valIdq.textContent = FETPhysics.formatWithUnit(result.idqMa, "mA");
    els.valVgsq.textContent = FETPhysics.formatWithUnit(result.vgsqV, "V");
    els.valVdsq.textContent = FETPhysics.formatWithUnit(result.vdsqV, "V");
    els.valVg.textContent = FETPhysics.formatWithUnit(result.vgV, "V");
    els.valVs.textContent = FETPhysics.formatWithUnit(result.vsV, "V");
    els.valVd.textContent = FETPhysics.formatWithUnit(result.vdV, "V");
    els.valDeviceBias.textContent = DEVICE_LABELS[c.device] + " · " + BIAS_LABELS[c.bias];

    els.warnings.innerHTML = "";
    for (const warning of result.warnings) {
      const p = document.createElement("p");
      p.className = "warning";
      p.textContent = warning;
      els.warnings.appendChild(p);
    }

    renderEquations(result);
    els.graphTransfer.innerHTML = FETPlots.renderTransfer(c.device, c.bias, state.params, result);
    els.graphLoadline.innerHTML = FETPlots.renderLoadLine(c.device, c.bias, state.params, result);
    return result;
  }

  function selectCase(id) {
    const c = FETCases.byId[id];
    if (!c) return false;
    state.caseId = id;
    state.params = { ...c.params };
    syncButtons();
    updateCaseBanner();
    renderParamFields();
    update();
    return true;
  }

  function selectPair(device, bias) {
    if (!FETCases.isSupported(device, bias)) return false;
    return selectCase(FETCases.byPair[device + ":" + bias].id);
  }

  function wireEvents() {
    els.deviceButtons.addEventListener("click", function (event) {
      const btn = event.target.closest("button[data-device]");
      if (!btn) return;
      const c = FETCases.byId[state.caseId];
      let bias = c.bias;
      if (!FETCases.isSupported(btn.dataset.device, bias)) bias = "fixed";
      selectPair(btn.dataset.device, bias);
    });

    els.biasButtons.addEventListener("click", function (event) {
      const btn = event.target.closest("button[data-bias]");
      if (!btn || btn.disabled) return;
      const c = FETCases.byId[state.caseId];
      selectPair(c.device, btn.dataset.bias);
    });

    els.reloadDefaults.addEventListener("click", function () {
      selectCase(state.caseId);
    });
  }

  function init() {
    cacheElements();
    wireEvents();
    selectCase("EE02");
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.FETApp = {
    getState: function () {
      return { caseId: state.caseId, params: { ...state.params } };
    },
    selectCase: selectCase,
    selectPair: selectPair,
    update: update,
  };
})();
