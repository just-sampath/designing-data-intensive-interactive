/* Bay 16: the night shift. Every result comes from encoding and decoding real bytes, and the archive is never cleaned. */
Labs.shift = function (root) {
  'use strict';
  var el = UI.el, add = UI.add, fill = UI.fill, btn = UI.btn;
  var PEOPLE = ['Ana Reis', 'Tomáš Král', 'Bola Ojo', 'Mei Lin', 'Ida Holm', 'Sam Okoth'];
  var g, timer = null;
  var START = [{ name: 'id', mean: 'id', tag: 1, type: 'int64' }, { name: 'recipient', mean: 'recipient', tag: 2, type: 'string' }, { name: 'grams', mean: 'grams', tag: 3, type: 'int32' }, { name: 'note', mean: 'note', tag: 4, type: 'string' }];

  function copy(s) { return s.map(function (f) { return { name: f.name, mean: f.mean, tag: f.tag, type: f.type }; }); }
  function line(f) { return f.type + ' ' + f.name + ' = ' + f.tag + ';'; }
  function text(s) { return s.map(line).concat(g.reserved.map(function (t) { return 'reserved ' + t + ';'; })).join('\n'); }
  function truth(n, extra) { var t = { id: 5000 + n, recipient: PEOPLE[n % PEOPLE.length], grams: 300 + n * 37, note: n % 2 ? 'back door' : 'ring twice', customs: '0' + (900 + n), gate: String(4400 + n), grams2: 300 + n * 37 }; for (var k in extra || {}) t[k] = extra[k]; return t; }
  function pack(schema, t) { var o = {}; schema.forEach(function (f) { o[f.name] = t[f.mean]; }); return Codec.flat(Codec.protobuf(o, schema)); }
  function parcel(schema, t, v) { return { bytes: pack(schema, t), truth: t, means: schema.map(function (f) { return f.mean; }), v: v }; }
  /* Read one parcel with a schema and compare each field with what the sender meant. */
  function read(schema, p, must) {
    var d = Codec.pbDecode(p.bytes, schema).value, bad = null;
    if (must && p.means.indexOf(must) < 0) return 'refused: no ' + must;
    schema.forEach(function (f) {
      var want = p.means.indexOf(f.mean) >= 0 ? p.truth[f.mean] : f.type === 'string' ? '' : 0, got = d[f.name];
      if (!bad && got !== want) bad = f.name + ' reads as ' + (got === '' ? 'empty' : got === 0 ? '0' : '"' + (typeof got === 'number' ? UI.num(got) : got) + '"') + (want === '' ? ', should be empty' : ', should be "' + (typeof want === 'number' ? UI.num(want) : want) + '"');
    });
    return bad;
  }
  function lowestFree(s) { var t = 1; while (s.some(function (f) { return f.tag === t; })) t++; return t; }
  function nextNew() { return g.maxTag + 1; }
  function gramsType(s, type) { s.forEach(function (f) { if (f.mean === 'grams' || f.mean === 'grams2') f.type = type; }); return s; }

  /* Each option returns the new schema plus any special behaviour. */
  var ROUNDS = [
    { title: 'Customs wants a code on every parcel', by: 'Customs desk', bay: 7, options: [
      { t: 'Add it at the end with number 5', go: function (s) { return { s: s.concat([{ name: 'customs', mean: 'customs', tag: 5, type: 'string' }]) }; }, why: 'A fresh number. Old clerks skip it, new clerks accept old parcels without it.' },
      { t: 'Insert it as number 2 and shift the others, so related fields sit together', go: function (s) { var r = s.map(function (f) { return f.tag >= 2 ? { name: f.name, mean: f.mean, tag: f.tag + 1, type: f.type } : f; }); r.splice(1, 0, { name: 'customs', mean: 'customs', tag: 2, type: 'string' }); return { s: r }; }, why: 'Order in the file is cosmetic. The numbers are not: every one of them now means something else.' },
      { t: 'Add it as number 5, and make new code reject parcels without one', go: function (s) { return { s: s.concat([{ name: 'customs', mean: 'customs', tag: 5, type: 'string' }]), must: 'customs' }; }, why: 'The schema change was fine. The new rule wasn\'t: nothing in the archive has a customs code.' }] },
    { title: 'The name "grams" confuses people. They want "weight_grams"', by: 'Front desk', bay: 7, options: [
      { t: 'Rename it and keep number 3', go: function (s) { return { s: s.map(function (f) { if (f.mean === 'grams') f.name = 'weight_grams'; return f; }) }; }, why: 'The bytes only ever said 3.' },
      { t: 'Add weight_grams as a new number, delete grams', go: function (s) { return { s: s.filter(function (f) { return f.mean !== 'grams'; }).concat([{ name: 'weight_grams', mean: 'grams', tag: nextNew(), type: 'int32' }]) }; }, why: 'A new number is a new field. Neither side finds the weight where it looks.' },
      { t: 'Add weight_grams beside grams and fill in both', go: function (s) { return { s: s.concat([{ name: 'weight_grams', mean: 'grams2', tag: nextNew(), type: 'int32' }]) }; }, why: 'It works, since old code still finds grams. You carry the weight twice from now on, which was not needed for a rename.' }] },
    { title: 'Nobody uses "note" any more. Clean it up', by: 'Tidy colleague', bay: 7, options: [
      { t: 'Delete the line', go: function (s) { return { s: s.filter(function (f) { return f.mean !== 'note'; }), loose: true }; }, why: 'Readable tonight. But nothing in the file remembers that number 4 was ever used.' },
      { t: 'Delete the line and add "reserved 4;"', go: function (s) { return { s: s.filter(function (f) { return f.mean !== 'note'; }), reserve: 4 }; }, why: 'Gone, and the number is locked away for good.' },
      { t: 'Leave it in and stop filling it', go: function (s) { return { s: s, blank: 'note' }; }, why: 'Harmless. An empty text takes no bytes. The file keeps some clutter.' }] },
    { title: 'Couriers need a gate code for locked yards', by: 'Courier team', bay: 7, options: [
      { t: 'Add it with the lowest number not used in the file', go: function (s) { var t = lowestFree(s); if (g.reserved.indexOf(t) >= 0) return { refused: 'The compiler stopped you: number ' + t + ' is reserved. That one line from earlier just saved the archive. Choose again.' }; return { s: s.concat([{ name: 'gate_code', mean: 'gate', tag: t, type: 'string' }]) }; }, why: null },
      { t: 'Add it with a number that has never been used', go: function (s) { return { s: s.concat([{ name: 'gate_code', mean: 'gate', tag: nextNew(), type: 'string' }]) }; }, why: 'Never used means nothing in the archive can be mistaken for it.' },
      { t: 'Put it in the recipient text: "Mei Lin|4403"', go: function (s) { return { s: s, glue: true }; }, why: 'Old clerks know nothing of your bar character. They print the gate code on the outside of the parcel.' }] },
    { title: 'Heavy freight: weights will pass 2,147,483,647 grams', by: 'Port office', bay: 7, options: [
      { t: 'Change the weight to int64 and accept heavy parcels right away', go: function (s) { return { s: gramsType(s, 'int64'), heavy: true }; }, why: 'Old clerks keep the low 32 bits and carry on with a wrong, even negative, weight.' },
      { t: 'Change it to int64 everywhere first, then accept heavy parcels', go: function (s) { return { s: gramsType(s, 'int64') }; }, why: 'While old clerks are around, every weight still fits. Once they\'re gone, open the gates.' },
      { t: 'Store it as text, which has no limit', go: function (s) { return { s: gramsType(s, 'string'), asText: true }; }, why: 'The type hint changed, so each side skips the other\'s weight as unknown.' }] },
    { title: 'The data team reads parcel events in Avro. They want "country" added', by: 'Data team', bay: 8, avro: true, options: [
      { t: 'Add string country, no default', def: undefined, why: 'New readers meet old events with no country and nothing to fill in.' },
      { t: 'Add string country, default "unknown"', def: 'unknown', why: 'New readers fill it in, old readers ignore it.' },
      { t: 'Add string country, default null', refused: 'The registry stopped you: a plain string can\'t be null, so null can\'t be its default. It would have to be a union with null first. Choose again.' }] },
    { title: 'A worker on old code copies parcels from one topic to another, fixing typos', by: 'Night porter', bay: 10, relay: true, options: [
      { t: 'It decodes to its own class and encodes that', how: 'model', why: 'Its class has only the first four fields. Everything you added tonight is dropped in passing.' },
      { t: 'It keeps unknown fields and writes them back', how: 'keep', why: 'It still doesn\'t understand them. It just passes them on.' },
      { t: 'It converts to JSON, edits, converts back', how: 'json', why: 'The JSON has only the fields its schema knows by name, so unknown ones are lost on the way.' }] },
    { title: 'Your public API returns "to" as text. Someone wants it split into town and street', by: 'Partner desk', bay: 12, api: true, options: [
      { t: 'Change "to" into an object', how: 'inplace', why: 'Partners\' apps expect text there. You can\'t upgrade them, and some will break without telling you.' },
      { t: 'Keep "to", add a new "address" object beside it', how: 'beside', why: 'Old clients ignore the new field and new ones use it.' },
      { t: 'Offer /v2 with the object and keep /v1 running', how: 'both', why: 'Safe, and sometimes the only way. You now maintain two versions, perhaps for years.' }] }
  ];

  var b = UI.bench(root, { title: 'Tonight\'s requests', tryit: 'Read the current form, choose how to make the change, and watch the upgrade roll through eight clerks.', reset: function () { begin(); } });
  var top = el('div.shift-top'), left = el('div.shift-left'), right = el('div.shift-right');
  add(b.body, [top, el('div.shift-cols', left, right)]);

  /* The night is kept between requests, so a reload or a closed tab costs one request at most. */
  var SAVE = 'ddia.05.shift';
  function keep() { var s = {}; for (var k in g) if (k !== 'result') s[k] = g[k]; s.busy = false; s.clerks = 0; try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (e) { /* storage may be off */ } }
  function resume() {
    var s = null; try { s = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return false; }
    if (!s || !(s.round >= 1 || s.tried) || !Array.isArray(s.archive) || !Array.isArray(s.schema) || (!s.over && !ROUNDS[s.round])) return false;
    g = s; g.result = null; draw(); b.say(g.over ? '' : 'Welcome back. The night carries on at request ' + (g.round + 1) + ', with the same archive.'); return true;
  }
  function begin() {
    clearInterval(timer);
    g = { round: 0, schema: copy(START), reserved: [], maxTag: 4, archive: [], n: 0, opened: 0, bad: 0, first: 0, tried: false, tries: [], missed: {}, clerks: 0, busy: false, avro: null, over: false };
    for (var i = 0; i < 6; i++) g.archive.push(parcel(g.schema, truth(g.n++), 1));
    keep(); draw(); b.say('Six parcels are in the archive already. They stay there all night.');
  }
  function count(list, fn) { var bad = 0, why = null; list.forEach(function (p) { var w = fn(p); if (w) { bad++; why = why || w; } }); return { all: list.length, bad: bad, why: why }; }

  function choose(o) {
    var r = ROUNDS[g.round], out, back, fwd, fresh = [], i, relayTo;
    if (g.busy) return;
    g.pick = o.t;
    if (r.avro) {
      if (o.refused) return refuse(o.refused);
      var A1 = [{ name: 'id', type: 'long' }, { name: 'town', type: 'string' }], c = { name: 'country', type: 'string' }; if (o.def !== undefined) c.def = o.def;
      var A2 = A1.concat([c]), old = [], neu = [];
      for (i = 0; i < 6; i++) { old.push(Codec.flat(Codec.avro({ id: i, town: 'Porto' }, A1))); neu.push(Codec.flat(Codec.avro({ id: i, town: 'Porto', country: 'PT' }, A2))); }
      back = count(old, function (x) { return Codec.avroResolve(x, A1, A2).errors[0]; }); fwd = count(neu, function (x) { return Codec.avroResolve(x, A2, A1).errors[0]; });
      return roll(o, back, fwd, function () {}, 'new readers on old events', 'old readers on new events');
    }
    if (r.relay) {
      var oldForm = copy(START), sent = [];
      for (i = 0; i < 8; i++) sent.push(parcel(g.schema, truth(g.n + i), g.round + 1));
      relayTo = sent.map(function (p) { var d = Codec.pbDecode(p.bytes, oldForm); return { bytes: Codec.flat(Codec.protobuf(d.value, oldForm, o.how === 'keep' ? d.unknown : [])), truth: p.truth, means: p.means }; });
      back = count(relayTo, function (p) { return read(g.schema, p); });
      return roll(o, back, { all: 0, bad: 0 }, function () { g.n += 8; }, 'Parcels read after the worker copied them', null);
    }
    if (r.api) {
      var reply = { inplace: { to: { town: 'Porto', street: 'Rua Nova 4' } }, beside: { to: 'Porto, Rua Nova 4', address: { town: 'Porto', street: 'Rua Nova 4' } }, both: { to: 'Porto, Rua Nova 4' } }[o.how], calls = [];
      for (i = 0; i < 12; i++) calls.push(JSON.parse(JSON.stringify(reply)));
      fwd = count(calls, function (x) { return typeof x.to === 'string' ? null : 'an old app shows "' + String(x.to) + '" as the address'; });
      return roll(o, { all: 0, bad: 0 }, fwd, function () {}, null, 'old partner apps on new replies');
    }
    out = o.go(copy(g.schema));
    if (out.refused) return refuse(out.refused);
    for (i = 0; i < 6; i++) {
      var t = truth(g.n + i, out.heavy ? { grams: 3200000000 + i, grams2: 3200000000 + i } : out.asText ? { grams: String(400 + i), grams2: String(400 + i) } : null);
      if (out.blank || g.blank) t.note = '';
      var p = parcel(out.s, t, g.round + 2);
      if (out.glue) { var shown = truth(g.n + i, t); shown.recipient = t.recipient + '|' + t.gate; p = parcel(out.s, shown, g.round + 2); p.truth = t; }
      fresh.push(p);
    }
    back = count(g.archive, function (p) { return read(out.s, p, out.must); }); fwd = count(fresh, function (p) { return read(g.schema, p); });
    var shown2 = o.why || (back.bad ? 'Number 4 belonged to "note", and the archive is full of notes. They now show up as gate codes. Deleting that line without reserving the number set this trap two requests ago.' : 'You got away with it: the lowest free number happened never to have been used. That is luck, not a method.');
    roll({ why: shown2 }, back, fwd, function () {
      g.schema = out.s; g.archive = g.archive.concat(fresh); g.n += 6; if (out.blank) g.blank = true; if (out.reserve) g.reserved.push(out.reserve);
      g.schema.forEach(function (f) { g.maxTag = Math.max(g.maxTag, f.tag); });
    }, 'new clerks on the archive', 'old clerks on new parcels', out.s);
  }
  function refuse(why) { g.result = null; b.say('<b>Not deployed.</b> ' + why, 'bad'); g.tried = true; g.missed[g.round] = true; failed(); keep(); draw(); }
  function failed() { g.tries = (g.tries || []).concat(g.pick); }
  /* The upgrade passes through the clerks; the counts are revealed as it goes. */
  function roll(o, back, fwd, accept, backName, fwdName, next) {
    g.busy = true; g.clerks = 0; g.result = { back: back, fwd: fwd, backName: backName, fwdName: fwdName, why: o.why, accept: accept, next: next, part: 0 }; draw();
    var step = function () { g.clerks++; g.result.part = g.clerks / 8; if (g.clerks >= 8) { clearInterval(timer); g.busy = false; finish(); } draw(); };
    if (UI.still()) { g.clerks = 7; step(); } else timer = setInterval(step, 170);
  }
  function finish() {
    var r = g.result, bad = r.back.bad + r.fwd.bad; g.opened += r.back.all + r.fwd.all; g.bad += bad; r.done = true; r.ok = !bad;
    if (bad) { g.tried = true; g.missed[g.round] = true; } else if (!g.tried) g.first++;
    if (bad) { failed(); keep(); }
    b.say((bad ? '<b>' + bad + ' of ' + (r.back.all + r.fwd.all) + ' parcels unreadable or wrong.</b> For example: ' + UI.esc(r.back.why || r.fwd.why) + '. ' : '<b>All ' + (r.back.all + r.fwd.all) + ' parcels opened correctly.</b> ') + r.why, bad ? 'bad' : 'good');
  }
  function next() {
    g.result.accept(); g.result = null; g.tried = false; g.tries = []; g.clerks = 0; g.round++;
    if (g.round >= ROUNDS.length) { g.over = true; b.say(''); document.dispatchEvent(new CustomEvent('shift-over')); } else b.say('Next request.');
    keep();
    draw(); if (root.scrollIntoView) top.scrollIntoView({ block: 'nearest' });
  }
  function retry() { g.result = null; g.clerks = 0; b.say('Rolled back. The damage stays in tonight\'s report. Choose another way.'); draw(); }

  function draw() {
    var r = ROUNDS[g.round], x = g.result;
    fill(top, el('div.sums', el('div', el('span', 'Request'), el('b', g.over ? 'All done' : (g.round + 1) + ' of 8')), el('div', el('span', 'Opened'), el('b', g.opened)), el('div' + (g.bad ? '.bad' : ''), el('span', 'Damaged'), el('b', g.bad))));
    var shownSchema = x && x.next && !(x.done && !x.ok) ? x.next : g.schema;
    fill(right,
      g.over ? null : el('h5', 'Clerks'), g.over ? null : el('div.mini-clerks', [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return el('span.' + (i < g.clerks && !(x && x.done && !x.ok) ? 'new' : 'old'), i < g.clerks && !(x && x.done && !x.ok) ? 'new' : 'old'); })),
      x ? el('div.tallies', [[x.backName, x.back], [x.fwdName, x.fwd]].map(function (t) { if (!t[0]) return null; var n = Math.round(t[1].all * x.part), k = Math.min(t[1].bad, n); return el('p' + (k ? '.bad' : ''), el('b', t[0]), el('span', (n - k) + ' fine, ' + k + ' damaged')); })) : null,
      el('h5', 'The form in force'), el('pre.form', text(shownSchema)),
      el('h5', 'Archive, ' + g.archive.length + ' parcels'), el('div.rows', g.archive.map(function (p) { return el('span.row.a' + (p.v % 6), 'v' + p.v); })));
    if (g.over) return report();
    fill(left, el('div.request', el('small', 'From: ' + r.by), el('h5', r.title)),
      x && x.done ? el('p.picked' + (x.ok ? '.ok' : ''), el('span', 'You chose'), el('b', g.pick)) : null,
      x && x.done ? el('div.btn-row', x.ok ? btn(g.round === 7 ? 'Finish the shift' : 'Next request', next, 'hot') : btn('Roll back and choose again', retry, 'hot')) :
        el('div.quiz-a', r.options.map(function (o) { var spent = (g.tries || []).indexOf(o.t) >= 0; return el('button' + (spent ? '.wrong' : ''), { type: 'button', disabled: g.busy || spent, onclick: function () { choose(o); } }, o.t); })));
  }
  function report() {
    var miss = Object.keys(g.missed), good = 8 - miss.length;
    var line = g.bad === 0 && !miss.length ? 'Not one damaged parcel. You could own a schema registry.' : good >= 6 ? 'A steady hand. The slips below are the ones everybody makes once.' : 'A rough night, and a cheap place to have it. Each request below links to its bay.';
    fill(left, el('div.request', el('h5', 'Morning report'), el('p', el('b', good + ' of 8 right first time. '), line),
      miss.length ? el('ul', miss.map(function (m) { var r = ROUNDS[m]; return el('li', r.title + ' ', el('a', { href: '#' + { 7: 'changing-the-form', 8: 'two-forms', 10: 'shelves', 12: 'contracts' }[r.bay] }, 'Back to bay ' + r.bay)); })) : null),
      el('div.btn-row', btn('Work another night', begin), el('a.btn.quiet', { href: '#desk-card' }, 'Take the desk card')));
  }
  document.addEventListener('wiped', begin);
  if (!resume()) begin();
};
