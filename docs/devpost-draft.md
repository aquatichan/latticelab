# LatticeLab: Which Insole Pattern Should You Print First?

**Research prototype. Computer estimates only.** Nothing has been printed or tested on a person, and this is not medical advice. LatticeLab orders a short list of lattice designs for someone to print and test.

**Try it:** https://latticelab-virid.vercel.app  
**Code:** https://github.com/aquatichan/latticelab  
**Track:** Computational Materials Science

## Inspiration

Ning and colleagues (Gait & Posture, 2026) write that up to 15% of people with diabetes are at risk of a foot ulcer, and that insoles help by spreading pressure. 3D printing lets an insole have an inner lattice whose shape changes how it behaves.

Some lattices are "auxetic": stretch them and they get wider, press them and they pull inward. Published work suggests this can help. In two 2024 studies by Zhang and colleagues, auxetic soles with a 60° cell angle measured lower in-shoe peak pressure than 75° ones. In Ning's wear trial with 23 older adults with diabetes, a printed insole with an auxetic heel pad lowered heel pressure by 27.2% against no insole, while a shop insole lowered it by 20.7%.

The trouble is the number of choices. Angle, wall thickness, wall length and material multiply quickly. Picture someone developing a printed insole with the time and material to print only a handful of samples. "Are auxetic lattices good?" is not their question. Theirs is **"Which patterns do I print first?"**

## What it does

LatticeLab screens 315 combinations in the browser and returns a short list, an order to print it in, and the reasons.

Open the live demo:

- **Start:** drag a lattice and watch it widen and narrow, with the funnel 315 → 300 → 127 → 8 (tried, pass the collision rule, inside the limits, best trade-offs).
- **Try a shape:** move angle, walls, material and foot load. Past 90° it narrows when stretched, like an ordinary honeycomb.
- **Best 8:** every design on one chart, failures with their reason, and the 8 that no passing design beats on both estimated peak pressure and bounce-back.
- **Stress test:** 400 reruns with nudged assumptions. The lowest-pressure design passes only 55%; a safer one passes 100%.
- **Real study** and **How it works:** published results, where my model disagrees, and which rules are mine.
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

## Evaluation

No measured data exists for these designs, so this checks the screen against itself. It cannot show that they work on a foot.

**Main metric:** estimated peak pressure under a 200 kPa load. Lower is better.

**Baseline:** an ordinary (90°) honeycomb scored by the same model. The main one is a PU honeycomb at 203.7 kPa. As a check against a weak baseline, I also compared all 26 ordinary honeycombs that pass the limits.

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

**What this means:**

- Design 1 reads 23.8% below the PU baseline, and 22.7% to 24.5% below any of the 26 passing honeycombs.
- Design 1 is also fragile. Design 7 gives up some pressure (15.4% below the baseline) and passes every try.
- The print order starts with design 4, which stays among the best of the 8 most often (66% of 300 shaken runs).
- The gap over the baseline comes largely from my spreading rule. Varying its strength from 0.3 to 0.7 moves the 23.8% between 16.3% and 30.1%. Set it to zero and every auxetic design reads exactly 200 kPa.

**How much the list depends on my assumptions:**

| What I changed | How many of the 8 stay in the best set |
|---|---|
| Spreading strength from 0.1 to 1.0 | all 8 |
| Stiffness exponent 2.5 instead of 2 | 1 |
| Stiffness exponent 1.5 or 3 | 0 |
| Foot load from 100 to 400 kPa | 1 to 4 |

## Where it fails

- **The ranking is not robust.** One assumed number, the stiffness exponent, can replace the whole list. The random runs do not vary it.
- **It does not use the published stiffness formula for scoring.** With that formula, designs 1, 3, 4 and 5 would squash past the 30% limit.
- **It disagrees with measurements on 60°.** Both Zhang studies measured lower pressure at 60° than at 75°. My model ranks 75° higher because it gives 60° a weaker side-stretch. I have not resolved this.
- **The collision check is incomplete.** 9 of the 127 passing designs have walls closer than their own thickness. None of the 8 do.
- **Small-movement maths is stretched.** Side-stretch formulas meant for small movements are used where some designs squash about 27%.
- **Bounce-back says little about shape.** It mostly reflects the assumed material. Ning measured 73.5% energy loss in an auxetic heel-pad sample, so shape may matter more than I assume.
- **The geometry is flat.** No 3D shape, foot, shoe, fatigue or print defects.

## Who benefits, and who could be harmed

**Who benefits:** students, researchers and small teams developing printed insoles who want a readable first pass before spending material, and anyone learning how auxetic structures behave.

**Who could be harmed:** people with diabetes, if a number here were taken as proof that an insole protects a foot. A shortlist could also steer someone away from a better design, such as a 60° one, so the next test includes one.

**Material and sustainability:** printing fewer samples could save material and time, but I have not measured that and did no life-cycle study. The 8 work out to about 20 to 32 g per sole layer in the model.

## Challenges

- **A rounding bug** dropped designs sitting exactly on the side-stretch limit. Fixing it changed the passing count from 124 to 127.
- **A paper that words one result two ways.** Ning's summary compares 30.7% with a shop insole, while the methods and results compare it with no insole. That result was also at the forefoot, where their insole had no auxetic pad, so I lead with the heel result instead.
- **Saying less.** A skeptical review found I had understated the 60° evidence and overstated the ranking. I corrected both.

## What I learned

A trade-off chart can look precise while resting on one assumed number, so showing that sensitivity is more useful than naming a winner. Computer screening of insole lattices is also not new. Lu et al. (2025) combined finite element analysis with machine learning, and Zhang X. et al. (2025) added bench and gait tests. Both go further. LatticeLab's part is a small screen you can read.

## What's next

1. Print the 8 plus one 60° sample.
2. Compress them and measure side-stretch, stiffness and bounce-back, then fix or replace my estimates.
3. Run finite element analysis to see whether the order survives.
4. Only then measure in-shoe pressure against an ordinary honeycomb.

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
