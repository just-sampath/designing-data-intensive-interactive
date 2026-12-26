/* Station 9: one hot key against a fair hash, then a treatment for each key. */
(function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el;

  App.add('s9', '#m-hot', function (sel) {
    var IN = 24, RATE = 6.2, JARS = 6, share = 0.5, fix = 'none', owed = 0, recent = [], sp = 0;
    var m = K.machine(sel, { name: 'The poll everyone votes in', pin: true, reset: function () { share = 0.5; fix = 'none'; s.set(50); f.set('none'); fresh(); }, how: 'White mints are votes in the big poll. Slide its share up, then try each fix. Which one still works at 80%?', legend: 'Jars show <em>work waiting</em> here. Each empties at a fixed speed, like a shard with a maximum write rate, and an overflowing jar is a shard turning writes away. One sweet is about 100 writes.' });
    var cv = K.canvas('stage-c', 'Votes for one poll and ordinary writes falling into six shards'); m.stage.append(cv);
    var f = K.seg({ label: 'Fix', cls: 'span', value: fix, options: [{ v: 'none', t: 'None' }, { v: 'own', t: 'A jar of its own' }, { v: 's10', t: 'Salt, 10 ways' }, { v: 's50', t: 'Salt, 50 ways' }], on: function (v) { fix = v; fresh(); } });
    var s = K.slider({ label: 'Writes for that one poll', min: 0, max: 80, step: 5, value: 50, fmt: function (v) { return v + '%'; }, on: function (v) { share = v / 100; recent = []; sp = 0; stats(); } });
    m.add(f, s);
    var stage = new Art.Stage(cv, { cap: 30, drain: RATE, jars: jars(), tick: tick, onSpill: function () { sp++; } });
    function jars() { return Array.from({ length: JARS }, function (_, i) { return { label: fix === 'own' && i === JARS - 1 ? (innerWidth < 600 ? 'Poll' : 'Only the poll') : (innerWidth < 600 ? 'S' : 'Shard ') + i, sub: function (j, n, phone) { return Math.round(load()[i] * 100) + (phone ? '%' : '% busy'); } }; }); }
    function place(hot) {
      if (fix === 'own') return hot ? JARS - 1 : C.hash('u' + Math.random()) % (JARS - 1);
      if (!hot) return C.hash('u' + Math.random()) % JARS;
      return C.hash('poll-7' + (fix === 'none' ? '' : '#' + Math.floor(Math.random() * (fix === 's10' ? 10 : 50)))) % JARS;
    }
    // Expected load of each shard as a part of what it can handle.
    function load() {
      var out = Array(JARS).fill(0), hot = IN * share, cold = IN - hot, i, n = fix === 's10' ? 10 : 50;
      if (fix === 'own') { for (i = 0; i < JARS - 1; i++) out[i] = cold / (JARS - 1); out[JARS - 1] = hot; }
      else { for (i = 0; i < JARS; i++) out[i] = cold / JARS; if (fix === 'none') out[C.hash('poll-7') % JARS] += hot; else for (i = 0; i < n; i++) out[C.hash('poll-7#' + i) % JARS] += hot / n; }
      return out.map(function (x) { return x / RATE; });
    }
    function tick(dt) { owed += dt * IN; while (owed >= 1) { owed--; var hot = Math.random() < share, j = place(hot); stage.send(hot ? 6 : [0, 1, 2, 3, 5][Math.floor(Math.random() * 5)], j); } }
    function fresh() { stage.clear(); stage.setJars(jars()); stats(); }
    function stats() {
      var l = load(), top = Math.max.apply(null, l), reads = { none: 1, own: 1, s10: 10, s50: 50 }[fix];
      m.read('Busiest shard, of its limit', C.pct(top), top > 1 ? 'bad' : 'good'); m.read('Reads to show the total', reads, reads > 10 ? 'bad' : '');
      m.say(fix === 'none' ? (top > 1 ? '<strong>One shard turns writes away</strong> while the others wait. The hash is fair to keys, but this is a single key.' : 'Quiet enough for now. Make the poll more popular.')
        : fix === 'own' ? (top > 1 ? '<strong>Alone, and still too much.</strong> The other keys are safe, but this key is now bigger than a whole shard. Only splitting the key itself can help.' : 'The hot poll has a shard to itself and the ordinary writes are safe. Reading it is still a single lookup.')
          : top > 1 ? 'Ten pieces landed unevenly on six shards, and one is still over. Fifty pieces spread more smoothly, but cost more to read.' : 'Writes spread over ' + reads + ' keys, so no shard drowns. The bill comes on each read: fetch ' + reads + ' pieces and add them up.');
    }
    fresh(); for (var i = 0; i < 90; i++) { var hot = i % 2 === 0, j = place(hot); if (stage.level(j) < 0.9 && (hot || i % 4 === 1)) stage.fill(hot ? 6 : [0, 1, 2, 3, 5][i % 5], j); } stage.redraw();
  });

  App.add('s9', '#m-triage', function (sel) {
    var LIMIT = 1000, BASE = 300;
    var KEYS = [
      { n: 'Tonight\'s live poll', w: 5000, r: 50, best: 's', why: 'Hot for writes. Ten pieces take 500 writes each.' },
      { n: 'The live score of the final', w: 2, r: 9000, best: 'c', why: 'Hot for reads. A cache answers nearly all of them. Salt would send each read to ten places.' },
      { n: 'Your largest customer', w: 500, r: 350, best: 'o', why: 'Busy all day, but it fits one shard as long as nobody shares it.' },
      { n: 'A quiet account', w: 1, r: 3, best: 'l', why: 'Nothing to fix. Any treatment is just overhead.' },
      { n: 'Last month\'s poll', w: 3, r: 40, best: 'l', why: 'It cooled down. Take it off the salted list.' },
      { n: 'The config row every app server reads', w: 0, r: 1200, best: 'c', why: 'Tiny, never changes, read constantly. Cache it for a few seconds.' }];
    var OPT = { l: 'Leave it', o: 'Own shard', s: 'Salt 10 ways', c: 'Cache reads' }, pick;
    var m = K.machine(sel, { name: 'Triage desk', reset: reset, how: 'Get every key under the limit without wasting effort on the quiet ones.', wide: true, legend: 'Every shard already carries 300 operations a second of ordinary work, except a shard you reserve. The cache is assumed to answer 98% of reads. The cache option goes beyond the chapter.' });
    var floor = el('div', { class: 'tr' }); m.stage.append(floor);
    function cost(k, t) { return t === 'l' ? { load: BASE + k.w + k.r, extra: 0 } : t === 'o' ? { load: k.w + k.r, extra: 0, box: 1 } : t === 's' ? { load: BASE + k.w / 10 + k.r, extra: k.r * 9 } : { load: BASE + k.w + k.r * 0.02, extra: 0 }; }
    function judge(k, t) { var c = cost(k, t); if (c.load > LIMIT) return ['bad', 'Over: ' + C.fmt(c.load) + ' of 1,000']; if (t === k.best) return ['good', 'Fine: ' + C.fmt(c.load) + ' of 1,000']; return ['meh', t === 's' ? 'Fits, but ' + C.fmt(c.extra) + ' extra reads a second' : t === 'o' ? 'Fits, but a whole shard for so little' : cost(k, 'l').load > LIMIT ? 'Fits, just: ' + C.fmt(c.load) + ' of 1,000' : 'Fits, but it was not needed']; }
    function reset() { pick = KEYS.map(function () { return 'l'; }); draw(); }
    function draw() {
      floor.innerHTML = '';
      KEYS.forEach(function (k, i) {
        var j = judge(k, pick[i]), sl = el('select', { 'aria-label': 'Treatment for ' + k.n, onchange: function () { pick[i] = sl.value; draw(); K.$$('select', floor)[i].focus({ preventScroll: true }); m.say(judge(k, pick[i])[0] === 'good' ? '<strong>' + k.n + ':</strong> ' + k.why : '<strong>' + k.n + ':</strong> ' + ({ s: k.r > k.w ? 'Every read must visit every piece, so salt multiplies the reads.' : 'Salt helps only when writes are the trouble.', o: cost(k, 'o').load > LIMIT ? 'One shard cannot carry this key alone.' : 'A reserved shard for this is wasteful.', c: k.best === 'o' ? 'That takes the reads away, but all its writes still squeeze the neighbours. A busy customer deserves its own shard.' : k.w > k.r ? 'A cache absorbs reads, and this key is hot for writes.' : 'There is almost nothing to cache.', l: 'Left alone, it is too much for its shard.' })[pick[i]]); } });
        Object.keys(OPT).forEach(function (o) { var e = el('option', { value: o, text: OPT[o] }); if (o === pick[i]) e.selected = true; sl.append(e); });
        floor.append(el('div', { class: 'tr-k is-' + j[0] }, [el('p', { class: 'tr-n', text: k.n }), el('p', { class: 'tr-w', text: C.fmt(k.w) + (k.w === 1 ? ' write, ' : ' writes, ') + C.fmt(k.r) + ' reads a second' }), sl, el('p', { class: 'tr-j', text: j[1] })]));
      });
      var ok = KEYS.filter(function (k, i) { return judge(k, pick[i])[0] === 'good'; }).length, over = KEYS.filter(function (k, i) { return judge(k, pick[i])[0] === 'bad'; }).length;
      m.read('Well treated', ok + ' of 6', ok === 6 ? 'good' : ''); m.read('Shards over the limit', over, over ? 'bad' : 'good');
      if (ok === 6) m.say('<strong>All six are right.</strong> Four needed help, each a different kind, and two needed nothing. Keep a list, and check it again next week.'); else if (pick.every(function (p) { return p === 'l'; })) m.say('Untouched so far. Four shards are in trouble.');
    }
    reset();
  });
})();
