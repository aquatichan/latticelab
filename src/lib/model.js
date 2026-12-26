/*
 * LatticeLab screening model — Future Materials Innovation Challenge (GIL)
 *
 * Analytic Gibson–Ashby re-entrant honeycomb model + documented proxies.
 * No fabrication or clinical claim: every output is a model proxy.
 *
 * Literature relations and benchmark:
 *   - Gibson, L.J., Ashby, M.F., Schajer, G.S., Robertson, C.I. (1982).
 *     Proc. R. Soc. Lond. A 382(1782), 25-42. doi:10.1098/rspa.1982.0087
 *   - Gibson, L.J., Ashby, M.F. (1997). Cellular Solids, 2nd ed.,
 *     Cambridge University Press. ISBN 978-0-521-49911-8
 *     Re-entrant relations: nu12 = cos^2(theta) / ((h/l + sin(theta)) * sin(theta)),
 *     negative for theta < 0; in-plane modulus scales as (t/l)^3.
 *   - Zhang, J. et al. (2024). Front. Public Health 12:1412518.
 *     doi:10.3389/fpubh.2024.1412518 (3D re-entrant TPU soles at 60/75/90 deg
 *     and a PU control). Used for design-space motivation only.
 *   - Ning, K., Kwan, M.-Y., Yick, K.-L. (2026). Gait & Posture 125, 110102.
 *     doi:10.1016/j.gaitpost.2026.110102 PMID 41570422 (23 older adults with
 *     diabetes. Body of the paper: forefoot mean peak pressure -30.7% and
 *     midfoot contact +19.7% vs NO insole; the commercial insole gave -24.6%
 *     on the same basis. The abstract words it as vs the commercial insole;
 *     the methods, results and figure 4 do not.) Context only, never validation.
 *   - Zhang, J. et al. (2024). Appl. Sci. 14(12), 5291. doi:10.3390/app14125291
 *     (finite-element simulation of TPU midsoles at 60/75/90 deg).
 *
 * Everything else (material moduli, hysteresis, applied pressure,
 * foam-scaling exponent, spreading coefficient, sole volume) is an
 * ILLUSTRATIVE parameter, labeled as such in the UI and README.
 * Angle convention (our mapping, labeled): cell angle alpha = 90 deg
 * is the conventional (non-auxetic) control; theta = alpha - 90 deg,
 * so alpha < 90 deg is re-entrant/auxetic (theta < 0).
 */
