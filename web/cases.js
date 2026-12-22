"use strict";

(function () {
  const CASES = [
    {
      id: "EE01",
      device: "jfet",
      bias: "fixed",
      title: "JFET · Fixed Bias",
      params: { vdd: 15, rd: 2, idss: 8, vp: -4, vg: -2 },
      expected: { idqMa: 2, vgsqV: -2, vdsqV: 11, vgV: -2, vsV: 0, vdV: 11, status: "SATURATION" },
    },
    {
      id: "EE02",
      device: "jfet",
      bias: "self",
      title: "JFET · Self-Bias",
      params: { vdd: 15, rd: 2, rs: 1, idss: 8, vp: -4 },
      expected: { idqMa: 2, vgsqV: -2, vdsqV: 9, vgV: 0, vsV: 2, vdV: 11, status: "SATURATION" },
    },
    {
      id: "EE03",
      device: "jfet",
      bias: "divider",
      title: "JFET · Voltage-Divider Bias",
      params: { vdd: 15, rd: 1, rs: 1, idss: 8, vp: -4, r1: 400, r2: 100 },
      expected: {
        idqMa: 4.127017, vgsqV: -1.127017, vdsqV: 6.745967,
        vgV: 3, vsV: 4.127017, vdV: 10.872983, status: "SATURATION",
      },
    },
    {
      id: "EE04",
      device: "dmosfet",
      bias: "fixed",
      title: "d-MOSFET · Fixed Bias",
      params: { vdd: 15, rd: 0.5, idss: 8, vp: -4, vg: 1 },
      expected: { idqMa: 12.5, vgsqV: 1, vdsqV: 8.75, vgV: 1, vsV: 0, vdV: 8.75, status: "SATURATION" },
    },
    {
      id: "EE05",
      device: "dmosfet",
      bias: "self",
      title: "d-MOSFET · Self-Bias",
      params: { vdd: 12, rd: 1.5, rs: 1, idss: 8, vp: -4 },
      expected: { idqMa: 2, vgsqV: -2, vdsqV: 7, vgV: 0, vsV: 2, vdV: 9, status: "SATURATION" },
    },
    {
      id: "EE06",
      device: "dmosfet",
      bias: "divider",
      title: "d-MOSFET · Voltage-Divider Bias",
      params: { vdd: 15, rd: 0.5, rs: 0.2, idss: 8, vp: -4, r1: 400, r2: 100 },
      expected: {
        idqMa: 11.266028, vgsqV: 0.746794, vdsqV: 7.113780,
        vgV: 3, vsV: 2.253206, vdV: 9.366986, status: "SATURATION",
      },
    },
    {
      id: "EE07",
      device: "emosfet",
      bias: "fixed",
      title: "e-MOSFET · Fixed Bias",
      params: { vdd: 15, rd: 2, vt: 2, k: 1, vg: 4 },
      expected: { idqMa: 4, vgsqV: 4, vdsqV: 7, vgV: 4, vsV: 0, vdV: 7, status: "SATURATION" },
    },
    {
      id: "EE08",
      device: "emosfet",
      bias: "divider",
      title: "e-MOSFET · Voltage-Divider Bias",
      params: { vdd: 15, rd: 2, rs: 0.5, vt: 2, k: 0.5, r1: 200, r2: 100 },
      expected: { idqMa: 2, vgsqV: 4, vdsqV: 10, vgV: 5, vsV: 1, vdV: 11, status: "SATURATION" },
    },
    {
      id: "EE09",
      device: "emosfet",
      bias: "feedback",
      title: "e-MOSFET · Drain-to-Gate Feedback Bias",
      params: { vdd: 12, rd: 2, vt: 2, k: 1 },
      expected: { idqMa: 4, vgsqV: 4, vdsqV: 4, vgV: 4, vsV: 0, vdV: 4, status: "SATURATION" },
    },
  ];

  const byId = {};
  const byPair = {};
  for (const c of CASES) {
    byId[c.id] = c;
    byPair[c.device + ":" + c.bias] = c;
  }

  window.FETCases = {
    CASES: CASES,
    byId: byId,
    byPair: byPair,
    isSupported: function (device, bias) {
      return !!byPair[device + ":" + bias];
    },
  };
})();
