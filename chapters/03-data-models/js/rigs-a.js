/* Working insets for sheets 1 to 4. */
(function () {
  'use strict';
  var CR = window.CR, ui = CR.ui, rigs = CR.rigs, T = CR.data.tables;
  var $ = ui.$, $$ = ui.$$;

  /* ---------- Sheet 1: layers of representation ---------- */
  rigs.layers = function (host) {
    ui.rig(host, { title: 'One arrival, four layers down', todo: 'Change the arrival time, then step down through the layers.', notice: 'Each layer only talks about the one below it. The app never mentions bytes, and the disk has never heard of ferries.' }, function (b) {
      var s = { lv: 0, mm: 580 };
      var L = [['0', 'Your app'], ['1', 'Data model'], ['2', 'Bytes'], ['3', 'Hardware']];
      b.innerHTML = ui.range('mm', 'Fulmar reaches Dunnage at', 360, 1200, s.mm, 5) + ui.seg('Layer', 'lv', L, 0) + '<div class="layer" aria-live="polite"></div>';
      function time() { return ('0' + Math.floor(s.mm / 60)).slice(-2) + ':' + ('0' + s.mm % 60).slice(-2); }
      function render() {
        var t = time(), row = '{"ferry_id":2,"port_id":3,"at":"' + t + '"}', o = $(b, '.layer'), hex = [], bits = '';
        for (var i = 0; i < row.length; i++) hex.push(('0' + row.charCodeAt(i).toString(16)).slice(-2));
        var tail = t.slice(-2); for (var j = 0; j < 2; j++) bits += ('0000000' + tail.charCodeAt(j).toString(2)).slice(-8);
        ui.out(b, 'mm', t);
        if (s.lv === 0) o.innerHTML = ui.code("fulmar.arrive(dunnage, '" + t + "');\nboard.refresh();") + '<p>You think in ferries and harbours: objects, functions and API calls that exist only in your code. Real systems often have several layers here, APIs built on other APIs.</p>';
        if (s.lv === 1) o.innerHTML = '<div class="two">' + ui.table([{ ferry_id: 2, port_id: 3, at: t }], null, { caption: 'arrivals, as a table row' }) + ui.code('{\n  ferry: "Fulmar",\n  port: "Dunnage",\n  at: "' + t + '"\n}') + '</div><p>To store it, you restate it in a general-purpose model: rows, documents, or vertices and edges. This is the layer this whole site is about.</p>';
        if (s.lv === 2) o.innerHTML = '<pre class="code hex" tabindex="0">' + hex.map(function (h, i) { return '<span' + (i >= row.length - 7 && i < row.length - 2 ? ' class="hot"' : '') + '>' + h + '</span>'; }).join(' ') + '</pre><p>The people who built the database chose how that record becomes ' + row.length + ' bytes. They might sit in memory, be written to a disk, or go down a wire. The marked bytes are your time. Chapter 4 lives here.</p>';
        if (s.lv === 3) {
          var x = 0, d = 'M0 ' + (bits[0] === '1' ? 12 : 52); bits.split('').forEach(function (c) { var y = c === '1' ? 12 : 52; d += 'V' + y + 'H' + (x += 20); });
          o.innerHTML = '<svg class="wave" viewBox="0 0 320 64" role="img" aria-label="High and low signal for the bits ' + bits + '"><path d="' + d + '"/></svg><p class="bits">' + bits.slice(0, 8) + ' ' + bits.slice(8) + '</p><p>The two characters "' + tail + '" as high and low signals. Hardware engineers turn bits into voltage, magnetism or light so that nobody above has to.</p>';
        }
      }
      ui.bind(b, s, render); render();
    });
  };

  /* ---------- Sheet 1: say what, or say how ---------- */
  rigs.race = function (host) {
    ui.rig(host, { cls: 'wide', title: 'Say what you want, or spell out how', todo: 'Run it plain. Then change the database underneath, one switch at a time.', notice: 'Neither program is edited when you flip a switch. Only one of them gets the benefit, and one of them goes wrong.' }, function (b) {
      var s = { n: 2, index: false, cores: false, split: false }, N = [1000, 10000, 100000, 1000000];
      b.innerHTML = '<div class="ctl">' + ui.range('n', 'Cargo records', 0, 3, s.n) + '<div class="ticks">' + ui.check('index', 'Add an index on harbour') + ui.check('cores', 'Give the database 4 CPU cores') + ui.check('split', 'Split the table across 2 machines') + '</div></div>' +
        '<div class="two"><div><h4>Imperative: every step is yours</h4>' + ui.code('const found = [];\nfor (const row of disk1.cargo) {\n  if (row.harbour === \'Stack Light\')\n    found.push(row);\n}\nreturn found;') + '<div data-l></div></div><div><h4>Declarative: only the result is yours</h4>' + ui.code("SELECT *\nFROM cargo\nWHERE harbour = 'Stack Light';") + '<div data-r></div></div></div>';
      var data = null, dataN = 0;
      function render() {
        var n = N[s.n], i; ui.out(b, 'n', ui.num(n));
        if (dataN !== n) { data = new Uint8Array(n); var x = 7; for (i = 0; i < n; i++) { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; data[i] = (x >> 8) % 200 === 0 ? 1 : 0; } dataN = n; }
        /* the hand-written loop really runs over what it can see */
        var end = s.split ? n / 2 : n, lf = 0, lr = 0; for (i = 0; i < end; i++) { lr++; if (data[i]) lf++; }
        var all = 0; for (i = 0; i < n; i++) if (data[i]) all++;
        var workers = (s.split ? 2 : 1) * (s.cores ? 4 : 1), read, plan;
        if (s.index) { read = all; plan = 'Look up Stack Light in the index' + (s.split ? ' on both machines' : '') + ', fetch only those rows'; } else { read = n; plan = 'Read the whole table' + (workers > 1 ? ', divided between ' + workers + ' workers' : ''); }
        var each = Math.ceil(read / (s.index ? (s.split ? 2 : 1) : workers)), mx = n;
        $(b, '[data-l]').innerHTML = '<p class="plan">Plan: whatever you wrote.</p>' + ui.bars([{ label: 'Rows read one after another', value: lr, text: ui.num(lr) }], mx) + ui.verdict(lf === all, lf === all ? 'Found ' + ui.num(lf) + ' of ' + ui.num(all) + '.' : 'Found only ' + ui.num(lf) + ' of ' + ui.num(all) + '. The loop reads disk 1, and half the rows moved. Somebody has to rewrite it.');
        $(b, '[data-r]').innerHTML = '<p class="plan">Plan: ' + plan + '.</p>' + ui.bars([{ label: 'Rows read by the busiest worker', value: each, text: ui.num(each) }], mx) + ui.verdict(true, 'Found ' + ui.num(all) + ' of ' + ui.num(all) + '. Query changed: 0 lines.');
      }
      ui.bind(b, s, render); render();
    });
  };

  /* ---------- Sheet 2: rivals ---------- */
  rigs.tides = function (host) {
    var E = [
      { n: 'Hierarchical and network', a: 1968, p: 1975, z: 1987, h: 0.8, t: 'Records linked in trees (hierarchical) or by hand-followed links (network). Fast if you knew the path, painful when the question changed, because every program had to walk the links itself.' },
      { n: 'Relational and SQL', a: 1970, p: 1986, z: null, h: 0.95, t: 'Edgar Codd proposed it in 1970 as theory, and plenty of people doubted it could ever run fast. By the mid-1980s it was the normal choice for regular, structured data, and business analytics still runs on it.' },
      { n: 'Object databases', a: 1986, p: 1991, z: 1998, h: 0.5, t: 'Store your program objects directly and skip the translation. A burst of excitement in the late 1980s and early 1990s, then it faded. Not the same thing as object storage such as S3, which holds files.' },
      { n: 'XML databases', a: 2000, p: 2004, z: 2011, h: 0.36, t: 'Early 2000s. Documents before JSON, with strong query languages. They stayed a niche.' },
      { n: 'NoSQL', a: 2009, p: 2013, z: 2021, h: 0.75, t: 'Never one technology. A 2010s label for a loose bundle of wishes: new data models, looser schemas, easier scaling, open source licences. The word faded because the ideas became ordinary. The document model is what stuck.' },
      { n: 'NewSQL', a: 2011, p: 2016, z: 2022, h: 0.42, t: 'A reply to NoSQL: keep tables, SQL and transactions, and scale out as well. The name faded too, for the same reason.' }
    ];
    ui.rig(host, { title: 'Fifty years of rivals', todo: 'Pick a challenger to see what it promised and what happened.', notice: 'SQL did not win by staying still. It took in XML, then JSON, and now graph queries.' }, function (b) {
      var cur = 1;
      b.innerHTML = '<div class="tide"></div><div class="chips" role="group" aria-label="Database eras">' + E.map(function (e, i) { return '<button type="button" class="chip" data-i="' + i + '">' + e.n + '</button>'; }).join('') + '</div><p class="tide-t" role="status"></p>';
      var box = $(b, '.tide');
      function draw() {
        var w = box.clientWidth, h = w < 520 ? 150 : 190, X = function (y) { return 10 + (y - 1966) / 62 * (w - 20); }, svg = '';
        for (var y = 1970; y <= 2020; y += 10) svg += '<line class="t-ax" x1="' + X(y) + '" x2="' + X(y) + '" y1="8" y2="' + (h - 24) + '"/><text x="' + X(y) + '" y="' + (h - 6) + '" text-anchor="middle">' + y + '</text>';
        E.concat([E[cur]]).forEach(function (e, i) {
          if (i === cur) return;
          var base = h - 24, top = base - e.h * (h - 44), d = 'M' + X(e.a) + ' ' + base + 'C' + X((e.a + e.p) / 2) + ' ' + base + ' ' + X((e.a + e.p) / 2) + ' ' + top + ' ' + X(e.p) + ' ' + top;
          d += e.z ? 'C' + X((e.p + e.z) / 2) + ' ' + top + ' ' + X((e.p + e.z) / 2) + ' ' + base + ' ' + X(e.z) + ' ' + base : 'L' + X(2028) + ' ' + (top + 6) + 'V' + base;
          svg += '<path class="t-c' + (i === E.length ? ' on' : '') + '" d="' + d + 'Z"/>';
        });
        box.innerHTML = '<svg width="' + w + '" height="' + h + '" aria-hidden="true">' + svg + '</svg><p class="small">Attention over time, sketched by hand. The shapes are not measurements.</p>';
      }
      function render() { draw(); $$(b, '[data-i]').forEach(function (x, i) { x.setAttribute('aria-pressed', String(i === cur)); }); $(b, '.tide-t').textContent = E[cur].t; }
      ui.on(b, 'click', '[data-i]', function (x) { cur = +x.getAttribute('data-i'); render(); });
      ui.sized(box, draw); render();
    });
  };

  /* ---------- Sheet 2: N+1 ---------- */
  rigs.nplus = function (host) {
    ui.rig(host, { cls: 'wide', title: 'The page that asks one question too many', todo: 'Load the voyage list with the default setting, then raise the number of voyages and the network delay.', notice: 'The slow version is not doing hard work. It is waiting for the network again and again.' }, function (b) {
      var s = { n: 40, ms: 2, mode: 'lazy', cache: false };
      var CODE = {
        lazy: 'const voyages = await Voyage.all();\nfor (const v of voyages) {\n  // looks innocent, sends a query\n  print(v.id, (await v.master).name);\n}',
        join: "const voyages = await Voyage.all({\n  // ask for the masters up front\n  joinRelated: 'master'\n});\nfor (const v of voyages)\n  print(v.id, v.master.name);",
        batch: "const voyages = await Voyage.all();\n// collect the IDs, then ask once\nawait loadAll(voyages, 'master');\nfor (const v of voyages)\n  print(v.id, v.master.name);"
      };
      b.innerHTML = '<div class="ctl">' + ui.range('n', 'Voyages on the page', 1, 200, s.n) + ui.range('ms', 'Round trip to the database', 1, 30, s.ms) + '</div>' + ui.seg('How the ORM fetches each master', 'mode', [['lazy', 'One by one'], ['join', 'With a join'], ['batch', 'In one batch']], s.mode) + ui.check('cache', 'ORM remembers people it has already loaded in this request (8 masters in all)') +
        '<div class="two"><div data-code></div><div><h4>What reached the database</h4><ol class="qlog"></ol></div></div><div data-bars aria-live="polite"></div>';
      function count(m) { return m === 'join' ? 1 : m === 'batch' ? 2 : 1 + (s.cache ? Math.min(8, s.n) : s.n); }
      function ms(m) { var q = count(m); return q * (s.ms + 0.15) + s.n * 0.01; }
      function render() {
        ui.out(b, 'n', ui.num(s.n)); ui.out(b, 'ms', s.ms + ' ms');
        $(b, '[data-code]').innerHTML = '<h4>What you wrote</h4>' + ui.code(CODE[s.mode]);
        var q = [], c = count(s.mode);
        if (s.mode === 'lazy') { q.push('SELECT * FROM voyages LIMIT ' + s.n); for (var i = 0; i < Math.min(5, c - 1); i++) q.push('SELECT * FROM crew WHERE id = ' + (i * 3 % 8 + 1)); }
        if (s.mode === 'join') q.push('SELECT v.*, c.name FROM voyages v JOIN crew c ON c.id = v.master_id LIMIT ' + s.n);
        if (s.mode === 'batch') q.push('SELECT * FROM voyages LIMIT ' + s.n, 'SELECT * FROM crew WHERE id IN (1, 2, 4, 8, ...)');
        $(b, '.qlog').innerHTML = q.map(function (x) { return '<li><code>' + ui.esc(x) + '</code></li>'; }).join('') + (c > q.length ? '<li class="more">and ' + (c - q.length) + ' more just like that</li>' : '');
        $(b, '[data-bars]').innerHTML = ui.bars(['lazy', 'join', 'batch'].map(function (m) { return { label: { lazy: 'One by one', join: 'With a join', batch: 'In one batch' }[m], value: ms(m), text: ui.plural(count(m), 'query', 'queries') + ', about ' + ui.num(Math.max(1, ms(m))) + ' ms', cls: m === s.mode ? 'on' : '' }; }));
      }
      ui.bind(b, s, render); render();
    });
  };

  /* ---------- Sheet 3: shredding a document ---------- */
  rigs.shred = function (host) {
    ui.rig(host, { cls: 'wide broad', title: 'Voyage 101, whole and shredded', todo: 'Switch between the three shapes. Tap any part of the voyage to follow it from one shape to the next.', notice: 'Nothing is lost in any shape. What changes is how many places you must visit to put the page back together.' }, function (b) {
      var s = { as: 'doc' }, hot = 'm0', d = CR.data.collections.voyages[0];
      b.innerHTML = ui.seg('Show voyage 101 as', 'as', [['doc', 'One document'], ['tree', 'A tree'], ['tab', 'Tables']], 'doc') + '<div class="shred"></div><p class="cost" role="status"></p>';
      function part(k, t, cls) { return '<button type="button" class="part ' + (cls || '') + (hot === k ? ' hot' : '') + '" data-k="' + k + '" aria-pressed="' + (hot === k) + '">' + t + '</button>'; }
      function render() {
        var o = $(b, '.shred'), h = '';
        if (s.as === 'doc') {
          h = '<div class="docv"><span>{</span>' + part('v', '_id: 101, ferry: "Kittiwake", sailed: "2026-03-02",<br>from: "Skerrin", to: "Lantern Quay", passengers: 41,') + '<span>crew: [</span>' + d.crew.map(function (c, i) { return part('c' + i, '{ name: "' + c.name + '", role: "' + c.role + '" },', 'in'); }).join('') + '<span>],<br>manifest: [</span>' + d.manifest.map(function (m, i) { return part('m' + i, '{ goods: "' + m.goods + '", crates: ' + m.crates + ' },', 'in'); }).join('') + '<span>]<br>}</span></div>';
        } else if (s.as === 'tree') {
          h = '<div class="treev">' + part('v', 'Voyage 101<br><small>Kittiwake, 2 March</small>') + '<ul><li><span class="lab">crew</span><ul>' + d.crew.map(function (c, i) { return '<li>' + part('c' + i, c.name + '<br><small>' + c.role + '</small>') + '</li>'; }).join('') + '</ul></li><li><span class="lab">manifest</span><ul>' + d.manifest.map(function (m, i) { return '<li>' + part('m' + i, m.goods + '<br><small>' + m.crates + ' crates</small>') + '</li>'; }).join('') + '</ul></li></ul></div>';
        } else {
          var row = function (k, cells) { return part(k, cells.map(function (c) { return '<span>' + c + '</span>'; }).join(''), 'trow'); };
          var tb = function (cap, cols, rows) { return '<div class="tabv"><h4>' + cap + '</h4><p class="cols">' + cols.map(function (c) { return '<span>' + c + '</span>'; }).join('') + '</p>' + rows + '</div>'; };
          h = '<div class="tabs3">' + tb('voyages', ['id', 'ferry', 'sailed'], row('v', ['101', 'Kittiwake', '2 March'])) + tb('voyage_crew', ['voyage_id', 'name', 'role'], d.crew.map(function (c, i) { return row('c' + i, ['101', c.name, c.role]); }).join('')) + tb('manifest', ['voyage_id', 'goods', 'crates'], d.manifest.map(function (m, i) { return row('m' + i, ['101', m.goods, m.crates]); }).join('')) + '</div>';
        }
        o.innerHTML = h;
        $(b, '.cost').innerHTML = s.as === 'tab' ? 'To draw the page: <b>3 lookups</b> (one per table, matching <code>voyage_id = 101</code>) or one three-way join, then your code folds the rows back into an object.' : s.as === 'doc' ? 'To draw the page: <b>1 lookup</b>. Everything for voyage 101 sits together, already shaped like the object your code wants.' : 'One voyage, a few crew, a few cargo lines. <b>One-to-many</b> relationships always branch like this, and a document is that tree written down.';
      }
      ui.on(b, 'click', '[data-k]', function (x) { hot = x.getAttribute('data-k'); render(); var n = $(b, '[data-k="' + hot + '"]'); if (n) n.focus({ preventScroll: true }); });
      ui.bind(b, s, render); render();
    });
  };

  /* ---------- Sheet 3: locality ---------- */
  rigs.locality = function (host) {
    ui.rig(host, { cls: 'wide', title: 'Does keeping it together pay?', todo: 'Start with a small voyage and the whole page. Then ask for one number only, and stretch the manifest to thousands of lines.', notice: 'Watch the third bar when one crate count changes. The document has to be written out again in full.' }, function (b) {
      var s = { n: 1, need: 'all' }, N = [3, 12, 60, 300, 3000, 300000];
      b.innerHTML = '<div class="ctl">' + ui.range('n', 'Cargo lines on this voyage', 0, 5, 1) + ui.seg('The screen needs', 'need', [['all', 'The whole voyage'], ['one', 'Just the passenger count']], 'all') + '</div><div class="three" data-o></div><div data-v aria-live="polite"></div>';
      function kb(x) { return x < 1024 ? Math.round(x) + ' B' : x < 1048576 ? (x / 1024).toFixed(x < 10240 ? 1 : 0) + ' KB' : (x / 1048576).toFixed(1) + ' MB'; }
      function render() {
        var n = N[s.n], head = 220, line = 72, doc = head + n * line, all = s.need === 'all'; ui.out(b, 'n', ui.num(n));
        var o = [
          { t: 'One document', look: 1, read: doc, write: doc },
          { t: 'Separate tables', look: all ? 3 : 1, read: all ? doc * 1.15 : 160, write: line },
          { t: 'Tables, child rows stored beside parent', look: 1, read: all ? doc * 1.15 : 160, write: line }
        ], mr = doc * 1.15;
        $(b, '[data-o]').innerHTML = o.map(function (x) { return '<div><h4>' + x.t + '</h4>' + ui.bars([{ label: 'Places to look', value: x.look / 3, text: String(x.look) }, { label: 'Read', value: x.read / mr, text: kb(x.read) }, { label: 'Written when one crate count changes', value: x.write / mr, text: kb(x.write) }], 1) + '</div>'; }).join('');
        var v = doc > 16777216 ? [false, 'At ' + kb(doc) + ' MongoDB would refuse this document: its limit is 16 MB. A list with no natural end needs its own table or collection.'] : !all && n > 60 ? [false, 'The database usually has to load the whole document to give you one field. You read ' + kb(doc) + ' to show a single number.'] : n >= 3000 ? [false, 'Slow to load and slow to rewrite, and the list has no natural end. Give the lines their own table or collection.'] : all ? [true, 'Good fit. One small, bounded thing, loaded as a unit.'] : [true, 'Slightly wasteful, but at ' + kb(doc) + ' nobody will notice.'];
        $(b, '[data-v]').innerHTML = ui.verdict(v[0], v[1]);
      }
      ui.bind(b, s, render); render();
    });
  };

  /* ---------- Sheet 4: the harbour changes its name ---------- */
  rigs.rename = function (host) {
    ui.rig(host, { cls: 'wide', title: 'Dunnage wants a new name', todo: 'Rename the harbour with names copied into every record. Let the program crash halfway. Then store IDs and try again.', notice: 'An ID never needs to change because it means nothing to people. Everything that means something will change one day.' }, function (b) {
      var s = { how: 'copy', crash: 4, tx: false }, recs, port, done, NEW = 'Port Dunnage', TOT = 9;
      b.innerHTML = '<div class="ctl">' + ui.seg('Each voyage record stores', 'how', [['copy', 'The harbour name'], ['id', 'The harbour ID']], 'copy') + ui.range('crash', 'Program crashes after', 0, TOT, 4) + '</div><div class="row"><button type="button" class="btn" data-go>Rename to Port Dunnage</button>' + ui.check('tx', 'Wrap it in a transaction') + '</div><div class="recs"></div><div class="two"><div data-q></div><div data-c aria-live="polite"></div></div>';
      function reset() { recs = []; for (var i = 0; i < TOT; i++) recs.push('Dunnage'); port = 'Dunnage'; done = false; }
      function render() {
        ui.out(b, 'crash', s.crash >= TOT ? 'never' : ui.plural(s.crash, 'write'));
        $(b, '.recs').innerHTML = (s.how === 'id' ? '<div class="rec port"><small>harbours</small><b>3 = ' + port + '</b></div>' : '') + recs.map(function (r, i) { var n = s.how === 'id' ? 'harbour_id: 3' : r; return '<div class="rec' + (s.how === 'copy' && r === NEW ? ' new' : '') + '"><small>voyage ' + (201 + i) + '</small><b>' + n + '</b></div>'; }).join('');
        var old = recs.filter(function (r) { return r !== NEW; }).length, nw = TOT - old;
        $(b, '[data-q]').innerHTML = '<h4>Voyages to this harbour, by name shown</h4>' + ui.bars(s.how === 'id' ? [{ label: port, value: TOT, text: String(TOT) }] : [{ label: 'Dunnage', value: old, text: String(old) }, { label: NEW, value: nw, text: String(nw) }], TOT);
        $(b, '[data-c]').innerHTML = done || '<p>' + (s.how === 'id' ? 'Reading a voyage now needs a second lookup (a <b>join</b>) to turn 3 into a name.' : 'Reading a voyage needs no second lookup: the name is right there.') + '</p>';
      }
      $(b, '[data-go]').addEventListener('click', function () {
        reset();
        if (s.how === 'id') { if (s.crash === 0) done = ui.verdict(true, 'It crashed before the only write. Nothing changed, and nothing disagrees. Run it again.'); else { port = NEW; done = ui.verdict(true, '<b>1 write.</b> Every voyage shows the new name at once, because the name lives in one place.'); } }
        else {
          var k = Math.min(TOT, s.crash), i; for (i = 0; i < k; i++) recs[i] = NEW;
          if (k === TOT) done = ui.verdict(true, '<b>' + TOT + ' writes.</b> It worked, and it would have been 9 million writes with 9 million voyages.');
          else if (s.tx) { for (i = 0; i < TOT; i++) recs[i] = 'Dunnage'; done = ui.verdict(true, 'Crashed after ' + k + ' of ' + TOT + ' writes. The transaction was undone, so the records agree again. Not every database can do this across many documents.'); }
          else done = k === 0 ? ui.verdict(true, 'Crashed before the first write. You got lucky.') : ui.verdict(false, 'Crashed after ' + k + ' of ' + TOT + ' writes. Now the same harbour has two names, and any report by name is wrong.');
        }
        render();
      });
      ui.bind(b, s, function () { reset(); render(); });
      reset(); render();
    });
  };

  /* ---------- Sheet 4: arrivals board ---------- */
  rigs.board = function (host) {
    var F = [
      { k: 'name', n: 'Ferry name', of: 'ferry', ch: 1 / 31536000, say: 'about once a year' },
      { k: 'master', n: 'Name of the master', of: 'person', ch: 1 / 604800, say: 'about once a week' },
      { k: 'eta', n: 'Expected arrival', of: 'voyage', ch: 1 / 15, say: 'every 15 seconds' },
      { k: 'seats', n: 'Seats left', of: 'voyage', ch: 2, say: 'twice a second' }
    ];
    ui.rig(host, { cls: 'wide', title: 'What belongs in a saved arrivals list?', todo: 'Every passenger has a saved list of upcoming voyages. For each field, copy it into the lists or look it up when a list is opened. Get the total as low as you can, then move the sliders.', notice: 'The best answer is usually a mixture, and it moves when the traffic changes.' }, function (b) {
      var s = { read: 1, fan: 2, name: 'copy', master: 'copy', eta: 'copy', seats: 'copy' }, R = [10, 200, 5000], L = [5, 50, 2000, 100000], VOY = 40, PER = 10;
      b.innerHTML = '<div class="ctl">' + ui.range('read', 'Lists opened per second', 0, 2, 1) + ui.range('fan', 'Lists each voyage appears in', 0, 3, 2) + '</div><div class="fields">' + F.map(function (f) { return '<div class="field"><p><b>' + f.n + '</b><br><small>changes ' + f.say + '</small></p>' + ui.seg('<span class="vh">' + f.n + '</span>', f.k, [['copy', 'Copy in'], ['look', 'Look up']], 'copy') + '</div>'; }).join('') + '</div><div data-o aria-live="polite"></div>';
      function cost(c) {
        var w = 0, ent = {}; F.forEach(function (f) { if (c[f.k] === 'copy') w += f.ch * VOY * L[s.fan]; else ent[f.of] = 1; });
        /* one lookup per entry, per kind of thing; two fields of the same voyage share a lookup */
        var look = Object.keys(ent).length * R[s.read] * PER; return { w: w, l: look, t: w + look };
      }
      function render() {
        ui.out(b, 'read', ui.num(R[s.read])); ui.out(b, 'fan', ui.num(L[s.fan]));
        var c = cost(s), best = null, bt = null;
        for (var m = 0; m < 16; m++) { var x = {}; F.forEach(function (f, i) { x[f.k] = m >> i & 1 ? 'look' : 'copy'; }); var t = cost(x); if (best === null || t.t < best - 1e-9) { best = t.t; bt = x; } }
        var hot = F.filter(function (f) { return s[f.k] === 'copy' && bt[f.k] === 'look'; }), cold = F.filter(function (f) { return s[f.k] === 'look' && bt[f.k] === 'copy'; }), msg, ok = c.t <= best * 1.02 + 0.5;
        if (ok) msg = 'That is the cheapest mixture for this traffic. Copy what rarely changes, look up what never sits still.';
        else if (hot.length) { hot.sort(function (p, q) { return q.ch - p.ch; }); msg = hot[0].n + ' changes ' + hot[0].say + '. Copying it means rewriting ' + ui.num(L[s.fan]) + ' lists every time, for each voyage.'; }
        else msg = cold[0].n + ' changes ' + cold[0].say + ' and each voyage sits in ' + ui.num(L[s.fan]) + ' lists. Here the copy costs less than ' + ui.num(R[s.read] * PER) + ' lookups a second.';
        var fmt = function (v) { return v === 0 ? 'none' : (v < 1 ? 'under 1' : ui.num(v)) + ' per second'; };
        $(b, '[data-o]').innerHTML = ui.bars([{ label: 'Writes to keep copies fresh', value: Math.log10(1 + c.w), text: fmt(c.w) }, { label: 'Lookups when lists are opened', value: Math.log10(1 + c.l), text: fmt(c.l) }], 8) + '<p class="small">Bars grow by powers of ten.</p>' + ui.verdict(ok, msg);
      }
      ui.bind(b, s, render); render();
    });
  };
})();
