"use strict";
/* LatticeLab UI — classic script so it runs from file:// offline. */
var L = window.LatticeLab;
var $ = function (id) { return document.getElementById(id); };

Object.keys(L.MATERIALS).forEach(function (k) {
  var o = document.createElement("option");
  o.value = k; o.textContent = L.MATERIALS[k].label;
  $("material").appendChild(o);
});
$("material").value = "tpuFirm";

function design() {
  return {
    alphaDeg: +$("alpha").value, tOverL: +$("tl").value,
    hOverL: +$("hl").value, material: $("material").value
  };
}
function fmt(x, d) { return x == null ? "—" : x.toFixed(d == null ? 1 : d); }

function drawLattice(alphaDeg, tOverL) {
  // Schematic re-entrant cells: inclined ribs bow inward as alpha drops.
  var inset = (90 - alphaDeg) / 45 * 16; // px of inward bow at alpha=45
  var w = 64, h = 52, sw = Math.max(2, tOverL * 34), paths = "";
  for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
    var x = 28 + c * w, y = 18 + r * h;
    // hexagon-ish cell: top/bottom horizontal ribs, re-entrant sides
    var pts = [
      [x + inset, y], [x + w - inset, y],
      [x + w - inset - 14, y + h / 2], [x + w - inset, y + h],
      [x + inset, y + h], [x + inset + 14, y + h / 2]
    ];
    paths += '<polygon points="' + pts.map(function (p) { return p.join(","); }).join(" ") +
      '" fill="none" stroke="#3fb9a8" stroke-width="' + sw + '" stroke-linejoin="round" opacity="0.85"/>';
  }
  $("lattice").innerHTML = paths;
}

function render() {
  var d = design(), p = +$("pressure").value;
  $("alphaVal").textContent = d.alphaDeg + "° (θ=" + (d.alphaDeg - 90) + "°)";
  $("tlVal").textContent = d.tOverL.toFixed(2);
  $("hlVal").textContent = d.hOverL.toFixed(1);
  $("pVal").textContent = p + " kPa";
  drawLattice(d.alphaDeg, d.tOverL);

  var r;
  try { r = L.evaluate(d, { pressureKPa: p }); }
  catch (e) {
    $("metrics").innerHTML = ""; $("flags").textContent = e.message;
    drawPareto(null, p); return;
  }
  var cells = [
    [fmt(r.nu12, 2), "Poisson ratio ν₁₂ (dimensionless; negative = auxetic)"],
    [fmt(r.peakPressureKPa, 0) + " kPa", "peak-pressure proxy (applied " + p + " kPa)"],
    [fmt(r.energyReturnPct, 0) + "%", "energy-return proxy"],
    [fmt(100 * r.strain, 0) + "%", "compressive strain at applied pressure"],
    [fmt(r.contactGainPct, 0) + "%", "contact-area gain proxy vs applied load"],
    [fmt(r.massG, 0) + " g · ρrel " + fmt(r.rhoRel, 2), "sole-layer mass / relative density"],
    [fmt(r.Eeff_MPa, 2) + " MPa", "effective modulus proxy"],
    [r.feasible ? "feasible" : "infeasible", "screening constraints (strain, density, |ν|)"]
  ];
  $("metrics").innerHTML = cells.map(function (c) {
    return '<div class="metric"><b>' + c[0] + "</b><small>" + c[1] + "</small></div>";
  }).join("");
  $("flags").textContent = r.flags.join(" · ");
  drawPareto(r, p);
}

