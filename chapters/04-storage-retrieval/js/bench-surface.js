/* Core Log benches: scan, tree, tall, crash, log */
(function () {
  'use strict';
  var CL = window.CL, E = CL.E, h = CL.h, num = CL.num;

  /* ---------- full scan against index ---------- */
  CL.bench('scan', 'Find the zircon', 'guess how many rows it will read, then look zircon up. Add an index and look again. Then add a new item and watch what the index costs.', function (host, put) {
    var n = 1000, ix = { name: false, bin: false }, W = 0, sweep = 0, mode = '', busy = 0;
    var say = CL.say('Nothing read yet. The stock file is ' + num(n) + ' lines long.'), nums = CL.nums([['rows', 'rows read'], ['ix', 'steps in an index'], ['wr', 'structures written'], ['disk', 'extra disk for indexes']]);
    function disk() { return (ix.name + ix.bin) * n * 24; }
    function clear() { sweep = 0; mode = ''; nums.put({ rows: '0', ix: '0', wr: '0', disk: CL.size(disk()) }); pic.paint(); }
    function bsearch(target) { var a = new Int32Array(n), i, lo = 0, hi = n, s = 0; for (i = 0; i < n; i++) a[i] = i; while (lo < hi) { var m = (lo + hi) >> 1; s++; if (a[m] < target) lo = m + 1; else hi = m; } return s; }
    function find(col) {
      var label = col === 'name' ? 'zircon' : 'bin 40', me = ++busy;
      if (ix[col]) {
        var st = bsearch(Math.floor(n * .83)); mode = 'ix-' + col; sweep = 1; pic.paint();
        nums.put({ rows: '1', ix: num(st), wr: '0', disk: CL.size(disk()) });
        say.put('The ' + col + ' index is sorted, so each step halves what is left. <b>' + st + ' steps</b> led straight to the one row, instead of reading ' + num(n) + '.');
      } else {
        var rows = new Uint8Array(n), read = 0; for (var i = 0; i < n; i++) { read++; if (rows[i]) break; }
        mode = 'scan'; nums.put({ rows: num(read), ix: '0', wr: '0', disk: CL.size(disk()) });
        CL.ease(900, function (k) { if (me === busy) { sweep = k; pic.paint(); } });
        say.put('No index on ' + col + ', so it read <b>all ' + num(n) + ' rows</b> to find ' + label + '. It can\'t stop early, because nothing promises there is only one match.');
      }
    }
    function add() { busy++; mode = 'add'; sweep = 1; var c = 1 + ix.name + ix.bin; nums.put({ rows: '0', ix: '0', wr: String(c), disk: CL.size(disk()) }); pic.paint(); say.put(c === 1 ? 'One append to the end of the file. Nothing is cheaper than that.' : 'The new row went to the end of the file, and <b>' + (c - 1) + ' more</b> sorted structure' + (c > 2 ? 's' : '') + ' had to make room for it in the middle.'); }
    var pic = CL.draw('', function (el, w) {
      var cw = w < 500 ? 9 : 13, cols = Math.floor(w / cw), rows = w < 500 ? 12 : 9, tot = cols * rows, y0 = 26, H = y0 + rows * cw + (ix.name + ix.bin) * 46 + 6, dark = '#10303a', s = '<svg width="' + w + '" height="' + H + '">';
      s += '<text x="0" y="16" font-size="15" fill="#41616a">Stock file. Each square is ' + (n > tot ? 'about ' + num(n / tot) + ' rows' : n < tot ? 'part of a row' : 'a row') + '.</text>';
      var target = Math.floor(tot * .62), done = Math.floor(tot * (mode === 'scan' ? sweep : 0));
      for (var i = 0; i < tot; i++) { var on = i < done, t = (mode === 'scan' && sweep === 1 || mode.indexOf('ix') === 0) && i === target, nw = mode === 'add' && i === tot - 1; s += '<rect x="' + (i % cols) * cw + '" y="' + (y0 + Math.floor(i / cols) * cw) + '" width="' + (cw - 2) + '" height="' + (cw - 2) + '" fill="' + (t || nw ? '#b93422' : on ? '#e0ab17' : '#b4d3d2') + '"/>'; }
      var y = y0 + rows * cw + 24;
      ['name', 'bin'].forEach(function (c, ci) {
        if (!ix[c]) return;
        s += '<text x="0" y="' + y + '" font-size="15" fill="' + dark + '">Index on ' + c + ', sorted</text>';
        for (var j = 0; j < 60; j++) s += '<rect x="' + (j * w / 60) + '" y="' + (y + 6) + '" width="' + (w / 60 - 1) + '" height="13" fill="' + ['#8ec3bd', '#6fada9'][j % 2] + '"/>';
        if (mode === 'ix-' + c) { var lo = 0, hi = 1; for (var q = 0; q < 6; q++) { var m = (lo + hi) / 2; s += '<rect x="' + (m * w - 2) + '" y="' + (y + 2 - 0) + '" width="' + (q === 5 ? 6 : 4) + '" height="21" fill="' + (q === 5 ? '#b93422' : '#10303a') + '"/>'; if (m < .83) lo = m; else hi = m; } }
        if (mode === 'add') s += '<rect x="' + (w * (.31 + ci * .3)) + '" y="' + (y + 2) + '" width="6" height="21" fill="#b93422"/>';
        y += 46;
      });
      el.innerHTML = s + '</svg>';
    }, 'The stock file as a field of squares, with any index drawn beneath it');
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [
      CL.slider('Rows in the file', 2, 6, .5, 3, function (v) { return num(Math.round(Math.pow(10, v))); }, function (v) { n = Math.round(Math.pow(10, v)); busy++; clear(); say.put('Now ' + num(n) + ' rows. Look something up.'); }),
      h('div', { class: 'btns' }, [CL.btn('Find zircon', function () { find('name'); }, 'go'), CL.btn('What is in bin 40?', function () { find('bin'); }), CL.btn('Add an item', add)]),
      CL.toggle('Index on name', false, function (v) { ix.name = v; clear(); }), CL.toggle('Index on bin', false, function (v) { ix.bin = v; clear(); })]),
      h('div', { class: 'stage' }, [pic, nums, say])])]);
    clear();
  });

  /* ---------- working B-tree ---------- */
  CL.bench('tree', 'Grow a B-tree', 'each page here holds four keys at most. Add 57 and see which pages change. Then keep adding until the root itself splits.', function (host, put) {
    var t = new E.BTree(4), r = E.rng(21), hi = { path: [], wrote: [], lit: null }, MAX = 40, rising = 900;
    [12, 25, 31, 40, 52, 66, 78, 83, 95, 18].forEach(function (k) { t.set(k, 1); });
    var inp = h('input', { type: 'number', min: 1, max: 999, value: 57, id: 'tree-key', inputmode: 'numeric' }), nums = CL.nums([['rd', 'pages read'], ['wr', 'pages written'], ['lv', 'levels'], ['fill', 'leaf space used']]);
    var say = CL.say('Every box is one page. Brown pages hold signposts, green ones hold the keys. The root is at the bottom.');
    function show(rd, wr) { nums.put({ rd: rd, wr: wr, lv: t.levels().length, fill: num(t.fill() * 100) + '%' }); pic.paint(); }
    function key() { var v = Math.round(+inp.value); return v >= 1 && v <= 999 ? v : null; }
    function full() { if (t.count < MAX) return false; say.put('This plot is full at ' + MAX + ' keys. Press Reset to plant a new tree.'); return true; }
    function add() {
      var k = key(); if (k === null) { say.put('Type a whole number from 1 to 999 first.'); return; } if (full()) return;
      var ev = t.set(k, 1); hi = { path: ev.path, wrote: ev.writes, lit: function (x) { return x === k; } };
      if (ev.updated) say.put(k + ' was already there, so its page was simply written again in the same place. One page.');
      else if (!ev.splits.length) say.put(k + ' belongs on page ' + ev.path[ev.path.length - 1] + ', which had room. <b>One page</b> rewritten in place.');
      else say.put('Page ' + ev.splits[0].from + ' was full. Half its keys moved to new page ' + ev.splits[0].to + ', and page ' + ev.splits[0].parent + ' gained the signpost ' + ev.splits[0].sep + '. ' + (ev.newRoot ? '<b>The root split too, so page ' + ev.newRoot + ' is the new root and the tree is one level taller.</b>' : '<b>' + ev.writes.length + ' pages</b> written for one key.'));
      show(ev.path.length, ev.writes.length); inp.value = 1 + Math.floor(r() * 998);
    }
    function look() { var k = key(); if (k === null) return; var g = t.get(k); hi = { path: g.path, wrote: [], lit: function (x) { return x === k; } }; say.put((g.hit ? 'Found ' + k : k + ' is not here. It would have to be on page ' + g.path[g.path.length - 1] + ', so there is no need to look anywhere else') + '. Climbed ' + g.path.map(function (p) { return 'p' + p; }).join(', then ') + '.'); show(g.path.length, 0); }
    function range() { var k = key(); if (k === null) return; var b = Math.min(999, k + 200), g = t.range(k, b); hi = { path: g.path.concat(g.leaves), wrote: [], lit: function (x) { return x >= k && x <= b; } }; say.put('Keys from ' + k + ' to ' + b + ': found ' + g.rows.length + '. It climbed once, then stepped sideways along ' + g.leaves.length + ' neighbouring ' + (g.leaves.length > 1 ? 'leaves' : 'leaf') + '.'); show(g.path.length + g.leaves.length - 1, 0); }
    function burst(kind) {
      if (full()) return; var w = {}, i, k, tot = 0;
      for (i = 0; i < 6 && t.count < MAX; i++) { k = kind === 'up' ? Math.min(999, rising += 3) : 1 + Math.floor(r() * 890); var ev = t.set(k, 1); tot += ev.writes.length; ev.writes.forEach(function (x) { w[x] = 1; }); }
      var ids = Object.keys(w).map(Number); hi = { path: [], wrote: ids, lit: null };
      say.put('Six ' + (kind === 'up' ? 'rising' : 'random') + ' keys touched <b>' + ids.length + ' different pages</b>. ' + (kind === 'up' ? 'They all landed at the right-hand edge.' : 'They landed all over the crown, so more pages have to go back to disk.')); show('0', tot);
    }
    var pic = CL.draw('scroll o1', function (el, w) {
      var big = w > 640, lv = t.levels(), n = lv[lv.length - 1].length, W = Math.max(w, n * (big ? 66 : 56) + 20), H = (big ? 116 : 96) + 70 + lv.length * (big ? 66 : 62);
      el.innerHTML = '<svg width="' + W + '" height="' + (H + 16) + '" style="max-width:none">' + '<rect y="' + (H - 4) + '" width="' + W + '" height="20" fill="#8a6a1c"/>' + CL.treeSvg(t, { x: 6, y: 18, w: W - 12, h: H - 26 }, { ids: true, idInk: '#5e5020', path: hi.path, wrote: hi.wrote, lit: hi.lit, leafW: big ? 70 : 52, anim: 1, cell: big ? 24 : 20, font: big ? 17 : 15 }) + '</svg>';
    }, 'The B-tree, root at the bottom and leaf pages at the top');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
    say.classList.add('o3'); put([h('div', { class: 'b-grid mix' }, [h('div', { class: 'ctl' }, [h('label', { class: 'f o2' }, [h('span', null, 'Key, 1 to 999'), inp]), h('div', { class: 'btns o2' }, [CL.btn('Add key', add, 'go'), CL.btn('Look up', look), CL.btn('Range from here', range)]), h('div', { class: 'btns o2' }, [CL.btn('Add 6 random', function () { burst('r'); }, 'quiet'), CL.btn('Add 6 rising', function () { burst('up'); }, 'quiet')])]), h('div', { class: 'stage' }, [pic, nums, say])])]);
    show(0, 0);
  });

  /* ---------- how tall is a real tree ---------- */
  CL.bench('tall', 'How tall is a real one?', 'go from a thousand rows to a trillion. Then switch the key from a number to a UUID stored as text, and watch the branching factor.', function (host, put) {
    var o = { rows: 9, page: 8192, key: 8 };
    var list = h('ol', { class: 'meters' }), nums = CL.nums([['fan', 'children per page'], ['lv', 'levels'], ['ram', 'memory for all inner pages'], ['size', 'whole index']]), say = CL.say();
    function go() {
      var rows = Math.pow(10, o.rows), s = E.treeShape(rows, o.page, o.key, 8), lv = [Math.ceil(rows / s.perLeaf)]; while (lv[0] > 1) lv.unshift(Math.ceil(lv[0] / s.fan));
      list.innerHTML = lv.map(function (p, i) { return '<li class="meter"><span><b>' + (i === 0 ? 'Root' : i === lv.length - 1 ? 'Leaves' : 'Level ' + (i + 1)) + '</b></span><span style="display:block;height:26px;background:' + (i === lv.length - 1 ? '#17624b' : '#7c4f21') + ';width:' + Math.max(1.5, 100 * Math.log(p + 1) / Math.log(lv[lv.length - 1] + 1)) + '%"></span><small style="color:var(--csoft)">' + CL.short(p) + ' page' + (p > 1 ? 's' : '') + '</small></li>'; }).reverse().join('');
      nums.put({ fan: num(s.fan), lv: s.levels, ram: CL.size(s.innerBytes), size: CL.size(s.totalPages * o.page) });
      say.put(CL.short(rows) + ' rows, and any key is <b>' + s.levels + ' page reads</b> away. The inner pages need only ' + CL.size(s.innerBytes) + ', so they usually sit in memory and just the leaf comes from disk.');
    }
    put([h('div', { class: 'b-grid flip' }, [h('div', { class: 'ctl' }, [CL.slider('Rows', 3, 12, 1, 9, function (v) { return CL.short(Math.pow(10, v)); }, function (v) { o.rows = v; go(); }), CL.pick('Page size', [['4096', '4 KiB'], ['8192', '8 KiB'], ['16384', '16 KiB']], '8192', function (v) { o.page = +v; go(); }), CL.pick('Key', [['8', 'number, 8 bytes'], ['16', 'UUID, 16'], ['36', 'UUID as text, 36']], '8', function (v) { o.key = +v; go(); })]), h('div', { class: 'stage' }, [list, nums, say])]), h('p', { class: 'note' }, 'Assumes pages about 70% full, and leaves that hold a key plus an 8-byte location. The bars are on a log scale.')]);
    go();
  });

  /* ---------- crash during a split ---------- */
  CL.bench('crash', 'Cut the power', 'key 57 arrives and page 3 must split. Drag the slider to choose the moment the power dies. Find a moment that ruins the tree, then switch on the log and try the same moment.', function (host, put) {
    var mode = 'bare', fs = true, at = 2, plan, steps = h('ol', { class: 'crash-steps' }), say = CL.say();
    var sl = CL.slider('Power dies', 0, 6, 1, at, function (v) { return !plan ? '' : v % 2 ? 'during step ' + ((v + 1) / 2) : v === 0 ? 'before step 1' : 'after step ' + v / 2; }, function (v) { at = v; go(); });
    var tog = CL.toggle('fsync the log', true, function (v) { fs = v; setup(); });
    function setup() { plan = E.splitPlan(mode, fs); sl.input.max = plan.steps.length * 2; if (at > plan.steps.length * 2) at = plan.steps.length * 2; sl.set(at); tog.hidden = mode !== 'wal'; go(); }
    function go() {
      var k = Math.floor(at / 2), torn = at % 2 === 1, r = E.crashAt(mode, fs, k, torn); go.r = r;
      steps.innerHTML = plan.steps.map(function (s, i) { return '<li class="' + (i < k ? 'did' : i === k && torn ? 'half' : '') + '"><span>' + (i + 1) + '</span>' + s.say.charAt(0).toUpperCase() + s.say.slice(1) + '<em>' + (i < k ? 'done' : i === k && torn ? 'cut off' : 'never ran') + '</em></li>'; }).join('');
      var m = '';
      if (r.after.torn.length) m = '<b>Broken.</b> Page ' + r.after.torn[0] + ' is torn: part new, part old. Keys ' + r.after.lost.join(', ') + ' can\'t be trusted.';
      else if (r.after.orphans.length) m = '<b>Broken.</b> Page ' + r.after.orphans[0] + ' is an orphan. Keys ' + r.after.lost.join(', ') + ' are on disk, but no parent leads to them.';
      else if (r.after.lost.length) m = '<b>Broken.</b> Page 3 was cut down to its left half and the right half was never written. Keys ' + r.after.lost.join(', ') + ' are gone.';
      else if (r.acked && !r.hasNew) m = '<b>A broken promise.</b> The client was told "saved", but the log was still in memory. Key 57 is gone without a trace.';
      else if (r.replayed) m = '<b>Safe.</b> The log was on disk, so restarting replayed it and wrote all three pages again. Key 57 is there.';
      else if (mode === 'cow' && !r.hasNew) m = '<b>Safe.</b> The root pointer still leads to the old tree, which nobody touched.' + (r.after.spare.length ? ' The half-built pages (' + r.after.spare.join(', ') + ') are simply reused later.' : '') + ' Key 57 was never confirmed, so the client will try again.';
      else if (!r.hasNew) m = '<b>Safe.</b> ' + (r.tornLog ? 'The log record was cut off. Its checksum doesn\'t match, so it is ignored. ' : 'Nothing had changed yet. ') + 'Key 57 was never confirmed, so the client will try again.';
      else m = '<b>Safe.</b> ' + (mode === 'cow' ? 'The pointer had switched, so the new tree is live. ' : 'All pages had reached the disk. ') + 'Key 57 is there.';
      say.put(m); say.classList.toggle('good', r.ok); pic.paint();
    }
    function diskSvg(d, title, ok, x, y, w, spare) {
      var ids = Object.keys(d.pages).map(Number), lead = {}, s = '<text x="' + x + '" y="' + (y + 15) + '" font-size="16" fill="#f1f8ee">' + title + '</text>'; (function walk(id) { if (lead[id] || !d.pages[id]) return; lead[id] = 1; if (d.pages[id].kids && !d.pages[id].torn) d.pages[id].kids.forEach(walk); })(d.root);
      var roots = ids.filter(function (i) { return d.pages[i].kids || i === 1; }), lvs = ids.filter(function (i) { return roots.indexOf(i) < 0; }), pos = {}, cw = w / Math.max(3, lvs.length), pw = Math.min(96, cw - 10);
      lvs.forEach(function (id, i) { pos[id] = [x + (w - cw * lvs.length) / 2 + cw * (i + .5), y + 50]; }); roots.forEach(function (id, i) { pos[id] = [x + w * (i + .5) / roots.length, y + 168]; });
      roots.forEach(function (id) { var p = d.pages[id]; if (!p.kids || p.torn) return; p.kids.forEach(function (k) { if (pos[k]) s += '<path d="M' + pos[id][0] + ' ' + pos[id][1] + 'L' + pos[k][0] + ' ' + (pos[k][1] + 62) + '" stroke="' + (lead[id] ? '#cfa267' : '#54796b') + '" stroke-width="' + (lead[id] ? 6 : 3) + '"/>'; }); });
      ids.forEach(function (id) {
        var p = d.pages[id], q = pos[id], root = roots.indexOf(id) >= 0, hh = root ? 34 : 62, good = lead[id], fill = p.torn ? '#d2452f' : good ? (root ? '#9a6530' : '#1a7d5c') : 'none', lx = q[0] - pw / 2;
        s += '<path d="' + (p.torn ? 'M' + lx + ' ' + q[1] + 'h' + pw + 'v' + hh * .5 + 'l-' + pw / 6 + ' 9l-' + pw / 6 + ' -12l-' + pw / 6 + ' 13l-' + pw / 6 + ' -11l-' + pw / 6 + ' 10l-' + pw / 6 + ' -9z' : CL.cut(lx, q[1], pw, hh, id, 2)) + '" fill="' + fill + '" stroke="' + (good ? 'none' : '#f1f8ee') + '" stroke-width="2" stroke-dasharray="6 5"/>';
        var txt = p.torn ? 'torn' : p.keys.join(root ? ' | ' : ' '), rows = !root && !p.torn && pw < 90 ? [p.keys.slice(0, 2).join(' '), p.keys.slice(2).join(' ')] : [txt];
        rows.forEach(function (t, i) { s += '<text x="' + q[0] + '" y="' + (q[1] + (root ? 23 : rows.length > 1 ? 27 + i * 20 : p.torn ? 22 : 37)) + '" font-size="15" text-anchor="middle" fill="#fff">' + t + '</text>'; });
        s += '<text x="' + q[0] + '" y="' + (root ? q[1] + 51 : q[1] - 7) + '" font-size="14" text-anchor="middle" fill="#bcd8c8">page ' + id + (id === d.root ? ' (root)' : good ? '' : spare ? ' (unused)' : ' (orphan)') + '</text>';
      });
      return s;
    }
    var pic = CL.draw('', function (el, w) {
      if (!go.r) return; var r = go.r, two = w >= 540, pw = two ? (w - 40) / 2 : w, k = Math.floor(at / 2), raw = E.crashAt(mode === 'wal' ? 'wal' : mode, fs, k, at % 2 === 1);
      var before = JSON.parse(JSON.stringify(plan.before)); plan.steps.slice(0, k).forEach(function (s) { if (s.t === 'page') before.pages[s.id] = s.page; if (s.t === 'root') before.root = s.id; }); var nx = plan.steps[k]; if (at % 2 && nx && nx.t === 'page') before.pages[nx.id] = { torn: true, keys: [] };
      el.innerHTML = '<svg width="' + w + '" height="' + (two ? 228 : 470) + '">' + diskSvg(before, 'On disk when the power died', false, 0, 0, pw, mode === 'cow') + diskSvg(raw.disk, 'After the restart', r.ok, two ? pw + 40 : 0, two ? 0 : 242, pw, mode === 'cow') + '</svg>';
    }, 'Pages on disk at the moment of the crash and after restarting');
    put([CL.pick('', [['bare', 'No protection'], ['wal', 'Write-ahead log'], ['cow', 'Copy-on-write']], mode, function (v) { mode = v; setup(); }), (sl.classList.add('o1'), tog.classList.add('o1'), pic.classList.add('o2'), say.classList.add('o3'), steps.classList.add('o4'), h('div', { class: 'b-grid mix' }, [h('div', { class: 'ctl' }, [sl, tog, steps]), h('div', { class: 'stage' }, [pic, say])]))]);
    setup();
  });

  /* ---------- append-only log ---------- */
  CL.bench('log', 'One file, one map', 'write the same item a few times and look at the file. Then press the four weak-spot buttons and see what each one costs.', function (host, put) {
    var L = new E.HashLog(), hit = -1, r = E.rng(5), pool = ['flint', 'marl', 'opal', 'mica', 'jet', 'talc', 'beryl'];
    [['opal', 40], ['flint', 12], ['mica', 7], ['flint', 9]].forEach(function (x) { L.set(x[0], x[1]); });
    var k = h('input', { type: 'text', value: 'flint', maxlength: 10, 'aria-label': 'Item', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', style: 'width:100%' }), v = h('input', { type: 'text', value: '15', maxlength: 8, 'aria-label': 'Kilos', autocomplete: 'off', style: 'width:100%' });
    var file = h('ol', { class: 'lines', tabindex: 0, 'aria-label': 'The log file' }), map = h('div', { class: 'chips' }), say = CL.say('Four lines so far. Flint was written twice, and only the later line counts.'), nums = CL.nums([['size', 'file size'], ['dead', 'of it out of date'], ['rd', 'bytes read last time'], ['keys', 'keys held in memory']]);
    function paint(rd) {
      file.innerHTML = L.lines.map(function (l) { return '<li class="' + (l.at === hit ? 'hit' : L.up && !L.live(l) ? 'dead' : '') + '"><span>' + l.at + '</span><span>' + CL.esc(l.k + ',' + l.v) + '</span><small>' + (L.up && !L.live(l) ? 'old' : '') + '</small></li>'; }).join('');
      if (hit >= 0) { var e = CL.$('.hit', file); if (e) file.scrollTop = e.offsetTop - file.offsetTop - 60; }
      var ks = Object.keys(L.map); map.innerHTML = ks.length ? ks.map(function (x) { return '<span class="chip">' + CL.esc(x) + ' at ' + L.map[x] + '</span>'; }).join('') : '<span class="chip off">empty</span>';
      nums.put({ size: num(L.size) + ' B', dead: L.size && L.up ? num(100 * L.deadBytes() / L.size) + '%' : '0%', rd: num(rd || 0) + ' B', keys: ks.length });
    }
    function clean(s) { return s.trim().toLowerCase().replace(/[,\n]/g, ' ').slice(0, 10); }
    function write() { var a = clean(k.value), b = clean(v.value); if (!a) { say.put('Give the item a name first.'); return; } if (!L.up) L.rebuild(); if (L.lines.length > 60) { L.compact(); } var had = Object.prototype.hasOwnProperty.call(L.map, a), w = L.set(a, b); hit = w.at; paint(); say.put('Added ' + w.len + ' bytes at position ' + w.at + ' and noted that in the map. ' + (had ? 'The older line for ' + CL.esc(a) + ' is still there, taking up space.' : '')); v.value = 1 + Math.floor(r() * 60); }
    function read() { var a = clean(k.value), g; if (L.up) { g = L.get(a); hit = g.hit ? g.hit.at : -1; paint(g.bytes); say.put(g.hit ? 'The map said position ' + g.hit.at + '. One jump, <b>' + g.bytes + ' bytes</b> read. A full scan would have read ' + L.size + '.' : 'The map has no ' + CL.esc(a) + ', so it isn\'t in the file. Nothing was read.'); } else { g = L.scan(a); hit = g.hit ? g.hit.at : -1; paint(g.bytes); say.put('The map is empty, so all <b>' + g.bytes + ' bytes</b> were scanned.'); } }
    var weak = h('div', { class: 'btns' }, [
      CL.btn('Overwrite 12 times', function () { if (!L.up) L.rebuild(); if (L.lines.length > 50) L.compact(); for (var i = 0; i < 12; i++) L.set(['flint', 'opal', 'mica'][i % 3], 1 + Math.floor(r() * 90)); hit = -1; paint(); say.put('Twelve more lines, not one new item. <b>' + num(100 * L.deadBytes() / L.size) + '%</b> of the file is out of date. Copying only the live lines to a new file would fix it: press Compact.'); }),
      CL.btn('Restart', function () { L.crash(); hit = -1; paint(); say.put('The file survived, the map did not. Read something now to feel it, or press Rebuild.'); }),
      CL.btn('Range a to m', function () { if (!L.up) L.rebuild(); var ks = Object.keys(L.map), got = ks.filter(function (x) { return x < 'n'; }).sort(), b = got.reduce(function (n, x) { return n + L.get(x).bytes; }, 0); hit = -1; paint(b); say.put('A hash map has no order. It had to check all ' + ks.length + ' keys in memory, then make <b>' + got.length + ' separate jumps</b> in the file: ' + CL.esc(got.join(', ')) + '.'); }),
      CL.btn('100 million items', function () { hit = -1; paint(); say.put('With 100 million items of about 40 bytes per entry, the map alone needs roughly <b>4 GB of memory</b>, whether or not anyone reads those items. Move it to disk and each lookup becomes a random jump.'); })]);
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [h('div', { class: 'two', style: 'gap:10px;grid-template-columns:1.4fr 1fr' }, [h('label', { class: 'f' }, [h('span', null, 'Item'), k]), h('label', { class: 'f' }, [h('span', null, 'Kilos'), v])]), h('div', { class: 'btns' }, [CL.btn('Write', write, 'go'), CL.btn('Read', read)]), h('h4', null, 'Find the weak spots'), weak, h('div', { class: 'btns' }, [CL.btn('Compact', function () { if (!L.up) L.rebuild(); var c = L.compact(); hit = -1; paint(); say.put('Live lines copied to a fresh file: ' + c.before + ' bytes became <b>' + c.after + '</b>.'); }, 'quiet'), CL.btn('Rebuild', function () { var b = L.rebuild(); hit = -1; paint(b); say.put('Read the whole file, ' + b + ' bytes, to learn where every key is. With a few hundred gigabytes this takes a very long time.'); }, 'quiet')])]), h('div', { class: 'stage' }, [h('div', { class: 'two' }, [h('div', { class: 'ctl', style: 'gap:8px' }, [h('h4', null, 'On disk: the log'), file]), h('div', { class: 'ctl', style: 'gap:8px' }, [h('h4', null, 'In memory: the map'), map])]), nums, say])])]);
    paint();
  });
})();
