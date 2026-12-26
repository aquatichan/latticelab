/* The design card: the artifact a user takes away. Also the single home of citations and limits. */
(function (global) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var L = isNode ? require("./model.js") : global.LatticeLab;
  var data = isNode ? require("./data.js") : global.LL.data;

  var LABEL = "Simulation proxies — no fabricated part, no clinical claim.";
  var ANCHOR = "LatticeLab screens 300 auxetic and control insole lattices and keeps only the 8 on " +
    "the Pareto frontier — simulation proxies, no fabricated part, no clinical claim.";

  // The six verified references. Nothing else is cited anywhere.
  var CITATIONS = [
    { text: "Gibson, L.J., Ashby, M.F., Schajer, G.S., Robertson, C.I. (1982). “The mechanics of two-dimensional cellular materials.” Proceedings of the Royal Society of London A 382(1782), 25–42.",
      doi: "10.1098/rspa.1982.0087", use: "Origin of the honeycomb relations used here." },
    { text: "Gibson, L.J., Ashby, M.F. (1997). Cellular Solids: Structure and Properties, 2nd ed., Cambridge University Press. ISBN 978-0-521-49911-8.",
      doi: null, use: "The re-entrant honeycomb treatment, as implemented." },
    { text: "Lakes, R. (1987). “Foam structures with a negative Poisson’s ratio.” Science 235(4792), 1038–1040.",
      doi: "10.1126/science.235.4792.1038", use: "A designed re-entrant foam: wider when stretched, narrower when compressed." },
    { text: "Masters, I.G., Evans, K.E. (1996). “Models for the elastic deformation of honeycombs.” Composite Structures 35(4), 403–422.",
      doi: "10.1016/S0263-8223(96)00054-2", use: "Honeycombs also stretch and hinge. The limit of our bending-only model." },
    { text: "Zhang, J., Lu, S., Yang, Y., Liu, Y., Guo, Y., Wang, H. (2024). “Efficacy of auxetic lattice structured shoe sole in advancing footwear comfort — From the perspective of plantar pressure and contact area.” Frontiers in Public Health 12:1412518. PMCID: PMC11220122.",
      doi: "10.3389/fpubh.2024.1412518", use: "Design-space motivation only: 60°, 75°, 90° and a PU control. Their lattice is 3D; this screen is 2D." },
    { text: "Zhang, J., Lu, S., Lin, Y., Wang, Y., Yi, X., Fang, W. (2024). “Pressure-reducing design of 3D-printed diabetic shoe midsole utilizing auxetic lattice structure.” Applied Sciences 14(12), 5291.",
      doi: "10.3390/app14125291", use: "Finite-element comparison of 60°, 75° and 90° TPU midsoles. It ranks 60° first; our screen does not." },
    { text: "Ning, K., Kwan, M.-Y., Yick, K.-L. (2026). “Design, mechanical evaluation, and wear trial of 3D printed insole for plantar off-loading in older adults with diabetes.” Gait & Posture 125, 110102. PMID: 41570422.",
      doi: "10.1016/j.gaitpost.2026.110102", use: "Measured insole results, shown for context, never validation." }
  ];

  var LIMITS = [
    "No part was printed and nothing was tested on a person.",
    "Animations hinge rigid ribs to illustrate shape change; ν and the proxies come from the small-strain formulas, not from the drawing.",
    "2D analytic rib-bending model, small strain. Real cells also stretch and hinge (Masters and Evans 1996), which changes magnitudes, especially at higher relative density.",
    "No finite-element analysis, rate dependence, fatigue, print defects or foot geometry.",
    "The published soles cited are 3D orthogonal lattices. This 2D screen is a screening floor, not a sole simulation.",
    "Materials, load, sole size and proxy coefficients are illustrative. Absolute proxy values move with them.",
    "Strain uses a foam-scaling stiffness, E = Es·ρ², not the honeycomb (t/l)³ relation.",
    "The angle ranking is untested. 75° fills 7 of the 8 places, yet both Zhang 2024 studies found their 60° sole did best (comfort ratings; simulated peak pressure). Our model disagrees and we have not reconciled it."
  ];

  var MC_RANGES = [
    "Plastic stiffness (Es) ±30%", "Wall thickness (t/l) ±10%", "Flat-wall length (h/l) ±5%",
    "Corner angle (α) ±3° (never past 90°)", "Energy lost per squeeze (hysteresis) ±20%",
    "How much side-stretch spreads load (β) 0.3 to 0.7", "Every value equally likely; all ranges assumed"
  ];

  function materialName(k) { return L.MATERIALS[k].label.replace(" (illustrative)", "").replace(" control", ""); }
  // Plain words for a design; the codes stay as secondary text.
  function plainName(d) {
    var mat = { tpuSoft: "Soft TPU", tpuFirm: "Stiff TPU", puFoam: "PU rubber" }[d.material];
    var wall = d.tOverL < 0.1 ? "very thin" : d.tOverL < 0.12 ? "thin" : d.tOverL < 0.15 ? "medium" : "thick";
    var cell = d.hOverL >= 1.75 ? "wide cells" : d.hOverL >= 1.25 ? "mid-width cells" : "narrow cells";
    return mat + ", " + wall + " walls, " + cell;
  }
  function num(x, d) { return Number(x.toFixed(d)); }
  function triple(t) { return { p10: num(t.p10, 4), median: num(t.median, 4), p90: num(t.p90, 4) }; }

  function build(design, pressureKPa, seed) {
    var info = data.describe(design, pressureKPa), s = info.state;
    var scored = info.status !== "excluded" && info.status !== "unscreened";
    var mat = L.MATERIALS[design.material];
    var p = s.proxies;
    var mc = data.monteCarlo(design, pressureKPa, seed);
    return {
      product: "LatticeLab design card",
      label: LABEL,
      design: {
        material: materialName(design.material),
        alphaDeg: design.alphaDeg, thetaDeg: L.alphaToTheta(design.alphaDeg),
        tOverL: design.tOverL, hOverL: design.hOverL,
        materialValuesIllustrative: { solidModulusMPa: mat.Es_MPa, hysteresis: mat.hyst, densityKgM3: mat.density }
      },
      appliedPressureKPa: pressureKPa,
      screenStatus: info.status,
      flags: s.reasons.slice(),
      outputs: scored && p ? {
        nu12: num(p.nu12, 4), relativeDensity: num(p.rhoRel, 4), strain: num(p.strain, 4),
        peakPressureProxyKPa: num(p.peakPressureKPa, 4), energyReturnProxyPct: num(p.energyReturnPct, 4),
        contactGainProxyPct: num(p.contactGainPct, 4), massPerSoleLayerG: num(p.massG, 4)
      } : null,
      geometryOnly: info.status === "unscreened" && s.nu12 !== null ? {
        nu12: num(s.nu12, 3), relativeDensity: num(s.rhoRel, 3), strain: num(s.strain, 3)
      } : null,
      monteCarlo: mc ? {
        draws: mc.n, seed: seed, evaluated: mc.evaluated, feasibleFraction: num(mc.feasibleFraction, 4),
        peakPressureProxyKPa: triple(mc.peakPressureKPa),
        energyReturnProxyPct: triple(mc.energyReturnPct),
        ranges: MC_RANGES.slice()
      } : null,
      frontierStability: info.stabilityAmongFeasible === null ? null : {
        runs: 300, seed: 7, screenPressureKPa: data.SCREEN_KPA,
        amongThe8: info.stabilityAmong8 === null ? null : num(info.stabilityAmong8, 3),
        amongAllFeasible: num(info.stabilityAmongFeasible, 3)
      },
      limits: LIMITS.slice(),
      citations: CITATIONS.map(function (c) { return { text: c.text, doi: c.doi, use: c.use }; })
    };
  }

  function toJSON(card) { return JSON.stringify(card, null, 2) + "\n"; }

  function csvRow(cells) {
    return cells.map(function (c) {
      var s = c === null || c === undefined ? "" : String(c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(",");
  }

  function toCSV(card) {
    var rows = [["field", "value"], ["label", card.label]];
    function walk(prefix, v) {
      if (v === null) rows.push([prefix, ""]);
      else if (Array.isArray(v)) v.forEach(function (x, i) { walk(prefix + "." + (i + 1), x); });
      else if (typeof v === "object") Object.keys(v).forEach(function (k) { walk(prefix + "." + k, v[k]); });
      else rows.push([prefix, v]);
    }
    Object.keys(card).forEach(function (k) { if (k !== "label") walk(k, card[k]); });
    return rows.map(csvRow).join("\n") + "\n";
  }

  // The 8, most stable first: the order to print coupons in.
  function queue() {
    return data.screen().frontier.map(function (d) {
      return {
        material: materialName(d.design.material), alphaDeg: d.design.alphaDeg,
        tOverL: d.design.tOverL, hOverL: d.design.hOverL, design: d.design,
        peakPressureProxyKPa: num(d.result.peakPressureKPa, 1),
        energyReturnProxyPct: num(d.result.energyReturnPct, 1),
        stabilityAmong8: d.stabilityAmongFrontier, stabilityAmongFeasible: d.stabilityAmongFeasible,
        insideLimitsFraction: d.mc.feasibleFraction
      };
    }).sort(function (a, b) {
      return b.stabilityAmong8 - a.stabilityAmong8 || a.peakPressureProxyKPa - b.peakPressureProxyKPa;
    });
  }

  function queueCSV() {
    var rows = [[LABEL], ["print_order", "material", "alpha_deg", "t_over_l", "h_over_l",
      "peak_pressure_proxy_kPa", "energy_return_proxy_pct", "stays_on_frontier_among_8",
      "stays_on_frontier_among_124", "draws_inside_limits"]];
    queue().forEach(function (r, i) {
      rows.push([i + 1, r.material, r.alphaDeg, r.tOverL, r.hOverL, r.peakPressureProxyKPa,
        r.energyReturnProxyPct, r.stabilityAmong8.toFixed(3), r.stabilityAmongFeasible.toFixed(3),
        r.insideLimitsFraction.toFixed(3)]);
    });
    return rows.map(csvRow).join("\n") + "\n";
  }

  var api = {
    LABEL: LABEL, ANCHOR: ANCHOR, CITATIONS: CITATIONS, LIMITS: LIMITS, MC_RANGES: MC_RANGES,
    materialName: materialName, plainName: plainName, build: build, toJSON: toJSON, toCSV: toCSV, csvRow: csvRow,
    queue: queue, queueCSV: queueCSV
  };
  if (isNode) module.exports = api;
  else (global.LL = global.LL || {}).card = api;
})(typeof window !== "undefined" ? window : globalThis);