function drawPareto(current, pressureKPa) {
  var grid = L.screenGrid({ pressureKPa: pressureKPa });
  var feas = grid.filter(function (r) { return r.feasible; });
  var front = L.paretoFrontier(feas);
  $("gridNote").textContent = grid.length + " designs screened (angle × t/l × h/l × material), " +
    feas.length + " feasible, " + front.length + " on the Pareto frontier. " +
    "Gold = frontier, teal dot = your current design. Click a frontier row to load it.";

  var cv = $("pareto"), ctx = cv.getContext("2d");
  var W = cv.width, H = cv.height, pad = 58;
  ctx.clearRect(0, 0, W, H);
  var xs = feas.map(function (r) { return r.peakPressureKPa; });
  var ys = feas.map(function (r) { return r.energyReturnPct; });
  var x0 = Math.min.apply(null, xs) - 8, x1 = Math.max.apply(null, xs) + 8;
  var y0 = Math.min.apply(null, ys) - 4, y1 = Math.max.apply(null, ys) + 4;
  var X = function (v) { return pad + (v - x0) / (x1 - x0) * (W - 2 * pad); };
  var Y = function (v) { return H - pad - (v - y0) / (y1 - y0) * (H - 2 * pad); };

  ctx.strokeStyle = "#2a323d"; ctx.fillStyle = "#9aa7b4"; ctx.font = "13px system-ui";
  for (var i = 0; i <= 4; i++) {
    var xv = x0 + (x1 - x0) * i / 4, yv = y0 + (y1 - y0) * i / 4;
    ctx.beginPath(); ctx.moveTo(X(xv), pad); ctx.lineTo(X(xv), H - pad); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad, Y(yv)); ctx.lineTo(W - pad, Y(yv)); ctx.stroke();
    ctx.fillText(xv.toFixed(0), X(xv) - 10, H - pad + 20);
    ctx.fillText(yv.toFixed(0), pad - 34, Y(yv) + 4);
  }
  ctx.fillText("peak-pressure proxy (kPa) → lower is better", W / 2 - 130, H - 12);
  ctx.save(); ctx.translate(16, H / 2 + 110); ctx.rotate(-Math.PI / 2);
  ctx.fillText("energy-return proxy (%) → higher is better", 0, 0); ctx.restore();

  feas.forEach(function (r) {
    ctx.fillStyle = "rgba(154,167,180,0.45)";
    ctx.beginPath(); ctx.arc(X(r.peakPressureKPa), Y(r.energyReturnPct), 3.5, 0, 7); ctx.fill();
  });
  ctx.strokeStyle = "#e8b34b"; ctx.lineWidth = 2; ctx.beginPath();
  front.forEach(function (r, i) {
    if (i === 0) ctx.moveTo(X(r.peakPressureKPa), Y(r.energyReturnPct));
    else ctx.lineTo(X(r.peakPressureKPa), Y(r.energyReturnPct));
  });
  ctx.stroke();
  front.forEach(function (r) {
    ctx.fillStyle = "#e8b34b";
    ctx.beginPath(); ctx.arc(X(r.peakPressureKPa), Y(r.energyReturnPct), 5.5, 0, 7); ctx.fill();
  });
  if (current) {
    ctx.fillStyle = "#3fb9a8"; ctx.strokeStyle = "#e6edf3"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(current.peakPressureKPa), Y(current.energyReturnPct), 8, 0, 7);
    ctx.fill(); ctx.stroke();
  }

  var rows = front.map(function (r) {
    return "<tr data-a='" + r.alphaDeg + "' data-t='" + r.tOverL + "' data-h='" + r.hOverL +
      "' data-m='" + r.material + "'><td>" + L.MATERIALS[r.material].label.replace(" (illustrative)", "") +
      "</td><td>" + r.alphaDeg + "°</td><td>" + r.tOverL.toFixed(2) + "</td><td>" + r.hOverL.toFixed(1) +
      "</td><td>" + fmt(r.nu12, 2) + "</td><td>" + fmt(r.peakPressureKPa, 0) + "</td><td>" +
      fmt(r.energyReturnPct, 0) + "%</td><td>" + fmt(100 * r.strain, 0) + "%</td><td>" +
      fmt(r.massG, 0) + " g</td></tr>";
  }).join("");
  $("frontierTable").innerHTML = "<table><thead><tr><th>Material*</th><th>α</th><th>t/l</th><th>h/l</th>" +
    "<th>ν₁₂</th><th>Peak kPa</th><th>Energy return</th><th>Strain</th><th>Mass</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table><p class='note'>*Material parameters illustrative. " +
    "All values simulated proxies at the applied pressure above.</p>";
  Array.prototype.forEach.call($("frontierTable").querySelectorAll("tbody tr"), function (tr) {
    tr.addEventListener("click", function () {
      $("alpha").value = tr.dataset.a; $("tl").value = tr.dataset.t;
      $("hl").value = tr.dataset.h; $("material").value = tr.dataset.m;
      render();
    });
  });
  return front;
}

$("runMc").addEventListener("click", function () {
  var d = design(), p = +$("pressure").value;
  var u = L.uncertainty(d, 400, 42, { pressureKPa: p });
  var front = L.paretoFrontier(L.screenGrid({ pressureKPa: p }).filter(function (r) { return r.feasible; }));
  var stab = L.frontierStability(front.map(function (r) {
    return { alphaDeg: r.alphaDeg, tOverL: r.tOverL, hOverL: r.hOverL, material: r.material };
  }), 300, 7, { pressureKPa: p });
  $("mcOut").innerHTML =
    "Current design at " + p + " kPa applied (n=" + u.n + ", seed 42, " + u.evaluated + " evaluated" +
    (u.evaluated < u.n ? "; the rest hit the singularity guard" : "") +
    "): peak-pressure proxy median <b>" +
    fmt(u.peakPressureKPa.median, 0) + " kPa</b> (10–90%: " + fmt(u.peakPressureKPa.p10, 0) +
    "–" + fmt(u.peakPressureKPa.p90, 0) + "), energy return median <b>" +
    fmt(u.energyReturnPct.median, 0) + "%</b> (10–90%: " + fmt(u.energyReturnPct.p10, 0) +
    "–" + fmt(u.energyReturnPct.p90, 0) + "%), feasible in " +
    fmt(100 * u.feasibleFraction, 0) + "% of evaluated samples.<br>" +
    "Frontier stability (300 joint perturbations, seed 7): frontier designs stay " +
    "non-dominated " + stab.map(function (s) { return fmt(100 * s.frontierFrequency, 0) + "%"; }).join(", ") +
    " of the time (in table order) — the frontier is a <em>set</em> of good designs, " +
    "not one fragile winner.";
});

(function benchmark() {
  var b = L.benchmarkCheck();
  $("benchmark").innerHTML =
    "<p>Best feasible auxetic design in the screen (" + L.MATERIALS[b.best.material].label +
    ", α=" + b.best.alphaDeg + "°, t/l=" + b.best.tOverL + ", h/l=" + b.best.hOverL +
    ") has a peak-pressure proxy <b>" + fmt(b.modelReductionPct, 1) + "%</b> below the " +
    "conventional PU control in the same model, with a contact-area gain proxy of <b>" +
    fmt(b.modelContactGainPct, 1) + "%</b>.</p>" +
    "<p>The one numeric literature benchmark available: a measured auxetic insole " +
    "achieved up to <b>" + b.literatureReductionPct + "%</b> mean peak-pressure reduction " +
    "and <b>+" + b.literatureContactGainPct + "%</b> midfoot contact area vs a commercial " +
    "diabetic insole.</p>" +
    "<p class='note'><strong>Same order of magnitude — that is all this shows.</strong> " +
    b.caveat + " Source: " + b.source + "</p>";
})();

["alpha", "tl", "hl", "material", "pressure"].forEach(function (id) {
  $(id).addEventListener("input", render);
});
render();
