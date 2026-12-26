/* Labs for sheets 12 to 15. The rules live in models.js. */
(function () {
  'use strict';
  var el = UI.el, btn = UI.btn;

  /* Sheet 12 */
  Labs.ledgers = function (body) {
    var L, opt = { dedupe: true, steady: true }, N = Models.Relay.NAMES, WHO = { slot: ['Slot shard', 'who has what on Saturday'], card: ['Card shard', 'two bookings per member'], shelf: ['Shelf shard', 'what to set out'] };
    var next = btn('Next move', function () { var w = L.nextUp(); if (w) L.step(w); draw(); }, 'main'), crash = btn('Crash the busy processor', function () { L.crash(); draw(); }), all = btn('Run to the end', function () { L.runAll(); draw(); });
    var again = btn('Ines taps again', function () { L.claim('c1', 'Ines', 'Tile saw'); draw(); }), rival = btn('Tobi claims the same saw', function () { L.claim('c2', 'Tobi', 'Tile saw'); draw(); }), more = btn('Ines claims the sander too', function () { L.claim('c3', 'Ines', 'Sander'); draw(); });
    var t1 = UI.toggle('Skip repeats by request ID', true, function (x) { opt.dedupe = x; start(); }), t2 = UI.toggle('Same answer every time (deterministic)', true, function (x) { opt.steady = x; start(); });
    var lanes = el('div', { class: 'ledg' }), latest = el('p', { class: 'say latest', role: 'status', 'aria-live': 'polite' }), story = el('ol', { class: 'story' }), books = el('div', { class: 'books' }), v = UI.verdict();
    body.append(el('div', { class: 'ctl' }, next, crash, all), latest, lanes, el('div', { class: 'two story-row' }, el('div', {}, el('h4', { text: 'What just happened' }), story), el('div', {}, books, v)), el('div', { class: 'ctl' }, again, rival, more), el('div', { class: 'ctl' }, t1, t2));
    function start() { L = new Models.Relay(opt); L.claim('c1', 'Ines', 'Tile saw'); draw(); }
    function slot(db, t) { var s = db.slots[t]; return !s ? 'free' : (s.firm ? 'booked, ' : 'held, ') + s.who; }
    function draw() {
      lanes.innerHTML = '';
      N.forEach(function (k) {
        var p = L.p[k], log = L.logs[k], start = Math.max(0, log.length - 6), db = p.db, w = p.work;
        var state = k === 'slot' ? [['Tile saw', slot(db, 'Tile saw')], ['Sander', slot(db, 'Sander')]] : k === 'card' ? [['Ines', db.count.Ines + ' of 2'], ['Tobi', db.count.Tobi + ' of 2']] : [['Set out', db.out]];
        lanes.append(el('section', { class: 'lane' + (w ? ' busy' : ''), 'aria-label': WHO[k][0] }, el('h4', { html: WHO[k][0] + '<small>' + WHO[k][1] + '</small>' }),
          el('ol', { class: 'msgs', 'aria-label': 'Log' }, start ? el('li', { class: 'more', text: start + ' earlier' }) : null, log.slice(start).map(function (m, i) { var at = start + i; return el('li', { class: at < p.pos ? 'read' : at === p.pos && w ? 'cur' : '', html: '<b>' + m.k + '</b> ' + m.id + '<small>' + (at < p.pos ? 'done' : at === p.pos && w ? 'being handled' : 'waiting') + '</small>' }); }), !log.length ? el('li', { class: 'more', text: 'Empty log' }) : null),
          el('div', { class: 'proc' + (k === 'slot' ? ' words-in' : '') }, el('dl', {}, state.map(function (s) { return el('div', {}, el('dt', { text: s[0] }), el('dd', { text: s[1] })); })), el('p', { class: 'small', text: w ? 'Unsaved work: ' + (w.at < w.emit.length ? w.at + ' of ' + w.emit.length + ' message' + (w.emit.length > 1 ? 's' : '') + ' sent' : 'ready to save') : 'Saved up to entry ' + p.pos }))));
      });
      latest.textContent = L.story[L.story.length - 1].t; story.innerHTML = ''; L.story.slice(-5).forEach(function (s, i, a) { story.append(el('li', { class: (s.bad ? 'off ' : '') + (i === a.length - 1 ? 'new' : ''), text: s.t })); });
      var A = L.audit(), idle = L.idle(); books.innerHTML = ''; books.append(el('h4', { text: 'Do the three shards agree?' }), el('dl', { class: 'stats' }, [['Slots booked', A.booked, 0], ['Added to cards', A.added, A.added !== A.booked], ['Tools set out', A.out, A.out !== A.booked]].map(function (x) { return el('div', {}, el('dt', { text: x[0] }), el('dd', { class: idle && x[2] ? 'bad' : '', text: x[1] })); })));
      if (!idle) v.say('info', '<p>Work in progress. The shards may disagree for the moment, because messages are still waiting.</p>');
      else if (A.right) v.say('ok', '<p><strong>All three tell the same story</strong>' + (L.crashes ? ', after ' + L.crashes + ' crash' + (L.crashes > 1 ? 'es' : '') : '') + '.' + (L.ignored ? ' ' + L.ignored + ' repeat' + (L.ignored > 1 ? 's were' : ' was') + ' skipped.' : '') + (L.crashes || L.ignored ? '' : ' Reset, and crash a processor halfway this time.') + '</p>');
      else v.say('bad', '<p><strong>The shards disagree, and it will stay that way.</strong> ' + (A.mixed ? 'One claim was told both yes and no. ' : '') + (!opt.steady && A.added < A.booked ? 'The card shard said yes, crashed, and said no the second time. The slot shard had already acted on the yes.' : 'A repeated message was treated as a new one.') + ' Waiting will not repair this.</p>');
      next.disabled = all.disabled = idle; crash.disabled = !L.busy();
    }
    start();
  };

  /* Sheet 13 */
  var NOTES = [
    ['My return from ten minutes ago is not on my page yet.', 'late', 'The page is behind. Ten more minutes and it will be there.'],
    ['I returned the ladder in June. Today it still says I have it.', 'wrong', 'It has had months to catch up. The return event was lost or never applied.'],
    ['The map shows 3 free drills. When I tapped, there were 2.', 'late', 'The map was a few seconds old. A refresh puts it right.'],
    ['The branch page has said "41 tools" since spring. The list below it has 38.', 'wrong', 'A count has to follow from the list it counts. After months, the gap is damage and not delay.'],
    ['I changed my photo, and my friend still sees the old one.', 'late', 'Her copy is stale. It will update.'],
    ['You confirmed my booking in March. It is gone from the calendar, and nobody cancelled it.', 'wrong', 'An accepted booking was lost. No amount of refreshing brings it back.'],
    ['Search finds a saw that was deleted last year.', 'wrong', 'An index that missed a deletion stays wrong until it is rebuilt.'],
    ['Last night\'s bookings are not in the morning report. It runs at noon.', 'late', 'The report simply has not run yet.']];
  Labs.sort = function (body) {
    var left = NOTES.map(function (_, i) { return i; }), done = { late: [], wrong: [] }, armed = null, slips = 0, v = UI.verdict();
    var pile = el('div', { class: 'pile' }), trays = el('div', { class: 'trays' }), T = {};
    [['late', 'Late', 'Waiting fixes it'], ['wrong', 'Wrong', 'Somebody must repair it']].forEach(function (t) { T[t[0]] = el('div', { class: 'tray', 'data-tray': t[0] }); trays.append(T[t[0]]); });
    body.append(pile, el('div', { class: 'stick' }, v, trays));
    function place(i, t) {
      var n = NOTES[i];
      if (n[1] !== t) { slips++; v.say('bad', '<p><strong>Not that tray.</strong> ' + n[2] + '</p>'); }
      else { left.splice(left.indexOf(i), 1); done[t].push(i); v.say('ok', '<p>' + n[2] + (left.length ? '' : ' <strong>All sorted' + (slips ? ', with ' + slips + ' slip' + (slips > 1 ? 's' : '') : ' without a slip') + '.</strong> Fix the second tray first.') + '</p>'); }
      armed = null; draw();
    }
    function trayAt(x, y) { var hit = null; Object.keys(T).forEach(function (k) { var r = T[k].getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) hit = k; }); return hit; }
    function draw() {
      body.classList.toggle('sorting', left.length > 0); pile.innerHTML = ''; if (!left.length) pile.append(el('p', { class: 'small', text: 'The inbox is empty.' }));
      left.forEach(function (i) {
        var b = el('button', { type: 'button', class: 'note' + (armed === i ? ' armed' : ''), 'aria-pressed': armed === i ? 'true' : 'false' }, el('span', { class: 'grip', 'aria-hidden': 'true' }), el('span', { text: NOTES[i][0] })), d = null;
        b.addEventListener('pointerdown', function (e) { if (e.button) return; d = { x: e.clientX, y: e.clientY, on: false }; b.setPointerCapture(e.pointerId); });
        b.addEventListener('pointermove', function (e) { if (!d) return; var dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.on && Math.hypot(dx, dy) > 7) { d.on = true; b.classList.add('drag'); } if (d.on) { b.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + Math.max(-4, Math.min(4, dx / 40)) + 'deg)'; var t = trayAt(e.clientX, e.clientY); Object.keys(T).forEach(function (k) { T[k].classList.toggle('over', k === t); }); } });
        function end(e, cancel) { if (!d) return; var was = d.on; d = null; b.classList.remove('drag'); b.style.transform = ''; Object.keys(T).forEach(function (k) { T[k].classList.remove('over'); }); if (was) { b.dataset.skip = 1; setTimeout(function () { delete b.dataset.skip; }, 60); var t = cancel ? null : trayAt(e.clientX, e.clientY); if (t) place(i, t); } }
        b.addEventListener('pointerup', function (e) { end(e); }); b.addEventListener('pointercancel', function (e) { end(e, true); });
        b.addEventListener('click', function () { if (b.dataset.skip) return; armed = armed === i ? null : i; draw(); var f = armed === null ? pile.querySelectorAll('.note')[left.indexOf(i)] : trays.querySelector('.drop'); if (f) f.focus({ preventScroll: true }); });
        pile.append(b);
      });
      [['late', 'Late', 'Waiting fixes it'], ['wrong', 'Wrong', 'Somebody must repair it']].forEach(function (t) {
        var h = T[t[0]]; h.innerHTML = ''; h.append(el('h4', { html: t[1] + '<small>' + t[2] + '. ' + done[t[0]].length + ' so far</small>' }), el('ul', {}, done[t[0]].map(function (i) { return el('li', { text: NOTES[i][0] }); })));
        if (armed !== null) h.append(btn('Put it in "' + t[1] + '"', function () { place(armed, t[0]); var f = pile.querySelector('.note'); if (f) f.focus({ preventScroll: true }); }, 'drop'));
      });
    }
    draw();
  };
  Labs.week = function (body) {
    var o = { down: 5, clash: 6, sorry: 20, lost: 20 }, won = {}, wrap = el('div', { class: 'three' }), v = UI.verdict(), goals = el('ul', { class: 'goals' });
    var N = { strict: ['Always ask the other branch', 'strict'], loose: ['Accept, check later', 'loose'], mixed: ['Ask only for costly tools', 'mixed'] };
    var pc = function (x) { return x + '%'; };
    body.append(el('div', { class: 'two' }, UI.slide('Time the link is down', { min: 0, max: 30, value: 5, fmt: pc }, function (x) { o.down = x; draw(); }), UI.slide('Bookings that would clash', { min: 0, max: 30, value: 6, fmt: pc }, function (x) { o.clash = x; draw(); }), UI.slide('Cost of one apology', { min: 1, max: 100, value: 20 }, function (x) { o.sorry = x; draw(); }), UI.slide('Cost of turning someone away', { min: 1, max: 100, value: 20 }, function (x) { o.lost = x; draw(); })), v, wrap, goals, el('p', { class: 'small', text: 'About one booking in seven is for a costly tool, such as the mixer. A double booking there costs twenty times the normal apology.' }));
    function draw() {
      var w = Models.week(o), max = Math.max(w.strict.cost, w.loose.cost, w.mixed.cost, 1); wrap.innerHTML = '';
      ['strict', 'mixed', 'loose'].forEach(function (k) { var r = w[k]; wrap.append(el('div', { class: 'panel' + (w.best === k ? ' strong' : '') }, el('h4', { text: N[k][0] }), el('div', { class: 'big-n', html: UI.num(r.cost) + '<small>total cost</small>' }), el('div', { class: 'meter' }, el('i', { style: '--w:' + (100 * r.cost / max) + '%' })), el('dl', { class: 'mini' }, [['Turned away', r.away], ['Double booked', r.sorry], ['Average wait', r.ms.toFixed(0) + ' ms']].map(function (x) { return el('div', {}, el('dt', { text: x[0] }), el('dd', { text: x[1] })); })))); });
      won[w.best] = 1;
      v.say('ok', '<p><strong>Cheapest here: ' + N[w.best][0].toLowerCase() + '.</strong> ' + ({ strict: 'Clashes hurt more than the outages do, so waiting for an answer pays off.', loose: 'Apologies are cheap compared with sending people away, so waiting for an answer is wasted.', mixed: 'You pay for coordination only where a mistake would be expensive.' })[w.best] + '</p>');
      goals.innerHTML = ''; ['strict', 'mixed', 'loose'].forEach(function (k) { goals.append(el('li', { class: won[k] ? 'got' : '', html: (won[k] ? UI.icon('ok') : '<i></i>') + '<span>Make "' + N[k][0].toLowerCase() + '" the cheapest</span>' })); });
    }
    draw();
  };

  /* Sheet 14 */
  Labs.audit = function (body) {
    var F = [['wire', 'Damaged on the network', 'Network'], ['disk', 'Log entry flipped on disk', 'Log'], ['table', 'Balance table flipped on disk', 'Table'], ['code', 'Bug in the code that adds up', 'Code'], ['source', 'App logged the wrong amount', 'Source']];
    var C = [['wire', 'Checksum on each message'], ['chain', 'Hash chain over the log'], ['again', 'Run the same code again'], ['second', 'Run separately written code'], ['world', 'Compare with members\' own receipts']];
    var fault = 'wire', seen = {}, view = el('div', { class: 'three' }), v = UI.verdict(), g = el('div', { class: 'gridwrap' });
    var pick = UI.pick('What went wrong?', F.map(function (f) { return [f[0], f[1]]; }), fault, function (x) { fault = x; v.clear(); draw(); });
    body.append(pick, view, el('div', { class: 'ctl' }, btn('Run the five checks', function () {
      var a = Models.audit(fault), hit = C.filter(function (c) { return a.caught[c[0]]; }).map(function (c) { return c[1].toLowerCase(); }); seen[fault] = a.caught;
      v.say('ok', '<p><strong>Caught by: ' + hit.join(', ') + '.</strong> ' + ({ wire: 'The receiver noticed and asked again, so nothing downstream was harmed.', disk: 'The table is still right, because it was built before the damage. The next rebuild would have been wrong.', table: 'The log is fine, so you can rebuild the table from it.', code: 'The log is intact and its hashes are perfect. The same code repeats its own mistake.', source: 'Every internal check passes. The wrong amount was recorded faithfully, and only the outside world knows better.' })[fault] + '</p>'); grid();
    }, 'main')), v, g);
    function draw() {
      var a = Models.audit(fault), bad = { wire: 'On the way to the log, entry 4 changed from 9 to 41.', disk: 'Entry 4 changed after it was stored.', table: 'Yuki\'s row changed after it was written.', code: 'The adding-up code skips the last entry.', source: 'Yuki used 9 credits. The app wrote 90.' }[fault]; view.innerHTML = '';
      view.append(el('div', { class: 'panel' }, el('h4', { text: 'Log of credits used' }), el('ol', { class: 'rows' }, a.log.map(function (e, i) { var off = i === 3 && (fault === 'disk' || fault === 'source'); return el('li', { class: off ? 'off' : '', html: '<span class="id">' + (i + 1) + '</span> ' + e.who + ' <em>' + e.amt + '</em><code>' + e.h.slice(0, 6) + '</code>' }); }))),
        el('div', { class: 'panel' }, el('h4', { text: 'Table built from it' }), el('ul', { class: 'rows' }, Object.keys(a.truth).map(function (k) { return el('li', { class: (a.table[k] || 0) !== a.truth[k] ? 'off' : '', html: k + ' <em>' + (a.table[k] || 0) + '</em>' }); }))),
        el('div', { class: 'panel' }, el('h4', { text: 'The damage' }), el('p', { text: bad }), el('p', { class: 'small', text: 'You can see this. The library cannot, until a check tells it.' })));
      grid();
    }
    function grid() {
      var t = el('table', { class: 'grid five', role: 'table' }, el('caption', { text: 'What each check caught' }), el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, el('th', { scope: 'col', role: 'columnheader', class: 'corner', text: 'Check' }), F.map(function (f) { return el('th', { scope: 'col', role: 'columnheader', html: '<b>' + f[2] + '</b><span>' + f[1] + '</span>' }); }))));
      t.append(el('tbody', { role: 'rowgroup' }, C.map(function (c) { return el('tr', { role: 'row' }, el('th', { scope: 'row', role: 'rowheader', text: c[1] }), F.map(function (f) { var s = seen[f[0]]; return el('td', { role: 'cell', html: !s ? '<span class="cellb">?</span>' : s[c[0]] ? '<span class="cellb ok">' + UI.icon('ok') + '<em>caught</em></span>' : '<span class="cellb miss"><em>missed</em></span>' }); })); })));
      g.innerHTML = ''; g.append(t);
    }
    draw();
  };
  var pickSeed = 1;
  Labs.merkle = function (body) {
    var f = Models.rng(97 * pickSeed++), bad = Math.floor(f() * 16), A = [], Bb = [], i; for (i = 0; i < 16; i++) { A.push('entry ' + (i + 1)); Bb.push(i === bad ? 'entry ' + (i + 1) + ' altered' : 'entry ' + (i + 1)); }
    var a = Models.merkle(A), b = Models.merkle(Bb), depth = 0, at = 0, compares = 1, wrap = el('div', { class: 'mk' }), v = UI.verdict(), tree = el('div', { class: 'mk-tree', 'aria-hidden': 'true' }), looked = { '0-0': 1 };
    body.append(tree, wrap, v);
    function span(d, i2) { var n = 16 >> d; return n === 1 ? 'Entry ' + (i2 + 1) : 'Entries ' + (i2 * n + 1) + ' to ' + (i2 * n + n); }
    function draw() {
      tree.innerHTML = a.map(function (lv, d) { return '<div>' + lv.map(function (x, k) { var on = looked[d + '-' + k]; return '<i class="' + (on ? (x === b[d][k] ? 'same' : 'diff') : '') + '"></i>'; }).join('') + '</div>'; }).join('');
      wrap.innerHTML = '';
      if (depth === 4) { v.say('ok', '<p><strong>Found it: entry ' + (at + 1) + '.</strong> You compared ' + compares + ' pairs of hashes. Checking entry by entry could have taken 16.</p>'); wrap.append(el('p', { html: 'Copy A says "' + A[at] + '". Copy B says "' + Bb[at] + '".' }), btn('Damage another entry', function () { body.innerHTML = ''; Labs.merkle(body); })); return; }
      if (depth === 0 && compares === 1) v.say('bad', '<p><strong>The top hashes differ.</strong> ' + a[0][0] + ' and ' + b[0][0] + '. Something among the 16 entries has changed.</p>');
      wrap.append(el('p', { class: 'small', text: span(depth, at) + ' split into two halves. Which half holds the change?' }));
      [at * 2, at * 2 + 1].forEach(function (c) {
        var d = depth + 1, key = d + '-' + c, known = looked[key];
        wrap.append(el('button', { type: 'button', class: 'hashb', onclick: function () { if (!known) compares++; looked[key] = 1; if (a[d][c] === b[d][c]) { v.say('info', '<p><strong>' + span(d, c) + ': identical in both copies.</strong> You can ignore that whole half. The change is in the other one.</p>'); } else { depth = d; at = c; v.say('bad', '<p><strong>' + span(d, c) + ': the hashes differ.</strong> ' + (d < 4 ? 'Go down one level.' : '') + '</p>'); } draw(); var n = wrap.querySelector('button'); if (n) n.focus({ preventScroll: true }); }, html: '<b>' + span(d, c) + '</b><span>Copy A <code>' + (known ? a[d][c] : '????????') + '</code></span><span>Copy B <code>' + (known ? b[d][c] : '????????') + '</code></span>' }));
      });
    }
    draw();
  };

  /* Sheet 15 */
  var SMALL = [
    ['pg', 'One PostgreSQL database', 'a request ID on every form, a unique constraint on each slot, tested backups', true, 'It does everything this job needs. Forty bookings a day is one every quarter of an hour. When a real need appears, the change stream is there to grow from.'],
    ['full', 'The full machine', 'log, stream processor, search engine and cache', false, 'It would work, and one volunteer would have to run four systems for forty bookings a day. You would be building for scale nobody has asked for.'],
    ['dual', 'PostgreSQL plus a search engine', 'the app writes to both', false, 'Search over 200 tools does not need its own engine, and writing to both brings back the drifting copies from sheet 1.']];
  var BIG = [
    { p: 1, name: 'Where does a new meal get written first?', o: [['To the log, and every store reads from it', true, 'One order for everybody. The search store was offline for a while, then caught up.'], ['To the database and the search store, from the app', false, 'The search store missed 40 minutes of writes. Its list and the database now disagree, and nothing will repair that.'], ['To both, in one distributed transaction', false, 'While the search store was offline, no restaurant could post a meal at all.']], fault: 'The search store goes offline for 40 minutes' },
    { p: 7, name: 'How is "meals near me" served?', o: [['A view per neighbourhood, updated by the stream', true, 'Opening the app reads one prepared list. The rush is mostly reads, and reads are cheap.'], ['Work it out on every request', false, 'At 6 pm there are 3,000 reads a second against 5 new meals a second. The database drowns in the same calculation.'], ['Prepare a list for every possible address and filter', false, 'Each new meal has to update an enormous number of lists. The write path collapses.']], fault: 'It is 6 pm and everyone opens the app' },
    { p: 11, name: 'Who decides when two volunteers claim one meal?', o: [['The shard chosen by the meal ID', true, 'Both claims met in the same shard, in order. One yes, one polite no.'], ['The shard chosen by the volunteer ID', false, 'The two claims went to different shards. Both volunteers crossed town for one box of curry.'], ['Whichever region is nearest', false, 'Each region said yes before hearing from the other. There is only one box.']], fault: 'Two volunteers tap the same meal in the same second' },
    { p: 10, name: 'Where is the request ID made?', o: [['On the phone, when the claim screen opens', true, 'The second tap carried the same ID and was ignored.'], ['On the server, when the request arrives', false, 'Two requests, two IDs. The volunteer now holds two meals and one is wasted.'], ['Nowhere. TCP and transactions handle repeats', false, 'They handle repeats inside one connection. The second tap came on a new one.']], fault: 'A volunteer loses signal and taps twice' },
    { p: 8, name: 'How does the volunteer app stay current?', o: [['A local copy that follows changes from its last offset', true, 'The list stayed readable in the tunnel, and the app fetched only what it had missed.'], ['It asks the server for the full list every few seconds', false, 'Blank screen in the tunnel, and thousands of requests for lists that had not changed.'], ['It needs a connection, and shows a polite message without one', false, 'The address of the pickup was on the server. The volunteer was not.']], fault: 'The underground: twelve minutes without signal' },
    { p: 4, name: 'The view code has a bug. How do you ship the fix?', o: [['Build a second view from the log, then move readers', true, 'The first fix was wrong as well. Only 5% of people saw it, and they were moved back within a minute.'], ['Update the live view in place, during the quiet hours', false, 'The first fix was wrong as well. Now everybody sees it, and the old version is gone.'], ['Restore last night\'s backup', false, 'You lost a day of claims, and the buggy code produced the same mistake again.']], fault: 'A bug hides every vegan meal, and the first fix is wrong too' },
    { p: 14, name: 'How will you know if the data is wrong?', o: [['Recount from the log with separate code, and ask the restaurants', true, 'The nightly comparison was off by 212 meals. You found the cause before breakfast.'], ['Trust the database, because every write is a serializable transaction', false, 'Transactions stored the wrong numbers very reliably. The city noticed in its yearly report.'], ['Sign the log with a hardware key, so that nobody can change an entry', false, 'The signature is valid. It proves that nobody altered the wrong numbers.']], fault: 'A new release quietly stops counting one supplier' }];
  Labs.final = function (body, lab) {
    var job = 1, pickS = null, picks = {}, timer, hits = 0, box = el('div', {});
    var tabs = UI.pick('Job', [['1', 'Job one', 'a street\'s tool shed'], ['2', 'Job two', 'a city\'s spare meals']], '1', function (x) { job = +x; draw(); });
    body.append(tabs, box); lab.off(function () { clearTimeout(timer); });
    function draw() {
      clearTimeout(timer); box.innerHTML = '';
      if (job === 1) {
        var v = UI.verdict();
        box.append(el('p', { class: 'brief', html: '<strong>Elm Street wants its own tool library.</strong> 200 tools, 40 bookings a day, one volunteer who knows some SQL. People need to search by name, and nobody should be charged twice.' }));
        var g = UI.pick('What do you build?', SMALL.map(function (s) { return [s[0], s[1], s[2]]; }), pickS, function (x) { pickS = x; judge(); }, 'stack'); box.append(g, v);
        var judge = function () { var s = SMALL.filter(function (q) { return q[0] === pickS; })[0]; v.say(s[3] ? 'ok' : 'bad', '<p><strong>' + (s[3] ? 'Good judgement.' : 'Too many parts.') + '</strong> ' + s[4] + '</p>' + (s[3] ? '<p>Now open job two.</p>' : '')); }; if (pickS) judge();
        return;
      }
      box.append(el('p', { class: 'brief', html: '<strong>A city wants to rescue spare restaurant meals.</strong> 9,000 restaurants post meals, 60,000 volunteers claim them, mostly between 5 and 8 pm. There are two regions and patchy mobile signal, and the city pays by the number of meals saved, so the count has to be right.' }));
      var form = el('div', { class: 'dec' }), rep = el('ol', { class: 'report', 'aria-live': 'polite' }), v2 = UI.verdict(), go = btn('Switch it on', test, 'main');
      BIG.forEach(function (d, i) { var order = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [1, 0, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0]][i]; form.append(el('div', { class: 'dec-i' }, el('div', { class: 'dec-p', html: Drawing.part(d.p) }), UI.pick(d.name, order.map(function (k) { return [String(k), d.o[k][0]]; }), picks[i], function (x) { picks[i] = x; ready(); }, 'stack'))); });
      var miss = el('p', { class: 'small' }); box.append(form, el('div', { class: 'ctl' }, go, miss), rep, v2); ready();
      function ready() { var n = BIG.filter(function (_, i) { return picks[i] === undefined; }).length; go.disabled = n > 0; miss.textContent = n ? n + ' decision' + (n > 1 ? 's' : '') + ' left' : 'All parts chosen.'; }
      function test() {
        clearTimeout(timer); rep.innerHTML = ''; v2.clear(); var i = 0, ok = 0; hits++; go.disabled = true;
        (function next() {
          if (i < BIG.length) {
            var d = BIG[i], c = d.o[+picks[i]]; i++; if (c[1]) ok++;
            rep.append(UI.pop(el('li', { class: c[1] ? 'ok' : 'off', html: UI.icon(c[1] ? 'ok' : 'warn') + '<div><b>' + d.fault + '</b><p><strong>' + (c[1] ? 'Held.' : 'Broke.') + '</strong> ' + c[2] + (c[1] ? '' : ' <a href="#/' + d.p + '">Sheet ' + d.p + '</a>') + '</p></div>' })));
            if (UI.still()) next(); else timer = setTimeout(next, 650); return;
          }
          go.disabled = false; go.textContent = 'Switch it on again';
          if (ok === 7) v2.say('ok', '<p><strong>All seven held' + (hits > 1 ? ' on attempt ' + hits : ' at the first attempt') + '.</strong> You wrote each fact once, gave it a label, let one place decide clashes, kept the history, and arranged for somebody to check. That is the whole machine.</p>');
          else v2.say('bad', '<p><strong>' + ok + ' of 7 held.</strong> Change the choices that broke and switch it on again.</p>');
        })();
      }
    }
    draw();
  };
})();
