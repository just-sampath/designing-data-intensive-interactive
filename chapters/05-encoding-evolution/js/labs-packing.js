/* Benches for the cover and bays 1 to 6. */
/* The learner's parcel. It follows them from bench to bench and is remembered. */
var Sample = (function () {
  'use strict';
  var FRESH = { id: 4820017, recipient: 'Zoë Adeyemi', grams: 640, fragile: true, contents: ['oolong tea', 'box kite'], note: null };
  var subs = [], rec;
  try { rec = JSON.parse(localStorage.getItem('ddia.05.parcel')); } catch (e) { rec = null; }
  if (!rec || typeof rec.recipient !== 'string' || !Array.isArray(rec.contents)) rec = null;
  var s = { rec: rec || JSON.parse(JSON.stringify(FRESH)), long: false };
  s.changed = function () { try { localStorage.setItem('ddia.05.parcel', JSON.stringify(s.rec)); } catch (e) { /* storage may be off */ } subs.forEach(function (f) { f(); }); };
  s.on = function (f) { subs.push(f); };
  s.fresh = function () { s.rec = JSON.parse(JSON.stringify(FRESH)); s.long = false; s.changed(); };
  return s;
})();

(function () {
  'use strict';
  var el = UI.el, add = UI.add, fill = UI.fill, btn = UI.btn;
  var FORMATS = [
    ['xml', 'XML', function () { return Codec.xml(Sample.rec, names()); }],
    ['json', 'JSON', function () { return Codec.json(Sample.rec, names()); }],
    ['msgpack', 'MessagePack', function () { return Codec.msgpack(Sample.rec, names()); }],
    ['proto', 'Protobuf', function () { return Codec.protobuf(Sample.rec); }],
    ['avro', 'Avro', function () { return Codec.avro(Sample.rec); }]
  ];
  function names() { return Sample.long ? Codec.LONG : Codec.SHORT; }
  function bytes(f) { return Codec.flat(f[2]()).length; }

  /* Five parcels on a belt. Each side grows with the square root of the bytes, so the area is honest. */
  function belt(root, onpick) {
    var box = el('div.belt', { role: 'group', 'aria-label': 'The same record in five formats' }), items = FORMATS.map(function (f) {
      var label = el('b'), crate = el('span.crate', label), it = el(onpick ? 'button.on-belt' : 'div.on-belt', { type: onpick ? 'button' : null, onclick: onpick ? function () { onpick(f[0]); } : null }, crate, el('span.crate-name', f[1]));
      box.appendChild(it); return { f: f, it: it, crate: crate, label: label };
    });
    root.appendChild(box);
    return function draw(chosen) {
      var most = 0, sizes = items.map(function (x) { var n = bytes(x.f); most = Math.max(most, n); return n; });
      items.forEach(function (x, i) {
        x.crate.style.setProperty('--s', Math.sqrt(sizes[i] / Math.max(most, 170)).toFixed(3));
        x.label.textContent = sizes[i]; x.it.classList.toggle('chosen', chosen === x.f[0]);
        if (onpick) { x.it.setAttribute('aria-pressed', String(chosen === x.f[0])); x.it.setAttribute('aria-label', x.f[1] + ', ' + sizes[i] + ' bytes'); }
      });
      return sizes;
    };
  }
  var GOODS = ['oolong tea', 'box kite', 'brass bell', 'road atlas'];
  function goodsPicker() {
    var box = el('fieldset.goods', el('legend', 'Put inside'));
    GOODS.forEach(function (g) { box.appendChild(UI.toggle(g, false, function (on) { var c = Sample.rec.contents.filter(function (x) { return x !== g; }); if (on) c.push(g); Sample.rec.contents = GOODS.filter(function (x) { return c.indexOf(x) >= 0; }); Sample.changed(); })); });
    box.sync = function () { box.querySelectorAll('input').forEach(function (i, n) { i.checked = Sample.rec.contents.indexOf(GOODS[n]) >= 0; }); };
    return box;
  }
  function textField(label, key, max) {
    var i = el('input', { type: 'text', maxlength: max, autocomplete: 'off', spellcheck: 'false', oninput: function () { Sample.rec[key] = i.value || (key === 'note' ? null : ''); Sample.changed(); } });
    var f = el('label.field', label, i); f.sync = function () { if (document.activeElement !== i) i.value = Sample.rec[key] || ''; }; return f;
  }
  function numField(label, key, max) {
    var i = el('input', { type: 'text', inputmode: 'numeric', maxlength: String(max).length, autocomplete: 'off', oninput: function () { var v = i.value.replace(/[^0-9]/g, ''); if (v !== i.value) i.value = v; Sample.rec[key] = Math.min(max, Number(v || 0)); Sample.changed(); } });
    var f = el('label.field', label, i); f.sync = function () { if (document.activeElement !== i) i.value = Sample.rec[key]; }; return f;
  }

  Labs.weighCover = function (root) {
    var who = textField('Addressed to', 'recipient', 40), goods = goodsPicker(), says = el('p.scale-says', { 'aria-live': 'polite' });
    root.className = 'scale';
    add(root, [el('h2.scale-title', 'One record, five parcels'), el('div.scale-form', who, goods)]);
    var draw = belt(root);
    root.appendChild(says);
    function sync() { who.sync(); goods.sync(); var s = draw(); says.innerHTML = 'Numbers are bytes, encoded on this page. Avro needs <b>' + s[4] + '</b> where JSON takes <b>' + s[1] + '</b>. Why, and what that saving costs you later, is what this office teaches.'; }
    Sample.on(sync); sync();
  };

  Labs.weigh = function (root) {
    var chosen = 'json', count = 6, seen = {};
    var b = UI.bench(root, {
      title: 'Weigh and unwrap', tryit: 'Change the parcel, then pick a format and tap its bytes. Next, switch on long field names and watch which parcels get heavier.',
      reset: function () { chosen = 'json'; count = 6; range.value = 6; Sample.fresh(); }
    });
    var who = textField('Addressed to', 'recipient', 40), g = numField('Grams', 'grams', 2000000000), id = numField('Parcel id', 'id', 9007199254740991), note = textField('Note (empty means null)', 'note', 40), goods = goodsPicker();
    var frag = UI.toggle('Fragile', true, function (v) { Sample.rec.fragile = v; Sample.changed(); }), long = UI.toggle('Long field names', false, function (v) { Sample.long = v; Sample.changed(); });
    var left = el('div.weigh-form', who, el('div.two', id, g), note, goods, el('div.btn-row', frag, long));
    var right = el('div.weigh-belt'), draw = belt(right, function (f) { chosen = f; sync(); });
    var range = el('input', { type: 'range', min: 0, max: 9, step: 1, value: count, oninput: function () { count = Number(range.value); sync(); } }), many = el('p.many');
    add(right, [el('label.field', 'Records sent', range), many]);
    var holder = el('div.tape-box'), title = el('h5');
    add(b.body, [el('div.weigh-top', left, right), b.notice, title, holder]);
    var t = UI.tape(holder, { label: 'Your parcel in bytes' });
    function sync() {
      [who, g, id, note, goods].forEach(function (x) { x.sync(); });
      frag.input.checked = Sample.rec.fragile; long.input.checked = Sample.long;
      var s = draw(chosen), i = FORMATS.findIndex(function (f) { return f[0] === chosen; }), n = Math.pow(10, count);
      title.textContent = FORMATS[i][1] + ', ' + s[i] + ' bytes';
      many.innerHTML = '<b>' + UI.num(n) + '</b> of these: ' + FORMATS.map(function (f, j) { return '<span' + (j === i ? ' class="now"' : '') + '>' + f[1] + ' ' + UI.size(n * s[j]) + '</span>'; }).join(' ');
      t.show(FORMATS[i][2](), chosen === 'json' || chosen === 'xml');
      seen[chosen] = true;
      if (Sample.long) b.say('<b>Look at the last two parcels.</b> The names grew by dozens of letters, and Protobuf and Avro did not gain a byte. The names are on the form, not in the parcel.', 'good');
      else if (chosen === 'msgpack') b.say('Tap a <b>field name</b>. No quotes, no commas, but every name is still there. That is why MessagePack saves so little.');
      else if (chosen === 'proto') b.say('Look for the word "recipient". It isn\'t there. A single byte stands for the field number and its type.');
      else if (chosen === 'avro') b.say('Nothing here says which field is which, or what is text. Just values, in the order the schema lists them.');
      else b.say('Tap any byte to see what it is for. In ' + (chosen === 'xml' ? 'XML each name appears twice.' : 'JSON most bytes are names and punctuation.'));
    }
    Sample.on(sync); sync();
  };

  /* ---------- Bay 1 ---------- */
  function clerk(v) {
    return '<svg viewBox="0 0 48 50" aria-hidden="true"><path d="M6 50c0-14 8-19 18-19s18 5 18 19z" fill="' + (v === 1 ? '#13235B' : '#B51B2A') + '"/><circle cx="24" cy="21" r="10" fill="#EAD3B0"/>' +
      (v === 1 ? '<path d="M13 17a11 10 0 0 1 22 0z" fill="#13235B"/>' : '<path d="M12 9h24v7H12z" fill="#B51B2A"/><path d="M10 16h28v3H10z" fill="#B51B2A"/>') + '</svg>';
  }
  Labs.fleet = function (root) {
    var s, change = 'optional', upgraded;
    var b = UI.bench(root, {
      title: 'Six clerks, one shelf', tryit: 'Pick a change and start the work. Upgrade clerks one by one while it runs, then roll one back. Tap a clerk to switch them directly.',
      reset: function () { run.stop(); start(); }, start: 'Every clerk is on version 1. Each tick, one clerk saves a record and another reads one.'
    });
    var picker = UI.pick('What changes in version 2?', Object.keys(Models.CHANGES).map(function (k) { return [k, Models.CHANGES[k].title]; }), change, function (v) { change = v; start(); b.say('New change, clean shelf. Start the work and begin upgrading.'); });
    var desks = el('div.clerks'), shelf = el('div.shelf', { 'aria-label': 'Records on the shelf' }), grid = el('div.grid22');
    var run = UI.runner(root, 420, function () { tick(); }, ['Start the work', 'Pause']);
    var up = btn('Upgrade next clerk', function () { var i = s.nodes.indexOf(1); if (i >= 0) { s.nodes[i] = 2; draw(); tell(); } });
    var down = btn('Roll one back', function () { var i = s.nodes.lastIndexOf(2); if (i >= 0) { s.nodes[i] = 1; draw(); tell(); } }, 'quiet');
    add(b.body, [picker, desks, shelf, el('div.btn-row', run, up, down), grid]);
    function start() { s = Models.fleet(change, 11); draw(); }
    function tick() { Models.fleetTick(s); draw(); tell(); }
    function draw() {
      var l = s.last;
      UI.redraw(desks, s.nodes.map(function (v, i) {
        var role = l && l.reader === i ? (l.why ? 'bad' : 'reads') : l && l.writer === i ? 'writes' : '';
        return el('button.clerk.' + (role || 'idle'), { type: 'button', 'aria-label': 'Clerk ' + (i + 1) + ', version ' + v + '. Switch version.', onclick: function () { s.nodes[i] = v === 1 ? 2 : 1; draw(); tell(); } }, el('span', { html: clerk(v) }), el('b', 'v' + v), el('small', role === 'bad' ? 'can\'t read' : role || 'waiting'));
      }));
      UI.redraw(shelf, s.shelf.length ? s.shelf.map(function (r) { return el('span.box.v' + r.by + (l && l.read === r ? '.held' : ''), 'v' + r.by); }) : el('small', 'The shelf is empty.'));
      up.disabled = s.nodes.indexOf(1) < 0; down.disabled = s.nodes.indexOf(2) < 0;
      function cell(w, r, name) { var c = s.grid[w + '-' + r]; return el('div.cell' + (c[1] ? '.bad' : c[0] ? '.good' : ''), el('b', name), el('span', 'v' + r + ' reads v' + w + ' records'), el('span.tally', c[0] + ' fine, ' + c[1] + ' failed')); }
      UI.redraw(grid, cell(1, 1, 'Old reads old'), cell(2, 1, 'Forward: old reads new'), cell(1, 2, 'Backward: new reads old'), cell(2, 2, 'New reads new'));
    }
    function tell() {
      var f = s.grid['2-1'][1], k = s.grid['1-2'][1], f0 = s.grid['2-1'][0], k0 = s.grid['1-2'][0], done = s.nodes.indexOf(1) < 0, old = s.shelf.some(function (r) { return r.by === 1; });
      if (f && k) return b.say('<b>Broken both ways.</b> A rename looks tiny, but neither side recognises the other\'s field. ' + (done ? 'Even with every clerk upgraded, old records still fail.' : ''), 'bad');
      if (k) return b.say('<b>Backward compatibility is broken.</b> New clerks can\'t read what old ones saved. ' + (done && old ? 'Finishing the upgrade didn\'t help: the old records are still on the shelf.' : 'Will finishing the upgrade fix it? Try.'), 'bad');
      if (f) return b.say('<b>Forward compatibility is broken.</b> Old clerks fail on new records. ' + (done ? 'Now that nobody is on v1 it has stopped, but every read during the rollout was at risk, and so is any rollback.' : 'New clerks still read old records, because whoever wrote v2 knew the old format.'), 'bad');
      if (f0 && k0) return b.say('<b>Works both ways.</b> Old clerks ignore the extra field. New clerks cope when it\'s missing. You can stop half way through this upgrade, or go back.', 'good');
      b.say(s.n ? 'Read ' + s.n + ' records so far. Mix the versions to see anything interesting.' : 'Every clerk is on version 1.');
    }
    start();
  };

  Labs.direction = function (root) {
    UI.sorter(root, {
      title: 'Which direction is it?', tryit: 'Drag each slip onto a tray, or tap the tray. Ask who is <b>reading</b>: is the reader newer or older than the data?',
      bins: [['back', 'Backward', 'new code reads old data'], ['fwd', 'Forward', 'old code reads new data']],
      items: [
        { text: 'Today\'s release opens an invoice saved in 2021.', bin: 'back', why: 'The reader is newer than the data.', miss: 'The reader is today\'s release, so newer code is looking at older data. That is backward.' },
        { text: 'Half way through a rollout, a server still on v7 loads a row that v8 just saved.', bin: 'fwd', why: 'The v7 server is reading something from its future.', miss: 'v7 is the reader here and v8 wrote the row. Old code, new data: forward.' },
        { text: 'You roll back a bad release. Yesterday\'s code reads what the bad release wrote.', bin: 'fwd', why: 'After a rollback, old code meets new data. This is why forward compatibility makes rollbacks possible.', miss: 'It feels like going backward, but look at the reader: old code, meeting data written by newer code. Forward.' },
        { text: 'A year-old phone app sends a <b>request</b> to your upgraded API.', bin: 'back', why: 'The API is the reader of a request, and it is the newer side.', miss: 'For a request, the server is the reader. The server is new and the request is old: backward.' },
        { text: 'The same old app receives the <b>response</b> from your upgraded API.', bin: 'fwd', why: 'For a response the app is the reader, and it is the older side.', miss: 'Now the app is reading, and the app is the old one. Forward.' },
        { text: 'A partner updated their client early. It <b>requests</b> something from your server, which you have not upgraded yet.', bin: 'fwd', why: 'Your older server reads a newer request.', miss: 'Your server reads the request and it is the older side here. Forward.' }
      ]
    });
  };

  /* ---------- Bay 2 ---------- */
  Labs.heap = function (root) {
    var A, B, msg, way, follow;
    var b = UI.bench(root, { title: 'Post an object', tryit: 'Send the object exactly as it sits in memory, then tap the pointers that arrive. After that, encode it first.', reset: start });
    var bar = el('div.btn-row', btn('Send raw memory', function () { send('raw'); }), btn('Encode, then send', function () { send('enc'); }, 'hot')), view = el('div.heaps');
    add(b.body, [bar, view]);
    function addr() { return '0x' + (0x1000 + Math.floor(Math.random() * 0xE000)).toString(16).toUpperCase(); }
    function start() {
      var p = addr(), q = addr();
      A = [[addr(), 'Parcel', [['grams', '640'], ['recipient', p], ['contents', q]]], [p, 'text', 'Zoë Adeyemi'], [q, 'list', 'tea, kite']];
      B = [[p, 'print queue', '3 jobs waiting'], [addr(), 'session', 'user 88']]; msg = null; way = null; follow = {}; draw();
      b.say('Office A holds one object. Its fields don\'t contain the text, only the address of the text.');
    }
    function send(w) {
      way = w; follow = {};
      if (w === 'raw') { msg = A[0][2]; b.say('The bytes arrived safely: 640, and two addresses from office A. Now tap an address in office B to follow it.'); }
      else {
        msg = 'json'; var p = addr(), q = addr();
        B = [B[0], B[1], [addr(), 'Parcel', [['grams', '640'], ['recipient', p], ['contents', q]]], [p, 'text', 'Zoë Adeyemi'], [q, 'list', 'tea, kite']];
        b.say('<b>It worked.</b> The message holds the text itself. Office B decoded it into a <b>new</b> object at its own addresses. They differ from office A\'s, and that\'s fine.', 'good');
      }
      draw();
    }
    function heapCells(cells) { return cells.map(function (c) { return el('div.mem' + (follow.hit === c[0] ? '.hit' : ''), el('code', c[0]), el('b', c[1]), Array.isArray(c[2]) ? el('ul', c[2].map(function (f) { return el('li', f[0] + ': ', el('code', f[1])); })) : el('span', c[2])); }); }
    function draw() {
      var wire = msg === null ? el('p', 'Nothing in the post yet.') : msg === 'json' ? el('code.wirebytes', '{"grams":640,"recipient":"Zoë Adeyemi","contents":["tea","kite"]}') : el('code.wirebytes', msg.map(function (f) { return f[1]; }).join('  '));
      var arrived = msg && msg !== 'json' ? el('div.mem.arrived', el('b', 'Arrived object'), el('ul', msg.map(function (f, i) { return el('li', f[0] + ': ', i ? btn(f[1], function () { chase(f[1], i); }, 'quiet') : el('code', f[1])); }))) : null;
      fill(view, el('div.office', el('h5', 'Office A\'s memory'), heapCells(A)), el('div.transit', el('h5', 'In the post'), wire), el('div.office', el('h5', 'Office B\'s memory'), arrived, heapCells(way === 'raw' ? B.slice(0, 2) : B)));
    }
    function chase(a, i) {
      follow.hit = a;
      if (B[0][0] === a) b.say('<b>Wrong thing entirely.</b> In office B, address ' + a + ' holds a print queue. The program now believes "3 jobs waiting" is a person\'s name.', 'bad');
      else b.say('<b>Crash.</b> Office B has nothing at address ' + a + '. The program reads memory it doesn\'t own and is stopped.', 'bad');
      draw();
    }
    start();
  };

  Labs.trap = function (root) {
    var item = 'Stamp', how = 'native', world;
    var CALLS = { Stamp: ['new Stamp(2)', 'a harmless stamp', false], Wiper: ['new FileWiper("/orders")', 'an object that deletes files when it is created', true], Mailer: ['new MassMailer("customers")', 'an object that sends mail when it is created', true] };
    var b = UI.bench(root, { title: 'What\'s in the envelope?', tryit: 'You are the attacker. Choose what the bytes describe, then have the server open them with each decoder.', reset: function () { item = 'Stamp'; how = 'native'; p1.set(item); p2.set(how); start(); } });
    var p1 = UI.pick('Line 2 of the envelope says', Object.keys(CALLS).map(function (k) { return [k, CALLS[k][0]]; }), item, function (v) { item = v; start(); }, 'mono');
    var p2 = UI.pick('The server opens it with', [['native', 'The language\'s own decoder'], ['listed', 'Same, but only listed classes'], ['data', 'A data-only format']], how, function (v) { how = v; start(); });
    var env = el('pre.kraft'), srv = el('div.server');
    add(b.body, [p1, p2, el('div.two', env, srv), btn('Open the envelope', open, 'hot')]);
    function start() { world = { orders: 214, mails: 0 }; draw(); b.say(''); }
    function draw() {
      env.textContent = how === 'data' ? '{\n  "type": "Parcel",\n  "extra": "' + CALLS[item][0].replace(/"/g, '\\"') + '"\n}' : 'new Parcel("Zoë", 640)\n' + CALLS[item][0];
      fill(srv, el('h5', 'The server'), el('p', 'Orders on disk: ', el('b', world.orders)), el('p', 'Mails sent: ', el('b', world.mails)));
      srv.classList.toggle('bad', world.orders === 0 || world.mails > 0);
    }
    function open() {
      var bad = CALLS[item][2]; world = { orders: 214, mails: 0 };
      if (how === 'native') {
        if (item === 'Wiper') world.orders = 0; if (item === 'Mailer') world.mails = 9400;
        b.say(bad ? '<b>The damage is done.</b> The decoder built ' + CALLS[item][1] + ', before your code had a chance to look at the result. Checking afterwards is too late.' : 'A stamp, as ordered. Nothing seems wrong, and that is how this gets into production. Try another envelope.', bad ? 'bad' : '');
      } else if (how === 'listed') b.say(bad ? '<b>Refused.</b> ' + item + ' isn\'t on the list. It helps, but you have to keep that list tight for ever, and clever attackers chain together classes that look harmless.' : 'A stamp is on the list, so it opens.', bad ? 'good' : '');
      else b.say('<b>Just text.</b> A data-only decoder can produce strings, numbers, lists and maps. It has no way to say "create this object", so the line stays a string.', 'good');
      draw();
    }
    start();
  };

  /* ---------- Bay 3 ---------- */
  Labs.numbers = function (root) {
    var val = '7340031999100254723', as = 'number';
    var b = UI.bench(root, { title: 'The number machine', tryit: 'Edit the ID or use a preset. Your browser really does run <code>JSON.parse</code> on it. Then send it as a string.', reset: function () { val = '7340031999100254723'; as = 'number'; i.value = val; p.set(as); run(); } });
    var i = el('input', { type: 'text', inputmode: 'numeric', maxlength: 22, autocomplete: 'off', oninput: function () { i.value = i.value.replace(/[^0-9]/g, ''); val = i.value || '0'; run(); } }); i.value = val;
    var p = UI.pick('Put it in the JSON as', [['number', 'a number'], ['string', 'a string']], as, function (v) { as = v; run(); });
    var out = el('div.lines');
    add(b.body, [el('div.two', el('label.field', 'Parcel id', i), p), el('div.btn-row', [['2^53', '9007199254740992'], ['2^53 + 1', '9007199254740993'], ['A 19-digit id', '7340031999100254723'], ['A short one', '4820017']].map(function (x) { return btn(x[0], function () { val = x[1]; i.value = val; run(); }, 'quiet'); })), out]);
    function run() {
      var clean = val.replace(/^0+(?=.)/, ''), json = '{"id":' + (as === 'string' ? '"' + clean + '"' : clean) + '}', got = JSON.parse(json).id, back = typeof got === 'number' ? BigInt(got).toString() : got, same = back === clean, marks = [];
      for (var k = 0; k < Math.max(back.length, clean.length); k++) marks.push(back[k] === clean[k] ? back[k] : el('mark', back[k] || ' '));
      fill(out, el('div', el('span', 'On the wire'), el('code', json)), el('div', el('span', 'After JSON.parse'), el('code', marks)), el('div', el('span', 'Difference'), el('code', same ? 'none' : (BigInt(back) - BigInt(clean)).toString())));
      if (as === 'string') b.say('<b>Exact.</b> A string has no precision to lose. X learned this the hard way. Its older API sent every post ID twice, once as a number and once as a string, because JavaScript clients rounded the number. Its current API sends only the string.', 'good');
      else if (same) b.say(BigInt(clean) > 9007199254740991n ? 'This one survives by luck: it happens to be a value a double can hold. Add 1 and try again.' : 'Exact. Below 2<sup>53</sup> every whole number fits.');
      else b.say('<b>A different parcel.</b> No error, no warning: just another ID. The bytes on the wire were right; the reader rounded.', 'bad');
    }
    run();
  };

  Labs.signature = function (root) {
    var W = 128, H = 48, bits, drawn;
    var b = UI.bench(root, { title: 'Sign for it', tryit: 'Sign with a pen, finger or mouse. Without any of those, use the sample signature.', reset: start });
    var pad = el('canvas.pad', { width: W * 4, height: H * 4, role: 'img', 'aria-label': 'Signature pad' }), c = pad.getContext('2d'), out = el('div.lines'), text = el('code.b64');
    add(b.body, [el('div.pad-wrap', pad), el('div.btn-row', btn('Sample signature', sample, 'quiet')), out, el('details.plain', el('summary', 'See the Base64 text'), text)]);
    function start() { bits = new Uint8Array(W * H / 8); drawn = false; paint(); report(); }
    function dab(x, y) { for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var px = Math.round(x) + dx, py = Math.round(y) + dy; if (px >= 0 && py >= 0 && px < W && py < H && Math.abs(dx) + Math.abs(dy) < 2) bits[(py * W + px) >> 3] |= 128 >> (px & 7); } drawn = true; }
    function stroke(a, z) { var n = Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1])) + 1; for (var k = 0; k <= n; k++) dab(a[0] + (z[0] - a[0]) * k / n, a[1] + (z[1] - a[1]) * k / n); }
    function paint() { c.clearRect(0, 0, W * 4, H * 4); c.fillStyle = '#13235B'; for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (bits[(y * W + x) >> 3] & (128 >> (x & 7))) c.fillRect(x * 4, y * 4, 4, 4); }
    function sample() { start(); var last = null; for (var t = 0; t <= 1; t += 0.004) { var p = [12 + t * 104 + 7 * Math.sin(t * 34), 24 + 13 * Math.sin(t * 25) * (1 - t * 0.6)]; if (last) stroke(last, p); last = p; } stroke([14, 42], [112, 40]); paint(); report(); }
    function report() {
      var raw = Array.from(bits), s = Codec.base64(raw), n = raw.length;
      text.textContent = s;
      fill(out, el('div', el('span', 'The picture'), el('code', W + ' by ' + H + ' dots, 1 bit each = ' + n + ' bytes')), el('div', el('span', 'In MessagePack'), el('code', (n + 3) + ' bytes (it has a type for raw bytes)')), el('div', el('span', 'In JSON, Base64'), el('code', (s.length + 2) + ' bytes, ' + Math.round((s.length / n - 1) * 100) + '% more')));
      b.say(drawn ? '<b>Four letters for every three bytes.</b> And nothing in the JSON says this string is a picture. The reader has to be told.' : 'The pad is empty, but it still weighs the same: every dot is a bit, inked or not.');
    }
    var last = null;
    function at(e) { var r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
    pad.addEventListener('pointerdown', function (e) { pad.setPointerCapture(e.pointerId); last = at(e); dab(last[0], last[1]); paint(); });
    pad.addEventListener('pointermove', function (e) { if (!last) return; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (v) { var p = at(v); stroke(last, p); last = p; }); paint(); });
    ['pointerup', 'pointercancel'].forEach(function (t) { pad.addEventListener(t, function () { if (last) { last = null; report(); } }); });
    start();
  };

  Labs.csv = function (root) {
    var name = 'Tea, loose', extra = false;
    var b = UI.bench(root, { title: 'The comma machine', tryit: 'Put a comma, a quote mark or a line break in the contents. Then add a column in the middle.', reset: function () { name = 'Tea, loose'; extra = false; t.input.checked = false; i.value = name; run(); } });
    var i = el('textarea', { rows: 2, maxlength: 40, spellcheck: 'false', oninput: function () { name = i.value; run(); } }); i.value = name;
    var t = UI.toggle('Someone adds a "priority" column after id', false, function (v) { extra = v; run(); }), file = el('pre.kraft'), out = el('div.two.csv-out');
    add(b.body, [el('label.field', 'Contents', i), t, file, out]);
    function run() {
      var row = ['7731', name, '640'], raw = ['7731', name, '640'];
      if (extra) { row.splice(1, 0, 'express'); raw.splice(1, 0, 'express'); }
      var plain = raw.join(','), quoted = row.map(Codec.csvQuote).join(',');
      file.textContent = 'Written carelessly:\n' + plain + '\n\nWritten by RFC 4180:\n' + quoted;
      var bad = Codec.csvNaive(plain), good = Codec.csvProper(quoted), want = [['id', '7731'], ['contents', name], ['grams', '640']];
      function table(title, rows) { var r = rows[0], wrong = 0; var trs = want.map(function (w, k) { var v = r[k] === undefined ? '(nothing)' : r[k], ok = v === w[1]; if (!ok) wrong++; return el('tr' + (ok ? '' : '.bad'), el('th', w[0]), el('td', v), el('td', ok ? 'right' : 'wrong')); }); return [el('div', el('h5', title), el('table', trs), rows.length > 1 ? el('small', 'It also sees ' + (rows.length - 1) + ' extra row' + (rows.length > 2 ? 's' : '') + '.') : null), wrong]; }
      var x = table('Reader that splits on commas', bad), y = table('Proper CSV reader', good);
      fill(out, x[0], y[0]);
      if (extra) b.say('<b>Both readers are wrong now.</b> Quoting saves you from commas, but nothing in the file says that the columns moved. CSV has no schema to notice.', 'bad');
      else if (x[1]) b.say('Splitting on commas goes wrong at the first awkward value. A proper writer <b>and</b> a proper reader get it right.', 'good');
      else b.say('Plain values work either way, which is why the bug waits for a customer with a comma.');
    }
    run();
  };

  /* ---------- Bay 4 ---------- */
  Labs.inspector = function (root) {
    var closed, need, range, form, passed;
    var FORMS = { fine: ['A correct form', { grams: 640, fragile: true }], typo: ['Misspelt "fragle"', { grams: 640, fragle: true }], text: ['Grams as text', { grams: '640', fragile: true }], heavy: ['99,000 grams', { grams: 99000, fragile: true }], future: ['A field from next month', { grams: 640, fragile: true, customs: '0902' }] };
    var b = UI.bench(root, { title: 'The inspector\'s desk', tryit: 'Find a form that is wrong but passes. Then tighten the rulebook until it fails, and see what else fails with it.', reset: function () { start(); } });
    var forms = UI.pick('Hand in', Object.keys(FORMS).map(function (k) { return [k, FORMS[k][0]]; }), 'fine', function (v) { form = v; run(); });
    var t1 = UI.toggle('Closed: only listed fields allowed', false, function (v) { closed = v; run(); }), t2 = UI.toggle('"fragile" is required', false, function (v) { need = v; run(); }), t3 = UI.toggle('Grams from 1 to 30,000', false, function (v) { range = v; run(); });
    var sch = el('pre.form'), sub = el('pre.kraft'), res = el('div.result');
    add(b.body, [forms, el('div.rulebook', el('b', 'Rulebook'), t1, t2, t3), el('div.two', el('div', el('h5', 'The schema'), sch), el('div', el('h5', 'The form'), sub, res))]);
    function start() { closed = need = range = false; form = 'fine'; [t1, t2, t3].forEach(function (t) { t.input.checked = false; }); forms.set('fine'); run(); }
    function schema() { var s = { type: 'object', properties: { grams: range ? { type: 'integer', minimum: 1, maximum: 30000 } : { type: 'integer' }, fragile: { type: 'boolean' } }, required: need ? ['grams', 'fragile'] : ['grams'] }; s.additionalProperties = !closed; return s; }
    function run() {
      var s = schema(), e = Codec.validate(s, FORMS[form][1]);
      sch.textContent = JSON.stringify(s, null, 2).replace(/\[\n\s+("grams")(,\n\s+"fragile")?\n\s+\]/, function (m, a, c) { return '[' + a + (c ? ', "fragile"' : '') + ']'; });
      sub.textContent = JSON.stringify(FORMS[form][1], null, 2);
      fill(res, UI.verdict(e.length ? 'Refused' : 'Passed', e.length ? 'bad' : 'ok'), e.length ? el('ul', e.map(function (x) { return el('li', x); })) : null);
      if (form === 'typo' && !e.length) b.say('<b>There it is.</b> "fragle" isn\'t in the schema, and an open schema doesn\'t mind strangers. The parcel is treated as not fragile. Which rules would catch it?', 'bad');
      else if (form === 'typo') b.say(closed ? '<b>Caught</b>, because the form is closed. Now hand in the field from next month.' : '<b>Caught</b>, because "fragile" is required and missing. This keeps the form open, so newer fields still pass.', 'good');
      else if (form === 'future' && closed) b.say('<b>That was a perfectly good form.</b> It comes from a newer app, and your closed schema refuses it. Closed schemas give up forward compatibility.', 'bad');
      else if (form === 'future') b.say('An open schema lets the newer field through. Old checkers keep working when new writers appear.', 'good');
      else if (form === 'heavy' && !range) b.say('It is an integer, so it passes. Add the range rule: that kind of check is JSON Schema\'s strength, and Protobuf and Avro have nothing like it.');
      else if (e.length) b.say('Refused, and rightly.', 'good'); else b.say('A good form passes. Try the others.');
    }
    start();
  };
  Labs.shelfmap = function (root) {
    var key = '14', pat = true, shut = true;
    var b = UI.bench(root, { title: 'Shelf numbers as keys', tryit: 'Type a key: 14, 014, upstairs. Then drop either rule and see what gets in.', reset: function () { key = '14'; pat = shut = true; i.value = key; t1.input.checked = t2.input.checked = true; run(); } });
    var i = el('input', { type: 'text', maxlength: 14, autocomplete: 'off', oninput: function () { key = i.value; run(); } }); i.value = key;
    var t1 = UI.toggle('Keys of 1 to 3 digits hold a count', true, function (v) { pat = v; run(); }), t2 = UI.toggle('No other keys allowed', true, function (v) { shut = v; run(); }), sch = el('pre.form'), res = el('div.result');
    add(b.body, [el('div.two', el('div.stack', el('label.field', 'Shelf', i), t1, t2, res), sch)]);
    function run() {
      var s = { type: 'object' }; if (pat) s.patternProperties = { '^[1-9][0-9]{0,2}$': { type: 'integer', minimum: 0 } }; s.additionalProperties = !shut;
      var o = {}; o[key] = 2; var e = Codec.validate(s, o);
      sch.textContent = JSON.stringify(s, null, 2);
      fill(res, el('code.wirebytes', JSON.stringify(o)), UI.verdict(e.length ? 'Refused' : 'Passed', e.length ? 'bad' : 'ok'));
      if (!pat && shut) b.say('Now nothing fits: no keys are described, and no others are allowed.');
      else if (!shut) b.say(/^[1-9][0-9]{0,2}$/.test(key) ? 'Fine, but try "upstairs": with the form open, a key that misses the pattern is just an unknown extra.' : 'It gets in. The pattern only checks keys that <b>match</b> it. Everything else is an unknown extra, which an open form allows.');
      else b.say(e.length ? 'You need both rules: the pattern says what a good key looks like, the second line shuts out everything else.' : 'Notice the quotes. To JSON this key is a string that happens to look like a number.');
    }
    run();
  };

  /* ---------- Bay 6 ---------- */
  Labs.protoTape = function (root) {
    var b = UI.bench(root, { title: 'Your parcel in Protobuf', tryit: 'Tap the red type bytes and read the bits: four for the field number, three for the wire type. Then untick "fragile" and empty the contents.', reset: function () { Sample.fresh(); } });
    var frag = UI.toggle('Fragile', true, function (v) { Sample.rec.fragile = v; Sample.changed(); }), g = numField('Grams', 'grams', 2000000000), goods = goodsPicker(), n = el('h5'), holder = el('div.tape-box');
    add(b.body, [el('div.two', g, frag), goods, b.notice, n, holder]);
    var t = UI.tape(holder, { label: 'Protobuf bytes' });
    function sync() {
      g.sync(); goods.sync(); frag.input.checked = Sample.rec.fragile;
      var s = Codec.protobuf(Sample.rec); n.textContent = Codec.flat(s).length + ' bytes';
      if (s.length) t.show(s);
      b.say(!Sample.rec.fragile ? '<b>Field 4 is gone.</b> False is the default, so nothing is sent.' : Sample.rec.contents.length > 1 ? 'Field 5 appears once per item. That <b>is</b> the list.' : 'Each piece reads: which field, what kind of value, the value.');
    }
    Sample.on(sync); sync();
  };

  Labs.switchboard = function (root) {
    var bits, goals = [[5, 'Dial 5'], [130, 'Dial 130'], [640, 'Dial 640'], [20000, 'Dial 20,000']], goal, enc = -3, sign = 'int64';
    var b = UI.bench(root, { title: 'The varint switchboard', tryit: 'Flip switches by tapping, or sweep across them with a pen. Dial each number on the list. The red switch on the left means "another byte follows".', reset: start });
    var goalsBox = el('p.goals'), board = el('div.board'), sum = el('div.lines');
    add(b.body, [goalsBox, board, sum]);
    var lab = el('input', { type: 'text', inputmode: 'text', maxlength: 12, autocomplete: 'off', value: '-3', oninput: function () { var m = lab.value.match(/^-?\d+/); enc = m ? Number(m[0]) : 0; encode(); } });
    var kind = UI.pick('Declared as', [['int64', 'int64'], ['sint64', 'sint64 (zigzag)']], sign, function (v) { sign = v; encode(); }), made = el('div.made');
    add(b.body, [el('div.encode', el('h5', 'Now the other way: from number to bytes'), el('div.two', el('label.field', 'Number', lab), kind), made)]);
    function start() { bits = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]]; goal = 0; build(); show(); enc = -3; sign = 'int64'; lab.value = '-3'; kind.set(sign); encode(); }
    var sw = [];
    function build() {
      board.textContent = ''; sw = [];
      bits.forEach(function (row, r) {
        var line = el('div.board-row', el('span.board-n', 'Byte ' + (r + 1)));
        sw.push(row.map(function (v, k) { var s = el('button.sw' + (k ? '' : '.flag'), { type: 'button', 'data-r': r, 'data-k': k }); line.appendChild(s); return s; }));
        board.appendChild(line);
      });
    }
    var paintTo = null, touched = {};
    function flip(s) { var r = +s.dataset.r, k = +s.dataset.k; if (paintTo === null) paintTo = bits[r][k] ? 0 : 1; if (touched[r + '-' + k] || bits[r][k] === paintTo) return; touched[r + '-' + k] = 1; bits[r][k] = paintTo; show(); }
    board.addEventListener('pointerdown', function (e) { var s = e.target.closest('.sw'); if (!s || s.disabled) return; e.preventDefault(); s.focus({ preventScroll: true }); touched = {}; paintTo = null; board.setPointerCapture(e.pointerId); flip(s); });
    board.addEventListener('pointermove', function (e) { if (paintTo === null) return; var s = document.elementFromPoint(e.clientX, e.clientY); s = s && s.closest && s.closest('.sw'); if (s && board.contains(s) && !s.disabled) flip(s); });
    ['pointerup', 'pointercancel'].forEach(function (t) { board.addEventListener(t, function () { paintTo = null; }); });
    board.addEventListener('keydown', function (e) { var s = e.target.closest('.sw'); if (s && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); touched = {}; paintTo = null; flip(s); paintTo = null; } });
    function show() {
      var used = 1; if (bits[0][0]) used = 2; if (bits[0][0] && bits[1][0]) used = 3;
      sw.forEach(function (row, r) { row.forEach(function (s, k) {
        var v = bits[r][k], w = Math.pow(2, 7 * r + 6 - (k - 1)); s.disabled = r >= used || (r === 2 && k === 0); s.textContent = v; s.classList.toggle('one', !!v);
        s.setAttribute('aria-pressed', String(!!v)); s.setAttribute('aria-label', 'Byte ' + (r + 1) + ', ' + (k ? 'worth ' + UI.num(w) : 'more bytes follow')); }); });
      var total = 0, parts = [];
      for (var r = 0; r < used; r++) { var g = bits[r].slice(1).join(''), n = parseInt(g, 2); total += n * Math.pow(128, r); parts.push(n + (r ? ' × ' + UI.num(Math.pow(128, r)) : '')); }
      var open = used === 3 ? bits[2][0] : 0, bytes = bits.slice(0, used).map(function (x) { return parseInt(x.join(''), 2); });
      fill(sum, el('div', el('span', 'Bytes'), el('code', bytes.map(Codec.hex).join(' '))), el('div', el('span', 'Adds up as'), el('code', parts.join(' + ') + ' = ' + UI.num(total))));
      while (goal < goals.length && total === goals[goal][0] && !open) { goal++; if (goal < goals.length) b.say('<b>Connected: ' + UI.num(total) + '.</b> Next: ' + goals[goal][1] + '.', 'good'); else b.say('<b>All four connected.</b> You can now read a varint by hand: strip each top bit, then put the seven-bit groups together, last group first.', 'good'); }
      fill(goalsBox, goals.map(function (g, i) { return el('span' + (i < goal ? '.done' : i === goal ? '.now' : ''), g[1]); }));
      if (goal < goals.length && total !== (goals[goal - 1] || [])[0]) b.say(goal === 1 && used === 1 ? 'One byte stops at 127. Switch on the red flag to open the second byte. Its lowest switch is worth 128.' : goals[goal][1] + '. You have ' + UI.num(total) + '.');
    }
    function encode() {
      var v = sign === 'sint64' ? Codec.zigzag(enc) : enc, out = Codec.varint(v);
      fill(made, el('p', out.map(function (x) { return el('code.bytechip', UI.bitsOf(x)); })), el('p', el('b', out.length + (out.length === 1 ? ' byte. ' : ' bytes. ')), sign === 'sint64' ? 'Zigzag turned ' + UI.num(enc) + ' into ' + UI.num(Number(v)) + ' first.' : enc < 0 ? 'A negative int64 fills all ten bytes. Try sint64.' : 'Up to 127 fits in one byte, up to 16,383 in two.'));
    }
    start();
  };
})();
