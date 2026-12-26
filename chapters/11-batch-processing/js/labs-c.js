/* Dataflow, joins, planning, workflows, graphs, delivery and the last round. */
(function () {
  'use strict';
  var U = window.UI, h = U.h, M = window.Models, L = window.Labs;
  var st1 = function (a, b, mood) { return h('div', {}, h('dt', {}, a), h('dd', { 'class': mood ? mood + '-t' : '' }, b)); };
  var bar = function (label, val, share, col) { return h('div', { 'class': 'bar', style: '--v:' + Math.max(0, Math.min(1, share)) + ';--c:' + col }, h('span', {}, label), h('output', {}, val), h('i')); };

  /* ---------- Where is a shuffle needed? ---------- */
  L.plan = function (st) {
    var OPS = ['Read every scan', 'Drop the wagons that were held', 'Work out the price of each scan', 'Add up the price for each customer', 'Attach the region of each customer', 'Add up the price for each region'];
    var GAPS = [
      { need: false, yes: 'Dropping a record means looking at that record alone. It does not matter which machine it is on.', no: 'Right. Each scan is judged on its own, wherever it is.' },
      { need: false, yes: 'The price of one scan depends on that scan only, so nothing has to move.', no: 'Right. Another step that handles one record at a time.' },
      { need: true, yes: 'Right. One customer’s scans are on many machines, and they have to meet to be added up.', no: 'Each machine would get only its own part of a customer’s total. All the scans for a customer must come to one place first.' },
      { need: false, yes: 'There is one row per customer by now, and a small region table can be copied to every worker. Nothing big has to move.', no: 'Right. The totals are already arranged by customer, and the small region table can be copied to each worker.' },
      { need: true, yes: 'Right. The key changes from customer to region, so the rows must be gathered in a new way.', no: 'Customers of one region are spread over all the machines. A new key means a new shuffle.' }];
    var pick = [], list = h('ol', { 'class': 'chain' }), say = U.say();
    U.add(st, [list, h('div', { 'class': 'acts' }, U.btn('Start again', function () { pick = []; paint(); })), say]);
    function paint() {
      U.clear(list);
      OPS.forEach(function (o, i) {
        list.appendChild(h('li', {}, h('div', { 'class': 'op' }, o), i < 5 ? (function () {
          var g = GAPS[i], v = pick[i], ok = v === g.need, set = function (x) { return function () { pick[i] = x; paint(); var b = list.children[i].querySelectorAll('button')[x ? 1 : 0]; if (b) b.focus(); }; };
          return h('div', { 'class': 'gap' + (v === true ? ' cut' : '') }, h('div', { 'class': 'seg', role: 'group', 'aria-label': 'Between "' + o + '" and "' + OPS[i + 1] + '"' }, h('button', { type: 'button', 'aria-pressed': String(v === false), onclick: set(false) }, 'Carry on'), h('button', { type: 'button', 'aria-pressed': String(v === true), onclick: set(true) }, 'Shuffle')),
            v === undefined ? null : h('p', { 'class': ok ? 'good-t' : 'bad-t', role: 'status' }, v ? g.yes : g.no));
        })() : null));
      });
      var right = GAPS.filter(function (g, i) { return pick[i] === g.need; }).length, seen = pick.filter(function (x) { return x !== undefined; }).length;
      say.tell(right === 5 ? '<b>Two shuffles.</b> So the engine needs three groups of steps, called stages: read, drop and price together, then total and attach, then the regional total. MapReduce would have saved everything to shared storage several times on the way.' : seen ? right + ' of 5 are right so far.' : 'Five gaps to decide. For each, ask: does the next step need records that may be on another machine?', right === 5 ? 'good' : '');
    }
    paint();
  };

  /* ---------- MapReduce chain against a dataflow engine ---------- */
  L.race = function (st) {
    var on = { fuse: false, sortless: false, memory: false, stream: false, reuse: false }, NAME = { sortless: 'Sort only where needed', fuse: 'Run neighbours together', memory: 'Keep in-between data close', stream: 'Start early', reuse: 'Reuse the workers' };
    var COL = { boot: '#cbb8f5', work: '#8fd0e8', shuffle: '#ffc629', dfs: '#ff7a55', waste: '#ffffff', mem: '#9fe0be' }, TXT = { work: 'useful work', shuffle: 'shuffle', dfs: 'writing to shared storage', waste: 'sorting nobody needs', boot: 'starting workers', mem: 'keeping data on the worker' };
    var tog = {}, holder = h('div'), key = h('div', { 'class': 'legend' }), stats = h('dl', { 'class': 'stats' }), say = U.say(), W = 800, last = null;
    U.add(st, [h('div', { 'class': 'acts' }, Object.keys(NAME).map(function (k) { tog[k] = U.toggle(NAME[k], false, function (v) { var a = M.dataflow(on).total; on[k] = v; paint(a, k); }); return tog[k].el; })), h('div', { 'class': 'acts' }, U.btn('All off: chained MapReduce', function () { all(false); }), U.btn('All on: a dataflow engine', function () { all(true); }, 'main')), holder, key, stats, say]);
    Object.keys(TXT).forEach(function (k) { key.appendChild(h('span', {}, h('i', { style: '--c:' + COL[k] }), TXT[k])); });
    function all(v) { Object.keys(on).forEach(function (k) { on[k] = v; tog[k].set(v); }); paint(); }
    function paint(was, k) {
      var ref = M.dataflow({}), r = M.dataflow(on), H = 62, top = ref.sum, f = r.total / r.sum;
      var draw = function (steps, y, sc) { var x = 0; steps.forEach(function (s) { var w = s.min * sc / top * W; svg.appendChild(U.svg('rect', { x: x, y: y, width: Math.max(1, w - 1.5), height: 40, fill: COL[s.kind] })); x += w; }); return x; };
      var svg = U.svg('svg', { 'class': 'gantt', viewBox: '0 0 ' + W + ' ' + (H * 2 + 18), role: 'img', 'aria-label': 'Chained MapReduce takes ' + Math.round(ref.total) + ' minutes. Your engine takes ' + Math.round(r.total) + '.' });
      svg.appendChild(U.svg('text', { x: 0, y: 14, 'font-size': 17 }, 'Chained MapReduce jobs')); draw(ref.steps, 20, 1);
      svg.appendChild(U.svg('text', { x: 0, y: H + 20, 'font-size': 17 }, 'Your engine')); draw(r.steps, H + 27, f);
      U.clear(holder); holder.appendChild(svg); U.clear(stats);
      U.add(stats, [st1('MapReduce chain', ref.total.toFixed(1).replace('.0', '') + ' min'), st1('Your engine', r.total.toFixed(1).replace('.0', '') + ' min', r.total < 20 ? 'good' : ''), st1('Trips to shared storage', String(r.saves), r.saves > 1 ? 'bad' : 'good')]);
      var n = Object.keys(on).filter(function (x) { return on[x]; }).length, d = was ? was - r.total : 0;
      say.tell(!n ? 'Look at the colours. Less than half of the time is useful work. Turn something on.' : k ? '<b>' + NAME[k] + '</b> ' + (d > 0 ? 'saved ' + d.toFixed(1) + ' minutes. ' : 'was saving ' + (-d).toFixed(1) + ' minutes. ') + { sortless: 'The map output still gets sorted where the shuffle needs it.', fuse: 'Whole jobs disappear, along with their start-up and their saves.', memory: 'The storage writes held three copies each. A local copy is enough if you can make it again.', stream: 'Later steps begin on early results, so the stages overlap.', reuse: 'No new Java process for every task.' }[k] : n === 5 ? 'Same answer in less than half the time, with one trip to shared storage: the final result.' : 'Turn another one on.', n === 5 ? 'good' : '');
    }
    paint(); U.onWidth(holder, function (w) { W = Math.max(280, w); paint(); });
  };

  /* ---------- One reducer, row by row ---------- */
  L.step = function (st) {
    var first = true, at = -1, rows, trace, list = h('ol', { 'class': 'rows', 'aria-label': 'Rows arriving at the reducer' }), mem = h('div', { 'class': 'pane' }), out = h('div', { 'class': 'pane' }), say = U.say();
    var go = U.btn('Read the next row', function () { if (at >= rows.length - 1) at = -1; else at++; paint(); }, 'main');
    U.add(st, [U.toggle('Contract first (secondary sort)', first, function (v) { first = v; at = -1; paint(); }).el, h('div', { 'class': 'walk' }, list, h('div', { style: 'display:grid;gap:14px;align-content:start' }, mem, out)), h('div', { 'class': 'acts' }, go, U.btn('Start again', function () { at = -1; paint(); })), say]);
    function paint() {
      rows = M.joinRows(first); trace = M.joinTrace(rows); U.clear(list); U.clear(mem); U.clear(out);
      rows.forEach(function (r, i) { list.appendChild(h('li', { 'class': r.kind + (i < at ? ' past' : ''), 'aria-current': i === at ? 'step' : null }, h('b', {}, r.k), h('span', {}, r.kind), h('span', {}, r.kind === 'scan' ? r.at + ', ' + r.v + ' t' : '$' + r.v + ' a tonne'))); });
      var t = at < 0 ? null : trace[at], peak = 0; for (var i = 0; i <= at; i++) peak = Math.max(peak, trace[i].parked + (trace[i].held ? 1 : 0));
      U.add(mem, [h('h4', {}, 'In memory now'), h('p', {}, !t ? 'Nothing.' : (t.held ? 'Contract for ' + rows[at].k + ': $' + t.held + ' a tonne. Bill so far: $' + t.bill + '. ' : 'No contract yet. ') + (t.parked ? t.parked + (t.parked === 1 ? ' scan' : ' scans') + ' waiting for one.' : 'No scans waiting.')), h('p', { 'class': peak > 1 ? 'bad-t' : 'good-t' }, 'Most held at once: ' + peak + (peak === 1 ? ' row' : ' rows'))]);
      U.add(out, [h('h4', {}, 'Bills written'), h('p', {}, t && t.out.length ? t.out.map(function (o) { return o[0] + ' owes $' + o[1]; }).join(', ') + '.' : 'Nothing yet.')]);
      go.textContent = at < 0 ? 'Read the first row' : at === rows.length - 1 ? 'Read it all again' : 'Read the next row';
      var W = { keep: 'A new customer. The rows are sorted, so the last one cannot come back: its bill is final. Remember this contract.', emit: 'The rate is already in hand. Add tonnes times rate to the bill, and forget the scan.', park: 'A scan, but its contract has not come yet. <b>It has to wait in memory.</b> A customer with ten million scans would fill the machine.', flush: 'Here is the contract at last. Every waiting scan can now be priced.' };
      say.tell(!t ? (first ? 'The rows are sorted by customer, and within each customer the contract comes first.' : 'Still sorted by customer, but within a customer the rows come in any order.') : at === rows.length - 1 ? (peak > 1 ? 'Same bills, but up to ' + peak + ' rows had to be kept. With real data that could be millions.' : '<b>Done.</b> Three customers joined and billed in one pass, with one contract and one running total in memory.') : at === 0 && t.did === 'keep' ? 'The first customer. Remember this contract, and start a bill at zero.' : W[t.did], !t ? '' : t.did === 'park' || (at === rows.length - 1 && peak > 1) ? 'bad' : at === rows.length - 1 ? 'good' : '');
    }
    paint();
  };

  /* ---------- Which join? ---------- */
  L.joinplan = function (st) {
    var S = [0.01, 0.05, 0.2, 0.5, 1, 1.5, 2, 5, 20, 100, 500, 2000], s = 1, mem = 4, skew = false, W = 40, BIG = 2000, box = h('div', { 'class': 'panes three' }), say = U.say();
    U.add(st, [h('p', {}, 'The big table has 2 TB of scans. The cluster has 40 workers, each with a 10 gigabit network.'), h('div', { 'class': 'ctls' }, U.range('Smaller table', { min: 0, max: S.length - 1, value: s, fmt: function (v) { return U.bytes(S[v] * 1e9); } }, function (v) { s = v; paint(); }).el, U.seg('Free memory per worker', [[4, '4 GB'], [16, '16 GB'], [64, '64 GB']], mem, function (v) { mem = v; paint(); }).el, U.toggle('One customer owns a quarter of the scans', skew, function (v) { skew = v; paint(); }).el), box, say]);
    function paint() {
      var p = M.joinPlan({ big: BIG, small: S[s], workers: W, mem: mem, skew: skew }), best = Object.keys(p).filter(function (k) { return p[k].ok; }).sort(function (a, b) { return p[a].secs - p[b].secs; })[0];
      var T = { merge: ['Sort-merge', 'Shuffle both, sort, merge.'], cast: ['Broadcast hash', 'Copy the small table to every worker.'], part: ['Partitioned hash', 'Shuffle both, then hash each slice.'] }; U.clear(box);
      ['merge', 'cast', 'part'].forEach(function (k) { var x = p[k]; box.appendChild(h('div', { 'class': 'pane', style: k === best ? 'box-shadow:inset 0 0 0 4px var(--lamp)' : '' }, h('h4', {}, T[k][0]), h('p', {}, T[k][1]), h('dl', { 'class': 'stats' }, st1('Over the network', U.bytes(x.moved * 1e9)), st1('Time', x.ok ? U.secs(x.secs) : 'fails', x.ok ? '' : 'bad')), h('p', { 'class': x.ok ? k === best ? 'good-t' : '' : 'bad-t' }, x.ok ? k === best ? 'Quickest here.' : k === 'merge' ? 'Works at any size.' : 'Fits in memory.' : 'Needs ' + U.bytes(x.mem * 1e9) + ' of memory in each worker.'))); });
      say.tell(!p.cast.ok ? 'A ' + U.bytes(S[s] * 1e9) + ' table grows to about ' + U.bytes(p.cast.mem * 1e9) + ' once it is a hash table, and <b>every</b> worker needs all of it. Broadcast is off the list. ' + (skew ? 'And with one giant customer, one worker gets a quarter of all scans while the rest wait.' : best === 'merge' ? 'Not even a slice fits, so only the sort-merge join is left.' : 'Slices of it still fit, so shuffle and hash.') : skew ? 'The giant customer ruins both shuffling joins, because all its scans go to one worker. <b>Broadcast does not care</b>, since the scans never move.' : best === 'cast' ? 'The small table fits, so nobody moves the 2 TB. That alone makes it the quickest.' : 'Every worker has room for the whole table, but sending ' + U.bytes(S[s] * 1e9) + ' to each of them and loading it takes longer than one shuffle. <b>Fitting is not the same as winning.</b>', !p.cast.ok ? 'bad' : 'good');
    }
    paint();
  };

  /* ---------- Plan a query ---------- */
  L.optimise = function (st) {
    var T = M.tables(), O = [['scans', 'wagons', 'customers'], ['wagons', 'customers', 'scans'], ['scans', 'customers', 'wagons'], ['customers', 'wagons', 'scans']], N = { scans: 'scans (6,000)', wagons: 'wagons (300)', customers: 'customers (40)' };
    var o = 0, early = false, prune = false, best = null, runs = 0, box = h('div', { 'class': 'pane' }), say = U.say(), costs = [];
    O.forEach(function (x, i) { [false, true].forEach(function (e) { costs.push({ o: i, e: e, w: M.queryRun(T, x, e, true).work }); }); }); costs.sort(function (a, b) { return a.w - b.w; }); best = costs[0];
    var so = U.seg('Join in this order', O.map(function (x, i) { return [i, x.join(', ')]; }), o, function (v) { o = v; paint(); }), te = U.toggle('Filter before joining', early, function (v) { early = v; paint(); }), tp = U.toggle('Read only the columns needed', prune, function (v) { prune = v; paint(); });
    U.add(st, [h('pre', { 'class': 'out', style: 'min-height:0', tabindex: 0, 'aria-label': 'The query' }, "SELECT count(*) FROM scans\n  JOIN wagons    USING (wagon)\n  JOIN customers USING (cust)\nWHERE wagons.type = 'tank'\n  AND customers.country = 'NO'"), so.el, h('div', { 'class': 'acts' }, te.el, tp.el), box, h('div', { 'class': 'acts' }, U.btn('Let the optimiser choose', function () { o = best.o; early = best.e; prune = true; so.set(o); te.set(early); tp.set(true); paint(true); }, 'main'), U.btn('Start again', function () { o = 0; early = prune = false; so.set(0); te.set(false); tp.set(false); paint(); })), say]);
    function paint(auto) {
      var r = M.queryRun(T, O[o], early, prune), top = 24000, sh = function (v) { return Math.min(1, Math.log(v + 1) / Math.log(top)); }; U.clear(box);
      U.add(box, [h('div', { 'class': 'bars' }, r.steps.map(function (s, i) { return bar(i ? 'After joining ' + s.name + (s.cross ? ', with nothing to match on' : '') : 'Start with ' + N[s.name] + (early && s.name !== 'scans' ? ', filtered' : ''), U.fmt(s.rows) + ' rows', sh(s.rows), s.cross ? '#ff6b45' : '#8fd0e8'); })), h('dl', { 'class': 'stats' }, st1('Rows handled', U.fmt(r.work), r.work === best.w ? 'good' : r.work > 20000 ? 'bad' : ''), st1('Values read', U.fmt(r.cells), prune ? 'good' : ''), st1('Answer', r.cross ? 'gave up' : String(r.result), r.cross ? 'bad' : ''))]);
      say.tell(auto ? 'It estimated the cost of every order, with and without early filters, and took the cheapest: <b>' + O[o].join(', ') + '</b>. Small tables first, so the big one is met last by only a handful of wagons. (A real engine often broadcasts those few rows.)' : r.cross ? 'Scans and customers share no column, so every scan is paired with every customer. That is a <b>cross join</b>, and it nearly always means a mistake.' : r.work === best.w ? '<b>You matched the optimiser.</b> Filter first, small tables first.' : !early ? 'The answer is ' + r.result + ', but rows were carried all the way through only to be thrown out at the end. Filter earlier.' : 'Better. Could the big table come in later, when there is less to match?', auto || r.work === best.w ? 'good' : r.cross ? 'bad' : '');
    }
    paint();
  };

  /* ---------- Eager and lazy DataFrames ---------- */
  L.lazy = function (st) {
    var T = M.tables(), lazy = false, sorted = false, at = 0, work = 0, seed = 1, last = null, list = h('ol', { 'class': 'script', 'aria-label': 'The script' }), plan = h('div', { 'class': 'pane' }), stats = h('dl', { 'class': 'stats' }), say = U.say(), acts = h('div', { 'class': 'acts' });
    U.add(st, [h('div', { 'class': 'ctls' }, U.seg('Library', [[false, 'Pandas, on a laptop'], [true, 'Spark, on a cluster']], lazy, function (v) { lazy = v; fresh(); }).el, U.toggle('Sort before taking three', sorted, function (v) { sorted = v; fresh(); }).el), h('div', { 'class': 'walk' }, list, h('div', { style: 'display:grid;gap:16px;align-content:start' }, stats, plan)), acts, say]);
    function lines() { return ['s = read("scans")', 'j = s.join(read("wagons"), on="wagon")', 't = j.filter(type == "tank")'].concat(sorted ? ['t = t.sort("scan_id")'] : [], ['t.head(3)']); }
    function cost(f, i) { var end = i === lines().length - 1; return end ? f.costs[4] : f.costs[i]; }
    function fresh() { at = 0; work = 0; last = null; paint(); say.tell(lazy ? 'The same script, written for Spark. Run it line by line and watch the count of rows.' : 'A script anyone could write. Run it line by line and watch the count of rows.'); }
    function go() {
      var f = M.frame(T, lazy, sorted, seed), n = lines().length;
      if (at === n) { seed++; var old = last; f = M.frame(T, lazy, sorted, seed); work += cost(f, n - 1); last = f.first; paint(); say.tell(!lazy ? 'The same three rows. Pandas keeps rows in order, so "first" means something.' : sorted ? 'The same three rows again, because now you said what order you want.' : '<b>' + (old.join() === last.join() ? 'The same three, this time by luck.' : 'Three different rows.') + '</b> No order was promised, so you get whatever the quickest worker sends. Switch on the sort and try again.', lazy && !sorted ? 'bad' : 'good'); return; }
      var c = cost(f, at); work += c; at++; if (at === n) last = f.first; paint();
      say.tell(at === n ? (lazy ? '<b>Now it works.</b> It had the whole script in view, so it kept only the tank wagons first and never built the big joined table. Run the last line again and look at the rows.' : 'Done, after touching ' + U.fmt(work) + ' rows. Most of them were joined first and thrown away after. Now run the same script on Spark.') : lazy ? 'That line came back at once. <b>No data was touched.</b> It only added a step to the plan.' : 'Pandas did the work immediately: ' + U.fmt(c) + ' rows for that line.', at === n && lazy ? 'good' : '');
    }
    function paint() {
      var f = M.frame(T, lazy, sorted, seed), L2 = lines(), n = L2.length; U.clear(list); U.clear(stats); U.clear(plan); U.clear(acts);
      L2.forEach(function (x, i) { var ran = i < at, noted = ran && lazy && at < n; list.appendChild(h('li', { 'class': ran ? noted ? 'noted' : 'ran' : '' }, h('code', {}, x), h('span', {}, !ran ? 'not run yet' : noted ? 'noted in the plan, 0 rows' : lazy ? i === n - 1 ? 'ran the whole plan, ' + U.fmt(cost(f, i)) + ' rows' : 'done as part of the plan' : cost(f, i) ? U.fmt(cost(f, i)) + ' rows handled' : 'took the first three'))); });
      U.add(stats, [st1('Rows handled so far', U.fmt(work), work > 15000 ? 'bad' : ''), st1('First three scans', last ? last.join(', ') : 'none yet')]);
      U.add(plan, [h('h4', {}, lazy ? at === n ? 'The plan it ran' : 'The plan so far' : 'The plan'), !lazy ? h('p', {}, 'There is none. Each line runs before the next is read.') : !at ? h('p', {}, 'Empty.') : h('ol', { 'class': 'planlist' }, (at === n ? f.plan : ['Read scans', 'Join wagons', 'Keep tanks'].concat(sorted ? ['Sort'] : []).slice(0, at)).map(function (x) { return h('li', {}, x); }))]);
      U.add(acts, [U.btn(at === 0 ? 'Run the first line' : at < n ? 'Run the next line' : 'Run the last line again', go, 'main'), U.btn('Start again', fresh)]);
    }
    fresh();
  };

  /* ---------- A workflow with a failure ---------- */
  L.dag = function (st) {
    var J = M.flowJobs, fault = {}, keep = null, res = null, holder = h('div'), say = U.say(), acts = h('div', { 'class': 'acts' }), W = 800, retries = 1;
    var at = { scans: [0, 0], orders: [0, 2], clean: [1, 0], delays: [2, 0], bill: [2, 1], forecast: [1, 2], board: [3, 0.5] };
    U.add(st, [h('p', {}, 'Tap a job to change what will happen to it: fine, a passing hiccup, or a broken input.'), holder, U.seg('Retries', [[0, 'None'], [1, 'One'], [2, 'Two']], retries, function (v) { retries = v; res = null; paint(); }).el, acts, say]);
    var C = { wait: '#164d53', done: '#38c98a', kept: '#7fa9a8', failed: '#ff6b45', blocked: '#062a2e' }, S = { done: 'done', kept: 'kept from before', failed: 'failed', blocked: 'held back' };
    function run() { res = M.flowRun(fault, retries, keep); paint(); var f = J.filter(function (j) { return res.jobs[j.id].state === 'failed'; }), b = J.filter(function (j) { return res.jobs[j.id].state === 'blocked'; }), again = J.filter(function (j) { return res.jobs[j.id].tries > 1 && res.jobs[j.id].state === 'done'; });
      say.tell(f.length ? '<b>' + f[0].name + ' failed' + (retries ? ' every time' : '') + '.</b> ' + (b.length ? U.list(b.map(function (j) { return j.name; })) + (b.length > 1 ? ' were' : ' was') + ' held back, because running on missing data would be worse than being late. ' : '') + 'Everything else finished. ' + (fault[f[0].id] === 'once' ? 'It was only a hiccup. One retry would have cured it.' : 'Retrying cannot repair a broken input. Fix it, then rerun.') : again.length ? '<b>' + again[0].name + ' failed once and was retried.</b> It cost ' + J.filter(function (j) { return j.id === again[0].id; })[0].dur + ' extra minutes on that job, and nobody was woken up.' : keep ? '<b>Repaired.</b> Only the failed job and those after it ran. The rest kept their finished output.' : 'A quiet night: done in ' + res.end + ' minutes. Jobs with no link between them ran side by side.', f.length ? 'bad' : 'good'); }
    function paint() {
      var tall = W < 640, bw = tall ? Math.min(158, (W - 24) / 2) : Math.min(210, (W - 90) / 4), bh = 62, pos = {};
      var TP = { scans: [0, 0], orders: [1, 0], clean: [0, 1], forecast: [1, 1], bill: [0.5, 2], delays: [0, 3], board: [1, 3] };
      J.forEach(function (j) { var p = tall ? TP[j.id] : at[j.id]; pos[j.id] = tall ? [p[0] * (W - bw - 6) + 3, p[1] * 104 + 4] : [p[0] * (W - bw - 6) / 3 + 3, p[1] * 92 + 6]; });
      var H = tall ? 3 * 104 + bh + 10 : 2 * 92 + bh + 12, svg = U.svg('svg', { 'class': 'dag', viewBox: '0 0 ' + W + ' ' + H, role: 'group', 'aria-label': 'Seven jobs and what each depends on' });
      var tip = function (x, y, right, c) { return U.svg('path', { d: right ? 'M' + x + ' ' + y + 'l-14 -10v20z' : 'M' + x + ' ' + y + 'l-10 -14h20z', fill: c }); };
      /* Some lines are routed by hand, so that none of them runs behind a job it has nothing to do with. */
      var route = function (n, id) {
        var a = pos[n], b = pos[id], mid = W / 2, y1 = a[1] + bh, y2 = b[1] - 9, ax = a[0] + bw / 2, bx = b[0] + bw / 2;
        if (!tall) { var x1 = a[0] + bw, x2 = b[0], h1 = a[1] + bh / 2, h2 = b[1] + bh / 2, m = (x1 + x2) / 2; if (n === 'orders' && id === 'bill') return { d: 'M' + ax + ' ' + a[1] + 'V' + (h2 + 22) + 'Q' + ax + ' ' + h2 + ' ' + (ax + 22) + ' ' + h2 + 'H' + (x2 - 9), x: x2, y: h2, right: true }; return { d: 'M' + x1 + ' ' + h1 + 'C' + m + ' ' + h1 + ' ' + m + ' ' + h2 + ' ' + (x2 - 9) + ' ' + h2, x: x2, y: h2, right: true }; }
        if (n === 'delays') return { d: 'M' + (a[0] + bw) + ' ' + (a[1] + bh / 2) + 'H' + (b[0] - 9), x: b[0], y: b[1] + bh / 2, right: true };
        if (n === 'orders' && id === 'bill') return { d: 'M' + (a[0] + 18) + ' ' + y1 + 'C' + (a[0] + 18) + ' ' + (y1 + 26) + ' ' + mid + ' ' + (y1 + 16) + ' ' + mid + ' ' + (y1 + 44) + 'V' + y2, x: mid, y: b[1] };
        if (id === 'delays') return { d: 'M' + (a[0] + 26) + ' ' + y1 + 'V' + y2, x: a[0] + 26, y: b[1] };
        if (n === 'clean') { ax = a[0] + bw * .75; bx = b[0] + bw * .2; }
        if (id === 'board') { ax = a[0] + bw * .8; }
        return { d: 'M' + ax + ' ' + y1 + 'C' + ax + ' ' + (y1 + 22) + ' ' + bx + ' ' + (y2 - 20) + ' ' + bx + ' ' + y2, x: bx, y: b[1] };
      };
      J.forEach(function (j) { j.needs.forEach(function (n) { var q = route(n, j.id), ok = res && ['done', 'kept'].indexOf(res.jobs[n].state) >= 0, c = ok ? '#38c98a' : res ? '#ff6b45' : '#7fa9a8'; svg.appendChild(U.svg('path', { d: q.d, fill: 'none', stroke: c, 'stroke-width': 6, 'stroke-dasharray': res && !ok ? '8 6' : 'none' })); svg.appendChild(tip(q.x, q.y, q.right, c)); }); });
      J.forEach(function (j) {
        var p = pos[j.id], s = res ? res.jobs[j.id] : null, f = fault[j.id], fill = s ? C[s.state] : '#ffffff', dark = s && s.state === 'blocked', sub = s ? S[s.state] + (s.tries > 1 ? ', ' + s.tries + ' tries' : '') : f === 'once' ? 'hiccup' : f === 'always' ? 'broken input' : j.dur + ' min';
        var next = function () { fault[j.id] = !f ? 'once' : f === 'once' ? 'always' : undefined; if (!fault[j.id]) delete fault[j.id]; res = null; keep = null; paint(); say.tell(!f ? j.name + ' will fail once, then work. A network blip, say.' : f === 'once' ? j.name + ' has a broken input file and will fail every time.' : j.name + ' is fine again.'); var e = svg.parentNode ? null : holder.querySelector('[data-j="' + j.id + '"]'); if (e) e.focus(); };
        var g = U.svg('g', { 'class': 'job', tabindex: 0, role: 'button', 'data-j': j.id, 'aria-label': j.name + ', ' + sub + '. Press to change what happens to it.' });
        g.appendChild(U.svg('rect', { 'class': 'ring', x: p[0], y: p[1], width: bw, height: bh, fill: fill, stroke: f ? '#ffc629' : dark ? '#7fa9a8' : fill, 'stroke-width': 5 }));
        g.appendChild(U.svg('text', { x: p[0] + 11, y: p[1] + 26, 'font-size': 18, fill: dark ? '#fff' : '#08272b' }, j.name)); g.appendChild(U.svg('text', { x: p[0] + 11, y: p[1] + 48, 'font-size': 16, fill: dark ? '#fff' : '#08272b', style: 'font-weight:500' }, sub));
        g.addEventListener('click', next); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } }); svg.appendChild(g);
      });
      U.clear(holder); holder.appendChild(svg); U.clear(acts); var broke = res && J.some(function (j) { return res.jobs[j.id].state === 'failed'; });
      U.add(acts, [broke ? U.btn('Fix the cause and rerun from there', function () { keep = {}; J.forEach(function (j) { if (['done', 'kept'].indexOf(res.jobs[j.id].state) >= 0) keep[j.id] = 1; }); fault = {}; run(); }, 'main') : U.btn('Run the night', function () { keep = null; run(); }, 'main'), U.btn('Clear', function () { fault = {}; keep = null; res = null; paint(); say.tell('All seven jobs are healthy. Tap one to give it trouble.'); })]);
    }
    paint(); say.tell('All seven jobs are healthy. Tap one to give it trouble.'); U.onWidth(holder, function (w) { W = Math.max(280, w); paint(); });
  };

  /* ---------- Supersteps ---------- */
  L.bsp = function (st) {
    var src = 'A', cut = {}, s = M.bspStart(src), holder = h('div'), say = U.say(), stats = h('dl', { 'class': 'stats' }), focus = null;
    var P = { A: [50, 170], B: [150, 75], C: [150, 265], D: [255, 170], E: [360, 170], F: [470, 75], G: [470, 265], H: [585, 265], J: [650, 110] };
    var go = U.btn('Run one round', function () { if (s.halted) { s = M.bspStart(src); paint(); intro(); return; } s = M.bspStep(s, cut); paint(); tell(); }, 'main');
    U.add(st, [holder, h('div', { 'class': 'acts' }, go, U.btn('Start again', function () { cut = {}; src = 'A'; s = M.bspStart(src); paint(); intro(); })), stats, say]);
    function intro() { say.tell('Station ' + src + ' knows it is 0 hops from itself. Nobody else knows anything. Tap another station to start there, or tap a track to cut it.'); }
    function tell() { var inf = M.net.nodes.filter(function (n) { return s.val[n] === Infinity; }); say.tell(s.halted ? '<b>Finished in round ' + s.round + '.</b> ' + (s.round === 1 ? 'Station ' + src + ' has no track left to write along. ' : 'The last post told nobody anything new, so nobody wrote, and everything went quiet. ') + (inf.length ? U.list(inf) + (inf.length > 1 ? ' were' : ' was') + ' never reached.' : 'Every station knows its distance, and none of them ever saw the whole map.') : (s.round === 1 ? 'Round 1: <b>' + src + '</b> wrote ' + s.mail.length + (s.mail.length === 1 ? ' message' : ' messages') + '. ' : 'Round ' + s.round + ': the post from round ' + (s.round - 1) + ' was read. <b>' + U.list(s.active) + '</b> learned something new and wrote ' + s.mail.length + (s.mail.length === 1 ? ' message' : ' messages') + '. ') + 'They wait on the yellow tracks until everybody has finished, and are read in round ' + (s.round + 1) + '.', s.halted ? 'good' : ''); }
    function paint() {
      var svg = U.svg('svg', { 'class': 'netmap', viewBox: '0 0 700 340', role: 'group', 'aria-label': 'Nine stations joined by tracks' }), used = {}; s.mail.forEach(function (m) { used[m.e] = 1; });
      M.net.edges.forEach(function (e, i) { var a = P[e[0]], b = P[e[1]], d = 'M' + a.join(' ') + 'L' + b.join(' '); var g = U.svg('g', { tabindex: 0, role: 'button', 'data-f': 'e' + i, 'aria-pressed': String(!!cut[i]), 'aria-label': 'Track from ' + e[0] + ' to ' + e[1] + (cut[i] ? ', cut' : '') + '. Press to ' + (cut[i] ? 'mend' : 'cut') + ' it.' });
        g.appendChild(U.svg('path', { d: d, stroke: 'transparent', 'stroke-width': Math.min(96, Math.max(44, Math.ceil(44 * 700 / (holder.clientWidth || 700)))) })); g.appendChild(U.svg('path', { 'class': 'ring', d: d, stroke: cut[i] ? '#ff6b45' : used[i] ? '#ffc629' : '#7fa9a8', 'stroke-width': cut[i] ? 5 : 10, 'stroke-dasharray': cut[i] ? '4 14' : 'none' }));
        var f = function () { cut[i] = !cut[i]; s = M.bspStart(src); focus = 'e' + i; paint(); say.tell('Track ' + e[0] + ' to ' + e[1] + (cut[i] ? ' is cut.' : ' is mended.') + ' Back to round zero.'); }; g.addEventListener('click', f); g.addEventListener('keydown', function (x) { if (x.key === 'Enter' || x.key === ' ') { x.preventDefault(); f(); } }); svg.appendChild(g); });
      M.net.nodes.forEach(function (n) { var p = P[n], v = s.val[n], act = s.active.indexOf(n) >= 0 && !s.halted, g = U.svg('g', { tabindex: 0, role: 'button', 'data-f': n, 'aria-label': 'Station ' + n + ', ' + (v === Infinity ? 'distance unknown' : v + ' hops') + '. Press to start from here.' });
        g.appendChild(U.svg('circle', { cx: p[0], cy: p[1], r: 36, fill: 'transparent' }));
        g.appendChild(U.svg('circle', { 'class': 'ring', cx: p[0], cy: p[1], r: 30, fill: v === Infinity ? '#062a2e' : act ? '#ffc629' : '#ffffff', stroke: v === Infinity ? '#7fa9a8' : '#08272b', 'stroke-width': 4 })); g.appendChild(U.svg('text', { x: p[0], y: p[1] + 11, 'text-anchor': 'middle', 'font-size': 34, fill: v === Infinity ? '#fff' : '#08272b' }, v === Infinity ? '?' : String(v))); g.appendChild(U.svg('text', { x: p[0], y: p[1] - 38, 'text-anchor': 'middle', 'font-size': 30, fill: '#fff' }, n));
        var f = function () { src = n; s = M.bspStart(src); focus = n; paint(); intro(); }; g.addEventListener('click', f); g.addEventListener('keydown', function (x) { if (x.key === 'Enter' || x.key === ' ') { x.preventDefault(); f(); } }); svg.appendChild(g); });
      U.clear(holder); holder.appendChild(svg); if (focus) { var e = holder.querySelector('[data-f="' + focus + '"]'); if (e) e.focus({ preventScroll: true }); focus = null; }
      go.textContent = s.halted ? 'Back to round zero' : 'Run round ' + (s.round + 1); U.clear(stats); U.add(stats, [st1('Rounds', String(s.round)), st1('Messages sent', String(s.sent)), st1('Stations reached', M.net.nodes.filter(function (n) { return s.val[n] < Infinity; }).length + ' of 9')]);
    }
    paint(); intro();
  };

  /* ---------- Text for a language model ---------- */
  L.prep = function (st) {
    var on = { strip: false, quality: false, dedupe: false }, list = h('ul', { 'class': 'pages' }), stats = h('dl', { 'class': 'stats' }), say = U.say();
    U.add(st, [h('div', { 'class': 'acts' }, [['strip', '1. Strip the markup'], ['quality', '2. Drop the junk'], ['dedupe', '3. Drop duplicates']].map(function (x) { return U.toggle(x[1], false, function (v) { on[x[0]] = v; paint(); }).el; })), list, stats, say]);
    function paint() {
      var r = M.prep(on), base = M.prep({}), left = {}; r.docs.forEach(function (d) { left[d.i] = d.text; }); U.clear(list); U.clear(stats);
      M.docs.forEach(function (d, i) { var ok = left[i] !== undefined; list.appendChild(h('li', { 'class': ok ? '' : 'gone' }, h('span', {}, ok ? left[i] || '(empty)' : d), ok ? null : h('span', { 'class': 'why' }, 'dropped: ' + r.why[i]))); });
      U.add(stats, [st1('Pages kept', r.docs.length + ' of 8'), st1('Tokens to train on', String(r.tokens)), st1('Tokens saved', Math.round((1 - r.tokens / base.tokens) * 100) + '%')]);
      var all = on.strip && on.quality && on.dedupe;
      say.tell(all ? '<b>Three clean, different pages.</b> The model reads ' + r.tokens + ' tokens and not ' + base.tokens + '.' : on.dedupe && !on.strip ? 'Two pairs of pages say the same thing, but their tags differ, so the duplicate check sees nothing wrong. Strip the markup first.' : on.strip && !on.quality ? 'The tags are gone. Shouting adverts and rubbish are still there.' : on.quality && !on.dedupe ? 'The junk has gone. Two sentences still appear twice, and the model would learn them twice.' : 'Eight raw pages. Tags and symbols count as tokens too, and every token costs money to train on.', all ? 'good' : on.dedupe && !on.strip ? 'bad' : '');
    }
    paint();
  };

  /* ---------- Delivering the results ---------- */
  L.handover = function (st) {
    var how = 'direct', crash = 'no', workers = 12, pace = 3000, gate = true, keyed = false, W = 700, r = null, t = 0, stop = null, opts = h('div', { 'class': 'ctls' }), holder = h('div'), stats = h('dl', { 'class': 'stats' }), key = h('div', { 'class': 'legend' }), say = U.say(), go = U.btn('Deliver', run, 'main');
    U.add(st, [U.seg('Route', [['direct', 'Write directly'], ['stream', 'Through a stream'], ['bulk', 'Build files and swap']], how, function (v) { how = v; clear(); options(); }).el, opts, h('div', { 'class': 'acts' }, go, U.btn('Reset', function () { clear(); })), holder, key, stats, say]);
    U.add(key, [h('span', {}, h('i', { style: '--c:#8fd0e8' }), 'load from customers'), h('span', {}, h('i', { style: '--c:#ff7a55' }), 'load from the job'), h('span', {}, h('i', { style: 'background:none;border-top:4px dashed #ffc629;height:4px' }), 'most the database can do')]);
    function options() {
      U.clear(opts); if (how === 'direct') opts.appendChild(U.range('Workers writing at once', { min: 1, max: 12, value: workers, fmt: String }, function (v) { workers = v; clear(); }).el);
      if (how === 'stream') U.add(opts, [U.range('Rows a second the database reads', { min: 1000, max: 9000, step: 1000, value: pace, fmt: U.fmt }, function (v) { pace = v; clear(); }).el, U.toggle('Hide rows until the finished marker', gate, function (v) { gate = v; clear(); }).el]);
      if (how !== 'bulk') opts.appendChild(U.toggle('Give each row a key, so a repeat overwrites', keyed, function (v) { keyed = v; clear(); }).el);
      opts.appendChild(U.seg('A worker crashes', [['no', 'No'], ['retry', 'Yes, retried'], ['abort', 'Yes, job gives up']], crash, function (v) { crash = v; clear(); }).el);
    }
    function clear() { if (stop) stop(); stop = null; r = null; t = 0; go.textContent = 'Deliver'; paint(); say.tell({ direct: 'Every task opens a connection and inserts its rows.', stream: 'The job writes to a stream. The database takes rows from it at a pace you set.', bulk: 'The job builds the database files itself. The store then copies them in and switches over.' }[how]); }
    function run() {
      if (stop) stop(); r = M.handover({ how: how, workers: workers, pace: pace, gate: how === 'stream' && gate, key: how !== 'bulk' && keyed, crash: crash !== 'no', recover: crash }); t = 0;
      holder.scrollIntoView({ block: 'nearest' }); /* the chart only plays while it is on screen */
      if (U.still()) { t = r.ticks.length; paint(); end(); return; }
      stop = U.tick(holder, 110, function () { t++; paint(); if (t >= r.ticks.length) { stop(); stop = null; paint(); end(); } }); say.tell('Delivering. Watch the load and what customers can see.');
    }
    function end() {
      go.textContent = 'Deliver again'; var slow = r.worst > 500, half = r.partialSeen, bad = [], T = '';
      if (slow) bad.push('the site crawled (pages took ' + r.worst + ' ms)'); if (half) bad.push(r.finished ? 'for a while customers saw only part of the new rows' : 'customers are left with ' + U.fmt(r.visible) + ' of ' + U.fmt(r.total) + ' rows'); if (r.dup) bad.push(U.fmt(r.dup) + ' rows are there twice');
      if (!bad.length) T = r.finished ? '<b>Nobody noticed a thing.</b> ' + (how === 'bulk' ? 'The new version appeared in one move after ' + r.secs + ' seconds, and the old files are still there if you need to go back.' : 'The rows trickled in behind a curtain, and all appeared together after ' + r.secs + ' seconds.') : '<b>The job failed, and customers never knew.</b> They still see yesterday’s complete data. Fix it and deliver again.';
      else T = 'Not good: ' + U.list(bad) + '. ' + (slow && how === 'direct' ? 'Try fewer workers, or another route.' : slow ? 'Slow the reading down.' : half && how === 'stream' ? 'Hide the rows until the marker arrives.' : half && how === 'direct' ? 'Writing row by row, there is no moment when everything changes at once.' : r.dup ? 'The marker hides unfinished work, but it cannot tell that a retried task sent its rows a second time. Give each row a key.' : '');
      say.tell(T, bad.length ? 'bad' : 'good');
    }
    function paint() {
      var H = 190, base = 160, N = r ? Math.max(20, r.ticks.length) : 20, cw = W / N, y = function (v) { return base - Math.min(v, 14000) / 14000 * 150; }, svg = U.svg('svg', { 'class': 'gantt', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Load on the database each second' });
      svg.appendChild(U.svg('rect', { x: 0, y: 0, width: W, height: base, fill: '#062a2e' }));
      for (var i = 0; i < N; i++) { var k = r && i < t ? r.ticks[i] : null, over = k ? k.load - 4000 : 0; svg.appendChild(U.svg('rect', { x: i * cw, y: y(4000), width: cw - 1.5, height: base - y(4000), fill: k || !r ? '#8fd0e8' : '#2f6166' })); if (over > 0) svg.appendChild(U.svg('rect', { x: i * cw, y: y(k.load), width: cw - 1.5, height: y(4000) - y(k.load), fill: '#ff7a55' })); }
      svg.appendChild(U.svg('path', { d: 'M0 ' + y(10000) + 'H' + W, stroke: '#ffc629', 'stroke-width': 4, 'stroke-dasharray': '12 8' })); svg.appendChild(U.svg('text', { x: 0, y: H - 8, 'font-size': 16 }, 'seconds')); svg.appendChild(U.svg('text', { x: W, y: H - 8, 'font-size': 16, 'text-anchor': 'end' }, N));
      U.clear(holder); holder.appendChild(svg); var k2 = r && t ? r.ticks[Math.min(t, r.ticks.length) - 1] : null; U.clear(stats);
      U.add(stats, [st1(r && !stop && t >= r.ticks.length ? 'Slowest page' : 'Page time now', (r && !stop && t >= r.ticks.length ? r.worst : k2 ? k2.lat : 13) + ' ms', (r && !stop && t >= r.ticks.length ? r.worst : k2 ? k2.lat : 13) > 100 ? 'bad' : 'good'), st1('New rows customers see', (k2 ? U.fmt(k2.visible) : '0') + ' of 120,000', k2 && k2.visible && k2.visible !== 120000 ? 'bad' : ''), how === 'stream' ? st1('Waiting in the stream', k2 ? U.fmt(k2.queue) : '0') : null]);
    }
    options(); clear(); U.onWidth(holder, function (w) { W = Math.max(280, w); paint(); });
  };

  /* ---------- The whole night ---------- */
  L.night = function (st) {
    var D = {
      input: ['The scans', [['keep', 'Never touch them. Write clean copies elsewhere'], ['overwrite', 'Clean them in place to save space']]],
      join: ['The join', [['merge', 'Shuffle both tables and merge'], ['cast', 'Copy the smaller table to every worker'], ['lookup', 'Ask the live database about each scan']]],
      engine: ['Running the steps', [['chain', 'A chain of MapReduce jobs'], ['flow', 'One dataflow job']]],
      machines: ['Machines', [['ondemand', 'Normal machines, full price'], ['spotlong', 'Spot machines, two hour tasks'], ['spot', 'Spot machines, five minute tasks']]],
      flow: ['Starting the billing job', [['cron', 'At a fixed time each night'], ['dag', 'When all its inputs are complete']]],
      serve: ['Getting bills to the site', [['direct', 'Insert rows from every task'], ['stream', 'A stream with a finished marker'], ['bulk', 'Build the files and swap them in']]]
    }, d = {}, brief = 'bill', won = {}, brl = h('p', { 'class': 'lede' }), box = h('div', { 'class': 'plan-grid' }), acts = h('div', { 'class': 'acts' }), res = h('div'), say = U.say('Six decisions. There is no trick: read the brief, then choose what you would defend in a design review.');
    var bs = U.seg('Tonight’s brief', Object.keys(M.briefs).map(function (k) { return [k, M.briefs[k].name]; }), brief, function (v) { brief = v; tell(); U.clear(res); say.tell(Object.keys(d).length === 6 ? 'New facts, same plan. Does it still hold? Run it, or change it first.' : 'Read the facts first. They change which choices are good.'); });
    function tell() { brl.textContent = M.briefs[brief].text; }
    function build() { U.clear(box); Object.keys(D).forEach(function (k) { box.appendChild(h('fieldset', { 'class': 'pick' }, h('legend', {}, D[k][0]), D[k][1].map(function (o) { var i = h('input', { type: 'radio', name: 'night-' + k, value: o[0] }); i.checked = d[k] === o[0]; i.addEventListener('change', function () { d[k] = o[0]; bar2(); }); return h('label', {}, i, h('b', {}, o[1])); }))); }); }
    function bar2() { U.clear(acts); var n = Object.keys(d).length, go = U.btn(n < 6 ? 6 - n + (n === 5 ? ' decision left' : ' decisions left') : 'Run the night', run, 'main'); go.disabled = n < 6; U.add(acts, [go, U.btn('Clear the plan', function () { d = {}; build(); bar2(); U.clear(res); won = {}; say.tell('A clean sheet. Six decisions.'); })]); }
    function run() {
      var r = M.night(d, brief); U.clear(res);
      var v = function (ok, t, s) { return h('div', { 'class': 'verdict' + (ok ? '' : ' no') }, h('b', {}, t), h('span', {}, s)); };
      U.add(res, [h('div', { 'class': 'verdicts' }, v(r.onTime, r.onTime ? 'On time' : 'Late', 'Finished at ' + U.clock(r.min) + (r.onTime ? ', ' + U.mins(-r.late) + ' before the first train.' : ', ' + U.mins(r.late) + ' after the first train left.')), v(r.right, r.right ? 'Correct' : 'Wrong', r.right ? 'Every result is right, and customers only saw finished ones.' : r.wrong.join(' ')), v(r.cheap, r.cheap ? 'Good value' : 'Expensive', 'The night cost about $' + r.cost + ' in machines.')), h('ol', { 'class': 'board', style: 'margin-top:20px' }, r.log.map(function (e) { return h('li', { 'class': e.good ? 'fine' : 'poor' }, h('span', { 'class': 'at' }, U.clock(e.at)), h('span', {}, e.text), h('span', { 'class': 'len' }, e.min ? U.mins(e.min) : 'no delay')); }))]);
      var worst = r.log.filter(function (e) { return !e.good; }).sort(function (a, b) { return (r.right ? 0 : b.hurt - a.hurt) || b.min - a.min; })[0], all = r.onTime && r.right && r.cheap;
      if (all && !worst) won[brief] = 1; var left = Object.keys(M.briefs).filter(function (k) { return !won[k]; });
      say.tell(all && !worst ? '<b>A clean night.</b> ' + (left.length ? 'Now keep this plan and change the brief to <b>' + M.briefs[left[0]].name.toLowerCase() + '</b>. Which choices still hold?' : 'All three briefs are done, and no single plan won them all. Say out loud which fact changed which choice. That is the answer an interviewer wants.') : all ? '<b>All three lamps are green.</b> The slowest choice was this one: ' + worst.text + ' Change it and run again.' : 'Your costliest decision: ' + (worst ? worst.text : 'the machines, at full price.') + ' Change that one first and run again.', all ? 'good' : 'bad');
      res.scrollIntoView({ block: 'nearest', behavior: U.still() ? 'auto' : 'smooth' });
    }
    U.add(st, [bs.el, brl, box, acts, say, res]); tell(); build(); bar2();
  };
})();
