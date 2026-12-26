/* Small parts shared by every machine: elements, storage, sound, knobs, switches, loops, the tape strip. */
(function () {
  'use strict';
  var K = window.KIT = {}, NS = 'http://www.w3.org/2000/svg';
  K.calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function add(el, kids) {
    kids.forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      if (Array.isArray(c)) add(el, c); else el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return el;
  }
  function attrs(el, a) {
    Object.keys(a || {}).forEach(function (k) {
      var v = a[k]; if (v === null || v === undefined || v === false) return;
      if (k === 'html') el.innerHTML = v; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    });
    return el;
  }
  K.h = function (t, a) { return add(attrs(document.createElement(t), a), [].slice.call(arguments, 2)); };
  K.s = function (t, a) { return add(attrs(document.createElementNS(NS, t), a), [].slice.call(arguments, 2)); };
  K.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  K.fmt = function (n, d) { return Number(n).toLocaleString('en-GB', { maximumFractionDigits: d === undefined ? 1 : d }); };
  K.many = function (n, one, more) { return n + ' ' + (n === 1 ? one : more || one + 's'); };
  var h = K.h, s = K.s;

  /* storage: the site still works when this is blocked */
  var P = 'ddia.12.', mem = {};
  K.store = {
    get: function (k, d) { try { var v = localStorage.getItem(P + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    wipe: function () { mem = {}; try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(P) === 0) localStorage.removeItem(k); }); localStorage.removeItem('ddia.progress.12'); } catch (e) { /* private mode */ } },
    share: function (o) { try { localStorage.setItem('ddia.progress.12', JSON.stringify(o)); } catch (e) { /* private mode */ } }
  };

  /* sound: nothing is created until someone switches it on */
  var ac = null, out = null;
  K.sound = {
    on: false,
    set: function (v) {
      K.sound.on = v;
      if (v && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.32; var c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); } catch (e) { ac = null; K.sound.on = false; } }
      if (ac && ac.state === 'suspended' && v) ac.resume();
    },
    play: function (kind, step) {
      if (!K.sound.on || !ac) return;
      var t = ac.currentTime + 0.005, g = ac.createGain(), o, f; g.connect(out);
      function env(v, d) { g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); }
      if (kind === 'thump') { o = ac.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.14); env(1, 0.32); o.connect(g); o.start(t); o.stop(t + 0.34); return; }
      if (kind === 'hiss' || kind === 'clap') {
        var len = ac.sampleRate * 0.2, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        o = ac.createBufferSource(); o.buffer = b; f = ac.createBiquadFilter(); f.type = kind === 'hiss' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hiss' ? 7200 : 1500; env(kind === 'hiss' ? 0.35 : 0.8, kind === 'hiss' ? 0.06 : 0.18); o.connect(f); f.connect(g); o.start(t); return;
      }
      var scale = [0, 3, 5, 7, 10, 12, 15, 17], n = step || 0, fq = (kind === 'buzz' ? 82 : 196) * Math.pow(2, (scale[n % 8] + 12 * Math.floor(n / 8)) / 12);
      o = ac.createOscillator(); o.type = kind === 'buzz' ? 'sawtooth' : 'triangle'; o.frequency.value = fq; f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(kind === 'buzz' ? 420 : 2600, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.3);
      env(kind === 'buzz' ? 0.4 : 0.5, 0.38); o.connect(f); f.connect(g); o.start(t); o.stop(t + 0.4);
    }
  };
  K.NOTE = ['thump', 'clap', 'hiss', 'pluck'];

  /* the four event shapes used on tape, so meaning never rests on colour alone */
  K.shape = function (i, size) {
    var g = s('svg', { viewBox: '0 0 20 20', width: size || 18, height: size || 18, 'aria-hidden': 'true', 'class': 'shape shape-' + i });
    g.appendChild([s('circle', { cx: 10, cy: 10, r: 7.5 }), s('rect', { x: 3, y: 3, width: 14, height: 14, rx: 2 }), s('path', { d: 'M10 2.5 18 17.5H2Z' }), s('path', { d: 'M10 1.5 18.5 10 10 18.5 1.5 10Z' })][i % 4]);
    return g;
  };

  /* a rotary control: drag, tap the buttons, or use the arrow keys */
  var uid = 0;
  K.knob = function (o) {
    var vals = o.values || null, min = vals ? 0 : o.min, max = vals ? vals.length - 1 : o.max, step = vals ? 1 : o.step || 1, id = 'k' + (++uid);
    var v = vals ? Math.max(0, vals.indexOf(o.value)) : o.value;
    var arm = h('span', { 'class': 'knob-arm' }), dial = h('span', { 'class': 'knob-dial', role: 'slider', tabindex: 0, 'aria-labelledby': id, 'aria-valuemin': min, 'aria-valuemax': max }, arm);
    var read = h('span', { 'class': 'knob-read' });
    var el = h('div', { 'class': 'knob' + (o.cls ? ' ' + o.cls : '') }, h('span', { 'class': 'knob-name', id: id }, o.label),
      h('div', { 'class': 'knob-row' }, h('button', { type: 'button', 'class': 'nudge', 'aria-label': 'Turn down: ' + o.label, onclick: function () { put(v - step); } }, '−'), dial,
        h('button', { type: 'button', 'class': 'nudge', 'aria-label': 'Turn up: ' + o.label, onclick: function () { put(v + step); } }, '+')), read);
    function real() { return vals ? vals[v] : v; }
    function paint() { var f = (v - min) / (max - min || 1); arm.style.transform = 'rotate(' + (-135 + 270 * f) + 'deg)'; var t = o.show ? o.show(real()) : String(real()); read.textContent = t; dial.setAttribute('aria-valuenow', v); dial.setAttribute('aria-valuetext', t); }
    function put(n, quiet) { n = Math.max(min, Math.min(max, Math.round((n - min) / step) * step + min)); n = Math.round(n * 1000) / 1000; if (n === v) return; v = n; paint(); if (!quiet && o.on) o.on(real()); }
    var from = null;
    dial.addEventListener('pointerdown', function (e) { from = { x: e.clientX, y: e.clientY, v: v }; dial.setPointerCapture(e.pointerId); dial.classList.add('held'); });
    dial.addEventListener('pointermove', function (e) { if (from) put(from.v + ((e.clientX - from.x) - (e.clientY - from.y)) / 130 * (max - min)); });
    ['pointerup', 'pointercancel'].forEach(function (n) { dial.addEventListener(n, function () { from = null; dial.classList.remove('held'); }); });
    dial.addEventListener('keydown', function (e) { var d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 5, PageDown: -step * 5, Home: min - v, End: max - v }[e.key]; if (d !== undefined) { e.preventDefault(); put(v + d); } });
    paint();
    return { el: el, get: real, set: function (x) { put(vals ? vals.indexOf(x) : x, true); } };
  };

  /* a selector switch built on real radio buttons */
  K.pick = function (o) {
    var name = 'r' + (++uid), inputs = {}, el = h('fieldset', { 'class': 'pick' + (o.cls ? ' ' + o.cls : '') }, h('legend', {}, o.label));
    var row = h('div', { 'class': 'pick-row' }); el.appendChild(row);
    o.options.forEach(function (p) {
      var inp = h('input', { type: 'radio', name: name, value: p[0], onchange: function () { o.on(p[0]); } }); inp.checked = p[0] === o.value; inputs[p[0]] = inp;
      row.appendChild(h('label', {}, inp, h('span', {}, p[1])));
    });
    return { el: el, get: function () { return Object.keys(inputs).filter(function (k) { return inputs[k].checked; })[0]; }, set: function (v) { if (inputs[v]) inputs[v].checked = true; } };
  };
  K.flip = function (o) {
    var b = h('button', { type: 'button', role: 'switch', 'class': 'flip', 'aria-checked': o.value ? 'true' : 'false', onclick: function () { set(b.getAttribute('aria-checked') !== 'true'); o.on(get()); } }, h('span', { 'class': 'flip-track', 'aria-hidden': 'true' }, h('span', { 'class': 'flip-dot' })), h('span', {}, o.label));
    function set(v) { b.setAttribute('aria-checked', v ? 'true' : 'false'); }
    function get() { return b.getAttribute('aria-checked') === 'true'; }
    return { el: b, get: get, set: set };
  };
  K.btn = function (t, fn, cls) { return h('button', { type: 'button', 'class': 'btn' + (cls ? ' ' + cls : ''), onclick: fn }, t); };

  /* a clock that only ticks while its machine can be seen */
  K.loop = function (host, ms, tick) {
    var on = false, seen = false, timer = null, subs = [];
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; sync(); }, { rootMargin: '60px' }) : null;
    if (io) io.observe(host); else seen = true;
    document.addEventListener('visibilitychange', sync);
    function sync() { var go = on && seen && !document.hidden; if (go && !timer) timer = setInterval(run, ms); if (!go && timer) { clearInterval(timer); timer = null; } }
    function run() { if (tick() === false) set(false); }
    function set(v) { if (on === v) return; on = v; sync(); subs.forEach(function (f) { f(v); }); }
    return { play: function () { set(true); }, stop: function () { set(false); }, flip: function () { set(!on); }, on: function () { return on; },
      end: function () { set(false); if (io) io.disconnect(); document.removeEventListener('visibilitychange', sync); },
      button: function (a, b, before) { var el = K.btn(a, function () { if (!on && before) before(); set(!on); }, 'btn-main'); subs.push(function (v) { el.textContent = v ? b || 'Pause' : a; }); return el; } };
  };

  /* a strip of tape with playheads that can be dragged along it */
  K.tape = function (o) {
    var cells = h('div', { 'class': 'tape-cells' }), rails = h('div', { 'class': 'tape-heads' }), strip = h('div', { 'class': 'tape-strip' }, rails, cells);
    var box = h('div', { 'class': 'tape ' + (o.cls || '') }, strip), heads = [], count = 0;
    function cw() { var c = cells.firstElementChild; return c ? c.getBoundingClientRect().width || 44 : 44; }
    (o.heads || []).forEach(function (d, i) {
      var el = h('div', { 'class': 'head head-' + i + (d.move ? ' head-free' : ''), role: d.move ? 'slider' : null, tabindex: d.move ? 0 : null, 'aria-label': d.move ? d.name + ' position' : null, 'aria-valuemin': d.move ? 0 : null }, h('span', { 'class': 'head-tag' }, d.name), h('span', { 'class': 'head-line', 'aria-hidden': 'true' }));
      var hd = { el: el, pos: 0, free: !!d.move }; heads.push(hd); rails.appendChild(el);
      if (!d.move) return;
      var held = false;
      el.addEventListener('pointerdown', function (e) { held = true; el.setPointerCapture(e.pointerId); el.classList.add('held'); if (d.hold) d.hold(true); });
      el.addEventListener('pointermove', function (e) {
        if (!held) return;
        var r = box.getBoundingClientRect(); if (e.clientX > r.right - 30) box.scrollLeft += 12; if (e.clientX < r.left + 30) box.scrollLeft -= 12;
        d.move(Math.max(0, Math.min(count, Math.round((e.clientX - cells.getBoundingClientRect().left) / cw()))));
      });
      ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { if (!held) return; held = false; el.classList.remove('held'); if (d.hold) d.hold(false); }); });
      el.addEventListener('keydown', function (e) { var n = { ArrowLeft: hd.pos - 1, ArrowRight: hd.pos + 1, Home: 0, End: count }[e.key]; if (n !== undefined) { e.preventDefault(); d.move(Math.max(0, Math.min(count, n))); } });
    });
    var api = { el: box, draw: function (list, at, follow) {
      count = list.length; K.clear(cells);
      list.forEach(function (c) { cells.appendChild(h('div', { 'class': 'cell' + (c.cls ? ' ' + c.cls : '') }, h('span', { 'class': 'cell-body' }, c.body), h('span', { 'class': 'cell-off' }, c.off))); });
      api.move(at, follow);
    }, move: function (at, follow) {
      at.forEach(function (p, i) {
        var hd = heads[i]; hd.pos = p; hd.el.classList.toggle('head-start', !p); hd.el.style.transform = 'translateX(calc(var(--cw) * ' + p + '))';
        if (hd.free) { hd.el.setAttribute('aria-valuenow', p); hd.el.setAttribute('aria-valuemax', count); hd.el.setAttribute('aria-valuetext', 'offset ' + p + ' of ' + count); }
      });
      if (follow !== undefined && follow !== null) { var x = follow * cw(); if (x < box.scrollLeft + 40 || x > box.scrollLeft + box.clientWidth - 60) box.scrollLeft = x - box.clientWidth / 2; }
    } };
    return api;
  };

  K.reel = function () {
    var hub = s('g', { 'class': 'reel-hub' });
    [0, 120, 240].forEach(function (a) { hub.appendChild(s('path', { d: 'M53 45 47 15a47 47 0 0 1 26 0L67 45Z', transform: 'rotate(' + a + ' 60 60)' })); });
    hub.appendChild(s('circle', { cx: 60, cy: 60, r: 15 })); hub.appendChild(s('circle', { cx: 60, cy: 60, r: 5, 'class': 'reel-pin' }));
    return s('svg', { viewBox: '0 0 120 120', 'class': 'reel', 'aria-hidden': 'true' }, s('circle', { cx: 60, cy: 60, r: 57, 'class': 'reel-flange' }), s('circle', { cx: 60, cy: 60, r: 48, 'class': 'reel-pack' }), hub);
  };

  /* chassis for a machine: name plate, what to try, body, read-out, reset */
  K.rigs = {};
  K.rig = function (id, def) { K.rigs[id] = def; };
  K.mount = function (host) {
    var def = K.rigs[host.getAttribute('data-rig')]; if (!def || host.firstChild) return;
    var body = h('div', { 'class': 'rig-body' }), tell = h('p', { 'class': 'rig-tell', 'aria-live': 'polite' }), loops = [];
    host.classList.add('rig', 'rig-' + def.shell); host.setAttribute('role', 'group'); host.setAttribute('aria-label', def.name);
    var ctx = { host: host, body: body, tell: function (t) { if (tell.innerHTML !== t) tell.innerHTML = t; }, loop: function (ms, f) { var l = K.loop(host, ms, f); loops.push(l); return l; } };
    function build() { loops.forEach(function (l) { l.end(); }); loops = []; K.clear(body); tell.innerHTML = ''; def.build(ctx); }
    host.appendChild(h('div', { 'class': 'rig-plate' }, h('h3', {}, def.name), h('button', { type: 'button', 'class': 'rig-reset', 'aria-label': 'Reset ' + def.name, onclick: build }, 'Reset')));
    host.appendChild(h('p', { 'class': 'rig-try', html: def.tryit }));
    host.appendChild(body); host.appendChild(tell);
    if (def.notice) host.appendChild(h('p', { 'class': 'rig-notice', html: '<strong>What to notice.</strong> ' + def.notice }));
    build();
  };
})();
