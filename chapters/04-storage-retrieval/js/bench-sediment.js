/* Core Log benches: lsm, merge, bloom, race, flash, amp, bench */
(function () {
  'use strict';
  var CL = window.CL, E = CL.E, h = CL.h, num = CL.num;
  var KEYS = ['agate', 'beryl', 'chalk', 'flint', 'galena', 'jasper', 'mica', 'opal', 'pyrite', 'quartz', 'topaz', 'zircon'];
  var BANDS = ['#f2c230', '#45bdb6', '#f09aa0', '#b9a1dd', '#8fbf5a', '#e39a5c'];

  /* ---------- LSM tree ---------- */
  CL.bench('lsm', 'Let it settle', 'write until the pool of six is full and settles. Delete opal, then look it up. Then merge the newest two layers, and after that all of them, and see when opal\'s marker finally disappears.', function (host, put) {
    var T = new E.LSM({ mem: 6, block: 3 }), r = E.rng(31), look = null, step = 99, last = '', down = false;
    ['opal', 'agate', 'topaz', 'flint', 'mica', 'zircon', 'opal', 'beryl', 'quartz', 'jasper', 'flint', 'chalk', 'galena', 'agate'].forEach(function (k) { T.set(k, 1 + Math.floor(r() * 80)); });
    var sel = h('select', { 'aria-label': 'Item' }, KEYS.concat(['jade']).map(function (k) { return h('option', { value: k }, k === 'jade' ? 'jade (never stored)' : k); })); sel.value = 'opal';
    var nums = CL.nums([['l', 'layers on disk'], ['b', 'blocks read by last lookup'], ['u', 'your writes'], ['d', 'entries written to disk']]), say = CL.say('Newest on top. Entries are sorted inside every layer, and each layer is cut into blocks of three.');
    function paint(b) { nums.put({ l: T.segs.length, b: b || 0, u: T.userWrites, d: T.diskWrites }); pic.paint(); }
    function guard() { if (!down) return false; say.put('The database is down. Press Restart first.'); return true; }
    function after(res, msg) {
      look = null; if (res.flushed) { msg += ' The pool was full, so it was written out as <b>layer ' + res.flushed.id + '</b>, already sorted.' + (T.opt.wal ? ' Its part of the log was thrown away.' : ''); if (T.segs.length >= 6) { var c = T.compact(); msg += ' Six layers is a lot to search, so the background job merged them into one and dropped ' + c.dropped + ' outdated entries.'; } }
      say.put(msg); paint();
    }
    function write() { if (guard()) return; var k = sel.value, v = 1 + Math.floor(r() * 80); last = k; after(T.set(k, v), 'Wrote ' + k + ' = ' + v + ' into the pool' + (T.opt.wal ? ' and added it to the log' : ' and nowhere else') + '. No file was searched or changed.'); }
    function del() { if (guard()) return; var k = sel.value; last = k; after(T.del(k), 'Deleting ' + k + ' wrote a <b>marker</b>, drawn with a cross. Older copies are still down there.'); }
    function find() {
      if (guard()) return; var k = sel.value, g = T.get(k); look = g; last = k; step = 0; paint(g.blocks);
      var bits = [], skipped = g.trace.filter(function (t) { return t.bloom === 'no'; }).length, falsey = g.trace.filter(function (t) { return t.bloom === 'maybe' && !t.hit && T.opt.bloom; }).length;
      if (g.inMem) bits.push(g.tomb ? 'The newest thing known about ' + k + ' is a delete marker, right there in the pool. Not found.' : 'It was still in the pool, so no file was opened.');
      else { bits.push(g.hit ? 'Found <b>' + k + ' = ' + g.hit.v + '</b> in layer ' + g.trace[g.trace.length - 1].seg + ' and stopped there.' : g.tomb ? 'Met the delete marker in layer ' + g.trace[g.trace.length - 1].seg + ' and stopped. Not found.' : k + ' is nowhere, and it took a check of every layer to be sure.'); if (skipped) bits.push(skipped + ' layer' + (skipped > 1 ? 's' : '') + ' skipped by a Bloom filter (the next layer of this site explains how).'); if (falsey) bits.push(falsey + ' block' + (falsey > 1 ? 's' : '') + ' read for nothing.'); }
      say.put(bits.join(' '));
      CL.ease(Math.max(1, g.trace.length) * 260, function (t) { step = t * (g.trace.length + .01); pic.paint(); });
    }
    function merge(n) { if (guard()) return; look = null; if (T.segs.length < 2) { say.put('There is only one layer. Write some more first.'); return; } var c = T.compact(0, n); paint(); say.put('Merged ' + c.inputs.length + ' layers into ' + (c.output ? 'layer ' + c.output.id : 'nothing, because everything was deleted') + ' and dropped <b>' + c.dropped + '</b> outdated ' + (c.dropped === 1 ? 'entry' : 'entries') + '. ' + (c.oldest ? 'The oldest layer took part, so delete markers could go too.' : 'Older layers lie below, so delete markers had to be kept.')); }
    var bang = CL.btn('Crash', function () {
      if (!down) { var n = T.crash(); down = true; look = null; bang.firstChild.textContent = 'Restart'; paint(); say.put('Power gone. The pool was only in memory, and its ' + n + ' entries went with it. The layers are on disk and don\'t mind.'); }
      else { down = false; bang.firstChild.textContent = 'Crash'; var m = T.opt.wal ? T.recover() : 0; paint(); say.put(T.opt.wal ? 'Replayed ' + m + ' records from the log. <b>The pool is back as it was.</b>' : '<b>Those writes are lost.</b> There was no log to replay.'); }
    }, 'quiet');
    var pic = CL.draw('o1', function (el, w) {
      var cols = w < 540 ? 3 : 6, cw = Math.min(122, (w - 16) / cols), rh = 30, y = 0, s = '';
      function cells(list, y0, ink, seg) {
        return list.map(function (e, i) {
          var x = 10 + (i % cols) * cw, yy = y0 + Math.floor(i / cols) * rh, on = e.k === last, t = e.k + (e.del ? '' : ' ' + e.v), head = seg && i % T.opt.block === 0;
          return '<path d="' + CL.cut(x, yy, cw - 6, rh - 5, e.seq + 3, 1.6) + '" fill="' + (on ? '#fff' : 'rgba(255,255,255,' + (ink === '#fff' ? '.16' : '.42') + ')') + '"/>' + (head ? '<rect x="' + x + '" y="' + yy + '" width="5" height="' + (rh - 5) + '" fill="#17182b"/>' : '') + '<text x="' + (x + 9) + '" y="' + (yy + 18) + '" font-size="15" fill="' + (on ? '#17182b' : ink) + '"' + (e.del ? ' text-decoration="line-through"' : '') + '>' + t + '</text>' + (e.del ? '<path d="M' + (x + cw - 22) + ' ' + (yy + 7) + 'l10 10m0 -10l-10 10" stroke="#a32b19" stroke-width="3"/>' : '');
        }).join('');
      }
      var pr = Math.max(1, Math.ceil(6 / cols)), ph = pr * rh + 40;
      s += '<polygon points="' + CL.poly(CL.wave(w, 8, 5, 8).concat([[w, ph], [0, ph]])) + '" fill="#1d6fa3"/><text x="10" y="27" font-size="15" fill="#fff">' + (down ? 'Memory: empty, the machine is off' : 'Pool in memory, ' + T.mem.length + ' of 6') + '</text>' + cells(T.mem, 35, '#fff');
      y = ph + 6;
      s += '<text x="10" y="' + (y + 16) + '" font-size="15" fill="#b9c8ee">' + (T.opt.wal ? 'Log on disk: ' + (T.log.length ? CL.esc(T.log.map(function (e) { return e.k; }).join(', ')).slice(0, Math.floor(w / 7.6) - 14) : 'empty, everything has settled') : 'No log. A crash loses the pool.') + '</text>'; y += 26;
      T.segs.forEach(function (g, gi) {
        var rows = Math.ceil(g.entries.length / cols), hh = rows * rh + 32, tr = look && look.trace[gi], shown = tr && step >= gi + .4, col = BANDS[g.id % BANDS.length], a = CL.wave(w, y + 4, 4, g.id * 5, 16), b = CL.wave(w, y + hh + 3, 4, g.id * 5 + 2, 16).reverse();
        var note = !shown ? '' : tr.bloom === 'no' ? 'skipped, surely not here' : tr.hit ? (tr.hit.del ? 'found the marker' : 'found') : tr.read ? 'read block ' + (tr.block + 1) + ', not there' : 'starts after this key';
        s += '<polygon points="' + CL.poly(a.concat(b)) + '" fill="' + col + '"' + (shown && tr.hit ? ' stroke="#fff" stroke-width="4"' : '') + '/><text x="10" y="' + (y + 22) + '" font-size="15" fill="#17182b">Layer ' + g.id + (gi === 0 && w > 460 ? ', newest' : gi === T.segs.length - 1 && w > 460 ? ', oldest' : '') + '</text><text x="' + (w - 10) + '" y="' + (y + 22) + '" text-anchor="end" font-size="15" fill="#17182b">' + note + '</text>';
        if (shown && tr.read) s += '<rect x="' + (7 + (tr.from % cols) * cw) + '" y="' + (y + 28 + Math.floor(tr.from / cols) * rh) + '" width="' + (Math.min(T.opt.block, g.entries.length - tr.from, cols - tr.from % cols) * cw) + '" height="' + (rh - 1) + '" fill="none" stroke="#17182b" stroke-width="3"/>';
        s += cells(g.entries, y + 30, '#17182b', true); y += hh + 2;
      });
      el.innerHTML = '<svg width="' + w + '" height="' + (y + 10) + '">' + s + '</svg>';
    }, 'A cross-section: the memtable pool on top and sorted layers beneath, newest first');
    put([h('div', { class: 'b-grid mix' }, [h('div', { class: 'ctl' }, [h('label', { class: 'f o2' }, [h('span', null, 'Item'), sel]), h('div', { class: 'btns o2' }, [CL.btn('Write', write, 'go'), CL.btn('Delete', del), CL.btn('Look up', find)]), h('div', { class: 'btns o2' }, [CL.btn('Write 5 more', function () { if (guard()) return; var res = { flushed: null }; for (var i = 0; i < 5; i++) { last = KEYS[Math.floor(r() * 12)]; var x = T.set(last, 1 + Math.floor(r() * 80)); if (x.flushed) res = x; } after(res, 'Five more writes, in whatever order they came.'); }), CL.btn('Merge newest 2', function () { merge(2); }), CL.btn('Merge all', function () { merge(T.segs.length); })]), h('div', { class: 'btns' }, [bang]), CL.toggle('Keep a log on disk', true, function (v) { T.opt.wal = v; if (!v) T.log = []; else T.log = T.mem.slice(); paint(); }), CL.toggle('Bloom filters', true, function (v) { T.opt.bloom = v; look = null; paint(); })]), (say.classList.add('o3'), h('div', { class: 'stage' }, [pic, nums, say, h('p', { class: 'note' }, 'A dark edge marks the first key of each block. Only those keys go in the sparse index.')]))])]);
    paint();
  });

  /* ---------- merge by hand ---------- */
  var puzzle = 0;
  CL.bench('merge', 'Be the compaction job', 'tap entries in the order they should be copied to the merged file. Always take the smallest key left; on a tie, the newest layer wins.', function (host, put) {
    var r = E.rng(401 + puzzle), runs = [[], [], []], at = [0, 0, 0], out = [], slips = 0, box = h('div', { class: 'runs' }), res = h('div', { class: 'chips' }), say = CL.say('The oldest layer is part of this merge, so delete markers can go as well.');
    var pool = KEYS.slice().sort(function () { return r() - .5; }), share = pool.slice(0, 3);
    runs.forEach(function (run, i) { var ks = share.filter(function (_, j) { return i !== (j + puzzle) % 3; }).concat(pool.slice(3 + i * 2, 5 + i * 2)); run.push.apply(run, ks.sort().map(function (k) { return { k: k, v: 1 + Math.floor(r() * 60), del: false, gone: '' }; })); });
    var firstDel = runs[0].filter(function (e) { return share.indexOf(e.k) >= 0; })[0]; if (firstDel) firstDel.del = true;
    function heads() { return runs.map(function (run, i) { return run[at[i]]; }); }
    function best() { var b = null; heads().forEach(function (e, i) { if (e && (!b || e.k < b.k)) b = { k: e.k, i: i }; }); return b; }
    function take(b) { var e = runs[b.i][at[b.i]], old = 0; runs.forEach(function (run, i) { if (run[at[i]] && run[at[i]].k === b.k) { if (i !== b.i) old++; run[at[i]].gone = i === b.i ? (e.del ? 'dropped' : 'copied') : 'outdated'; at[i]++; } }); if (!e.del) out.push(e); return { e: e, old: old }; }
    function tap(ri, ei) {
      var e = runs[ri][ei], b = best(); if (e.gone || !b) return;
      if (ei !== at[ri]) { slips++; say.put('Layers are read from the top down. In that layer, <b>' + runs[ri][at[ri]].k + '</b> comes before ' + e.k + '.'); return; }
      if (e.k !== b.k) { slips++; say.put('<b>' + b.k + '</b> is still waiting in another layer and sorts before ' + e.k + '. Copy ' + e.k + ' now and the output is out of order.'); return; }
      if (ri !== b.i) { slips++; say.put('Right key, wrong copy. A newer layer also has ' + e.k + ', and its version is the one that counts.'); return; }
      var t = take(b); say.put(t.e.del ? 'The newest word on ' + e.k + ' is a delete. Nothing is copied, and ' + (t.old ? 'the older copy goes too.' : 'the marker goes too.') : 'Copied ' + e.k + ' = ' + e.v + '.' + (t.old ? ' The older ' + (t.old > 1 ? 'copies are' : 'copy is') + ' dropped.' : '')); paint([ri, ei]);
    }
    function paint(focusAt) {
      box.innerHTML = ''; runs.forEach(function (run, i) { box.appendChild(h('div', { class: 'run' }, [h('h4', null, ['Newest', 'Middle', 'Oldest'][i])].concat(run.map(function (e, j) { var b = h('button', { type: 'button', class: 'chip' + (e.gone ? ' gone' : ''), style: '--cc:' + ['#f2c230', '#45bdb6', '#f09aa0'][i] + ';--ci:#17182b', on: { click: function () { tap(i, j); } } }, e.del ? '× ' + e.k : e.k + ' ' + e.v); b.setAttribute('aria-label', e.k + (e.del ? ', delete marker' : ', value ' + e.v) + (e.gone ? ', ' + e.gone : '')); if (e.gone) b.setAttribute('aria-disabled', 'true'); return b; })))); });
      if (focusAt) CL.$$('.run', box)[focusAt[0]].querySelectorAll('.chip')[focusAt[1]].focus({ preventScroll: true });
      res.innerHTML = out.length ? out.map(function (e) { return '<span class="chip">' + e.k + ' ' + e.v + '</span>'; }).join('') : '<span class="chip off">nothing yet</span>';
      if (!best()) say.put('<b>Merged.</b> ' + runs[0].concat(runs[1], runs[2]).length + ' entries became ' + out.length + ', sorted, one per key' + (slips ? ', after ' + slips + ' wrong turn' + (slips > 1 ? 's' : '') : ', without a single wrong turn') + '. You only ever looked at three entries at once. That is why merging huge files needs so little memory.');
    }
    put([box, h('h4', null, 'Merged file'), res, say, h('div', { class: 'btns' }, [CL.btn('Take one for me', function () { var b = best(); if (!b) return; var t = take(b); say.put('Smallest key left: <b>' + b.k + '</b>, from the newest layer that has it.' + (t.e.del ? ' It is a delete marker, so nothing is copied.' : '')); paint(); }), CL.btn('New layers', function () { puzzle++; CL.benches.merge(); }, 'quiet')])]);
    paint();
  });

  /* ---------- Bloom filter ---------- */
  CL.bench('bloom', 'Ask the filter', 'the file holds five minerals. Test one that is in it and one that isn\'t. Then hunt for a false positive, and add more keys to see why a crowded filter is a poor one.', function (host, put) {
    var B = new E.Bloom(32, 3), inside = {}, last = [], bpk = 6, more = ['jade', 'talc', 'onyx', 'mica', 'jet', 'topaz', 'galena', 'marl', 'spinel', 'azurite'], tries = ['amber', 'ruby', 'pearl', 'lapis', 'halite', 'gypsum', 'borax', 'coral', 'schist', 'gneiss', 'dolomite', 'epidote', 'kyanite', 'olivine', 'rutile', 'scoria', 'pumice', 'tuff', 'zeolite', 'barite', 'cobalt', 'nickel', 'sulfur', 'cinnabar', 'hematite', 'apatite', 'bauxite', 'calcite'], ti = 0;
    function add(k) { B.add(k); inside[k] = 1; } ['agate', 'flint', 'opal', 'quartz', 'zircon'].forEach(add);
    var inp = h('input', { type: 'text', value: 'opal', maxlength: 12, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), say = CL.say('Thirty-two bits, three hash functions per key.'), held = h('p', { class: 'note' });
    function paint() { pic.paint(); held.textContent = 'In the file: ' + Object.keys(inside).join(', ') + '. Bits set: ' + B.bits.reduce(function (a, b) { return a + b; }, 0) + ' of 32.'; }
    function test(k) { k = (k || inp.value).trim().toLowerCase(); if (!k) return; inp.value = k; last = B.spots(k); var m = B.maybe(k); paint(); var z = last.filter(function (i) { return !B.bits[i]; }).length; say.put(CL.esc(k) + ' points at bits ' + last.join(', ') + '. ' + (m ? (inside[k] ? 'All are 1, so <b>maybe</b>. Reading the block confirms it is there.' : 'All are 1, but only because other keys set them. A <b>false positive</b>: one block read for nothing, and still the right answer in the end.') : (z === 1 ? 'One of them is' : z + ' of them are') + ' 0, so it was <b>definitely never added</b>. The file stays closed.')); }
    var pic = CL.draw('', function (el, w) {
      var cols = w < 560 ? 8 : 16, c = Math.min(58, w / cols), s = '';
      for (var i = 0; i < 32; i++) { var x = (i % cols) * c, y = Math.floor(i / cols) * c, on = B.bits[i], hit = last.indexOf(i) >= 0; s += '<path d="' + CL.cut(x + 4, y + 4, c - 8, c - 8, i + 2, 2) + '" fill="' + (on ? '#42101f' : '#f8d5cf') + '"' + (hit ? ' stroke="' + (on ? '#e0ab17' : '#a82a45') + '" stroke-width="5"' : '') + '/><text x="' + (x + c / 2) + '" y="' + (y + c / 2 + (c < 50 ? 0 : 3)) + '" text-anchor="middle" font-size="' + (c < 50 ? 16 : 18) + '" fill="' + (on ? '#fff' : '#42101f') + '">' + on + '</text><text x="' + (x + c / 2) + '" y="' + (y + c - (c < 50 ? 7 : 9)) + '" text-anchor="middle" font-size="12" fill="' + (on ? '#f8d5cf' : '#73384a') + '">' + i + '</text>'; }
      el.innerHTML = '<svg width="' + w + '" height="' + (32 / cols * c + 2) + '">' + s + '</svg>';
    }, 'Thirty-two numbered bits');
    var rate = CL.say(), field = CL.draw('', function (el, w) {
      var c = w < 500 ? 8 : 11, cols = Math.floor(w / c), s = '', k = E.bestK(bpk), fp = 0, b = new E.Bloom(Math.round(bpk * 1000), k); for (var q = 0; q < 1000; q++) b.add('in' + q);
      for (var i = 0; i < 1000; i++) { var bad = b.maybe('out' + i), x = (i % cols) * c, y = Math.floor(i / cols) * c; if (bad) fp++; s += bad ? '<rect x="' + x + '" y="' + y + '" width="' + (c - 1) + '" height="' + (c - 1) + '" fill="#a82a45"/>' : '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (c - 5) + '" height="' + (c - 5) + '" fill="#e9bdb5"/>'; }
      el.innerHTML = '<svg width="' + w + '" height="' + Math.ceil(1000 / cols) * c + '">' + s + '</svg>';
      rate.put('1,000 keys in the filter, then 1,000 questions about keys that aren\'t. <b>' + fp + ' wrong maybes</b> (theory says about ' + num(E.bloomRate(bpk, k) * 1000, 1) + '), using ' + k + ' hash function' + (k > 1 ? 's' : '') + ' and ' + num(bpk * 1000 / 8 / 1000, 1) + ' KB in total.');
    }, 'One square per question; large dark squares are false positives');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') test(); });
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [h('label', { class: 'f' }, [h('span', null, 'Mineral'), inp]), h('div', { class: 'btns' }, [CL.btn('Is it in the file?', function () { test(); }, 'go'), CL.btn('Hunt a false positive', function () { for (var i = 0; i < 400; i++) { var k = tries[(ti + i) % tries.length] + (i >= tries.length ? Math.floor(i / tries.length) : ''); if (!inside[k] && B.maybe(k)) { ti = (ti + i + 1) % tries.length; test(k); return; } } say.put('None of 400 names slipped through. The filter still has plenty of room.'); }), CL.btn('Add another key', function () { var k = more.shift(); if (!k) { say.put('That is fifteen keys in 32 bits, about two bits each. Nearly every answer is maybe now. Press Reset to start over.'); return; } add(k); last = B.spots(k); inp.value = k; paint(); say.put('Added ' + k + ' and set bits ' + last.join(', ') + '. A bit that was already 1 stays 1.'); }, 'quiet')])]), h('div', { class: 'stage' }, [pic, held, say])]), h('h4', null, 'How many bits does it take?'), h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [CL.slider('Bits per key', 2, 16, 1, 6, String, function (v) { bpk = v; field.paint(); })]), h('div', { class: 'stage' }, [field, rate])])]);
    paint();
  });

  /* ---------- compaction race ---------- */
  CL.bench('race', 'Same writes, two strategies', 'press Run and watch both digest the same stream of writes. Then raise the overwrite slider and run again.', function (host, put) {
    var hot = 0, GOAL = 24000, K = 4000, a, b, r, on = false, raf = 0, seen = true, say = CL.say('The first 1,500 writes are in. 22,500 are waiting.');
    var tab = h('div', { class: 'tbl' }), go = CL.btn('Run', function () { if (on) stop(); else { if (!a || a.user >= GOAL) fresh(); on = true; go.firstChild.textContent = 'Pause'; loop(); } }, 'go');
    function fresh() { a = new E.Compactor('tiered'); b = new E.Compactor('leveled'); r = E.rng(77); feed(1500); paint(); }
    function stop() { on = false; cancelAnimationFrame(raf); go.firstChild.textContent = 'Run'; }
    function feed(n) { for (var i = 0; i < n && a.user < GOAL; i++) { var k = r() < hot ? Math.floor(r() * K * .02) * 47 % K : Math.floor(r() * K); a.write(k); b.write(k); } }
    function loop() { if (!on) return; if (CL.still.matches) feed(GOAL); else if (seen && !document.hidden) feed(96); paint(); if (a.user >= GOAL) { stop(); done(); return; } raf = requestAnimationFrame(loop); }
    function done() { var x = a.stats(), y = b.stats(); say.put('Leveled rewrote <b>' + num(y.writeAmp / x.writeAmp, 1) + ' times</b> as much. In return, a read has ' + y.files + ' places to check, not ' + x.files + ', and the disk holds ' + num(y.space, 1) + ' entries for each one you still need, not ' + num(x.space, 1) + '. ' + (hot > .5 ? 'With so many overwrites, leveled got a lot cheaper: old versions vanish near the top.' : 'Now try a high share of overwrites.')); }
    function paint() {
      var x = a.stats(), y = b.stats();
      tab.innerHTML = '<table><thead><tr><th>After ' + num(a.user) + ' writes</th><th>Size-tiered</th><th>Leveled</th></tr></thead><tbody>' + [['Written to disk per write', x.writeAmp, y.writeAmp, 1], ['Places a read may check', x.files, y.files, 0], ['Entries stored per live entry', x.space, y.space, 1], ['Same, at the worst moment', x.peak, y.peak, 1], ['Biggest single merge, entries', x.big, y.big, 0]].map(function (l) { var p = +num(l[1], l[3]).replace(/,/g, ''), q = +num(l[2], l[3]).replace(/,/g, ''), better = p === q ? 0 : p < q ? 1 : 2; return '<tr><th>' + l[0] + '</th><td>' + (better === 1 ? '<b>' : '') + num(l[1], l[3]) + (better === 1 ? '</b> (better)' : '') + '</td><td>' + (better === 2 ? '<b>' : '') + num(l[2], l[3]) + (better === 2 ? '</b> (better)' : '') + '</td></tr>'; }).join('') + '</tbody></table>';
      pic.paint();
    }
    var pic = CL.draw('', function (el, w) {
      if (!a) return; var two = w > 560, pw = two ? (w - 36) / 2 : w, H = 214, s = '', max = 4200;
      s += '<text x="0" y="17" font-size="17" fill="#f2f5f7">Size-tiered: ' + a.runs.length + ' files</text>';
      var y = 28, rh = Math.min(26, 176 / Math.max(5, a.runs.length));
      a.runs.forEach(function (run) { var ww = Math.max(5, pw * Math.sqrt(run.keys.length / max)); s += '<path d="' + CL.cut(0, y, Math.min(pw, ww), rh - 3, run.gen + 3, 1) + '" fill="' + BANDS[run.gen % 6] + '"/>' + (rh > 17 && ww > 60 ? '<text x="8" y="' + (y + rh / 2 + 4) + '" font-size="13" fill="#17182b">' + num(run.keys.length) + '</text>' : ''); y += rh; });
      var X = two ? pw + 36 : 0, Y = two ? 0 : H; s += '<text x="' + X + '" y="' + (Y + 17) + '" font-size="17" fill="#f2f5f7">Leveled: ' + b.levels.reduce(function (n, l) { return n + l.length; }, 0) + ' small files</text>'; y = Y + 28;
      b.levels.forEach(function (lv, i) { if (i && !lv.length) return; s += '<text x="' + X + '" y="' + (y + 19) + '" font-size="15" fill="#bcc8d1">L' + i + '</text>'; var fw = pw - 34, one = i === 0 ? fw / 4 : 0; lv.forEach(function (f, j) { var x0 = i === 0 ? j * one : f[0] / K * fw, x1 = i === 0 ? x0 + one - 4 : f[f.length - 1] / K * fw; s += '<rect x="' + (X + 34 + x0) + '" y="' + y + '" width="' + Math.max(1.6, x1 - x0 - 1) + '" height="28" fill="' + BANDS[i % 6] + '"' + (j % 2 && i ? ' opacity=".72"' : '') + '/>'; }); y += 42; });
      if (b.user) s += '<text x="' + (X + 34) + '" y="' + (y + 12) + '" font-size="14" fill="#bcc8d1">From L1 down, left to right is the key range.</text>';
      el.innerHTML = '<svg width="' + w + '" height="' + (two ? H : H * 2) + '">' + s + '</svg>';
    }, 'Files kept by each strategy');
    host.stop = stop; CL.visible(host, function () { seen = true; }, function () { seen = false; });
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [CL.slider('Writes to the same few keys', 0, .95, .05, 0, function (v) { return num(v * 100) + '%'; }, function (v) { hot = v; stop(); fresh(); say.put('Fresh start with ' + num(v * 100) + '% of writes going to a few hot keys. Press Run.'); }), h('div', { class: 'btns' }, [go, CL.btn('Skip to the end', function () { stop(); if (a.user >= GOAL) fresh(); feed(GOAL); paint(); done(); }, 'quiet')])]), h('div', { class: 'stage' }, [pic, tab, say])])]);
    fresh();
  });

  /* ---------- flash drive ---------- */
  CL.bench('flash', 'Two drives, same amount of data', 'press Write a few times. Both drives get the same number of pages. One gets scattered page updates, as from a B-tree; the other gets whole files, as from an LSM-tree.', function (host, put) {
    var A, B, r, say = CL.say(), na = CL.nums([['h', 'pages you wrote'], ['m', 'pages the drive copied'], ['e', 'blocks erased']]), nb = CL.nums([['h', 'pages you wrote'], ['m', 'pages the drive copied'], ['e', 'blocks erased']]), busy = false;
    function fresh() { A = new E.Flash({ blocks: 20 }); B = new E.Flash({ blocks: 20 }); r = E.rng(19); var i; for (i = 0; i < A.logical; i++) { A.write(i); B.write(i); } [A, B].forEach(function (d) { d.host = d.moved = d.erases = 0; }); say.put('Both drives are 80% full. Bright squares are live pages, crossed ones are outdated, dark ones are free.'); paint(); }
    function feed(n) { for (var i = 0; i < n; i++) A.write(Math.floor(r() * A.logical)); for (i = 0; i < n / 16; i++) { var f = Math.floor(r() * B.logical / 16); for (var p = 0; p < 16; p++) B.write(f * 16 + p); } }
    function paint() { na.put({ h: num(A.host), m: num(A.moved), e: num(A.erases) }); nb.put({ h: num(B.host), m: num(B.moved), e: num(B.erases) }); pa.paint(); pb.paint(); }
    function map(D) { return function (el, w) {
      if (!D()) return; var d = D(), per = w > 420 ? 10 : 5, bw = w / per, c = Math.min(18, (bw - 7) / 4), rows = Math.ceil(d.o.blocks / per), s = '';
      for (var b = 0; b < d.o.blocks; b++) { var X = (b % per) * bw, Y = Math.floor(b / per) * (c * 4 + 10); s += '<rect x="' + X + '" y="' + Y + '" width="' + (c * 4 + 4) + '" height="' + (c * 4 + 4) + '" fill="' + (d.last && d.last.block === b ? '#f2c230' : '#3f0d06') + '"/>'; for (var p = 0; p < 16; p++) { var st = d.state[b * 16 + p], x = X + 2 + (p % 4) * c, y = Y + 2 + Math.floor(p / 4) * c; s += st === 1 ? '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="' + (c - 2) + '" height="' + (c - 2) + '" fill="#45bdb6"/>' : '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="' + (c - 2) + '" height="' + (c - 2) + '" fill="#6b2a20"/>' + (st === 2 ? '<path d="M' + (x + 3) + ' ' + (y + 3) + 'L' + (x + c - 3) + ' ' + (y + c - 3) + 'M' + (x + c - 3) + ' ' + (y + 3) + 'L' + (x + 3) + ' ' + (y + c - 3) + '" stroke="#f5c3b4" stroke-width="1.6"/>' : ''); } }
      el.innerHTML = '<svg width="' + w + '" height="' + rows * (c * 4 + 10) + '">' + s + '</svg>'; }; }
    var pa = CL.draw('', map(function () { return A; }), 'Drive with scattered writes'), pb = CL.draw('', map(function () { return B; }), 'Drive with whole-file writes');
    function run(n) { if (busy) return; busy = true; var left = n / 16; (function f() { var k = CL.still.matches ? left : Math.min(left, 2); feed(16 * k); left -= k; paint(); if (left > 0 && host.contains(pa)) requestAnimationFrame(f); else { busy = false; say.put('Scattered: the drive wrote <b>' + num(A.amp(), 1) + ' pages</b> for each page you asked for, because blocks it wanted to erase still held live pages. Whole files: <b>' + num(B.amp(), 1) + '</b>. When a file dies, its whole block dies with it.'); } })(); }
    put([h('div', { class: 'btns' }, [CL.btn('Write 320 pages', function () { run(320); }, 'go'), CL.btn('Write 3,200 pages', function () { run(3200); })]), h('div', { class: 'two' }, [h('div', { class: 'ctl' }, [h('h4', null, 'Scattered page updates'), pa, na]), h('div', { class: 'ctl' }, [h('h4', null, 'Whole files'), pb, nb])]), say]);
    fresh();
  });

  /* ---------- write amplification ---------- */
  CL.bench('amp', 'Count the copies', 'make the rows tiny, then huge. Then raise how many rows change on a page before it is written, which is what happens when inserts arrive in key order.', function (host, put) {
    var o = { row: 256, dirty: 2, lv: 4 }, box = h('ul', { class: 'meters' }), say = CL.say();
    function go() {
      var fit = Math.max(1, Math.floor(16384 / o.row)), d = Math.min(o.dirty, fit), x = E.writeAmp({ page: 16384, row: o.row, dirtyPerPage: d, levels: o.lv, perLevel: 4, keyBytes: 20 }), all = [['B-tree', x.btree, 'log, then a whole 16 KiB page'], ['LSM-tree, leveled', x.lsm, 'log, flush, then merges on ' + o.lv + ' levels'], ['LSM-tree, big values kept apart', x.separated, 'only keys and pointers take part in merges']], max = Math.max(all[0][1], all[1][1], all[2][1]);
      box.innerHTML = all.map(function (a) { return '<li class="meter"><b>' + a[0] + '</b><span class="bar"><i style="transform:scaleX(' + a[1] / max + ')"></i></span><small>' + num(a[1], 1) + ' bytes on disk per byte you write, about <b>' + num(500e6 / a[1] / o.row) + ' rows a second</b> on a 500 MB/s disk (' + a[2] + ')</small></li>'; }).join('');
      say.put(x.btree > x.lsm * 1.15 ? 'Few changes per page: the B-tree writes 16 KiB to save ' + num(d * o.row) + ' bytes. The LSM-tree comes out ahead.' : x.btree < x.lsm / 1.15 ? 'Many changes share each page write, so the <b>B-tree is cheaper here</b>. There is no winner for every workload.' : 'Close to a tie. The details of your workload would decide.');
    }
    put([h('div', { class: 'b-grid flip' }, [h('div', { class: 'ctl' }, [CL.slider('Row size', 5, 13, 1, 8, function (v) { return num(Math.pow(2, v)) + ' bytes'; }, function (v) { o.row = Math.pow(2, v); go(); }), CL.slider('Rows changed per page write', 0, 7, 1, 1, function (v) { return num(Math.pow(2, v)); }, function (v) { o.dirty = Math.pow(2, v); go(); }), CL.slider('LSM levels', 1, 6, 1, 4, String, function (v) { o.lv = v; go(); })]), h('div', { class: 'stage' }, [box, say])]), h('p', { class: 'note' }, 'Simplified: each level is assumed to rewrite an entry four times, compression is left out, and so are the B-tree\'s full-page log copies.')]);
    go();
  });

  /* ---------- benchmark stopped too early ---------- */
  CL.bench('bench', 'The benchmark that flattered', 'you load-test an empty LSM database. Stop after 30 seconds and read the report. Then drag the stop time to the right.', function (host, put) {
    var off = 120, stop = 30, nums = CL.nums([['rep', 'speed in your report'], ['real', 'speed after 15 minutes'], ['fl', 'files waiting in L0 at the end']]), say = CL.say();
    var pic = CL.draw('', function (el, w) {
      var d = E.loadTest(off, 900), H = 220, L = 46, W = w - L - 6, top = 14, bh = H - top - 34, m = 210; function X(t) { return L + W * t / 899; } function Y(v) { return top + bh * (1 - v / m); }
      var sm = d.map(function (_, i) { var a = d.slice(Math.max(0, i - 7), i + 8); return a.reduce(function (s, x) { return s + x.take; }, 0) / a.length; });
      var s = '<svg width="' + w + '" height="' + H + '">'; [0, 100, 200].forEach(function (v) { s += '<path d="M' + L + ' ' + Y(v) + 'H' + w + '" stroke="#fff5ef" stroke-opacity=".28"/><text x="' + (L - 8) + '" y="' + (Y(v) + 5) + '" text-anchor="end" font-size="14" fill="#f5c3b4">' + v + '</text>'; });
      s += '<path d="M' + X(0) + ' ' + Y(0) + sm.map(function (v, i) { return 'L' + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('') + 'L' + X(899) + ' ' + Y(0) + 'Z" fill="#45bdb6"/>';
      s += '<rect x="' + X(stop) + '" y="' + top + '" width="' + (X(899) - X(stop)) + '" height="' + bh + '" fill="#64170d" opacity=".62"/><path d="M' + X(stop) + ' ' + (top - 6) + 'V' + (top + bh + 6) + '" stroke="#f2c230" stroke-width="4"/>';
      s += '<path d="M' + L + ' ' + Y(off) + 'H' + w + '" stroke="#fff5ef" stroke-width="2" stroke-dasharray="7 6"/><text x="' + (w - 4) + '" y="' + (Y(off) - 7) + '" text-anchor="end" font-size="14" fill="#fff5ef">what your app sends, MB/s</text>';
      [0, 5, 10, 15].forEach(function (t) { s += '<text x="' + X(t * 60) + '" y="' + (H - 8) + '" text-anchor="' + (t === 15 ? 'end' : t ? 'middle' : 'start') + '" font-size="14" fill="#f5c3b4">' + t + ' min</text>'; }); el.innerHTML = s + '</svg>';
      function avg(a) { return a.reduce(function (n, x) { return n + x.take; }, 0) / a.length; }
      var rep = avg(d.slice(0, stop)), real = avg(d.slice(800)); nums.put({ rep: num(rep) + ' MB/s', real: num(real) + ' MB/s', fl: num(d[stop - 1].files) });
      say.put(rep > real * 1.3 ? 'Your report is <b>' + num(rep / real, 1) + ' times too good</b>. Early on nothing needed merging, so the whole disk was free for new writes. Later, merges take their share, and once too many files wait the engine holds your writes back.' : off < 35 ? 'At this pace merging keeps up, so a short test and a long one agree.' : 'Now the report is close to the truth, because the test ran long enough to include the merging.');
    }, 'Accepted write speed over fifteen minutes');
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [CL.slider('Stop the test after', 10, 890, 10, stop, function (v) { return v < 60 ? v + ' s' : num(v / 60, 1) + ' min'; }, function (v) { stop = v; pic.paint(); }), CL.slider('Your app sends', 20, 200, 10, off, function (v) { return v + ' MB/s'; }, function (v) { off = v; pic.paint(); })]), h('div', { class: 'stage' }, [pic, nums, say])]), h('p', { class: 'note' }, 'A made-up disk of 500 MB/s. The limits, 20 waiting files to slow writes and 36 to stop them, are RocksDB\'s defaults.')]);
  });
})();
