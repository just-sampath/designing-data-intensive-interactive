/* Benches for tickets 1 to 4: requirements, stopwatches, the rush, the long tail. */
(function (LT) {
  'use strict';
  var ui = LT.ui, S = LT.sim, el = ui.el, svg = ui.svg, lb = ui.label, w = ui.w, dur = ui.dur, C = LT.kitchen.C;

  /* fills that do not depend on colour alone */
  function patterns(s, id) {
    s.appendChild(svg('defs', {},
      svg('pattern', { id: id + 'q', width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('rect', { width: 8, height: 8, fill: '#F3C9C3' }), svg('rect', { width: 4, height: 8, fill: C.broth })),
      svg('pattern', { id: id + 'p', width: 8, height: 8, patternUnits: 'userSpaceOnUse' }, svg('rect', { width: 8, height: 8, fill: C.yolk }), svg('circle', { cx: 4, cy: 4, r: 2, fill: C.ink }))));
  }

  /* ---------- 1: sort the notes ---------- */
  var NOTES = [
    ['Guests can choose broth, toppings and spice level.', 'f', 'That is a feature: something the app does.'],
    ['The menu opens in under a second on a cheap phone, even on Friday at eight.', 'n', 'Performance', 'It describes how quickly, and under what load. The menu itself is the feature.'],
    ['A text goes out when the bowl is ready.', 'f', 'An action the app performs, so it belongs with the features.'],
    ['If the ticket printer dies, no order is lost.', 'n', 'Reliability', 'It says how the system behaves when a part fails.'],
    ['Festival day brings ten times the guests and they wait no longer.', 'n', 'Scalability', 'It is about coping with growth without getting worse.'],
    ['Staff can mark a dish as sold out.', 'f', 'A button and what it does. Functional.'],
    ['A new cook can change the menu in their first week without phoning the owner.', 'n', 'Maintainability', 'It sounds like a feature, but the point is how easy change is for people who did not build it.'],
    ['Friends can split a bill.', 'f', 'Functional: a thing guests can do.'],
    ['Only staff on duty can see guests’ phone numbers.', 'n', 'Security', 'A quality of the whole system. Vital, and outside this chapter.'],
    ['Receipts are kept for as long as tax law demands.', 'n', 'Legal duty', 'Nobody requested it as a feature. The law expects it anyway.']
  ];
  ui.bench('orderSort', function (b) {
    b.inner.classList.add('wide');
    var i = 0, right = 0, lists = {}, bins = {}, card = el('div', { cls: 'note-card' }), wrap = el('div', { cls: 'sorter' });
    function bin(k, t) { lists[k] = el('ul'); return bins[k] = el('div', { cls: 'bin' }, el('h4', {}, t), lists[k]); }
    var acts = el('div', { cls: 'acts' }, ui.button('It does this', function () { drop('f'); }), ui.button('It is this good', function () { drop('n'); }));
    ui.add(wrap, [bin('f', 'What it does'), el('div', { cls: 'deck' }, card, acts), bin('n', 'How well it does it')]);
    b.stage.appendChild(wrap);
    function show() {
      card.style.setProperty('--x', '0px'); card.style.setProperty('--r', (i % 2 ? 1 : -1.2) + 'deg');
      if (i < NOTES.length) { card.textContent = NOTES[i][0]; acts.hidden = false; }
      else {
        card.textContent = 'All ten sorted, ' + right + ' at the first try.'; acts.hidden = true;
        b.say('Look at the right-hand list. Every line is about the whole app and not about one button, and every line is something a designer has to plan for from the start.');
      }
    }
    function drop(k) {
      var n = NOTES[i];
      if (!n) return;
      var ok = n[1] === k; if (ok) right++;
      lists[n[1]].appendChild(el('li', {}, n[1] === 'n' ? el('b', {}, n[2]) : null, n[0]));
      b.say((ok ? 'Yes. ' : 'Other side. ') + n[n.length - 1]);
      i++; show();
    }
    var from = null, dx = 0;
    card.addEventListener('pointerdown', function (e) { if (i >= NOTES.length) return; from = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.classList.add('held'); });
    card.addEventListener('pointermove', function (e) {
      if (from == null) return;
      dx = e.clientX - from; card.style.setProperty('--x', dx + 'px'); card.style.setProperty('--r', dx / 40 + 'deg');
      bins.f.classList.toggle('over', dx < -60); bins.n.classList.toggle('over', dx > 60);
    });
    function up(ok) { if (from == null) return; from = null; card.classList.remove('held'); bins.f.classList.remove('over'); bins.n.classList.remove('over'); if (ok && Math.abs(dx) > 60) drop(dx < 0 ? 'f' : 'n'); else show(); }
    card.addEventListener('pointerup', function () { up(true); }); card.addEventListener('pointercancel', function () { up(false); });
    b.actions(ui.button('Shuffle back and start again', function () { i = 0; right = 0; lists.f.textContent = lists.n.textContent = ''; b.say('Ten notes. Drag, or use the two buttons.'); show(); }, 'quiet'));
    b.say('Ten notes. Drag, or use the two buttons.'); show();
  });

  ui.bench('orderPromise', function (b) {
    b.inner.classList.add('wide');
    var v = { who: '', limit: '', load: '' };
    function sel(key, name, opts) {
      return el('select', { 'aria-label': name, on: { change: function (e) { v[key] = e.target.value; judge(); } } }, el('option', { value: '' }, '...'), opts.map(function (o) { return el('option', { value: o[0] }, o[1]); }));
    }
    var line = el('p', { cls: 'promise' }, 'The menu opens within ', sel('limit', 'time limit', [['no', 'a short time'], ['1', '1 second'], ['0', '0 seconds']]), ' for ',
      sel('who', 'share of guests', [['avg', 'the average guest'], ['half', 'half the guests'], ['99', '99 guests in 100'], ['all', 'every guest, always']]), ' when ',
      sel('load', 'load', [['no', 'things are normal'], ['none', 'the shop is empty'], ['peak', '40 guests a minute are ordering']]));
    b.stage.appendChild(line); b.actions(b.fresh());
    function judge() {
      if (!v.who || !v.limit || !v.load) { b.say('Pick something for each blank.'); return; }
      var p = [];
      if (v.limit === 'no') p.push('Nobody can check “a short time”. Name a number.');
      if (v.limit === '0') p.push('Zero is not possible. Even light needs time to cross a cable.');
      if (v.who === 'avg') p.push('An average can look fine while many guests wait far longer. Ticket 4 shows how.');
      if (v.who === 'half') p.push('Half is a promise about the typical guest. The other half may wait as long as they like.');
      if (v.who === 'all') p.push('One lost packet breaks “always”. You would miss this promise on day one.');
      if (v.load === 'no') p.push('Your normal and mine differ. State the load.');
      if (v.load === 'none') p.push('Being quick in an empty shop tells us little about Friday.');
      b.say(p.length ? p.join(' ') : 'Now it is a requirement. It has a limit, a share of guests and a load, so a test can fail it. This shape has a name, a service level objective, and you will write one in ticket 5.');
    }
    judge();
  });

  /* ---------- 2: stopwatches ---------- */
  ui.bench('clockFollow', function (b) { b.stage.dataset.low = 300;
    var o = { cooks: 2, big: false, lane: false, runner: 0.3 }, pick = 5, rows = [];
    function orders() {
      return [0, 1.1, 2.2, 3.4, 4.5, 5.6, 6.8, 8].map(function (t, i) { var big = o.big && (i === 1 || i === 2); return { at: t, work: big ? 12 : 2, big: big }; });
    }
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 420 : 430; }, function (s, W, H) {
      patterns(s, 'cf');
      rows = S.runList(orders(), { cooks: o.cooks, walk: 0.5, runnerEach: o.runner, ownLane: o.lane && o.cooks > 1 });
      var end = Math.max(16, Math.max.apply(null, rows.map(function (r) { return r.end; })) + 0.5), L = W < 560 ? 34 : 104, R = 16, rowH = (H - 62) / 8;
      function x(t) { return L + t / end * (W - L - R); }
      for (var t = 0; t <= end; t += end > 24 ? 6 : 4) { s.appendChild(svg('line', { x1: x(t), x2: x(t), y1: 14, y2: H - 40, stroke: '#DDE8E2', 'stroke-width': 2 })); s.appendChild(lb(x(t), H - 20, dur(t), { a: !t ? 'start' : x(t) > W - 30 ? 'end' : 'middle', c: 'm' })); }
      rows.forEach(function (r, i) {
        var y = 18 + i * rowH, h = rowH * 0.62, g = svg('g', { tabindex: 0, role: 'button', 'class': 'hit', 'aria-label': 'Order ' + (i + 1) + (r.big ? ', banquet' : '') + ': response time ' + dur(r.total) });
        g.appendChild(svg('rect', { x: 0, y: y - 6, width: W, height: rowH, fill: i === pick ? '#F4D484' : 'transparent' }));
        g.appendChild(lb(10, y + h / 2 + 5, W < 560 ? String(i + 1) : r.big ? 'Banquet ' + (i + 1) : 'Bowl ' + (i + 1), { c: 'big', s: 18 }));
        [[r.at, r.arrive, C.steel], [r.arrive, r.start, 'url(#cfq)'], [r.start, r.cooked, C.onion], [r.cooked, r.leave, 'url(#cfp)'], [r.leave, r.end, C.steel]].forEach(function (q) {
          if (q[1] - q[0] > 0.001) g.appendChild(svg('rect', { x: x(q[0]), y: y, width: Math.max(1, x(q[1]) - x(q[0])), height: h, fill: q[2], stroke: C.ink, 'stroke-width': 1.5 }));
        });
        g.addEventListener('click', function () { pick = i; P.draw(); });
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick = i; P.draw(); var n = P.svg.querySelectorAll('g.hit')[i]; if (n) n.focus(); } });
        s.appendChild(g);
      });
      var small = rows.filter(function (r) { return !r.big; });
      R1.set(dur(S.pct(S.sorted(small.map(function (r) { return r.service; })), 50)));
      R2.set(dur(S.pct(S.sorted(small.map(function (r) { return r.total; })), 50)));
      var worst = Math.max.apply(null, small.map(function (r) { return r.total; })); R3.set(dur(worst), worst > 8 ? 'bad' : '');
      var q = rows[pick];
      b.say('Order ' + (pick + 1) + ': ' + dur(q.net) + w(' walking, ', ' on the network, ') + dur(q.queue) + w(' waiting for a cook, ', ' waiting for a worker, ') + dur(q.service) + w(' being cooked, ', ' of service time, ') + dur(q.pass) + w(' waiting on the pass. ', ' waiting to be sent. ') + w('The guest', 'The client') + ' sees ' + dur(q.total) + '.');
    }, 'Timeline of eight orders split into network, queueing, service and sending');
    function sw(f, dots) { return svg('svg', { viewBox: '0 0 26 16', 'aria-hidden': 'true' }, svg('rect', { x: 1, y: 1, width: 24, height: 14, fill: f, stroke: C.ink, 'stroke-width': 1.5 })); }
    var k1 = el('span'), k2 = el('span'), k3 = el('span'), k4 = el('span');
    ui.live(function () { k1.textContent = w('Walking', 'Network latency'); k2.textContent = w('Waiting for a cook', 'Queueing delay'); k3.textContent = w('Cooking', 'Service time'); k4.textContent = w('Waiting on the pass', 'Queued to be sent'); });
    b.stage.appendChild(el('ul', { cls: 'key' }, el('li', {}, sw(C.steel), k1), el('li', {}, sw('url(#cfq)'), k2), el('li', {}, sw(C.onion), k3), el('li', {}, sw('url(#cfp)'), k4)));
    var R1 = ui.readout(function () { return w('Kitchen’s clock, typical bowl', 'Server-side timing, median'); }), R2 = ui.readout(function () { return w('Guest’s clock, typical bowl', 'Client-side timing, median'); }), R3 = ui.readout(function () { return w('Unluckiest small bowl', 'Slowest small request'); });
    b.outs(R1, R2, R3);
    var cooks = ui.slider({ label: function () { return w('Cooks', 'Workers'); }, min: 1, max: 4, value: 2, on: function (v) { o.cooks = v; P.draw(); } });
    var big = ui.toggle({ label: function () { return w('Two banquet pots', 'Two heavy requests'); }, hint: function () { return 'Orders 2 and 3 take ' + dur(12) + ' each'; }, on: function (v) { o.big = v; pick = 5; P.draw(); } });
    var lane = ui.toggle({ label: function () { return w('One cook takes only big orders', 'Separate pool for heavy requests'); }, hint: 'Needs at least two', on: function (v) { o.lane = v; P.draw(); } });
    var run = ui.slider({ label: function () { return w('Runner’s time per bowl', 'Sending time per reply'); }, min: 0.1, max: 2, step: 0.1, value: 0.3, fmt: dur, on: function (v) { o.runner = v; P.draw(); } });
    b.control(cooks, run, big, lane);
    b.actions(ui.button('Reset', function () { o = { cooks: 2, big: false, lane: false, runner: 0.3 }; pick = 5; cooks.set(2); big.set(false); lane.set(false); run.set(0.3); P.draw(); }, 'quiet'));
    return { draw: P.draw };
  });

  var TROUBLE = [
    ['Fetching from the cellar', 'Page fault', 'An ingredient is not at hand', 'Memory must be read back from disk', 0.15, 0.4, 1.1],
    ['A slip gets lost', 'Lost network packet', 'The order is written out again', 'TCP notices and sends it again', 0.06, 2, 3.5],
    ['Called to the door', 'Context switch', 'The cook steps away for a moment', 'The CPU runs some other process first', 0.3, 0.2, 0.5],
    ['A wobbly shelf', 'Rack vibration', 'Pouring takes longer when things shake', 'A shaking disk has to retry its reads', 0.1, 0.4, 1.4],
    ['Wiping down the stove', 'Garbage collection pause', 'Everything stops until it is clean', 'All threads stop while memory is freed', 0.12, 1, 2.2]
  ];
  ui.bench('clockJitter', function (b) {
    var on = [false, false, false, false, false], seed = 4;
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 250 : 320; }, function (s, W, H) {
      var r = S.rng(seed), t = [], i, j;
      for (i = 0; i < 40; i++) { var x = 2.6 + 0.12 * r(); for (j = 0; j < 5; j++) { var hit = r(), size = r(); if (on[j] && hit < TROUBLE[j][4]) x += TROUBLE[j][5] + size * (TROUBLE[j][6] - TROUBLE[j][5]); } t.push(x); }
      var max = 9, L = 20, R = 20, rad = W < 560 ? 6 : 8, stacks = {};
      function X(v) { return L + (v - 2) / (max - 2) * (W - L - R); }
      s.appendChild(svg('line', { x1: L, x2: W - R, y1: H - 44, y2: H - 44, stroke: C.ink, 'stroke-width': 4 }));
      for (i = 2; i <= 9; i += W < 560 ? 2 : 1) s.appendChild(lb(X(i), H - 20, dur(i), { a: i === 2 ? 'start' : i === 9 ? 'end' : 'middle', c: 'm' }));
      t.forEach(function (v) { var k = Math.round(X(Math.min(v, max)) / (rad * 2.1)); stacks[k] = (stacks[k] || 0) + 1; var per = Math.floor((H - 70) / (rad * 2.1)), n = stacks[k] - 1, col = Math.floor(n / per); s.appendChild(svg('circle', { cx: k * rad * 2.1 + col * rad * 2.1, cy: H - 48 - rad - (n % per) * rad * 2.1, r: rad, fill: v > 3.4 ? C.broth : C.yolk, stroke: C.ink, 'stroke-width': 1.5 })); });
      var q = S.sorted(t); R1.set(dur(q[0])); R2.set(dur(S.pct(q, 50))); R3.set(dur(q[39]), q[39] > 5 ? 'bad' : '');
      var n = on.filter(Boolean).length, late = t.filter(function (v) { return v > 3.4; }).length;
      b.say(!n ? 'Every order takes almost the same time. Real systems never look like this. Add some trouble.' : late + ' of 40 took noticeably longer (dark dots). The work was the same every time. Notice how little the median moves compared with the slowest.');
    }, 'Dot plot of forty response times');
    var R1 = ui.readout('Fastest'), R2 = ui.readout('Median'), R3 = ui.readout('Slowest'); b.outs(R1, R2, R3);
    var sws = TROUBLE.map(function (q, i) { return ui.toggle({ label: function () { return w(q[0], q[1]); }, hint: function () { return w(q[2], q[3]); }, on: function (v) { on[i] = v; P.draw(); } }); });
    b.control(sws);
    b.actions(ui.button('Send forty more', function () { seed++; P.draw(); }), ui.button('Reset', function () { on = on.map(function () { return false; }); sws.forEach(function (q) { q.set(false); }); seed = 4; P.draw(); }, 'quiet'));
    return { draw: P.draw };
  });

  /* ---------- 3: the rush ---------- */
  ui.bench('rushGuess', function (b) {
    var N = 21, guess = [], cooks = 2, cv = 0.9, got = null, cur = 10, TOP = 24, geo = null, LEVELS = [10, 20, 30, 40, 50, 60, 70, 80, 85, 90, 95, 97];
    function clear() { guess = []; for (var i = 0; i < N; i++) guess.push(null); got = null; }
    clear();
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 330 : 440; }, function (s, W, H) {
      var L = 58, R = 18, T = 20, B = 58;
      geo = { L: L, W: W - L - R, T: T, H: H - T - B };
      function x(p) { return L + p / 100 * geo.W; } function y(v) { return T + geo.H - Math.min(TOP, v) / TOP * geo.H; }
      [0, 6, 12, 18, 24].forEach(function (v) { s.appendChild(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: v ? '#DDE8E2' : C.ink, 'stroke-width': v ? 2 : 4 })); s.appendChild(lb(L - 8, y(v) + 5, dur(v), { a: 'end', c: 'm', s: 13 })); });
      [0, 25, 50, 75, 100].forEach(function (p) { s.appendChild(lb(x(p), H - 34, p + '%', { a: p === 100 ? 'end' : 'middle', c: 'm' })); });
      s.appendChild(lb(x(50), H - 10, w('How busy the cooks are', 'Utilisation of the workers'), { a: 'middle' }));
      s.appendChild(lb(L + 10, T + 16, w('Average wait', 'Average response time'), {}));
      s.appendChild(svg('line', { x1: x(100), x2: x(100), y1: T, y2: T + geo.H, stroke: C.broth, 'stroke-width': 3, 'stroke-dasharray': '8 7' }));
      var d = '', any = false; guess.forEach(function (v, i) { if (v != null) { d += (any ? 'L' : 'M') + x(i * 5) + ' ' + y(v); any = true; } });
      if (any) s.appendChild(svg('path', { d: d, fill: 'none', stroke: C.yolk, 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      else s.appendChild(lb(x(50), T + geo.H * 0.55, 'Draw your line here', { a: 'middle', c: 'big', s: W < 560 ? 26 : 38 }));
      if (document.activeElement === P0()) s.appendChild(svg('circle', { cx: x(cur * 5), cy: y(guess[cur] == null ? 2 : guess[cur]), r: 11, fill: 'none', stroke: C.ink, 'stroke-width': 4 }));
      if (got) {
        s.appendChild(svg('path', { d: got.map(function (q, i) { return (i ? 'L' : 'M') + x(q[0]) + ' ' + y(q[1]); }).join(''), fill: 'none', stroke: C.broth, 'stroke-width': 5, 'stroke-linejoin': 'round' }));
        got.forEach(function (q) { s.appendChild(q[1] > TOP ? svg('path', { d: 'M' + (x(q[0]) - 8) + ' ' + (T + 12) + 'l8 -14 8 14z', fill: C.broth }) : svg('circle', { cx: x(q[0]), cy: y(q[1]), r: 6.5, fill: C.broth, stroke: '#fff', 'stroke-width': 2 })); });
      }
    }, 'Chart of average wait against how busy the kitchen is. With the keyboard, left and right choose a level, up and down set your guess.');
    function P0() { return P && P.svg; }
    P.svg.classList.add('draw'); P.svg.setAttribute('tabindex', '0'); P.svg.setAttribute('role', 'application');
    var last = null, down = false;
    function put(e) {
      var r = P.svg.getBoundingClientRect(), i = Math.round((e.clientX - r.left - geo.L) / geo.W * (N - 1)), v = Math.max(0, Math.min(TOP, (geo.T + geo.H - (e.clientY - r.top)) / geo.H * TOP));
      i = Math.max(0, Math.min(N - 1, i));
      if (last && last[0] !== i) { var a = last[0], st = i > a ? 1 : -1; for (var j = a + st; j !== i + st; j += st) guess[j] = last[1] + (v - last[1]) * (j - a) / (i - a); } else guess[i] = v;
      last = [i, v]; P.draw();
    }
    P.svg.addEventListener('pointerdown', function (e) { down = true; last = null; if (got) clear(); P.svg.setPointerCapture(e.pointerId); put(e); });
    P.svg.addEventListener('pointermove', function (e) { if (down) { (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(put); } });
    ['pointerup', 'pointercancel'].forEach(function (n) { P.svg.addEventListener(n, function () { if (down && n === 'pointerup' && !got) b.say('Good. Now run the kitchen.'); down = false; }); });
    P.svg.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault(); var v = guess[cur]; cur = Math.max(0, Math.min(N - 1, cur + d[0]));
      if (d[1]) guess[cur] = Math.max(0, Math.min(TOP, (guess[cur] == null ? 2 : guess[cur]) + d[1])); else if (guess[cur] == null && v != null) guess[cur] = v;
      P.draw(); b.say(cur * 5 + '% busy: your guess is ' + (guess[cur] == null ? 'not set' : dur(guess[cur])) + '.');
    });
    P.svg.addEventListener('focus', P.draw); P.svg.addEventListener('blur', P.draw);
    function run() {
      got = LEVELS.map(function (p) { return [p, S.mean(S.runQueue({ rate: p / 100 * cooks / 2, cooks: cooks, mean: 2, cv: cv, n: 5000, seed: 12 }).map(function (o) { return o.total; }))]; });
      var a = got[4][1], z = got[9][1], g5 = guess[10], g9 = guess[18]; P.draw();
      R1.set(dur(a)); R2.set(dur(z), z > a * 2 ? 'bad' : ''); R3.set(ui.trim(got[10][1] / a, 1) + '×');
      var t = 'Going from half busy to 90% busy multiplied the wait by ' + ui.trim(z / a, 1) + '. The bowls themselves still take ' + dur(2) + '. ';
      if (g5 != null && g9 != null) t += g9 < z * 0.6 ? 'Your line was too hopeful at the busy end, which is the usual guess: most people draw a gentle slope.' : g5 > a * 2.2 ? 'You expected trouble early. In fact the first half is nearly free.' : g9 > z * 1.7 ? 'You were gloomier than the kitchen. The wall is real, but a little further right.' : 'Your line was close. You have queued before.';
      else t += 'Draw a guess before the next run and see how your instinct does.';
      b.say(t);
    }
    var R1 = ui.readout('Wait at 50% busy'), R2 = ui.readout('Wait at 90% busy'), R3 = ui.readout('95% compared with 50%'); [R1, R2, R3].forEach(function (r) { r.set('?'); });
    b.outs(R1, R2, R3);
    var cc = ui.choice({ label: function () { return w('Cooks', 'Workers'); }, value: '2', options: [['1', '1'], ['2', '2'], ['4', '4'], ['8', '8']], on: function (v) { cooks = Number(v); if (got) run(); } });
    var vv = ui.choice({ label: 'Order sizes', value: '0.9', options: [['0', 'All the same'], ['0.9', 'Mixed'], ['1.8', 'Wild']], on: function (v) { cv = Number(v); if (got) run(); } });
    b.control(cc, vv);
    b.actions(ui.button('Run the kitchen', run), ui.button('Clear', function () { clear(); [R1, R2, R3].forEach(function (r) { r.set('?'); }); P.draw(); b.say('Draw a line from left to right: how long do people wait at each level?'); }, 'quiet'));
    b.say('Draw a line from left to right: how long do people wait at each level?');
    return { draw: function () { P.draw(); if (got) run(); } };
  });

  ui.bench('rushLive', function (b) {
    var cv = el('canvas', { style: 'width:100%;height:clamp(300px,46vh,480px);background:' + C.broth, 'aria-hidden': 'true' }), rate = 1, cooks = 3, L, V, log = [], tick = 0;
    b.stage.appendChild(cv);
    function fresh() { L = new S.Live({ rate: rate, cooks: cooks, mean: 2, cv: 0.8, seed: 9, keep: 200, max: 150 }); L.step(200); V = new LT.kitchen.View(cv, L, { right: 20 }); log = [[L.now, L.served]]; }
    function show() {
      log.push([L.now, L.served]); while (log.length > 2 && L.now - log[0][0] > 40) log.shift();
      var span = L.now - log[0][0], out = span > 8 ? (L.served - log[0][1]) / span : Math.min(rate, cooks / 2), busy = rate * 2 / cooks;
      R1.set(ui.rate(rate)); R2.set(ui.rate(out)); R3.set(String(L.queue.length) + (L.queue.length >= 150 ? '+' : ''), L.queue.length > 20 ? 'bad' : ''); R4.set(dur(V.p50 || 0), V.p50 > 10 ? 'bad' : '');
      b.say(busy > 1 ? 'More work arrives than ' + cooks + w(' cooks', ' workers') + ' can finish. Bowls leave at the maximum of about ' + ui.rate(cooks / 2) + ', and every extra guest simply joins the line.' : busy > 0.85 ? ui.trim(busy * 100, 0) + '% busy. The kitchen keeps up, just. Small bunches of guests leave long lines behind them.' : ui.trim(busy * 100, 0) + '% busy. Bowls leave as fast as orders arrive, and the line clears itself.');
    }
    var R1 = ui.readout(function () { return w('Guests arriving', 'Requests arriving'); }), R2 = ui.readout(function () { return w('Bowls leaving', 'Throughput'); }), R3 = ui.readout(function () { return w('People in line', 'Queue length'); }), R4 = ui.readout('Median wait lately');
    b.outs(R1, R2, R3, R4);
    function jump() { if (ui.still.matches) { fresh(); L.step(120); log.push([L.now, L.served]); L.step(40); V.paint(0); show(); } }
    var r = ui.slider({ label: function () { return w('Guests arriving', 'Requests arriving'); }, min: 0.3, max: 3, step: 0.1, value: 1, fmt: ui.rate, on: function (v) { rate = v; L.setRate(v); log = [[L.now, L.served]]; jump(); } });
    var c = ui.slider({ label: function () { return w('Cooks', 'Workers'); }, min: 1, max: 6, value: 3, on: function (v) { cooks = v; L.setCooks(v); log = [[L.now, L.served]]; jump(); } });
    b.control(r, c); b.actions(ui.button('Send everyone home', function () { r.set(1); c.set(3); rate = 1; cooks = 3; fresh(); V.paint(0); show(); }, 'quiet'));
    fresh(); ui.loop(cv, function (dt) { L.step(dt * 4); V.paint(dt); if (tick++ % 30 === 0) show(); });
    new ResizeObserver(function () { V.paint(0); show(); }).observe(cv);
    return { draw: show };
  });

  /* ---------- 4: the long tail ---------- */
  function tonight() {
    var r = S.rng(31), free = [0, 0, 0, 0, 0, 0], t = 0, out = [], i, j;
    for (i = 0; i < 200; i++) {
      t += S.expo(r, 1.15); var stamps = Math.floor(S.expo(r, 9)), work = S.skewed(r, 2 + 0.13 * stamps, 0.38), k = 0;
      for (j = 1; j < 6; j++) if (free[j] < free[k]) k = j;
      var st = Math.max(t, free[k]); free[k] = st + work; out.push({ id: i, stamps: stamps, total: st + work - t + 0.6 });
    }
    return out;
  }
  LT.tonight = tonight;
  ui.bench('tailNoodles', function (b) {
    var cv = el('canvas', { style: 'width:100%;height:clamp(320px,52vh,560px);background:' + C.broth + ';touch-action:pan-y;cursor:ew-resize', 'aria-hidden': 'true' }), data, isSorted, spilt, reg, at = 95, t = 0, busyUntil = 0;
    b.stage.appendChild(cv);
    function reset() { data = tonight(); isSorted = false; spilt = 0; reg = false; place(true); }
    function place(now) {
      var order = data.slice(); if (isSorted) order.sort(function (a, q) { return a.total - q.total; }); else order.sort(function (a, q) { return a.id - q.id; });
      order.forEach(function (o, i) { o.to = i; if (now || o.x == null || ui.still.matches) o.x = i; });
    }
    function paint(dt) {
      t += dt || 0; var f = LT.kitchen.fit(cv), g = f.g, W = f.w, H = f.h; if (W < 100) return;
      var L = 16, R = 16, gap = (W - L - R) / 200, top = 22, floor = H - 40, px = (floor - top) / 13;
      LT.kitchen.rod(g, 8, W - 8, top);
      var rank = Math.ceil(at / 100 * 200) - 1;
      data.forEach(function (o) {
        o.x += (o.to - o.x) * (dt ? Math.min(1, dt * 7) : 1);
        var past = isSorted && o.to > rank, star = reg && o.stamps >= 20, x = L + (o.x + 0.5) * gap;
        LT.kitchen.strand(g, x, top, o.total * px, floor, Math.max(1.3, gap * 0.62), o.id * 2.1, t, star ? C['onion-l'] : past ? '#fff' : C.noodle, null);
        if (star) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, Math.min(floor, top + o.total * px) + 7, Math.max(3, gap * 0.45), 0, 7); g.fill(); }
      });
      if (isSorted) {
        var s = S.sorted(data.map(function (o) { return o.total; })), cx = L + (rank + 1) * gap, v = s[rank], y = Math.min(floor, top + v * px);
        g.strokeStyle = C.ink; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 5, 6); g.lineTo(cx - 1, H - 8); g.moveTo(cx + 9, 6); g.lineTo(cx + 3, H - 8); g.stroke();
        g.font = '400 22px Ranchers, Impact, sans-serif'; var tx = 'p' + at + ' = ' + dur(v), tw = g.measureText(tx).width + 20, lx = Math.max(6, cx - tw - 12);
        y = Math.max(y, 60); g.fillStyle = C.ink; g.fillRect(lx, y - 18, tw, 34); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(tx, lx + 10, y);
      }
    }
    function tell() {
      var s = S.sorted(data.map(function (o) { return o.total; })), m = S.mean(s), rank = Math.ceil(at / 100 * 200);
      R1.set(dur(m)); R2.set(dur(S.pct(s, 50))); R3.set(dur(S.pct(s, 95))); R4.set(dur(S.pct(s, 99)));
      var x = spilt ? 'Each spilled pot added one ' + dur(60) + ' wait. The mean jumped, and the median has hardly moved. ' : '';
      if (reg) { var slow = data.slice().sort(function (a, q) { return q.total - a.total; }).slice(0, 20), k = slow.filter(function (o) { return o.stamps >= 20; }).length, all = data.filter(function (o) { return o.stamps >= 20; }).length; x = 'Regulars (green, with a white tip) are ' + all + ' of 200 guests, but ' + k + ' of the 20 slowest. Bigger orders, longer waits. '; }
      b.say(x + (isSorted ? 'At p' + at + ': ' + rank + ' of 200 waited ' + dur(s[rank - 1]) + ' or less, ' + (200 - rank) + ' waited longer.' + (at > 99 ? ' With only 200 guests this is just the single worst wait. You need thousands of orders before p99.9 means much.' : '') : 'In the order they were served it is hard to see anything. Sort them.'));
    }
    function all() { place(); if (ui.still.matches) paint(0); tell(); }
    var R1 = ui.readout('Mean'), R2 = ui.readout('Median (p50)'), R3 = ui.readout('p95'), R4 = ui.readout('p99'); b.outs(R1, R2, R3, R4);
    var sl = ui.slider({ label: 'Chopsticks at percentile', min: 1, max: 100, step: 0.5, value: 95, fmt: function (v) { return 'p' + v; }, on: function (v) { at = v; isSorted = true; sb.set(true); all(); } });
    var sb = ui.toggle({ label: 'Sort by length', on: function (v) { isSorted = v; all(); } }), rb = ui.toggle({ label: 'Colour in the regulars', hint: 'Guests with 20 or more stamps on their card', on: function (v) { reg = v; all(); } });
    b.control(sl, sb, rb);
    b.actions(ui.button('Spill a pot', function () { if (spilt < 3) { data[90 + spilt * 7].total = 60; spilt++; } all(); }), ui.button('Reset', function () { reset(); sb.set(false); rb.set(false); sl.set(95); at = 95; all(); }, 'quiet'));
    var held = false; function drag(e) { var r = cv.getBoundingClientRect(), p = Math.max(1, Math.min(100, Math.round((e.clientX - r.left - 16) / (r.width - 32) * 200) / 2)); at = p; sl.set(p); isSorted = true; sb.set(true); all(); }
    cv.addEventListener('pointerdown', function (e) { held = true; cv.setPointerCapture(e.pointerId); drag(e); }); cv.addEventListener('pointermove', function (e) { if (held) drag(e); }); ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { held = false; }); });
    reset(); tell(); ui.loop(cv, function (dt) { paint(dt); }); new ResizeObserver(function () { paint(0); }).observe(cv);
    return { draw: function () { tell(); paint(0); } };
  });

  ui.bench('tailSoldOut', function (b) {
    var clean = false, data = [], r = S.rng(77), i;
    for (i = 0; i < 4000; i++) { var gone = r() < 0.16, t = gone ? 0.4 + r() * 0.9 : S.skewed(r, 4.6, 0.55) + 0.5; data.push({ t: t, gone: gone, buy: !gone && r() < Math.max(0.06, 0.36 - 0.022 * t) }); }
    var E = [0, 1.5, 3, 5, 8, 1e9];
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 300 : 380; }, function (s, W, H) {
      var rows = E.slice(1).map(function (hi, i) { var g = data.filter(function (d) { return d.t >= E[i] && d.t < hi && !(clean && d.gone); }); return { n: g.length, p: g.length ? g.filter(function (d) { return d.buy; }).length / g.length : 0 }; });
      var bw = (W - 24) / 5, h = H - 96;
      rows.forEach(function (q, i) {
        var x = 12 + i * bw, y = 40 + h - q.p / 0.4 * h;
        s.appendChild(svg('rect', { x: x + 6, y: Math.min(y, 40 + h - 3), width: bw - 12, height: Math.max(3, 40 + h - y), fill: i === 0 ? C.broth : C.onion }));
        s.appendChild(lb(x + bw / 2, y - 10, q.n ? ui.trim(q.p * 100, 0) + '%' : 'none', { a: 'middle', c: 'big', s: 22 }));
        var a = i === 0 ? 'under 150 ms' : i === 4 ? 'over 800 ms' : null;
        if (W < 560 && a) { s.appendChild(lb(x + bw / 2, H - 38, a.split(' ')[0], { a: 'middle', s: 13 })); s.appendChild(lb(x + bw / 2, H - 22, a.split(' ').slice(1).join(' '), { a: 'middle', s: 13 })); }
        else s.appendChild(lb(x + bw / 2, H - 30, a || (W < 560 ? 'to ' + E[i + 1] * 100 : 'up to ' + E[i + 1] * 100 + ' ms'), { a: 'middle', s: W < 560 ? 13 : 14 }));
        if (W >= 560) s.appendChild(lb(x + bw / 2, H - 10, q.n + ' visits', { a: 'middle', c: 'm', s: 13 }));
      });
      s.appendChild(lb(12, 22, 'Share of visits that end in an order, by page load time', { s: W < 560 ? 13 : 15 }));
      b.say(clean ? 'With “sold out” pages removed, faster pages do sell more, and the slope is modest. The strange result was never about speed.' : 'The very fastest pages sell almost nothing. Would you slow the site down? Those pages are fast because they only say “sold out”. Leave them out.');
    }, 'Bar chart of order rate by load time');
    b.control(ui.toggle({ label: 'Leave out the “sold out” pages', on: function (v) { clean = v; P.draw(); } })); b.actions(b.fresh());
    return { draw: P.draw };
  });
})(window.LT);
