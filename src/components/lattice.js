/*
 * Draws an extruded re-entrant honeycomb on a 2D canvas, in orthographic 3D.
 * The plane of the lattice projects to an affine transform, so the prism is
 * exact: sweep the 2D outline along the projected depth axis, front face last.
 * h ribs are horizontal; inclined ribs of length 1 sit at theta from the
 * loading (vertical) axis; column pitch is h + sin(theta).
 */
(function (global) {
  "use strict";
  var COLS = 5, DEPTH = 0.7, YAW = -0.42, PITCH = 0.24;

  function rad(d) { return d * Math.PI / 180; }

  // Unique ribs of the block, in units of the inclined rib length.
  function ribs(thetaDeg, h) {
    var s = Math.sin(rad(thetaDeg)), c = Math.cos(rad(thetaDeg));
    var seen = {}, out = [];
    for (var i = 0; i < COLS; i++) {
      var cx = (i - (COLS - 1) / 2) * (h + s);
      var rows = i % 2 ? [-c, c] : [-2 * c, 0, 2 * c];
      rows.forEach(function (cy) {
        var p = [
          [cx - h / 2, cy - c], [cx + h / 2, cy - c], [cx + h / 2 + s, cy],
          [cx + h / 2, cy + c], [cx - h / 2, cy + c], [cx - h / 2 - s, cy]
        ];
        for (var k = 0; k < 6; k++) {
          var a = p[k], b = p[(k + 1) % 6];
          var key = ((a[0] + b[0]) / 2).toFixed(4) + "," + ((a[1] + b[1]) / 2).toFixed(4);
          if (!seen[key]) { seen[key] = 1; out.push([a, b]); }
        }
      });
    }
    return out;
  }

  function bounds(list) {
    var w = 0, h = 0;
    list.forEach(function (e) {
      e.forEach(function (p) { w = Math.max(w, Math.abs(p[0])); h = Math.max(h, Math.abs(p[1])); });
    });
    return { hw: w, hh: h };
  }

  // Keep the backing store matched to the element so lines stay sharp.
  function fit(canvas) {
    var dpr = global.devicePixelRatio || 1;
    var w = canvas.clientWidth, h = canvas.clientHeight;
    var bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }

  /*
   * o: thetaDeg, hOverL, tOverL, colors {face, side, ink, ghost}
   *    scaleX, scaleY  (only for the 90 degree control, which has no hinge)
   *    frame {hw, hh}  half extents to keep in view (defaults to the shape)
   *    ghost {hw, hh}  dashed outline of the rest shape
   *    grips           bool
   *    arrows {x, y}   each "out", "in" or null
   */
  function draw(canvas, o) {
    var f = fit(canvas), ctx = f.ctx;
    if (!f.w || !f.h) return;
    var sx = o.scaleX || 1, sy0 = o.scaleY || 1;
    var list = ribs(o.thetaDeg, o.hOverL).map(function (e) {
      return e.map(function (p) { return [p[0] * sx, p[1] * sy0]; });
    });
    var now = bounds(list);
    var frame = o.frame || now;
    var roomX = o.arrows ? 1.24 : 1.08, roomY = o.grips ? 1.34 : 1.1;
    var S = Math.min(f.w / (2 * frame.hw * roomX + 0.6), f.h / (2 * frame.hh * roomY + 0.6));
    var cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
    var m = [cy * S, sy * sp * S, 0, cp * S];
    var d = [sy * S, -cy * sp * S];
    var X = f.w / 2, Y = f.h / 2;

    function project(x, y, z) {
      return [X + m[0] * x + d[0] * z, Y + m[1] * x + m[3] * y + d[1] * z];
    }
    function sweep(z0, z1, paint) {
      var steps = Math.max(2, Math.ceil(Math.abs(z1 - z0) * Math.hypot(d[0], d[1]) * f.dpr));
      for (var i = 0; i <= steps; i++) {
        var z = z0 + (z1 - z0) * i / steps;
        ctx.save();
        ctx.translate(X + d[0] * z, Y + d[1] * z);
        ctx.transform(m[0], m[1], m[2], m[3], 0, 0);
        paint(i === steps);
        ctx.restore();
      }
    }

    var path = new Path2D();
    list.forEach(function (e) { path.moveTo(e[0][0], e[0][1]); path.lineTo(e[1][0], e[1][1]); });
    var width = Math.max(o.tOverL, 5 / S);

    var gripW = (o.ghost ? o.ghost.hw : now.hw) * 2 * 1.06, gripT = 0.26;
    var gap = width / 2 + 0.02;
    function grip(top) {
      var y = top ? -now.hh - gap - gripT : now.hh + gap;
      sweep(-DEPTH * 0.56, DEPTH * 0.56, function (front) {
        ctx.fillStyle = front ? o.colors.ink : o.colors.side;
        ctx.fillRect(-gripW / 2, y, gripW, gripT);
      });
    }

    if (o.grips) grip(false);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    sweep(-DEPTH / 2, DEPTH / 2, function (front) {
      ctx.strokeStyle = front ? o.colors.face : o.colors.side;
      ctx.lineWidth = width;
      ctx.stroke(path);
    });
    if (o.grips) grip(true);

    var z = DEPTH / 2 + 0.02;
    if (o.ghost) {
      var c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) {
        return project(q[0] * o.ghost.hw, q[1] * o.ghost.hh, z);
      });
      ctx.save();
      ctx.strokeStyle = o.colors.ghost; ctx.setLineDash([9, 7]); ctx.lineWidth = 3;
      ctx.beginPath();
      c.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.closePath(); ctx.stroke();
      ctx.restore();
    }

    if (!o.arrows) return;
    var u = Math.max(8, Math.min(S * 0.3, 24));
    function arrow(cx, cy2, dx, dy) { // block arrow centred at (cx, cy2), pointing along (dx, dy)
      ctx.save();
      ctx.translate(Math.max(u * 1.2, Math.min(f.w - u * 1.2, cx)), Math.max(u * 1.2, Math.min(f.h - u * 1.2, cy2)));
      ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath();
      [[1.05, 0], [0, -0.85], [0, -0.34], [-1.05, -0.34], [-1.05, 0.34], [0, 0.34], [0, 0.85]]
        .forEach(function (p, i) {
          if (i) ctx.lineTo(p[0] * u, p[1] * u); else ctx.moveTo(p[0] * u, p[1] * u);
        });
      ctx.closePath();
      ctx.fillStyle = o.colors.ghost; ctx.fill();
      ctx.restore();
    }
    var reach = Math.max(now.hw, o.ghost ? o.ghost.hw : 0);
    if (o.arrows.x) {
      var dir = o.arrows.x === "out" ? 1 : -1;
      [-1, 1].forEach(function (side) {
        var p = project(side * reach, 0, z);
        arrow(p[0] + side * u * 1.7, p[1], side * dir, 0);
      });
    }
    if (o.arrows.y) {
      var v = o.arrows.y === "out" ? 1 : -1;
      var top = project(0, -now.hh - gap - (o.grips ? gripT : 0), 0);
      var bottom = project(0, now.hh + gap + (o.grips ? gripT : 0), DEPTH * 0.56);
      arrow(top[0], top[1] - u * 1.6, 0, -v);
      arrow(bottom[0], bottom[1] + u * 1.6, 0, v);
    }
  }

  var api = { draw: draw, ribs: ribs, bounds: bounds };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else (global.LL = global.LL || {}).lattice = api;
})(typeof window !== "undefined" ? window : globalThis);
