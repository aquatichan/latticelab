# LatticeLab: Which Insole Pattern Should You Print First?

**300 insole lattice designs in, 8 to print out, in your browser.** All results are computer estimates for planning tests: nothing has been printed or worn yet.

**Try it:** https://latticelab-virid.vercel.app  
**Code:** https://github.com/aquatichan/latticelab  
**Track:** Computational Materials Science

## Inspiration

Ning and colleagues (Gait & Posture, 2026) write that up to 15% of people with diabetes develop a foot ulcer in their lifetime, and that insoles help by spreading pressure. 3D printing lets an insole have an inner lattice whose shape changes how it behaves.

Some lattices are "auxetic": stretch them and they get wider, press them and they pull inward. Published work suggests this can help. In two 2024 studies by Zhang and colleagues, auxetic soles with a 60° cell angle measured lower in-shoe peak pressure than 75° ones. In Ning's wear trial with 23 older adults with diabetes, a printed insole with an auxetic heel pad lowered heel pressure by 27.2% against no insole, while a shop insole lowered it by 20.7%.

The trouble is the number of choices. Angle, wall thickness, wall length and material multiply quickly. Picture someone developing a printed insole with the time and material to print only a handful of samples. "Are auxetic lattices good?" is not their question. Theirs is **"Which patterns do I print first?"**

## What it does

LatticeLab screens 315 combinations and returns a short list, an order to print it in, and the reasons.

- **A safer pick that holds up:** 15.4% lower estimated peak pressure than an ordinary honeycomb, inside every limit in 100% of 400 stress-test reruns.
- **A biggest gain:** 23.8% lower estimated pressure, and 22.7% to 24.5% below any of the 26 ordinary honeycombs that pass the limits (this design passes 55% of reruns).
- **Start:** drag a lattice and watch it widen and narrow, with the funnel 315 → 300 → 127 → 8.
- **Try a shape:** change angle, walls, material and foot load and see the behaviour update at once.
- **Best 8:** every design on one chart, with the reason each failure failed and the 8 best trade-offs between pressure and bounce-back.
- **Stress test:** 400 reruns with nudged assumptions, so you can see which picks are sturdy.
- **Real study** and **How it works:** published results beside mine, and every rule I assumed.
- **Print sheet:** save the chosen design and see which of the 8 to print first.

The 8 are 6 distinct shapes across 3 materials, so read them as 8 samples.

## How I built it

Plain HTML, CSS and JavaScript with no libraries or build step; it also runs offline.

