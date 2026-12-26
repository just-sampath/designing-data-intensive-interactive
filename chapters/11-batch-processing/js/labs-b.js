/* Schedulers, MapReduce, the shuffle, crashes and spot machines. */
(function () {
  'use strict';
  var U = window.UI, h = U.h, M = window.Models, L = window.Labs;
  var CITY = { A: 'Aarhus', B: 'Basel', C: 'Cadiz', D: 'Dresden', E: 'Essen', F: 'Faro' };
  var KC = { A: '#ffc629', B: '#8fd0e8', C: '#ff7a55', D: '#9fe0be', E: '#cbb8f5', F: '#ffffff' };
  var rect = function (x, y, w, hh, f, o) { return U.svg('rect', Object.assign({ x: x, y: y, width: Math.max(0, w), height: hh, fill: f }, o || {})); };
  var text = function (x, y, t, s, o) { return U.svg('text', Object.assign({ x: x, y: y, 'font-size': s }, o || {}), String(t)); };

  /* ---------- Scheduler ---------- */
  L.sched = function (st) {
    var small = []; for (var a = 2; a <= 12; a++) small.push({ id: 's' + (a - 1), arr: a, tasks: 4, dur: 3 });
    var SC = {
      equal: { name: 'Three equal jobs', about: 'Jobs A, B and C arrive together. Each has 8 tasks of 4 minutes, and any of them can run alone.', jobs: ['A', 'B', 'C'].map(function (x) { return { id: x, arr: 0, tasks: 8, dur: 4 }; }) },
      gang: { name: 'One giant, many small', about: 'Job G needs all 12 engines at the same moment. Small jobs of 4 tasks keep arriving, one a minute.', jobs: [{ id: 's0', arr: 0, tasks: 6, dur: 3 }, { id: 'G', arr: 1, tasks: 12, dur: 4, gang: true }].concat(small) },
      duel: { name: 'Two giants', about: 'Job A needs 10 engines at the same moment, and job B needs 7. There are 12.', jobs: [{ id: 'A', arr: 0, tasks: 10, dur: 4, gang: true }, { id: 'B', arr: 0, tasks: 7, dur: 4, gang: true }] },
      urgent: { name: 'Something urgent', about: 'A long job L fills the yard. At minute 4 an urgent job U arrives with 8 short tasks.', jobs: [{ id: 'L', arr: 0, tasks: 24, dur: 6 }, { id: 'U', arr: 4, tasks: 8, dur: 2, prio: 1 }] }
    };
    var CO = { A: KC.A, B: KC.B, C: KC.D, G: KC.C, L: KC.D, U: KC.C, s: KC.B };
    var sc = 'equal', po = 'fifo', W = 600, about = h('p'), holder = h('div'), stats = h('dl', { 'class': 'stats' }), key = h('div', { 'class': 'legend' }), say = U.say();
    U.add(st, [h('div', { 'class': 'ctls' }, U.seg('Situation', Object.keys(SC).map(function (k) { return [k, SC[k].name]; }), sc, function (v) { sc = v; paint(); }).el, U.seg('Rule', [['fifo', 'First come'], ['share', 'Share evenly'], ['hold', 'Share and hold'], ['urgent', 'Urgent first']], po, function (v) { po = v; paint(); }).el), about, holder, key, stats, say]);
    function paint() {
      var r = M.schedule(SC[sc].jobs, 12, po), T = Math.max(r.ticks, 12), rh = 17, left = 0, cw = (W - left) / T, H = 12 * rh + 24; if (r.deadlock) { r.ticks = 14; T = 14; cw = W / T; r.grid = r.grid.map(function (g) { var o = []; for (var i = 0; i < 14; i++) o.push(g[0]); return o; }); }
      about.textContent = SC[sc].about + ' ' + { fifo: 'Rule: whoever is first in line gets what they need, and nobody overtakes.', share: 'Rule: give each free engine to the job that has fewest. A job that needs many at once starts only when that many are free.', hold: 'Rule: share evenly, and let a big job hold on to engines until it has enough.', urgent: 'Rule: important jobs first, even if running tasks have to be killed.' }[po];
      var svg = U.svg('svg', { 'class': 'gantt', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Twelve engines over ' + r.ticks + ' minutes. ' + summary(r) });
      var told = {}; r.grid.forEach(function (g, i) {
        svg.appendChild(rect(0, i * rh, W, rh - 2, '#062a2e'));
        var s = 0; while (s < g.length) { var c = g[s], e = s; while (e < g.length && (g[e] ? g[e].id : null) === (c ? c.id : null) && (g[e] ? g[e].hold : 0) === (c ? c.hold : 0)) e++;
          if (c) { var col = CO[c.id.charAt(0)] || '#fff'; if (c.hold) { svg.appendChild(rect(s * cw + 1.5, i * rh + 1.5, (e - s) * cw - 3, rh - 5, 'none', { stroke: col, 'stroke-width': 3, 'stroke-dasharray': '5 4' })); if (cw * (e - s) > 60 && !told[c.id]) { told[c.id] = 1; svg.appendChild(rect(s * cw + 5, i * rh + 1, 84, rh - 4, '#062a2e')); svg.appendChild(text(s * cw + 9, i * rh + 13, c.id + ' holds, idle', 14)); } }
            else { svg.appendChild(rect(s * cw + .5, i * rh, (e - s) * cw - 1.5, rh - 2, col)); if (cw * (e - s) > 15) svg.appendChild(text(s * cw + 5, i * rh + 13, c.id, 14, { style: 'fill:#08272b' })); } }
          s = e; } });
      var step = T > 20 ? 5 : 2; for (var t = 0; t <= T; t += step) svg.appendChild(text(Math.min(W - 14, t * cw), H - 5, t, 14));
      U.clear(holder); holder.appendChild(svg); U.clear(stats); U.clear(key);
      U.add(key, [h('span', {}, 'Rows are engines, left to right is minutes.'), r.held ? h('span', {}, h('i', { style: 'background:none;border:3px dashed #ffffff' }), 'held but idle') : null]);
      var lag = r.jobs.reduce(function (m, j) { return j.wait !== null && j.wait > m.wait ? j : m; }, { wait: 0, id: '' });
      U.add(stats, [st1('All finished', r.deadlock ? 'never' : r.ticks + ' min', r.deadlock), st1('Useful engine time', Math.round(r.util * 100) + '%'), st1('Longest wait to start', r.deadlock ? 'for ever' : lag.wait ? lag.id + ', ' + lag.wait + ' min' : 'none', r.deadlock || lag.wait > 9), st1('Work thrown away', r.wasted ? r.wasted + ' engine min' : 'none', r.wasted > 0)]);
      var v = verdict(r); say.tell(v[0], v[1]);
    }
    function st1(a, b, bad) { return h('div', {}, h('dt', {}, a), h('dd', { 'class': bad ? 'bad-t' : '' }, b)); }
    function summary(r) { return r.deadlock ? 'Nothing ever runs.' : 'Everything is finished after ' + r.ticks + ' minutes.'; }
    function lagOf(r) { return r.jobs.reduce(function (m, x) { return x.id !== 'G' && x.wait > m ? x.wait : m; }, 0); }
    function verdict(r) {
      var j = {}; r.jobs.forEach(function (x) { j[x.id] = x; });
      if (r.deadlock) return ['<b>Deadlock.</b> A has 6 engines and wants 10. B has 6 and is one short of its 7. Neither will let go, so all twelve stand still until somebody steps in.', 'bad'];
      if (sc === 'equal') return po === 'fifo' || po === 'urgent' ? ['A is finished at minute ' + j.A.ended + ', B at ' + j.B.ended + ' and C at ' + j.C.ended + '. C has to stand and watch at first. Now try sharing.'] : ['Everybody starts at once, which looks fairer. But now <b>all three</b> finish at minute ' + j.C.ended + '. First come, first served had A done at 4, and C was no later than this.'];
      if (sc === 'gang') return po === 'share' ? ['<b>Starvation.</b> The engines are always busy, but there are never 12 free together. G waited ' + j.G.wait + ' minutes, and began only because the small jobs stopped arriving.', 'bad'] : po === 'hold' ? ['G keeps every engine it is given until it has twelve. Meanwhile they stand idle: ' + r.held + ' engine minutes wasted, and everything ends much later.', 'bad'] : ['G starts after ' + j.G.wait + ' minutes, because nobody may overtake it. The price is paid by the small jobs behind it, which queue for up to ' + lagOf(r) + ' minutes to do 3 minutes of work.'];
      if (sc === 'duel') return ['One giant runs, then the other. Some of the yard stands idle, but both get done. Now let them <b>hold</b> engines while they wait.', 'good'];
      return po === 'urgent' ? ['U starts at once and finishes at minute ' + j.U.ended + '. To make room, ' + r.wasted + ' engine minutes of L were <b>killed and must be done again</b>, so L ends at ' + j.L.ended + '.'] : ['U waits ' + j.U.wait + ' minutes for tasks that take 2. Nothing is wasted, but nobody would call that urgent.', 'bad'];
    }
    paint(); U.onWidth(holder, function (w) { W = Math.max(280, w); paint(); });
  };

  /* ---------- Orchestrator parts, and a cable to pull ---------- */
  L.cluster = function (st) {
    var c = M.newCluster(), n = 10, gpu = false, rigs = h('div', { 'class': 'rigs' }), log = h('ul', { 'class': 'log-t', tabindex: 0, 'aria-label': 'What the parts are doing' }), say = U.say(), acts = h('div', { 'class': 'acts' }), shown = 0;
    var rn = U.range('Tasks', { min: 4, max: 20, step: 2, value: n, fmt: String }, function (v) { n = v; }), tg = U.toggle('Each task needs a GPU', gpu, function (v) { gpu = v; });
    var send = U.btn('Submit the job', function () { if (c.job && !c.job.done) { say.tell('One job is still running. Let it finish, or start again.'); return; } M.clusterSubmit(c, n, gpu); paint(); say.tell('The scheduler read the table of machines and handed out the tasks. <b>Now pull a cable</b> while they run.'); }, 'main');
    U.add(acts, [send, U.btn('Start again', function () { c = M.newCluster(); shown = 0; U.clear(log); quiet(); paint(); intro(); })]);
    U.add(st, [h('div', { 'class': 'ctls' }, rn.el, tg.el), acts, say, rigs, log]); quiet();
    function quiet() { log.appendChild(h('li', {}, h('b', {}, 'Resource manager'), h('span', {}, 'Four machines known, 16 bays free, no work.'))); }
    function intro() { say.tell('Four machines with four bays each. Every one of them sends a heartbeat each second. Submit a job.'); }
    var cards = c.machines.map(function (m, i) {
      var bays = h('div', { 'class': 'bays', 'aria-hidden': 'true' }), beat = h('p', { 'class': 'beat' }), b = U.btn('', function () { var on = M.clusterCable(c, i); paint(); say.tell(on ? 'Plugged back in. The next heartbeat gets through.' : 'The cable of machine ' + (i + 1) + ' is out. Nobody has been told. <b>Watch how long it takes to notice.</b>', on ? '' : 'bad'); }), el = h('div', { 'class': 'rig' }, h('h4', {}, 'Machine ' + (i + 1)), beat, bays, b);
      rigs.appendChild(el); return { el: el, bays: bays, beat: beat, b: b };
    });
    function paint() {
      c.machines.forEach(function (m, i) {
        var k = cards[i], ago = c.t - m.seen, mine = c.job ? c.job.tasks.filter(function (x) { return x.state === 'run' && x.m === i; }) : [];
        k.el.className = 'rig' + (m.dead ? ' dead' : ago > 0 ? ' quiet' : ''); k.beat.textContent = (m.gpu ? 'Has GPUs. ' : 'No GPU. ') + (m.dead ? 'Treated as dead.' : ago ? 'Silent for ' + ago + (ago === 1 ? ' beat.' : ' beats.') : 'Heartbeat fine.');
        U.clear(k.bays); for (var j = 0; j < 4; j++) k.bays.appendChild(h('b', { 'class': mine[j] ? (m.cable ? 'on' : 'lost') : '' }, mine[j] ? mine[j].id : '')); k.b.textContent = m.cable ? 'Pull the cable' : 'Plug it in';
      });
      for (; shown < c.log.length; shown++) { var e = c.log[shown]; log.appendChild(h('li', {}, h('b', {}, e.who), h('span', {}, e.text))); log.scrollTop = log.scrollHeight; }
    }
    U.tick(st, 1000, function () {
      if (!c.job && c.machines.every(function (m) { return m.cable; })) return;
      var was = c.machines.filter(function (m) { return m.dead; }).length, over = c.job && c.job.done; M.clusterTick(c); paint();
      var now = c.machines.filter(function (m) { return m.dead; }).length, wait = c.job ? c.job.tasks.filter(function (k) { return k.state === 'wait'; }).length : 0;
      if (now > was) say.tell('Three beats of silence, so that machine counts as dead. ' + (!c.job || c.job.done ? 'It had nothing to do, so nothing is lost.' : wait ? wait + ' of its tasks have nowhere to go until a bay is free on a machine that fits.' : 'Its tasks started again on other machines, <b>from the beginning</b>.'), 'bad');
      else if (!over && c.job && c.job.done) { var re = c.job.tasks.filter(function (k) { return k.tries; }).length; say.tell(re ? '<b>Finished anyway.</b> ' + re + (re === 1 ? ' task' : ' tasks') + ' ran twice, and nobody had to step in.' : 'Finished, with no trouble at all. Submit another and pull a cable this time.', 'good'); }
    });
    paint(); intro();
  };

  /* ---------- MapReduce by choosing two functions ---------- */
  L.mr = function (st) {
    var log = M.gateLog(40), shards = [0, 1, 2].map(function (i) { return log.slice(i * 6, i * 6 + 6).map(function (l) { var f = l.split(' '); return { cargo: f[3], dest: f[4], tonnes: +f[5], status: f[6] }; }); });
    var seen = 0, MAP = {
      tonnes: { t: 'City and tonnes', c: 'emit(w.city, w.tonnes)', f: function (w, e) { e(w.dest, w.tonnes); } },
      held: { t: 'Cargo, only if held', c: "if (w.held) emit(w.cargo, 1)", f: function (w, e) { if (w.status === 'held') e(w.cargo, 1); } },
      both: { t: 'City and one', c: 'emit(w.city, 1)', f: function (w, e) { e(w.dest, 1); } },
      bad: { t: 'City and a running counter', c: 'emit(w.city, ++seen)', f: function (w, e) { e(w.dest, ++seen); } }
    }, RED = {
      sum: { t: 'Add them up', c: 'sum(values)', f: function (k, v) { return v.reduce(function (a, b) { return a + b; }, 0); } },
      max: { t: 'Keep the biggest', c: 'max(values)', f: function (k, v) { return Math.max.apply(null, v); } }
    }, JOB = { total: ['Total tonnes for each city', 'tonnes', 'sum'], top: ['The heaviest wagon for each city', 'tonnes', 'max'], held: ['How many wagons of each cargo were held', 'held', 'sum'] };
    var job = 'total', m = 'both', r = 'max', solved = {}, box = h('div', { 'class': 'flow3' }), aim = h('p', { 'class': 'lede' }), say = U.say();
    var pick = function (name, leg, set, cur, fn) { return h('fieldset', { 'class': 'pick' }, h('legend', {}, leg), Object.keys(set).map(function (k) { var i = h('input', { type: 'radio', name: name, value: k }); i.checked = k === cur; i.addEventListener('change', function () { fn(k); run(); }); return h('label', {}, i, h('span', {}, h('b', {}, set[k].t), h('code', {}, set[k].c))); })); };
    var again = U.btn('Kill map task 2 and run it again', function () {
      var x = calc(-1), y = calc(1), same = JSON.stringify(x.reducers) === JSON.stringify(y.reducers); draw(y, 1);
      if (same) say.tell('Task 2 ran twice and the result is <b>exactly the same</b>. The framework can do this at any time without asking you.', 'good');
      else say.tell('Task 2 ran twice and the <b>answer changed</b>. The counter had moved on, so the second run emitted different numbers. Nobody would see an error. The report would just be wrong.', 'bad');
    });
    U.add(st, [U.seg('Job sheet', Object.keys(JOB).map(function (k) { return [k, { total: 'Totals', top: 'Heaviest', held: 'Held cargo' }[k]]; }), job, function (v) { job = v; run(); }).el, aim, h('div', { 'class': 'cards' }, pick('mapper', 'Mapper, once per wagon', MAP, m, function (v) { m = v; }), pick('reducer', 'Reducer, once per key', RED, r, function (v) { r = v; })), h('div', { 'class': 'acts' }, again), box, say]);
    function calc(rerun) { seen = 0; return M.mapReduce(shards, MAP[m].f, RED[r].f, 2, rerun); }
    function outs(x) { return x.reducers[0].out.concat(x.reducers[1].out).map(String).sort().join('|'); }
    function draw(x, twice) {
      U.clear(box); var groups = {}; x.reducers.forEach(function (q) { q.merged.forEach(function (p) { (groups[p[0]] = groups[p[0]] || []).push(p[1]); }); });
      U.add(box, [h('div', { 'class': 'pane' }, h('h4', {}, 'The mappers emit'), h('ul', { 'class': 'pairs' }, x.maps.map(function (o, i) { return [h('li', { 'class': 'sh' }, 'Map task ' + (i + 1) + (twice === i ? ', second run' : '')), h('li', {}, o.map(function (p) { return p[0] + ':' + p[1]; }).join('  ') || 'nothing')]; }))),
        h('div', { 'class': 'pane' }, h('h4', {}, 'The framework sorts'), h('ul', { 'class': 'pairs' }, Object.keys(groups).sort().map(function (k) { return h('li', { 'class': 'grp' }, k + ': ' + groups[k].join(', ')); }))),
        h('div', { 'class': 'pane' }, h('h4', {}, 'The reducers write'), h('ul', { 'class': 'pairs' }, x.reducers.map(function (q, i) { return [h('li', { 'class': 'sh' }, 'Reduce task ' + i), h('li', {}, q.out.map(function (p) { return p[0] + ' ' + p[1]; }).join('  ') || 'nothing')]; })))]);
    }
    function run() {
      aim.textContent = JOB[job][0] + '.'; var x = calc(-1); draw(x);
      var k = JOB[job], want = outs(M.mapReduce(shards, MAP[k[1]].f, RED[k[2]].f, 2, -1));
      if (m === 'bad') { say.tell('This mapper remembers something between records. It runs without any complaint. Now use the button to kill task 2 and run it again.', 'bad'); return; }
      if (outs(x) === want) { solved[job] = 1; say.tell('<b>That answers it.</b> ' + (Object.keys(solved).length < 3 ? 'Take the next job from the sheet.' : 'All three jobs done with four little functions. Now try the mapper with the running counter.'), 'good'); return; }
      var why = m !== k[1] ? (k[1] === 'held' ? 'The question is about cargo, and only held wagons. Does your mapper emit that key, and skip the others?' : m === 'held' ? 'The question is about cities. Your mapper is using cargo as the key.' : 'The key is right, but the value is always 1, so the tonnes never leave the mapper.') : 'The mapper is right. The reducer gets every value for a key. What should it do with them?';
      say.tell(why);
    }
    run();
  };

  /* ---------- Draw the shuffle ---------- */
  L.lay = function (st) {
    var MM = 3, RR = 2, laid = {}, from = null, live = null;
    var box = h('div', { 'class': 'lay' }), svg = U.svg('svg', { 'aria-hidden': 'true' }), left = h('div', { 'class': 'col' }), right = h('div', { 'class': 'col' }), say = U.say(), pins = {}, reds = [];
    for (var m = 0; m < MM; m++) for (var r = 0; r < RR; r++) (function (m, r) { var id = m + '.' + r, b = h('button', { type: 'button', 'class': 'pin r' + r, 'aria-pressed': 'false' }, 'Map ' + (m + 1) + ', file ' + r); pins[id] = b; left.appendChild(b); hook(b, id); })(m, r);
    for (r = 0; r < RR; r++) (function (r) { var b = h('button', { type: 'button', 'class': 'pin big r' + r }, 'Reducer ' + r); reds.push(b); right.appendChild(b); b.addEventListener('click', function () { if (from) join(from, r); else say.tell('Choose a file on the left first, or draw a line from one.'); }); })(r);
    U.add(box, [left, right]); box.insertBefore(svg, box.firstChild);
    U.add(st, [box, h('div', { 'class': 'acts' }, U.btn('Lay the rest for me', function () { Object.keys(pins).forEach(function (id) { laid[id] = 1; }); from = null; done(); }), U.btn('Start again', reset)), say]);
    function mid(el, side) { var b = el.getBoundingClientRect(), o = box.getBoundingClientRect(); return [side ? b.left - o.left : b.right - o.left, b.top - o.top + b.height / 2]; }
    function curve(a, b) { var x = (a[0] + b[0]) / 2; return 'M' + a + 'C' + x + ' ' + a[1] + ' ' + x + ' ' + b[1] + ' ' + b; }
    function paint() {
      U.clear(svg); Object.keys(laid).forEach(function (id) { var r = +id.split('.')[1], a = mid(pins[id]), b = mid(reds[r], 1); b[1] += (+id.split('.')[0] - 1) * 26; svg.appendChild(U.svg('path', { d: curve(a, b), fill: 'none', stroke: r ? KC.B : KC.A, 'stroke-width': 8 })); });
      if (live) svg.appendChild(U.svg('path', { d: 'M' + live.map(function (p) { return p.join(' '); }).join('L'), fill: 'none', stroke: '#fff', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      Object.keys(pins).forEach(function (id) { pins[id].setAttribute('aria-pressed', String(from === id)); pins[id].classList.toggle('laid', !!laid[id]); });
    }
    function done() { paint(); var n = Object.keys(laid).length; if (n === MM * RR) say.tell('<b>All six laid.</b> Map tasks times reducers: 3 x 2. Each reducer hears from every map task, and no two map tasks ever spoke to each other.', 'good'); else say.tell('Laid. ' + (MM * RR - n) + ' to go.'); }
    function join(id, r) { from = null; if (+id.split('.')[1] !== r) { paint(); say.tell('That is file ' + id.split('.')[1] + ', made for reducer ' + id.split('.')[1] + '. If reducer ' + r + ' took it, the same key would end up in two places and both totals would be wrong.', 'bad'); return; } laid[id] = 1; done(); }
    function hook(b, id) {
      var down = false, moved = false, o;
      var pt = function (e) { o = box.getBoundingClientRect(); return [Math.round(e.clientX - o.left), Math.round(e.clientY - o.top)]; };
      b.addEventListener('pointerdown', function (e) { if (laid[id]) return; down = true; moved = false; live = [pt(e)]; try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ } });
      b.addEventListener('pointermove', function (e) { if (!down) return; var p = pt(e), q = live[live.length - 1]; if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 5) return; moved = true; live.push(p); if (live.length > 260) live.shift(); from = id; paint(); });
      var up = function (e) { if (!down) return; down = false; live = null; if (moved) { b.dataset.skip = '1'; setTimeout(function () { delete b.dataset.skip; }, 60); var hit = -1; reds.forEach(function (x, i) { var q = x.getBoundingClientRect(); if (e.clientX > q.left - 14 && e.clientX < q.right + 14 && e.clientY > q.top - 6 && e.clientY < q.bottom + 6) hit = i; }); if (e.type === 'pointerup' && hit >= 0) join(id, hit); else { from = null; paint(); say.tell('Keep going until the line touches a reducer on the right.'); } } else paint(); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      b.addEventListener('click', function () { if (b.dataset.skip) return; if (laid[id]) { say.tell('That one is already laid.'); return; } from = from === id ? null : id; paint(); say.tell(from ? 'Map ' + (+id.charAt(0) + 1) + ', file ' + id.charAt(2) + ' is ready. Now press the reducer it belongs to.' : 'Put back.'); });
    }
    function reset() { laid = {}; from = null; live = null; paint(); say.tell('Three map tasks have each written two files, numbered by reducer. Connect each file to the reducer that should fetch it.'); }
    reset(); U.onWidth(box, paint);
  };

  /* ---------- The shuffle, step by step ---------- */
  L.hump = function (st) {
    var R = 3, step = 0, key = '', hot = false, W = 900;
    var NORMAL = ['DBFACE', 'EBADCB', 'CAFBDE'], HOT = ['DBBACB', 'BBEBCB', 'BAFBDB'];
    var NAMES = ['Split', 'Partition and sort', 'Fetch', 'Merge', 'Reduce'];
    var stage = h('div', { 'class': 'hump' }), svg = U.svg('svg', { 'aria-hidden': 'true' }), cars = [], ghosts = [], zones = [];
    var steps = h('ol', { 'class': 'steps', 'aria-label': 'Steps' }), sb = NAMES.map(function (n, i) { var b = h('button', { type: 'button', onclick: function () { step = i; paint(); } }, n); steps.appendChild(h('li', {}, b)); return b; });
    var next = U.btn('Next step', function () { step = (step + 1) % 5; paint(); }, 'main'), say = U.say();
    U.add(st, [h('div', { 'class': 'ctls' }, U.seg('Reducers', [[2, '2'], [3, '3'], [4, '4']], R, function (v) { R = v; paint(); }).el, U.seg('Follow a city', [['', 'All']].concat('ABCDEF'.split('').map(function (l) { return [l, l]; })), key, function (v) { key = v; paint(); }).el, U.toggle('One very popular city', hot, function (v) { hot = v; build(); paint(); }).el), steps, stage, h('div', { 'class': 'acts' }, next, U.btn('Back to the start', function () { step = 0; paint(); })), say]);
    stage.appendChild(svg);
    function build() { cars.concat(ghosts).forEach(function (c) { stage.removeChild(c.el); }); cars = []; ghosts = []; (hot ? HOT : NORMAL).forEach(function (s, m) { s.split('').forEach(function (l, i) { var g = { l: l, m: m, i: i, el: U.wagon(l, { cls: 'dim' }) }, c = { l: l, m: m, i: i, el: U.wagon(l) }; g.el.setAttribute('aria-hidden', 'true'); c.el.setAttribute('aria-hidden', 'true'); stage.appendChild(g.el); stage.appendChild(c.el); ghosts.push(g); cars.push(c); }); }); }
    function put(c, x, y) { c.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; }
    function zone(x, y, t, c) { var e = h('div', { 'class': 'zone', style: 'left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;' + (c || '') }, t); stage.appendChild(e); zones.push(e); }
    function paint() {
      var wide = W >= 860, P = 41, pad = 14, per = wide ? 9 : Math.max(6, Math.floor((W - pad * 2) / P)), mh = 92, rh = 104;
      var mapX = pad, redX = wide ? W - pad - Math.max(per * P, 380) : pad, H = wide ? Math.max(3 * mh, R * rh) + 34 : 3 * mh + R * rh + 34, m0 = wide ? (H - 3 * mh) / 2 : 6, r0 = wide ? (H - R * rh) / 2 : 3 * mh + 26;
      stage.style.height = H + 'px'; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); U.clear(svg); zones.forEach(function (z) { stage.removeChild(z); }); zones = [];
      var redOf = function (l) { return M.hash(l) % R; };
      var rc = function (r) { return [KC.A, KC.B, KC.C, KC.D][r]; };
      var mapPos = function (sorted) { var pos = []; for (var m = 0; m < 3; m++) { var row = cars.filter(function (c) { return c.m === m; }); if (sorted) row = row.slice().sort(function (a, b) { return redOf(a.l) - redOf(b.l) || (a.l < b.l ? -1 : a.l > b.l ? 1 : a.i - b.i); }); var x = mapX, last = null; row.forEach(function (c) { var r = redOf(c.l); if (sorted && last !== null && r !== last) x += 16; pos.push({ c: c, x: x, y: m0 + m * mh + 26, r: r }); x += P; last = r; }); } return pos; };
      for (var m = 0; m < 3; m++) { var y = m0 + m * mh; zone(mapX, y + 2, 'Map task ' + (m + 1)); svg.appendChild(rect(mapX - 4, y + 60, 6 * P + (R - 1) * 16 + 6, 5, '#7fa9a8')); }
      var mp = mapPos(step > 0);
      if (step > 0) for (m = 0; m < 3; m++) for (var r = 0; r < R; r++) { var g = mp.filter(function (p) { return p.c.m === m && p.r === r; }); if (g.length) { svg.appendChild(rect(g[0].x, m0 + m * mh + 60, g.length * P - 3, 8, rc(r))); zone(g[0].x, m0 + m * mh + 70, 'for ' + r, 'font-size:16px'); } }
      var count = []; for (r = 0; r < R; r++) { count.push(cars.filter(function (c) { return redOf(c.l) === r; }).length); y = r0 + r * rh; svg.appendChild(rect(redX - 4, y + 22, Math.max(per * P, 340), 4, rc(r))); zone(redX, y + 2, 'Reducer ' + r + (step >= 2 ? ', ' + count[r] + ' of 18 wagons' : '')); }
      if (wide && step === 2) mp.reduce(function (s, p) { var id = p.c.m + '.' + p.r; if (!s[id]) { s[id] = 1; var y1 = m0 + p.c.m * mh + 62, y2 = r0 + p.r * rh + 45, x1 = mapX + 6 * P + (R - 1) * 16, x2 = redX - 8, xm = (x1 + x2) / 2; svg.appendChild(U.svg('path', { d: 'M' + x1 + ' ' + y1 + 'C' + xm + ' ' + y1 + ' ' + xm + ' ' + y2 + ' ' + x2 + ' ' + y2, fill: 'none', stroke: rc(p.r), 'stroke-width': 5, opacity: .75 })); } return s; }, {});
      ghosts.forEach(function (g) { var p = mp.filter(function (q) { return q.c.m === g.m && q.c.i === g.i; })[0]; put(g, p.x, p.y); g.el.style.visibility = step >= 2 ? 'visible' : 'hidden'; });
      if (step < 2) mp.forEach(function (p) { put(p.c, p.x, p.y); });
      else for (r = 0; r < R; r++) {
        var mine = cars.filter(function (c) { return redOf(c.l) === r; }).sort(function (a, b) { var k = a.l < b.l ? -1 : a.l > b.l ? 1 : 0; return step === 2 ? a.m - b.m || k || a.i - b.i : k || a.m - b.m || a.i - b.i; }), ks = [];
        mine.forEach(function (c, i) { if (ks.indexOf(c.l) < 0) ks.push(c.l); if (step === 4) put(c, redX + ks.indexOf(c.l) * 112, r0 + r * rh + 32); else put(c, redX + (i % per) * P, r0 + r * rh + 30 + Math.floor(i / per) * 36); });
        if (step === 4) ks.forEach(function (k, i) { zone(redX + i * 112 + 46, r0 + r * rh + 36, mine.filter(function (c) { return c.l === k; }).length + ' for ' + k, 'font:800 24px/1 var(--head);color:#fff'); });
      }
      cars.concat(ghosts).forEach(function (c) { var base = ghosts.indexOf(c) >= 0; c.el.classList.toggle('dim', base || (!!key && c.l !== key)); c.el.classList.toggle('hot', !base && !!key && c.l === key); });
      sb.forEach(function (b, i) { if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); next.textContent = step === 4 ? 'Run it again' : 'Next: ' + NAMES[step + 1].toLowerCase();
      var worst = Math.max.apply(null, count), T = [
        'Three input shards, so three map tasks. Each holds a mixture of cities and knows nothing of the other two.',
        'Each map task works out <b>letter number, divided by ' + R + ', remainder</b> for every wagon, puts it in the file for that reducer and sorts each file.',
        'Each reducer copies its file from <b>every</b> map task. The originals stay behind (the faint ones), so a reducer that crashes can fetch again.',
        'Each reducer merges its sorted files into one. Equal cities are now neighbours, whichever machine they came from.',
        'One pass over the neighbours gives a count per city. Each reducer writes one file, and together those files are the result.'][step];
      if (key) T += ' <b>' + CITY[key] + '</b> is letter ' + M.hash(key) + ', and the remainder after dividing by ' + R + ' is ' + redOf(key) + '. So every map task sends it to reducer ' + redOf(key) + '.';
      if (hot && step >= 2) T += ' <b>Reducer ' + count.indexOf(worst) + ' has ' + worst + ' of the 18 wagons.</b> The others will finish and wait. More reducers do not help, because one city cannot be split by its hash.';
      say.tell(T, hot && step >= 2 ? 'bad' : step === 4 ? 'good' : '');
    }
    build(); paint(); U.onWidth(stage, function (w) { W = w; paint(); });
  };

  /* ---------- Crash a worker ---------- */
  L.crash = function (st) {
    var MO = { restart: 'Start the job over', dfs: 'Save every stage', lineage: 'Recompute what was lost', checkpoint: 'Back to a snapshot' }, WHO = { restart: 'simplest tools', dfs: 'MapReduce', lineage: 'Spark', checkpoint: 'Flink' };
    var mode = 'lineage', cr = [{ w: 1, t: 13 }], W = 700, who = 1, when = 13, holder = h('div'), bars = h('div', { 'class': 'bars' }), key = h('div', { 'class': 'legend' }), say = U.say();
    var seg = U.seg('When a worker dies', Object.keys(MO).map(function (k) { return [k, MO[k]]; }), mode, function (v) { mode = v; paint(); });
    var ws = U.seg('Worker', [[0, '1'], [1, '2'], [2, '3'], [3, '4']], who, function (v) { who = v; }), wr = U.range('Minute', { min: 1, max: 44, value: when, fmt: String }, function (v) { when = v; });
    U.add(st, [seg.el, holder, key, h('div', { 'class': 'ctls' }, ws.el, wr.el, U.btn('Crash it', function () { add(who, when); }, 'main'), U.btn('Clear crashes', function () { cr = []; paint(); })), h('div', { 'class': 'acts' }, U.btn('No crash', function () { cr = []; paint(); }), U.btn('One early', function () { cr = [{ w: 1, t: 3 }]; paint(); }), U.btn('One late', function () { cr = [{ w: 1, t: 21 }]; paint(); }), U.btn('Two', function () { cr = [{ w: 1, t: 9 }, { w: 2, t: 19 }]; paint(); })), bars, say]);
    U.add(key, [['#8fd0e8', 'stage 1'], ['#9fe0be', 'stage 2'], ['#cbb8f5', 'stage 3'], ['#ff6b45', 'lost work']].map(function (k) { return h('span', {}, h('i', { style: '--c:' + k[0] }), k[1]); }).concat(h('span', {}, 'R means run again')));
    function add(w, t) { if (cr.length >= 3) cr.shift(); cr.push({ w: w, t: t }); paint(); }
    function paint() {
      var all = {}; Object.keys(MO).forEach(function (k) { all[k] = M.faultRun(k, cr); });
      var r = all[mode], T = 48, lh = 46, left = 30, cw = (W - left) / T, H = 4 * lh + 26, col = ['#8fd0e8', '#9fe0be', '#cbb8f5'];
      Object.keys(all).forEach(function (k) { T = Math.max(T, all[k].end + 2); }); cw = (W - left) / T;
      var svg = U.svg('svg', { 'class': 'gantt', viewBox: '0 0 ' + W + ' ' + H, role: 'img', style: 'cursor:crosshair;touch-action:manipulation', 'aria-label': 'Four workers over time. The job ends after ' + r.end + ' minutes, with ' + r.redone + ' tasks run again.' });
      for (var k = 0; k < 4; k++) { svg.appendChild(rect(left, k * lh, W - left, lh - 5, '#062a2e')); svg.appendChild(text(6, k * lh + 27, k + 1, 19)); }
      r.bars.forEach(function (b) {
        if (b.how === 'snap') { svg.appendChild(rect(left + b.start * cw, 0, Math.max(3, (b.end - b.start) * cw), 4 * lh - 5, '#ffc629')); return; }
        var w = (b.end - b.start) * cw - 1.5, x = left + b.start * cw, lost = b.how !== 'ok'; svg.appendChild(rect(x, b.w * lh + 3, w, lh - 11, lost ? '#ff6b45' : col[b.s]));
        if (b.again && w > 13) svg.appendChild(text(x + 4, b.w * lh + 25, 'R', 16, { style: 'fill:#08272b' }));
      });
      cr.forEach(function (c) { var x = left + c.t * cw, y = c.w * lh + (lh - 5) / 2; svg.appendChild(U.svg('path', { d: 'M' + (x - 9) + ' ' + (y - 9) + 'l18 18m0 -18l-18 18', stroke: '#fff', 'stroke-width': 9, fill: 'none' })); svg.appendChild(U.svg('path', { d: 'M' + (x - 8) + ' ' + (y - 8) + 'l16 16m0 -16l-16 16', stroke: '#cf3515', 'stroke-width': 5, fill: 'none' })); });
      var ex = left + r.end * cw; svg.appendChild(rect(ex, 0, 3, 4 * lh, '#fff')); for (var t = 0; t <= T; t += 10) svg.appendChild(text(left + t * cw, H - 5, t + (t ? '' : ' min'), 15));
      svg.addEventListener('click', function (e) { var b = svg.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height, w = Math.floor(y / lh), t = Math.round((x - left) / cw * 2) / 2; if (w < 0 || w > 3 || t < .5) return; if (t >= r.end) { say.tell('The job is already over by then. Tap earlier.'); return; } add(w, t); });
      U.clear(holder); holder.appendChild(svg); U.clear(bars); var top = 0; Object.keys(all).forEach(function (k) { top = Math.max(top, all[k].end); });
      Object.keys(all).forEach(function (k) { bars.appendChild(h('div', { 'class': 'bar', style: '--v:' + all[k].end / top + ';--c:' + (k === mode ? '#ffc629' : '#7fa9a8') }, h('span', {}, MO[k] + ' (' + WHO[k] + ')'), h('output', {}, all[k].end + ' min'), h('i'))); });
      var best = Object.keys(all).sort(function (a, b) { return all[a].end - all[b].end; })[0], w = r.notes.length ? r.notes[r.notes.length - 1] : null;
      say.tell(!cr.length ? 'No crash. Saving every stage costs ' + (all.dfs.end - all.restart.end) + ' extra minutes tonight, for protection you did not need. Now tap a worker’s row to crash it.' : !r.notes.length ? 'This plan had finished before the crash.' : 'At minute ' + w.t + ' ' + w.text + ' In all, ' + r.redone + (r.redone === 1 ? ' task was' : ' tasks were') + ' run again. ' + (r.end === all[best].end ? 'Nothing beats this plan on this night.' : '"' + MO[best] + '" would have finished ' + (r.end - all[best].end) + (r.end - all[best].end === 1 ? ' minute' : ' minutes') + ' sooner.'), !cr.length ? '' : r.end === all[best].end ? 'good' : r.end - all[best].end > 8 ? 'bad' : '');
    }
    paint(); U.onWidth(holder, function (w) { W = Math.max(280, w); paint(); });
  };

  L.spot = function (st) {
    var every = 6, len = 3, box = h('div', { 'class': 'bars' }), say = U.say(), LEN = [5, 10, 20, 30, 60, 120, 240, 480];
    U.add(st, [h('div', { 'class': 'ctls' }, U.range('A machine is taken back about every', { min: 1, max: 24, value: every, fmt: function (v) { return v + (v === 1 ? ' hour' : ' hours'); } }, function (v) { every = v; paint(); }).el, U.range('Length of one task', { min: 0, max: 7, value: len, fmt: function (v) { return U.mins(LEN[v]); } }, function (v) { len = v; paint(); }).el), box, say]);
    function paint() {
      var hrs = LEN[len] / 60, s = M.spot(hrs, 1 / every, .7), rel = s.cost / s.onDemand, top = Math.max(1, rel); U.clear(box);
      U.add(box, [h('div', { 'class': 'bar', style: '--v:' + 1 / top + ';--c:#7fa9a8' }, h('span', {}, 'Normal machine'), h('output', {}, '$100'), h('i')), h('div', { 'class': 'bar', style: '--v:' + Math.min(1, rel / top) + ';--c:' + (rel < .5 ? '#38c98a' : rel < 1 ? '#ffc629' : '#ff6b45') }, h('span', {}, 'Spot machine at 70% off, counting lost work'), h('output', {}, rel > 100 ? 'over $10,000' : '$' + U.fmt(rel * 100)), h('i'))]);
      say.tell('Each task needs ' + (s.attempts < 1.05 ? 'barely more than one attempt' : (s.attempts > 100 ? 'over 100' : s.attempts.toFixed(1)) + ' attempts on average') + '. ' + (rel < .4 ? 'Almost the whole discount is yours.' : rel < 1 ? 'Still cheaper, though lost work is eating into the saving.' : '<b>The cheap machine now costs more.</b> Tasks this long are usually killed before they finish.'), rel < .5 ? 'good' : rel < 1 ? '' : 'bad');
    }
    paint();
  };
})();
