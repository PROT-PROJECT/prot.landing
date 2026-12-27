/* PROT landing: theme button, page indicator, to-top button.
   Works without GSAP. Links go through app.js' anchor handler, which knows the pinned chapters. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---------- theme: the saved choice, else the system's (first set in <head>) ---------- */
  var btn = document.querySelector('.theme-btn'), meta = document.querySelector('meta[name="theme-color"]');
  function theme(t) {
    root.setAttribute('data-theme', t);
    if (meta) meta.content = t === 'dark' ? '#12151B' : '#FAFAFA';
    if (btn) btn.setAttribute('aria-label', t === 'dark' ? '밝은 화면으로 바꾸기' : '어두운 화면으로 바꾸기');
  }
  function saved() { try { return localStorage.getItem('prot-theme'); } catch (e) { return null; } }
  theme(root.getAttribute('data-theme') || 'light');
  if (btn) btn.addEventListener('click', function () {
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('prot-theme', t); } catch (e) {}
    theme(t);
  });
  var sys = matchMedia('(prefers-color-scheme: dark)');
  if (sys.addEventListener) sys.addEventListener('change', function (e) { if (!saved()) theme(e.matches ? 'dark' : 'light'); });

  /* ---------- page indicator ---------- */
  var rail = document.querySelector('.rail'), up = document.querySelector('.to-top'), fab = document.querySelector('.fab');
  var links = Array.prototype.slice.call(document.querySelectorAll('.rail a'));
  var ids = links.map(function (a) { return a.getAttribute('href').slice(1); });
  var tick = false, last = -1;
  function update() {
    tick = false;
    var y = window.pageYOffset, vh = window.innerHeight, max = root.scrollHeight - vh;
    root.style.setProperty('--page', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    /* to top: there once half of the page is behind you; the fade itself is a CSS transition */
    var k = max > 0 && y >= max * 0.5 ? 1 : 0;
    if (up) { up.style.setProperty('--top', k); up.classList.toggle('on', !!k); }
    if (fab) fab.style.setProperty('--top', k); /* makes room for it */
    var api = root.classList.contains('reel-on') && window.IBelow && window.IBelow.api && window.IBelow.api(), at = 0, prev = 0; /* in the plain column the reel's positions no longer exist */
    ids.forEach(function (id, i) {
      var el = document.getElementById(id), top, from;
      if (api && api.times[id] != null) { top = api.y(id); from = (prev + top) / 2; } /* halfway between two pinned chapters */
      else { top = el.getBoundingClientRect().top + y; from = top - vh * 0.45; }
      if (i && y >= from) at = i;
      prev = id === 'turn' && api && api.yOf ? api.yOf('turn', 2) : top; /* the turntable has three rests: measure from its last */
    });
    if (y >= max - 2 && max > 0) at = ids.length - 1;
    if (at === last) return;
    last = at;
    links.forEach(function (a, i) {
      a.classList.toggle('past', i < at);
      if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    rail.style.setProperty('--at', at / (ids.length - 1));
  }
  function ask() { if (!tick) { tick = true; requestAnimationFrame(update); } }
  if (rail) {
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    window.addEventListener('load', ask);
    update();
  }
})();
