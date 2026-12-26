/* Small building blocks shared by the interactives. */
window.UI = (function () {
  'use strict';
  var U = {}, n = 0;
  U.h = function (tag, at) {
    var e = document.createElement(tag), k;
    for (k in at || {}) {
      if (at[k] === null || at[k] === undefined || at[k] === false) continue;
      if (k === 'html') e.innerHTML = at[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), at[k]);
      else if (k === 'style') e.style.cssText = at[k];
      else e.setAttribute(k, at[k] === true ? '' : at[k]);
    }
    for (var i = 2; i < arguments.length; i++) U.add(e, arguments[i]);
    return e;
  };
  U.add = function (e, kid) {
    if (kid === null || kid === undefined || kid === false) return e;
    if (Array.isArray(kid)) kid.forEach(function (k) { U.add(e, k); });
    else e.appendChild(kid.nodeType ? kid : document.createTextNode(kid));
    return e;
  };
  U.clear = function (e) { while (e.firstChild) e.removeChild(e.firstChild); return e; };
  U.svg = function (tag, at) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in at || {}) e.setAttribute(k, at[k]); for (var i = 2; i < arguments.length; i++) e.appendChild(arguments[i] && arguments[i].nodeType ? arguments[i] : document.createTextNode(String(arguments[i]))); return e; };
  U.still = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  U.btn = function (text, fn, kind) { return U.h('button', { type: 'button', 'class': 'btn' + (kind ? ' ' + kind : ''), onclick: fn }, text); };
  /* A lever with a few positions. Returns {el, set, get}. */
  U.seg = function (label, opts, value, fn, o) {
    var id = 'seg' + (++n), box = U.h('div', { 'class': 'seg', role: 'group', 'aria-labelledby': id }), all = [];
    var paint = function () { all.forEach(function (b, i) { b.setAttribute('aria-pressed', String(opts[i][0] === value)); }); };
    opts.forEach(function (p) { var b = U.h('button', { type: 'button', onclick: function () { value = p[0]; paint(); fn(value); } }, p[1]); all.push(b); box.appendChild(b); });
    paint();
    return { el: U.h('div', { 'class': 'ctl' + (o && o.wide ? ' ctl-wide' : '') }, U.h('span', { id: id, 'class': 'ctl-name' }, label), box), set: function (v) { value = v; paint(); }, get: function () { return value; }, buttons: all };
  };
  U.range = function (label, o, fn) {
    var id = 'rng' + (++n), out = U.h('output', { 'for': id }, o.fmt(o.value));
    var inp = U.h('input', { type: 'range', id: id, min: o.min, max: o.max, step: o.step || 1, value: o.value });
    inp.setAttribute('aria-valuetext', o.fmt(o.value));
    inp.addEventListener('input', function () { var v = +inp.value; out.textContent = o.fmt(v); inp.setAttribute('aria-valuetext', o.fmt(v)); fn(v); });
    return { el: U.h('div', { 'class': 'ctl ctl-range' }, U.h('label', { 'for': id, 'class': 'ctl-name' }, label), out, inp), set: function (v) { inp.value = v; out.textContent = o.fmt(v); inp.setAttribute('aria-valuetext', o.fmt(v)); }, get: function () { return +inp.value; } };
  };
  U.toggle = function (label, on, fn) {
    var b = U.h('button', { type: 'button', 'class': 'tog', role: 'switch', 'aria-checked': String(!!on) }, U.h('span', { 'class': 'tog-lamp', 'aria-hidden': 'true' }), U.h('span', {}, label));
    b.addEventListener('click', function () { on = !on; b.setAttribute('aria-checked', String(on)); fn(on); });
    return { el: b, set: function (v) { on = v; b.setAttribute('aria-checked', String(!!v)); }, get: function () { return on; } };
  };
  /* The line under a board that says what just happened. */
  U.say = function (text) { var p = U.h('p', { 'class': 'say', role: 'status', 'aria-live': 'polite', html: text || '' }); p.tell = function (t, mood) { p.innerHTML = t; p.className = 'say' + (mood ? ' ' + mood : ''); }; return p; };
  U.wagon = function (letter, o) {
    o = o || {};
    return U.h(o.tag || 'span', { 'class': 'wg k-' + String(o.key || letter).charAt(0) + (o.cls ? ' ' + o.cls : ''), 'aria-label': o.label || null, type: o.tag === 'button' ? 'button' : null }, U.h('span', { 'class': 'wg-box' }, letter));
  };
  U.fmt = function (x) { return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  U.bytes = function (b) { var u = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB'], i = 0; while (b >= 1000 && i < 5) { b /= 1000; i++; } return (b >= 100 || i === 0 || b % 1 === 0 ? Math.round(b) : b.toFixed(1)) + ' ' + u[i]; };
  U.mins = function (m) { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); };
  U.secs = function (s) { return s < 1 ? s.toFixed(2) + ' s' : s < 10 ? s.toFixed(1) + ' s' : s < 120 ? Math.round(s) + ' s' : U.mins(s / 60); };
  U.clock = function (min) { var t = (22 * 60 + min) % 1440; return ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + Math.floor(t % 60)).slice(-2); };
  U.list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  /* Repeats fn every ms while the element is on screen and the tab is visible. */
  U.tick = function (el, ms, fn) {
    var on = true, seen = true, io = null, id = setInterval(function () { if (!document.body.contains(el)) { stop(); return; } if (on && seen && !document.hidden && el.offsetParent) fn(); }, ms);
    if (window.IntersectionObserver) { io = new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }); io.observe(el); }
    function stop() { clearInterval(id); if (io) io.disconnect(); on = false; }
    return stop;
  };
  /* Redraws when the element's width really changes. */
  U.onWidth = function (el, fn) { var last = 0; if (window.ResizeObserver) new ResizeObserver(function () { var w = Math.round(el.clientWidth); if (w && w !== last) { last = w; fn(w); } }).observe(el); else window.addEventListener('resize', function () { fn(el.clientWidth); }); };
  return U;
})();
window.Labs = {};
