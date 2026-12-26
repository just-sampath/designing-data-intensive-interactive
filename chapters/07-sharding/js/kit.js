/* Small DOM helpers and the shared controls every machine is built from. */
(function () {
  'use strict';
  var K = {}, uid = 0;
  K.$ = function (s, r) { return (r || document).querySelector(s); };
  K.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  K.el = function (tag, props, kids) {
    var e = document.createElement(tag), k;
    for (k in props || {}) {
      if (k === 'html') e.innerHTML = props[k];
      else if (k === 'text') e.textContent = props[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), props[k]);
      else if (props[k] != null && props[k] !== false) e.setAttribute(k, props[k] === true ? '' : props[k]);
    }
    [].concat(kids || []).forEach(function (c) { if (c != null) e.append(c); });
    return e;
  };
  var el = K.el;

  /* ---------- storage that never throws ---------- */
  K.get = function (key, fallback) { try { var v = localStorage.getItem('ddia.07.' + key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } };
  K.set = function (key, v) { try { localStorage.setItem('ddia.07.' + key, JSON.stringify(v)); } catch (e) { /* private mode: carry on without it */ } };

  /* ---------- controls ---------- */
  K.btn = function (text, on, cls) { return el('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: on, text: text }); };

  // Radio group drawn as a tray of sweets. Native inputs, so arrows and screen readers work.
  K.seg = function (o) {
    var name = 'seg' + (++uid), box = el('fieldset', { class: 'seg' + (o.cls ? ' ' + o.cls : '') }, [el('legend', { text: o.label })]), row = el('div', { class: 'seg-row' });
    o.options.forEach(function (p) {
      var i = el('input', { type: 'radio', name: name, value: p.v, onchange: function () { o.on(p.v); } });
      if (String(p.v) === String(o.value)) i.checked = true;
      row.append(el('label', { class: 'seg-opt' }, [i, el('span', { text: p.t })]));
    });
    box.append(row);
    box.set = function (v) { K.$$('input', box).forEach(function (i) { i.checked = i.value === String(v); }); };
    return box;
  };
  K.slider = function (o) {
    var id = 'sl' + (++uid), out = el('output', { for: id }), fmt = o.fmt || String;
    var i = el('input', { type: 'range', id: id, min: o.min, max: o.max, step: o.step || 1, value: o.value });
    function show() { out.textContent = fmt(+i.value); i.style.setProperty('--p', ((i.value - o.min) / (o.max - o.min) * 100) + '%'); i.setAttribute('aria-valuetext', fmt(+i.value)); }
    i.addEventListener('input', function () { show(); o.on(+i.value); });
    show();
    var box = el('div', { class: 'slide' }, [el('label', { for: id }, [o.label + ' ']), out, i]);
    box.set = function (v) { i.value = v; show(); };
    return box;
  };
  K.toggle = function (o) {
    var i = el('input', { type: 'checkbox', role: 'switch', onchange: function () { o.on(i.checked); } });
    i.checked = !!o.value;
    var box = el('label', { class: 'tog' }, [i, el('span', { class: 'tog-pip', 'aria-hidden': 'true' }), el('span', { text: o.label })]);
    box.set = function (v) { i.checked = v; };
    return box;
  };
  K.step = function (o) {
    var v = o.value, out = el('output', { class: 'stp-n', text: v });
    function go(d) { var n = Math.max(o.min, Math.min(o.max, v + d)); if (n !== v) { var had = document.activeElement; v = n; show(); if (had && had.disabled) (had === minus ? plus : minus).focus({ preventScroll: true }); o.on(v); } }
    function show() { out.textContent = v; minus.disabled = v <= o.min; plus.disabled = v >= o.max; }
    var minus = el('button', { type: 'button', class: 'stp-b', 'aria-label': 'Fewer: ' + o.label, onclick: function () { go(-1); }, text: '−' });
    var plus = el('button', { type: 'button', class: 'stp-b', 'aria-label': 'More: ' + o.label, onclick: function () { go(1); }, text: '+' });
    show();
    var box = el('div', { class: 'stp', role: 'group', 'aria-label': o.label }, [el('span', { class: 'stp-l', text: o.label }), minus, out, plus]);
    box.set = function (n) { v = n; show(); };
    return box;
  };

  // The casing every simulation sits in.
  K.machine = function (sel, o) {
    var root = K.$(sel);
    root.classList.add('mc'); if (o.wide) root.classList.add('mc--wide'); if (o.first) root.classList.add('mc--first'); if (o.pin) root.classList.add('mc--pin');
    var id = root.id + '-t', stage = el('div', { class: 'mc-stage' }), side = el('div', { class: 'mc-side' }), read = el('dl', { class: 'mc-read' }), say = el('p', { class: 'mc-say', role: 'status', 'aria-live': 'polite' });
    root.setAttribute('role', 'group'); root.setAttribute('aria-labelledby', id);
    root.append(
      el('div', { class: 'mc-top' }, [
        el('h4', { id: id, text: o.name }),
        o.reset ? el('button', { type: 'button', class: 'mc-reset', onclick: function () { o.reset(); }, text: 'Reset' }) : null,
        el('p', { class: 'mc-try', html: o.how })]),
      el('div', { class: 'mc-body' + (o.wide ? ' is-wide' : '') }, [stage, side]), say);
    if (o.legend) root.append(el('p', { class: 'mc-legend', html: o.legend }));
    var cells = {};
    function talk(html) { if (say.innerHTML !== html) say.innerHTML = html; }
    return {
      root: root, stage: stage, side: side, readBox: read,
      add: function () { for (var i = 0; i < arguments.length; i++) side.append(arguments[i]); return this; },
      // read('Moved', '20%', 'good')
      read: function (label, value, mood) {
        if (!read.parentNode) side.append(read);
        if (!cells[label]) { cells[label] = el('dd'); read.append(el('div', {}, [el('dt', { text: label }), cells[label]])); }
        if (cells[label].textContent !== String(value)) cells[label].textContent = value;
        cells[label].parentNode.className = mood ? 'is-' + mood : '';
      },
      say: talk
    };
  };
  K.canvas = function (cls, label) { return el('canvas', { class: cls, role: 'img', 'aria-label': label }); };

  // Pointer dragging for mouse, finger and pen. down() returns false to ignore the press.
  K.drag = function (node, h) {
    var live = null;
    function pt(e) { var b = node.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, cx: e.clientX, cy: e.clientY, w: b.width, h: b.height, pen: e.pointerType === 'pen', e: e }; }
    node.addEventListener('pointerdown', function (e) {
      if (live !== null || (e.pointerType === 'mouse' && e.button)) return;
      if (h.down(pt(e)) === false) return;
      live = e.pointerId; try { node.setPointerCapture(live); } catch (x) { /* pointer already gone */ }
    });
    node.addEventListener('pointermove', function (e) { if (e.pointerId === live) h.move(pt(e)); });
    function end(e) { if (e.pointerId === live) { live = null; h.up(pt(e), e.type === 'pointercancel'); } }
    node.addEventListener('pointerup', end); node.addEventListener('pointercancel', end);
  };
  window.Kit = K;
})();
