/* Lattice Lab: change the geometry, watch nu and the proxies recompute from model.js. */
(function (global) {
  "use strict";
  var LL = global.LL, L = global.LatticeLab, D = LL.lattice, ui = LL.ui, el = ui.el;
  var A0 = 45, A1 = 120, LIT = [60, 75, 90];
  var MID = { alphaDeg: 65, tOverL: 0.08, hOverL: 1.5, material: "tpuFirm" };

  LL.pages.lab = {
    title: "Lattice Lab",
    mount: function (root, store) {
      var stop = null;

      function patch(p) {
        var d = store.get().design, next = {};
        Object.keys(d).forEach(function (k) { next[k] = k in p ? p[k] : d[k]; });
        store.set({ design: next });
      }

      var canvas = el("canvas", { role: "img", tabindex: "0" });
      var caption = el("p", { class: "what" });
      var apply = el("input", { type: "checkbox", id: "applyLoad" });
      apply.addEventListener("change", function () { store.set({ applyLoad: apply.checked }); });

      var alpha = ui.slider({ id: "alpha", label: "Corner angle (α)", min: A0, max: A1, step: 1,
        format: function (v) { return v + "°"; }, onInput: function (v) { patch({ alphaDeg: v }); } });
      var zones = el("div", { class: "zones", "aria-hidden": "true" });
      var marks = el("div", { class: "marks" }, LIT.map(function (a) {
        return el("button", {
          type: "button", "data-alpha": a, style: "--at:" + ((a - A0) / (A1 - A0)), text: a + "°",
          "aria-label": "Set α to " + a + " degrees, a literature design point",
          on: { click: function () { patch({ alphaDeg: a }); } }
        });
      }));

      var t = ui.slider({ id: "tl", label: "Wall thickness, relative to wall length (t/l)", min: 0.08, max: 0.20, step: 0.01,
        format: function (v) { return (+v).toFixed(2); }, onInput: function (v) { patch({ tOverL: v }); } });
      var h = ui.slider({ id: "hl", label: "Flat wall vs slanted wall length (h/l)", min: 1, max: 2, step: 0.1,
        format: function (v) { return (+v).toFixed(1); }, onInput: function (v) { patch({ hOverL: v }); } });
      var load = ui.slider({ id: "load", label: "Foot pressure on it (assumed)", min: 100, max: 350, step: 10,
        format: function (v) { return v + " kPa"; }, onInput: function (v) { store.set({ pressureKPa: v }); } });
      var material = el("select", { id: "material" }, Object.keys(L.MATERIALS).map(function (k) {
        return el("option", { value: k, text: LL.card.materialName(k) });
      }));
      material.addEventListener("change", function () { patch({ material: material.value }); });

      var nu = el("output", { class: "nu" });
      var nuSign = el("p", { class: "nuSign" });
      var readout = el("dl", { class: "pairs" }), extra = el("dl", { class: "pairs" });
      var excluded = el("div", { class: "excluded", role: "status", hidden: true });

      root.appendChild(el("section", { class: "page lab" }, [
        el("h1", { tabindex: "-1" }, ["Change the shape. Watch how it stretches."]),
        el("div", { class: "bench" }, [
          el("div", { class: "object", "data-field": "" }, [
            el("div", { class: "hold" }, [canvas]),
            el("div", { class: "under" }, [
              el("label", { class: "check", for: "applyLoad" }, [apply, "Press it with that foot pressure"]),
              caption
            ])
          ]),
          el("div", { class: "numbers" }, [
            el("p", { class: "caption", text: "Side-stretch number (Poisson’s ratio, ν)" }), nu, nuSign, excluded, readout, ui.more("More numbers", [extra]),
            el("a", { class: "primary", href: "#/frontier", text: "Compare with the others" })
          ]),
          el("div", { class: "angle" }, [
            alpha.root, zones, marks,
            el("p", { class: "key fine" }, [
              el("span", { class: "k auxdeep", text: "widens a lot" }), el("span", { class: "k aux", text: "widens a little" }),
              el("span", { class: "k con", text: "narrows when stretched" }), el("span", { class: "k abstain", text: "can’t be trusted" })
            ]),
            ui.more("About these angles", [el("p", { class: "fine", text: "Under 90° the side walls fold inward (re-entrant), so the pattern widens when stretched. 60°, 75° and 90° were printed by Zhang et al.; their soles are 3D, this model is flat." })])
          ]),
          el("div", { class: "knobs" }, [
            ui.more("Walls, plastic and foot load", [t.root, h.root,
              el("div", {}, [el("label", { for: "material", text: "Plastic (assumed properties)" }), material]),
              load.root])
          ])
        ])
      ]));

      function paintZones(st) {
        var runs = [];
        for (var a = A0; a <= A1; a++) {
          var d = { alphaDeg: a, tOverL: st.design.tOverL, hOverL: st.design.hOverL, material: st.design.material };
          var r = LL.data.band(L.stateAt(d, st.pressureKPa));
          if (runs.length && runs[runs.length - 1].r === r) runs[runs.length - 1].n++;
          else runs.push({ r: r, n: 1 });
        }
        // Each end angle owns half a step, so widths total the slider's range.
        runs[0].n -= 0.5; runs[runs.length - 1].n -= 0.5;
        zones.textContent = "";
        runs.forEach(function (z) {
          zones.appendChild(el("i", { "data-r": z.r, style: "width:" + (100 * z.n / (A1 - A0)) + "%" }));
        });
      }

      function row(k, v, box) { box = box || readout; box.appendChild(el("dt", { text: k })); box.appendChild(el("dd", { text: v })); }

      function update() {
        var st = store.get(), d = st.design;
        var info = LL.data.describe(d, st.pressureKPa), s = info.state, p = s.proxies;
        var band = LL.data.band(s), isOut = info.status === "excluded";

        root.querySelector(".object").setAttribute("data-field", band);
        alpha.set(d.alphaDeg); t.set(d.tOverL); h.set(d.hOverL); load.set(st.pressureKPa);
        material.value = d.material;
        apply.disabled = isOut || s.strain === null;
        apply.checked = st.applyLoad && !apply.disabled;
        paintZones(st);
        marks.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", String(+b.getAttribute("data-alpha") === d.alphaDeg));
        });

        var press = st.applyLoad && !apply.disabled ? Math.min(s.strain, 0.30) : 0;
        var k = L.squeeze(s.thetaDeg, d.hOverL, press);
        var rest = D.bounds(D.ribs(s.thetaDeg, d.hOverL));
        var flat = s.thetaDeg === 0;
        D.draw(canvas, {
          thetaDeg: k.thetaDeg, hOverL: d.hOverL, tOverL: d.tOverL,
          scaleX: flat ? k.widthScale : 1, scaleY: flat ? k.heightScale : 1,
          frame: { hw: rest.hw * Math.max(1, k.widthScale), hh: rest.hh },
          ghost: press ? rest : null, grips: !!press,
          arrows: press ? { x: k.widthScale < 0.996 ? "in" : k.widthScale > 1.004 ? "out" : null, y: "in" } : null,
          colors: ui.colors(band)
        });
        caption.textContent = isOut ? "Drawn to show why: the ribs run into each other."
          : press ? "Under " + st.pressureKPa + " kPa: strain " + ui.pct(100 * s.strain) +
            (s.strain > 0.30 ? " (drawing stops at 30%)." : ", " + (k.widthScale < 1 ? "narrows " : "widens ") + ui.pct(100 * Math.abs(k.widthScale - 1)) + ".")
          : "Rest shape, redrawn from θ = " + ui.fixed(s.thetaDeg, 0) + "°.";
        canvas.setAttribute("aria-label", "Lattice, " + ui.designText(d) + ". " + caption.textContent +
          " Left and right arrows change the cell angle.");

        nu.textContent = ui.nuText(s.nu12);
        nuSign.textContent = isOut ? "no prediction"
          : band === "abstain" ? "too extreme to trust (beyond ±3)"
          : d.alphaDeg === 90 ? "ordinary honeycomb for comparison (assumed +0.30)"
          : s.nu12 < 0 ? "below zero: widens when stretched" : "above zero: narrows when stretched";

        excluded.hidden = info.status !== "excluded" && info.status !== "infeasible";
        excluded.textContent = "";
        if (!excluded.hidden) {
          excluded.appendChild(el("h2", { text: isOut ? "Analytic model not credible here — excluded" : "Outside the screening limits" }));
          excluded.appendChild(el("ul", {}, (isOut ? [LL.data.REASONS.excluded]
            : s.reasons.map(function (f) { return LL.data.REASONS[LL.data.reasonCode(f)]; }))
            .map(function (x) { return el("li", { text: x }); })));
          excluded.appendChild(el("button", { type: "button", text: "Load a design that passes", on: { click: function () {
            store.set({ design: MID, pressureKPa: 200 });
          } } }));
        }

        readout.textContent = "";
        readout.hidden = isOut;
        extra.textContent = "";
        row("Solid share of the block (lower is lighter)", s.rhoRel === null ? "–" : s.rhoRel.toFixed(3), extra);
        row("How far it squashes (2–30% passes)", s.strain === null ? "–" : ui.pct(100 * s.strain, 1), extra);
        row("Simulated peak pressure (lower is better)", p ? p.peakPressureKPa.toFixed(1) + " kPa" : "not screened");
        row("Simulated bounce-back (higher is better)", p ? ui.pct(p.energyReturnPct) : "not screened");
        row("Status", ui.STATUS[info.status]);
      }

      function sweep() {
        if (stop) stop();
        stop = ui.tween(5000, function (x) { patch({ alphaDeg: Math.round(65 + 45 * x) }); });
      }

      return {
        update: update,
        destroy: function () { if (stop) stop(); },
        demo: sweep,
        key: function (e) {
          var step = e.shiftKey ? 5 : 1, a = store.get().design.alphaDeg;
          if (e.key === "ArrowLeft") { patch({ alphaDeg: Math.max(A0, a - step) }); return true; }
          if (e.key === "ArrowRight") { patch({ alphaDeg: Math.min(A1, a + step) }); return true; }
          if (e.key === " " && !apply.disabled) { store.set({ applyLoad: !store.get().applyLoad }); return true; }
          return false;
        }
      };
    }
  };
})(window);
