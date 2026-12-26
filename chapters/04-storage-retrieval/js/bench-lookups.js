/* Core Log benches: sparse, reads, order, plug */
(function () {
  'use strict';
  var CL = window.CL, E = CL.E, h = CL.h, num = CL.num, SIX = CL.six;

  /* ---------- sparse index over a sorted file ---------- */
  CL.bench('sparse', 'One signpost per block', 'look up jasper-3. Then drag the block size from 2 to 40 and watch two numbers pull against each other: signposts in memory and bytes read per lookup.', function (host, put) {
    var STONES = ['agate', 'amber', 'barite', 'beryl', 'calcite', 'chalk', 'flint', 'galena', 'garnet', 'gypsum', 'jasper', 'jet', 'marble', 'mica', 'onyx', 'opal', 'pyrite', 'quartz', 'talc', 'zircon'], r = E.rng(77), rows = [], SIZES = [2, 4, 6, 8, 12, 20, 40], per = 8, zip = false, look = null, want = 'jasper-3';
    STONES.forEach(function (s) { for (var i = 1; i <= 6; i++) rows.push({ k: s + '-' + i, v: 'bin ' + (10 + Math.floor(r() * 40)) + ', ' + (1 + Math.floor(r() * 60)) + ' kg, from ' + E.PITS[Math.floor(r() * 4)] }); });
    var F = new E.SortedFile(rows, per), say = CL.say('120 entries, sorted by key. A dark bar marks the first entry of each block. Only those keys are kept in memory.'), nums = CL.nums([['mem', 'signposts in memory'], ['by', 'bytes read last time'], ['sc', 'entries scanned'], ['sz', 'file on disk']]);
    var sel = h('select', { 'aria-label': 'Key to look up', on: { change: function () { want = sel.value; find(); } } }, ['jasper-3', 'agate-1', 'mica-6', 'zircon-5', 'lapis-2'].map(function (k) { return h('option', { value: k }, k === 'lapis-2' ? 'lapis-2 (not stored)' : k); }));
    function paint(b, s) { nums.put({ mem: num(F.blocks.length) + ' of 120', by: num(b || 0), sc: num(s || 0), sz: num(F.size(zip)) + ' B' }); pic.paint(); }
    function find() {
      var g = F.find(want, zip); look = { looked: g.looked, blocks: g.block < 0 ? [] : [g.block], hits: g.hit < 0 ? [] : [g.hit] };
      var b = F.blocks[g.block], nx = F.blocks[g.block + 1]; paint(g.bytes, g.scanned);
      say.put('Compared with ' + g.looked.length + ' signposts in memory. ' + want + ' sorts after <b>' + b.first + '</b>' + (nx ? ' and before <b>' + nx.first + '</b>' : '') + ', so it can only be in that one block. ' + (g.hit < 0 ? 'The scan passed the place where it should be, so it <b>isn\'t in this file</b>.' : 'One read, ' + g.scanned + ' entr' + (g.scanned === 1 ? 'y' : 'ies') + ' scanned, found.'));
    }
    function range() { var g = F.range('mica-', 'mica-9', zip); look = { looked: [], blocks: g.blocks, hits: g.hits }; paint(g.bytes, g.hits.length); say.put('Every mica entry sits next to the others, so <b>' + g.blocks.length + ' neighbouring block' + (g.blocks.length > 1 ? 's' : '') + '</b> held all ' + g.hits.length + '. The hash map in the last layer would have needed one jump per key.'); }
    function rebuild(msg) { F = new E.SortedFile(rows, per); look = null; paint(); if (msg) say.put(msg); }
    var pic = CL.draw('', function (el, w) {
      var cols = w < 560 ? 12 : w < 900 ? 20 : 24, c = w / cols, rh = w < 560 ? 27 : 30, s = '';
      rows.forEach(function (e, i) {
        var b = Math.floor(i / per), x = (i % cols) * c, y = Math.floor(i / cols) * rh, first = i % per === 0, read = look && look.blocks.indexOf(b) >= 0, hit = look && look.hits.indexOf(i) >= 0, sign = first && look && look.looked.indexOf(b) >= 0;
        s += '<rect x="' + (x + 1).toFixed(1) + '" y="' + (y + 1) + '" width="' + (c - 2).toFixed(1) + '" height="' + (rh - 3) + '" fill="' + (hit ? '#b93422' : read ? '#f2c230' : b % 2 ? '#bfd3d6' : '#d6e4e3') + '"/>' + (first ? '<rect x="' + (x + 1).toFixed(1) + '" y="' + (y + 1) + '" width="5" height="' + (rh - 3) + '" fill="#1c2a33"/>' : '') + (sign ? '<rect x="' + (x + 2.5).toFixed(1) + '" y="' + (y + 2.5) + '" width="' + (c - 5).toFixed(1) + '" height="' + (rh - 6) + '" fill="none" stroke="#b93422" stroke-width="3"/>' : '') + '<text x="' + (x + c / 2 + (first ? 2 : 0)).toFixed(1) + '" y="' + (y + rh * .64) + '" text-anchor="middle" font-size="' + (w < 560 ? 12 : 13) + '" fill="' + (hit ? '#fff' : '#1c2a33') + '">' + e.k.slice(0, 2) + e.k.slice(-1) + '</text>';
      });
      el.innerHTML = '<svg width="' + w + '" height="' + Math.ceil(rows.length / cols) * rh + '">' + s + '</svg>';
    }, 'The sorted file as 120 small cells, grouped into blocks');
    put([h('div', { class: 'b-grid mix' }, [h('div', { class: 'ctl' }, [h('label', { class: 'f o1' }, [h('span', null, 'Key'), sel]), h('div', { class: 'btns o1' }, [CL.btn('Look it up', find, 'go'), CL.btn('Every mica', range)]), (function () { var s = CL.slider('Entries per block', 0, 6, 1, 3, function (v) { return String(SIZES[v]); }, function (v) { per = SIZES[v]; rebuild(per <= 2 ? 'Tiny blocks: very little to scan, but half of all keys sit in memory.' : per >= 40 ? 'Huge blocks: three signposts are enough, but every lookup drags in a third of the file.' : num(120 / per) + ' blocks of ' + per + '. Look something up.'); }); s.classList.add('o4'); return s; })(), (function () { var t = CL.toggle('Compress each block', false, function (v) { zip = v; look = null; paint(); say.put(v ? 'Repeated text inside a block is stored once. The file went from ' + num(F.size(false)) + ' to <b>' + num(F.size(true)) + ' bytes</b>. Reading a block now also costs a little processor time to unpack it. Try smaller blocks: they have less to repeat, so they shrink less.' : 'Blocks are stored as plain text again.'); }); t.classList.add('o4'); return t; })()]), (say.classList.add('o3'), pic.classList.add('o2'), h('div', { class: 'stage' }, [pic, nums, say]))]), h('p', { class: 'note' }, 'Real blocks hold a few kilobytes each, so one signpost usually covers dozens or hundreds of keys. "ja3" stands for jasper-3. Red outlines are the signposts it compared.')]);
    paint();
  });

  /* ---------- one question, both engines ---------- */
  CL.bench('reads', 'The same question to both', 'ask for a fresh key, an old key and a missing key, and compare the two trails. Then switch the Bloom filters off and ask for the missing key again.', function (host, put) {
    var T, L, old, last = 'old', say = CL.say(), a = h('ul', { class: 'cmp' }), b = h('ul', { class: 'cmp' }), nums = CL.nums([['t', 'B-tree reads'], ['l', 'LSM-tree reads']]), bloom = true;
    function build() {
      T = new E.BTree(8); L = new E.LSM({ mem: 40, block: 8, wal: false, bloom: bloom }); var r = E.rng(15), i, seen = [];
      for (i = 0; i < 395; i++) { var k = 2 * Math.floor(r() * 700); T.set(k, i); L.set(k, i); seen.push(k); if (L.segs.length === 7) L.compact(3, 4); }
      old = seen.filter(function (k) { return !L.mem.some(function (e) { return e.k === k; }) && L.segs.slice(0, -1).every(function (s) { return !s.entries.some(function (e) { return e.k === k; }); }); })[3];
    }
    var Q = { fresh: function () { return L.mem[4].k; }, old: function () { return old; }, miss: function () { return 701; } };
    function li(t, n, on) { return '<li class="' + (on ? 'on' : '') + '"><span>' + t + '</span><b>' + n + '</b></li>'; }
    function ask(q) {
      last = q; var i, out = '';
      if (q === 'range') {
        var g = T.range(300, 420), l = L.range(300, 420); a.innerHTML = li('Climb to the first leaf', g.path.length, true) + li('Step along ' + (g.leaves.length - 1) + ' more neighbouring leaves', g.leaves.length - 1, true);
        b.innerHTML = li('Memtable, in memory', 0) + li('Every file\'s share of the range, from ' + l.files + ' files', l.blocks, true); nums.put({ t: g.path.length + g.leaves.length - 1, l: l.blocks });
        say.put('Both found the same ' + g.rows.length + ' keys. The B-tree walked along its leaves. The LSM-tree had to open <b>all ' + l.files + ' files</b> and merge what they held, and the Bloom filters were no use: they can only answer about one exact key.' + (Math.abs(g.path.length + g.leaves.length - 1 - l.blocks) < 3 ? ' The totals come out close because LSM blocks are packed full, while B-tree pages keep free room for new keys.' : '')); return;
      }
      var k = Q[q](), t = T.get(k), m = L.get(k); a.innerHTML = t.path.map(function (p, j) { return li(j === 0 ? 'Root page' : j === t.path.length - 1 ? 'Leaf page' + (t.hit ? ', found' : ', not there') : 'Inner page', 1, true); }).join('');
      out = li('Memtable, in memory' + (m.inMem ? ', found' : ''), 0, m.inMem); m.trace.forEach(function (x, j) { out += li('File ' + (j + 1) + (j === 0 ? ', newest' : '') + (x.bloom === 'no' ? ': filter says no, skipped' : x.hit ? ': found' : x.read ? ': one block, not there' : ': starts after this key'), x.read, x.read > 0); }); b.innerHTML = out; nums.put({ t: t.path.length, l: m.blocks });
      say.put(q === 'fresh' ? 'Key ' + k + ' was written a moment ago. The LSM-tree still has it <b>in memory</b>; the B-tree climbs as usual.' : q === 'old' ? 'Key ' + k + ' was written long ago, so it lies in the oldest file. ' + (bloom ? 'The filters let the LSM-tree skip nearly everything above it.' : 'Without filters, <b>every newer file is opened first</b>.') : 'Key ' + k + ' was never stored. The B-tree needs one leaf to be sure. ' + (bloom ? (m.blocks ? 'The filters answer for nearly every file.' : 'The filters said no for every file, so the LSM-tree read nothing at all.') : 'Without filters the LSM-tree <b>opens every file</b> to be sure.'));
    }
    function many() {
      var r = E.rng(3), tn = [], ln = [], i; for (i = 0; i < 1000; i++) { var k = Math.floor(r() * 1400); tn.push(T.get(k).path.length); ln.push(L.get(k).blocks); }
      function sum(x) { return x.reduce(function (p, c) { return p + c; }, 0) / x.length; } var mt = Math.max.apply(null, tn), ml = Math.max.apply(null, ln);
      a.innerHTML = li('Average', num(sum(tn), 1), true) + li('Worst of 1,000', mt, true); b.innerHTML = li('Average', num(sum(ln), 1), true) + li('Worst of 1,000', ml, true); nums.put({ t: num(sum(tn), 1), l: num(sum(ln), 1) });
      say.put('A thousand random lookups, half of them for keys that don\'t exist. The B-tree needs <b>' + mt + ' reads every single time</b>. The LSM-tree varies from 0 to ' + ml + '. ' + (bloom ? 'With filters its average is low, but it is never quite as predictable.' : 'Without filters, both its average and its worst case suffer.'));
    }
    build();
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [h('div', { class: 'btns' }, [CL.btn('A fresh key', function () { ask('fresh'); }), CL.btn('An old key', function () { ask('old'); }, 'go'), CL.btn('A missing key', function () { ask('miss'); }), CL.btn('Keys 300 to 420', function () { ask('range'); }), CL.btn('1,000 random keys', many, 'quiet')]), CL.toggle('Bloom filters', true, function (v) { bloom = v; L.opt.bloom = v; ask(last); })]), h('div', { class: 'stage' }, [h('div', { class: 'two' }, [h('div', { class: 'ctl', style: 'gap:8px' }, [h('h4', null, 'B-tree'), a]), h('div', { class: 'ctl', style: 'gap:8px' }, [h('h4', null, 'LSM-tree'), b])]), nums, say])]), h('p', { class: 'note' }, 'Both hold the same few hundred keys. A read here means one page or block fetched from disk with nothing cached. In practice a B-tree\'s upper pages sit in memory, so most lookups cost one real disk read.')]);
    ask('old');
  });

  /* ---------- which column goes first ---------- */
  CL.bench('order', 'Which column goes first?', 'ask for one day with the index on (pit, day). The matches are scattered. Swap the order and ask again. Then find the question that both orders answer well.', function (host, put) {
    var rows = [], cols = ['pit', 'day'], q = { day: [5, 5] }, say = CL.say(), nums = CL.nums([['r', 'entries read'], ['h', 'entries that match'], ['s', 'separate stretches']]);
    for (var d = 1; d <= 12; d++) for (var p = 0; p < 4; p++) rows.push({ pit: p, day: d }); var rnd = E.rng(6); rows.sort(function () { return rnd() - .5; });
    var ASK = [['pit', 'Pit Corrie, any day', { pit: [2, 2] }], ['day', 'Day 5, any pit', { day: [5, 5] }], ['both', 'Corrie on day 5', { pit: [2, 2], day: [5, 5] }], ['mix', 'Corrie, days 3 to 6', { pit: [2, 2], day: [3, 6] }], ['span', 'Days 3 to 6, any pit', { day: [3, 6] }]];
    function paint() { pic.paint(); }
    var pic = CL.draw('', function (el, w) {
      var g = E.prefixScan(rows, cols, q), n = w < 560 ? 8 : w < 900 ? 12 : 16, c = w / n, rh = 40, s = '';
      g.rows.forEach(function (r, i) {
        var x = (i % n) * c, y = Math.floor(i / n) * rh, on = g.hit[i], rd = g.read[i];
        s += '<rect x="' + (x + 1).toFixed(1) + '" y="' + (y + 1) + '" width="' + (c - 2).toFixed(1) + '" height="' + (rh - 4) + '" fill="' + (on ? '#b93422' : rd ? '#f2c230' : '#d5e4f3') + '"/><rect x="' + (x + 1).toFixed(1) + '" y="' + (y + rh - 9) + '" width="' + (c - 2).toFixed(1) + '" height="6" fill="' + SIX[r.pit] + '"/><text x="' + (x + c / 2).toFixed(1) + '" y="' + (y + 21) + '" text-anchor="middle" font-size="14" fill="' + (on ? '#fff' : '#10284a') + '">' + (cols[0] === 'pit' ? E.PITS[r.pit][0] + ' ' + r.day : r.day + ' ' + E.PITS[r.pit][0]) + '</text>';
      });
      el.innerHTML = '<svg width="' + w + '" height="' + Math.ceil(g.rows.length / n) * rh + '">' + s + '</svg>';
      nums.put({ r: g.reads + ' of 48', h: g.hits, s: g.stretches });
      say.put(!g.used.length ? 'The first column of this index isn\'t in the question, so there is nowhere to start. <b>The whole index is read</b>, and the ' + g.hits + ' matches lie in ' + g.stretches + ' separate places.' : g.reads === g.hits ? 'The matches sit <b>side by side</b>. It jumps to the first, reads ' + g.hits + ' and stops.' : 'It can only narrow by ' + g.used.join(' and ') + ', because after a range the next column is no longer in order. It reads ' + g.reads + ' entries and <b>throws away ' + (g.reads - g.hits) + '</b>.');
    }, 'The 48 entries of the index in their stored order');
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [CL.pick('Index on', [['pit', '(pit, day)'], ['day', '(day, pit)']], 'pit', function (v) { cols = v === 'pit' ? ['pit', 'day'] : ['day', 'pit']; paint(); }), CL.pick('Question', ASK.map(function (x) { return [x[0], x[1]]; }), 'day', function (v) { q = ASK.filter(function (x) { return x[0] === v; })[0][2]; paint(); })]), h('div', { class: 'stage' }, [pic, nums, say])]), h('p', { class: 'note' }, 'Four pits (Aldur, Brenna, Corrie, Dunn) and twelve days. The letter is the pit and the number is the day, in the order the index stores them. Red entries match, yellow ones were read for nothing.')]);
  });

  /* ---------- a database in memory, and a power cut ---------- */
  CL.bench('plug', 'Pull the plug', 'choose how the database protects itself, then slide the power cut along the three minutes. Look at the writes lost and at how long it takes to be back.', function (host, put) {
    var mode = 'none', at = 100.4, say = CL.say(), nums = CL.nums([['l', 'writes lost'], ['b', 'time until it is back'], ['w', 'extra wait per write']]);
    var M = [['none', 'Nothing, it is a cache'], ['snap', 'Snapshot every minute'], ['sec', 'Snapshot, plus a log synced each second'], ['each', 'Snapshot, plus a log synced on every write'], ['copy', 'A second machine that follows along']];
    var pic = CL.draw('', function (el, w) {
      var g = E.pullPlug(mode, at), H = 118, top = 34, bh = 44, X = function (t) { return w * t / 180; }, s = '', cutx = X(at), sx = X(g.safe);
      s += '<rect x="0" y="' + top + '" width="' + w + '" height="' + bh + '" fill="#c6e4e2"/><rect x="0" y="' + top + '" width="' + sx + '" height="' + bh + '" fill="#17776a"/>';
      if (g.lost) s += '<rect x="' + Math.min(sx, cutx - 4) + '" y="' + top + '" width="' + Math.max(4, cutx - sx) + '" height="' + bh + '" fill="#b93422"/>';
      if (mode !== 'none' && mode !== 'copy') for (var t = g.every; t <= at; t += g.every) s += '<path d="M' + X(t) + ' ' + (top - 5) + 'V' + (top + bh + 5) + '" stroke="#04282a" stroke-width="3"/><text x="' + (X(t) - 5) + '" y="' + (top + 28) + '" font-size="14" text-anchor="end" fill="#fff">snapshot</text>';
      s += '<path d="M' + cutx + ' ' + (top - 12) + 'V' + (top + bh + 10) + '" stroke="#04282a" stroke-width="4"/><text x="' + Math.max(48, Math.min(w - 48, cutx)) + '" y="15" font-size="15" text-anchor="middle" fill="#04282a">power cut</text>';
      [0, 1, 2, 3].forEach(function (m) { s += '<text x="' + X(m * 60) + '" y="' + (top + bh + 26) + '" font-size="14" text-anchor="' + (m === 0 ? 'start' : m === 3 ? 'end' : 'middle') + '" fill="#1d4f50">' + m + ' min</text>'; });
      el.innerHTML = '<svg width="' + w + '" height="' + H + '">' + s + '</svg>';
    }, 'Three minutes of writes: green ones survive the power cut, red ones are lost');
    function go() {
      var g = E.pullPlug(mode, at); pic.paint(); nums.put({ l: num(g.lost), b: mode === 'none' ? 'empty at once' : num(g.back) + ' s', w: g.wait ? num(g.wait, 1) + ' ms' : 'none' });
      say.put({ none: 'All ' + num(g.total) + ' writes are gone. For a cache that is fine: the real data lives elsewhere, and the cache fills up again.',
        snap: g.snap ? 'It loads the last snapshot, taken ' + num(at - g.snap) + ' seconds before the cut. Everything after it is <b>gone</b>.' : 'There was no snapshot yet, so <b>everything is gone</b>. The first minute is always at risk.',
        sec: 'It loads the snapshot, then replays the log. Only the <b>last fraction of a second</b> is missing. This is roughly what Redis does with its append-only file.',
        each: '<b>Nothing is lost.</b> The price is that every write waits for the disk. Reads still never touch it, which is why this still counts as an in-memory database.',
        copy: 'The other machine takes over with everything except the last couple of milliseconds. <b>But if both lose power together, all of it is gone</b>, so put them in different places.' }[mode]);
    }
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [CL.pick('Protection', M, mode, function (v) { mode = v; go(); })]), h('div', { class: 'stage' }, [CL.slider('Power dies after', .4, 180, .2, at, function (v) { return Math.floor(v / 60) + ' min ' + num(v % 60, 1) + ' s'; }, function (v) { at = v; go(); }), pic, nums, say])]), h('p', { class: 'note' }, 'A made-up database: 10 GB in memory, 20,000 writes a second, a disk that loads 1 GB a second, and half a millisecond for each fsync.')]);
    go();
  });
})();
