/* Small DOM helpers shared by the benches, plus the byte tape. */
var UI = (function () {
  'use strict';

  function el(tag, attrs) {
    var parts = tag.split('.'), n = document.createElement(parts[0] || 'div');
    if (parts.length > 1) n.className = parts.slice(1).join(' ');
    var kids = Array.prototype.slice.call(arguments, 2);
    if (attrs !== null && attrs !== undefined && (attrs.nodeType || typeof attrs !== 'object' || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'onclick') { n.press = v; n.addEventListener('click', function (e) { n.press(e); }); }
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else if (k === 'html') n.innerHTML = v;
      else if (k === 'style') n.style.cssText = v;
      else n.setAttribute(k, v === true ? '' : v);
    });
    add(n, kids);
    return n;
  }
  function add(n, kids) {
    [].concat(kids).forEach(function (k) {
      if (Array.isArray(k)) add(n, k);
      else if (k !== null && k !== undefined && k !== false) n.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
    });
    return n;
  }
  function fill(n) { n.textContent = ''; return add(n, Array.prototype.slice.call(arguments, 1)); }
  /* Redraws by updating what is already there. A running bench redraws twice a second, and a button that is
     replaced half way through a tap (or while it has keyboard focus) would lose the tap or the focus. */
  function redraw(n) { morph(n, add(document.createElement('div'), Array.prototype.slice.call(arguments, 1))); return n; }
  function morph(old, next) {
    var a = Array.prototype.slice.call(old.childNodes), b = Array.prototype.slice.call(next.childNodes);
    var same = a.length === b.length && a.every(function (x, i) { return x.nodeName === b[i].nodeName; });
    if (!same) { old.textContent = ''; b.forEach(function (x) { old.appendChild(x); }); return; }
    a.forEach(function (x, i) {
      var y = b[i];
      if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; return; }
      Array.prototype.slice.call(x.attributes).forEach(function (t) { if (!y.hasAttribute(t.name)) x.removeAttribute(t.name); });
      Array.prototype.slice.call(y.attributes).forEach(function (t) { if (x.getAttribute(t.name) !== t.value) x.setAttribute(t.name, t.value); });
      if (y.press) x.press = y.press;
      morph(x, y);
    });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return Number(n).toLocaleString('en-GB'); }
  function size(n) { return n < 1000 ? num(Math.round(n)) + ' B' : n < 1e6 ? (n / 1e3).toFixed(n < 1e4 ? 1 : 0) + ' kB' : n < 1e9 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB' : (n / 1e9).toFixed(1) + ' GB'; }
  function still() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function btn(label, onclick, cls) { return el('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: onclick }, label); }

  /* A bench: what to try, the working area, what to notice, and a reset. */
  function bench(root, o) {
    root.textContent = '';
    var notice = el('p.notice', { 'aria-live': 'polite' }), body = el('div.bench-body');
    var head = el('div.bench-head', el('h4', o.title), o.reset ? btn('Reset', function () { o.reset(); say(o.start || ''); }, 'quiet') : null);
    function say(t, tone) { notice.className = 'notice' + (tone ? ' ' + tone : ''); notice.innerHTML = t; notice.hidden = !t; }
    add(root, [head, el('p.try', { html: '<b>Try this.</b> ' + o.tryit }), body, notice]);
    say(o.start || '');
    /* Once somebody works at the bench, its result line may stick to the bottom of the screen. */
    ['pointerdown', 'keydown'].forEach(function (t) { body.addEventListener(t, function () { root.classList.add('live'); }); });
    return { body: body, say: say, notice: notice };
  }

  /* One-of-many choice, with real radio semantics. opts: [[value, label]] */
  var uid = 0;
  function pick(label, opts, value, onpick, cls) {
    var name = 'p' + (++uid);
    var box = el('fieldset.pick' + (cls ? '.' + cls : ''), el('legend', label), el('div.pick-row', opts.map(function (o) {
      return el('label', el('input', { type: 'radio', name: name, value: o[0], checked: o[0] === value, onchange: function () { onpick(o[0]); } }), el('span', o[1]));
    })));
    box.set = function (v) { box.querySelectorAll('input').forEach(function (i) { i.checked = i.value === String(v); }); };
    return box;
  }
  function toggle(label, on, onflip) {
    var input = el('input', { type: 'checkbox', checked: on, onchange: function () { onflip(input.checked); } });
    var l = el('label.toggle', input, el('span', label)); l.input = input; return l;
  }
  function verdict(text, tone) { return el('span.mark.' + (tone || 'ok'), text); }

  /* Repeats fn while the bench is on screen and the tab is visible. */
  function runner(root, ms, fn, labels) {
    var on = false, seen = true, timer = null;
    var b = btn(labels[0], function () { set(!on); });
    function set(v) { on = v; b.textContent = labels[on ? 1 : 0]; b.setAttribute('aria-pressed', String(on)); tick(); }
    function tick() { clearTimeout(timer); if (on && seen && !document.hidden) timer = setTimeout(function () { fn(); tick(); }, ms); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; tick(); }).observe(root);
    document.addEventListener('visibilitychange', tick);
    b.stop = function () { set(false); };
    b.isOn = function () { return on; };
    return b;
  }

  /* ---------- the byte tape ---------- */
  var ROLES = { name: 'Field name', type: 'Type marker', length: 'Length', value: 'Value', syntax: 'Punctuation' };
  function bitsOf(byte) { return ('00000000' + byte.toString(2)).slice(-8); }
  function printable(b) { return b > 32 && b < 127 ? String.fromCharCode(b) : null; }
  /* tape(node).show(segments, asText) draws cells; tapping one explains the whole run it belongs to. */
  function tape(root, o) {
    o = o || {};
    var strip = el('div.tape', { role: 'group', 'aria-label': (o.label || 'Encoded bytes') + '. Use the arrow keys to move from byte to byte.' });
    var slip = el('div.slip', { 'aria-live': 'polite' }), segs = [], cells = [], chosen = 0;
    var used = el('p.roles');
    add(root, [strip, used, slip]);
    function pickSeg(i, focus) {
      if (!segs.length) return;
      chosen = Math.max(0, Math.min(i, segs.length - 1));
      cells.forEach(function (c) { var on = c.seg === chosen; c.classList.toggle('on', on); c.tabIndex = on && c.first ? 0 : -1; c.setAttribute('aria-pressed', String(on)); });
      var s = segs[chosen], from = 1; for (var j = 0; j < chosen; j++) from += segs[j].b.length;
      var to = from + s.b.length - 1;
      fill(slip,
        el('p.slip-head', el('b', ROLES[s.role] + (s.field && s.field[0] !== '?' ? ' for ' + s.field : '')), ' ', el('span', to > from ? 'bytes ' + from + ' to ' + to : 'byte ' + from)),
        el('p.slip-value', s.label),
        s.bits ? el('div.bits', { 'aria-label': 'The bits of this byte' }, splitBits(s)) : null,
        el('p', s.note));
      if (o.onpick) o.onpick(s);
      if (focus) { var c = cells.find(function (x) { return x.seg === chosen; }); c.focus({ preventScroll: true }); }
    }
    function splitBits(s) {
      var bits = bitsOf(s.b[0]), at = 0;
      return s.bits.map(function (g) { var t = bits.slice(at, at + g[0]); at += g[0]; return el('span', el('code', t), el('small', g[1])); });
    }
    strip.addEventListener('click', function (e) { var c = e.target.closest('button'); if (c) { root.classList.add('live'); pickSeg(c.seg, true); } });
    strip.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); pickSeg(chosen + d, true); }
      else if (e.key === 'Home') { e.preventDefault(); pickSeg(0, true); } else if (e.key === 'End') { e.preventDefault(); pickSeg(segs.length - 1, true); }
    });
    return {
      show: function (list, asText) {
        segs = list.filter(function (s) { return s.b.length; }); cells = [];
        strip.textContent = '';
        var roles = {};
        segs.forEach(function (s, i) {
          roles[s.role] = true;
          s.b.forEach(function (b, j) {
            var words = asText || s.role === 'name' || (s.role === 'value' && s.b.length > 1 && s.label.length > 1 && isNaN(Number(s.label)));
            var ch = words ? (b === 32 ? '␣' : printable(b)) : '';
            var c = el('button.byte.r-' + s.role + (j ? '' : '.first') + (j === s.b.length - 1 ? '.last' : ''), { type: 'button', 'aria-label': ROLES[s.role] + ', byte ' + Codec.hex(b) }, el('b', Codec.hex(b)), el('i', ch || ''));
            c.seg = i; c.first = !j; cells.push(c); strip.appendChild(c);
          });
        });
        fill(used, Object.keys(ROLES).filter(function (r) { return roles[r]; }).map(function (r) { return el('span.r-' + r, ROLES[r]); }));
        pickSeg(Math.min(chosen, segs.length - 1));
      },
      go: function (i) { pickSeg(i); }
    };
  }

  /* ---------- a stack of slips to drop into trays: drag, tap or use the keyboard ---------- */
  function sorter(root, o) {
    var left, right, wrong;
    var b = bench(root, { title: o.title, tryit: o.tryit, start: '', reset: start });
    var stage = el('div.sort-stage'), trays = el('div.trays'), count = el('p.count');
    add(b.body, [count, stage, trays]);
    o.bins.forEach(function (bin) { trays.appendChild(el('button.tray', { type: 'button', 'data-bin': bin[0], onclick: function () { answer(bin[0]); } }, el('b', bin[1]), el('span', bin[2]))); });
    function start() { left = o.items.slice(); right = 0; wrong = 0; draw(); }
    function draw() {
      count.textContent = left.length ? left.length + (left.length === 1 ? ' slip' : ' slips') + ' left' : '';
      stage.textContent = '';
      trays.querySelectorAll('button').forEach(function (t) { t.disabled = !left.length; });
      if (!left.length) { stage.appendChild(el('p.sorted', el('b', 'All sorted. '), wrong ? wrong + ' went to the wrong tray first, and came round again until it stuck.' : 'Not one in the wrong tray.')); return; }
      var card = el('div.sort-card', { html: left[0].text });
      stage.appendChild(card); drag(card);
    }
    function answer(bin) {
      if (!left.length) return;
      var it = left.shift(), ok = it.bin === bin;
      if (ok) right++; else { wrong++; left.push(it); }
      b.say((ok ? '<b>Right tray.</b> ' : '<b>Wrong tray, it goes back in the stack.</b> ') + (ok ? it.why : (it.miss || it.why)), ok ? 'good' : 'bad');
      draw();
    }
    function trayAt(x, y) { return Array.prototype.find.call(trays.children, function (t) { var r = t.getBoundingClientRect(); return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8; }); }
    function drag(card) {
      var sx, sy, on = false;
      card.addEventListener('pointerdown', function (e) { if (e.button) return; on = true; sx = e.clientX; sy = e.clientY; card.setPointerCapture(e.pointerId); card.classList.add('held'); });
      card.addEventListener('pointermove', function (e) {
        if (!on) return;
        card.style.transform = 'translate(' + (e.clientX - sx) + 'px,' + (e.clientY - sy) + 'px) rotate(-1.5deg)';
        var t = trayAt(e.clientX, e.clientY);
        Array.prototype.forEach.call(trays.children, function (x) { x.classList.toggle('over', x === t); });
      });
      function end(e) {
        if (!on) return; on = false; card.classList.remove('held');
        var t = e.type === 'pointerup' && trayAt(e.clientX, e.clientY);
        Array.prototype.forEach.call(trays.children, function (x) { x.classList.remove('over'); });
        if (t) answer(t.dataset.bin); else card.style.transform = '';
      }
      card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    }
    start();
  }

  return { el: el, add: add, fill: fill, redraw: redraw, esc: esc, num: num, size: size, still: still, btn: btn, bench: bench, pick: pick, toggle: toggle, verdict: verdict, runner: runner, tape: tape, sorter: sorter, bitsOf: bitsOf };
})();
var Labs = {};
