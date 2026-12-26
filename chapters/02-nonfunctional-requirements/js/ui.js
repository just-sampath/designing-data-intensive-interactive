/* Small DOM helpers shared by every bench: controls, plots, units, animation that pauses when unseen. */
(function (LT) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function add(node, kids) {
    kids.forEach(function (k) {
      if (k == null || k === false) return;
      if (Array.isArray(k)) add(node, k);
      else node.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k)));
    });
    return node;
  }
  function el(tag, attrs) {
    var n = document.createElement(tag), k;
    for (k in attrs || {}) {
      if (k === 'on') Object.keys(attrs.on).forEach(function (e) { n.addEventListener(e, attrs.on[e]); });
      else if (k === 'html') n.innerHTML = attrs.html;
      else if (k === 'cls') n.className = attrs.cls;
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    return add(n, [].slice.call(arguments, 2));
  }
  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag), k;
    for (k in attrs || {}) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    return add(n, [].slice.call(arguments, 2));
  }

  /* ---------- storage that is allowed to be missing ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('ddia.02.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ddia.02.' + k, JSON.stringify(v)); } catch (e) { /* private mode: carry on without saving */ } },
    wipe: function () {
      try {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ddia.02.') === 0) localStorage.removeItem(k); });
        localStorage.removeItem('ddia.progress.02');
      } catch (e) { /* nothing to wipe */ }
    }
  };

  /* ---------- kitchen words or backend words ---------- */
  var mode = store.get('words', 'k');
  function w(kitchen, backend) { return mode === 'k' ? kitchen : backend; }
  function trim(x, d) { return Number(x.toFixed(d)).toLocaleString('en-GB'); }
  function dur(min) {
    if (mode === 'k') return min >= 100 ? trim(min, 0) + ' min' : trim(min, 1) + ' min';
    var ms = min * 100;
    return ms >= 10000 ? trim(ms / 1000, 0) + ' s' : ms >= 1000 ? trim(ms / 1000, 1) + ' s' : trim(ms, 0) + ' ms';
  }
  function rate(perMin) { return mode === 'k' ? trim(perMin, perMin < 10 ? 1 : 0) + ' a minute' : trim(perMin * 10, 0) + ' per second'; }
  function setWords(m) { mode = m; store.set('words', m); document.documentElement.dataset.words = m; document.dispatchEvent(new CustomEvent('words')); }

  /* ---------- controls ---------- */
  var uid = 0;
  function text(v) { return typeof v === 'function' ? v() : v; }
  function live(fn) { fn(); document.addEventListener('words', fn); }

  function slider(o) {
    var id = 's' + (++uid), out = el('output', { 'for': id }), lab = el('label', { 'for': id });
    var inp = el('input', { type: 'range', id: id, min: o.min, max: o.max, step: o.step || 1, value: o.value });
    function show() {
      var v = Number(inp.value), t = String(o.fmt ? o.fmt(v) : v);
      lab.textContent = text(o.label); out.textContent = t;
      inp.setAttribute('aria-valuetext', t);
      inp.style.setProperty('--fill', (v - o.min) / (o.max - o.min) * 100 + '%');
    }
    inp.addEventListener('input', function () { show(); o.on(Number(inp.value)); });
    live(show);
    var box = el('div', { cls: 'ctl ctl-range' }, el('div', { cls: 'ctl-top' }, lab, out), inp);
    box.set = function (v) { inp.value = v; show(); };
    box.get = function () { return Number(inp.value); };
    return box;
  }
  /* lets a chart be dragged sideways instead of its slider; a finger that is only scrolling past changes nothing */
  function scrub(target, box, left, right) {
    var inp = box.querySelector('input'), from = null, live = false;
    target.style.touchAction = 'pan-y'; target.style.cursor = 'ew-resize';
    function put(e) {
      var r = target.getBoundingClientRect(), k = Math.min(1, Math.max(0, (e.clientX - r.left - left) / (r.width - left - right))), lo = Number(inp.min), hi = Number(inp.max);
      inp.value = lo + k * (hi - lo); inp.dispatchEvent(new Event('input', { bubbles: true }));
    }
    target.addEventListener('pointerdown', function (e) { from = e.clientX; live = e.pointerType !== 'touch'; target.setPointerCapture(e.pointerId); if (live) put(e); });
    target.addEventListener('pointermove', function (e) { if (from === null) return; if (!live && Math.abs(e.clientX - from) > 6) live = true; if (live) put(e); });
    target.addEventListener('pointerup', function (e) { if (from !== null) put(e); from = null; });
    target.addEventListener('pointercancel', function () { from = null; });
  }
  function toggle(o) {
    var id = 't' + (++uid), inp = el('input', { type: 'checkbox', id: id, checked: !!o.value, role: 'switch' });
    var name = el('b'), hint = el('small');
    inp.checked = !!o.value;
    live(function () { name.textContent = text(o.label); hint.textContent = o.hint ? text(o.hint) : ''; });
    inp.addEventListener('change', function () { o.on(inp.checked); });
    var box = el('label', { cls: 'ctl ctl-tog', 'for': id }, inp, el('span', { cls: 'sw', 'aria-hidden': 'true' }), el('span', { cls: 'tx' }, name, o.hint ? hint : null));
    box.set = function (v) { inp.checked = v; };
    return box;
  }
  function choice(o) {
    var name = 'c' + (++uid), box = el('fieldset', { cls: 'ctl ctl-seg' }), leg = el('legend'), row = el('div', { cls: 'seg' });
    live(function () { leg.textContent = text(o.label); });
    o.options.forEach(function (p) {
      var i = el('input', { type: 'radio', name: name, value: p[0] }), s = el('span');
      i.checked = p[0] === o.value;
      live(function () { s.textContent = text(p[1]); });
      i.addEventListener('change', function () { if (i.checked) o.on(p[0]); });
      row.appendChild(el('label', {}, i, s));
    });
    add(box, [leg, row]);
    box.set = function (v) { [].forEach.call(row.querySelectorAll('input'), function (i) { i.checked = i.value === String(v); }); };
    return box;
  }
  function button(label, fn, cls) {
    var b = el('button', { type: 'button', cls: 'btn ' + (cls || '') });
    live(function () { b.textContent = text(label); });
    b.addEventListener('click', fn);
    return b;
  }
  function readout(label, id) {
    var v = el('b'), l = el('span');
    live(function () { l.textContent = text(label); });
    var box = el('div', { cls: 'ro', 'data-ro': id || null }, v, l);
    box.set = function (t, tone) { v.textContent = t; box.dataset.tone = tone || ''; };
    return box;
  }

  /* ---------- the bench: where a model is run ---------- */
  var makers = {}, built = [];
  function bench(name, make) { makers[name] = make; }
  function openBenches(root) {
    [].forEach.call(root.querySelectorAll('[data-bench]'), function (host) {
      if (host.dataset.ready) return;
      host.dataset.ready = '1';
      var api = makers[host.dataset.bench](frame(host)) || {};
      built.push(api);
      if (api.draw) document.addEventListener('words', api.draw);
    });
  }
  function frame(host) {
    var units = host.hasAttribute('data-units'), title = host.querySelector('h3'), tryIt = host.querySelector('.try');
    var stage = el('div', { cls: 'stage' }), side = el('div', { cls: 'side' }), ros = el('div', { cls: 'ros' }), ctls = el('div', { cls: 'ctls' });
    var note = el('p', { cls: 'note', 'aria-live': 'polite' }), acts = el('div', { cls: 'acts' }), head = el('div', { cls: 'bench-head' });
    add(head, [el('div', {}, title, tryIt), units ? wordSwitch() : null]);
    add(side, [ctls, acts, ros]);
    var inner = el('div', { cls: 'bench-in' }, head, stage, side, note);
    host.insertBefore(inner, host.firstChild);
    new ResizeObserver(function () { inner.style.setProperty('--sh', stage.offsetHeight + 'px'); }).observe(stage);
    return { host: host, inner: inner, stage: stage, side: side, ros: ros, ctls: ctls, note: note, acts: acts,
      say: function (t) { if (note.textContent !== t) note.textContent = t; },
      /* a refusal has to be felt every time, even when the words have not changed */
      refuse: function (t) { note.textContent = ''; note.classList.remove('no'); void note.offsetWidth; note.textContent = t; note.classList.add('no'); },
      control: function () { return add(ctls, [].slice.call(arguments)); },
      outs: function () { return add(ros, [].slice.call(arguments)); },
      actions: function () { return add(acts, [].slice.call(arguments)); },
      /* a reset for benches with little state: build the bench again from nothing */
      fresh: function () {
        return button('Reset', function () {
          host.insertBefore(title, host.firstChild); host.insertBefore(tryIt, title.nextSibling); inner.remove(); delete host.dataset.ready;
          openBenches(host.parentNode); var h = host.querySelector('.acts .btn'); if (h) h.focus({ preventScroll: true });
        }, 'quiet');
      } };
  }
  function wordSwitch() {
    var c = choice({ label: 'Show this in', value: mode, options: [['k', 'Kitchen words'], ['b', 'Backend words']], on: setWords });
    c.classList.add('words');
    document.addEventListener('words', function () { c.set(mode); });
    return c;
  }

  /* An SVG that is always drawn at its real pixel size, so labels never shrink. */
  function plot(host, height, paint, label) {
    var s = svg('svg', { role: 'img', 'class': 'plot' }), last = 0;
    host.appendChild(s);
    function draw() {
      var W = Math.floor(host.clientWidth);
      if (W < 120) return;
      last = W;
      var H = typeof height === 'function' ? height(W) : height;
      /* a phone on its side: chart, key and feedback have to share about 400 pixels */
      if (window.innerHeight <= 520 && window.innerWidth > window.innerHeight) H = Math.min(H, Math.max(Number(host.dataset.low) || 262, window.innerHeight - 150));
      else if (W >= 560 && !host.dataset.tall) H = Math.min(H, Math.max(300, window.innerHeight - 235));
      s.setAttribute('width', W); s.setAttribute('height', H); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      while (s.firstChild) s.removeChild(s.firstChild);
      if (label) s.setAttribute('aria-label', text(label));
      paint(s, W, H);
    }
    new ResizeObserver(function () { if (Math.floor(host.clientWidth) !== last) draw(); }).observe(host);
    return { svg: s, draw: draw };
  }
  function label(x, y, t, o) {
    o = o || {};
    return svg('text', { x: x, y: y, 'text-anchor': o.a || 'start', 'class': 'lb ' + (o.c || ''), 'font-size': o.s || 14, fill: o.f || null }, t);
  }

  /* ---------- motion ---------- */
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  function loop(node, fn) {
    var seen = false, id = 0, prev = 0;
    function run(t) { id = 0; if (!seen || document.hidden || still.matches) return; var dt = Math.min(0.05, (t - (prev || t)) / 1000); prev = t; fn(dt, t / 1000); go(); }
    function go() { if (!id && seen && !document.hidden && !still.matches) id = requestAnimationFrame(run); }
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; prev = 0; go(); }).observe(node);
    document.addEventListener('visibilitychange', function () { prev = 0; go(); });
    if (still.addEventListener) still.addEventListener('change', function () { prev = 0; go(); });
  }
  function ink(name) { return getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim(); }

  LT.ui = { el: el, svg: svg, add: add, store: store, w: w, dur: dur, rate: rate, setWords: setWords, slider: slider, scrub: scrub, toggle: toggle, choice: choice,
    button: button, readout: readout, bench: bench, openBenches: openBenches, plot: plot, label: label, loop: loop, still: still, ink: ink, trim: trim,
    words: function () { return mode; }, live: live };
  document.documentElement.dataset.words = mode;
})(window.LT);
