/* Benches for bays 7 to 9: what happens to real bytes when the form changes. */
(function () {
  'use strict';
  var el = UI.el, add = UI.add, fill = UI.fill, btn = UI.btn;
  var OLD = { id: 4820017, recipient: 'Zoë Adeyemi', grams: 640, fragile: true, contents: ['oolong tea', 'box kite'], note: 'ring twice' };
  function show(v) { return v === null ? 'null' : v === undefined ? 'nothing' : Array.isArray(v) ? v.join(', ') || 'empty list' : v === '' ? 'empty text' : typeof v === 'number' ? UI.num(v) : String(v); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /* Both evolution benches share this frame. make(edits) returns {oldForm, newForm, back, fwd}. */
  function evolve(root, o) {
    var edits, found, b = UI.bench(root, { title: o.title, tryit: o.tryit, reset: start });
    var controls = el('div.edits'), forms = el('div.two.forms'), results = el('div.two.results'), hunt = el('p.goals');
    add(b.body, [hunt, controls, forms, results]);
    function start() { edits = JSON.parse(JSON.stringify(o.edits)); found = {}; drawControls(); run(); }
    function drawControls() {
      fill(controls, el('b', 'Edit the new form'), o.controls.map(function (c) {
        if (c.choices) return UI.pick(c.label, c.choices, edits[c.key], function (v) { edits[c.key] = v; run(); });
        return UI.toggle(c.label, edits[c.key], function (v) { edits[c.key] = v; if (c.then) { c.then(edits); drawControls(); } run(); });
      }));
    }
    function table(r) {
      return el('table.opened', el('tbody', r.rows.map(function (x) { return el('tr' + (x.bad ? '.bad' : ''), el('th', x.name), el('td', x.value), el('td', x.how)); })));
    }
    function run() {
      var m = o.make(edits), oldLines = m.oldForm, kind;
      fill(forms, el('div', el('h5', 'Old form'), el('pre.form', oldLines.join('\n'))), el('div', el('h5', 'New form'), el('pre.form', m.newForm.map(function (l) { return oldLines.indexOf(l) < 0 ? el('span.newline', l + '\n') : l + '\n'; }))));
      fill(results,
        el('div', el('h5', 'Backward: new code opens an old parcel'), UI.verdict(m.back.verdict, m.back.tone), table(m.back)),
        el('div', el('h5', 'Forward: old code opens a new parcel'), UI.verdict(m.fwd.verdict, m.fwd.tone), table(m.fwd)));
      var bb = m.back.tone !== 'ok', fb = m.fwd.tone !== 'ok', dirty = JSON.stringify(edits) !== JSON.stringify(o.edits);
      kind = !dirty ? null : bb && fb ? 'none' : bb ? 'back' : fb ? 'fwd' : 'both';
      if (kind) found[kind] = true;
      fill(hunt, 'Find an edit that: ', [['both', 'works both ways'], ['back', 'breaks only backward'], ['fwd', 'breaks only forward'], ['none', 'breaks both']].map(function (g) { return el('span' + (found[g[0]] ? '.done' : ''), g[1]); }));
      b.say(dirty ? o.explain(edits, m, kind) : 'Both forms are the same, so everything opens. Make an edit.', !dirty ? '' : kind === 'both' ? 'good' : 'bad');
    }
    start();
  }

  /* ---------- Bay 7 ---------- */
  function protoForms(e) {
    var v2 = Codec.PROTO.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; c.mean = f.name; return c; });
    var g = v2[2];
    if (e.rename) g.name = 'weight';
    if (e.renumber) g.tag = 8;
    if (e.wide) g.type = 'int64';
    if (e.drop) v2 = v2.filter(function (f) { return f.tag !== 6; });
    if (e.add !== 'no') v2.push({ name: 'customs', mean: 'customs', tag: e.add === 'reuse' ? 6 : 7, type: 'string' });
    return v2;
  }
  function protoLines(s) { return s.map(function (f) { return (f.repeated ? 'repeated ' : '') + f.type + ' ' + f.name + ' = ' + f.tag + ';'; }); }
  Labs.evolveProto = function (root) {
    var V1 = Codec.PROTO.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; c.mean = f.name; return c; });
    function check(writer, reader, rec) {
      var body = {}; writer.forEach(function (f) { body[f.name] = rec[f.mean]; });
      var d = Codec.pbDecode(Codec.flat(Codec.protobuf(body, writer)), reader), wrong = 0;
      var rows = reader.map(function (f) {
        var sent = writer.some(function (w) { return w.mean === f.mean; }), got = d.value[f.name], want = sent ? rec[f.mean] : (f.type === 'string' ? '' : 0), ok = same(got, want), log = d.log[f.name];
        if (!ok) wrong++;
        return { name: f.name, value: show(got), bad: !ok, how: ok ? (log.how === 'default' ? 'default' : '') : log.how === 'truncated' ? 'cut to 32 bits' : log.how === 'default' ? 'value lost' : 'not a ' + f.name };
      });
      d.unknown.forEach(function (u) { rows.push({ name: 'field ' + u.tag, value: u.raw.length + ' bytes', how: 'unknown, skipped and kept' }); });
      return { rows: rows, verdict: wrong ? 'Silently wrong' : 'Opens fine', tone: wrong ? 'bad' : 'ok' };
    }
    evolve(root, {
      title: 'Edit the form, open the parcels', tryit: 'Make one edit at a time and read both results. Then go hunting for the outcomes listed below. Protobuf almost never refuses, so watch for wrong values.',
      edits: { rename: false, renumber: false, wide: false, drop: false, add: 'no' },
      controls: [
        { key: 'rename', label: 'Rename grams to weight' }, { key: 'renumber', label: 'Move grams to number 8' },
        { key: 'wide', label: 'Make grams an int64, and post a 3,000-tonne crane' },
        { key: 'drop', label: 'Remove note', then: function (e) { if (!e.drop && e.add === 'reuse') e.add = 'no'; } },
        { key: 'add', label: 'Add a customs field', choices: [['no', 'No'], ['new', 'As number 7'], ['reuse', 'As number 6']] }
      ],
      make: function (e) {
        if (e.add === 'reuse') e.drop = true;
        var v2 = protoForms(e), now = {}; for (var k in OLD) now[k] = OLD[k];
        if (e.wide) now.grams = 3000000000; now.customs = '0902 tea';
        return { oldForm: protoLines(V1), newForm: protoLines(v2), back: check(V1, v2, OLD), fwd: check(v2, V1, now) };
      },
      explain: function (e, m, kind) {
        if (e.add === 'reuse') return '<b>The worst kind of bug.</b> Number 6 used to be "note". Old notes now turn up as customs codes, and customs codes turn up as notes. Nothing complains. A removed number must stay retired (and note was removed to make room).';
        if (e.renumber) return '<b>The weight is gone.</b> Each side finds an unknown number, skips it, and fills in 0 for the field it was expecting.';
        if (e.wide) return '<b>Old code reads a negative weight.</b> 3,000,000,000 needs 32 bits plus a sign. The old reader keeps the low 32 bits. New code reading old parcels is fine.';
        if (e.add === 'new' && e.drop) return 'Adding with a fresh number and removing with care: both directions hold. Now what if customs took the number that note left behind?';
        if (e.add === 'new') return '<b>Safe.</b> Old code meets number 7, uses the type hint to jump over it, and keeps the bytes. New code finds no 7 in old parcels and uses empty text.';
        if (e.drop) return '<b>Safe, if number 6 is never used again.</b> New code skips old notes. Old code sees an empty note.';
        if (e.rename) return '<b>Safe.</b> The bytes only say "3". You can call it anything. (JSON output and code that uses the old name are another matter.)';
        return '';
      }
    });
  };

  /* ---------- Bay 8 ---------- */
  Labs.misread = function (root) {
    var how = 'right';
    var b = UI.bench(root, { title: 'Read it with the wrong form', tryit: 'Look at the bytes, then read them using a form with two fields swapped. One mistake crashes, the other doesn\'t. Which is worse?', reset: function () { how = 'right'; p.set(how); run(); } });
    var p = UI.pick('Read these bytes using', [['right', 'The writer\'s form'], ['ig', 'id and grams swapped'], ['rg', 'recipient and grams swapped']], how, function (v) { how = v; run(); });
    var holder = el('div.tape-box'), out = el('div.opened-box'); add(b.body, [holder, p, out]);
    var t = UI.tape(holder, { label: 'Avro bytes' }), rec = { id: 4820017, recipient: 'Zoë', grams: 640, fragile: true, contents: ['kite'], note: null };
    var segs = Codec.avro(rec), bytes = Codec.flat(segs); t.show(segs); t.go(2);
    function run() {
      var s = Codec.AVRO.slice(), x;
      if (how === 'ig') { x = s[0]; s[0] = { name: 'grams', type: 'int' }; s[2] = { name: 'id', type: 'long' }; }
      if (how === 'rg') { x = s[1]; s[1] = s[2]; s[2] = x; }
      var d = Codec.avroDecode(bytes, s);
      fill(out, el('table.opened', el('tbody', s.map(function (f) { var ok = f.name in d.value, bad = !ok || !same(d.value[f.name], rec[f.name]); return el('tr' + (bad ? '.bad' : ''), el('th', f.name), el('td', ok ? show(d.value[f.name]) : f.name === d.failedAt ? 'fails here' : 'never reached'), el('td', bad ? (ok ? 'nonsense' : '') : '')); }))));
      if (how === 'right') b.say('Read field by field in the writer\'s order, ' + bytes.length + ' bytes give back the whole record.', 'good');
      else if (how === 'ig') b.say('<b>No error at all.</b> Both fields are integers, so the reader happily reports a parcel weighing 4.8 tonnes.', 'bad');
      else b.say('<b>It fails:</b> ' + d.error + '. ' + (d.done.length > 1 ? 'The length of the name was read as the weight, and everything after it went off the rails.' : ''), 'bad');
    }
    run();
  };

  Labs.connect = function (root) {
    var W = [['id', 'id', 'long'], ['town', 'town', 'string'], ['grams', 'grams', 'int'], ['fragile', 'fragile', 'boolean']];
    var R = [['grams', 'grams', 'long'], ['id', 'id', 'long'], ['priority', 'priority', 'string = "normal"'], ['town', 'town', 'string']];
    var LEFT = W.concat([['default', 'the reader\'s default', '']]), RIGHT = R.concat([['ignored', 'ignored', '']]);
    var WANT = { id: 'id', town: 'town', grams: 'grams', fragile: 'ignored', 'default': 'priority' };
    var made, from;
    var b = UI.bench(root, { title: 'Be the Avro reader', tryit: 'Draw a line from each item on the left to its place on the right. Or tap one, then the other. Two of them need the extra sockets at the bottom.', reset: start });
    var box = el('div.connect'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), L = el('div.sock-col'), M = el('div.sock-col.right');
    svg.setAttribute('aria-hidden', 'true'); add(box, [L, svg, M]); b.body.appendChild(box);
    function sock(x, side) { return el('button.sock' + (x[2] ? '' : '.special'), { type: 'button', 'data-k': x[0], 'data-side': side }, el('b', x[1]), x[2] ? el('small', x[2]) : null); }
    function start() {
      made = {}; from = null;
      fill(L, el('h5', 'Writer\'s form'), LEFT.map(function (x) { return sock(x, 'l'); })); fill(M, el('h5', 'Reader\'s form'), RIGHT.map(function (x) { return sock(x, 'r'); }));
      paint(); b.say('Order differs, one field is new and one is missing. How does Avro decide?');
    }
    function pos(k, side) { var n = box.querySelector('[data-side=' + side + '][data-k="' + k + '"]').getBoundingClientRect(), o = box.getBoundingClientRect(); return [(side === 'l' ? n.right : n.left) - o.left, n.top + n.height / 2 - o.top]; }
    function curve(a, z) { var m = (a[0] + z[0]) / 2; return 'M' + a[0] + ' ' + a[1] + 'C' + m + ' ' + a[1] + ' ' + m + ' ' + z[1] + ' ' + z[0] + ' ' + z[1]; }
    function paint(loose) {
      var d = Object.keys(made).map(function (k) { return '<path class="made" d="' + curve(pos(k, 'l'), pos(made[k], 'r')) + '"/>'; }).join('');
      if (loose && from) d += '<path class="loose" d="' + curve(pos(from, 'l'), loose) + '"/>';
      svg.innerHTML = d;
      box.querySelectorAll('.sock').forEach(function (s) { var k = s.dataset.k, l = s.dataset.side === 'l'; s.classList.toggle('from', l && k === from); s.classList.toggle('done', l ? k in made : Object.keys(made).some(function (m) { return made[m] === k; })); });
    }
    function join(a, z) {
      from = null;
      if (made[a]) { paint(); return; }
      if (WANT[a] === z) {
        made[a] = z;
        var all = Object.keys(made).length === 5;
        b.say(all ? '<b>Resolved.</b> Same names are matched, whatever the order. Fields the reader doesn\'t want are ignored. Fields the writer never sent come from the reader\'s own default. If there were no default, reading would fail.'
          : z === 'ignored' ? 'Right. The reader never asked for "fragile". Its bytes are read, so the reader knows where the next field starts, and then dropped.'
            : a === 'default' ? 'Right. The writer had no "priority", so the reader\'s own form supplies "normal".'
              : a === 'grams' ? 'Right. Matched by name, and the int is widened to a long along the way.' : 'Right, matched by name.', 'good');
      } else b.say(z === 'ignored' ? '<b>Not that one.</b> The reader has a field for it. Look for the same name.' : a === 'default' ? '<b>The writer did send "' + z + '".</b> A default is only used when the writer\'s form has no such field.' : a === 'fragile' ? '<b>No field called "fragile" on the right.</b> Avro won\'t guess a substitute. Where does an unwanted value go?' : z === 'priority' ? '<b>The writer has no "priority".</b> Nothing from the parcel belongs there.' : '<b>The names differ.</b> Avro matches by name, never by position.', 'bad');
      paint();
    }
    var down = null;
    box.addEventListener('pointerdown', function (e) { var s = e.target.closest('.sock'); if (!s || e.button) return; if (s.dataset.side === 'l' && !(s.dataset.k in made)) { down = { k: s.dataset.k, x: e.clientX, y: e.clientY, moved: false }; box.setPointerCapture(e.pointerId); } });
    box.addEventListener('pointermove', function (e) {
      if (!down) return; if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
      if (down.moved) { from = down.k; var o = box.getBoundingClientRect(); paint([e.clientX - o.left, e.clientY - o.top]); }
    });
    box.addEventListener('pointerup', function (e) {
      if (!down) return; var d = down; down = null;
      if (!d.moved) { choose('l', d.k); return; }
      var t = document.elementFromPoint(e.clientX, e.clientY), s = t && t.closest && t.closest('.sock');
      if (s && s.dataset.side === 'r') join(d.k, s.dataset.k); else { from = null; paint(); }
    });
    box.addEventListener('pointercancel', function () { down = null; from = null; paint(); });
    box.addEventListener('click', function (e) { var s = e.target.closest('.sock'); if (s && (s.dataset.side === 'r' || e.detail === 0)) choose(s.dataset.side, s.dataset.k); });
    function choose(side, k) {
      if (side === 'l') { if (k in made) return; from = from === k ? null : k; paint(); if (from) b.say('Now choose where <b>' + UI.esc(LEFT.find(function (x) { return x[0] === k; })[1]) + '</b> goes.'); }
      else if (from) join(from, k); else b.say('Start from the left.');
    }
    if ('ResizeObserver' in window) new ResizeObserver(function () { paint(); }).observe(box);
    start();
  };

  function avroLines(s) { return s.map(function (f) { return Codec.tname(f.type) + ' ' + f.name + (f.def !== undefined ? ' = ' + (typeof f.def === 'string' ? '"' + f.def + '"' : f.def) : '') + ';' + (f.aliases ? '  // was ' + f.aliases.join() : ''); }); }
  Labs.evolveAvro = function (root) {
    var V1 = Codec.AVRO.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; c.mean = f.name; return c; });
    function check(writer, reader, rec) {
      var body = {}; writer.forEach(function (f) { body[f.name] = rec[f.mean]; });
      var res = Codec.avroResolve(Codec.flat(Codec.avro(body, writer)), writer, reader), rows = res.rows.map(function (r) {
        if (r.how === 'ignored') return { name: r.writer, value: show(body[r.writer]), how: 'ignored' };
        if (r.how === 'error') return { name: r.reader, value: 'cannot fill', how: r.why.indexOf('default') > 0 ? 'no value, no default' : r.why, bad: true };
        return { name: r.reader, value: show(res.value[r.reader]), how: r.how === 'default' ? 'default' : r.how === 'alias' ? 'found by alias' : r.promoted ? 'converted' : '' };
      });
      return { rows: rows, verdict: res.errors.length ? 'Refused' : 'Opens fine', tone: res.errors.length ? 'bad' : 'ok' };
    }
    evolve(root, {
      title: 'Edit the form, both ways', tryit: 'One edit at a time. Unlike Protobuf, Avro refuses loudly when it can\'t match the forms.',
      edits: { add: 'no', drop: 'no', rename: 'no', order: false, wide: false, nul: false },
      controls: [
        { key: 'add', label: 'Add a customs field', choices: [['no', 'No'], ['def', 'With a default'], ['bare', 'Without one']] },
        { key: 'drop', label: 'Remove a field', choices: [['no', 'None'], ['note', 'note (has a default)'], ['fragile', 'fragile (has none)']] },
        { key: 'rename', label: 'Rename grams to weight', choices: [['no', 'No'], ['alias', 'With an alias'], ['plain', 'Just rename']] },
        { key: 'order', label: 'Shuffle the order' }, { key: 'wide', label: 'Turn grams into a long' }, { key: 'nul', label: 'Let recipient be null' }
      ],
      make: function (e) {
        var v2 = V1.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; return c; }), now = {}; for (var k in OLD) now[k] = OLD[k];
        if (e.wide) v2[2].type = 'long';
        if (e.rename !== 'no') { v2[2].name = 'weight'; if (e.rename === 'alias') v2[2].aliases = ['grams']; }
        if (e.nul) { v2[1].type = ['null', 'string']; now.recipient = null; }
        if (e.drop !== 'no') v2 = v2.filter(function (f) { return f.mean !== e.drop; });
        if (e.add !== 'no') { var c = { name: 'customs', mean: 'customs', type: 'string' }; if (e.add === 'def') c.def = 'none'; v2.push(c); }
        if (e.order) v2.reverse();
        now.customs = '0902 tea';
        return { oldForm: avroLines(V1), newForm: avroLines(v2), back: check(V1, v2, OLD), fwd: check(v2, V1, now) };
      },
      explain: function (e, m, kind) {
        var t = [];
        if (e.add === 'bare') t.push('<b>No default, no way to fill the gap.</b> New readers can\'t open old data. Old readers don\'t care, they ignore customs.');
        if (e.add === 'def') t.push('<b>Adding with a default is safe.</b> New readers fill it in, old readers ignore it.');
        if (e.drop === 'fragile') t.push('<b>Old readers still want "fragile"</b> and have no default to fall back on.');
        if (e.drop === 'note') t.push('<b>Removing "note" is safe</b>, because the old form already had a default for it.');
        if (e.rename === 'alias') t.push('<b>The alias helps only the side that has it.</b> New readers find "grams". Old readers look for "grams" in a form that says "weight".');
        if (e.rename === 'plain') t.push('<b>Without an alias, a rename is a removal plus an addition</b>, and neither has a default.');
        if (e.wide) t.push('<b>An int fits in a long, not the other way round.</b> Avro refuses rather than cutting the number off. Compare that with Protobuf.');
        if (e.nul) t.push('<b>Old readers have no place for a null.</b> Widening a type to a union helps new readers only.');
        if (e.order) t.push('Order alone changes nothing: names do the matching.');
        return t.join(' ');
      }
    });
  };

  /* ---------- Bay 9 ---------- */
  Labs.postage = function (root) {
    var body = Codec.flat(Codec.avro(OLD)).length, sch = Codec.utf8(Codec.avroSchemaJson(Codec.AVRO)).length, power, method, solved;
    var KINDS = [['each', 'Whole schema in every record'], ['header', 'Schema once, at the top of the file'], ['version', 'A 5-byte version id on each record'], ['hello', 'Agree once, when the connection opens']];
    var JOBS = [
      { t: 'A nightly export: one big file, one schema.', want: 'header', no: { version: 'It would work, but five bytes on every row buy you nothing when all rows share a schema. And the file would be unreadable without the registry.', hello: 'There is nobody at the other end when a file is written. It may be read next year.' } },
      { t: 'Single rows in a database, written over years by many versions.', want: 'version', no: { header: 'One header can\'t cover rows written with different schemas.', hello: 'The row\'s reader wasn\'t around when it was written.' } },
      { t: 'Two services talking over one long-lived connection.', want: 'hello', no: { header: 'Close, but there is no file here. What do two live parties do first?', version: 'It works, but both ends are present, so they can settle it once and then send bare records.' } }
    ];
    var job, b = UI.bench(root, { title: 'Send the form along', tryit: 'Slide the number of records and compare the totals. Then give each of the three jobs a method.', reset: start });
    var range = el('input', { type: 'range', min: 0, max: 6, step: 1, oninput: function () { power = +range.value; draw(); } }), many = el('p.many'), bars = el('div.bars'), task = el('div.task'), ways = el('div.quiz-a');
    add(b.body, [el('label.field', 'Records', range), many, bars, task, ways]);
    function start() { power = 3; range.value = 3; job = 0; solved = false; draw(); b.say('This record is ' + body + ' bytes of Avro. Its schema, as JSON, is ' + sch + '.'); }
    function draw() {
      var n = Math.pow(10, power), costs = KINDS.map(function (k) { return Models.schemaCost(k[0] === 'hello' ? 'hello' : k[0], n, body, sch); }), top = Math.max.apply(null, costs);
      many.innerHTML = '<b>' + UI.num(n) + '</b> ' + (n === 1 ? 'record' : 'records') + ', ' + UI.size(n * body) + ' of actual data';
      fill(bars, KINDS.map(function (k, i) { return el('div.bar', el('span', k[1]), el('i', { style: 'transform:scaleX(' + Math.max(0.004, costs[i] / top) + ')' }), el('b', UI.size(costs[i]))); }));
      fill(task, el('h5', job < 3 ? 'Job ' + (job + 1) + ' of 3' : 'Done'), el('p', job < 3 ? JOBS[job].t : 'File: once at the top. Single records: a version id. Connection: agree at the start.'));
      fill(ways, job < 3 ? KINDS.map(function (k) { return el('button', { type: 'button', onclick: function () { answer(k[0]); } }, k[1]); }) : null);
    }
    function answer(k) {
      var j = JOBS[job];
      if (k === j.want) { job++; b.say(job < 3 ? '<b>That fits.</b> Next job.' : '<b>All three placed.</b> In each case the reader can always reach the writer\'s schema, and the cost per record is tiny.', 'good'); draw(); }
      else b.say(k === 'each' ? '<b>Look at the bars.</b> The schema outweighs the record several times over, so you would lose everything binary encoding gained.' : j.no[k], 'bad');
    }
    start();
  };

  Labs.exporter = function (root) {
    var ALL = ['id', 'town', 'street', 'phone', 'priority'], DATA = { id: '7731', town: 'Porto', street: 'Rua Nova 4', phone: '555 0134', priority: 'high' }, cols, way = 'auto';
    var b = UI.bench(root, { title: 'Export a changing table', tryit: 'Drop "town" from the table, and see what last month\'s reader makes of tonight\'s file. Switch between the three ways of making a schema.', reset: function () { way = 'auto'; p.set(way); start(); } });
    var table = el('div.cols'), out = el('div.two.results');
    var p = UI.pick('Tonight\'s schema is made by', [['auto', 'Protobuf, numbered by position'], ['hand', 'Protobuf, numbers kept by hand'], ['avro', 'Avro, straight from the table']], way, function (v) { way = v; run(); });
    add(b.body, [el('b', 'Columns in the table'), table, p, out]);
    function start() { cols = ['id', 'town', 'street', 'phone']; fill(table, ALL.map(function (c) { return UI.toggle(c, cols.indexOf(c) >= 0, function (on) { cols = ALL.filter(function (x) { return x === c ? on : cols.indexOf(x) >= 0; }); run(); }); })); run(); }
    function run() {
      var first = ['id', 'town', 'street', 'phone'], fixed = { id: 1, town: 2, street: 3, phone: 4, priority: 5 }, got, wrong = 0, form;
      if (way === 'avro') {
        var w = cols.map(function (c) { return { name: c, type: 'string' }; }), r = first.map(function (c) { return { name: c, type: ['null', 'string'], def: null }; });
        got = Codec.avroResolve(Codec.flat(Codec.avro(DATA, w)), w, r).value; form = cols.map(function (c) { return '{"name": "' + c + '", "type": "string"}'; });
      } else {
        var s = cols.map(function (c, i) { return { name: c, tag: way === 'auto' ? i + 1 : fixed[c], type: 'string' }; }), rd = first.map(function (c, i) { return { name: c, tag: i + 1, type: 'string' }; });
        got = Codec.pbDecode(Codec.flat(Codec.protobuf(DATA, s)), rd).value; form = s.map(function (f) { return 'string ' + f.name + ' = ' + f.tag + ';'; });
      }
      var rows = first.map(function (c) { var want = cols.indexOf(c) >= 0 ? DATA[c] : way === 'avro' ? null : '', ok = got[c] === want; if (!ok) wrong++; return el('tr' + (ok ? '' : '.bad'), el('th', c), el('td', show(got[c])), el('td', ok ? (cols.indexOf(c) < 0 ? 'missing, so empty' : '') : 'wrong column')); });
      fill(out, el('div', el('h5', 'Tonight\'s schema'), el('pre.form', form.join('\n') || 'no columns')), el('div', el('h5', 'Last month\'s reader sees'), UI.verdict(wrong ? 'Mixed up' : 'Reads fine', wrong ? 'bad' : 'ok'), el('table.opened', el('tbody', rows))));
      if (wrong) { var odd = first.find(function (c) { return got[c] !== (cols.indexOf(c) >= 0 ? DATA[c] : ''); }), t = first.indexOf(odd) + 1, now = cols[t - 1]; b.say('<b>The numbers slid along.</b> Field ' + t + ' used to be "' + odd + '". Tonight ' + (now ? 'it is "' + now + '", so the old reader files one under the other.' : 'nothing has that number, so the value seems to be missing.') + ' To stop this, somebody has to keep a list of which number each column ever had.', 'bad'); }
      else if (way === 'hand') b.say('Correct, as long as a person (or a very careful script) maintains the list of numbers and never gives an old one to a new column.');
      else if (way === 'avro') b.say('<b>Nobody did anything.</b> The schema came from the table, and the reader matched by name. Add and drop as you like. (This reader has a default for each field.)', 'good');
      else b.say(first.every(function (c) { return cols.indexOf(c) >= 0; }) ? 'Nothing dropped yet, so the positions still line up.' : 'Lucky: only the end of the list went, so no other column moved. Now drop one from the middle.');
    }
    start();
  };
})();
