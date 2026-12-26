"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../src/lib/model.js");

test("auxetic sign: nu12 negative for theta<0, positive for theta>0", () => {
  assert.ok(L.gibsonAshby(-30, 1.5, 0.12).nu12 < 0);
  assert.ok(L.gibsonAshby(-15, 1.5, 0.12).nu12 < 0);
  assert.ok(L.gibsonAshby(30, 1.5, 0.12).nu12 > 0);
});

test("Gibson-Ashby nu12 matches pack formula at theta=-30, h/l=1.5", () => {
  const th = -30 * Math.PI / 180;
  const expected = Math.cos(th) ** 2 / ((1.5 + Math.sin(th)) * Math.sin(th));
  assert.ok(Math.abs(L.gibsonAshby(-30, 1.5, 0.12).nu12 - expected) < 1e-12);
  assert.ok(Math.abs(expected - (-1.5)) < 1e-9);
});

test("in-plane modulus scales as (t/l)^3: doubling t/l gives 8x E2rel", () => {
  const a = L.gibsonAshby(-30, 1.5, 0.10).E2rel;
  const b = L.gibsonAshby(-30, 1.5, 0.20).E2rel;
  assert.ok(Math.abs(b / a - 8) < 1e-9);
});

test("reciprocity: nu12/E1rel = nu21/E2rel", () => {
  const g = L.gibsonAshby(-25, 1.8, 0.13);
  assert.ok(Math.abs(g.nu12 / g.E1rel - g.nu21 / g.E2rel) < 1e-9);
});

test("singularity guard: near h/l = |sin(theta)| throws; theta=0 throws", () => {
  assert.throws(() => L.gibsonAshby(-30, 0.55, 0.12), RangeError);
  assert.throws(() => L.gibsonAshby(0, 1.5, 0.12), RangeError);
});

test("angle mapping: 90 is control, 60/75 auxetic", () => {
  assert.equal(L.alphaToTheta(90), 0);
  assert.ok(L.evaluate({ alphaDeg: 60, tOverL: 0.14, hOverL: 1.5, material: "tpuSoft" }).nu12 < 0);
  assert.ok(L.evaluate({ alphaDeg: 75, tOverL: 0.14, hOverL: 1.5, material: "tpuSoft" }).nu12 < 0);
  assert.ok(L.evaluate({ alphaDeg: 90, tOverL: 0.14, hOverL: 1.5, material: "puFoam" }).nu12 > 0);
});

test("relative density and stiffness increase with t/l; strain falls", () => {
  const thin = L.evaluate({ alphaDeg: 60, tOverL: 0.08, hOverL: 1.5, material: "tpuSoft" });
  const thick = L.evaluate({ alphaDeg: 60, tOverL: 0.20, hOverL: 1.5, material: "tpuSoft" });
  assert.ok(thick.rhoRel > thin.rhoRel);
  assert.ok(thick.Eeff_MPa > thin.Eeff_MPa);
  assert.ok(thick.strain < thin.strain);
  assert.ok(thick.massG > thin.massG);
});

test("auxetic design beats conventional control on peak-pressure proxy at matched geometry", () => {
  const aux = L.evaluate({ alphaDeg: 60, tOverL: 0.14, hOverL: 1.5, material: "tpuSoft" });
  const ctl = L.evaluate({ alphaDeg: 90, tOverL: 0.14, hOverL: 1.5, material: "tpuSoft" });
  assert.ok(aux.peakPressureKPa < ctl.peakPressureKPa);
  assert.ok(aux.contactGainPct > 0 && ctl.contactGainPct < 0);
});

test("units/scale sanity: peak pressure in kPa below applied for auxetic, energy return in [0,100]", () => {
  const r = L.evaluate({ alphaDeg: 65, tOverL: 0.14, hOverL: 1.5, material: "tpuFirm" });
  assert.ok(r.peakPressureKPa > 0 && r.peakPressureKPa < 200);
  assert.ok(r.energyReturnPct >= 0 && r.energyReturnPct <= 100);
  assert.ok(r.strain > 0 && r.strain < 1);
});

