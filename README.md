# LatticeLab — auxetic insole lattice screening

Future Materials Innovation Challenge (Global Innovation League, Devpost),
deadline **Sat Dec 26, 2026, 2:00am CT**. Simulation entry: demonstration +
source files; no physical fabrication, and none is claimed.

## What it is

A self-contained static web app (no build step, no API keys, works offline
from `file://`) that screens re-entrant (auxetic) insole lattice geometries
with the Gibson–Ashby analytic honeycomb model, then shows the Pareto
frontier of **energy-return proxy vs peak-pressure proxy**, Monte Carlo
parameter uncertainty, and frontier-membership stability under joint
perturbation.

Open `index.html` in any browser. Run tests with `node --test`
(19 tests, zero dependencies).

## Exact-state claims (measured Dec 22, 2026, from this code)

- Screen: 300 designs (α × t/l × h/l × material); 124 feasible under the
  screening constraints (strain 2–30%, relative density ≤ 0.35, analytic
  |ν| ≤ 3); **8 designs on the Pareto frontier**, spanning peak-pressure
  proxy 155–180 kPa and energy-return proxy 54–78% at 200 kPa applied.
- Literature magnitude check: best feasible auxetic design's peak-pressure
  proxy is **23.8%** below the model's conventional PU control; contact-area
  gain proxy **28.9%**. The one numeric literature benchmark available
  (measured auxetic insole vs commercial diabetic insole, abstract only)
  reports up to **30.7%** peak-pressure reduction and **+19.7%** midfoot
  contact area. Same order of magnitude — **not validation** (different
  population, comparator, and measured vs simulated).
- Uncertainty (seeded, reproducible): for a mid-frontier design
  (TPU firm, α=65°, t/l=0.08, h/l=1.5), n=400 perturbations give
  peak-pressure proxy median 168 kPa (10–90%: 155–178), energy return
  median 75% (71–79%), feasible in 90% of samples. Frontier designs stay
  non-dominated 25–66% of the time under 300 joint perturbations — the
  deliverable is a robust *set*, not one fragile winner.
- Tests verify, among other things: auxetic sign of ν₁₂, the Gibson–Ashby
  ν₁₂ formula value at θ=−30°, (t/l)³ modulus scaling (8× per doubling),
  reciprocity ν₁₂/E₁ = ν₂₁/E₂, singularity guards, Pareto correctness,
  seeded Monte Carlo determinism, and that the benchmark constants are
  exactly the literature values 30.7 / 19.7.

## What is literature vs illustrative

Literature (cited in `model.js` header and the app's method section):
Gibson–Ashby re-entrant relations (ν₁₂ formula, (t/l)³ scaling, relative
density); the 60°/75°/90° + PU-control auxetic sole design space
(PMC11220122 — its numeric table is *not* reproduced, so no ordering claim
is made against it); the 30.7% / +19.7% benchmark values
(ScienceDirect S096663622600010X, abstract as indexed, full text
unverified).

Illustrative (labeled in UI and code, **not** literature values): material
moduli/hysteresis/densities, applied pressure, foam-scaling exponent
E_eff = E_s·ρ_rel², densification spreading coefficient (0.5, varied
0.3–0.7 in uncertainty), sole area/thickness, α→θ angle mapping,
uncertainty ranges. Absolute proxy values move with these; frontier shape
and stability are the claim.

## Not claimed

Fabricated performance, patient/clinical outcomes, injury prevention,
FEA equivalence, lifecycle sustainability. Sustainability angle is limited
to material-where-needed (frontier ρ_rel ≈ 0.13–0.20) and mono-material
construction, with TPU recycling limits stated in the app.

## Disclosure

- Solo simulation built in-window. Thermyx (Aaron Qin, Miheer Parasnis,
  Siddhanth Relan, Rajveer Thukral, Reyansh Maheshwari) is inspiration
  only — no Thermyx team code/designs and no Septris code were used.
- AI assistance: concept/evidence pack prepared with Muse; this floor
  (model, UI, tests, writeup) was built by Muse (Anthropic) under
  Aaron's direction. All parameters are either literature-cited above or
  labeled illustrative. Simulated vs measured is labeled on every figure.
- External components: none at runtime (no libraries, fonts, or network
  calls). Node's built-in test runner only.

## Files

- `index.html`, `style.css`, `app.js` — UI (controls, lattice schematic,
  Pareto canvas, frontier table, uncertainty, benchmark, method).
- `model.js` — screening core; runs in browser (global `LatticeLab`) and
  Node (`module.exports`) so the exact shipped math is what tests cover.
- `test/model.test.js` — 19 tests.
- `writeup.md` — submission writeup mapped to the rubric.
