"use strict";

(function () {
  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmt(x, digits) {
    return FETPhysics.formatNum(x, digits === undefined ? 3 : digits);
  }

  function plainNum(x, digits) {
    const d = digits === undefined ? 6 : digits;
    if (!Number.isFinite(x)) return "0";
    const v = Math.abs(x) < Math.pow(10, -d) ? 0 : x;
    return String(Number(v.toFixed(d)));
  }

  function mapX(x, xmin, xmax, left, width) {
    return left + ((x - xmin) / (xmax - xmin)) * width;
  }

  function mapY(y, ymin, ymax, top, height) {
    return top + height - ((y - ymin) / (ymax - ymin)) * height;
  }

  // Liang-Barsky clip of a data-space segment to [xmin,xmax] x [ymin,ymax].
  function clipSegment(p0, p1, xmin, xmax, ymin, ymax) {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    let t0 = 0;
    let t1 = 1;
    const p = [-dx, dx, -dy, dy];
    const q = [p0.x - xmin, xmax - p0.x, p0.y - ymin, ymax - p0.y];
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) {
        if (q[i] < 0) return null;
      } else {
        const r = q[i] / p[i];
        if (p[i] < 0) {
          if (r > t1) return null;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return null;
          if (r < t1) t1 = r;
        }
      }
    }
    return {
      x1: p0.x + t0 * dx,
      y1: p0.y + t0 * dy,
      x2: p0.x + t1 * dx,
      y2: p0.y + t1 * dy,
    };
  }

  const W = 520;
  const H = 400;
  const PLOT = { left: 64, top: 56, width: 420, height: 240 };
  const PLOT_RIGHT = PLOT.left + PLOT.width;
  const PLOT_BOTTOM = PLOT.top + PLOT.height;

  function svgStyle() {
    return "<style>" +
      ".plot-bg { fill: #ffffff; stroke: #d8dee6; stroke-width: 1.2; }" +
      ".grid { stroke: #e3e8ee; stroke-width: 1; }" +
      ".axis { stroke: #486275; stroke-width: 1.8; fill: none; }" +
      ".curve { stroke: #07766e; stroke-width: 2.6; fill: none; stroke-linecap: round; }" +
      ".bias { stroke: #a65a2c; stroke-width: 1.8; stroke-dasharray: 6 4; fill: none; }" +
      ".load { stroke: #2a5d9f; stroke-width: 2.2; fill: none; }" +
      ".drop { stroke: #a65a2c; stroke-width: 1.2; stroke-dasharray: 4 4; fill: none; }" +
      ".q { fill: #a65a2c; stroke: #ffffff; stroke-width: 1.5; }" +
      ".title { font: 700 14px Verdana, Helvetica, sans-serif; fill: #103658; }" +
      ".lbl { font: 11.5px Verdana, Helvetica, sans-serif; fill: #103658; }" +
      ".q-label { font: 700 11px Verdana, Helvetica, sans-serif; fill: #a65a2c; paint-order: stroke; stroke: #ffffff; stroke-width: 3px; stroke-linejoin: round; }" +
      ".small { font: 10px Verdana, Helvetica, sans-serif; fill: #486275; }" +
      ".tick { font: 10px Verdana, Helvetica, sans-serif; fill: #486275; }" +
      ".banner { font: 700 11.5px Verdana, Helvetica, sans-serif; fill: #b3261e; }" +
      ".legend { font: 10.5px Verdana, Helvetica, sans-serif; fill: #103658; }" +
      "</style>";
  }

  function axes(xLabel, yLabel, xmin, xmax, ymax, xDigits) {
    const parts = [];
    parts.push('<rect class="plot-bg" x="' + PLOT.left + '" y="' + PLOT.top + '" width="' + PLOT.width + '" height="' + PLOT.height + '"></rect>');
    for (let i = 0; i <= 4; i++) {
      const xv = xmin + ((xmax - xmin) * i) / 4;
      const px = mapX(xv, xmin, xmax, PLOT.left, PLOT.width);
      if (i > 0 && i < 4) {
        parts.push('<line class="grid" x1="' + px.toFixed(2) + '" y1="' + PLOT.top + '" x2="' + px.toFixed(2) + '" y2="' + PLOT_BOTTOM + '"></line>');
      }
      parts.push('<text class="tick" x="' + px.toFixed(2) + '" y="' + (PLOT_BOTTOM + 16) + '" text-anchor="middle">' + esc(fmt(xv, xDigits === undefined ? 2 : xDigits)) + "</text>");
    }
    for (let i = 0; i <= 3; i++) {
      const yv = (ymax * i) / 3;
      const py = mapY(yv, 0, ymax, PLOT.top, PLOT.height);
      if (i > 0 && i < 3) {
        parts.push('<line class="grid" x1="' + PLOT.left + '" y1="' + py.toFixed(2) + '" x2="' + PLOT_RIGHT + '" y2="' + py.toFixed(2) + '"></line>');
      }
      parts.push('<text class="tick" x="' + (PLOT.left - 8) + '" y="' + (py + 3.5).toFixed(2) + '" text-anchor="end">' + esc(fmt(yv, 2)) + "</text>");
    }
    parts.push('<line class="axis" x1="' + PLOT.left + '" y1="' + PLOT_BOTTOM + '" x2="' + PLOT_RIGHT + '" y2="' + PLOT_BOTTOM + '"></line>');
    parts.push('<line class="axis" x1="' + PLOT.left + '" y1="' + PLOT_BOTTOM + '" x2="' + PLOT.left + '" y2="' + PLOT.top + '"></line>');
    parts.push('<text class="lbl" x="' + PLOT_RIGHT + '" y="' + (PLOT_BOTTOM + 34) + '" text-anchor="end">' + esc(xLabel) + "</text>");
    parts.push('<text class="lbl" x="20" y="' + (PLOT.top + PLOT.height / 2) + '" text-anchor="middle" transform="rotate(-90 20 ' + (PLOT.top + PLOT.height / 2) + ')">' + esc(yLabel) + "</text>");
    return parts.join("");
  }

  function point(x, y) {
    return { x: x, y: y };
  }

  function qLabel(result) {
    return "Q (" + fmt(result.vgsqV, 3) + " V, " + fmt(result.idqMa, 3) + " mA)";
  }

  function renderTransfer(device, bias, params, result) {
    if (!result || !result.ok) return "";
    const p = params || {};
    const vdd = p.vdd;
    const vgsq = result.vgsqV;
    const idq = result.idqMa;

    let vgBias = 0;
    if (bias === "fixed") vgBias = p.vg;
    else if (bias === "divider") vgBias = vdd * p.r2 / (p.r1 + p.r2);
    else if (bias === "feedback") vgBias = result.vgV;

    let xmin;
    let xmax;
    if (device === "jfet") {
      xmin = p.vp;
      xmax = 0;
    } else if (device === "dmosfet") {
      xmin = p.vp;
      xmax = Math.max(0, vgBias, vgsq) + Math.abs(p.vp) / 4;
    } else {
      xmin = 0;
      xmax = Math.max(p.vt * 1.5, vgsq * 1.25, vgBias * 1.25);
    }

    // Extend x-axis so a cutoff Q outside the nominal range is still visible.
    if (vgsq < xmin) {
      const pad = 0.05 * Math.max(xmax - vgsq, 1e-6);
      xmin = vgsq - pad;
    }
    if (vgsq > xmax) {
      const pad = 0.05 * Math.max(vgsq - xmin, 1e-6);
      xmax = vgsq + pad;
    }

    const idAtXmax = FETPhysics.deviceCurrentMa(device, p, xmax);
    const ymax = Math.max(idAtXmax * 1.1, idq * 1.3, 0.1);

    const parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" class="plot-svg" data-plot="transfer" data-status="' + esc(result.status) +
      '" data-xmin="' + plainNum(xmin) + '" data-xmax="' + plainNum(xmax) + '" data-ymin="0" data-ymax="' + plainNum(ymax) +
      '" role="img" aria-label="Transfer characteristic and bias line with Q point">');
    parts.push(svgStyle());
    parts.push('<text class="title" x="20" y="26">A · Transfer Characteristic × Bias Line</text>');
    if (result.status === "OHMIC") {
      parts.push('<text class="banner" x="' + PLOT.left + '" y="46">model not applicable (OHMIC)</text>');
    }
    parts.push(axes("VGS (V)", "ID (mA)", xmin, xmax, ymax, 2));

    // Device transfer curve
    const curve = [];
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const vgs = xmin + ((xmax - xmin) * i) / steps;
      const id = FETPhysics.deviceCurrentMa(device, p, vgs);
      const px = mapX(vgs, xmin, xmax, PLOT.left, PLOT.width);
      const py = mapY(id, 0, ymax, PLOT.top, PLOT.height);
      curve.push(px.toFixed(2) + "," + py.toFixed(2));
    }
    parts.push('<polyline class="curve" points="' + curve.join(" ") + '"></polyline>');

    // Bias line (clipped to plot box)
    let seg = null;
    if (bias === "fixed") {
      const px = mapX(vgBias, xmin, xmax, PLOT.left, PLOT.width);
      parts.push('<line class="bias" x1="' + px.toFixed(2) + '" y1="' + PLOT_BOTTOM + '" x2="' + px.toFixed(2) + '" y2="' + PLOT.top + '"></line>');
    } else {
      if (bias === "self") {
        seg = clipSegment(point(xmin, -xmin / p.rs), point(xmax, -xmax / p.rs), xmin, xmax, 0, ymax);
      } else if (bias === "divider") {
        if (p.rs === 0) {
          const px = mapX(vgBias, xmin, xmax, PLOT.left, PLOT.width);
          parts.push('<line class="bias" x1="' + px.toFixed(2) + '" y1="' + PLOT_BOTTOM + '" x2="' + px.toFixed(2) + '" y2="' + PLOT.top + '"></line>');
        } else {
          seg = clipSegment(point(xmin, (vgBias - xmin) / p.rs), point(xmax, (vgBias - xmax) / p.rs), xmin, xmax, 0, ymax);
        }
      } else {
        seg = clipSegment(point(xmin, (vdd - xmin) / p.rd), point(xmax, (vdd - xmax) / p.rd), xmin, xmax, 0, ymax);
      }
      if (seg) {
        const x1 = mapX(seg.x1, xmin, xmax, PLOT.left, PLOT.width);
        const y1 = mapY(seg.y1, 0, ymax, PLOT.top, PLOT.height);
        const x2 = mapX(seg.x2, xmin, xmax, PLOT.left, PLOT.width);
        const y2 = mapY(seg.y2, 0, ymax, PLOT.top, PLOT.height);
        parts.push('<line class="bias" x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '"></line>');
      }
    }

    // Q point and drop lines
    const qx = mapX(vgsq, xmin, xmax, PLOT.left, PLOT.width);
    const qy = mapY(idq, 0, ymax, PLOT.top, PLOT.height);
    parts.push('<line class="drop" x1="' + PLOT.left + '" y1="' + qy.toFixed(2) + '" x2="' + qx.toFixed(2) + '" y2="' + qy.toFixed(2) + '"></line>');
    parts.push('<line class="drop" x1="' + qx.toFixed(2) + '" y1="' + qy.toFixed(2) + '" x2="' + qx.toFixed(2) + '" y2="' + PLOT_BOTTOM + '"></line>');
    parts.push('<circle class="q" cx="' + qx.toFixed(2) + '" cy="' + qy.toFixed(2) + '" r="5.5"></circle>');

    const labelText = result.status === "CUTOFF" ? "Q — CUTOFF (" + fmt(vgsq, 3) + " V, " + fmt(idq, 3) + " mA)" : qLabel(result);
    let lx = qx + 10;
    let ly = qy - 10;
    let anchor = "start";
    if (lx + 190 > PLOT_RIGHT) {
      lx = qx - 10;
      anchor = "end";
    }
    if (ly < PLOT.top + 16) ly = qy + 20;
    if (ly > PLOT_BOTTOM - 8) ly = PLOT_BOTTOM - 10;
    parts.push('<text class="q-label" x="' + lx.toFixed(2) + '" y="' + ly.toFixed(2) + '" text-anchor="' + anchor + '">' + esc(labelText) + "</text>");

    // Legend
    const modelLabel = device === "emosfet" ? "Square-law model" : "Shockley model";
    let biasText;
    if (bias === "fixed") biasText = "Bias line: VGS = VG = " + fmt(vgBias, 3) + " V";
    else if (bias === "self") biasText = "Bias line: VGS = −ID·RS, RS = " + fmt(p.rs, 3) + " kΩ";
    else if (bias === "divider") biasText = "Bias line: VGS = VG − ID·RS, VG = " + fmt(vgBias, 3) + " V, RS = " + fmt(p.rs, 3) + " kΩ";
    else biasText = "Bias line: VGS = VDD − ID·RD, RD = " + fmt(p.rd, 3) + " kΩ";

    parts.push('<line class="curve" x1="' + PLOT.left + '" y1="348" x2="' + (PLOT.left + 22) + '" y2="348"></line>');
    parts.push('<text class="legend" x="' + (PLOT.left + 28) + '" y="352">' + esc(modelLabel) + "</text>");
    parts.push('<line class="bias" x1="' + (PLOT.left + 150) + '" y1="348" x2="' + (PLOT.left + 172) + '" y2="348"></line>');
    parts.push('<text class="legend" x="' + (PLOT.left + 178) + '" y="352">' + esc(biasText) + "</text>");
    parts.push('<text class="legend" x="' + PLOT.left + '" y="372">Q = (' + esc(fmt(vgsq, 3)) + " V, " + esc(fmt(idq, 3)) + " mA) · " + esc(result.status) + "</text>");
    parts.push("</svg>");
    return parts.join("");
  }

  function renderLoadLine(device, bias, params, result) {
    if (!result || !result.ok) return "";
    const p = params || {};
    const vdd = p.vdd;
    const rs = (bias === "self" || bias === "divider") ? p.rs : 0;
    const rsum = p.rd + rs;
    const vdsq = result.vdsqV;
    const idq = result.idqMa;

    const xmax = Math.max(vdd, vdsq * 1.1, 0.1);
    const ymax = Math.max(idq * 1.3, rsum > 0 ? (vdd / rsum) * 1.1 : 0.1, 0.1);

    const parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" class="plot-svg" data-plot="loadline" data-status="' + esc(result.status) +
      '" data-xmin="0" data-xmax="' + plainNum(xmax) + '" data-ymin="0" data-ymax="' + plainNum(ymax) +
      '" role="img" aria-label="DC drain load line with Q point">');
    parts.push(svgStyle());
    parts.push('<text class="title" x="20" y="26">B · DC Drain Load Line + Q</text>');
    if (result.status === "OHMIC") {
      parts.push('<text class="banner" x="' + PLOT.left + '" y="46">model not applicable (OHMIC)</text>');
    }
    parts.push(axes("VDS (V)", "ID (mA)", 0, xmax, ymax, 2));

    // Load line
    if (rsum > 0) {
      const seg = clipSegment(point(vdd, 0), point(0, vdd / rsum), 0, xmax, 0, ymax);
      if (seg) {
        const x1 = mapX(seg.x1, 0, xmax, PLOT.left, PLOT.width);
        const y1 = mapY(seg.y1, 0, ymax, PLOT.top, PLOT.height);
        const x2 = mapX(seg.x2, 0, xmax, PLOT.left, PLOT.width);
        const y2 = mapY(seg.y2, 0, ymax, PLOT.top, PLOT.height);
        parts.push('<line class="load" x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '"></line>');
      }
    } else {
      const px = mapX(vdd, 0, xmax, PLOT.left, PLOT.width);
      parts.push('<line class="load" x1="' + px.toFixed(2) + '" y1="' + PLOT_BOTTOM + '" x2="' + px.toFixed(2) + '" y2="' + PLOT.top + '"></line>');
    }

    // Q point
    const qx = mapX(vdsq, 0, xmax, PLOT.left, PLOT.width);
    const qy = mapY(idq, 0, ymax, PLOT.top, PLOT.height);
    parts.push('<line class="drop" x1="' + PLOT.left + '" y1="' + qy.toFixed(2) + '" x2="' + qx.toFixed(2) + '" y2="' + qy.toFixed(2) + '"></line>');
    parts.push('<line class="drop" x1="' + qx.toFixed(2) + '" y1="' + qy.toFixed(2) + '" x2="' + qx.toFixed(2) + '" y2="' + PLOT_BOTTOM + '"></line>');
    parts.push('<circle class="q" cx="' + qx.toFixed(2) + '" cy="' + qy.toFixed(2) + '" r="5.5"></circle>');

    const labelText = result.status === "CUTOFF" ? "Q — CUTOFF (" + fmt(vdsq, 3) + " V, " + fmt(idq, 3) + " mA)" : "Q (" + fmt(vdsq, 3) + " V, " + fmt(idq, 3) + " mA)";
    let lx = qx + 10;
    let ly = qy - 10;
    let anchor = "start";
    if (lx + 190 > PLOT_RIGHT) {
      lx = qx - 10;
      anchor = "end";
    }
    if (ly < PLOT.top + 16) ly = qy + 20;
    if (ly > PLOT_BOTTOM - 8) ly = PLOT_BOTTOM - 10;
    parts.push('<text class="q-label" x="' + lx.toFixed(2) + '" y="' + ly.toFixed(2) + '" text-anchor="' + anchor + '">' + esc(labelText) + "</text>");

    // Legend
    let lineEq;
    if (rsum > 0) {
      lineEq = "Load line: VDS = " + fmt(vdd, 3) + " − ID·" + fmt(rsum, 3) + " kΩ";
    } else {
      lineEq = "Load line: RD + RS = 0 → VDS = " + fmt(vdd, 3) + " V";
    }
    parts.push('<line class="load" x1="' + PLOT.left + '" y1="348" x2="' + (PLOT.left + 22) + '" y2="348"></line>');
    parts.push('<text class="legend" x="' + (PLOT.left + 28) + '" y="352">' + esc(lineEq) + "</text>");
    parts.push('<text class="legend" x="' + PLOT.left + '" y="372">Q = (' + esc(fmt(vdsq, 3)) + " V, " + esc(fmt(idq, 3)) + " mA) · " + esc(result.status) + "</text>");
    parts.push('<text class="small" x="20" y="386">กราฟ B ตรวจความสัมพันธ์ VDS–ID</text>');
    parts.push('<text class="small" x="20" y="398">ไม่ใช่การนำ Shockley ไปตัด Load Line บนแกนเดียวกัน</text>');
    parts.push("</svg>");
    return parts.join("");
  }

  window.FETPlots = {
    renderTransfer: renderTransfer,
    renderLoadLine: renderLoadLine,
  };
})();
