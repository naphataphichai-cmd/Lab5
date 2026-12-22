"use strict";

(function () {
  const DEVICE_LABELS = {
    jfet: "JFET N-channel",
    dmosfet: "d-MOSFET N-channel",
    emosfet: "e-MOSFET N-channel",
  };
  const BIAS_LABELS = {
    fixed: "Fixed Bias",
    self: "Self-Bias",
    divider: "Voltage-Divider Bias",
    feedback: "Drain-to-Gate Feedback Bias",
  };

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function valueOf(params, field) {
    if (!params || typeof params[field] !== "number" || !Number.isFinite(params[field])) return "—";
    return FETPhysics.formatWithUnit(params[field], field === "rd" || field === "rs" || field === "r1" || field === "r2" ? "kΩ" : field === "vdd" || field === "vg" ? "V" : field === "idss" ? "mA" : field === "vp" || field === "vt" ? "V" : field === "k" ? "mA/V²" : "");
  }

  function labelValue(params, field) {
    const v = valueOf(params, field);
    return v === "—" ? "—" : "= " + v;
  }

  function resistor(x, y, label, value, side) {
    const rx = x - 7.5;
    const textX = side === "left" ? x - 16 : x + 16;
    const anchor = side === "left" ? "end" : "start";
    return (
      '<rect class="comp" x="' + rx + '" y="' + y + '" width="15" height="44" rx="2"></rect>' +
      '<text class="lbl" x="' + textX + '" y="' + (y + 17) + '" text-anchor="' + anchor + '">' + esc(label) + "</text>" +
      '<text class="small" x="' + textX + '" y="' + (y + 31) + '" text-anchor="' + anchor + '">' + esc(value) + "</text>"
    );
  }

  function deviceSymbol(device, cx, top, bottom) {
    const gateY = (top + bottom) / 2;
    const parts = [];

    if (device === "jfet") {
      parts.push('<g class="sym-jfet">');
      parts.push('<line class="wire" x1="' + cx + '" y1="' + top + '" x2="' + cx + '" y2="' + bottom + '"></line>');
      parts.push('<line class="wire" x1="' + (cx - 10) + '" y1="' + (top + 4) + '" x2="' + (cx - 10) + '" y2="' + (bottom - 4) + '"></line>');
      parts.push('<line class="wire" x1="' + (cx - 60) + '" y1="' + gateY + '" x2="' + (cx - 10) + '" y2="' + gateY + '"></line>');
      parts.push('<path d="M' + (cx - 20) + "," + (gateY - 5) + " L" + (cx - 10) + "," + gateY + " L" + (cx - 20) + "," + (gateY + 5) + ' Z" fill="#103658"></path>');
      parts.push("</g>");
    } else if (device === "dmosfet") {
      parts.push('<g class="sym-dmosfet">');
      parts.push('<line class="wire" x1="' + cx + '" y1="' + top + '" x2="' + cx + '" y2="' + bottom + '"></line>');
      parts.push('<line class="wire" x1="' + (cx - 16) + '" y1="' + (top + 4) + '" x2="' + (cx - 16) + '" y2="' + (bottom - 4) + '"></line>');
      parts.push('<line class="wire" x1="' + (cx - 60) + '" y1="' + gateY + '" x2="' + (cx - 16) + '" y2="' + gateY + '"></line>');
      parts.push('<line class="wire" x1="' + cx + '" y1="' + (gateY + 15) + '" x2="' + (cx + 24) + '" y2="' + (gateY + 15) + '"></line>');
      parts.push('<path d="M' + (cx + 14) + "," + (gateY + 10) + " L" + (cx + 4) + "," + (gateY + 15) + " L" + (cx + 14) + "," + (gateY + 20) + ' Z" fill="#103658"></path>');
      parts.push('<polyline class="wire" points="' + (cx + 24) + "," + (gateY + 15) + " " + (cx + 24) + "," + (gateY + 34) + " " + cx + "," + (gateY + 34) + '"></polyline>');
      parts.push("</g>");
    } else {
      parts.push('<g class="sym-emosfet">');
      parts.push('<line class="wire" x1="' + cx + '" y1="' + top + '" x2="' + cx + '" y2="' + (top + 14) + '"></line>');
      parts.push('<line class="wire" x1="' + cx + '" y1="' + (top + 23) + '" x2="' + cx + '" y2="' + (top + 37) + '"></line>');
      parts.push('<line class="wire" x1="' + cx + '" y1="' + (top + 46) + '" x2="' + cx + '" y2="' + bottom + '"></line>');
      parts.push('<line class="wire" x1="' + (cx - 16) + '" y1="' + (top + 4) + '" x2="' + (cx - 16) + '" y2="' + (bottom - 4) + '"></line>');
      parts.push('<line class="wire" x1="' + (cx - 60) + '" y1="' + gateY + '" x2="' + (cx - 16) + '" y2="' + gateY + '"></line>');
      parts.push('<line class="wire" x1="' + cx + '" y1="' + (gateY + 15) + '" x2="' + (cx + 24) + '" y2="' + (gateY + 15) + '"></line>');
      parts.push('<path d="M' + (cx + 14) + "," + (gateY + 10) + " L" + (cx + 4) + "," + (gateY + 15) + " L" + (cx + 14) + "," + (gateY + 20) + ' Z" fill="#103658"></path>');
      parts.push('<polyline class="wire" points="' + (cx + 24) + "," + (gateY + 15) + " " + (cx + 24) + "," + (gateY + 34) + " " + cx + "," + (gateY + 34) + '"></polyline>');
      parts.push("</g>");
    }

    return parts.join("");
  }

  function render(device, bias, params, result) {
    const p = params || {};
    const cx = 220;
    const top = 150;
    const bottom = 210;
    const gateY = 180;

    const title = (DEVICE_LABELS[device] || device) + " · " + (BIAS_LABELS[bias] || bias);
    const statusText = result && result.ok
      ? "IDQ = " + FETPhysics.formatWithUnit(result.idqMa, "mA") + " · VGSQ = " + FETPhysics.formatWithUnit(result.vgsqV, "V") +
        " · VDSQ = " + FETPhysics.formatWithUnit(result.vdsqV, "V")
      : "Q-point: —";

    const parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 380" class="schematic-svg" data-device="' + esc(device) + '" data-bias="' + esc(bias) + '" role="img" aria-label="' + esc(title) + ' schematic">');
    parts.push("<style>");
    parts.push(".panel { fill: #fbfcfd; stroke: #d8dee6; stroke-width: 1.5; }");
    parts.push(".title { font: 700 14px Verdana, Helvetica, sans-serif; fill: #103658; }");
    parts.push(".lbl { font: 700 12px Verdana, Helvetica, sans-serif; fill: #103658; }");
    parts.push(".small { font: 10.5px Verdana, Helvetica, sans-serif; fill: #486275; }");
    parts.push(".wire { stroke: #103658; stroke-width: 2; fill: none; stroke-linecap: round; stroke-linejoin: round; }");
    parts.push(".comp { stroke: #103658; stroke-width: 2; fill: #ffffff; }");
    parts.push(".node { fill: #103658; }");
    parts.push("</style>");

    parts.push('<rect class="panel" x="12" y="12" width="436" height="356" rx="10"></rect>');
    parts.push('<text class="title" x="24" y="34">' + esc(title) + "</text>");

    // VDD rail / supply label
    if (bias === "divider") {
      parts.push('<line class="wire" x1="80" y1="62" x2="220" y2="62"></line>');
      parts.push('<text class="lbl" x="150" y="53" text-anchor="middle">+VDD</text>');
      parts.push('<text class="small" x="150" y="76" text-anchor="middle">' + esc(labelValue(p, "vdd")) + "</text>");
      parts.push('<line class="wire" x1="80" y1="62" x2="80" y2="76"></line>');
    } else {
      parts.push('<text class="lbl" x="220" y="53" text-anchor="middle">+VDD</text>');
      parts.push('<text class="small" x="220" y="67" text-anchor="middle">' + esc(labelValue(p, "vdd")) + "</text>");
      parts.push('<line class="wire" x1="220" y1="72" x2="220" y2="76"></line>');
    }

    // RD
    parts.push(resistor(220, 76, "RD", labelValue(p, "rd"), "right"));
    parts.push('<line class="wire" x1="220" y1="120" x2="220" y2="' + top + '"></line>');

    // Device
    parts.push(deviceSymbol(device, cx, top, bottom));
    parts.push('<text class="small" x="' + (cx + 10) + '" y="' + (top + 10) + '">D</text>');
    parts.push('<text class="small" x="' + (cx + 10) + '" y="' + (bottom - 2) + '">S</text>');
    parts.push('<text class="small" x="148" y="' + (gateY - 6) + '" text-anchor="end">G</text>');

    // Source path and RS
    if (bias === "self" || bias === "divider") {
      parts.push('<line class="wire" x1="220" y1="' + bottom + '" x2="220" y2="222"></line>');
      parts.push(resistor(220, 222, "RS", labelValue(p, "rs"), "right"));
      parts.push('<line class="wire" x1="220" y1="266" x2="220" y2="300"></line>');
    } else {
      parts.push('<line class="wire" x1="220" y1="' + bottom + '" x2="220" y2="300"></line>');
    }

    // Gate network
    if (bias === "divider") {
      parts.push('<line class="wire" x1="80" y1="62" x2="80" y2="76"></line>');
      parts.push(resistor(80, 76, "R1", labelValue(p, "r1"), "right"));
      parts.push('<line class="wire" x1="80" y1="120" x2="80" y2="180"></line>');
      parts.push('<circle class="node" cx="80" cy="180" r="3"></circle>');
      parts.push(resistor(80, 196, "R2", labelValue(p, "r2"), "right"));
      parts.push('<line class="wire" x1="80" y1="180" x2="80" y2="196"></line>');
      parts.push('<line class="wire" x1="80" y1="240" x2="80" y2="300"></line>');
      parts.push('<line class="wire" x1="80" y1="180" x2="160" y2="180"></line>');
      parts.push('<line class="wire" x1="80" y1="300" x2="220" y2="300"></line>');
      parts.push('<text class="small" x="80" y="170" text-anchor="start">VG = ' +
        esc(result && result.ok ? FETPhysics.formatWithUnit(result.vgV, "V") : "—") + "</text>");
    } else if (bias === "feedback") {
      parts.push('<line class="wire" x1="80" y1="180" x2="160" y2="180"></line>');
      parts.push('<circle class="node" cx="80" cy="180" r="3"></circle>');
      parts.push('<line class="wire" x1="80" y1="130" x2="220" y2="130"></line>');
      parts.push('<circle class="node" cx="220" cy="130" r="3"></circle>');
      parts.push(resistor(80, 130, "RG", "= 1 MΩ", "right"));
      parts.push('<line class="wire" x1="80" y1="174" x2="80" y2="180"></line>');
      parts.push('<text class="small" x="92" y="192">IG ≈ 0</text>');
      if (result && result.ok) {
        parts.push('<text class="small" x="80" y="170" text-anchor="start">VG = ' + esc(FETPhysics.formatWithUnit(result.vgV, "V")) + "</text>");
      }
    } else {
      // fixed / self: RG from gate node to ground
      parts.push('<line class="wire" x1="80" y1="180" x2="160" y2="180"></line>');
      parts.push('<circle class="node" cx="80" cy="180" r="3"></circle>');
      parts.push('<line class="wire" x1="80" y1="180" x2="80" y2="196"></line>');
      parts.push(resistor(80, 196, "RG", "= 1 MΩ", "right"));
      parts.push('<line class="wire" x1="80" y1="240" x2="80" y2="300"></line>');
      parts.push('<line class="wire" x1="80" y1="300" x2="220" y2="300"></line>');
      parts.push('<text class="small" x="92" y="254">IG ≈ 0</text>');
      if (bias === "fixed") {
        parts.push('<text class="small" x="80" y="170" text-anchor="start">VG = ' + esc(FETPhysics.formatWithUnit(p.vg, "V")) + "</text>");
      } else {
        parts.push('<text class="small" x="80" y="170" text-anchor="start">VG ≈ 0 V</text>');
      }
    }

    // Ground symbol
    parts.push('<line class="wire" x1="196" y1="300" x2="244" y2="300"></line>');
    parts.push('<line class="wire" x1="204" y1="307" x2="236" y2="307"></line>');
    parts.push('<line class="wire" x1="212" y1="314" x2="228" y2="314"></line>');
    parts.push('<text class="small" x="252" y="306">GND</text>');

    // Footer
    parts.push('<text class="small" x="24" y="346">' + esc(statusText) + "</text>");
    parts.push('<text class="small" x="24" y="360">Schematic, not to scale · RG = 1 MΩ (IG ≈ 0)</text>');
    parts.push("</svg>");
    return parts.join("");
  }

  window.FETSchematic = {
    render: render,
  };
})();
