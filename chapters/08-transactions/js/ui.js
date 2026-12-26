/* Small helpers shared by the interactives. */
(function () {
  'use strict';

  function h(tag, attrs) {
    var el = document.createElement(tag), kids = [].slice.call(arguments, 2);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k in el && k !== 'list' && k !== 'style' && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    (function add(list) {
      list.forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        if (Array.isArray(c)) add(c);
        else el.appendChild(c.nodeType ? c : document.createTextNode(c));
      });
    })(kids);
    return el;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  function fill(el) { clear(el); [].slice.call(arguments, 1).forEach(function (c) { if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(x.nodeType ? x : document.createTextNode(x)); }); else if (c) el.appendChild(c.nodeType ? c : document.createTextNode(c)); }); return el; }

  var uid = 0;
  /* A row of choices backed by real radio buttons. */
  function choice(label, options, value, onpick, cls) {
    var name = 'r' + (++uid);
    var set = h('fieldset', { class: 'choice ' + (cls || '') }, h('legend', {}, label));
    options.forEach(function (o) {
      var input = h('input', { type: 'radio', name: name, value: o.v });
      input.checked = o.v === value;
      input.addEventListener('change', function () { if (input.checked) onpick(o.v); });
      set.appendChild(h('label', { class: 'chip' }, input, h('span', {}, o.t)));
    });
    set.set = function (v) { [].forEach.call(set.querySelectorAll('input'), function (i) { i.checked = i.value === String(v); }); };
    return set;
  }
  function toggle(label, on, onchange) {
    var input = h('input', { type: 'checkbox' });
    input.checked = on;
    input.addEventListener('change', function () { onchange(input.checked); });
    return h('label', { class: 'chip check' }, input, h('span', {}, label));
  }
  function slider(label, min, max, step, value, fmt, oninput) {
    var id = 's' + (++uid), out = h('output', { for: id }, fmt(value));
    var input = h('input', { type: 'range', id: id, min: String(min), max: String(max), step: String(step), 'aria-valuetext': fmt(value) });
    input.value = value;
    function show() { out.textContent = fmt(+input.value); input.setAttribute('aria-valuetext', fmt(+input.value)); input.style.setProperty('--at', ((input.value - min) / (max - min) * 100) + '%'); }
    input.addEventListener('input', function () { show(); oninput(+input.value); });
    show();
    var box = h('div', { class: 'slider' }, h('label', { for: id }, label), out, input);
    box.set = function (v) { input.value = v; show(); };
    return box;
  }
  function button(text, onclick, cls) { return h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: onclick }, text); }
  function live(cls) { return h('div', { class: cls || '', 'aria-live': 'polite' }); }

  function rng(seed) { var s = (seed % 2147483646) + 1; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }

  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs) {
    var el = document.createElementNS(NS, tag), kids = [].slice.call(arguments, 2);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === null || attrs[k] === undefined) return;
      if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]); else el.setAttribute(k, attrs[k]);
    });
    kids.forEach(function add(c) { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.appendChild(c.nodeType ? c : document.createTextNode(c)); });
    return el;
  }
  /* Redraw when the element's own width changes. */
  function onWidth(el, draw) {
    var last = 0;
    function check() { var w = Math.round(el.clientWidth); if (w > 40 && w !== last) { last = w; draw(w); } }
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(check); }).observe(el); else window.addEventListener('resize', check);
    check();
    return function () { if (last) draw(last); };
  }

  /* The three marks used everywhere, so colour never has to carry meaning. */
  var MARK = {
    crime: '<svg viewBox="0 0 20 20" class="mk mk-crime" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16"/></svg>',
    clean: '<svg viewBox="0 0 20 20" class="mk mk-clean" aria-hidden="true"><path d="M3 11L8 16L17 4"/></svg>',
    wait: '<svg viewBox="0 0 20 20" class="mk mk-wait" aria-hidden="true"><path d="M7 4V16M13 4V16"/></svg>',
    retry: '<svg viewBox="0 0 20 20" class="mk mk-retry" aria-hidden="true"><path d="M16 10A6 6 0 1 1 13 4.800M13 1.500V5.500H9"/></svg>'
  };
  function mark(kind) { var s = h('span', { class: 'mark', html: MARK[kind] }); return s; }

  window.UI = { h: h, svg: svg, clear: clear, fill: fill, choice: choice, toggle: toggle, slider: slider, button: button, live: live, rng: rng, onWidth: onWidth, mark: mark, MARK: MARK,
    still: function () { return matchMedia('(prefers-reduced-motion: reduce)').matches; } };
  window.Labs = {};
})();
