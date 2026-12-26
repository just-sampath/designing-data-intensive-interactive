/* Benches for tickets 5 to 8: tables, promises, merged percentiles, the ticket storm, the feed. */
(function (LT) {
  'use strict';
  var ui = LT.ui, S = LT.sim, el = ui.el, svg = ui.svg, lb = ui.label, w = ui.w, dur = ui.dur, C = LT.kitchen.C;
  function cross(s, x, y, r) { s.appendChild(svg('path', { d: 'M' + (x - r) + ' ' + (y - r) + 'l' + 2 * r + ' ' + 2 * r + 'M' + (x + r) + ' ' + (y - r) + 'l' + -2 * r + ' ' + 2 * r, stroke: '#fff', 'stroke-width': Math.max(2.5, r * 0.6), 'stroke-linecap': 'round' })); }
  function big(n) { return n >= 1e9 ? ui.trim(n / 1e9, 1) + ' billion' : n >= 1e6 ? ui.trim(n / 1e6, n < 1e7 ? 1 : 0) + ' million' : ui.trim(n, 0); }

  /* ---------- 5: the big table ---------- */
  ui.bench('tableDishes', function (b) { b.stage.dataset.low = 340;
    var dishes = 1, slow = 1, seed = 3, pick = 0, T = [];
    function roll() { T = S.tables(100, dishes, slow / 100, seed); var i = T.findIndex(function (t) { return t.slow; }); pick = i < 0 ? 0 : i; if (t2) t2.set(pick + 1); }
    var t2 = null; roll();
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 480 : 430; }, function (s, W, H) {
      var cols = W < 560 ? 10 : 20, rows = 100 / cols, dh = 128, cw = (W - 20) / cols, ch = (H - dh - 20) / rows, r = Math.min(cw, ch) * 0.4;
      T.forEach(function (t, i) {
        var x = 10 + (i % cols + 0.5) * cw, y = 12 + (Math.floor(i / cols) + 0.5) * ch, g = svg('g', { 'class': 'hit' });
        if (i === pick) g.appendChild(svg('circle', { cx: x, cy: y, r: r + 4, fill: C.yolk }));
        g.appendChild(svg('circle', { cx: x, cy: y, r: r, fill: t.slow ? C.broth : C.onion })); if (t.slow) cross(g, x, y, r * 0.38); else g.appendChild(svg('circle', { cx: x, cy: y, r: r * 0.45, fill: '#fff' }));
        g.addEventListener('click', function () { pick = i; P.draw(); }); s.appendChild(g);
      });
      var t = T[pick], y0 = H - dh, L = 14, max = 25, bh = Math.min(16, (dh - 44) / t.dishes.length);
      s.appendChild(svg('rect', { x: 0, y: y0, width: W, height: dh, fill: '#F4D484' }));
      s.appendChild(lb(L, y0 + 22, w('Table ', 'Page ') + (pick + 1) + ' is complete after ' + dur(t.time), { c: 'big', s: 18 }));
      t.dishes.forEach(function (d, i) { s.appendChild(svg('rect', { x: L, y: y0 + 34 + i * bh, width: d / max * (W - 2 * L), height: Math.max(1.5, bh * 0.72), fill: d > 8 ? C.broth : C.onion })); });
      var n = T.filter(function (q) { return q.slow; }).length, th = 1 - Math.pow(1 - slow / 100, dishes);
      R1.set(n + ' of 100', n > 20 ? 'bad' : ''); R2.set(ui.trim(th * 100, th < 0.1 ? 1 : 0) + '%'); R3.set(ui.trim(slow, 1) + '%');
      b.say(dishes === 1 ? 'One dish each, so slow tables are as rare as slow dishes. Now raise the number of dishes.' : 'Only ' + ui.trim(slow, 1) + '% of ' + w('dishes', 'calls') + ' are slow, but each ' + w('table', 'page') + ' takes ' + dishes + ' chances. In the long run ' + ui.trim(th * 100, 0) + '% of ' + w('tables', 'pages') + ' wait for a slow one.');
    }, 'A hundred tables, slow ones crossed out, and the dishes of one of them');
    var R1 = ui.readout(function () { return w('Slow tables tonight', 'Slow pages in this sample'); }), R2 = ui.readout('In the long run'), R3 = ui.readout(function () { return w('Slow dishes', 'Slow calls'); }); b.outs(R1, R2, R3);
    var a = ui.slider({ label: function () { return w('Dishes per table', 'Parallel calls per page'); }, min: 1, max: 60, value: 1, on: function (v) { dishes = v; roll(); P.draw(); } });
    var c = ui.slider({ label: function () { return w('Chance that a dish is slow', 'Chance that a call is slow'); }, min: 0.5, max: 10, step: 0.5, value: 1, fmt: function (v) { return v + '%'; }, on: function (v) { slow = v; roll(); P.draw(); } });
    t2 = ui.slider({ label: function () { return w('Look at table', 'Look at page'); }, min: 1, max: 100, value: pick + 1, on: function (v) { pick = v - 1; P.draw(); } });
    b.control(a, c, t2); b.actions(ui.button(function () { return w('Another hundred tables', 'Another hundred pages'); }, function () { seed++; roll(); P.draw(); }), ui.button('Reset', function () { dishes = 1; slow = 1; seed = 3; a.set(1); c.set(1); roll(); P.draw(); }, 'quiet'));
    return { draw: P.draw };
  });

  ui.bench('tablePromise', function (b) {
    var NIGHT = { quiet: [0.7, 0.002], friday: [1.2, 0.004], festival: [1.42, 0.012] }, night = 'friday', p50 = 6, p99 = 20, ok = 99.5, run = null, seed = 5;
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 320 : 380; }, function (s, W, H) {
      var L = 16, R = 16, max = 45, top = 78, base = H - 40; function x(v) { return L + Math.min(v, max) / max * (W - L - R); }
      for (var m = 0; m <= 40; m += 10) s.appendChild(lb(x(m), H - 14, dur(m), { a: m ? 'middle' : 'start', c: 'm' }));
      if (run) {
        var bins = new Array(45).fill(0); run.t.forEach(function (v) { bins[Math.min(44, Math.floor(v))]++; }); var hi = Math.max.apply(null, bins);
        bins.forEach(function (n, k) { if (n) { var h = Math.max(2, Math.sqrt(n / hi) * (base - top)); s.appendChild(svg('rect', { x: x(k) + 1, y: base - h, width: Math.max(2, (W - L - R) / max - 2), height: h, fill: k + 1 > p99 ? C.broth : C.noodle, stroke: C.ink, 'stroke-width': 1 })); } });
      } else s.appendChild(lb(W - 24, (top + base) / 2 + 30, 'Doors closed', { a: 'end', c: 'big', s: 34 }));
      s.appendChild(svg('line', { x1: L, x2: W - R, y1: base, y2: base, stroke: C.ink, 'stroke-width': 4 }));
      [[p50, 'half by ' + dur(p50), 22, C.onion], [p99, '99% by ' + dur(p99), 52, C.broth]].forEach(function (q) {
        var tx = q[1], tw = tx.length * 8.2 + 16, at = x(q[0]), flip = at + tw > W - 6; s.appendChild(svg('line', { x1: at, x2: at, y1: q[2] - 14, y2: base, stroke: q[3], 'stroke-width': 4 }));
        s.appendChild(svg('rect', { x: flip ? at - tw : at, y: q[2] - 15, width: tw, height: 26, fill: q[3] })); s.appendChild(lb((flip ? at - tw : at) + 8, q[2] + 4, tx, { c: 'w', s: 15 }));
      });
    }, 'Histogram of response times with the promised limits marked');
    function open() {
      var o = NIGHT[night], q = S.runQueue({ rate: o[0], cooks: 3, mean: 2, cv: 0.9, n: 3000, seed: seed }), r = S.rng(seed + 90), bad = 0; q.forEach(function () { if (r() < o[1]) bad++; });
      run = { t: S.sorted(q.map(function (z) { return z.total; })), ok: 100 - bad / 30 }; judge();
    }
    function judge() {
      P.draw(); if (!run) { b.say('Three lines on the window: a typical wait, a worst reasonable wait, and a share served correctly.'); return; }
      var a = S.pct(run.t, 50), z = S.pct(run.t, 99); R1.set(dur(a), a > p50 ? 'bad' : ''); R2.set(dur(z), z > p99 ? 'bad' : ''); R3.set(ui.trim(run.ok, 2) + '%', run.ok < ok ? 'bad' : '');
      var miss = []; if (a > p50) miss.push('the median'); if (z > p99) miss.push('p99'); if (run.ok < ok) miss.push('the share served correctly');
      var loose = z < p99 * 0.45 && a < p50 * 0.6;
      b.say(miss.length ? 'Promise broken on ' + miss.join(' and ') + '. As an SLO, that means kitchen work comes before new dishes. As an SLA, you would now owe your guests whatever the contract says.' : loose ? 'You kept it, but by a mile. A promise this loose will not warn you when service gets worse. Tighten it.' : 'All three lines held. This one is tight enough to be useful and loose enough to survive the night. Does it survive the festival too?');
    }
    var R1 = ui.readout('Actual median'), R2 = ui.readout('Actual p99'), R3 = ui.readout('Served correctly'); [R1, R2, R3].forEach(function (r) { r.set('?'); }); b.outs(R1, R2, R3);
    b.control(ui.slider({ label: 'Half of all orders within', min: 2, max: 15, value: 6, fmt: dur, on: function (v) { p50 = v; judge(); } }), ui.slider({ label: '99 in 100 within', min: 4, max: 44, value: 20, fmt: dur, on: function (v) { p99 = v; judge(); } }),
      ui.choice({ label: 'Served correctly at least', value: '99.5', options: [['99', '99%'], ['99.5', '99.5%'], ['99.9', '99.9%']], on: function (v) { ok = Number(v); judge(); } }),
      ui.choice({ label: 'Which night?', value: 'friday', options: [['quiet', 'Quiet'], ['friday', 'Friday'], ['festival', 'Festival']], on: function (v) { night = v; if (run) open(); } }));
    b.actions(ui.button('Open the doors', function () { seed++; open(); }), b.fresh()); judge();
    return { draw: judge };
  });

  ui.bench('tableSpread', function (b) {
    var way = 'thin';
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 340 : 300; }, function (s, W, H) {
      var cols = W < 560 ? 10 : 20, rows = 100 / cols, cw = (W - 24) / cols, ch = (H - 24) / rows, r = S.rng(8), hit = {}, i;
      if (way === 'thin') { while (Object.keys(hit).length < 10) hit[Math.floor(r() * 100)] = 1; } else hit[37] = 10;
      for (i = 0; i < 100; i++) {
        var x = 12 + (i % cols + 0.5) * cw, y = 12 + (Math.floor(i / cols) + 0.5) * ch, k = Math.min(cw, ch) * 0.38, n = hit[i] || 0;
        s.appendChild(svg('circle', { cx: x, cy: y, r: n > 5 ? k * 1.2 : k, fill: n > 5 ? C.broth : n ? C.yolk : C['onion-l'], stroke: C.ink, 'stroke-width': n ? 3 : 1.5 }));
        if (n) s.appendChild(lb(x, y + 5, String(n), { a: 'middle', c: n > 5 ? 'w' : '', s: 15 }));
      }
    }, 'A hundred guests with the number of their failed orders');
    function tell() { P.draw(); R1.set('1%'); R2.set(way === 'thin' ? '10' : '1'); R3.set(way === 'thin' ? '90%' : '0%', way === 'thin' ? '' : 'bad'); b.say(way === 'thin' ? 'Ten guests each lost one order out of ten. They order again and shrug.' : 'One guest lost all ten. For them the shop was closed all night, and the overall figure still says 99%. Measure per customer too.'); }
    var R1 = ui.readout('Orders lost overall'), R2 = ui.readout('Guests affected'), R3 = ui.readout('Success for the unluckiest guest'); b.outs(R1, R2, R3);
    b.control(ui.choice({ label: 'Where the failures land', value: 'thin', options: [['thin', 'Spread thinly'], ['one', 'All on one guest']], on: function (v) { way = v; tell(); } })); b.actions(b.fresh()); tell();
  });

  /* ---------- 6: two branches ---------- */
  ui.bench('branchesMerge', function (b) { b.stage.dataset.low = 330;
    var nA = 4000, nB = 200, A, B;
    function make() { var r = S.rng(41), i; A = []; B = []; for (i = 0; i < nA; i++) A.push(S.skewed(r, 3.2, 0.5)); r = S.rng(42); for (i = 0; i < nB; i++) B.push(S.skewed(r, 11, 0.55)); }
    make();
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 430 : 460; }, function (s, W, H) {
      var L = 16, R = 16, max = 36, rh = (H - 34) / 3; function x(v) { return L + v / max * (W - L - R); }
      function bins(d) { var q = new Array(36).fill(0); d.forEach(function (v) { q[Math.min(35, Math.floor(v))]++; }); return q; }
      var ba = bins(A), bc = bins(B), sum = ba.map(function (v, i) { return v + bc[i]; }), pa = S.pct(S.sorted(A), 99), pb = S.pct(S.sorted(B), 99), pt = S.pct(S.sorted(A.concat(B)), 99), av = (pa + pb) / 2;
      [[ba, null, 'Harbour, ' + ui.trim(nA, 0) + w(' guests', ' requests'), pa], [null, bc, 'Hill, ' + ui.trim(nB, 0) + w(' guests', ' requests'), pb], [ba, bc, 'Counts added together', pt]].forEach(function (q, j) {
        var base = 10 + (j + 1) * rh - 8, tall = rh - 38, hi = Math.sqrt(Math.max.apply(null, j === 0 ? ba : j === 1 ? bc : sum));
        s.appendChild(lb(L, base - tall - 8, q[2], { c: 'big', s: 18 }));
        for (var i = 0; i < 36; i++) {
          var a = q[0] ? q[0][i] : 0, c = q[1] ? q[1][i] : 0, all = a + c, h = all ? Math.max(2, Math.sqrt(all) / hi * tall) : 0, hc = all ? h * c / all : 0, bw = (W - L - R) / 36 - 1.5;
          if (all) { s.appendChild(svg('rect', { x: x(i), y: base - h, width: bw, height: Math.max(0, h - hc), fill: C.yolk, stroke: C.ink, 'stroke-width': 0.8 })); if (hc) s.appendChild(svg('rect', { x: x(i), y: base - hc, width: bw, height: hc, fill: C.onion, stroke: C.ink, 'stroke-width': 0.8 })); }
        }
        s.appendChild(svg('line', { x1: L, x2: W - R, y1: base, y2: base, stroke: C.ink, 'stroke-width': 3 }));
        function mark(v, t, dash, c, y) { var X = Math.min(W - R, x(v)), flip = X > W * 0.62; s.appendChild(svg('line', { x1: X, x2: X, y1: base - tall, y2: base, stroke: c, 'stroke-width': 4, 'stroke-dasharray': dash })); s.appendChild(lb(X + (flip ? -8 : 8), base - tall + y, t, { a: flip ? 'end' : 'start', c: c === C.broth ? 'r' : '', s: 15 })); }
        if (j < 2) mark(q[3], 'p99 ' + dur(q[3]), null, C.ink, 14); else {
          var hiX = Math.max(x(pt), x(av)), side = hiX > W * 0.6, at = side ? Math.min(x(pt), x(av)) - 8 : hiX + 8;
          [[pt, null, C.ink], [av, '7 6', C.broth]].forEach(function (z) { var X = Math.min(W - R, x(z[0])); s.appendChild(svg('line', { x1: X, x2: X, y1: base - tall, y2: base, stroke: z[2], 'stroke-width': 4, 'stroke-dasharray': z[1] })); });
          s.appendChild(lb(at, base - tall + 14, 'solid: true p99 ' + dur(pt), { a: side ? 'end' : 'start', c: 'h', s: 15 })); s.appendChild(lb(at, base - tall + 33, 'dashed: averaged ' + dur(av), { a: side ? 'end' : 'start', c: 'h r', s: 15 }));
        }
      });
      [0, 12, 24, 36].forEach(function (v) { s.appendChild(lb(x(v), H - 8, dur(v), { a: v === 0 ? 'start' : v === 36 ? 'end' : 'middle', c: 'm' })); });
      var off = (av - pt) / pt * 100; R1.set(dur(pt)); R2.set(dur(av), Math.abs(off) > 10 ? 'bad' : ''); R3.set((off > 0 ? '+' : '') + ui.trim(off, 0) + '%');
      b.say(Math.abs(off) < 6 ? 'Close this time, by luck. Move a slider and the agreement goes away.' : off > 0 ? 'The average is too high. It gives the small hill branch half the say, with ' + ui.trim(nB / (nA + nB) * 100, 0) + '% of the guests.' : 'The average is too low. So many slow orders come from the hill now that they own the whole tail.');
    }, 'Histograms of two branches and their sum, with true and averaged p99');
    var R1 = ui.readout('True p99 of everyone'), R2 = ui.readout('Average of the two p99s'), R3 = ui.readout('Error'); b.outs(R1, R2, R3);
    var a = ui.slider({ label: function () { return w('Guests at the harbour', 'Requests on server A'); }, min: 200, max: 8000, step: 100, value: nA, fmt: function (v) { return ui.trim(v, 0); }, on: function (v) { nA = v; make(); P.draw(); } });
    var c = ui.slider({ label: function () { return w('Guests on the hill', 'Requests on server B'); }, min: 20, max: 4000, step: 20, value: nB, fmt: function (v) { return ui.trim(v, 0); }, on: function (v) { nB = v; make(); P.draw(); } });
    b.control(a, c); b.actions(ui.button('Reset', function () { nA = 4000; nB = 200; a.set(nA); c.set(nB); make(); P.draw(); }, 'quiet'));
    return { draw: P.draw };
  });

  ui.bench('branchesSketch', function (b) { b.stage.dataset.low = 290;
    var N = 50000, g = 1.2, raw = [];
    function make() { var r = S.rng(63); raw = []; for (var i = 0; i < N; i++) raw.push(S.skewed(r, 4, 0.8)); raw = S.sorted(raw); }
    make();
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 280 : 340; }, function (s, W, H) {
      var h = new S.Hist(g); raw.forEach(function (v) { h.add(v); });
      var L = 14, R = 14, lo = Math.log(0.4), hi = Math.log(40), base = H - 36, top = 40; function x(v) { return L + (Math.log(Math.max(0.4, Math.min(40, v))) - lo) / (hi - lo) * (W - L - R); }
      var m = 0, k; for (k in h.b) m = Math.max(m, h.b[k]);
      for (k in h.b) { var a = x(Math.pow(g, +k)), z = x(Math.pow(g, +k + 1)), t = Math.sqrt(h.b[k] / m) * (base - top); if (z > a) s.appendChild(svg('rect', { x: a, y: base - t, width: Math.max(1, z - a - (z - a > 4 ? 1.5 : 0)), height: t, fill: C.noodle, stroke: z - a > 4 ? C.ink : 'none', 'stroke-width': 1 })); }
      s.appendChild(svg('line', { x1: L, x2: W - R, y1: base, y2: base, stroke: C.ink, 'stroke-width': 4 }));
      [0.5, 2, 8, 32].forEach(function (v) { s.appendChild(lb(x(v), H - 12, dur(v), { a: 'middle', c: 'm' })); });
      var e = S.pct(raw, 99), q = h.pct(99); s.appendChild(svg('line', { x1: x(e), x2: x(e), y1: top - 14, y2: base, stroke: C.ink, 'stroke-width': 4 })); s.appendChild(svg('line', { x1: x(q), x2: x(q), y1: top - 14, y2: base, stroke: C.broth, 'stroke-width': 4, 'stroke-dasharray': '7 6' }));
      s.appendChild(lb(x(e) - 10, 20, 'exact p99 ' + dur(e), { a: 'end' })); s.appendChild(lb(x(e) - 10, 40, 'from buckets ' + dur(q), { a: 'end', c: 'r' }));
      var err = Math.abs(q - e) / e * 100, by = h.size() * 8; R1.set(ui.trim(N * 8 / 1024, 0) + ' kB'); R2.set(by < 2048 ? ui.trim(by, 0) + ' bytes' : ui.trim(by / 1024, 1) + ' kB'); R3.set(ui.trim(err, 1) + '%', err > 8 ? 'bad' : '');
      b.say(h.size() + ' counters stand in for ' + ui.trim(N, 0) + ' measurements. ' + (err > 8 ? 'Such wide buckets blur the answer.' : 'The estimate is close enough for a dashboard.') + ' Double the measurements and the list doubles, while the number of buckets barely changes.');
    }, 'Histogram with widening buckets, exact and estimated p99');
    var R1 = ui.readout('Keep every number'), R2 = ui.readout('Keep only bucket counts'), R3 = ui.readout('Error in p99'); b.outs(R1, R2, R3);
    b.control(ui.choice({ label: 'Each bucket is wider than the last by', value: '1.2', options: [['1.02', '2%'], ['1.08', '8%'], ['1.2', '20%'], ['1.7', '70%']], on: function (v) { g = Number(v); P.draw(); } }), ui.slider({ label: 'Measurements in the window', min: 1000, max: 100000, step: 1000, value: N, fmt: function (v) { return ui.trim(v, 0); }, on: function (v) { N = v; make(); P.draw(); } })); b.actions(b.fresh());
    return { draw: P.draw };
  });

  /* ---------- 7: the storm ---------- */
  LT.storm = { length: 180, rate: function (t) { return t >= 30 && t < 50 ? 4 : 1.4; }, maxRate: 4, cooks: 4, mean: 2, cv: 0.5, patience: 10, retry: 'now', maxTries: 12 };
  ui.bench('stormNight', function (b) {
    var on = {}, full = 8, seed = 4, run = null, shown = 0, playing = false;
    function cfg() { var o = {}, k; for (k in LT.storm) o[k] = LT.storm[k]; o.seed = seed; if (on.backoff) { o.retry = 'backoff'; o.maxTries = 4; } o.breaker = on.breaker; o.budget = on.budget; if (on.shed) o.shed = full; if (on.pressure) o.pressure = full; o.newest = on.newest; if (on.doors) o.doors = [80, 90]; return o; }
    function five(key) { var out = []; for (var i = 0; i < 180; i += 5) { var s = 0; for (var j = i; j < i + 5; j++) s += run.bins[j][key]; out.push(s / 5); } return out; }
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 430 : W > 1000 ? 560 : 470; }, function (s, W, H) {
      s.appendChild(svg('defs', {}, svg('pattern', { id: 'waste', width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('rect', { width: 8, height: 8, fill: '#F3C9C3' }), svg('rect', { width: 4, height: 8, fill: C.broth }))));
      var L = 40, R = 12, mid = Math.round(H * 0.5), T1 = 34, B1 = mid - 14, T2 = mid + 40, B2 = H - 34; function x(t) { return L + t / 180 * (W - L - R); }
      s.appendChild(svg('rect', { x: x(30), y: 8, width: x(50) - x(30), height: B2 - 8, fill: '#F4D484' }));       s.appendChild(lb(L, 24, w('Tickets on the rail', 'Requests in the queue'), { c: 'big', s: 18 })); s.appendChild(lb(L, mid + 24, w('Bowls finished per minute', 'Requests finished per second'), { c: 'big', s: 18 }));
      if (W > 560) s.appendChild(lb(x(50) + 8, T1 + 12, 'coach party, minutes 30 to 50', { c: 'm' }));
      var q = five('queue'), good = five('good'), waste = five('wasted'), came = five('came'), n = Math.min(36, Math.ceil(shown / 5)), hi = Math.max(20, Math.max.apply(null, q) * 1.08), i;
      function y1(v) { return B1 - v / hi * (B1 - T1); } function y2(v) { return B2 - v / 4.4 * (B2 - T2); }
      var bw = x(5) - x(0), d = 'M' + x(0) + ' ' + B1; for (i = 0; i < n; i++) d += 'L' + (x(i * 5) + bw / 2) + ' ' + y1(q[i]); d += 'L' + (n ? x(n * 5 - 2.5) : x(0)) + ' ' + B1 + 'Z';
      s.appendChild(svg('path', { d: d, fill: C.broth })); if (shown) s.appendChild(lb(L - 6, T1 + 6, ui.trim(hi, 0), { a: 'end', c: 'm', s: 13 })); s.appendChild(lb(L - 6, B1, '0', { a: 'end', c: 'm', s: 13 }));
      for (i = 0; i < n; i++) {
        var g = y2(good[i]), z = y2(good[i] + waste[i]); s.appendChild(svg('rect', { x: x(i * 5) + 1, y: g, width: bw - 2, height: Math.max(0, B2 - g), fill: C.onion })); if (waste[i]) s.appendChild(svg('rect', { x: x(i * 5) + 1, y: z, width: bw - 2, height: Math.max(0, g - z), fill: 'url(#waste)' }));
      }
      s.appendChild(svg('path', { d: came.slice(0, n).map(function (v, k) { return (k ? 'L' : 'M') + (x(k * 5) + bw / 2) + ' ' + y2(Math.min(4.4, v)); }).join('') || 'M0 0', fill: 'none', stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' }));
      [B1, B2].forEach(function (y) { s.appendChild(svg('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: C.ink, 'stroke-width': 3 })); });
      s.appendChild(lb(L - 6, T2 + 6, w('4', '40'), { a: 'end', c: 'm', s: 13 }));
      [0, 60, 120, 180].forEach(function (t) { s.appendChild(lb(x(t), H - 12, w((W < 340 && t ? '' : 'minute ') + t, t * 0.1 + ' s'), { a: t === 0 ? 'start' : t === 180 ? 'end' : 'middle', c: 'm' })); });
      if (!shown && !playing) s.appendChild(lb((x(50) + W - R) / 2, (T2 + B2) / 2 + 8, 'Not run yet', { a: 'middle', c: 'big', s: W < 560 ? 26 : 34 }));
      if (on.doors) s.appendChild(svg('rect', { x: x(80), y: T1, width: x(90) - x(80), height: B1 - T1, fill: C.ink, opacity: 0.85 }));
    }, 'Two charts over three hours: length of the queue, and useful and wasted bowls');
    function sw(f, line) { return svg('svg', { viewBox: '0 0 26 16', 'aria-hidden': 'true' }, line ? svg('line', { x1: 1, x2: 25, y1: 8, y2: 8, stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' }) : svg('rect', { x: 1, y: 1, width: 24, height: 14, fill: f, stroke: C.ink })); }
    b.stage.appendChild(el('ul', { cls: 'key' }, el('li', {}, sw(C.onion), 'Reached a waiting guest'), el('li', {}, sw('url(#waste)'), 'Cooked for nobody'), el('li', {}, sw(null, true), 'New guests arriving')));
    /* on a phone the switches sit below the chart: finish at once if the chart is out of sight */
    function hidden() { var q = b.stage.getBoundingClientRect(); return Math.min(q.bottom, window.innerHeight) - Math.max(q.top, 0) < q.height * 0.35; }
    function go(still) { run = S.night(cfg()); shown = still || ui.still.matches || hidden() ? 180 : 0; playing = shown < 180; P.draw(); if (!playing) end(); else b.say('Service is running.'); }
    function end() {
      var s = run.good / run.guests * 100, n = Object.keys(on).filter(function (k) { return on[k]; });
      R1.set(ui.trim(s, 0) + '%', s < 80 ? 'bad' : ''); R2.set(ui.trim(run.lost / run.guests * 100, 0) + '%'); R3.set(dur(S.pct(run.times, 99))); R4.set(run.recovered ? 'Yes' : 'No', run.recovered ? '' : 'bad');
      var t = !run.recovered ? 'The coach left at minute 50 and the kitchen never came back. ' + (n.length === 0 ? 'Almost every bowl is cooked for someone who has already ordered again. Change one thing and run it again.' : on.backoff && n.length === 1 ? 'Backoff spreads the retries out, but there are still too many of them. Combine it with a limit.' : (on.shed || on.pressure) && full >= 12 ? 'The rail limit is too high. ' + full + ' tickets for four cooks is already a wait of about ' + dur(full / 2) + ', and people leave after ' + dur(10) + '. By the time you act, the rail is full of orders about to be abandoned.' : 'Not enough yet. Look at which bowls are wasted, and why.') : on.doors && n.length === 1 ? 'Shutting the doors worked: ten minutes with nobody let in, an empty rail, and the loop is broken. That is what a restart does. You lost everyone who was waiting, though.' : on.pressure && n.length === 1 ? 'It recovers and nearly everyone eats. The waiting still happens, but outside, where it does not turn into wasted cooking. The p99 shows how long some stood there.' : s > 93 ? 'It recovers, and nearly everyone eats. Check the p99 to see what the unlucky few went through.' : 'It recovers by itself. ' + (run.lost / run.guests > 0.2 ? 'The price is the number of guests who gave up. Can you get that down?' : 'Some guests are turned away, so that the rest can be served.');
      b.say(t);
    }
    var R1 = ui.readout(function () { return w('Guests who got a bowl', 'Requests that succeeded'); }), R2 = ui.readout(function () { return w('Gave up for good', 'Clients that gave up'); }), R3 = ui.readout('p99 wait, first order to bowl'), R4 = ui.readout('Recovered?'); b.outs(R1, R2, R3, R4);
    var list = [['backoff', 'Guests wait before ordering again', 'Backoff with jitter, 4 tries', 'Longer after each try, and random'], ['breaker', 'Runner stops after many failures', 'Circuit breaker', 'Pauses, then sends a few to test'], ['budget', 'Limited retry tokens', 'Token bucket for retries', 'Each retry costs a token'], ['shed', 'Refuse orders when the rail is full', 'Load shedding', 'A quick no at the door'], ['pressure', 'Ask guests to hold orders when it is full', 'Backpressure', 'They wait outside and send it later'], ['newest', 'Take the newest ticket first', 'Newest-first queue', 'Skips over the stale ones'], ['doors', 'Shut the doors at minute 80', 'Restart at 8 s', 'Ten minutes, rail cleared']];
    var sws = list.map(function (q) { return ui.toggle({ label: function () { return w(q[1], q[2]); }, hint: q[0] === 'doors' ? null : q[3], on: function (v) { on[q[0]] = v; go(); } }); }); b.control(sws);
    var fs = ui.slider({ label: function () { return w('The rail counts as full at', 'The queue counts as full at'); }, min: 4, max: 24, step: 2, value: 8, fmt: function (v) { return v + w(' tickets', ' requests'); }, on: function (v) { full = v; if (on.shed || on.pressure) go(true); else b.say('The limit matters once you refuse orders or ask guests to hold them. Switch one of those on.'); } }); b.control(fs);
    b.acts.classList.add('storm-first'); b.side.insertBefore(b.acts, b.ctls); b.side.insertBefore(b.ros, b.ctls); b.actions(ui.button('Run the night', function () { go(); }), ui.button('A different night', function () { seed++; go(); }, 'quiet'), ui.button('Reset', function () { on = {}; seed = 4; full = 8; fs.set(8); sws.forEach(function (q) { q.set(false); }); fresh(); }, 'quiet'));
    function fresh() { playing = false; shown = 0; run = S.night(cfg()); P.draw(); b.say('Press “Run the night”. Yellow marks the rush. Keep an eye on what happens after it.'); [R1, R2, R3, R4].forEach(function (r) { r.set('?'); }); }
    fresh();
    ui.loop(b.stage, function (dt) { if (!playing) return; shown += dt * 45; if (shown >= 180) { shown = 180; playing = false; end(); } P.draw(); });
    return { draw: function () { P.draw(); if (shown >= 180) end(); } };
  });

  /* ---------- 8: the feed ---------- */
  ui.bench('feedPeople', function (b) { b.stage.dataset.low = 330;
    var STALLS = [['Dumpling cart', C.yolk, 'circle'], ['Broth bar', C.broth, 'square'], ['Skewer stand', C.onion, 'tri']], PEOPLE = [['Ines', [0, 1, 2]], ['Teo', [1]], ['Mira', [0, 1]], ['Sol', [1, 2]], ['Abel', [0, 1]]];
    var mode = 'pull', notes, holes, writes, reads, flash = [], opened = null;
    function reset() { notes = []; holes = PEOPLE.map(function () { return []; }); writes = reads = 0; flash = []; opened = null; }
    reset();
    function stamp(g, k, x, y, r) { var c = STALLS[k]; g.appendChild(c[2] === 'circle' ? svg('circle', { cx: x, cy: y, r: r, fill: c[1], stroke: C.ink, 'stroke-width': 1.5 }) : c[2] === 'square' ? svg('rect', { x: x - r, y: y - r, width: 2 * r, height: 2 * r, fill: c[1], stroke: C.ink, 'stroke-width': 1.5 }) : svg('path', { d: 'M' + x + ' ' + (y - r) + 'l' + r * 1.1 + ' ' + 2 * r + 'h' + -2.2 * r + 'z', fill: c[1], stroke: C.ink, 'stroke-width': 1.5 })); }
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 420 : 430; }, function (s, W, H) {
      var sw = Math.min(200, W * 0.36), pw = Math.min(330, W * 0.45), px = W - pw - 12, sh = 74, ph = (H - 24) / 5 - 10; function sy(i) { return 20 + i * ((H - 40 - sh) / 2); } function py(i) { return 14 + i * ((H - 24) / 5); }
      PEOPLE.forEach(function (p, i) { p[1].forEach(function (k) { var hot = flash.indexOf(k + '-' + i) >= 0; s.appendChild(svg('path', { d: 'M' + (12 + sw) + ' ' + (sy(k) + sh / 2) + 'C' + (W * 0.5) + ' ' + (sy(k) + sh / 2) + ' ' + (W * 0.48) + ' ' + (py(i) + ph / 2) + ' ' + px + ' ' + (py(i) + ph / 2), fill: 'none', stroke: hot ? C.broth : C.steel, 'stroke-width': hot ? 6 : 3 })); }); });
      function box(x, y, bw, bh, name, aria, fill, act, idx) { var g = svg('g', { 'class': 'hit', tabindex: 0, role: 'button', 'aria-label': aria }); g.appendChild(svg('rect', { x: x, y: y, width: bw, height: bh, fill: fill, stroke: C.ink, 'stroke-width': 3 })); g.appendChild(lb(x + 10, y + 24, name, { c: 'big', s: W < 560 ? 17 : 21 })); function f() { act(); P.draw(); var q = P.svg.querySelectorAll('g.hit')[idx]; if (q && document.activeElement === document.body) q.focus({ preventScroll: true }); } g.addEventListener('click', f); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); s.appendChild(g); return g; }
      STALLS.forEach(function (q, i) { var g = box(12, sy(i), sw, sh, q[0], 'Post from ' + q[0], C.noodle, function () { post(i); }, i), own = notes.filter(function (n) { return n === i; }).length; g.appendChild(lb(46, sy(i) + 54, own + (own === 1 ? ' note' : ' notes'), { s: 14 })); stamp(g, i, 30, sy(i) + 49, 7); });
      PEOPLE.forEach(function (p, i) {
        var g = box(px, py(i), pw, ph, p[0], 'Open the feed of ' + p[0] + ', who follows ' + p[1].map(function (k) { return STALLS[k][0]; }).join(', '), opened === i ? '#F4D484' : '#fff', function () { open(i); }, 3 + i), list = mode === 'push' ? holes[i] : opened === i ? notes.filter(function (n) { return p[1].indexOf(n) >= 0; }) : [];
        var room = Math.floor((pw - 24) / 22); list.slice(-room).forEach(function (k, j) { stamp(g, k, px + 20 + j * 22, py(i) + ph - 17, 7); });
        if (!list.length) g.appendChild(lb(px + 10, py(i) + ph - 11, mode === 'push' ? 'empty' : W < 560 ? 'on request' : 'worked out on request', { c: 'm', s: 14 }));
      });
    });
    P.svg.setAttribute('role', 'group'); P.svg.setAttribute('aria-label', 'Three stalls and five people');
    function post(k) {
      notes.push(k); opened = null; var fans = [];
      if (mode === 'push') { PEOPLE.forEach(function (p, i) { if (p[1].indexOf(k) >= 0) { holes[i].push(k); fans.push(k + '-' + i); } }); writes += fans.length; flash = fans; b.say(STALLS[k][0] + ' posted once. The app wrote ' + fans.length + ' copies, one for each follower. That is a fan-out of ' + fans.length + '.'); }
      else { writes++; flash = []; b.say(STALLS[k][0] + ' posted. One write, into the stall’s own list. Nobody’s feed has changed yet.'); }
      tally();
    }
    function open(i) {
      opened = i; var p = PEOPLE[i];
      if (mode === 'push') { reads++; flash = []; b.say(p[0] + '’s feed was ready in the pigeonhole. One read, however many stalls they follow.'); }
      else { reads += p[1].length; flash = p[1].map(function (k) { return k + '-' + i; }); b.say('To build ' + p[0] + '’s feed the app read ' + p[1].length + (p[1].length === 1 ? ' stall’s list.' : ' stalls’ lists and merged them.') + ' It will do the same again next time.'); }
      tally();
    }
    function tally() { R1.set(String(writes)); R2.set(String(reads)); }
    var R1 = ui.readout('Writes so far'), R2 = ui.readout('Reads so far'); b.outs(R1, R2);
    b.control(ui.choice({ label: 'How feeds are made', value: 'pull', options: [['pull', 'On request'], ['push', 'Pigeonholes']], on: function (v) { mode = v; reset(); tally(); P.draw(); b.say(v === 'push' ? 'Every person has a pigeonhole now. Post something.' : 'Feeds are worked out when somebody opens them. Post something, then open a feed.'); } }));
    b.actions(ui.button('Clear the counters', function () { reset(); tally(); P.draw(); }, 'quiet')); tally(); b.say('Tap a stall to post, then a person to open their feed.');
  });

  ui.bench('feedNumbers', function (b) {
    var D = { notes: 900, fans: 150, online: 4e6, every: 10, follows: 120 }, v = {}, k; for (k in D) v[k] = D[k];
    var P = ui.plot(b.stage, function () { return 270; }, function (s, W, H) {
      var opens = v.online / v.every, pull = opens * v.follows, push = v.notes * v.fans, both = push + opens, max = 10.5, L = 16; function len(n) { return Math.max(4, Math.log10(Math.max(1, n)) / max * (W - 2 * L)); }
      [['Work it out on request', pull, big(pull) + ' list lookups a second', C.broth, 26], ['Pigeonholes', both, big(push) + ' copies written, plus ' + big(opens) + ' quick reads', C.onion, 130]].forEach(function (q) {
        s.appendChild(lb(L, q[4], q[0], { c: 'big', s: 20 })); s.appendChild(svg('rect', { x: L, y: q[4] + 10, width: len(q[1]), height: 34, fill: q[3], stroke: C.ink, 'stroke-width': 2 })); s.appendChild(lb(L, q[4] + 64, q[2], { s: W < 420 ? 14 : 16 }));
      });
      s.appendChild(lb(L, H - 14, 'Each further tenth of the bar means ten times as much.', { c: 'm', s: 14 }));
      var r = pull / both; b.say(r >= 1.15 ? 'Pigeonholes do ' + ui.trim(r, r < 10 ? 1 : 0) + ' times less work here, because feeds are opened far more often than stalls post.' : r <= 0.87 ? 'The answer flipped. With so many notes and followers and so few readers, building feeds on request does ' + ui.trim(1 / r, 1 / r < 10 ? 1 : 0) + ' times less work.' : 'About even. Here you would choose by which side needs to feel quick, reading or posting.');
    }, 'Bar chart comparing work per second of the two methods, on a logarithmic scale');
    function log(key, label, lo, hi, fmt) { var a = Math.log10(lo), z = Math.log10(hi); var NICE = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10];
      function real(x) { var m = Math.pow(10, Math.floor(x + 1e-9)), k = Math.pow(10, x) / m, best = NICE[0]; NICE.forEach(function (q) { if (Math.abs(q - k) < Math.abs(best - k)) best = q; }); return Math.max(1, Math.round(best * m)); } var c = ui.slider({ label: label, min: a, max: z, step: 0.01, value: Math.log10(D[key]), fmt: function (x) { return fmt(real(x)); }, on: function (x) { v[key] = real(x); P.draw(); } }); c.back = function () { c.set(Math.log10(D[key])); }; return c; }
    var all = [log('notes', 'Notes posted per second', 1, 50000, big), log('fans', 'Followers of an average stall', 5, 5000, big), log('online', 'People online', 1000, 5e7, big), log('every', 'Each app refreshes every', 1, 3600, function (n) { return n < 120 ? ui.trim(n, 0) + ' s' : ui.trim(n / 60, 0) + ' min'; }), log('follows', 'Stalls one person follows', 1, 5000, big)]; b.control(all);
    b.actions(ui.button('Reset', function () { for (k in D) v[k] = D[k]; all.forEach(function (c) { c.back(); }); P.draw(); }, 'quiet'));
  });

  ui.bench('feedRush', function (b) {
    var FAMOUS = [[60, 12e6], [130, 3e6], [190, 5e5], [230, 8e4]], cap = 5e5, line = 1e8, surge = false, lossy = false;
    function model() {
      var q = 0, out = [], total = 0;
      for (var t = 0; t < 300; t++) { var add = 900 * 150 * (lossy ? 0.86 : 1) * (surge && t >= 200 && t < 230 ? 8 : 1); FAMOUS.forEach(function (f) { if (f[0] === t && f[1] < line) add += f[1]; }); total += add; q = Math.max(0, q + add - cap); out.push(q / cap); }
      return { d: out, total: total };
    }
    function merges() { /* assumed: a reader follows about three stalls above a million followers, and more as the line drops */ return line >= 1e8 ? 0 : Math.round(3 * Math.sqrt(1e6 / line)); }
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 310 : 370; }, function (s, W, H) {
      var m = model(), L = 54, R = 12, T = 44, B = H - 34, hi = Math.max(10, Math.max.apply(null, m.d) * 1.1); function x(t) { return L + t / 300 * (W - L - R); } function y(v) { return B - v / hi * (B - T); }
      s.appendChild(lb(12, 22, 'How late an ordinary note arrives', { c: 'big', s: 18 }));
      [0, 0.5, 1].forEach(function (f) { s.appendChild(svg('line', { x1: L, x2: W - R, y1: y(hi * f), y2: y(hi * f), stroke: f ? '#DDE8E2' : C.ink, 'stroke-width': f ? 2 : 4 })); s.appendChild(lb(L - 6, y(hi * f) + 5, ui.trim(hi * f, 0) + ' s', { a: 'end', c: 'm' })); });
      if (surge) s.appendChild(svg('rect', { x: x(200), y: T, width: x(230) - x(200), height: B - T, fill: '#F4D484' }));
      s.appendChild(svg('path', { d: 'M' + x(0) + ' ' + B + m.d.map(function (v, t) { return 'L' + x(t) + ' ' + y(v); }).join('') + 'L' + x(299) + ' ' + B + 'Z', fill: C.broth }));
      FAMOUS.forEach(function (f) { var copied = f[1] < line; s.appendChild(svg('line', { x1: x(f[0]), x2: x(f[0]), y1: T, y2: B, stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '4 5' })); s.appendChild(lb(x(f[0]) + 5, T + (f[0] === 230 && W < 560 ? 30 : 12), f[1] >= 1e6 ? f[1] / 1e6 + 'M' : f[1] / 1e3 + 'k', { s: 13 })); s.appendChild(svg('circle', { cx: x(f[0]), cy: B, r: 7, fill: copied ? C.broth : C['onion-l'], stroke: C.ink, 'stroke-width': 2 })); });
      [0, 100, 200, 300].forEach(function (t) { s.appendChild(lb(x(t), H - 10, t + ' s', { a: t === 300 ? 'end' : 'middle', c: 'm' })); });
      var worst = Math.max.apply(null, m.d), g = merges(); R1.set(ui.trim(worst, 1) + ' s', worst > 5 ? 'bad' : ''); R2.set(String(1 + g), g > 12 ? 'bad' : ''); R3.set(big(m.total / 300));
      b.say(line >= 1e8 ? 'Every stall is copied to every follower. One word from the famous stall puts twelve million writes in the queue, and everybody’s notes wait behind them. Lower the line.' : worst > 5 ? 'Better, but a stall below the line still causes a jam. The dots on the axis are red where a post was copied, green where it is mixed in when read.' : g > 12 ? 'Deliveries are smooth, but now nearly every stall counts as famous, and each feed has to mix in ' + g + ' extra lists. You have drifted back towards working it out on request.' : 'That is the balance. Ordinary notes arrive on time, and opening a feed costs one read plus ' + g + (g === 1 ? ' extra list.' : ' extra lists.'));
    }, 'Delivery delay over five minutes with posts from famous stalls marked');
    var R1 = ui.readout('Worst delay for an ordinary note'), R2 = ui.readout('Lists read to open a feed'), R3 = ui.readout('Copies written per second, on average'); b.outs(R1, R2, R3);
    var a = ui.slider({ label: 'A stall counts as famous above', min: 4, max: 8, step: 0.1, value: 8, fmt: function (x) { return x >= 8 ? 'never' : big(Number(Math.pow(10, x).toPrecision(1))) + ' followers'; }, on: function (x) { line = x >= 8 ? 1e8 : Number(Math.pow(10, x).toPrecision(1)); P.draw(); } });
    var c = ui.slider({ label: 'Copies the workers can write per second', min: 2e5, max: 3e6, step: 1e5, value: cap, fmt: big, on: function (x) { cap = x; P.draw(); } });
    var d = ui.toggle({ label: 'A surge of ordinary notes', hint: 'Eight times the usual, seconds 200 to 230', on: function (x) { surge = x; P.draw(); } }), e = ui.toggle({ label: 'Skip some copies for people who follow thousands', hint: 'Assumed to save 14% of ordinary copies', on: function (x) { lossy = x; P.draw(); } }); b.control(a, c, d, e);
    b.actions(ui.button('Reset', function () { cap = 5e5; line = 1e8; surge = lossy = false; a.set(8); c.set(cap); d.set(false); e.set(false); P.draw(); }, 'quiet'));
  });
})(window.LT);
