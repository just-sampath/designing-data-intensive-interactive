/* Interactives for Nos. 1 to 4: crash points, declared rules, durability,
   sorting errors, a retry storm and the odds of a race. */
(function () {
  'use strict';
  var U = UI, h = UI.h;

  function top(title, tip) { return h('div', { class: 'lab-top' }, h('h3', {}, title), tip ? h('p', { class: 'tip' }, tip) : null); }
  window.labTop = top;

  /* ---------- No. 1: break the sale anywhere ---------- */
  Labs.crash = function (root) {
    var WRITES = [
      { say: 'Mark lot 31 as sold', sql: "UPDATE lots SET sold = true WHERE id = 31" },
      { say: 'Record the payment', sql: 'INSERT INTO payments (lot, amount) VALUES (31, 800)' },
      { say: 'Book the courier', sql: 'INSERT INTO deliveries (lot) VALUES (31)' },
      { say: 'Credit the seller', sql: 'UPDATE sellers SET owed = owed + 800 WHERE id = 5' }
    ];
    var mode = 'none', cut = 2, runs, db, seen = {};
    var list = h('div', { class: 'cutlist' }), out = U.live('outcome'), rowsBox = h('div', { class: 'evidence' });
    var again = U.button('Run it again', function () { attempt(false); }, '');
    var goals = h('ul', { class: 'goals' });
    var pick = U.choice('How the four writes are sent', [{ v: 'none', t: 'Four separate writes' }, { v: 'tx', t: 'One transaction' }, { v: 'id', t: 'Transaction and a request ID' }], mode, function (v) { mode = v; reset(); });

    function lines() {                       // everything that happens, in order
      var l = WRITES.map(function (w, i) { return { say: w.say, sql: w.sql, w: i }; });
      if (mode !== 'none') {
        if (mode === 'id') l.unshift({ say: 'Note the request ID, refuse it if seen before', sql: "INSERT INTO requests (id) VALUES ('r-7f3')", id: true });
        l.unshift({ say: 'Start the transaction', sql: 'BEGIN' });
        l.push({ say: 'Make it all count', sql: 'COMMIT', commit: true });
      }
      l.push({ say: 'Tell the app it worked', sql: '-- reply on the network', reply: true });
      return l;
    }
    function fresh() { return { sold: false, payments: 0, deliveries: 0, owed: 0, ids: 0 }; }
    function apply(d, i) { if (i === 0) d.sold = true; if (i === 1) d.payments++; if (i === 2) d.deliveries++; if (i === 3) d.owed += 800; }

    function attempt(breaks) {
      var l = lines(), draft = JSON.parse(JSON.stringify(db)), refused = false, reached = breaks ? cut : l.length;
      for (var i = 0; i < reached; i++) {
        var s = l[i];
        if (s.id) { if (db.ids) { refused = true; break; } draft.ids = 1; }
        if (s.w !== undefined) { apply(draft, s.w); if (mode === 'none') apply(db, s.w); }
        if (s.commit) db = JSON.parse(JSON.stringify(draft));
      }
      runs.push({ refused: refused });
      show();
    }
    function reset() { db = fresh(); runs = []; cut = Math.min(cut, lines().length - 1); attempt(true); }

    function verdict() {
      var full = db.sold && db.payments === 1 && db.deliveries === 1 && db.owed === 800;
      var empty = !db.sold && !db.payments && !db.deliveries && !db.owed;
      var twice = db.payments > 1 || db.deliveries > 1 || db.owed > 800;
      var l = lines(), lostReply = cut === l.length - 1;
      if (runs.length === 1) {
        if (empty) return ['clean', 'Nothing happened', 'The break came before anything counted. The app got an error and can simply start over.'];
        if (full) return ['wait', 'It worked, but nobody told the app', 'All the work is done and the reply was lost. The app sees a timeout, the same as for a failure. What happens if it tries again?'];
        return ['crime', 'Half a sale', 'Some writes landed and some did not. The app only knows there was an error, not how far it got.'];
      }
      if (runs[runs.length - 1].refused) return ['clean', 'Refused, correctly', 'The database had already seen this request ID, so the second run changed nothing. One sale, once.'];
      if (twice) return ['crime', 'Done twice', (mode === 'none' ? 'The retry repeated writes that had already landed.' : 'A transaction protects against halves, not against repeats. The first run had committed.') + ' The seller is owed $' + db.owed + ' for an $800 lot.'];
      if (full) return ['clean', 'One clean sale', lostReply ? 'All good.' : 'The first run left nothing behind, so the second could start from zero.'];
      return ['crime', 'Still not right', 'The rows do not agree with each other.'];
    }
    function show() {
      var l = lines(), v = verdict();
      U.clear(list);
      l.forEach(function (s, i) {
        if (i > 0) list.appendChild(gap(i));
        var ran = i < cut;
        list.appendChild(h('div', { class: 'cutrow ' + (ran ? 'did' : 'didnt') }, h('span', { class: 'say' }, s.say), h('code', {}, s.sql), h('span', { class: 'ran' }, ran ? 'ran' : 'never ran')));
      });
      U.fill(rowsBox, h('h4', {}, 'What is in the database now'), h('dl', {},
        row('Lot 31', db.sold ? 'sold' : 'for sale'), row('Payments', db.payments + (db.payments === 1 ? ' row' : ' rows'), db.payments > 1), row('Deliveries', db.deliveries + (db.deliveries === 1 ? ' row' : ' rows'), db.deliveries > 1), row('Owed to seller', '$' + db.owed, db.owed > 800)));
      out.className = 'outcome verdict is-' + v[0];
      U.fill(out, U.mark(v[0]), h('div', {}, h('strong', {}, v[1]), h('p', {}, v[2])));
      again.disabled = runs.length > 1;
      if (v[1] === 'Half a sale') seen.half = 1;
      if (v[1] === 'Done twice' && mode !== 'none') seen.twice = 1;
      if (runs.length > 1 && mode === 'id' && cut === l.length - 1 && v[0] === 'clean') seen.safe = 1;
      U.fill(goals, [['half', 'Leave half a sale behind'], ['twice', 'Pay the seller twice in spite of a transaction'], ['safe', 'Lose the reply, retry, and still sell it once']].map(function (g) {
        return h('li', { class: seen[g[0]] ? 'is-met' : '' }, seen[g[0]] ? U.mark('clean') : h('span', { class: 'mark box' }), h('span', {}, g[1]));
      }));
    }
    function row(a, b, bad) { return h('div', { class: 'row' + (bad ? ' bad' : '') }, h('dt', {}, a), h('dd', {}, b)); }
    function gap(i) {
      var on = i === cut;
      var b = h('button', { type: 'button', class: 'gap' + (on ? ' is-cut' : ''), 'aria-pressed': String(on), 'data-gap': String(i), 'aria-label': 'Break after step ' + i }, on ? h('span', {}, 'Power cut here') : null);
      b.addEventListener('click', function () { setCut(i, true); });
      return b;
    }
    function setCut(i, focus) { if (i === cut && runs.length === 1) return; cut = i; reset(); if (focus) { var g = list.querySelector('[data-gap="' + i + '"]'); if (g) g.focus({ preventScroll: true }); } }
    /* Slash across the list with a pen or finger: the nearest gap takes the cut. */
    list.addEventListener('pointermove', function (e) {
      if (!(e.buttons & 1)) return;
      var best = null, bd = 1e9;
      [].forEach.call(list.querySelectorAll('.gap'), function (g) { var r = g.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - e.clientY); if (d < bd) { bd = d; best = +g.getAttribute('data-gap'); } });
      if (best) setCut(best);
    });
    U.fill(root, h('div', { class: 'lab-top' }, h('h3', {}, 'Cut the power'), goals), pick,
      h('p', { class: 'tip' }, 'Tap between two steps, or slash across the list. Then let the app run it again.'),
      h('div', { class: 'split' }, list, h('div', {}, out, rowsBox, h('div', { class: 'tools' }, again, U.button('Reset', function () { mode = 'none'; pick.set('none'); cut = 2; reset(); }, 'small plain')))));
    reset();
  };

  /* ---------- No. 2: rules the database knows and rules it does not ---------- */
  Labs.rules = function (root) {
    var on = { unique: false, fk: false, check: false }, accepted = [];
    var RULES = [['unique', 'UNIQUE (badge number)'], ['fk', 'FOREIGN KEY (case to detective)'], ['check', 'CHECK (fee >= 0)']];
    var TRY = [
      { t: 'Hire a second detective with badge 12', by: 'unique', bad: 'two people share badge 12' },
      { t: 'Give case 9 to detective 404, who does not exist', by: 'fk', bad: 'case 9 belongs to nobody' },
      { t: 'Set a fee of -50 dollars', by: 'check', bad: 'a client is paid to be a client' },
      { t: 'Promise fees of 900 when the agency\'s budget for all cases is 700', by: null, bad: 'the agency has promised money it does not have' }
    ];
    var log = U.live('replylist'), box = h('div', { class: 'trybox' });
    function draw() {
      U.fill(box, TRY.map(function (t, i) {
        var state = accepted[i];
        return h('div', { class: 'tryrow' }, U.button('Try it', function () { attempt(i); }, 'small'), h('div', {}, h('p', {}, t.t), state ? h('p', { class: 'res ' + state[0] }, U.mark(state[0] === 'bad' ? 'crime' : 'clean'), state[1]) : null));
      }));
    }
    function attempt(i) {
      var t = TRY[i], stopped = t.by && on[t.by];
      accepted[i] = stopped ? ['good', 'Rejected. The transaction aborts and nothing is saved.'] : ['bad', 'Committed. Now ' + t.bad + '.'];
      draw();
      var b = box.querySelectorAll('button')[i]; if (b) b.focus({ preventScroll: true });
      U.fill(log, h('p', {}, accepted[i][1] + (!t.by ? ' None of the three rules can say this, because it is about a sum over many rows. Your code has to check it, safely.' : '')));
    }
    function build() {
      on = { unique: false, fk: false, check: false }; accepted = [];
      U.fill(root, top('Tell the database your rules', 'Send the four bad writes with no rules declared. Then declare some and send them again.'),
        h('fieldset', { class: 'choice' }, h('legend', {}, 'Declared in the schema'), RULES.map(function (r) { return U.toggle(r[1], false, function (v) { on[r[0]] = v; }); })),
        box, log, h('div', { class: 'tools' }, U.button('Reset', build, 'small plain')));
      U.clear(log); draw();
    }
    build();
  };

  /* ---------- No. 2: which disasters does a commit survive? ---------- */
  Labs.durable = function (root) {
    var P, DEF = { fsync: false, sum: false, async: false, sync: false, backup: false }, board = h('div', { class: 'disasters' }), note = U.live('outcome');
    var PROT = [['fsync', 'Wait for the disk (fsync)'], ['sum', 'Checksums'], ['async', 'Copy to another machine, do not wait'], ['sync', 'Copy to another machine and wait'], ['backup', 'Nightly backup, kept for months']];
    /* Where is the payment one moment after "committed"? */
    function places() { return { mem: true, disk: P.fsync, mem2: P.sync, disk2: P.sync && P.fsync }; }
    var DIS = [
      { t: 'The database process crashes', f: function () { return [1, 'The operating system still holds the write and passes it to the disk.']; } },
      { t: 'Power cut on one machine', f: function (w) { return w.disk ? [1, 'It was on disk. The log is replayed on restart.'] : w.mem2 ? [1, 'Lost here, but the second machine had it in memory.'] : [0, 'It was only in memory. The customer was told "paid", and it is gone.']; } },
      { t: 'The machine dies for good, disk readable', f: function (w) { return w.mem2 ? [1, 'The other copy takes over at once.'] : w.disk ? [2, 'Not lost, but nobody can reach it until the disk is moved to another machine.'] : [0, 'Never reached the disk.']; } },
      { t: 'The disk itself fails', f: function (w) { return w.mem2 ? [1, 'The other machine has it.'] : P.async ? [0, 'The copy was a moment behind, and this payment was in that moment.'] : [0, 'That was the only copy.']; } },
      { t: 'Power cut in the whole building', f: function (w) { return w.disk || w.disk2 ? [1, 'Every memory was wiped, and the disk remembered.'] : [0, w.mem2 ? 'Two copies, both in memory, both wiped. One cause took out everything.' : 'It was only in memory.']; } },
      { t: 'Power cut, and the disk lied about being done', f: function (w) { return w.mem2 ? [1, 'The second machine still had it. This is why one guarantee is never enough.'] : [0, w.disk ? 'You asked for fsync, the drive said yes, and it was not true.' : 'It was only in memory.']; } },
      { t: 'A block rots quietly, noticed next month', f: function () { return P.sum && (P.sync || P.async || P.backup) ? [1, 'The checksum flagged it and another copy replaced it.'] : P.backup ? [2, 'An old backup has a good copy, once somebody notices and digs it out.'] : P.sum ? [2, 'You know the block is bad. You have nothing to replace it with.'] : [0, 'Nobody noticed, and by now the damage may be in the copies too.']; } }
    ];
    function draw() {
      var w = places(), ok = 0;
      U.fill(board, DIS.map(function (d) {
        var r = d.f(w); if (r[0] === 1) ok++;
        return h('div', { class: 'disaster d' + r[0] }, U.mark(['crime', 'clean', 'wait'][r[0]]), h('div', {}, h('h4', {}, d.t), h('p', {}, h('b', {}, ['Lost. ', 'Safe. ', 'Out of reach. '][r[0]]), r[1])));
      }));
      U.fill(note, h('p', {}, h('b', {}, ok + ' of ' + DIS.length + ' disasters survived. '), P.sync || P.fsync ? 'Every commit now waits for ' + [P.fsync ? 'the disk' : '', P.sync ? 'the other machine' : ''].filter(Boolean).join(' and ') + '.' : 'Commits are very fast, because nothing waits for anything.', ok === DIS.length ? ' And a fire that takes the building with all copies and backups still beats you.' : ''));
    }
    function build() {
      P = Object.assign({}, DEF);
      U.fill(root, top('You just said "paid"', 'Switch protections on and watch each disaster. What is the smallest set that survives them all?'),
        h('fieldset', { class: 'choice' }, h('legend', {}, 'Before replying to the customer'), PROT.map(function (p) { return U.toggle(p[1], false, function (v) { P[p[0]] = v; draw(); }); })),
        note, board, h('div', { class: 'tools' }, U.button('Reset', build, 'small plain')));
      draw();
    }
    build();
  };

  /* ---------- No. 3: sort the incidents ---------- */
  Labs.trays = function (root) {
    var TRAYS = [['go', 'Just run it again'], ['care', 'Run it again, with a safeguard'], ['no', 'Do not run it again']];
    var CARDS = [
      { t: 'Deadlock: you and another transaction were waiting for each other, and you were aborted', a: 'go', r: { ok: 'Yes. You were rolled back cleanly, and the other side is through.', care: 'No safeguard needed. The abort already guarantees nothing was saved.', no: 'It is temporary. The jam cleared when you were aborted.' } },
      { t: 'Timeout while waiting for the answer to COMMIT', a: 'care', r: { ok: 'Yes. It may have committed. Send a request ID so a repeat is recognised.', go: 'Careful. If the commit did go through, this does the work twice.', no: 'If it did not commit, giving up loses the work. Retry with a request ID.' } },
      { t: 'Unique constraint: this email already exists', a: 'no', r: { ok: 'Yes. It will fail for ever. Tell the user.', go: 'The same row will be refused the same way every time.', care: 'No safeguard turns a duplicate into a new email.' } },
      { t: 'Database refuses connections: too busy', a: 'care', r: { ok: 'Yes. Wait, wait longer each time, add some randomness, and stop after a few tries.', go: 'Everyone doing that at once keeps the database down.', no: 'It will probably recover. Try later, slowly.' } },
      { t: 'Could not serialize access: isolation conflict', a: 'go', r: { ok: 'Yes. The database protected you. Start again from the first read.', care: 'A clean abort needs no safeguard. Just rerun the whole thing, reads included.', no: 'This is the normal, temporary price of strong isolation.' } },
      { t: 'Aborted, but the code had already sent a text message', a: 'care', r: { ok: 'Yes. Move the message to after the commit, otherwise each retry sends another.', go: 'The rollback did not unsend the text. A retry sends a second one.', no: 'The data work still needs doing. It is the text that has to move.' } },
      { t: 'The leader died before you sent COMMIT, and a standby took over', a: 'go', r: { ok: 'Yes. No commit was sent, so the transaction was dropped. Reconnect and go.', care: 'Without a COMMIT it cannot have taken effect. Nothing to guard against.', no: 'A new leader is ready in moments. This one goes away.' } }
    ];
    var where, wrong, sel, pile = h('div', { class: 'pile' }), trays = h('div', { class: 'trays' }), say = U.live('outcome');
    function card(i) {
      var c = CARDS[i], placed = where[i];
      var el = h('button', { type: 'button', class: 'incident' + (sel === i ? ' is-sel' : '') + (placed ? ' is-placed' : ''), 'aria-pressed': String(sel === i), 'data-c': String(i) }, h('span', {}, c.t), placed ? null : h('span', { class: 'handle', 'aria-hidden': 'true', html: '<svg viewBox="0 0 20 30"><path d="M4 11L10 4L16 11M4 19L10 26L16 19"/></svg>' }));
      if (placed) { el.disabled = true; return el; }
      el.addEventListener('click', function () { if (el.dragged) { el.dragged = false; return; } sel = sel === i ? null : i; draw(); refocus(i); });
      el.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        var x0 = e.clientX, y0 = e.clientY, top0 = window.scrollY, moved = false, pid = e.pointerId, last = null, roll = 0;
        try { el.setPointerCapture(pid); } catch (x) { /* pointer already gone */ }
        function hit(ev) { return [].filter.call(trays.children, function (t) { var r = t.getBoundingClientRect(); return ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom; })[0]; }
        /* Held near the bottom or top of the window, the page rolls along to the trays. */
        function edge() {
          roll = 0; if (!moved || !last) return;
          var d = last.clientY > window.innerHeight - 90 ? 10 : last.clientY < 90 ? -10 : 0, was = window.scrollY;
          if (d) { window.scrollBy({ top: d, behavior: 'instant' }); if (window.scrollY !== was) mv(last); }
        }
        function mv(ev) {
          last = ev;
          if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 7) return;
          moved = true; el.classList.add('is-held');
          el.style.transform = 'translate(' + (ev.clientX - x0) + 'px,' + (ev.clientY - y0 + window.scrollY - top0) + 'px) rotate(-2deg)';
          if (!roll) roll = requestAnimationFrame(edge);
          var t = hit(ev); [].forEach.call(trays.children, function (q) { q.classList.toggle('is-over', q === t); });
        }
        function done(ev) {
          if (roll) cancelAnimationFrame(roll);
          roll = 1;
          el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', done); el.removeEventListener('pointercancel', done);
          el.classList.remove('is-held'); el.style.transform = '';
          var t = ev.type === 'pointerup' && moved && hit(ev);
          [].forEach.call(trays.children, function (q) { q.classList.remove('is-over'); });
          if (moved) { el.dragged = true; setTimeout(function () { el.dragged = false; }, 60); }
          if (t) drop(i, t.getAttribute('data-t'));
        }
        el.addEventListener('pointermove', mv); el.addEventListener('pointerup', done); el.addEventListener('pointercancel', done);
      });
      return el;
    }
    function refocus(i) { var b = root.querySelector('[data-c="' + i + '"]'); if (b) b.focus({ preventScroll: true }); }
    function drop(i, tray) {
      var c = CARDS[i], ok = c.a === tray;
      if (ok) { where[i] = tray; sel = null; } else { wrong++; sel = i; }
      draw();
      U.fill(say, U.mark(ok ? 'clean' : 'crime'), h('div', {}, h('p', {}, ok ? c.r.ok : c.r[tray]), Object.keys(where).length === CARDS.length ? h('p', {}, h('b', {}, wrong ? 'All sorted, with ' + wrong + ' second ' + (wrong === 1 ? 'thought.' : 'thoughts.') : 'All seven right first time.')) : null));
      say.className = 'outcome verdict ' + (ok ? 'is-clean' : 'is-crime');
      if (!ok) refocus(i);
    }
    function draw() {
      U.fill(pile, h('div', { class: 'cards' }, CARDS.map(function (c, i) { return where[i] ? null : [card(i), sel === i ? h('div', { class: 'quicktrays', role: 'group', 'aria-label': 'Put it in' }, TRAYS.map(function (t) { return U.button(t[1], function () { drop(i, t[0]); }, 'small'); })) : null]; })), Object.keys(where).length === CARDS.length ? h('p', { class: 'empty' }, 'The pile is empty.') : null);
      U.fill(trays, TRAYS.map(function (t) {
        var b = h('div', { class: 'tray', 'data-t': t[0] }, h('button', { type: 'button', class: 'traylabel', 'aria-disabled': sel === null ? 'true' : null }, t[1]), CARDS.map(function (c, i) { return where[i] === t[0] ? h('p', { class: 'filed' }, c.t) : null; }));
        b.addEventListener('click', function () { if (sel !== null) drop(sel, t[0]); });
        return b;
      }));
    }
    function build() {
      where = {}; wrong = 0; sel = null;
      say.className = 'outcome'; U.fill(say, h('p', {}, 'Pick a card.'));
      U.fill(root, top('Seven incidents, three trays'), pile, trays, say, h('div', { class: 'tools' }, U.button('Reset', build, 'small plain')));
      draw();
    }
    build();
  };

  /* ---------- No. 3: a queue, a rush and three retry policies ---------- */
  /* Four hundred clients. Each sends a request, waits for the answer, pauses
     about five seconds and sends the next. During the rush more turn up. */
  var SIM = { cap: 100, base: 80, dt: 0.05, end: 40, rush: [8, 13], timeout: 1, think: 5 };
  function stormRun(policy, rush) {
    var r = U.rng(5), clients = [], q = [], head = 0, out = [], good = 0, waste = 0, credit = 0, T = Math.round(SIM.end / SIM.dt), i;
    function pause() { return -Math.log(1 - r()) * SIM.think; }
    for (i = 0; i < SIM.base * SIM.think; i++) clients.push({ at: r() * SIM.think, a: 0, sent: null, until: 1e9 });
    for (i = 0; i < (rush - SIM.base) * SIM.think; i++) clients.push({ at: SIM.rush[0] + r() * SIM.think, a: 0, sent: null, until: SIM.rush[1] });
    for (var k = 0; k < T; k++) {
      var t = k * SIM.dt;
      clients.forEach(function (c) {
        if (c.sent && t - c.sent.t > SIM.timeout) {            // gives up, but its request stays queued
          c.sent.gone = true; c.sent = null; c.a++;
          c.at = policy === 'now' ? t + SIM.dt : policy === 'none' || c.a > 3 ? t + pause() : t + Math.pow(2, c.a) * (0.5 + r());
          if (policy !== 'now' && (policy === 'none' || c.a > 3)) c.a = 0;
        }
        if (!c.sent && c.at <= t && t < c.until) { c.sent = { t: t, c: c, gone: false }; q.push(c.sent); }
      });
      var g = 0, w = 0;
      for (credit = Math.min(credit, 1) + SIM.cap * SIM.dt; credit >= 1 && head < q.length; credit--) {
        var e = q[head++];
        if (e.gone) { w++; continue; }
        g++; e.c.sent = null; e.c.a = 0; e.c.at = t + pause();
      }
      good += g; waste += w;
      out.push([t, g / SIM.dt, w / SIM.dt]);
    }
    return { pts: out, good: good, waste: waste };
  }
  Labs.stormRun = stormRun;
  Labs.storm = function (root) {
    var policy = 'now', rush = 160, plot = h('div', { class: 'plot' }), say = U.live('outcome');
    var redraw;
    function draw(w) {
      var s = stormRun(policy, rush), H = w < 520 ? 210 : 240, L = 44, R = 10, B = 30, TT = 14, iw = w - L - R, ih = H - B - TT;
      var x = function (t) { return L + t / SIM.end * iw; }, y = function (v) { return TT + ih - v / 110 * ih; };
      var bins = [], per = 10;
      for (var i = 0; i < s.pts.length; i += per) { var g = 0, ww = 0; for (var j = i; j < i + per; j++) { g += s.pts[j][1] / per; ww += s.pts[j][2] / per; } bins.push([s.pts[i][0], g, ww]); }
      var bw = iw / bins.length;
      U.fill(plot, U.svg('svg', { width: w, height: H, role: 'img', 'aria-label': 'Requests per second over 40 seconds, split into answered in time and wasted' },
        U.svg('rect', { x: x(SIM.rush[0]), y: TT, width: x(SIM.rush[1]) - x(SIM.rush[0]), height: ih, class: 'p-rush' }),
        [0, 50, 100].map(function (v) { return [U.svg('line', { x1: L, x2: w - R, y1: y(v), y2: y(v), class: 'p-grid' }), U.svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(v))]; }),
        bins.map(function (b) { return [U.svg('rect', { x: x(b[0]), y: y(b[1]), width: Math.max(1, bw - 1), height: Math.max(0, y(0) - y(b[1])), class: 'p-good' }), U.svg('rect', { x: x(b[0]), y: y(b[1] + b[2]), width: Math.max(1, bw - 1), height: Math.max(0, y(0) - y(b[2])), class: 'p-waste' })]; }),
        U.svg('text', { x: x(SIM.rush[0]) + 4, y: TT + 13 }, 'rush'),
        [0, 10, 20, 30, 40].map(function (t) { return U.svg('text', { x: x(t), y: H - 8, 'text-anchor': t === 0 ? 'start' : t === 40 ? 'end' : 'middle' }, t + ' s'); })));
      var last = bins.slice(-6).reduce(function (a, b) { return a + b[1]; }, 0) / 6;
      say.className = 'outcome verdict ' + (last < 40 ? 'is-crime' : last < 75 ? 'is-wait' : 'is-clean');
      U.fill(say, U.mark(last < 40 ? 'crime' : last < 75 ? 'wait' : 'clean'), h('div', {}, h('strong', {}, last < 40 ? 'Never recovers' : last < 75 ? 'Still limping' : 'Recovers'),
        h('p', {}, 'Half a minute after the rush, ' + Math.round(last) + ' of 80 requests a second get an answer in time. ' + (last < 40 ? 'The server is busy all right, with requests whose senders have already given up and sent another.' : Math.round(s.waste) + ' answers in total came too late to be of use.'))));
    }
    function build() {
      policy = 'now'; rush = 160;
      U.fill(root, top('Kick it while it is down', 'The server works at full speed the whole time. Compare what clients do after a one second timeout.'),
        U.choice('After a timeout, clients', [{ v: 'now', t: 'Retry at once, for ever' }, { v: 'backoff', t: 'Back off: wait 2, 4, 8 seconds, then stop' }, { v: 'none', t: 'Give up' }], policy, function (v) { policy = v; redraw(); }),
        U.slider('Requests per second during the rush', 90, 260, 10, rush, function (v) { return v + ' /s'; }, function (v) { rush = v; redraw(); }),
        plot, h('p', { class: 'key' }, h('span', { class: 'k k-good' }, 'answered in time'), h('span', { class: 'k k-waste' }, 'worked on, but the client had left')), say, h('div', { class: 'tools' }, U.button('Reset', build, 'small plain')));
      redraw = U.onWidth(plot, draw); redraw();
    }
    build();
  };

  /* ---------- No. 4: how rare is rare ---------- */
  Labs.odds = function (root) {
    var rate = 2, gap = 30, out = U.live('outcome');
    function draw() {
      var p = 1 - Math.exp(-rate * gap / 1000), day = rate * 86400 * p;
      U.fill(out, h('p', { class: 'bignum' }, day >= 10 ? Math.round(day).toLocaleString('en') : day.toFixed(1), h('span', {}, ' overlaps a day')),
        h('p', {}, 'Each request has a ' + (p * 100 < .01 ? 'less than 0.01' : (p * 100).toFixed(p < .01 ? 2 : 1)) + '% chance that another one arrives inside its gap. An attacker who sends 100 requests at once does not need luck at all.'));
    }
    var rateBox = U.slider('Requests to the same row', 0.1, 20, 0.1, rate, function (v) { return v.toFixed(1) + ' per second'; }, function (v) { rate = v; draw(); });
    var gapBox = U.slider('Gap between read and write', 1, 300, 1, gap, function (v) { return v + ' ms'; }, function (v) { gap = v; draw(); });
    U.fill(root, top('Bonus pages: one in a thousand happens all day', 'Two numbers decide it: how often one busy row is hit, and how long your code pauses between reading and writing.'),
      rateBox, gapBox, out, h('div', { class: 'tools' }, U.button('Reset', function () { rate = 2; gap = 30; rateBox.set(rate); gapBox.set(gap); draw(); }, 'small plain')));
    draw();
  };
})();
