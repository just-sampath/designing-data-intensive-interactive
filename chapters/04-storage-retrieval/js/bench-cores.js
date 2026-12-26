/* Core Log benches: point, core, press, bitmap, parts, exec, cube */
(function () {
  'use strict';
  var CL = window.CL, E = CL.E, h = CL.h, num = CL.num, SIX = CL.six;

  /* ---------- what an index points at ---------- */
  CL.bench('point', 'Follow the pointer', 'run the same question on all three designs and count the reads. Then make item 4 outgrow its place, and see who has to be told.', function (host, put) {
    var kind = 'heap', q = 'sup', rows, heap, note = {}, lit = {}, wrote = {}, say = CL.say(), nums = CL.nums([['r', 'places read'], ['w', 'places written']]), box = h('div', { class: 'ptr' });
    function fresh() { rows = [[1, 'jet', 'Oda', 9], [2, 'opal', 'Brandt', 40], [3, 'mica', 'Oda', 4], [4, 'onyx', 'Brandt', 15], [5, 'talc', 'Ruiz', 3], [6, 'topaz', 'Brandt', 62]].map(function (a) { return { id: a[0], name: a[1], sup: a[2], price: a[3], big: false }; }); heap = [4, 1, 6, 3, 2, 5, 0]; note = {}; clear(); }
    function clear() { lit = {}; wrote = {}; nums.put({ r: 0, w: 0 }); }
    function slotOf(id) { return heap.indexOf(id); }
    function ref(r) { return kind === 'heap' ? 'slot ' + (note[r.id] !== undefined ? note[r.id] : slotOf(r.id)) : 'id ' + r.id; }
    function sup() { return rows.slice().sort(function (a, b) { return a.sup < b.sup ? -1 : a.sup > b.sup ? 1 : a.id - b.id; }); }
    function run() {
      clear(); var n = 0, msg = '';
      function row(r) { if (kind === 'heap') { if (note[r.id] !== undefined) { lit['h' + note[r.id]] = 1; n++; } lit['h' + slotOf(r.id)] = 1; n++; } else { lit['p' + r.id] = 1; n++; } }
      if (q === 'id') { if (kind === 'heap') { lit.p4 = 1; n++; } row(rows[3]); msg = kind === 'heap' ? 'The index on id gave a slot number, then the row was read from the heap.' : 'The row <b>is</b> in the primary key index. One place, done.'; }
      else { var hit = rows.filter(function (r) { return r.sup === 'Brandt'; }); lit.s = 1; n++; if (kind === 'cover' && q === 'two') msg = 'Supplier and price are both in this index, so it <b>covers</b> the query. Not one row was fetched.'; else { hit.forEach(row); msg = kind === 'heap' ? 'The supplier index gave three slot numbers, and each row was fetched from the heap.' : 'The supplier index gave three ids. Each one meant a second lookup in the primary key index.' + (kind === 'cover' ? ' The full row was asked for, so the extra column didn\'t help.' : ''); } }
      nums.put({ r: n, w: 0 }); say.put(msg); paint();
    }
    function grow(leave) {
      clear(); var r = rows[3], w = 1; r.big = true;
      if (kind === 'heap') { var old = slotOf(4), to = heap.indexOf(0); if (to < 0) { say.put('Item 4 has already moved and now has room to spare. Press Reset to try the other way.'); paint(); return; } heap[to] = 4; heap[old] = -4; wrote['h' + to] = 1; if (leave) { note[4] = old; wrote['h' + old] = 1; w = 2; say.put('Item 4 moved to slot ' + to + ' and left a note in slot ' + old + '. No index had to change, but <b>every read of it now takes one hop more</b>. Run a query to see.'); } else { wrote.p4 = 1; wrote.s4 = 1; w = 3; say.put('Item 4 moved to slot ' + to + '. <b>Both indexes</b> stored the old slot, so both were updated. A table with eight indexes would need eight updates.'); } }
      else { wrote.p4 = 1; say.put('The row grew inside the primary key index. The supplier index holds id 4, which hasn\'t changed, so <b>it needn\'t be touched</b>.'); }
      nums.put({ r: 0, w: w }); paint();
    }
    function price() { clear(); var r = rows[3], w = 1; r.price += 5; if (kind === 'heap') wrote['h' + slotOf(4)] = 1; else wrote.p4 = 1; if (kind === 'cover') { wrote.s4 = 1; w = 2; } nums.put({ r: 0, w: w }); say.put(kind === 'cover' ? 'Price is stored twice here, so <b>both copies</b> had to be written. That is what the quick reads cost.' : 'One place written. No index stores the price.'); paint(); }
    function paint() {
      function col(t, items) { return h('div', null, [h('h4', null, t), h('ul', null, items.map(function (i) { return h('li', { class: i[1] || '' }, i[0]); }))]); }
      box.innerHTML = ''; function c(k, extra) { return wrote[k] ? 'wr' : lit[k] || extra ? 'on' : ''; }
      box.appendChild(col('Index on supplier', sup().map(function (r) { return [r.sup + (kind === 'cover' ? ', ' + r.price : '') + ': ' + ref(r), c('s' + r.id, lit.s && r.sup === 'Brandt')]; })));
      if (kind === 'heap') { box.appendChild(col('Index on id', rows.map(function (r) { return [r.id + ': ' + ref(r), c('p' + r.id)]; }))); box.appendChild(col('Heap: rows in no order', heap.map(function (id, s) { var r = rows[Math.abs(id) - 1]; return [s + ': ' + (id === 0 ? 'free' : id < 0 ? (note[-id] !== undefined ? 'moved to ' + slotOf(-id) : 'free') : r.id + ' ' + r.name + ', ' + r.sup + ', ' + r.price + (r.big ? ', long note' : '')), id <= 0 && !lit['h' + s] && !wrote['h' + s] ? 'bad' : c('h' + s)]; }))); }
      else { var p = col('Index on id, with the whole row inside', rows.map(function (r) { return [r.id + ': ' + r.name + ', ' + r.sup + ', ' + r.price + (r.big ? ', long note' : ''), c('p' + r.id)]; })); p.style.gridColumn = 'span 2'; box.appendChild(p); }
      g2.hidden = kind !== 'heap';
    }
    var g1 = CL.btn('Item 4 grows', function () { grow(false); }), g2 = CL.btn('It grows, leave a note', function () { grow(true); });
    put([CL.pick('', [['heap', 'Heap file'], ['clus', 'Clustered'], ['cover', 'Clustered + covering']], kind, function (v) { kind = v; fresh(); paint(); say.put(v === 'heap' ? 'Rows lie in a heap. Both indexes store a slot number.' : v === 'clus' ? 'Rows live in the primary key index. The other index stores the id.' : 'As before, but the supplier index also carries each price.'); }), (box.classList.add('o2'), say.classList.add('o3'), h('div', { class: 'b-grid mix' }, [h('div', { class: 'ctl' }, [CL.pick('Question', [['id', 'Item 4'], ['sup', 'All from Brandt'], ['two', 'Only the prices from Brandt']], q, function (v) { q = v; }), h('div', { class: 'btns o1' }, [CL.btn('Run query', run, 'go')]), h('h4', { class: 'o4' }, 'Then change something'), h('div', { class: 'btns o4' }, [g1, g2, CL.btn('Item 4 gets dearer', price, 'quiet')])]), h('div', { class: 'stage' }, [box, nums, say])]))]);
    CL.$('fieldset', CL.$('.b-grid', host)).classList.add('o1'); fresh(); paint(); say.put('Rows lie in a heap. Both indexes store a slot number.');
  });

  /* ---------- drill through rows and columns ---------- */
  CL.bench('core', 'Drill for what you need', 'draw on the table with a finger, pen or mouse. Go straight down through one column, then straight across one row. Each touch reads a whole block from disk. Then switch the layout and draw the same lines.', function (host, put) {
    var R = 16, cols = ['day', 'pit', 'rock', 'truck', 'tonnes', 'fuel', 'speed', 'temp'], r = E.rng(44), data = [], lay = 'row', want = {}, read = {}, cur = null, last = null;
    for (var i = 0; i < R; i++) data.push([1 + Math.floor(i / 4), E.PITS[Math.floor(r() * 4)], E.ROCKS[Math.floor(r() * 6)], 10 + Math.floor(r() * 9), 9 + Math.floor(r() * 20), 30 + Math.floor(r() * 40), 20 + Math.floor(r() * 30), 4 + Math.floor(r() * 9)]);
    var nums = CL.nums([['w', 'values you touched'], ['r', 'values read from disk'], ['x', 'read for nothing']]), say = CL.say('A slice of 16 truckloads and 8 of the 24 columns. The disk reads 8 values at a time.');
    function blockOf(y, x) { return lay === 'row' ? y : x * 2 + Math.floor(y / 8); }
    function touch(y, x) { if (y < 0 || x < 0 || y >= R || x >= 8) return; want[y * 8 + x] = 1; read[blockOf(y, x)] = 1; }
    function line(a, b) { var n = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), 1); for (var i = 0; i <= n; i++) touch(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n)); }
    function stats() { var w = Object.keys(want).length, b = Object.keys(read).length * 8; nums.put({ w: w, r: b, x: b ? num(100 * (b - w) / b) + '%' : '0%' }); return [w, b]; }
    function wipe() { want = {}; read = {}; }
    function verdict() {
      var s = stats(); if (!s[0]) return; var ks = Object.keys(want).map(Number), xs = new Set(ks.map(function (k) { return k % 8; })), ys = new Set(ks.map(function (k) { return Math.floor(k / 8); }));
      say.put(xs.size <= 3 && ys.size >= 8 ? (lay === 'row' ? 'Going down a column touched every row, so the disk handed over <b>' + s[1] + ' values for the ' + s[0] + '</b> you wanted. Now switch to columns and draw it again.' : 'Only the blocks of that column were opened: <b>' + s[1] + ' values for ' + s[0] + '</b>. This is why reports like columns.') : ys.size <= 2 && xs.size >= 6 ? (lay === 'row' ? 'One truckload, one block. <b>This is what an app does all day</b>, and rows are ideal for it.' : 'One truckload needed a block from <b>every column</b>. Rebuilding whole rows is what column stores do worst.') : 'You touched ' + s[0] + ' values in ' + ys.size + ' rows and ' + xs.size + ' columns, and ' + s[1] + ' were read. Straight lines down or across show the contrast best.');
    }
    function preset(fn) { wipe(); fn(); pic.paint(); verdict(); }
    var geo = {}, pic = CL.draw('pit', function (el, w) {
      var c = w / 8, rh = w < 500 ? 23 : 25, top = 30, s = '', y, x, fs = w < 500 ? 13 : 15; geo = { c: c, rh: rh, top: top };
      cols.forEach(function (n, j) { s += '<text x="' + (c * (j + .5)) + '" y="20" text-anchor="middle" font-size="' + (w < 500 ? 13 : 16) + '" fill="#f6f0ff">' + n + '</text>'; });
      for (y = 0; y < R; y++) for (x = 0; x < 8; x++) { var b = read[blockOf(y, x)], t = want[y * 8 + x], fill = t ? '#f2c230' : b ? '#8d6bb8' : '#432c69'; s += '<rect x="' + (x * c + 1) + '" y="' + (top + y * rh + 1) + '" width="' + (c - 2) + '" height="' + (rh - 2) + '" fill="' + fill + '"/><text x="' + (c * (x + .5)) + '" y="' + (top + y * rh + rh * .7) + '" text-anchor="middle" font-size="' + fs + '"' + (w < 300 && String(data[y][x]).length > 5 ? ' textLength="' + (c - 6).toFixed(1) + '" lengthAdjust="spacingAndGlyphs"' : '') + ' fill="' + (t ? '#17182b' : '#fff') + '">' + data[y][x] + '</text>'; }
      if (lay === 'row') for (y = 0; y < R; y++) s += '<rect x="1" y="' + (top + y * rh + 1) + '" width="' + (w - 2) + '" height="' + (rh - 2) + '" fill="none" stroke="#cdbbea" stroke-width="1.5"/>'; else for (x = 0; x < 8; x++) for (y = 0; y < 2; y++) s += '<rect x="' + (x * c + 1) + '" y="' + (top + y * 8 * rh + 1) + '" width="' + (c - 2) + '" height="' + (8 * rh - 2) + '" fill="none" stroke="#cdbbea" stroke-width="2"/>';
      if (cur && document.activeElement === el) s += '<rect x="' + (cur[1] * c + 2) + '" y="' + (top + cur[0] * rh + 2) + '" width="' + (c - 4) + '" height="' + (rh - 4) + '" fill="none" stroke="#fff" stroke-width="4"/>';
      el.innerHTML = '<svg width="' + w + '" height="' + (top + R * rh + 2) + '">' + s + '</svg>';
    });
    pic.setAttribute('tabindex', '0'); pic.setAttribute('role', 'application'); pic.setAttribute('aria-label', 'Table of truckloads. Arrow keys move, Space reads the cell. The buttons below do whole columns and rows.');
    function at(e) { var b = pic.getBoundingClientRect(); return [Math.max(0, Math.min(R - 1, Math.floor((e.clientY - b.top - geo.top) / geo.rh))), Math.max(0, Math.min(7, Math.floor((e.clientX - b.left) / geo.c)))]; }
    pic.addEventListener('pointerdown', function (e) { if (e.button) return; pic.setPointerCapture(e.pointerId); wipe(); last = at(e); touch(last[0], last[1]); pic.paint(); stats(); });
    pic.addEventListener('pointermove', function (e) { if (!last) return; var p = at(e); line(last, p); last = p; pic.paint(); stats(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { pic.addEventListener(n, function () { if (last) { last = null; verdict(); } }); });
    pic.addEventListener('keydown', function (e) { var d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; if (!cur) cur = [0, 0]; if (d) { cur = [Math.max(0, Math.min(R - 1, cur[0] + d[0])), Math.max(0, Math.min(7, cur[1] + d[1]))]; if (e.shiftKey) touch(cur[0], cur[1]); } else if (e.key === ' ' || e.key === 'Enter') touch(cur[0], cur[1]); else return; e.preventDefault(); pic.paint(); verdict(); });
    ['focus', 'blur'].forEach(function (n) { pic.addEventListener(n, function () { cur = cur || [0, 0]; pic.paint(); }); });
    put([h('div', { class: 'b-grid flip after' }, [h('div', { class: 'ctl' }, [CL.pick('How the disk is laid out', [['row', 'By row'], ['col', 'By column']], lay, function (v) { lay = v; read = {}; Object.keys(want).forEach(function (k) { read[blockOf(Math.floor(k / 8), k % 8)] = 1; }); pic.paint(); if (Object.keys(want).length) verdict(); else say.put('Outlined boxes are the blocks on disk. Draw something.'); }), h('div', { class: 'btns' }, [CL.btn('Tonnes per pit', function () { preset(function () { line([0, 1], [15, 1]); line([0, 4], [15, 4]); }); }, 'go'), CL.btn('Same, last 2 days', function () { preset(function () { line([8, 1], [15, 1]); line([8, 4], [15, 4]); }); if (lay === 'col') say.put('The top half holds days 1 and 2, so its blocks were <b>skipped without opening them</b>. Grouping rows by date makes that possible.'); }), CL.btn('One whole truckload', function () { preset(function () { line([9, 0], [9, 7]); }); })]), nums]), h('div', { class: 'stage' }, [pic, say])])]);
    stats();
  });

  /* ---------- sorting and run lengths ---------- */
  CL.bench('press', 'Press the cores', 'each stripe is one column of 240 truckloads, laid on its side. Drag the columns into another order and watch the bands grow or shatter. Whatever is on top sorts first.', function (host, put) {
    var raw = E.hauls(240, 11), order = ['truck', 'day', 'rock', 'pit'], mode = 'rows', say = CL.say(), list = h('ol', { class: 'sorter', 'aria-label': 'Sort order' }), nms = { pit: 'pit', rock: 'rock', day: 'day', truck: 'truck' }, shown = ['pit', 'rock', 'day', 'truck'];
    function color(c, v) { if (c === 'pit') return SIX[v]; if (c === 'rock') return ['#1f9470', '#f0a63a', '#6d5bd0', '#e0607a', '#3da3c9', '#8a6a3b'][v]; var n = c === 'day' ? 12 : 14, t = (c === 'day' ? v - 1 : v) / (n - 1); return 'hsl(' + (c === 'day' ? 205 : 335) + ' ' + 55 + '% ' + (24 + t * 58) + '%)'; }
    function sorted() { return mode === 'none' ? raw : E.sortRows(raw, order); }
    function colVals(rows, c) { var v = rows.map(function (r) { return r[c]; }); return mode === 'each' ? v.slice().sort(function (a, b) { return a - b; }) : v; }
    function paint() {
      list.innerHTML = ''; order.forEach(function (c, i) {
        function mv(d) { return function () { var j = i + d; if (j < 0 || j > 3) return; order.splice(j, 0, order.splice(i, 1)[0]); mode = 'rows'; pk.set('rows'); paint(); CL.$$('button', list)[j * 2 + (d > 0 ? 1 : 0)].focus({ preventScroll: true }); }; }
        var li = h('li', { 'data-c': c }, [h('span', null, (i + 1) + '. ' + nms[c]), h('button', { type: 'button', 'aria-label': 'Move ' + c + ' up', 'aria-disabled': i ? null : 'true', on: { click: mv(-1) }, html: '<svg viewBox="0 0 18 18"><path d="M9 4L16 13H2Z" fill="currentColor"/></svg>' }), h('button', { type: 'button', 'aria-label': 'Move ' + c + ' down', 'aria-disabled': i < 3 ? null : 'true', on: { click: mv(1) }, html: '<svg viewBox="0 0 18 18"><path d="M9 14L2 5H16Z" fill="currentColor"/></svg>' })]);
        li.addEventListener('pointerdown', function (e) { if (e.target.closest('button') || e.button) return; e.preventDefault(); list.setPointerCapture(e.pointerId); drag = c; li.classList.add('drag'); }); list.appendChild(li);
      });
      pic.paint(); tell();
    }
    var drag = null;
    list.addEventListener('pointermove', function (e) { if (!drag) return; var items = CL.$$('li', list), to = items.length - 1; for (var i = 0; i < items.length; i++) { var b = items[i].getBoundingClientRect(); if (e.clientY < b.bottom) { to = i; break; } } var from = order.indexOf(drag); if (to !== from) { order.splice(to, 0, order.splice(from, 1)[0]); mode = 'rows'; pk.set('rows'); var d = drag; paint(); drag = d; CL.$('[data-c=' + d + ']', list).classList.add('drag'); } });
    ['pointerup', 'pointercancel'].forEach(function (n) { list.addEventListener(n, function () { drag = null; CL.$$('.drag', list).forEach(function (x) { x.classList.remove('drag'); }); }); });
    function tell() {
      var rows = sorted(), tot = 0, plain = 0; shown.forEach(function (c) { var b = E.columnBytes(colVals(rows, c)); tot += Math.min(b.rle, b.plain); plain += b.plain; });
      var first = order[0], b1 = E.columnBytes(colVals(rows, first));
      if (mode === 'none') say.put('In the order they arrived, hardly anything repeats. All four columns: ' + num(tot) + ' of ' + plain + ' bytes.');
      else if (mode === 'each') { var i = 100, got = shown.map(function (c) { return colVals(rows, c)[i]; }); say.put('Tiny: ' + tot + ' of ' + plain + ' bytes. And <b>useless</b>. Row 101 now reads "' + E.PITS[got[0]] + ', ' + E.ROCKS[got[1]] + ', day ' + got[2] + ', truck ' + got[3] + '", a truckload that ' + (raw.some(function (r) { return r.pit === got[0] && r.rock === got[1] && r.day === got[2] && r.truck === got[3]; }) ? 'may exist, but only by luck.' : 'never happened.')); }
      else say.put('Sorted by <b>' + first + '</b> first: that column is down to ' + b1.runs + ' runs, or ' + b1.rle + ' bytes. All four columns: ' + num(tot) + ' of ' + plain + ' bytes. ' + (first === 'truck' ? 'Now try the column with the fewest different values on top.' : first === 'pit' ? 'Asking for one pit now reads a single unbroken stretch of rows.' : 'Asking for one ' + first + ' now reads a single unbroken stretch.'));
    }
    var pic = CL.draw('', function (el, w) {
      var rows = sorted(), s = '', y = 0, bh = w < 500 ? 38 : 46; shown.forEach(function (c) { var v = colVals(rows, c), b = E.columnBytes(v), x = 0, u = w / v.length; s += '<text x="0" y="' + (y + 16) + '" font-size="16" fill="#2a1746">' + nms[c] + '</text><text x="' + w + '" y="' + (y + 16) + '" font-size="15" text-anchor="end" fill="#5b4680">' + b.runs + ' runs, ' + (b.rle < b.plain ? b.rle + ' of ' + b.plain + ' bytes' : 'no smaller than ' + b.plain + ' bytes') + '</text>'; E.runs(v).forEach(function (r) { s += '<rect x="' + x.toFixed(2) + '" y="' + (y + 23) + '" width="' + (r.n * u + .4).toFixed(2) + '" height="' + bh + '" fill="' + color(c, r.v) + '"/>'; if (r.n * u > 74 && (c === 'pit' || c === 'rock')) { var nm = (c === 'pit' ? E.PITS : E.ROCKS)[r.v]; s += '<rect x="' + (x + 6) + '" y="' + (y + 23 + bh / 2 - 12) + '" width="' + (nm.length * 8.4 + 10) + '" height="24" fill="#fbf8ff"/><text x="' + (x + 11) + '" y="' + (y + 23 + bh / 2 + 5) + '" font-size="15" fill="#2a1746">' + nm + '</text>'; } x += r.n * u; }); y += bh + 37; });
      el.innerHTML = '<svg width="' + w + '" height="' + y + '">' + s + '</svg>';
    }, 'Four columns drawn as banded cores');
    var pk = CL.pick('Rows are', [['none', 'as they arrived'], ['rows', 'sorted'], ['each', 'sorted column by column']], mode, function (v) { mode = v; paint(); });
    list.classList.add('o1'); pic.classList.add('o2'); say.classList.add('o3'); pk.classList.add('o4'); put([h('div', { class: 'b-grid mix' }, [h('div', { class: 'ctl' }, [h('h4', { class: 'o1' }, 'Sort by'), list, pk]), h('div', { class: 'stage' }, [pic, say, h('p', { class: 'note' }, 'One byte per plain value, two per run. Real tables have millions of rows, so the same few runs would cover far more.')])])]);
    paint();
  });

  /* ---------- bitmaps ---------- */
  CL.bench('bitmap', 'Filter with bits', 'pick two rocks and see their bitmaps join with OR. Then pick a pit and see the AND. A match is a column of bits that ends in 1.', function (host, put) {
    var rows = E.hauls(40, 23), rocks = [5], pits = [], say = CL.say();
    function chips(names, arr, label) { return h('div', { class: 'f' }, [h('span', null, label), h('div', { class: 'chips' }, names.map(function (n, i) { var b = h('button', { type: 'button', class: 'chip' + (arr.indexOf(i) >= 0 ? '' : ' off'), 'aria-pressed': String(arr.indexOf(i) >= 0), on: { click: function () { var k = arr.indexOf(i); if (k >= 0) arr.splice(k, 1); else arr.push(i); arr.sort(); b.classList.toggle('off', k >= 0); b.setAttribute('aria-pressed', String(k < 0)); pic.paint(); } } }, n); return b; }))]); }
    function bm(c, v) { return rows.map(function (r) { return r[c] === v ? 1 : 0; }); }
    function or(a) { return rows.map(function (_, i) { return a.some(function (b) { return b[i]; }) ? 1 : 0; }); }
    var pic = CL.draw('', function (el, w) {
      var c = w / 40, bh = Math.max(16, Math.min(22, c)), s = '', y = 0;
      function line(t, bits, col, note) { s += '<text x="0" y="' + (y + 15) + '" font-size="15" fill="#2a1746">' + t + '</text>' + (note ? '<text x="' + w + '" y="' + (y + 15) + '" font-size="15" text-anchor="end" fill="#5b4680">' + note + '</text>' : ''); y += 21; bits.forEach(function (b, i) { s += b ? '<rect x="' + (i * c + .5) + '" y="' + y + '" width="' + (c - 1) + '" height="' + bh + '" fill="' + col + '"/>' : '<rect x="' + (i * c + c * .3) + '" y="' + (y + bh / 2 - 2) + '" width="' + c * .4 + '" height="4" fill="#b9a6d6"/>'; }); y += bh + 12; }
      var a = rocks.map(function (r) { var b = bm('rock', r); line('rock = ' + E.ROCKS[r], b, '#54397a', 'run lengths: ' + E.runs(b).map(function (x) { return x.n; }).slice(0, w < 500 ? 8 : 16).join(' ') + (E.runs(b).length > (w < 500 ? 8 : 16) ? ' ...' : '')); return b; });
      var b = pits.map(function (p) { var q = bm('pit', p); line('pit = ' + E.PITS[p], q, '#17776a', E.runs(q).length + ' runs'); return q; }), ra = a.length ? or(a) : null, rb = b.length ? or(b) : null;
      if (a.length > 1) line('rocks joined with OR', ra, '#54397a'); if (b.length > 1) line('pits joined with OR', rb, '#17776a');
      var res = rows.map(function (_, i) { return (!ra || ra[i]) && (!rb || rb[i]) ? 1 : 0; }); line(ra && rb ? 'both, with AND' : ra || rb ? 'result' : 'no filter: every row', res, '#a22a5a');
      el.innerHTML = '<svg width="' + w + '" height="' + y + '">' + s + '</svg>';
      var n = res.reduce(function (x, z) { return x + z; }, 0), t = rows.reduce(function (x, r2, i) { return x + (res[i] ? r2.tonnes : 0); }, 0);
      say.put('<b>' + n + ' truckloads, ' + num(t) + ' tonnes.</b> ' + (ra && rb ? 'Forty rows were filtered with two 32-bit words per bitmap. Only the matching positions were then read from the tonnes column.' : 'Each bitmap has one bit per row, all in the same row order.'));
    }, 'Bitmaps, one bit per truckload');
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [chips(E.ROCKS, rocks, 'Rock is any of'), chips(E.PITS, pits, 'and pit is any of')]), h('div', { class: 'stage' }, [pic, say])])]);
  });

  /* ---------- four parts of a warehouse ---------- */
  CL.bench('parts', 'Whose job is it?', 'the old one-box warehouse has been taken apart into four pieces. Give each job to the piece that does it.', function (host, put) {
    var P = { eng: 'Query engine', fmt: 'File format', tab: 'Table format', cat: 'Data catalog' }, D = { eng: 'turns SQL into a plan and runs it. Trino, DataFusion, Presto, with Spark or Flink doing the legwork in some setups.', fmt: 'lays out the rows of one file as bytes. Parquet, ORC, Lance, Nimble.', tab: 'keeps track of which files make up a table right now. Iceberg, Delta.', cat: 'keeps track of which tables exist. Polaris, Unity Catalog.' };
    var J = [['Work out that a filter should run before a join', 'eng'], ['Put all the tonnes values next to each other and compress them', 'fmt'], ['Delete one row from data whose files can never change', 'tab'], ['Tell every tool in the company that a table called hauls exists, over a REST API', 'cat'], ['Show the table as it was last Friday', 'tab'], ['Rename a table', 'cat'], ['Split a scan over 60 machines and add up the results', 'eng']];
    var W2 = { eng: 'The engine reads and computes. It has to be told by others what tables and files there are.', fmt: 'A file format knows only the inside of a single file.', tab: 'A table format looks after the files and the schema of one table.', cat: 'A catalog knows the names of tables and where they are, not what happens inside them.' }, right = 0, say = CL.say('Seven jobs, four pieces.');
    var ul = h('ul', { class: 'jobs' }, J.map(function (j) { var res = h('p', { class: 'r', 'aria-live': 'polite' }), done = false, sel = h('select', { 'aria-label': 'Who does this: ' + j[0], on: { change: function () { if (!sel.value) return; if (sel.value === j[1]) { res.innerHTML = '<b>Yes.</b> The ' + P[j[1]].toLowerCase() + ' ' + D[j[1]]; if (!done) { done = true; right++; } } else res.innerHTML = '<b>Not quite.</b> ' + W2[sel.value] + ' Try another.'; say.put(right === 7 ? '<b>All seven placed.</b> Because each piece has a clear job, you can swap one and keep the rest, and tools for finding and governing data can read the catalog too.' : right + ' of 7 placed.'); } } }, [h('option', { value: '' }, 'Choose a piece')].concat(Object.keys(P).map(function (k) { return h('option', { value: k }, P[k]); }))); return h('li', { class: 'job' }, [h('p', null, j[0]), sel, res]); }));
    put([ul, say]);
  });

  /* ---------- three ways to execute, measured here ---------- */
  CL.bench('exec', 'Race them on your device', 'press Race. All three find the tonnes of slate from Corrie in the same arrays, for real, on the device in your hands. Then try more rows.', function (host, put) {
    var n = 1000000, say = CL.say('Nothing measured yet.'), box = h('ul', { class: 'meters' }), busy = false, T = null;
    function table(m) { var r = E.rng(9), t = { rock: new Uint8Array(m), pit: new Uint8Array(m), tonnes: new Uint8Array(m) }; for (var i = 0; i < m; i++) { t.rock[i] = Math.floor(r() * 6); t.pit[i] = Math.floor(r() * 4); t.tonnes[i] = 8 + Math.floor(r() * 24); } return t; }
    var plan = { op: 'and', a: { op: 'eq', col: 'rock', v: 5 }, b: { op: 'eq', col: 'pit', v: 2 } };
    function interp(t, m) { function ev(node, i) { switch (node.op) { case 'and': return ev(node.a, i) && ev(node.b, i); case 'eq': return t[node.col][i] === node.v; default: return false; } } var s = 0; for (var i = 0; i < m; i++) if (ev(plan, i)) s += t.tonnes[i]; return s; }
    function source(node) { return node.op === 'and' ? source(node.a) + ' && ' + source(node.b) : node.col + '[i] === ' + node.v; }
    var code = 'let sum = 0;\nfor (let i = 0; i < n; i++) {\n  if (' + source(plan) + ') {\n    sum += tonnes[i];\n  }\n}\nreturn sum;', compiled = new Function('rock', 'pit', 'tonnes', 'n', code);
    var A = new Uint8Array(1024), B = new Uint8Array(1024);
    function opEq(col, v, from, len, out) { for (var i = 0; i < len; i++) out[i] = col[from + i] === v ? 1 : 0; }
    function opAnd(a, b, len) { for (var i = 0; i < len; i++) a[i] &= b[i]; }
    function opSum(col, from, len, bits) { var s = 0; for (var i = 0; i < len; i++) s += col[from + i] * bits[i]; return s; }
    function vector(t, m) { var s = 0; for (var f = 0; f < m; f += 1024) { var l = Math.min(1024, m - f); opEq(t.rock, 5, f, l, A); opEq(t.pit, 2, f, l, B); opAnd(A, B, l); s += opSum(t.tonnes, f, l, A); } return s; }
    var ways = [['Interpreter', function () { return interp(T, n); }, 'looks at the plan again for every row'], ['Compiled', function () { return compiled(T.rock, T.pit, T.tonnes, n); }, 'one loop written for this query'], ['Vectorized', function () { return vector(T, n); }, 'ready-made operators, 1,024 values at a time']], times = [0, 0, 0];
    function paint() { var max = Math.max.apply(null, times.concat(.001)); box.innerHTML = ways.map(function (w, i) { return '<li class="meter"><b>' + w[0] + '</b><span class="bar"><i style="transform:scaleX(' + times[i] / max + ')"></i></span><small>' + (times[i] ? '<b>' + num(times[i], times[i] < 10 ? 2 : 1) + ' ms</b>, ' : '') + w[2] + '</small></li>'; }).join(''); }
    function race() {
      if (busy) return; busy = true; go.disabled = true; say.put('Building ' + CL.short(n) + ' rows and racing.');
      setTimeout(function () { T = table(n); var sums = [], i = 0; (function next() { if (i >= 3) { busy = false; go.disabled = false; paint(); var best = Math.min(times[1], times[2]); say.put('All three got the same answer, <b>' + num(sums[0]) + ' tonnes</b>. The interpreter took ' + num(times[0] / best, 1) + ' times as long as the quickest. ' + (times[1] <= times[2] ? 'Compiled won here' : 'Vectorized won here') + ', but your browser compiles everything a little anyway, and this code can\'t use SIMD. Real engines gain more from both.'); T = null; return; } var runs = []; for (var k = 0; k < 5; k++) { var a = performance.now(); sums[i] = ways[i][1](); runs.push(performance.now() - a); } runs.sort(function (x, y) { return x - y; }); times[i] = Math.max(.01, runs[2]); i++; paint(); setTimeout(next, 30); })(); }, 40);
    }
    var go = CL.btn('Race', race, 'go');
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [CL.pick('Rows', [['100000', '100,000'], ['1000000', '1 million'], ['4000000', '4 million']], '1000000', function (v) { n = +v; times = [0, 0, 0]; paint(); say.put('Set to ' + CL.short(n) + ' rows. Press Race.'); }), h('div', { class: 'btns' }, [go])]), h('div', { class: 'stage' }, [box, say, h('details', null, [h('summary', null, 'See the code the "compiler" wrote'), h('pre', null, code)])])])]);
    paint();
  });

  /* ---------- data cube ---------- */
  CL.bench('cube', 'Answers made in advance', 'ask all five questions and compare the reads. Then add a truckload and count the cells that must change.', function (host, put) {
    var raw = E.hauls(2000, 31).map(function (r) { r.day = 1 + (r.day - 1) % 5; return r; }), lit = {}, fresh = {}, say = CL.say('Every cell is a sum over many of the 2,000 truckloads. The edges are sums of sums.'), grid = h('div', { class: 'cells' }), nums = CL.nums([['c', 'read from the cube'], ['r', 'read from raw rows'], ['w', 'cells updated']]), r = E.rng(3);
    function sum(d, p) { return raw.reduce(function (s, x) { return s + ((!d || x.day === d) && (p < 0 || x.pit === p) ? x.tonnes : 0); }, 0); }
    var C = {}; function build() { for (var d = 0; d <= 5; d++) for (var p = -1; p < 4; p++) C[d + '.' + p] = sum(d, p); } build();
    function paint() { grid.style.gridTemplateColumns = 'minmax(52px,.8fr) repeat(5, minmax(0,1fr))'; var s = '<div class="cell hd">Tonnes</div>' + E.PITS.map(function (p) { return '<div class="cell hd">' + p + '</div>'; }).join('') + '<div class="cell hd">All</div>'; for (var d = 1; d <= 6; d++) { var dd = d === 6 ? 0 : d; s += '<div class="cell hd">' + (dd ? 'Day ' + dd : 'All') + '</div>'; [0, 1, 2, 3, -1].forEach(function (p) { var k = dd + '.' + p; s += '<div class="cell' + (p < 0 || !dd ? ' sum' : '') + (lit[k] ? ' lit' : '') + (fresh[k] ? ' new' : '') + '">' + num(C[k]) + '</div>'; }); } grid.innerHTML = s; }
    function askc(d, p, t) { lit = {}; fresh = {}; lit[d + '.' + p] = 1; nums.put({ c: '1 cell', r: 0, w: 0 }); say.put(t + ': <b>' + num(C[d + '.' + p]) + ' tonnes</b>. One cell, instead of ' + num(raw.length) + ' rows.'); paint(); }
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [h('div', { class: 'btns' }, [CL.btn('Day 2 at Corrie', function () { askc(2, 2, 'Day 2 at Corrie'); }), CL.btn('Brenna, all days', function () { askc(0, 1, 'Brenna, all days'); }), CL.btn('Day 4, all pits', function () { askc(4, -1, 'Day 4, all pits'); }), CL.btn('Everything', function () { askc(0, -1, 'Everything'); }), CL.btn('The median load', function () { lit = {}; fresh = {}; var t = raw.map(function (x) { return x.tonnes; }).sort(function (a, b) { return a - b; }), m = t[Math.floor(t.length / 2)]; nums.put({ c: 'no use', r: num(raw.length), w: 0 }); say.put('The cube doesn\'t know. To find the middle load you need every single weight, and only sums were kept. Back to the raw data: <b>' + num(raw.length) + ' rows</b> read, and the answer is ' + m + ' tonnes. That is why you keep the raw rows.'); paint(); }, 'quiet')]), h('div', { class: 'btns' }, [CL.btn('A new truckload arrives', function () { var x = { day: 1 + Math.floor(r() * 5), pit: Math.floor(r() * 4), rock: 0, truck: 1, tonnes: 8 + Math.floor(r() * 24) }; raw.push(x); lit = {}; fresh = {}; [[x.day, x.pit], [x.day, -1], [0, x.pit], [0, -1]].forEach(function (k) { fresh[k.join('.')] = 1; C[k.join('.')] += x.tonnes; }); nums.put({ c: 0, r: 0, w: 4 }); say.put(x.tonnes + ' tonnes from ' + E.PITS[x.pit] + ' on day ' + x.day + '. One row to store, and <b>four cells</b> to correct. Every extra dimension makes that worse.'); paint(); }, 'go')])]), h('div', { class: 'stage' }, [grid, nums, say])])]);
    paint();
  });
})();
