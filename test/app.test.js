"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../src/lib/model.js");
const data = require("../src/lib/data.js");
const card = require("../src/lib/card.js");
const createStore = require("../src/store.js");

const MID = { alphaDeg: 65, tOverL: 0.08, hOverL: 1.5, material: "tpuFirm" };
const at = (patch) => ({ ...MID, ...patch });

test("screen: funnel, excluded list and controls inside the 300", () => {
  const s = data.screen();
  assert.equal(s.excluded.length, 15);
  assert.ok(s.excluded.every(d => d.alphaDeg === 45 && d.hOverL === 1));
  assert.equal(s.grid.length, 300);
  assert.equal(s.feasible.length, 127); // includes |nu| exactly 3 at 60 deg
  assert.equal(s.infeasible.length, 173);
  assert.equal(s.grid.filter(r => r.alphaDeg === 90).length, 45); // conventional controls
  assert.equal(s.grid.filter(r => r.alphaDeg < 90).length, 255);  // re-entrant
  assert.ok(s.frontier.every(d => d.design.alphaDeg < 90));
});

test("screen: failure reasons are counted (a design can have several)", () => {
  assert.deepEqual(data.screen().reasonCounts, { bottoming: 66, stiff: 15, dense: 66, nu: 75 });
});

test("describe: every screen status", () => {
  assert.equal(data.describe(MID, 200).status, "pareto");
  assert.equal(data.describe(at({ alphaDeg: 60, tOverL: 0.14, material: "tpuSoft" }), 200).status, "feasible");
  assert.equal(data.describe(at({ alphaDeg: 85 }), 200).status, "infeasible");
  assert.equal(data.describe(at({ alphaDeg: 45, hOverL: 1.0 }), 200).status, "excluded");
  assert.equal(data.describe(at({ alphaDeg: 100 }), 200).status, "unscreened");
});

test("describe: frontier stability only for designs that are in the 200 kPa screen", () => {
  const on = data.describe(MID, 200);
  assert.equal(on.paretoIndex, 4);
  assert.ok(on.stabilityAmong8 > 0 && on.stabilityAmongFeasible > 0);
  const off = data.describe(at({ tOverL: 0.09 }), 200);
  assert.equal(off.inGrid, false);
  assert.equal(off.stabilityAmongFeasible, null);
});

test("monte carlo: reproducible, and refused where the model cannot run", () => {
  const a = data.monteCarlo(MID, 200, 42);
  assert.equal(a.peakPressureKPa.median.toFixed(1), "167.8");
  assert.equal((100 * a.feasibleFraction).toFixed(1), "89.8");
  assert.deepEqual(data.monteCarlo(MID, 200, 42), a);
  assert.equal(data.monteCarlo(at({ alphaDeg: 100 }), 200, 42), null);
  assert.equal(data.monteCarlo(at({ alphaDeg: 45, hOverL: 1.0 }), 200, 42), null);
});

test("design card: carries label, numbers from the model, limits and six citations", () => {
  const c = card.build(MID, 200, 42);
  assert.match(c.label, /no fabricated part, no clinical claim/);
  assert.equal(c.screenStatus, "pareto");
  assert.equal(c.outputs.peakPressureProxyKPa, Number(L.evaluate(MID).peakPressureKPa.toFixed(4)));
  assert.equal(c.monteCarlo.feasibleFraction, 0.8975);
  assert.equal(c.frontierStability.seed, 7);
  assert.equal(c.citations.length, 7);
  assert.ok(c.limits.length >= 5);
  assert.deepEqual(JSON.parse(card.toJSON(c)), c);
});

test("design card: no proxies are printed for unscreened or excluded geometry", () => {
  for (const d of [at({ alphaDeg: 100 }), at({ alphaDeg: 45, hOverL: 1.0 })]) {
    const c = card.build(d, 200, 42);
    assert.equal(c.outputs, null);
    assert.equal(c.monteCarlo, null);
    assert.ok(!card.toCSV(c).includes("NaN"));
  }
});

test("CSV quotes commas and quotes; the print queue lists the 8 most stable first", () => {
  assert.equal(card.csvRow(['a,b', 'say "x"', 3, null]), '"a,b","say ""x""",3,');
  const rows = card.queue();
  assert.equal(rows.length, 8);
  const s = rows.map(r => r.stabilityAmong8);
  assert.deepEqual(s, [...s].sort((a, b) => b - a));
  assert.equal(card.queueCSV().trim().split("\n").length, 10); // label, header, 8 rows
});

