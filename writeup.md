# LatticeLab — submission writeup

**Track fit:** Computational Materials Science (also Structural Engineering /
Sustainable Materials). **Demonstration:** interactive simulation (screenshots
of the Pareto frontier + frontier table) and this source repository. No
physical fabrication is claimed; simulation is the entry.

## Problem

Insole/sole lattices are usually pitched with CAD renders and no numbers, or
with a single "best" geometry whose ranking collapses the moment a material
parameter is off by 20%. Designers choosing an auxetic (re-entrant) lattice
need to know which geometries are worth printing at all, what trade-off they
are accepting, and how fragile that choice is.

## Solution

LatticeLab screens 300 re-entrant lattice designs (cell angle α, rib
thickness t/l, rib ratio h/l, three illustrative materials) with the
Gibson–Ashby analytic honeycomb model, applies credibility constraints
(bottoming-out strain, material use, small-strain validity), and presents the
Pareto frontier of energy-return proxy vs peak-pressure proxy — with seeded
Monte Carlo uncertainty and frontier-stability frequencies, so the output is
a robust set of candidate designs, not one fragile winner. It runs fully
offline in a browser; the exact shipped math is covered by 19 Node tests.

## Scientific principles

- Gibson–Ashby re-entrant relations: ν₁₂ = cos²θ / ((h/l + sinθ)·sinθ),
  negative for θ<0 (auxetic); in-plane modulus ∝ (t/l)³; relative-density
  relation. Under compression an auxetic lattice densifies into the loaded
  zone rather than bulging away, which the peak-pressure proxy models as
  load spreading ∝ |ν|·strain (coefficient illustrative, varied in
  uncertainty analysis).
- Design space follows the published auxetic TPU sole study at 60°/75°/90°
  with a PU control (PMC11220122); its numeric table is not reproduced, so
  no ordering claim is made against it.
- Benchmark magnitude check: best feasible design's peak-pressure proxy is
  23.8% below the model's conventional control (contact-gain proxy 28.9%),
  vs a measured literature benchmark of up to 30.7% peak-pressure reduction
  and +19.7% contact area for a printed auxetic insole vs a commercial
  diabetic insole (abstract only, full text unverified). Same order of
  magnitude; explicitly not validation.

## Results (simulated proxies, 200 kPa applied, measured from this code)

124/300 designs feasible; 8 on the Pareto frontier (peak-pressure proxy
155–180 kPa, energy return 54–78%, relative density 0.13–0.20, ~20–32 g per
sole layer). Mid-frontier design uncertainty (n=400): peak proxy median
168 kPa (10–90%: 155–178), energy return 75% (71–79%). Frontier membership
stability under joint perturbation: 25–66% per design.

## Rubric map

- **Innovation & Creativity (25%)** — screening-first instead of
  render-first: the novel artifact is a stability-annotated Pareto set for
  auxetic lattices, with credibility guards that reject designs where the
  analytic model itself stops being believable (|ν|>3, bottoming-out).
- **Technical Implementation (25%)** — dependency-free static app + testable
  model module shared verbatim between browser and Node; 19 tests covering
  formula values, scaling laws, reciprocity, Pareto correctness, and seeded
  Monte Carlo determinism; offline, no API keys.
- **Scientific & Engineering Accuracy (20%)** — literature relations used
  exactly as published; every non-literature parameter labeled illustrative
  in code and UI; units carried (kPa, %, dimensionless ν); benchmark framed
  as cross-study magnitude check with caveats, never as validation; failure
  modes (singularity, bottoming-out) surfaced as flags, not hidden.
- **Sustainability & Real-World Impact (20%)** — frontier designs use
  13–20% relative density (material only in load paths) in a mono-material
  construction; TPU recycling limits and the absence of an LCA are stated
  plainly. Impact path: print only frontier candidates, then FEA → coupons
  → pedobarography.
- **Presentation & Documentation (10%)** — one-screen story (design →
  frontier → uncertainty → benchmark → method), README with exact-state
  claims, this writeup, AI and reuse disclosure.

## Feasibility and next steps

Analytic screening is deliberately the floor: it is reproducible today with
zero fabrication. Next, in order: (1) FEA on the 8 frontier designs to check
the proxy ranking, (2) printed TPU coupons for compression/hysteresis to
replace illustrative material parameters with measured ones, (3)
pedobarographic comparison at 60°/75°/90° against a PU control, mirroring
the published protocol. Each step can falsify the previous one — that is the
point of screening first.

## Disclosure

Solo simulation built in-window. Thermyx (team project) is inspiration only;
no team code/designs and no Septris code used. AI assistance: evidence pack
and this build by Muse (Anthropic) under Aaron Qin's direction. No external
runtime components.
