/* Judge Tour: walks the demo path by driving the real controls. Captions quote the model. */
(function (global) {
  "use strict";
  var LL = global.LL;
  var el = LL.ui.el;
  var STEP_MS = 9000;

  function steps(store) {
    var s = LL.data.screen(), f = s.facts;
    var mid = s.frontier[4].design, best = f.best, sturdy = f.sturdy;
    var near = function (x) { return x.toFixed(0); };
    return [
      { route: "mission", text: "Stretch this insole pattern and it gets wider, unlike rubber.",
        run: function (p) { store.set({ design: mid, pressureKPa: 200 }); p.demo("stretch"); } },
      { route: "mission", text: "Press it, as a foot would, and the walls fold inward. Our estimate counts that as spreading the load.",
        run: function (p) { p.demo("compress"); } },
      { route: "lab", text: "Change the corner angle. Under 90° it widens when stretched; over 90° it narrows.",
        run: function (p) { p.demo("sweep"); } },
      { route: "frontier", text: f.combos + " combinations, " + f.excluded + " unbuildable, " + f.evaluated + " simulated, " + f.feasible + " passed, " + s.frontier.length + " best on pressure and bounce-back.",
        run: function () { store.set({ design: best.design, pressureKPa: 200 }); } },
      { route: "montecarlo", text: "The lowest-pressure pattern passes the limits in only " + near(100 * best.mc.feasibleFraction) + "% of 400 random tries.",
        run: function (p) { store.set({ design: best.design, pressureKPa: 200, seed: 42 }); p.demo("rain"); } },
      { route: "montecarlo", text: "This one passes every try, at " + sturdy.reductionPct.toFixed(1) + "% below an ordinary honeycomb instead of " + best.reductionPct.toFixed(1) + "%.",
        run: function (p) { store.set({ design: sturdy.design }); p.demo("rain"); } },
      { route: "compare", text: "Published auxetic insoles have lowered pressure too, on different parts and baselines. That is context for our " + best.reductionPct.toFixed(1) + "%, not proof.",
        run: function () { store.set({ design: best.design, compare: "selected" }); } },
      { route: "export", text: "What you take away: a sheet for one pattern and the order to print samples of the 8.",
        run: function () { store.set({ design: sturdy.design, pressureKPa: 200 }); } }
    ];
  }

  LL.tour = function (bar, store, navigate) {
    var list = null, at = 0, timer = 0, playing = false;

    function schedule() {
      clearTimeout(timer);
      if (playing && at < list.length - 1) timer = setTimeout(function () { show(at + 1); }, STEP_MS);
    }
    function button(text, on, disabled) {
      return el("button", { type: "button", text: text, disabled: !!disabled, "data-tour": text, on: { click: on } });
    }
    function render() {
      var held = bar.contains(document.activeElement) && document.activeElement.getAttribute("data-tour");
      bar.textContent = "";
      bar.appendChild(el("p", { "aria-live": "polite" }, [
        el("span", { class: "step", text: (at + 1) + " of " + list.length + "  " }), list[at].text
      ]));
      var pause = playing ? "Pause" : "Play";
      bar.appendChild(el("div", {}, [
        button("Back", function () { show(at - 1); }, at === 0),
        button(pause, function () { playing = !playing; render(); schedule(); }, at === list.length - 1),
        button("Next", function () { show(at + 1); }, at === list.length - 1),
        button("End tour", stop)
      ]));
      if (held) {
        var again = bar.querySelector('[data-tour="' + (held === "Play" || held === "Pause" ? pause : held) + '"]');
        if (again && !again.disabled) again.focus();
        else bar.querySelector('[data-tour="End tour"]').focus();
      }
    }
    function show(i) {
      at = Math.max(0, Math.min(list.length - 1, i));
      bar.hidden = false;
      document.body.classList.add("touring");
      render();
      navigate(list[at].route, function (page) { if (page) list[at].run(page); });
      schedule();
    }
    function start() {
      list = steps(store);
      // Under reduced motion the viewer drives the tour by hand.
      playing = !LL.ui.reducedMotion();
      show(0);
      bar.querySelector('[data-tour="Next"]').focus();
    }
    function stop() {
      if (bar.hidden) return;
      clearTimeout(timer);
      bar.hidden = true;
      bar.textContent = "";
      document.body.classList.remove("touring");
    }
    return { start: start, stop: stop };
  };
})(window);