test("bottoming-out flag fires for very soft thin design", () => {
  const r = L.evaluate({ alphaDeg: 60, tOverL: 0.08, hOverL: 2.0, material: "puFoam" });
  assert.ok(r.strain > 0.30 && !r.feasible && r.flags.length > 0);
});

test("screen grid: non-empty, all finite, excludes singularity combos without throwing", () => {
  const g = L.screenGrid();
  assert.ok(g.length > 200);
  assert.ok(g.every(r => Number.isFinite(r.peakPressureKPa) && Number.isFinite(r.energyReturnPct)));
});

test("Pareto frontier: no frontier point dominates another; synthetic check", () => {
  const pts = [
    { peakPressureKPa: 100, energyReturnPct: 50 },
    { peakPressureKPa: 120, energyReturnPct: 60 },
    { peakPressureKPa: 130, energyReturnPct: 55 }, // dominated by #2
    { peakPressureKPa: 90, energyReturnPct: 40 }
  ];
  const f = L.paretoFrontier(pts);
  assert.equal(f.length, 3);
  assert.ok(!f.includes(pts[2]));
});

test("frontier of feasible grid is sorted and non-dominated", () => {
  const feas = L.screenGrid().filter(r => r.feasible);
  const f = L.paretoFrontier(feas);
  assert.ok(f.length >= 2);
  for (let i = 1; i < f.length; i++) {
    assert.ok(f[i].peakPressureKPa >= f[i - 1].peakPressureKPa);
    assert.ok(f[i].energyReturnPct > f[i - 1].energyReturnPct);
  }
});

test("uncertainty: deterministic under fixed seed, intervals ordered", () => {
  const d = { alphaDeg: 60, tOverL: 0.14, hOverL: 1.5, material: "tpuSoft" };
  const a = L.uncertainty(d, 400, 42);
  const b = L.uncertainty(d, 400, 42);
  assert.deepEqual(a, b);
  assert.ok(a.peakPressureKPa.p10 <= a.peakPressureKPa.median);
  assert.ok(a.peakPressureKPa.median <= a.peakPressureKPa.p90);
  assert.ok(a.feasibleFraction >= 0 && a.feasibleFraction <= 1);
  assert.equal(a.evaluated, 400);
});

test("frontier stability: frequencies in [0,1], at least one candidate usually on frontier", () => {
  const feas = L.screenGrid().filter(r => r.feasible);
  const front = L.paretoFrontier(feas).slice(0, 6)
    .map(r => ({ alphaDeg: r.alphaDeg, tOverL: r.tOverL, hOverL: r.hOverL, material: r.material }));
  const s = L.frontierStability(front, 200, 7);
  assert.equal(s.length, front.length);
  assert.ok(s.every(x => x.frontierFrequency >= 0 && x.frontierFrequency <= 1));
  assert.ok(Math.max(...s.map(x => x.frontierFrequency)) > 0.5);
});

test("benchmark check: literature values are the pack values, model reduction same order of magnitude", () => {
  const b = L.benchmarkCheck();
  assert.equal(b.literatureReductionPct, 30.7);
  assert.equal(b.literatureContactGainPct, 19.7);
  assert.ok(b.modelReductionPct > 0);
  assert.ok(b.sameOrderOfMagnitude, `model reduction ${b.modelReductionPct}% not same order as 30.7%`);
  assert.ok(b.caveat.includes("never as validation"));
});

test("unknown material throws", () => {
  assert.throws(() => L.evaluate({ alphaDeg: 60, tOverL: 0.1, hOverL: 1.5, material: "nope" }), RangeError);
});

