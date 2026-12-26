/* Frontier: all 300 on one field, the 173 that fail with their reasons, the 8 that survive. */
(function (global) {
  "use strict";
  var LL = global.LL, L = global.LatticeLab, ui = LL.ui, el = ui.el, svg = ui.svg;
  var X0 = 150, X1 = 210, Y0 = 10, Y1 = 80;
  var FILL = { auxdeep: "var(--violet)", aux: "var(--violet-soft)", con: "var(--tangerine-mark)", abstain: "var(--stone-dark)" };

  LL.pages.frontier = {
    title: "Pareto Frontier",
    mount: function (root, store) {
      var data = LL.data, S = data.screen(), f = S.facts;
      var geo = { W: 0, H: 0 }, drag = null, pad = { l: 46, r: 16, t: 30, b: 44 };

      function X(v) { return pad.l + (v - X0) / (X1 - X0) * (geo.W - pad.l - pad.r); }
      function Y(v) { return geo.H - pad.b - (v - Y0) / (Y1 - Y0) * (geo.H - pad.t - pad.b); }
      function invX(px) { return X0 + (px - pad.l) / (geo.W - pad.l - pad.r) * (X1 - X0); }
      function invY(py) { return Y0 + (geo.H - pad.b - py) / (geo.H - pad.t - pad.b) * (Y1 - Y0); }

      var plot = svg("svg", { class: "field", tabindex: "0", role: "application",
        "aria-label": "Scatter of 300 designs, peak-pressure proxy against energy-return proxy. Arrow keys move between designs, Enter opens the selected one in the Lab." });
      var tip = el("div", { class: "tip", hidden: true });

      function select(d) { store.set({ design: data.pick(d) }); }
      function statusOf(r) {
        if (!r.feasible) return r.flags.map(function (x) { return data.REASONS[data.reasonCode(x)]; }).join(". ");
        return S.frontier.some(function (d) { return data.key(d.design) === data.key(r); })
          ? "One of the 8 best" : "Passes the limits, but another pattern beats it";
      }
      function inRegion(r) {
        var b = store.get().brush;
        return !b || (r.peakPressureKPa >= b.minPeak && r.peakPressureKPa <= b.maxPeak &&
          r.energyReturnPct >= b.minEnergy && r.energyReturnPct <= b.maxEnergy);
      }
      function shown(r) {
        var reason = store.get().reason;
        if (reason !== "all" && !r.flags.some(function (x) { return data.reasonCode(x) === reason; })) return false;
        return inRegion(r);
      }

      var reason = el("select", { id: "reason" }, [el("option", { value: "all", text: "Show all " + f.evaluated })].concat(
        ["bottoming", "dense", "stiff", "nu"].map(function (k) {
          return el("option", { value: k, text: S.reasonCounts[k] + " | " + data.REASONS[k] });
        })));
      reason.addEventListener("change", function () { store.set({ reason: reason.value }); });

      function limit(maxPeak, minEnergy) {
        store.set({ brush: maxPeak >= X1 && minEnergy <= Y0 ? null
          : { minPeak: X0, maxPeak: maxPeak, minEnergy: minEnergy, maxEnergy: Y1 } });
      }
      var maxPeak = ui.slider({ id: "maxPeak", label: "Peak pressure at most", min: X0, max: X1, step: 1,
        format: function (v) { return v + " kPa"; },
        onInput: function (v) { var b = store.get().brush; limit(v, b ? Math.round(b.minEnergy) : Y0); } });
      var minEnergy = ui.slider({ id: "minEnergy", label: "Bounce-back at least", min: Y0, max: Y1, step: 1,
        format: function (v) { return v + "%"; },
        onInput: function (v) { var b = store.get().brush; limit(b ? Math.round(b.maxPeak) : X1, v); } });
      var count = el("p", { class: "count", role: "status" });
      var clear = el("button", { type: "button", text: "Clear region and filter",
        on: { click: function () { store.set({ brush: null, reason: "all" }); } } });

      var excluded = el("div", { class: "excludedStrip" }, [
        el("p", { class: "fine", text: f.excluded + " patterns were left out: at a 45° corner angle with short flat walls, the walls would collide. Pick a square to see one." }),
        el("div", {}, S.excluded.map(function (d) {
          return el("button", { type: "button", class: "x", "data-key": data.key(d),
            "aria-label": "Excluded: " + ui.designText(d), title: ui.designText(d),
            on: { click: function () { select(d); } } });
        }))
      ]);

      var list = el("ol", { class: "eight" }, S.frontier.map(function (d, i) {
        var r = d.result;
        return el("li", {}, [el("button", { type: "button", "data-key": data.key(d.design), on: { click: function () { select(r); } } }, [
          el("b", { class: "num", text: String(i + 1) }),
          el("span", {}, [LL.card.plainName(r), el("small", { text: r.alphaDeg + "° corners, t " + r.tOverL.toFixed(2) + ", h " + r.hOverL.toFixed(1) })]),
          el("span", { class: "num", text: r.peakPressureKPa.toFixed(0) + " kPa | " + r.energyReturnPct.toFixed(0) + "%" })
        ])]);
      }));

      var chosen = el("div", { class: "chosen" });

      root.appendChild(el("section", { class: "page frontier" }, [
        el("h1", { tabindex: "-1", text: "These " + f.frontier.length + " are the best trade-offs." }),
        el("p", { class: "lead", text: "Each dot is one pattern. Further left means less peak pressure on the foot; higher means more energy bounces back. No passing pattern beats a numbered one on both at once (a Pareto frontier)." }),
        el("p", { class: "funnelLine num", text: f.combos + " combinations → " + f.excluded + " unbuildable → " +
          f.evaluated + " simulated → " + f.feasible + " passed → " + f.frontier.length + " best" }),
        el("div", { class: "split" }, [
          el("div", {}, [
            el("figure", {}, [plot, tip]),
            el("p", { class: "key fine" }, [
              el("span", { class: "k auxdeep", text: "widens a lot when stretched" }), el("span", { class: "k aux", text: "widens a little" }),
              el("span", { class: "k con", text: "ordinary honeycomb (90°)" }), el("span", { class: "k abstain", text: "fails a limit" })
            ]),
            el("p", { class: "fine", text: "Click a dot to pick that pattern, or drag a box to zero in on a region. All values are simulated at 200 kPa of foot pressure." }),
            excluded
          ]),
          el("aside", {}, [
            chosen,
            el("a", { class: "primary", href: "#/lab", text: "Try this shape" }),
            el("h2", { text: "The " + f.frontier.length + " best" }),
            el("p", { class: "fine", text: "Peak pressure (lower is better) | bounce-back (higher is better). t = wall thickness, h = flat-wall length, both relative to the slanted wall." }),
            list,
            el("label", { for: "reason", text: "Show only one kind of failure" }), reason,
            maxPeak.root, minEnergy.root, count, clear
          ])
        ])
      ]));

      function diamond(x, y, r) { return [[x, y - r], [x + r, y], [x, y + r], [x - r, y]].join(" "); }

      function redraw() {
        var box = plot.getBoundingClientRect();
        geo.W = box.width; geo.H = box.height;
        if (!geo.W || !geo.H) return;
        plot.textContent = "";
        plot.setAttribute("viewBox", "0 0 " + geo.W + " " + geo.H);
        var st = store.get(), v, k = data.key(st.design);
        function text(x, y, s, a) { plot.appendChild(svg("text", { x: x, y: y, "text-anchor": a || "middle" }, [s])); }
        for (v = X0; v <= X1; v += 10) {
          plot.appendChild(svg("line", { class: "grid", x1: X(v), x2: X(v), y1: pad.t, y2: geo.H - pad.b }));
          text(X(v), geo.H - pad.b + 17, String(v));
        }
        for (v = Y0; v <= Y1; v += 10) {
          plot.appendChild(svg("line", { class: "grid", x1: pad.l, x2: geo.W - pad.r, y1: Y(v), y2: Y(v) }));
          text(pad.l - 8, Y(v) + 4, String(v), "end");
        }
        text(geo.W - pad.r, geo.H - 6, "Simulated peak pressure (kPa), lower is better", "end");
        text(4, 14, "Simulated bounce-back (%), higher is better", "start");

        S.grid.forEach(function (r) {
          var band = r.feasible ? data.band({ regime: r.nu12 < 0 ? "auxetic" : "conventional", nu12: r.nu12 }) : "abstain";
          var picked = st.reason !== "all" && shown(r); // the failures being asked about
          plot.appendChild(svg("circle", {
            class: "pt" + (shown(r) ? "" : " faded") + (picked ? " why" : r.feasible ? "" : " out"),
            cx: X(r.peakPressureKPa), cy: Y(r.energyReturnPct), r: picked || r.feasible ? 4.2 : 2.8,
            style: "fill:" + (picked ? "var(--ink)" : FILL[band])
          }));
        });
        plot.appendChild(svg("polyline", { class: "line", points: S.frontier.map(function (d) {
          return X(d.result.peakPressureKPa) + "," + Y(d.result.energyReturnPct);
        }).join(" ") }));
        S.frontier.forEach(function (d, i) {
          var x = X(d.result.peakPressureKPa), y = Y(d.result.energyReturnPct);
          plot.appendChild(svg("polygon", { class: "crown" + (shown(d.result) ? "" : " faded"), points: diamond(x, y, 8) }));
          var o = [[-11, 4], [-10, -8], [8, 16], [-10, -8], [-4, -14], [-8, -10], [2, -12], [0, -12]][i] || [-9, -9];
          text(x + o[0], y + o[1], String(i + 1), o[0] < 0 ? "end" : "start");
        });

        var mine = S.inGrid[k];
        if (!mine) {
          var info = data.describe(st.design, data.SCREEN_KPA);
          if (info.state.proxies) mine = info.state.proxies;
        }
        if (mine) {
          var mx = X(Math.max(X0, Math.min(X1, mine.peakPressureKPa))), my = Y(Math.max(Y0, Math.min(Y1, mine.energyReturnPct)));
          plot.appendChild(svg("circle", { class: "sel", cx: mx, cy: my, r: 13 }));
        }
        var b = st.brush;
        if (b) rect(X(b.minPeak), Y(b.maxEnergy), X(b.maxPeak), Y(b.minEnergy));
      }

      function rect(x1, y1, x2, y2) {
        var r = plot.querySelector(".brush");
        if (!r) { r = svg("rect", { class: "brush" }); plot.appendChild(r); }
        r.setAttribute("x", Math.min(x1, x2)); r.setAttribute("y", Math.min(y1, y2));
        r.setAttribute("width", Math.abs(x2 - x1)); r.setAttribute("height", Math.abs(y2 - y1));
      }

      function point(e) {
        var box = plot.getBoundingClientRect();
        return { x: e.clientX - box.left, y: e.clientY - box.top };
      }
      function near(p) {
        return S.grid.filter(shown).map(function (r) {
          return { r: r, d: Math.hypot(X(r.peakPressureKPa) - p.x, Y(r.energyReturnPct) - p.y) };
        }).filter(function (o) { return o.d < 14; }).sort(function (a, b) {
          return (a.d - b.d) || (Number(b.r.feasible) - Number(a.r.feasible));
        });
      }
      function showTip(r, p) {
        tip.textContent = "";
        [ui.designText(r), r.peakPressureKPa.toFixed(1) + " kPa | " + r.energyReturnPct.toFixed(0) + "% returned", statusOf(r)]
          .forEach(function (s) { tip.appendChild(el("div", { text: s })); });
        tip.hidden = false;
        tip.style.left = Math.max(0, Math.min(p.x + 14, geo.W - tip.offsetWidth)) + "px";
        tip.style.top = (p.y + 16) + "px";
      }

      plot.addEventListener("pointerdown", function (e) {
        var p = point(e);
        drag = { x: p.x, y: p.y, brushing: false };
        plot.setPointerCapture(e.pointerId);
      });
      plot.addEventListener("pointermove", function (e) {
        var p = point(e);
        if (drag) {
          if (Math.hypot(p.x - drag.x, p.y - drag.y) > 8) drag.brushing = true;
          if (drag.brushing) { tip.hidden = true; rect(drag.x, drag.y, p.x, p.y); }
          return;
        }
        var hit = near(p)[0];
        if (hit) showTip(hit.r, p); else tip.hidden = true;
      });
      plot.addEventListener("pointerup", function (e) {
        if (!drag) return;
        var p = point(e), d = drag;
        drag = null;
        if (d.brushing) {
          store.set({ brush: {
            minPeak: invX(Math.min(d.x, p.x)), maxPeak: invX(Math.max(d.x, p.x)),
            minEnergy: invY(Math.max(d.y, p.y)), maxEnergy: invY(Math.min(d.y, p.y))
          } });
          return;
        }
        var hits = near(p);
        if (!hits.length) return;
        // Clicking again on a stack of dots walks through it.
        var k = data.key(store.get().design), at = -1;
        hits.forEach(function (o, i) { if (data.key(o.r) === k) at = i; });
        var next = hits[(at + 1) % hits.length].r;
        select(next);
        showTip(next, p);
      });
      plot.addEventListener("pointercancel", function () { drag = null; redraw(); });
      plot.addEventListener("pointerleave", function () { if (!drag) tip.hidden = true; });
      plot.addEventListener("blur", function () { tip.hidden = true; });

      function update() {
        var st = store.get(), k = data.key(st.design);
        reason.value = st.reason;
        maxPeak.set(st.brush ? Math.round(st.brush.maxPeak) : X1);
        minEnergy.set(st.brush ? Math.round(st.brush.minEnergy) : Y0);
        var n = S.grid.filter(shown).length;
        count.textContent = st.brush || st.reason !== "all"
          ? (n ? n + " designs match, " + S.feasible.filter(shown).length + " of them inside the limits."
            : "Nothing matches this region and filter. Clear them to see all 300.")
          : "";
        clear.disabled = !st.brush && st.reason === "all";
        root.querySelectorAll("[data-key]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.getAttribute("data-key") === k));
        });
        var info = data.describe(st.design, data.SCREEN_KPA);
        chosen.textContent = "";
        chosen.appendChild(ui.cell(st.design));
        chosen.appendChild(el("div", {}, [
          el("p", { class: "fine", text: "Your pick (every page uses it)" }),
          el("p", { class: "designText", text: ui.designText(st.design) }),
          el("p", { text: ui.STATUS[info.status] + (info.paretoIndex >= 0 ? " as number " + (info.paretoIndex + 1) : "") })
        ]));
        redraw();
      }

      return {
        update: update,
        key: function (e) {
          if (e.target !== plot) return false;
          if (e.key === "Enter") { location.hash = "#/lab"; return true; }
          var axis = e.key === "ArrowLeft" || e.key === "ArrowRight" ? "peakPressureKPa"
            : e.key === "ArrowUp" || e.key === "ArrowDown" ? "energyReturnPct" : null;
          if (!axis) return false;
          var order = S.grid.filter(shown).sort(function (a, b) { return a[axis] - b[axis]; });
          if (!order.length) return true;
          var k = data.key(store.get().design), at = -1;
          order.forEach(function (r, i) { if (data.key(r) === k) at = i; });
          var dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : -1;
          var next = order[at < 0 ? 0 : Math.max(0, Math.min(order.length - 1, at + dir))];
          select(next);
          showTip(next, { x: X(next.peakPressureKPa), y: Y(next.energyReturnPct) });
          return true;
        }
      };
    }
  };
})(window);
