/* Design Card: the thing the user takes away. The page renders the same object the files hold. */
(function (global) {
  "use strict";
  var LL = global.LL, ui = LL.ui, el = ui.el;

  LL.pages.export = {
    title: "Design Card",
    mount: function (root, store) {
      var card = null;
      var sheet = el("article", { class: "sheet" });
      var said = el("p", { class: "fine noprint", role: "status" });

      function fileName(ext) {
        var d = store.get().design;
        return "latticelab-card-" + d.material + "-a" + d.alphaDeg + "-t" + d.tOverL.toFixed(2) + "-h" + d.hOverL.toFixed(1) + "." + ext;
      }
      function save(name, text, type) {
        try { ui.download(name, text, type); said.textContent = "Downloaded " + name; }
        catch (e) { said.textContent = "This browser blocked the download. Use Print instead."; }
      }
      function btn(text, on, cls) { return el("button", { type: "button", class: cls || null, text: text, on: { click: on } }); }

      root.appendChild(el("section", { class: "page export" }, [
        el("h1", { class: "noprint", tabindex: "-1", text: "Print or download your pick." }),
        el("div", { class: "actions noprint" }, [
          btn("Print or save as PDF", function () { global.print(); }, "primary"),
          btn("Download JSON", function () { save(fileName("json"), LL.card.toJSON(card), "application/json"); }),
          btn("Download CSV", function () { save(fileName("csv"), LL.card.toCSV(card), "text/csv"); }),
          btn("Download the print order (CSV)", function () { save("latticelab-print-order.csv", LL.card.queueCSV(), "text/csv"); })
        ]),
        said, sheet
      ]));

      function table(rows) {
        return el("table", {}, [el("tbody", {}, rows.map(function (r) {
          return el("tr", {}, [el("th", { scope: "row", text: r[0] }), el("td", { text: r[1] })]);
        }))]);
      }
      function block(title, kids) { return el("section", {}, [el("h2", { text: title })].concat(kids)); }

      function update() {
        var st = store.get();
        card = LL.card.build(st.design, st.pressureKPa, st.seed);
        var d = card.design, o = card.outputs, mc = card.monteCarlo, fs = card.frontierStability;
        var m = d.materialValuesIllustrative;
        said.textContent = "";
        sheet.textContent = "";
        sheet.appendChild(el("header", {}, [
          el("div", {}, [
            el("p", { class: "fine", text: "LatticeLab print sheet: what to make, not a promise of how it performs" }),
            el("h2", { class: "title", text: ui.designText(st.design) }),
            el("p", { class: "status", text: ui.STATUS[card.screenStatus] + " at " + card.appliedPressureKPa + " kPa" })
          ]),
          ui.cell(st.design, false)
        ]));
        sheet.appendChild(el("p", { class: "label", text: card.label }));

        var geometry = [
          ["Corner angle (α)", d.alphaDeg + "°"], ["θ = α − 90°", ui.fixed(d.thetaDeg, 0) + "°"],
          ["Wall thickness / slanted wall (t/l)", d.tOverL.toFixed(2)], ["Flat wall / slanted wall (h/l)", d.hOverL.toFixed(1)],
          ["Plastic (assumed properties)", d.material + ": " + m.solidModulusMPa + " MPa, hysteresis " + m.hysteresis + ", " + m.densityKgM3 + " kg/m³"]
        ];
        var out = o ? [
          ["Side-stretch (ν); below 0 widens when stretched", ui.nuText(o.nu12)], ["Solid share; lower is lighter", o.relativeDensity.toFixed(3)],
          ["Squash; 2–30% passes", ui.pct(100 * o.strain, 1)], ["Simulated peak pressure; lower is better", o.peakPressureProxyKPa.toFixed(1) + " kPa"],
          ["Simulated bounce-back; higher is better", ui.pct(o.energyReturnProxyPct)], ["Simulated extra contact area; higher is better", ui.pct(o.contactGainProxyPct, 1)],
          ["Estimated weight, one sole layer", o.massPerSoleLayerG.toFixed(0) + " g"]
        ] : [["Proxies", "None: " + ui.STATUS[card.screenStatus].toLowerCase()]].concat(card.geometryOnly ? [
          ["Poisson’s ratio ν₁₂ (geometry only)", ui.nuText(card.geometryOnly.nu12)],
          ["Relative density", card.geometryOnly.relativeDensity.toFixed(3)]
        ] : []);
        var sure = [];
        if (mc) {
          sure.push(["Peak pressure: middle (middle 80%)", mc.peakPressureProxyKPa.median.toFixed(1) + " (" + mc.peakPressureProxyKPa.p10.toFixed(0) + "–" + mc.peakPressureProxyKPa.p90.toFixed(0) + ") kPa"]);
          sure.push(["Bounce-back: middle (middle 80%)", mc.energyReturnProxyPct.median.toFixed(0) + " (" + mc.energyReturnProxyPct.p10.toFixed(0) + "–" + mc.energyReturnProxyPct.p90.toFixed(0) + ")%"]);
          sure.push(["Random tries that pass", ui.pct(100 * mc.feasibleFraction, 1) + " of " + mc.evaluated + ", seed " + mc.seed]);
        } else sure.push(["Monte Carlo", "Not run for this geometry"]);
        if (fs) {
          sure.push(["Runs where none of the 8 beats it", fs.amongThe8 === null ? "not one of the 8" : ui.pct(100 * fs.amongThe8)]);
          sure.push(["Runs where none of the 127 beats it", ui.pct(100 * fs.amongAllFeasible)]);
        } else sure.push(["Frontier stability", "Not part of the 300-design screen"]);

        var key = LL.data.key(st.design);
        sheet.appendChild(block("Which of the 8 to print first (most reliable at the top)", [el("p", { class: "fine noprint", text: "Swipe the table sideways on a phone. Lower peak kPa is better; higher bounce-back is better." }), el("div", { class: "scroll" }, [el("table", { class: "order" }, [
          el("thead", {}, [el("tr", {}, ["#", "Material", "α", "t/l", "h/l", "Peak kPa", "Bounce-back", "Not beaten by 8", "Tries passing"].map(function (x) {
            return el("th", { scope: "col", text: x });
          }))]),
          el("tbody", {}, LL.card.queue().map(function (r, i) {
            return el("tr", { class: LL.data.key(r.design) === key ? "mine" : null }, [String(i + 1), r.material, r.alphaDeg + "°", r.tOverL.toFixed(2), r.hOverL.toFixed(1),
              r.peakPressureProxyKPa.toFixed(1), ui.pct(r.energyReturnProxyPct), ui.pct(100 * r.stabilityAmong8), ui.pct(100 * r.insideLimitsFraction)]
              .map(function (x) { return el("td", { text: x }); }));
          }))
        ])])]));
        var numbers = el("div", { class: "cols" }, [
          block("Shape", [table(geometry)]),
          block("Simulated results", [table(out)]),
          block("If our guesses are off", [table(sure), el("p", { class: "fine", text: "Stability: 300 runs, seed 7, at the screen’s 200 kPa." })]),
          block("Failed limits", [card.flags.length
            ? el("ul", {}, card.flags.map(function (x) { return el("li", { text: x }); }))
            : el("p", { text: "No screening limit is broken." })])
        ]);
        sheet.appendChild(ui.more("All numbers for this design", [numbers]));
        sheet.appendChild(block("Limits", [el("ul", { class: "fine" }, card.limits.map(function (x) { return el("li", { text: x }); }))]));
        sheet.appendChild(ui.more("Sources", [el("ol", { class: "fine" }, card.citations.map(function (c) {
          return el("li", { text: c.text + (c.doi ? " DOI: " + c.doi : "") });
        }))]));
        sheet.appendChild(el("p", { class: "label", text: card.label }));
      }

      // A printed sheet carries everything, folded or not.
      function unfold() { sheet.querySelectorAll("details").forEach(function (x) { x.open = true; }); }
      global.addEventListener("beforeprint", unfold);

      return { update: update, destroy: function () { global.removeEventListener("beforeprint", unfold); } };
    }
  };
})(window);
