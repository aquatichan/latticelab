/* Derived views of the screen. Every number a page shows comes through here or model.js. */
(function (global) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var L = isNode ? require("./model.js") : global.LatticeLab;

  var SCREEN_KPA = L.DEFAULTS.pressureKPa;
  // Same axes as screenGrid() in model.js; app.test.js checks they agree.
  var AXES = { alpha: [45, 55, 60, 65, 75, 85, 90], tl: [0.08, 0.11, 0.14, 0.17, 0.20], hl: [1.0, 1.5, 2.0] };

  function pick(r) {
    return { alphaDeg: r.alphaDeg, tOverL: r.tOverL, hOverL: r.hOverL, material: r.material };
  }
  function key(d) {
    return [d.material, +d.alphaDeg, (+d.tOverL).toFixed(3), (+d.hOverL).toFixed(3)].join("|");
  }
  function reasonCode(flag) {
    if (flag.indexOf("> 30%") >= 0) return "bottoming";
    if (flag.indexOf("< 2%") >= 0) return "stiff";
    if (flag.indexOf("density") >= 0) return "dense";
    if (flag.indexOf("|nu|") >= 0) return "nu";
    return "excluded";
  }
  var REASONS = {
    bottoming: "Too soft: squashes over 30%",
    stiff: "Too stiff: squashes under 2%",
    dense: "Too heavy: over 35% solid",
    nu: "Formula not trustworthy: side-stretch beyond ±3",
    excluded: "Walls would collide"
  };

  function geometryExcluded(d) {
    if (d.alphaDeg === 90) return false;
    try { L.gibsonAshby(L.alphaToTheta(d.alphaDeg), d.hOverL, d.tOverL); return false; }
    catch (e) { return true; }
  }

  var cache = null;
  function screen() {
    if (cache) return cache;
    var facts = L.facts();
    var grid = L.screenGrid();
    var feasible = facts.feasiblePoints;
    var excluded = [];
    Object.keys(L.MATERIALS).forEach(function (m) {
      AXES.alpha.forEach(function (a) {
        AXES.tl.forEach(function (t) {
          AXES.hl.forEach(function (h) {
            var d = { alphaDeg: a, tOverL: t, hOverL: h, material: m };
            if (geometryExcluded(d)) excluded.push(d);
          });
        });
      });
    });
    var infeasible = grid.filter(function (r) { return !r.feasible; });
    var reasonCounts = { bottoming: 0, stiff: 0, dense: 0, nu: 0 };
    infeasible.forEach(function (r) {
      r.flags.forEach(function (f) { reasonCounts[reasonCode(f)]++; });
    });
    var stability = {};
    L.frontierStability(feasible.map(pick), 300, 7).forEach(function (s) {
      stability[key(s.design)] = s.frontierFrequency;
    });
    var inGrid = {};
    grid.forEach(function (r) { inGrid[key(r)] = r; });
    cache = {
      facts: facts, grid: grid, feasible: feasible, infeasible: infeasible,
      excluded: excluded, reasonCounts: reasonCounts, frontier: facts.frontier,
      stability: stability, inGrid: inGrid
    };
    return cache;
  }

  /*
   * status: "pareto" | "feasible" | "infeasible" | "excluded" | "unscreened".
   * "pareto" only at the screen load. Stability figures always refer to the
   * 200 kPa screen.
   */
  function describe(design, pressureKPa) {
    var s = screen(), k = key(design);
    var state = L.stateAt(design, pressureKPa);
    var index = -1;
    s.frontier.forEach(function (d, i) { if (key(d.design) === k) index = i; });
    var status;
    if (geometryExcluded(design)) status = "excluded";
    else if (design.alphaDeg > 90) status = "unscreened";
    else if (state.reasons.length) status = "infeasible";
    else status = index >= 0 && pressureKPa === SCREEN_KPA ? "pareto" : "feasible";
    return {
      status: status, state: state, inGrid: k in s.inGrid, paretoIndex: index,
      stabilityAmong8: index >= 0 ? s.frontier[index].stabilityAmongFrontier : null,
      stabilityAmongFeasible: k in s.stability ? s.stability[k] : null
    };
  }

  // 400 seeded draws, or null where the model has no business answering.
  function monteCarlo(design, pressureKPa, seed) {
    if (design.alphaDeg > 90 || geometryExcluded(design)) return null;
    var r = L.uncertainty(design, 400, seed, { keepSamples: true, pressureKPa: pressureKPa });
    return r.evaluated ? r : null;
  }

  // Which flat colour a design gets: the sign and size of nu12, and nothing else.
  // Stone means the formula has no believable answer.
  function band(state) {
    if (state.nu12 === null || Math.abs(state.nu12) > 3 + 1e-9) return "abstain";
    if (state.nu12 > 0) return "con";
    return state.nu12 < -1.5 ? "auxdeep" : "aux";
  }

  var api = {
    SCREEN_KPA: SCREEN_KPA, AXES: AXES, REASONS: REASONS, key: key, pick: pick,
    reasonCode: reasonCode, geometryExcluded: geometryExcluded,
    screen: screen, describe: describe, monteCarlo: monteCarlo, band: band
  };
  if (isNode) module.exports = api;
  else (global.LL = global.LL || {}).data = api;
})(typeof window !== "undefined" ? window : globalThis);
