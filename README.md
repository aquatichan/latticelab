# LatticeLab

**Try it:** https://latticelab-virid.vercel.app

LatticeLab screens 300 auxetic and control insole lattices and shortlists the 8
on the Pareto frontier — simulation proxies, no fabricated part, no clinical
claim.

![Mission page](docs/screenshots/01-mission-1440.png)

## Run it

Open `index.html`. No install, no build step, no server, no network.

```
node --test        # 43 tests, no dependencies
```

Seven pages share one selected design:

| Route | Key | Job |
|---|---|---|
| `#/mission` (Start) | 1 | Stretch or compress the lattice; see the funnel |
| `#/lab` (Try a shape) | 2 | Change α, t/l, h/l, material and load |
| `#/frontier` (Best 8) | 3 | All 300 designs, the failures and why, the 8 |
| `#/montecarlo` (Stress test) | 4 | 400 seeded draws; which of the 8 survive a shake |
| `#/compare` (Real study) | 5 | Model control, chosen design, one measured study |
| `#/method` (How it works) | 6 | Equations, assumptions, limits, sources |
| `#/export` (Print sheet) | 7 | Design card: JSON, CSV, print to PDF |

Deep links set an exact design: `#/lab?a=75&t=0.14&h=2&m=tpuFirm&p=200`.
**Guided tour** walks the demo path with captions. **Reset** restores defaults.

## Architecture

```mermaid
flowchart LR
  model["src/lib/model.js<br/>Gibson–Ashby, proxies,<br/>Pareto, Monte Carlo"] --> data["src/lib/data.js<br/>screen, status, colour band"]
  data --> card["src/lib/card.js<br/>design card, citations, limits"]
  store["src/store.js<br/>selected design, load, seed<br/>(saved in localStorage)"] --> pages
  data --> pages["src/pages/*.js<br/>one module per page"]
  card --> pages
  comp["src/components/<br/>lattice renderer, UI, tour"] --> pages
  main["src/main.js<br/>hash router"] --> pages
  tests["test/*.test.js"] -.-> model & data & card & store
```

Scripts are classic (no ES modules) so the app runs from `file://`.

## Results (simulation proxies at 200 kPa applied)

315 combinations (7 α × 5 t/l × 3 h/l × 3 materials) → 15 excluded
(h/l + sin θ < 0.35) → 300 evaluated, of which 45 are 90° controls → 127 inside
the limits → 8 on the Pareto frontier.

| # | Material | α | t/l | h/l | Peak proxy kPa | Energy proxy | Draws inside limits | Unbeaten among 8 | among 127 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | PU elastomer | 75° | 0.14 | 2.0 | 155.2 | 54% | 55% | 25% | 12% |
| 2 | TPU soft | 75° | 0.17 | 2.0 | 157.2 | 68% | 66% | 43% | 24% |
| 3 | TPU soft | 75° | 0.14 | 1.5 | 158.0 | 68% | 49% | 45% | 27% |
| 4 | TPU firm | 75° | 0.11 | 2.0 | 158.8 | 74% | 72% | 66% | 53% |
| 5 | TPU firm | 65° | 0.08 | 1.5 | 167.4 | 75% | 90% | 57% | 40% |
| 6 | TPU firm | 75° | 0.11 | 1.5 | 170.6 | 77% | 63% | 56% | 38% |
| 7 | TPU firm | 75° | 0.14 | 2.0 | 172.4 | 78% | 100% | 53% | 43% |
| 8 | TPU firm | 75° | 0.17 | 2.0 | 180.4 | 78% | 100% | 49% | 24% |

- Design 1 is **23.8% below** the model's PU control (α 90°, 155.2 vs 203.7 kPa).
  Its contact-gain proxy is 28.9%, measured against a footprint that does not
  spread load, not against the control.
- Design 1 is fragile. Design 7 is the lowest-pressure design with every draw
  inside the limits, at 15.4% below control.
- Frontier stability (300 joint perturbations, seed 7) is **25–66%** among the 8.
- Modeled relative density of the 8 is 0.13–0.20, about 20–32 g per sole layer.
- Mid-frontier design 5, 400 draws, seed 42: median 167.8 kPa (10–90%: 155–178),
  energy return 75% (71–79%), 89.8% inside the limits.

## Literature and our assumptions

**Literature:** the Gibson–Ashby re-entrant honeycomb relations for ν₁₂, E₁, E₂
and relative density.

**Ours, illustrative:** material moduli, hysteresis and densities; 200 kPa load;
130 cm² sole, 1.0 cm layer; foam-scaling stiffness E = Es·ρ²; spreading
coefficient β = 0.5; |ν| cap 2.0 in the proxy; ν = +0.30 at 90°; the mapping
θ = α − 90°; all Monte Carlo ranges; both proxies.

## Limits

- No part was printed and nothing was tested on a person.
- **The scoring does not use the published stiffness formula.** It assumes
  E = Es·ρ². With Gibson–Ashby E₁ instead, designs 1, 3, 4 and 5 would strain
  35%, 35%, 40% and 184%, past the 30% limit.
