/* Exhibits about long jobs that restart, and about the people in the data. */
(function () {
  'use strict';
  var CW = window.CW, h = CW.h, ex = CW.ex, fmt = CW.fmt;

  /* ---- a 100-hour job that saves its state now and then ---- */
  CW.runJob = function (o, seed) {
    var r = CW.rng(seed), need = 100, save = 0.25, done = 0, clock = 0, log = [], fail = -Math.log(1 - r()) * o.mtbf;
    while (done < need && clock < 1500) {
      var chunk = Math.min(o.every, need - done), end = clock + chunk + (done + chunk < need ? save : 0);
      if (fail < end) {
        log.push(['lost', Math.max(0.05, fail - clock)]);
        log.push(['fix', 1]);
        clock = fail + 1;
        fail = clock - Math.log(1 - r()) * o.mtbf;
      } else {
        log.push(['work', chunk]);
        if (end > clock + chunk) { log.push(['save', save]); }
        clock = end;
        done += chunk;
      }
    }
    return { time: clock, log: log, ok: done >= need };
  };
  ex.checkpoint = function (host) {
    var steps = [0.5, 1, 2, 4, 8, 16, 32, 100], o = { every: 32, mtbf: 24 };
    var stage = CW.frame(host, { title: 'Save, crash, carry on', tryIt: 'A lake simulation needs 100 hours. Nodes fail, and then everything stops and restarts from the last save. Each save takes 15 minutes. How often should it save?',
      reset: function () { o = { every: 32, mtbf: 24 }; a.set(6); b.set(24); paint(); }, notice: 'save rarely and one crash wipes out a day. Save all the time and saving becomes the job. The best spot moves when failures get more common.' });
    var bar = h('div.jobline', { role: 'img' }), res = CW.live();
    var a = CW.slider('Save every', { min: 0, max: 7, value: 6, fmt: function (v) { return steps[v] === 100 ? 'never' : steps[v] === 0.5 ? '30 minutes' : steps[v] + (steps[v] === 1 ? ' hour' : ' hours'); } }, function (v) { o.every = steps[v]; paint(); });
    var b = CW.slider('Something fails about every', { min: 6, max: 120, step: 6, value: 24, fmt: function (v) { return v + ' hours'; } }, function (v) { o.mtbf = v; paint(); });
    stage.appendChild(h('div.controls', null, a, b)); stage.appendChild(bar);
    stage.appendChild(h('p.key', null, [['work', 'progress kept'], ['save', 'saving'], ['lost', 'work lost'], ['fix', 'repair']].map(function (k) { return h('span', null, h('i.' + k[0]), k[1]); })));
    stage.appendChild(res);
    function mean(e) { var t = 0; for (var i = 0; i < 60; i++) { t += CW.runJob({ every: e, mtbf: o.mtbf }, 100 + i).time; } return t / 60; }
    function paint() {
      var run = CW.runJob(o, 103), avg = mean(o.every), best = steps[0], lost = 0;
      steps.forEach(function (s) { if (mean(s) < mean(best)) { best = s; } });
      CW.clear(bar);
      run.log.forEach(function (x) { if (x[0] === 'lost') { lost += x[1]; } bar.appendChild(h('i.' + x[0], { style: 'flex-grow:' + x[1].toFixed(2) })); });
      bar.setAttribute('aria-label', 'One run: ' + Math.round(run.time) + ' hours in total, ' + Math.round(lost) + ' hours of work lost');
      var many = avg > 1000;
      CW.say(res, '<div class="nums"><div><b>' + (run.ok ? Math.round(run.time) + ' h' : 'never ends') + '</b><span>this run</span></div><div><b>' + Math.round(lost) + ' h</b><span>of work lost in it</span></div><div><b>' + (many ? 'over 1,000' : Math.round(avg)) + ' h</b><span>average of 60 runs</span></div></div><p>' +
        (o.every === best ? '<strong>That is the best of these settings.</strong>' : o.every > best ? 'Each crash throws away too much. Save more often.' : 'You are spending too much time saving. Save less often.') +
        ' <em class="tag">Workshop extra</em> A handy rule: save about every √(2 × save time × time between failures). Here that is ' + Math.sqrt(2 * 0.25 * o.mtbf).toFixed(1) + ' hours.</p>', o.every === best ? 'good' : 'bad');
    }
    paint();
  };

  /* ---- 64 machines wired three ways, with the load on every cable worked out ---- */
  CW.hall = function (kind, job) {
    // Every machine sends one load per round. Routes: along the row, then the column; the short way round a loop; or up to a switch and down again, spread evenly.
    var load = {}, cables = [], hops = 0, sent = 0, K = 8;
    function id(r, c) { return 'n' + (r * K + c); }
    function cable(a, b) { cables.push([a, b]); load[a + '>' + b] = 0; load[b + '>' + a] = 0; }
    function send(path, w) { for (var i = 1; i < path.length; i++) { load[path[i - 1] + '>' + path[i]] += w; hops += w; } }
    for (var r = 0; r < K; r++) {
      for (var c = 0; c < K; c++) {
        if (kind === 'clos') { cable(id(r, c), 'l' + c); cable('l' + r, 's' + c); continue; }
        if (c < K - 1 || kind === 'torus') { cable(id(r, c), id(r, (c + 1) % K)); }
        if (r < K - 1 || kind === 'torus') { cable(id(r, c), id((r + 1) % K, c)); }
      }
    }
    function walk(r, c, r2, c2, dc, dr) {
      var p = [id(r, c)];
      while (c !== c2) { c = (c + dc + K) % K; p.push(id(r, c)); }
      while (r !== r2) { r = (r + dr + K) % K; p.push(id(r, c)); }
      return p;
    }
    function ship(r, c, r2, c2, w) {
      sent += w;
      if (kind === 'clos') {
        if (c === c2) { send([id(r, c), 'l' + c, id(r2, c2)], w); return; }
        for (var s = 0; s < K; s++) { send([id(r, c), 'l' + c, 's' + s, 'l' + c2, id(r2, c2)], w / K); }
        return;
      }
      if (kind === 'torus' && Math.abs(c - c2) === K / 2) { send(walk(r, c, r2, c2, 1, 1), w / 2); send(walk(r, c, r2, c2, -1, 1), w / 2); return; }
      send(walk(r, c, r2, c2, c2 > c ? 1 : -1, r2 > r ? 1 : -1), w);
    }
    for (r = 0; r < K; r++) {
      for (c = 0; c < K; c++) {
        if (job === 'half') { ship(r, c, r, (c + K / 2) % K, 1); continue; }
        var near = [[r, c + 1], [r, c - 1], [r + 1, c], [r - 1, c]].filter(function (x) { return x[0] >= 0 && x[0] < K && x[1] >= 0 && x[1] < K; });
        near.forEach(function (x) { ship(r, c, x[0], x[1], 1 / near.length); });
      }
    }
    var busiest = 0;
    var out = cables.map(function (x) { var v = Math.max(load[x[0] + '>' + x[1]], load[x[1] + '>' + x[0]]); busiest = Math.max(busiest, v); return { a: x[0], b: x[1], load: v }; });
    return { cables: out, busiest: busiest, hops: hops / sent, cut: { grid: K, torus: 2 * K, clos: K * K / 2 }[kind], switches: kind === 'clos' ? 2 * K : 0 };
  };
  ex.wiring = function (host) {
    var kind = 'grid', job = 'near', NS = 'http://www.w3.org/2000/svg';
    var stage = CW.frame(host, { title: 'Wire up the hall', tryIt: 'Sixty-four machines, and every one has a load to send. Choose who talks to whom, then find the wiring that finishes first. A thick red cable is a queue.',
      reset: function () { kind = 'grid'; job = 'near'; k.set(kind, true); j.set(job, true); paint(); },
      notice: 'the dashed line cuts the hall in half. When the two halves talk, only the cables that cross it matter.' });
    var pic = h('div.hall', { role: 'img' }), cap = h('p.hall-cap'), res = CW.live();
    var j = CW.seg('Who talks to whom', [['near', 'Each machine to its neighbours'], ['half', 'Each half to the other half']], job, function (v) { job = v; paint(); });
    var k = CW.seg('Wiring', [['grid', 'Grid'], ['torus', 'Grid with joined edges'], ['clos', 'Layers of switches']], kind, function (v) { kind = v; paint(); });
    stage.appendChild(h('div', null, pic, cap));
    stage.appendChild(h('div.hall-side', null, j, k, res));
    function s(tag, a, to) { var e = document.createElementNS(NS, tag); for (var x in a) { e.setAttribute(x, a[x]); } to.appendChild(e); return e; }
    function spot(id) {
      var n = Number(id.slice(1)), r = Math.floor(n / 8), c = n % 8;
      if (id[0] === 's') { return [26 + n * 49.7, 26]; }
      if (id[0] === 'l') { return [26 + n * 49.7, 128]; }
      if (kind !== 'clos') { return [50 + c * 42.86, 24 + r * 36]; }
      // Eight strands hang from each switch, longest in the middle.
      return [26 + c * 49.7 + (r < 4 ? r - 4.35 : r - 2.65) * 4.3, 176 + (r < 4 ? r : 7 - r) * 28];
    }
    function paint() {
      var m = CW.hall(kind, job), svg;
      CW.clear(pic);
      svg = s('svg', { viewBox: '0 0 400 300', 'aria-hidden': 'true' }, pic);
      m.cables.slice().sort(function (a, b) { return a.load - b.load; }).forEach(function (x) {
        var a = spot(x.a), b = spot(x.b), look = { 'class': x.load > 1.25 ? 'hot' : x.load ? 'on' : 'idle', 'stroke-width': x.load ? 1.1 + x.load * 1.5 : 1.1, fill: 'none' };
        if (kind === 'torus' && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 60) {
          // A cable round the back shows as a stub at each edge.
          var over = a[1] === b[1], lo = over ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]), hi = over ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]);
          look.d = over ? 'M' + lo + ' ' + a[1] + 'h-26M' + hi + ' ' + a[1] + 'h26' : 'M' + a[0] + ' ' + lo + 'v-18M' + a[0] + ' ' + hi + 'v18';
        } else {
          look.d = 'M' + a[0] + ' ' + a[1] + 'L' + (x.b[0] === 'l' ? a[0] : b[0]) + ' ' + b[1];
        }
        s('path', look, svg);
      });
      s('path', { 'class': 'cut', d: 'M200 2V298' }, svg);
      if (kind === 'clos') {
        for (var i = 0; i < 8; i++) {
          s('rect', { 'class': 'sw', x: 26 + i * 49.7 - 17, y: 17, width: 34, height: 18, rx: 9 }, svg);
          s('rect', { 'class': 'sw', x: 26 + i * 49.7 - 20, y: 119, width: 40, height: 18, rx: 4 }, svg);
        }
      }
      for (var n = 0; n < 64; n++) { var p = spot('n' + n); s('circle', { 'class': n % 8 < 4 ? 'left' : 'right', cx: p[0], cy: p[1], r: kind === 'clos' ? 4 : 7 }, svg); }
      cap.textContent = { grid: 'Each dot is a machine, cabled to the machines beside it.', torus: 'The stubs at the edges join up with the opposite side. This shape is called a torus.', clos: 'Two rows of switches, with eight machines hanging from each switch in the lower row. This is a Clos network.' }[kind];
      var time = Math.round(m.busiest * 10) / 10;
      pic.setAttribute('aria-label', 'Sixty-four machines. The busiest cable carries ' + time + (time === 1 ? ' load; ' : ' loads; ') + m.cut + ' cables cross the middle.');
      var msg = job === 'near' ? {
        grid: '<strong>Hard to beat.</strong> Every load goes straight to the machine next door, and there is no switch to buy.',
        torus: '<strong>As quick as the plain grid.</strong> The extra cables round the back have nothing to do in this job.',
        clos: '<strong>It works, the long way round.</strong> To reach the machine next door, a load climbs to a switch and comes down again. You also paid for 16 switches.' }[kind] : {
        grid: '<strong>A traffic jam in the middle.</strong> 32 machines on each side share 8 cables, so four loads queue for each one.',
        torus: '<strong>Twice as good.</strong> The loops give a second way round, so 16 cables cross the line. Still a queue.',
        clos: '<strong>No queue at all.</strong> 32 cables cross the line, one for each machine on a side. The price is 16 switches.' }[kind];
      CW.say(res, '<div class="nums"><div><b>' + time + ' s</b><span>until every load is delivered</span></div><div><b>' + m.cut + '</b><span>cables cross the middle</span></div><div><b>' + (Math.round(m.hops * 10) / 10) + '</b><span>cables per trip</span></div></div><p>' + msg + '</p>', m.busiest > 1.25 ? 'bad' : 'good');
    }
    paint();
  };

  /* ---- find and remove one person ---- */
  ex.erase = function (host) {
    var nodes = [
      { id: 'db', name: 'Customer table', from: null, kind: 'system of record' },
      { id: 'log', name: 'Event log', from: null, kind: 'add-only file' },
      { id: 'cache', name: 'Cache', from: 'db', kind: 'copied from the table' },
      { id: 'search', name: 'Search index', from: 'db', kind: 'copied from the table' },
      { id: 'ware', name: 'Warehouse', from: 'log', kind: 'built from the log' },
      { id: 'model', name: 'Demand model', from: 'ware', kind: 'trained on the warehouse' },
      { id: 'backup', name: 'Last night’s backup', from: 'db', kind: 'expires in 30 days' }];
    var has, night, moves;
    var stage = CW.frame(host, { title: 'Please delete Mara', tryIt: 'Mara has closed her account and wants her data gone. Clear her out of every plate, then let some days pass. Every night the copies are rebuilt from their sources.',
      reset: function () { start(); }, notice: 'the order matters. Start at the sources; a copy you clean too early just fills up again.' });
    var grid = h('div.stores'), res = CW.live();
    stage.appendChild(grid);
    stage.appendChild(h('div.row', null, CW.button('Let ten days pass', sleep, 'main')));
    stage.appendChild(res);
    function by(id) { return nodes.filter(function (n) { return n.id === id; })[0]; }
    function left() { return nodes.filter(function (n) { return has[n.id]; }); }
    function start() { has = {}; nodes.forEach(function (n) { has[n.id] = true; }); night = 0; moves = 0; paint(); CW.say(res, '<p>She is in all seven places. Where do you start?</p>'); }
    function act(n) {
      moves++;
      has[n.id] = false;
      var src = n.from && has[n.from], msg = 'Gone from ' + n.name.toLowerCase() + '.', tone = 'good';
      if (n.id === 'log') { msg = '<strong>Rewritten without her.</strong> The log is only meant to grow, so you copied all 900 GB into a new file and left her lines out. It took the whole afternoon, and every reader had to switch files.'; }
      if (n.id === 'model') { msg = src ? '<strong>Retrained, with her still in the data.</strong> The warehouse still has her rows, so the new model learned from them again.' : '<strong>Retrained without her.</strong> A model does not store rows, but it was shaped by them. Whether you must retrain is still argued over; it is far simpler if you can.'; if (src) { has.model = true; tone = 'bad'; } }
      if (n.id === 'backup') { has.backup = true; msg = '<strong>Backups are not edited by hand.</strong> A common answer is to let them expire on a fixed date, and to delete her again if one is ever restored. This one goes after thirty days.'; tone = ''; }
      if (src && n.id !== 'model' && n.id !== 'backup') { msg += ' Its source, ' + by(n.from).name.toLowerCase() + ', still has her.'; tone = ''; }
      paint();
      CW.say(res, '<p>' + msg + '</p>', tone);
      check();
    }
    function sleep() {
      night++;
      var back = [];
      ['cache', 'search', 'ware', 'model'].forEach(function (id) { var n = by(id), was = has[id]; has[id] = has[n.from]; if (!was && has[id]) { back.push(n.name.toLowerCase()); } });
      if (!has.db && night >= 3) { has.backup = false; }
      if (has.db) { night = 0; }
      paint();
      CW.say(res, '<p>' + (back.length ? '<strong>She is back in ' + back.join(' and ') + '.</strong> The nightly job rebuilt them from a source that still had her.' : left().length ? 'The nightly rebuilds ran. She remains in ' + left().map(function (n) { return n.name.toLowerCase(); }).join(', ') + '.' : 'All quiet.') + '</p>', back.length ? 'bad' : '');
      check();
    }
    function check() {
      if (!left().length) {
        CW.say(res, '<p><strong>Mara is gone, and she stays gone.</strong> ' + (moves > 2 ? 'It took ' + moves + ' actions, and two would have been enough: the customer table and the log.' : 'Two actions were enough: the customer table and the log.') + ' The rest follow by rebuilding.</p><p><em class="tag">Workshop extra</em> Some teams encrypt each person’s data with their own key from the first day. Destroy the key and her lines in the log, and in every backup, become unreadable at once. It has to be planned in advance, and lawyers still debate whether it always counts as deletion.</p>', 'good');
      }
    }
    function paint() {
      CW.clear(grid);
      nodes.forEach(function (n) {
        var verb = { log: 'Rewrite the file', model: 'Retrain', backup: 'Try to edit' }[n.id] || 'Delete her here';
        grid.appendChild(h('div.store' + (has[n.id] ? '' : '.clean'), null, h('b', null, n.name), h('span', null, n.kind), h('span.st', null, has[n.id] ? 'Mara is here' : 'Clean'),
          has[n.id] ? h('button.btn.small', { type: 'button', 'aria-label': verb + ': ' + n.name, onclick: function () { act(n); } }, verb) : null));
      });
    }
    start();
  };

  /* ---- what to collect, and for how long ---- */
  ex.minimise = function (host) {
    var f = [
      ['Name and email', 3, 1, 'You need to reach the person who rents.'], ['Payment token from the card company', 3, 1, 'Enough to charge or refund. The card number itself stays with the card company.'], ['Start and end of each rental', 3, 1, 'This is the bill.'],
      ['Position every 5 seconds', 1, 4, 'You need to find a missing boat today. You do not need to know where somebody paddled last spring.'], ['Phone contacts, to invite friends', 0, 4, 'These people never agreed to anything.'], ['Date of birth', 1, 2, 'You need to know “over 16”. Ask that instead.'], ['IP address of every visit', 1, 3, 'Handy for spotting abuse this week. Over years it becomes a rough map of someone’s life.']];
    var on = {}, keep = 2, times = [['30 days', 0.35], ['1 year', 1], ['for ever', 2.2]];
    function all() { f.forEach(function (_, i) { on[i] = true; }); keep = 2; }
    all();
    var stage = CW.frame(host, { title: 'Collect less', tryIt: 'Driftline’s stated purpose is to rent out a kayak, charge for it and get it back. Someone switched everything on, for ever. Bring the beam level or better, without losing what the purpose needs.',
      reset: function () { all(); s.set(2); paint(); }, notice: 'time weighs as much as the choice of fields. A position kept for a month is far less dangerous than one kept for ever.' });
    var row = h('div.fields', { role: 'group', 'aria-label': 'Data to collect' }), box = h('div.pair-m'), res = CW.live(), a = CW.plate('', { color: 'yellow' }), b = CW.plate('', { color: 'red' }), v = 0, r = 0;
    var m = new CW.Mobile(box, { slack: 48, build: function (w) {
      var pw = Math.min(180, w * 0.42), arm = Math.min(280, w / 2 - pw / 2 - 6);
      return [{ x: w / 2, y: 0, node: { kind: 'beam', id: 'k', drop: 28, unit: 2, max: 14, bow: 0.0006, arms: [
        { x: -arm, node: { kind: 'plate', id: 'l', el: a, mass: 0.3 + v / 1.5, drop: 16, w: pw } }, { x: arm, node: { kind: 'plate', id: 'r', el: b, mass: 0.3 + r / 1.5, drop: 16, w: pw } }] } }];
    } });
    var s = CW.slider('Keep it', { min: 0, max: 2, value: 2, fmt: function (x) { return times[x][0]; } }, function (x) { keep = x; paint(); });
    stage.appendChild(row); stage.appendChild(s); stage.appendChild(box); stage.appendChild(res);
    function paint(why) {
      v = 0; r = 0;
      f.forEach(function (x, i) { if (on[i]) { v += x[1]; r += x[2] * times[keep][1]; } });
      CW.clear(row);
      f.forEach(function (x, i) { row.appendChild(h('button.chip', { type: 'button', 'aria-pressed': on[i] ? 'true' : 'false', onclick: function () { on[i] = !on[i]; paint(x[3]); row.children[i].focus(); } }, (on[i] ? 'Collect: ' : 'Skip: ') + x[0])); });
      a.firstChild.innerHTML = 'Use for the purpose<br><b>' + fmt(v) + '</b>';
      b.firstChild.innerHTML = 'Harm if leaked, seized or misused<br><b>' + fmt(r) + '</b>';
      m.layout();
      var need = on[0] && on[1] && on[2];
      CW.say(res, '<p>' + (typeof why === 'string' ? why + ' ' : '') + (!need ? '<strong>Now you cannot run the business.</strong> Collecting less does not mean collecting nothing.' : on[4] ? '<strong>One thing has no purpose at all: the phone contacts.</strong> Deleting them quickly does not give you a reason to take them.' : keep === 2 && r <= v ? '<strong>The fields are right, but “for ever” is not an end date.</strong> Say when each one goes.' : r <= v ? '<strong>You could explain this to a customer.</strong> Each thing kept has a reason and an end date.' : '<strong>This is a liability.</strong> Leave out what the purpose does not need, and shorten the time.') + '</p>', need && !on[4] && keep < 2 && r <= v ? 'good' : 'bad');
    }
    paint();
  };
})();
