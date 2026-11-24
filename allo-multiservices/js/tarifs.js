/* ==========================================================================
   Allô Multi-Services — Tarifs lessive & repassage
   - aperçu (onglets Lessive / Repassage) dans la page
   - fenêtre « Explorer les tarifs » : choix des formules, total, envoi WhatsApp
   Les tarifs viennent de js/config.js.
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.ALLO_CONFIG || {};
  var lessive = cfg.lessive || [];
  var repassage = cfg.repassage || [];
  var groups = lessive.concat(repassage);
  var root = document.documentElement;
  var STORE_KEY = "allo-tarifs-selection-v1";

  function fmt(n) { return Number(n).toLocaleString("fr-FR").replace(/\s/g, " ") + " F"; }
  function plain(s) { return String(s).replace(/[  ]/g, " "); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function icon(name) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function minPrice(g) { return Math.min.apply(null, g.formules.map(function (f) { return f.prix; })); }

  /* ---------- Aperçu dans la page ---------- */
  var previewLessive = document.querySelector("[data-preview-lessive]");
  if (previewLessive && lessive.length) {
    previewLessive.innerHTML = lessive.map(function (g) {
      var best = g.formules[g.formules.length - 1];
      return '<li class="price-row"><span class="price-row__name">' + esc(g.nom) +
        (g.detail ? "<small>" + esc(g.detail) + "</small>" : "<small>" + esc(best.label) + " : " + fmt(best.prix) + "</small>") +
        '</span><span class="price-row__price"><small>dès</small><strong>' + fmt(minPrice(g)) + "</strong></span></li>";
    }).join("");
  }
  var previewRep = document.querySelector("[data-preview-repassage]");
  if (previewRep && repassage[0]) previewRep.textContent = fmt(repassage[0].formules[0].prix);

  // onglets de l'aperçu
  var seg = document.querySelector(".seg");
  if (seg) {
    var segBtns = Array.prototype.slice.call(seg.querySelectorAll("[role='tab']"));
    var select = function (i, focus) {
      segBtns.forEach(function (b, j) {
        var on = i === j;
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(b.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
        if (on && focus) b.focus();
      });
      seg.setAttribute("data-active", String(i));
      var shown = document.getElementById(segBtns[i].getAttribute("aria-controls"));
      if (window.gsap && shown && !root.classList.contains("no-motion")) {
        window.gsap.fromTo(shown.querySelectorAll(".price-row, .price-hero"), { opacity: 0, y: 14, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.05, ease: "back.out(1.6)", clearProps: "transform" });
      }
    };
    segBtns.forEach(function (b, i) {
      b.addEventListener("click", function () { select(i); });
      b.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        select((i + 1) % segBtns.length, true);
      });
    });
  }

  /* ---------- Fenêtre des tarifs ---------- */
  var sheet = document.getElementById("tarifs");
  if (!sheet || !groups.length) return;

  var body = sheet.querySelector(".sheet__body");
  var cats = sheet.querySelector(".sheet__cats");
  var totalEl = sheet.querySelector("[data-total]");
  var countEl = sheet.querySelector("[data-selcount]");
  var sendBtn = sheet.querySelector("[data-send]");
  var built = false;
  var qty = {};
  var shownTotal = 0;

  try { qty = JSON.parse(window.localStorage.getItem(STORE_KEY) || "{}") || {}; } catch (e) { qty = {}; }
  function save() { try { window.localStorage.setItem(STORE_KEY, JSON.stringify(qty)); } catch (e) { /* ignoré */ } }

  function key(g, i) { return g.id + ":" + i; }

  function build() {
    if (built) return;
    built = true;
    cats.innerHTML = groups.map(function (g, i) {
      return '<button class="cat' + (i === 0 ? " is-active" : "") + '" type="button" data-target="grp-' + g.id + '">' + icon(g.icone) + esc(g.nom) + "</button>";
    }).join("");

    var html = groups.map(function (g, gi) {
      var title = gi === lessive.length ? '<p class="mono-label" style="color:var(--orange-700);margin:8px 0 14px">Repassage</p>' : (gi === 0 ? '<p class="mono-label" style="color:var(--orange-700);margin:0 0 14px">Lessive</p>' : "");
      return title + '<section class="sheet-group" id="grp-' + g.id + '" aria-labelledby="h-' + g.id + '">' +
        '<div class="sheet-group__head"><span class="sheet-group__icon">' + icon(g.icone) + "</span>" +
        '<h3 id="h-' + g.id + '">' + esc(g.nom) + (g.detail ? "<small>" + esc(g.detail) + "</small>" : "") + "</h3></div>" +
        g.formules.map(function (f, i) {
          var k = key(g, i);
          var n = qty[k] || 0;
          return '<div class="offer' + (n ? " is-selected" : "") + '" data-key="' + k + '">' +
            '<span class="offer__label">' + esc(f.label) + "</span>" +
            '<span class="offer__price">' + fmt(f.prix) + "</span>" +
            '<span class="stepper" role="group" aria-label="Quantité : ' + esc(g.nom + ", " + f.label) + '">' +
            '<button type="button" data-step="-1" aria-label="Retirer"' + (n ? "" : " disabled") + ">" + icon("minus") + "</button>" +
            '<output aria-live="polite">' + n + "</output>" +
            '<button type="button" data-step="1" aria-label="Ajouter">' + icon("plus") + "</button></span></div>";
        }).join("") + "</section>";
    }).join("");

    html += '<ul class="sheet__info">' +
      "<li>" + icon("house") + "<span>Intervention et collecte du linge à domicile, dans " + esc((function (z) { return z.charAt(0).toLowerCase() + z.slice(1); })(cfg.zone || "Toute la ville de Maradi")) + ".</span></li>" +
      "<li>" + icon("map-pin") + "<span>Dépôt possible à " + esc(cfg.depotLinge || "Cité Benghazi") + ".</span></li>" +
      "<li>" + icon("message") + "<span>Choisissez vos formules : votre demande s’ouvre dans WhatsApp, prête à être envoyée.</span></li></ul>";
    body.innerHTML = html;

    body.addEventListener("click", function (e) {
      var b = e.target.closest("[data-step]");
      if (!b) return;
      var offer = b.closest(".offer");
      var k = offer.getAttribute("data-key");
      var n = Math.max(0, Math.min(20, (qty[k] || 0) + parseInt(b.getAttribute("data-step"), 10)));
      if (n) qty[k] = n; else delete qty[k];
      var out = offer.querySelector("output");
      out.textContent = n;
      out.classList.remove("pop"); void out.offsetWidth; out.classList.add("pop");
      offer.classList.toggle("is-selected", n > 0);
      offer.querySelector("[data-step='-1']").disabled = n === 0;
      save();
      update();
    });

    cats.addEventListener("click", function (e) {
      var c = e.target.closest(".cat");
      if (!c) return;
      var target = document.getElementById(c.getAttribute("data-target"));
      if (target) body.scrollTo({ top: target.offsetTop - body.offsetTop - 8, behavior: root.classList.contains("no-motion") ? "auto" : "smooth" });
      setActive(c);
    });

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var c = cats.querySelector("[data-target='" + en.target.id + "']");
          if (c) setActive(c);
        });
      }, { root: body, rootMargin: "-5% 0px -55% 0px" });
      body.querySelectorAll(".sheet-group").forEach(function (g) { io.observe(g); });
    }
    update(true);
  }

  function setActive(c) {
    cats.querySelectorAll(".cat").forEach(function (x) { x.classList.toggle("is-active", x === c); });
    var l = c.offsetLeft - 20;
    cats.scrollTo({ left: l, behavior: "smooth" });
  }

  function lines() {
    var out = [];
    groups.forEach(function (g) {
      g.formules.forEach(function (f, i) {
        var n = qty[key(g, i)];
        if (n) out.push({ g: g, f: f, n: n, sub: n * f.prix });
      });
    });
    return out;
  }

  function update(instant) {
    var ls = lines();
    var total = ls.reduce(function (s, l) { return s + l.sub; }, 0);
    var count = ls.reduce(function (s, l) { return s + l.n; }, 0);
    countEl.textContent = count ? count + (count > 1 ? " formules choisies" : " formule choisie") : "Aucune formule choisie";
    if (window.gsap && !instant && !root.classList.contains("no-motion")) {
      var o = { v: shownTotal };
      window.gsap.to(o, { v: total, duration: 0.5, ease: "power3.out", onUpdate: function () { totalEl.textContent = fmt(Math.round(o.v)); } });
      window.gsap.fromTo(totalEl, { scale: 1.08 }, { scale: 1, duration: 0.4, ease: "back.out(2)" });
    } else {
      totalEl.textContent = fmt(total);
    }
    shownTotal = total;
    sendBtn.classList.toggle("is-empty", !count);
  }

  function message() {
    var ls = lines();
    var m = ["Bonjour Allô Multi-Services,", "Je souhaite une prise en charge lessive et repassage.", ""];
    if (ls.length) {
      ls.forEach(function (l) {
        m.push("- " + l.g.nom + " : " + l.f.label + (l.n > 1 ? " x" + l.n : "") + " = " + plain(fmt(l.sub)));
      });
      m.push("", "Total estimé : " + plain(fmt(ls.reduce(function (s, l) { return s + l.sub; }, 0))));
    } else {
      m.push("Je souhaite connaître la formule adaptée à mon linge.");
    }
    m.push("", "Collecte à domicile ou dépôt à " + (cfg.depotLinge || "Cité Benghazi") + " : à préciser.");
    return m.join("\n");
  }

  sendBtn.addEventListener("click", function () {
    var url = window.Allo && window.Allo.waHref ? window.Allo.waHref(message()) : "https://wa.me/22774581824?text=" + encodeURIComponent(message());
    var win = window.open(url, "_blank");
    if (win) { try { win.opener = null; } catch (e) { /* ignoré */ } } else window.location.href = url;
  });

  var resetBtn = sheet.querySelector("[data-reset]");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    qty = {}; save();
    body.querySelectorAll(".offer").forEach(function (o) {
      o.classList.remove("is-selected");
      o.querySelector("output").textContent = "0";
      o.querySelector("[data-step='-1']").disabled = true;
    });
    update();
  });

  /* ---------- Ouverture / fermeture ---------- */
  var lastFocus = null;
  function open() {
    build();
    lastFocus = document.activeElement;
    if (typeof sheet.showModal === "function") { if (!sheet.open) sheet.showModal(); }
    else sheet.setAttribute("open", "");
    root.classList.add("sheet-open");
    document.body.style.overflow = "hidden";
    document.dispatchEvent(new CustomEvent("allo:lock"));
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        sheet.classList.add("is-in");
        if (window.gsap && !root.classList.contains("no-motion")) {
          window.gsap.fromTo(sheet.querySelectorAll(".cat, .sheet-group, .sheet__info"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.04, delay: 0.15, ease: "power3.out", clearProps: "transform,opacity" });
        }
      });
    });
    sheet.querySelector(".sheet__close").focus();
  }
  function close() {
    sheet.classList.remove("is-in");
    root.classList.remove("sheet-open");
    document.body.style.overflow = "";
    document.dispatchEvent(new CustomEvent("allo:unlock"));
    var done = function () {
      if (typeof sheet.close === "function" && sheet.open) sheet.close(); else sheet.removeAttribute("open");
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    if (root.classList.contains("no-motion")) done(); else setTimeout(done, 380);
    if (location.hash === "#tarifs") history.replaceState(null, "", location.pathname + location.search);
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-open-tarifs]");
    if (!t) return;
    e.preventDefault();
    open();
  });
  sheet.querySelector(".sheet__close").addEventListener("click", close);
  sheet.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); });

  // glisser vers le bas pour fermer (mobile)
  var head = sheet.querySelector(".sheet__head");
  var panel = sheet.querySelector(".sheet__panel");
  var startY = null;
  head.addEventListener("touchstart", function (e) { startY = e.touches[0].clientY; }, { passive: true });
  head.addEventListener("touchmove", function (e) {
    if (startY === null) return;
    var dy = Math.max(0, e.touches[0].clientY - startY);
    panel.style.transition = "none";
    panel.style.transform = "translateY(" + dy + "px)";
  }, { passive: true });
  head.addEventListener("touchend", function (e) {
    if (startY === null) return;
    var dy = e.changedTouches[0].clientY - startY;
    panel.style.transition = ""; panel.style.transform = "";
    startY = null;
    if (dy > 110) close();
  });

  if (location.hash === "#tarifs") setTimeout(open, 600);
  window.addEventListener("hashchange", function () { if (location.hash === "#tarifs") open(); });
})();
