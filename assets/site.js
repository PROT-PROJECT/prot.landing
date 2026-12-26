/* PROT site: shared behavior without libraries.
   Header (scrolled hairline, hide on scroll down / show on scroll up), mobile menu, legal pages (TOC highlight, reading progress). */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  try {
    var nav = doc.querySelector('.nav');
    var menu = doc.querySelector('.menu');

    // Menu: one <details>. Open (inline links) from 900px up, collapsed dropdown below; closes after picking a link
    if (menu) {
      var wide = window.matchMedia('(min-width: 900px)');
      var sync = function () { menu.open = wide.matches; };
      if (wide.addEventListener) wide.addEventListener('change', sync); else wide.addListener(sync);
      sync();
      menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () { if (!wide.matches) menu.open = false; });
      });
      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !wide.matches && menu.open) { menu.open = false; var s = menu.querySelector('summary'); if (s) s.focus(); }
      });
    }

    // Reading progress + TOC highlight on legal pages
    var layout = doc.querySelector('.doc-layout');
    var bar = null;
    if (layout) {
      var wrap = doc.createElement('div');
      wrap.className = 'read-progress';
      wrap.setAttribute('aria-hidden', 'true');
      wrap.innerHTML = '<i></i>';
      doc.body.appendChild(wrap);
      bar = wrap.firstChild;
    }
    var main = doc.getElementById('main') || doc.body;

    var lastY = window.scrollY;
    var ticking = false;
    function frame() {
      ticking = false;
      var y = window.scrollY;
      if (nav) {
        nav.classList.toggle('scrolled', y > 8);
        if (!reduceMotion) {
          var menuOpen = menu && menu.open && !window.matchMedia('(min-width: 900px)').matches;
          var focusIn = nav.contains(doc.activeElement) && doc.activeElement !== doc.body && nav.matches(':focus-within');
          var down = y > lastY + 2;
          var up = y < lastY - 2;
          if (y < 120 || up || menuOpen || focusIn) nav.classList.remove('is-hidden');
          else if (down) nav.classList.add('is-hidden');
        }
      }
      if (bar) {
        var r = main.getBoundingClientRect();
        var total = r.height - window.innerHeight;
        var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      lastY = y;
    }
    function onScroll() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(frame); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    frame();

    // TOC: mark the section whose heading is closest above the reading line
    if (layout && 'IntersectionObserver' in window) {
      var links = [].slice.call(layout.querySelectorAll('.toc a[href^="#"]'));
      var map = {};
      var targets = [];
      links.forEach(function (a) {
        var el = doc.getElementById(a.getAttribute('href').slice(1));
        if (el) { map[el.id] = a; targets.push(el); }
      });
      var visible = {};
      var current = null;
      var setCurrent = function (id) {
        if (id === current) return;
        current = id;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        if (id && map[id]) {
          map[id].setAttribute('aria-current', 'true');
          var side = layout.querySelector('.doc-side');
          if (side && side.scrollHeight > side.clientHeight) {   // keep the current entry visible inside the sticky list
            var l = map[id].getBoundingClientRect(), s2 = side.getBoundingClientRect();
            if (l.top < s2.top) side.scrollTop -= (s2.top - l.top) + 8;
            else if (l.bottom > s2.bottom) side.scrollTop += (l.bottom - s2.bottom) + 8;
          }
        }
      };
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
        var first = null;
        for (var i = 0; i < targets.length; i++) { if (visible[targets[i].id]) { first = targets[i].id; break; } }
        if (first) setCurrent(first);
        else if (!current && targets.length) setCurrent(targets[0].id);
      }, { rootMargin: '-96px 0px -55% 0px', threshold: 0 });
      targets.forEach(function (t) { io.observe(t); });
      // clicking a TOC link marks it right away
      links.forEach(function (a) {
        a.addEventListener('click', function () { setCurrent(a.getAttribute('href').slice(1)); });
      });
    }
  } catch (err) {
    if (window.console) console.warn('site.js init skipped');
  }
})();