(function (global) {
  "use strict";

  // Illustrative material parameters — NOT literature values.
  // Es: solid modulus (MPa). hyst: hysteresis loss fraction per cycle.
  // density: solid density (kg/m^3).
  var MATERIALS = {
    tpuSoft: { label: "TPU soft (illustrative)", Es_MPa: 18, hyst: 0.28, density: 1200 },
    tpuFirm: { label: "TPU firm (illustrative)", Es_MPa: 45, hyst: 0.22, density: 1200 },
    puFoam:  { label: "PU elastomer control (illustrative)", Es_MPa: 25, hyst: 0.42, density: 1100 }
  };

  var BENCHMARK = {
    // From Ning et al. 2026, results section: forefoot and midfoot, vs no insole.
    peakPressureReductionPct: 30.7,
    midfootContactAreaGainPct: 19.7,
    source: "Ning, K., Kwan, M.-Y., Yick, K.-L. (2026). Gait & Posture 125, 110102. " +
      "https://doi.org/10.1016/j.gaitpost.2026.110102",
    caveat: "Different population (older adults with diabetes), different " +
      "comparator (no insole), measured outcome. Shown for context only, " +
      "never as validation."
  };

  function alphaToTheta(alphaDeg) { return alphaDeg - 90; }

  /*
   * Gibson–Ashby in-plane relations for a re-entrant honeycomb.
   * theta: rib angle (deg, negative = re-entrant), h/l: vertical-to-
   * inclined rib length ratio, t/l: rib thickness-to-length ratio.
   * Returns dimensionless nu12, nu21, E1/Es, E2/Es and relative density.
   * Throws near the mechanism singularity (h/l + sin(theta) ~ 0) and
   * at theta = 0 (E1 relation singular; handled as control elsewhere).
   */
  function gibsonAshby(thetaDeg, hOverL, tOverL) {
    if (!(hOverL > 0) || !(tOverL > 0)) throw new RangeError("h/l and t/l must be positive");
    var th = thetaDeg * Math.PI / 180;
    var s = Math.sin(th), c = Math.cos(th);
    var denom = hOverL + s;
    if (Math.abs(s) < 1e-9) throw new RangeError("theta=0: E1 relation singular (conventional control)");
    if (denom < 0.35) throw new RangeError("near mechanism singularity: h/l + sin(theta) = " + denom.toFixed(3) + " < 0.35, analytic model not credible");
    var t3 = Math.pow(tOverL, 3);
    return {
      nu12: (c * c) / (denom * s),
      nu21: (denom * s) / (c * c),
      E1rel: t3 * c / (denom * s * s),
      E2rel: t3 * denom / Math.pow(c, 3),
      rhoRel: (tOverL * (hOverL + 2)) / (2 * c * denom)
    };
  }

  var DEFAULTS = {
    pressureKPa: 200,      // illustrative peak plantar pressure scale
    soleAreaCm2: 130,      // illustrative single-sole footprint
    soleThicknessCm: 1.0,  // illustrative lattice layer thickness
    foamExponent: 2,       // illustrative E_eff = Es * rhoRel^exponent
    spreadingBeta: 0.5,    // illustrative densification spreading coefficient
    nuCap: 2.0             // cap |nu| in proxy; analytic nu can blow up near singularity
  };

  function strainAt(pressureKPa, Eeff_MPa) {
    return (pressureKPa / 1000) / Eeff_MPa; // MPa / MPa
  }

  // The screening limits. An empty list means the design is feasible.
  function constraintFlags(strain, rhoRel, nu12) {
    var flags = [];
    if (strain > 0.30) flags.push("bottoming-out risk: strain > 30%");
    if (strain < 0.02) flags.push("very stiff: strain < 2%");
    if (rhoRel > 0.35) flags.push("high material use: relative density > 0.35");
    if (Math.abs(nu12) > 3 + 1e-9) flags.push("analytic |nu| > 3: small-strain model not credible here");
    return flags;
  }

  /*
   * Evaluate one design. opts may override material parameters for
   * uncertainty sampling (Es_MPa, hyst) and DEFAULTS.
   */
  function evaluate(design, opts) {
    opts = opts || {};
    var mat = MATERIALS[design.material];
    if (!mat) throw new RangeError("unknown material: " + design.material);
    if (!(design.alphaDeg > 0 && design.alphaDeg <= 90)) {
      throw new RangeError("alpha must be in (0, 90] deg: 90 is the conventional control, <90 is re-entrant");
    }
    if (!(design.hOverL > 0) || !(design.tOverL > 0)) throw new RangeError("h/l and t/l must be positive");
    var pressureKPa = opts.pressureKPa != null ? opts.pressureKPa : DEFAULTS.pressureKPa;
    var Es = opts.Es_MPa != null ? opts.Es_MPa : mat.Es_MPa;
    var hyst = opts.hyst != null ? opts.hyst : mat.hyst;
    var theta = alphaToTheta(design.alphaDeg);

    var ga;
    if (theta === 0) {
      // Conventional control: nu and rho from the theta->0 geometry,
      // nu set to an illustrative +0.30 (analytic E1/nu12 singular here).
      var denom0 = design.hOverL;
      ga = {
        nu12: 0.30, nu21: 0.30,
        E1rel: null,
        E2rel: Math.pow(design.tOverL, 3) * denom0,
        rhoRel: (design.tOverL * (design.hOverL + 2)) / (2 * denom0)
      };
    } else {
      ga = gibsonAshby(theta, design.hOverL, design.tOverL);
    }

    // Effective compressive modulus proxy (foam-like scaling, illustrative).
    var Eeff_MPa = Es * Math.pow(ga.rhoRel, DEFAULTS.foamExponent);
    var strain = strainAt(pressureKPa, Eeff_MPa);

    // Peak-pressure proxy: auxetic densification under the loaded zone
    // spreads load (spreading > 1); conventional material concentrates
    // slightly. Coefficient and nu cap are illustrative.
    var strainCapped = Math.min(strain, 0.30);
    var beta = opts.spreadingBeta != null ? opts.spreadingBeta : DEFAULTS.spreadingBeta;
    var spreading;
    if (ga.nu12 < 0) {
      spreading = 1 + beta * Math.min(Math.abs(ga.nu12), DEFAULTS.nuCap) * strainCapped;
    } else {
      // Cap |nu| here too: uncapped, nu -> +infinity as alpha -> 90 from
      // above the control branch would drive spreading (and peak pressure)
      // negative. The proxy must stay positive and bounded.
      spreading = 1 - 0.3 * Math.min(ga.nu12, DEFAULTS.nuCap) * strainCapped;
    }
    var peakPressureKPa = pressureKPa / spreading;

    // Energy-return proxy: 1 - hysteresis, penalized past 15% strain
    // (densification losses). Illustrative.
    var strainPenalty = 0.5 * Math.max(0, strain - 0.15);
    var energyReturnPct = 100 * Math.max(0, Math.min(1, (1 - hyst) * (1 - strainPenalty)));

    var volumeCm3 = DEFAULTS.soleAreaCm2 * DEFAULTS.soleThicknessCm;
    var massG = ga.rhoRel * volumeCm3 * (mat.density / 1000); // cm3 * g/cm3

    var flags = constraintFlags(strain, ga.rhoRel, ga.nu12);

    return {
      alphaDeg: design.alphaDeg, thetaDeg: theta,
      tOverL: design.tOverL, hOverL: design.hOverL, material: design.material,
      nu12: ga.nu12, nu21: ga.nu21, E1rel: ga.E1rel, E2rel: ga.E2rel,
      rhoRel: ga.rhoRel, Eeff_MPa: Eeff_MPa, strain: strain,
      spreading: spreading, contactGainPct: 100 * (spreading - 1),
      peakPressureKPa: peakPressureKPa,
      peakReductionVsAppliedPct: 100 * (1 - peakPressureKPa / pressureKPa),
      energyReturnPct: energyReturnPct, massG: massG,
      feasible: flags.length === 0,
      flags: flags
    };
  }

  function screenGrid(opts) {
    var alphas = [45, 55, 60, 65, 75, 85, 90];
    var tls = [0.08, 0.11, 0.14, 0.17, 0.20];
    var hls = [1.0, 1.5, 2.0];
    var out = [];
    Object.keys(MATERIALS).forEach(function (m) {
      alphas.forEach(function (a) {
        tls.forEach(function (t) {
          hls.forEach(function (h) {
            try {
              out.push(evaluate({ alphaDeg: a, tOverL: t, hOverL: h, material: m }, opts));
            } catch (e) { /* near-singularity combos excluded, by design */ }
          });
        });
      });
    });
    return out;
  }

  // Pareto frontier: minimize peakPressureKPa, maximize energyReturnPct.
  function paretoFrontier(points) {
    return points.filter(function (p) {
      return !points.some(function (q) {
        return q !== p &&
          q.peakPressureKPa <= p.peakPressureKPa &&
          q.energyReturnPct >= p.energyReturnPct &&
          (q.peakPressureKPa < p.peakPressureKPa || q.energyReturnPct > p.energyReturnPct);
      });
    }).sort(function (a, b) { return a.peakPressureKPa - b.peakPressureKPa; });
  }

  // Deterministic RNG so uncertainty results are reproducible.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function percentile(sorted, q) {
    if (!sorted.length) return null;
    var i = Math.min(sorted.length - 1, Math.max(0, Math.floor(q * sorted.length)));
    return sorted[i];
  }

  function perturb(design, rng, baseOpts) {
    var mat = MATERIALS[design.material];
    var u = function (lo, hi) { return lo + rng() * (hi - lo); };
    return {
      design: {
        // Clamp at the 90 deg control boundary: alpha > 90 is outside the
        // design space (evaluate throws), so uncertainty at the control is
        // one-sided by construction.
        alphaDeg: Math.min(90, design.alphaDeg + u(-3, 3)),
        tOverL: design.tOverL * u(0.90, 1.10),
        hOverL: design.hOverL * u(0.95, 1.05),
        material: design.material
      },
      opts: {
        Es_MPa: mat.Es_MPa * u(0.70, 1.30), hyst: mat.hyst * u(0.80, 1.20),
        spreadingBeta: u(0.30, 0.70),
        pressureKPa: baseOpts && baseOpts.pressureKPa != null ? baseOpts.pressureKPa : undefined
      }
    };
  }

  /*
   * Monte Carlo uncertainty for one design: Es ±30%, t/l ±10%,
   * h/l ±5%, alpha ±3 deg, hysteresis ±20% (all uniform, illustrative
   * ranges). Returns median and 10–90% interval for the two objectives.
   */
  function uncertainty(design, n, seed, opts) {
    n = n || 400; seed = seed == null ? 42 : seed;
    var rng = mulberry32(seed);
    var peaks = [], energies = [], samples = [], feasible = 0, ok = 0;
    for (var i = 0; i < n; i++) {
      var p = perturb(design, rng, opts);
      try {
        var r = evaluate(p.design, p.opts);
        peaks.push(r.peakPressureKPa); energies.push(r.energyReturnPct);
        samples.push([r.peakPressureKPa, r.energyReturnPct, r.feasible]);
        if (r.feasible) feasible++;
        ok++;
      } catch (e) { /* perturbed into singularity guard: counted below */ }
    }
    peaks.sort(function (a, b) { return a - b; });
    energies.sort(function (a, b) { return a - b; });
    var out = {
      n: n, evaluated: ok, feasibleFraction: ok ? feasible / ok : 0,
      peakPressureKPa: { p10: percentile(peaks, 0.10), median: percentile(peaks, 0.50), p90: percentile(peaks, 0.90) },
      energyReturnPct: { p10: percentile(energies, 0.10), median: percentile(energies, 0.50), p90: percentile(energies, 0.90) }
    };
    if (opts && opts.keepSamples) out.samples = samples;
    return out;
  }

  /*
   * Ranking stability: perturb every candidate simultaneously, recompute
   * the Pareto set among them, report how often each stays on it.
   */
  function frontierStability(candidates, n, seed, opts) {
    n = n || 300; seed = seed == null ? 7 : seed;
    var rng = mulberry32(seed);
    var counts = candidates.map(function () { return 0; });
    var runs = 0;
    for (var i = 0; i < n; i++) {
      var pts = [];
      var valid = true;
      for (var j = 0; j < candidates.length; j++) {
        var p = perturb(candidates[j], rng, opts);
        try {
          var r = evaluate(p.design, p.opts);
          r._idx = j; pts.push(r);
        } catch (e) { valid = false; break; }
      }
      if (!valid) continue;
      runs++;
      paretoFrontier(pts).forEach(function (r) { counts[r._idx]++; });
    }
    return candidates.map(function (c, j) {
      return { design: c, frontierFrequency: runs ? counts[j] / runs : 0, runs: runs };
    });
  }

  /*
   * Cross-study magnitude check against the one numeric literature
   * benchmark in the pack. NOT validation — see BENCHMARK.caveat.
   */
  function benchmarkCheck() {
    var grid = screenGrid().filter(function (r) { return r.feasible && r.nu12 < 0; });
    var best = grid.reduce(function (a, b) {
      return b.peakPressureKPa < a.peakPressureKPa ? b : a;
    });
    var control = evaluate({ alphaDeg: 90, tOverL: 0.17, hOverL: 1.5, material: "puFoam" });
    var reductionPct = 100 * (1 - best.peakPressureKPa / control.peakPressureKPa);
    return {
      best: best, control: control,
      modelReductionPct: reductionPct,
      literatureReductionPct: BENCHMARK.peakPressureReductionPct,
      literatureContactGainPct: BENCHMARK.midfootContactAreaGainPct,
      modelContactGainPct: best.contactGainPct,
      sameOrderOfMagnitude: reductionPct > 5 && reductionPct < 60,
      caveat: BENCHMARK.caveat, source: BENCHMARK.source
    };
  }

  // ---- State, kinematics and audit functions that drive the UI ----

  /*
   * Everything the interface needs for one design at one load.
   * regime: "auxetic" (nu<0), "conventional" (nu>0) or "abstain" (any
   * screening limit, or geometry the analytic model excludes).
   * Above 90 deg only geometry, nu and strain are reported: the screen never
   * scored those angles, so proxies is null.
   */
  function stateAt(design, pressureKPa) {
    var theta = alphaToTheta(design.alphaDeg);
    var s = {
      thetaDeg: theta, nu12: null, strain: null, rhoRel: null,
      proxies: null, reasons: [], regime: "abstain"
    };
    try {
      if (design.alphaDeg <= 90) {
        var r = evaluate(design, { pressureKPa: pressureKPa });
        s.proxies = r; s.nu12 = r.nu12; s.strain = r.strain; s.rhoRel = r.rhoRel;
        s.reasons = r.flags;
      } else {
        var ga = gibsonAshby(theta, design.hOverL, design.tOverL);
        var mat = MATERIALS[design.material];
        s.nu12 = ga.nu12; s.rhoRel = ga.rhoRel;
        s.strain = strainAt(pressureKPa, mat.Es_MPa * Math.pow(ga.rhoRel, DEFAULTS.foamExponent));
        s.reasons = constraintFlags(s.strain, ga.rhoRel, ga.nu12);
      }
    } catch (e) {
      s.reasons = [e.message];
      return s;
    }
    if (!s.reasons.length) s.regime = s.nu12 < 0 ? "auxetic" : "conventional";
    return s;
  }

  // Tensile strain at which the inclined ribs are straight along the load.
  function maxStretch(thetaDeg) { return 1 / Math.cos(thetaDeg * Math.PI / 180) - 1; }

  /*
   * Rigid-rib (hinging) kinematics, loaded along the direction that pairs
   * with nu12. Its small-strain slope equals the Gibson-Ashby nu12.
   * strain > 0 is compression, strain < 0 is tension; tension stops where
   * the ribs are straight, because rib stretching is not modeled.
   */
  function squeeze(thetaDeg, hOverL, strain) {
    var th = thetaDeg * Math.PI / 180;
    if (Math.abs(th) < 1e-9) {
      return { thetaDeg: 0, heightScale: 1 - strain, widthScale: 1 + 0.3 * strain };
    }
    strain = Math.max(strain, -maxStretch(thetaDeg));
    var c = Math.min(1, Math.cos(th) * (1 - strain));
    var th2 = (th < 0 ? -1 : 1) * Math.acos(c);
    return {
      thetaDeg: th2 * 180 / Math.PI,
      heightScale: 1 - strain,
      widthScale: (hOverL + Math.sin(th2)) / (hOverL + Math.sin(th))
    };
  }

  function pickDesign(r) {
    return { alphaDeg: r.alphaDeg, tOverL: r.tOverL, hOverL: r.hOverL, material: r.material };
  }

  // Every number quoted on screen, computed from the screen itself.
  function facts() {
    var grid = screenGrid();
    var feas = grid.filter(function (r) { return r.feasible; });
    var front = paretoFrontier(feas);
    var bench = benchmarkCheck();
    var among = frontierStability(front.map(pickDesign), 300, 7);
    var all = frontierStability(feas.map(pickDesign), 300, 7);
    var controls = feas.filter(function (r) { return r.alphaDeg === 90; });
    var range = function (xs) { return [Math.min.apply(null, xs), Math.max.apply(null, xs)]; };
    var atBeta = [0.3, 0.7].map(function (beta) {
      var best = screenGrid({ spreadingBeta: beta })
        .filter(function (r) { return r.feasible && r.nu12 < 0; })
        .reduce(function (a, b) { return b.peakPressureKPa < a.peakPressureKPa ? b : a; });
      var control = evaluate(pickDesign(bench.control), { spreadingBeta: beta });
      return 100 * (1 - best.peakPressureKPa / control.peakPressureKPa);
    });
    var combos = 3 * 7 * 5 * 3; // materials x angles x t/l x h/l in screenGrid
    var designs = front.map(function (r, i) {
      var key = JSON.stringify(pickDesign(r));
      var inAll = all.filter(function (s) { return JSON.stringify(s.design) === key; })[0];
      return {
        result: r, design: pickDesign(r),
        reductionPct: 100 * (1 - r.peakPressureKPa / bench.control.peakPressureKPa),
        stabilityAmongFrontier: among[i].frontierFrequency,
        stabilityAmongFeasible: inAll.frontierFrequency,
        mc: uncertainty(pickDesign(r), 400, 42, { keepSamples: true })
      };
    });
    // Lowest-pressure frontier design that stayed inside the limits in every draw.
    var sturdy = designs.filter(function (d) { return d.mc.feasibleFraction === 1; })[0];
    return {
      best: designs[0], sturdy: sturdy,
      combos: combos, excluded: combos - grid.length, evaluated: grid.length,
      feasible: feas.length, feasiblePoints: feas,
      peakRangeKPa: range(front.map(function (r) { return r.peakPressureKPa; })),
      energyRangePct: range(front.map(function (r) { return r.energyReturnPct; })),
      bestPeakKPa: bench.best.peakPressureKPa, controlPeakKPa: bench.control.peakPressureKPa,
      reductionPct: bench.modelReductionPct,
      controlCount: controls.length,
      reductionAcrossControlsPct: range(controls.map(function (c) {
        return 100 * (1 - bench.best.peakPressureKPa / c.peakPressureKPa);
      })),
      reductionAcrossBetaPct: atBeta,
      frontier: designs
    };
  }

  var api = {
    stateAt: stateAt, squeeze: squeeze, maxStretch: maxStretch, facts: facts,
    MATERIALS: MATERIALS, BENCHMARK: BENCHMARK, DEFAULTS: DEFAULTS,
    alphaToTheta: alphaToTheta, gibsonAshby: gibsonAshby,
    evaluate: evaluate, screenGrid: screenGrid,
    paretoFrontier: paretoFrontier, uncertainty: uncertainty,
    frontierStability: frontierStability, benchmarkCheck: benchmarkCheck,
    mulberry32: mulberry32
  };
  global.LatticeLab = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
