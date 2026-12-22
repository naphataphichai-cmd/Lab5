"use strict";

(function () {
  const tests = [];

  function test(name, fn) {
    tests.push({ name, fn });
  }

  function fail(message) {
    throw new Error(message);
  }

  function assertTrue(cond, label) {
    if (!cond) fail((label || "assertTrue") + ": expected truthy");
  }

  function assertEqual(actual, expected, label) {
    if (actual !== expected) {
      fail((label || "assertEqual") + ": expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
    }
  }

  function assertClose(actual, expected, tol, label) {
    const t = tol === undefined ? 1e-6 : tol;
    if (typeof actual !== "number" || !Number.isFinite(actual) || Math.abs(actual - expected) > t) {
      fail((label || "assertClose") + ": expected " + expected + " ± " + t + ", got " + actual);
    }
  }

  function expectResult(result, exp) {
    assertTrue(result && result.ok === true, "result.ok: " + JSON.stringify(result));
    assertEqual(result.status, exp.status, "status");
    for (const key of ["idqMa", "vgsqV", "vdsqV", "vgV", "vsV", "vdV"]) {
      assertClose(result[key], exp[key], 1e-6, key);
    }
  }

  function expectError(result, code) {
    assertTrue(result && result.ok === false, "expected error " + code + ", got " + JSON.stringify(result));
    assertEqual(result.error.code, code, "error code");
    assertTrue(typeof result.error.message === "string" && result.error.message.length > 0, "error message");
  }

  // ---------- device models ----------

  test("shockley cutoff at/below VP", () => {
    assertEqual(FETPhysics.shockleyCurrentMa(8, -4, -4), 0);
    assertEqual(FETPhysics.shockleyCurrentMa(8, -4, -5), 0);
  });

  test("shockley values", () => {
    assertClose(FETPhysics.shockleyCurrentMa(8, -4, 0), 8, 1e-9);
    assertClose(FETPhysics.shockleyCurrentMa(8, -4, -2), 2, 1e-9);
    assertClose(FETPhysics.shockleyCurrentMa(8, -4, 1), 12.5, 1e-9);
  });

  test("square-law cutoff and values", () => {
    assertEqual(FETPhysics.squareLawCurrentMa(1, 2, 2), 0);
    assertEqual(FETPhysics.squareLawCurrentMa(1, 2, 1), 0);
    assertClose(FETPhysics.squareLawCurrentMa(1, 2, 4), 4, 1e-9);
    assertClose(FETPhysics.squareLawCurrentMa(0.5, 2, 4), 2, 1e-9);
  });

  // ---------- fixed bias ----------

  test("EE01 fixed JFET", () => expectResult(
    FETPhysics.solveCase("jfet", "fixed", { vdd: 15, rd: 2, idss: 8, vp: -4, vg: -2 }),
    { status: "SATURATION", idqMa: 2, vgsqV: -2, vdsqV: 11, vgV: -2, vsV: 0, vdV: 11 }
  ));

  test("EE04 fixed d-MOSFET VGS>0", () => expectResult(
    FETPhysics.solveCase("dmosfet", "fixed", { vdd: 15, rd: 0.5, idss: 8, vp: -4, vg: 1 }),
    { status: "SATURATION", idqMa: 12.5, vgsqV: 1, vdsqV: 8.75, vgV: 1, vsV: 0, vdV: 8.75 }
  ));

  test("EE07 fixed e-MOSFET", () => expectResult(
    FETPhysics.solveCase("emosfet", "fixed", { vdd: 15, rd: 2, vt: 2, k: 1, vg: 4 }),
    { status: "SATURATION", idqMa: 4, vgsqV: 4, vdsqV: 7, vgV: 4, vsV: 0, vdV: 7 }
  ));

  // ---------- self-bias ----------

  test("EE02 self-bias JFET", () => expectResult(
    FETPhysics.solveCase("jfet", "self", { vdd: 15, rd: 2, rs: 1, idss: 8, vp: -4 }),
    { status: "SATURATION", idqMa: 2, vgsqV: -2, vdsqV: 9, vgV: 0, vsV: 2, vdV: 11 }
  ));

  test("EE05 self-bias d-MOSFET", () => expectResult(
    FETPhysics.solveCase("dmosfet", "self", { vdd: 12, rd: 1.5, rs: 1, idss: 8, vp: -4 }),
    { status: "SATURATION", idqMa: 2, vgsqV: -2, vdsqV: 7, vgV: 0, vsV: 2, vdV: 9 }
  ));

  test("large RS stays bounded and finite", () => {
    const r = FETPhysics.solveCase("jfet", "self", { vdd: 15, rd: 2, rs: 100, idss: 8, vp: -4 });
    assertTrue(r.ok && Number.isFinite(r.idqMa) && r.idqMa > 0 && r.idqMa <= 0.04 + 1e-12, "bound");
    assertEqual(r.status, "SATURATION");
  });

  // ---------- divider ----------

  test("EE03 divider JFET", () => expectResult(
    FETPhysics.solveCase("jfet", "divider", { vdd: 15, rd: 1, rs: 1, idss: 8, vp: -4, r1: 400, r2: 100 }),
    { status: "SATURATION", idqMa: 4.127017, vgsqV: -1.127017, vdsqV: 6.745967, vgV: 3, vsV: 4.127017, vdV: 10.872983 }
  ));

  test("EE06 divider d-MOSFET VGS>0", () => expectResult(
    FETPhysics.solveCase("dmosfet", "divider", { vdd: 15, rd: 0.5, rs: 0.2, idss: 8, vp: -4, r1: 400, r2: 100 }),
    { status: "SATURATION", idqMa: 11.266028, vgsqV: 0.746794, vdsqV: 7.11378, vgV: 3, vsV: 2.253206, vdV: 9.366986 }
  ));

  test("EE08 divider e-MOSFET", () => expectResult(
    FETPhysics.solveCase("emosfet", "divider", { vdd: 15, rd: 2, rs: 0.5, vt: 2, k: 0.5, r1: 200, r2: 100 }),
    { status: "SATURATION", idqMa: 2, vgsqV: 4, vdsqV: 10, vgV: 5, vsV: 1, vdV: 11 }
  ));

  test("JFET divider with VG>0 -> E-04 (review focus 2)", () => expectError(
    FETPhysics.solveCase("jfet", "divider", { vdd: 15, rd: 1, rs: 1, idss: 8, vp: -4, r1: 100, r2: 400 }),
    "E-04"
  ));

  // ---------- feedback ----------

  test("EE09 feedback e-MOSFET", () => expectResult(
    FETPhysics.solveCase("emosfet", "feedback", { vdd: 12, rd: 2, vt: 2, k: 1 }),
    { status: "SATURATION", idqMa: 4, vgsqV: 4, vdsqV: 4, vgV: 4, vsV: 0, vdV: 4 }
  ));

  test("feedback cutoff when VDD<=VT", () => expectResult(
    FETPhysics.solveCase("emosfet", "feedback", { vdd: 1, rd: 2, vt: 2, k: 1 }),
    { status: "CUTOFF", idqMa: 0, vgsqV: 1, vdsqV: 1, vgV: 1, vsV: 0, vdV: 1 }
  ));

  // ---------- cutoff ----------

  test("EE07 VG=1 cutoff", () => expectResult(
    FETPhysics.solveCase("emosfet", "fixed", { vdd: 15, rd: 2, vt: 2, k: 1, vg: 1 }),
    { status: "CUTOFF", idqMa: 0, vgsqV: 1, vdsqV: 15, vgV: 1, vsV: 0, vdV: 15 }
  ));

  test("d-MOSFET fixed VG=VP cutoff", () => expectResult(
    FETPhysics.solveCase("dmosfet", "fixed", { vdd: 15, rd: 0.5, idss: 8, vp: -4, vg: -4 }),
    { status: "CUTOFF", idqMa: 0, vgsqV: -4, vdsqV: 15, vgV: -4, vsV: 0, vdV: 15 }
  ));

  test("e-MOSFET divider low VG cutoff", () => expectResult(
    FETPhysics.solveCase("emosfet", "divider", { vdd: 15, rd: 2, rs: 0.5, vt: 2, k: 0.5, r1: 400, r2: 50 }),
    { status: "CUTOFF", idqMa: 0, vgsqV: 1.666666667, vdsqV: 15, vgV: 1.666666667, vsV: 0, vdV: 15 }
  ));

  // ---------- region / boundaries / errors ----------

  test("EE02 VDD=6 OHMIC + W-02", () => {
    const r = FETPhysics.solveCase("jfet", "self", { vdd: 6, rd: 2, rs: 1, idss: 8, vp: -4 });
    expectResult(r, { status: "OHMIC", idqMa: 2, vgsqV: -2, vdsqV: 0, vgV: 0, vsV: 2, vdV: 2 });
    assertTrue(r.warnings.length === 1 && r.warnings[0].startsWith("W-02"), "W-02");
  });

  test("EE02 VDD=3 -> E-05", () => expectError(
    FETPhysics.solveCase("jfet", "self", { vdd: 3, rd: 2, rs: 1, idss: 8, vp: -4 }), "E-05"
  ));

  test("E-05 precedes OHMIC when VDS clearly negative (review focus 3)", () => expectError(
    FETPhysics.solveCase("jfet", "self", { vdd: 6 - 1e-6, rd: 2, rs: 1, idss: 8, vp: -4 }), "E-05"
  ));

  test("saturation boundary with 1e-9 tolerance", () => {
    assertEqual(FETPhysics.solveCase("jfet", "self", { vdd: 8, rd: 2, rs: 1, idss: 8, vp: -4 }).status, "SATURATION");
    assertEqual(FETPhysics.solveCase("jfet", "self", { vdd: 8 - 1e-6, rd: 2, rs: 1, idss: 8, vp: -4 }).status, "OHMIC");
    assertEqual(FETPhysics.solveCase("jfet", "self", { vdd: 8 - 1e-12, rd: 2, rs: 1, idss: 8, vp: -4 }).status, "SATURATION");
  });

  test("JFET VGS>0 -> E-04", () => expectError(
    FETPhysics.solveCase("jfet", "fixed", { vdd: 15, rd: 2, idss: 8, vp: -4, vg: 1 }), "E-04"
  ));

  test("E-01 non-finite / missing numeric input", () => {
    expectError(FETPhysics.solveCase("jfet", "fixed", { vdd: NaN, rd: 2, idss: 8, vp: -4, vg: -2 }), "E-01");
    expectError(FETPhysics.solveCase("jfet", "fixed", { vdd: 15, rd: 2, idss: 8, vp: -4 }), "E-01");
  });

  test("E-02 ranges and unsupported pair", () => {
    const base = { vdd: 15, rd: 2, idss: 8, vp: -4, vg: -2 };
    for (const p of [{ ...base, vdd: 0 }, { ...base, idss: 0 }, { ...base, vp: 4 }, { ...base, rd: -1 }])
      expectError(FETPhysics.solveCase("jfet", "fixed", p), "E-02");
    expectError(FETPhysics.solveCase("jfet", "self", { ...base, rs: 0 }), "E-02");
    expectError(FETPhysics.solveCase("jfet", "self", { ...base, rs: -1 }), "E-02");
    expectError(FETPhysics.solveCase("emosfet", "fixed", { vdd: 15, rd: 2, vt: -1, k: 1, vg: 4 }), "E-02");
    expectError(FETPhysics.solveCase("emosfet", "fixed", { vdd: 15, rd: 2, vt: 2, k: 0, vg: 4 }), "E-02");
    expectError(FETPhysics.solveCase("emosfet", "feedback", { vdd: 12, rd: 0, vt: 2, k: 1 }), "E-02");
    expectError(FETPhysics.solveCase("jfet", "divider", { ...base, rs: 1, r1: 0, r2: 100 }), "E-02");
    expectError(FETPhysics.solveCase("jfet", "feedback", { ...base }), "E-02");
  });

  test("steps present and formatting", () => {
    const r = FETPhysics.solveCase("jfet", "self", { vdd: 15, rd: 2, rs: 1, idss: 8, vp: -4 });
    for (const k of ["biasLine", "deviceEq", "substitution", "check"])
      assertTrue(typeof r.steps[k] === "string" && r.steps[k].length > 0, k);
    assertEqual(FETPhysics.formatNum(-2, 3), "−2.000");
    assertEqual(FETPhysics.formatWithUnit(2, "mA"), "2.000 mA");
  });

  test("cases: 9 unique EE01–EE09 and supported pairs", () => {
    assertEqual(FETCases.CASES.length, 9);
    assertEqual(new Set(FETCases.CASES.map(c => c.id)).size, 9);
    for (const id of ["EE01","EE02","EE03","EE04","EE05","EE06","EE07","EE08","EE09"])
      assertTrue(!!FETCases.byId[id], id);
    assertTrue(!FETCases.isSupported("jfet", "feedback"), "jfet feedback");
    assertTrue(!FETCases.isSupported("dmosfet", "feedback"), "dmosfet feedback");
    assertTrue(!FETCases.isSupported("emosfet", "self"), "emosfet self");
    assertTrue(FETCases.isSupported("jfet", "self") && FETCases.isSupported("emosfet", "feedback"), "valid pairs");
  });

  test("cases: EE01–EE09 solve to expected values", () => {
    for (const c of FETCases.CASES) {
      const r = FETPhysics.solveCase(c.device, c.bias, c.params);
      expectResult(r, c.expected);
      assertEqual(r.warnings.length, 0, c.id + " warnings");
    }
  });

  test("EE03 physical root is 4.127 mA not 11.873 mA", () => {
    const r = FETPhysics.solveCase("jfet", "divider", FETCases.byId.EE03.params);
    assertTrue(r.idqMa < 8 && Math.abs(r.idqMa - 4.127017) < 1e-6, "physical root");
  });

  test("EE06 d-MOSFET allows VGS>0 and ID>IDSS", () => {
    const r = FETPhysics.solveCase("dmosfet", "divider", FETCases.byId.EE06.params);
    assertTrue(r.vgsqV > 0 && r.idqMa > 8, "d-MOSFET positive VGS");
  });

  test("EE09 physical root is 4 mA not 6.25 mA", () => {
    const r = FETPhysics.solveCase("emosfet", "feedback", FETCases.byId.EE09.params);
    assertClose(r.idqMa, 4, 1e-6);
    assertClose(r.vgsqV, 4, 1e-6);
    assertClose(r.vdsqV, 4, 1e-6);
  });

  test("schematic: all 9 cases render distinct device symbols and labels", () => {
    const symClass = { jfet: "sym-jfet", dmosfet: "sym-dmosfet", emosfet: "sym-emosfet" };
    for (const c of FETCases.CASES) {
      const r = FETPhysics.solveCase(c.device, c.bias, c.params);
      const svg = FETSchematic.render(c.device, c.bias, c.params, r);
      assertTrue(svg.includes("<svg") && svg.includes(`data-device="${c.device}"`) && svg.includes(`data-bias="${c.bias}"`), c.id);
      assertTrue(svg.includes(symClass[c.device]), c.id + " symbol");
      assertTrue(!svg.includes("undefined") && !svg.includes("NaN"), c.id + " no NaN/undefined");
      assertTrue(svg.includes("VDD") && svg.includes("GND") && svg.includes("RD"), c.id + " basics");
      if (c.bias === "fixed" || c.bias === "feedback") assertTrue(svg.includes("RG"), c.id + " RG");
      if (c.bias === "self" || c.bias === "divider") assertTrue(svg.includes("RS"), c.id + " RS");
      if (c.bias === "divider") assertTrue(svg.includes("R1") && svg.includes("R2"), c.id + " R1/R2");
    }
  });

  test("schematic: error/null result still renders without NaN", () => {
    const svg = FETSchematic.render("jfet", "fixed", { vdd: 15, rd: 2, idss: 8, vp: -4, vg: NaN }, null);
    assertTrue(svg.includes("<svg") && !svg.includes("NaN") && !svg.includes("undefined"), "safe labels");
  });

  test("plots: EE02 transfer + load line contain Q and axes", () => {
    const p = FETCases.byId.EE02.params;
    const r = FETPhysics.solveCase("jfet", "self", p);
    const a = FETPlots.renderTransfer("jfet", "self", p, r);
    const b = FETPlots.renderLoadLine("jfet", "self", p, r);
    for (const svg of [a, b]) {
      assertTrue(svg.includes("<svg") && svg.includes("Q") && !svg.includes("NaN") && !svg.includes("undefined"), "base svg");
    }
    assertTrue(a.includes("VGS (V)") && a.includes("ID (mA)") && a.includes("Shockley model"), "transfer labels");
    assertTrue(b.includes("VDS (V)") && b.includes("ID (mA)") && b.includes("VDS = "), "load line labels");
  });

  test("plots: OHMIC warning banner", () => {
    const p = { vdd: 6, rd: 2, rs: 1, idss: 8, vp: -4 };
    const r = FETPhysics.solveCase("jfet", "self", p);
    assertTrue(FETPlots.renderTransfer("jfet", "self", p, r).includes("model not applicable (OHMIC)"), "A banner");
    assertTrue(FETPlots.renderLoadLine("jfet", "self", p, r).includes("model not applicable (OHMIC)"), "B banner");
  });

  test("plots: cutoff marker and axis extension for negative VG", () => {
    const p = { vdd: 15, rd: 2, vt: 2, k: 1, vg: -1 };
    const r = FETPhysics.solveCase("emosfet", "fixed", p);
    const a = FETPlots.renderTransfer("emosfet", "fixed", p, r);
    assertTrue(a.includes("CUTOFF") && a.includes("Q") && !a.includes("NaN"), "cutoff");
    assertTrue(Number(a.match(/data-xmin="([^"]+)"/)[1]) <= -1, "axis extended");
  });

  test("plots: RD+RS=0 load line has no NaN (review focus 4)", () => {
    const p = { vdd: 15, rd: 0, idss: 8, vp: -4, vg: -2 };
    const r = FETPhysics.solveCase("jfet", "fixed", p);
    const b = FETPlots.renderLoadLine("jfet", "fixed", p, r);
    assertTrue(b.includes("<svg") && !b.includes("NaN") && !b.includes("undefined"), "vertical load line");
  });

  test("plots: error result returns empty strings", () => {
    const err = FETPhysics.solveCase("jfet", "fixed", { vdd: NaN, rd: 2, idss: 8, vp: -4, vg: -2 });
    assertEqual(FETPlots.renderTransfer("jfet", "fixed", {}, err), "");
    assertEqual(FETPlots.renderLoadLine("jfet", "fixed", {}, err), "");
  });

  function run() {
    const results = [];
    let passed = 0;
    let failed = 0;

    for (const t of tests) {
      try {
        t.fn();
        passed += 1;
        results.push({ name: t.name, ok: true });
      } catch (err) {
        failed += 1;
        results.push({ name: t.name, ok: false, error: err && err.message ? err.message : String(err) });
      }
    }

    window.__TEST_RESULTS__ = { passed, failed, total: tests.length, results };

    const summary = document.getElementById("summary");
    const list = document.getElementById("results");
    if (summary) {
      summary.textContent = passed + " passed, " + failed + " failed";
      summary.className = failed === 0 ? "pass" : "fail";
    }
    if (list) {
      list.innerHTML = "";
      for (const r of results) {
        const li = document.createElement("li");
        li.className = r.ok ? "ok" : "bad";
        li.textContent = (r.ok ? "PASS" : "FAIL") + " — " + r.name;
        if (!r.ok && r.error) {
          const span = document.createElement("span");
          span.className = "err";
          span.textContent = r.error;
          li.appendChild(span);
        }
        list.appendChild(li);
      }
    }
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
