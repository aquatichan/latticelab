/* Compare: model control, a design from the screen, and one measured study, with what differs. */
(function (global) {
  "use strict";
  var LL = global.LL, L = global.LatticeLab, ui = LL.ui, el = ui.el;
  var SCALE = 60; // percent at full bar width

  LL.pages.compare = {
    title: "Compare",
    mount: function (root, store) {
      var S = LL.data.screen(), f = S.facts;
      var control = L.benchmarkCheck().control;

      function toggle(value, text) {
        return el("button", { type: "button", "data-src": value, text: text,
          on: { click: function () { store.set({ compare: value }); } } });
      }
      function barRow(cls, name, note) {
        var bar = el("i", { class: cls }), val = el("b", { class: "num" }), label = el("span", { text: name }), sub = el("small", { text: note });
        return { root: el("li", {}, [el("div", {}, [label, sub]), el("span", { class: "track" }, [bar]), val]), label: label, sub: sub,
          set: function (v, text) {
            bar.style.width = (100 * Math.max(0, Math.min(SCALE, v || 0)) / SCALE) + "%";
            val.textContent = text;
          } };
      }
      function fixedRow(cls, name, note, v) { var r = barRow(cls, name, note); r.set(v, v + "%"); return r.root; }
      var cuts = S.frontier.map(function (d) { return d.reductionPct; });
      var lo = Math.min.apply(null, cuts).toFixed(1), hi = Math.max.apply(null, cuts).toFixed(1);
      var pModel = barRow("aux", "", "");
      var note = el("p", { class: "fine", role: "status" });
      function chart(title, sub, rows) {
        return [el("h2", { text: title }), el("p", { class: "fine", text: sub }), el("ul", { class: "versus" }, rows)];
      }

      root.appendChild(el("section", { class: "page compare" }, [
        el("h1", { tabindex: "-1", text: "What other studies found." }),
        el("p", { class: "lead", text: "Auxetic insoles have lowered foot pressure in published work. Each chart below uses a different part, method and starting point, so none of them proves our numbers." }),
        el("div", { class: "toggle", role: "group", "aria-label": "Design to show" }, [
          toggle("selected", "Your pick"), toggle("best", "Lowest pressure of the 8")
        ])
      ].concat(
        chart("Our model: our 8 cut peak pressure " + lo + "% to " + hi + "%",
          "Computer estimate. Flat (2D) formula, compared with a simulated ordinary honeycomb. All bars on this page: % lower peak pressure, scale 0 to " + SCALE + "%.",
          [pModel.root]),
        [note],
        chart("Simulated midsoles: 60° beat 75° in every region",
          "Zhang et al. 2024, Applied Sciences. These percentages come from a finite-element simulation of walking, not from measurement. The authors report checking the simulation against in-shoe pressure from 20 healthy adults, and those measurements were also lower at 60° than at 75°. Each compared with a 90° lattice midsole.",
          [fixedRow("study", "60°, ball of foot", "metatarsal heads", 19.68), fixedRow("ref", "75°, ball of foot", "metatarsal heads", 5.13),
           fixedRow("study", "60°, midfoot", "", 48.93), fixedRow("ref", "75°, midfoot", "", 27.13),
           fixedRow("study", "60°, heel", "", 55.25), fixedRow("ref", "75°, heel", "", 36.48)]),
        chart("Measured on people: with an auxetic heel pad, heel pressure fell more",
          "Ning et al. 2026, Gait & Posture. 23 older adults with diabetes, walking. The printed insole had an auxetic pad under the heel only, plus other layers. Both insoles compared with no insole.",
          [fixedRow("study", "Printed insole, heel", "auxetic pad here", 27.2), fixedRow("ref", "Shop insole, heel", "", 20.7)]),
        [el("p", { class: "fine", text: "Forefoot, where the printed insole had no auxetic pad: 30.7% against 24.6% for the shop insole. The paper’s summary words 30.7% as against the shop insole; its methods and results say against no insole." })],
        [el("p", {}, ["Where we disagree: our model prefers 75° over 60°. ", el("a", { href: "#/method", text: "Why" })]),
         el("p", { class: "fine" }, [el("a", { href: "https://doi.org/10.3390/app14125291", rel: "noopener", text: "Zhang et al., Applied Sciences 14, 5291 (2024)" }), " and ",
           el("a", { href: "https://doi.org/10.1016/j.gaitpost.2026.110102", rel: "noopener", text: "Ning et al., Gait & Posture 125, 110102 (2026)" })]),
         el("p", { class: "fine", text: "Our " + f.reductionPct.toFixed(1) + "% moves between " + f.reductionAcrossBetaPct[0].toFixed(1) + "% and " + f.reductionAcrossBetaPct[1].toFixed(1) +
           "% as we vary how much side-stretch is assumed to spread load." }),
         el("a", { class: "primary", href: "#/export", text: "Make the print sheet" })])));

      function update() {
        var st = store.get();
        var d = st.compare === "best" ? f.best.design : st.design;
        var info = LL.data.describe(d, LL.data.SCREEN_KPA);
        var p = info.status === "excluded" || info.status === "unscreened" ? null : info.state.proxies;
        root.querySelectorAll("[data-src]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.getAttribute("data-src") === st.compare));
        });
        pModel.label.textContent = (st.compare === "best" ? "Lowest pressure of the 8" : "Your pick") + ", simulated";
        pModel.sub.textContent = LL.card.plainName(d);
        if (!p) {
          pModel.set(0, "no estimate");
          note.textContent = ui.STATUS[info.status] + ". Pick a tested design to compare it.";
          return;
        }
        var cut = 100 * (1 - p.peakPressureKPa / control.peakPressureKPa);
        pModel.set(cut, cut >= 0 ? ui.pct(cut, 1) : ui.pct(-cut, 1) + " higher");
        note.textContent = info.status === "infeasible" ? "This design fails a limit, so do not rely on it." : "";
      }

      return {
        update: update,
        key: function (e) {
          if (e.key !== " ") return false;
          store.set({ compare: store.get().compare === "best" ? "selected" : "best" });
          return true;
        }
      };
    }
  };
})(window);
