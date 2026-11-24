/* ==========================================================================
   Allô Multi-Services — animations (GSAP 3 + ScrollTrigger + Lenis)
   Titres lettre par lettre, apparitions « pop », inclinaison 3D,
   compteurs, carte animée. Seulement transform / opacity.
   Aucune animation ne bloque l'accès au contenu ni aux numéros.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;

  function endIntro() {
    root.classList.remove("has-intro");
    var intro = document.querySelector(".intro");
    if (intro) intro.remove();
  }
  function pauseSvg() {
    document.querySelectorAll("svg").forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
  }

  // GSAP absent (réseau coupé, CDN bloqué) ou animations réduites : tout est visible
  if (!gsap || !ST || reduce) {
    root.classList.remove("js-motion");
    root.classList.add("no-motion");
    window.__motionReady = true;
    if (reduce) pauseSvg();
    if (gsap && root.classList.contains("has-intro")) gsap.to(".intro", { opacity: 0, duration: 0.3, delay: 0.2, onComplete: endIntro });
    else endIntro();
    return;
  }

  window.__motionReady = true;
  gsap.registerPlugin(ST);
  gsap.defaults({ ease: "power3.out", duration: 0.8 });
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var isDesktop = window.matchMedia("(min-width: 900px)").matches && fine;

  function inHero(el) { return !!el.closest(".hero, .page-head"); }

  /* ---------- Lenis : défilement fluide ---------- */
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ duration: 1.1, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on("scroll", ST.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener("allo:lock", function () { lenis.stop(); });
    document.addEventListener("allo:unlock", function () { lenis.start(); });
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href*='#']");
      if (!a || a.hasAttribute("data-open-tarifs")) return;
      var url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || url.hash.length < 2) return;
      var target = document.querySelector(url.hash);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -100 });
      history.replaceState(null, "", url.hash);
    });
  }

  /* ---------- Découpage des titres en lettres ---------- */
  function split(el) {
    var frag = document.createDocumentFragment();
    var units = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          var w = document.createElement("span");
          w.className = "split-word";
          part.split("").forEach(function (ch) {
            var c = document.createElement("span");
            c.className = "split-char";
            c.textContent = ch;
            w.appendChild(c);
            units.push(c);
          });
          frag.appendChild(w);
        });
      } else if (node.nodeType === 1 && node.tagName === "BR") {
        frag.appendChild(node);
      } else if (node.nodeType === 1) {
        // les mots en dégradé restent entiers (le dégradé ne survit pas au découpage)
        node.classList.add("split-char");
        units.push(node);
        frag.appendChild(node);
      }
    });
    el.textContent = "";
    el.appendChild(frag);
    el.setAttribute("aria-label", el.getAttribute("data-label") || el.textContent.replace(/\s+/g, " ").trim());
    Array.prototype.forEach.call(el.children, function (c) { c.setAttribute("aria-hidden", "true"); });
    el.style.visibility = "visible";
    return units;
  }

  /* ---------- Écran d'ouverture ---------- */
  var introDelay = 0;
  var intro = document.querySelector(".intro");
  if (intro && root.classList.contains("has-intro")) {
    introDelay = 1.0;
    var arc = intro.querySelector(".intro__arc path");
    var logo = intro.querySelector(".intro__logo img");
    var len = arc ? arc.getTotalLength() : 0;
    intro.style.animation = "none";
    var tl = gsap.timeline({ onComplete: endIntro });
    tl.fromTo(logo, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(1.8)" });
    if (arc) tl.fromTo(arc, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.45, ease: "power2.inOut" }, 0.2);
    tl.fromTo(intro, { clipPath: "circle(150% at 50% 50%)" }, { clipPath: "circle(0% at 50% 50%)", duration: 0.6, ease: "expo.inOut" }, 0.66);
  } else {
    endIntro();
  }

  /* ---------- Entrée de page (navigateurs sans View Transitions) ---------- */
  if (!("CSSViewTransitionRule" in window) && !introDelay) {
    gsap.from("main", { opacity: 0, y: 14, duration: 0.5, ease: "power2.out", clearProps: "transform,opacity" });
  }

  /* ---------- Titres lettre par lettre ---------- */
  document.querySelectorAll("[data-split]").forEach(function (el) {
    var chars = split(el);
    gsap.set(chars, { yPercent: 110, rotateX: -70, opacity: 0, transformOrigin: "50% 100%", transformPerspective: 600 });
    var vars = { yPercent: 0, rotateX: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.022 };
    if (inHero(el)) gsap.to(chars, Object.assign(vars, { delay: introDelay + 0.1 }));
    else gsap.to(chars, Object.assign(vars, { scrollTrigger: { trigger: el, start: "top 85%" } }));
  });

  /* ---------- Titres ligne par ligne ---------- */
  document.querySelectorAll("[data-reveal='lines']").forEach(function (el) {
    var lines = el.querySelectorAll(".line-mask > span");
    var vars = { yPercent: 0, y: 0, duration: 0.95, ease: "expo.out", stagger: 0.1 };
    gsap.set(lines, { y: 0, yPercent: 110 });
    if (inHero(el)) gsap.to(lines, Object.assign(vars, { delay: introDelay + 0.1 }));
    else gsap.to(lines, Object.assign(vars, { scrollTrigger: { trigger: el, start: "top 85%" } }));
  });

  /* ---------- Fondus vers le haut ---------- */
  document.querySelectorAll("[data-reveal='up']").forEach(function (el) {
    var delay = parseFloat(el.getAttribute("data-delay") || "0");
    var tween = { opacity: 1, y: 0, duration: 0.85 };
    gsap.set(el, { y: 28 });
    if (inHero(el)) gsap.to(el, Object.assign(tween, { delay: introDelay + 0.35 + delay }));
    else gsap.to(el, Object.assign(tween, { delay: delay, scrollTrigger: { trigger: el, start: "top 88%" } }));
  });
  document.querySelectorAll("[data-reveal='fade']").forEach(function (el) {
    gsap.to(el, { opacity: 1, duration: 0.8, scrollTrigger: { trigger: el, start: "top 90%" } });
  });

  /* ---------- Apparitions « pop » ---------- */
  document.querySelectorAll("[data-reveal='pop']").forEach(function (el) {
    gsap.set(el, { scale: 0.86, y: 30 });
    var tween = { opacity: 1, scale: 1, y: 0, duration: 0.9, ease: "back.out(1.5)" };
    if (inHero(el)) gsap.to(el, Object.assign(tween, { delay: introDelay + 0.3 }));
    else gsap.to(el, Object.assign(tween, { scrollTrigger: { trigger: el, start: "top 86%" } }));
  });
  document.querySelectorAll("[data-reveal='pop-stagger']").forEach(function (el) {
    var kids = Array.prototype.filter.call(el.children, function (c) { return !c.hidden; });
    gsap.set(kids, { scale: 0.88, y: 40 });
    var tween = { opacity: 1, scale: 1, y: 0, duration: 0.85, stagger: 0.09, ease: "back.out(1.4)", clearProps: "transform" };
    if (inHero(el)) gsap.to(kids, Object.assign(tween, { delay: introDelay + 0.5 }));
    else gsap.to(kids, Object.assign(tween, { scrollTrigger: { trigger: el, start: "top 85%" } }));
  });
  document.querySelectorAll("[data-reveal='stagger']").forEach(function (el) {
    var kids = Array.prototype.filter.call(el.children, function (c) { return !c.hidden; });
    gsap.set(kids, { y: 32 });
    var tween = { opacity: 1, y: 0, duration: 0.8, stagger: 0.07, clearProps: "transform" };
    if (inHero(el)) gsap.to(kids, Object.assign(tween, { delay: introDelay + 0.5 }));
    else gsap.to(kids, Object.assign(tween, { scrollTrigger: { trigger: el, start: "top 86%" } }));
  });

  /* ---------- Puces flottantes du hero ---------- */
  var chips = document.querySelectorAll(".chip[data-pop]");
  if (chips.length) {
    gsap.set(chips, { scale: 0.4, y: 20 });
    gsap.to(chips, { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: "back.out(2.6)", stagger: 0.16, delay: introDelay + 0.9 });
  }

  /* ---------- Images : clip-path qui s'ouvre + zoom arrière ---------- */
  document.querySelectorAll("[data-reveal='image']").forEach(function (el) {
    var img = el.querySelector("img");
    var tl = gsap.timeline(inHero(el) ? { delay: introDelay + 0.25 } : { scrollTrigger: { trigger: el, start: "top 85%" } });
    gsap.set(el, { clipPath: "inset(14% 12% 14% 12% round 32px)" });
    tl.to(el, { clipPath: "inset(0% 0% 0% 0% round 32px)", duration: 1.2, ease: "expo.out" }, 0);
    if (img) tl.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.5, ease: "expo.out" }, 0);
  });

  /* ---------- Parallaxe douce ---------- */
  document.querySelectorAll("[data-parallax]").forEach(function (el) {
    var amount = parseFloat(el.getAttribute("data-parallax")) || 6;
    gsap.fromTo(el, { yPercent: -amount / 2 }, {
      yPercent: amount / 2, ease: "none",
      scrollTrigger: { trigger: el.closest("section") || el, start: "top bottom", end: "bottom top", scrub: true }
    });
  });

  /* ---------- Compteurs (7j/7, 500 F…) ---------- */
  document.querySelectorAll("[data-count]").forEach(function (el) {
    var to = parseFloat(el.getAttribute("data-count"));
    var o = { v: 0 };
    el.textContent = "0";
    gsap.to(o, {
      v: to, duration: 1.6, ease: "power2.out",
      delay: inHero(el) ? introDelay + 0.8 : 0,
      scrollTrigger: inHero(el) ? null : { trigger: el, start: "top 90%" },
      onUpdate: function () { el.textContent = Math.round(o.v).toLocaleString("fr-FR"); }
    });
  });

  /* ---------- Hero : aurore et photo qui suivent la souris ---------- */
  var hero = document.querySelector(".hero");
  if (hero && isDesktop) {
    var blobs = hero.querySelectorAll(".aurora span");
    var device = hero.querySelector(".device");
    var rx = device ? gsap.quickTo(device, "rotationY", { duration: 0.8, ease: "power3.out" }) : null;
    var ry = device ? gsap.quickTo(device, "rotationX", { duration: 0.8, ease: "power3.out" }) : null;
    if (device) gsap.set(device, { transformPerspective: 1100 });
    hero.addEventListener("pointermove", function (e) {
      var nx = e.clientX / window.innerWidth - 0.5;
      var ny = e.clientY / window.innerHeight - 0.5;
      blobs.forEach(function (b, i) { gsap.to(b, { x: nx * (40 + i * 30), y: ny * (30 + i * 20), duration: 1.2, ease: "power3.out", overwrite: "auto" }); });
      if (rx) { rx(nx * 10); ry(-ny * 8); }
    });
    hero.addEventListener("pointerleave", function () { if (rx) { rx(0); ry(0); } });
  }
  if (hero) {
    gsap.to(hero.querySelector(".hero__visual"), { yPercent: 8, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  }

  /* ---------- Tuiles : inclinaison 3D (desktop) ---------- */
  if (isDesktop) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      gsap.set(el, { transformPerspective: 900 });
      var tx = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3.out" });
      var ty = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power3.out" });
      el.addEventListener("pointerenter", function () { gsap.to(el, { y: -8, duration: 0.5, ease: "power3.out" }); });
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        tx(((e.clientX - r.left) / r.width - 0.5) * 8);
        ty(-((e.clientY - r.top) / r.height - 0.5) * 8);
      });
      el.addEventListener("pointerleave", function () { tx(0); ty(0); gsap.to(el, { y: 0, duration: 0.6, ease: "power3.out" }); });
    });
  }

  /* ---------- Bandeau défilant : accélère avec le défilement ---------- */
  var track = document.querySelector(".ticker__track");
  if (track && track.getAnimations) {
    var anim = track.getAnimations()[0];
    if (anim) {
      ST.create({
        trigger: ".ticker", start: "top bottom", end: "bottom top",
        onUpdate: function (self) {
          var v = Math.min(4, 1 + Math.abs(self.getVelocity()) / 600);
          anim.playbackRate = self.direction < 0 ? -v : v;
          gsap.killTweensOf(anim);
          gsap.to(anim, { playbackRate: 1, duration: 0.8, delay: 0.1, ease: "power2.out" });
        }
      });
    }
  }

  /* ---------- Carte des réexpéditions ---------- */
  var map = document.querySelector(".route-map svg");
  if (map) {
    var arcs = map.querySelectorAll(".arc, .arc-glow");
    var cities = map.querySelectorAll(".city");
    gsap.set(arcs, { opacity: 0 });
    gsap.set(cities, { opacity: 0, scale: 0.5, transformOrigin: "50% 50%", transformBox: "fill-box" });
    var mt = gsap.timeline({ scrollTrigger: { trigger: map, start: "top 80%" } });
    mt.from(map.querySelector(".hub-group"), { scale: 0, transformOrigin: "50% 50%", transformBox: "fill-box", duration: 0.7, ease: "back.out(2)" })
      .to(arcs, { opacity: 1, duration: 0.6, stagger: 0.08 }, 0.3)
      .to(cities, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(2.2)", stagger: 0.1 }, 0.5);
  }

  /* ---------- Étapes : le trait se remplit au défilement ---------- */
  var fill = document.querySelector(".steps__fill");
  if (fill) {
    var horizontal = window.matchMedia("(min-width: 900px)").matches;
    gsap.fromTo(fill, horizontal ? { scaleX: 0 } : { scaleY: 0 }, {
      scaleX: 1, scaleY: 1, ease: "none",
      scrollTrigger: { trigger: ".steps", start: "top 75%", end: horizontal ? "bottom 70%" : "bottom 60%", scrub: 0.6 }
    });
  }

  /* ---------- Filets décoratifs et surlignage ---------- */
  document.querySelectorAll(".swoosh path").forEach(function (p) {
    var l = p.getTotalLength();
    gsap.fromTo(p, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut", scrollTrigger: { trigger: p.closest("svg"), start: "top 88%" } });
  });
  document.querySelectorAll(".hl").forEach(function (el) {
    ST.create({ trigger: el, start: "top 82%", once: true, onEnter: function () { el.classList.add("is-in"); } });
  });

  /* ---------- Boutons magnétiques (desktop) ---------- */
  if (isDesktop) {
    document.querySelectorAll("[data-magnetic]").forEach(function (btn) {
      var xTo = gsap.quickTo(btn, "x", { duration: 0.5, ease: "power3.out" });
      var yTo = gsap.quickTo(btn, "y", { duration: 0.5, ease: "power3.out" });
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.2);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
      });
      btn.addEventListener("pointerleave", function () { xTo(0); yTo(0); });
    });
  }

  window.addEventListener("load", function () { ST.refresh(); });
})();
