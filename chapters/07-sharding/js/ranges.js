/* Stations 3 and 4: slice sorted keys into ranges, then find out what a counter does to them. */
(function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el;

  App.add('s3', '#m-slice', function (sel) {
    var FREQ = { a: 25, b: 11, c: 12, d: 11, e: 10, f: 5, g: 6, h: 8, i: 5, j: 27, k: 15, l: 14, m: 28, n: 11, o: 4, p: 8, q: 1, r: 12, s: 22, t: 10, u: 1, v: 5, w: 2, x: 0, y: 3, z: 4 };
    var MID = 'aeiou', END = ['ra', 'n', 'lo', 'ya', 'sh', 'mi', 'ck', 'na', 'to', 'li'], keys = [], rnd = C.rng(7);
    Object.keys(FREQ).forEach(function (c) { for (var i = 0; i < FREQ[c]; i++) keys.push(c + MID[Math.floor(rnd() * 5)] + END[Math.floor(rnd() * 10)] + Math.floor(rnd() * 90 + 10)); });
    keys.sort();
    // A key's place along the tray, from its first two letters: 0 = a, 26 = after z.
    function pos(k) { k = k.toLowerCase(); var a = k.charCodeAt(0) - 97, b = k.length > 1 ? k.charCodeAt(1) - 97 : 0; return Math.max(0, Math.min(25.999, a + Math.max(0, Math.min(25, b || 0)) / 26)); }
    function name(p) { var a = Math.min(25, Math.floor(p)), b = Math.floor((p - a) * 26 + 1e-6); return String.fromCharCode(97 + a) + (b ? String.fromCharCode(97 + b) : ''); }
    var P = keys.map(pos), cuts, W = 0, H = 0, g, live = -1, trail = [], scan = null;
    var m = K.machine(sel, { name: 'Slicing table', pin: true, reset: function () { set([6.5, 13, 19.5]); say(0); }, wide: true, how: 'Tap the tray to bring the nearest cut there, or drag a cut\'s handle. With a pen or mouse you can also slash down through it. Get the fullest jar as close to 65 sweets as you can.', legend: 'Each dot is one username at its place in the alphabet. Jars show data stored.' });
    var cv = K.canvas('stage-c slice-c', 'Usernames piled up along the alphabet, with three cuts dividing them into four jars. Use the cut sliders for keyboard control.'); m.stage.append(cv);
    var sl = [0, 1, 2].map(function (i) { return K.slider({ label: 'Cut ' + (i + 1) + ' before', min: 1, max: 675, value: 1, fmt: function (v) { return '"' + name(v / 26) + '"'; }, on: function (v) { cuts[i] = v / 26; cuts.sort(function (a, b) { return a - b; }); scan = null; draw(); say(1); } }); });
    m.add(el('div', { class: 'span btns' }, [K.btn('Same letters each', function () { set([6.5, 13, 19.5]); m.say('Six and a half letters each looks fair, and is not. Two jars do most of the work.'); }, 'btn--plain'), K.btn('Let the data decide', function () { set(C.evenCuts(P, 4)); m.say('The database counts keys and cuts at every quarter. Uneven stretches of alphabet, nearly even jars. Keys can only be cut where they differ, so it is rarely perfect.'); }, 'btn--plain'), K.btn('Read everyone from k to l', function () { doScan(); })]), sl[0], sl[1], sl[2]);
    function set(c) { cuts = c.slice(); scan = null; draw(); }
    function counts() { var n = [0, 0, 0, 0]; P.forEach(function (p) { n[C.rangeFind(cuts, p)]++; }); return n; }
    function doScan() { scan = [10, 12]; var a = C.rangeFind(cuts, 10), b = C.rangeFind(cuts, 11.999), n = P.filter(function (p) { return p >= 10 && p < 12; }).length; draw(); m.say('Found ' + n + ' names in <strong>' + (b - a + 1) + (a === b ? ' jar' : ' jars') + '</strong>, by jumping to "k" and reading along until "m". No other jar was opened.'); }
    function say(by) { var n = counts(), mx = Math.max.apply(null, n); m.say(!by ? 'These are equal stretches of alphabet, and one jar holds far more than its share.' : mx <= 72 ? '<strong>Well cut.</strong> The fullest jar holds ' + mx + ', and a perfect split would be 65.' : 'The fullest jar holds ' + mx + '. Move a cut into it to share the load.'); }
    function px(p) { return 14 + p / 26 * (W - 28); }
    function draw() {
      if (!W) return; g.clearRect(0, 0, W, H);
      var n = counts(), fair = keys.length / 4, base = H - 78, top = 44, edges = [0].concat(cuts, [26]), bins = Math.max(26, Math.min(78, Math.floor((W - 28) / 9))), h = {}, r = Math.min(8, (W - 28) / bins / 2 - 0.4);
      for (var i = 0; i < 4; i++) { var a = px(edges[i]), b = px(edges[i + 1]); g.fillStyle = ['#FFD9E8', '#D6EBFF', '#E1F5B8', '#FFE3BF'][i]; g.fillRect(a, 0, b - a, H - 54); }
      if (scan) { g.fillStyle = 'rgba(20,80,216,.22)'; g.fillRect(px(scan[0]), 0, px(scan[1]) - px(scan[0]), H - 54); }
      var most = 0; P.forEach(function (p) { var k = Math.floor(p / 26 * bins); h[k] = (h[k] || 0) + 1; most = Math.max(most, h[k]); });
      var gap = Math.min(r * 1.9, (base - top) / most); h = {};
      P.forEach(function (p) { var k = Math.floor(p / 26 * bins), c = h[k] = (h[k] || 0) + 1; Art.sweet(g, [5, 3, 2, 4][C.rangeFind(cuts, p)], 14 + (k + 0.5) / bins * (W - 28), base - (c - 0.5) * gap, r); });
      g.fillStyle = Art.INK; g.textAlign = 'center'; g.font = '800 13px "M PLUS Rounded 1c",sans-serif';
      for (i = 0; i < 26; i++) if (W > 480 || i % 2 === 0) g.fillText(String.fromCharCode(97 + i), px(i + 0.5), base + 17);
      g.fillStyle = 'rgba(53,16,74,.16)'; g.fillRect(0, H - 54, W, 4);
      for (i = 0; i < 4; i++) { var mid = (px(edges[i]) + px(edges[i + 1])) / 2, wide = px(edges[i + 1]) - px(edges[i]); g.fillStyle = n[i] > fair * 1.12 ? '#8E0530' : Art.INK; g.font = '800 17px "M PLUS Rounded 1c",sans-serif'; if (wide > 20) g.fillText(n[i], mid, H - 28); g.font = '700 13px "M PLUS Rounded 1c",sans-serif'; if (wide > 40) g.fillText('Jar ' + i, mid, H - 10); }
      cuts.forEach(function (c, i) { var x = px(c); g.strokeStyle = Art.INK; g.lineWidth = live === i ? 5 : 3; g.setLineDash([9, 6]); g.beginPath(); g.moveTo(x, 34); g.lineTo(x, base + 4); g.stroke(); g.setLineDash([]); g.fillStyle = '#C90F45'; g.beginPath(); g.roundRect(x - 19, 4, 38, 30, 11); g.fill(); g.fillStyle = '#fff'; g.font = '800 15px "M PLUS Rounded 1c",sans-serif'; g.fillText(name(c), x, 25); });
      if (trail.length > 1) { g.strokeStyle = '#C90F45'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); trail.forEach(function (t, i) { g[i ? 'lineTo' : 'moveTo'](t.x, t.y); }); g.stroke(); }
      sl.forEach(function (s, i) { s.set(Math.round(cuts[i] * 26)); });
      var mx = Math.max.apply(null, n); m.read('Fullest jar', mx, mx <= 72 ? 'good' : 'bad'); m.read('Emptiest jar', Math.min.apply(null, n)); m.read('A fair share', fair);
    }
    function near(x) { var b = 0; cuts.forEach(function (c, i) { if (Math.abs(px(c) - x) < Math.abs(px(cuts[b]) - x)) b = i; }); return b; }
    function at(x) { return Math.max(1, Math.min(675, Math.round((x - 14) / (W - 28) * 676))) / 26; }
    K.drag(cv, {
      down: function (p) { scan = null; var i = near(p.x); live = p.y < 44 && Math.abs(px(cuts[i]) - p.x) < 34 ? i : -1; trail = [p]; },
      move: function (p) { if (live >= 0) cuts[live] = at(p.x); else trail.push(p); draw(); },
      up: function (p, no) { if (live < 0 && !no) { var mean = trail.reduce(function (s, t) { return s + t.x; }, 0) / trail.length; cuts[near(mean)] = at(mean); } cuts.sort(function (a, b) { return a - b; }); live = -1; trail = []; draw(); say(1); }
    });
    // A finger may still scroll the page across the tray: it cuts with a tap or a sideways drag.
    // A pen is announced while it hovers, so it can take the whole tray and slash downwards.
    cv.addEventListener('pointerover', function (e) { if (e.pointerType === 'pen') cv.style.touchAction = 'none'; });
    cv.addEventListener('pointerleave', function () { cv.style.touchAction = ''; });
    cuts = [6.5, 13, 19.5]; g = cv.getContext('2d'); Art.fit(cv, function (w, h) { W = w; H = h; draw(); }); say(0);
  });

  App.add('s4', '#m-counter', function (sel) {
    var CAP = 36, FIRST = 1001, LAST = 1146, CITIES = 8, TOP = 5, key = 'num', split = false, recs, jars, owed, running, done, stats, splits, rewritten, hidden, stage;
    var m = K.machine(sel, { name: 'The order line', pin: true, reset: function () { key = 'num'; ks.set(key); split = false; sp.set(false); start(); }, how: 'Pick what the key starts with and watch the arrows for new orders. Then load the wall screen. Switch on splitting for the counter: does it help?', legend: 'Jars show data stored, up to 36 orders each. They already hold the first 36 orders of the day. Colours stand for cities.' });
    var cv = K.canvas('stage-c', 'New orders falling into range shards'); m.stage.append(cv);
    var go = K.btn('Pause', function () { if (done) return start(); running = !running; go.textContent = running ? 'Pause' : 'Carry on'; }, 'btn--plain');
    var ks = K.seg({ label: 'The key starts with', cls: 'span', value: key, options: [{ v: 'num', t: 'Order number' }, { v: 'city', t: 'City, then number' }, { v: 'hash', t: 'Hash of the number' }], on: function (v) { key = v; start(); } });
    var sp = K.toggle({ label: 'Split a jar when it is full', value: false, on: function (v) { split = v; start(); } });
    m.add(ks, sp, el('div', { class: 'btns span' }, [K.btn('Load the 5 newest orders', newest), go]));
    // Every jar owns [lo, hi) of its key space: order numbers, cities or hash values.
    function keyOf(r) { return key === 'num' ? r.n : key === 'city' ? r.city + r.n / 1e5 : C.hash('order-' + r.n) / C.SPACE * 100; }
    function label(j) { var f = Math.floor(j.lo); return key === 'num' ? (j.hi > 9e8 ? f + ' and up' : f + '-' + (j.hi - 1)) : key === 'city' ? 'City ' + f + (j.hi - j.lo > 1.01 ? '-' + Math.floor(j.hi - 0.001) : '') : 'Hash ' + Math.round(j.lo) + '-' + Math.round(j.hi); }
    function view() { hidden = Math.max(0, jars.length - 6); return jars.slice(hidden); }
    function sync() { stage.setJars(view().map(function (j) { var t = label(j); return { two: key === 'num', label: key === 'num' ? function (x) { return x.w < 80 ? t.replace(/-/, '\nto ').replace(' and up', '\nand up') : t; } : t, sub: function (x, i, phone) { return Math.round(100 * share(j)) + (phone ? '%' : '% of writes'); } }; })); }
    function share(j) { return stats.length ? stats.filter(function (x) { return x === j; }).length / stats.length : 0; }
    function find(r) { var k = keyOf(r); return jars.find(function (j) { return k >= j.lo && k < j.hi; }); }
    function start() {
      recs = []; stats = []; splits = rewritten = 0; owed = 0; running = true; done = false; go.textContent = 'Pause';
      jars = key === 'num' ? [[1001, 1013], [1013, 1025], [1025, 1037], [1037, 1e9]] : key === 'city' ? [[1, 3], [3, 5], [5, 7], [7, 9]] : [[0, 25], [25, 50], [50, 75], [75, 100]];
      jars = jars.map(function (a) { return { lo: a[0], hi: a[1], recs: [] }; });
      if (!stage) stage = new Art.Stage(cv, { cap: CAP, jars: [], tick: tick });
      stage.clear(); sync();
      if (m.readBox.textContent.indexOf('The screen opens') >= 0) { m.read('The screen opens', '--'); m.read('Rows read to show 5', '--'); }
      for (var i = 0; i < 36; i++) { var r = { n: FIRST + i, city: 1 + (i * 3) % CITIES }, j = find(r); j.recs.push(r); recs.push(r); stage.fill((r.city - 1) % 8, jars.indexOf(j)); }
      stage.redraw(); sync(); show(); m.say({ num: 'The newest order always has the largest number. Watch the last jar.', city: 'Eight cities order dinner at the same time, so new orders go to all jars.', hash: 'The hash turns each number into an unrelated one. New orders go anywhere.' }[key]);
    }
    function tick(dt) {
      if (!running || done) return;
      owed += dt * 7; if (owed < 1) return; owed = Math.min(1, owed - 1);
      var r = { n: FIRST + recs.length, city: 1 + Math.floor(Math.random() * CITIES) }, j = find(r);
      if (j.recs.length >= CAP) {
        if (split) j = cut(j, r);
        else { stage.send((r.city - 1) % 8, jars.indexOf(j) - hidden); push(j); done = true; running = false; go.textContent = 'Run again'; m.say('<strong>Jar "' + label(j) + '" is over its limit at order ' + r.n + '.</strong> ' + (key === 'num' ? 'The other three jars have room and nothing to do. Switch on splitting, or start the key with something else.' : 'With this key the load was shared, so it took far longer to get here.')); show(); return; }
      }
      j.recs.push(r); recs.push(r); push(j); stage.send((r.city - 1) % 8, jars.indexOf(j) - hidden);
      if (r.n >= LAST) { done = true; running = false; go.textContent = 'Run again'; m.say('Kitchens closed. ' + (split && key === 'num' ? '<strong>' + splits + ' splits, ' + rewritten + ' orders rewritten,</strong> and the last jar still took every write. Splitting behind a counter only makes a longer row of idle jars.' : 'The writes were shared all evening. Try loading the wall screen.')); }
      show();
    }
    function push(j) { stats.push(j); if (stats.length > 24) stats.shift(); }
    function cut(j, r) {
      // Split at the middle key. Both halves get rewritten.
      var keys = j.recs.map(keyOf).sort(function (a, b) { return a - b; }), mid = keys[Math.floor(keys.length / 2)], i = jars.indexOf(j);
      var nj = { lo: mid, hi: j.hi, recs: j.recs.filter(function (x) { return keyOf(x) >= mid; }) };
      j.recs = j.recs.filter(function (x) { return keyOf(x) < mid; }); j.hi = mid; jars.splice(i + 1, 0, nj); splits++;
      // With the counter first, recent writes keep counting for the newest jar: it was the newest when they arrived.
      if (key === 'num') stats = stats.map(function (x) { return x === j ? nj : x; }); rewritten += CAP;
      stage.clear(); sync(); view().forEach(function (q, n) { q.recs.forEach(function (x) { stage.fill((x.city - 1) % 8, n); }); });
      m.say('Jar full. Split at ' + (key === 'num' ? 'order ' + mid : 'its middle key') + ', which rewrites all 36 orders in it.');
      return keyOf(r) >= mid ? nj : j;
    }
    function show() {
      var busy = Math.max.apply(null, jars.map(share));
      m.read('Writes in busiest jar', stats.length ? C.pct(busy) : '--', stats.length < 8 ? '' : busy > 0.6 ? 'bad' : 'good'); m.read('Newest order', FIRST + recs.length - 1); m.read('Jars (last 6 shown)', jars.length); m.read('Rewritten by splits', rewritten);
    }
    // The wall screen: how many rows must be read to be sure of the 5 newest?
    function newest() {
      var open, read, how, from = FIRST + recs.length - TOP;
      if (key === 'num') { open = jars.filter(function (j) { return j.hi > from; }).length; read = TOP; how = 'The newest orders are the last rows of the last jar. ' + (open > 1 ? 'That jar is still short of 5, so the one before it helps out.' : 'One jump to the end and read back.'); }
      else if (key === 'city') { open = jars.length; read = 0; for (var c = 1; c <= CITIES; c++) read += Math.min(TOP, recs.filter(function (r) { return r.city === c; }).length); how = 'Each city keeps its own newest orders together, but any city might have the very newest. So take 5 from each of 8 cities, sort them, and keep 5.'; }
      else { open = jars.length; read = recs.length; how = 'Neighbouring numbers are scattered and nothing is in order, so the database reads every order in every jar.'; }
      m.read('The screen opens', open + ' of ' + jars.length + ' jars', open < jars.length ? 'good' : 'bad'); m.read('Rows read to show 5', read, read === TOP ? 'good' : 'bad'); m.say('<strong>Read ' + read + ' rows to show 5.</strong> ' + how);
    }
    start();
    if (Art.still()) stage.redraw();
  });
})();
