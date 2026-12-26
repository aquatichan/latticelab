/* Mission: pull the lattice, see the sign of nu, see the funnel. */
(function (global) {
  "use strict";
  var LL = global.LL, L = global.LatticeLab, D = LL.lattice, ui = LL.ui, el = ui.el;
  var MAX_PRESS = 0.30;

  LL.pages.mission = {
    title: "Mission",
    mount: function (root, store) {
      var facts = LL.data.screen().facts;
      // s > 0 is stretch (tension), s < 0 is press (compression), as a fraction of height.
      var s = 0, auto = !ui.reducedMotion(), frame = 0, started = null, stopTween = null, drag = null;
      var info = null;

      var canvas = el("canvas", { tabindex: "0", role: "img" });
      var nu = el("output", { class: "nu" });
      var nuSign = el("p", { class: "nuSign" });
      var what = el("p", { class: "what" });
      var range = el("input", { type: "range", id: "pull", min: "-30", max: "10", step: "1" });
      var pull = el("button", { type: "button", text: "Stretch", on: { click: function () { demo("stretch"); } } });
      var press = el("button", { type: "button", text: "Compress", on: { click: function () { demo("compress"); } } });

      function step(n, label) { return el("li", {}, [el("b", { class: "num", text: String(n) }), el("span", { text: label })]); }

      root.appendChild(el("section", { class: "page mission" }, [
        el("h1", { class: "anchor", tabindex: "-1", text: "Which shoe-insole patterns are worth 3D printing?" }),
        el("p", { class: "lead", text: "For people developing 3D-printed insoles: print and test " + facts.frontier.length + " shortlisted patterns instead of " + facts.evaluated + ". Start here: drag the pattern down to press it, up to stretch it." }),
        el("div", { class: "stage" }, [
          el("div", { class: "readout" }, [
            el("p", { class: "caption", text: "Side-stretch number" }), nu, nuSign
          ]),
          el("div", { class: "object" }, [
            el("div", { class: "hold" }, [canvas]),
            el("div", { class: "modes" }, [
              pull,
              el("label", { for: "pull", class: "sr", text: "Load: negative compresses, positive stretches" }), range,
              press
            ]),
            what
          ]),
          el("div", { class: "which" }, [
            el("p", {}, [el("a", { href: "#/lab", text: "Try a different shape" })]),
            el("p", { class: "fine", text: "Below zero means it gets wider when stretched, unlike rubber." })
          ])
        ]),
        el("div", { class: "base" }, [
          el("ol", { class: "funnel", "aria-label": "Screening funnel" }, [
            step(facts.combos, "combinations"), step(facts.evaluated, "could be built"),
            step(facts.feasible, "passed the limits"), step(facts.frontier.length, "best trade-offs")
          ]),
          el("div", { class: "act" }, [
            el("a", { class: "primary", href: "#/frontier", text: "See the best " + facts.frontier.length }),
            el("p", { class: "fine", text: "Best simulated result: " + facts.reductionPct.toFixed(1) +
              "% lower peak pressure than an ordinary honeycomb in the same model (" + facts.bestPeakKPa.toFixed(0) + " vs " +
              facts.controlPeakKPa.toFixed(0) + " kPa; lower is better)." })
          ])
        ])
      ]));

      function maxStretch(theta) { return theta === 0 ? 0.15 : Math.min(L.maxStretch(theta), 0.25); }

      function draw() {
        var d = info.design, theta = info.state.thetaDeg;
        var excluded = info.status === "excluded";
        var load = excluded ? 0 : s;
        var k = L.squeeze(theta, d.hOverL, -load);
        var rest = D.bounds(D.ribs(theta, d.hOverL));
        var top = maxStretch(theta);
        var widest = Math.max(1, L.squeeze(theta, d.hOverL, -top).widthScale, L.squeeze(theta, d.hOverL, MAX_PRESS).widthScale);
        var flat = theta === 0;
        var wider = k.widthScale > 1.004 ? "out" : k.widthScale < 0.996 ? "in" : null;
        D.draw(canvas, {
          thetaDeg: k.thetaDeg, hOverL: d.hOverL, tOverL: d.tOverL,
          scaleX: flat ? k.widthScale : 1, scaleY: flat ? k.heightScale : 1,
          frame: { hw: rest.hw * widest, hh: rest.hh * (1 + top) }, ghost: rest, grips: true,
          arrows: { x: wider, y: Math.abs(load) < 0.004 ? null : load > 0 ? "out" : "in" },
          colors: ui.colors(info.band)
        });
        var tall = Math.round(100 * Math.abs(load)), wide = Math.round(100 * Math.abs(k.widthScale - 1));
        var verb = k.widthScale > 1 ? "wider" : "narrower";
        what.textContent = excluded ? "The model excludes this geometry: its ribs would collide."
          : tall === 0 ? "At rest. Stretch it or press it."
          : load > 0 ? "Stretched " + tall + "% taller: " + wide + "% " + verb + "." +
            (s >= top - 0.002 && !flat ? " The ribs are straight, so it stops here." : "")
          : "Pressed " + tall + "% shorter: " + wide + "% " + verb + "." +
            (verb === "narrower" ? " The cells fold in and densify under the load." : " The material bulges sideways.");
        range.value = String(Math.round(load * 100));
        range.setAttribute("aria-valuetext", what.textContent);
        canvas.setAttribute("aria-label", "Lattice, " + ui.designText(d) + ". " + what.textContent);
        pull.setAttribute("aria-pressed", String(load > 0.004));
        press.setAttribute("aria-pressed", String(load < -0.004));
      }

      function halt() {
        auto = false;
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        if (stopTween) stopTween();
        stopTween = null;
      }
      function set(v) {
        var top = maxStretch(info.state.thetaDeg);
        s = Math.max(-MAX_PRESS, Math.min(top, v));
        draw();
      }
      function demo(which) {
        halt();
        var from = s, to = which === "stretch" ? maxStretch(info.state.thetaDeg) : -0.2;
        stopTween = ui.tween(900, function (t) { set(from + (to - from) * t); });
      }
      // Until someone touches it, the lattice slowly pulls and lets go.
      function breathe(now) {
        if (!auto) return;
        if (started === null) started = now;
        var t = ((now - started) % 4200) / 4200;
        s = maxStretch(info.state.thetaDeg) * (0.5 + 0.5 * Math.cos(2 * Math.PI * t));
        draw();
        frame = requestAnimationFrame(breathe);
      }

      range.addEventListener("input", function () { halt(); set(Number(range.value) / 100); });
      canvas.addEventListener("pointerdown", function (e) {
        halt();
        drag = { y: e.clientY, s: s };
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener("pointermove", function (e) {
        if (drag) set(drag.s + (drag.y - e.clientY) / Math.max(200, canvas.clientHeight) * 0.6);
      });
      ["pointerup", "pointercancel"].forEach(function (t) { canvas.addEventListener(t, function () { drag = null; }); });

      var last = "";
      function update() {
        var st = store.get();
        var described = LL.data.describe(st.design, st.pressureKPa);
        info = { design: st.design, state: described.state, status: described.status, band: LL.data.band(described.state) };
        document.body.dataset.field = info.band;
        var top = maxStretch(info.state.thetaDeg);
        range.max = String(Math.round(top * 100));
        nu.textContent = ui.nuText(info.state.nu12);
        nuSign.textContent = info.status === "excluded" ? "no prediction"
          : info.band === "abstain" ? "too extreme to trust"
          : info.state.nu12 < 0 ? "below zero: widens when stretched" : "above zero: narrows when stretched";
                var k = LL.data.key(st.design);
        if (k !== last) { last = k; if (!auto) s = top * 0.9; }
        draw();
      }

      return {
        update: function () {
          update();
          if (auto && !frame) frame = requestAnimationFrame(breathe);
        },
        destroy: halt,
        demo: demo,
        key: function (e) {
          if (e.key === "ArrowUp") { halt(); set(s + 0.02); return true; }
          if (e.key === "ArrowDown") { halt(); set(s - 0.02); return true; }
          if (e.key === " ") { demo(s > 0 ? "compress" : "stretch"); return true; }
          return false;
        }
      };
    }
  };
})(window);
