/* Small building blocks shared by the labs. */
(function () {
  'use strict';
  var UI = {};
  UI.el = function (tag, attrs) {
    var e = document.createElement(tag), i, k, c;
    for (k in (attrs || {})) {
      if (attrs[k] === undefined || attrs[k] === null || attrs[k] === false) continue;
      if (k === 'html') e.innerHTML = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    for (i = 2; i < arguments.length; i++) { c = arguments[i]; if (c === null || c === undefined || c === false) continue; if (Array.isArray(c)) c.forEach(function (x) { if (x) e.append(x); }); else e.append(c); }
    return e;
  };
  var el = UI.el;
  UI.icon = function (n) {
    var d = { ok: '<path d="M4 11l4.5 4.5L17 6"/>', no: '<path d="M5 5l11 11M16 5L5 16"/>', warn: '<path d="M10.5 3L19 18H2z"/><path d="M10.5 8.5v4M10.5 15v.4"/>' }[n];
    return '<svg class="ic ic-' + n + '" viewBox="0 0 21 21" width="21" height="21" aria-hidden="true">' + d + '</svg>';
  };
  UI.btn = function (label, fn, cls) { return el('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: fn, html: label }); };
  // A set of choices where one is always picked. Real radio buttons, so keys work as expected.
  var uid = 0;
  UI.pick = function (legend, options, value, fn, cls) {
    var name = 'pick' + (++uid), f = el('fieldset', { class: 'pick ' + (cls || '') }, el('legend', { text: legend })), box = el('div', { class: 'pick-row' });
    options.forEach(function (o) {
      var inp = el('input', { type: 'radio', name: name, value: o[0] }); inp.checked = o[0] === value;
      inp.addEventListener('change', function () { if (inp.checked) fn(o[0]); });
      box.append(el('label', {}, inp, el('span', { html: '<b>' + o[1] + '</b>' + (o[2] ? '<small>' + o[2] + '</small>' : '') })));
    });
    f.append(box);
    f.set = function (v) { f.querySelectorAll('input').forEach(function (i) { i.checked = i.value === v; }); };
    f.disable = function (b) { f.disabled = b; };
    return f;
  };
  UI.toggle = function (label, on, fn) {
    var i = el('input', { type: 'checkbox' }); i.checked = !!on; i.addEventListener('change', function () { fn(i.checked); });
    var l = el('label', { class: 'toggle' }, i, el('span', { class: 'knob', 'aria-hidden': 'true' }), el('span', { html: label })); l.input = i; return l;
  };
  UI.slide = function (label, o, fn) {
    var out = el('output', {}), i = el('input', { type: 'range', min: o.min, max: o.max, step: o.step || 1, 'aria-label': label });
    i.value = o.value;
    function show() { out.textContent = o.fmt ? o.fmt(+i.value) : i.value; i.setAttribute('aria-valuetext', out.textContent); i.style.setProperty('--p', (100 * (i.value - o.min) / (o.max - o.min)) + '%'); }
    i.addEventListener('input', function () { show(); fn(+i.value); }); show();
    var w = el('div', { class: 'slide' }, el('div', { class: 'slide-top' }, el('span', { text: label }), out), i);
    w.input = i; w.set = function (v) { i.value = v; show(); }; return w;
  };
  UI.verdict = function () {
    var v = el('div', { class: 'verdict', role: 'status', 'aria-live': 'polite' });
    v.say = function (kind, html) { v.className = 'verdict ' + kind; v.innerHTML = (kind === 'ok' ? UI.icon('ok') : kind === 'bad' ? UI.icon('warn') : '') + '<div>' + html + '</div>'; };
    v.clear = function () { v.className = 'verdict'; v.innerHTML = ''; };
    return v;
  };
  UI.stats = function (list) {
    var d = el('dl', { class: 'stats' }), map = {};
    list.forEach(function (s) { var dd = el('dd', { text: '0' }); map[s[0]] = dd; d.append(el('div', {}, el('dt', { text: s[1] }), dd)); });
    d.set = function (k, v, bad) { map[k].textContent = v; map[k].classList.toggle('bad', !!bad); };
    return d;
  };
  UI.pop = function (e) { if (UI.still() || !e || !e.animate) return e; e.animate([{ transform: 'scale(.7)', opacity: 0.2 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); return e; };
  UI.still = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  UI.num = function (n) {
    if (n >= 1e12) return 'over a trillion';
    if (n >= 1e9) return (n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace(/\.0$/, '') + ' billion';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + ' million';
    return Math.round(n).toLocaleString('en-US');
  };
  // Runs fn on a beat, but only while the lab can be seen.
  UI.beat = function (host, ms, fn) {
    var seen = true, t = setInterval(function () { if (seen && !document.hidden && host.isConnected && host.offsetParent !== null) fn(); }, ms), io;
    if (window.IntersectionObserver) { io = new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }); io.observe(host); }
    return function () { clearInterval(t); if (io) io.disconnect(); };
  };
  UI.onSize = function (host, fn) {
    if (!window.ResizeObserver) { window.addEventListener('resize', fn); return function () { window.removeEventListener('resize', fn); }; }
    var w = 0, r = new ResizeObserver(function () { var n = host.clientWidth; if (n && n !== w) { w = n; fn(n); } }); r.observe(host); return function () { r.disconnect(); };
  };
  window.UI = UI; window.Labs = {};
})();
