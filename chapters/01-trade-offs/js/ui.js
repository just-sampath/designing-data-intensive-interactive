/* Small helpers every exhibit uses: element building, controls, and the two "hang it" games. */
(function () {
  'use strict';
  var CW = window.CW;
  var uid = 0;

  /** h('p.note', {title:'x', onclick:fn}, child, child...) */
  function h(sel, attrs) {
    var parts = sel.split('.'), el = document.createElement(parts[0] || 'div');
    if (parts.length > 1) { el.className = parts.slice(1).join(' '); }
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) { continue; }
      if (k.slice(0, 2) === 'on') { el.addEventListener(k.slice(2), v); }
      else if (k === 'text') { el.textContent = v; }
      else if (k === 'html') { el.innerHTML = v; }
      else { el.setAttribute(k, v === true ? '' : v); }
    }
    for (var i = 2; i < arguments.length; i++) { add(el, arguments[i]); }
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) { return; }
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  function clear(el) { while (el.firstChild) { el.removeChild(el.firstChild); } return el; }

  /** A row of either/or buttons that behaves as one radio group. */
  function seg(label, options, value, onChange) {
    var id = 'g' + (++uid), btns = [];
    var row = h('div.seg-row', { role: 'radiogroup', 'aria-labelledby': id });
    function set(v, quiet) {
      value = v;
      btns.forEach(function (b) {
        var on = b.dataset.v === String(v);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      if (!quiet) { onChange(v); }
    }
    options.forEach(function (o, i) {
      var b = h('button.seg-b', { type: 'button', role: 'radio', 'data-v': String(o[0]), onclick: function () { set(o[0]); } }, o[1]);
      b.addEventListener('keydown', function (e) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (d) {
          e.preventDefault();
          var j = (i + d + options.length) % options.length;
          set(options[j][0]);
          btns[j].focus();
        }
      });
      btns.push(b);
      row.appendChild(b);
    });
    var el = h('div.seg', null, h('span.ctl-label', { id: id }, label), row);
    el.set = set;
    set(value, true);
    return el;
  }

  function slider(label, o, onInput) {
    var id = 's' + (++uid);
    var out = h('output', { for: id });
    var input = h('input', { id: id, type: 'range', min: o.min, max: o.max, step: o.step || 1, value: o.value });
    function paint() {
      var v = Number(input.value), t = o.fmt ? o.fmt(v) : String(v);
      out.textContent = t;
      input.setAttribute('aria-valuetext', t);
      input.style.setProperty('--p', ((v - o.min) / (o.max - o.min) * 100) + '%');
      return v;
    }
    input.addEventListener('input', function () { onInput(paint()); });
    /* Some browsers send a pen to a range input as plain mouse moves and then ignore them, so the pen drags the weight here. */
    var grip = null;
    function where(e) {
      var r = input.getBoundingClientRect(), t = (e.clientX - r.left - 15 - grip) / Math.max(1, r.width - 30), was = input.value;
      input.value = Number(o.min) + Math.max(0, Math.min(1, t)) * (o.max - o.min);
      if (input.value !== was) { onInput(paint()); }
    }
    input.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'pen') { return; }
      var r = input.getBoundingClientRect(), at = 15 + (input.value - o.min) / (o.max - o.min) * (r.width - 30), off = e.clientX - r.left - at;
      grip = Math.abs(off) < 20 ? off : 0;
      try { input.setPointerCapture(e.pointerId); } catch (err) { /* the drag still works inside the slider */ }
      where(e);
    });
    input.addEventListener('pointermove', function (e) { if (grip !== null && e.pointerType === 'pen') { where(e); } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { input.addEventListener(t, function () { grip = null; }); });
    var el = h('div.slider', null, h('label.ctl-label', { for: id }, label), out, input);
    el.set = function (v) { input.value = v; paint(); };
    el.input = input;
    paint();
    return el;
  }

  function button(text, onclick, kind) { return h('button.btn' + (kind ? '.' + kind : ''), { type: 'button', onclick: onclick }, text); }
  function live(cls) { return h('div.' + (cls || 'result'), { 'aria-live': 'polite' }); }
  function say(el, html, tone) {
    el.innerHTML = html;
    el.dataset.tone = tone || '';
  }
  /** Hands the keyboard on when the control that was just used goes away. */
  function hand(el) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
  function fmt(n) { return Math.round(n).toLocaleString('en-GB'); }
  function euro(n) { return '€' + fmt(n); }
  function rng(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** A painted plate. Weight shows as rivets along its lower edge. */
  function plate(text, o) {
    o = o || {};
    var el = h((o.tag || 'div') + '.plate.' + (o.color || 'white') + '.sh-' + (o.shape || 'tab'), o.attrs || {}, h('span.plate-t', null, text));
    if (o.weight) {
      var dots = [];
      for (var i = 0; i < o.weight; i++) { dots.push(h('i')); }
      el.appendChild(h('span.rivets', { role: 'img', 'aria-label': 'weight ' + o.weight }, dots));
    }
    return el;
  }

  /** Lets an element be dragged onto one of several targets. Tap and keyboard use the targets directly. */
  function draggable(el, targets, onDrop) {
    var st = null;
    function hit(x, y) {
      var list = targets();
      for (var i = 0; i < list.length; i++) {
        var r = list[i].getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { return list[i]; }
      }
      return null;
    }
    function light(t) { targets().forEach(function (x) { x.classList.toggle('over', x === t); }); }
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) { return; }
      st = { x: e.clientX, y: e.clientY, id: e.pointerId };
      el.setPointerCapture(e.pointerId);
      el.classList.add('held');
      e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!st || st.id !== e.pointerId) { return; }
      var dx = e.clientX - st.x, dy = e.clientY - st.y;
      el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + Math.max(-9, Math.min(9, dx / 14)) + 'deg)';
      light(hit(e.clientX, e.clientY));
    });
    function end(e) {
      if (!st || st.id !== e.pointerId) { return; }
      var t = e.type === 'pointerup' ? hit(e.clientX, e.clientY) : null;
      st = null;
      light(null);
      el.classList.remove('held');
      el.style.transform = '';
      if (t) { onDrop(t); }
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  /** Standard frame of an exhibit: title, what to try, stage, what to notice, reset. */
  function frame(host, o) {
    host.appendChild(h('div.ex-head', null, h('h3', null, o.title),
      h('button.reset', { type: 'button', onclick: o.reset, 'aria-label': 'Reset: ' + o.title }, 'Reset')));
    host.appendChild(h('p.ex-try', { html: o.tryIt }));
    var stage = h('div.ex-stage');
    host.appendChild(stage);
    if (o.notice) { host.appendChild(h('p.ex-notice', { html: '<b>Notice</b> ' + o.notice })); }
    return stage;
  }

  /**
   * Hang plates one at a time on the side of a beam you think they pull. A plate on the wrong
   * side swings across and says why. Items: {name, ask, side:'L'|'R', w, why, tag}
   */
  function hangBeam(stage, o) {
    var i = 0, hits = 0, hung = [], timer = 0, hooks = {};
    var mob = h('div.hb-mobile'), hand = h('div.hb-hand'), res = live();
    var bl = h('button.hb-side.left', { type: 'button', onclick: function () { place('L'); } }, o.left);
    var br = h('button.hb-side.right', { type: 'button', onclick: function () { place('R'); } }, o.right);
    var pick = h('div.hb-pick', null, bl, br);
    var zoneL = h('div.hb-zone.left', { 'aria-hidden': 'true' }), zoneR = h('div.hb-zone.right', { 'aria-hidden': 'true' });
    stage.appendChild(h('div.hb-top', null, mob));
    stage.appendChild(h('div.hb-bench', null, hand, pick, res));
    mob.appendChild(zoneL);
    mob.appendChild(zoneR);

    function bare(side) {
      if (!hooks[side]) { hooks[side] = h('div.bare-hook', { 'aria-hidden': 'true' }); }
      return hooks[side];
    }
    function chain(side, w) {
      var list = hung.filter(function (x) { return x.at === side; }), top = null;
      for (var j = list.length - 1; j >= 0; j--) {
        top = { kind: 'plate', id: list[j].id, el: list[j].el, mass: list[j].w, drop: 13, below: top, w: w };
      }
      return top || { kind: 'plate', id: 'empty' + side, el: bare(side), mass: 0, drop: 14, ghost: true };
    }
    var m = new CW.Mobile(mob, {
      minHeight: 230,
      slack: 46,
      build: function (w) {
        var pw = Math.max(118, Math.min(200, w * 0.36)), arm = Math.min(w / 2 - pw / 2 - 8, 330);
        return [{ x: w / 2, y: 0, node: { kind: 'beam', id: 'main', drop: 46, unit: 3.4, max: 14, bow: 0.0005,
          arms: [{ x: -arm, node: chain('L', pw) }, { x: arm, node: chain('R', pw) }] } }];
      }
    });
    function show() {
      clear(hand);
      if (i >= o.items.length) {
        if (pick.contains(document.activeElement)) { CW.hand(res); }
        pick.hidden = true;
        return;
      }
      pick.hidden = false;
      var it = o.items[i];
      var card = h('div.hand-plate', null, h('span.hand-n', null, (i + 1) + ' of ' + o.items.length), h('span.hand-t', { html: it.ask }));
      hand.appendChild(card);
      draggable(card, function () { return [bl, br, zoneL, zoneR]; }, function (t) { place(t === bl || t === zoneL ? 'L' : 'R'); });
    }
    function place(side) {
      if (i >= o.items.length) { return; }
      clearTimeout(timer);
      hung.forEach(function (x) { x.at = x.side; });
      var it = o.items[i], ok = it.side === side;
      var rec = { id: 'p' + i, at: side, side: it.side, w: it.w || 2,
        el: plate(it.name, { weight: it.w || 2, color: it.side === 'L' ? 'red' : 'blue' }) };
      hung.push(rec);
      if (ok) { hits++; }
      i++;
      m.layout();
      var out = '<p>' + (ok ? '<strong>Holds.</strong> ' : '<strong>It pulls the other way.</strong> ') +
        (it.tag ? '<em class="tag">' + it.tag + '</em> ' : '') + it.why + '</p>';
      if (!ok) { timer = setTimeout(function () { rec.at = rec.side; m.layout(); }, CW.still.matches ? 0 : 750); }
      if (o.onHang) { o.onHang(it, ok); }
      if (i >= o.items.length) {
        var tilt = 0;
        hung.forEach(function (x) { tilt += x.side === 'L' ? -x.w : x.w; });
        out += '<p><strong>' + hits + ' of ' + o.items.length + ' on the right side first time.</strong> ' +
          (typeof o.done === 'function' ? o.done(tilt) : o.done) + '</p>';
      }
      say(res, out, ok ? 'good' : 'bad');
      show();
    }
    this.reset = function (next) {
      clearTimeout(timer);
      if (next) { o.items = next.items; o.done = next.done; o.start = next.start || o.start; }
      i = 0; hits = 0; hung = [];
      say(res, '<p>' + (o.start || 'Which side does this pull? Drag the card to the beam, or press a side.') + '</p>');
      m.layout();
      show();
    };
    this.reset();
  }

  /** Sort cards onto two or more hooks, one card at a time. */
  function sorter(stage, o) {
    var i, hits, res = live(), hand = h('div.hb-hand'), rack = h('div.rack.n' + o.hooks.length);
    stage.classList.add('sorting');
    stage.appendChild(hand);
    stage.appendChild(rack);
    stage.appendChild(res);
    var hooks = o.hooks.map(function (k, n) {
      var list = h('ul.rack-list');
      var col = h('div.rack-col', { 'data-id': k.id },
        h('button.rack-b.c' + n, { type: 'button', onclick: function () { place(k.id); } }, h('b', null, k.name), h('span', null, k.note)), list);
      rack.appendChild(col);
      return { id: k.id, col: col, list: list, name: k.name };
    });
    function show() {
      clear(hand);
      if (i >= o.items.length) {
        res.insertAdjacentHTML('beforeend', '<p><strong>' + hits + ' of ' + o.items.length + ' first time.</strong> ' + o.done + '</p>');
        return;
      }
      var card = h('div.hand-plate', null, h('span.hand-n', null, (i + 1) + ' of ' + o.items.length), h('span.hand-t', { html: o.items[i].ask }));
      hand.appendChild(card);
      draggable(card, function () { return hooks.map(function (k) { return k.col; }); }, function (t) { place(t.dataset.id); });
    }
    function place(id) {
      if (i >= o.items.length) { return; }
      var it = o.items[i], ok = it.to === id;
      var home = hooks.filter(function (k) { return k.id === it.to; })[0];
      if (ok) { hits++; }
      home.list.appendChild(h('li' + (ok ? '' : '.moved'), null, it.name, ok ? null : h('span.vh', null, ' (moved here)')));
      say(res, '<p>' + (ok ? '<strong>Yes: ' + home.name.toLowerCase() + '.</strong> ' : '<strong>Moved to “' + home.name + '”.</strong> ') +
        (!ok && it.no && it.no[id] ? it.no[id] + ' ' : '') + it.why + '</p>', ok ? 'good' : 'bad');
      i++;
      show();
    }
    this.reset = function () {
      i = 0;
      hits = 0;
      hooks.forEach(function (k) { clear(k.list); });
      say(res, '<p>' + (o.start || 'Drag the card to a hook, or press the hook.') + '</p>');
      show();
    };
    this.reset();
  }

  CW.h = h; CW.clear = clear; CW.seg = seg; CW.slider = slider; CW.button = button; CW.live = live; CW.say = say; CW.hand = hand;
  CW.fmt = fmt; CW.euro = euro; CW.rng = rng; CW.plate = plate; CW.draggable = draggable; CW.frame = frame;
  CW.hangBeam = hangBeam; CW.sorter = sorter;
  CW.ex = {};
})();
