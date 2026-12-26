/* Small DOM helpers shared by the pages. */
(function (global) {
  "use strict";
  var LL = global.LL, L = global.LatticeLab;
  var SVG = "http://www.w3.org/2000/svg";

  function apply(node, attrs, kids) {
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "text") node.textContent = v;
      else if (k === "on") Object.keys(v).forEach(function (e) { node.addEventListener(e, v[e]); });
      else node.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
    });
    return node;
  }
  function el(tag, attrs, kids) { return apply(document.createElement(tag), attrs, kids); }
  function svg(tag, attrs, kids) { return apply(document.createElementNS(SVG, tag), attrs, kids); }

  function fixed(x, d) { return x.toFixed(d).replace("-", "−"); }
  function nuText(nu) {
    if (nu === null || nu === undefined) return "none";
    return (nu > 0 ? "+" : "") + fixed(nu, Math.abs(nu) >= 10 ? 0 : 2);
  }
  function pct(x, d) { return fixed(x, d || 0) + "%"; }
  function designText(d) {
    return LL.card.materialName(d.material) + ", α " + d.alphaDeg + "°, t/l " +
      (+d.tOverL).toFixed(2) + ", h/l " + (+d.hOverL).toFixed(1);
  }
  var STATUS = {
    pareto: "One of the 8 best", feasible: "Passes the limits",
    infeasible: "Fails a limit", excluded: "Excluded: walls would collide",
    unscreened: "Not tested: over 90°"
  };

  function reducedMotion() { return global.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  // Run fn(t) with t easing 0..1 over ms. Returns a cancel function.
  function tween(ms, fn) {
    if (reducedMotion()) { fn(1); return function () {}; }
    var id = 0, start = null;
    function step(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / ms);
      fn(t * t * (3 - 2 * t));
      if (t < 1) id = requestAnimationFrame(step);
    }
    id = requestAnimationFrame(step);
    return function () { cancelAnimationFrame(id); };
  }

  function slider(opts) {
    var out = el("output", { class: "num" });
    var input = el("input", { type: "range", id: opts.id, min: opts.min, max: opts.max, step: opts.step });
    input.addEventListener("input", function () { opts.onInput(+input.value); });
    var root = el("div", { class: "slider" }, [
      el("label", { for: opts.id }, [opts.label + " ", out]), input
    ]);
    return {
      root: root, input: input,
      set: function (v) {
        out.textContent = opts.format(v);
        if (+input.value !== v) input.value = v;
        input.setAttribute("aria-valuetext", opts.format(v));
      }
    };
  }

  // Canvas colours for a field band.
  function colors(band) {
    if (band === "con") return { face: "#fff4e0", side: "#8a2c00", ink: "#17110d", ghost: "#17110d" };
    if (band === "abstain") return { face: "#fff4e0", side: "#6d665a", ink: "#17110d", ghost: "#17110d" };
    return { face: "#fff4e0", side: "#a692ff", ink: "#17110d", ghost: "#ffe27a" };
  }

  // One cell of the design, optionally labelled. Geometry is the model's.
  function cell(d, labels) {
    var th = L.alphaToTheta(d.alphaDeg) * Math.PI / 180;
    var s = Math.sin(th), c = Math.cos(th), h = d.hOverL;
    var half = h / 2 + Math.max(0, s);
    var p = [[-h / 2, -c], [h / 2, -c], [h / 2 + s, 0], [h / 2, c], [-h / 2, c], [-h / 2 - s, 0]];
    var side = labels ? 1.4 : 0.3;
    var box = [-half - side, -c - 0.55, 2 * (half + side), 2 * c + 1.1];
    var root = svg("svg", { viewBox: box.join(" "), class: "cell", role: "img", "aria-label": "One cell: " + designText(d) });
    root.appendChild(svg("polygon", {
      points: p.map(function (q) { return q.join(","); }).join(" "),
      fill: "none", stroke: "currentColor", "stroke-width": d.tOverL, "stroke-linejoin": "round"
    }));
    if (!labels) return root;
    function note(x, y, text, anchor) {
      root.appendChild(svg("text", { x: x, y: y, "font-size": 0.22, "text-anchor": anchor || "middle", fill: "currentColor" }, [text]));
    }
    var right = h / 2 + Math.max(0, s) + 0.16; // clear of the ribs on either side of 90 degrees
    note(0, -c - 0.22, "h");
    note(right, -c * 0.6, "l", "start");
    note(right, -c * 0.15, "θ = " + fixed(L.alphaToTheta(d.alphaDeg), 0) + "°", "start");
    note(0, -c + 0.36, "α = " + d.alphaDeg + "°");
    note(0, c + 0.42, "t = " + (+d.tOverL).toFixed(2) + " l");
    // Loading-axis reference that theta is measured from.
    root.appendChild(svg("line", {
      x1: h / 2, y1: -c, x2: h / 2, y2: 0.05, stroke: "currentColor", "stroke-width": 0.025, "stroke-dasharray": "0.08 0.07"
    }));
    return root;
  }

  function download(name, text, type) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = el("a", { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // Secondary text and controls, one click away.
  function more(summary, kids, cls) {
    return el("details", { class: "more" + (cls ? " " + cls : "") }, [el("summary", { text: summary })].concat(kids));
  }

  LL.ui = {
    more: more,
    el: el, svg: svg, fixed: fixed, nuText: nuText, pct: pct, designText: designText,
    STATUS: STATUS, reducedMotion: reducedMotion, tween: tween, slider: slider,
    colors: colors, cell: cell, download: download
  };
  LL.pages = {};
})(window);
