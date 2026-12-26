# LatticeLab: which insole patterns are worth 3D printing?

A 3D-printed insole has an inner lattice pattern, and there are many ways to shape it. LatticeLab compares them on a computer and hands you a short list: print and test 8 shortlisted samples (6 shapes across 3 materials) instead of 300. It is for people developing 3D-printed insoles.

**Track:** Computational Materials Science

**Try it:** https://latticelab-virid.vercel.app

## Innovation
The patterns include "auxetic" ones, which get wider when stretched. You can drag one and watch it happen, then see every design plotted, including the ones that fail and why. The output is a print order, not one winner. Computer screening of insole lattices is not new (Lu et al. 2025, doi.org/10.1016/j.jbiomech.2025.112674; Zhang X. et al. 2025, doi.org/10.1177/09544119251350412), and both go further than this. Ours is a small screen you can read, poke and check.

## Technical work
A published honeycomb formula (Gibson and Ashby) for side-stretch and weight, our own estimates for stiffness, pressure and bounce-back, a screen of 315 combinations (15 left out because walls would collide, 300 simulated, 127 pass, 8 best trade-offs), 400 randomized tries per design, and 43 automated tests. Plain HTML, CSS and JavaScript that runs offline by opening index.html.

## Scientific and engineering accuracy
The lowest-pressure design comes out 23.8% below an ordinary honeycomb in our model. That gap comes from our own assumption that auxetic cells spread load. It is fragile: only 55% of its randomized tries pass. A safer pick passes every try and comes out 15.4% below.

Published work, on different parts and methods: two studies measured lower in-shoe peak pressure with 60° soles than 75° ones (Zhang et al. 2024, Frontiers in Public Health, doi.org/10.3389/fpubh.2024.1412518; Zhang et al. 2024, Applied Sciences, doi.org/10.3390/app14125291, which also simulated it). In a wear trial, a printed insole with an auxetic heel pad lowered heel pressure 27.2% against no insole, and a shop insole 20.7% (Ning et al. 2026, Gait & Posture, doi.org/10.1016/j.gaitpost.2026.110102). That is their whole insole, not our design.

Our model prefers 75° over 60°, which disagrees with those measurements. No limit removes the 60° designs. They score lower because our formula gives them a weaker side-stretch.

## Sustainability and real-world impact
A shortlist means fewer patterns to print and test. We have not measured the material or time saved and did no life-cycle study, so we claim no environmental benefit. The 8 use about 20 to 32 g per sole layer in the model. We make no health claim.

Next physical test: print the 8 plus one 60° sample, compress them to measure side-stretch, stiffness and bounce-back, then measure pressure against an ordinary honeycomb.

## Limits
Computer estimates from a flat (2D) formula with assumed material values. Nothing was printed or tested on a person. Treat the 8 as a first guess to test, not a proven ranking:
- With the published stiffness formula in place of our estimate, designs 1, 3, 4 and 5 would squash past our 30% limit.
- With our stiffness exponent at 1.5 or 3 instead of 2, none of the 8 stay in the best set. Changing the foot load keeps only 1 to 4 of them.
- The collision check is incomplete: 9 of the 127 that pass (none of the 8) have walls closer than their own thickness.
- Small-movement formulas are used where several designs squash about 27%.

## AI disclosure
Solo simulation project by Aaron Qin. The first version was built with Muse under Aaron's direction. This app, its tests and documents were built with Claude (Anthropic), also under Aaron's direction. GPT gave design direction.


## Sources

See README.md for the full list.
