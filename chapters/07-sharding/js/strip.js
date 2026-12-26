/* Station 7: shards that own ranges of hash values, and split or merge as the data changes. */
App.add('s7', '#m-strip', function (sel) {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, FONT = '"M PLUS Rounded 1c",sans-serif', COL = ['#FF8FBF', '#6FB3FF', '#A5DD4B', '#FFB25C'], L = 'ABCD';
  var o = { hot: false, busy: false }, S, running = true, owed = 0, drops = [], flash = 0, g, W = 0, H = 0;
  var m = K.machine(sel, { name: 'The splitting strip', pin: true, reset: function () { o = { hot: false, busy: false }; who.set('even'); busy.set(false); fresh(); },
    how: 'Watch the one jar cut itself up. Then let one customer send almost half of the orders. Then delete old orders and see the jars merge again.',
    legend: 'From left to right: all hash values from 0 to 99,999. Each jar owns the stretch it covers. Its height shows data stored, up to 120 orders, and its colour shows the rack it stands on.' });
  var cv = K.canvas('stage-c', 'Shards side by side along the range of hash values. Full ones split in two, small neighbours merge.'); m.stage.append(cv);
  var who = K.seg({ label: 'Orders come from', cls: 'span', value: 'even', options: [{ v: 'even', t: 'Many customers' }, { v: 'hot', t: 'One very busy customer' }], on: function (v) { o.hot = v === 'hot'; fresh(); } });
  var busy = K.toggle({ label: 'Also split a jar that is busy, before it is full', value: false, on: function (v) { o.busy = v; fresh(); } });
  var go = K.btn('Pause', function () { if (S.over) { fresh(); return; } running = !running; label(); }, 'btn--plain');
  var purge = K.btn('Delete old orders', function () {
    if (S.total() < 200) { m.say('There is hardly anything to delete yet. Let it run for a bit.'); return; }
    S.purge(); S.over = false; running = true; label(); draw(); m.say('Most rows are gone, and the jars are nearly empty. <strong>Small neighbours now merge</strong>, one pair at a time.');
  });
  m.add(who, busy, el('div', { class: 'btns span' }, [purge, go]));
  function label() { go.textContent = S.over ? 'Run again' : running ? 'Pause' : 'Carry on'; }
  function fresh() {
    S = C.Strip({ hot: o.hot, busy: o.busy }); drops = []; owed = 0; running = true; label(); draw();
    m.say(o.hot ? 'Nearly half of the orders now carry the same customer ID, so they all have the same hash.' : 'One jar owns every hash value. That is all a small database needs.');
  }
  function tick() {
    var r = S.tick(); if (!r) return;
    if (!Art.still()) r.added.slice(0, 5).forEach(function (c, i) { drops.push({ x: c.h, y: -i * 26, kind: c === S.hot ? 6 : [0, 1, 2, 3, 5][c.h % 5] }); });
    var e = r.event, stuck = S.shards.filter(function (s) { return s.stuck; })[0];
    if (e) {
      flash = 0.5;
      m.say(e.what === 'merge' ? 'Two small neighbours became one jar. Fewer jars, less bookkeeping.'
        : e.what === 'busy' ? 'A jar was taking over 40% of the orders, so it was <strong>split while still small</strong>. The quietest rack took one half.'
          : 'A jar reached its limit and was <strong>split at hash ' + C.fmt(e.at) + '</strong>. All its rows were rewritten, and one half went to the quietest rack.');
    } else if (stuck) m.say('<strong>One jar cannot be split any further.</strong> It holds a single customer, and one customer is one hash value. Splitting separates keys, it cannot cut a key in half. Station 9 deals with this.');
    if (S.over) { running = false; label(); m.say(stuck ? 'Enough for one day. ' + S.shards.length + ' jars, and still <strong>one far over its limit</strong>, because it belongs to a single key.' : 'Enough for one day. ' + S.shards.length + ' jars, none over its limit, and <strong>nobody had to choose that number</strong>. Now delete old orders.'); }
    draw();
  }
  function draw() {
    var big = Math.max.apply(null, S.shards.map(S.rows)), top = Math.max.apply(null, [0, 1, 2, 3].map(S.rackShare));
    m.read('Jars', S.shards.length); m.read('Fullest jar, of 120', big, big > S.cap ? 'bad' : 'good'); m.read('Rows rewritten so far', C.fmt(S.rewritten)); m.read('Busiest rack takes', S.recent.length < 20 ? '--' : C.pct(top), S.recent.length < 20 || S.shards.length < 4 ? '' : top > 0.42 ? 'bad' : 'good');
    if (!W) return;
    g.clearRect(0, 0, W, H);
    var x0 = 12, x1 = W - 12, foot = 74, base = H - foot, high = base - 58, X = function (h) { return x0 + h / S.top * (x1 - x0); };
    g.fillStyle = Art.INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '700 13px ' + FONT;
    g.fillText('hash 0', x0, base + 18); g.textAlign = 'right'; g.fillText('99,999', x1, base + 18);
    g.strokeStyle = 'rgba(53,16,74,.35)'; g.lineWidth = 2; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(x0, base - high); g.lineTo(x1, base - high); g.stroke(); g.setLineDash([]);
    g.textAlign = 'right'; g.fillText('limit', x1, base - high - 7);
    S.shards.forEach(function (s) {
      var a = X(s.lo) + 1.5, w = Math.max(4, X(s.hi) - X(s.lo) - 3), n = S.rows(s), f = Math.min(1, n / S.cap), r = Math.min(12, w / 2.4);
      g.save(); g.beginPath(); g.roundRect(a, base - high, w, high, [3, 3, r, r]); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); g.clip();
      g.fillStyle = COL[s.rack]; g.fillRect(a, base - high * f, w, high * f);
      g.fillStyle = 'rgba(255,255,255,.38)';
      for (var y = base - 8, k = 0; y > base - high * f + 6; y -= 13, k++) for (var x = a + (k % 2 ? 6 : 12); x < a + w; x += 14) { g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); }
      if (s.stuck) { g.strokeStyle = '#C90F45'; g.lineWidth = 4; for (y = base; y > base - high - w; y -= 14) { g.beginPath(); g.moveTo(a, y); g.lineTo(a + w, y - w); g.stroke(); } }
      g.restore(); g.strokeStyle = s.stuck ? '#C90F45' : Art.INK; g.lineWidth = s.stuck ? 4 : 2.5; g.beginPath(); g.roundRect(a, base - high, w, high, [3, 3, r, r]); g.stroke();
      if (w > 26) { g.fillStyle = Art.INK; g.textAlign = 'center'; g.font = '800 14px ' + FONT; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(n, a + w / 2, base - 10); g.fillText(n, a + w / 2, base - 10); }
    });
    drops.forEach(function (d) { if (d.y > 0) Art.sweet(g, d.kind, X(d.x), d.y, 8); });
    // Drawn after the falling sweets, on a white plate, so nothing covers the words.
    var st = S.shards.filter(function (s) { return s.stuck; })[0];
    if (st) {
      var tx = X(st.lo), words = 'one key: ' + S.rows(st); g.font = '800 14px ' + FONT; g.textAlign = 'left';
      var tw = g.measureText(words).width + 14, lx = Math.max(4, Math.min(W - tw - 4, tx > W * 0.6 ? tx - tw + 8 : tx - 7)), ly = base - high - 23;
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(lx, ly - 15, tw, 21, 7); g.fill(); g.fillStyle = '#8E0530'; g.fillText(words, lx + 7, ly);
    }
    // Which rack does the work
    var cw = (W - 24) / 4; g.textAlign = 'left';
    L.split('').forEach(function (name, i) { var x = 12 + i * cw, v = S.rackShare(i), bw = cw - 12; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, H - 14, bw, 10, 5); g.fill(); g.fillStyle = COL[i]; g.beginPath(); g.roundRect(x, H - 14, Math.max(4, bw * v), 10, 5); g.fill(); g.strokeStyle = Art.INK; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, H - 14, bw, 10, 5); g.stroke(); g.fillStyle = Art.INK; g.font = '800 13px ' + FONT; var short = g.measureText('Rack A, 100% of orders').width > cw - 8; g.fillText(short ? name + ' ' + C.pct(v) : 'Rack ' + name + ', ' + C.pct(v) + ' of orders', x, H - 20); });
  }
  fresh();
  g = Art.fit(cv, function (w, h) { W = w; H = h; g = cv.getContext('2d'); draw(); });
  Art.loop(cv, function (dt) {
    if (running) { owed += dt * 4; if (owed >= 1) { owed--; tick(); } }
    if (!drops.length) return;
    drops = drops.filter(function (d) { d.y += dt * 520; return d.y < H * 0.5; }); draw();
  });
});
