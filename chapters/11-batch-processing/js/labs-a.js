/* Hero yard, reruns, pipelines, sorting, filesystems and buckets. */
(function () {
  'use strict';
  var U = window.UI, h = U.h, M = window.Models, L = window.Labs;
  var COL = { A: '#ffc629', B: '#8fd0e8', C: '#ff7a55', D: '#9fe0be', E: '#cbb8f5', F: '#ffffff' };
  var CITY = { A: 'Aarhus', B: 'Basel', C: 'Cadiz', D: 'Dresden', E: 'Essen', F: 'Faro' };

  /* ---------- The yard on the front page ---------- */
  L.hero = function (root) {
    var all = 'DBADBEFA'.split(''), train = all, R = 3, done = false, busy = 0, tall = null, seed = 5;
    var say = U.say(''); say.className = 'yard-say'; say.tell = function (t) { say.innerHTML = t; };
    var holder = h('div'), go = U.btn('Push the train over the hump', function () { done ? reset() : run(); }, 'main');
    var seg = U.seg('Tracks', [[2, '2'], [3, '3'], [4, '4']], R, function (v) { R = v; reset(); });
    U.add(root, [holder, h('div', { 'class': 'yard-ctl' }, go, seg.el, U.btn('New train', function () { var r = M.rng(seed++ * 31); all = all.map(function () { return 'ABCDEF'.charAt(Math.floor(r() * 6)); }); reset(); })), say]);
    var cars = [], paths = [], geo, size = '';
    var sizeOf = function (w) { return w < 640 ? 'tall' : w < 1000 ? 'mid' : 'wide'; };
    var unitsFor = function (w) { return Math.min(380, Math.max(264, Math.floor(w))); }, drawn = 0; /* the narrow drawing's width in its own units */
    function draw() {
      busy++; U.clear(holder); size = sizeOf(holder.clientWidth); tall = size === 'tall'; train = size === 'wide' ? all : all.slice(0, tall ? 5 : 7); /* a shorter train keeps the phone drawing short */
      /* On a narrow phone one drawing unit is one pixel, so a wagon keeps a full 44 pixel tap area. */
      var LEN = tall ? 500 : size === 'mid' ? 900 : 1240, ACR = tall ? (drawn = unitsFor(holder.clientWidth)) : 270, W = tall ? 46 : 50, H = tall ? 32 : 34, GAP = tall ? 44 : 56, PACK = tall ? 35 : 56;
      var P = function (a, c) { return tall ? (c * ACR).toFixed(1) + ' ' + (a * LEN).toFixed(1) : (a * LEN).toFixed(1) + ' ' + (c * ACR).toFixed(1); };
      var svg = U.svg('svg', { viewBox: '0 0 ' + (tall ? ACR : LEN) + ' ' + (tall ? LEN : ACR), role: 'group', 'aria-label': 'A train of ' + train.length + ' wagons, a hump, and ' + R + ' sorting tracks' });
      var line = function (d, c, w) { return U.svg('path', { d: d, fill: 'none', stroke: c, 'stroke-width': w }); };
      paths = [];
      for (var i = 0; i < R; i++) {
        var c = (i + .5) / R; if (tall) c = .1 + .8 * c;
        var d = 'M' + P(0, .5) + 'L' + P(.46, .5) + 'C' + P(.55, .5) + ' ' + P(.53, c) + ' ' + P(.63, c) + 'L' + P(1, c);
        svg.appendChild(line(d, '#7fa9a8', 9)); paths.push(line(d, '#0c3b40', 3)); 
      }
      paths.forEach(function (p) { svg.appendChild(p); });
      svg.appendChild(line('M' + P(.462, tall ? .36 : .3) + 'L' + P(.462, tall ? .64 : .7), '#ffc629', 12));
      var t1 = U.svg('text', { x: tall ? ACR * .68 : LEN * .462, y: tall ? LEN * .462 + 8 : 62, fill: '#ffc629', 'font-size': tall ? 25 : 30, 'text-anchor': tall ? 'start' : 'middle' }, 'the hump'); svg.appendChild(t1);
      geo = { GAP: GAP, PACK: PACK, start: LEN * (tall ? .436 : .425), W: W, H: H };
      cars = train.map(function (l, i) {
        var g = U.svg('g', { 'class': 'yw', tabindex: 0, role: 'button' });
        var hit = U.svg('rect', { x: -(tall ? 50 : GAP) / 2, y: -(tall ? GAP : 60) / 2, width: tall ? 50 : GAP, height: tall ? GAP : 60, fill: 'transparent' });
        var ring = U.svg('rect', { 'class': 'yw-ring', x: -W / 2, y: -H / 2, width: W, height: H, fill: COL[l], stroke: '#08272b', 'stroke-width': 3 });
        var tx = U.svg('text', { x: 0, y: tall ? 9 : 11, 'font-size': tall ? 26 : 32, 'text-anchor': 'middle', fill: '#08272b' }, l);
        g.appendChild(hit); g.appendChild(ring); g.appendChild(tx);
        var car = { g: g, i: i }; label(car);
        var turn = function () { if (done || moving) return; train[i] = all[i] = 'ABCDEF'.charAt(('ABCDEF'.indexOf(train[i]) + 1) % 6); ring.setAttribute('fill', COL[train[i]]); tx.textContent = train[i]; label(car); say.tell('Wagon ' + (i + 1) + ' now goes to <b>' + CITY[train[i]] + '</b>. Push the train when you are ready.'); };
        g.addEventListener('click', turn); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } });
        svg.appendChild(g); return car;
      });
      holder.appendChild(svg); place(0);
    }
    function label(c) { c.g.setAttribute('aria-label', 'Wagon ' + (c.i + 1) + ', going to ' + CITY[train[c.i]] + '. Press to change where it goes.'); }
    var moving = false;
    function set(c, k, d) { var p = paths[k].getPointAtLength(d); c.g.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')'); }
    function ends() { var n = []; return train.map(function (l) { var k = M.hash(l) % R; n[k] = (n[k] || 0) + 1; return { k: k, d: paths[k].getTotalLength() - geo.PACK * (n[k] - 1) - (tall ? geo.H : geo.W) / 2 - 4 }; }); }
    function place(at) { var e = ends(); cars.forEach(function (c, i) { if (at) set(c, e[i].k, e[i].d); else set(c, 0, geo.start - i * geo.GAP); }); }
    function reset() { done = false; moving = false; go.textContent = 'Push the train over the hump'; draw(); say.tell((size === 'wide' ? 'Eight' : tall ? 'Five' : 'Seven') + ' wagons, all mixed up. The letter is the city each one is going to. <b>Tap a wagon</b> to change its city, then push.'); }
    function finish() {
      done = true; moving = false; go.textContent = 'Bring them back';
      var by = []; for (var i = 0; i < R; i++) by.push([]); train.forEach(function (l) { var k = M.hash(l) % R; if (by[k].indexOf(l) < 0) by[k].push(l); });
      say.tell('Every wagon for a city is now on <b>one track</b>. The rule: take the letter’s place in the alphabet, divide by ' + R + ', use the remainder. Billions of records are brought together in the same way. It is called a <b>shuffle</b>, and it leaves at 01:30.');
    }
    function run() {
      if (moving) return; if (U.still()) { place(1); finish(); return; }
      moving = true; var mine = ++busy, t0 = null, e = ends(), each = 230, dur = 1250;
      say.tell('Over they go. Each wagon finds its own track.');
      var step = function (now) {
        if (mine !== busy || !moving) return; if (t0 === null) t0 = now; var all = true;
        cars.forEach(function (c, i) { var p = Math.max(0, Math.min(1, (now - t0 - i * each) / dur)); if (p < 1) all = false; var a = geo.start - i * geo.GAP, q = p * p * (3 - 2 * p); set(c, p > 0 ? e[i].k : 0, a + (e[i].d - a) * q); });
        if (all) finish(); else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    reset(); U.onWidth(holder, function (w) { if (sizeOf(w) !== size || (tall && unitsFor(w) !== drawn)) reset(); });
    if (!U.still()) setTimeout(function () { if (!done && !moving && root.offsetParent) run(); }, 1300);
  };

  /* ---------- Ledger or rerun ---------- */
  L.rerun = function (st) {
    var b = M.newBooks(), bug = false;
    var top = h('div', { 'class': 'acts' }), left = h('div', { 'class': 'pane' }), right = h('div', { 'class': 'pane' }), say = U.say(), code = h('p', { 'class': 'legend' });
    U.add(st, [top, code, h('div', { 'class': 'panes' }, left, right), say]);
    var upTo = function (n) { return M.totals(b.log.filter(function (s) { return s.night <= n; }), M.rateV1); };
    var table = function (vals, truth) {
      var wrong = 0, body = M.customers.map(function (c) { var d = vals[c] - truth[c]; if (d) wrong++; return h('tr', {}, h('td', {}, c), h('td', { 'class': d ? 'bad-t' : '' }, U.fmt(vals[c])), h('td', { 'class': d ? 'bad-t' : 'good-t' }, d ? 'off by ' + U.fmt(d) : 'correct')); });
      return { el: h('table', { 'class': 'grid-t' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Customer'), h('th', { scope: 'col' }, 'Owes'), h('th', { scope: 'col' }, 'Check'))), h('tbody', {}, body)), wrong: wrong };
    };
    function paint(msg, mood) {
      U.clear(top); U.clear(left); U.clear(right);
      U.add(top, [U.btn(b.night ? 'Run another night' : 'Run the first night', function () { if (b.night >= 9) { say.tell('Nine nights is plenty. Start again to try something else.'); return; } M.runNight(b); if (b.code === 'v2') bug = true;
        paint(b.code === 'v2' ? '<b>Night ' + b.night + ' ran on the broken code.</b> Chilled wagons were charged ten times over, on both sides. Now roll the code back.' : bug ? '<b>Night ' + b.night + ' ran on good code.</b> The rebuilt totals are right, because they were worked out again from every shipment. The ledger only added tonight to numbers that were already wrong.' : '<b>Night ' + b.night + ' is done.</b> Both sides agree. Run one more, then ship the new code.', b.code === 'v2' ? 'bad' : bug ? 'good' : ''); }, 'main'),
        b.code === 'v1' ? U.btn('Ship the new code', function () { b.code = 'v2'; paint('The new code is live. It has a zero in the wrong place, and nobody has noticed. Run a night.', 'bad'); }) : U.btn('Roll the code back', function () { b.code = 'v1'; paint(bug ? 'Good code is back. Look at both sides: <b>nothing has healed yet</b>. On the right you can run the job again. What can you do on the left?' : 'Rolled back before it did any harm.', bug ? 'bad' : ''); }),
        U.btn('Start again', function () { b = M.newBooks(); bug = false; paint('Back to the first night. Run it.'); })]);
      U.clear(code); U.add(code, [h('span', {}, 'Nights run: ' + b.night), h('span', { 'class': b.code === 'v2' ? 'bad-t' : 'good-t' }, b.code === 'v2' ? 'Code running: new, with the bug' : 'Code running: old and correct')]);
      var t = table(b.ledger, M.truth(b));
      U.add(left, [h('h4', {}, 'Ledger, changed in place'), h('p', {}, 'Each shipment is added to the total, then forgotten.'), t.el, U.btn('Try to repair it', function () {
        say.tell(t.wrong ? 'You know the totals are wrong. You do not know which shipments were chilled, because the ledger kept only the sums. To repair it you would need the list of shipments, and then you would be doing <b>what the right side does</b>.' : 'Nothing is broken here yet. Ship the new code and run a night first.', t.wrong ? 'bad' : ''); })]);
      var o = b.outputs[b.serving], r = o ? table(o.totals, upTo(o.night)) : table(M.totals([], M.rateV1), M.totals([], M.rateV1));
      var outs = h('div', { 'class': 'acts' }, b.outputs.slice(-5).map(function (x) { var i = b.outputs.indexOf(x), on = i === b.serving; return h('button', { type: 'button', 'class': 'btn' + (on ? ' main' : ''), 'aria-pressed': String(on), onclick: function () { b.serving = i; var w = table(x.totals, upTo(x.night)).wrong; paint('Readers now see the output made on night ' + x.night + '. ' + (w ? 'That one came from the broken code.' : 'It is correct up to that night. Going back took no computing at all.'), w ? 'bad' : 'good'); } }, 'Night ' + x.night + (x.code === 'v2' ? ', bug' : '')); }));
      U.add(right, [h('h4', {}, 'Batch, rebuilt from the log'), h('p', {}, U.fmt(b.log.length) + ' shipments kept. Totals are worked out from all of them.'), r.el, b.outputs.length ? U.btn('Run the last job again', function () { M.rebuild(b); if (b.code === 'v2') paint('Same input, same broken code, same wrong answer. Roll the code back first.', 'bad'); else paint(bug ? '<b>Fixed.</b> The job read the untouched shipments and made every total again. Compare the ledger.' : 'Same input, same code, same answer. That is how it should be.', 'good'); }) : null, b.outputs.length ? h('div', {}, h('p', {}, 'Old outputs are still here. Point readers at:'), h('div', { style: 'margin-top:9px' }, outs)) : null]);
      if (msg) say.tell(msg, mood);
    }
    paint('Two systems, four customers, same shipments. Run the first night.');
  };

  /* ---------- Pipeline builder ---------- */
  L.pipe = function (st) {
    var log = M.gateLog(40), goal = 'twice', ids = [], pick = 0;
    var NAME = { held: 'keep held wagons', heavy: 'keep heavy wagons', gate: 'print the gate', wagon: 'print the wagon number', cargo: 'print the cargo', dest: 'print the destination', sort: 'alphabetical order', uniq: 'count equal neighbours', uniqd: 'show only repeated neighbours', sortrn: 'biggest number first', head: 'first three lines' };
    var GOAL = {
      twice: { t: 'Some wagons went past a gate twice tonight, which should never happen. List their numbers.', ref: ['wagon', 'sort', 'uniqd'] },
      held: { t: 'Find the cargo that is held most often. It should be on the first line.', ref: ['held', 'cargo', 'sort', 'uniq', 'sortrn'], n: 1 },
      heavy: { t: 'Find the gate that sees the most wagons over 60 tonnes. It should be on the first line.', ref: ['heavy', 'gate', 'sort', 'uniq', 'sortrn'], n: 1 },
      free: { t: 'No target. Couple anything to anything.', ref: null }
    };
    var aim = h('p', { 'class': 'lede' }), shelf = h('div', { 'class': 'shelf', role: 'group', 'aria-label': 'Tools' }), row = h('ol', { 'class': 'coupled', 'aria-label': 'Your pipeline' }), tools = h('div', { 'class': 'acts' }), oh = h('p', { 'class': 'out-h' }), out = h('pre', { 'class': 'out', tabindex: 0, 'aria-label': 'Output' }), say = U.say();
    U.add(st, [U.seg('Job', [['twice', 'Seen twice'], ['held', 'Most held'], ['heavy', 'Heavy gate'], ['free', 'Free play']], goal, function (v) { goal = v; ids = []; pick = 0; paint(); }).el, aim, shelf, row, tools, h('div', {}, oh, out), say]);
    Object.keys(NAME).forEach(function (id) { shelf.appendChild(h('button', { type: 'button', 'class': 'tool', onclick: function () { if (ids.length > 8) { say.tell('That is a long train. Take something off first.'); return; } ids.push(id); pick = ids.length; paint(); } }, h('code', {}, M.tools[id].cmd), h('span', {}, NAME[id]))); });
    function judge(stages) {
      var last = stages[stages.length - 1].out, G = GOAL[goal], u = ids.findIndex(function (x) { return x === 'uniq' || x === 'uniqd'; }), only = ids[u] === 'uniqd', printed = ids.findIndex(function (x) { return x === 'gate' || x === 'wagon' || x === 'cargo' || x === 'dest'; });
      if (!ids.length) return ['The log is on the rails with nothing coupled to it. Tap a tool.'];
      if (u >= 0) { var before = stages[u].out, seen = {}, split = null; before.forEach(function (x, i) { if (seen[x] && before[i - 1] !== x) split = split || x; seen[x] = 1; });
        if (split) return ['<b>' + split + '</b> is in the list more than once, but not on neighbouring lines, and <code>' + M.tools[ids[u]].cmd + '</code> compares only neighbours. ' + (only ? 'It found ' + stages[u + 1].out.length + ' of the repeats, missed the others and gave no warning. ' : 'So it is counted in pieces. ') + 'Put a <code>sort</code> in front.', 'bad']; }
      if (!last.length) return ['Nothing comes out. ' + (printed >= 0 && (ids.indexOf('held') > printed || ids.indexOf('heavy') > printed) ? 'The filter runs after <code>awk</code> has thrown the other fields away, so there is nothing left for it to match. Filter first.' : 'Tap each tool to see where the lines disappear.'), 'bad'];
      if (!G.ref) return ['Whatever comes out of the last tool is your answer. Tap any tool to look inside the train.'];
      var ref = M.pipe(log, G.ref).pop().out;
      if (goal === 'twice') {
        if (last.join('|') === ref.join('|')) return ['<b>Three wagons: ' + U.list(ref) + '.</b> Somebody should check whether they were billed twice. Now take the <code>sort</code> off and see how many you would have missed.', 'good'];
        if (printed < 0) return ['These are whole log lines, and no two are alike, because the time or the gate differs. Print just the part that repeats.'];
        if (ids[printed] !== 'wagon') return ['That is not the wagon number. Look at the raw log: which field is it?', 'bad'];
        if (u < 0) return [ids.indexOf('sort') < 0 ? 'One number per line now. A repeat may be thirty lines further down. How do you bring equal numbers together?' : 'Equal numbers are neighbours now. Which tool shows only the repeated ones?'];
        return [only ? 'Nearly. The job wants the list of repeated numbers and nothing else.' : 'That gives a count for every wagon, and you would have to hunt for the 2s. One of the tools prints only the repeats.'];
      }
      if (last.slice(0, G.n).join('|') === ref.slice(0, G.n).join('|')) return ['<b>That is the answer: ' + ref[0].trim().replace(/^(\d+) (\S+)$/, '$2, $1 times') + '.</b> You asked a new question without writing a program.', 'good'];
      if (printed < 0) return ['These are whole log lines. Which field do you want to count? Print just that one.'];
      if (only) return ['<code>uniq -d</code> tells you what repeats, but not how often. This job needs the counts.', 'bad'];
      if (u < 0) return [ids.indexOf('sort') < 0 ? 'One word per line now. Before counting, put equal words next to each other.' : 'Equal words are neighbours. Now count them.'];
      if (ids.indexOf('sortrn') < 0) return ['Counted, but in alphabetical order. Put the biggest number first.'];
      if (ids.indexOf('sortrn') < u) return ['<code>sort -rn</code> looks for a number at the start of the line. The numbers appear only after <code>uniq -c</code>, so it has to come later.', 'bad'];
      return ['It counts something, but not what the job asks for. Check which lines you keep and which field you print.', 'bad'];
    }
    function paint() {
      var stages = M.pipe(log, ids); if (pick > ids.length) pick = ids.length;
      aim.textContent = GOAL[goal].t; U.clear(row); U.clear(tools);
      stages.forEach(function (s, i) { row.appendChild(h('li', {}, h('button', { type: 'button', 'class': i ? '' : 'src', 'aria-pressed': String(i === pick), onclick: function () { pick = i; paint(); } }, i ? M.tools[s.id].cmd : 'cat gates.log'))); });
      if (pick > 0) U.add(tools, [
        h('button', { type: 'button', 'class': 'btn', disabled: pick < 2, onclick: function () { var x = ids.splice(pick - 1, 1)[0]; ids.splice(pick - 2, 0, x); pick--; paint(); } }, 'Move earlier'),
        h('button', { type: 'button', 'class': 'btn', disabled: pick >= ids.length, onclick: function () { var x = ids.splice(pick - 1, 1)[0]; ids.splice(pick, 0, x); pick++; paint(); } }, 'Move later'),
        U.btn('Take it off', function () { ids.splice(pick - 1, 1); pick = Math.min(pick, ids.length); paint(); })]);
      if (ids.length) tools.appendChild(U.btn('Start again', function () { ids = []; pick = 0; paint(); }));
      var s = stages[pick]; oh.textContent = (pick ? 'After "' + M.tools[s.id].cmd + '", which ' + M.tools[s.id].does : 'The raw log: time, gate, wagon, cargo, destination, tonnes, status') + '. ' + s.out.length + (s.out.length === 1 ? ' line' : ' lines') + (s.out.length > 8 ? ', first 8 shown.' : '.');
      out.textContent = s.out.slice(0, 8).join('\n') || '(nothing)';
      var j = judge(stages); say.tell(j[0], j[1]);
    }
    paint();
  };

  /* ---------- Pipe buffer ---------- */
  L.buffer = function (st) {
    var w = 5, r = 2, fill = 0, wc = 0, rc = 0, made = 0, read = 0, held = 0, all = 0, on = false, SIZE = 8;
    var slots = h('div', { 'class': 'slots', 'aria-hidden': 'true' }), cells = []; for (var i = 0; i < SIZE; i++) { cells.push(h('b')); slots.appendChild(cells[i]); }
    var ws = h('small', {}, 'ready'), rs = h('small', {}, 'ready'), wp = h('div', { 'class': 'prog' }, 'grep', ws), rp = h('div', { 'class': 'prog' }, 'sort', rs), say = U.say('Open the pipe and watch the buffer between the two programs.');
    var go = U.btn('Open the pipe', function () { on = !on; go.textContent = on ? 'Pause' : 'Open the pipe'; }, 'main');
    var A = U.range('grep writes, lines a second', { min: 1, max: 8, value: w, fmt: String }, function (v) { w = v; }), B = U.range('sort reads, lines a second', { min: 1, max: 8, value: r, fmt: String }, function (v) { r = v; });
    U.add(st, [h('div', { 'class': 'ctls' }, A.el, B.el), h('div', { 'class': 'buf' }, wp, slots, rp), h('div', { 'class': 'acts' }, go, U.btn('Reset', function () { fill = wc = rc = made = read = held = all = 0; on = false; go.textContent = 'Open the pipe'; A.set(w = 5); B.set(r = 2); draw(); say.tell('Open the pipe and watch the buffer between the two programs.'); })), say]);
    var tickNo = 0;
    function draw() { cells.forEach(function (c, i) { c.className = i < fill ? 'on' : ''; }); var full = fill >= SIZE, dry = fill === 0; wp.className = 'prog' + (on && full && w > r ? ' stuck' : ''); rp.className = 'prog' + (on && dry && r > w ? ' stuck' : ''); ws.textContent = !on ? 'ready' : full && w > r ? 'waiting' : 'writing'; rs.textContent = !on ? 'ready' : dry && r > w ? 'waiting' : 'reading'; }
    U.tick(st, 100, function () {
      if (!on) return; all++; wc += w / 10; rc += r / 10;
      if (rc >= 1) { rc -= 1; if (fill) { fill--; read++; } else rc = Math.min(rc, .5); }
      if (wc >= 1) { if (fill < SIZE) { wc -= 1; fill++; made++; } else { wc = 1; held++; } }
      draw();
      if (++tickNo % 20 === 0) say.tell(made + ' lines written, ' + read + ' read, ' + fill + ' in the buffer, none lost. ' + (w > r ? (held > 5 ? '<b>grep keeps being stopped</b>, so in the end it goes at the speed of sort.' : 'The buffer is filling up.') : w < r ? 'sort empties the buffer at once and then waits for more.' : 'They keep pace, so nobody waits.'), w > r && held > 5 ? 'bad' : '');
    });
    draw();
  };

  /* ---------- Hash table against sort ---------- */
  L.fit = function (st) {
    var rows = 9, keys = 2, mem = 8;
    var big = function (e) { var v = Math.pow(10, e); return v >= 1e9 ? U.fmt(v / 1e9) + ' billion' : v >= 1e6 ? U.fmt(v / 1e6) + ' million' : U.fmt(v); };
    var r1 = U.range('Lines in the log', { min: 6, max: 11, step: .5, value: rows, fmt: big }, function (v) { rows = v; if (keys > rows) { keys = rows; r2.set(keys); } paint(); }), r2 = U.range('Different keys', { min: 1, max: 10, step: .5, value: keys, fmt: big }, function (v) { keys = Math.min(v, rows); if (keys !== v) r2.set(keys); paint(); });
    var m = U.seg('Memory', [[8, '8 GB'], [64, '64 GB'], [512, '512 GB']], mem, function (v) { mem = v; paint(); }), box = h('div', { 'class': 'panes' }), say = U.say();
    U.add(st, [h('div', { 'class': 'acts' }, [['Count by destination', 10, 2], ['Count by wagon number', 9, 5.5], ['Count by session ID', 9.5, 9]].map(function (p) { return U.btn(p[0], function () { rows = p[1]; keys = p[2]; r1.set(rows); r2.set(keys); paint(); }); })), h('div', { 'class': 'ctls' }, r1.el, r2.el, m.el), box, say]);
    function paint() {
      var p = M.countPlan({ rows: Math.pow(10, rows), keys: Math.pow(10, keys), mem: mem * 1e9 }), share = p.table / (mem * 1e9); U.clear(box);
      U.add(box, [h('div', { 'class': 'pane' }, h('h4', {}, 'Dictionary in memory'), h('div', { 'class': 'bar', style: '--v:' + Math.min(1, share) + ';--c:' + (p.hashFits ? '#38c98a' : '#ff6b45') }, h('span', {}, 'Memory needed, of ' + mem + ' GB'), h('output', {}, U.bytes(p.table)), h('i')), h('p', { 'class': p.hashFits ? 'good-t' : 'bad-t' }, p.hashFits ? 'Fits. One pass over the file and done.' : 'Does not fit. It needs ' + (share >= 10 ? U.fmt(share) : share.toFixed(1)) + ' times what you have.')),
        h('div', { 'class': 'pane' }, h('h4', {}, 'Sort on disk'), h('dl', { 'class': 'stats' }, h('div', {}, h('dt', {}, 'Sorted runs'), h('dd', {}, U.fmt(p.runs))), h('div', {}, h('dt', {}, 'Merge passes'), h('dd', {}, String(p.passes))), h('div', {}, h('dt', {}, 'Disk traffic'), h('dd', {}, U.bytes(p.io)))), h('p', { 'class': 'good-t' }, 'Always finishes. At 2 GB a second, about ' + U.secs(p.io / 2e9) + '.'))]);
      say.tell(p.hashFits ? (rows >= 10 ? 'All those lines, and the dictionary needs just ' + U.bytes(p.table) + '. It has one entry per <b>different</b> key.' : 'The dictionary wins: one pass, no sorting.') : 'There are too many different keys. The dictionary would run out of memory, while the sort only needs more time.', p.hashFits ? 'good' : 'bad');
    }
    paint();
  };

  /* ---------- External merge sort by hand ---------- */
  L.merge = function (st) {
    var mem = 4, seed = 3, items, runs, out, stage, compares, slips;
    var box = h('div', { 'class': 'runs' }), acts = h('div', { 'class': 'acts' }), say = U.say();
    var seg = U.seg('Your siding holds', [[3, '3 wagons'], [4, '4 wagons'], [6, '6 wagons']], mem, function (v) { mem = v; fresh(); });
    U.add(st, [seg.el, box, acts, say]);
    function fresh() { var r = M.rng(seed * 97 + 1); items = []; for (var i = 0; i < 12; i++) items.push('ABCDEF'.charAt(Math.floor(r() * 6))); runs = []; out = []; stage = 1; compares = slips = 0; paint(); say.tell('Twelve wagons, and room to sort only ' + mem + ' at a time. Fill the siding.'); }
    function line(name, kids, cls) { return h('div', { 'class': 'run-row ' + (cls || '') }, h('span', {}, name), h('div', { 'class': 'track-line' }, kids)); }
    function take(i, el) {
      var b = M.smallestFront(runs), v = runs[i][0];
      if (v !== runs[b][0]) { slips++; if (el) { el.style.transform = ''; el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); } say.tell('Not ' + v + ' yet. Row ' + (b + 1) + ' has a <b>' + runs[b][0] + '</b> at the front, and that comes earlier. Look along all the fronts.', 'bad'); return; }
      runs[i].shift(); out.push(v); compares++;
      if (runs.every(function (r) { return !r.length; })) { stage = 3; paint(); say.tell('<b>Sorted: ' + out.join(' ') + '.</b> You made ' + compares + ' choices and never looked past the front of a row' + (slips ? '' : ', without one slip') + '. All the wagons for one city are together, ready to be counted in one pass.', 'good'); }
      else { paint(); say.tell(v + ' joins the train. Which front wagon is next? ' + (out.length === 1 ? 'If two are equal, take either.' : '')); var f = box.querySelector('.front'); if (f && el && el === document.activeElement) f.focus(); }
    }
    function drag(el, i) {
      var sx, sy, on = false, moved = false;
      el.addEventListener('pointerdown', function (e) { on = true; moved = false; sx = e.clientX; sy = e.clientY; try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ } });
      el.addEventListener('pointermove', function (e) { if (!on) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.abs(dx) + Math.abs(dy) < 7) return; moved = true; el.classList.add('lift'); el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; var o = box.querySelector('.out-row'), b = o.getBoundingClientRect(); o.classList.toggle('over', e.clientY > b.top - 24 && e.clientY < b.bottom + 24); });
      var end = function (e) { if (!on) return; on = false; el.classList.remove('lift'); var o = box.querySelector('.out-row'), b = o.getBoundingClientRect(); o.classList.remove('over'); if (moved) { var hit = e.type === 'pointerup' && e.clientY > b.top - 24 && e.clientY < b.bottom + 24; el.style.transform = ''; el.dataset.skip = '1'; setTimeout(function () { delete el.dataset.skip; }, 60); if (hit) take(i, el); } };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.addEventListener('click', function () { if (el.dataset.skip) return; take(i, el); });
    }
    function paint() {
      U.clear(box); U.clear(acts); var left = items.slice(runs.length * mem);
      if (stage === 1) { box.appendChild(line('Waiting', left.map(function (l) { return U.wagon(l); }))); }
      runs.forEach(function (r, i) { box.appendChild(line('Row ' + (i + 1), r.map(function (l, k) { if (stage !== 2 || k) return U.wagon(l); var b = U.wagon(l, { tag: 'button', cls: 'front', label: 'Front of row ' + (i + 1) + ': ' + l }); drag(b, i); return b; }))); });
      if (stage > 1) box.appendChild(line('New train', out.map(function (l) { return U.wagon(l); }), 'out-row'));
      if (stage === 1) acts.appendChild(U.btn('Take ' + Math.min(mem, left.length) + ', sort them, park the row', function () { runs.push(left.slice(0, mem).sort()); if (runs.length * mem >= 12) { stage = 2; paint(); say.tell('Every row is sorted on its own, and memory is empty again. Now build one train: <b>take the front wagon that comes first in the alphabet</b>.'); } else { paint(); say.tell('Row ' + runs.length + ' is sorted and parked on disk. The siding is free for the next ' + Math.min(mem, 12 - runs.length * mem) + '.'); } }, 'main'));
      if (stage === 2) acts.appendChild(U.btn('Do the rest for me', function () { while (M.smallestFront(runs) >= 0) { out.push(runs[M.smallestFront(runs)].shift()); compares++; } stage = 3; paint(); say.tell('<b>Sorted: ' + out.join(' ') + '.</b> At each step only ' + Math.ceil(12 / mem) + ' wagons had to be compared: the fronts.', 'good'); }));
      acts.appendChild(U.btn(stage === 3 ? 'Another train' : 'Start again', function () { seed++; fresh(); }, stage === 3 ? 'main' : ''));
    }
    fresh();
  };

  /* ---------- Blocks on machines ---------- */
  L.blocks = function (st) {
    var N = 8, B = 8, scheme = 'three', cells, dead, note = '';
    var grid = h('div', { 'class': 'nodes' }), stats = h('dl', { 'class': 'stats' }), say = U.say(), fix = U.btn('Repair onto the machines still running', repair, 'main');
    U.add(st, [U.seg('Store the file as', [['one', 'One copy'], ['three', 'Three copies'], ['rs', 'Coded, 4+2']], scheme, function (v) { scheme = v; fresh(); }).el, grid, h('div', { 'class': 'acts' }, fix, U.btn('Start again', fresh)), stats, say]);
    function fresh() { cells = M.place(scheme, B, N, 11); dead = {}; paint(); say.tell({ one: 'One copy of each block, A to H. Switch off any machine.', three: 'Each block is on three different machines. Switch off two, any two. Then try for a third.', rs: 'Every four data blocks have two parity blocks (p) worked out from them. Any four of the six bring all of them back. Switch off two machines.' }[scheme]); }
    function deadN() { return Object.keys(dead).filter(function (k) { return dead[k]; }).length; }
    function verdict() {
      var x = M.health(scheme, cells, dead), d = deadN(), lost = [];
      if (!d) return ['All eight machines are running.'];
      if (x.readable) return ['<b>The file can still be read</b> with ' + d + (d === 1 ? ' machine' : ' machines') + ' down. ' + (x.weak ? (scheme === 'rs' ? x.weak + ' of 2 groups have pieces missing' : x.weak + ' of 8 blocks have fewer copies than they should') + '. Repair before more machines go.' : 'Nothing is short of copies.'), 'good'];
      x.lostGroups.forEach(function (g) { if (scheme === 'rs') cells.forEach(function (c) { if (c.group === g && c.data && dead[c.node]) lost.push(c.label); }); else lost.push(String.fromCharCode(65 + g)); });
      if (!lost.length) return ['A group has lost too many pieces to rebuild its parity, though its data blocks survive. Repair cannot help this one.', 'bad'];
      return ['<b>' + (lost.length === 1 ? 'Block ' : 'Blocks ') + U.list(lost) + (lost.length === 1 ? ' is' : ' are') + ' gone.</b> ' + (scheme === 'one' ? 'With one copy, any dead machine takes data with it.' : scheme === 'rs' ? 'That group has fewer than four pieces left, and the sums need four.' : 'All three machines holding ' + (lost.length === 1 ? 'it' : 'them') + ' are down.'), 'bad'];
    }
    function repair() {
      if (!deadN()) { say.tell('Nothing to repair. Switch off a machine first.'); return; }
      var r = M.repair(scheme, cells, dead, N); cells = r.cells; paint();
      if (!r.writes) { say.tell(r.stuck ? 'There are not enough running machines to keep the pieces apart.' : 'There is nothing left to copy from.', 'bad'); return; }
      say.tell('<b>Repaired.</b> The cluster read ' + r.reads + ' blocks over the network to write ' + r.writes + ' new ones (in yellow). ' + (scheme === 'rs' ? 'Each damaged group had to read four pieces, even to rebuild one. That is the price of saving space.' : 'A copy is made from a copy, so it reads just as much as it writes.') + (r.stuck ? ' ' + r.stuck + ' could not be placed, because each piece needs its own machine.' : ''), 'good');
    }
    function paint() {
      U.clear(grid); for (var i = 0; i < N; i++) (function (i) {
        var mine = cells.filter(function (c) { return c.node === i; });
        grid.appendChild(h('button', { type: 'button', 'class': 'node', 'aria-pressed': String(!!dead[i]), 'aria-label': 'Machine ' + (i + 1) + (dead[i] ? ', off' : ', running') + ', holds ' + (mine.map(function (c) { return c.label; }).join(' ') || 'nothing') + '. Press to switch ' + (dead[i] ? 'on' : 'off') + '.', onclick: function () { dead[i] = !dead[i]; paint(); var v = verdict(); say.tell(v[0], v[1]); grid.children[i].focus(); } }, h('span', {}, 'Machine ' + (i + 1)), h('span', { 'class': 'cells' }, mine.map(function (c) { return h('span', { 'class': 'cell' + (c.data ? '' : ' par') + (c.moved ? ' new' : '') }, c.label); })), dead[i] ? h('span', { 'class': 'bad-t' }, 'off') : null));
      })(i);
      var x = M.health(scheme, cells, dead); U.clear(stats);
      U.add(stats, [h('div', {}, h('dt', {}, 'Space used'), h('dd', {}, { one: '1x', three: '3x', rs: '1.5x' }[scheme])), h('div', {}, h('dt', {}, 'Always survives'), h('dd', {}, scheme === 'one' ? '0 losses' : '2 losses')), h('div', {}, h('dt', {}, 'File'), h('dd', { 'class': x.readable ? 'good-t' : 'bad-t' }, x.readable ? 'readable' : 'damaged'))]);
    }
    fresh();
  };

  L.blocksize = function (st) {
    var size = 12, blk = 128e6, box = h('div', { 'class': 'pane' }), say = U.say();
    U.add(st, [h('div', { 'class': 'ctls' }, U.seg('Block size', [[4096, '4 KB'], [4e6, '4 MB'], [128e6, '128 MB']], blk, function (v) { blk = v; paint(); }).el, U.range('Data stored', { min: 9, max: 15, step: .5, value: size, fmt: function (v) { return U.bytes(Math.pow(10, v)); } }, function (v) { size = v; paint(); }).el), box, say]);
    function paint() {
      var b = M.blockMath(Math.pow(10, size), blk), s = b.seekShare; U.clear(box);
      U.add(box, [h('dl', { 'class': 'stats' }, h('div', {}, h('dt', {}, 'Blocks to keep track of'), h('dd', {}, b.blocks >= 1e6 ? (b.blocks / 1e6 >= 1000 ? U.fmt(b.blocks / 1e9) + ' billion' : U.fmt(b.blocks / 1e6) + ' million') : U.fmt(b.blocks))), h('div', {}, h('dt', {}, 'Memory for the records'), h('dd', {}, U.bytes(b.meta)))),
        h('div', { 'class': 'bar', style: '--v:' + s + ';--c:' + (s > .3 ? '#ff6b45' : '#38c98a') }, h('span', {}, 'Share of time a spinning disk spends finding blocks, if they are scattered'), h('output', {}, s > .99 ? '99.7%' : (s * 100).toFixed(s < .1 ? 1 : 0) + '%'), h('i'))]);
      say.tell(b.meta > 100e9 ? 'The metadata service would need ' + U.bytes(b.meta) + ' of memory just to remember where things are.' : s > .9 ? 'Nearly all the time goes on moving the disk head, and almost none on reading.' : blk === 128e6 ? 'Finding the block now costs next to nothing beside reading it.' + (b.last ? ' The last block holds ' + U.bytes(b.last) + ', and takes up only that much.' : '') : 'A middle road: fine on fast drives, with more records to keep.', b.meta > 100e9 || s > .9 ? 'bad' : 'good');
    }
    paint();
  };

  /* ---------- Folder or bucket ---------- */
  L.stores = function (st) {
    var s = M.newStores(), cut = false, busy = null, marks = {};
    var fsT = h('ul', { 'class': 'keys' }), osT = h('ul', { 'class': 'keys' }), fsC = h('ul', { 'class': 'calls', tabindex: 0, 'aria-label': 'Calls to the filesystem' }), osC = h('ul', { 'class': 'calls', tabindex: 0, 'aria-label': 'Requests to the object store' }), say = U.say('Same files on both sides. Start with the list.');
    var power = U.toggle('Cut the power halfway', cut, function (v) { cut = v; });
    var ops = h('div', { 'class': 'acts' }, U.btn('List draft/', list), U.btn('Rename draft/ to done/', rename, 'main'), U.btn('Delete what is in draft/late/', empty), U.btn('Add a line to basel.csv', append), U.btn('Start again', function () { clearTimeout(busy); busy = null; s = M.newStores(); marks = {}; U.clear(fsC); U.clear(osC); paint(); say.tell('Same files on both sides again.'); }));
    U.add(st, [ops, power.el, h('div', { 'class': 'panes' }, h('div', { 'class': 'pane' }, h('h4', {}, 'Filesystem'), fsT, h('p', {}, 'Calls made'), fsC), h('div', { 'class': 'pane' }, h('h4', {}, 'Object store'), osT, h('p', {}, 'Requests made'), osC)), say]);
    var note = function (ul, a) { U.clear(ul); a.forEach(function (x) { ul.appendChild(h('li', {}, x)); }); };
    function paint() {
      U.clear(fsT); U.clear(osT);
      s.fs.dirs.slice().sort().forEach(function (d) { fsT.appendChild(h('li', { 'class': 'dir', style: 'padding-left:' + (d.split('/').length - 1) * 1.3 + 'em' }, d.split('/').pop() + '/')); s.fs.files.filter(function (f) { return f.slice(0, f.lastIndexOf('/')) === d; }).sort().forEach(function (f) { fsT.appendChild(h('li', { style: 'padding-left:' + d.split('/').length * 1.3 + 'em' }, f.split('/').pop())); }); });
      s.os.slice().sort().forEach(function (k) { osT.appendChild(h('li', { 'class': marks[k] ? 'fresh' : '' }, k)); });
    }
    function root() { return s.fs.dirs.indexOf('draft') >= 0; }
    function list() {
      if (busy) return; var a = root() ? M.fsList(s, 'draft') : null, b = M.osList(s, 'draft/');
      note(fsC, ['ls draft/'].concat(a ? a.map(function (x) { return '  ' + x; }) : ['  no such folder'])); note(osC, ['LIST prefix=draft/'].concat(b.length ? b.map(function (x) { return '  ' + x; }) : ['  nothing found']));
      say.tell(!a && !b.length ? 'draft/ is gone from both.' : !a ? 'The folder has moved, but the bucket still has keys under <code>draft/</code>. That rename never finished.' : a.indexOf('late/') >= 0 && !b.some(function (x) { return x.indexOf('late/') > 0; }) ? 'The filesystem still shows an empty <code>late/</code> folder. The bucket has no trace of it.' : 'The filesystem shows one level, with <code>late/</code> as a folder. The object store returns <b>every key that starts with draft/</b>, however deep.');
    }
    function rename() {
      if (busy) return; var steps = M.osRenameSteps(s, 'draft/', 'done/'); marks = {};
      if (root()) { M.fsRename(s, 'draft', 'done'); note(fsC, ['rename("draft", "done")', '  ok, 1 call']); }
      if (!steps.length) { say.tell('There is nothing left under draft/.'); return; }
      var stop = cut ? Math.ceil(steps.length / 2) - 1 : steps.length, i = 0, lines = ['LIST prefix=draft/']; note(osC, lines); paint();
      say.tell('The filesystem is already done. The object store is working through ' + steps.length + ' requests.');
      var step = function () {
        if (i >= stop) { busy = null; var b = M.osList(s, 'draft/').length, c = M.osList(s, 'done/').length;
          if (cut && b) { lines.push('-- power cut --'); note(osC, lines); osC.scrollTop = 999; power.set(cut = false); say.tell('<b>Power cut.</b> The filesystem rename was one step, so it had either happened or not. The bucket has ' + c + (c === 1 ? ' object' : ' objects') + ' under <code>done/</code> and ' + b + ' still under <code>draft/</code>. Anyone reading done/ now sees part of the result. Run the rename again to finish.', 'bad'); }
          else say.tell('Finished, after ' + (steps.length + 1) + ' requests against one call. With 5,000 files it would be over 10,000 requests, and anyone could look while it was half done.', 'good'); return; }
        var x = steps[i++]; M.osApply(s, x); if (x.to) marks[x.to] = 1; lines.push(x.op + ' ' + x.key + (x.to ? ' to ' + x.to : '')); note(osC, lines); osC.scrollTop = 999; paint(); busy = setTimeout(step, U.still() ? 0 : 420);
      };
      busy = setTimeout(step, 200);
    }
    function empty() {
      if (busy) return; var d = root() ? 'draft/late' : 'done/late', f = s.fs.files.filter(function (x) { return x.indexOf(d + '/') === 0; }), k = s.os.filter(function (x) { return x.indexOf('/late/') > 0; });
      s.fs.files = s.fs.files.filter(function (x) { return f.indexOf(x) < 0; }); note(fsC, f.length ? f.map(function (x) { return 'unlink ' + x; }) : ['nothing to delete']); note(osC, k.length ? k.map(function (x) { return 'DELETE ' + x; }) : ['nothing to delete']); k.forEach(function (x) { M.osApply(s, { op: 'DELETE', key: x }); }); paint();
      say.tell('The filesystem keeps an empty folder called <code>late/</code>. In the bucket, "late" was only ever part of a key, and that key is gone. Programs that expect the folder to exist often leave a zero-byte object there.');
    }
    function append() {
      if (busy) return; var p = root() ? 'draft/' : 'done/', k = s.os.filter(function (x) { return /basel/.test(x); })[0] || 'draft/basel.csv';
      note(fsC, ['open ' + p + 'basel.csv for append', 'write 1 line', 'close']); note(osC, ['GET ' + k + ' (all of it)', 'PUT ' + k + ' (all of it, plus a line)']); marks = {}; marks[k] = 1; paint();
      say.tell('The filesystem wrote one line. The object store cannot change an object, so the whole thing was read and written again. If the file were 2 GB, so would that be.');
    }
    paint();
  };

  L.ship = function (st) {
    var gb = 1, net = 1, box = h('div', { 'class': 'bars' }), say = U.say();
    U.add(st, [h('div', { 'class': 'ctls' }, U.seg('Network, gigabits a second', [[1, '1'], [10, '10'], [25, '25'], [100, '100']], net, function (v) { net = v; paint(); }).el, U.range('Data the task reads', { min: 1, max: 40, value: 8, fmt: function (v) { return U.bytes(v * 128e6); } }, function (v) { gb = v * .128; paint(); }).el), box, say]); gb = 8 * .128;
    function paint() {
      var r = M.shipData({ gb: gb, codeMb: 20, gbps: net }), top = Math.max(r.local, r.remote); U.clear(box);
      U.add(box, [h('div', { 'class': 'bar', style: '--v:' + r.local / top + ';--c:#38c98a' }, h('span', {}, 'Send a 20 MB program to the data, read from its disk'), h('output', {}, U.secs(r.local)), h('i')), h('div', { 'class': 'bar', style: '--v:' + r.remote / top + ';--c:#8fd0e8' }, h('span', {}, 'Leave the data in the store, read it over the network'), h('output', {}, U.secs(r.remote)), h('i'))]);
      say.tell(r.ratio > 3 ? 'The network is the bottleneck. Running beside the data is <b>' + Math.round(r.ratio) + ' times quicker</b>.' : r.ratio > 1.15 ? 'Running beside the data still helps, but only ' + r.ratio.toFixed(1) + ' times.' : 'No real difference. The disk is now the slow part, wherever it is. You may as well keep storage separate and scale the two on their own.', r.ratio > 3 ? 'bad' : 'good');
    }
    paint();
  };
})();
