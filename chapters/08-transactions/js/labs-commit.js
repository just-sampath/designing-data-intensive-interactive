/* Interactives for Nos. 14 to 16: two-phase commit with anything allowed to
   crash, message delivery, and the final eight cases. */
(function () {
  'use strict';
  var U = UI, h = UI.h, top = labTop;

  /* ---------- No. 14: the protocol as a small state machine ----------
     Pure functions over a state object, so it can be tested without a page. */
  var NAMES = ['Lots', 'Payments', 'Couriers'];
  function fresh(mode) {
    return { mode: mode, up: true, log: [], logLost: false, decision: null, stage: 'ready', sent: {}, acks: {}, queue: 0, note: '',
      parts: NAMES.map(function (n) { return { name: n, up: true, st: 'working', no: false, asked: false, log: [], forced: false }; }) };
  }
  function locksHeld(s) { return s.parts.filter(function (p) { return p.st === 'prepared' || (p.st === 'working' && s.stage !== 'over'); }).length; }
  function split(s) { var c = s.parts.some(function (p) { return p.st === 'committed'; }), a = s.parts.some(function (p) { return p.st === 'aborted'; }); return c && a; }
  function settled(s) { return s.parts.every(function (p) { return p.st === 'committed' || p.st === 'aborted'; }); }
  function put(p, st, word) { p.st = st; p.log.push(word); }

  function step(s) {
    var i, p;
    if (s.parts.some(function (q) { return q.st === 'prepared'; })) s.queue++;
    if (settled(s)) { s.stage = 'over'; s.note = split(s) ? 'It is over, and the databases disagree.' : 'It is over, and everyone agrees.'; return s; }

    if (s.mode === 'one') {                               // just tell everyone to commit
      for (i = 0; i < 3; i++) {
        p = s.parts[i]; if (s.sent[i]) continue;
        if (!s.up) { p = s.parts[i]; if (p.up) { put(p, 'aborted', 'connection lost, rolled back'); s.sent[i] = 1; s.note = p.name + ' lost its connection before any commit arrived, so it rolled back.'; } else { s.sent[i] = 1; put(p, 'aborted', 'crashed, rolled back'); s.note = p.name + ' was down and rolls back when it recovers.'; } return s; }
        s.sent[i] = 1;
        if (!p.up) { put(p, 'aborted', 'crashed before commit, rolled back'); s.note = p.name + ' was down. On recovery it finds no commit record and rolls back.'; }
        else if (p.no) { put(p, 'aborted', 'constraint broken, rolled back'); s.note = p.name + ' hit a broken constraint and aborted, on its own.'; }
        else { put(p, 'committed', 'commit'); s.note = p.name + ' committed. Its rows are visible to everybody now.'; }
        return s;
      }
      return s;
    }

    if (!s.up) {                                          // coordinator down: who may act alone?
      for (i = 0; i < 3; i++) { p = s.parts[i]; if (p.up && p.st === 'working') { put(p, 'aborted', 'abort, never promised anything'); s.note = p.name + ' had not voted, so it is free to time out and abort.'; return s; } }
      var stuck = s.parts.filter(function (q) { return q.st === 'prepared'; }).map(function (q) { return q.name; });
      s.note = stuck.length ? stuck.join(' and ') + (stuck.length > 1 ? ' are' : ' is') + ' in doubt. ' + s.queue + ' other requests are waiting for ' + (stuck.length > 1 ? 'their' : 'its') + ' rows.' : 'Nothing can move until somebody restarts.';
      return s;
    }
    if (s.stage === 'orphan') {
      for (i = 0; i < 3; i++) { p = s.parts[i]; if (p.up && p.st === 'working') { put(p, 'aborted', 'abort, never promised anything'); s.note = p.name + ' had not voted, so it is free to time out and abort.'; return s; } }
      s.note = 'The coordinator has no memory of this transaction. Somebody has to look at each database and decide by hand.'; return s; }

    if (!s.decision) {
      s.stage = 'prepare';
      for (i = 0; i < 3; i++) {
        p = s.parts[i]; if (p.asked) continue;
        p.asked = true;
        if (!p.up) { s.veto = p.name + ' did not answer'; s.note = 'No answer from ' + p.name + '. Silence counts as no.'; }
        else if (p.st === 'aborted') { s.veto = p.name + ' has already aborted'; s.note = p.name + ' has already aborted, so it says no.'; }
        else if (p.no) { put(p, 'aborted', 'vote no, abort'); s.veto = p.name + ' voted no'; s.note = p.name + ' cannot keep the promise and votes no.'; }
        else { put(p, 'prepared', 'prepared, vote yes'); s.note = p.name + ' has everything on disk and votes yes. It can no longer back out.'; }
        return s;
      }
      s.decision = s.veto ? 'abort' : 'commit'; s.log.push('decision: ' + s.decision); s.stage = 'tell';
      s.note = s.veto ? s.veto + ', so the coordinator writes "abort" to its disk.' : 'Three times yes. The coordinator writes "commit" to its disk. This is the commit point.';
      return s;
    }
    for (i = 0; i < 3; i++) {
      p = s.parts[i]; if (s.acks[i] || p.st === 'committed' || p.st === 'aborted') continue;
      if (!p.up) continue;
      s.acks[i] = 1;
      put(p, s.decision === 'commit' ? 'committed' : 'aborted', s.decision === 'commit' ? 'commit' : 'abort');
      s.note = p.name + ' gets the word and ' + (s.decision === 'commit' ? 'commits' : 'aborts') + '. Its locks are free.';
      if (settled(s)) { s.log.push('done'); }
      return s;
    }
    s.note = 'The coordinator keeps retrying ' + s.parts.filter(function (q) { return !q.up; }).map(function (q) { return q.name; }).join(' and ') + '. It will not change its mind.';
    return s;
  }
  function toggleCoord(s) {
    if (s.up) { s.up = false; s.note = 'The coordinator is gone.'; return s; }
    s.up = true;
    if (s.mode === 'one') { s.note = 'The coordinator is back.'; return s; }
    if (s.logLost === 'all') { s.stage = 'orphan'; s.decision = null; s.note = 'The coordinator is back with an empty log. It has never heard of this transaction.'; return s; }
    var d = s.log.filter(function (l) { return l.indexOf('decision') === 0; })[0];
    if (d) { s.decision = d.split(': ')[1]; s.stage = 'tell'; s.note = 'The coordinator is back, reads "' + s.decision + '" in its log and carries on telling everyone.'; }
    else if (s.stage !== 'ready') { s.decision = 'abort'; s.log.push('decision: abort'); s.stage = 'tell'; s.note = 'The coordinator is back. Its log holds no decision, so the answer is abort.'; }
    else s.note = 'The coordinator is back. Nothing had started yet.';
    return s;
  }
  function wipe(s, how) {
    if (how === 'all') { s.log = []; s.logLost = 'all'; s.decision = null; s.note = 'The coordinator\'s disk is dead. Its log is lost.'; }
    else { s.log = s.log.filter(function (l) { return l.indexOf('decision') !== 0 && l !== 'done'; }); s.logLost = 'tail'; s.note = 'The last entry of the log is lost.'; }
    return s;
  }
  function togglePart(s, i) {
    var p = s.parts[i];
    if (p.up) { p.up = false; s.note = p.name + ' has crashed.'; return s; }
    p.up = true;
    if (p.st === 'working') { put(p, 'aborted', 'recovered, no promise made, abort'); s.note = p.name + ' is back. It had promised nothing, so it rolls back.'; }
    else if (p.st === 'prepared') s.note = p.name + ' is back. It finds its own promise on disk, takes its locks again and waits for the verdict.';
    else s.note = p.name + ' is back. Its part was already finished.';
    return s;
  }
  function force(s, i, what) { var p = s.parts[i]; p.forced = true; put(p, what === 'commit' ? 'committed' : 'aborted', 'heuristic ' + what); s.note = 'You ordered ' + p.name + ' to ' + what + ' without knowing the decision.'; return s; }
  window.TwoPC = { fresh: fresh, step: step, toggleCoord: toggleCoord, togglePart: togglePart, wipe: wipe, force: force, split: split, settled: settled };

  Labs.twopc = function (root) {
    var s, mode = 'two', met = {}, stage = h('div', { class: 'tpc' }), note = U.live('outcome'), goals = h('ul', { class: 'goals' });
    var WORD = { working: 'working', prepared: 'voted yes, in doubt', committed: 'committed', aborted: 'aborted' };
    var go = U.button('Next step', function () { step(s); draw(); });
    function act(f) { return function () { f(); draw(); }; }
    function draw() {
      var over = settled(s), bad = split(s), forced = s.parts.some(function (p) { return p.forced; });
      if (s.mode === 'two' && over && !bad && s.parts[0].st === 'committed') met.ok = 1;
      if (s.mode === 'one' && bad) met.naive = 1;
      if (!s.up && s.parts.some(function (p) { return p.st === 'prepared'; }) && s.queue > 2) met.doubt = 1;
      if (s.mode === 'two' && bad) met.broken = 1;
      var coord = h('div', { class: 'node coord' + (s.up ? '' : ' is-down') }, h('h4', {}, 'Coordinator'), h('p', { class: 'state' }, s.up ? s.stage === 'orphan' ? 'running, knows nothing' : s.decision ? 'decided: ' + s.decision : s.stage === 'prepare' ? 'collecting votes' : 'ready' : 'crashed'),
        h('div', { class: 'logpaper' }, h('b', {}, 'Its log on disk'), s.log.length ? s.log.map(function (l) { return h('code', {}, l); }) : h('code', { class: 'nil' }, s.logLost === 'all' ? 'lost' : 'empty')),
        h('div', { class: 'tools' }, U.button(s.up ? 'Crash it' : 'Restart it', act(function () { toggleCoord(s); }), 'small'),
          !s.up && s.mode === 'two' && s.logLost !== 'all' ? U.button('Destroy its log', act(function () { wipe(s, 'all'); }), 'small plain') : null,
          !s.up && s.mode === 'two' && !s.logLost && s.log.length ? U.button('Lose the last log entry', act(function () { wipe(s, 'tail'); }), 'small plain') : null));
      var ps = s.parts.map(function (p, i) {
        var doubt = p.st === 'prepared';
        return h('div', { class: 'node part st-' + p.st + (p.up ? '' : ' is-down') }, h('h4', {}, p.name), h('p', { class: 'state' }, U.mark({ working: 'wait', prepared: 'wait', committed: 'clean', aborted: 'crime' }[p.st]), (p.up ? '' : 'crashed, ') + WORD[p.st]),
          h('div', { class: 'logpaper' }, h('b', {}, 'Log'), p.log.length ? p.log.map(function (l) { return h('code', {}, l); }) : h('code', { class: 'nil' }, 'writes, no promise')),
          doubt ? h('p', { class: 'small' }, 'Row locks held. ' + s.queue + ' waiting.') : null,
          h('div', { class: 'tools' }, U.button(p.up ? 'Crash' : 'Restart', act(function () { togglePart(s, i); }), 'small'),
            p.st === 'working' && !p.asked && !s.sent[i] ? U.toggle('Will refuse', p.no, function (v) { p.no = v; s.note = v ? p.name + ' has found a broken constraint.' : p.name + ' is fine again.'; draw(); }) : null,
            doubt && p.up && (!s.up || s.stage === 'orphan') ? [U.button('Force commit', act(function () { force(s, i, 'commit'); }), 'small plain'), U.button('Force abort', act(function () { force(s, i, 'abort'); }), 'small plain')] : null));
      });
      U.fill(stage, coord, h('div', { class: 'wires', 'aria-hidden': 'true' }), h('div', { class: 'parts' }, ps));
      note.className = 'outcome verdict ' + (bad ? 'is-crime' : over ? 'is-clean' : 'is-wait');
      U.fill(note, U.mark(bad ? 'crime' : over ? 'clean' : 'wait'), h('div', {}, h('strong', {}, bad ? 'Split' : over ? 'Agreed' : 'Undecided'), h('p', {}, s.note + (bad && forced ? ' A forced decision broke atomicity.' : ''))));
      go.disabled = over;
      U.fill(goals, [['naive', 'With one phase, end up with a split'], ['ok', 'With two phases, commit cleanly'], ['doubt', 'Leave somebody in doubt until a queue forms'], ['broken', 'Break two-phase commit anyway']].map(function (g) { return h('li', { class: met[g[0]] ? 'is-met' : '' }, met[g[0]] ? U.mark('clean') : h('span', { class: 'mark box' }), h('span', {}, g[1])); }));
    }
    function build() { s = fresh(mode); s.note = mode === 'one' ? 'The app has written its rows on all three. Now it simply tells each one to commit.' : 'The app has written its rows on all three. Next, the coordinator asks whether each can commit.'; draw(); }
    U.fill(root, h('div', { class: 'lab-top' }, h('h3', {}, 'One sale, three databases'), goals),
      U.choice('How to commit', [{ v: 'one', t: 'One phase: just tell them' }, { v: 'two', t: 'Two phases: ask, then tell' }], mode, function (v) { mode = v; build(); }),
      h('div', { class: 'tools' }, go, U.button('Start over', build, 'plain')), note, stage);
    build();
  };

  /* ---------- No. 15: crash the worker everywhere ---------- */
  var PLANS = {
    first: { t: 'Acknowledge, then work', steps: ['ack', 'begin', 'stock', 'commit', 'sms'] },
    last: { t: 'Work, then acknowledge', steps: ['begin', 'stock', 'commit', 'sms', 'ack'] },
    both: { t: 'Commit database and queue together', steps: ['begin', 'stock', 'sms', 'commit+ack'] },
    ids: { t: 'Message ID in the same transaction', steps: ['begin', 'id', 'stock', 'commit', 'sms', 'ack', 'forget'] }
  };
  var SAY = { ack: 'Tell the queue: done', begin: 'BEGIN', id: "INSERT the message ID, stop if it's there", stock: 'Take one crate out of stock', commit: 'COMMIT', sms: 'Text the warehouse', 'commit+ack': 'COMMIT and acknowledge, atomically', forget: 'Later: delete the message ID' };
  /* Run the plan with a crash after "cut" steps, then once more if the queue
     still thinks the message is open. Returns what the world ends up with. */
  function deliver(plan, cut) {
    var w = { stock: 10, texts: 0, acked: false, ids: 0, runs: 0, log: [] };
    function once(limit) {
      w.runs++; var tx = null, i, st = PLANS[plan].steps;
      for (i = 0; i < st.length && i < limit; i++) {
        var s = st[i];
        if (s === 'begin') tx = { stock: 0, id: 0 };
        else if (s === 'id') { if (w.ids) { w.acked = true; w.log.push('Seen this ID before. Acknowledged and dropped.'); return; } tx.id = 1; }
        else if (s === 'stock') tx.stock = 1;
        else if (s === 'commit' || s === 'commit+ack') { w.stock -= tx.stock; w.ids += tx.id; tx = null; if (s === 'commit+ack') w.acked = true; }
        else if (s === 'sms') w.texts++;
        else if (s === 'ack') w.acked = true;
        else if (s === 'forget') w.ids = 0;
      }
    }
    once(cut);
    if (!w.acked) once(99);
    return w;
  }
  window.Deliver = { plans: PLANS, run: deliver };
  Labs.delivery = function (root) {
    var plan = 'last', cut = 3, list = h('div', { class: 'cutlist' }), out = U.live('outcome'), strip = h('div', { class: 'evidence' });
    function draw() {
      var st = PLANS[plan].steps; cut = Math.min(cut, st.length);
      U.clear(list);
      st.forEach(function (s, i) {
        if (i) list.appendChild(gap(i));
        list.appendChild(h('div', { class: 'cutrow ' + (i < cut ? 'did' : 'didnt') }, h('span', { class: 'say' }, SAY[s]), h('span', { class: 'ran' }, i < cut ? 'ran' : 'crashed first')));
      });
      list.appendChild(gap(st.length));
      var w = deliver(plan, cut), took = 10 - w.stock, ok = took === 1;
      out.className = 'outcome verdict is-' + (ok ? 'clean' : 'crime');
      U.fill(out, U.mark(ok ? 'clean' : 'crime'), h('div', {}, h('strong', {}, took === 0 ? 'The sale was forgotten' : took === 1 ? 'Counted once' : 'Counted twice'), h('p', {},
        cut === st.length ? 'No crash this time. ' : 'The worker crashed, ' + (w.runs > 1 ? 'the queue delivered the message again, ' : 'and the queue thinks the job is done, ') + (w.log.length ? 'and the second run found the ID and stopped. ' : w.runs > 1 ? 'and the second run went through. ' : 'so nobody tries again. '),
        took + (took === 1 ? ' crate' : ' crates') + ' left the books. ', w.texts === 1 ? 'The warehouse got one text.' : w.texts ? 'The warehouse got ' + w.texts + ' texts. Nothing can take the extra one back.' : 'The warehouse got no text at all.')));
      var all = []; for (var c = 1; c <= st.length; c++) all.push(deliver(plan, c));
      var bad = all.filter(function (x) { return x.stock !== 9; }).length;
      U.fill(strip, h('h4', {}, 'Every crash point for this strategy'), h('p', { class: 'tally' }, h('b', {}, bad ? bad + ' of ' + all.length + ' go wrong. ' : 'The stock is right every time. '), all.some(function (x) { return x.texts !== 1; }) ? 'The text message is not covered by any of this: some crash points send none or two.' : ''),
        h('div', { class: 'cells' }, all.map(function (x, i) { var k = x.stock === 9 ? 'clean' : 'crime'; var b = h('button', { type: 'button', class: 'cell cell-' + k + (cut === i + 1 ? ' is-on' : ''), 'aria-label': (i + 1 === st.length ? 'No crash' : 'Crash after step ' + (i + 1)) + ': ' + (k === 'clean' ? 'counted once' : 'wrong'), html: U.MARK[k] }); b.addEventListener('click', function () { cut = i + 1; draw(); }); return b; })));
    }
    function gap(i) {
      var on = i === cut, last = i === PLANS[plan].steps.length;
      var b = h('button', { type: 'button', class: 'gap' + (on ? ' is-cut' : ''), 'data-gap': String(i), 'aria-pressed': String(on), 'aria-label': last ? 'No crash' : 'Crash after step ' + i }, on ? h('span', {}, last ? 'No crash' : 'Crash here') : null);
      b.addEventListener('click', function () { cut = i; draw(); var g = list.querySelector('[data-gap="' + i + '"]'); if (g) g.focus({ preventScroll: true }); });
      return b;
    }
    list.addEventListener('pointermove', function (e) {
      if (!(e.buttons & 1)) return;
      var best = null, bd = 1e9;
      [].forEach.call(list.querySelectorAll('.gap'), function (g) { var r = g.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - e.clientY); if (d < bd) { bd = d; best = +g.getAttribute('data-gap'); } });
      if (best && best !== cut) { cut = best; draw(); }
    });
    var pick = U.choice('Strategy', Object.keys(PLANS).map(function (k) { return { v: k, t: PLANS[k].t }; }), plan, function (v) { plan = v; draw(); });
    U.fill(root, top('Crash the worker', 'Tap between two steps, or slash across the list. The queue redelivers anything that was not acknowledged.'), pick,
      h('div', { class: 'split' }, list, h('div', {}, out, strip, h('div', { class: 'tools' }, U.button('Reset', function () { plan = 'last'; cut = 3; pick.set(plan); draw(); }, 'small plain')))));
    draw();
  };

  /* ---------- No. 16: eight jobs, one bill ---------- */
  var JOBS = [
    { v: 8, t: 'Podcast play counter', d: 'Every play adds one to a number in the episode row. Thousands an hour.', o: [
      ['SET plays = plays + 1', 1, 1, 'One row, simple arithmetic. The database does it on the current value.'],
      ['Read it, add one in code, save', 0, 0, 'That is the lost update. Overlapping plays vanish.'],
      ['SELECT ... FOR UPDATE, then save', 4, 1, 'Safe, but you hold a hot row through two extra round trips.'],
      ['Serializable level', 8, 1, 'Safe, but a busy counter turns into a stream of aborts and retries.']] },
    { v: 10, t: 'One-time coupons', d: 'Redeeming a coupon adds a row with its code. Each code may be redeemed once, even if two requests come in together.', o: [
      ['Unique constraint on the code', 1, 1, 'Exactly what it is for. The second insert is refused.'],
      ['Look for a redemption, insert if there is none', 0, 0, 'Both searches can come back empty. There is no row to lock.'],
      ['The same search with FOR UPDATE, then insert', 2, 0, 'It finds nothing, so it locks nothing.'],
      ['Serializable level', 8, 1, 'It works. You pay for retries to get what an index gives you for almost nothing.']] },
    { v: 6, t: 'Hourly finance export', d: 'Reads thirty tables for twelve minutes. Writes nothing. The totals must match each other.', o: [
      ['Snapshot isolation', 2, 1, 'One moment for all thirty tables, and nobody has to wait.'],
      ['Read committed', 0, 0, 'Every query sees a different moment, so the totals drift apart.'],
      ['Two-phase locking', 12, 1, 'Correct, and no one can write to those tables for twelve minutes.'],
      ['Export at night and hope', 1, 0, 'Fewer writes at night is not the same as none.']] },
    { v: 9, t: 'Old and new checkout', d: 'Two feature flags, one row each. They must never both be on. Switching one on first checks that the other is off.', o: [
      ['Lock both flag rows, then check', 4, 1, 'Checks now happen in turn. The second person sees that the other flag is on.'],
      ['Snapshot isolation', 2, 0, 'Two people each see the other flag off and switch on their own. Different rows, so nothing is detected.'],
      ['Atomic update on the flag you switch', 1, 0, 'It protects one row. The rule is about both.'],
      ['Version column on each flag', 2, 0, 'Each flag\'s own version is checked and is fine. Nobody checks the other one at the moment of saving.']] },
    { v: 10, t: 'Network address blocks', d: 'Teams claim blocks of addresses, such as 10.0.4.0 to 10.0.4.63. Blocks must not overlap. Your database has no range constraints.', o: [
      ['Serializable level, with retries', 6, 1, 'It covers rows that are not there yet. Only the code that claims blocks has to run at this level.'],
      ['Unique constraint on the first address', 1, 0, '0 to 63 and 32 to 95 start at different addresses. Both get in.'],
      ['Search with FOR UPDATE, then insert', 3, 0, 'An empty search locks nothing.'],
      ['A stand-in row for every small block, locked first', 9, 1, 'It holds, but you now look after a table full of locks. Last resort.']] },
    { v: 8, t: 'Product form', d: 'Staff open a product, think for a few minutes and press save. The form sends back every field.', o: [
      ['Version number checked on save', 2, 1, 'The second person is told that the product has changed. Nothing is lost and nothing is locked.'],
      ['Keep a transaction open while the form is open', 15, 0, 'People go to lunch. Transactions must end within the request, and this one would take your connections with it.'],
      ['Last save wins', 0, 0, 'The first person\'s new price disappears without a word.'],
      ['Serializable level', 8, 0, 'Loading and saving are separate requests, so they are separate transactions. No level connects the two.']] },
    { v: 15, t: 'Points for each purchase', d: 'A queue delivers "purchase made", sometimes more than once. Each must add points exactly once.', o: [
      ['Store the message ID with the points, one transaction', 2, 1, 'A repeat finds its own ID and stops.'],
      ['XA transaction across queue and database', 14, 1, 'It works, and now your app server\'s disk decides whether your database is stuck.'],
      ['Acknowledge first, then add', 0, 0, 'A crash in between and the customer never gets the points.'],
      ['Atomic update: SET points = points + 10', 1, 0, 'Each run is safe, and running it twice adds twice.']] },
    { v: 14, t: 'Orders and stock on different shards', d: 'One sharded database (one product, consensus underneath). An order must write to two shards or neither.', o: [
      ['The database\'s own distributed transaction', 5, 1, 'Same software everywhere, a replicated coordinator. This is the good kind.'],
      ['Commit on each shard, one after the other', 1, 0, 'A crash between the two leaves half an order.'],
      ['XA with a coordinator inside your app', 14, 1, 'It would hold together, with a weak spot the database does not need.'],
      ['Write one now, let a nightly job repair the other', 3, 0, 'All day long, other requests act on the half that is there.']] }
  ];
  window.Jobs = JOBS;
  Labs.finale = function (root) {
    var ord, i, bill, hurt, missed, card = h('div', { class: 'job' }), side = h('div', { class: 'bill' }), say = U.live('outcome');
    var best = JOBS.reduce(function (s, j) { return s + Math.min.apply(0, j.o.filter(function (o) { return o[2]; }).map(function (o) { return o[1]; })); }, 0);
    function start() {
      /* Jobs about ideas the reader has missed before come first. */
      var weak = Store.state.cold.map(function (c) { return c.v; });
      ord = JOBS.slice().sort(function (a, b) { return (weak.indexOf(b.v) >= 0) - (weak.indexOf(a.v) >= 0); });
      i = 0; bill = []; hurt = 0; missed = {}; show();
    }
    function mix(list, seed) { var r = U.rng(seed * 131 + Store.state.opened), a = list.slice(), k, j, t; for (k = a.length - 1; k > 0; k--) { j = Math.floor(r() * (k + 1)); t = a[k]; a[k] = a[j]; a[j] = t; } return a; }
    function show() {
      say.className = 'outcome'; U.clear(say);
      var j = ord[i]; if (!j) return done();
      var first = true, min = Math.min.apply(0, j.o.filter(function (o) { return o[2]; }).map(function (o) { return o[1]; }));
      U.fill(card, h('p', { class: 'small' }, 'Job ' + (i + 1) + ' of ' + ord.length), h('h4', {}, j.t), h('p', {}, j.d), h('div', { class: 'answers two', role: 'group', 'aria-label': 'Remedies' }, mix(j.o, i + 1).map(function (o) {
        var b = h('button', { type: 'button', class: 'answer priced' }, h('span', {}, o[0]), h('b', { class: 'price' }, o[1] ? o[1] + 'c' : 'free'));
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-disabled')) return;
          var good = o[2] && o[1] === min;
          b.setAttribute('aria-disabled', 'true'); b.classList.add(o[2] ? 'is-right' : 'is-wrong'); b.insertBefore(U.mark(o[2] ? 'clean' : 'crime'), b.firstChild);
          say.className = 'outcome verdict is-' + (good ? 'clean' : o[2] ? 'wait' : 'crime');
          U.fill(say, U.mark(good ? 'clean' : o[2] ? 'wait' : 'crime'), h('div', {}, h('strong', {}, good ? 'Cheapest that holds' : o[2] ? 'Safe, but overpriced' : 'Somebody gets hurt'), h('p', {}, o[3] + (o[2] ? '' : ' Choose again.'))));
          if (!o[2]) { hurt++; missed[j.v] = 1; first = false; return; }
          if (!good) missed[j.v] = missed[j.v] || 0;
          [].forEach.call(card.querySelectorAll('.answer'), function (x) { x.setAttribute('aria-disabled', 'true'); });
          bill.push([j.t, o[0], o[1], min]); tally();
          var n = U.button(i + 1 < ord.length ? 'Next job' : 'See the bill', function () { i++; show(); }, ''); card.appendChild(h('p', { class: 'onward' }, n)); n.focus({ preventScroll: true });
        });
        return b;
      })));
      tally();
    }
    function tally() {
      var sum = bill.reduce(function (s, b) { return s + b[2]; }, 0);
      U.fill(side, h('h4', {}, 'The bill'), bill.length ? h('ul', {}, bill.map(function (b) { return h('li', {}, h('span', {}, b[0]), h('b', {}, b[2] + 'c')); })) : h('p', { class: 'small' }, 'Nothing on it yet.'), h('p', { class: 'total' }, h('span', {}, 'Total'), h('b', {}, sum + 'c')), hurt ? h('p', { class: 'small' }, hurt + (hurt === 1 ? ' accident' : ' accidents') + ' on the way.') : null);
    }
    function done() {
      var sum = bill.reduce(function (s, b) { return s + b[2]; }, 0), again = Object.keys(missed).filter(function (k) { return missed[k]; });
      Store.state.bill = Store.state.bill === null ? sum : Math.min(Store.state.bill, sum);
      U.fill(card, h('p', { class: 'bignum' }, sum + 'c', h('span', {}, ' for eight jobs. The least possible is ' + best + 'c.')),
        h('p', {}, !hurt && sum === best ? 'No accidents and not a cent too much. Case closed, and the whole shelf with it.' : hurt ? 'Safe in the end, with ' + hurt + (hurt === 1 ? ' accident' : ' accidents') + ' along the way.' : 'Nobody was hurt. The rest is a matter of not over-insuring.'),
        again.length ? h('p', {}, 'Worth another look: ', again.map(function (v, k) { return [k ? ', ' : '', h('a', { href: '#vol-' + v }, 'No. ' + v + ', ' + Volumes[v - 1].title)]; }), '.') : null, h('p', { class: 'onward' }, U.button('Take the jobs again', start, 'plain')));
      tally(); App.finish(16);
    }
    U.fill(root, top('Eight jobs'), h('div', { class: 'jobs' }, h('div', {}, card, say), side), h('div', { class: 'tools' }, U.button('Start the jobs over', start, 'small plain'))); start();
  };
})();
