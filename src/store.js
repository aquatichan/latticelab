/* Shared state. The selected design follows the user across pages. */
(function (global) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var L = isNode ? require("./lib/model.js") : global.LatticeLab;
  var KEY = "latticelab.v2";

  function defaults() {
    return {
      design: { alphaDeg: 65, tOverL: 0.08, hOverL: 1.5, material: "tpuFirm" },
      pressureKPa: 200, seed: 42, visited: {}, compare: "selected",
      brush: null, reason: "all", applyLoad: false
    };
  }

  function within(x, lo, hi) { return typeof x === "number" && x >= lo && x <= hi; }
  function validDesign(d) {
    return !!d && within(d.alphaDeg, 45, 120) && within(d.tOverL, 0.08, 0.20) &&
      within(d.hOverL, 1.0, 2.0) && Object.prototype.hasOwnProperty.call(L.MATERIALS, d.material);
  }

  // Take only values that make sense; anything else keeps the current one.
  function clean(state, patch) {
    var out = {};
    Object.keys(state).forEach(function (k) { out[k] = state[k]; });
    if (!patch || typeof patch !== "object") return out;
    if (validDesign(patch.design)) {
      out.design = {
        alphaDeg: patch.design.alphaDeg, tOverL: patch.design.tOverL,
        hOverL: patch.design.hOverL, material: patch.design.material
      };
    }
    if (typeof patch.pressureKPa === "number" && isFinite(patch.pressureKPa)) {
      out.pressureKPa = Math.max(100, Math.min(350, patch.pressureKPa));
    }
    if (within(patch.seed, 0, 1e9) && Math.floor(patch.seed) === patch.seed) out.seed = patch.seed;
    if (patch.visited && typeof patch.visited === "object") out.visited = patch.visited;
    if (patch.compare === "selected" || patch.compare === "best") out.compare = patch.compare;
    if (patch.brush === null) out.brush = null;
    else if (patch.brush && ["minPeak", "maxPeak", "minEnergy", "maxEnergy"].every(function (k) {
      return typeof patch.brush[k] === "number" && isFinite(patch.brush[k]);
    })) out.brush = patch.brush;
    if (["all", "bottoming", "stiff", "dense", "nu"].indexOf(patch.reason) >= 0) out.reason = patch.reason;
    if (typeof patch.applyLoad === "boolean") out.applyLoad = patch.applyLoad;
    return out;
  }

  function createStore(storage) {
    var state = defaults(), listeners = [];
    try { if (storage) state = clean(state, JSON.parse(storage.getItem(KEY))); }
    catch (e) { /* damaged or blocked storage: start fresh */ }

    function save() {
      try { if (storage) storage.setItem(KEY, JSON.stringify(state)); }
      catch (e) { /* private mode: state still works for this session */ }
    }
    function emit() { listeners.slice().forEach(function (f) { f(state); }); }
    return {
      get: function () { return state; },
      set: function (patch) {
        var next = clean(state, patch);
        if (JSON.stringify(next) === JSON.stringify(state)) return;
        state = next; save(); emit();
      },
      reset: function () { state = defaults(); save(); emit(); },
      subscribe: function (f) {
        listeners.push(f);
        return function () { listeners = listeners.filter(function (g) { return g !== f; }); };
      }
    };
  }

  if (isNode) module.exports = createStore;
  else (global.LL = global.LL || {}).createStore = createStore;
})(typeof window !== "undefined" ? window : globalThis);
