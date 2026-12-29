/* PROT landing: page indicator, to-top button.
   Works without GSAP. Links go through app.js' anchor handler, which knows the pinned chapters. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---------- page indicator ---------- */
  var rail = document.querySelector('.rail'), up = document.querySelector('.to-top'), fab = document.querySelector('.fab'), cue = document.querySelector('.cue');
  var links = Array.prototype.slice.call(document.querySelectorAll('.rail a'));
  var ids = links.map(function (a) { return a.getAttribute('href').slice(1); });
  var tick = false, last = -1, telling;
  function update() {
    tick = false;
    var y = window.pageYOffset, vh = window.innerHeight, max = root.scrollHeight - vh;
    root.style.setProperty('--page', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    /* to top: there once half of the page is behind you; the fade itself is a CSS transition */
    var k = max > 0 && y >= max * 0.5 ? 1 : 0;
    if (up) { up.style.setProperty('--top', k); up.classList.toggle('on', !!k); }
    if (fab) fab.style.setProperty('--top', k); /* makes room for it */
    if (cue) cue.classList.toggle('off', y > 40);
    var api = root.classList.contains('reel-on') && window.IBelow && window.IBelow.api && window.IBelow.api(), at = 0, prev = 0; /* in the plain column the reel's positions no longer exist */
    ids.forEach(function (id, i) {
      var el = document.getElementById(id), top, from;
      if (api && api.times[id] != null) { top = api.y(id); from = (prev + top) / 2; } /* halfway between two pinned chapters */
      else { top = el.getBoundingClientRect().top + y; from = top - vh * 0.45; }
      if (i && y >= from) at = i;
      prev = id === 'turn' && api && api.yOf ? api.yOf('turn', 2) : top; /* the turntable has three rests: measure from its last */
    });
    if (y >= max - 2 && max > 0) at = ids.length - 1;
    root.classList.toggle('past-hero', at > 0);
    if (at === last) return;
    /* the new section's name stays beside its dot for two seconds */
    if (last >= 0) {
      rail.classList.add('tell');
      clearTimeout(telling);
      telling = setTimeout(function () { rail.classList.remove('tell'); }, 2000);
    }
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
