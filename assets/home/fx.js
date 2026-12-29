/* PROT landing: motion outside the pinned story.
   Runs only when app.js has turned the effects on (html.fx: GSAP present). */
(function () {
  'use strict';
  var root = document.documentElement;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  if (!gsap || !ST || !root.classList.contains('fx')) return;

  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- section titles: words rise out of a mask ---------- */
  $$('.sec-head .title').forEach(function (h) {
    $$('br', h).forEach(function (br) { br.replaceWith(' \n '); }); /* a set line break is kept as a word of its own */
    var words = h.textContent.trim().split(/[^\S\n]+/);
    h.textContent = '';
    words.forEach(function (w, i) {
      if (w === '\n') { h.appendChild(document.createElement('br')); return; }
      var o = document.createElement('span'), s = document.createElement('span');
      o.className = 'w'; s.textContent = w; o.appendChild(s);
      h.appendChild(o);
      if (i < words.length - 1) h.appendChild(document.createTextNode(' '));
    });
    var lead = h.parentNode.querySelector('.lead');
    var tl = gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 84%', once: true } });
    tl.from($$('.w > span', h), { yPercent: 115, rotation: 7, transformOrigin: '0% 100%', duration: 0.95, ease: 'power4.out', stagger: 0.06 });
    if (lead) tl.from(lead, { opacity: 0, y: 18, duration: 0.6, ease: 'power2.out' }, 0.35);
  });

  /* ---------- FAQ: the cards come in with the title, not before it ---------- */
  var faqCards = $$('.faq details');
  if (faqCards.length) gsap.from(faqCards, { opacity: 0, y: 26, duration: 0.7, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: '.faq-grid', start: 'top 84%', once: true } });

  /* ---------- phones and other stacked layouts: light motion in place of the pinned story ---------- */
  var mm = gsap.matchMedia();
  mm.add('(max-width: 959px), (max-height: 599px)', function () {
    var heroShot = $$('.ch--hero .ch-shot > div')[0];
    if (heroShot) {
      gsap.set(heroShot, { transformPerspective: 900 });
      gsap.fromTo(heroShot, { rotationX: 0, y: 0 }, {
        rotationX: 16, y: -24, ease: 'none', transformOrigin: '50% 0%',
        scrollTrigger: { trigger: heroShot, start: 'top 55%', end: 'bottom 10%', scrub: 0.5 }
      });
    }
    $$('.ch:not(.ch--hero):not(.ch--trainer) .ch-shot > div').forEach(function (el) {
      gsap.set(el, { transformPerspective: 900 });
      gsap.fromTo(el, { y: 70, rotationX: 24, scale: 0.92, transformOrigin: '50% 100%' }, {
        y: 0, rotationX: 0, scale: 1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 58%', scrub: 0.5 }
      });
    });
    var notes = $$('.ch--problem .note');
    if (notes.length) {
      gsap.from(notes, {
        opacity: 0, x: function (i) { return i % 2 ? 46 : -46; }, rotation: function (i) { return [-5, 4, -3][i] || 0; },
        duration: 0.8, ease: 'power3.out', stagger: 0.12,
        scrollTrigger: { trigger: notes[0], start: 'top 86%', once: true }
      });
    }
    var says = $$('.cmp-a .cv-b');
    if (says.length) {
      gsap.from(says, {
        opacity: 0, x: -60, scale: 0.3, duration: 0.6, ease: 'back.out(1.5)', stagger: 0.18,
        scrollTrigger: { trigger: '.cmp-a .cmp-v', start: 'top 78%', once: true }
      });
    }
    var cards = $$('.ch--pt .pt-steps li');
    if (cards.length && window.matchMedia('(max-width: 759px)').matches) {
      gsap.from(cards, {
        opacity: 0, x: 60, duration: 0.7, ease: 'power3.out', stagger: 0.08,
        scrollTrigger: { trigger: cards[0], start: 'top 90%', once: true }
      });
    }
  });

  ST.refresh();
})();
