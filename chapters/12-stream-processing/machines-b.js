/* Machines for reel B, databases as tapes, and the first ones of reel C. */
(function () {
  'use strict';
  var K = window.KIT, S = window.SIM, h = K.h, s = K.s, many = K.many;
  function show(box, list) { K.clear(box); K.dials(list).forEach(function (d) { box.appendChild(d); }); }
  function eur(v) { return v === null || v === undefined ? 'empty' : '€' + v; }

  /* 6. one badge, two programs, two systems */
  K.rig('race', { name: 'Badge 214', shell: 'pink',
    tryit: 'The billing job renews badge 214, and a moment later the front desk blocks it as stolen. Both programs tell the database and the door. Drag a marker to change when its message arrives. Can you make the two systems disagree? Then try 10,000 mornings with random delays.',
    notice: 'Database and door did the same sensible thing: each kept what it heard last. They only heard it in a different order. When the door follows the database’s log it is a little later, and it ends up the same every time.',
    build: function (c) {
      var o = { gap: 50, jit: 10, mode: 'dual', drop: false, db: { renew: 40, block: 120 }, door: { renew: 70, block: 160 } }, MAX = 400, parts = {}, res = h('p', { 'class': 'many', 'aria-live': 'polite' });
      var NAME = { renew: 'Renew', block: 'Block' }, WORD = { db: { renew: 'active', block: 'blocked' }, door: { renew: 'opens', block: 'stays shut' } }, view = h('div', { 'class': 'scr rails' });
      function low(k) { return (k === 'block' ? o.gap : 0) + 5; }
      function put(sys, k, t) { t = Math.max(low(k), Math.min(MAX, Math.round(t / 5) * 5)); if (o[sys][k] === t) return; o[sys][k] = t; draw(); }
      [['db', 'Database'], ['door', 'Door lock']].forEach(function (d) {
        var sys = d[0], word = h('b', {}), rail = h('div', { 'class': 'rail' }, [0, 100, 200, 300, 400].map(function (t) { return h('span', { 'class': 'rail-tick', style: 'left:' + t / 4 + '%', 'aria-hidden': 'true' }, t === 400 ? '400 ms' : String(t)); })), p = { word: word, rail: rail, head: h('div', { 'class': 'rail-head' }, h('span', {}, d[1]), word) };
        ['renew', 'block'].forEach(function (k) {
          var el = h('div', { 'class': 'puck puck-' + k, role: 'slider', tabindex: 0, 'aria-label': NAME[k] + ' reaches the ' + d[1].toLowerCase(), 'aria-valuemax': MAX }, NAME[k]), held = false; p[k] = el; rail.appendChild(el);
          function locked() { return sys === 'door' && o.mode === 'log'; }
          el.addEventListener('pointerdown', function (e) { if (locked()) return; held = true; el.setPointerCapture(e.pointerId); el.classList.add('held'); });
          el.addEventListener('pointermove', function (e) { if (!held) return; var r = rail.getBoundingClientRect(); put(sys, k, (e.clientX - r.left) / r.width * MAX); });
          ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { if (held) K.sound.play('pluck', k === 'renew' ? 2 : 5); held = false; el.classList.remove('held'); }); });
          el.addEventListener('keydown', function (e) { var n = { ArrowLeft: -10, ArrowDown: -10, ArrowRight: 10, ArrowUp: 10, Home: -MAX, End: MAX }[e.key]; if (n === undefined) return; e.preventDefault(); if (!locked()) put(sys, k, o[sys][k] + n); });
        });
        parts[sys] = p; view.appendChild(h('div', { 'class': 'rail-row' }, p.head, rail));
      });
      function draw() {
        var r = S.door(o), at = { db: o.db, door: r.at };
        ['db', 'door'].forEach(function (sys) {
          var p = parts[sys], v = r[sys]; p.word.textContent = sys === 'db' ? 'says ' + WORD.db[v] : WORD.door[v]; p.head.classList.toggle('rail-off', !r.same);
          ['renew', 'block'].forEach(function (k) {
            var t = at[sys][k], el = p[k], auto = sys === 'door' && o.mode === 'log'; el.classList.toggle('puck-lost', t === null); el.classList.toggle('puck-auto', auto); el.classList.toggle('puck-last', t !== null && v === k);
            var x = t === null ? MAX : t; el.style.left = Math.min(MAX, x) / MAX * 100 + '%'; el.textContent = NAME[k] + (t === null ? ', lost' : ''); el.setAttribute('aria-valuemin', low(k)); el.setAttribute('aria-valuenow', x); el.setAttribute('aria-valuetext', t === null ? 'never arrives' : 'after ' + t + ' milliseconds'); if (auto) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled');
          });
        });
        c.tell(o.mode === 'log' ? (o.drop ? 'The first try to pass on “block” failed. The door’s offset did not move, so it asked for the same change again. ' : '') + 'The database wrote ' + (r.db === 'block' ? '“renew”, then “block”' : '“block”, then “renew”') + ', and the door read them in that order. Both agree.'
          : !r.same ? (o.drop ? '<b>They disagree.</b> No race this time. One message worked, the other was lost, and nothing ties the two together.' : r.db === 'block' ? '<b>They disagree.</b> The office screen says blocked, and the stolen badge opens the door. All four messages were delivered without an error.' : '<b>They disagree.</b> The database says the member is active, and she is standing in front of a locked door.')
          : r.db === 'block' ? 'Both heard “block” last. Database and door agree.' : 'Both heard “renew” last. That may not be what the front desk wanted, but at least the two systems tell the same story.');
      }
      function run() {
        var x = S.doorMany(10000, o.gap, o.jit, o.mode), y;
        y = x.off ? '<b>' + K.fmt(x.off, 0) + ' of 10,000</b> mornings ended with the two systems disagreeing. On ' + K.fmt(x.open, 0) + ' of them a blocked badge still opened the door.' : o.mode === 'log' ? '<b>0 of 10,000.</b> The delays were just as random. There was only one order to follow.' : '<b>0 of 10,000</b> with these settings. The two updates are too far apart to overtake each other. Bring them closer, or make the network rougher.';
        res.innerHTML = y; K.sound.play(x.off ? 'buzz' : 'thump', 3);
      }
      function wipe() { res.textContent = 'Random delays, same two programs. Press the button to see how often it goes wrong.'; }
      c.body.appendChild(K.pick({ label: 'How does the door learn about changes?', value: 'dual', options: [['dual', 'Each program tells it'], ['log', 'It follows the database’s change log']], on: function (v) { o.mode = v; wipe(); draw(); } }).el);
      c.body.appendChild(view); c.body.appendChild(K.flip({ label: 'Lose the block on its way to the door', value: false, on: function (v) { o.drop = v; draw(); } }).el);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Block comes after', values: [0, 5, 20, 50, 100, 200], value: 50, show: function (v) { return v + ' ms'; }, on: function (v) { o.gap = v; o.db.block = Math.max(o.db.block, v + 5); o.door.block = Math.max(o.door.block, v + 5); wipe(); draw(); } }).el, K.knob({ label: 'Typical network delay', values: [2, 10, 30, 80], value: 10, show: function (v) { return v + ' ms'; }, on: function (v) { o.jit = v; wipe(); } }).el, h('div', { 'class': 'stack' }, h('div', { 'class': 'row' }, K.btn('Run 10,000 mornings', run, 'btn-main')), res)));
      wipe(); draw();
    } });

  function table(name, st, wrong, all) {
    return h('div', { 'class': 'kv' }, h('span', { 'class': 'kv-name' }, name), Object.keys(all || st).sort().map(function (k) { var bad = wrong && wrong.indexOf(k) >= 0; return h('span', { 'class': 'kv-row' + (bad ? ' kv-bad' : '') }, h('span', {}, k), h('b', {}, k in st ? '€' + st[k] : 'missing'), bad ? h('small', {}, 'wrong') : null); }));
  }
  function price(e) { return [h('small', {}, e.k), h('b', {}, e.v === null ? 'gone' : '€' + e.v)]; }

  /* 7a. join a snapshot to the tape */
  K.rig('splice', { name: 'The splice', shell: 'white',
    tryit: 'A new search index was filled from a copy of the database taken at offset 7. Drag the pink playhead to choose where it starts reading changes. Try too late, then too early.',
    notice: 'Too late leaves holes for good. Too early is only wasted work, because each change carries the whole new value and applying it twice does no harm.',
    build: function (c) {
      var SNAP = 7, at = 9, side = h('div', { 'class': 'kv-pair' });
      var tape = K.tape({ cls: 'tape-kv', heads: [{ name: 'Copy taken' }, { name: 'Start', move: function (p) { if (p !== at) { at = p; draw(); } } }] });
      function draw() {
        var r = S.splice(SNAP, at), all = Object.assign({}, r.full, r.got);
        tape.draw(S.CHANGES.map(function (e) { return { body: price(e), off: e.off, cls: e.off >= SNAP && e.off < at ? 'twice' : e.off >= at ? 'read' : '' }; }), [SNAP, at], at);
        K.clear(side); side.appendChild(table('Database now', r.full, null, all)); side.appendChild(table('New index', r.got, r.wrong, all));
        c.tell(at > SNAP ? 'Changes ' + SNAP + (at - 1 > SNAP ? ' to ' + (at - 1) : '') + ' were in neither the copy nor the stream. ' + (r.wrong.length ? 'Wrong: ' + r.wrong.join(', ') + '. They stay wrong until each one happens to change again.' : 'No row happens to be wrong yet.') : at < SNAP ? 'It applies ' + many(SNAP - at, 'change') + ' the copy already had. The index goes briefly back in time, then catches up. End result: identical.' : 'A clean splice. The copy covers everything before offset 7, and the stream covers the rest.');
      }
      c.body.appendChild(h('div', { 'class': 'scr scr-tape' }, tape.el, side)); requestAnimationFrame(draw);
    } });

  /* 7b. compaction */
  K.rig('squash', { name: 'The squasher', shell: 'butter',
    tryit: 'Write a few dozen price changes and delete a pedal. Squash the tape. Then start a brand new consumer from offset 0 and compare it with the database.',
    notice: 'The squashed tape grows with the number of pedals, not the number of changes. A deleted pedal leaves a tombstone first, so slow readers still hear about the deletion.',
    build: function (c) {
      var names = ['fuzz', 'delay', 'reverb', 'wah', 'chorus'], r = S.rng(4), tape, next, db, side = h('div', { 'class': 'kv-pair' }), nums = h('div', { 'class': 'dials' }), dep = K.tape({ cls: 'tape-kv', heads: [] }), total, fresh = null;
      function put(k, v) { tape.push({ k: k, v: v, off: next++ }); total++; if (v === null) delete db[k]; else db[k] = v; fresh = null; }
      function some(n) { for (var i = 0; i < n; i++) put(names[Math.floor(r() * 5)], 60 + Math.floor(r() * 20) * 5); }
      function draw() {
        dep.draw(tape.map(function (e) { return { body: price(e), off: e.off, cls: e.v === null ? 'grave' : '' }; }), [], tape.length);
        show(nums, [[total, 'changes ever written'], [tape.length, 'still on tape'], [Object.keys(db).length, 'pedals for sale']]);
        K.clear(side); side.appendChild(table('Database', db)); if (fresh) side.appendChild(table('New consumer, from offset 0', fresh));
      }
      tape = []; next = 0; db = {}; total = 0; some(14);
      c.body.appendChild(h('div', { 'class': 'scr scr-tape' }, dep.el, side)); c.body.appendChild(nums);
      c.body.appendChild(h('div', { 'class': 'panel' }, h('div', { 'class': 'row' }, K.btn('Write 12 changes', function () { if (tape.length > 90) { c.tell('The tape is getting long. Squash it first.'); return; } some(12); K.sound.play('hiss'); draw(); c.tell('Tape is ' + tape.length + ' messages long. Most of them are already out of date.'); }),
        K.btn('Delete a pedal', function () { var ks = Object.keys(db); if (!ks.length) { c.tell('Nothing left to delete. Write some changes.'); return; } var k = ks[Math.floor(r() * ks.length)]; put(k, null); draw(); c.tell('Deleting the ' + k + ' writes a tombstone: a message with that key and no value.'); }),
        K.btn('Squash', function () { var b = tape.length, g = tape.filter(function (e) { return e.v === null && !e.old; }).length; tape = S.compact(tape); fresh = null; K.sound.play('thump'); draw(); c.tell('From ' + b + ' messages to ' + tape.length + '. Offsets keep their numbers, with gaps where messages used to be.' + (tape.some(function (e) { return e.v === null; }) ? ' The tombstone stays for one more round, then goes too.' : '')); }, 'btn-main'),
        K.btn('Start a new consumer at 0', function () { fresh = S.apply(tape); draw(); c.tell(JSON.stringify(Object.keys(fresh).sort().map(function (k) { return [k, fresh[k]]; })) === JSON.stringify(Object.keys(db).sort().map(function (k) { return [k, db[k]]; })) ? 'It read ' + many(tape.length, 'message') + ' and now matches the database exactly. No fresh snapshot was needed.' : 'Mismatch.'); }))));
      requestAnimationFrame(draw); c.tell('14 price changes on tape, 5 pedals.');
    } });

  /* 8. events and what you can mix from them */
  K.rig('mixdown', { name: 'The mixdown desk', shell: 'pink',
    tryit: 'Drag the playhead through the week. Three different views are computed from the same events. Record a few of your own. Then switch on “keep only the latest event per pedal” and look at the stock.',
    notice: 'You can only squash a tape when each message replaces the last one. “Sold 2” does not replace “delivered 6”, so squashing it destroys the answer.',
    build: function (c) {
      var ev = S.STOCK.slice(), at = ev.length, cut = false, side = h('div', { 'class': 'views' }), graph = h('div', { 'class': 'graph' });
      var tape = K.tape({ cls: 'tape-kv', heads: [{ name: 'Now', move: function (p) { if (p !== at) { at = p; draw(); } } }] });
      var W = { delivered: 'came in', sold: 'sold', returned: 'returned' };
      function draw() {
        var part = ev.slice(0, at), used = cut ? S.compactEvents(part) : part, v = S.views(used), real = S.views(part);
        tape.draw(ev.map(function (e, i) { return { body: [h('small', {}, e.p), h('b', {}, (S.delta(e) > 0 ? '+' : '−') + e.n), h('small', {}, W[e.t])], off: i, cls: (i < at ? used.indexOf(e) < 0 ? 'cut' : 'read' : '') + (e.t === 'sold' ? ' neg' : '') }; }), [at], at);
        K.clear(side);
        function view(t, rows) { side.appendChild(h('div', { 'class': 'view' }, h('span', { 'class': 'kv-name' }, t), rows.map(function (r) { return h('span', { 'class': 'kv-row' + (r[2] ? ' kv-bad' : '') }, h('span', {}, r[0]), h('b', {}, String(r[1])), r[2] ? h('small', {}, 'wrong') : null); }))); }
        view('On the shelf', ['fuzz', 'delay'].map(function (p) { return [p, v.stock[p], v.stock[p] !== real.stock[p]]; }));
        view('Returned, of all sold', ['fuzz', 'delay'].map(function (p) { return [p, v.back[p][0] + ' of ' + v.back[p][1], v.back[p].join() !== real.back[p].join()]; }));
        view('Sold per day', Object.keys(real.days).length ? Object.keys(real.days).map(function (d) { return ['day ' + d, v.days[d] || 0, (v.days[d] || 0) !== real.days[d]]; }) : [['no sales yet', '']]);
        plot();
      }
      function plot() {
        var w = Math.max(260, graph.clientWidth || 500), H = 120, n = ev.length, bw = (w - 20) / n, tot = 0, max = 1, pts = [0]; ev.forEach(function (e) { tot += S.delta(e); pts.push(tot); max = Math.max(max, tot, Math.abs(S.delta(e))); });
        var min = Math.min.apply(null, pts.concat(-3)), y = function (v) { return 14 + (max - v) / (max - min) * (H - 24); }, d = 'M10 ' + y(0);
        var g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: '100%', height: H, role: 'img', 'aria-label': 'Bars are single events, the line is total stock after each event' });
        g.appendChild(s('path', { d: 'M10 ' + y(0) + 'H' + (w - 10), 'class': 'axis' }));
        ev.forEach(function (e, i) { var x = 10 + i * bw, v = S.delta(e); g.appendChild(s('rect', { x: x + bw * 0.25, y: y(Math.max(v, 0)), width: bw * 0.5, height: Math.max(1, Math.abs(y(v) - y(0))), 'class': (v > 0 ? 'f-butter' : 'f-pink') + (i < at ? '' : ' dim') })); d += 'V' + y(pts[i + 1]) + 'H' + (x + bw); });
        g.appendChild(s('path', { d: d, 'class': 'line' })); g.appendChild(s('path', { d: 'M' + (10 + at * bw) + ' 4V' + (H - 4), 'class': 'now-line' }));
        K.clear(graph).appendChild(g);
      }
      function rec(t, p, n) { return function () { if (ev.length >= 30) { c.tell('That is a full tape. Press Reset to start again.'); return; } if (t === 'sold' && S.views(ev).stock[p] < n) { c.tell('There are not enough on the shelf to sell. The check happens before the event is recorded, because afterwards it is a fact.'); return; } ev.push({ t: t, p: p, n: n, day: 5 }); at = ev.length; K.sound.play('pluck', ev.length % 8); draw(); c.tell('Recorded: ' + n + ' ' + p + ' ' + W[t] + '. All three views moved without anyone updating them by hand.'); }; }
      c.body.appendChild(h('div', { 'class': 'scr scr-tape' }, tape.el, h('p', { 'class': 'faint graph-key' }, 'Bars: each event. Line: total stock, which is all the bars so far added up.'), graph, side));
      c.body.appendChild(h('div', { 'class': 'panel' }, h('div', { 'class': 'row' }, K.btn('Sell 1 fuzz', rec('sold', 'fuzz', 1)), K.btn('Take back 1 fuzz', rec('returned', 'fuzz', 1)), K.btn('Deliver 3 delays', rec('delivered', 'delay', 3))), K.flip({ label: 'Keep only the latest event per pedal', value: false, on: function (v) { cut = v; draw(); c.tell(v ? 'Struck-out events are gone, and the views that needed them are wrong.' : 'Every event is back, and the views are right again.'); } }).el));
      requestAnimationFrame(draw); c.tell('Twelve events, three views. Nothing in the views is stored by hand.');
      if ('ResizeObserver' in window) new ResizeObserver(function () { if (graph.clientWidth && graph.isConnected) plot(); }).observe(graph);
    } });

  /* 9. forgetting */
  K.rig('shred', { name: 'The key cabinet', shell: 'white',
    tryit: 'Noor asks you to delete her address. Try all three methods, one at a time. Then change how many encryption keys you use.',
    build: function (c) {
      var o = { grain: 'person', note: false, excise: false, shred: false }, view = h('div', { 'class': 'scr copies' });
      var rows = [['Noor', '14 Quay Street'], ['Eli', '2 Mill Lane'], ['Tam', '9 Harbour Row']], noise = ['x7#q K2v !e9r8', 'm4%w 0Lp 7d&z', 'q!8b Rr5 c1$n2'];
      function draw() {
        var r = S.shred(o); K.clear(view);
        r.copies.forEach(function (p) {
          view.appendChild(h('div', { 'class': 'copy' }, h('span', { 'class': 'kv-name' }, p.name), rows.map(function (x, i) {
            if (i === 0 && !p.present) return h('span', { 'class': 'kv-row' }, h('span', {}, x[0]), h('em', {}, 'removed'));
            var scr = o.shred && o.grain !== 'none' && (i === 0 || o.grain === 'all');
            return h('span', { 'class': 'kv-row' + (scr ? ' kv-scr' : '') }, h('span', {}, x[0]), h('b', {}, scr ? noise[i] : x[1]));
          }), o.note && p.name.indexOf('backup') < 0 ? h('span', { 'class': 'kv-row' }, h('em', {}, 'new event: forget Noor')) : null));
        });
        var msg = o.shred && o.grain === 'none' ? 'There is no key to destroy. The data was stored in the clear, and that choice was made long ago.' : r.othersLost ? '<b>Everybody is gone.</b> One key covered all three customers. A key is all or nothing.' : !r.noorReadable ? 'Noor’s address cannot be read in any copy, including the backup nobody can edit. You destroyed one small key instead of chasing copies.' : o.excise ? 'The live log and its replica are clean. The backup is read-only and still has it.' : o.note ? 'The apps will now hide it, but the old event is still on the tape for anyone who reads from 0.' : 'Noor’s address can be read in all three places.';
        c.tell(msg + ' Keys to look after: ' + r.keys + ' for 3 customers' + (r.keys ? ', so about ' + K.fmt(r.keys / 3 * 1e6, 0) + ' for a million.' : '.'));
      }
      function f(k, label) { var x = K.flip({ label: label, value: false, on: function (v) { o[k] = v; draw(); } }); return x; }
      var a = f('note', 'Append a “forget Noor” event'), b = f('excise', 'Rewrite the log without her'), d = f('shred', 'Destroy the encryption key');
      c.body.appendChild(view);
      c.body.appendChild(h('div', { 'class': 'panel panel-wrap' }, h('div', { 'class': 'row' }, a.el, b.el, d.el), K.pick({ label: 'Addresses were encrypted with', value: 'person', options: [['none', 'No key'], ['all', 'One key for all'], ['person', 'A key per customer'], ['field', 'A key per field']], on: function (v) { o.grain = v; draw(); } }).el));
      draw();
    } });

  /* 10a. a standing query */
  K.rig('trap', { name: 'The tripwire', shell: 'pink',
    tryit: 'The rule is already installed and waiting. Play events at it until it fires. Then try to beat it: three wrong passwords, a wait, and a right one.',
    notice: 'The engine did not store the events and search them. It moved a small state machine forward one event at a time.',
    build: function (c) {
      var st = S.trap(), view = h('div', { 'class': 'scr trap' });
      function draw() {
        K.clear(view); var n = st.fails.length, hit = st.log.length && st.log[st.log.length - 1].hit;
        view.appendChild(h('p', { 'class': 'rule' }, 'Rule: wrong, wrong, wrong, then right, all within 20 seconds.'));
        view.appendChild(h('div', { 'class': 'states' }, ['waiting', '1 wrong', '2 wrong', '3 wrong', 'alert'].map(function (t, i) { return h('span', { 'class': 'state' + ((hit ? 4 : n) === i ? ' state-on' : '') + (i === 4 ? ' state-end' : '') }, t); })));
        view.appendChild(h('div', { 'class': 'trap-log' }, st.log.slice(-9).map(function (e) { return h('span', { 'class': 'chip' + (e.hit ? ' chip-bad' : e.kind === 'good' ? ' chip-done' : '') }, e.kind === 'bad' ? 'wrong' : 'right', h('small', {}, e.t + ' s')); }), st.log.length ? null : h('span', { 'class': 'faint' }, 'no events yet')));
      }
      function feed(k) { return function () { var hit = S.trapFeed(st, k); K.sound.play(hit ? 'buzz' : k === 'good' ? 'pluck' : 'hiss', 3); draw(); c.tell(hit ? '<b>Matched.</b> The engine emits a new event, “possible break-in”, with the four events that caused it. Other systems can subscribe to that.' : k === 'wait' ? 'Eight seconds pass. ' + (st.fails.length ? many(st.fails.length, 'wrong try', 'wrong tries') + ' still inside the 20 second span.' : 'Older tries have expired, so the machine is back at the start.') : k === 'good' ? 'A right password without three recent wrong ones is just a customer. Back to waiting.' : 'State moves to ' + st.fails.length + ' wrong.'); }; }
      c.body.appendChild(view); c.body.appendChild(h('div', { 'class': 'panel' }, h('div', { 'class': 'row' }, K.btn('Wrong password', feed('bad'), 'btn-main'), K.btn('Right password', feed('good'), 'btn-main'), K.btn('Wait 8 seconds', feed('wait'))))); draw(); c.tell('One rule, zero events. In a database it would be the other way round.');
    } });

  /* 10b. refresh or increment */
  K.rig('ivm', { name: 'Redo or adjust', shell: 'butter',
    tryit: 'A chart shows plays per artist, counted from a table with one row per play. Try to make it fresher by running the query more often, and watch the cost.',
    build: function (c) {
      var o = { rows: 5e6, changes: 300, every: 15 }, nums = h('div', { 'class': 'dials dials-2' });
      function big(n) { return n >= 1e9 ? K.fmt(n / 1e9) + ' billion' : n >= 1e6 ? K.fmt(n / 1e6) + ' million' : K.fmt(n, 0); }
      function draw() { var r = S.ivm(o); show(nums, [[big(r.full), 'rows read per hour, redoing the query'], [big(r.inc), 'rows read per hour, adding only what is new'], ['up to ' + many(o.every, 'minute'), 'out of date, redoing'], ['about a second', 'out of date, adjusting']]); c.tell('Redoing the query reads ' + K.fmt(r.full / r.inc, 0) + ' times as many rows, and the answer is still up to ' + many(o.every, 'minute') + ' old.'); }
      c.body.appendChild(nums);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Plays in the table', values: [1e5, 1e6, 5e6, 2e7, 1e8], value: 5e6, show: big, on: function (v) { o.rows = v; draw(); } }).el, K.knob({ label: 'New plays per minute', values: [10, 60, 300, 2000], value: 300, on: function (v) { o.changes = v; draw(); } }).el, K.knob({ label: 'Refresh every', values: [1, 5, 15, 60, 1440], value: 15, show: function (v) { return v === 1440 ? '1 day' : v + ' min'; }, on: function (v) { o.every = v; draw(); } }).el)); draw();
    } });
})();
