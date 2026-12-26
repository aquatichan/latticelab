/* Method: the equations, what is literature, what is ours, limits, sources, next tests. */
(function (global) {
  "use strict";
  var LL = global.LL, L = global.LatticeLab, ui = LL.ui, el = ui.el;

  var TH = "<mi>θ</mi>", HL = "<mrow><mi>h</mi><mo>/</mo><mi>l</mi></mrow>";
  var SUM = "<mrow><mo>(</mo>" + HL + "<mo>+</mo><mi>sin</mi>" + TH + "<mo>)</mo></mrow>";
  var T3 = "<msup><mrow><mo>(</mo><mi>t</mi><mo>/</mo><mi>l</mi><mo>)</mo></mrow><mn>3</mn></msup>";
  function frac(a, b) { return "<mfrac><mrow>" + a + "</mrow><mrow>" + b + "</mrow></mfrac>"; }
  function sub(a, b) { return "<msub><mi>" + a + "</mi><mn>" + b + "</mn></msub>"; }
  function math(x) { return '<math display="block">' + x + "</math>"; }

  var EQUATIONS = [
    math(sub("ν", "12") + "<mo>=</mo>" + frac("<msup><mi>cos</mi><mn>2</mn></msup>" + TH, SUM + "<mi>sin</mi>" + TH)),
    math(frac(sub("E", "1"), "<msub><mi>E</mi><mi>s</mi></msub>") + "<mo>=</mo>" + frac(T3 + "<mi>cos</mi>" + TH, SUM + "<msup><mi>sin</mi><mn>2</mn></msup>" + TH)),
    math(frac(sub("E", "2"), "<msub><mi>E</mi><mi>s</mi></msub>") + "<mo>=</mo>" + T3 + frac(SUM, "<msup><mi>cos</mi><mn>3</mn></msup>" + TH)),
    math("<msub><mi>ρ</mi><mtext>rel</mtext></msub><mo>=</mo>" + frac("<mrow><mo>(</mo><mi>t</mi><mo>/</mo><mi>l</mi><mo>)</mo><mo>(</mo>" + HL + "<mo>+</mo><mn>2</mn><mo>)</mo></mrow>", "<mn>2</mn><mi>cos</mi>" + TH + SUM))
  ];

  LL.pages.method = {
    title: "Method",
    mount: function (root, store) {
      var f = LL.data.screen().facts;
      var cellBox = el("figure", { class: "bigCell" });
      var cellCap = el("p", { class: "fine" });
      var maths = el("div", { class: "maths" });
      maths.innerHTML = EQUATIONS.join(""); // static markup defined above

      function list(items) { return el("ul", {}, items.map(function (x) { return el("li", { text: x }); })); }
      var mats = Object.keys(L.MATERIALS).map(function (k) {
        var m = L.MATERIALS[k];
        return LL.card.materialName(k) + ": Es " + m.Es_MPa + " MPa, hysteresis " + m.hyst + ", density " + m.density + " kg/m³";
      });
      var D = L.DEFAULTS;

      root.appendChild(el("section", { class: "page method" }, [
        el("h1", { tabindex: "-1", text: "What comes from research, and what we assumed." }),
        el("p", { class: "lead", text: "The equations below are published. The material values, foot pressure and scoring rules are our own assumptions. This page is the technical detail." }),
        el("div", { class: "intro" }, [
          el("div", {}, [cellBox, cellCap]),
          el("div", {}, [
            el("h2", { text: "Honeycomb relations (Gibson and Ashby)" }), maths,
            el("p", { text: "h ribs lie across the load, inclined ribs of length l sit at θ from it, t is rib thickness. Our mapping: cell angle α, with θ = α − 90°. So α below 90° is re-entrant and ν is negative. It is not claimed to match any paper’s cell geometry." }),
            el("p", { text: "At θ = 0 (the 90° control) these relations are singular, so the control uses an assumed ν of +0.30." })
          ])
        ]),

        el("h2", { text: "Reading the Start page" }),
        list([
          "Side-stretch number: Poisson’s ratio, ν. Below zero the pattern gets wider when stretched and narrower when pressed.",
          "The dashed box is the resting shape. The drawing is a simplified illustration; the number is for small movements.",
          "Violet: widens when stretched. Orange: narrows, like rubber. Grey: the formula can’t be trusted.",
          "Material values are assumed examples."
        ]),

        el("h2", { text: "Why 60° is missing from the best 8" }),
        el("p", { text: "No limit removes it: " + LL.data.screen().feasible.filter(function (r) { return r.alphaDeg === 60; }).length + " of the 45 designs at 60° pass. They simply score lower. At the same wall lengths, 60° has a weaker side-stretch than 75° (−1.0 against −2.1 with the longest flat walls), and our pressure estimate rewards side-stretch. Zhang et al. (Applied Sciences, 2024) simulated 3D midsoles and found 60° better than 75°. Our flat model disagrees, so a 60° sample belongs in the first physical test." }),

        el("h2", { text: "The screen" }),
        list([
          f.combos + " combinations: 7 angles × 5 t/l × 3 h/l × 3 materials.",
          f.excluded + " excluded because h/l + sin θ is under 0.35 (all at α 45°, h/l 1.0).",
          f.evaluated + " evaluated, including the 90° controls.",
          f.feasible + " inside the limits: strain 2% to 30%, relative density at most 0.35, |ν| at most 3.",
          f.frontier.length + " on the Pareto frontier: none of the " + f.feasible + " has both a lower peak-pressure proxy and a higher energy-return proxy."
        ]),

        el("h2", { text: "Proxies: our constructions" }),
        list([
          "Strain = load ÷ (Es·ρ_rel²). This is a foam-scaling assumption, not the honeycomb (t/l)³ relation above.",
          "Spreading = 1 + β·min(|ν|, 2)·min(strain, 0.30) for auxetic designs, 1 − 0.3·min(ν, 2)·min(strain, 0.30) otherwise.",
          "Peak-pressure proxy = applied pressure ÷ spreading. Under load, re-entrant cells fold inward and densify beneath the foot; the proxy counts that as load spreading.",
          "Energy-return proxy = (1 − hysteresis), penalized past 15% strain."
        ]),

        el("h2", { text: "Ledger" }),
        el("div", { class: "ledger" }, [
          el("div", {}, [el("h3", { text: "From the literature" }), list([
            "ν₁₂, E₁, E₂ and relative density of the re-entrant honeycomb",
            "Stiffness in the plane scales with (t/l)³ (shown here, not used in scoring)",
            "The design angles 60°, 75°, 90° with a PU control (Zhang et al.)",
            "30.7% lower forefoot peak pressure and 19.7% more midfoot contact than no insole (Ning et al.; whole insole, with no auxetic pad at the forefoot)"
          ])]),
          el("div", {}, [el("h3", { text: "Ours, illustrative" }), list(mats.concat([
            "Applied pressure " + D.pressureKPa + " kPa, sole area " + D.soleAreaCm2 + " cm², layer " + D.soleThicknessCm.toFixed(1) + " cm",
            "Stiffness exponent " + D.foamExponent + ", spreading coefficient β " + D.spreadingBeta + ", |ν| cap " + D.nuCap.toFixed(1) + " in the proxy",
            "Control ν +0.30, the α to θ mapping, the strain and density limits",
            "Monte Carlo ranges: " + LL.card.MC_RANGES.slice(0, 6).join("; ")
          ]))])
        ]),
        el("p", { text: "Absolute proxy values move with the illustrative entries. The claim is the shape of the frontier, the ranking inside this model, and how stable it is." }),

        el("h2", { text: "Limits" }), list(LL.card.LIMITS),

        el("h2", { text: "Weak points found in review" }),
        list([
          "Scoring does not use the published stiffness formula. With it, designs 1, 3, 4 and 5 would squash past the 30% limit.",
          "The pressure ranking rests on our own spreading rule. With the stiffness exponent at 1.5 or 3 instead of 2, none of the 8 stay in the best set.",
          "The 8 also change with foot load: 1 to 4 of them stay in the best set between 100 and 400 kPa.",
          "The wall-collision check is incomplete: 9 of the 127 that pass have walls closer than their own thickness. None of the 8 do.",
          "Side-stretch uses small-movement formulas, but several designs squash by about 27%.",
          "Bounce-back mostly reflects the assumed material value. Ning et al. measured 73.5% energy loss in an auxetic heel-pad sample, so structure may matter."
        ]),

        el("h2", { text: "Next tests that could prove this wrong" }),
        el("ol", {}, [
          "Print the 8 and one 60° sample, then compress them and measure side-stretch, stiffness and bounce-back.",
          "Finite-element runs on the 8, to see whether the ranking survives stretching and hinging.",
          "Pedobarography at 60°, 75°, 90° against a PU control, following Zhang et al."
        ].map(function (x) { return el("li", { text: x }); })),

        el("h2", { text: "Sources" }),
        el("ol", { class: "sources" }, LL.card.CITATIONS.map(function (c) {
          return el("li", {}, [
            c.text + " ",
            c.doi ? el("a", { href: "https://doi.org/" + c.doi, rel: "noopener", text: "DOI: " + c.doi }) : null,
            el("div", { class: "fine", text: "Used for: " + c.use })
          ]);
        })),
        el("a", { class: "primary", href: "#/export", text: "Export the selected design" })
      ]));

      return {
        update: function () {
          var d = store.get().design;
          cellBox.textContent = "";
          cellBox.appendChild(ui.cell(d, true));
          cellCap.textContent = "One cell of your selected design: " + ui.designText(d) + ".";
        }
      };
    }
  };
})(window);