- **The ranking depends on our assumptions.** With the stiffness exponent at 1.5
  or 3, none of the 8 stay on the frontier; at 2.5, one does. Loads from 100 to
  400 kPa keep 1 to 4 of them. The Monte Carlo does not vary either.
- The collision rule is incomplete: 48 of the 300 have walls closer than their
  own thickness (9 of the 127 that pass, none of the 8).
- The 8 are 6 distinct shapes across 3 materials.
- ν is a small-strain value, used here at up to about 29% strain.
- The energy proxy is mostly the assumed material hysteresis. Ning et al.
  measured 73.5% energy loss in an auxetic heel-pad sample, so structure may
  matter.
- Stability figures are for seed 7; other seeds move them by several points.
- 2D analytic rib-bending model, small strain. Real cells also stretch and hinge,
  which changes magnitudes. No FEA, rate dependence, fatigue, print defects or
  foot geometry.
- The published soles cited are 3D lattices. This is a screening floor, not a
  sole simulation.
- 23.8% moves between 16.3% and 30.1% as β goes from 0.3 to 0.7. Against any of
  the 26 controls inside the limits it is 22.7–24.5%.
- The angle ranking is untested. 75° fills 7 of the 8 places, yet two studies
  measured lower in-shoe peak pressure at 60° than at 75° (Zhang et al. 2024,
  Frontiers in Public Health; Zhang et al. 2024, Applied Sciences, Table 4).
  Our model disagrees. Not reconciled.
- The animations hinge rigid ribs. ν and the proxies come from the small-strain
  formulas, not from the drawing.
- No life-cycle analysis or recycling test was done.

## Related work

Computational screening of insole lattices already exists and goes further:
Lu et al. (2025), finite element plus machine learning,
[10.1016/j.jbiomech.2025.112674](https://doi.org/10.1016/j.jbiomech.2025.112674);
Zhang X. et al. (2025), auxetic graded insole with finite element, bench and
gait tests,
[10.1177/09544119251350412](https://doi.org/10.1177/09544119251350412).
LatticeLab's aim is narrower: a screen you can read and check in a browser.

## Sources

1. Gibson, L.J., Ashby, M.F., Schajer, G.S., Robertson, C.I. (1982). "The mechanics of two-dimensional cellular materials." *Proceedings of the Royal Society of London A* 382(1782), 25–42. DOI: [10.1098/rspa.1982.0087](https://doi.org/10.1098/rspa.1982.0087)
2. Gibson, L.J., Ashby, M.F. (1997). *Cellular Solids: Structure and Properties*, 2nd ed., Cambridge University Press. ISBN 978-0-521-49911-8
3. Lakes, R. (1987). "Foam structures with a negative Poisson's ratio." *Science* 235(4792), 1038–1040. DOI: [10.1126/science.235.4792.1038](https://doi.org/10.1126/science.235.4792.1038)
4. Masters, I.G., Evans, K.E. (1996). "Models for the elastic deformation of honeycombs." *Composite Structures* 35(4), 403–422. DOI: 10.1016/S0263-8223(96)00054-2
5. Zhang, J., Lu, S., Yang, Y., Liu, Y., Guo, Y., Wang, H. (2024). "Efficacy of auxetic lattice structured shoe sole in advancing footwear comfort — From the perspective of plantar pressure and contact area." *Frontiers in Public Health* 12:1412518. DOI: [10.3389/fpubh.2024.1412518](https://doi.org/10.3389/fpubh.2024.1412518), PMCID PMC11220122. Used for design-space motivation only.
6. Ning, K., Kwan, M.-Y., Yick, K.-L. (2026). "Design, mechanical evaluation, and wear trial of 3D printed insole for plantar off-loading in older adults with diabetes." *Gait & Posture* 125, 110102. DOI: [10.1016/j.gaitpost.2026.110102](https://doi.org/10.1016/j.gaitpost.2026.110102), PMID 41570422. Magnitude check only, never validation.
7. Zhang, J., Lu, S., Lin, Y., Wang, Y., Yi, X., Fang, W. (2024). "Pressure-reducing design of 3D-printed diabetic shoe midsole utilizing auxetic lattice structure." *Applied Sciences* 14(12), 5291. DOI: [10.3390/app14125291](https://doi.org/10.3390/app14125291). Finite-element comparison only.

## Disclosure

- **Solo simulation project** by Aaron Qin.
- **AI:** the first version was built with Muse under Aaron's direction. This
  app, its added tests and these documents were built with Claude (Anthropic),
  also under Aaron's direction. GPT gave design direction; no GPT image is used.
  The demo video's narration is a voice made with ElevenLabs.
- **Prior work:** Thermyx, a team smart-insole project, is inspiration only. No
  team code or designs are used.
- **External components:** Archivo and IBM Plex Mono typefaces, SIL Open Font
  License (`fonts/`). No libraries.
