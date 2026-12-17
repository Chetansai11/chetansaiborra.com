// Motion layer for the zine site. Every element is readable without this file;
// under prefers-reduced-motion everything shows in its finished state.
(function () {
  document.documentElement.classList.add('motion');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  // 1. headline written in marker, letter by letter (home hero only)
  var h1 = document.querySelector('[data-write]');
  if (h1 && !reduce) {
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    var i = 0;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            part.split('').forEach(function (c) {
              var s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
              s.style.setProperty('--i', i++); w.appendChild(s);
            });
            frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    };
    walk(h1);
    h1.classList.add('h1-write');
    // the highlighter swipes after the words are written
    var swipe = h1.querySelector('.hl--draw');
    if (swipe) swipe.style.transitionDelay = (i * 34 + 300) + 'ms';
  }

  // 2. every sketch draws itself when it scrolls into view
  document.querySelectorAll('main svg.doodle').forEach(function (svg) {
    if (!svg.closest('.btn')) svg.classList.add('draw');
  });
  document.querySelectorAll('.draw path:not([stroke-dasharray]), .draw line, .draw polyline').forEach(function (p) {
    try { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1); } catch (e) {}
  });
  // figures get their highlighter swipe on arrival
  document.querySelectorAll('.figure .hl').forEach(function (h) { h.classList.add('hl--draw'); });

  // 3. figures count up from zero to their real value
  var counters = [];
  document.querySelectorAll('.figure .hl, .toc .fig strong').forEach(function (el) {
    var txt = el.textContent.trim();
    if (/[–\/]/.test(txt.replace(/^\d+\/\d+$/, 'x'))) { if (!/^\d+\/\d+$/.test(txt)) return; }
    var m = txt.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
    if (!m) return;
    var raw = m[2].replace(/,/g, ''), dec = (raw.split('.')[1] || '').length, target = parseFloat(raw);
    el.setAttribute('aria-label', txt);
    counters.push({ el: el, pre: m[1], post: m[3], target: target, dec: dec, comma: m[2].indexOf(',') > -1, final: txt });
  });
  function fmt(c, v) {
    var s = v.toFixed(c.dec);
    if (c.comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return c.pre + s + c.post;
  }
  function count(c) {
    if (c.done) return; c.done = true;
    var t0 = null, dur = 1100;
    var step = function (t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      c.el.textContent = k < 1 ? fmt(c, c.target * e) : c.final;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  var targets = document.querySelectorAll('[data-draw], .draw, .hl--draw');
  function reveal(el) {
    el.classList.add('is-drawn');
    counters.forEach(function (c) { if (el.contains(c.el) || el === c.el) count(c); });
  }

  if (reduce || !hasIO) {
    targets.forEach(function (t) { t.classList.add('is-drawn'); });
  } else {
    counters.forEach(function (c) { c.el.textContent = fmt(c, 0); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (t) { io.observe(t); });
    counters.forEach(function (c) { io.observe(c.el); });
    var hero = document.querySelector('.hero');
    if (hero) requestAnimationFrame(function () { requestAnimationFrame(function () { reveal(hero); }); });
  }

  // mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  }

  // looping project videos rest under reduced motion
  if (reduce) document.querySelectorAll('video[autoplay]').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); v.setAttribute('controls', ''); });
})();
