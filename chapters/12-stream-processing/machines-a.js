/* Machines for reel A, moving events, and the big tape on the front panel. */
(function () {
  'use strict';
  var K = window.KIT, S = window.SIM, h = K.h, s = K.s, many = K.many;
  var KINDS = ['sign-up', 'order', 'payment', 'refund'];

  /* front panel: record events, watch two playheads read them */
  window.FRONT = function (host) {
    var log = [0, 2, 1, 2, 0, 2, 3, 2, 0, 1, 2].map(function (k) { return { k: k }; }), at = [6, 2], held = [false, false], MAX = 200, reels = [K.reel(), K.reel()], counts = h('p', { 'class': 'front-count' });
    function mv(i) { return function (p) { at[i] = base() + p; draw(); }; }
    function hold(i) { return function (v) { held[i] = v; }; }
    var tape = K.tape({ cls: 'tape-front', heads: [{ name: 'Player', move: mv(0), hold: hold(0) }, { name: 'Counter', move: mv(1), hold: hold(1) }] });
    var cols = 12;
    function measure() { var c = parseFloat(getComputedStyle(host).getPropertyValue('--cw')) || 60; cols = Math.max(5, Math.floor((tape.el.clientWidth || 700) / c)); }
    function base() { return Math.max(0, log.length - cols + 1); }
    function gap(i) { var n = log.length - at[i]; return n ? n + ' behind' : 'caught up'; }
    function draw() {
      var b = base();
      tape.draw(log.slice(b).map(function (e, i) { var o = b + i; return { body: K.shape(e.k, 22), off: o, cls: 'kind-' + e.k + (o < at[0] ? ' read' : '') }; }), at.map(function (p) { return Math.max(0, p - b); }));
      counts.innerHTML = '<span><b>Player</b> is at offset ' + at[0] + ', ' + gap(0) + '.</span> <span><b>Counter</b> is at offset ' + at[1] + ', ' + gap(1) + ', and has counted ' + many(log.slice(0, at[1]).filter(function (e) { return e.k === 2; }).length, 'payment') + '.</span>';
    }
    function record(k) { if (log.length >= MAX) { log = []; at = [0, 0]; } log.push({ k: k }); K.sound.play(K.NOTE[k], 4); draw(); }
    var n = 0, loop = K.loop(host, 250, function () {
      n++; var moved = false;
      if (!held[0] && at[0] < log.length) { var e = log[at[0]]; at[0]++; K.sound.play(K.NOTE[e.k], at[0] % 8); moved = true; }
      if (!held[1] && n % 4 === 0 && at[1] < log.length) { at[1]++; moved = true; }
      host.classList.toggle('rolling', moved || at[0] < log.length || at[1] < log.length);
      if (moved) draw();
    });
    var pads = h('div', { 'class': 'pads' }, KINDS.map(function (k, i) { return h('button', { type: 'button', 'class': 'pad pad-' + i, onclick: function () { record(i); } }, K.shape(i, 26), h('span', {}, k)); }));
    host.appendChild(h('div', { 'class': 'deck' }, reels[0], tape.el, reels[1]));
    host.appendChild(h('div', { 'class': 'deck-low' }, h('div', { 'class': 'deck-pads' }, h('p', { 'class': 'deck-hint' }, 'Hit a pad to record an event at the end of the tape. Then drag a playhead back and watch it read the same events again. Nothing on the tape changes.'), pads),
      h('div', { 'class': 'deck-side' }, counts, h('div', { 'class': 'deck-btns' }, K.btn('Rewind both to 0', function () { at = [0, 0]; draw(); }), K.btn('Blank tape', function () { log = []; at = [0, 0]; draw(); })))));
    measure(); draw(); loop.play();
    if ('ResizeObserver' in window) { var w = 0; new ResizeObserver(function () { var c = tape.el.clientWidth; if (c && c !== w) { w = c; measure(); draw(); } }).observe(tape.el); }
  };

  K.dials = function (list) { return list.map(function (d) { return h('div', { 'class': 'dial' }, h('b', {}, String(d[0])), h('span', {}, d[1])); }); };
  function show(box, list) { K.clear(box); K.dials(list).forEach(function (d) { box.appendChild(d); }); }

  /* 1. polling */
  K.rig('poll', { name: 'Ask or be told', shell: 'butter',
    tryit: 'A job checks a table for new rows. Set the poll interval to 1 second, then to 20. Then make events rare.',
    notice: 'Every setting hurts somewhere. Short intervals waste almost every query. Long ones deliver old news. Being told has neither cost.',
    build: function (c) {
      var o = { rate: 6, every: 5 }, view = h('div', { 'class': 'scr' }), nums = h('div', { 'class': 'dials' });
      function draw() {
        var r = S.poll(o), W = Math.max(280, view.clientWidth || 600), H = 142, x = function (t) { return 14 + t / 60 * (W - 28); };
        var g = s('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, role: 'img', 'aria-label': r.events.length + ' events and ' + r.polls.length + ' polls in one minute' });
        g.appendChild(s('text', { x: 14, y: 18, 'class': 'st' }, 'events happen')); g.appendChild(s('text', { x: 14, y: 136, 'class': 'st' }, 'the job asks'));
        r.events.forEach(function (t) { var p = null; r.polls.forEach(function (q) { if (p === null && q.t >= t) p = q.t; }); if (p) g.appendChild(s('path', { d: 'M' + x(t) + ' 42L' + x(p) + ' 104', 'class': 'link' })); g.appendChild(s('circle', { cx: x(t), cy: 38, r: 6, 'class': 'f-butter' })); });
        r.polls.forEach(function (q) { g.appendChild(s('rect', { x: x(q.t) - 3.5, y: 96, width: 7, height: 22, rx: 2, 'class': q.found ? 'f-pink' : 'hollow' })); });
        K.clear(view).appendChild(g);
        show(nums, [[r.polls.length, 'queries a minute'], [r.emptyPct + '%', 'came back empty'], [r.avgDelay + ' s', 'average wait to be noticed']]);
        c.tell('Asking every ' + o.every + ' s: ' + r.empty + ' of ' + many(r.polls.length, 'query', 'queries') + ' found nothing, and the slowest event waited ' + r.worst + ' s. If the job were told instead: ' + many(r.events.length, 'delivery', 'deliveries') + ', no empty trips, almost no wait.');
      }
      c.body.appendChild(view); c.body.appendChild(nums);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Events per minute', values: [1, 2, 4, 6, 12, 30], value: o.rate, on: function (v) { o.rate = v; draw(); } }).el, K.knob({ label: 'Poll every', values: [1, 2, 5, 10, 20, 30], value: o.every, show: function (v) { return v + ' s'; }, on: function (v) { o.every = v; draw(); } }).el));
      requestAnimationFrame(draw);
    } });

  /* 2. overflow */
  K.rig('tank', { name: 'Overflow', shell: 'pink',
    tryit: 'The producer makes 12 events a second and the consumer handles 8. Start it, then try each of the three answers to the same problem.',
    notice: 'No setting makes the extra events go away. You only choose who suffers: the data, the producer, or the machine holding the queue.',
    build: function (c) {
      var o = { make: 12, take: 8, policy: 'drop', spill: false }, st = S.tank(), cells = [], tank = h('div', { 'class': 'tank' }), lamp = h('span', { 'class': 'lamp' }), nums = h('div', { 'class': 'dials' });
      for (var i = 0; i < S.MEM + S.DISK; i++) { var x = h('span', { 'class': 'slot' + (i >= S.MEM ? ' slot-disk' : '') }); cells.push(x); tank.appendChild(x); }
      function draw() {
        cells.forEach(function (e, i) { e.classList.toggle('full', i < st.queue); e.classList.toggle('off', i >= S.MEM && !(o.policy === 'queue' && o.spill)); });
        lamp.textContent = st.broken ? 'Broker down' : st.blocked ? 'Producer is blocked' : 'Producer is sending'; lamp.className = 'lamp' + (st.broken ? ' lamp-bad' : st.blocked ? ' lamp-hold' : ' lamp-ok');
        show(nums, [[st.done, 'handled'], [st.queue, 'waiting'], [st.dropped, 'thrown away'], [K.fmt(st.blockedFor) + ' s', 'producer blocked']]);
      }
      var loop = c.loop(100, function () {
        S.tankStep(st, o, 0.1); draw();
        if (st.broken) { c.tell(st.broken === 'memory' ? 'The queue outgrew memory after ' + K.fmt(st.t) + ' s and the broker crashed. Everything waiting in memory is gone. Try spilling to disk.' : 'Disk bought time: ' + K.fmt(st.t) + ' s in total. But reading back from disk was slower, so the queue grew faster, and then the disk filled up.'); return false; }
        if (st.t > 60) { c.tell(verdict()); return false; }
      });
      function verdict() {
        if (o.make <= o.take) return 'The consumer keeps up, so all three policies look the same. The difference only shows up when it falls behind.';
        if (o.policy === 'drop') return 'One minute in: ' + K.fmt(st.dropped) + ' events never arrived. Fine for a temperature reading that repeats next second. Not fine for a counter.';
        if (o.policy === 'back') return 'Nothing was lost, but the producer spent ' + K.fmt(st.blockedFor) + ' of 60 seconds waiting. If the producer is a web request, a user felt that.';
        return 'The queue survived this minute.';
      }
      var run = loop.button('Start', 'Pause', function () { if (st.broken || st.t > 60) st = S.tank(); });
      function fresh() { st = S.tank(); draw(); c.tell(o.policy === 'drop' ? 'When the 20 slots are full, new events are thrown away.' : o.policy === 'back' ? 'When the 20 slots are full, the producer has to wait. Pipes and TCP connections do this.' : 'The queue may grow. ' + (o.spill ? 'After 20 in memory, the rest go to 40 slots on disk, which are slower.' : 'It lives in memory, and memory is 20 slots.')); }
      var spill = K.flip({ label: 'Spill to disk', value: false, on: function (v) { o.spill = v; fresh(); } });
      c.body.appendChild(h('div', { 'class': 'scr tank-scr' }, h('div', { 'class': 'tank-top' }, lamp, h('span', { 'class': 'faint' }, 'round slots are memory, square slots are disk')), tank)); c.body.appendChild(nums);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Producer, per second', min: 1, max: 20, value: 12, on: function (v) { o.make = v; } }).el, K.knob({ label: 'Consumer, per second', min: 1, max: 20, value: 8, on: function (v) { o.take = v; } }).el,
        h('div', { 'class': 'stack' }, K.pick({ label: 'When it is full', value: 'drop', options: [['drop', 'Drop'], ['back', 'Block the producer'], ['queue', 'Keep queueing']], on: function (v) { o.policy = v; fresh(); } }).el, h('div', { 'class': 'row' }, run, spill.el))));
      fresh();
    } });

  /* 3. queue broker */
  K.rig('broker', { name: 'The dispatcher', shell: 'white',
    tryit: 'Start it. While worker B is holding a message, unplug B and look at the finished order. Then lose an ack. Then add the bad message, with and without the dead letter queue.',
    notice: 'Losing a worker costs you the order. Losing an ack costs you a repeat. Only the bad message can stop the line, and that is why dead letter queues exist.',
    build: function (c) {
      var o = { mode: 'share', poison: null, dlq: false, strict: false, n: 8 }, st = S.broker(o), view = h('div', { 'class': 'scr desk' });
      function chip(id, cls) { return h('span', { 'class': 'chip' + (id === o.poison ? ' chip-bad' : '') + (cls || '') }, id === o.poison ? id + '?' : String(id)); }
      function row(name, kids, empty) { return h('div', { 'class': 'desk-row' }, h('span', { 'class': 'desk-name' }, name), h('div', { 'class': 'desk-chips' }, kids.length ? kids : h('span', { 'class': 'faint' }, empty))); }
      function draw() {
        K.clear(view);
        if (o.mode === 'copy') st.q.forEach(function (q, i) { view.appendChild(row('Queue for ' + 'AB'[i], q.map(function (x) { return chip(x); }), 'empty')); });
        else view.appendChild(row('Queue', st.q[0].map(function (x) { return chip(x); }), 'empty'));
        var w = h('div', { 'class': 'desk-workers' });
        st.w.forEach(function (x) { w.appendChild(h('div', { 'class': 'worker' + (x.down ? ' worker-down' : '') }, h('b', {}, 'Worker ' + x.name), x.cur ? chip(x.cur, ' chip-live') : null, h('span', {}, x.down ? 'down, back soon' : x.cur ? 'working, ' + many(x.left, 'tick') + ' left' : 'idle'))); });
        view.appendChild(w);
        view.appendChild(row('Finished', st.done.map(function (d) { return h('span', { 'class': 'chip chip-done' + (d.dup ? ' chip-dup' : d.late ? ' chip-late' : '') }, String(d.id), h('small', {}, 'AB'[d.w] + (d.dup ? ' again' : d.late ? ' late' : ''))); }), 'nothing yet'));
        if (o.dlq || st.dlq.length) view.appendChild(row('Dead letters', st.dlq.map(function (x) { return chip(x); }), 'empty'));
        if (o.poison) view.appendChild(h('p', { 'class': 'desk-tries' }, 'Message ' + o.poison + ' has been tried ' + many(st.tries[o.poison] || 0, 'time') + '.'));
      }
      function step() {
        if (S.brokerIdle(st)) { c.tell(end()); return false; }
        S.brokerStep(st); draw(); if (st.note) c.tell(st.note);
        if (st.w.some(function (w) { return w.cur; })) K.sound.play('hiss');
        if (st.tick > 60) { c.tell('After 60 ticks, message ' + o.poison + ' has been tried ' + st.tries[o.poison] + ' times. ' + (o.strict ? 'With strict order nothing behind it can move. Five good messages are stuck.' : 'The good messages got through, but workers keep crashing on this one, and they will do it all night.')); return false; }
      }
      function end() {
        var late = st.done.filter(function (d) { return d.late && !d.dup; }).length, dup = st.done.filter(function (d) { return d.dup; }).length;
        if (st.dlq.length) return 'Queue empty. The bad message sits in the dead letter queue, where an alert should wake somebody up.';
        if (dup) return 'Queue empty, but one message was processed twice. The broker cannot tell a lost ack from a lost worker, so it has to resend.';
        if (late) return 'Queue empty. ' + many(late, 'message') + ' finished after a later one. Redelivery plus sharing breaks the sending order.';
        if (o.mode === 'copy') return 'Both workers saw all 8 messages, each in order. That is fan-out.';
        return 'All 8 messages finished in order. That was a day with no failures.';
      }
      var loop = c.loop(650, step);
      function again() { loop.stop(); st = S.broker(o); draw(); c.tell('Fresh queue of 8 messages.'); }
      c.body.appendChild(view);
      c.body.appendChild(h('div', { 'class': 'panel panel-wrap' }, h('div', { 'class': 'row' }, loop.button('Start', 'Pause', function () { if (S.brokerIdle(st) || st.tick > 60) { st = S.broker(o); draw(); } }), K.btn('One tick', function () { loop.stop(); step(); }), K.btn('Unplug worker B', function () { S.brokerKill(st, 1); draw(); c.tell(st.note); K.sound.play('buzz', 0); }, 'btn-bad'), K.btn('Lose the next ack', function () { st.loseAck = true; c.tell('The next ack will vanish on the network. The work itself will be done.'); }, 'btn-bad')),
        K.pick({ label: 'Two workers should', value: 'share', options: [['share', 'Share the messages'], ['copy', 'Each get a copy']], on: function (v) { o.mode = v; again(); } }).el,
        h('div', { 'class': 'row' }, K.flip({ label: 'Message 3 is malformed', value: false, on: function (v) { o.poison = v ? 3 : null; again(); } }).el, K.flip({ label: 'Dead letter queue after 3 tries', value: false, on: function (v) { o.dlq = v; again(); } }).el, K.flip({ label: 'Strict order', value: false, on: function (v) { o.strict = v; again(); } }).el)));
      draw(); c.tell('Eight messages are waiting. Each takes 3 ticks of work.');
    } });

  /* 4. lanes */
  K.rig('lanes', { name: 'Four-lane recorder', shell: 'butter',
    tryit: 'Roll the tape. Then let events take turns between 4 lanes with 4 consumers, and roll again. Then add consumers until some sit idle.',
    notice: 'With the customer as key, each customer’s order never breaks, but the lanes fill unevenly. Taking turns fills lanes evenly and lets one customer’s events overtake each other.',
    build: function (c) {
      var o = { lanes: 3, consumers: 2, route: 'key', slow: false }, r, t = 0, view = h('div', { 'class': 'scr lanes' });
      function plan() { r = S.lanes(o); t = 0; draw(); }
      function draw() {
        K.clear(view);
        r.tapes.forEach(function (tp, l) {
          var owner = r.consumers.filter(function (x) { return x.lanes.indexOf(l) >= 0; })[0];
          view.appendChild(h('div', { 'class': 'lane' }, h('span', { 'class': 'lane-name' }, 'Lane ' + l, h('small', {}, 'read by C' + (owner.id + 1))), h('div', { 'class': 'lane-cells' }, tp.length ? tp.map(function (m) {
            var state = t >= m.end ? 'past' : t >= m.start && t > 0 ? 'now' : '';
            return h('span', { 'class': 'lcell key-' + m.key + ' ' + state + (m.bad && t >= m.end ? ' lcell-bad' : '') + (m.slow ? ' lcell-slow' : '') }, h('b', {}, S.KEYS[m.key]), h('small', {}, S.STEPS[m.seq] + (m.slow ? ', slow' : '')));
          }) : h('span', { 'class': 'faint' }, 'no customer belongs to this lane'))));
        });
        var idle = r.consumers.filter(function (x) { return !x.lanes.length; }); if (idle.length) view.appendChild(h('p', { 'class': 'lane-idle' }, idle.map(function (x) { return 'C' + (x.id + 1); }).join(', ') + (idle.length > 1 ? ' have' : ' has') + ' no lane and nothing to do.'));
      }
      var loop = c.loop(230, function () {
        t++; draw(); r.msgs.forEach(function (m) { if (m.end === t) K.sound.play('pluck', m.key * 2 + m.seq); });
        if (t >= r.end) {
          var bad = r.msgs.filter(function (m) { return m.bad; });
          c.tell('Done in ' + r.end + ' ticks. ' + (r.bad ? '<b>' + many(r.bad, 'event') + ' finished before an earlier event of the same customer.</b> For ' + S.KEYS[bad[0].key] + ', “' + S.STEPS[bad[0].seq] + '” completed while an earlier step was still waiting.' : o.route === 'key' ? 'Every customer’s events were handled in order.' : 'Order held this time, but only by luck of the timing.') + (r.idle ? ' ' + many(r.idle, 'consumer') + ' never got a lane.' : '')); return false;
        }
      });
      function set(k) { return function (v) { o[k] = v; loop.stop(); plan(); c.tell('Ready. ' + many(o.lanes, 'lane') + ', ' + many(o.consumers, 'consumer') + '.'); }; }
      c.body.appendChild(view);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Lanes', min: 1, max: 4, value: 3, on: set('lanes') }).el, K.knob({ label: 'Consumers in the group', min: 1, max: 6, value: 2, on: set('consumers') }).el,
        h('div', { 'class': 'stack' }, K.pick({ label: 'Which lane gets an event?', value: 'key', options: [['key', 'Same customer, same lane'], ['robin', 'Take turns']], on: set('route') }).el, h('div', { 'class': 'row' }, loop.button('Roll tape', 'Pause', function () { if (t >= r.end) t = 0; }), K.flip({ label: 'Make bo’s first event slow', value: false, on: set('slow') }).el))));
      plan(); c.tell('16 events from 4 customers are on tape. Each customer goes open, edit, pay, close.');
    } });

  /* 5. offsets, crash, replay */
  K.rig('reader', { name: 'Crash and rewind', shell: 'pink',
    tryit: 'Roll, then pull the plug between two saves. Next: the running code has a bug, it adds refunds instead of subtracting them. Load the fixed code, drag the reader back to 0 and roll again.',
    notice: 'After a crash the playhead returns to the last <em>saved</em> offset, not the last one it read. The tape itself never changes, so a bug in the reader is something you can go back and fix.',
    build: function (c) {
      var st = S.reader(), every = 5, runs = [], out = h('div', { 'class': 'ledger' }), part = false;
      var right = S.SALES.reduce(function (a, b) { return a + b; }, 0);
      var tape = K.tape({ cls: 'tape-reader', heads: [{ name: 'Saved' }, { name: 'Reader', hold: function (v) { if (v) loop.stop(); }, move: function (p) {
        if (p === st.pos) return; loop.stop(); restart(p);
        c.tell('Reader moved to offset ' + p + '. It will write its total to a new place, so the old output stays for comparison.');
      } }] });
      function restart(p) { if (st.sum) { runs.unshift({ code: st.code, sum: st.sum, dup: st.dup, end: st.pos, part: part }); runs = runs.slice(0, 3); } st = Object.assign(S.reader(), { code: st.code, pos: p, saved: p }); part = p > 0; draw(); }
      function draw() {
        tape.draw(S.SALES.map(function (v, i) { return { body: (v > 0 ? '+' : '−') + Math.abs(v), off: i, cls: (v < 0 ? 'neg' : '') + (st.seen[i] ? st.seen[i] > 1 ? ' twice' : ' read' : '') }; }), [st.saved, st.pos], st.pos);
        K.clear(out); out.appendChild(line({ code: st.code, sum: st.sum, dup: st.dup, end: st.pos, live: true, part: part })); runs.forEach(function (r) { out.appendChild(line(r)); });
      }
      function line(r) { var full = r.end === S.SALES.length && !r.part; return h('div', { 'class': 'ledger-row' + (r.live ? ' ledger-live' : '') }, h('span', {}, r.live ? 'Writing now' : 'Earlier output'), h('span', {}, r.code === 1 ? 'buggy code' : 'fixed code'), h('b', {}, '€' + r.sum), h('span', {}, full ? r.sum === right ? 'matches the till' : 'till says €' + right : 'up to offset ' + r.end + (r.dup ? ', ' + r.dup + ' read twice' : ''))); }
      var loop = c.loop(420, function () {
        var more = S.readStep(st, every); if (more) K.sound.play(S.SALES[st.pos - 1] < 0 ? 'clap' : 'pluck', st.pos % 8);
        if (!more || st.pos === S.SALES.length) { st.saved = st.pos; draw(); c.tell('End of the tape. Total €' + st.sum + '. ' + (st.dup ? many(st.dup, 'message') + ' counted twice after the crash. ' : '') + (part ? 'This run started partway, so it is only part of the total.' : st.sum === right ? 'That matches the till.' : 'The till says €' + right + (st.code === 1 ? ', because this code adds refunds.' : '.'))); return false; }
        draw();
      });
      c.body.appendChild(h('div', { 'class': 'scr scr-tape' }, tape.el)); c.body.appendChild(out);
      var code = K.pick({ label: 'Code in the reader', value: '1', options: [['1', 'Version 1, with the bug'], ['2', 'Version 2, fixed']], on: function (v) { var p = st.pos; restart(p); st.code = +v; draw(); c.tell(p ? 'New code loaded. It carries on from offset ' + p + ', and old totals stay wrong until you rewind.' : 'New code loaded.'); } });
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Save offset every', min: 1, max: 9, value: 5, show: function (v) { return many(v, 'message'); }, on: function (v) { every = v; } }).el,
        h('div', { 'class': 'stack' }, code.el, h('div', { 'class': 'row' }, loop.button('Roll tape', 'Pause', function () { if (st.pos >= S.SALES.length) restart(0); }),
          K.btn('Pull the plug', function () { var back = st.pos - st.saved; loop.stop(); st.pos = st.saved; draw(); K.sound.play('buzz', 1); c.tell(back ? 'Crash. The last saved offset is ' + st.saved + ', so ' + many(back, 'message') + ' will be read again and added again.' : 'Crash, right after a save. Nothing will repeat this time.'); }, 'btn-bad'),
          K.btn('Rewind to 0', function () { loop.stop(); restart(0); c.tell('Back at offset 0. Same tape, new output.'); })))));
      requestAnimationFrame(draw); c.tell('18 payments and refunds from one shop. The till says €' + right + ', so that is the total to reach.');
    } });

  /* 5b. how long is the tape? */
  K.rig('disk', { name: 'How much tape is that?', shell: 'white',
    tryit: 'Pick a disk and a write rate, then decide how long your consumer can be broken before anybody fixes it.',
    build: function (c) {
      var o = { tb: 4, mbs: 25, out: 24 }, view = h('div', { 'class': 'scr disk' });
      function span(x) { return x >= 48 ? K.fmt(x / 24) + ' days' : many(+x.toFixed(1), 'hour'); }
      function bar(name, v, k, cls) { return h('div', { 'class': 'bar-row' }, h('span', {}, name), h('div', { 'class': 'meter ' + cls }, h('i', { style: 'transform:scaleX(' + v / k + ')' })), h('b', {}, span(v))); }
      function draw() {
        var hrs = S.retentionHours(o.tb, o.mbs), lost = Math.max(0, o.out - hrs), k = Math.max(hrs, o.out);
        K.clear(view); view.appendChild(bar('On tape', hrs, k, '')); view.appendChild(bar('Outage', o.out, k, 'bar-pink'));
        view.appendChild(h('p', { 'class': 'sum' }, o.tb + ' TB is ' + K.fmt(o.tb * 1e6, 0) + ' MB. Divided by ' + o.mbs + ' MB/s that is ' + K.fmt(o.tb * 1e6 / o.mbs, 0) + ' seconds, or ' + K.fmt(hrs) + ' hours.'));
        c.tell(lost ? 'The consumer comes back to find ' + span(lost) + ' of messages already deleted. Other consumers never noticed a thing.' : 'The consumer comes back with ' + span(hrs - o.out) + ' to spare and simply catches up.');
      }
      c.body.appendChild(view);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Disk for this lane', values: [1, 2, 4, 8, 16], value: 4, show: function (v) { return v + ' TB'; }, on: function (v) { o.tb = v; draw(); } }).el, K.knob({ label: 'Messages written', values: [2, 5, 10, 25, 50, 100, 200], value: 25, show: function (v) { return v + ' MB/s'; }, on: function (v) { o.mbs = v; draw(); } }).el, K.knob({ label: 'Consumer is broken for', values: [1, 8, 24, 60, 120, 240], value: 24, show: span, on: function (v) { o.out = v; draw(); } }).el));
      draw();
    } });
})();
