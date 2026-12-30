/* PROT landing
   1) loader: rolling counter + plates on a bar, the screen opens along the bar
   2) pinned 3D phone storytelling (wide screens only): hero, problem, before/after, member, 1회 PT; from the trainer on, see below.js
   3) after the reel: process phone, FAQ cards, contact card, footer
   Everything here is progressive: without this file the page is a readable stack. */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function ready() {
    clearTimeout(window.__reelFail);
    root.classList.remove('is-loading');
    root.classList.add('is-ready');
  }

  if (window.IBelow) window.IBelow.init();

  /* ---------- menu (details) ---------- */
  var menu = $('.menu');
  if (menu) {
    var wide = matchMedia('(min-width: 900px)');
    var syncMenu = function () { if (wide.matches) menu.setAttribute('open', ''); else menu.removeAttribute('open'); };
    syncMenu();
    if (wide.addEventListener) wide.addEventListener('change', syncMenu);
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') && !wide.matches) menu.removeAttribute('open');
    });
  }

  /* ---------- the floating nav steps aside once the footer arrives ---------- */
  var footer = $('.site-footer');
  if (footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      root.classList.toggle('at-footer', es[0].isIntersecting);
    }, { rootMargin: '0px 0px -55% 0px' }).observe(footer);
  }

  /* ---------- copy the mail address (works without the motion libraries); the sr-only status after the button says it aloud ---------- */
  $$('[data-copy]').forEach(function (b) {
    var label = b.textContent, say = b.nextElementSibling;
    if (say && !say.hasAttribute('role')) say = null;
    b.addEventListener('click', function () {
      var done = function (ok) {
        b.textContent = ok ? '복사됨' : '복사 실패';
        if (say) say.textContent = ok ? '메일 주소를 복사했습니다' : '메일 주소를 복사하지 못했습니다';
        setTimeout(function () { b.textContent = label; if (say) say.textContent = ''; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () { done(true); }, function () { done(false); });
      } else { done(false); }
    });
  });

  /* ---------- phone dock: shows after the first screen, steps aside at the contact panel and footer ---------- */
  var dockTick = false;
  var dockMain = $('.dock .btn-primary'), dockPlan = $('#pricing'), dockPast = false;
  function dockNow() {
    dockTick = false;
    root.classList.toggle('dock-on', window.scrollY > window.innerHeight * 0.7);
    /* once the price is on screen, the button stops pointing at it */
    if (!dockMain || !dockPlan) return;
    var past = dockPlan.getBoundingClientRect().top < window.innerHeight * 0.5;
    if (past === dockPast) return;
    dockPast = past;
    dockMain.textContent = past ? '도입 문의하기' : '월 159,000원 요금 보기';
    dockMain.setAttribute('href', past ? '#contact' : '#pricing');
    dockMain.toggleAttribute('data-inquiry', past); /* opens the form, see inquiry.js */
    if (past) dockMain.setAttribute('aria-haspopup', 'dialog'); else dockMain.removeAttribute('aria-haspopup');
  }
  window.addEventListener('scroll', function () { if (!dockTick) { dockTick = true; requestAnimationFrame(dockNow); } }, { passive: true });
  if ('IntersectionObserver' in window) {
    var ends = {};
    var endIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { ends[e.target.id || 'footer'] = e.isIntersecting; });
      root.classList.toggle('dock-off', Object.keys(ends).some(function (k) { return ends[k]; }));
    }, { rootMargin: '0px 0px -20% 0px' });
    [$('#contact'), $('.site-footer')].forEach(function (el) { if (el) endIo.observe(el); });
  }

  /* ---------- nav shows where you are ---------- */
  var reelApi = null;
  var navLinks = $$('.menu-panel a[href^="#"]');
  var marks = ['pricing', 'start', 'beacon', 'faq', 'contact'].map(function (id) { return document.getElementById(id); });
  var navTick = false;
  function navNow() {
    navTick = false;
    var id = '', line = innerHeight * 0.45;
    if (reelApi && reelApi.progress() < 1) {
      var t = reelApi.time(), k = reelApi.marks;
      id = t >= k.pricing ? 'pricing' : '';
    } else {
      marks.forEach(function (el) { if (el && el.getBoundingClientRect().top <= line) id = el.id; });
      if (id === 'start' || id === 'beacon') id = ''; /* the process and the beacon belong to no menu item */
    }
    navLinks.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === '#' + id); });
  }
  window.addEventListener('scroll', function () { if (!navTick) { navTick = true; requestAnimationFrame(navNow); } }, { passive: true });

  var gsap = window.gsap, ST = window.ScrollTrigger;
  if (!gsap || !ST) { ready(); return; }
  gsap.registerPlugin(ST);
  root.classList.add('fx');
  if (window.IBelow) window.IBelow.motion();

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (window.Lenis) {
    try {
      lenis = new window.Lenis({ lerp: 0.1, respectReducedMotion: false });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      if (root.classList.contains('is-loading')) lenis.stop();
    } catch (e) { lenis = null; }
  }
  window.__lenis = lenis;

  /* ---------- loader ---------- */
  var finished = false, loaded = false, arrived = false;
  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(hardStop);
    ready();
    if (lenis) lenis.start();
    arrive();
  }
  /* arriving on a link to a section: the story above it changes height once it is built, so go there again,
     after the page has loaded and the loader has let go of the scroll */
  function arrive() {
    if (arrived || !finished || !loaded) return;
    arrived = true;
    var id = location.hash.slice(1);
    if (id) { setTimeout(function () { go(id, true); }, 60); setTimeout(function () { go(id, true); }, 1100); }
  }
  clearTimeout(window.__reelFail);
  var hardStop = setTimeout(finish, 2000);

  (function runLoader() {
    var loader = $('.loader');
    if (!loader || !root.classList.contains('is-loading')) { finish(); return; }
    /* once per tab: not on a reload or on the way back from the policy pages (the script in <head> leaves is-loading off then) */
    try { sessionStorage.setItem('prot-seen', '1'); } catch (e) {}
    var D = 0.34;
    var strips = $$('.odo-strip', loader);
    var st = { v: 0 };
    function put(strip, pos) {
      var n = +strip.getAttribute('data-n');
      strip.style.transform = 'translate3d(0,' + (-pos * 100 / n) + '%,0)';
    }
    function render() {
      var v = st.v;
      if (v >= 100) { put(strips[0], 1); put(strips[1], 10); put(strips[2], 10); return; }
      var ones = v % 10;
      put(strips[2], ones);
      put(strips[1], Math.floor(v / 10) + Math.max(0, ones - 9));
      put(strips[0], Math.max(0, v - 99));
    }
    var pairs = [['.p1.pl', '.p1.pr'], ['.p2.pl', '.p2.pr'], ['.p3.pl', '.p3.pr']];
    var tl = gsap.timeline({ onComplete: finish });
    tl.to(st, { v: 100, duration: D, ease: 'power2.inOut', onUpdate: render }, 0);
    /* plates run along the bar and stop dead on their mark: no overshoot, each one flush with the last */
    var run = 0.18, gap = 0.05, first = 0.02;
    pairs.forEach(function (p, i) {
      var at = first + i * gap;
      p.forEach(function (sel, side) {
        var el = $(sel, loader);
        tl.fromTo(el, { x: side ? 78 : -78 }, { x: 0, duration: run, ease: 'power3.out' }, at);
        tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: run * 0.35, ease: 'none' }, at);
      });
    });
    var lock = first + 2 * gap + run * 0.8;
    tl.fromTo($('.clip.cl', loader), { x: -26, opacity: 0 }, { x: 0, opacity: 1, duration: 0.12, ease: 'power3.out' }, lock);
    tl.fromTo($('.clip.cr', loader), { x: 26, opacity: 0 }, { x: 0, opacity: 1, duration: 0.12, ease: 'power3.out' }, lock);

    /* the way in: plates fold into the bar, the bar grows into a line across the screen, the screen opens along it */
    var rod = $('.lift-rod', loader), line = $('.loader-line', loader), r = rod.getBoundingClientRect();
    loader.style.setProperty('--cut', (r.top + r.height / 2) + 'px');
    var out = 0.37, open = out + 0.1;
    tl.to('.odo', { y: 18, autoAlpha: 0, duration: 0.12, ease: 'power2.in' }, out)
      .to([$$('.clip', loader), $$('.plate', loader)], { scaleY: 0, duration: 0.12, ease: 'power3.in' }, out)
      .set(line, { opacity: 1 }, out + 0.06)
      .fromTo(line, { scaleX: r.width / window.innerWidth }, { scaleX: 1, duration: 0.14, ease: 'power2.inOut' }, out + 0.06)
      .to(rod, { autoAlpha: 0, duration: 0.06, ease: 'none' }, out + 0.06)
      .set(loader, { '--edge': 1 }, open + 0.08)
      .set(line, { opacity: 0 }, open + 0.08)
      .add(function () { root.classList.add('is-ready'); }, open + 0.12)
      .to('.loader-t', { yPercent: -101, duration: 0.32, ease: 'power3.inOut' }, open + 0.08)
      .to('.loader-b', { yPercent: 101, duration: 0.32, ease: 'power3.inOut' }, open + 0.08);
  })();

  /* ---------- pinned reel ---------- */

  function buildReel() {
    var reel = $('.reel'), stage = $('.reel-stage');
    var dev = $('.device'), rig = $('.device-rig'), tilt = $('.device-tilt'), body = $('.device-body');
    var tag = $('.device-tag'), cap = $('.device-cap'), shadow = $('.device-shadow');
    var tags = { member: $('[data-tag="member"]'), trainer: $('[data-tag="trainer"]'), admin: $('[data-tag="admin"]') };
    var C = {};
    ['hero', 'problem', 'compare', 'member', 'pt', 'trainer', 'admin', 'turn', 'pricing'].forEach(function (k) { C[k] = $('.ch--' + k); });
    var scr = { member: $('.scr-member'), pt: $('.scr-pt'), trainer: $('.scr-trainer'), admin: $('.scr-admin'), off: $('.scr-off') };
    var ptsA = $('.pts-a'), ptsB = $('.pts-b'), ptsC = $('.pts-c');
    var steps = $$('.pt-steps li');
    var navEl = $('.reel-nav'), navBtns = $$('.reel-nav button'), segs = $$('.reel-nav i');
    var glow = $('.reel-glow'), chips = $$('.d-chip');
    var dark = $('.reel-dark'), light = $('.reel-light');
    var chipZ = [130, 70, 160], chipFly = [140, -180, 90];

    var W = function () { return stage.clientWidth; };
    var H = function () { return stage.clientHeight; };
    var PH = function () { return Math.min(H() * 0.68, 620, H() - 250); };
    var AW = function () { return Math.round(Math.min(W() * 0.52, (H() - 296) * 1.5 + 16, 860)); };
    var AH = function () { return Math.round((AW() - 16) / 1.5 + 16 + 30); };
    var lines = function (k) { return $$('.ln > span', C[k]); };
    var fades = function (k) { return $$('[data-f]', C[k]); };


    gsap.set(dev, { xPercent: 23 });
    gsap.set(rig, { rotationY: -26, rotationX: 9, rotationZ: 3, scale: 1 });
    gsap.set([tag, cap, shadow], { xPercent: -50, x: 0 });

    var tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: { trigger: reel, start: 'top top', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true }
    });

    function chIn(k, t) {
      tl.set(C[k], { opacity: 1, pointerEvents: 'auto' }, t);
      tl.fromTo(lines(k), { yPercent: 115 }, { yPercent: 0, duration: 0.45, stagger: 0.07, ease: 'power3.out' }, t);
      var f = fades(k);
      if (f.length) tl.fromTo(f, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power2.out' }, t + 0.12);
    }
    function chOut(k, t) {
      tl.to(lines(k), { yPercent: -115, duration: 0.28, stagger: 0.04, ease: 'power2.in' }, t);
      var f = fades(k);
      if (f.length) tl.to(f, { opacity: 0, y: -18, duration: 0.25, ease: 'power2.in' }, t);
      tl.set(C[k], { opacity: 0, pointerEvents: 'none' }, t + 0.42);
    }
    function swapTag(a, b, t) {
      if (a) tl.to(tags[a], { autoAlpha: 0, y: -8, duration: 0.1, ease: 'power1.in' }, t);
      tl.fromTo(tags[b], { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power1.out' }, t + 0.1);
    }
    function step(i, t) {
      tl.to(steps[i], { opacity: 1, duration: 0.14, ease: 'none' }, t);
      if (i > 0) tl.to(steps[i - 1], { opacity: 0.55, duration: 0.14, ease: 'none' }, t);
    }
    function swap(el, t) {
      tl.to($('.before', el), { autoAlpha: 0, duration: 0.05, ease: 'none' }, t);
      tl.to($('.after', el), { autoAlpha: 1, duration: 0.06, ease: 'none' }, t + 0.05);
    }
    function offsetIn(el) {
      var x = 0, y = 0, n = el;
      while (n && n !== stage) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 };
    }

    /* 0 — hero: phone on the right, headline on the left; the notifications fly past on the first scroll */
    tl.to(rig, { rotationY: -20, duration: 0.35, ease: 'none' }, 0);
    tl.fromTo(chips,
      { autoAlpha: 1, x: 0, z: function (i) { return chipZ[i]; } },
      { autoAlpha: 0, x: function (i) { return chipFly[i]; }, z: 620, duration: 0.3, stagger: 0.035, ease: 'power2.in' }, 0.02);
    tl.fromTo(glow,
      { x: function () { return W() * 0.23; }, scale: 1, autoAlpha: 1 },
      { x: 0, scale: 0.86, autoAlpha: 0.55, duration: 0.65 }, 0.35);
    tl.to($$('.ln', C.hero), { x: function (i) { return (i % 2 ? 1 : -1) * W() * 0.22; }, duration: 0.36, stagger: 0.02, ease: 'power2.in' }, 0.3);
    tl.to($('.ch-main', C.hero), { opacity: 0, y: -50, duration: 0.3, ease: 'power2.in' }, 0.35);
    /* lights off for the problem; the phone waking up at 1.84 brings them back */
    tl.to(dark, { autoAlpha: 1, duration: 0.26, ease: 'power1.in' }, 0.36);
    tl.to(cap, { autoAlpha: 0, duration: 0.15, ease: 'none' }, 0.42);
    tl.set(C.hero, { opacity: 0, pointerEvents: 'none' }, 0.68);

    /* 1 — problem: the phone opens a chat and steps back; three worries sit beside it */
    tl.to(dev, { xPercent: 0, duration: 0.65 }, 0.35);
    tl.to(rig, { rotationY: 16, rotationX: 12, rotationZ: -4, scale: 0.8, duration: 0.65 }, 0.35);
    tl.to(scr.off, { autoAlpha: 1, duration: 0.3 }, 0.55);
    chIn('problem', 0.65);
    var notes = $$('.note', C.problem);
    var scatter = [{ x: 150, y: -70, r: 10 }, { x: 220, y: 20, r: -8 }, { x: 130, y: 90, r: 7 }];
    var rest = [-2.5, 1.5, -1];
    notes.forEach(function (n, i) {
      tl.fromTo(n,
        { opacity: 0, x: scatter[i].x, y: scatter[i].y, rotation: scatter[i].r, scale: 0.9 },
        { opacity: 1, x: 0, y: 0, rotation: rest[i], scale: 1, duration: 0.45, ease: 'power3.out' }, 0.74 + i * 0.08);
    });
    /* the member keeps asking, the center keeps answering */
    tl.fromTo($$('.kt-m, .kt-d2', scr.off), { autoAlpha: 0, y: 18, scale: 0.86 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.14, stagger: 0.07, ease: 'back.out(1.4)' }, 0.86);
    tl.to(rig, { rotationY: 22, duration: 0.5, ease: 'none' }, 1.0);

    /* the worries fly into the phone and the before/after panels take the stage: see compare() below, which fills a gap cut in at 1.46 */

    /* 2 — member app: the phone spins awake */
    tl.to(rig, { rotationY: -350, rotationX: 4, rotationZ: 0, scale: 1.04, duration: 0.7 }, 1.55);
    tl.to(scr.off, { autoAlpha: 0, duration: 0.06, ease: 'none' }, 1.88);
    tl.to(glow, { autoAlpha: 1, scale: 1.14, duration: 0.5, ease: 'power2.out' }, 1.86);
    tl.set(light, { autoAlpha: 1 }, 1.84);
    tl.fromTo(light, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(125% at 50% 50%)', duration: 0.26, ease: 'none' }, 1.84);
    tl.set(dark, { autoAlpha: 0 }, 2.12);
    tl.set(light, { autoAlpha: 0 }, 2.14);
    tl.to(cap, { autoAlpha: 1, duration: 0.2, ease: 'none' }, 2.1);
    swapTag(null, 'member', 2.0);
    tl.to(navEl, { autoAlpha: 1, duration: 0.25 }, 2.0);
    chIn('member', 2.0);
    tl.to(rig, { rotationY: -344, duration: 0.6, ease: 'none' }, 2.3);

    /* 3 — 1회 PT: trainer opens a slot → member sees it → member books → trainer gets the request */
    chOut('member', 2.9);
    tl.to(rig, { rotationY: -376, rotationX: 6, scale: 1, duration: 0.55 }, 2.95);
    tl.set(scr.pt, { autoAlpha: 1 }, 3.0);
    tl.fromTo(scr.pt, { xPercent: 100 }, { xPercent: 0, duration: 0.45 }, 3.0);
    tl.to(scr.member, { xPercent: -100, duration: 0.45 }, 3.0);
    swapTag('member', 'trainer', 3.12);
    chIn('pt', 3.15);
    step(0, 3.2);

    var target = $('.c.target'), tap = $('.tap');
    tl.fromTo(tap, { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.12, ease: 'power2.out' }, 3.5);
    tl.to(tap, { autoAlpha: 0, scale: 1.9, duration: 0.14, ease: 'power1.out' }, 3.64);
    tl.to(target, { backgroundColor: '#E1F3E7', borderColor: '#57B97B', duration: 0.1, ease: 'none' }, 3.64);
    tl.fromTo($('em', target), { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 0.14, ease: 'back.out(3)' }, 3.68);
    swap($('.pa-hint'), 3.72);
    swap($('.pa-sum b'), 3.76);

    tl.to(rig, { rotationY: -708, duration: 0.6 }, 3.9);
    tl.to(glow, { scale: 0.9, duration: 0.3, ease: 'power1.in' }, 3.9).to(glow, { scale: 1.14, duration: 0.3, ease: 'power1.out' }, 4.2);
    tl.set(ptsA, { autoAlpha: 0 }, 4.2);
    tl.set(ptsB, { autoAlpha: 1 }, 4.2);
    swapTag('trainer', 'member', 4.12);
    step(1, 4.25);

    var chip = $('.chip-sel'), cta = $('.pts-b .pb-cta');
    step(2, 4.8);
    tl.to(chip, { backgroundColor: '#FF4238', borderColor: '#FF4238', color: '#fff', duration: 0.1, ease: 'none' }, 4.86);
    tl.to(cta, { scale: 0.93, duration: 0.07, ease: 'power1.in' }, 5.0);
    tl.to(cta, { scale: 1, backgroundColor: '#10131A', duration: 0.1, ease: 'power1.out' }, 5.07);
    swap(cta, 5.07);

    /* back to the trainer: one full spin per story is enough, so this hand-over is a slide inside the screen */
    tl.to(rig, { rotationY: -700, duration: 0.45 }, 5.2);
    tl.set(ptsC, { autoAlpha: 1 }, 5.2);
    tl.fromTo(ptsC, { xPercent: 100 }, { xPercent: 0, duration: 0.4 }, 5.2);
    tl.to(ptsB, { xPercent: -100, duration: 0.4 }, 5.2);
    tl.set(ptsB, { autoAlpha: 0 }, 5.62);
    swapTag('member', 'trainer', 5.42);
    step(3, 5.55);
    tl.fromTo($('.pc-toast'), { autoAlpha: 0, yPercent: -170 }, { autoAlpha: 1, yPercent: 0, duration: 0.26, ease: 'back.out(1.7)' }, 5.8);

    /* 4..7 — trainer, admin, turntable, price card: see below.js (times are before the rests are cut in) */
    var below = window.IBelow.reel({
      tl: tl, stage: stage, dev: dev, rig: rig, tag: tag, cap: cap, shadow: shadow, glow: glow, C: C, scr: scr, tags: tags, navEl: navEl,
      W: W, H: H, PH: PH, chIn: chIn, chOut: chOut
    });

    /* before / after: played inside its own gap, so the times of the chapters around it stay as they are */
    var CMP_AT = 1.46, CMP = 2.0;
    function compare(t) {
      chOut('problem', t);
      notes.forEach(function (n, i) {
        var at = t + i * 0.07;
        tl.to(n, {
          x: function () { return W() / 2 - offsetIn(n).x; },
          y: function () { return H() / 2 - offsetIn(n).y; },
          scale: 0.1, rotation: [-40, 30, -24][i], duration: 0.5, ease: 'power2.in'
        }, at);
        tl.to(n, { opacity: 0, duration: 0.12, ease: 'none' }, at + 0.4);
      });
      var a = $('.cmp-a', C.compare), b = $('.cmp-b', C.compare);
      tl.to(dev, { autoAlpha: 0, duration: 0.14, ease: 'none' }, t + 0.6);
      tl.set(C.compare, { opacity: 1, pointerEvents: 'auto' }, t + 0.64);
      tl.fromTo(lines('compare'), { yPercent: 115 }, { yPercent: 0, duration: 0.35, ease: 'power3.out' }, t + 0.64);
      tl.fromTo(a, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.35, ease: 'power3.out' }, t + 0.68);
      tl.fromTo($$('.cv-b', a), { opacity: 0, x: -70, scale: 0.3 }, { opacity: 1, x: 0, scale: 1, duration: 0.2, stagger: 0.07, ease: 'back.out(1.5)' }, t + 0.86); /* out of the phone */
      tl.fromTo(b, { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.35, ease: 'power3.out' }, t + 0.84);
      tl.to(C.compare, { opacity: 0, y: -40, duration: 0.2, ease: 'power2.in' }, t + 1.72);
      tl.set(C.compare, { pointerEvents: 'none' }, t + 1.92);
      tl.to(dev, { autoAlpha: 1, duration: 0.14, ease: 'none' }, t + 1.86);
    }

    /* rests: every chapter gets a stretch of scroll where nothing moves, so it can be read.
       Each pair is [time in the choreography above, length of the rest]. */
    var holds = [[1.42, 0.5], [CMP_AT, CMP], [2.72, 0.5], [3.88, 0.3], [4.72, 0.25], [5.16, 0.25], [6.12, 0.35]].concat(below.holds).sort(function (p, q) { return p[0] - q[0]; });
    var T = below.T;
    for (var hi = holds.length - 1; hi >= 0; hi--) tl.shiftChildren(holds[hi][1], false, holds[hi][0]);
    var M = function (t) { var s = 0; holds.forEach(function (h) { if (t >= h[0]) s += h[1]; }); return t + s; };
    var Mb = function (t) { var s = 0; holds.forEach(function (h) { if (t > h[0]) s += h[1]; }); return t + s; };
    compare(Mb(CMP_AT));
    var END = M(T) + 0.6;
    tl.set({}, {}, END);
    root.style.setProperty('--reel-vh', String(Math.round(END * 62 + 100)));

    /* the floating nav follows the lights */
    var darkFrom = 0.5, darkTo = M(1.9);
    tl.eventCallback('onUpdate', function () {
      var t = tl.time();
      root.classList.toggle('reel-dark-on', t > darkFrom && t < darkTo);
    });

    /* segment bar: the last segment runs through the admin screen; the turntable brings its own tabs */
    [[2.0, 2.9], [2.9, 6.3], [6.3, below.adminAt], [below.adminAt, below.turnAt]].forEach(function (r, i) {
      var a = M(r[0]), b = M(r[1]);
      tl.fromTo(segs[i], { scaleX: 0 }, { scaleX: 1, duration: b - a, ease: 'none' }, a);
      tl.to(navBtns[i], { opacity: 1, duration: 0.1, ease: 'none' }, a);
    });

    /* pointer tilt on its own wrapper so it never fights the scroll timeline */
    var tilts = [tilt].concat(below.tilts);
    var qxs = tilts.map(function (t) { return gsap.quickTo(t, 'rotationY', { duration: 0.7, ease: 'power3' }); });
    var qys = tilts.map(function (t) { return gsap.quickTo(t, 'rotationX', { duration: 0.7, ease: 'power3' }); });
    var qx = function (v) { qxs.forEach(function (q) { q(v); }); };
    var qy = function (v) { qys.forEach(function (q) { q(v); }); };
    var px = 0, py = 0, vel = 0;
    function lean() {
      var v = Math.max(-1, Math.min(1, vel / 60));
      qx(px);
      qy(py - v * 6);
    }
    function onMove(e) {
      var r = stage.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width - 0.5) * 12;
      py = -((e.clientY - r.top) / r.height - 0.5) * 9;
      lean();
    }
    function onVel(e) { vel = (e && e.velocity) || 0; lean(); }
    stage.addEventListener('pointermove', onMove);
    if (lenis) lenis.on('scroll', onVel);

    /* the stops: the middle of every rest. The scroll snaps to them, and anchors land on them. */
    var stopT = [0, Mb(1.42) + 0.25, Mb(CMP_AT) + 1.45, Mb(2.72) + 0.25, Mb(3.88) + 0.15, Mb(4.72) + 0.12, Mb(5.16) + 0.12, Mb(6.12) + 0.17];
    var base = stopT.length;
    below.stops.forEach(function (t) { stopT.push(Mb(t) + 0.2); });
    var nm = below.named;
    var times = { hero: 0, problem: stopT[1], compare: stopT[2], member: stopT[3], pt: stopT[4], trainer: stopT[base + nm.trainer], admin: stopT[base + nm.admin], turn: stopT[base + nm.turn], pricing: stopT[base + nm.pricing] };
    reelApi = {
      times: times,
      drag: false,
      travel: travel,
      dist: below.dist,
      stops: function () { var s = tl.scrollTrigger; return stopT.map(function (t) { return Math.round(s.start + (s.end - s.start) * (t / END)); }); },
      yOf: function (name, i) { var s = tl.scrollTrigger; return Math.round(s.start + (s.end - s.start) * (stopT[base + nm[name] + (i || 0)] / END)); },
      marks: { pricing: M(below.priceAt) },
      time: function () { return tl.scrollTrigger.progress * END; },
      progress: function () { return tl.scrollTrigger.progress; },
      flush: function () { var st = tl.scrollTrigger; st.update(); tl.totalProgress(st.progress); },
      y: function (id) { var s = tl.scrollTrigger; return s.start + (s.end - s.start) * (times[id] / END); }
    };
    window.IBelow.bind(reelApi, lenis);

    return function () {
      below.dispose();
      stage.removeEventListener('pointermove', onMove);
      if (lenis) lenis.off('scroll', onVel);
      root.classList.remove('reel-dark-on');
      reelApi = null;
      root.style.removeProperty('--reel-vh');
    };
  }

  var mm = gsap.matchMedia();
  mm.add('(min-width: 960px) and (min-height: 600px)', function () {
    root.classList.add('reel-on');
    var clean = buildReel();
    return function () {
      clean();
      root.classList.remove('reel-on');
      requestAnimationFrame(function () { ST.refresh(); });
    };
  });

  /* ---------- anchors: chapters inside the pinned reel map to scroll positions ---------- */
  function go(id, instant) {
    var y, el = document.getElementById(id);
    if (reelApi && reelApi.times[id] != null) y = reelApi.y(id);
    else if (id === 'start' && reelApi && window.IBelow.startStops && window.IBelow.startStops()) y = window.IBelow.startStops()[0];
    else if (el) y = el.getBoundingClientRect().top + window.pageYOffset - (reelApi ? 0 : 84);
    else return false;
    var flush = function () { if (reelApi && reelApi.flush) reelApi.flush(); };
    if (instant && Math.abs(window.pageYOffset - y) < 3) { flush(); return true; }
    if (lenis) {
      if (instant) { lenis.scrollTo(y, { immediate: true, force: true }); ST.update(); flush(); }
      else travel(y, 1.4, null, flush);
    } else window.scrollTo(0, y);
    return true;
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-go]');
    if (btn) { go(btn.getAttribute('data-go')); return; }
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (id && go(id)) e.preventDefault();
  });

  /* waiting chapters are transparent but still in the tab order: when the keyboard lands in one, bring it on */
  document.addEventListener('focusin', function (e) {
    var ch = reelApi && e.target.closest && e.target.closest('.reel .ch');
    if (!ch || !e.target.matches(':focus-visible') || reelApi.times[ch.id] == null) return;
    if (getComputedStyle(ch).opacity > 0.5 && reelApi.progress() < 1) return;
    go(ch.id, true);
  });

  /* ---------- snap: on wide screens a scroll always comes to rest on a whole screen ----------
     Rests are the reel's chapter stops and every section after it. A section taller than the window is a
     range you can scroll through freely. The wheel never moves the page by itself: one flick turns exactly
     one screen. Whatever else leaves the page between two rests (scrollbar, touch) glides on to one. */
  var rests = [], gliding = false, glideTo = null, scrollT = 0, cameFrom = null, barDrag = false, glideBy = 0;
  var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  function measureRests() {
    rests = [];
    if (!reelApi || coarse || /nosnap/.test(location.search)) return; /* touch screens keep their own momentum; ?nosnap is for captures */
    var vh = window.innerHeight, max = ST.maxScroll(window);
    reelApi.stops().forEach(function (y) { rests.push([y, y]); });
    var ss = window.IBelow.startStops && window.IBelow.startStops();
    if (ss) ss.forEach(function (y) { rests.push([y, y]); });
    $$('main > .section, .site-footer').forEach(function (el) {
      var top = Math.round(el.getBoundingClientRect().top + window.pageYOffset);
      var a = Math.min(top, max);
      rests.push([a, Math.min(Math.max(a, top + el.offsetHeight - vh), max)]);
    });
    rests.sort(function (p, q) { return p[0] - q[0]; });
  }
  /* every scroll the page makes by itself goes through here: while it runs, the snap keeps its hands off */
  function travel(y, dur, easing, done) {
    gliding = true; glideTo = y; cameFrom = null; glideBy = performance.now() + dur * 1000 + 300;
    clearTimeout(scrollT);
    var end = function () { gliding = false; if (done) done(); };
    if (lenis) {
      var o = { duration: dur, force: true, onComplete: end };
      if (easing) o.easing = easing;
      lenis.scrollTo(y, o);
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
      setTimeout(end, 800);
    }
  }
  function glide(y) {
    var dur = Math.max(0.55, Math.min(1.1, Math.abs(y - window.pageYOffset) / 850));
    travel(y, dur, function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; });
  }
  function settle() {
    var start = cameFrom;
    cameFrom = null;
    if (gliding || !rests.length || (reelApi && reelApi.drag)) return;
    var y = lenis ? lenis.targetScroll : window.pageYOffset;
    var dir = start == null ? 0 : y - start;
    for (var i = 0; i < rests.length; i++) {
      var r = rests[i];
      if (y >= r[0] - 2 && y <= r[1] + 2) return;
      if (y < r[0]) {
        var prev = i ? rests[i - 1][1] : 0;
        if (Math.abs(dir) < 40) glide(y - prev < r[0] - y ? prev : r[0]); /* a nudge goes back where it was */
        else glide(dir > 0 ? r[0] : prev);
        return;
      }
    }
  }
  function userMoved() { gliding = false; if (cameFrom == null) cameFrom = window.pageYOffset; }
  /* wheel: one flick, one screen. Everything that arrives while the page turns is dropped, and so is the fading
     tail a trackpad keeps sending afterwards. A new flick is a pause, a turn back, a clear push, or a mouse wheel
     still being rolled (full, even notches). Capture phase, so Lenis never sees the events handled here. */
  var wLast = 0, wSize = 0, wDir = 0, wSum = 0, wSpent = false;
  window.addEventListener('wheel', function (e) {
    if (!rests.length || e.ctrlKey || root.classList.contains('iq-on') || root.classList.contains('is-loading')) { userMoved(); return; }
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.deltaY || (reelApi && reelApi.drag)) return;
    var now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
    var size = Math.abs(d), dir = d > 0 ? 1 : -1;
    var fresh = now - wLast > 140 || dir !== wDir || size > wSize * 1.6 + 8 || (size >= 100 && size === wSize);
    wLast = now; wSize = size; wDir = dir;
    if (gliding && now < glideBy) { wSpent = true; return; }
    gliding = false; /* a glide that was cut short never reports its end */
    if (fresh) { wSpent = false; wSum = 0; }
    if (wSpent) return;
    var y = lenis ? lenis.targetScroll : window.pageYOffset, i, r;
    for (i = 0; i < rests.length; i++) {
      r = rests[i];
      if (dir > 0 ? y >= r[0] - 2 && y < r[1] - 2 : y > r[0] + 2 && y <= r[1] + 2) {
        /* inside a section longer than the window: scroll it, and stop at its edge */
        var to = Math.max(r[0], Math.min(r[1], y + d));
        if (to === r[0] || to === r[1]) wSpent = true;
        if (lenis) lenis.scrollTo(to, { lerp: 0.1, force: true }); else window.scrollTo(0, to);
        return;
      }
    }
    wSum += size;
    if (wSum < 12) return; /* a finger resting on the trackpad */
    wSpent = true;
    stepRest(dir);
  }, { passive: false, capture: true });
  window.addEventListener('touchstart', userMoved, { passive: true });
  /* keys move one screen at a time; inside a section longer than the window they scroll as usual */
  function stepRest(dir) {
    if (!rests.length) return false;
    var y = gliding && glideTo != null ? glideTo : window.pageYOffset, i, r;
    if (dir > 0) {
      for (i = 0; i < rests.length; i++) {
        r = rests[i];
        if (y >= r[0] - 2 && y < r[1] - 2) return false;
        if (r[0] > y + 2) { glide(r[0]); return true; }
      }
    } else {
      for (i = rests.length - 1; i >= 0; i--) {
        r = rests[i];
        if (y > r[0] + 2 && y <= r[1] + 2) return false;
        if (r[1] < y - 2) { glide(r[1]); return true; }
      }
    }
    return false;
  }
  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return; /* the turntable tabs handle their own arrows */
    var k = e.key, t = e.target, tag = t && t.tagName;
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable);
    var down = k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey);
    var up = k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey);
    if (k === ' ' && t && t.closest && t.closest('a, button, summary, [role="button"]')) down = up = false;
    if (!typing && !e.altKey && !e.ctrlKey && !e.metaKey && (down || up) && stepRest(down ? 1 : -1)) { e.preventDefault(); return; }
    userMoved();
  });
  /* dragging the scrollbar: wait until it is let go */
  function barUp() { if (!barDrag) return; barDrag = false; clearTimeout(scrollT); scrollT = setTimeout(settle, 120); }
  window.addEventListener('mousedown', function (e) { if (e.clientX >= document.documentElement.clientWidth) { userMoved(); barDrag = true; } });
  window.addEventListener('mouseup', barUp);
  window.addEventListener('mousemove', function (e) { if (barDrag && !e.buttons) barUp(); }, { passive: true });
  window.addEventListener('scroll', function () {
    if (gliding || !rests.length) return;
    if (cameFrom == null) cameFrom = window.pageYOffset;
    if (barDrag) return;
    clearTimeout(scrollT);
    scrollT = setTimeout(settle, 190);
  }, { passive: true });
  ST.addEventListener('refresh', measureRests);
  /* an answer opening or closing moves everything below it */
  var faqT = 0;
  document.addEventListener('toggle', function (e) {
    if (!e.target.closest || !e.target.closest('.faq')) return;
    clearTimeout(faqT);
    faqT = setTimeout(function () { ST.refresh(); }, 80);
  }, true);

  window.addEventListener('load', function () {
    ST.refresh();
    loaded = true;
    arrive();
  });
  /* the web font may arrive after the page: measure again once (true = wait for the scroll to end) */
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { ST.refresh(true); }, { once: true });
})();
