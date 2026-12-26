/* Stations 6 and 7: whole jars on racks, choosing the count, and which jars a question opens. */
(function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, L = 'ABCDEFGHIJKLMNOP';

  App.add('s6', '#m-racks', function (sel) {
    var shards = 12, n = 3, strong = false, table, was = {}, timer, key = 'cust-88';
    var m = K.machine(sel, { name: 'Rack table', first: true, reset: function () { shards = 12; n = 3; strong = false; seg.set(12); step.set(3); tog.set(false); fresh(); }, how: 'Add racks until you have 5, then compare 12 jars with 7 or 60. Push past 7 racks with 7 jars. Type a key and see that it never changes jar.', wide: true });
    var floor = el('div', { class: 'rk' }); m.stage.append(floor);
    var seg = K.seg({ label: 'Jars, chosen on day one', options: [{ v: 7, t: '7' }, { v: 12, t: '12' }, { v: 60, t: '60' }], value: 12, on: function (v) { shards = v; fresh(); } });
    var step = K.step({ label: 'Racks', min: 2, max: 9, value: 3, on: function (v) { var up = v > n; n = v; move(up ? 'joined' : 'left'); } });
    var tog = K.toggle({ label: 'Rack A is twice as strong', value: false, on: function (v) { strong = v; move('strong'); } });
    var input = el('input', { type: 'text', value: key, maxlength: 20, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', oninput: function () { key = input.value || ' '; draw(); } });
    m.add(seg, step, tog, el('label', { class: 'field' }, ['Find a key', input]));
    function nodes() { return Array.from({ length: n }, function (_, i) { return { id: i, weight: strong && i === 0 ? 2 : 1 }; }); }
    function fresh() { clearTimeout(timer); was = {}; table = C.assign(null, shards, nodes()); draw(); m.read('Jars moved', '--'); m.read('Keys that changed jar', 0, 'good'); m.say(shards + ' jars dealt out over ' + n + ' racks.'); }
    function move(why) {
      clearTimeout(timer); var old = table; table = C.assign(old, shards, nodes()); was = {}; var k = 0;
      old.forEach(function (o, s) { if (o !== table[s]) { k++; if (o < n) was[s] = o; } });
      draw(); m.read('Jars moved', k + ' of ' + shards); m.read('Keys that changed jar', 0, 'good');
      var c = nodes().map(function (x) { return table.filter(function (t) { return t === x.id; }).length; }), idle = c.filter(function (x) { return !x; }).length, uneven = Math.max.apply(null, c) - Math.min.apply(null, c);
      m.say(idle ? '<strong>' + idle + (idle === 1 ? ' rack stands' : ' racks stand') + ' empty.</strong> With ' + shards + ' jars, rack number ' + (shards + 1) + ' has nothing to hold. Growing further means resharding.'
        : why === 'strong' ? (strong ? 'Rack A now holds about twice as many jars, so it gets about twice the load.' : 'Back to equal shares.')
          : (why === 'joined' ? 'The new rack took ' + k + ' jars. ' : k + ' jars from the lost rack found a new home. ') + (Object.keys(was).length ? 'While they are copied, the old racks (dashed jars) still answer. ' : '') + (uneven && !strong ? 'Shares are uneven, since ' + shards + ' does not divide by ' + n + (shards < 20 ? ': one jar is a big step when there are few.' : ', but with this many jars it hardly shows.') : ''));
      timer = setTimeout(function () { was = {}; draw(); }, 4200);
    }
    function draw() {
      var mine = C.hash(key) % shards; floor.innerHTML = ''; floor.className = 'rk' + (shards > 20 ? ' is-many' : ' is-few');
      nodes().forEach(function (x) {
        var box = el('div', { class: 'rk-j' }), have = [];
        table.forEach(function (t, s) { if (t === x.id) have.push([s, was[s] != null ? 'new' : '']); else if (was[s] === x.id) have.push([s, 'old']); });
        have.forEach(function (h) { box.append(el('span', { class: 'rk-s ' + (h[1] === 'new' ? 'is-new' : h[1] === 'old' ? 'is-old' : '') + (h[0] === mine && h[1] !== 'new' ? ' is-mine' : ''), text: h[0] })); });
        floor.append(el('div', { class: 'rk-r' + (x.weight > 1 ? ' is-strong' : '') }, [box, el('p', { html: '<strong>Rack ' + L[x.id] + '</strong> ' + have.filter(function (h) { return h[1] !== 'old'; }).length + ' jars' })]));
      });
      var rack = was[mine] != null ? was[mine] : table[mine];
      m.read('Your key', 'jar ' + mine + ', rack ' + L[rack]);
    }
    fresh();
  });

  App.add('s6', '#m-size', function (sel) {
    var SPLIT = 10, gb = 200, count = 64, g, W = 0, H = 0, lo = 1, hi = 500000, ylo = 0.0005, yhi = 500000;
    var m = K.machine(sel, { name: 'Will this number age well?', pin: true, reset: function () { gb = 200; count = 64; seg.set(64); d.set(pos(200)); draw(); }, how: 'Choose a fixed number of jars, then grow the data. The green band is a comfortable shard size: small enough to move, big enough to be worth having.' , legend: 'Comfortable is about 1 to 50 GB here. That band is our rule of thumb, products differ. The splitting line uses jars that split at 10 GB.' });
    var cv = K.canvas('stage-c size-c', 'Shard size against data size, for a fixed count and for shards that split'); m.stage.append(cv);
    function pos(x) { return Math.log(x / lo) / Math.log(hi / lo) * 100; }
    var seg = K.seg({ label: 'Fixed number of jars', cls: 'span', value: 64, options: [8, 64, 1024, 16384].map(function (v) { return { v: v, t: C.fmt(v) }; }), on: function (v) { count = v; draw(); } });
    var d = K.slider({ label: 'Data in total', min: 0, max: 100, step: 0.5, value: pos(200), fmt: function (p) { return C.size(lo * Math.pow(hi / lo, p / 100)); }, on: function (p) { gb = lo * Math.pow(hi / lo, p / 100); draw(); } });
    m.add(seg, d);
    // Splitting halves a shard at 10 GB, so shards end up between 5 and 10 GB.
    function splitCount(x) { return x <= SPLIT ? 1 : Math.pow(2, Math.ceil(Math.log2(x / SPLIT))); }
    function draw() {
      var each = gb / count, sc = splitCount(gb), mood = each > 50 ? 'bad' : each < 1 ? 'bad' : 'good';
      m.read('Fixed: size of each', C.size(each), mood); m.read('Splitting: jars', C.fmt(sc)); m.read('Splitting: size', C.size(gb / sc), 'good');
      m.say(each > 50 ? '<strong>Too big.</strong> Each jar is ' + C.size(each) + '. At 200 MB a second, copying one takes ' + time(each) + '. And you can never use more than ' + C.fmt(count) + ' racks.' : each < 1 ? '<strong>Too small.</strong> ' + C.fmt(count) + ' jars of ' + C.size(each) + ' each: a lot of files and bookkeeping for little data.' : '<strong>Comfortable.</strong> Now keep dragging. Every fixed number has only a certain stretch where it fits.');
      if (!W) return; g.clearRect(0, 0, W, H);
      var x0 = W < 500 ? 62 : 78, x1 = W - 14, y0 = H - 40, y1 = 16, X = function (v) { return x0 + Math.log(v / lo) / Math.log(hi / lo) * (x1 - x0); }, Y = function (v) { return y0 - Math.log(v / ylo) / Math.log(yhi / ylo) * (y0 - y1); };
      g.save(); g.beginPath(); g.rect(x0, y1, x1 - x0, y0 - y1); g.clip();
      g.fillStyle = '#C9EFA0'; g.fillRect(x0, Y(50), x1 - x0, Y(1) - Y(50));
      g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#0B6B3C'; g.setLineDash([12, 7]); g.beginPath(); for (var i = 0; i <= 400; i++) { var v = lo * Math.pow(hi / lo, i / 400); g[i ? 'lineTo' : 'moveTo'](X(v), Y(v / splitCount(v))); } g.stroke(); g.setLineDash([]);
      g.strokeStyle = '#C90F45'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(lo), Y(lo / count)); g.lineTo(X(hi), Y(hi / count)); g.stroke(); g.restore();
      g.fillStyle = Art.INK; g.font = '700 13px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'right'; [0.001, 0.1, 10, 1000, 100000].forEach(function (v) { g.fillText(C.size(v), x0 - 8, Y(v) + 4); g.fillStyle = 'rgba(53,16,74,.14)'; g.fillRect(x0, Y(v), x1 - x0, 1.5); g.fillStyle = Art.INK; });
      g.textAlign = 'center'; [1, 100, 10000].forEach(function (v) { g.fillText(C.size(v), Math.max(X(v), x0 + 12), y0 + 18); }); g.fillText('data in total', (x0 + x1) / 2, y0 + 34);
      g.font = '800 14px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'left'; tag('comfortable', x0 + 8, Y(50) + 17, '#0B6B3C');
      var lx = X(gb); g.strokeStyle = Art.INK; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, y1); g.lineTo(lx, y0); g.stroke();
      Art.sweet(g, 0, lx, Math.max(y1 + 8, Math.min(y0 - 8, Y(each))), 12); Art.sweet(g, 2, lx, Y(gb / sc), 12);
      var left = lx > (x0 + x1) / 2, far = Math.abs(Y(each) - Y(gb / sc)) > 34; g.textAlign = left ? 'right' : 'left'; tag('fixed: ' + C.size(each), lx + (left ? -18 : 18), Math.max(y1 + 14, Math.min(y0 - 10, Y(each) + (far ? -14 : 34))), '#8E0530'); if (far) tag('splitting: ' + C.size(gb / sc), lx + (left ? -18 : 18), Y(gb / sc) - 16, '#0B6B3C');
    }
    function tag(t, x, y, c) { g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
    function time(x) { var s = x * 1000 / 200; return s < 5400 ? Math.max(1, Math.round(s / 60)) + ' minutes' : s < 172800 ? Math.round(s / 3600) + ' hours' : Math.round(s / 86400) + ' days'; }
    g = cv.getContext('2d'); Art.fit(cv, function (w, h) { W = w; H = h; draw(); }); draw();
  });

  App.add('s7', '#m-open', function (sel) {
    var J = 8, rows = [], i, c, k, design = 'range', ask = 'custmarch', rnd = C.rng(5);
    for (c = 1; c <= 60; c++) for (k = 0; k < 12; k++) rows.push({ c: c, mo: c === 42 && k < 3 ? 2 : Math.floor(rnd() * 12), id: 'c' + c + '-' + k });
    var byDate = rows.slice().sort(function (a, b) { return a.mo - b.mo || a.c - b.c; });
    rows.forEach(function (r) { r.range = Math.min(J - 1, Math.floor(byDate.indexOf(r) / rows.length * J)); r.cust = C.hash('customer-' + r.c) % J; r.all = C.hash(r.id) % J; });
    var m = K.machine(sel, { name: 'Which jars open?', first: true, reset: function () { design = 'range'; ask = 'custmarch'; a.set(design); b.set(ask); draw(); }, how: 'There are 720 orders in 8 jars. Try each question on each key. Which key would you pick for a page showing one customer\'s orders?', wide: true });
    var floor = el('div', { class: 'op' }); m.stage.append(floor);
    var a = K.seg({ label: 'Key design', cls: 'span', value: design, options: [{ v: 'range', t: 'Date first, key ranges' }, { v: 'all', t: 'Hash of the order ID' }, { v: 'cust', t: 'Hash of customer, then by date' }], on: function (v) { design = v; draw(); } });
    var b = K.seg({ label: 'Question', cls: 'span', value: ask, options: [{ v: 'custmarch', t: 'Customer 42 in March' }, { v: 'cust', t: 'All of customer 42' }, { v: 'march', t: 'Everyone in March' }], on: function (v) { ask = v; draw(); } });
    m.add(a, b);
    function draw() {
      var hit = rows.filter(function (r) { return (ask === 'march' || r.c === 42) && (ask === 'cust' || r.mo === 2); }), open = {}, read = 0, why;
      rows.forEach(function (r) {
        var j = r[design], must = design === 'range' ? (ask === 'cust' ? true : r.mo === 2) : design === 'cust' ? (ask === 'march' ? true : r.c === 42) : true;
        if (must) open[j] = 1;
        // Rows actually read: inside a sorted jar only the matching stretch, otherwise everything in it.
        if (design === 'range' ? (ask === 'cust' || r.mo === 2 && (ask === 'march' || r.c === 42)) : design === 'cust' ? (ask === 'march' ? r.mo === 2 : r.c === 42 && (ask === 'cust' || r.mo === 2)) : true) read++;
      });
      why = { range: { custmarch: 'March is one stretch of keys, so few jars open. New orders, though, all land in the last jar.', cust: 'The customer is not at the front of the key, so every jar has to be read.', march: 'What date ranges are best at.' }, all: { custmarch: 'The hash of an order ID says nothing about customers or dates. Open everything, read everything.', cust: 'Even one customer is scattered over all jars.', march: 'Everything opens. This key is only good for fetching one order by its ID.' }, cust: { custmarch: '<strong>One jar, one short stretch.</strong> The customer picks the jar, the date is in order inside.', cust: 'One jar, one continuous read.', march: 'Every jar opens. Inside each jar you still have to hop from customer to customer to pick out March.' } }[design][ask];
      floor.innerHTML = '';
      for (var j = 0; j < J; j++) { var here = hit.filter(function (r) { return r[design] === j; }).length; floor.append(el('div', { class: 'op-j' + (open[j] ? ' is-open' : ''), html: Art.jar({ fill: rows.filter(function (r) { return r[design] === j; }).length / 130, color: open[j] ? '#FF8B1F' : '#D9CFE0', lid: !open[j], lidColor: '#fff' }) + '<strong>Jar ' + j + '</strong><span>' + (open[j] ? here + (here === 1 ? ' match' : ' matches') : 'shut') + '</span>' })); }
      var o = Object.keys(open).length; m.read('Jars opened', o + ' of 8', o < 3 ? 'good' : o === 8 ? 'bad' : ''); m.read('Rows read', C.fmt(read)); m.read('Rows wanted', hit.length); m.say(why);
    }
    draw();
  });
})();
