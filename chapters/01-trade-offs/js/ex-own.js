/* Exhibits about owning, renting, cloud storage and operations. */
(function () {
  'use strict';
  var CW = window.CW, h = CW.h, ex = CW.ex, fmt = CW.fmt, euro = CW.euro;

  ex.spectrum = function (host) {
    var pts = [
      { n: 'Write it, run it', eg: 'Driftline’s dock-lock controller', who: 'You write it. You run it.', c: 5, w: 5, why: 'This is called bespoke software. Every detail is yours, and so is every bug. Worth it only for what makes you different.' },
      { n: 'Change somebody’s open source, run it', eg: 'A map server with your own patches', who: 'Others wrote most of it. You run it.', c: 4, w: 4, why: 'You start far ahead, and then carry your patches through every new version.' },
      { n: 'Install it on your own hardware', eg: 'PostgreSQL in a rented rack', who: 'Others wrote it. You run it, metal included.', c: 3, w: 3, why: 'You can tune everything and read every log. You also swap the disks.' },
      { n: 'Install it on a rented virtual machine', eg: 'PostgreSQL on a cloud VM', who: 'Others wrote it. You run it, but not the metal.', c: 2, w: 2, why: 'New machines in minutes. Patches, backups and a plan for when a machine dies are still yours.' },
      { n: 'Use it as a service', eg: 'A managed database, or the email tool (finished programs rented this way are called SaaS, software as a service)', who: 'Others wrote it. Others run it.', c: 1, w: 1, why: 'You get an API or a web page. Least work, and least say in how it behaves.' }];
    var stage = CW.frame(host, { title: 'From all yours to all theirs', tryIt: 'Slide from left to right. Control and work travel together: whatever leaves your side of the beam lands on theirs.', reset: function () { s.set(2); paint(2); } });
    var box = h('div.pair-m'), res = CW.live(), a = CW.plate('', { color: 'yellow' }), b = CW.plate('', { color: 'blue' }), at = 2;
    var m = new CW.Mobile(box, { slack: 44, build: function (w) {
      var pw = Math.min(180, w * 0.42), arm = Math.min(280, w / 2 - pw / 2 - 6), me = pts[at].c, them = 6 - me;
      return [{ x: w / 2, y: 0, node: { kind: 'beam', id: 'k', drop: 30, unit: 3.6, max: 14, bow: 0.0006, arms: [
        { x: -arm, node: { kind: 'plate', id: 'l', el: a, mass: me, drop: 16, w: pw } }, { x: arm, node: { kind: 'plate', id: 'r', el: b, mass: them, drop: 16, w: pw } }] } }];
    } });
    var s = CW.slider('Option', { min: 0, max: 4, value: 2, fmt: function (v) { return pts[v].n; } }, paint);
    stage.appendChild(box); stage.appendChild(s); stage.appendChild(res);
    function paint(v) {
      at = v;
      a.firstChild.innerHTML = 'On your side<br><b>control and work: ' + pts[v].c + '</b>';
      b.firstChild.innerHTML = 'On their side<br><b>control and work: ' + (6 - pts[v].c) + '</b>';
      m.layout();
      CW.say(res, '<p><strong>' + pts[v].who + '</strong> For example: ' + pts[v].eg + '. ' + pts[v].why + '</p>');
    }
    paint(2);
  };

  /* ---- draw a day of load, and price it two ways ---- */
  CW.loadCost = function (load, skilled) {
    // One machine serves 100 requests a second. Owners buy for the peak plus a quarter; renters pay per machine-hour.
    var peak = Math.max.apply(null, load), own = Math.max(1, Math.ceil(peak * 1.25 / 100)), hours = 0, work = 0;
    load.forEach(function (v) { hours += Math.max(1, Math.ceil(v / 100)); work += v / 100; });
    return { machines: own, own: own * 7 + (skilled ? 45 : 260), rent: hours * 0.75 + 25, busy: work / (own * 24) };
  };
  ex.loadDraw = function (host) {
    var MAX = 4000, load = [], skilled = true, cur = 12, down = false, prev = null;
    var shapes = {
      flat: function () { return 1500; },
      day: function (i) { return 250 + 2000 * Math.max(0, Math.sin((i - 6) / 16 * Math.PI)); },
      spike: function (i) { return i === 9 ? 3800 : i === 10 ? 1200 : 80; }
    };
    function set(k) { for (var i = 0; i < 24; i++) { load[i] = shapes[k](i); } }
    set('day');
    var stage = CW.frame(host, { title: 'Draw your day', tryIt: 'Draw a day of traffic with a pen, finger or mouse. The beam weighs what it costs to own machines against renting them by the hour.',
      reset: function () { set('day'); skilled = true; sk.set('yes', true); paint(); }, notice: 'two days with the same total can tip opposite ways. How far the peak stands above an ordinary hour matters most, together with whether you already have the skill.' });
    var canvas = h('canvas.draw', { tabindex: 0, role: 'application', 'aria-label': 'Traffic for each hour. Left and right arrows choose an hour, up and down change it.' });
    var box = h('div.pair-m'), res = CW.live(), a = CW.plate('', { color: 'red' }), b = CW.plate('', { color: 'blue' }), cost = CW.loadCost(load, skilled);
    var m = new CW.Mobile(box, { slack: 44, build: function (w) {
      var pw = Math.min(180, w * 0.42), arm = Math.min(280, w / 2 - pw / 2 - 6);
      return [{ x: w / 2, y: 0, node: { kind: 'beam', id: 'k', drop: 28, unit: 3.4, max: 14, bow: 0.0006, arms: [
        { x: -arm, node: { kind: 'plate', id: 'l', el: a, mass: cost.own / 40, drop: 16, w: pw } }, { x: arm, node: { kind: 'plate', id: 'r', el: b, mass: cost.rent / 40, drop: 16, w: pw } }] } }];
    } });
    var sk = CW.seg('Has your team run this system before?', [['yes', 'Yes, for years'], ['no', 'No, we would have to learn or hire']], 'yes', function (v) { skilled = v === 'yes'; paint(); });
    stage.appendChild(h('div.row', null, h('span.ctl-label', null, 'Start from'), CW.button('Steady', function () { set('flat'); paint(); }), CW.button('Busy by day', function () { set('day'); paint(); }), CW.button('One wild hour', function () { set('spike'); paint(); })));
    stage.appendChild(canvas); stage.appendChild(sk); stage.appendChild(box); stage.appendChild(res);
    function pos(e) {
      var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left - 46) / (r.width - 56), y = 1 - (e.clientY - r.top - 24) / (r.height - 54);
      return { i: Math.max(0, Math.min(23, Math.floor(x * 24))), v: Math.max(0, Math.min(1, y)) * MAX };
    }
    function put(e) {
      (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) {
        var p = pos(q), from = prev || p, n = Math.max(1, Math.abs(p.i - from.i));
        for (var k = 0; k <= n; k++) { load[Math.round(from.i + (p.i - from.i) * k / n)] = from.v + (p.v - from.v) * k / n; }
        prev = p; cur = p.i;
      });
      paint();
    }
    canvas.addEventListener('pointerdown', function (e) { if (e.button && e.button !== 0) { return; } down = true; prev = null; canvas.setPointerCapture(e.pointerId); put(e); });
    canvas.addEventListener('pointermove', function (e) { if (down) { put(e); } });
    ['pointerup', 'pointercancel'].forEach(function (t) { canvas.addEventListener(t, function () { down = false; prev = null; }); });
    canvas.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft') { cur = Math.max(0, cur - 1); } else if (k === 'ArrowRight') { cur = Math.min(23, cur + 1); }
      else if (k === 'ArrowUp') { load[cur] = Math.min(MAX, load[cur] + 200); } else if (k === 'ArrowDown') { load[cur] = Math.max(0, load[cur] - 200); } else { return; }
      e.preventDefault();
      paint();
    });
    canvas.addEventListener('focus', draw); canvas.addEventListener('blur', draw);
    function paint() {
      cost = CW.loadCost(load, skilled);
      a.firstChild.innerHTML = 'Own<br><b>' + euro(cost.own) + ' a day</b>';
      b.firstChild.innerHTML = 'Rent<br><b>' + euro(cost.rent) + ' a day</b>';
      m.layout();
      var cheap = cost.own < cost.rent, near = Math.abs(cost.own - cost.rent) < 0.1 * Math.max(cost.own, cost.rent);
      CW.say(res, '<p><strong>' + (near ? 'Nearly level.' : cheap ? 'Owning is lighter.' : 'Renting is lighter.') + '</strong> You would buy ' + cost.machines + (cost.machines === 1 ? ' machine' : ' machines') + ' to survive the peak, and they would be busy ' + Math.round(cost.busy * 100) + '% of the time.' +
        (!skilled ? ' Learning to run it adds ' + euro(215) + ' a day to your side.' : '') + (near ? ' With costs this close, choose on control and skills.' : '') + '</p>');
      draw();
    }
    function draw() {
      var w = canvas.clientWidth, ht = w < 520 ? 230 : 270, d = Math.min(2.5, window.devicePixelRatio || 1);
      if (!w) { return; }
      canvas.style.height = ht + 'px'; canvas.width = w * d; canvas.height = ht * d;
      var c = canvas.getContext('2d'); c.scale(d, d);
      var L = 46, T = 24, pw = w - 56, ph = ht - 54, X = function (i) { return L + pw * i / 24; }, Y = function (v) { return T + ph * (1 - v / MAX); };
      c.font = '500 13px "Instrument Sans", system-ui, sans-serif'; c.fillStyle = '#34495a';
      c.textAlign = 'right'; [0, 2000, 4000].forEach(function (v) { c.fillText(fmt(v), L - 6, Y(v) + 4); c.strokeStyle = 'rgba(18,34,46,.18)'; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(L + pw, Y(v)); c.stroke(); });
      c.textAlign = 'left'; c.fillText('Requests a second', 2, 13);
      [0, 6, 12, 18, 24].forEach(function (i) { c.textAlign = i === 24 ? 'right' : i ? 'center' : 'left'; c.fillText(i + ':00', X(i), ht - 9); });
      var cap = Math.min(MAX * 1.04, cost.machines * 100);
      c.fillStyle = 'rgba(198,43,26,.13)'; c.fillRect(L, Y(cap), pw, T + ph - Y(cap));
      for (var i = 0; i < 24; i++) { c.fillStyle = '#17499a'; c.fillRect(X(i) + 1, Y(load[i]), pw / 24 - 2, T + ph - Y(load[i])); }
      c.fillStyle = '#8f1e11'; c.textAlign = 'right'; c.fillText('pink: owned and idle', L + pw, T - 12);
      if (document.activeElement === canvas) { c.strokeStyle = '#12222e'; c.lineWidth = 3; c.strokeRect(X(cur), T, pw / 24, ph); }
    }
    if (window.ResizeObserver) { new ResizeObserver(draw).observe(stage); }
    paint();
  };

  ex.vendor = function (host) {
    var days = [
      ['It is down', 'Get up, read the logs, fix it. It may take you all night.', 'Keep an eye on the status page and tell your own customers something.', 'Down is down. The difference is who can act.'],
      ['A feature is missing', 'Install an extension or write it yourself, if the software allows.', 'File a request, and see whether it ever makes their list.', 'You cannot add code to a service you do not run.'],
      ['Queries went strange', 'Look inside: system metrics, logs, a debugger.', 'You see the graphs they chose to show you. The rest goes through a support ticket.', 'Rented software hides its insides, and that includes the clue you need.'],
      ['The price doubles', 'Your hardware is paid for. The price of new machines may still go up.', 'Pay, or rebuild on something else.', 'If rivals offer the same API, moving is a chore. If nobody does, you are locked in.'],
      ['The product is discontinued', 'Keep running the old version, unsupported, while you plan.', 'It ends on their date. Migrate before then.', 'You usually cannot keep an old version of a service alive.'],
      ['Two governments fall out', 'Machines in your own building keep going.', 'Sanctions could cut you off from a foreign provider.', 'Unlikely for most, disastrous for a few. Ask where the provider is based.'],
      ['An auditor visits', 'You must prove your own security, all of it.', 'You must show why you trust theirs, and still prove your half.', 'Neither side is free. A good provider brings paperwork; you still answer for the data.']], i = 0, seen = {};
    var stage = CW.frame(host, { title: 'Pick a bad day', tryIt: 'Choose a problem. Compare what you can do if you run the system with what you can do if you rent it.', reset: function () { i = 0; seen = {}; paint(); }, notice: 'this is the real price of renting. It is seldom about money, and it hurts most on the day you need control.' });
    var row = h('div.fields', { role: 'group', 'aria-label': 'Problems' }), two = h('div.versus', { 'aria-live': 'polite' });
    stage.appendChild(row); stage.appendChild(two);
    function paint() {
      seen[i] = 1;
      CW.clear(row); CW.clear(two);
      days.forEach(function (d, k) { row.appendChild(h('button.chip', { type: 'button', 'aria-pressed': k === i ? 'true' : 'false', onclick: function () { i = k; paint(); row.children[k].focus(); } }, d[0])); });
      two.appendChild(h('div.v-side.l', null, h('b', null, 'You run it'), h('p', null, days[i][1])));
      two.appendChild(h('div.v-side.r', null, h('b', null, 'You rent it'), h('p', null, days[i][2])));
      two.appendChild(h('p.v-sum', null, days[i][3] + ' (' + Object.keys(seen).length + ' of ' + days.length + ' bad days seen)'));
    }
    paint();
  };

  /* ---- four homes for data, four accidents ---- */
  CW.accident = function (kind, what) {
    // Work out what is still reachable from where each copy lives.
    var disks = kind === 'raid' ? 2 : kind === 'local' || kind === 'object' ? 1 : 0, remote = kind === 'virtual' || kind === 'object', stall = '';
    if (what === 'disk') { disks = Math.max(0, disks - 1); }
    if (what === 'machine' || what === 'resize') { disks = 0; }
    if (what === 'network' && remote) { stall = disks ? 'part' : 'all'; }
    if (!disks && !remote) { return 'lost'; }
    if (stall) { return stall; }
    return kind === 'object' && !disks ? 'refill' : 'fine';
  };
  ex.survive = function (host) {
    var homes = [['local', 'Local disk'], ['raid', 'RAID pair'], ['virtual', 'Virtual disk'], ['object', 'Object store, local disk as cache']], evs = [['disk', 'A disk dies'], ['machine', 'The machine dies'], ['resize', 'Move to a bigger machine'], ['network', 'Network stutters for 5 s']];
    var kind = 'local', log = {};
    var words = {
      lost: ['Data lost', 'bad', 'The only copies were attached to that machine.'], fine: ['Fine', 'good', ''], refill: ['Fine', 'good', 'The cache is empty and fills again from the object store. The first reads are slow. Only writes that had not reached the store yet are at risk, which is why these systems send fresh writes to a separate log service first.'],
      all: ['Everything freezes', 'bad', 'It looks like a disk but it is a network service, so every read and write waits.'], part: ['Partly slow', '', 'Anything in the local cache still answers. The rest waits for the network.']
    };
    var extra = { 'raid-disk': 'The second disk carries on. This is what RAID is for.', 'virtual-disk': 'The provider keeps copies on several machines behind the scenes.', 'virtual-machine': 'Detach it, attach it to a new machine, start again.', 'virtual-resize': 'The virtual disk comes along to the bigger machine.', 'local-network': 'Reading its own disk involves no network at all.', 'raid-network': 'Reading its own disks involves no network at all.' };
    var stage = CW.frame(host, { title: 'Pull the plug', tryIt: 'Choose where the database keeps its data, then cause an accident. Fill in all sixteen squares if you like.', reset: function () { log = {}; kind = 'local'; s.set('local', true); paint(); CW.say(res, '<p>Everything is running. Go on, break something.</p>'); }, notice: 'only the last two homes survive losing the machine, and they pay for it with network calls.' });
    var s = CW.seg('Data lives on', homes, kind, function (v) { kind = v; }), res = CW.live(), grid = h('div.tw.matrix-w');
    stage.appendChild(s);
    stage.appendChild(h('div.row', null, evs.map(function (e) { return CW.button(e[1], function () { hit(e); }); })));
    stage.appendChild(res); stage.appendChild(grid);
    function hit(e) {
      var o = CW.accident(kind, e[0]), w = words[o];
      log[kind + '-' + e[0]] = o;
      paint();
      CW.say(res, '<p><strong>' + w[0] + '.</strong> ' + (extra[kind + '-' + e[0]] || w[2]) + '</p>', w[1]);
    }
    function paint() {
      CW.clear(grid);
      grid.appendChild(h('table.mini.matrix', null, h('caption', null, 'What you have found out: ' + Object.keys(log).length + ' of 16'),
        h('thead', null, h('tr', null, h('td'), ['Disk', 'Machine', 'Resize', 'Network'].map(function (t) { return h('th', { scope: 'col' }, t); }))),
        h('tbody', null, homes.map(function (k) { return h('tr', null, h('th', { scope: 'row' }, k[1].split(',')[0]), evs.map(function (e) { var o = log[k[0] + '-' + e[0]]; return h('td.' + (o || 'none'), null, o ? words[o][0] : '?'); })); }))));
    }
    paint(); CW.say(res, '<p>Everything is running. Go on, break something.</p>');
  };

  ex.tower = function (host) {
    var s;
    var stage = CW.frame(host, { title: 'How high can you climb?', tryIt: 'Cloud services stand on each other’s shoulders. For each job, pick the highest floor that can still do it.', reset: function () { s.reset(); }, notice: 'the higher you go, the less work is left and the narrower the use. If no floor fits, go down one and build it yourself.' });
    s = new CW.sorter(stage, {
      hooks: [{ id: 'bi', name: 'Dashboard product', note: 'charts, built on a warehouse' }, { id: 'wh', name: 'Cloud warehouse', note: 'SQL, built on object storage' }, { id: 'obj', name: 'Object storage', note: 'files, built on many machines' }, { id: 'vm', name: 'Virtual machine', note: 'a bare computer; anything goes' }],
      items: [
        { name: 'Sales charts for managers', ask: 'Managers want sales charts by Friday. Nothing unusual.', to: 'bi', why: 'Exactly what such a product is made for. Building it on a lower floor would be weeks of work.' },
        { name: 'A tricky join over three years', ask: 'You need your own SQL over three years of rentals and weather.', to: 'wh', why: 'Too particular for ready-made charts, and still ordinary for a warehouse. Snowflake, for instance, does the SQL and leaves the files on storage such as S3.', no: { bi: 'Ready-made charts will not go that deep.' } },
        { name: 'Two million hull photos', ask: 'Keep two million photos safe and cheap.', to: 'obj', why: 'Files in, files out. It copies them over many machines and never asks you to buy a disk.', no: { wh: 'A warehouse wants rows, not photos.', vm: 'You would be running your own disks and copies.' } },
        { name: 'A home-made water flow model', ask: 'Run a researcher’s odd program that simulates currents.', to: 'vm', why: 'No service was designed for it. Rent a plain machine and look after it yourself.', no: { obj: 'Object storage can keep its results but cannot run anything.' } }],
      done: 'Try the top floor first, and step down only as far as your odd requirement makes you.'
    });
  };

  /* ---- more workers for the same money ---- */
  ex.workers = function (host) {
    var n = 1, had = 1, mode = 'apart';
    var stage = CW.frame(host, { title: 'Sixty-four minutes of work', tryIt: 'One worker needs 64 minutes for this query. Hire more and watch the time and the bill. Then keep the data on the workers’ own disks and resize again.',
      reset: function () { n = 1; had = 1; mode = 'apart'; a.set(0); s.set('apart', true); paint(); }, notice: 'with storage apart, an answer fifty times faster costs only a little more. You rent the crowd for a minute and send it home.' });
    var crew = h('div.crew', { 'aria-hidden': 'true' }), res = CW.live();
    var a = CW.slider('Workers', { min: 0, max: 6, value: 0, fmt: function (v) { return String(Math.pow(2, v)); } }, function (v) { had = n; n = Math.pow(2, v); paint(); });
    var s = CW.seg('The data is kept', [['apart', 'In an object store'], ['own', 'On the workers’ own disks']], 'apart', function (v) { mode = v; had = n; paint(); });
    stage.appendChild(h('div.controls', null, a, s)); stage.appendChild(crew); stage.appendChild(res);
    function paint() {
      CW.clear(crew);
      for (var i = 0; i < 64; i++) { crew.appendChild(h('i' + (i < n ? '.on' : ''))); }
      // The query reads 200 GB of a 2 TB data set. Fetching it at 1.2 GB/s per worker is shared out like the thinking; starting a crew takes 0.2 minutes.
      // Own disks: resizing means moving the share of 2 TB that changes hands, at 1.2 GB/s per machine involved.
      var move = mode === 'own' && had !== n ? 2000 * Math.abs(n - had) / Math.max(n, had) / (1.2 * Math.min(n, had)) / 60 : 0;
      var fetch = mode === 'apart' ? 200 / 1.2 / 60 / n + 0.2 : 0, t = 64 / n + fetch, bill = n * t * 0.02;
      CW.say(res, '<div class="nums"><div><b>' + (t < 10 ? t.toFixed(1) : Math.round(t)) + ' min</b><span>until the answer</span></div><div><b>€' + bill.toFixed(2) + '</b><span>for the workers</span></div><div><b>' + (mode === 'apart' ? 'none' : move ? move.toFixed(move < 10 ? 1 : 0) + ' min' : 'none yet') + '</b><span>moving data to resize</span></div></div><p>' +
        (mode === 'apart' ? 'Workers hold nothing of their own, so they can join and leave at once. The small extra time is the trip across the network, plus a few seconds to start them.' : move ? '<strong>Before the query can start, data has to be shared out again.</strong> Each worker holds a slice, and the slices just changed. You cannot send them home either: the data lives on them.' : 'Reads are local and quick. Now change the number of workers.') + '</p>', mode === 'own' && move ? 'bad' : 'good');
    }
    paint();
  };

  /* ---- three customers, one machine ---- */
  CW.share = function (want, cap, fair) {
    var sum = want.reduce(function (a, b) { return a + b; }, 0);
    if (sum <= cap) { return want.slice(); }
    if (!fair) { return want.map(function (w) { return w * cap / sum; }); }
    var got = want.map(function () { return 0; }), left = cap, open = want.map(function (_, i) { return i; });
    while (open.length && left > 0.01) {
      var each = left / open.length;
      open = open.filter(function (i) { var take = Math.min(each, want[i] - got[i]); got[i] += take; left -= take; return want[i] - got[i] > 0.01; });
    }
    return got;
  };
  ex.tenant = function (host) {
    var big = 20, fair = false;
    var stage = CW.frame(host, { title: 'Noisy neighbours', tryIt: 'Three customers share one machine that can do 100 jobs a second. Let the middle one have a wild sale, then switch on fair shares.',
      reset: function () { big = 20; fair = false; a.set(20); s.set('no', true); paint(); }, notice: 'sharing keeps the machine busy, which makes it cheap. Fair shares keep it bearable. Keeping data and secrets apart is a second job that this model does not show.' });
    var rows = h('div.tenants'), res = CW.live();
    var a = CW.slider('Shop B asks for', { min: 10, max: 400, step: 10, value: big, fmt: function (v) { return v + ' jobs a second'; } }, function (v) { big = v; paint(); });
    var s = CW.seg('Fair shares', [['no', 'Off'], ['yes', 'On']], 'no', function (v) { fair = v === 'yes'; paint(); });
    stage.appendChild(h('div.controls', null, a, s)); stage.appendChild(rows); stage.appendChild(res);
    function paint() {
      var want = [25, big, 30], got = CW.share(want, 100, fair), used = got.reduce(function (x, y) { return x + y; }, 0);
      CW.clear(rows);
      ['Library A', 'Shop B', 'Clinic C'].forEach(function (n, i) {
        var pct = got[i] / want[i] * 100;
        rows.appendChild(h('div.tn', null, h('b', null, n), h('span.tn-bar', { 'aria-hidden': 'true' }, h('i.t' + i, { style: 'width:' + got[i] + '%' })), h('span', null, 'gets ' + Math.round(got[i]) + ' of ' + want[i] + (pct < 99 ? ' (' + Math.round(pct) + '%)' : ''))));
      });
      var hurt = got[0] / want[0] < 0.99;
      CW.say(res, '<p>The machine is ' + Math.round(used) + '% busy. ' + (hurt ? '<strong>A and C did nothing wrong and still slowed down.</strong> B pushed them aside.' : used > 99 ? '<strong>A and C are unharmed.</strong> B gets what is left and has to wait or pay for more.' : 'Everyone gets what they ask for. On machines of their own, all three would sit mostly idle.') + '</p>', hurt ? 'bad' : 'good');
    }
    paint();
  };

  ex.pager = function (host) {
    var s;
    var stage = CW.frame(host, { title: 'After the move to managed services', tryIt: 'Driftline moves to managed services on Friday. Whose job is each of these on Monday?', reset: function () { s.reset(); } });
    s = new CW.sorter(stage, {
      hooks: [{ id: 'gone', name: 'The provider’s job', note: 'off your list' }, { id: 'new', name: 'Yours, in a new form', note: 'the same worry, new clothes' }, { id: 'same', name: 'Still yours', note: 'nobody else can do it' }],
      items: [
        { name: 'A dead disk', ask: 'A disk in the storage system dies.', to: 'gone', why: 'You will never even hear about it.' },
        { name: 'Running out of space', ask: 'Make sure there is room for next year’s data.', to: 'new', why: 'There is always room now. The question becomes whether there is money.', no: { gone: 'The disks, yes. The bill that grows with them, no.' } },
        { name: 'A leaky library', ask: 'A library in your app has a security hole.', to: 'same', why: 'The provider secures its service. Your code and everything it imports are yours.' },
        { name: 'Operating system patches', ask: 'Patch the servers under the database.', to: 'gone', why: 'A classic night shift, now somebody else’s.' },
        { name: 'A slow query', ask: 'A clumsy query reads far more than it needs.', to: 'new', why: 'It used to make the server sweat. On a metered service it makes the invoice sweat.', no: { gone: 'They will happily run it for you, and charge you.' } },
        { name: 'Rentals and payments disagree', ask: 'Two of your services misunderstand each other.', to: 'same', why: 'Each provider sees only its own part. How they fit together is your design.' },
        { name: 'How many functions at once?', ask: 'Will Saturday’s crowd fit?', to: 'new', why: 'You no longer count servers, but services have quotas. Look yours up and ask for more in good time.' },
        { name: '“Checkout is slow”', ask: 'Checkout is slow and nobody knows why.', to: 'same', why: 'Watching the whole and finding the cause cannot be handed over.' },
        { name: 'Joining the new tools', ask: 'The email tool, the database and the warehouse must exchange data.', to: 'same', why: 'There is no common plug for this, so it takes real work, and each new service adds more.' }],
      done: 'Only two of nine disappeared completely. The rest changed shape or stayed put.'
    });
  };
})();
