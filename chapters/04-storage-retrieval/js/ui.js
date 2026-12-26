/* Core Log: page behaviour shared by every layer */
(function () {
  'use strict';
  var CL = window.CL = { benches: {}, E: window.CoreEngines, Q: window.CoreQuestions };
  var KEY = 'ddia.04.state', SHARED = 'ddia.progress.04';
  CL.still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- tiny DOM helpers ---------- */
  function add(el, kids) { (Array.isArray(kids) ? kids : [kids]).forEach(function (k) { if (k === null || k === undefined || k === false) return; if (Array.isArray(k)) add(el, k); else el.appendChild(k.nodeType ? k : document.createTextNode(k)); }); return el; }
  function h(tag, at, kids) {
    var el = document.createElement(tag);
    Object.keys(at || {}).forEach(function (k) {
      var v = at[k]; if (v === null || v === undefined || v === false) return;
      if (k === 'on') Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); });
      else if (k === 'html') el.innerHTML = v; else if (k === 'style') el.style.cssText = v; else el.setAttribute(k, v === true ? '' : v);
    });
    return kids === undefined ? el : add(el, kids);
  }
  CL.h = h; CL.$ = function (s, r) { return (r || document).querySelector(s); }; CL.$$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  CL.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  CL.num = function (n, d) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: d === undefined ? 0 : d, minimumFractionDigits: d || 0 }); };
  CL.short = function (n) { return n >= 1e12 ? CL.num(n / 1e12, n < 1e13 && n % 1e12 ? 1 : 0) + ' trillion' : n >= 1e9 ? CL.num(n / 1e9, n < 1e10 && n % 1e9 ? 1 : 0) + ' billion' : n >= 1e6 ? CL.num(n / 1e6, n < 1e7 && n % 1e6 ? 1 : 0) + ' million' : CL.num(n); };
  CL.size = function (b) { var u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'], i = 0; while (b >= 1000 && i < 5) { b /= 1000; i++; } return CL.num(b, b < 10 && i ? 1 : 0) + ' ' + u[i]; };
  CL.pal = { cinnabar: '#d2452f', sulfur: '#f2c230', malachite: '#1f9470', azurite: '#3d6fd1', amethyst: '#9063c0', rose: '#f09aa0', turquoise: '#45bdb6', chalk: '#f3f7f2', night: '#17182b' };
  CL.six = ['#f2c230', '#d2452f', '#45bdb6', '#9063c0', '#f09aa0', '#3d6fd1'];
  CL.inkOn = function (hex) { var n = parseInt(hex.slice(1), 16), f = function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; var L = .2126 * f(n >> 16) + .7152 * f((n >> 8) & 255) + .0722 * f(n & 255); return L > .2 ? '#17182b' : '#ffffff'; };

  /* a rectangle cut by hand: corners wander by a pixel or two */
  CL.cut = function (x, y, w, hh, seed, j) {
    var r = CL.E.rng((seed || 1) * 97 + 13); j = j === undefined ? 2.4 : j;
    function o() { return (r() - .5) * 2 * j; }
    return 'M' + [[x + o(), y + o()], [x + w * (.35 + r() * .3), y + o() * .7], [x + w + o(), y + o()], [x + w + o(), y + hh + o()], [x + w * (.35 + r() * .3), y + hh + o() * .7], [x + o(), y + hh + o()]].map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
  };
  /* a wavy bed: polygon between two wandering lines */
  CL.wave = function (w, base, amp, seed, steps) {
    var r = CL.E.rng(seed), a = r() * 6, b = r() * 6, pts = []; steps = steps || 28;
    for (var i = 0; i <= steps; i++) { var t = i / steps; pts.push([t * w, base + Math.sin(t * 5.2 + a) * amp * .6 + Math.sin(t * 13 + b) * amp * .28 + (r() - .5) * amp * .3]); }
    return pts;
  };
  CL.poly = function (pts) { return pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };

  /* ---------- state ---------- */
  var fresh = { pace: '', done: {}, open: {}, queue: [], seen: {}, streak: 0, last: '' }, S = JSON.parse(JSON.stringify(fresh));
  try { var raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) { /* storage is optional */ }
  CL.state = S;
  var layers = CL.layers = CL.$$('.layer').map(function (el) {
    return { el: el, id: el.id, min: +el.dataset.min, core: el.hasAttribute('data-core'), name: el.dataset.name, title: CL.$('h2', el).textContent };
  });
  var depth = 0; layers.forEach(function (l) { l.at = depth; depth += l.min; });
  CL.total = depth; CL.coreTotal = layers.reduce(function (n, l) { return n + (l.core ? l.min : 0); }, 0);
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* optional */ }
    var set = S.pace === 'quick' ? layers.filter(function (l) { return l.core; }) : layers, cur = byId(S.last) || layers[0];
    try { localStorage.setItem(SHARED, JSON.stringify({ done: set.filter(function (l) { return S.done[l.id]; }).length, total: set.length, last: cur.title, updated: Date.now() })); } catch (e) { /* optional */ }
  }
  CL.save = save;
  function byId(id) { return layers.filter(function (l) { return l.id === id; })[0]; }

  /* ---------- layer colours, depth lines, edges ---------- */
  var PAT = [
    '<circle cx="6" cy="7" r="1.6"/><circle cx="17" cy="15" r="1.6"/><circle cx="26" cy="5" r="1.6"/><circle cx="9" cy="24" r="1.6"/><circle cx="25" cy="25" r="1.6"/>',
    '<path d="M0 8h32M0 24h32M8 8v16M24 24v8M24 0v8" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    '<path d="M2 8h12M18 16h12M4 26h11" fill="none" stroke="currentColor" stroke-width="2"/>',
    '<path d="M3 11l5-6 5 6M18 27l5-6 5 6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<path d="M0 32L32 0M-8 8L8 -8M24 40L40 24" fill="none" stroke="currentColor" stroke-width="1.8"/>'
  ];
  CL.pattern = function (id, i, color) { return '<pattern id="' + id + '" width="32" height="32" patternUnits="userSpaceOnUse"><g color="' + color + '" fill="' + color + '">' + PAT[i % PAT.length] + '</g></pattern>'; };
  layers.forEach(function (l, i) {
    var cs = getComputedStyle(l.el); l.bg = cs.getPropertyValue('--bg').trim(); l.ink = cs.getPropertyValue('--ink').trim(); l.pat = i;
    var prev = i ? layers[i - 1] : null, trim = l.el.dataset.trim ? l.el.dataset.trim.split(' ') : ['#d2452f', '#f2c230'];
    var W = 1600, H = 74, a = CL.wave(W, 14, 14, i * 7 + 3), b = CL.wave(W, 33, 12, i * 7 + 4), c = CL.wave(W, 54, 13, i * 7 + 5);
    function bed(p, col, extra, low) { var y = low || H - 5; return '<polygon points="' + CL.poly(p.concat([[W, y], [0, y]])) + '" fill="' + col + '"' + (extra || '') + '/>'; }
    var svg = '<svg class="edge" viewBox="0 0 1600 74" preserveAspectRatio="none" aria-hidden="true"><defs>' + CL.pattern('ep' + i, i, 'rgba(0,0,0,.28)') + '</defs>' + bed(a, trim[0]) + bed(a, 'url(#ep' + i + ')') + bed(b, trim[1]) + bed(c.map(function (p) { return [p[0], p[1] - 5]; }), 'rgba(0,0,0,.3)') + bed(c, l.bg, '', H + 2) + '</svg>';
    l.el.insertAdjacentHTML('afterbegin', svg);
    if (prev) prev.el.style.paddingBottom = '';
    CL.$('.depth', l.el).textContent = 'At the surface, ' + l.min + ' minutes thick. Depth is reading time: one metre is about one minute.';
    if (i) CL.$('.depth', l.el).textContent = l.at + ' metres down, ' + l.min + ' minutes thick';
  });

  (function () { /* the core box rests on its own ragged edge */
    var W = 1600, H = 74, bed = function (y, amp, seed, col) { return '<polygon points="' + CL.poly(CL.wave(W, y, amp, seed).concat([[W, H + 2], [0, H + 2]])) + '" fill="' + col + '"/>'; };
    CL.$('#box').insertAdjacentHTML('afterbegin', '<svg class="edge" viewBox="0 0 1600 74" preserveAspectRatio="none" aria-hidden="true">' + bed(16, 14, 171, '#3a2413') + bed(34, 12, 172, '#d9a066') + bed(50, 12, 173, 'rgba(0,0,0,.3)') + bed(55, 12, 173, '#7b4a24') + '</svg>');
  })();

  /* ---------- open, compact, go ---------- */
  CL.go = function (id, focus) {
    var l = byId(id); if (!l) return; if (l.el.classList.contains('thin')) { S.open[id] = 1; paint(); }
    l.el.scrollIntoView({ behavior: 'auto', block: 'start' });
    if (focus !== false) CL.$('h2', l.el).focus({ preventScroll: true });
    S.last = id; save(); track();
  };
  CL.markDone = function (id) { S.done[id] = 1; save(); paint(); };
  function setThin(id, thin) { if (thin) S.open[id] = 0; else S.open[id] = 1; save(); paint(); }
  function isThin(l) { if (S.open[l.id] === 1) return false; if (S.open[l.id] === 0) return true; return S.pace === 'quick' && !l.core; }
  function paint() {
    layers.forEach(function (l) {
      var t = isThin(l); l.el.classList.toggle('thin', t);
      [l.li, l.li2].forEach(function (li) { if (!li) return; li.classList.toggle('thin', t); li.classList.toggle('is-done', !!S.done[l.id]); });
      if (l.stat) l.stat.textContent = S.done[l.id] ? 'done' : l.min + ' min';
      if (l.vh) l.vh.textContent = S.done[l.id] ? ' (done)' : '';
      var o = CL.$('.open', l.el); if (o) o.textContent = 'Open this layer (' + l.min + ' min)';
      var f = CL.$('.finish', l.el); if (f) { f.textContent = S.done[l.id] ? 'Done. Mark as not done' : 'Mark this layer as done'; }
    });
    CL.$$('.bore').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pace === S.pace)); });
    var left = layers.filter(function (l) { return !S.done[l.id] && !(S.pace === 'quick' && !l.core); });
    var txt = left.length ? left.reduce(function (n, l) { return n + l.min; }, 0) + ' minutes left' : 'Bedrock reached';
    CL.$$('.time-left').forEach(function (e) { e.textContent = txt; });
    var c = CL.$('.carry'); if (c) { var l = byId(S.last); c.hidden = !l || l === layers[0]; if (l) c.textContent = 'Carry on: ' + l.name; }
  }
  CL.setPace = function (p, quiet) {
    S.pace = p; layers.forEach(function (l) { if (!S.done[l.id]) delete S.open[l.id]; }); save(); paint(); if (!quiet) track();
  };

  /* ---------- gauge ---------- */
  var gList = CL.$('.g-list'), rod = CL.$('.g-rod i'), bit = CL.$('.g-bit'), now = CL.$('.g-now'), sheetList = CL.$('.sheet ol'), sheet = CL.$('.sheet'), curr = null, bench0 = 0;
  layers.forEach(function (l, i) {
    var seg = '<span class="seg" style="--sbg:' + l.bg + '" aria-hidden="true"><svg><defs>' + CL.pattern('gp' + i, i, l.ink) + '</defs><rect width="100%" height="100%" fill="url(#gp' + i + ')" opacity=".34"/></svg><i class="tick"></i></span>';
    var b = h('button', { type: 'button', html: seg + '<span class="nm">' + l.name + '</span><span class="vh"></span>', 'aria-label': null, title: l.name, on: { click: function () { CL.go(l.id); } } });
    l.vh = CL.$('.vh', b); l.li = h('li', { style: '--m:' + l.min }, b); gList.insertBefore(l.li, CL.$('.g-rod'));
    var b2 = h('button', { type: 'button', html: '<i class="seg" style="--sbg:' + l.bg + '"></i><span>' + l.name + '</span>', on: { click: function () { sheet.close(); CL.go(l.id); } } });
    l.stat = h('small'); b2.appendChild(l.stat); l.li2 = h('li', null, b2); sheetList.appendChild(l.li2);
  });
  function track() {
    var y = innerHeight * .38, found = null, frac = 0;
    layers.forEach(function (l) { var r = l.el.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { found = l; frac = (y - r.top) / r.height; } });
    if (!found) { var f = layers[0].el.getBoundingClientRect(); found = f.top > y ? null : layers[layers.length - 1]; frac = found ? 1 : 0; }
    var box = gList.getBoundingClientRect(), pos = 0, row = innerWidth <= 640, end = layers[layers.length - 1].li, tall = row ? 0 : end.offsetTop + end.offsetHeight;
    rod.parentNode.style.height = row ? '' : tall + 'px';
    if (found) { var s = found.li.getBoundingClientRect(); pos = row ? (s.left - box.left + s.width * frac) / box.width : (found.li.offsetTop + s.height * frac) / tall; }
    rod.style.setProperty('--d', pos.toFixed(4)); bit.style.transform = 'translateY(' + Math.max(0, Math.min(pos * tall - 4, tall - 27)) + 'px)';
    if (found !== curr && !row && tall > gList.clientHeight + 2) gList.scrollTop = found ? found.li.offsetTop - gList.clientHeight / 2 + 20 : 0;
    fadeList();
    if (found !== curr) {
      if (curr) { curr.li.classList.remove('cur'); curr.li2.classList.remove('cur'); CL.$('button', curr.li).removeAttribute('aria-current'); }
      curr = found;
      if (curr) { curr.li.classList.add('cur'); curr.li2.classList.add('cur'); CL.$('button', curr.li).setAttribute('aria-current', 'location'); if (S.last !== curr.id) { S.last = curr.id; save(); } }
    }
    now.textContent = curr ? Math.round(curr.at + curr.min * frac) + ' m: ' + curr.name : 'Above ground';
  }
  var tick = 0; function onScroll() { if (!tick) tick = requestAnimationFrame(function () { tick = 0; track(); }); }
  /* fade the end of the gauge that has more layers out of view */
  function fadeList() { gList.classList.toggle('more-up', gList.scrollTop > 4); gList.classList.toggle('more-down', gList.scrollTop + gList.clientHeight < gList.scrollHeight - 4); }
  gList.addEventListener('scroll', fadeList, { passive: true });
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
  CL.$$('.g-menu, .g-open').forEach(function (b) { b.addEventListener('click', function () { if (!sheet.open) sheet.showModal(); }); });
  CL.$('.sheet a[href="#box"]').addEventListener('click', function () { sheet.close(); });
  CL.$('.sheet .x').addEventListener('click', function () { sheet.close(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });

  /* ---------- questions ---------- */
  function pickForm(cid) { var c = CL.Q[cid], n = S.seen[cid] || 0; S.seen[cid] = n + 1; return c.forms[n % c.forms.length]; }
  function ask(host, form, opt, cb) {
    var first = true, why = h('div', { class: 'why', 'aria-live': 'polite' }), settled = false;
    var order = form.a.map(function (_, i) { return i; }), r = CL.E.rng(CL.E.hash(form.q));
    order.sort(function () { return r() - .5; });
    var btns = order.map(function (i) {
      var a = form.a[i], b = h('button', { type: 'button', class: 'opt', html: '<i class="mk" aria-hidden="true"></i>' + a[0] });
      b.addEventListener('click', function () {
        if (settled || b.getAttribute('aria-disabled')) return;
        var ok = i === 0;
        b.classList.add(ok ? 'ok' : 'no'); b.setAttribute('aria-disabled', 'true');
        why.innerHTML = '<b>' + (ok ? 'Right.' : 'Not that one.') + '</b> ' + a[1] + (ok ? '' : ' Have another go.');
        if (ok) { settled = true; btns.forEach(function (x) { x.setAttribute('aria-disabled', 'true'); }); }
        if (first) { first = false; cb(ok, 'first'); }
        if (ok) cb(true, 'end');
      });
      return b;
    });
    var fs = h('fieldset', { class: 'q' }, [h('legend', { html: (opt.from ? '<span class="from">' + CL.esc(opt.from) + '</span>' : '') + form.q }), h('div', { class: 'opts' }, btns), why]);
    host.appendChild(fs); return fs;
  }
  CL.ask = ask;
  function buildCheck(l) {
    var host = CL.$('.check', l.el), cs = (l.el.dataset.q || '').split(' ').filter(Boolean); if (!host || !cs.length) return;
    function start() {
      host.innerHTML = '';
      host.appendChild(h('h3', null, 'Check the core'));
      var list = cs.slice(), sure = false;
      function step() {
        if (!list.length) return resurface();
        var cid = list.shift();
        ask(host, pickForm(cid), {}, function (ok, phase) {
          if (phase === 'first') { S.streak = ok ? S.streak + 1 : 0; if (!ok) enqueue(cid); save(); }
          if (phase === 'end') {
            if (list.length && S.streak >= 4 && !sure) {
              sure = true; CL.markDone(l.id);
              var more = h('p', { class: 'note' }, ['Four or more right in a row, so one question is enough here. ', h('button', { class: 'link', type: 'button', on: { click: function () { more.remove(); step(); } } }, 'Ask me the other one anyway')]);
              host.appendChild(more); resurface();
            } else step();
          }
        });
      }
      function resurface() {
        CL.markDone(l.id);
        var i = S.queue.findIndex(function (q) { return q.from !== l.id; }); if (i < 0) return;
        var item = S.queue.splice(i, 1)[0], src = byId(item.from); save();
        ask(host, pickForm(item.c), { from: 'Resurfacing from "' + src.name + '", which caught you out earlier' }, function (ok, phase) { if (phase === 'first' && !ok) { enqueue(item.c, item.from); save(); } if (phase === 'end') resurface(); });
      }
      function enqueue(cid, from) { if (!S.queue.some(function (q) { return q.c === cid; })) S.queue.push({ c: cid, from: from || l.id }); }
      step();
    }
    start(); l.restart = start;
  }
  function buildTest(l) {
    var act = CL.$('.lh-act', l.el), cs = (l.el.dataset.q || '').split(' ').filter(Boolean), box = h('div', { class: 'test', style: 'grid-column:1/-1' });
    if (cs.length) {
      act.appendChild(h('button', { type: 'button', class: 'btn quiet only-open testb', on: { click: function () {
        if (box.firstChild) { box.innerHTML = ''; return; }
        var right = 0, asked = 0;
        (function next(i) {
          if (i >= cs.length) {
            if (right === cs.length) { CL.markDone(l.id); box.appendChild(h('p', { class: 'why', style: 'margin-top:14px' }, 'You know this one. The layer is marked done and pressed flat; open it again any time.')); setTimeout(function () { box.innerHTML = ''; setThin(l.id, true); CL.$('h2', l.el).focus({ preventScroll: true }); l.el.scrollIntoView({ block: 'nearest' }); }, 2600); }
            else box.appendChild(h('p', { class: 'why', style: 'margin-top:14px' }, 'Worth a visit, then. The bench below goes straight at the part you missed.'));
            return;
          }
          var c = CL.Q[cs[i]]; ask(box, c.forms[c.forms.length - 1], {}, function (ok, ph) { if (ph === 'first') { asked++; if (ok) right++; } if (ph === 'end') next(i + 1); });
        })(0);
        CL.$('.opt', box).focus();
      } } }, 'I know this, test me'));
      act.parentNode.appendChild(box);
    }
    act.appendChild(h('button', { type: 'button', class: 'btn only-thin open', on: { click: function () { setThin(l.id, false); CL.$('h2', l.el).focus({ preventScroll: true }); } } }, 'Open'));
    act.appendChild(h('button', { type: 'button', class: 'link only-open', on: { click: function () { setThin(l.id, true); l.el.scrollIntoView({ block: 'nearest' }); } } }, 'Press this layer flat'));
    CL.$('.lh', l.el).appendChild(h('p', { class: 'gist', html: '<b>In short:</b> ' + CL.$('.take span', l.el).innerHTML }));
    var end = CL.$('.end', l.el);
    if (end) {
      var i = layers.indexOf(l), row = h('div', { class: 'row' });
      row.appendChild(h('button', { type: 'button', class: 'btn go', on: { click: function () { var n = i + 1; while (n < layers.length - 1 && isThin(layers[n])) n++; if (layers[n]) CL.go(layers[n].id); else CL.$('#box').scrollIntoView(); } } }, i < layers.length - 1 ? 'Drill on' : 'See the core box'));
      row.appendChild(h('button', { type: 'button', class: 'link finish', on: { click: function () { if (S.done[l.id]) { delete S.done[l.id]; save(); paint(); } else CL.markDone(l.id); } } }, 'Mark this layer as done'));
      end.appendChild(row);
    }
  }

  /* ---------- bench kit ---------- */
  CL.btn = function (label, fn, cls) { return h('button', { type: 'button', class: 'btn ' + (cls || ''), on: { click: fn } }, label); };
  CL.slider = function (label, min, max, step, val, fmt, fn) {
    var out = h('output', null, fmt(val)), inp = h('input', { type: 'range', min: min, max: max, step: step, value: val });
    inp.setAttribute('aria-label', label); inp.setAttribute('aria-valuetext', fmt(val));
    inp.addEventListener('input', function () { out.textContent = fmt(+inp.value); inp.setAttribute('aria-valuetext', fmt(+inp.value)); fn(+inp.value); });
    /* some browsers do not move a native slider when a pen drags it, so follow the pen here */
    function follow(e) {
      var r = inp.getBoundingClientRect(), f = (e.clientX - r.left - 14) / (r.width - 28), was = inp.value;
      inp.value = min + Math.max(0, Math.min(1, f)) * (max - min);
      if (inp.value !== was) inp.dispatchEvent(new Event('input', { bubbles: true }));
    }
    inp.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'pen') return; try { inp.setPointerCapture(e.pointerId); } catch (x) { /* optional */ } inp.pen = true; follow(e); });
    inp.addEventListener('pointermove', function (e) { if (inp.pen && e.pointerType === 'pen') follow(e); });
    ['pointerup', 'pointercancel'].forEach(function (t) { inp.addEventListener(t, function () { inp.pen = false; }); });
    var el = h('label', { class: 'f' }, [h('span', null, [label, out]), inp]);
    el.set = function (v) { inp.value = v; out.textContent = fmt(+inp.value); inp.setAttribute('aria-valuetext', fmt(+inp.value)); }; el.input = inp; return el;
  };
  var uid = 0;
  CL.pick = function (legend, items, val, fn) {
    var name = 'r' + (++uid), fs = h('fieldset', { class: 'seg-r' }, legend ? h('legend', null, legend) : []);
    items.forEach(function (it) { var i = h('input', { type: 'radio', name: name, value: it[0], on: { change: function () { fn(it[0]); } } }); if (it[0] === val) i.checked = true; fs.appendChild(h('label', null, [i, h('span', null, it[1])])); });
    fs.set = function (v) { CL.$$('input', fs).forEach(function (i) { i.checked = i.value === String(v); }); }; return fs;
  };
  CL.toggle = function (label, val, fn) { var i = h('input', { type: 'checkbox', on: { change: function () { fn(i.checked); } } }); i.checked = val; var el = h('label', { class: 'tog' }, [i, h('span', null, label)]); el.set = function (v) { i.checked = v; }; return el; };
  CL.nums = function (defs) { var dl = h('dl', { class: 'nums' }), m = {}; defs.forEach(function (d) { m[d[0]] = h('dd', null, '0'); dl.appendChild(h('div', null, [h('dt', null, d[1]), m[d[0]]])); }); dl.put = function (o) { Object.keys(o).forEach(function (k) { m[k].textContent = o[k]; }); }; return dl; };
  CL.say = function (html) { var p = h('p', { class: 'say', 'aria-live': 'polite', html: html || '' }); p.put = function (s) { p.innerHTML = s; }; return p; };
  /* redraws whenever its width changes; draws nothing while hidden */
  CL.draw = function (cls, fn, label) {
    var el = h('div', { class: 'draw ' + (cls || '') }), last = 0; if (label) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); }
    el.paint = function () { var w = Math.floor(el.clientWidth); if (w > 40) { last = w; fn(el, w); } };
    if (window.ResizeObserver) new ResizeObserver(function () { var w = Math.floor(el.clientWidth); if (w > 40 && Math.abs(w - last) > 1) el.paint(); }).observe(el); else addEventListener('resize', el.paint);
    requestAnimationFrame(el.paint); return el;
  };
  /* one bench: heading, what to try, reset, then whatever it builds */
  CL.bench = function (id, title, tryIt, build) {
    CL.benches[id] = function () {
      var host = document.getElementById('b-' + id); if (!host) return;
      function make() { host.innerHTML = ''; host.appendChild(h('div', { class: 'b-head' }, [h('h3', null, title), h('p', { html: '<b>Try:</b> ' + tryIt }), h('button', { type: 'button', class: 'link', on: { click: function () { if (host.stop) host.stop(); make(); CL.$('.link', host).focus({ preventScroll: true }); } } }, 'Reset')])); build(host, function (kids) { add(host, kids); }); }
      make();
    };
  };
  CL.visible = function (el, on, off) { if (!window.IntersectionObserver) { on(); return; } new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) on(); else off(); }); }, { rootMargin: '120px' }).observe(el); };
  CL.ease = function (ms, fn, done) { if (CL.still.matches || document.hidden) { fn(1); if (done) done(); return; } var t0 = performance.now(); (function f(t) { var k = Math.min(1, (t - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(f); else if (done) done(); })(t0); };

  /* ---------- start ---------- */
  CL.start = function () {
    Object.keys(CL.benches).forEach(function (k) { CL.benches[k](); }); if (CL.box) CL.box();
    layers.forEach(function (l) { buildTest(l); buildCheck(l); });
    CL.$$('.bore').forEach(function (b) {
      CL.$('.cyl', b).innerHTML = layers.map(function (l) { return '<i class="' + (b.dataset.pace === 'quick' && !l.core ? 'off' : '') + '" style="--m:' + l.min + ';--c:' + l.bg + '"></i>'; }).join('');
      CL.$('.t', b).textContent = b.dataset.pace === 'quick' ? layers.filter(function (l) { return l.core; }).length + ' layers, about ' + CL.coreTotal + ' minutes.' : layers.length + ' layers, about ' + CL.total + ' minutes.';
      b.addEventListener('click', function () { CL.setPace(b.dataset.pace); var left = layers.filter(function (l) { return !S.done[l.id] && !isThin(l); })[0]; CL.go((left || layers[0]).id); });
    });
    CL.$$('[data-setpace]').forEach(function (b) { b.addEventListener('click', function () { CL.setPace(b.dataset.setpace); sheet.close(); if (curr) CL.go(curr.id, false); }); });
    CL.$('.carry').addEventListener('click', function () { CL.go(S.last); });
    CL.$$('.wipe').forEach(function (b) { b.addEventListener('click', function () {
      if (b.dataset.sure) { try { localStorage.removeItem(KEY); localStorage.removeItem(SHARED); } catch (e) { /* optional */ } Object.keys(S).forEach(function (k) { delete S[k]; }); Object.assign(S, JSON.parse(JSON.stringify(fresh))); layers.forEach(function (l) { if (l.restart) l.restart(); }); if (CL.benches.orders) CL.benches.orders(); save(); paint(); b.textContent = 'Progress cleared'; delete b.dataset.sure; }
      else { b.dataset.sure = '1'; b.textContent = 'Press again to clear your progress'; setTimeout(function () { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Clear my progress'; } }, 5000); }
    }); });
    /* a word joiner (code 8288) keeps "B-tree" on one line and does not disturb searching in the page */
    CL.$$('.read p, .read li, .vein p, .tbl td, .take, .walk li, .lede').forEach(function (p) {
      var w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) n.data = n.data.replace(/(^|[^A-Za-z])([BR]-)(?=tree)/g, function (m) { return m + String.fromCharCode(8288); });
    });
    var openAt = S.last; paint(); track(); S.last = openAt || S.last; save(); paint();
    if (location.hash && byId(location.hash.slice(1))) requestAnimationFrame(function () { CL.go(location.hash.slice(1)); });
  };
})();