1. **Shape to behaviour.** The Gibson and Ashby honeycomb relations give each shape its side-stretch (Poisson's ratio) and how solid it is.
2. **My estimates.** These relations do not give an insole's foot pressure, so I added assumed rules: a foam-like stiffness estimate, a rule that auxetic cells spread load as they fold in, and a bounce-back estimate based mostly on an assumed material value.
3. **Limits.** A design is rejected if it squashes more than 30% or less than 2%, is more than 35% solid, or has a side-stretch number beyond ±3.
4. **Trade-offs.** A Pareto filter keeps designs that no other passing design beats on both pressure and bounce-back.
5. **Uncertainty.** Seeded random runs vary material stiffness, wall sizes, angle, bounce-back and the spreading rule, so results repeat exactly.

There are 43 automated tests, run with `node --test`.

## Results

Estimated peak pressure under a 200 kPa load (lower is better), compared with an ordinary (90°) PU honeycomb scored by the same model at 203.7 kPa.

| # | Material | Angle | Est. peak pressure | Bounce-back | Tries inside limits |
|---|---|---|---|---|---|
| 1 | PU elastomer | 75° | 155.2 kPa | 54% | 55% |
| 2 | Soft TPU | 75° | 157.2 kPa | 68% | 66% |
| 3 | Soft TPU | 75° | 158.0 kPa | 68% | 49% |
| 4 | Stiff TPU | 75° | 158.8 kPa | 74% | 72% |
| 5 | Stiff TPU | 65° | 167.4 kPa | 75% | 90% |
| 6 | Stiff TPU | 75° | 170.6 kPa | 77% | 63% |
| 7 | Stiff TPU | 75° | 172.4 kPa | 78% | 100% |
| 8 | Stiff TPU | 75° | 180.4 kPa | 78% | 100% |

- All 8 come out lower than the ordinary honeycomb, by 11.5% to 23.8%.
- Design 7 is the safer pick: 15.4% lower, and it passes every rerun. So does design 8.
- Design 4 is first in the print order: it stays among the best of the 8 most often (66% of 300 shaken runs).
- Changing the strength of the load-spreading rule from 0.1 to 1.0 keeps all 8 in the best set.
- Runs are seeded, so results repeat exactly.

## Challenges

- **A rounding bug** dropped designs sitting exactly on the side-stretch limit. Fixing it changed the passing count from 124 to 127.
- **A paper that words one result two ways.** Ning's summary compares 30.7% with a shop insole, while the methods and results compare it with no insole. I lead with the heel result, which is clear.

## What I learned

Showing how sturdy a pick is matters as much as showing how good it looks, which is why the app offers a safer pick beside the biggest gain. Computer screening of insole lattices has been done with more machinery: Lu et al. (2025) combined finite element analysis with machine learning, and Zhang X. et al. (2025) added bench and gait tests. LatticeLab's part is a screen anyone can open and read.

## What's next

1. Print the 8 plus one 60° sample.
2. Compress them and measure side-stretch, stiffness and bounce-back, then fix or replace my estimates.
3. Run finite element analysis to see whether the order survives.
4. Only then measure in-shoe pressure against an ordinary honeycomb.

## Limits

- These are estimates from a flat model with assumed rules and materials. Nothing was printed or worn, and this is not medical advice.
- The ranking depends on assumptions. The pressure gap comes largely from my spreading rule (0.3 to 0.7 moves 23.8% between 16.3% and 30.1%). With a stiffness exponent of 1.5 or 3 instead of 2, none of the 8 stay in the best set, and foot load from 100 to 400 kPa keeps 1 to 4.
- Both Zhang studies measured lower pressure at 60° than at 75°. My model ranks 75° higher, so the first print run includes a 60° sample.
- Scoring does not use the published stiffness formula. With it, designs 1, 3, 4 and 5 would squash past the 30% limit.

## Attribution

Solo simulation project by Aaron Qin. Thermyx, a team smart-insole project, was inspiration only; no team code or designs are used. Fonts are Archivo and IBM Plex Mono (SIL Open Font License). No code libraries. Hosted on Vercel.

## AI tools

The first version was built with Muse under my direction. This app, its added tests and its documents were built with Claude (Anthropic), also under my direction, including a separate Claude review that tried to break its claims. GPT gave design direction; no GPT image is used. The narration in the demo video is a voice made with ElevenLabs.

## References

- Gibson LJ, Ashby MF, Schajer GS, Robertson CI. The mechanics of two-dimensional cellular materials. Proc. R. Soc. Lond. A, 1982, 382:25. https://doi.org/10.1098/rspa.1982.0087
- Gibson LJ, Ashby MF. Cellular Solids, 2nd ed. Cambridge University Press, 1997. ISBN 978-0-521-49911-8
- Lakes R. Foam structures with a negative Poisson's ratio. Science, 1987, 235:1038. https://doi.org/10.1126/science.235.4792.1038
- Masters IG, Evans KE. Models for the elastic deformation of honeycombs. Composite Structures, 1996, 35:403. https://doi.org/10.1016/S0263-8223(96)00054-2
- Zhang J, et al. Efficacy of auxetic lattice structured shoe sole in advancing footwear comfort. Front. Public Health, 2024, 12:1412518. https://doi.org/10.3389/fpubh.2024.1412518
- Zhang J, et al. Pressure-reducing design of 3D-printed diabetic shoe midsole utilizing auxetic lattice structure. Applied Sciences, 2024, 14:5291. https://doi.org/10.3390/app14125291
- Ning K, Kwan MY, Yick KL. Design, mechanical evaluation, and wear trial of 3D printed insole for plantar off-loading in older adults with diabetes. Gait & Posture, 2026, 125:110102. https://doi.org/10.1016/j.gaitpost.2026.110102
- Lu Z, et al. Parametric cushioning lattice insole based on finite element method and machine learning. J. Biomech., 2025, 184:112674. https://doi.org/10.1016/j.jbiomech.2025.112674
- Zhang X, et al. An auxetic insole design with reverse graded-stiffness. Proc. IMechE Part H, 2025, 239:666. https://doi.org/10.1177/09544119251350412