test("alpha outside (0,90] throws; MC at the 90 deg control stays positive", () => {
  assert.throws(() => L.evaluate({ alphaDeg: 90.1, tOverL: 0.14, hOverL: 1.5, material: "puFoam" }), RangeError);
  assert.throws(() => L.evaluate({ alphaDeg: 90, tOverL: -0.14, hOverL: 1.5, material: "puFoam" }), RangeError);
  const u = L.uncertainty({ alphaDeg: 90, tOverL: 0.14, hOverL: 1.5, material: "puFoam" }, 400, 42);
  assert.ok(u.peakPressureKPa.p10 > 0, `p10 ${u.peakPressureKPa.p10} must be positive kPa`);
  assert.ok(Number.isFinite(u.peakPressureKPa.p90));
});

test("uncertainty respects the selected applied pressure", () => {
  const d = { alphaDeg: 65, tOverL: 0.11, hOverL: 1.5, material: "tpuFirm" };
  const lo = L.uncertainty(d, 400, 42, { pressureKPa: 200 });
  const hi = L.uncertainty(d, 400, 42, { pressureKPa: 350 });
  assert.ok(hi.peakPressureKPa.median > lo.peakPressureKPa.median * 1.3,
    `350 kPa median ${hi.peakPressureKPa.median} should far exceed 200 kPa median ${lo.peakPressureKPa.median}`);
});

// ---- State, kinematics and audit functions that drive the UI ----

const BASE = { alphaDeg: 65, tOverL: 0.11, hOverL: 1.5, material: "tpuFirm" };

test("headline facts: 315 combos, 15 excluded, 300 evaluated, 127 feasible, 8 frontier", () => {
  const f = L.facts();
  assert.deepEqual(
    [f.combos, f.excluded, f.evaluated, f.feasible, f.frontier.length],
    [315, 15, 300, 127, 8]
  );
  assert.deepEqual(f.peakRangeKPa.map(Math.round), [155, 180]);
  assert.deepEqual(f.energyRangePct.map(Math.round), [54, 78]);
  assert.equal(f.reductionPct.toFixed(1), "23.8");
  assert.equal(f.bestPeakKPa.toFixed(1), "155.2");
  assert.equal(f.controlPeakKPa.toFixed(1), "203.7");
});

test("sensitivity: reduction holds across feasible controls but moves with the assumed coefficient", () => {
  const f = L.facts();
  assert.equal(f.controlCount, 26);
  assert.deepEqual(f.reductionAcrossControlsPct.map(x => x.toFixed(1)), ["22.7", "24.5"]);
  assert.deepEqual(f.reductionAcrossBetaPct.map(x => x.toFixed(1)), ["16.3", "30.1"]);
});

test("frontier stability is reported both among the 8 and against all 127", () => {
  const f = L.facts();
  const pct = xs => [Math.round(100 * Math.min(...xs)), Math.round(100 * Math.max(...xs))];
  assert.deepEqual(pct(f.frontier.map(d => d.stabilityAmongFrontier)), [25, 66]);
  assert.deepEqual(pct(f.frontier.map(d => d.stabilityAmongFeasible)), [12, 53]);
  const spec = f.frontier[4];
  assert.equal(spec.mc.peakPressureKPa.median.toFixed(1), "167.8");
  assert.equal((100 * spec.mc.feasibleFraction).toFixed(1), "89.8");
});

test("stateAt: regime follows the sign of nu and abstains outside limits", () => {
  assert.equal(L.stateAt(BASE, 200).regime, "auxetic");
  assert.equal(L.stateAt({ ...BASE, alphaDeg: 90 }, 200).regime, "conventional");
  const HERO = { ...BASE, alphaDeg: 70, tOverL: 0.13 };
  assert.equal(L.stateAt(HERO, 200).regime, "auxetic");
  assert.equal(L.stateAt({ ...HERO, alphaDeg: 110 }, 200).regime, "conventional");
  // thin ribs past 90 deg pass 30% strain, so the model abstains there
  assert.equal(L.stateAt({ ...BASE, alphaDeg: 115 }, 200).regime, "abstain");
  assert.equal(L.stateAt({ ...BASE, alphaDeg: 85 }, 200).regime, "abstain");
  assert.equal(L.stateAt({ ...BASE, alphaDeg: 95 }, 200).regime, "abstain");
});

