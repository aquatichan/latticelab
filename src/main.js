/* Hash router. Classic scripts so index.html runs from file:// with no server. */
(function () {
  "use strict";
  var LL = window.LL, L = window.LatticeLab;
  if (!LL || !L || !LL.data || !LL.card || !LL.ui || !LL.createStore) return;
  var el = LL.ui.el;

  var ROUTES = [
    ["mission", "Start"], ["lab", "Try a shape"], ["frontier", "Best 8"], ["montecarlo", "Stress test"],
    ["compare", "Real study"], ["method", "How it works"], ["export", "Print sheet"]
  ];

  var storage = null;
  try { storage = window.localStorage; } catch (e) { /* blocked: session only */ }
  var store = LL.createStore(storage);

  var main = document.getElementById("main"), nav = document.getElementById("nav");
  var page = null, route = null, waiting = null, first = true;

  // "#/lab?a=75&t=0.14&h=2&m=puFoam&p=200" lands on an exact design.
  function parse() {
    var parts = location.hash.replace(/^#\/?/, "").split("?");
    var q = new URLSearchParams(parts[1] || "");
    var patch = {};
    if (["a", "t", "h", "m"].some(function (k) { return q.has(k); })) {
      var d = store.get().design;
      patch.design = {
        alphaDeg: q.has("a") ? Number(q.get("a")) : d.alphaDeg,
        tOverL: q.has("t") ? Number(q.get("t")) : d.tOverL,
        hOverL: q.has("h") ? Number(q.get("h")) : d.hOverL,
        material: q.get("m") || d.material
      };
    }
    if (q.has("p")) patch.pressureKPa = Number(q.get("p"));
    return { name: parts[0] || "mission", patch: patch };
  }

  function renderNav() {
    var visited = store.get().visited;
    var held = document.activeElement && document.activeElement.getAttribute("data-route");
    nav.textContent = "";
    ROUTES.forEach(function (r, i) {
      nav.appendChild(el("a", {
        href: "#/" + r[0], "data-route": r[0],
        "aria-current": r[0] === route ? "page" : null,
        class: visited[r[0]] ? "visited" : null
      }, [el("b", { text: String(i + 1) }), r[1]]));
    });
    if (held) nav.querySelector('[data-route="' + held + '"]').focus({ preventScroll: true });
    var current = nav.querySelector('[aria-current="page"]');
    if (current) nav.scrollLeft = current.offsetLeft - nav.offsetLeft - (nav.clientWidth - current.clientWidth) / 2;
  }

  function fail(err) {
    console.error(err);
    main.textContent = "";
    main.appendChild(el("section", { class: "page" }, [
      el("h1", { text: "This page failed to draw" }),
      el("p", { text: String(err && err.message || err) }),
      el("button", { type: "button", text: "Reset and reload", on: { click: function () {
        store.reset(); location.hash = "#/mission"; location.reload();
      } } })
    ]));
  }

  function go() {
    var at = parse();
    if (page && page.destroy) page.destroy();
    page = null;
    main.textContent = "";
    delete document.body.dataset.field;
    store.set(at.patch);
    var def = LL.pages[at.name];
    route = def ? at.name : null;
    document.body.dataset.page = route || "missing";
    try {
      if (!def) {
        main.appendChild(el("section", { class: "page" }, [
          el("h1", { text: "No page at that address", tabindex: "-1" }),
          el("p", {}, [el("a", { href: "#/mission", text: "Go to Mission" })])
        ]));
      } else {
        var visited = {};
        Object.keys(store.get().visited).forEach(function (k) { visited[k] = true; });
        visited[route] = true;
        store.set({ visited: visited });
        page = def.mount(main, store);
        page.update();
      }
      document.title = (def ? def.title : "Not found") + " | LatticeLab";
    } catch (e) { fail(e); }
    renderNav();
    window.scrollTo(0, 0);
    var h1 = main.querySelector("h1");
    if (!first && h1) h1.focus({ preventScroll: true });
    first = false;
    if (waiting && waiting.route === route) { var cb = waiting.fn; waiting = null; cb(page); }
  }

  // Go to a page, then hand it to fn. Used by the tour.
  function navigate(name, fn) {
    if (route === name) { fn(page); return; }
    waiting = { route: name, fn: fn };
    location.hash = "#/" + name;
  }

  store.subscribe(function () {
    if (page) { try { page.update(); } catch (e) { fail(e); } }
    renderNav();
  });

  var tour = LL.tour(document.getElementById("tour"), store, navigate);
  document.getElementById("tourBtn").addEventListener("click", function () { tour.start(); });
  document.getElementById("resetBtn").addEventListener("click", function () {
    tour.stop();
    store.reset();
    // Drop any design in the address, then rebuild the page from defaults.
    if (route && location.hash !== "#/" + route) location.hash = "#/" + route;
    else go();
  });

  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") { tour.stop(); return; }
    var t = e.target;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    var i = "1234567".indexOf(e.key);
    if (e.key.length === 1 && i >= 0) { location.hash = "#/" + ROUTES[i][0]; return; }
    // Enter and Space keep their normal job on buttons, links and summaries.
    if ((e.key === " " || e.key === "Enter") && t.closest("button, a, summary, [role=button]")) return;
    if (page && page.key && page.key(e)) e.preventDefault();
  });

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (page) page.update(); }, 60);
  });
  window.addEventListener("hashchange", go);
  if (document.fonts) document.fonts.ready.then(function () { if (page) page.update(); });

  go();
  LL.booted = true;
})();
