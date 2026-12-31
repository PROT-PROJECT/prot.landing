/* PROT landing: everything under 1회 PT.
   reel(): continues the pinned timeline (trainer, admin, turntable, price card) with two more phones on the same stage.
   init(): the small phone of the process steps, the swipe version of the turntable (stack mode).
   motion(): scroll motion for stack mode (only when app.js has turned effects on).
   Nothing here is needed to read the page: the content lives in the HTML. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var IMG = 'images/';

  /* ---------- pieces ---------- */
  function shell(screen, island) {
    return '<i class="d-edge"></i><i class="d-edge"></i><i class="d-edge"></i><i class="d-edge"></i><i class="d-edge"></i><i class="d-edge"></i>' +
      '<div class="d-back"><img src="' + IMG + 'wordmark-white.webp" alt="" width="800" height="158"></div>' +
      '<div class="d-front"><div class="d-screen">' + screen + '</div>' + (island ? '<span class="d-island"></span>' : '') + '</div>';
  }
  function lpHTML(screen) {
    return '<div class="lp"><div class="lp-rig"><div class="lp-tilt"><div class="lp-float"><div class="lp-body">' + shell(screen, true) + '</div></div></div></div></div>';
  }

  function lift(img, iw, ih, x, y, w, h) {
    return '<i class="pop crop" style="--img:url(' + IMG + img + ');--iw:' + iw + ';--ih:' + ih + ';--x:' + x + ';--y:' + y + ';--w:' + w + ';--h:' + h + '"></i>';
  }
  /* lifted cards: rebuilt in HTML in the app's own style (sample data), so they are crisp and complete */
  var L_STATS = '<div class="pop lc lc-stats"><div class="lc-two"><p><small>오늘 PT</small><b>6</b><em>2 완료</em></p><p><small>승인 대기</small><b>2</b><em>새 예약 요청</em></p></div><div class="lc-row"><time>14:00</time><span><b>회원 A</b><u>NEW</u><em>하체 · 신규</em></span></div></div>';
  var L_SCHED = '<div class="pop lc lc-sched"><div class="lc-head"><b>일정</b><small>5월 12일 ~ 18일</small></div><div class="ls">' +
    '<span class="ls-d" style="grid-area:1/1">월<b>12</b></span><span class="ls-d" style="grid-area:1/2">화<b>13</b></span><span class="ls-d" style="grid-area:1/3">수<b>14</b></span>' +
    '<i class="ls-f" style="grid-area:2/1/5/2"></i><i class="ls-f" style="grid-area:2/2/7/3"></i><i class="ls-f" style="grid-area:3/3/6/4"></i>' +
    '<span class="ls-b" style="grid-area:3/1/4/2">회원 A</span><span class="ls-b" style="grid-area:6/2/7/3">회원 B</span></div>' +
    '<p class="ls-l"><i class="g"></i>가능<i class="r"></i>마감</p></div>';
  var L_KPI = '<div class="pop lc lc-kpi"><p class="k">앱 이용중 회원</p><p class="v">312명</p><p class="d"><b>+9 명</b> 지난달 대비</p></div>';
  var L_INQ = '<div class="pop lc lc-inq"><div class="lc-head"><b>헬스장 문의 내역</b></div><p class="lq-t"><u class="on">전체 12</u><u>미응답 2</u></p>' +
    '<div class="lq"><span><b>회원 A</b><em>5층 샤워실 온수가 미지근해요.</em></span><small>30분</small><i>응답</i></div>' +
    '<div class="lq"><span><b>회원 B</b><em>PT 상담은 어떻게 하나요?</em></span><small>2시간 전</small><i>응답</i></div></div>';
  var L_BOOK = '<div class="pop lc lc-book"><div class="lc-head"><b>1회 PT 예약</b><small>예시</small></div><div class="lc-row"><time>14:00</time><span><b>하체 PT 1회</b><em>5월 13일 · 예약 요청</em></span></div><p class="bk-btn">예약 요청을 보냈습니다</p></div>';

  function makeDevice(kind) {
    var el = document.createElement('div');
    el.className = 'device device--x device--' + kind;
    el.setAttribute('aria-hidden', 'true');
    var scr, tag, lifts;
    if (kind === 'b') {
      scr = '<div class="scr"><img src="' + IMG + 'screen-trainer-schedule.webp" alt="" width="720" height="1558"></div>';
      tag = '<span data-tag="sched">일정 화면</span>';
      lifts = L_SCHED;
    } else {
      scr = '<div class="scr scr-owner"><div class="d-bar"><i></i><i></i><i></i><span>PROT Admin</span></div><img src="' + IMG + 'screen-admin-dashboard.webp" alt="" width="1440" height="960"></div>';
      tag = '<span data-tag="admin">관리자 웹</span>';
      lifts = L_KPI + L_INQ;
    }
    el.innerHTML = '<div class="device-shadow"></div><div class="device-tag">' + tag + '</div>' +
      '<div class="device-enter"><div class="device-rig"><div class="device-tilt"><div class="device-float"><div class="device-body">' + shell(scr, kind === 'b') + '</div>' + lifts + '</div></div></div></div>';
    return {
      el: el, rig: $('.device-rig', el), tilt: $('.device-tilt', el), shadow: $('.device-shadow', el), tag: $('.device-tag', el),
      span: $('.device-tag span', el), lifts: $$('.pop', el)
    };
  }

  /* ---------- the pinned timeline, from the 1회 PT rest on ---------- */
  function reel(x) {
    var tl = x.tl, stage = x.stage, W = x.W, PH = x.PH, C = x.C, scr = x.scr;
    var K = 0.52, t0 = 6.3, HL = 0.32;
    var T = function (t) { return t0 + (t - t0) * K; };
    var D = function (d) { return d * K; };
    var holds = [], stops = [];
    function hold(t) { holds.push([T(t), HL]); stops.push(T(t)); }

    var A = { el: x.dev, rig: x.rig, tag: x.tag, shadow: x.shadow, tilt: $('.device-tilt', x.dev), span: x.tags.trainer, k: 0 };
    A.el.classList.add('device--a');
    A.el.querySelector('.device-float').insertAdjacentHTML('beforeend', L_STATS + L_BOOK);
    A.lifts = $$('.pop', A.el);
    var B = makeDevice('b'), Cd = makeDevice('c');
    B.k = 1; Cd.k = 2;
    stage.insertBefore(B.el, x.dev);
    stage.appendChild(Cd.el);
    var devs = [A, B, Cd];
    devs.forEach(function (d) { var fr = $('.d-front', d.el); fr.insertAdjacentHTML('beforeend', '<span class="d-glare"></span>'); d.glare = $('.d-glare', fr); });
    var S1 = 0.94;
    A.el.style.setProperty('--lz', (1 / S1).toFixed(3)); B.el.style.setProperty('--lz', (1 / S1).toFixed(3));
    A.el.style.setProperty('--lf', '1.1'); B.el.style.setProperty('--lf', '1.1'); Cd.el.style.setProperty('--lf', '1.2'); Cd.el.style.setProperty('--lz', '1');
    function chIn2(k, t) {                       /* quick: the old chapter is fully out before this one starts */
      tl.set(C[k], { opacity: 1, pointerEvents: 'auto' }, t);
      tl.fromTo($$('.ln > span', C[k]), { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.28, stagger: 0.04, ease: 'power3.out' }, t);
      var f = $$('[data-f]', C[k]);
      if (f.length) tl.fromTo(f, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.26, stagger: 0.05, ease: 'power2.out' }, t + 0.08);
    }
    function chOut2(k, t, ease, fdur) {
      ease = ease || 'power2.in';
      tl.to($$('.ln > span', C[k]), { yPercent: -115, opacity: 0, duration: 0.12, stagger: 0.02, ease: ease }, t);
      var f = $$('[data-f]', C[k]);
      if (f.length) tl.to(f, { opacity: 0, y: -14, duration: fdur || 0.2, ease: ease }, t);
      tl.set(C[k], { opacity: 0, pointerEvents: 'none' }, t + 0.18);
    }

    /* sizes: the owner's screen is as wide as the stage allows, the phones follow the hero phone */
    var SZ = { cw: 600, ch: 400, ts: 0.85 }, ZN = { c: 240, w: 700 }, SP = 0.9;
    function size() {
      var ph = PH(), Hh = x.H(), Wv = W();
      var L = parseFloat(getComputedStyle(C.admin).paddingLeft) || 130, cwid = Wv - 2 * L;
      var zl = L + cwid * 0.37 + 40, zr = Wv - L;                       /* the right part of the container, next to the copy column */
      ZN.c = (zl + zr) / 2 - Wv / 2; ZN.w = zr - zl;
      SZ.cw = Math.round(Math.min(ZN.w - 8, (Hh - 230 - 46) * 1.5 + 16, 900));
      SZ.ch = Math.round((SZ.cw - 16) / 1.5 + 16 + 30);
      var cwT = Math.min(ph * 1.2, ZN.w * 0.74, ((Hh - 210) / 1.064 - 46) * 1.5 + 16);
      SZ.ts = Math.max(0.5, Math.min(1, cwT / SZ.cw));
      SP = Math.max(0.5, Math.min(1, (Hh - 210) / (ph * 1.064)));
      stage.style.setProperty('--cw', SZ.cw + 'px');
      stage.style.setProperty('--chh', SZ.ch + 'px');
    }
    size();
    var onRefresh = function () { size(); };
    ST.addEventListener('refreshInit', onRefresh);

    gsap.set([B.tag, B.shadow, Cd.tag, Cd.shadow], { xPercent: -50, x: 0 });
    gsap.set([A.lifts, B.lifts, Cd.lifts], { xPercent: -50, yPercent: -50 });

    /* perspective helpers: where does a device at pose o end up on the screen */
    var PERSP = 1500;
    var hh = function (k) { return (k === 2 ? SZ.ch : PH()) / 2; };
    var wd = function (k) { return k === 2 ? SZ.cw : PH() * 0.478; };
    var fct = function (o) { return PERSP / (PERSP - o.z); };
    function foot(k, o) {
      var f = fct(o);
      return { x: o.x * f, y: f * (o.s * hh(k) + o.y) - PH() / 2, sx: f * o.s * wd(k) * 1.15 / (PH() * 0.478 * 1.5) };
    }
    function tagp(k, o) {
      var f = fct(o);
      return { x: o.x * f, y: f * (-o.s * hh(k) + o.y) + PH() / 2 };
    }
    function place(d, get, dur, t, ease) {
      ease = ease || 'power2.inOut';
      tl.to(d.rig, { x: function () { return get().x; }, y: function () { return get().y; }, z: function () { return get().z; }, rotationY: function () { return get().ry; }, scale: function () { return get().s; }, duration: dur, ease: ease }, t);
      tl.to(d.shadow, { x: function () { return foot(d.k, get()).x; }, y: function () { return foot(d.k, get()).y; }, scaleX: function () { return foot(d.k, get()).sx; }, duration: dur, ease: ease }, t);
      tl.to(d.tag, { x: function () { return tagp(d.k, get()).x; }, y: function () { return tagp(d.k, get()).y; }, duration: dur, ease: ease }, t);
    }

    var zc = function () { return ZN.c; };
    var dx = function () { return Math.min(PH() * 0.27, (ZN.w - PH() * 0.478 * S1) / 2 - 6); };
    var PA1 = function () { return { x: zc() - dx(), y: 0, z: 0, ry: -709, s: S1 }; };
    var PB1 = function () { return { x: zc() + dx(), y: 0, z: -10, ry: -11, s: S1 }; };
    /* admin scene: the phones sink out of the stage (no spin, so no back side), the owner's screen takes the middle */
    var sink = function () { return x.H() / 2 + PH() * 0.55; };
    var PA2 = function () { return { x: zc() - dx(), y: sink(), z: -40, ry: -709, s: S1 * 0.92 }; };
    var PB2 = function () { return { x: zc() + dx(), y: sink(), z: -40, ry: -11, s: S1 * 0.92 }; };
    var PC2 = function () { return { x: zc(), y: 0, z: 0, ry: -4, s: 1 }; };

    var rowsT = $$('.pop-steps li', C.trainer), rowsA = $$('.pop-steps li', C.admin);
    /* --hl: 0 dim, 1 ink; the colors themselves live in extras.css */
    gsap.set([rowsT, rowsA], { '--hl': 0 });
    function act(rows, on, off, t) {
      [].concat(on).forEach(function (i) { tl.to(rows[i], { '--hl': 1, duration: 0.14, ease: 'none' }, t); });
      [].concat(off).forEach(function (i) { tl.to(rows[i], { '--hl': 0, duration: 0.14, ease: 'none' }, t); });
    }
    function liftIn(d, i, t, ox, oy) {
      var el = d.lifts[i];
      tl.fromTo(el, { autoAlpha: 0, z: 0, scale: 0.82, x: function () { return ox() * 0.4; }, y: function () { return oy() + 18; } },
        { autoAlpha: 1, z: 48, scale: 1, x: ox, y: oy, duration: D(0.3), ease: 'power3.out' }, t);
    }
    function liftOut(d, i, t) {
      tl.to(d.lifts[i], { autoAlpha: 0, z: 0, scale: 0.82, duration: D(0.18), ease: 'power2.in' }, t);
    }
    var zero = function () { return 0; };

    /* --- trainer: the same phone turns to the trainer home; a second one glides out from behind it --- */
    chOut2('pt', T(6.3));
    place(A, PA1, D(0.7), T(6.32));
    tl.to(x.rig, { rotationX: 4, duration: D(0.7) }, T(6.32));
    tl.to(x.cap, { y: function () { return -PH() * (1 - S1) / 2; }, duration: D(0.7) }, T(6.32));
    tl.to(x.glow, { scaleX: 1.2, x: function () { return zc(); }, duration: D(0.8) }, T(6.32));
    tl.to(x.scr.trainer, { autoAlpha: 1, duration: 0.25, ease: 'none' }, T(6.4));
    tl.set(x.scr.pt, { autoAlpha: 0 }, T(6.55));
    gsap.set(B.rig, { rotationX: 4 });
    tl.set(B.rig, { visibility: 'visible' }, T(6.45));
    tl.fromTo(B.rig, { x: function () { return zc() - dx(); }, y: 0, z: -70, rotationY: 11, scale: S1 }, { x: function () { return zc() + dx(); }, z: -10, rotationY: -11, duration: D(0.75), ease: 'power2.inOut' }, T(6.5));
    tl.fromTo(B.shadow, { x: function () { return zc() - dx(); }, y: function () { return foot(1, PB1()).y; }, scaleX: function () { return foot(1, PB1()).sx; }, autoAlpha: 0 }, { x: function () { return foot(1, PB1()).x; }, autoAlpha: 1, duration: D(0.75), ease: 'power2.inOut' }, T(6.5));
    tl.to(B.tag, { x: function () { return tagp(1, PB1()).x; }, y: function () { return tagp(1, PB1()).y; }, duration: 0.01 }, T(6.5));
    tl.fromTo(B.span, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: 'power1.out' }, T(7.0));
    chIn2('trainer', T(6.3) + 0.26);
    var aY = function () { return -PH() * 0.16; };
    var bY = function () { return -PH() * 0.03; };
    var aX = function () { return 0; };
    var bX = function () { return 0; };
    act(rowsT, 0, [], T(7.0));
    liftIn(A, 0, T(7.0), aX, aY);
    hold(7.5);
    liftOut(A, 0, T(7.65)); act(rowsT, 1, 0, T(7.65));
    liftIn(B, 0, T(7.72), bX, bY);
    hold(8.2);
    liftOut(B, 0, T(8.35)); act(rowsT, 2, 1, T(8.35));

    /* --- admin: the phones sink away, the owner's screen rises in the middle --- */
    var adminAt = 8.85;
    chOut2('trainer', T(adminAt));
    tl.to(x.tags.trainer, { autoAlpha: 0, duration: 0.1, ease: 'none' }, T(adminAt));
    tl.to(B.span, { autoAlpha: 0, duration: 0.1, ease: 'none' }, T(adminAt));
    tl.to([A.shadow, B.shadow], { autoAlpha: 0, duration: D(0.3), ease: 'none' }, T(adminAt));
    place(A, PA2, D(0.8), T(adminAt + 0.02), 'power2.inOut');
    place(B, PB2, D(0.8), T(adminAt + 0.02), 'power2.inOut');
    tl.to(x.cap, { autoAlpha: 0, duration: 0.1, ease: 'none' }, T(adminAt));
    tl.to(x.glow, { scaleX: 1.1, x: function () { return zc(); }, duration: D(0.7) }, T(adminAt + 0.05));
    /* the member screen goes back into the glass while the phone is out of sight */
    tl.to(scr.member, { xPercent: 0, duration: 0.02, ease: 'none' }, T(adminAt + 0.9));
    tl.to(scr.trainer, { autoAlpha: 0, duration: 0.02, ease: 'none' }, T(adminAt + 0.9));
    tl.set(Cd.rig, { visibility: 'visible' }, T(adminAt + 0.6));
    tl.fromTo(Cd.rig, { y: function () { return x.H() * 0.8; }, rotationX: 60, rotationY: -4, scale: 1, z: 0, x: function () { return zc(); } }, { y: 0, rotationX: 5, duration: D(0.85), ease: 'power3.out' }, T(adminAt + 0.62));
    tl.fromTo(Cd.shadow, { autoAlpha: 0, y: function () { return foot(2, PC2()).y; }, scaleX: function () { return foot(2, PC2()).sx; } }, { autoAlpha: 1, duration: D(0.5), ease: 'none' }, T(adminAt + 1.1));
    tl.to(Cd.tag, { x: 0, y: function () { return tagp(2, PC2()).y; }, duration: 0.01 }, T(adminAt + 1.1));
    tl.fromTo(Cd.span, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: 'power1.out' }, T(adminAt + 1.4));
    chIn2('admin', T(adminAt) + 0.2);
    var kx = function () { return -SZ.cw * 0.14; };
    var ky = function () { return -SZ.ch * 0.1; };
    var qy = function () { return SZ.ch * 0.2; };
    var qx = function () { return SZ.cw * 0.2; };
    act(rowsA, 0, [], T(10.3));
    liftIn(Cd, 0, T(10.32), kx, ky);
    hold(10.7);
    liftOut(Cd, 0, T(10.85)); act(rowsA, 1, 0, T(10.75));
    liftIn(Cd, 1, T(10.92), qx, qy);
    hold(11.35);
    liftOut(Cd, 1, T(11.5)); act(rowsA, [2, 3, 4], 1, T(11.4));

    /* --- turntable: three devices on one floor; scroll, drag or the tabs turn it --- */
    var turnAt = 12.0;
    chOut2('admin', T(turnAt - 0.25));
    tl.to(Cd.span, { autoAlpha: 0, duration: 0.1, ease: 'none' }, T(turnAt));
    tl.to(x.navEl, { autoAlpha: 0, duration: 0.2, ease: 'none' }, T(turnAt));
    chIn2('turn', T(turnAt) + 0.04);
    tl.to(x.glow, { x: function () { return zc(); }, duration: D(0.85) }, T(turnAt + 0.02));

    var S = { m: 0, a: 0, d: 0, dist: 300 };
    var TH = 36, VIS = 0.72;
    var FS = function (k) { return k === 2 ? SZ.ts : SP; };
    var RATIO = function (k) { return k === 2 ? 0.6 : 0.82; };
    var FY = function () { return x.H() / 2 - 96; };          /* the floor, from the middle of the stage */
    var wrapU = function (u) { return ((u + 1.5) % 3 + 3) % 3 - 1.5; };
    var halfW = function (k) { return wd(k) * FS(k) / 2; };
    var sgn = function (u) { return u < 0 ? -1 : 1; };
    var base = [-720, 0, 0];
    function stand(k, o) {                                        /* put the foot of the device on the floor */
      var f = fct(o);
      o.y = FY() / f - o.s * hh(k);
      return o;
    }
    function circ(k, a) {
      var u = wrapU(k - a / 120), au = Math.abs(u), c1 = Math.min(au, 1), t = au > 1 ? (au - 1) / 0.5 : 0;
      var hf = 0, wsum = 0;
      for (var j = 0; j < 3; j++) { var w = Math.max(0, 1 - Math.abs(wrapU(j - a / 120))); hf += w * halfW(j); wsum += w; }
      hf = hf / (wsum || 1);
      var s = FS(k) * (1 - (1 - RATIO(k)) * c1) * (1 - 0.1 * t);
      var wn = wd(k) * s * Math.cos(TH * Math.PI / 180);
      var span = hf + wn * (VIS - 0.5);
      var o = { x: zc() + sgn(u) * span * (1 - t) * c1, z: 90 - 180 * c1 - 150 * t, ry: base[k] - sgn(u) * TH * c1 * (1 - t), s: s, t: t, u: u, span: span };
      return stand(k, o);
    }
    function mix(o1, o2, f) {
      return { x: o1.x + (o2.x - o1.x) * f, y: o1.y + (o2.y - o1.y) * f, z: o1.z + (o2.z - o1.z) * f, ry: o1.ry + (o2.ry - o1.ry) * f, s: o1.s + (o2.s - o1.s) * f };
    }
    var cards = $$('.turn-card', C.turn), tabs = $$('.turn-tabs button', C.turn), tabPill = $('.tab-pill', C.turn), tabBox = $('.turn-tabs', C.turn);
    var front = -1;
    function pill(fa) {
      if (!tabPill) return;
      var i0 = Math.max(0, Math.min(2, Math.floor(fa))), i1 = Math.min(2, i0 + 1), f = fa - i0;
      var l = tabs[i0].offsetLeft + (tabs[i1].offsetLeft - tabs[i0].offsetLeft) * f, w = tabs[i0].offsetWidth + (tabs[i1].offsetWidth - tabs[i0].offsetWidth) * f;
      tabPill.style.transform = 'translate3d(' + l.toFixed(1) + 'px,0,0)';
      tabPill.style.width = w.toFixed(1) + 'px';
    }
    var pops = [A.lifts[1], B.lifts[0], Cd.lifts[1]], lastA = 0, lastM = 0;
    var popY = [function () { return PH() * 0.2; }, function () { return PH() * 0.2; }, function () { return SZ.ch * 0.2; }];
    function render() {
      var a = S.a, m = S.m, keep = 1 - S.d, drop = S.d * x.H() * 0.95, dist = 0; /* d: the devices leave the stage downwards */
      var vel = Math.abs(a - lastA) + Math.abs(m - lastM) * 40; lastA = a; lastM = m;
      for (var k = 0; k < 3; k++) {
        var cp = circ(k, a);
        var o = mix(PADM[k](), cp, m);
        var d = devs[k];
        gsap.set(d.rig, { x: o.x, y: o.y + drop / fct(o), z: o.z, /* the same distance on screen at any depth */
          rotationY: o.ry, scale: o.s });
        var f = foot(k, o);
        var nr = Math.min(1, Math.abs(cp.u));
        gsap.set(d.shadow, { x: f.x, y: f.y, scaleX: f.sx, autoAlpha: m * (1 - cp.t) * (1 - 0.35 * nr) * keep });
        d.glare.style.opacity = (Math.min(0.9, vel * 0.5) * (1 - nr * 0.4) * m).toFixed(3); /* light runs over the glass while it turns */
        d.glare.style.setProperty('--gx', (cp.u * 160).toFixed(1) + '%');
        var pp = Math.max(0, Math.min(1, (0.32 - nr) / 0.22)) * m * m * keep;
        gsap.set(pops[k], { x: k === 2 ? SZ.cw * 0.2 : 0, y: popY[k](), autoAlpha: pp, scale: 0.8 + 0.2 * pp + 0.07 * Math.sin(pp * Math.PI), z: 48 * pp });
        d.el.style.zIndex = String(Math.max(2, Math.round(20 + o.z / 20)));
        var near = Math.abs(cp.u);
        cards[k].style.opacity = String(Math.max(0, 1 - near / 0.5));
        cards[k].style.transform = 'translate3d(0,' + ((1 - Math.max(0, 1 - near / 0.5)) * 10).toFixed(1) + 'px,0)';
        dist += Math.max(0, 1 - near) * cp.span;
      }
      S.dist = dist || 300;
      gsap.set(x.cap, { y: FY() - PH() / 2, autoAlpha: m * keep });
      var fa = a / 120, fi = Math.round(fa);
      pill(fa);
      if (fi !== front) {
        front = fi;
        tabs.forEach(function (b, i) { b.setAttribute('aria-pressed', i === fi ? 'true' : 'false'); });
      }
    }
    var PADM = [PA2, PB2, PC2];
    tl.to(S, { m: 1, duration: D(0.85), ease: 'power2.inOut', onUpdate: render }, T(turnAt + 0.02));
    tl.to(x.glow, { scaleX: 1.05, duration: D(0.8) }, T(turnAt + 0.02));
    tl.to([A.shadow, B.shadow], { autoAlpha: 1, duration: 0.01 }, T(turnAt + 0.01));
    hold(13.0);
    tl.to(S, { a: 126, duration: D(0.34), ease: 'power2.inOut', onUpdate: render }, T(13.1));
    tl.to(S, { a: 120, duration: D(0.1), ease: 'power2.out', onUpdate: render }, T(13.1) + D(0.34));
    hold(13.55);
    tl.to(S, { a: 246, duration: D(0.34), ease: 'power2.inOut', onUpdate: render }, T(13.7));
    tl.to(S, { a: 240, duration: D(0.1), ease: 'power2.out', onUpdate: render }, T(13.7) + D(0.34));
    hold(14.15);

    /* --- pricing: the devices sink off the stage for good, the whole price card rises in their place --- */
    var outAt = 14.3, priceAt = 14.65; /* just as the old text is gone, while the devices are still leaving: no overlap, no bare stage */
    chOut2('turn', T(outAt));
    tl.fromTo(S, { d: 0 }, { d: 1, duration: D(0.5), ease: 'power2.in', immediateRender: false, onUpdate: render }, T(outAt)); /* safe to scrub and to jump over */
    /* out of sight, so out of the picture: scrubbing back up undoes this (two of the rigs have a visibility of their own) */
    tl.set([A.el, B.el, Cd.el, B.rig, Cd.rig], { visibility: 'hidden' }, T(outAt) + D(0.5));
    tl.set(C.pricing, { opacity: 1, pointerEvents: 'auto' }, T(priceAt));
    tl.fromTo($('.price-card', C.pricing), { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: D(0.45), ease: 'power3.out' }, T(priceAt));
    tl.to(x.glow, { x: 0, scaleX: 1, scaleY: 0.95, duration: D(0.6) }, T(outAt));
    hold(priceAt + 0.55);

    return {
      holds: holds, stops: stops, T: T(priceAt + 0.8),
      adminAt: T(adminAt), turnAt: T(turnAt), priceAt: T(priceAt),
      named: { trainer: 0, admin: 2, turn: 4, pricing: 7 },
      dist: function () { return S.dist; },
      tilts: [B.tilt, Cd.tilt],
      dispose: function () {
        ST.removeEventListener('refreshInit', onRefresh);
        B.el.remove(); Cd.el.remove();
        $$('.pop', A.el).forEach(function (n) { n.remove(); });
        A.el.classList.remove('device--a');
        A.el.style.zIndex = '';
        x.cap.style.opacity = '';
        cards.forEach(function (c) { c.style.opacity = c.style.transform = ''; });
        if (tabPill) tabPill.style.transform = tabPill.style.width = '';
        requestAnimationFrame(syncTurnTabs); /* by then the plain column is laid out */
        gsap.set([rowsT, rowsA], { clearProps: 'color' });
        stage.style.removeProperty('--cw'); stage.style.removeProperty('--chh');
      }
    };
  }

  /* ---------- turntable controls (pinned mode): tabs, drag with a soft click into place ---------- */
  var curApi = null, bound = false, curLenis = null;
  function bind(api, lenis) {
    curApi = api; curLenis = lenis;
    if (bound) return;
    bound = true;
    var drag = $('.turn-drag'), tabs = $$('.turn-tabs button');
    var ease = function (t) { var c1 = 1.1, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
    function to(y, dur, e) { curApi.travel(y, dur, e || ease); }
    var ys = function () { return [0, 1, 2].map(function (i) { return curApi.yOf('turn', i); }); };
    tabs.forEach(function (b) {
      b.addEventListener('click', function () { if (root.classList.contains('reel-on') && curApi) to(curApi.yOf('turn', +b.getAttribute('data-i')), 1.1); });
      b.addEventListener('keydown', function (e) {
        var i = +b.getAttribute('data-i'), n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
        if (n < 0 || n > 2) return;
        e.preventDefault(); tabs[n].focus(); tabs[n].click();
      });
    });
    var down = false, x0 = 0, y0 = 0, lastX = 0, lastT = 0, vx = 0;
    var dist = function () { return Math.max(160, curApi.dist ? curApi.dist() : 300); };
    drag.addEventListener('pointerdown', function (e) {
      if (!curApi || (e.pointerType === 'mouse' && e.button !== 0)) return;
      down = true; x0 = lastX = e.clientX; y0 = window.pageYOffset; vx = 0; lastT = performance.now();
      curApi.drag = true; drag.classList.add('is-drag');
      try { drag.setPointerCapture(e.pointerId); } catch (er) {}
    });
    drag.addEventListener('pointermove', function (e) {
      if (!down) return;
      var s = ys(), span = (s[2] - s[0]) / 2, now = performance.now();
      var inst = (e.clientX - lastX) / Math.max(1, now - lastT);
      vx = vx * 0.6 + inst * 0.4; lastX = e.clientX; lastT = now;
      /* 1:1: the front device follows the pointer; one neighbour distance is one step */
      var y = Math.max(s[0], Math.min(s[2], y0 - (e.clientX - x0) / dist() * span));
      if (curLenis) curLenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    });
    function up() {
      if (!down) return;
      down = false; curApi.drag = false; drag.classList.remove('is-drag');
      var s = ys(), span = (s[2] - s[0]) / 2, cur = window.pageYOffset, best = 0;
      /* inertia: where the throw would end, then settle softly on the nearest one */
      var proj = Math.max(s[0], Math.min(s[2], cur - vx * 260 / dist() * span));
      s.forEach(function (v, i) { if (Math.abs(v - proj) < Math.abs(s[best] - proj)) best = i; });
      to(s[best], 0.95, function (t) { return 1 - Math.pow(1 - t, 3); });
    }
    drag.addEventListener('pointerup', up);
    drag.addEventListener('pointercancel', up);
  }

  /* ---------- static parts: process phone, swipe turntable ---------- */
  var arrow = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  var UI = [
    '<div class="st-ui on"><div class="su-top"><span class="x">취소</span><b>새 메일</b><span class="go">보내기</span></div><div class="su-field"><small>받는 사람</small>contact@prot.co.kr</div><div class="su-field"><small>제목</small>PROT 도입 상담</div><div class="su-body">안녕하세요.<br>PROT 도입 상담을 신청합니다.</div></div>',
    '<div class="st-ui"><div class="su-top"><span class="x"></span><b>PROT Admin</b><span class="x"></span></div><div class="su-big">' + arrow + '</div><h4 class="su-center">계정이 열렸습니다</h4><p class="su-k su-center">결제 확인 후 1영업일 이내</p><div class="su-row"><span class="su-chk">' + arrow + '</span>결제 확인</div><div class="su-row"><span class="su-chk">' + arrow + '</span>PROT Admin 계정 개설</div><div class="su-row"><span class="su-chk">' + arrow + '</span>센터 설정 시작</div><div class="su-btn">관리자 웹 열기</div></div>',
    '<div class="st-ui st-ui--bc"><div class="su-top"><span class="x"></span><b>회원 앱</b><span class="x"></span></div><h4>출석 체크인</h4><p class="su-k">우리 센터</p>' +
      '<section class="sb"><div class="sb-find"><i></i><i></i><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="2"/><path d="M8 8a5.700 5.700 0 0 0 0 8M16 8a5.700 5.700 0 0 1 0 8M5 5a9.900 9.900 0 0 0 0 14M19 5a9.900 9.900 0 0 1 0 14"/></svg></div><b>비콘 신호를 찾고 있습니다</b><small>센터 내부에서 확인합니다</small></section>' +
      '<section class="sb"><div class="sb-in"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/></svg></div><b>센터에 도착했습니다</b><small>아래 버튼을 눌러 주세요</small><div class="su-btn">체크인</div></section>' +
      '<section class="sb"><div class="sb-cal"><i>1</i><i class="o">2</i><i>3</i><i>4</i><i class="o">5</i><i>6</i><i class="o">7</i><i>8</i><i class="o">9</i><i>10</i><i>11</i><i class="o">12</i><i>13</i><i class="now">14</i><i>15</i><i>16</i><i>17</i><i>18</i><i>19</i><i>20</i><i>21</i></div><div class="su-toast"><span class="su-chk">' + arrow + '</span>출석이 기록됐습니다</div></section></div>',
    '<div class="st-ui"><div class="su-top"><span class="x"></span><b>PROT Admin</b><span class="x"></span></div><h4>결제 업체 등록</h4><p class="su-k">회원 결제를 받기 위한 등록입니다</p><div class="su-field"><small>결제대행사</small>토스페이먼츠</div><div class="su-field"><small>상태</small>등록 요청 중</div></div>',
    '<div class="st-ui"><div class="su-top"><span class="x">‹</span><b>회원 가입</b><span class="x"></span></div><h4>우리 센터 고르기</h4><p class="su-k">휴대폰 번호나 SNS 계정으로 가입합니다</p><div class="su-field"><small>휴대폰 번호</small>010 - ···· - ····</div><div class="su-pick">우리 센터<span class="su-chk">' + arrow + '</span></div><div class="su-ghost"><i></i><i></i></div><div class="su-ghost"><i></i><i></i></div><div class="su-btn">가입하기</div></div>'
  ];

  var stepApi = null, startST = null;
  function initStart() {
    var ph = $('#st-ph'), items = $$('.st-row li'), st = $('.start');
    if (!ph) return;
    ph.innerHTML = lpHTML(UI.join('')) + '<div class="st-shadow"></div>';
    var uis = $$('.st-ui', ph), cur = 0, timer = 0, auto = false;
    function go(i, user) {                                   /* plain column (phones): the screens change by class */
      if (user) { auto = false; clearTimeout(timer); }
      var dir = i > cur ? 1 : -1;
      items.forEach(function (li, n) { li.classList.toggle('on', n === i); li.classList.toggle('done', n < i); });
      uis.forEach(function (u, n) { u.classList.toggle('on', n === i); });
      if (i !== cur) {
        ph.style.setProperty('--lean', (dir * 10) + 'deg');
        setTimeout(function () { ph.style.setProperty('--lean', '0deg'); }, 380);
      }
      if (i === 2 && cur !== 2 && window.IBeacon) window.IBeacon.play();
      cur = i;
    }
    $$('.st-b').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-i');
        if (root.classList.contains('reel-on') && startST) {
          curApi.travel(startStops()[i], 1.2);
        } else go(i, true);
      });
    });
    function run() {
      auto = true;
      (function next(i) {
        if (!auto || i > 4) return;
        go(i, false);
        timer = setTimeout(function () { next(i + 1); }, i === 2 ? 5900 : 2300); /* the beacon step has three phases of its own */
      })(0);
    }
    go(0, false);
    stepApi = { run: run, go: go, el: st };
  }
  var START_T = [0, 1.0, 1.9, 2.8, 3.8], START_END = 3.9;
  function startStops() {
    if (!startST) return null;
    return START_T.map(function (t) { return Math.round(startST.start + (startST.end - startST.start) * t / START_END); });
  }
  /* pinned process: the one phone turns for each step, its detail lifts out in front, the list beside it keeps count */
  function startPin() {
    var sec = $('.start'), ph = $('#st-ph');
    if (!sec || !ph) return;
    var rows = $$('.st-row li'), nums = rows.map(function (li) { return $('.n', li); }), uis = $$('.st-ui', ph), cards = $$('.st-card'), rig = $('.lp-rig', ph);
    /* --hl: row dim to ink; --nc / --nk: how much coral / ink is in the number (colors in extras.css) */
    gsap.set(rig, { rotationY: -14, rotationX: 5, rotationZ: 1.5 });
    gsap.set(uis, { xPercent: function (i) { return i ? 100 : 0; } });
    gsap.set(rows, { '--hl': function (i) { return i ? 0 : 1; } });
    gsap.set(nums, { '--nc': function (i) { return i ? 0 : 1; }, '--nk': 0 });
    gsap.set(cards, { autoAlpha: 0, yPercent: -50, y: 30, scale: 0.86 });
    gsap.set(cards[0], { autoAlpha: 1, y: 0, scale: 1 });
    gsap.set(rows, { '--bar': function (i) { return i ? 0 : 1; } });
    var atBeacon = false;
    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      onUpdate: function () {                                /* the beacon flow starts over each time its step comes up */
        var t = this.time(), on = t > 1.4 && t < 2.4;
        if (on && !atBeacon && window.IBeacon) window.IBeacon.play();
        atBeacon = on;
      },
      scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + Math.round(window.innerHeight * 1.25 * START_END / 3); }, pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true }
    });
    [0.3, 1.2, 2.1, 3.0].forEach(function (t, i) {
      tl.to(cards[i], { autoAlpha: 0, y: -14, scale: 0.94, duration: 0.22, ease: 'power2.in' }, t);
      tl.to(rig, { rotationY: 22, duration: 0.3, ease: 'power2.out' }, t);
      tl.to(rig, { rotationY: -14, duration: 0.4, ease: 'power2.inOut' }, t + 0.3);
      tl.to(uis[i], { xPercent: -100, duration: 0.3, ease: 'power2.inOut' }, t + 0.17);
      tl.fromTo(uis[i + 1], { xPercent: 100 }, { xPercent: 0, duration: 0.3, ease: 'power2.inOut' }, t + 0.17);
      tl.to(nums[i], { '--nc': 0, '--nk': 1, duration: 0.2 }, t + 0.25);
      tl.to(rows[i], { '--bar': 0, duration: 0.2 }, t + 0.25);
      tl.to(rows[i + 1], { '--bar': 1, duration: 0.2 }, t + 0.3);
      tl.to(rows[i + 1], { '--hl': 1, duration: 0.2 }, t + 0.3);
      tl.to(nums[i + 1], { '--nc': 1, duration: 0.2 }, t + 0.3);
      tl.fromTo(cards[i + 1], { autoAlpha: 0, y: 30, scale: 0.86 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.6)' }, t + 0.5);
    });
    tl.set({}, {}, START_END);
    startST = tl.scrollTrigger;
    return function () {
      startST = null;
      gsap.set([rows, nums, uis, cards, rig], { clearProps: 'all' });
    };
  }

  function syncTurnTabs() { /* the swipe version: the pressed tab is the card nearest the middle */
    var list = $('.turn-list'), cards = $$('.turn-card'), tabs = $$('.turn-tabs button');
    if (!list || root.classList.contains('reel-on')) return;
    var mid = list.scrollLeft + list.clientWidth / 2, best = 0, bd = 1e9;
    cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
    var end = list.scrollWidth - list.clientWidth; /* on tablets an outer card never reaches the middle: the ends speak for themselves */
    if (list.scrollLeft <= 1) best = 0; else if (list.scrollLeft >= end - 1) best = cards.length - 1;
    tabs.forEach(function (b, i) { b.setAttribute('aria-pressed', i === best ? 'true' : 'false'); });
  }

  function initTurnStack() {
    var list = $('.turn-list'), cards = $$('.turn-card'), tabs = $$('.turn-tabs button');
    if (!list) return;
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        if (root.classList.contains('reel-on')) return;
        var c = cards[+b.getAttribute('data-i')];
        list.scrollTo({ left: c.offsetLeft - (list.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' });
      });
    });
    var tick = false;
    list.addEventListener('scroll', function () {
      if (root.classList.contains('reel-on') || tick) return;
      tick = true;
      requestAnimationFrame(function () {
        tick = false;
        syncTurnTabs();
      });
    }, { passive: true });
  }

  function init() {
    initStart(); initTurnStack();
    /* get the screens decoded before they are needed */
    window.addEventListener('load', function () {
      ['screen-trainer-home.webp', 'screen-trainer-schedule.webp', 'screen-admin-dashboard.webp', 'wordmark-white.webp'].forEach(function (n) { var i = new Image(); i.src = IMG + n; if (i.decode) i.decode().catch(function () {}); });
    });
  }

  /* ---------- motion: only when effects are on ---------- */
  function motion() {
    if (!gsap || !ST) return;
    var mm = gsap.matchMedia();
    /* wide: the process is pinned and scrubbed */
    mm.add('(min-width: 960px) and (min-height: 600px)', function () { return startPin(); });
    /* stack mode: second phone slides out from behind the first, the crops rise, the process screens walk by themselves */
    mm.add('(max-width: 959px), (max-height: 599px)', function () {
      if (stepApi) ST.create({ trigger: stepApi.el, start: 'top 62%', once: true, onEnter: stepApi.run });
      var b = $('.duo-b'), a = $('.duo-a');
      if (b && a) {
        gsap.fromTo(b, { xPercent: -62, autoAlpha: 0.0 }, { xPercent: 0, autoAlpha: 1, ease: 'none', scrollTrigger: { trigger: '.duo', start: 'top 85%', end: 'top 42%', scrub: 0.5 } });
      }
      $$('.crop-m').forEach(function (el) {
        gsap.fromTo(el, { autoAlpha: 0, y: 34, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
      var pc = $('.price-card');
      if (pc) gsap.from(pc, { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: pc, start: 'top 90%', once: true } });
    });
  }

  window.IBelow = { reel: reel, bind: bind, init: init, motion: motion, api: function () { return curApi; }, startStops: startStops };
})();
