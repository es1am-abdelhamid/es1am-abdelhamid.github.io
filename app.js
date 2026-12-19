(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* year */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* scroll progress + sticky nav */
  var bar = document.getElementById("progressBar");
  var nav = document.getElementById("nav");
  var ticking = false;

  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.scrollY || doc.scrollTop;
    if (bar) bar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    if (nav) nav.classList.toggle("is-stuck", y > 24);
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* reveal on scroll */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  // stagger siblings inside grids/lists
  document.querySelectorAll(".cards, .skills, .certs, .xp, .cad, .gal-wrap").forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      if (!child.hasAttribute("data-d")) child.setAttribute("data-d", String(i % 4));
    });
  });
  document.querySelectorAll(".pubs .pub").forEach(function (pub, i) {
    pub.setAttribute("data-d", String(Math.min(i, 3)));
  });
  document.querySelectorAll(".about__focus li").forEach(function (li, i) {
    li.setAttribute("data-d", String(Math.min(i, 3)));
  });

  var pubsList = document.querySelector(".pubs");

  // reveal one element, honouring its stagger index, then drop the delay so
  // later hover transitions stay snappy
  function enter(el, delayMs) {
    if (delayMs) el.style.transitionDelay = delayMs + "ms";
    el.classList.add("is-in");
    if (delayMs) {
      window.setTimeout(function () {
        el.style.transitionDelay = "";
        el.removeAttribute("data-d");
      }, delayMs + 1100);
    } else {
      el.removeAttribute("data-d");
    }
  }

  if (!("IntersectionObserver" in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add("is-in"); el.removeAttribute("data-d"); });
    if (pubsList) pubsList.classList.add("is-in");
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var d = parseInt(entry.target.getAttribute("data-d"), 10) || 0;
          enter(entry.target, d * 80);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });

    reveals.forEach(function (el) { io.observe(el); });
    if (pubsList) io.observe(pubsList);
  }

  /* animated counters */
  var counters = Array.prototype.slice.call(document.querySelectorAll(".count"));
  function runCounter(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (reduce) { el.textContent = String(target); return; }
    var start = null, dur = 1300;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(eased * target));
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(runCounter);
  }
  // safety: never leave a counter stuck at zero
  window.setTimeout(function () {
    counters.forEach(function (el) {
      var target = el.getAttribute("data-count");
      if (el.textContent === "0" && target) el.textContent = target;
    });
  }, 2600);

  /* hero parallax: pointer + scroll */
  var blobs = Array.prototype.slice.call(document.querySelectorAll(".blob"));
  var heroTitle = document.querySelector(".hero__title");
  var px = 0, py = 0, tx = 0, ty = 0, rafId = null;

  function applyParallax() {
    tx += (px - tx) * 0.08;
    ty += (py - ty) * 0.08;
    blobs.forEach(function (b, i) {
      var depth = (i + 1) * 7;
      b.style.transform = "translate3d(" + (tx * depth) + "px," + (ty * depth) + "px,0)";
    });
    if (heroTitle) heroTitle.style.transform = "translate3d(" + (tx * 5) + "px," + (ty * 4) + "px,0)";
    if (Math.abs(px - tx) > 0.1 || Math.abs(py - ty) > 0.1) {
      rafId = window.requestAnimationFrame(applyParallax);
    } else {
      rafId = null;
    }
  }

  if (!reduce && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", function (e) {
      var cx = window.innerWidth / 2;
      var cy = window.innerHeight / 2;
      px = ((e.clientX - cx) / cx) * -1.6;
      py = ((e.clientY - cy) / cy) * -1.6;
      if (rafId === null) rafId = window.requestAnimationFrame(applyParallax);
    }, { passive: true });
  }

  /* active section in nav */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__links a"));
  var sections = navLinks.map(function (a) {
    return document.querySelector(a.getAttribute("href"));
  }).filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { sio.observe(s); });
  }