test("store: restores a session and rejects damaged values", () => {
  let saved = null;
  const storage = { getItem: () => saved, setItem: (k, v) => { saved = v; } };
  const a = createStore(storage);
  a.set({ design: at({ alphaDeg: 75 }), pressureKPa: 250, visited: { lab: true } });
  const b = createStore(storage);
  assert.equal(b.get().design.alphaDeg, 75);
  assert.equal(b.get().pressureKPa, 250);
  assert.ok(b.get().visited.lab);
  saved = JSON.stringify({ design: { alphaDeg: "x", tOverL: -1, hOverL: 99, material: "gold" }, pressureKPa: 1e9, seed: null });
  const c = createStore(storage).get();
  assert.deepEqual(c.design, createStore(null).get().design);
  assert.equal(c.pressureKPa, 350);
  assert.equal(c.seed, 42);
  saved = "{not json";
  assert.equal(createStore(storage).get().pressureKPa, 200);
  const throwing = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };
  const d = createStore(throwing);
  d.set({ pressureKPa: 250 });
  assert.equal(d.get().pressureKPa, 250);
  d.reset();
  assert.equal(d.get().pressureKPa, 200);
});

// Every DOI that ships must be a verified reference or a related work checked on PubMed.
test("citations: no DOI outside the verified list anywhere we ship", () => {
  const ok = new Set(card.CITATIONS.map(c => c.doi).filter(Boolean));
  assert.equal(ok.size, 6); // the seventh is a book with an ISBN
  // Related work named in README.md and writeup.md (Lu 2025; Zhang X. 2025).
  ["10.1016/j.jbiomech.2025.112674", "10.1177/09544119251350412"].forEach(d => ok.add(d));
  const root = path.join(__dirname, "..");
  const walk = (p) => fs.statSync(p).isDirectory()
    ? fs.readdirSync(p).flatMap(f => walk(path.join(p, f))) : [p];
  const files = ["src", "index.html", "README.md", "writeup.md", "docs/demo-script.md"]
    .flatMap(p => walk(path.join(root, p))).filter(f => /\.(js|html|md|css)$/.test(f));
  for (const f of files) {
    for (const m of fs.readFileSync(f, "utf8").matchAll(/10\.\d{4,9}\/[A-Za-z0-9._()\/:-]*[A-Za-z0-9)]/g)) {
      let doi = m[0]; // drop a closing bracket that belongs to the surrounding text
      while (doi.endsWith(")") && doi.split(")").length > doi.split("(").length) doi = doi.slice(0, -1);
      assert.ok(ok.has(doi), `${doi} in ${path.relative(root, f)}`);
    }
  }
});

test("band: field colour follows nu only; strain limits do not grey it", () => {
  const band = d => data.band(data.describe(d, 200).state);
  assert.equal(band(MID), "auxdeep");
  assert.equal(band(at({ alphaDeg: 50, tOverL: 0.14, hOverL: 2 })), "aux");
  // over 30% strain at 90 degrees, but nu is still the conventional control value
  assert.equal(data.describe(at({ alphaDeg: 90 }), 200).status, "infeasible");
  assert.equal(band(at({ alphaDeg: 90 })), "con");
  assert.equal(band(at({ alphaDeg: 80 })), "abstain"); // |nu| > 3
  assert.equal(band(at({ alphaDeg: 45, hOverL: 1.0 })), "abstain"); // excluded
});

test("design card does not round twice: printed values match the model", () => {
  const c = card.build(MID, 200, 42), m = data.monteCarlo(MID, 200, 42);
  for (const k of ["p10", "median", "p90"]) {
    assert.equal(c.monteCarlo.energyReturnProxyPct[k].toFixed(0), m.energyReturnPct[k].toFixed(0));
    assert.equal(c.monteCarlo.peakPressureProxyKPa[k].toFixed(1), m.peakPressureKPa[k].toFixed(1));
  }
});

test("material names do not call a re-entrant design a control", () => {
  assert.equal(card.materialName("puFoam"), "PU elastomer");
});
