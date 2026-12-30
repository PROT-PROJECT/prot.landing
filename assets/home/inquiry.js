/* PROT landing: inquiry dialog. Without script, or without <dialog>, its buttons are plain links to #contact. */
(function () {
  'use strict';
  var box = document.getElementById('inquiry');
  if (!box || !box.showModal || !window.fetch) return;
  var root = document.documentElement, form = box.querySelector('form'), done = box.querySelector('.iq-done');
  var send = box.querySelector('.iq-send'), fail = box.querySelector('.iq-fail'), count = box.querySelector('.iq-n b');
  var mores = [].slice.call(box.querySelectorAll('.iq-more')), body = box.querySelector('.iq-body');
  var f = form.elements, names = ['phone', 'email', 'agree', 'overseas'], id = '', busy = false;

  function check(n) {
    var v = f[n].value.trim();
    if (n === 'agree') return f.agree.checked ? '' : '동의해 주세요';
    if (n === 'overseas') return f.overseas.checked ? '' : '미동의 시 전화로 문의해 주세요';
    if (!v) return n === 'phone' ? '필수입니다' : ''; /* short: it shares a line with the label, so the dialog never grows */
    if (n === 'phone') { var d = v.replace(/\D/g, '').length; return /^[\d\s()+.-]+$/.test(v) && d >= 8 && d <= 13 ? '' : '잘못된 번호'; }
    if (n === 'email') return /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(v) ? '' : '잘못된 주소';
    return '';
  }
  function show(n) {
    var msg = check(n), p = document.getElementById('iq-' + n + '-err');
    p.textContent = msg; p.hidden = !msg;
    if (msg) f[n].setAttribute('aria-invalid', 'true'); else f[n].removeAttribute('aria-invalid');
    return !msg;
  }
  function paint() {
    count.textContent = f.message.value.length;
    send.classList.toggle('is-wait', names.some(check));
  }

  /* on document, in the capture phase: the phone dock's button gains and loses data-inquiry, and app.js would scroll to #contact */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-inquiry]') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    root.classList.add('iq-on');
    if (window.__lenis) window.__lenis.stop();
    box.showModal();
    paint();
  }, true);
  box.addEventListener('close', function () {
    root.classList.remove('iq-on');
    setTerms(false);
    if (window.__lenis) window.__lenis.start();
    if (!done.hidden) { done.hidden = true; form.hidden = false; }
  });
  /* the page behind snaps on wheel, touch and keys (app.js listens on window): keep them in here */
  ['wheel', 'touchstart', 'touchmove', 'keydown'].forEach(function (t) { box.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  /* close from the backdrop only when the press began there too, so dragging over text never closes it */
  var downOut = false;
  box.addEventListener('pointerdown', function (e) { downOut = e.target === box; });
  box.addEventListener('click', function (e) {
    if ((e.target === box && downOut) || e.target.closest('[data-close]')) box.close();
  });

  /* the terms open inside the consent box and the dialog grows with them; in a low window the message box gives up the missing height */
  function fit() {
    var t = f.message;
    t.style.height = '';
    body.classList.remove('is-tight');
    if (!box.querySelector('.iq-terms:not([hidden])') || body.scrollHeight <= body.clientHeight) return;
    body.classList.add('is-tight');
    var over = body.scrollHeight - body.clientHeight;
    if (over > 0) t.style.height = Math.max(46, t.offsetHeight - over) + 'px';
  }
  /* one of the two at a time: opening one closes the other; setTerms(false) closes both */
  function setTerms(open) {
    mores.forEach(function (m) {
      var on = m === open;
      document.getElementById(m.getAttribute('aria-controls')).hidden = !on;
      m.textContent = on ? '내용 닫기' : '내용 보기';
      m.setAttribute('aria-expanded', on);
    });
    fit();
  }
  mores.forEach(function (m) {
    m.addEventListener('click', function () { setTerms(m.getAttribute('aria-expanded') === 'true' ? false : m); });
  });
  window.addEventListener('resize', function () { if (box.open) fit(); });

  form.addEventListener('input', function (e) {
    id = ''; /* changed text is a new inquiry */
    fail.hidden = true;
    if (e.target.getAttribute('aria-invalid')) show(e.target.name);
    paint();
  });
  form.addEventListener('focusout', function (e) { if (names.indexOf(e.target.name) > -1 && e.target.type !== 'checkbox' && e.target.value) show(e.target.name); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var bad = names.filter(function (n) { return !show(n); });
    if (bad.length) { f[bad[0]].focus(); return; }
    id = id || (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
    busy = true; send.disabled = true; send.textContent = '보내는 중입니다'; fail.hidden = true;
    fetch('/api/inquiry', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id, name: f.name.value, org: f.org.value, phone: f.phone.value, email: f.email.value, message: f.message.value, agree: f.agree.checked, overseas: f.overseas.checked, website: f.website.value })
    }).then(function (r) { if (!r.ok) throw new Error(r.status); }).then(function () {
      form.reset(); id = ''; setTerms(false);
      done.style.minHeight = form.offsetHeight + 'px'; /* same size as the form it replaces */
      form.hidden = true; done.hidden = false;
      if (box.open) done.querySelector('h3').focus(); else { done.hidden = true; form.hidden = false; }
    }, function () {
      setTerms(false); fail.hidden = false;
    }).then(function () { busy = false; send.disabled = false; send.textContent = '도입 문의하기'; paint(); if (box.open && !fail.hidden) send.focus({ preventScroll: true }); });
  });
})();
