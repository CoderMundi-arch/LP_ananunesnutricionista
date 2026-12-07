/* =========================================================
   Ana Nunes Nutricionista — main.js
   ========================================================= */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var animate = hasGsap && !reduce && root.classList.contains('anim');
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var header = document.querySelector('[data-header]');
  var headerH = function () { return header ? header.offsetHeight : 0; };

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (!animate) root.classList.remove('anim');

  /* ---------- Lenis (rolagem suave só com mouse) ---------- */
  var lenis = null;
  if (animate && finePointer && window.Lenis) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Âncoras ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(el, { offset: id === '#topo' ? 0 : -headerH() + 1 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  });

  /* ---------- Menu mobile ---------- */
  var burger = document.querySelector('[data-burger]');
  function closeMenu() {
    if (!root.classList.contains('menu-open')) return;
    root.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menu');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
  }
  burger.addEventListener('click', function () {
    var open = !root.classList.contains('menu-open');
    if (!open) return closeMenu();
    root.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Fechar menu');
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('book:open', closeMenu);
  matchMedia('(min-width: 1081px)').addEventListener('change', function (m) { if (m.matches) closeMenu(); });

  /* ---------- Header: fundo ao rolar, esconde ao descer ---------- */
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 20);
    var hide = y > 600 && y > lastY + 4 && !root.classList.contains('menu-open');
    if (y < lastY - 4 || y < 600) header.classList.remove('is-hidden');
    else if (hide) header.classList.add('is-hidden');
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });

  /* ---------- Link ativo no menu ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__list a[href^="#"]'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (l) { var s = document.querySelector(l.getAttribute('href')); if (s) io.observe(s); });

    /* Barra "Agendar" no mobile: aparece após o hero, some no CTA final e no rodapé */
    var mbar = document.querySelector('[data-mbar]');
    var hero = document.querySelector('.hero');
    var hideZones = document.querySelectorAll('.final, .footer');
    var pastHero = false, inZone = new Set();
    var sync = function () { mbar.classList.toggle('is-on', pastHero && inZone.size === 0); };
    new IntersectionObserver(function (en) { pastHero = !en[0].isIntersecting; sync(); }, { rootMargin: '0px 0px -40% 0px' }).observe(hero);
    var zo = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) inZone.add(x.target); else inZone.delete(x.target); });
      sync();
    });
    hideZones.forEach(function (z) { zo.observe(z); });
  }

  /* ---------- Crenças x realidade ---------- */
  document.querySelectorAll('.myth').forEach(function (b) {
    b.addEventListener('click', function () {
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  });

  /* ---------- FAQ: um aberto por vez (fallback p/ navegadores sem details[name]) ---------- */
  var qas = document.querySelectorAll('.qa');
  qas.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) qas.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- Ano ---------- */
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  if (!animate) return;

  /* =========================================================
     ANIMAÇÕES
     ========================================================= */

  /* Split de títulos em palavras (preserva <em> e <br>) */
  function split(el) {
    var frag = document.createDocumentFragment();
    function walk(node, parent) {
      node.childNodes.forEach(function (n) {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { parent.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
            w.appendChild(wi); parent.appendChild(w);
          });
        } else if (n.nodeName === 'BR') {
          parent.appendChild(document.createElement('br'));
        } else {
          var clone = n.cloneNode(false);
          walk(n, clone);
          parent.appendChild(clone);
        }
      });
    }
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el, frag);
    el.innerHTML = '';
    el.appendChild(frag);
    el.querySelectorAll('.w').forEach(function (w) { w.setAttribute('aria-hidden', 'true'); });
    el.classList.add('is-split');
    return el.querySelectorAll('.wi');
  }

  /* Hero */
  var heroTitle = document.querySelector('.hero__title');
  var heroWords = split(heroTitle);
  var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.hero__arch', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 18px 18px)', duration: 1.5, ease: 'expo.inOut' }, 0)
    .from('.hero__arch img', { scale: 1.25, duration: 1.8, ease: 'expo.out' }, .2)
    .from('.hero__eyebrow', { y: 16, opacity: 0, duration: .9 }, .25)
    .from(heroWords, { yPercent: 115, duration: 1.2, stagger: .045 }, .3)
    .from('.hero__lead, .hero__ctas', { y: 22, opacity: 0, duration: 1, stagger: .1 }, .75)
    .from('.hero__facts li', { y: 16, opacity: 0, duration: .9, stagger: .08 }, .95)
    .from('.badge, .badge__core', { scale: .4, opacity: 0, duration: 1.1, ease: 'back.out(1.6)' }, 1)
    .from('.hero__note', { y: 24, rotate: -4, opacity: 0, duration: 1.1 }, 1.15)
    .from('.hero__leaf path', { strokeDasharray: 900, strokeDashoffset: 900, duration: 2.4, ease: 'power2.inOut', stagger: .12 }, .4);

  gsap.matchMedia().add('(min-width: 861px)', function () {
    gsap.to('.hero__media', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__copy', { yPercent: -6, opacity: .4, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });
  });

  /* Títulos de seção */
  document.querySelectorAll('[data-split]:not(.hero__title)').forEach(function (el) {
    var words = split(el);
    gsap.from(words, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: .04, scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  });

  /* Reveal */
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%',
    once: true,
    onEnter: function (els) {
      gsap.to(els, {
        opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'expo.out', stagger: .08, overwrite: true,
        onComplete: function () { els.forEach(function (e) { e.classList.add('is-in'); gsap.set(e, { clearProps: 'opacity,transform,filter' }); }); }
      });
    }
  });

  /* Zoom de imagens */
  document.querySelectorAll('.img-grow').forEach(function (img) {
    gsap.fromTo(img, { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom center', scrub: true } });
  });

  /* Seções escuras abrindo como cortina */
  document.querySelectorAll('.curtain').forEach(function (c) {
    gsap.fromTo(c, { clipPath: 'inset(6% 4% 0% 4% round 40px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 25%', scrub: true }
    });
  });

  /* Linha das etapas se desenhando */
  var line = document.querySelector('.steps__line path');
  if (line && line.getTotalLength) {
    var len = line.getTotalLength();
    gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: { trigger: '.steps__track', start: 'top 80%', end: 'bottom 60%', scrub: true },
      onComplete: function () { gsap.set(line, { strokeDasharray: '5 7' }); }
    });
  }

  /* Segunda foto do "Sobre" com leve parallax */
  gsap.mm = gsap.matchMedia();
  gsap.mm.add('(min-width: 861px)', function () {
    gsap.fromTo('.about__second', { yPercent: 18 }, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.final__media', { yPercent: 10 }, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.final', start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* Ilustrações: desenham ao entrar na tela e flutuam no scroll */
  document.querySelectorAll('.doodle').forEach(function (d) {
    ScrollTrigger.create({ trigger: d, start: 'top 92%', once: true, onEnter: function () { d.classList.add('is-drawn'); } });
    var f = parseFloat(d.getAttribute('data-float')) || 0;
    if (f) gsap.to(d, { y: f, ease: 'none', scrollTrigger: { trigger: d.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* Citação: palavras acendem conforme a rolagem */
  var qText = document.querySelector('[data-highlight]');
  if (qText) {
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span'); s.className = 'hl'; s.textContent = part; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    })(qText);
    gsap.to(qText.querySelectorAll('.hl'), {
      opacity: 1, ease: 'none', stagger: .12,
      scrollTrigger: { trigger: qText, start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
  }

  /* Faixa gigante desliza com o scroll */
  var band = document.querySelector('[data-band]');
  if (band) {
    gsap.fromTo(band, { xPercent: 0 }, { xPercent: -28, ease: 'none', scrollTrigger: { trigger: band.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* Etapas acendem uma a uma */
  document.querySelectorAll('.step').forEach(function (s) {
    ScrollTrigger.create({ trigger: s, start: 'top 72%', onEnter: function () { s.classList.add('is-on'); }, onLeaveBack: function () { s.classList.remove('is-on'); } });
  });

  /* Botões magnéticos (só mouse) */
  if (finePointer) {
    document.querySelectorAll('.btn--lg').forEach(function (b) {
      var xTo = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' });
      var yTo = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .18);
        yTo((e.clientY - r.top - r.height / 2) * .28);
      });
      b.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
    });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
