/* Exhibits for the rooms about data: blocks, baskets, scans, reports, pipelines, copies and raw files. */
(function () {
  'use strict';
  var CW = window.CW, h = CW.h, ex = CW.ex, fmt = CW.fmt, euro = CW.euro;

  /* ---- which block does this job ---- */
  ex.blocks = function (host) {
    var s;
    var stage = CW.frame(host, { title: 'Five blocks on hooks', tryIt: 'Six jobs from Driftline’s backlog. Hang each on the block that does it.', reset: function () { s.reset(); } });
    s = new CW.sorter(stage, {
      hooks: [
        { id: 'db', name: 'Database', note: 'keep it, find it again' },
        { id: 'cache', name: 'Cache', note: 'remember a costly answer' },
        { id: 'index', name: 'Search index', note: 'find by words or filters' },
        { id: 'stream', name: 'Stream processor', note: 'react to each event now' },
        { id: 'batch', name: 'Batch job', note: 'crunch a big pile, on a schedule' }],
      items: [
        { name: 'Save a rental', ask: 'Save a new rental so it is still there tomorrow.', to: 'db', why: 'Storing facts so that you or another program can find them later is what a database is for.', no: { cache: 'A cache may drop anything at any moment.' } },
        { name: 'Home page weather', ask: 'The lake forecast takes 2 seconds to work out and 5,000 people an hour ask for it.', to: 'cache', why: 'Work it out once and hand out the saved answer until it goes stale.', no: { batch: 'You could compute it on a schedule, but you still need somewhere quick to serve it from.' } },
        { name: 'Find “sit-on-top tandem”', ask: 'A visitor types “sit on top tandem” and ticks “child seat”.', to: 'index', why: 'A search index is organised by words and filters, so it does not have to read every kayak.', no: { db: 'A plain database lookup needs an exact key. Free text is a different kind of search.' } },
        { name: 'Tip-over alert', ask: 'A kayak’s sensor says it has capsized. Warn the nearest dock.', to: 'stream', why: 'Stream processing handles each event as it arrives. Nobody wants this one in the nightly run.', no: { batch: 'By the time the batch runs the paddler has been in the water for hours.' } },
        { name: 'Yearly dock statements', ask: 'Every January, total a year of rentals for 60 dock owners.', to: 'batch', why: 'A lot of stored data, no hurry, done on a schedule: a batch job.', no: { stream: 'You could keep running totals, but for a yearly statement that is extra machinery.' } },
        { name: 'Dock opening hours', ask: 'Opening hours change twice a year and every screen shows them.', to: 'cache', why: 'The database holds them, and a cache saves asking it the same thing thousands of times.', no: { db: 'They do live there. The job in question is serving the same small answer over and over.' } }],
      done: 'Real systems use most of these at once. Your application code is the wire between them.'
    });
  };

  /* ---- three processes and a basket ---- */
  ex.stateless = function (host) {
    var mode = 'memory', extras = ['Paddle', 'Life vest', 'Dry bag', 'Spray skirt', 'Map', 'Lamp', 'Towel', 'Rope'];
    var mem, store, turn, count, seen;
    var stage = CW.frame(host, { title: 'The basket that forgets', tryIt: 'Add a few things to your basket. Requests take turns across three app servers. Watch what the app shows, then change where the basket is kept.',
      reset: function () { reset(); }, notice: 'with shared storage it no longer matters which server answers. That is what lets you add servers, or restart them, without anyone losing a basket.' });
    var grid = h('div.servers'), res = CW.live(), shared = h('div.srv-shared');
    var add = CW.button('Add to basket', function () { request(); }, 'main');
    stage.appendChild(CW.seg('Keep the basket in', [['memory', 'Each server’s own memory'], ['shared', 'A shared database']], mode, function (v) { mode = v; reset(); }));
    stage.appendChild(h('div.row', null, add, CW.button('Restart all servers', function () {
      mem = [[], [], []];
      paint(-1);
      CW.say(res, mode === 'memory' ? '<p><strong>All baskets gone.</strong> They only existed in the processes you just stopped.</p>' : '<p><strong>Nothing lost.</strong> The servers came back empty, and the basket was never in them.</p>', mode === 'memory' ? 'bad' : 'good');
    })));
    stage.appendChild(grid);
    stage.appendChild(shared);
    stage.appendChild(res);
    function reset() { mem = [[], [], []]; store = []; turn = 0; count = 0; seen = []; paint(-1); CW.say(res, '<p>Your basket is empty. Add something.</p>'); }
    function request() {
      var at = turn % 3, item = extras[count % extras.length];
      turn++; count++;
      var target = mode === 'memory' ? mem[at] : store;
      target.push(item);
      seen = target.slice();
      paint(at);
      var ok = seen.length === (mode === 'memory' ? count : store.length);
      CW.say(res, '<p>Server ' + 'ABC'[at] + ' answered. The app shows <b>' + seen.length + (seen.length === 1 ? ' item' : ' items') + '</b>: ' + seen.join(', ') + '.' +
        (mode === 'memory' && count > 1 && !ok ? ' You have added ' + count + '. The rest are in the other servers’ heads.' : '') + '</p>', ok ? 'good' : 'bad');
    }
    function paint(hot) {
      CW.clear(grid);
      [0, 1, 2].forEach(function (i) {
        grid.appendChild(h('div.srv' + (i === hot ? '.hot' : ''), null, h('b', null, 'Server ' + 'ABC'[i]),
          h('span', null, mode === 'memory' ? (mem[i].length ? mem[i].join(', ') : 'remembers nothing') : 'remembers nothing')));
      });
      CW.clear(shared);
      shared.hidden = mode === 'memory';
      shared.appendChild(h('b', null, 'Shared database'));
      shared.appendChild(h('span', null, store.length ? store.join(', ') : 'no basket yet'));
    }
    reset();
  };

  /* ---- rows touched by a query, on a real table ---- */
  ex.scan = function (host) {
    var N = 12000, rand = CW.rng(7), rows = [], byId = {};
    for (var i = 0; i < N; i++) {
      var r = { id: 5000 + i * 3, dock: Math.floor(rand() * 60) + 1, month: Math.floor(rand() * 12), minutes: 20 + Math.floor(rand() * 220), status: rand() < 0.04 ? 'out' : 'back' };
      r.price = Math.round(r.minutes * 0.15 * 100) / 100;
      rows.push(r);
      byId[r.id] = i;
    }
    var stage = CW.frame(host, { title: 'How many rows does it touch?', tryIt: 'This wall is a real table: 12,000 kayak rentals, one dot each. Run a query and see which rows the database had to read.',
      reset: function () { cancelAnimationFrame(raf); lit = new Uint8Array(N); lastQ = null; draw(1); CW.say(res, '<p>Pick a query. Guess first: how many dots will light up?</p>'); size.set(0); scale = 0; }, notice: 'the lookup hardly changes as the table grows. The summary grows in step with it.' });
    var lit = new Uint8Array(N), canvas = h('canvas.rows', { role: 'img', 'aria-label': 'Wall of 12,000 dots, one per rental. Rows read by the last query are painted.' }), res = CW.live(), scale = 0, lastQ = null, raf = 0;
    var qs = [
      { t: 'Open rental 23,456', kind: 'point', run: function () { var k = 5000 + 6152 * 3, j = byId[k]; return { read: [j], out: 'Rental ' + k + ': dock ' + rows[j].dock + ', ' + rows[j].minutes + ' minutes, €' + rows[j].price.toFixed(2), n: 1 }; } },
      { t: 'Mark it as returned', kind: 'point', run: function () { var j = byId[5000 + 6152 * 3]; rows[j].status = 'back'; return { read: [j], out: 'One row changed', n: 1 }; } },
      { t: 'July takings per dock', kind: 'scan', run: function () { var sum = {}, read = []; rows.forEach(function (r, j) { read.push(j); if (r.month === 6) { sum[r.dock] = (sum[r.dock] || 0) + r.price; } }); var best = Object.keys(sum).sort(function (a, b) { return sum[b] - sum[a]; })[0]; return { read: read, out: '60 totals. Top: dock ' + best + ' with ' + euro(sum[best]), n: Object.keys(sum).length }; } },
      { t: 'Average length by month', kind: 'scan', run: function () { var s = [], c = []; rows.forEach(function (r) { s[r.month] = (s[r.month] || 0) + r.minutes; c[r.month] = (c[r.month] || 0) + 1; }); return { read: rows.map(function (_, j) { return j; }), out: '12 averages. January: ' + Math.round(s[0] / c[0]) + ' minutes', n: 12 }; } }];
    stage.appendChild(h('div.row', null, qs.map(function (q) { return CW.button(q.t, function () { run(q); }); })));
    stage.appendChild(canvas);
    var sizes = [[N, '12 thousand rows'], [1e6, '1 million rows'], [1e8, '100 million rows'], [1e10, '10 billion rows']];
    var size = CW.slider('Pretend the table holds', { min: 0, max: 3, value: 0, fmt: function (v) { return sizes[v][1]; } }, function (v) { scale = v; if (lastQ) { tell(); } });
    stage.appendChild(size);
    stage.appendChild(res);
    function span(s) { return s < 0.001 ? 'under a millisecond' : s < 1 ? Math.round(s * 1000) + ' ms' : s < 120 ? Math.round(s) + ' seconds' : s < 7200 ? Math.round(s / 60) + ' minutes' : Math.round(s / 3600) + ' hours'; }
    function tell() {
      var n = sizes[scale][0], q = lastQ.q, r = lastQ.r;
      // An index page here points to about 300 children, so the tree gets deeper very slowly.
      var pages = Math.max(1, Math.ceil(Math.log(n) / Math.log(300))) + 1;
      CW.say(res, '<p><strong>' + r.out + '.</strong></p><div class="nums"><div><b>' + (q.kind === 'point' ? '1' : fmt(n)) + '</b><span>rows read</span></div><div><b>' + r.n + '</b><span>' + (q.kind === 'point' ? 'row' : 'rows') + ' handed back</span></div><div><b>' +
        (q.kind === 'point' ? span(pages * 0.0001) : span(n / 5e6)) + '</b><span>rough time</span></div></div><p>' +
        (q.kind === 'point' ? 'An index walked it straight there in ' + pages + ' hops.' : 'It had to look at every row, at about 5 million a second in this model. ' + (q.t.indexOf('July') === 0 ? 'An index on the date would help a little: July is still a twelfth of the table, and that twelfth grows with it.' : 'No index leads quickly to “all of them”.')) + '</p>');
    }
    function run(q) {
      var r = q.run();
      lastQ = { q: q, r: r };
      lit = new Uint8Array(N);
      r.read.forEach(function (j) { lit[j] = 1; });
      tell();
      cancelAnimationFrame(raf);
      if (CW.still.matches || q.kind === 'point') { draw(1); return; }
      var t0 = performance.now();
      (function loop(t) { var p = Math.min(1, (t - t0) / 900); draw(Math.max(0, p)); if (p < 1) { raf = requestAnimationFrame(loop); } })(t0);
    }
    function draw(p) {
      var w = canvas.clientWidth, d = Math.min(2.5, window.devicePixelRatio || 1);
      if (!w) { return; }
      // A phone on its side is short, so the wall gets more columns and fewer rows.
      var cols = w < 500 ? 120 : w < 900 && window.innerHeight > 520 ? 160 : 240, cell = w / cols, n = Math.ceil(N / cols), ht = n * cell;
      canvas.style.height = ht + 'px';
      canvas.width = Math.round(w * d); canvas.height = Math.round(ht * d);
      var c = canvas.getContext('2d');
      c.scale(d, d);
      var dot = cell * 0.7, only = 0, spot = -1;
      for (var j = 0; j < N; j++) { if (lit[j]) { only++; spot = j; } }
      for (j = 0; j < N; j++) {
        c.fillStyle = lit[j] && j < N * p ? '#c62b1a' : '#8fb0c4';
        c.fillRect((j % cols) * cell, Math.floor(j / cols) * cell, dot, dot);
      }
      if (only === 1) {
        var x = (spot % cols) * cell + dot / 2, y = Math.floor(spot / cols) * cell + dot / 2;
        c.fillStyle = '#c62b1a'; c.beginPath(); c.arc(x, y, Math.max(5, cell), 0, 7); c.fill();
        c.strokeStyle = '#12222e'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 16, 0, 7); c.stroke();
      }
    }
    if (window.ResizeObserver) { new ResizeObserver(function () { draw(1); }).observe(canvas.parentNode); } else { draw(1); }
    CW.say(res, '<p>Pick a query. Guess first: how many dots will light up?</p>');
  };

  ex.queryBeam = function (host) {
    var b;
    var stage = CW.frame(host, { title: 'Live system or analytical system?', tryIt: 'Nine cards describe how data gets used. Hang each on the side where it belongs.', reset: function () { b.reset(); } });
    b = new CW.hangBeam(stage, {
      left: 'Operational', right: 'Analytical',
      items: [
        { name: 'Where was kayak 88 last May?', ask: 'You need to know how things were last May, not how they are now.', side: 'R', w: 2, tag: 'Time', why: 'Live systems mostly hold the present. Analytical ones keep the story of how it got that way.' },
        { name: '“What if we group by weather?”', ask: 'Someone wants to try a question nobody has asked before.', side: 'R', w: 2, tag: 'Freedom', why: 'Exploring needs free-form queries. That belongs where it cannot hurt a customer.' },
        { name: 'Unlock a kayak', ask: 'A paddler taps “Unlock” and one rental row is created.', side: 'L', w: 2, tag: 'Writes', why: 'One small write caused by one person. Live systems create, change and delete single records all day.' },
        { name: 'The screens never change', ask: 'The same 40 queries, written by developers, run all day.', side: 'L', w: 1, tag: 'Freedom', why: 'A live system knows its queries in advance. They ship with the code.' },
        { name: 'Which docks run dry?', ask: 'A planning program reads two summers of rentals to find docks that run out of kayaks.', side: 'R', w: 2, tag: 'Machine user', why: 'No human is reading, and it is still analysis: a great deal of history goes in and a short list comes out.' },
        { name: 'Red lamp or green?', ask: 'A rack sensor asks whether kayak 12 is booked, so that it can light a red or green lamp.', side: 'L', w: 1, tag: 'Machine user', why: 'Programs are users too. This one needs one fact about one key, at once.' },
        { name: '3,000 tiny queries a second', ask: 'Thousands of queries every second, each done in a blink.', side: 'L', w: 2, tag: 'Volume', why: 'Many and small on this side. The analytical side gets few, and each one is heavy.' },
        { name: 'Nightly load', ask: 'Two million rows arrive in one go at 3 a.m.', side: 'R', w: 2, tag: 'Writes', why: 'Analytical systems are filled in bulk, or by a feed of events. Nobody edits single rows by hand.' },
        { name: '80 terabytes', ask: 'The data set is 80 TB and grows every day.', side: 'R', w: 2, tag: 'Size', why: 'Live databases often sit between gigabytes and a few terabytes. Keep all the history and you reach terabytes to petabytes. This one is a hint, not proof.' }],
      done: 'Use the tags as your checklist: who writes, who asks, how freely, how often, now or history, how big. The border can be blurry, so look at which side most of the tags fall on.'
    });
  };

  /* ---- a report running beside customers: a queue with shared capacity ---- */
  CW.simulateReport = function (o) {
    // One step is 100 ms. Four processor cores serve 8 ms requests; a report on the live box takes some of the cores.
    var cores = 4, service = 0.008, arrivals = 250, work = o.size * 20, left = work, queue = 0, pts = [], worst = 0, over = 0, total = 0, finish = null;
    var caps = [], queues = [], own = [];
    for (var t = 0; t < 900; t++) {
      var sec = t / 10, running = sec >= 10 && left > 0, used = 0;
      if (running) {
        used = o.where === 'live' ? Math.min(3.4, 1.2 + o.size * 0.75) : 0;
        left -= 0.1 * (o.where === 'live' ? used : 8);
        if (left <= 0) { finish = sec; }
      }
      var cap = (cores - used) / service;
      queue = Math.max(0, queue + (arrivals - cap) * 0.1);
      caps.push(cap);
      queues.push(queue);
      own.push(service * (1 + (cores / (cores - used) - 1) * 0.5));
    }
    // First come, first served: a shopper waits until everyone ahead has been served, at whatever speed the server has by then.
    for (t = 0; t < 900; t++) {
      var ahead = queues[t], u = t, wait = own[t];
      while (ahead > 0) {
        var rate = u < 900 ? caps[u] : cores / service, step = Math.min(ahead, rate * 0.1);
        ahead -= step;
        wait += step / rate;
        u++;
      }
      pts.push(wait);
      worst = Math.max(worst, wait);
      total += arrivals * 0.1;
      if (wait > 1) { over += arrivals * 0.1; }
    }
    return { pts: pts, worst: worst, over: over / total, finish: finish };
  };
  ex.contention = function (host) {
    var where = 'live', size = 3, fresh = 'night', run = null;
    var stage = CW.frame(host, { title: 'Monday, nine o’clock', tryIt: 'Shoppers send 250 requests a second to the live database. Finance wants its report. Run it on the live database first, then on a copy.',
      reset: function () { where = 'live'; size = 3; fresh = 'night'; wSeg.set(where, true); fSeg.set(fresh, true); sz.set(size); fSeg.hidden = true; run = null; draw(1); CW.say(res, '<p>Nobody has pressed anything yet. Shoppers wait 8 milliseconds.</p>'); },
      notice: 'the copy never slows a shopper, but its answer is as old as the last refresh. That is the trade.' });
    var res = CW.live(), canvas = h('canvas.chart', { role: 'img', 'aria-label': 'Shopper waiting time over 90 seconds' }), raf = 0;
    var wSeg = CW.seg('Run the report on', [['live', 'The live database'], ['copy', 'A separate copy']], where, function (v) { where = v; fSeg.hidden = v === 'live'; });
    var fSeg = CW.seg('Refresh the copy', [['night', 'Every night'], ['hour', 'Every hour'], ['stream', 'Continuously']], fresh, function (v) { fresh = v; });
    fSeg.hidden = true;
    var sz = CW.slider('Report covers', { min: 1, max: 3, value: size, fmt: function (v) { return ['', 'this week', 'this year', 'everything since launch'][v]; } }, function (v) { size = v; });
    stage.appendChild(h('div.controls', null, wSeg, sz, fSeg, CW.button('Run the report', go, 'main')));
    stage.appendChild(canvas);
    stage.appendChild(res);
    function go() {
      run = CW.simulateReport({ where: where, size: size });
      var age = { night: 'up to a day old. The nightly copying also has to happen while shoppers sleep', hour: 'up to an hour old, at the price of 24 small jobs a day', stream: 'seconds old, but a change feed now runs day and night and someone has to look after it' }[fresh];
      var ms = function (s) { return s < 1 ? Math.round(s * 1000) + ' ms' : s.toFixed(1) + ' s'; };
      var bad = run.worst > 1;
      CW.say(res, '<div class="nums"><div><b>' + ms(run.worst) + '</b><span>worst shopper wait</span></div><div><b>' + Math.round(run.over * 100) + '%</b><span>requests over a second</span></div><div><b>' + Math.round(run.finish - 10) + ' s</b><span>report took</span></div></div><p>' +
        (where === 'live' ? (bad ? '<strong>The report took the cores that shoppers needed.</strong> A queue built up, and it was still draining after the report had finished.' : '<strong>You got away with it.</strong> The report was small enough. Now try a longer period.')
          : '<strong>Shoppers felt nothing.</strong> The report’s figures are ' + age + '.') + '</p>', bad ? 'bad' : 'good');
      cancelAnimationFrame(raf);
      if (CW.still.matches) { draw(1); return; }
      var t0 = performance.now();
      (function loop(t) { var p = Math.max(0, Math.min(1, (t - t0) / 1600)); draw(p); if (p < 1) { raf = requestAnimationFrame(loop); } })(t0);
    }
    function draw(p) {
      var w = canvas.clientWidth, ht = w < 520 ? 210 : 260, d = Math.min(2.5, window.devicePixelRatio || 1);
      if (!w) { return; }
      canvas.style.height = ht + 'px';
      canvas.width = w * d; canvas.height = ht * d;
      var c = canvas.getContext('2d'); c.scale(d, d);
      var L = 44, R = 10, T = 26, B = 30, pts = run ? run.pts : CW.simulateReport({ where: 'none', size: 0 }).pts;
      var top = Math.max(0.5, run ? run.worst * 1.1 : 0.5), X = function (i) { return L + (w - L - R) * i / 900; }, Y = function (v) { return ht - B - (ht - T - B) * v / top; };
      c.font = '500 13px "Instrument Sans", system-ui, sans-serif';
      c.fillStyle = '#34495a'; c.strokeStyle = 'rgba(18,34,46,.22)'; c.lineWidth = 1;
      [0, 0.5, 1].forEach(function (f) { var v = top * f, y = Y(v); c.beginPath(); c.moveTo(L, y); c.lineTo(w - R, y); c.stroke(); c.textAlign = 'right'; c.fillText((v < 2 ? Number(v.toFixed(2)) : Math.round(v)) + 's', L - 6, y + 4); });
      c.textAlign = 'left'; c.fillText('Wait, by the moment a shopper arrives', L, 15);
      [0, 30, 60, 90].forEach(function (s) { c.textAlign = s === 90 ? 'right' : s ? 'center' : 'left'; c.fillText(s + 's', X(s * 10), ht - 9); });
      if (run && run.finish) {
        c.fillStyle = 'rgba(246,188,31,.45)'; c.fillRect(X(100), T, X(run.finish * 10) - X(100), ht - T - B);
        c.fillStyle = '#12222e'; c.textAlign = 'left'; c.fillText('report running', Math.min(X(run.finish * 10) + 8, w - 100), T + 16);
      }
      c.strokeStyle = '#c62b1a'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
      for (var i = 0; i < pts.length * (run ? p : 1); i += 3) { if (i) { c.lineTo(X(i), Y(pts[i])); } else { c.moveTo(X(i), Y(pts[i])); } }
      c.stroke();
    }
    if (window.ResizeObserver) { new ResizeObserver(function () { draw(1); }).observe(stage); }
    CW.say(res, '<p>Nobody has pressed anything yet. Shoppers wait 8 milliseconds.</p>');
  };

  /* ---- extract, transform, load, in either order ---- */
  ex.etl = function (host) {
    var src = {
      app: [{ dock: 'D-07', start: '2026-07-04T10:00', cents: 1850, weather: 'sun' }, { dock: 'D-12', start: '2026-07-04T11:30', cents: 920, weather: 'rain' }],
      till: [{ Dock: '7', Date: '04/07/2026', Paid: '14,00', Weather: 'sun' }, { Dock: '12', Date: '04/07/2026', Paid: 'n/a', Weather: 'rain' }],
      mail: [{ list: 'july-offer', dock_code: 'd07', sent: 1783116000 }]
    };
    var order = 'etl', at = 0, raw = [], ware = [], asked = false;
    var stage = CW.frame(host, { title: 'Three sources, one table', tryIt: 'The app, the dock tills and the rented email tool all write things differently. Step through the pipeline. Then press the last button, because the question always changes.',
      reset: function () { at = 0; raw = []; ware = []; asked = false; paint(); } });
    var steps = h('ol.pipe'), body = h('div.etl-body'), res = CW.live(), next = CW.button('', advance, 'main');
    stage.appendChild(CW.seg('Order', [['etl', 'Transform, then load'], ['elt', 'Load, then transform']], order, function (v) { order = v; at = 0; raw = []; ware = []; asked = false; paint(); }));
    stage.classList.add('is-etl');
    stage.appendChild(steps);
    stage.appendChild(h('div.row', null, next));
    stage.appendChild(body);
    stage.appendChild(res);
    function tidy(list, keepWeather) {
      return list.filter(function (x) { return x.from !== 'mail'; }).map(function (x) {
        var r = x.row, paid = x.from === 'app' ? r.cents / 100 : parseFloat(String(r.Paid).replace(',', '.'));
        if (isNaN(paid)) { return null; }
        var out = { dock: Number(String(r.dock || r.Dock).replace(/\D/g, '')), day: x.from === 'app' ? r.start.slice(0, 10) : r.Date.split('/').reverse().join('-'), euros: paid.toFixed(2), source: x.from };
        if (keepWeather) { out.weather = r.weather || r.Weather; }
        return out;
      }).filter(Boolean);
    }
    function table(list) {
      if (!list.length) { return h('p.dim', null, at < 3 ? 'Nothing here yet' : 'Empty'); }
      var keys = Object.keys(list[0]);
      return h('div.tw', null, h('table.mini', null, h('thead', null, h('tr', null, keys.map(function (k) { return h('th', { scope: 'col' }, k); }))),
        h('tbody', null, list.map(function (r) { return h('tr', null, keys.map(function (k) { return h('td', null, r[k]); })); }))));
    }
    function sources() {
      var all = [];
      ['app', 'till', 'mail'].forEach(function (k) { src[k].forEach(function (r) { all.push({ from: k, row: r }); }); });
      return all;
    }
    function names() { return order === 'etl' ? ['Extract', 'Transform', 'Load'] : ['Extract', 'Load', 'Transform']; }
    function advance() {
      if (at < 3) {
        var s = names()[at];
        if (s === 'Extract') { raw = sources(); }
        if (s === 'Transform') { ware = tidy(raw, false); }
        at++;
        paint();
        if (s === 'Load' && order === 'etl') { raw = []; paint(); }
        return;
      }
      asked = true;
      if (order === 'elt') { ware = tidy(raw, true); }
      paint();
    }
    function paint() {
      CW.clear(steps);
      names().forEach(function (n, i) { steps.appendChild(h('li' + (i < at ? '.done' : i === at ? '.now' : ''), null, n)); });
      next.textContent = at < 3 ? names()[at] : 'New question: takings by weather';
      next.disabled = asked;
      CW.clear(body);
      var inWare = order === 'elt' ? at >= 2 : false;
      var shown = raw;
      if (!at) { shown = sources(); }
      body.appendChild(h('div', null, h('h4', null, !at ? 'Still in the three sources' : inWare ? 'Raw rows, inside the warehouse' : 'Raw rows, on the way'), table(shown.map(function (x) { return { source: x.from, 'as written': JSON.stringify(x.row).replace(/,"/g, ', "').replace(/["{}]/g, '').replace(/:(?=\S)/, ': ').replace(/, (\w+):/g, ', $1: ') }; }))));
      body.appendChild(h('div', null, h('h4', null, order === 'etl' && at < 3 ? 'Tidy rows, on the way' : 'Tidy table in the warehouse'), table(ware)));
      var msg = ['Nothing has moved yet. Each source keeps its own format, in its own place.',
        'Five rows pulled out. Three date formats, two currency formats, one missing amount.',
        order === 'etl' ? 'Now everyone agrees on docks, dates and euros. The till row with no amount was dropped, and so was the weather column, since nobody had asked for it. The newsletter row is waiting for a table of its own.' : 'The untidy rows are in the warehouse as they were. Not pretty, but complete.',
        order === 'etl' ? 'Only the tidy rows arrive. The raw ones are not kept.' : 'The warehouse tidied them itself with a query. The raw rows are still there beside the result.'][at];
      var tone = '';
      if (asked && order === 'etl') { msg = '<strong>The weather is not here.</strong> The transform dropped it before loading. You must change the pipeline and pull everything again, if the sources still have it.'; tone = 'bad'; }
      if (asked && order === 'elt') { msg = '<strong>Answered.</strong> The raw rows still had the weather, so rerunning the transform was enough. Sun: €32.50, rain: €9.20. The price is that you store and guard more raw data.'; tone = 'good'; }
      CW.say(res, '<p>' + msg + '</p>', tone);
    }
    paint();
  };

  /* ---- one record, four derived copies hanging from it ---- */
  ex.truth = function (host) {
    var S, flow, sel;
    var defs = [
      { id: 'record', name: 'Rentals database', from: null, note: 'system of record' },
      { id: 'cache', name: 'Price cache', from: 'record', note: 'derived' },
      { id: 'search', name: 'Search index', from: 'record', note: 'derived' },
      { id: 'ware', name: 'Warehouse', from: 'record', note: 'derived' },
      { id: 'model', name: 'Price forecast model', from: 'ware', note: 'derived from the warehouse' }];
    var stage = CW.frame(host, { title: 'Four copies of one price', tryIt: 'One fact: an hour at Dock 14 costs €9. Every copy hangs from the place it was made from. Pick a plate, then change it, smash it or rebuild it. Can you lose the price for good?',
      reset: function () { start(); m.layout(); paint(); CW.say(res, '<p>Every plate agrees: €9. Pick one.</p>'); }, notice: 'any derived plate can be smashed without harm. Smash the record and the copies go on showing a price that nobody can vouch for.' });
    var box = h('div.truth-m'), res = CW.live(), acts = h('div.row'), els = {};
    defs.forEach(function (d) {
      els[d.id] = h('button.plate.sh-tab.truth-p', { type: 'button', onclick: function () { sel = d.id; paint(); m.push('t0', 0.25); } });
    });
    var flowSeg = CW.seg('When the record changes', [['off', 'Nobody tells the copies'], ['on', 'Changes flow down the wires']], 'off', function (v) { flow = v === 'on'; if (flow) { spread('record'); } paint(); });
    stage.appendChild(flowSeg);
    stage.appendChild(box);
    stage.appendChild(acts);
    stage.appendChild(res);
    function start() { S = {}; defs.forEach(function (d) { S[d.id] = 9; }); flow = false; sel = 'record'; if (flowSeg) { flowSeg.set('off', true); } }
    start();
    var m = new CW.Mobile(box, {
      slack: 40,
      build: function (w) {
        var pw = Math.min(180, w * 0.42), a = w / 2 - pw / 2 - 6, small = w < 620;
        var p = function (id, below, drop) { return { kind: 'plate', id: id, el: els[id], mass: S[id] === null ? 0.1 : id === 'ware' || id === 'model' ? 1 : 2, drop: drop || 14, w: pw, below: below }; };
        var tree = small
          ? { kind: 'beam', id: 't0', drop: 40, max: 11, unit: 5, bow: 0.001, arms: [{ x: -a, node: p('cache') }, { x: a, node: p('search') }, { x: 0, node: { kind: 'beam', id: 't1', drop: 116, max: 9, unit: 4, bow: 0.001, arms: [{ x: 0, node: p('ware', p('model', null, 34), 20) }] } }] }
          : { kind: 'beam', id: 't0', drop: 44, max: 11, unit: 5, bow: 0.0006, arms: [{ x: -a, node: p('cache') }, { x: 0, node: p('search', null, 70) }, { x: a, node: p('ware', p('model', null, 34)) }] };
        return [{ x: w / 2, y: 0, node: p('record', tree, 26) }];
      }
    });
    function spread(from) { defs.forEach(function (d) { if (d.from === from && S[from] !== null) { S[d.id] = S[from]; spread(d.id); } }); }
    function show(v) { return v === null ? 'gone' : '€' + v; }
    function paint() {
      defs.forEach(function (d) {
        var e = els[d.id], bad = S[d.id] !== null && S.record !== null && S[d.id] !== S.record;
        e.className = 'plate sh-tab truth-p hung ' + (S[d.id] === null ? 'bare' : d.id === 'record' ? 'yellow' : bad ? 'red' : 'white') + (sel === d.id ? ' picked' : '');
        e.setAttribute('aria-pressed', sel === d.id ? 'true' : 'false');
        CW.clear(e);
        e.appendChild(h('span.plate-t', null, d.name));
        e.appendChild(h('b.price', null, show(S[d.id])));
        e.appendChild(h('small', null, S[d.id] === null ? 'empty' : bad ? 'out of date' : d.note));
      });
      m.layout();
      var d = defs.filter(function (x) { return x.id === sel; })[0];
      CW.clear(acts);
      acts.appendChild(h('b.sel', null, d.name + ':'));
      if (S[d.id] !== null) {
        acts.appendChild(CW.button(d.id === 'record' ? 'Raise the price by €2' : 'Edit it here to €' + (S[d.id] + 2), function () { change(d); }, 'main'));
        acts.appendChild(CW.button('Smash it', function () { smash(d); }));
      } else if (d.id === 'record') { acts.appendChild(CW.button('Restore last night’s backup', restore, 'main')); }
      if (d.from) { acts.appendChild(CW.button('Rebuild from ' + (d.from === 'record' ? 'the record' : 'the warehouse'), function () { rebuild(d); })); }
    }
    function change(d) {
      var msg, tone = 'good';
      S[d.id] += 2;
      if (d.id === 'record') {
        if (flow) { spread('record'); msg = '<strong>€' + S.record + ' everywhere.</strong> Something carried the change to each copy. That something is code you have to write and run.'; }
        else { msg = '<strong>The record says €' + S.record + '. The copies have not heard.</strong> They are out of date until someone rebuilds them.'; tone = 'bad'; }
      } else { msg = '<strong>Now ' + d.name.toLowerCase() + ' disagrees with the record.</strong> By definition the record is right and this edit is wrong. The next rebuild will wipe it out.'; tone = 'bad'; }
      paint(); m.push('t0', 0.3); CW.say(res, '<p>' + msg + '</p>', tone);
    }
    function restore() {
      S.record = 9;
      if (flow) { spread('record'); }
      paint(); m.push('t0', 0.3);
      CW.say(res, '<p><strong>€9, as it was last night.</strong> Any price change made since then is gone, and nothing below can tell you for certain what it was. That is why the record gets the best backups and the copies need none.</p>', 'good');
    }
    function smash(d) {
      S[d.id] = null;
      paint(); m.push('t0', d.id === 'cache' ? 0.7 : -0.7);
      CW.say(res, '<p>' + (d.id === 'record' ? '<strong>That was the only authoritative copy.</strong> The others still show numbers, but which is current? Restoring a backup is the only way to an official answer.' : '<strong>No harm done.</strong> Things may be slow or blank for a while. You can rebuild it from ' + (d.from === 'record' ? 'the record' : 'the warehouse') + '.') + '</p>', d.id === 'record' ? 'bad' : 'good');
    }
    function rebuild(d) {
      if (S[d.from] === null) { CW.say(res, '<p><strong>There is nothing to rebuild from.</strong> Its source is empty.</p>', 'bad'); return; }
      S[d.id] = S[d.from];
      paint(); m.push('t0', 0.3);
      var stale = S.record !== null && S[d.id] !== S.record;
      CW.say(res, '<p>' + (stale ? '<strong>Rebuilt, and still wrong.</strong> It copied the warehouse, which is out of date itself. Refresh them in order, from the top down.' : '<strong>Rebuilt: ' + show(S[d.id]) + '.</strong>') + '</p>', stale ? 'bad' : 'good');
    }
    paint();
    CW.say(res, '<p>Every plate agrees: €9. Pick one.</p>');
  };

  ex.roles = function (host) {
    var s;
    var stage = CW.frame(host, { title: 'Same tool, different job', tryIt: 'Record or derived? Read what the tool is used for, not its name.', reset: function () { s.reset(); } });
    s = new CW.sorter(stage, {
      hooks: [{ id: 'rec', name: 'System of record', note: 'written here first; lose it and it is lost' }, { id: 'der', name: 'Derived', note: 'could be rebuilt from something else' }],
      items: [
        { name: 'Redis: dock pages', ask: 'Redis keeps copies of dock pages for ten minutes.', to: 'der', why: 'Throw it away and the pages are built again from the database.' },
        { name: 'Redis: “notify me” list', ask: 'Redis holds the “notify me” sign-ups, and nothing else has them.', to: 'rec', why: 'The same product, but now it holds the only copy. Treat it like one: back it up.' },
        { name: 'Postgres: monthly totals', ask: 'A Postgres table of monthly totals, refilled every night.', to: 'der', why: 'It lives in a serious database, and it can still be worked out again from the rentals.' },
        { name: 'Postgres: rentals', ask: 'The Postgres table where each new rental is first written.', to: 'rec', why: 'The first place the fact lands, stored once. Everything else follows from it.' },
        { name: 'Index on dock_id', ask: 'The index you added on the dock_id column.', to: 'der', why: 'You can drop an index and create it again. The database keeps it in step for you, which is why you never think of it as a copy.' },
        { name: 'Kayak recommender', ask: 'A model trained on last year’s rentals.', to: 'der', why: 'It was made from the data and can be trained again. Remember this one when someone asks to be deleted.' }],
      done: 'The label describes how you use a thing. Two teams can use the same database in opposite roles.'
    });
  };

  /* ---- keep or drop fields, and see who can still work ---- */
  ex.catch = function (host) {
    var data = [
      { dock: 7, euros: 18.5, minutes: 95, review: 'Lovely morning, seat was broken', wind: 3, photo: 'hull-ok' },
      { dock: 7, euros: 12, minutes: 60, review: 'Queue at the dock, staff kind', wind: 4, photo: 'hull-crack' },
      { dock: 12, euros: 9.2, minutes: 40, review: 'Broken seat again!', wind: 11, photo: 'hull-ok' },
      { dock: 31, euros: 31, minutes: 180, review: 'Perfect', wind: 2, photo: 'hull-ok' },
      { dock: 12, euros: 7.5, minutes: 30, review: 'Too windy, long queue', wind: 13, photo: 'hull-ok' }];
    var fields = [['dock', 'dock'], ['euros', 'amount paid'], ['minutes', 'length'], ['wind', 'wind speed'], ['review', 'review text'], ['photo', 'hull photo']];
    var keep = {}, preset = 'tidy';
    function set(p) { preset = p; fields.forEach(function (f) { keep[f[0]] = p === 'raw' || f[0] === 'dock' || f[0] === 'euros'; }); }
    set('tidy');
    var stage = CW.frame(host, { title: 'One catch, four dishes', tryIt: 'Five rentals come ashore. Choose which fields to keep on the way in, and see which teams can still do their work.',
      reset: function () { set('tidy'); presets.set('tidy', true); paint(); }, notice: 'the tidy version was perfect for the one team that asked for it. Raw data lets each team do its own preparation.' });
    var boxes = h('div.fields', { role: 'group', 'aria-label': 'Fields to keep' }), out = h('div.dishes', { 'aria-live': 'polite' });
    var presets = CW.seg('On the way in', [['tidy', 'Keep what finance asked for'], ['raw', 'Keep everything raw']], 'tidy', function (v) { set(v); paint(); });
    stage.appendChild(presets);
    stage.appendChild(boxes);
    stage.appendChild(out);
    var teams = [
      { n: 'Finance', want: 'takings per dock', need: ['dock', 'euros'], run: function () { var s = {}; data.forEach(function (r) { s[r.dock] = (s[r.dock] || 0) + r.euros; }); return Object.keys(s).map(function (k) { return 'Dock ' + k + ': €' + s[k].toFixed(2); }).join('<br>'); } },
      { n: 'Data science', want: 'numbers for a length forecast', need: ['minutes', 'wind', 'dock'], run: function () { return 'Rows of features [wind, dock, minutes]:<br>' + data.slice(0, 3).map(function (r) { return '[' + [(r.wind / 15).toFixed(2), r.dock, r.minutes].join(', ') + ']'; }).join('<br>'); } },
      { n: 'Customer care', want: 'what people complain about', need: ['review'], run: function () { var t = { seat: 0, queue: 0, wind: 0 }; data.forEach(function (r) { var x = r.review.toLowerCase(); for (var k in t) { if (x.indexOf(k) >= 0) { t[k]++; } } }); return Object.keys(t).map(function (k) { return k + ': ' + t[k] + ' mentions'; }).join('<br>'); } },
      { n: 'Repairs', want: 'cracked hulls, from photos', need: ['photo'], run: function () { return data.filter(function (r) { return r.photo === 'hull-crack'; }).length + ' cracked hull in ' + data.length + ' photos, found by an image model'; } }];
    function paint() {
      CW.clear(boxes);
      fields.forEach(function (f) {
        boxes.appendChild(h('button.chip', { type: 'button', 'aria-pressed': keep[f[0]] ? 'true' : 'false', onclick: function () { keep[f[0]] = !keep[f[0]]; paint(); boxes.children[fields.indexOf(f)].focus(); } }, (keep[f[0]] ? 'Keep ' : 'Drop ') + f[1]));
      });
      CW.clear(out);
      var fed = 0;
      teams.forEach(function (t) {
        var miss = t.need.filter(function (n) { return !keep[n]; }).map(function (n) { return fields.filter(function (f) { return f[0] === n; })[0][1]; });
        if (!miss.length) { fed++; }
        out.appendChild(h('div.dish' + (miss.length ? '.no' : ''), null, h('b', null, t.n), h('span.want', null, 'wants ' + t.want),
          h('p', { html: miss.length ? '<strong>Cannot.</strong> Dropped at the door: ' + miss.join(', ') + '.' : t.run() })));
      });
      out.appendChild(h('p.dish-sum', null, fed + ' of 4 teams can work.' + (fed === 4 ? ' You also now hold every review and photo, so someone must guard them.' : '')));
    }
    paint();
  };

  /* ---- a stolen card, and how often the check runs ---- */
  ex.fraud = function (host) {
    var gaps = [['1 day', 1440], ['6 hours', 360], ['1 hour', 60], ['10 minutes', 10], ['a stream, 5 seconds', 5 / 60]], pick = 0;
    var rides = [], r = CW.rng(21), t = 5;
    while (t < 1440) { rides.push({ t: t, e: 14 + Math.floor(r() * 12) }); t += 18 + r() * 34; }
    var stage = CW.frame(host, { title: 'The stolen card', tryIt: 'At five past midnight someone starts renting on a stolen card. A check spots them after the third ride, but only when it runs. How often should it run?',
      reset: function () { pick = 0; sl.set(0); paint(); }, notice: 'going from a day to an hour saves nearly all the money here. Whether the last step to seconds is worth a pipeline that never sleeps depends on what the delay costs.' });
    var line = h('div.rides', { role: 'img' }), res = CW.live();
    var sl = CW.slider('Run the check every', { min: 0, max: 4, value: 0, fmt: function (v) { return gaps[v][0]; } }, function (v) { pick = v; paint(); });
    stage.appendChild(sl);
    stage.appendChild(line);
    stage.appendChild(res);
    function paint() {
      var gap = gaps[pick][1], third = rides[2].t, block = Math.ceil(third / gap) * gap, lost = 0, n = 0;
      CW.clear(line);
      rides.forEach(function (x) {
        var hit = x.t <= block;
        if (hit) { lost += x.e; n++; }
        line.appendChild(h('i' + (hit ? '.hit' : ''), { style: 'left:' + (x.t / 14.4).toFixed(2) + '%;height:' + (x.e * 2.2) + 'px' }));
      });
      line.appendChild(h('span.block', { style: 'left:' + Math.min(100, block / 14.4).toFixed(2) + '%' }));
      line.setAttribute('aria-label', n + ' of ' + rides.length + ' fraudulent rides went through before the block');
      var runs = Math.round(1440 / gap), at = Math.floor(block / 60) % 24, mi = Math.floor(block % 60);
      CW.say(res, '<div class="nums"><div><b>' + n + '</b><span>rides before the block</span></div><div><b>' + euro(lost) + '</b><span>lost</span></div><div><b>' + (pick === 4 ? 'always on' : fmt(runs)) + '</b><span>' + (pick === 4 ? 'stream processor' : runs === 1 ? 'run a day' : 'runs a day') + '</span></div></div><p>' +
        (pick === 0 ? 'The nightly job finds them once the day is over.' : 'Blocked at ' + (at < 10 ? '0' : '') + at + ':' + (mi < 10 ? '0' : '') + mi + '. The block list has to travel back to the live app to do any good.') + '</p>', lost > 200 ? 'bad' : 'good');
    }
    paint();
  };
})();
