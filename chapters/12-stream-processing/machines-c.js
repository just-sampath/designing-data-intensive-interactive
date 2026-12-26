/* Machines for reel C, working the stream, and reel D, surviving the night. */
(function () {
  'use strict';
  var K = window.KIT, S = window.SIM, h = K.h, s = K.s, many = K.many;
  function show(box, list) { K.clear(box); K.dials(list).forEach(function (d) { box.appendChild(d); }); }
  function redraw(el, f) { if ('ResizeObserver' in window) { var w = 0; new ResizeObserver(function () { if (el.isConnected && el.clientWidth && el.clientWidth !== w) { w = el.clientWidth; f(); } }).observe(el); } else requestAnimationFrame(f); }
  function svg(box, H, label) { var W = Math.max(270, box.clientWidth || 600), g = s('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, role: 'img', 'aria-label': label }); K.clear(box).appendChild(g); g.W = W; return g; }

  /* 11a. night buses: filed by ride or by counting */
  K.rig('buses', { name: 'Where to send the extra bus', shell: 'butter',
    tryit: 'Eight night buses count who gets on. You have one extra bus and send it out in the busiest half hour. Play the night with live counts. Then let the buses report only when they are back at the depot, and look at both charts again.',
    notice: 'It is the same night in every run, with the same passengers. The lower chart never changes its mind about it. The upper one describes how the counts travelled, and calls that the night.',
    build: function (c) {
      var o = { send: 'live', off: false, again: false }, r, now = S.SPAN, box = h('div', { 'class': 'scr charts' }), a = h('div'), b = h('div');
      box.appendChild(h('p', { 'class': 'chart-name' }, 'Filed by when the count was processed')); box.appendChild(a); box.appendChild(h('p', { 'class': 'chart-name' }, 'Filed by when the passenger got on')); box.appendChild(b);
      function clock(m) { m = (1200 + Math.round(m)) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
      function top(d) { var k = 0; d.forEach(function (v, i) { if (v > d[k]) k = i; }); return k; }
      function chart(el, d, label) {
        var H = 112, g = svg(el, H, label), max = Math.max(100, d[top(d)]), bw = (g.W - 4) / d.length, k = top(d);
        d.forEach(function (v, i) { if (v) g.appendChild(s('rect', { x: 2 + i * bw + 1, y: 88 - v / max * 70, width: Math.max(2, bw - 2), height: v / max * 70, 'class': i === k ? 'f-pink' : 'f-butter' })); if (i % (g.W < 420 ? 8 : 4) === 0) g.appendChild(s('text', { x: 2 + i * bw, y: 106, 'class': 'st' }, clock(i * S.BIN))); });
        g.appendChild(s('path', { d: 'M2 88H' + (g.W - 2), 'class': 'axis' })); if (d[k]) g.appendChild(s('text', { x: Math.min(g.W - 2, Math.max(20, 2 + (k + .5) * bw)), y: 13, 'class': 'st-b', 'text-anchor': k > 24 ? 'end' : 'middle' }, String(d[k])));
        if (now < S.SPAN) g.appendChild(s('path', { d: 'M' + (2 + now / S.SPAN * (g.W - 4)) + ' 4V88', 'class': 'clock-line' }));
      }
      function draw() { var d = r.bins(now); chart(a, d.byProc, 'Passengers per half hour by processing time'); chart(b, d.byRide, 'Passengers per half hour by event time'); }
      function word() {
        var d = r.bins(S.SPAN), p = clock(top(d.byProc) * S.BIN), q = clock(top(d.byRide) * S.BIN);
        c.tell(p === q ? 'Both charts put the rush at ' + q + '. With so little delay you would never notice which clock was used.' : '<b>The upper chart sends your extra bus out at ' + p + '.</b> The crowd was at the bus stops at ' + q + '. ' + (o.again ? 'You read the night again in the morning, and the wall clock says morning.' : o.off && o.send === 'live' ? 'The counts from the hour the processor was down were all handled right after it came back.' : 'That is when the reports came in.'));
      }
      var loop = c.loop(90, function () { now += 10; if (now >= S.SPAN) { now = S.SPAN; draw(); word(); return false; } draw(); var x = r.at(now); c.tell(clock(now) + '. ' + x.rode + ' people have got on so far, ' + x.counted + ' are counted.' + (x.rode - x.counted > 20 ? ' The rest are known to a bus, but not to you.' : '')); });
      function change() { loop.stop(); now = S.SPAN; r = S.buses(o); draw(); word(); }
      c.body.appendChild(box);
      c.body.appendChild(h('div', { 'class': 'panel panel-wrap' }, K.pick({ label: 'The buses report', value: 'live', options: [['live', 'At once'], ['stop', 'Every 45 minutes, at the terminus'], ['depot', 'Back at the depot']], on: function (v) { o.send = v; change(); } }).el,
        h('div', { 'class': 'row' }, loop.button('Play the night', 'Pause', function () { if (now >= S.SPAN) now = 0; }), K.flip({ label: 'Processor down from 00:00 to 01:00', value: false, on: function (v) { o.off = v; change(); } }).el, K.flip({ label: 'Count it all again at 09:00', value: false, on: function (v) { o.again = v; change(); } }).el)));
      r = S.buses(o); redraw(a, draw); word();
    } });

  /* 11b. three timestamps */
  K.rig('fix', { name: 'The clock corrector', shell: 'white',
    tryit: 'A fox walks past a trail camera at 12:00 exactly. The camera’s clock is wrong and nobody comes to collect its pictures for a while. Turn the knobs and see whether you can still work out when the fox came by.',
    build: function (c) {
      var o = { at: 720, skew: 90, wait: 45, net: 1, moved: 0 }, view = h('div', { 'class': 'scr stamps' });
      function clock(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
      function draw() {
        var r = S.fixClock(o); K.clear(view);
        [['1', 'Camera’s clock, picture taken', r.event], ['2', 'Camera’s clock, picture sent', r.sent], ['3', 'Receiver’s clock, picture received', r.received]].forEach(function (x) { view.appendChild(h('div', { 'class': 'stamp' }, h('span', { 'class': 'stamp-n' }, x[0]), h('b', {}, clock(x[2])), h('span', {}, x[1]))); });
        view.appendChild(h('p', { 'class': 'sum' }, 'Clock error: ' + clock(r.received) + ' minus ' + clock(r.sent) + ' is ' + (r.offset < 0 ? '−' : '') + Math.abs(Math.round(r.offset)) + ' min. Corrected time: ' + clock(r.event) + (r.offset < 0 ? ' minus ' : ' plus ') + Math.abs(Math.round(r.offset)) + ' min is '+ clock(r.guess) + '.'));
        var e = Math.round(r.guess - o.at); c.tell(Math.abs(e) <= 1 ? 'Close enough: off by ' + many(Math.abs(e), 'minute') + ', which is just the time the transfer took.' : 'Off by ' + Math.abs(e) + ' minutes. ' + (o.moved ? 'The clock was changed between the picture and the upload, so the error measured at upload is not the error it had when the fox came by.' : 'The slow transfer is being mistaken for clock error.'));
      }
      c.body.appendChild(view);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Camera clock is off by', min: -180, max: 180, step: 15, value: 90, show: function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' min'; }, on: function (v) { o.skew = v; if (o.moved) o.moved = -v || 30; draw(); } }).el, K.knob({ label: 'Collected after', min: 0, max: 240, step: 15, value: 45, show: function (v) { return v + ' min'; }, on: function (v) { o.wait = v; draw(); } }).el, K.knob({ label: 'Transfer takes', values: [0, 1, 5, 20], value: 1, show: function (v) { return v + ' min'; }, on: function (v) { o.net = v; draw(); } }).el, K.flip({ label: 'A ranger sets the clock right before the upload', value: false, on: function (v) { o.moved = v ? -o.skew || 30 : 0; draw(); } }).el)); draw();
    } });

  /* 12. watermarks */
  K.rig('marks', { name: 'Closing the bar', shell: 'pink',
    tryit: 'Three festival gates send ticket scans. You publish a count for every ten second bar. Play it, then find the smallest wait that misses nothing. Then let South lose its signal.',
    notice: 'The pink watermark says “I believe everything older than this has arrived”. It is a guess you tune. Wait longer and you miss less, but every answer comes later.',
    build: function (c) {
      var o = { slack: 2, offline: false, skipIdle: false, policy: 'drop' }, r, f, box = h('div', { 'class': 'scr' }), nums = h('div', { 'class': 'dials' });
      function calc() { r = S.marks(o); show(nums, [[r.wait + ' s', 'average wait after a bar ends'], [r.wrongFirst + ' of 6', 'first answers were too low'], o.policy === 'drop' ? [r.dropped, 'scans thrown away'] : [r.fixes, 'corrections sent']]); }
      function draw() {
        var fr = r.frames[f], H = 236, g = svg(box, H, 'Scans by event time with the watermark at ' + Math.round(fr.wm) + ' seconds'), T = 74, L = 50, x = function (t) { return L + Math.min(T, Math.max(0, t)) / T * (g.W - L - 6); };
        fr.win.forEach(function (w, i) {
          var a = x(i * 10), b = x(i * 10 + 10); g.appendChild(s('rect', { x: a + 1.5, y: 4, width: b - a - 3, height: 46, rx: 5, 'class': 'bar-box ' + (w.open ? 'bar-open' : w.fixes ? 'bar-fixed' : w.count < r.windows[i].truth && o.policy === 'drop' && w.late ? 'bar-short' : 'bar-shut') }));
          g.appendChild(s('text', { x: (a + b) / 2, y: 26, 'class': 'st-b', 'text-anchor': 'middle' }, String(w.count))); g.appendChild(s('text', { x: (a + b) / 2, y: 43, 'class': 'st', 'text-anchor': 'middle' }, w.open ? 'open' : w.fixes ? 'fixed' : 'sent'));
          g.appendChild(s('path', { d: 'M' + b + ' 54V' + (H - 24), 'class': 'axis' })); g.appendChild(s('text', { x: b, y: H - 8, 'class': 'st', 'text-anchor': 'middle' }, (i + 1) * 10 + ''));
        });
        S.GATES.forEach(function (n, i) { g.appendChild(s('text', { x: 0, y: 88 + i * 46, 'class': 'st' }, n)); g.appendChild(s('path', { d: 'M' + L + ' ' + (84 + i * 46) + 'H' + g.W, 'class': 'axis' })); });
        for (var k = 0; k < fr.seen; k++) { var e = r.events[k]; if (e.e > T) continue; var cx = x(e.e), cy = 84 + e.g * 46; if (e.fate === 'dropped') g.appendChild(s('path', { d: 'M' + (cx - 5) + ' ' + (cy - 5) + 'l10 10m0 -10l-10 10', 'class': 'cross' })); else g.appendChild(s('circle', { cx: cx, cy: cy, r: e.fate === 'fixed' ? 6 : 4.5, 'class': e.fate === 'fixed' ? 'ring' : 'f-butter' })); }
        if (fr.wm > 0) { g.appendChild(s('rect', { x: L, y: 58, width: Math.max(0, x(fr.wm) - L), height: H - 82, 'class': 'wm-shade' })); g.appendChild(s('path', { d: 'M' + x(fr.wm) + ' 54V' + (H - 22), 'class': 'wm' })); }
        g.appendChild(s('path', { d: 'M' + x(fr.now) + ' 54V' + (H - 22), 'class': 'clock-line' }));
      }
      function word() {
        c.tell((r.dropped ? '<b>' + many(r.dropped, 'scan') + ' came after their bar was sent and were thrown away.</b> ' : r.fixes ? many(r.fixes, 'late scan') + ' forced a corrected count. Every total ends up right, but whoever read the first version saw a wrong one. ' : 'Nothing was missed. ') + 'On average you published ' + r.wait + ' s after a bar ended.' + (o.offline ? o.skipIdle ? ' You stopped waiting for South, so bars close on time and South’s scans all turn up late.' : ' While South is silent the watermark cannot move, so every gate’s results wait for South.' : ''));
      }
      var loop = c.loop(70, function () { f++; if (f >= r.frames.length - 1 || r.frames[f].now > 100) { f = r.frames.length - 1; draw(); word(); return false; } draw(); });
      function change() { loop.stop(); calc(); f = r.frames.length - 1; draw(); word(); }
      c.body.appendChild(h('div', { 'class': 'legend' }, h('span', { 'class': 'lg lg-dot' }, 'scan'), h('span', { 'class': 'lg lg-x' }, 'too late, dropped'), h('span', { 'class': 'lg lg-ring' }, 'late, corrected'), h('span', { 'class': 'lg lg-wm' }, 'watermark'), h('span', { 'class': 'lg lg-now' }, 'time now')));
      c.body.appendChild(box); c.body.appendChild(nums);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Wait for stragglers', min: 0, max: 20, value: 2, show: function (v) { return v + ' s'; }, on: function (v) { o.slack = v; change(); } }).el,
        h('div', { 'class': 'stack' }, K.pick({ label: 'A scan arrives after its bar was sent', value: 'drop', options: [['drop', 'Drop and count it'], ['fix', 'Send a correction']], on: function (v) { o.policy = v; change(); } }).el, h('div', { 'class': 'row' }, loop.button('Play', 'Pause', function () { if (f >= r.frames.length - 1) f = 0; }), K.flip({ label: 'South loses signal', value: false, on: function (v) { o.offline = v; change(); } }).el, K.flip({ label: 'Stop waiting for silent gates', value: false, on: function (v) { o.skipIdle = v; change(); } }).el))));
      calc(); f = 0; redraw(box, draw); c.tell('Press Play to watch the scans arrive.');
    } });

  /* 13. windows */
  K.rig('slicer', { name: 'The slicer', shell: 'white',
    tryit: 'Draw events straight onto the timeline with a finger, pen or mouse. Draw over an event to erase it. Then switch between the four ways of slicing. With a keyboard: arrows move the cursor, Space adds or removes.',
    build: function (c) {
      var ts = [3, 4, 6, 7, 13, 14, 17, 18, 19, 22, 38, 39, 41, 42, 43, 55], o = { type: 'tumbling', size: 10, hop: 5, gap: 5 }, cur = 10, box = h('div', { 'class': 'scr slicer' }), strip = h('div', { 'class': 'draw-strip', role: 'slider', tabindex: 0, 'aria-label': 'Timeline cursor, minute', 'aria-valuemin': 0, 'aria-valuemax': 59 }), out = h('div', { 'class': 'slices' }), knobs = {};
      var why = { tumbling: 'Fixed length, no overlap, every event in exactly one slice. To find the slice, round the time down. State: one counter per slice.', hopping: 'Fixed length, a new slice starts every hop, so slices overlap and smooth the line. Build it by adding up small tumbling slices.', sliding: 'No fixed edges. Each event is grouped with everything up to one window length before it. State: the events themselves, kept in time order until they expire.', session: 'No fixed length. A slice keeps growing while events keep coming, and ends after a quiet gap. Usually kept per user.' };
      function draw() {
        var g = svg(strip, 74, many(ts.length, 'event') + ' on a one hour timeline'), X = function (m) { return 8 + m / 60 * (g.W - 16); };
        for (var m = 0; m <= 60; m += 10) { g.appendChild(s('path', { d: 'M' + X(m) + ' 6V50', 'class': 'axis' })); g.appendChild(s('text', { x: X(m), y: 68, 'class': 'st', 'text-anchor': m === 0 ? 'start' : m === 60 ? 'end' : 'middle' }, m === 60 ? '60 min' : m === 50 && g.W < 420 ? '' : String(m))); }
        g.appendChild(s('path', { d: 'M8 28H' + (g.W - 8), 'class': 'axis' }));
        ts.forEach(function (t) { g.appendChild(s('circle', { cx: X(t + 0.5), cy: 28, r: Math.min(6, g.W / 90), 'class': 'f-butter' })); });
        g.appendChild(s('path', { d: 'M' + X(cur + 0.5) + ' 8V48', 'class': 'cursor-line' }));
        strip.setAttribute('aria-valuenow', cur); strip.setAttribute('aria-valuetext', 'minute ' + cur + (ts.indexOf(cur) >= 0 ? ', event here' : ', empty'));
        var ws = S.windows(ts.map(function (t) { return t + 0.5; }), o), rows = [], RH = 30;
        ws.forEach(function (w) { var a = w.s, b = Math.min(60, w.e), i = 0; while (rows[i] !== undefined && rows[i] > a + 0.01) i++; rows[i] = Math.max(b, a + (o.type === 'sliding' ? 4 : 0)) + (o.type === 'sliding' ? 0.6 : 0); w.row = i; w.a = a; w.b = b; });
        var q = svg(out, Math.max(1, rows.length) * RH + 6, many(ws.length, 'slice') + ', counts ' + ws.map(function (w) { return w.n; }).join(', '));
        ws.forEach(function (w) { var x1 = X(w.a), x2 = Math.max(X(w.b), x1 + (o.type === 'sliding' ? 18 : 14)); q.appendChild(s('rect', { x: x1 + 1, y: 3 + w.row * RH, width: x2 - x1 - 2, height: RH - 6, rx: 4, 'class': 'slice' + (w.n ? '' : ' slice-empty') + (w.row % 2 ? ' slice-alt' : '') }));
          if (o.type === 'session') q.appendChild(s('rect', { x: X(Math.min(60, w.last)), y: 3 + w.row * RH, width: Math.max(0, X(w.b) - X(Math.min(60, w.last)) - 1), height: RH - 6, rx: 4, 'class': 'slice-tail' }));
          q.appendChild(s('text', { x: o.type === 'session' ? (x1 + X(w.last)) / 2 + 4 : (x1 + x2) / 2, y: w.row * RH + RH / 2 + 5, 'class': 'st-d', 'text-anchor': 'middle' }, String(w.n))); });
        var top = ws.reduce(function (a, w) { return Math.max(a, w.n); }, 0); c.tell(many(ws.length, 'slice') + ', and the busiest holds ' + many(top, 'event') + '. ' + why[o.type]);
        knobs.size.style.display = o.type === 'session' ? 'none' : ''; knobs.hop.style.display = o.type === 'hopping' ? '' : 'none'; knobs.gap.style.display = o.type === 'session' ? '' : 'none';
      }
      var pen = null;
      function at(e) { var r = strip.getBoundingClientRect(); return Math.max(0, Math.min(59, Math.floor((e.clientX - r.left - 8) / (r.width - 16) * 60))); }
      function set(m, on) { var i = ts.indexOf(m); if (on && i < 0) { ts.push(m); K.sound.play('pluck', m % 8); } if (!on && i >= 0) ts.splice(i, 1); cur = m; }
      strip.addEventListener('pointerdown', function (e) { var m = at(e); pen = { on: ts.indexOf(m) < 0, last: m }; strip.setPointerCapture(e.pointerId); set(m, pen.on); draw(); });
      strip.addEventListener('pointermove', function (e) { if (!pen) return; var m = at(e); if (m === pen.last) return; var d = m > pen.last ? 1 : -1; for (var i = pen.last + d; i !== m + d; i += d) if (!pen.on || (i % 2 === 0 || e.pointerType === 'pen')) set(i, pen.on); pen.last = m; cur = m; draw(); });
      ['pointerup', 'pointercancel'].forEach(function (n) { strip.addEventListener(n, function () { pen = null; }); });
      strip.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { cur = Math.max(0, Math.min(59, cur + d)); e.preventDefault(); draw(); } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(cur, ts.indexOf(cur) < 0); draw(); } });
      box.appendChild(strip); box.appendChild(out);
      c.body.appendChild(K.pick({ label: 'Slice by', value: 'tumbling', options: [['tumbling', 'Tumbling'], ['hopping', 'Hopping'], ['sliding', 'Sliding'], ['session', 'Session']], on: function (v) { o.type = v; draw(); } }).el);
      c.body.appendChild(box);
      knobs.size = K.knob({ label: 'Window length', values: [5, 10, 15, 20, 30], value: 10, show: function (v) { return v + ' min'; }, on: function (v) { o.size = v; draw(); } }).el; knobs.hop = K.knob({ label: 'Hop', values: [5, 10, 15], value: 5, show: function (v) { return v + ' min'; }, on: function (v) { o.hop = v; draw(); } }).el; knobs.gap = K.knob({ label: 'Quiet gap that ends it', min: 2, max: 20, value: 5, show: function (v) { return v + ' min'; }, on: function (v) { o.gap = v; draw(); } }).el;
      c.body.appendChild(h('div', { 'class': 'panel' }, knobs.size, knobs.hop, knobs.gap, K.btn('Clear the timeline', function () { ts = []; draw(); c.tell('Empty. Draw some events.'); }))); redraw(strip, draw);
    } });

  /* 14. window join */
  K.rig('pair', { name: 'Find the partner', shell: 'butter',
    tryit: 'One line per payment, with time running to the right. The circle is a customer pressing Pay, the square is the bank saying yes, and the shaded bar is how far apart the two may be. A payment left without a partner raises an alarm. Turn the window.',
    notice: 'One payment really was never confirmed, and one confirmation arrives before its own payment event. A short window raises false alarms. A long one means more to remember and later real alarms.',
    build: function (c) {
      var data = S.payments(), W = 6, box = h('div', { 'class': 'scr' }), nums = h('div', { 'class': 'dials' });
      function draw() {
        var r = S.pair(data, W), ROW = 20, TOP = 26, H = TOP + data.a.length * ROW + 4, g = svg(box, H, r.matched.length + ' of 16 payments matched'), T = 78, x = function (t) { return 12 + Math.max(0, Math.min(T, t)) / T * (g.W - 24); };
        var m = {}; r.matched.forEach(function (y) { m[y.id] = 1; }); var B = {}; data.b.forEach(function (y) { B[y.id] = y.t; });
        g.appendChild(s('circle', { cx: 8, cy: 11, r: 5, 'class': 'f-butter' })); g.appendChild(s('text', { x: 18, y: 15, 'class': 'st' }, 'pressed Pay'));
        g.appendChild(s('rect', { x: 101, y: 6, width: 10, height: 10, rx: 2, 'class': 'f-butter' })); g.appendChild(s('text', { x: 115, y: 15, 'class': 'st' }, 'bank said yes'));
        g.appendChild(s('rect', { x: 208, y: 6, width: 18, height: 10, rx: 3, 'class': 'reach' })); g.appendChild(s('text', { x: 230, y: 15, 'class': 'st' }, 'reach'));
        data.a.forEach(function (y, i) {
          var cy = TOP + i * ROW + ROW / 2, px = x(y.t), has = y.id in B;
          g.appendChild(s('path', { d: 'M0 ' + (cy + ROW / 2) + 'H' + g.W, 'class': 'axis' }));
          g.appendChild(s('rect', { x: x(y.t - W), y: cy - 6, width: Math.max(2, x(y.t + W) - x(y.t - W)), height: 12, rx: 6, 'class': 'reach' }));
          if (has) g.appendChild(s('path', { d: 'M' + px + ' ' + cy + 'H' + x(B[y.id]), 'class': m[y.id] ? 'link link-on' : 'link' }));
          if (m[y.id]) g.appendChild(s('circle', { cx: px, cy: cy, r: 5, 'class': 'f-butter' }));
          else { g.appendChild(s('circle', { cx: px, cy: cy, r: 7, 'class': has ? 'ring' : 'ring ring-real' })); g.appendChild(s('text', { x: px < 30 ? px + 13 : px - 13, y: cy + 6, 'class': 'st-b', 'text-anchor': 'middle' }, '!')); }
          if (has) g.appendChild(s('rect', { x: x(B[y.id]) - 5, y: cy - 5, width: 10, height: 10, rx: 2, 'class': m[y.id] ? 'f-butter' : 'hollow' }));
        });
        show(nums, [[r.matched.length, 'matched'], [r.wrong, r.wrong === 1 ? 'false alarm' : 'false alarms'], [r.expired.length - r.wrong, 'real alarm'], [r.peak, 'events in memory at peak']]);
        c.tell('With a window of ' + many(W, 'minute') + ', ' + (r.wrong ? many(r.wrong, 'customer') + ' would get a “your payment failed” message for a payment that worked. ' : 'nobody gets a false alarm. ') + 'The real failure is noticed after ' + many(W, 'minute') + '.');
      }
      c.body.appendChild(box); c.body.appendChild(nums); c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Join window', values: [1, 3, 6, 10, 15, 30, 60], value: 6, show: function (v) { return v + ' min'; }, on: function (v) { W = v; draw(); } }).el)); redraw(box, draw);
    } });

  /* 15a. enrichment and its timing problem */
  K.rig('lookup', { name: 'Same tape, different answer', shell: 'pink',
    tryit: 'Each support ticket gets its customer’s plan added. Run the same job several times. The two inputs never change, only how they interleave. Then stamp the version on each ticket. Then squash the plan tape too.',
    notice: 'Order is only promised inside one lane. Between two topics it is whatever happened that day, so a join that says “use the current plan” means something different on every run.',
    build: function (c) {
      var o = { seed: 1, stamp: false, cut: false }, feed = h('div', { 'class': 'feed' }), tab = h('div', { 'class': 'tickets' });
      function draw() {
        var r = S.enrich(o.seed, o.stamp, o.cut); K.clear(feed); K.clear(tab);
        r.feed.forEach(function (x) { feed.appendChild(x.kind === 'plan' ? h('span', { 'class': 'chip chip-plan' }, x.x.who, h('small', {}, 'now ' + x.x.plan)) : h('span', { 'class': 'chip' }, x.x.who, h('small', {}, 'ticket ' + x.x.t))); });
        tab.appendChild(h('div', { 'class': 'tk tk-head' }, h('span', {}, 'Ticket'), h('span', {}, 'Plan at the time'), h('span', {}, 'Job wrote')));
        r.rows.forEach(function (x) { tab.appendChild(h('div', { 'class': 'tk' + (x.ok ? '' : ' tk-bad') }, h('span', {}, x.who + ', minute ' + x.t), h('span', {}, x.want + (o.stamp ? ', v' + x.v : '')), h('b', {}, (x.got || 'version gone') + (x.ok ? '' : ', wrong')))); });
        c.tell('Run ' + o.seed + ': ' + (r.wrong ? '<b>' + many(r.wrong, 'ticket') + ' of 7 got the wrong plan.</b> ' : 'all 7 tickets are right. ') + (o.stamp ? o.cut ? 'The tickets ask for old versions, and squashing threw those versions away.' : 'Each ticket names the plan version it wants, and the job waits if that version has not arrived yet. Every run gives the same answer.' : 'Run it again and the count may change.'));
      }
      c.body.appendChild(h('div', { 'class': 'scr' }, h('p', { 'class': 'chart-name' }, 'Order in which the job happened to read its two inputs'), feed, tab));
      c.body.appendChild(h('div', { 'class': 'panel' }, h('div', { 'class': 'row' }, K.btn('Run the job again', function () { o.seed = o.seed % 9 + 1; draw(); K.sound.play('thump'); }, 'btn-main'), K.flip({ label: 'Stamp the plan version on each ticket', value: false, on: function (v) { o.stamp = v; draw(); } }).el, K.flip({ label: 'Squash the plan tape first', value: false, on: function (v) { o.cut = v; draw(); } }).el))); draw();
    } });

  /* 15b. two tables */
  K.rig('pager', { name: 'Two moving tables', shell: 'butter',
    tryit: 'Break some services. Then change who is on call for one of them while its alerts are still open.',
    notice: 'A new alert is joined with the current rota. A rota change is joined with the current open alerts. Both sides have to trigger work, and only the affected rows move.',
    build: function (c) {
      var st = S.pager(), view = h('div', { 'class': 'scr pagers' }), picks = h('div', { 'class': 'rota' });
      function draw(d) {
        K.clear(view); Object.keys(st.view).forEach(function (p) { view.appendChild(h('div', { 'class': 'copy' }, h('span', { 'class': 'kv-name' }, p + '’s list'), h('div', { 'class': 'desk-chips' }, st.view[p].length ? st.view[p].map(function (id) { var a = st.alerts.filter(function (x) { return x.id === id; })[0]; return h('span', { 'class': 'chip' + (d && d.join(' ').indexOf('+' + id + ' ') >= 0 ? ' chip-live' : '') }, '#' + id, h('small', {}, a.svc)); }) : h('span', { 'class': 'faint' }, 'quiet')))); });
      }
      function op(x) { var d = S.pagerOp(st, x); draw(d); K.sound.play('pluck', d.length); c.tell(d.length ? 'Changes sent to the lists: ' + d.map(function (y) { var q = y.split(' '); return (q[0][0] === '+' ? 'add #' : 'remove #') + q[0].slice(1) + (q[0][0] === '+' ? ' to ' : ' from ') + q[1]; }).join(', ') + '.' : 'No open alert was affected, so no list changed.'); }
      Object.keys(st.rota).forEach(function (svc) { picks.appendChild(K.pick({ label: svc + ' on call', value: st.rota[svc], options: [['Ines', 'Ines'], ['Omar', 'Omar'], ['Pia', 'Pia']], on: function (v) { op({ kind: 'rota', svc: svc, who: v }); } }).el); });
      c.body.appendChild(view);
      c.body.appendChild(h('div', { 'class': 'panel panel-wrap' }, h('div', { 'class': 'row' }, ['api', 'billing', 'search'].map(function (x) { return K.btn('Break ' + x, function () { if (st.alerts.length > 11) { c.tell('Enough alerts. Fix one first.'); return; } op({ kind: 'open', svc: x }); }, 'btn-bad'); }), K.btn('Fix the oldest', function () { if (st.alerts.length) op({ kind: 'close', id: st.alerts[0].id }); else c.tell('Nothing is broken.'); }, 'btn-main')), picks));
      op({ kind: 'open', svc: 'api' }); op({ kind: 'open', svc: 'billing' }); c.tell('Two tables, rota and open alerts, joined into one list per person.');
    } });

  /* 16. pull the plug */
  K.rig('plug', { name: 'Pull the plug', shell: 'pink',
    tryit: 'Twenty orders are on tape and each must send exactly one receipt. Progress is saved every five. Roll, pull the plug in the middle of a group of five, and roll on. Do this for each setting.',
    notice: '“Checkpoint only” gets its own counter right every time and still sends extra receipts. What has already left the building cannot be rolled back.',
    build: function (c) {
      var mode = 'first', st, grid = h('div', { 'class': 'receipts' }), nums = h('div', { 'class': 'dials' });
      var tape = K.tape({ cls: 'tape-plug', heads: [{ name: 'Saved' }, { name: 'Reader' }] });
      var say = { first: 'Saves its place first, then does the work. Known as at-most-once.', after: 'Does the work, then saves its place. Known as at-least-once.', check: 'Saves its place and its own counter together. Receipts still go straight out.', idem: 'As before, and the receipt service remembers the last offset it handled and ignores repeats.', tx: 'Holds receipts back and releases them together with the saved place, all or nothing.' };
      function draw() {
        var t = S.plugTally(st), n = {}; st.sent.forEach(function (x) { n[x] = (n[x] || 0) + 1; }); K.clear(grid); var list = [];
        for (var i = 0; i < 20; i++) { list.push({ body: K.shape(2, 16), off: i, cls: i < st.pos ? 'read' : '' }); var held = st.hold.indexOf(i) >= 0, k = n[i] || 0, lost = !k && !held && i < st.pos; grid.appendChild(h('span', { 'class': 'rc' + (k > 1 ? ' rc-dup' : k ? ' rc-ok' : held ? ' rc-held' : lost ? ' rc-lost' : '') }, k > 1 ? '×' + k : k ? '1' : held ? 'held' : lost ? 'lost' : '')); }
        tape.draw(list, [st.saved, st.pos], st.pos);
        show(nums, [[st.mem, 'counter inside the processor'], [t.db, 'receipts sent'], [t.lost, 'customers with none'], [t.dup, 'extra receipts']]);
      }
      var loop = c.loop(300, function () { if (!S.plugStep(st)) return false; K.sound.play('pluck', st.pos % 8); draw(); if (st.pos === 20) { var t = S.plugTally(st); c.tell(!st.crashes ? 'No crash, so no difference. Roll again and pull the plug this time.' : t.lost ? '<b>' + many(t.lost, 'customer') + ' got no receipt.</b> The saved place had already moved past them.' : t.dup ? '<b>' + many(t.dup, 'extra receipt') + ' went out.</b>' + (mode === 'check' ? ' Yet the counter inside says ' + st.mem + ', which is right.' : ' The counter in memory was lost too and says ' + st.mem + '.') : 'One receipt each, crash and all. ' + (mode === 'idem' ? many(st.skipped, 'repeat') + ' arrived and ' + (st.skipped === 1 ? 'was' : 'were') + ' ignored.' : 'Receipts went out in groups, so each one waited a little.')); return false; } });
      function fresh() { loop.stop(); st = S.plug(mode); draw(); c.tell(say[mode]); }
      c.body.appendChild(K.pick({ label: 'How does it remember?', value: 'first', options: [['first', 'Save first'], ['after', 'Save after'], ['check', 'Checkpoint only'], ['idem', 'Checkpoint, repeats ignored'], ['tx', 'Checkpoint, all or nothing']], on: function (v) { mode = v; fresh(); } }).el);
      c.body.appendChild(h('div', { 'class': 'scr scr-tape' }, tape.el, h('p', { 'class': 'faint' }, 'Receipts sent, one box per order'), grid)); c.body.appendChild(nums);
      c.body.appendChild(h('div', { 'class': 'panel' }, h('div', { 'class': 'row' }, loop.button('Roll', 'Pause', function () { if (st.pos >= 20) { st = S.plug(mode); } }), K.btn('Pull the plug', function () { var p = st.pos; S.plugPull(st); draw(); K.sound.play('buzz', 0); c.tell('Crash at order ' + p + '. It restarts from the saved place, order ' + st.saved + '.' + (st.saved < p ? ' ' + many(p - st.saved, 'order') + ' will be read again.' : st.saved > p ? ' ' + many(st.saved - p, 'order') + ' will be skipped.' : '')); }, 'btn-bad'))));
      requestAnimationFrame(fresh); st = S.plug(mode);
    } });

  /* 17. the patch bay */
  K.rig('patch', { name: 'Gate night', shell: 'white',
    tryit: 'Drag each cable to a socket, or just tap a socket. Then play the night and see what broke. Change one cable at a time.',
    build: function (c) {
      var rows = [['transport', 'Carry the taps by', [['hook', 'Direct HTTP calls'], ['queue', 'Work queue, 2 workers'], ['log', 'Partitioned log']]], ['key', 'Choose the lane by', [['none', 'At random'], ['gate', 'Gate'], ['person', 'Wristband']]], ['clock', 'Trust the time', [['arrival', 'Of processing'], ['device', 'On the scanner'], ['fixed', 'On the scanner, corrected']]],
        ['close', 'Close each bar', [['now', 'At once'], ['five', 'After 5 min, then correct'], ['hour', 'After an hour']]], ['tier', 'Find the ticket type', [['remote', 'Query the ticket database'], ['copy', 'Copy made last night'], ['cdc', 'Local copy fed by changes']]], ['sink', 'Write the money by', [['add', 'Adding to a total'], ['first', 'Saving the offset first'], ['idem', 'Storing the offset with it']]]];
      var cfg = { transport: 'queue', key: 'none', clock: 'arrival', close: 'now', tier: 'remote', sink: 'add' }, bay = h('div', { 'class': 'bay' }), wires = s('svg', { 'class': 'wires', 'aria-hidden': 'true' }), jacks = {}, socks = {}, picks = {}, res = h('div', { 'class': 'night' }), tries = 0;
      rows.forEach(function (r, i) {
        var jack = h('span', { 'class': 'jack jack-from', 'aria-hidden': 'true' }), line = h('div', { 'class': 'bay-socks' }); jacks[r[0]] = jack; socks[r[0]] = {}; picks[r[0]] = {};
        r[2].forEach(function (p) { var sk = h('span', { 'class': 'jack', 'aria-hidden': 'true' }), inp = h('input', { type: 'radio', name: 'bay-' + r[0], value: p[0], onchange: function () { plug(r[0], p[0]); } }); inp.checked = cfg[r[0]] === p[0]; socks[r[0]][p[0]] = sk; picks[r[0]][p[0]] = inp; line.appendChild(h('label', { 'class': 'sock', 'data-row': r[0], 'data-v': p[0] }, inp, sk, h('span', {}, p[1]))); });
        bay.appendChild(h('fieldset', { 'class': 'bay-row' }, h('legend', {}, r[1]), h('div', { 'class': 'bay-line' }, h('span', { 'class': 'grab', 'data-row': r[0] }, jack), line)));
        var grab = bay.lastChild.querySelector('.grab'), held = false;
        grab.addEventListener('pointerdown', function (e) { held = true; grab.setPointerCapture(e.pointerId); bay.classList.add('patching'); });
        grab.addEventListener('pointermove', function (e) { if (held) cables(r[0], e); });
        ['pointerup', 'pointercancel'].forEach(function (n) { grab.addEventListener(n, function (e) { if (!held) return; held = false; bay.classList.remove('patching'); var best = null, d = 90; r[2].forEach(function (p) { var b = socks[r[0]][p[0]].getBoundingClientRect(), q = Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY); if (q < d) { d = q; best = p[0]; } }); if (best && n === 'pointerup') plug(r[0], best); else { cables(); c.tell('The cable fell back. Drop it on one of the three sockets in its own row.'); } }); });
      });
      bay.appendChild(wires);
      function plug(k, v) { cfg[k] = v; picks[k][v].checked = true; K.sound.play('thump'); cables(); }
      function cables(k, e) {
        var b = bay.getBoundingClientRect(); K.clear(wires); wires.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height);
        rows.forEach(function (r, i) {
          var a = jacks[r[0]].getBoundingClientRect(), t = socks[r[0]][cfg[r[0]]].getBoundingClientRect(), x1 = a.left + a.width / 2 - b.left, y1 = a.top + a.height / 2 - b.top, x2 = t.left + t.width / 2 - b.left, y2 = t.top + t.height / 2 - b.top;
          if (k === r[0]) { x2 = e.clientX - b.left; y2 = e.clientY - b.top; }
          var sag = Math.min(26, 8 + Math.abs(x2 - x1) * 0.12), d = 'M' + x1 + ' ' + y1 + 'C' + (x1 + (x2 - x1) * 0.25) + ' ' + (y1 + sag) + ' ' + (x1 + (x2 - x1) * 0.75) + ' ' + (y2 + sag) + ' ' + x2 + ' ' + y2;
          wires.appendChild(s('path', { d: d, 'class': 'wire-edge' })); wires.appendChild(s('path', { d: d, 'class': 'wire wire-' + i % 3 })); wires.appendChild(s('circle', { cx: x2, cy: y2, r: 7, 'class': 'plug-tip' })); wires.appendChild(s('circle', { cx: x1, cy: y1, r: 7, 'class': 'plug-tip' }));
        });
      }
      var NAME = { chart: 'Arrivals chart, right within 3% and 12 minutes', clones: 'All 5 copied wristbands caught, nobody accused wrongly', greet: 'Right greeting, ticket database left alone', money: 'Bar credit ledger exact after the crash', rerun: 'Tonight can be replayed after a bug fix' };
      function why(id, r) {
        if (id === 'chart') return r.errPct <= 3 && r.wait <= 12 ? 'Off by ' + r.errPct + '%. Bars published ' + r.wait + ' min after they ended.' : 'Off by ' + r.errPct + '%, published ' + r.wait + ' min after each bar. ' + (r.wait > 12 ? 'Accurate history, useless for steering a crowd.' : cfg.clock === 'arrival' ? 'Gate 3 was offline for 35 minutes, and all its taps were filed under the minute they finally arrived.' : cfg.clock === 'device' ? 'Gate 2’s clock runs 17 minutes fast. Its taps land in the wrong bars, and drag the watermark forward so everyone else looks late.' : r.lost ? 'The processor was down for 8 minutes and nobody kept the taps.' : r.late + ' taps came after their bar was closed and were dropped.');
        if (id === 'clones') return r.caught === r.clones ? 'Both taps of a copied band reached the same consumer, close together in time.' : 'Caught ' + r.caught + ' of ' + r.clones + '. ' + (cfg.transport !== 'log' ? 'The two taps of a copied band went to different workers, and neither saw anything odd.' : cfg.key !== 'person' ? 'The two taps of a copied band are in different lanes, so no single reader sees both.' : 'With a wrong clock, two taps a minute apart look far apart.');
        if (id === 'greet') return r.remote ? r.remote + ' taps meant ' + r.remote + ' queries to the ticket database, all evening, on its busiest night.' : r.wrongTier ? r.wrongTier + ' people who upgraded today were greeted with yesterday’s ticket.' : 'Looked up locally, and today’s upgrades were already there.';
        if (id === 'money') return r.lost ? r.lost + ' credits were never written. ' + (cfg.transport === 'hook' ? 'Direct calls to a crashed processor just fail.' : cfg.transport === 'queue' ? 'The taps were ticked off before the work was done, so the queue had already forgotten them.' : 'The offset had moved on before the work was done.') : r.dup ? r.dup + (cfg.sink === 'idem' ? ' credits were added twice. A work queue has no offsets, so there was nothing to store that would give the repeats away.' : ' credits were added twice, because the crash made the processor see those taps again.') : 'The restart replayed some taps, and the ledger recognised their offsets and ignored them.';
        return r.replay ? 'The tape still has every tap. Fix the code, rewind, write to a new table.' : 'The taps were gone as soon as they were handled. There is nothing to rerun.';
      }
      function play() {
        var r = S.night(cfg), j = S.judge(r), n = j.filter(function (x) { return x.ok; }).length; tries++;
        K.clear(res); j.forEach(function (x) { res.appendChild(h('div', { 'class': 'need' + (x.ok ? ' need-ok' : '') }, h('b', {}, (x.ok ? 'Held: ' : 'Broke: ') + NAME[x.id]), h('span', {}, why(x.id, r)))); });
        K.sound.play(n === 5 ? 'pluck' : 'buzz', 5);
        c.tell(n === 5 ? '<b>All five held.</b> ' + many(r.taps, 'tap') + ', one offline gate, one wrong clock, one crash, and the morning report is right. It took you ' + many(tries, 'night') + '.' : n + ' of 5 held over ' + many(r.taps, 'tap') + '. Read what broke, change one cable, play again.');
        if (n === 5 && window.SITE) window.SITE.won();
      }
      c.body.appendChild(h('div', { 'class': 'scr bay-scr' }, bay)); c.body.appendChild(h('div', { 'class': 'panel' }, h('div', { 'class': 'row' }, K.btn('Play the night', play, 'btn-main')))); c.body.appendChild(res);
      redraw(bay, function () { cables(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { cables(); });
      c.tell('This is the rig the last team left behind.');
    } });
})();
