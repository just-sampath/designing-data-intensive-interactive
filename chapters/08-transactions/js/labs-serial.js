/* Interactives for Nos. 11 to 13: one thread, replayed procedures, waiting in
   line under 2PL, lock widths, and locking against checking. */
(function () {
  'use strict';
  var U = UI, h = UI.h, top = labTop;
  function big(n) { return n >= 1000 ? (Math.round(n / 100) / 10).toLocaleString('en') + 'k' : n >= 100 ? String(Math.round(n / 10) * 10) : String(Math.round(n)); }

  /* ---------- No. 11: how fast is one thread? ---------- */
  var CPU = 0.01, DISK = 0.15;                              // milliseconds per statement, per disk fetch
  function threadModel(p) {
    var work = p.n * CPU, disk = p.n * (1 - p.mem) * DISK, chat = p.style === 'chat' ? p.n * p.rtt : 0, one = work + disk + chat;
    /* A cross-shard transaction runs in step on all shards and adds two round trips. */
    var cross = p.shards > 1 ? p.cross : 0, share = (1 - cross) * one / p.shards + cross * (one + 2 * p.rtt);
    return { work: work, disk: disk, chat: chat, one: one, cross: cross, tps: 1000 / share, busy: work / one };
  }
  Labs.threadModel = threadModel;
  Labs.single = function (root) {
    var DEF = { style: 'chat', n: 5, rtt: 0.5, mem: 1, shards: 1, cross: 0 }, p, plot = h('div', { class: 'plot' }), out = U.live('outcome'), redraw;
    function draw(w) {
      var m = threadModel(p), H = 96, span = Math.max(1, Math.min(6, m.one * 4)), sc = (w - 20) / span, g = [], t = 0, k = 0;
      while (t < span && k < 400) {
        for (var i = 0; i < p.n && t < span; i++) {
          g.push(U.svg('rect', { x: 10 + t * sc, y: 26, width: Math.max(1.200, CPU * sc), height: 38, class: k % 2 ? 'b-work2' : 'b-work' })); t += CPU;
          var d = (1 - p.mem) * DISK; if (d && t < span) { g.push(U.svg('rect', { x: 10 + t * sc, y: 34, width: Math.min(d, span - t) * sc, height: 22, class: 'b-disk' })); t += d; }
          if (p.style === 'chat' && t < span) { g.push(U.svg('rect', { x: 10 + t * sc, y: 34, width: Math.min(p.rtt, span - t) * sc, height: 22, class: 'b-chat' })); t += p.rtt; }
        }
        k++;
      }
      U.fill(plot, U.svg('svg', { width: w, height: H, role: 'img', 'aria-label': 'The first milliseconds of the thread: ' + Math.round(m.busy * 100) + ' percent of the time it is working' },
        U.svg('text', { x: 10, y: 16 }, 'One thread, first ' + span.toFixed(1) + ' ms'), U.svg('rect', { x: 10, y: 26, width: w - 20, height: 38, class: 'b-lane' }), g,
        U.svg('text', { x: 10, y: 84 }, '0'), U.svg('text', { x: w - 10, y: 84, 'text-anchor': 'end' }, span.toFixed(1) + ' ms')));
      var tips = m.chat > m.work * 3 ? 'The thread spends ' + Math.round(m.chat / m.one * 100) + '% of its time waiting for your app to say the next thing. Try sending it all at once.'
        : m.disk > m.work * 2 ? 'Every trip to disk stops the queue. Serial databases want the active data in memory.'
        : m.cross > 0.001 ? 'Cross-shard work halts all ' + p.shards + ' shards together. With only those, ' + big(1000 / (m.one + 2 * p.rtt)) + ' a second would be the limit, however many shards you add.'
        : p.shards > 1 ? 'Each shard has its own thread and they never talk. Double the shards, double the throughput.' : 'The thread is busy almost all the time. Now one core is the limit. Shards are the way past it.';
      U.fill(out, h('p', { class: 'bignum' }, big(m.tps), h('span', {}, ' transactions a second')), h('p', {}, tips));
    }
    function build() {
      p = Object.assign({}, DEF);
      var set = function (k) { return function (v) { p[k] = v; redraw(); }; };
      U.fill(root, top('One thread, no races', 'Start with the way your ORM works. Then get this number as high as you can.'),
        U.choice('How a transaction is sent', [{ v: 'chat', t: 'Statement by statement' }, { v: 'proc', t: 'All at once, as a stored procedure' }], p.style, set('style')),
        h('div', { class: 'sliders' },
          U.slider('Statements in a transaction', 1, 20, 1, p.n, String, set('n')),
          U.slider('Network round trip', 0.1, 5, 0.1, p.rtt, function (v) { return v.toFixed(1) + ' ms'; }, set('rtt')),
          U.slider('Data found in memory', 50, 100, 1, 100, function (v) { return v + '%'; }, function (v) { p.mem = v / 100; redraw(); }),
          U.slider('Shards, one thread each', 1, 16, 1, p.shards, String, set('shards')),
          U.slider('Transactions that cross shards', 0, 50, 1, 0, function (v) { return v + '%'; }, function (v) { p.cross = v / 100; redraw(); })),
        plot, h('p', { class: 'key' }, h('span', { class: 'k k-work' }, 'working'), h('span', { class: 'k k-chat' }, 'waiting for the app'), h('span', { class: 'k k-disk' }, 'waiting for the disk')), out,
        h('p', { class: 'fine' }, 'Assumes 0.01 ms of work per statement, 0.15 ms per disk fetch, and that a cross-shard transaction holds up every shard. Real systems differ, the shape does not.'),
        h('div', { class: 'tools' }, U.button('Reset', build, 'small plain')));
      redraw = U.onWidth(plot, draw); redraw();
    }
    build();
  };

  /* ---------- No. 11: does every replica get the same answer? ---------- */
  Labs.replay = function (root) {
    var LINES = [
      { id: 'sum', t: 'total = total + 40', ok: true, f: function () { return '140'; }, why: 'Same start, same arithmetic, same end.' },
      { id: 'now', t: 'paid_at = now()', ok: false, f: function (i, r) { return '12:00:0' + (i + 1) + '.' + (100 + Math.floor(r() * 899)); }, why: 'Each replica reads its own clock, a moment apart.' },
      { id: 'rnd', t: 'ticket = random()', ok: false, f: function (i, r) { return String(1000 + Math.floor(r() * 8999)); }, why: 'Three replicas, three different tickets.' },
      { id: 'arg', t: 'paid_at = :time_chosen_once', ok: true, f: function () { return '12:00:01.204'; }, why: 'The time was picked once and passed in, so everyone stores the same.' }
    ];
    var pick = 'sum', out = h('div', { class: 'merge' }), say = U.live('outcome');
    function draw() {
      var l = LINES.filter(function (x) { return x.id === pick; })[0], r = U.rng(Date.now() % 100000);
      U.fill(out, [0, 1, 2].map(function (i) { return h('div', { class: 'mnode' }, h('h4', {}, 'Replica ' + (i + 1)), h('p', { class: 'mval' }, l.f(i, r))); }));
      say.className = 'outcome verdict is-' + (l.ok ? 'clean' : 'crime'); U.fill(say, U.mark(l.ok ? 'clean' : 'crime'), h('div', {}, h('p', {}, l.why)));
    }
    var lines = U.choice('The procedure contains', LINES.map(function (l) { return { v: l.id, t: l.t }; }), pick, function (v) { pick = v; draw(); }, 'mono');
    U.fill(root, top('Run it on three replicas'), lines, out, say, h('div', { class: 'tools' }, U.button('Reset', function () { pick = 'sum'; lines.set(pick); draw(); }, 'small plain')));
    draw();
  };

  /* ---------- No. 12: one report, many small writes ---------- */
  function queueRun(mode, secs, rate) {
    var r = U.rng(11), rows = {}, pts = [], t = 0, R0 = 3, lastEnd = 0, before = 0;
    while (t < 20) {
      t += -Math.log(1 - r()) / rate; if (t >= 20) break;
      var row = Math.floor(r() * 60), dur = 0.012 + r() * 0.02, s = Math.max(t, rows[row] || 0);
      if (mode === '2PL' && t >= R0) {
        /* The report queues first, waits for earlier writers, then blocks later ones. */
        if (!lastEnd) lastEnd = Math.max(R0, before) + secs;
        if (s < lastEnd) s = Math.max(lastEnd, rows[row] || 0);
      }
      rows[row] = s + dur; if (t < R0) before = Math.max(before, s + dur);
      pts.push([t, (s + dur - t) * 1000]);
    }
    var l = pts.map(function (p) { return p[1]; }).sort(function (a, b) { return a - b; });
    function q(f) { return l[Math.min(l.length - 1, Math.floor(l.length * f))]; }
    return { pts: pts, p50: q(.5), p95: q(.95), p99: q(.99), report: [R0, mode === '2PL' && lastEnd ? lastEnd : R0 + secs] };
  }
  Labs.queueRun = queueRun;
  Labs.queue = function (root) {
    var mode = '2PL', secs = 4, plot = h('div', { class: 'plot' }), out = U.live('outcome'), redraw;
    function ms(v) { return v >= 1000 ? (v / 1000).toFixed(1) + ' s' : Math.round(v) + ' ms'; }
    function draw(w) {
      var m = queueRun(mode, secs, 14), H = 230, L = 62, x = function (t) { return L + t / 20 * (w - L - 10); }, y = function (v) { return 200 - (Math.log(Math.max(10, v)) / Math.LN10 - 1) / 3.100 * 180; };
      U.fill(plot, U.svg('svg', { width: w, height: H, role: 'img', 'aria-label': 'Response time of each small write over 20 seconds' },
        U.svg('rect', { x: x(m.report[0]), y: 14, width: x(m.report[1]) - x(m.report[0]), height: 188, class: 'p-rush' }), U.svg('text', { x: x(m.report[0]) + 5, y: 28 }, 'report runs'),
        [10, 100, 1000, 10000].map(function (v) { return [U.svg('line', { x1: L, x2: w - 10, y1: y(v), y2: y(v), class: 'p-grid' }), U.svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, v >= 1000 ? v / 1000 + ' s' : v + ' ms')]; }),
        m.pts.map(function (p) { return U.svg('circle', { cx: x(p[0]), cy: y(p[1]), r: 3.200, class: p[1] > 200 ? 'p-slow' : 'p-ok' }); }),
        [0, 10, 20].map(function (t) { return U.svg('text', { x: x(t), y: H - 6, 'text-anchor': t === 0 ? 'start' : t === 20 ? 'end' : 'middle' }, t + ' s'); })));
      U.fill(out, h('div', { class: 'three' }, [['Typical write', m.p50], ['Slowest 5%', m.p95], ['Slowest 1%', m.p99]].map(function (q) { return h('p', {}, h('b', {}, ms(q[1])), q[0]); })),
        h('p', {}, mode === '2PL' ? 'The typical write may look fine. Everyone who arrives during the report pays for it.' : 'The report reads its snapshot and the writers never notice.'),
        h('p', { class: 'small' }, 'A simplified model: each write touches one of 60 rows, and the report holds off every write until it is done. Real lock queues are messier, but the shape is the same.'));
    }
    function build() {
      mode = '2PL'; secs = 4;
      U.fill(root, top('A report walks in', 'Each dot is one small write. Higher is slower, and each line up is ten times slower.'),
        U.choice('The database uses', [{ v: '2PL', t: 'Two-phase locking' }, { v: 'SI', t: 'Snapshots' }], mode, function (v) { mode = v; redraw(); }),
        U.slider('The report reads the whole table for', 1, 12, 0.5, secs, function (v) { return v + ' s'; }, function (v) { secs = v; redraw(); }), plot, out, h('div', { class: 'tools' }, U.button('Reset', build, 'small plain')));
      redraw = U.onWidth(plot, draw); redraw();
    }
    build();
  };

  /* ---------- No. 12: locking places in a sorted index ----------
     One transaction is adding up every demand from LO to HI dollars. */
  var LO = 500, HI = 900, TOP = 1600;
  /* What a search locks, as an open or closed stretch of amounts. Under an
     index lock every entry the search passes is locked together with the gap
     before it, and so is the first entry past the end. */
  function reach(lock, notes) {
    if (lock === 'table') return { from: -Infinity, to: Infinity };
    if (lock === 'pred') return { from: LO, to: HI, closed: true };
    var below = notes.filter(function (v) { return v < LO; }), above = notes.filter(function (v) { return v > HI; });
    return { from: below.length ? Math.max.apply(0, below) : -Infinity, to: above.length ? Math.min.apply(0, above) : Infinity };
  }
  function inside(r, v) { return (r.closed ? v >= r.from : v > r.from) && v <= r.to; }
  /* values: the amounts a write touches, old and new. */
  function gapTry(lock, notes, values) {
    if (values.some(function (v) { return v >= LO && v <= HI; })) return 'crime';
    var r = reach(lock, notes);
    return values.some(function (v) { return inside(r, v); }) ? 'wait' : 'clean';
  }
  Labs.gapTry = gapTry; Labs.gapReach = reach;
  Labs.width = function (root) {
    var START = [140, 400, 640, 1000, 1300], lock, notes, tries, pick, seen, lastFrom, plot = h('div', { class: 'dialplot' }), out = U.live('outcome'), goals = h('ul', { class: 'goals' }), redraw, L = 22;
    var amount = h('input', { type: 'number', min: '20', max: '1580', step: '20', value: '600', 'aria-label': 'Amount in dollars' }), which = h('select', { 'aria-label': 'What to write' }), lockPick;
    function money(v) { return '$' + v.toLocaleString('en'); }
    function words() { which.value = pick === null ? '' : String(pick); }
    function draw(w) {
      var x = function (v) { return L + Math.max(0, Math.min(TOP, v)) / TOP * (w - L * 2); }, r = reach(lock, notes), x0 = r.from === -Infinity ? 0 : x(r.from), x1 = r.to === Infinity ? w : x(r.to), row = 0, last = -99;
      var tall = notes.some(function (v, i) { return i && x(v) - x(notes[i - 1]) < 50; }) ? 208 : 184;
      U.fill(plot, U.svg('svg', { width: w, height: tall, role: 'img', 'aria-label': 'Index of demands sorted by amount: ' + notes.map(money).join(', ') + '. Locked: ' + where() },
        U.svg('rect', { x: x0, y: 26, width: x1 - x0, height: 118, class: 'lockbox' }),
        U.svg('rect', { x: x(LO), y: 26, width: x(HI) - x(LO), height: 118, class: 'needbox' }),
        U.svg('text', { x: (x(LO) + x(HI)) / 2, y: 17, 'text-anchor': 'middle' }, 'the search, ' + money(LO) + ' to ' + money(HI)),
        U.svg('line', { x1: 0, x2: w, y1: 144, y2: 144, class: 'shelfline' }),
        notes.map(function (v) {
          var cx = x(v); row = cx - last < 50 ? 1 - row : 0; last = cx;
          return U.svg('g', { class: 'entry' + (pick === v ? ' is-sel' : ''), 'data-v': String(v) }, U.svg('rect', { x: cx - 22, y: 130, width: 44, height: 84, class: 'grab' }), U.svg('path', { d: 'M' + (cx - 8) + ' 134h16v20h-16z', class: 'notecard' }), row ? U.svg('line', { x1: cx, x2: cx, y1: 154, y2: 186, class: 'p-grid' }) : null, U.svg('text', { x: cx, y: row ? 200 : 174, 'text-anchor': 'middle' }, money(v)));
        }),
        tries.map(function (t, i) {
          var cx = x(t.to), cy = 48 + (i % 3) * 32;
          return U.svg('g', {}, t.from !== undefined ? U.svg('path', { d: 'M' + x(t.from) + ' 132L' + cx + ' ' + cy, class: 'moved' }) : null, U.svg('circle', { cx: cx, cy: cy, r: 12, class: 'ins ins-' + t.k }),
            U.svg('path', { transform: 'translate(' + (cx - 7.500) + ' ' + (cy - 7.500) + ') scale(.75)', class: 'insmk', d: { crime: 'M4 4L16 16M16 4L4 16', wait: 'M7 4V16M13 4V16', clean: 'M3 11L8 16L17 4' }[t.k] }));
        })));
    }
    function where() {
      var r = reach(lock, notes);
      return lock === 'table' ? 'every note, and every place a note could go' : lock === 'pred' ? money(LO) + ' to ' + money(HI) + ', nothing else' : (r.from === -Infinity ? 'everything' : 'everything above the ' + money(r.from) + ' note') + (r.to === Infinity ? ', with no upper end' : ', up to and including the ' + money(r.to) + ' note');
    }
    function tell() {
      var t = tries[tries.length - 1], what = !t ? '' : t.from !== undefined ? 'Changing the ' + money(t.from) + ' note to ' + money(t.to) : 'A new ' + money(t.to) + ' note';
      var why = !t ? 'Tap the line above a gap to slip in a note there. Tap a note in the index to change its amount instead.'
        : t.k === 'clean' ? 'goes straight in. It has nothing to do with the search, and the lock leaves it alone.'
        : t.k === 'wait' ? 'has to wait, for nothing. It would not touch the total. The lock simply reaches further than the search does.'
        : t.from !== undefined && t.from >= LO && t.from <= HI ? (t.to >= LO && t.to <= HI ? 'has to wait, rightly. The total would change.' : 'has to wait, rightly. The new amount is outside the search, but the old one was counted.') : 'has to wait, rightly. It would change the total that somebody is adding up.';
      U.fill(out, h('p', {}, h('b', {}, 'Locked: ' + where() + '. ')), h('p', {}, t ? what + ' ' + why : why));
      U.fill(goals, [['wait', 'Make a harmless note wait'], ['tight', 'File a note beforehand so that the lock gets smaller'], ['left', 'Get stopped while moving a note out of the range']].map(function (g) { return h('li', { class: seen[g[0]] ? 'is-met' : '' }, seen[g[0]] ? U.mark('clean') : h('span', { class: 'mark box' }), h('span', {}, g[1])); }));
    }
    function options() { U.fill(which, h('option', { value: '' }, 'A new note at'), notes.map(function (v) { return h('option', { value: String(v) }, 'Change the ' + money(v) + ' note to'); })); words(); }
    function snap(v) { return Math.max(20, Math.min(TOP - 20, Math.round((+v || 600) / 20) * 20)); }
    function attempt(v) {
      v = snap(v); amount.value = v;
      if (pick === v) return;
      var t = { to: v, k: gapTry(lock, notes, pick === null ? [v] : [pick, v]) }; if (pick !== null) t.from = pick;
      if (t.k === 'wait') seen.wait = 1;
      if (t.from >= LO && t.from <= HI && (t.to < LO || t.to > HI)) seen.left = 1;
      tries.push(t); if (tries.length > 9) tries.shift();
      pick = null; words(); redraw(); tell();
    }
    function file() {
      var v = snap(amount.value), a = reach('idx', notes); amount.value = v;
      if (notes.indexOf(v) >= 0 || notes.length >= 12) return;
      notes = notes.concat(v).sort(function (p, q) { return p - q; });
      var b = reach('idx', notes); if (lock === 'idx' && (b.from > a.from || b.to < a.to)) seen.tight = 1;
      tries = []; pick = null; options(); redraw(); tell();
    }
    plot.addEventListener('click', function (e) {
      var g = e.target.closest && e.target.closest('[data-v]');
      if (g) { var v = +g.getAttribute('data-v'); pick = pick === v ? null : v; words(); redraw(); return; }
      var r = plot.getBoundingClientRect(), w = plot.clientWidth; attempt((e.clientX - r.left - L) / (w - L * 2) * TOP);
    });
    which.addEventListener('change', function () { pick = which.value === '' ? null : +which.value; redraw(); });
    function build() {
      lock = 'idx'; notes = START.slice(); tries = []; pick = null; seen = {};
      lockPick = U.choice('What the search locks', [{ v: 'idx', t: 'Places in the index' }, { v: 'pred', t: 'Exactly its own condition' }, { v: 'table', t: 'The whole table (no index)' }], lock, function (v) { lock = v; tries = tries.map(function (t) { t.k = gapTry(lock, notes, t.from === undefined ? [t.to] : [t.from, t.to]); return t; }); redraw(); tell(); });
      U.fill(root, h('div', { class: 'lab-top' }, h('h3', {}, 'Slip a note into the book'), goals), lockPick, plot,
        h('p', { class: 'key' }, h('span', { class: 'k k-held' }, 'locked'), h('span', { class: 'k k-need' }, 'what has to be locked'), h('span', {}, 'Cross: rightly stopped. Two bars: waits for nothing. Tick: goes in.')), out,
        h('div', { class: 'tools' }, h('span', { class: 'inline' }, which, amount, U.button('Try it', function () { attempt(amount.value); }, 'small')), U.button('File it before the search starts', file, 'small plain'), U.button('Reset', build, 'small plain')));
      options(); redraw = U.onWidth(plot, draw); redraw(); tell();
    }
    build();
  };

  /* ---------- No. 13: wait up front, or check at the end ----------
     A closed system: every worker runs one transaction after another. A
     transaction reads two rows, then writes one of them, and needs CPU for
     every tick it is not waiting. Eight cores serve all runnable workers. */
  function duel(kind, hot, workers, len, grain, readers) {
    var r = U.rng(97), T = 2600, CORES = 8, w = [], lock = {}, wrote = {}, done = 0, wasted = 0, used = 0, k, t;
    function begin(x) { x.ro = r() < readers; x.a = Math.floor(r() * hot); do { x.b = Math.floor(r() * hot); } while (hot > 1 && x.b === x.a); x.p = 0; x.held = {}; x.wantX = -1; x.rest = 0; x.start = t; }
    function unit(q) { return Math.floor(q / grain); }
    /* Fair queue: a new reader also waits behind a writer who is already waiting. */
    function blockers(i, q, mode) {
      var h2 = lock[q] || {}, o = [];
      for (var j in h2) if (+j !== i && (mode === 'X' || h2[j] === 'X')) o.push(+j);
      if (mode === 'S') for (var z = 0; z < workers; z++) if (z !== i && w[z].wantX === q) o.push(z);
      return o;
    }
    function free(i) { Object.keys(w[i].held).forEach(function (q) { delete lock[q][i]; }); w[i].held = {}; }
    function loops(i) { var seen = {}, st = w[i].on.slice(); while (st.length) { var j = st.pop(); if (j === i) return true; if (seen[j]) continue; seen[j] = 1; if (w[j].on) st = st.concat(w[j].on); } return false; }
    t = 0; for (k = 0; k < workers; k++) { w.push({}); begin(w[k]); }
    var mid = Math.floor(len / 3), late = Math.floor(len * 2 / 3), from = 0;
    for (t = 0; t < T; t++) {
      var left = CORES;
      for (k = 0; k < workers && left > 0; k++) {
        var i = (from + k) % workers, x = w[i];
        if (x.rest > t) continue;
        if (kind === '2PL') {
          var need = x.p === 0 ? [x.a, 'S'] : x.p === mid ? [x.b, 'S'] : x.p === late && !x.ro ? [x.b, 'X'] : null;
          if (need && x.held[need[0]] !== need[1]) {
            var bl = blockers(i, need[0], need[1]);
            if (bl.length) {
              x.on = bl; if (need[1] === 'X') x.wantX = need[0];
              if (loops(i)) { free(i); wasted += x.p; x.on = null; x.wantX = -1; x.p = 0; x.rest = t + 1 + Math.floor(r() * len); }
              continue;
            }
            x.on = null; x.wantX = -1; (lock[need[0]] = lock[need[0]] || {})[i] = need[1]; x.held[need[0]] = need[1];
          }
        }
        left--; used++; x.p++;
        if (x.p >= len) {
          if (kind === 'SSI' && !x.ro) {
            if ((wrote[unit(x.a)] || -1) >= x.start || (wrote[unit(x.b)] || -1) >= x.start) { wasted += len; x.p = 0; x.rest = t + 1 + Math.floor(r() * len / 2); x.start = x.rest; continue; }
            wrote[unit(x.b)] = t;
          } else if (kind === '2PL') free(i);
          done++; begin(x); x.start = t + 1;
        }
      }
      from = (from + 1) % workers;
    }
    return { tput: done / T * 1000, wasted: used ? wasted / used : 0, idle: 1 - used / (T * CORES) };
  }
  Labs.duel = duel;
  Labs.contention = function (root) {
    var HOT = [4, 8, 16, 32, 64, 128, 256, 512], DEF = { workers: 8, len: 12, grain: 1, readers: .8 }, p, plot = h('div', { class: 'plot' }), out = U.live('outcome'), redraw, at = 0, data;
    function compute() { data = HOT.map(function (n) { return { hot: n, a: duel('2PL', n, p.workers, p.len, 1, p.readers), b: duel('SSI', n, p.workers, p.len, p.grain, p.readers) }; }); }
    function draw(w) {
      if (!data) compute();
      var H = 250, L = 46, R = 14, max = Math.max.apply(0, data.map(function (d) { return Math.max(d.a.tput, d.b.tput); })) * 1.100;
      var x = function (i) { return L + i / (HOT.length - 1) * (w - L - R); }, y = function (v) { return 206 - v / max * 186; };
      function path(k) { return data.map(function (d, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d[k].tput).toFixed(1); }).join(''); }
      var step = max > 900 ? 400 : max > 400 ? 200 : 100, g = []; for (var v = 0; v < max; v += step) g.push(U.svg('line', { x1: L, x2: w - R, y1: y(v), y2: y(v), class: 'p-grid' }), U.svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, String(v)));
      var last = HOT.length - 1;
      U.fill(plot, U.svg('svg', { width: w, height: H, role: 'img', 'aria-label': 'Commits per second against number of rows, for locking and checking' }, g,
        U.svg('line', { x1: x(at), x2: x(at), y1: 14, y2: 206, class: 'p-cursor' }),
        U.svg('path', { d: path('a'), class: 'l-lock' }), U.svg('path', { d: path('b'), class: 'l-ssi' }),
        data.map(function (d, i) { return [U.svg('rect', { x: x(i) - 4.500, y: y(d.a.tput) - 4.500, width: 9, height: 9, class: 'm-lock' }), U.svg('circle', { cx: x(i), cy: y(d.b.tput), r: 5, class: 'm-ssi' })]; }),
        HOT.map(function (n, i) { return U.svg('text', { x: x(i), y: 224, 'text-anchor': i === 0 ? 'start' : i === last ? 'end' : 'middle' }, String(n)); }), U.svg('text', { x: (L + w) / 2, y: 243, 'text-anchor': 'middle' }, 'rows everybody is fighting over')));
      var d = data[at], who = d.a.tput > d.b.tput * 1.080 ? 'Waiting wins here.' : d.b.tput > d.a.tput * 1.080 ? 'Checking wins here.' : 'About even here.';
      U.fill(out, h('p', {}, h('b', {}, 'With ' + d.hot + ' rows: '), 'locking commits ' + Math.round(d.a.tput) + ' a second and leaves ' + Math.round(d.a.idle * 100) + '% of the CPU idle. Checking commits ' + Math.round(d.b.tput) + ' and throws away ' + Math.round(d.b.wasted * 100) + '% of its work. ' + who));
    }
    function build() {
      p = Object.assign({}, DEF); at = 0; data = null; var timer;
      function later() { clearTimeout(timer); timer = setTimeout(function () { data = null; redraw(); }, 120); }
      U.fill(root, top('Wait, or check later?', 'Your browser runs thousands of transactions under each method. Start here, then raise the number at once past the eight cores.'),
        h('div', { class: 'sliders' }, U.slider('Rows in play', 0, HOT.length - 1, 1, at, function (v) { return HOT[v] + ' rows'; }, function (v) { at = v; redraw(); }),
          U.slider('Transactions at once', 2, 32, 1, p.workers, String, function (v) { p.workers = v; later(); }), U.slider('Transactions that only read', 0, 95, 5, p.readers * 100, function (v) { return v + '%'; }, function (v) { p.readers = v / 100; later(); }), U.slider('Length of each transaction', 6, 48, 3, p.len, function (v) { return v + ' ms of work'; }, function (v) { p.len = v; later(); })),
        U.choice('How finely reads are tracked', [{ v: 1, t: 'By row' }, { v: 8, t: 'By page of 8 rows' }, { v: 1024, t: 'By table' }].map(function (o) { return { v: String(o.v), t: o.t }; }), '1', function (v) { p.grain = +v; later(); }),
        plot, h('p', { class: 'key' }, h('span', { class: 'k k-lock' }, 'commits per second, two-phase locking'), h('span', { class: 'k k-ssi' }, 'commits per second, SSI')), out,
        h('p', { class: 'fine' }, 'Eight cores, each transaction reads two rows and may write one of them. A simplified model: real SSI spares some of the transactions this one aborts.'), h('div', { class: 'tools' }, U.button('Reset', build, 'small plain')));
      redraw = U.onWidth(plot, draw); redraw();
    }
    build();
  };
})();