/* gallery: staggered reveal */
  var galItems = Array.prototype.slice.call(document.querySelectorAll(".gal__item"));
  if ("IntersectionObserver" in window && !reduce) {
    var gio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var idx = galItems.indexOf(el);
        var col = idx % 4;
        var d = col * 70;
        if (d) el.style.transitionDelay = d + "ms";
        el.classList.add("is-in");
        window.setTimeout(function () { el.style.transitionDelay = ""; }, d + 900);
        gio.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    galItems.forEach(function (el) { gio.observe(el); });
  } else {
    galItems.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* lightbox */
  var lb = document.getElementById("lightbox");
  if (lb && galItems.length) {
    var lbImg = document.getElementById("lbImg");
    var lbCap = document.getElementById("lbCap");
    var lbClose = document.getElementById("lbClose");
    var lbPrev = document.getElementById("lbPrev");
    var lbNext = document.getElementById("lbNext");
    var current = 0;
    var lastFocus = null;

    function show(i) {
      current = (i + galItems.length) % galItems.length;
      var btn = galItems[current];
      var img = btn.querySelector("img");
      lbImg.src = btn.getAttribute("data-src");
      lbImg.alt = img ? img.alt : "";
      lbCap.textContent = btn.getAttribute("data-cap") || "";
      /* replay a short slide/fade whenever the slide changes */
      if (!reduce) {
        lbImg.classList.remove("is-swap");
        void lbImg.offsetWidth;
        lbImg.classList.add("is-swap");
      }
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      lb.classList.add("is-open");
      lb.setAttribute("aria-hidden", "false");
      document.body.classList.add("lb-lock");
      lbClose.focus();
    }
    function close() {
      lb.classList.remove("is-open");
      lb.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lb-lock");
      if (lastFocus) lastFocus.focus();
    }
    galItems.forEach(function (btn, i) {
      btn.addEventListener("click", function () { open(i); });
    });
    lbClose.addEventListener("click", close);
    lbPrev.addEventListener("click", function () { show(current - 1); });
    lbNext.addEventListener("click", function () { show(current + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(current - 1);
      else if (e.key === "ArrowRight") show(current + 1);
    });
    /* swipe on touch */
    var sx = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 45) show(current + (dx < 0 ? 1 : -1));
      sx = null;
    }, { passive: true });
  }

  /* subtle card tilt on hover (pointer devices only) */
  if (!reduce && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".card, .pub__body").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var dx = (e.clientX - r.left) / r.width - 0.5;
        var dy = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "translateY(-6px) rotateX(" + (-dy * 3.2) + "deg) rotateY(" + (dx * 3.2) + "deg)";
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(2) + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(2) + "%");
      });
      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }

  /* ======================================================================
     motion layer v2 — additions on top of the motion above
     ====================================================================== */
  var fine = window.matchMedia("(pointer: fine)").matches;

  /* reduced motion: counters are just their values, no waiting on a scroll */
  if (reduce) {
    Array.prototype.forEach.call(document.querySelectorAll(".count"), function (el) {
      var v = el.getAttribute("data-count");
      if (v !== null) el.textContent = v;
    });
  }

  /* ---- contact links: staggered children ---- */
  var stItems = Array.prototype.slice.call(document.querySelectorAll(".contact__links a"));
  stItems.forEach(function (el) { el.classList.add("st"); });
  if (reduce || !("IntersectionObserver" in window)) {
    stItems.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var stio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var d = stItems.indexOf(el) * 55;
        if (d) el.style.transitionDelay = d + "ms";
        el.classList.add("is-in");
        window.setTimeout(function () { el.style.transitionDelay = ""; }, d + 900);
        stio.unobserve(el);
      });
    }, { threshold: 0.2, rootMargin: "0px 0px -6% 0px" });
    stItems.forEach(function (el) { stio.observe(el); });
  }

  /* ---- nav: sliding pill behind the active section ---- */
  var navWrap = document.querySelector(".nav__links");
  if (navWrap) {
    var navInd = document.createElement("span");
    navInd.className = "nav__ind";
    navInd.setAttribute("aria-hidden", "true");
    navWrap.appendChild(navInd);

    var navActive = null;

    function placeInd(link) {
      if (!link) { navInd.classList.remove("is-on"); return; }
      navInd.style.width = (link.offsetWidth + 22) + "px";
      navInd.style.transform = "translateX(" + (link.offsetLeft - 11) + "px)";
      navInd.classList.add("is-on");
    }

    if ("MutationObserver" in window) {
      var mo = new MutationObserver(function () {
        var a = navWrap.querySelector("a.is-active");
        if (a && a !== navActive) { navActive = a; placeInd(a); }
        else if (!a && navActive) { navActive = null; placeInd(null); }
      });
      mo.observe(navWrap, { attributes: true, attributeFilter: ["class"], subtree: true });
    }

    Array.prototype.forEach.call(navWrap.querySelectorAll("a"), function (a) {
      a.addEventListener("pointerenter", function () { placeInd(a); });
      a.addEventListener("focus", function () { placeInd(a); });
    });
    navWrap.addEventListener("pointerleave", function () { placeInd(navActive); });

    var indTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(indTimer);
      indTimer = window.setTimeout(function () { placeInd(navActive); }, 160);
    }, { passive: true });
    placeInd(null);
  }

  /* ---- hero: slow drifting particle field on a small canvas ---- */
  var heroEl = document.getElementById("hero");
  var heroCanvas = null;
  if (heroEl && !reduce) {
    heroCanvas = document.createElement("canvas");
    heroCanvas.className = "hero__canvas";
    heroCanvas.setAttribute("aria-hidden", "true");
    heroEl.appendChild(heroCanvas);
  }
  if (heroCanvas && heroCanvas.getContext) {
    var pctx = heroCanvas.getContext("2d");
    var pdpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var pw = 0, ph = 0, dots = [], praf = null, plast = 0, heroVisible = true;

    var seed = function () {
      var r = heroEl.getBoundingClientRect();
      pw = Math.max(1, Math.round(r.width));
      ph = Math.max(1, Math.round(r.height));
      heroCanvas.width = Math.round(pw * pdpr);
      heroCanvas.height = Math.round(ph * pdpr);
      pctx.setTransform(pdpr, 0, 0, pdpr, 0, 0);
      var n = pw < 720 ? 22 : 44;
      dots = [];
      for (var i = 0; i < n; i++) {
        dots.push({
          x: Math.random() * pw,
          y: Math.random() * ph,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          r: Math.random() * 1.4 + 0.7,
          a: Math.random() * 0.4 + 0.18,
          violet: i % 3 === 0
        });
      }
    };

    var pframe = function (t) {
      praf = null;
      if (!heroVisible || document.hidden) return;
      var dt = plast ? Math.min(t - plast, 48) : 16;
      plast = t;
      pctx.clearRect(0, 0, pw, ph);
      var i, j, a, b, dx, dy, d2;
      for (i = 0; i < dots.length; i++) {
        a = dots[i];
        a.x += a.vx * (dt / 16);
        a.y += a.vy * (dt / 16);
        if (a.x < -20) a.x = pw + 20;
        else if (a.x > pw + 20) a.x = -20;
        if (a.y < -20) a.y = ph + 20;
        else if (a.y > ph + 20) a.y = -20;
      }
      pctx.lineWidth = 1;
      pctx.strokeStyle = "#41e0c8";
      for (i = 0; i < dots.length; i++) {
        a = dots[i];
        for (j = i + 1; j < dots.length; j++) {
          b = dots[j];
          dx = a.x - b.x; dy = a.y - b.y;
          d2 = dx * dx + dy * dy;
          if (d2 < 15000) {
            pctx.globalAlpha = (1 - d2 / 15000) * 0.13;
            pctx.beginPath(); pctx.moveTo(a.x, a.y); pctx.lineTo(b.x, b.y); pctx.stroke();
          }
        }
      }
      for (i = 0; i < dots.length; i++) {
        a = dots[i];
        pctx.globalAlpha = a.a;
        pctx.fillStyle = a.violet ? "#8b7bff" : "#41e0c8";
        pctx.beginPath(); pctx.arc(a.x, a.y, a.r, 0, 6.2832); pctx.fill();
      }
      pctx.globalAlpha = 1;
      praf = window.requestAnimationFrame(pframe);
    };

    var startP = function () { if (praf === null) praf = window.requestAnimationFrame(pframe); };
    var stopP = function () { if (praf !== null) { window.cancelAnimationFrame(praf); praf = null; } };

    seed();
    startP();

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        if (heroVisible) startP(); else stopP();
      }, { threshold: 0 }).observe(heroEl);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopP(); else startP();
    });

    var pz = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(pz);
      pz = window.setTimeout(seed, 180);
    }, { passive: true });
  }

  /* ---- section headings: gentle scroll drift ---- */
  if (!reduce) {
    var heads = Array.prototype.slice.call(document.querySelectorAll(".section__head"));
    var headTick = false;
    var driftHeads = function () {
      headTick = false;
      var vh = window.innerHeight || 800;
      for (var i = 0; i < heads.length; i++) {
        var r = heads[i].getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) continue;
        var p = (r.top + r.height / 2 - vh / 2) / vh;
        if (p > 0.6) p = 0.6; else if (p < -0.6) p = -0.6;
        heads[i].style.setProperty("--d1", (p * -16).toFixed(2) + "px");
        heads[i].style.setProperty("--d2", (p * 9).toFixed(2) + "px");
      }
    };
    window.addEventListener("scroll", function () {
      if (!headTick) { headTick = true; window.requestAnimationFrame(driftHeads); }
    }, { passive: true });
    driftHeads();
  }

  /* ---- pointer spotlight + tilt for the remaining cards ---- */
  if (!reduce && fine) {
    Array.prototype.forEach.call(
      document.querySelectorAll(".cert, .cad__item, .xp__item, .skill, .gal__item"),
      function (el) {
        el.addEventListener("pointermove", function (e) {
          var r = el.getBoundingClientRect();
          var dx = (e.clientX - r.left) / r.width - 0.5;
          var dy = (e.clientY - r.top) / r.height - 0.5;
          el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(2) + "%");
          el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(2) + "%");
          el.style.transform = "perspective(760px) rotateX(" + (-dy * 2.4).toFixed(2) + "deg) rotateY(" + (dx * 2.4).toFixed(2) + "deg)";
        });
        el.addEventListener("pointerleave", function () { el.style.transform = ""; });
      }
    );
  }
})();