test("stateAt: proxies come from evaluate() and are withheld above 90 deg", () => {
  const s = L.stateAt(BASE, 200);
  assert.deepEqual(s.proxies, L.evaluate(BASE, { pressureKPa: 200 }));
  const over = L.stateAt({ ...BASE, alphaDeg: 115 }, 200);
  assert.equal(over.proxies, null);
  assert.equal(over.nu12, L.gibsonAshby(25, 1.5, 0.11).nu12);
  assert.ok(over.strain > 0);
});

test("stateAt: excluded geometry abstains with a reason instead of throwing", () => {
  const s = L.stateAt({ alphaDeg: 45, tOverL: 0.11, hOverL: 1.0, material: "tpuFirm" }, 200);
  assert.equal(s.regime, "abstain");
  assert.equal(s.proxies, null);
  assert.equal(s.nu12, null);
  assert.match(s.reasons[0], /singularity/);
});

test("stateAt: heavy load on a soft lattice abstains on strain", () => {
  const s = L.stateAt({ alphaDeg: 65, tOverL: 0.08, hOverL: 1.5, material: "tpuSoft" }, 350);
  assert.equal(s.regime, "abstain");
  assert.ok(s.reasons.some(r => r.includes("30%")));
});

test("squeeze: hinging ribs reproduce nu12 at small strain, auxetic pulls inward", () => {
  for (const theta of [-35, -25, -15, 20, 30]) {
    const nu = L.gibsonAshby(theta, 1.5, 0.11).nu12;
    const e = 1e-7;
    const k = L.squeeze(theta, 1.5, e);
    assert.ok(Math.abs((k.widthScale - 1) / e - nu) < 1e-4, `theta ${theta}`);
  }
  assert.ok(L.squeeze(-25, 1.5, 0.2).widthScale < 1, "auxetic narrows when squeezed");
  assert.ok(L.squeeze(25, 1.5, 0.2).widthScale > 1, "conventional widens when squeezed");
  assert.equal(L.squeeze(0, 1.5, 0.2).widthScale, 1 + 0.3 * 0.2);
});

test("uncertainty can return its samples without changing the summary", () => {
  const a = L.uncertainty(BASE, 400, 42);
  const b = L.uncertainty(BASE, 400, 42, { keepSamples: true });
  assert.equal(b.samples.length, b.evaluated);
  delete b.samples;
  assert.deepEqual(a, b);
});

test("the headline design is fragile, and the sturdy alternative is reported", () => {
  const f = L.facts();
  assert.equal(f.best.design.material, "puFoam"); // same material as the control
  assert.equal((100 * f.best.result.strain).toFixed(0), "29");
  assert.equal((100 * f.best.mc.feasibleFraction).toFixed(0), "55");
  assert.equal((100 * f.sturdy.mc.feasibleFraction).toFixed(0), "100");
  assert.equal(f.sturdy.reductionPct.toFixed(1), "15.4");
});

test("squeeze: tension widens an auxetic lattice and stops where the ribs are straight", () => {
  const limit = L.maxStretch(-25);
  assert.ok(Math.abs(limit - (1 / Math.cos(25 * Math.PI / 180) - 1)) < 1e-12);
  const half = L.squeeze(-25, 1.5, -limit / 2);
  assert.ok(half.widthScale > 1 && half.heightScale > 1, "auxetic widens when stretched");
  const past = L.squeeze(-25, 1.5, -0.5);
  assert.ok(Number.isFinite(past.widthScale), "no NaN past the hinge limit");
  assert.ok(Math.abs(past.thetaDeg) < 1e-5);
  assert.ok(Math.abs(past.heightScale - (1 + limit)) < 1e-12);
  assert.ok(L.squeeze(25, 1.5, -0.05).widthScale < 1, "conventional narrows when stretched");
});
