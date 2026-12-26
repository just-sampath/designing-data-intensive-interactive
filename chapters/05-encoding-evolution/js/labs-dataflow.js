/* Benches for bays 10 to 15: the ways data travels between processes. */
(function () {
  'use strict';
  var el = UI.el, add = UI.add, fill = UI.fill, btn = UI.btn;

  /* ---------- Bay 10 ---------- */
  Labs.lostField = function (root) {
    var V1 = [{ name: 'id', tag: 1, type: 'int64' }, { name: 'recipient', tag: 2, type: 'string' }, { name: 'street', tag: 3, type: 'string' }], V2 = V1.concat([{ name: 'safePlace', tag: 4, type: 'string' }]);
    var way = 'model', step, bytes, held;
    var b = UI.bench(root, { title: 'Two clerks edit one record', tryit: 'Press the button to walk through it. Then change how the old code saves, and walk through again.', reset: start });
    var p = UI.pick('How the old code saves', [['model', 'Loads an object, saves the object'], ['keep', 'Same, but keeps unknown bytes'], ['column', 'Updates one column only']], way, function (v) { way = v; start(); });
    var go = btn('', next, 'hot'), view = el('div.trio');
    add(b.body, [p, el('div.btn-row', go), view]);
    function pack(o, s, u) { return Codec.flat(Codec.protobuf(o, s, u)); }
    function start() { step = 0; bytes = pack({ id: 88, recipient: 'Ravi Menon', street: 'Hill Road 3' }, V2); held = null; draw(); b.say('A record is on the shelf. New code is about to add a safe place to it.'); }
    var NAMES = ['1. New code adds a safe place', '2. Old code loads the record', '3. Old code fixes the street', '4. New code reads it again', 'Start over'];
    function next() {
      var d;
      if (step === 0) { d = Codec.pbDecode(bytes, V2).value; d.safePlace = 'blue shed'; bytes = pack(d, V2); b.say('The shelf now holds four fields. The old form knows only three.'); }
      else if (step === 1) { held = Codec.pbDecode(bytes, V1); b.say(way === 'model' ? 'The old code asked for the fields it knows. Field 4 wasn\'t one of them, so it isn\'t in the object.' : way === 'keep' ? 'The old code doesn\'t know field 4, but it puts the raw bytes in its pocket.' : 'The old code reads the record, but will only send back the one column it changes.'); }
      else if (step === 2) {
        held.value.street = 'Hill Road 33';
        if (way === 'column') { d = Codec.pbDecode(bytes, V2).value; d.street = 'Hill Road 33'; bytes = pack(d, V2); } else bytes = pack(held.value, V1, way === 'keep' ? held.unknown : []);
        b.say(way === 'model' ? 'Saved: the whole object, which is three fields. No error, and the street is correct.' : 'Saved, and the street is correct.');
      } else if (step === 3) {
        d = Codec.pbDecode(bytes, V2).value;
        if (d.safePlace) b.say('<b>Everything survived.</b> ' + (way === 'keep' ? 'The old code never understood field 4. It just didn\'t throw it away. Protobuf libraries do this for you; a hand-written class or a JSON mapping usually doesn\'t.' : 'Updating only what changed leaves the rest alone, in SQL as well as here.'), 'good');
        else b.say('<b>The safe place is gone.</b> Nobody deleted it. The old code loaded what it knew and saved what it knew. This can happen with any ORM or JSON model that drops unknown fields.', 'bad');
      } else { start(); return; }
      step++; draw();
    }
    function rows(o, mark) { return el('ul', Object.keys(o).map(function (k) { return el('li' + (k === mark ? '.mark-li' : ''), k + ': ', el('b', String(o[k]) || '(empty)')); })); }
    function draw() {
      go.textContent = NAMES[step];
      var shelf = Codec.pbDecode(bytes, V2).value; if (!shelf.safePlace) delete shelf.safePlace;
      fill(view,
        el('div.person.v2' + (step === 1 || step === 4 ? '.busy' : ''), el('h5', 'New code, v2'), step === 4 ? rows(Codec.pbDecode(bytes, V2).value, 'safePlace') : el('p', step ? 'Saved its edit.' : 'Knows about safePlace.')),
        el('div.person.shelfed', el('h5', 'On the shelf'), rows(shelf, 'safePlace'), el('small', bytes.length + ' bytes')),
        el('div.person.v1' + (step === 2 || step === 3 ? '.busy' : ''), el('h5', 'Old code, v1'), held ? add(rows(held.value), way === 'keep' && held.unknown.length ? [el('li', 'in its pocket: ', el('code', held.unknown[0].raw.slice(0, 5).map(Codec.hex).join(' ') + ' ...'))] : []) : el('p', 'Knows three fields.')));
    }
    start();
  };

  Labs.ages = function (root) {
    var s, b = UI.bench(root, { title: 'Three generations on one shelf', tryit: 'Deploy a few times and save some new rows. Notice what a deploy does to the rows. Then let compaction run, or pay for a full migration.', reset: start });
    var top = el('div.ages-top'), files = el('div.files'), read = el('p.reads');
    add(b.body, [el('div.btn-row', btn('Deploy new version', function () { Models.shelfDeploy(s); draw(); b.say('<b>All servers are on v' + s.latest + '.</b> Not one row changed. They now have to be read by code ' + (s.latest - oldest()) + ' versions newer than the oldest of them.'); }),
      btn('Save 3 rows', function () { if (s.files.length > 5) { b.say('The shelf is full. Compact it, or start over.'); return; } Models.shelfWrite(s); draw(); b.say('New rows are written in v' + s.latest + '. Old rows stay as they are.'); }),
      btn('Compact two files', function () { var n = Models.shelfCompact(s); draw(); b.say(n ? '<b>' + n + ' rows rewritten in v' + s.latest + '</b>, almost for free: the storage engine was copying them anyway to tidy its files.' : 'Only one file left, nothing to merge.', n ? 'good' : ''); }, 'quiet'),
      btn('Migrate everything', function () { var n = Models.shelfMigrate(s); draw(); b.say('<b>' + n + ' rows rewritten at once.</b> Trivial here. With a billion rows it means hours of extra load, so databases avoid it when they can.'); }, 'quiet')), top, files, read]);
    function oldest() { return Math.min.apply(null, s.files.reduce(function (a, f) { return a.concat(f); }, [])); }
    function start() { s = Models.shelfDb(); draw(); b.say('Three files, written by three generations of code.'); }
    function draw() {
      fill(top, el('span', 'Code: ', el('b', 'v' + s.latest)), el('span', 'Oldest row: ', el('b', 'v' + oldest())), el('span', 'Rows rewritten so far: ', el('b', UI.num(s.rewritten))));
      fill(files, s.files.map(function (f, i) { return el('div.file', el('small', 'File ' + (i + 1)), el('div.rows', f.map(function (v) { return el('span.row.a' + (v % 6), 'v' + v); }))); }));
      var o = oldest(), miss = s.latest - o;
      fill(read, 'Reading the oldest row with v' + s.latest + ' code: ', el('code', '{id, town' + Array.from({ length: miss }, function (_, i) { return ', col' + (o + i + 1) + ': null'; }).slice(0, 6).join('') + '}'), miss ? ' The columns added since then come back as null, so the table looks like one schema.' : ' Nothing to fill in.');
    }
    start();
  };

  /* ---------- Bay 11 ---------- */
  Labs.calls = function (root) {
    var server, log, weather = 'gusty', retry = true, keyed = false, asked, told, never, extra, peek, rand = Models.rng(20);
    var b = UI.bench(root, { title: 'Charging postage by wire', tryit: 'Send a charge and look only at what the client sees. Guess what happened, then look behind the counter. Try it with retries on, then add a key.', reset: start });
    var p = UI.pick('Network today', [['calm', 'Calm'], ['gusty', 'Gusty'], ['ask', 'Loses every request'], ['reply', 'Loses every reply']], weather, function (v) { weather = v; start(); });
    var t1 = UI.toggle('Retry after a timeout (up to 3 tries)', true, function (v) { retry = v; start(); }), t2 = UI.toggle('Send an idempotency key', false, function (v) { keyed = v; start(); });
    var look = btn('Look behind the counter', function () { peek = !peek; draw(); }, 'quiet'), sums = el('div.sums'), list = el('ol.calls');
    add(b.body, [p, el('div.btn-row', t1, t2), el('div.btn-row', btn('Charge one customer', function () { run(1); }, 'hot'), btn('Charge 20', function () { run(20); }), look), sums, list]);
    function start() { server = { charges: 0, keys: {}, deduped: 0 }; log = []; asked = 0; told = 0; never = 0; extra = 0; peek = false; draw(); b.say('Each customer should pay exactly once.'); }
    function run(n) {
      for (var i = 0; i < n; i++) {
        var name = ++asked, key = keyed ? 'order-' + name : null, tries = [], r, before = server.charges;
        do { r = Models.callOnce(server, weather, key, rand); tries.push(r); } while (r.seen !== 'ok' && retry && tries.length < 3);
        if (r.seen === 'ok') told++;
        var got = server.charges - before; if (!got) never++; if (got > 1) extra++;
        log.unshift({ n: name, tries: tries, charged: got });
      }
      log = log.slice(0, 20); if (n > 1) peek = true; draw(); talk(n);
    }
    var TRUTH = { ask: 'request lost, no charge', slow: 'charged, but too slow to answer in time', reply: 'charged, reply lost', fine: 'charged and answered' };
    function talk(n) {
      var last = log[0], timed = last.tries.some(function (t) { return t.seen !== 'ok'; });
      if (n === 1 && !peek) return b.say(timed ? '<b>Timeout.</b> ' + (last.tries.length > 1 ? 'The client tried ' + last.tries.length + ' times. ' : '') + 'How often was the customer charged: never, once, more? Decide, then look behind the counter.' : 'Answered in ' + last.tries[0].ms + ' ms. A local call would take well under a thousandth of that.');
      if (extra) b.say('<b>' + extra + ' customer' + (extra > 1 ? 's' : '') + ' charged more than once' + (never ? ', and ' + never + ' never' : '') + '.</b> When a reply is lost, the client can\'t tell that from a lost request, so it tries again. Turn on the key.', 'bad');
      else if (keyed && server.deduped) b.say('<b>Nobody charged twice.</b> The server recognised ' + server.deduped + ' repeat' + (server.deduped > 1 ? 's' : '') + ' by key and returned the first result. ' + (never ? never + ' never got through at all: a key makes retrying safe, not certain.' : ''), 'good');
      else if (never) b.say('<b>' + never + ' customer' + (never > 1 ? 's were' : ' was') + ' never charged.</b> ' + (retry ? 'Three tries weren\'t enough.' : 'Without retries a lost request stays lost.'), 'bad');
      else if (told < asked) b.say('Everyone was charged, yet for ' + (asked - told) + ' of them the client believes it failed.', 'bad');
      else b.say('All fine. On a calm day a remote call really does look like a local one. That\'s what makes it dangerous.');
    }
    function draw() {
      look.textContent = peek ? 'Hide the counter' : 'Look behind the counter';
      fill(sums, el('div', el('span', 'Customers'), el('b', asked)), el('div', el('span', 'Client saw a reply'), el('b', told)), el('div' + (peek && server.charges !== asked ? '.bad' : ''), el('span', 'Charges really made'), el('b', peek ? server.charges : '?')));
      fill(list, log.slice(0, 8).map(function (l) {
        return el('li', el('b', 'Customer ' + l.n), el('span.tries', l.tries.map(function (t) { return el('span.t-' + (t.seen === 'ok' ? 'ok' : 'out'), t.seen === 'ok' ? 'OK, ' + t.ms + ' ms' : 'timeout', peek ? el('small', t.dup ? 'repeat recognised' + (t.fate === 'reply' ? ', reply lost' : t.fate === 'slow' ? ', slow' : '') : TRUTH[t.fate]) : null); })), peek ? el('b.' + (l.charged === 1 ? 'okc' : 'badc'), 'charged ' + (l.charged === 1 ? 'once' : l.charged === 0 ? 'never' : l.charged + ' times')) : null);
      }));
    }
    start();
  };

  Labs.legs = function (root) {
    var c = 1, s = 2;
    var b = UI.bench(root, { title: 'Which way must each leg hold?', tryit: 'Set the client\'s and the server\'s version. One of the four combinations disappears if servers always go first. Which?', reset: function () { c = 1; s = 2; p1.set(1); p2.set(2); draw(); } });
    var p1 = UI.pick('Client', [['1', 'Old, v1'], ['2', 'New, v2']], '1', function (v) { c = +v; draw(); }), p2 = UI.pick('Server', [['1', 'Old, v1'], ['2', 'New, v2']], '2', function (v) { s = +v; draw(); }), view = el('div.legs');
    add(b.body, [el('div.two', p1, p2), view]);
    function leg(title, writer, reader, who) { var k = writer === reader ? 'Same version, nothing to do' : writer < reader ? 'Backward' : 'Forward'; return el('div.leg' + (writer === reader ? '' : writer < reader ? '.back' : '.fwd'), el('h5', title), el('p', who + ' v' + reader + ' reads what v' + writer + ' wrote'), el('b', k)); }
    function draw() {
      fill(view, leg('Request', c, s, 'Server'), leg('Response', s, c, 'Client'));
      if (c === 2 && s === 1) b.say('<b>This is the one that disappears.</b> A new client only meets an old server if clients were upgraded first.', 'good');
      else if (c === 1 && s === 2) b.say('The everyday case during and long after an upgrade: requests must be backward compatible, responses forward compatible.');
      else b.say('Same version on both sides, so both legs simply work.');
    }
    draw();
  };

  Labs.versions = function (root) {
    var way = 'url', v = 2;
    var b = UI.bench(root, { title: 'Three ways to ask for a version', tryit: 'Switch the method and the version. Look at which part of the exchange changes.', reset: function () { way = 'url'; v = 2; p.set(way); q.set(2); draw(); } });
    var p = UI.pick('The client says it', [['url', 'In the URL'], ['accept', 'In the Accept header'], ['key', 'Once, in its account settings']], way, function (x) { way = x; draw(); }), q = UI.pick('Version', [['1', 'v1'], ['2', 'v2']], '2', function (x) { v = +x; draw(); }), req = el('pre.kraft'), res = el('pre.kraft');
    add(b.body, [el('div.two', p, q), el('div.two', el('div', el('h5', 'Request'), req), el('div', el('h5', 'Response'), res))]);
    function draw() {
      req.textContent = 'GET ' + (way === 'url' ? '/v' + v : '') + '/parcels/7731 HTTP/1.1\nHost: api.post.example\n' + (way === 'accept' ? 'Accept: application/vnd.post.v' + v + '+json\n' : 'Accept: application/json\n') + 'Authorization: Bearer key_lena';
      res.textContent = v === 1 ? '{"id": "7731", "to": "Porto, Rua Nova 4"}' : '{"id": "7731",\n "to": {\n  "town": "Porto",\n  "street": "Rua Nova 4"\n }}';
      b.say(way === 'url' ? 'Plain to see and easy to test in a browser. But the same parcel now has two addresses.' : way === 'accept' ? 'One address per parcel, and the client negotiates the form. Harder to try by hand, and easy to forget.' : 'The request doesn\'t mention a version. The server remembers that key_lena uses v' + v + ', and Lena moves up from a settings page when she\'s ready. It only works if callers have keys.');
    }
    draw();
  };

  /* ---------- Bay 13 ---------- */
  Labs.doors = function (root) {
    var s, LABEL = { fixed: ['Fixed address', 'always dials server A'], dns: ['DNS', 'cached answer, refreshed every 12 ticks'], balancer: ['Load balancer', 'checks its servers every 2 ticks'], registry: ['Registry', 'drops a server after 3 silent ticks'], mesh: ['Mesh sidecar', 'registry, plus a retry elsewhere'] };
    var b = UI.bench(root, { title: 'A bad day for servers', tryit: 'Open for business, then switch server A off. Later, move things around: close some servers and open others. Watch how long each method keeps knocking on closed doors.', reset: function () { run.stop(); start(); } });
    var doors = el('div.doors'), lanes = el('div.lanes'), run = UI.runner(root, 500, tick, ['Open for business', 'Pause']);
    var swap = btn('Replace all running servers', function () { var u = s.up.slice(); s.up = u.map(function (x) { return !x; }); if (s.up.indexOf(true) < 0) s.up = [true, true, true, false, false, false]; draw(); b.say('<b>Everything moved at once</b>, as it does when containers are rescheduled. Watch the lanes for the next dozen ticks.'); }, 'quiet');
    var fix = btn('Edit the fixed address', function () { var i = s.up.indexOf(true); if (i >= 0) { s.fixedTo = i; LABEL.fixed[1] = 'always dials server ' + 'ABCDEF'[i]; draw(); b.say('Somebody got out of bed, edited the config and restarted the clients. It works again, until next time.'); } }, 'quiet');
    add(b.body, [doors, el('div.btn-row', run, swap, fix), lanes]);
    function start() { s = Models.doors(5); LABEL.fixed[1] = 'always dials server A'; draw(); b.say('Three servers are open. Every method sends ten requests per tick.'); }
    function tick() {
      Models.doorsTick(s); draw();
      var h = s.hist[s.hist.length - 1], bad = Models.STRATS.filter(function (k) { return h[k] < 10; });
      if (s.up.indexOf(true) < 0) b.say('Nobody is open. No method can help with that.', 'bad');
      else if (bad.length) b.say('Failing right now: <b>' + bad.map(function (k) { return LABEL[k][0]; }).join(', ') + '</b>.' + (bad.indexOf('dns') >= 0 && bad.indexOf('balancer') < 0 ? ' DNS clients are still using the address they remembered.' : ''), 'bad');
      else if (s.all > s.ok.dns) b.say('Everyone has caught up. Compare the totals.' + (s.retried ? ' The mesh hid ' + s.retried + ' failures by trying another server.' : ''), 'good');
    }
    function draw() {
      UI.redraw(doors, s.up.map(function (u, i) { return el('button.door' + (u ? '.open' : ''), { type: 'button', 'aria-pressed': String(u), 'aria-label': 'Server ' + 'ABCDEF'[i] + (u ? ', running. Switch off.' : ', off. Switch on.'), onclick: function () { s.up[i] = !s.up[i]; draw(); } }, el('b', 'ABCDEF'[i]), el('small', u ? 'open' : 'closed')); }));
      UI.redraw(lanes, Models.STRATS.map(function (k) {
        var pct = s.all ? Math.round(s.ok[k] / s.all * 1000) / 10 : 100;
        return el('div.lane', el('div', el('b', LABEL[k][0]), el('small', LABEL[k][1])), el('div.ticks', { 'aria-hidden': 'true' }, s.hist.slice(-40).map(function (h) { return el('i.q' + (h[k] === 10 ? '3' : h[k] > 6 ? '2' : h[k] > 0 ? '1' : '0')); })), el('span.pct', s.all ? pct + '%' : 'ready'));
      }), el('p.key', [['3', 'all ten answered'], ['2', 'some failed'], ['1', 'most failed'], ['0', 'none answered']].map(function (k) { return el('span', el('i.q' + k[0]), k[1]); })));
    }
    start();
  };

  /* ---------- Bay 14 ---------- */
  Labs.engine = function (root) {
    var e, o, b = UI.bench(root, { title: 'Crash it on purpose', tryit: 'Start, take a few half steps and crash. Then restart. Do it once with a plain script and once with the durable engine. Crash right after "charged", before it is written down.', reset: function () { o = { durable: false, keyed: false, clock: 'recorded', pinned: false }; sync(); start(); } });
    o = { durable: false, keyed: false, clock: 'recorded', pinned: false };
    var p = UI.pick('Run it as', [['plain', 'A plain script'], ['durable', 'A durable workflow']], 'plain', function (v) { o.durable = v === 'durable'; start(); });
    var t1 = UI.toggle('Send a unique ID with the charge', false, function (v) { o.keyed = v; start(); }), t2 = UI.toggle('Read the raw system clock', false, function (v) { o.clock = v ? 'raw' : 'recorded'; start(); }), t3 = UI.toggle('Keep old runs on old code', false, function (v) { o.pinned = v; start(); });
    var go = btn('Start', next, 'hot'), crash = btn('Crash now', function () { if (Models.engineCrash(e)) { log('crash', 'Power cut. Everything in memory is gone. An hour passes.'); draw(); b.say(o.durable ? 'The journal is on disk, so it survived. Restart, or edit the code first.' : 'The script kept no record of how far it got. Restart it.'); } });
    var edit = btn('Swap two lines of code', function () { e.order = ['charge', 'slot', 'route', 'label']; draw(); b.say('A colleague deployed a small clean-up: charge first, then reserve. This run was already under way.'); }, 'quiet');
    var view = el('div.trio'), hist = el('ol.hist');
    add(b.body, [p, el('div.btn-row', t1, t2, t3), el('div.btn-row', go, crash, edit), view, hist]);
    function sync() { p.set(o.durable ? 'durable' : 'plain'); t1.input.checked = o.keyed; t2.input.checked = o.clock === 'raw'; t3.input.checked = o.pinned; }
    var lines;
    function log(k, t) { lines.unshift([k, t]); }
    function start() { e = Models.engine(o); lines = []; draw(); b.say('One order: reserve a slot, charge the card, book transport (plane before 17:00, lorry after), print the label. It is 16:30.'); }
    function next() {
      if (e.status === 'ready' || e.status === 'crashed') { var again = e.status === 'crashed'; Models.engineStart(e); log('start', again ? 'Restarted from the top.' : 'Started.'); draw(); b.say(again ? 'The code runs from its first line again. Keep stepping.' : 'Each step has two halves: it happens, then it is written down.'); return; }
      if (e.status === 'done' || e.status === 'stuck') { start(); return; }
      var r = Models.engineStep(e), L = Models.STEPS[r.name].label;
      if (r.kind === 'effect') { log('effect', L + ': done, ' + r.result + '.'); b.say(o.durable ? 'It has happened, but it is <b>not in the journal yet</b>. This is the risky moment.' : 'It has happened.'); }
      if (r.kind === 'logged') { log('logged', r.durable ? 'Wrote "' + r.result + '" in the journal.' : 'On to the next line.'); b.say(o.durable ? 'Written down. This step will never be repeated.' : 'The script knows, but only in memory.'); }
      if (r.kind === 'replayed') { log('replayed', L + ': skipped. The journal says ' + r.result + '.'); b.say('<b>Replayed.</b> The code asked for this step and got the saved answer. Nothing happened in the outside world.', 'good'); }
      if (r.kind === 'mismatch') { log('stuck', 'The code wants "' + L + '", the journal says "' + Models.STEPS[r.expected].label + '".'); }
      draw();
      if (e.status === 'stuck') b.say(['air', 'road'].indexOf(r.expected) < 0 ? '<b>Code and journal disagree.</b> The engine can\'t tell which steps are done, so it stops. Tick "Keep old runs on old code" and try the same thing.' : '<b>Different path on replay.</b> The first time the clock said 16:30, so it booked a plane. Now it says ' + Math.floor(e.hour) + ':30 and the code asks for a lorry. Use the engine\'s recorded time instead.', 'bad');
      if (e.status === 'done') { var w = e.world, dup = w.charges > 1 || w.slots > 1 || w.labels > 1 || w.air + w.road > 1; b.say(dup ? '<b>Finished, with damage.</b> ' + [w.charges > 1 ? 'The card was charged ' + w.charges + ' times.' : '', w.slots > 1 ? w.slots + ' slots reserved.' : '', w.air + w.road > 1 ? (w.air + w.road) + ' transports booked.' : ''].join(' ') + (o.durable ? ' The crash fell between "done" and "written down". No journal can close that gap: the outside service has to recognise the repeat.' : ' The script did everything again from the start.') : '<b>Finished cleanly.</b>' + (w.refused ? ' The card company saw the same ID twice and returned the first receipt.' : e.runs > 1 ? ' One crash, and every step still counted once.' : ' No crash this time. Where would one hurt most?'), dup ? 'bad' : 'good'); }
    }
    function draw() {
      go.textContent = { ready: 'Start', running: 'Next half step', crashed: 'Restart', done: 'New order', stuck: 'New order' }[e.status];
      crash.disabled = e.status !== 'running'; edit.disabled = !(e.status === 'crashed' && e.order[0] === 'slot');
      var plan = Models.plan(e), w = e.world;
      fill(view,
        el('div.person', el('h5', 'The code'), el('ol.code', plan.map(function (n, i) { var nm = n === 'route' ? (e.status === 'ready' ? 'Book plane or lorry' : Models.STEPS[Models.stepName(e, i)].label) : Models.STEPS[n].label; return el('li' + (e.status === 'running' && i === e.pc ? '.now' : i < e.pc && e.status !== 'crashed' ? '.past' : ''), nm); })), el('small', 'Clock: ' + Math.floor(e.hour) + ':30' + (o.clock === 'raw' ? '' : ', code sees 16:30'))),
        el('div.person.journal', el('h5', 'Journal on disk'), o.durable ? (e.journal.length ? el('ol', e.journal.map(function (j) { return el('li', Models.STEPS[j.name].label + ': ', el('b', j.result)); })) : el('p', 'Empty.')) : el('p', 'A plain script keeps none.')),
        el('div.person', el('h5', 'The outside world'), el('ul', [['Slots reserved', w.slots], ['Card charged', w.charges], ['Transport booked', w.air + w.road], ['Labels printed', w.labels]].map(function (x) { return el('li' + (x[1] > 1 ? '.mark-bad' : ''), x[0] + ': ', el('b', x[1])); }))));
      fill(hist, lines.slice(0, 7).map(function (l) { return el('li.h-' + l[0], l[1]); }));
    }
    start();
  };

  /* ---------- Bay 15 ---------- */
  Labs.broker = function (root) {
    var s, mode = 'direct', NAMES = ['Billing', 'Analytics', 'Email'];
    var b = UI.bench(root, { title: 'Send it, or leave it', tryit: 'Start each method and knock out a consumer for a while, ideally one that is holding a message. Then raise the rate.', reset: function () { run.stop(); mode = 'direct'; p.set(mode); rate.value = 1; start(); } });
    var p = UI.pick('Send by', [['direct', 'Direct call'], ['queue', 'Queue'], ['topic', 'Topic']], mode, function (v) { mode = v; var r = s.rate; start(); s.rate = r; draw(); });
    var rate = el('input', { type: 'range', min: 1, max: 4, step: 1, value: 1, oninput: function () { s.rate = +rate.value; draw(); } });
    var run = UI.runner(root, 600, tick, ['Start sending', 'Pause']), view = el('div.broker'), sums = el('div.sums');
    add(b.body, [p, el('div.two', el('label.field', 'Sending rate', rate), el('div.btn-row.end', run)), view, sums]);
    var HELP = { direct: 'The sender calls Billing directly and waits. The others would each need a call of their own.', queue: 'One waiting line. Each message goes to whichever consumer is free.', topic: 'Each subscriber gets its own copy of every message.' };
    function start() { s = Models.broker(mode); s.rate = +rate.value; draw(); b.say(HELP[mode]); }
    function tick() {
      Models.brokerTick(s); draw();
      var lost = s.events.filter(function (x) { return x[0] === 'lost'; })[0], back = Math.max(s.queue.length, s.subs[0].length, s.subs[1].length, s.subs[2].length);
      if (lost) b.say('<b>Message ' + lost[2] + ' failed</b>: the consumer is ' + lost[3] + '. The sender has to notice, and work out what to do.', 'bad');
      else if (back > 14) b.say('<b>The backlog keeps growing.</b> A broker absorbs bursts. If messages always arrive faster than they are handled, you need more consumers' + (mode === 'topic' ? ' in each group' : '') + '.', 'bad');
      else if (back > 3) b.say('Messages are waiting, none are lost, and the sender hasn\'t noticed anything.', 'good');
      else if (s.redelivered && back < 2) b.say('Caught up. ' + s.redelivered + ' message' + (s.redelivered > 1 ? 's were' : ' was') + ' delivered a second time after a crash, so consumers must cope with repeats.', 'good');
    }
    function stack(q) { return el('div.stackq', q.slice(0, 12).map(function (m) { return el('span.msg' + (m.tries ? '.again' : ''), m.id); }), q.length > 12 ? el('small', '+' + (q.length - 12)) : null, q.length ? null : el('small', 'empty')); }
    function draw() {
      UI.redraw(view, el('div.sender', el('b', 'Sender'), el('small', s.sent + ' sent')),
        mode === 'queue' ? el('div.oneq', el('small', 'Queue'), stack(s.queue)) : null,
        el('div.takers', NAMES.map(function (n, c) {
          var off = mode === 'direct' && c > 0;
          return el('div.taker' + (s.up[c] ? '' : '.down') + (off ? '.off' : ''), mode === 'topic' ? stack(s.subs[c]) : null,
            el('button', { type: 'button', disabled: off, 'aria-pressed': String(s.up[c]), 'aria-label': (mode === 'queue' ? 'Worker ' + (c + 1) : n) + (s.up[c] ? ', running. Knock out.' : ', down. Bring back.'), onclick: function () { var had = s.hold[c]; Models.brokerToggle(s, c); draw(); b.say(s.up[c] ? 'Back on its feet.' : had ? (mode === 'direct' ? '<b>It was holding message ' + had.m.id + '</b>, which is gone.' : '<b>It was holding message ' + had.m.id + '.</b> No confirmation came, so the broker puts it back.') : 'Down. Watch where the messages go.', !s.up[c] && had && mode === 'direct' ? 'bad' : ''); } },
              el('b', mode === 'queue' ? 'Worker ' + (c + 1) : n), el('small', off ? 'not called' : !s.up[c] ? 'down, tap to revive' : s.hold[c] ? 'handling ' + s.hold[c].m.id : 'waiting')), el('small', s.done[c].length + ' handled'));
        })));
      UI.redraw(sums, el('div', el('span', 'Sent'), el('b', s.sent)), el('div' + (s.lost ? '.bad' : ''), el('span', 'Lost'), el('b', s.lost)), el('div', el('span', 'Delivered again'), el('b', s.redelivered)));
    }
    start();
  };

  Labs.actors = function (root) {
    var box, stock, far = false, loss = false, wire, n, b = UI.bench(root, { title: 'One shelf, one mailbox', tryit: 'Send several messages quickly, then let the actor work. Move it to another machine and see what changes for the sender.', reset: function () { far = loss = false; t1.input.checked = t2.input.checked = false; start(); } });
    var t1 = UI.toggle('Actor lives on another machine', false, function (v) { far = v; draw(); b.say(v ? 'The sending code is the same. The framework now encodes each message.' : 'Same machine again. Nothing to encode.'); }), t2 = UI.toggle('Lose every third message', false, function (v) { loss = v; }), view = el('div.two');
    add(b.body, [el('div.btn-row', btn('Add 5 parcels', function () { send({ op: 'add', n: 5 }); }), btn('Take 2 parcels', function () { send({ op: 'take', n: 2 }); }), btn('Let it handle one', work, 'hot')), el('div.btn-row', t1, t2), view]);
    function start() { box = []; stock = 10; wire = null; n = 0; draw(); b.say('The shelf actor keeps its own count. Nobody else can touch it; they can only write to it.'); }
    function send(m) { n++; wire = far ? Codec.flat(Codec.msgpack(m)) : null; if (loss && n % 3 === 0) b.say('<b>Lost on the way.</b> The sender isn\'t told. If it matters, the shelf must send a reply and the sender must ask again.', 'bad'); else { if (box.length < 8) box.push(m); b.say(box.length > 1 ? box.length + ' messages wait their turn. No lock needed: they are handled one at a time.' : 'In the mailbox. The sender has already moved on.'); } draw(); }
    function work() { var m = box.shift(); if (!m) { b.say('The mailbox is empty.'); return; } stock = m.op === 'add' ? stock + m.n : Math.max(0, stock - m.n); draw(); b.say('Handled "' + m.op + ' ' + m.n + '". Nothing else ran at the same time, so the count can\'t be corrupted.', 'good'); }
    function draw() { fill(view, el('div.person', el('h5', 'On the way'), wire ? el('code.wirebytes', wire.map(Codec.hex).join(' ')) : el('p', far ? 'Send something to see its bytes.' : 'Handed over in memory.')), el('div.person.busy', el('h5', 'Shelf actor' + (far ? ', machine B' : ', this machine')), el('p', 'Parcels: ', el('b', stock)), el('p', 'Mailbox: ', box.length ? box.map(function (m) { return el('span.msg', m.op + ' ' + m.n); }) : 'empty'))); }
    start();
  };
})();
