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
  document.querySelectorAll(".cards, .skills").forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.setAttribute("data-d", String(i % 4));
    });
  });
  document.querySelectorAll(".pubs .pub").forEach(function (pub, i) {
    pub.setAttribute("data-d", String(Math.min(i, 3)));
  });

  var pubsList = document.querySelector(".pubs");

  if (!("IntersectionObserver" in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
    if (pubsList) pubsList.classList.add("is-in");
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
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

  /* subtle card tilt on hover (pointer devices only) */
  if (!reduce && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".card, .pub__body").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var dx = (e.clientX - r.left) / r.width - 0.5;
        var dy = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "translateY(-6px) rotateX(" + (-dy * 3.2) + "deg) rotateY(" + (dx * 3.2) + "deg)";
      });
      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }
})();
