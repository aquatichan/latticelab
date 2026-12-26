/* Monte Carlo: 400 seeded draws of the selected design, then which of the 8 survive a shake. */
(function (global) {
  "use strict";
  var LL = global.LL, ui = LL.ui, el = ui.el;
  var MID = { alphaDeg: 65, tOverL: 0.08, hOverL: 1.5, material: "tpuFirm" };
  var IN = "#3d1fd1", OUT = "#8a8274", INK = "#17110d", BAND = "#e6e2f6";

  LL.pages.montecarlo = {
    title: "Monte Carlo",
    mount: function (root, store) {
      var data = LL.data, S = data.screen(), f = S.facts;
      var mc = null, cancel = null, progress = 1, drawnKey = "";

      var who = el("p", { class: "designText" });
      var canvas = el("canvas", { role: "img" });
      var stats = el("dl", { class: "pairs" }), rest = el("dl", { class: "pairs" });
      var seed = el("input", { type: "number", id: "seed", min: "0", max: "1000000000", step: "1" });
      seed.addEventListener("change", function () {
        var v = Math.floor(Number(seed.value));
        if (seed.value === "" || !(v >= 0 && v <= 1e9)) { seed.value = store.get().seed; return; }
        store.set({ seed: v });
      });
      var run = el("button", { type: "button", class: "primary", text: "Replay the 400 tries", on: { click: rain } });
      var empty = el("div", { class: "excluded", hidden: true });
      var body = el("div", { class: "rainWrap" }, [
        el("figure", {}, [canvas, el("figcaption", { class: "key fine" }, [
          el("span", { class: "k auxdeep", text: "try passes every limit" }),
          el("span", { class: "k abstain", text: "try fails a limit" }),
          el("span", { text: "each dot is one try; shading holds the middle 80%; line is the middle value" })
        ])]),
        el("div", { class: "side" }, [
          stats, run,
          ui.more("More numbers and settings", [
            rest,
            el("label", { for: "seed", text: "Random seed (same seed, same results)" }), seed,
            el("p", { class: "fine", text: "What we vary" }),
            el("ul", { class: "fine" }, LL.card.MC_RANGES.map(function (x) { return el("li", { text: x }); }))
          ])
        ])
      ]);

      // Print order: most often unbeaten first.
      var ranked = S.frontier.map(function (d, i) { return { d: d, n: i + 1 }; }).sort(function (a, b) {
        return b.d.stabilityAmongFrontier - a.d.stabilityAmongFrontier;
      });
      function bar(cls, v) { return el("i", { class: cls, style: "width:" + (100 * v) + "%" }); }
      var bars = el("ol", { class: "bars" }, ranked.map(function (o) {
        var r = o.d.result;
        return el("li", {}, [el("button", { type: "button", "data-key": data.key(o.d.design),
          on: { click: function () { store.set({ design: o.d.design }); } } }, [
          el("span", { class: "name" }, [o.n + ". " + LL.card.plainName(r), el("small", { text: r.alphaDeg + "° corners, t " + r.tOverL.toFixed(2) + ", h " + r.hOverL.toFixed(1) })]),
          el("span", { class: "track" }, [bar("among8", o.d.stabilityAmongFrontier), bar("among127", o.d.stabilityAmongFeasible)]),
          el("span", { class: "num", text: ui.pct(100 * o.d.stabilityAmongFrontier) + " | " + ui.pct(100 * o.d.stabilityAmongFeasible) })
        ])]);
      }));

      function numberOf(d) {
        var k = data.key(d.design), n = 0;
        S.frontier.forEach(function (x, i) { if (data.key(x.design) === k) n = i + 1; });
        return n;
      }
      function call(title, d, text) {
        return el("div", { class: "call" }, [
          el("h3", { text: title }),
          el("p", { text: "Design " + numberOf(d) + " (" + LL.card.plainName(d.design) + "). " + text }),
          el("button", { type: "button", text: "Show its tries", on: { click: function () {
            store.set({ design: d.design }); rain(); canvas.scrollIntoView({ block: "center" });
          } } })
        ]);
      }
      var lowest = Math.min.apply(null, S.frontier.map(function (d) { return d.stabilityAmongFrontier; }));
      var highest = Math.max.apply(null, S.frontier.map(function (d) { return d.stabilityAmongFrontier; }));

      root.appendChild(el("section", { class: "page mc" }, [
        el("h1", { tabindex: "-1", text: "What if our guesses are wrong?" }),
        el("p", { class: "lead", text: "Your pick, rerun 400 times with the material and shape nudged at random." }),
        who, empty, body,
        el("div", { class: "calls" }, [
          call("Best number, but fragile", f.best, f.best.reductionPct.toFixed(1) + "% lower pressure than an ordinary honeycomb. Only " +
            ui.pct(100 * f.best.mc.feasibleFraction) + " of tries pass."),
          call("Safer pick", f.sturdy, f.sturdy.reductionPct.toFixed(1) + "% lower pressure. " + ui.pct(100 * f.sturdy.mc.feasibleFraction) + " of tries pass.")
        ]),
        ui.more("How often each of the " + S.frontier.length + " stays among the best", [
          el("p", { class: "fine", text: "All 8 varied together, 300 times; higher is better. Thick bar: not beaten by the other 7 (" + ui.pct(100 * lowest) + " to " + ui.pct(100 * highest) +
            " of runs). Thin bar: not beaten by any of the " + f.feasible + " that passed. None wins every time." }),
          bars
        ])
      ]));

      function paint() {
        if (!mc) return;
        var dpr = global.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        var c = canvas.getContext("2d");
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        var peaks = mc.samples.map(function (s) { return s[0]; });
        var lo = Math.floor(Math.min.apply(null, peaks) / 5) * 5, hi = Math.ceil(Math.max.apply(null, peaks) / 5) * 5;
        if (hi - lo < 10) hi = lo + 10;
        var L0 = 14, R = w - 14, base = h - 40, top = 26;
        var x = function (v) { return L0 + (v - lo) / (hi - lo) * (R - L0); };
        var cols = Math.max(20, Math.floor((R - L0) / 12)), stack = [], placed = [];
        mc.samples.forEach(function (s) {
          var col = Math.min(cols - 1, Math.floor((s[0] - lo) / (hi - lo) * cols));
          stack[col] = (stack[col] || 0) + 1;
          placed.push([col, stack[col], s[2]]);
        });
        var tallest = Math.max.apply(null, stack.filter(Boolean));
        var colW = (R - L0) / cols, gap = Math.min(colW, (base - top) / tallest);
        var r = Math.max(1.2, Math.min(colW, gap) / 2 - 0.4);

        var q = mc.peakPressureKPa;
        c.fillStyle = BAND; c.fillRect(x(q.p10), top - 8, x(q.p90) - x(q.p10), base - top + 8);
        var t = progress * (placed.length + 40);
        placed.forEach(function (p, i) {
          var fall = Math.max(0, Math.min(1, (t - i) / 40));
          if (!fall) return;
          var y1 = base - (p[1] - 0.5) * gap;
          c.fillStyle = p[2] ? IN : OUT;
          c.beginPath();
          c.arc(L0 + (p[0] + 0.5) * colW, top + (y1 - top) * fall * fall, r, 0, 2 * Math.PI);
          c.fill();
        });
        c.fillStyle = INK;
        c.fillRect(x(q.median) - 1, top - 8, 2, base - top + 8);
        c.fillRect(L0, base, R - L0, 1.5);
        c.font = '500 12px "Plex Mono", monospace';
        c.textAlign = "center";
        var step = (hi - lo) > 40 && w < 520 ? 20 : (hi - lo) > 24 ? 10 : 5;
        for (var v = Math.ceil(lo / step) * step; v <= hi; v += step) c.fillText(v, x(v), base + 16);
        c.fillText("median " + q.median.toFixed(1), Math.max(60, Math.min(w - 60, x(q.median))), top - 14);
        c.textAlign = "right"; c.fillText("simulated peak pressure (kPa), lower is better", R, base + 33);
        c.textAlign = "left"; c.fillText("number of tries \u2191", L0, top - 14);
      }

      function rain() {
        if (cancel) cancel();
        if (!mc) return;
        progress = 0;
        cancel = ui.tween(1800, function (t) { progress = t; paint(); });
      }

      function update() {
        var st = store.get(), d = st.design, k = data.key(d);
        var info = data.describe(d, st.pressureKPa);
        mc = data.monteCarlo(d, st.pressureKPa, st.seed);
        who.textContent = ui.designText(d) + " at " + st.pressureKPa + " kPa. " + ui.STATUS[info.status] + ".";
        seed.value = st.seed;
        root.querySelectorAll("[data-key]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.getAttribute("data-key") === k));
        });
        empty.hidden = !!mc;
        body.hidden = !mc;
        empty.textContent = "";
        if (!mc) {
          empty.appendChild(el("h2", { text: "No draws for this design" }));
          empty.appendChild(el("p", { text: info.status === "excluded"
            ? "The analytic model is not credible here, so shaking it would only shake nonsense."
            : "The screen never scored angles above 90°, so there is nothing to shake." }));
          empty.appendChild(el("button", { type: "button", text: "Load the mid-frontier design", on: { click: function () {
            store.set({ design: MID });
          } } }));
          return;
        }
        stats.textContent = "";
        rest.textContent = "";
        var p = mc.peakPressureKPa, e = mc.energyReturnPct;
        [["Peak pressure, middle value (lower is better)", p.median.toFixed(1) + " kPa"],
          ["Middle 80% of tries", p.p10.toFixed(0) + "–" + p.p90.toFixed(0) + " kPa"],
          ["Bounce-back, middle value (higher is better)", ui.pct(e.median)],
          ["Middle 80% of tries", e.p10.toFixed(0) + "–" + ui.pct(e.p90)],
          ["Tries that pass every limit", ui.pct(100 * mc.feasibleFraction, 1)],
          ["Tries the model could calculate", mc.evaluated + " of " + mc.n]
        ].forEach(function (x, i) {
          var box = i === 0 || i === 4 ? stats : rest; // pressure and pass rate stay in view
          box.appendChild(el("dt", { text: x[0] })); box.appendChild(el("dd", { text: x[1] }));
        });
        canvas.setAttribute("aria-label", "Histogram of 400 draws. Median " + p.median.toFixed(1) + " kPa, 10th to 90th percentile " +
          p.p10.toFixed(0) + " to " + p.p90.toFixed(0) + " kPa, " + ui.pct(100 * mc.feasibleFraction, 1) + " inside the limits.");
        var now = [k, st.pressureKPa, st.seed].join();
        if (now !== drawnKey) { drawnKey = now; rain(); } else paint();
      }

      return {
        update: update,
        destroy: function () { if (cancel) cancel(); },
        demo: rain,
        key: function (e) { if (e.key === " ") { rain(); return true; } return false; }
      };
    }
  };
})(window);
