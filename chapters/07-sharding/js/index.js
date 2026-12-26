/* Stations 12 and 13: local and global indexes, the slowest shard, and a home-made index. */
(function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, J = 4, STUFF = ['cocoa', 'hazelnut', 'lemon', 'milk', 'mint', 'soy'], SEED = 17;

  App.add('s12', '#m-index', function (sel) {
    var type = 'local', lazy = true, rows, idx, queue = [], next, hot = {}, timer;
    var m = K.machine(sel, { name: 'Recall bench', first: true, reset: function () { type = 'local'; seg.set(type); lazy = true; lz.set(true); reset(); }, how: 'Run the recall with each kind of index, then add a batch with each. Count the shards that light up.', legend: 'Batches are placed by a hash of their number. Index entries read "ingredient: batch numbers". Batches with hazelnut are marked.' });
    var jars = el('div', { class: 'ix-jars' }), glob = el('div', { class: 'ix-glob' }), out = el('p', { class: 'ix-out' }); m.stage.append(el('div', { class: 'ix' }, [glob, jars]), out);
    var seg = K.seg({ label: 'Index', value: type, options: [{ v: 'local', t: 'Local' }, { v: 'global', t: 'Global' }], on: function (v) { type = v; reset(true); } });
    var lz = K.toggle({ label: 'Update the global index later, not at once', value: true, on: function (v) { lazy = v; if (!v) flush(); } });
    m.add(seg, lz, el('div', { class: 'btns span' }, [K.btn('Recall: hazelnut', function () { find(['hazelnut']); }), K.btn('Only hazelnut with milk', function () { find(['hazelnut', 'milk']); }), K.btn('Add a batch: hazelnut, milk, cocoa', add), K.btn('Swap hazelnut for soy in one batch', change, 'btn--plain')]));
    function jarOf(id) { return C.hash('batch-' + id, 4740) % J; }
    function termShard(t) { return C.hash(t, SEED) % J; }
    function has(r, t) { return r.has.indexOf(t) >= 0; }
    function uniq(x, i, a) { return a.indexOf(x) === i; }
    function reset(keep) {
      clearTimeout(timer); queue = []; hot = {};
      if (!keep) {
        // Sixteen recipes with one to three ingredients each, the same on every visit.
        rows = []; next = 1; var rnd = C.rng(141);
        while (rows.length < 16) { var pool = STUFF.slice(), r = { id: next++, has: [] }, n = 1 + Math.floor(rnd() * 3); while (r.has.length < n) r.has.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]); r.has.sort(); rows.push(r); }
      }
      rebuild(); draw(); m.read('Shards touched', '--'); m.read('Last action', 'none yet'); m.read('Entries sent over the network', '--'); out.textContent = '';
      m.say(type === 'local' ? 'Each jar keeps an index of its own batches, and knows nothing about the others.' : 'The index lives on four index shards of its own. A hash of the ingredient picks the shard, and each ingredient has one complete list.');
    }
    function rebuild() { idx = {}; rows.forEach(function (r) { r.has.forEach(function (t) { (idx[t] = idx[t] || []).push(r.id); }); }); }
    function flush() { queue.forEach(function (f) { f(); }); queue = []; draw(); }
    function pretty(n) { return n + (n === 1 ? ' shard' : ' shards'); }
    function find(want) {
      var real = rows.filter(function (r) { return want.every(function (t) { return has(r, t); }); }); hot = {};
      if (type === 'local') {
        for (var j = 0; j < J; j++) hot['j' + j] = 1; draw(want, real.map(function (r) { return r.id; }));
        var useful = real.map(function (r) { return jarOf(r.id); }).filter(uniq).length;
        result(J, 'search', real.length, 'good', 'Asked all 4 jars' + (useful < 4 ? ', although only ' + useful + ' had a match' : '') + ', and merged ' + real.length + ' results. ' + (want.length > 1 ? 'Each jar compares its own two lists, so nothing big crosses the network.' : 'With 400 jars it would ask 400.'), 'bad');
      } else {
        var lists = want.map(function (t) { return idx[t] || []; }), ids = lists.reduce(function (a, b) { return a.filter(function (x) { return b.indexOf(x) >= 0; }); }), shards = want.map(termShard).filter(uniq), fetch = ids.map(jarOf).filter(uniq), sent = shards.length > 1 ? Math.min(lists[0].length, lists[1].length) : 0;
        shards.forEach(function (s) { hot['g' + s] = 1; }); fetch.forEach(function (s) { hot['j' + s] = 2; }); draw(want, ids);
        var missing = real.filter(function (r) { return ids.indexOf(r.id) < 0; }).length, ghosts = ids.filter(function (i) { return !real.some(function (r) { return r.id === i; }); }).length;
        result(shards.length, 'search', sent + ids.length, shards.length === 1 ? 'good' : '', pretty(shards.length) + ' gave the list' + (want.length > 1 ? 's' + (sent ? ', and ' + sent + ' entries had to travel so they could be compared' : '') : '') + '. Fetching the full records then visits ' + fetch.length + (fetch.length === 1 ? ' jar.' : ' jars.') + (missing || ghosts ? ' <strong>The index is behind:</strong> ' + (missing ? missing + (missing === 1 ? ' batch is' : ' batches are') + ' missing from the recall' : '') + (missing && ghosts ? ', and ' : '') + (ghosts ? ghosts + (ghosts === 1 ? ' batch on the list no longer matches' : ' batches on the list no longer match') : '') + '.' : ''));
      }
    }
    function result(n, kind, sent, mood, msg, mood2) { m.read('Shards touched', kind === 'search' && type === 'global' ? n + ' for the list' : n, mood2 || mood); m.read('Last action', kind); m.read('Entries sent over the network', sent); m.say(msg); }
    function write(r, touched) {
      var j = jarOf(r.id); hot = {}; hot['j' + j] = 1;
      if (type === 'local') { rebuild(); draw(touched, [r.id]); result(1, 'write', 0, 'good', 'Only jar ' + j + ' was touched. Batch ' + r.id + ' and its ' + touched.length + ' index entries changed together, in one ordinary transaction.'); return; }
      var sh = touched.map(termShard).filter(uniq), apply = function () { rebuild(); };
      if (lazy) { queue.push(apply); draw(touched, [r.id]); m.say(''); clearTimeout(timer); timer = setTimeout(function () { sh.forEach(function (s) { hot['g' + s] = 1; }); flush(); m.say('The index caught up: ' + pretty(sh.length) + ' updated a few seconds after the record.'); }, 7000); }
      else { sh.forEach(function (s) { hot['g' + s] = 1; }); apply(); draw(touched, [r.id]); }
      result(1 + sh.length, 'write', touched.length, 'bad', 'Batch ' + r.id + ' is in jar ' + j + ', and its ' + touched.length + ' index entries belong on ' + pretty(sh.length) + ' more. ' + (lazy ? '<strong>Those are updated in about 7 seconds. Run the recall now</strong> and see what you get.' : 'All of them change in one distributed transaction, so the write waits for the slowest.'));
    }
    function add() { if (rows.length >= 24) { m.say('The bench is full. Press Reset for a clean one.'); return; } var r = { id: next++, has: ['cocoa', 'hazelnut', 'milk'] }; rows.push(r); write(r, r.has); }
    function change() { var r = rows.find(function (x) { return has(x, 'hazelnut') && !has(x, 'soy'); }); if (!r) { m.say('No batch left to change. Add one first.'); return; } r.has = r.has.filter(function (t) { return t !== 'hazelnut'; }).concat('soy').sort(); write(r, ['hazelnut', 'soy']); }
    function panel(map, want) { var ks = Object.keys(map).sort(); return ks.length ? ks.map(function (t) { return '<li' + (want.indexOf(t) >= 0 ? ' class="is-term"' : '') + '><b>' + t + ':</b> ' + (map[t].join(', ') || 'none') + '</li>'; }).join('') : '<li>empty</li>'; }
    function draw(want, ids) {
      want = want || []; ids = ids || []; jars.innerHTML = glob.innerHTML = ''; glob.hidden = type !== 'global'; lz.hidden = type !== 'global';
      for (var j = 0; j < J; j++) {
        var mine = rows.filter(function (r) { return jarOf(r.id) === j; }), chips = el('div', { class: 'ix-rows' }), loc = {};
        mine.forEach(function (r) { var c = el('span', { class: 'ix-row' + (ids.indexOf(r.id) >= 0 ? ' is-hit' : ''), title: r.has.join(', ') }, [Art.icon(r.id % 8, 26), el('span', { text: r.id })]); c.append(el('span', { class: 'vh', text: r.has.join(', ') })); if (has(r, 'hazelnut')) c.append(el('small', { 'aria-hidden': 'true', text: 'hazelnut' })); chips.append(c); r.has.forEach(function (t) { (loc[t] = loc[t] || []).push(r.id); }); });
        jars.append(el('div', { class: 'ix-j' + (hot['j' + j] ? ' is-hot' : '') }, [el('p', { class: 'ix-n', text: 'Jar ' + j }), chips, type === 'local' ? el('ul', { class: 'ix-list', html: panel(loc, want) }) : null]));
      }
      if (type === 'global') for (var s = 0; s < J; s++) { var g = {}; Object.keys(idx).filter(function (t) { return termShard(t) === s; }).forEach(function (t) { g[t] = idx[t]; }); glob.append(el('div', { class: 'ix-g' + (hot['g' + s] ? ' is-hot' : '') }, [el('p', { class: 'ix-n', text: 'Index shard ' + s }), el('ul', { class: 'ix-list', html: panel(g, want) })])); }
    }
    reset();
  });

  App.add('s13', '#m-tail', function (sel) {
    var n = 8, p = 0.01, ran = 0, slow = 0, last = [];
    var m = K.machine(sel, { name: 'Waiting for the slowest', pin: true, reset: function () { n = 8; p = 0.01; s.set(8); q.set(0.01); clear(); }, how: 'Set how often one shard is slow, then add shards. Run some searches and compare the count with the prediction.' });
    var grid = el('div', { class: 'tl', role: 'img', 'aria-label': 'One tile for each shard in the last search. Striped tiles were slow.' }), caps = el('div', { class: 'tl-caps' }); m.stage.append(grid, caps);
    var s = K.slider({ label: 'Shards', min: 1, max: 200, value: 8, on: function (v) { n = v; clear(); } }), q = K.seg({ label: 'One shard is slow', value: 0.01, options: [{ v: 0.001, t: '1 in 1,000' }, { v: 0.01, t: '1 in 100' }, { v: 0.05, t: '1 in 20' }], on: function (v) { p = v; clear(); } });
    m.add(s, q, el('div', { class: 'btns span' }, [K.btn('Search once', function () { go(1); }), K.btn('Search 500 times', function () { go(500); }, 'btn--go')]));
    function clear() { ran = slow = 0; last = Array(n).fill(false); draw(); m.say('A search asks all ' + n + (n === 1 ? ' shard' : ' shards') + ' and finishes with the slowest. Prediction: ' + C.pct(C.anySlow(n, p), 1) + ' of searches are slow.'); }
    function go(k) { for (var i = 0; i < k; i++) { last = Array.from({ length: n }, function () { return Math.random() < p; }); ran++; if (last.some(Boolean)) slow++; } draw(); var c = last.filter(Boolean).length; m.say(k === 1 ? (c ? '<strong>Slow:</strong> ' + c + ' of ' + n + ' shards dragged, and the search waited for ' + (c === 1 ? 'it.' : 'them.') : 'Quick. All ' + n + ' shards answered in time.') : '<strong>' + C.pct(slow / ran, 1) + ' of ' + C.fmt(ran) + ' searches were slow.</strong> The formula 1 - (1 - p)^shards says ' + C.pct(C.anySlow(n, p), 1) + '.'); }
    function draw() {
      grid.innerHTML = last.map(function (x) { return '<i' + (x ? ' class="is-slow"' : '') + '></i>'; }).join(''); grid.style.setProperty('--s', (n <= 12 ? 58 : n <= 40 ? 40 : n <= 90 ? 28 : 19) + 'px');
      caps.innerHTML = '<p>Room for data and writes<strong>x' + n + '</strong></p><p>Searches a second<strong>about x1</strong></p>';
      m.read('Slow searches, predicted', C.pct(C.anySlow(n, p), 1), C.anySlow(n, p) > 0.2 ? 'bad' : 'good'); m.read('Slow searches, seen', ran ? C.pct(slow / ran, 1) : '--');
    }
    clear();
  });

  App.add('s13', '#m-diy', function (sel) {
    var recs, list, apps, log, STEPS = ['Save the batch', 'Read the list', 'Write the list back'];
    var m = K.machine(sel, { name: 'The home-made list', wide: true, reset: reset, how: 'Run both apps one after the other and it works. Reset, then try to lose a batch: mix their steps, or crash one halfway.' });
    var store = el('div', { class: 'dy-store' }), crew = el('div', { class: 'dy-apps' }), box = el('div', { class: 'dy' }, [crew, store]); m.stage.append(box);
    m.add(el('div', { class: 'btns span' }, [K.btn('Run the repair job', function () {
      var gone = missing(); list = recs.slice(); draw();
      m.say(gone.length ? 'The job read every record, compared it with the list and put back ' + names(gone) + '. It works, but it has to read everything, and until it ran searches were wrong.' : 'The job read every record and found nothing to repair. It still had to read them all.');
    })]));
    function names(a) { return a.map(function (x) { return 'batch ' + x; }).join(' and '); }
    function missing() { return recs.filter(function (r) { return list.indexOf(r) < 0; }); }
    function reset() { recs = [3, 8]; list = [3, 8]; apps = [{ n: 'App 1', id: 21, at: 0, copy: null }, { n: 'App 2', id: 22, at: 0, copy: null }]; draw(); m.say('Both apps are about to save a new batch with hazelnut.'); }
    function finished(a) { return a.at > 2 || a.dead; }
    function next(a) {
      if (a.at === 0) { recs.push(a.id); log = a.n + ' saved batch ' + a.id + '. The list does not know about it yet.'; }
      else if (a.at === 1) { a.copy = list.slice(); log = a.n + ' read the list and holds a copy: ' + a.copy.join(', ') + '.'; }
      else { list = a.copy.concat(a.id); log = a.n + ' wrote back its copy plus ' + a.id + '.'; }
      a.at++; tell();
    }
    function crash(a) { a.dead = true; log = a.n + ' crashed' + (a.at === 0 ? ' before it did anything.' : a.at === 1 ? ' right after saving the batch.' : ' before it could write the list.'); tell(); }
    function tell() {
      var end = apps.every(finished), gone = missing(); draw();
      if (!end) { m.say(log); return; }
      m.say(log + ' ' + (gone.length ? '<strong>' + names(gone).replace(/^b/, 'B') + (gone.length > 1 ? ' exist, but no recall will find them.' : ' exists, but no recall will find it.') + '</strong> ' + (apps.some(function (a) { return a.dead; }) ? 'Nobody finished the job, and nobody got an error.' : 'The second write replaced the first, and nobody got an error.') : apps.some(function (a) { return a.dead; }) ? 'This time nothing is missing. That was luck: it stopped at a harmless moment.' : 'List and records match. This order was safe. Reset and find one that is not.'));
    }
    function draw() {
      var gone = missing(); crew.innerHTML = store.innerHTML = '';
      apps.forEach(function (a, i) {
        var done = finished(a), step = K.btn(done ? (a.dead ? 'Crashed' : 'Finished') : 'Next: ' + STEPS[a.at].toLowerCase(), function () { next(a); again(i); }, 'btn--go'), boom = K.btn('Crash it', function () { crash(a); again(i); }, 'btn--plain');
        step.disabled = boom.disabled = done; step.setAttribute('aria-label', a.n + ', ' + step.textContent); boom.setAttribute('aria-label', 'Crash ' + a.n);
        crew.append(el('div', { class: 'dy-app' + (a.dead ? ' is-dead' : '') }, [el('p', { class: 'dy-n', text: a.n + ', saving batch ' + a.id }), el('ol', { class: 'dy-steps' }, STEPS.map(function (s, k) { return el('li', { class: k < a.at ? 'is-done' : k === a.at && !done ? 'is-next' : '', text: s }); })), el('p', { class: 'dy-copy', text: a.copy ? 'Its copy of the list: ' + a.copy.join(', ') : 'Has not read the list yet' }), el('div', { class: 'btns' }, [step, boom])]));
      });
      store.append(el('div', { class: 'dy-shelf' }, [el('p', { class: 'dy-n', text: 'Records in the store' }), el('div', { class: 'ix-rows' }, recs.map(function (r) { return el('span', { class: 'ix-row' + (gone.indexOf(r) >= 0 ? ' is-lost' : '') }, [Art.icon(r % 8, 30), el('span', { text: r }), gone.indexOf(r) >= 0 ? el('small', { text: 'not listed' }) : null]); }))]),
        el('div', { class: 'dy-shelf' }, [el('p', { class: 'dy-n', html: 'Key <code>contains:hazelnut</code>' }), el('p', { class: 'dy-list', text: '[' + list.join(', ') + ']' })]));
      m.read('Hazelnut batches saved', recs.length); m.read('Found by a recall', recs.length - gone.length, gone.length ? 'bad' : 'good');
    }
    // Keep the keyboard where it was after the panel is redrawn.
    function again(i) { var b = K.$$('.dy-app', crew)[i], t = K.$('.btn:not(:disabled)', b) || K.$('.btn:not(:disabled)', crew) || K.$('.mc-reset', m.root); t.focus({ preventScroll: true }); }
    reset();
  });
})();
