/* Exhibits about spreading work out: reasons, lost replies, clusters, traces, teams and functions. */
(function () {
  'use strict';
  var CW = window.CW, h = CW.h, ex = CW.ex, fmt = CW.fmt, euro = CW.euro;

  ex.reasons = function (host) {
    var stages = {
      young: { label: 'One lake', items: [
        { name: 'Share my position', ask: 'Two paddlers want to see each other move on the map.', side: 'R', w: 2, tag: 'People apart', why: 'Two phones in two boats. Some part of this always crosses a network, whatever you decide.' },
        { name: '40 GB of rentals', ask: 'All the data comes to 40 GB.', side: 'L', w: 2, why: 'That fits in the memory of an ordinary server.' },
        { name: 'Down on a Tuesday night? Fine', ask: 'If it is down for an hour on a Tuesday night, nobody minds.', side: 'L', w: 3, why: 'No need for a standby machine yet. A tested backup will do.' },
        { name: 'Card payments', ask: 'Payments go through a card company’s API.', side: 'R', w: 1, tag: 'Between services', why: 'As soon as you use somebody else’s service, your work spans machines.' }],
        done: 'Phones and the card API aside, one server is plenty. Keep it that way while you can.' },
      docks: { label: 'Sixty docks', items: [
        { name: '900 GB, growing slowly', ask: 'The database is 900 GB and gains 5% a year.', side: 'L', w: 2, why: 'A big disk, but one disk. Come back to this in ten years.' },
        { name: 'Survive a dead machine', ask: 'On a July Saturday, rentals must go on even if a server dies.', side: 'R', w: 3, tag: 'Fault tolerance', why: 'One machine cannot take over from itself. You need at least one more, ready to step in.' },
        { name: 'Saturday is 30 Tuesdays', ask: 'Saturday brings thirty times Tuesday’s traffic.', side: 'R', w: 2, tag: 'Elasticity', why: 'With several small app servers you can add some on Saturday and give them back on Sunday. A single machine must be big enough all week.' },
        { name: '200 requests a second', ask: 'At the busiest moment there are 200 requests a second.', side: 'L', w: 2, why: 'One decent server handles that comfortably. It only sounds like a lot.' }],
        done: 'You need a standby and some app servers that come and go. The database itself can stay whole.' },
      world: { label: 'Five continents', items: [
        { name: 'Slow taps in New Zealand', ask: 'Paddlers in New Zealand wait on a server in Ireland.', side: 'R', w: 2, tag: 'Distance', why: 'Light in glass is only so fast. Put a server closer to them.' },
        { name: '“Our rival runs a cluster”', ask: 'The boss read that a competitor runs a cluster.', side: 'L', w: 1, why: 'Not a requirement. Ask what problem theirs solves.' },
        { name: 'Records stay in the country', ask: 'One country’s law says its citizens’ records must stay there.', side: 'R', w: 3, tag: 'Law', why: 'Data residency rules decide where machines stand. Some cover only health or money, others nearly everything.' },
        { name: '400 TB of GPS points', ask: 'Boat trackers have piled up 400 TB of positions.', side: 'R', w: 2, tag: 'Scale', why: 'More than one machine can sensibly store and search, so spread it out.' }],
        done: 'Law and distance settle it. No server is big enough to stand in two countries.' },
      smart: { label: 'Kayaks that see', items: [
        { name: 'Learn from photos', ask: 'A model must learn to spot cracks in a million hull photos.', side: 'R', w: 2, tag: 'Special hardware', why: 'Training wants graphics processors, your database wants memory, and your files want cheap disks. Different jobs get different machines.' },
        { name: 'Any night will do', ask: 'Retraining can happen any night this week, anywhere.', side: 'R', w: 1, tag: 'Clean power', why: 'Then run it where and when wind and sun are plentiful. It is greener and often cheaper.' },
        { name: 'Nine-minute report', ask: 'The monthly report takes nine minutes on one machine.', side: 'L', w: 2, why: 'Nine minutes a month. Get a coffee and leave it alone.' }],
        done: 'Two more good reasons: hardware made for the job, and work that can wait for clean power.' }
    };
    var all = ['People apart', 'Between services', 'Fault tolerance', 'Elasticity', 'Distance', 'Law', 'Scale', 'Special hardware', 'Clean power'], got = {}, stageId = 'young', b;
    var stage = CW.frame(host, { title: 'Does this really need more machines?', tryIt: 'Pick a stage of Driftline’s life and hang its requirements. Real reasons get a name tag and join the shelf below.',
      reset: function () { got = {}; seg.set('young'); }, notice: 'the same company tips one way at one lake and the other way on five continents.' });
    var seg = CW.seg('Driftline at', Object.keys(stages).map(function (k) { return [k, stages[k].label]; }), stageId, function (v) { stageId = v; b.reset(stages[v]); shelf(); });
    stage.appendChild(seg);
    var inner = h('div'), row = h('div.shelf');
    stage.appendChild(inner);
    b = new CW.hangBeam(inner, { left: 'One machine will do', right: 'Needs several', items: stages.young.items, done: stages.young.done, onHang: function (it) { if (it.tag) { got[it.tag] = 1; shelf(); } } });
    stage.appendChild(row);
    function shelf() {
      CW.clear(row);
      row.appendChild(h('span.ctl-label', null, 'Good reasons found: ' + Object.keys(got).length + ' of ' + all.length));
      all.forEach(function (t) { row.appendChild(h('span.reason' + (got[t] ? '.on' : ''), null, got[t] ? t : 'not found yet')); });
    }
    shelf();
  };

  /* ---- one charge, four fates, and no way to tell from outside ---- */
  ex.lostReply = function (host) {
    var fates = ['reply', 'request', 'slow', 'crash', 'fine'], turn = 0, sent, ledger, key, open, answered, keyed = false, busy = false;
    var stage = CW.frame(host, { title: 'Charge €20', tryIt: 'Charge the customer. If nothing comes back, decide what to do before you look behind the curtain. Each new customer meets a different fate.',
      reset: function () { turn = 0; kSeg.set('off', true); keyed = false; fresh(); }, notice: 'four different accidents gave you exactly the same view: nothing.' });
    var you = h('div.lr-you'), wire = h('div.lr-wire', { 'aria-hidden': 'true' }, h('i')), srv = h('div.lr-srv'), res = CW.live();
    var dot = wire.firstChild;
    var bCharge = CW.button('Charge €20', function () { send(); }, 'main'), bLook = CW.button('Look behind the curtain', function () { open = true; paint(); told(); }), bNext = CW.button('Next customer', function () { turn++; fresh(); });
    var kSeg = CW.seg('Workshop extra: send a request key', [['off', 'No key'], ['on', 'Same key on every retry']], 'off', function (v) { keyed = v === 'on'; fresh(); });
    kSeg.classList.add('is-extra');
    stage.appendChild(h('div.lr', null, you, wire, srv));
    stage.appendChild(h('div.row', null, bCharge, bLook, bNext));
    stage.appendChild(res);
    stage.appendChild(kSeg);
    function fresh() { sent = 0; ledger = 0; key = false; open = false; answered = false; busy = false; paint(); CW.say(res, '<p>A new customer owes €20. Nothing has been sent.</p>'); }
    function send() {
      if (busy) { return; }
      var fate = sent === 0 ? fates[turn % 5] : 'fine';
      sent++;
      busy = true;
      paint();
      var arrives = fate !== 'request', works = arrives && fate !== 'crash', replies = works && fate !== 'reply' && fate !== 'slow', dup = false;
      if (works) { if (keyed && key) { dup = true; } else { ledger += 20; key = true; } }
      travel(arrives ? 1 : 0.5, replies, function () {
        busy = false;
        answered = replies;
        paint();
        if (!replies) { CW.say(res, '<p><strong>Timed out.</strong> Thirty seconds of nothing. Was the customer charged? You could send it again, or look first.</p>', 'bad'); }
        else if (sent === 1) { CW.say(res, '<p><strong>Paid.</strong> One request, one reply. Most days are like this, which is why the other days are a surprise.</p>', 'good'); }
        else { CW.say(res, '<p><strong>The server says “paid”.</strong> ' + (dup ? 'It recognised the key and repeated its first answer without charging again.' : 'But how often? Look behind the curtain.') + '</p>', dup ? 'good' : ''); }
        if (open) { told(); }
      });
    }
    function travel(to, back, done) {
      if (CW.still.matches || !dot.animate) { done(); return; }
      var L = wire.clientWidth > wire.clientHeight ? 'X' : 'Y', len = Math.max(wire.clientWidth, wire.clientHeight) - 16;
      var k = [{ transform: 'translate' + L + '(0)', opacity: 1 }, { transform: 'translate' + L + '(' + len * to + 'px)', opacity: 1 }];
      dot.animate(k, { duration: 550 * to, easing: 'ease-in' }).onfinish = function () {
        if (back) { dot.animate(k.slice().reverse(), { duration: 550, easing: 'ease-out' }).onfinish = done; } else { setTimeout(done, 500); }
      };
    }
    function told() {
      var f = { reply: 'The first request arrived and the money was taken. Only the reply was lost.', slow: 'The server was swamped. The first request sat in its queue, and the money was taken a few seconds after you had given up waiting.', request: 'The first request never arrived, so the server knew nothing of it.', crash: 'The server received the first request and died before doing anything.', fine: 'Everything worked the first time.' }[fates[turn % 5]];
      if (!sent) { f = 'Nothing has happened here yet.'; }
      var twice = ledger > 20;
      CW.say(res, '<p>' + f + ' <strong>Taken from the customer: ' + euro(ledger) + '.</strong>' + (twice ? ' Your retry charged them twice.' : ledger === 0 && sent ? ' Here a retry is exactly what you need.' : '') + '</p>' +
        (twice ? '<p>The usual cure is to make a repeat harmless: give each purchase a key, and let the server ignore a key it has already handled. An operation that is safe to repeat is called <b>idempotent</b>. Switch it on below and try this customer again.</p>' : ''), twice ? 'bad' : 'good');
    }
    function paint() {
      CW.clear(you); CW.clear(srv);
      you.appendChild(h('b', null, 'Your service'));
      you.appendChild(h('span', null, sent ? 'Sent ' + sent + (sent === 1 ? ' request' : ' requests') : 'Ready'));
      you.appendChild(h('span', null, busy ? 'Waiting…' : answered ? 'Got a reply' : sent ? 'Heard nothing' : ''));
      srv.className = 'lr-srv' + (open ? ' open' : '');
      srv.appendChild(h('b', null, 'Payment service'));
      srv.appendChild(open ? h('span', null, 'Ledger: ' + euro(ledger)) : h('span', null, 'Curtain closed'));
      bCharge.textContent = sent ? 'Send it again' : 'Charge €20';
      bCharge.disabled = busy || answered;
      bLook.disabled = busy || open;
      bNext.disabled = busy;
    }
    fresh();
  };

  /* ---- a model of a parallel job ---- */
  CW.jobTime = function (o) {
    // 32 cores per machine, local disks at 10 GB/s, network at 1.2 GB/s per machine, shared storage at 24 GB/s in total.
    var n = o.n, part = o.gb / n;
    var read = o.local ? part / 10 : Math.max(part / 1.2, o.gb / 24);
    var think = part * o.work / 32;
    var talk = n === 1 ? 0 : 5 + 0.22 * n + (o.gb * 0.08 / n) / 1.2;
    return { read: read, think: think, talk: talk, total: read + think + talk };
  };
  function span(s) { return s < 100 ? s.toFixed(s < 10 ? 1 : 0) + ' s' : s < 7200 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' h'; }
  ex.cluster = function (host) {
    var sizes = [10, 50, 200, 1000, 5000, 20000, 100000], o = { gb: 50, work: 3, n: 20, local: true };
    var stage = CW.frame(host, { title: 'Can your cluster beat one machine?', tryIt: 'Twenty machines, 50 GB of data. Find the size where the cluster starts to win. Then find the best number of machines for that size.',
      reset: function () { o = { gb: 50, work: 3, n: 20, local: true }; a.set(1); b.set(20); w.set(1); l.set('yes', true); paint(); },
      notice: 'every curve has a lowest point. Beyond it you are paying for extra machines that make the job slower. For the very largest jobs that point lies past the right-hand edge.' });
    var canvas = h('canvas.chart', { role: 'img', 'aria-label': 'Job time against number of machines' }), res = CW.live();
    var a = CW.slider('Data', { min: 0, max: 6, value: 1, fmt: function (v) { return sizes[v] < 1000 ? sizes[v] + ' GB' : sizes[v] / 1000 + ' TB'; } }, function (v) { o.gb = sizes[v]; paint(); });
    var b = CW.slider('Machines', { min: 1, max: 100, value: 20 }, function (v) { o.n = v; paint(); });
    var works = [0.5, 3, 40], w = CW.slider('Thinking per gigabyte', { min: 0, max: 2, value: 1, fmt: function (v) { return ['light', 'medium', 'heavy'][v]; } }, function (v) { o.work = works[v]; paint(); });
    var l = CW.seg('The data sits', [['yes', 'On the machines that do the work'], ['no', 'On storage across the network']], 'yes', function (v) { o.local = v === 'yes'; paint(); });
    stage.appendChild(h('div.controls', null, a, b, w, l));
    stage.appendChild(canvas);
    stage.appendChild(res);
    function at(n) { return CW.jobTime({ gb: o.gb, work: o.work, n: n, local: o.local }); }
    function best() { var k = 1; for (var n = 2; n <= 100; n++) { if (at(n).total < at(k).total) { k = n; } } return k; }
    function paint() {
      var one = at(1), many = at(o.n), k = best();
      CW.say(res, '<div class="nums"><div><b>' + span(one.total) + '</b><span>one machine</span></div><div><b>' + span(many.total) + '</b><span>' + o.n + (o.n === 1 ? ' machine' : ' machines') + '</span></div><div><b>' + (k === 100 ? '100 or more' : k) + '</b><span>best number here, ' + span(at(k).total) + '</span></div></div><p>' +
        (o.n === 1 ? 'No network, no coordination, nothing to go wrong between machines.' : many.total > one.total ? '<strong>One machine wins.</strong> The cluster spends ' + span(many.talk) + ' just starting up and exchanging results.' : '<strong>The cluster is ' + (one.total / many.total).toFixed(1) + ' times faster,</strong> using ' + o.n + ' times the machines.') +
        (!o.local && many.read > many.think ? ' Most of the rest is waiting for data to cross the network. Try moving the work to the data.' : '') + '</p>', many.total <= one.total ? 'good' : 'bad');
      draw(k);
    }
    function draw(k) {
      var wd = canvas.clientWidth, ht = wd < 520 ? 220 : 280, d = Math.min(2.5, window.devicePixelRatio || 1);
      if (!wd) { return; }
      canvas.style.height = ht + 'px'; canvas.width = wd * d; canvas.height = ht * d;
      var c = canvas.getContext('2d'); c.scale(d, d);
      var L = 54, R = 14, T = 28, B = 32, lo = Infinity, hi = 0, n;
      for (n = 1; n <= 100; n++) { lo = Math.min(lo, at(n).total); hi = Math.max(hi, at(n).total); }
      var least = lo, most = hi;
      lo /= Math.max(1.43, Math.pow(hi / lo, 0.32)); hi *= 1.15;
      var X = function (v) { return L + (wd - L - R) * Math.log(v) / Math.log(100); }, Y = function (v) { return T + (ht - T - B) * (Math.log(hi) - Math.log(v)) / (Math.log(hi) - Math.log(lo)); };
      c.font = '500 13px "Instrument Sans", system-ui, sans-serif'; c.lineWidth = 1;
      [1, 3, 10, 30, 100].forEach(function (v) { c.strokeStyle = 'rgba(18,34,46,.16)'; c.beginPath(); c.moveTo(X(v), T); c.lineTo(X(v), ht - B); c.stroke(); c.fillStyle = '#34495a'; c.textAlign = v === 100 ? 'right' : 'center'; c.fillText(String(v), X(v), ht - 11); });
      c.textAlign = 'left'; c.fillText('Time', 4, 16);
      [most, least].forEach(function (v) { c.textAlign = 'right'; c.fillText(span(v), L - 6, Y(v) + 4); });
      c.strokeStyle = 'rgba(23,73,154,.75)'; c.setLineDash([6, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(L, Y(at(1).total)); c.lineTo(wd - R, Y(at(1).total)); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#17499a'; c.textAlign = 'right'; c.fillText('one machine', wd - R, Y(at(1).total) - 6);
      c.strokeStyle = '#c62b1a'; c.lineWidth = 3; c.beginPath();
      for (n = 1; n <= 100; n++) { if (n > 1) { c.lineTo(X(n), Y(at(n).total)); } else { c.moveTo(X(n), Y(at(n).total)); } }
      c.stroke();
      c.fillStyle = '#f6bc1f'; c.strokeStyle = '#12222e'; c.lineWidth = 2;
      c.beginPath(); c.arc(X(o.n), Y(at(o.n).total), 8, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(X(k), Y(at(k).total) + 6); c.lineTo(X(k), Y(at(k).total) + 18); c.stroke();
      c.fillStyle = '#12222e'; c.textAlign = X(k) > wd - 60 ? 'right' : X(k) < L + 30 ? 'left' : 'center'; c.fillText('best: ' + (k === 100 ? '100 or more' : k), X(k) - (X(k) > wd - 60 ? 7 : 0), Math.min(ht - B - 4, Y(at(k).total) + 32));
    }
    if (window.ResizeObserver) { new ResizeObserver(function () { paint(); }).observe(stage); } else { paint(); }
  };

  ex.ladder = function (host) {
    var steps = [['Call a function', 5e-9, 'a few nanoseconds'], ['Read from memory', 1e-7, 'about 100 nanoseconds'], ['Read from a fast disk', 1e-4, 'about 0.1 milliseconds'], ['Call a machine in the same building', 5e-4, 'about 0.5 milliseconds'], ['Call a machine across an ocean', 0.15, 'about 150 milliseconds']];
    function human(s) { return s < 60 ? Math.round(s) + (Math.round(s) === 1 ? ' second' : ' seconds') : s < 86400 ? Math.round(s / 3600) + ' hours' : s < 86400 * 60 ? Math.round(s / 86400) + (Math.round(s / 86400) === 1 ? ' day' : ' days') : Math.round(s / 86400) + ' days'; }
    host.appendChild(h('p', null, 'Round figures, stretched so that calling a function takes one second. Each bar grows by the same step for every factor of ten.'));
    host.appendChild(h('ul.ladder', null, steps.map(function (s) {
      var x = s[1] / steps[0][1];
      return h('li', null, h('i', { style: 'width:' + (6 + Math.log(x) / Math.LN10 * 12) + '%' }), h('b', null, s[0]), h('span', null, human(x) + ' (really ' + s[2] + ')'));
    })));
  };

  /* ---- find the slow part of a request ---- */
  ex.trace = function (host) {
    var puzzles = [
      { title: 'Opening a rental took 940 ms', spans: [
        { n: 'API gateway', s: 0, d: 940, l: 0, why: 'It is the longest bar only because it waits for everything below it. Subtract its children and almost nothing is left.' },
        { n: 'Rentals service', s: 20, d: 900, l: 1, why: 'It mostly waits. Look at what it is waiting for.' },
        { n: 'Read rental', s: 40, d: 30, l: 2, why: '30 ms is healthy.' },
        { n: 'Weather service', s: 80, d: 810, l: 2, hit: true, why: 'Yes. 810 of 940 ms, and nothing below it shares the blame. Cache the forecast, or show the page without waiting for it.' }] },
      { title: 'The dock list took 1,120 ms', spans: [
        { n: 'API gateway', s: 0, d: 1120, l: 0, why: 'It is waiting, like everyone at the top of a trace.' },
        { n: 'Docks service', s: 15, d: 1090, l: 1, hit: true, why: 'Yes. Each call below is quick, but this service makes them one after another. Ask for all docks in one call, or make the calls at the same time.' }]
        .concat([0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return { n: 'Photo for dock ' + (i + 1), s: 40 + i * 130, d: 120, l: 2, why: 'On its own this is fine. Count how many there are and how they line up.' }; })) },
      { title: 'Checkout took 1,500 ms', spans: [
        { n: 'Checkout service', s: 0, d: 1500, l: 0, hit: true, why: 'Yes. For about 1,000 of the 1,500 ms none of its children is running. The time goes inside checkout itself: perhaps heavy code, a lock, or a pause to clean up memory. The logs come next.' },
        { n: 'Check stock', s: 30, d: 160, l: 1, why: 'A bit slow, but it is over early.' },
        { n: 'Charge card', s: 1150, d: 320, l: 1, why: 'Card companies are slow, and 320 ms is normal. Look at the empty space before it.' },
        { n: 'Write rental', s: 1475, d: 20, l: 1, why: '20 ms. Leave it alone.' }] }], i = 0;
    var stage = CW.frame(host, { title: 'Who is slow?', tryIt: 'Each bar is one call: where it starts, how long it takes, and who made it. Press the bar you would fix.', reset: function () { i = 0; paint(); } });
    var head = h('h4'), chart = h('div.trace'), res = CW.live(), next = CW.button('Next trace', function () { i = (i + 1) % puzzles.length; paint(); });
    stage.appendChild(head); stage.appendChild(chart); stage.appendChild(res); stage.appendChild(h('div.row', null, next));
    function paint() {
      var p = puzzles[i], total = Math.max.apply(null, p.spans.map(function (s) { return s.s + s.d; }));
      head.textContent = (i + 1) + ' of 3: ' + p.title;
      CW.clear(chart);
      p.spans.forEach(function (s) {
        var row = h('button.span', { type: 'button', 'aria-label': s.n + ', starts at ' + s.s + ' ms, lasts ' + s.d + ' ms, level ' + (s.l + 1), onclick: function () {
          CW.say(res, '<p>' + (s.hit ? '<strong>Found it.</strong> ' : '<strong>Not this one.</strong> ') + s.why + '</p>', s.hit ? 'good' : 'bad');
          Array.prototype.forEach.call(chart.children, function (c) { c.classList.remove('hit', 'miss'); });
          row.classList.add(s.hit ? 'hit' : 'miss');
        } }, h('span.span-n', { style: 'padding-left:' + s.l * 12 + 'px' }, s.n),
          h('span.span-t', null, h('i.lv' + s.l, { style: 'left:' + (s.s / total * 100) + '%;width:' + Math.max(1.2, s.d / total * 100) + '%' })), h('span.span-d', null, s.d + ' ms'));
        chart.appendChild(row);
      });
      CW.say(res, '<p>Which bar explains the wait?</p>');
    }
    paint();
  };

  /* ---- one rental, two databases, and what each way of saving does when something breaks ---- */
  CW.twoSaves = function (o) {
    // One rental a minute. Payments is down from minute 4 for o.down minutes; the app crashes between its two saves at minute 10.
    var out = [], from = 4, to = from + o.down, crash = 10;
    for (var t = 1; t <= 12; t++) {
      var down = t >= from && t < to, r = { at: t, down: down, crash: t === crash, rent: t, pay: t, refused: false };
      if (o.way === 'two' && (down || r.crash)) { r.pay = null; }
      if (o.way === 'note' && down) { r.pay = to; }
      if (o.way === 'note' && r.crash) { r.pay = t + 1; }
      if (o.way === 'both' && (down || r.crash)) { r.rent = null; r.pay = null; r.refused = true; }
      out.push(r);
    }
    return out;
  };
  ex.agree = function (host) {
    var END = 13, o = { way: 'two', down: 4 }, T = 0, timer = 0;
    var stage = CW.frame(host, { title: 'Two databases, one rental', tryIt: 'Twelve customers, one a minute. Each needs a row in the rentals database and a row in the payments database. Payments goes down at minute 4. At minute 10 the app crashes between its two saves. Run it, then try the other two ways.',
      reset: function () { stop(); o = { way: 'two', down: 4 }; T = 0; way.set('two', true); down.set(4); clock.set(0); paint(); },
      notice: 'every way costs something: payments that never happen, a while of disagreement, or customers sent away. The databases will not choose for you.' });
    var way = CW.seg('How the two saves are made', [['two', 'One, then the other'], ['note', 'Keep a note, retry later'], ['both', 'Both or neither']], 'two', function (v) { o.way = v; paint(); });
    var down = CW.slider('Payments is down for', { min: 0, max: 6, value: 4, fmt: function (v) { return v === 0 ? 'no time at all' : v + (v === 1 ? ' minute' : ' minutes'); } }, function (v) { o.down = v; paint(); });
    var clock = CW.slider('Clock', { min: 0, max: END, value: 0, fmt: function (v) { return v ? 'minute ' + v : 'not started'; } }, function (v) { stop(); T = v; paint(); });
    var book = h('div.book', { role: 'img' }), res = CW.live();
    stage.appendChild(h('div.controls', null, way, down, CW.button('Run the clock', run, 'main')));
    stage.appendChild(book);
    stage.appendChild(clock);
    stage.appendChild(h('p.key', null, [['saved', 'saved'], ['gap', 'missing'], ['no', 'customer turned away'], ['out', 'payments down'], ['crash', 'app crashes']].map(function (k) { return h('span', null, h('i.' + k[0]), k[1]); })));
    stage.appendChild(res);
    function stop() { clearInterval(timer); timer = 0; }
    function run() {
      stop();
      if (CW.still.matches) { T = END; clock.set(T); paint(); return; }
      T = 0;
      timer = setInterval(function () { T++; clock.set(T); paint(); if (T >= END) { stop(); } }, 230);
    }
    function paint() {
      var list = CW.twoSaves(o), gap = 0, no = 0, ok = 0, longest = 0;
      CW.clear(book);
      function line(name, cell) {
        book.appendChild(h('b.book-n', null, name));
        book.appendChild(h('div.book-r', null, list.map(cell)));
      }
      line('Minute', function (r) { return h('span.min' + (r.down ? '.out' : '') + (r.crash ? '.crash' : ''), null, r.at); });
      line('Rentals database', function (r) { return h('i' + (r.at > T ? '' : r.refused ? '.no' : '.saved')); });
      line('Payments database', function (r) { return h('i' + (r.at > T ? '' : r.refused ? '.no' : r.pay !== null && r.pay <= T ? '.saved' : '.gap')); });
      list.forEach(function (r) {
        if (r.at > T) { return; }
        if (r.refused) { no++; } else if (r.pay !== null && r.pay <= T) { ok++; } else { gap++; }
        if (r.pay !== null) { longest = Math.max(longest, r.pay - r.at); }
      });
      book.setAttribute('aria-label', ok + ' rentals saved in both databases, ' + gap + ' saved but not paid, ' + no + ' customers turned away');
      if (!T) { CW.say(res, '<p>Twelve customers are on their way to the dock. Run the clock, or drag it.</p>'); return; }
      var end = T >= END, msg;
      if (o.way === 'two') {
        msg = !gap ? 'So far the two agree.' : end ? '<strong>' + gap + (gap === 1 ? ' kayak went' : ' kayaks went') + ' out unpaid, and nothing will ever fix ' + (gap === 1 ? 'it.' : 'them.') + '</strong> Both databases are healthy, so neither raises an alarm.' + (o.down ? '' : ' There was no outage. One badly timed crash was enough.')
          : '<strong>The two have stopped agreeing.</strong> A rental is saved and its payment is not.';
      } else if (o.way === 'note') {
        msg = end ? '<strong>In the end they all agree.</strong> For up to ' + longest + (longest === 1 ? ' minute' : ' minutes') + ' they did not.' : gap ? 'Out of step for now. The notes are waiting.' : 'So far the two agree.';
        msg += ' <em class="tag">Workshop extra</em> The note is saved in the same database, in the same step, as the rental, so a crash cannot lose it. A worker delivers it until payments answers. Look up “transactional outbox”.';
      } else {
        msg = '<strong>They never disagree.</strong> ' + (no ? no + (no === 1 ? ' customer was' : ' customers were') + ' sent away, because rentals may not save until payments can. One service’s outage has become two.' : 'So far nobody has paid for that.') + ' This is a distributed transaction.';
      }
      CW.say(res, '<div class="nums"><div><b>' + ok + '</b><span>saved in both</span></div><div><b>' + gap + '</b><span>rented, not paid</span></div><div><b>' + no + '</b><span>turned away</span></div></div><p>' + msg + '</p>', gap ? 'bad' : 'good');
    }
    paint();
  };

  /* ---- teams against services ---- */
  CW.teamCost = function (teams, services) {
    // Hours a week. Teams that share a service must coordinate in pairs; every service needs upkeep and API care.
    var per = teams / services;
    var waiting = per > 1 ? services * per * (per - 1) / 2 * 3 : 0;
    return { wait: waiting, keep: services * 5 + (services - 1) * 1.5 };
  };
  ex.teams = function (host) {
    var T = 1, S = 12;
    var stage = CW.frame(host, { title: 'Meetings against machinery', tryIt: 'One team, twelve services: feel that weight on the right. Bring the beam near level, then grow to 12 teams and do it again.',
      reset: function () { T = 1; S = 12; a.set(1); b.set(12); paint(); }, notice: 'the best number of services follows the number of teams. That is why advice from a huge company can sink a small one.' });
    var box = h('div.pair-m'), res = CW.live(), lp = CW.plate('', { color: 'red' }), rp = CW.plate('', { color: 'blue', shape: 'fin' }), c = CW.teamCost(T, S);
    var m = new CW.Mobile(box, { slack: 56, build: function (w) {
      var pw = Math.min(190, w * 0.42), a = Math.min(320, w / 2 - pw / 2 - 6);
      return [{ x: w / 2, y: 0, node: { kind: 'beam', id: 'k', drop: 30, unit: 5, max: 15, bow: 0.0006, arms: [
        { x: -a, node: { kind: 'plate', id: 'l', el: lp, mass: 0.4 + c.wait / 22, drop: 16, w: pw } }, { x: a, node: { kind: 'plate', id: 'r', el: rp, mass: 0.4 + c.keep / 22, drop: 16, w: pw } }] } }];
    } });
    var a = CW.slider('Teams', { min: 1, max: 40, value: T }, function (v) { T = v; paint(); });
    var b = CW.slider('Services', { min: 1, max: 60, value: S }, function (v) { S = v; paint(); });
    stage.appendChild(box);
    stage.appendChild(h('div.controls', null, a, b));
    stage.appendChild(res);
    function paint() {
      c = CW.teamCost(T, S);
      lp.firstChild.innerHTML = 'Waiting for each other<br><b>' + fmt(c.wait) + ' h a week</b>';
      rp.firstChild.innerHTML = 'Keeping services running<br><b>' + fmt(c.keep) + ' h a week</b>';
      m.layout();
      var best = 1, sum = function (s) { var x = CW.teamCost(T, s); return x.wait + x.keep; };
      for (var s = 2; s <= 60; s++) { if (sum(s) < sum(best)) { best = s; } }
      var extra = sum(S) - sum(best);
      CW.say(res, '<p><strong>' + fmt(sum(S)) + ' hours a week in overhead.</strong> ' + (extra < sum(best) * 0.12 + 1 ? 'You will not do much better with ' + T + (T === 1 ? ' team.' : ' teams.') :
        S > best ? 'That is ' + fmt(extra) + ' more than you need. Every service brings deploys, logs, alerts and an API to look after.' : 'That is ' + fmt(extra) + ' more than you need. Teams sharing a codebase have to agree on every release.') + '</p>', extra < sum(best) * 0.12 + 1 ? 'good' : 'bad');
    }
    paint();
  };

  /* ---- remove a field, see who falls over and when ---- */
  ex.apiField = function (host) {
    var fields = ['id', 'dock', 'price', 'weather'], uses = [['Phone app', ['dock', 'price']], ['Billing service', ['id', 'price']], ['Dock kiosk from 2019', ['id', 'weather']]], gone = {}, added = false, check = false;
    var stage = CW.frame(host, { title: 'Just a tiny API change', tryIt: 'Your service returns four fields. Remove the one you think nobody needs, add one if you like, and ship it.', reset: function () { gone = {}; added = false; check = false; g.set('no', true); paint(); CW.say(res, '<p>Everyone is happy with version 1.</p>'); } });
    var row = h('div.fields', { role: 'group', 'aria-label': 'Fields in the response' }), who = h('div.dishes'), res = CW.live();
    var g = CW.seg('Before release', [['no', 'Our own tests only'], ['yes', 'Check callers against a shared API description']], 'no', function (v) { check = v === 'yes'; });
    stage.classList.add('is-api');
    stage.appendChild(row); stage.appendChild(g);
    stage.appendChild(h('div.row', null, CW.button('Ship it', ship, 'main')));
    stage.appendChild(who); stage.appendChild(res);
    function paint(broken, caught) {
      CW.clear(row);
      fields.forEach(function (f, i) { row.appendChild(h('button.chip', { type: 'button', 'aria-pressed': gone[f] ? 'false' : 'true', onclick: function () { gone[f] = !gone[f]; paint(); row.children[i].focus(); } }, (gone[f] ? 'Removed: ' : 'Returns: ') + f)); });
      row.appendChild(h('button.chip', { type: 'button', 'aria-pressed': added ? 'true' : 'false', onclick: function () { added = !added; paint(); row.lastChild.focus(); } }, added ? 'New: rating' : 'Add a field: rating'));
      CW.clear(who);
      uses.forEach(function (u) {
        var miss = broken ? u[1].filter(function (f) { return gone[f]; }) : [];
        who.appendChild(h('div.dish' + (miss.length ? '.no' : ''), null, h('b', null, u[0]), h('p', null, miss.length ? (caught ? 'Would break: it needs ' : 'Broken: expected ') + miss.join(' and ') : broken ? 'Still works' : 'Uses some of your fields. Which ones?')));
      });
    }
    function ship() {
      var hurt = uses.filter(function (u) { return u[1].some(function (f) { return gone[f]; }); });
      if (!hurt.length) { paint(true); CW.say(res, '<p><strong>Nobody noticed.</strong> ' + (added ? 'Adding a field is normally safe, because callers ignore what they do not know.' : 'Nothing was removed.') + '</p>', 'good'); return; }
      if (check) { paint(true, true); CW.say(res, '<p><strong>Stopped in the build.</strong> Every caller builds its client code from the same description of your API (OpenAPI and gRPC both work this way). Against the new version, the build of ' + hurt.map(function (u) { return u[0]; }).join(' and ') + ' fails. You found out in minutes, at your desk.</p>', 'good'); return; }
      paint(true);
      CW.say(res, '<p><strong>Your tests passed, and ' + (hurt.length === 1 ? 'a caller' : hurt.length + ' callers') + ' broke in production.</strong> Inside one codebase the compiler or an editor search would have warned you. Across services nobody did.</p>', 'bad');
    }
    paint(); CW.say(res, '<p>Everyone is happy with version 1.</p>');
  };

  /* ---- a day of function calls ---- */
  CW.simulateDay = function (o) {
    var r = CW.rng(5), times = [], i, bins = [];
    for (i = 0; i < 48; i++) { bins.push([0, 0]); }
    for (i = 0; i < o.n; i++) { var burst = o.bursty ? [9.2, 13.5, 20.1][Math.floor(r() * 3)] * 3600 + (r() + r() - 1) * 900 : r() * 86400; times.push(Math.max(0, Math.min(86399, burst))); }
    times.sort(function (a, b) { return a - b; });
    var warm = [], cold = 0, peak = 0;
    times.forEach(function (t) {
      var use = -1, busy = 0;
      for (var k = warm.length - 1; k >= 0; k--) {
        if (t - warm[k] > 600) { warm.splice(k, 1); if (use > k) { use--; } } else if (warm[k] <= t) { if (use < 0) { use = k; } } else { busy++; }
      }
      peak = Math.max(peak, busy + 1);
      var bin = bins[Math.floor(t / 1800)];
      bin[0]++;
      if (use < 0) { cold++; bin[1]++; warm.push(t + o.secs + 2); } else { warm[use] = t + o.secs; }
    });
    var servers = Math.max(1, Math.ceil(peak / 20));
    return { cold: cold, peak: peak, bins: bins, pay: o.n * o.secs * 0.00004, fixed: servers * 2, servers: servers };
  };
  ex.coldstart = function (host) {
    var ns = [20, 200, 2000, 20000], ds = [0.2, 2, 30, 7200], o = { n: 1, d: 0, bursty: true };
    var stage = CW.frame(host, { title: 'Pay by the second', tryIt: 'A function makes thumbnails of dock photos. Change how often it runs and how long each run takes. When is an ordinary always-on server the better deal?',
      reset: function () { o = { n: 1, d: 0, bursty: true }; a.set(1); b.set(0); c.set('yes', true); paint(); }, notice: 'rare calls cost almost nothing but often start cold. Constant heavy use is where the meter hurts.' });
    var bars = h('div.day', { role: 'img' }), res = CW.live();
    var a = CW.slider('Calls a day', { min: 0, max: 3, value: 1, fmt: function (v) { return fmt(ns[v]); } }, function (v) { o.n = v; paint(); });
    var b = CW.slider('Each call runs for', { min: 0, max: 3, value: 0, fmt: function (v) { return ['0.2 seconds', '2 seconds', '30 seconds', '2 hours'][v]; } }, function (v) { o.d = v; paint(); });
    var c = CW.seg('Calls arrive', [['yes', 'In three rushes'], ['no', 'Evenly']], 'yes', function (v) { o.bursty = v === 'yes'; paint(); });
    stage.appendChild(h('div.controls', null, a, b, c));
    stage.appendChild(bars); stage.appendChild(res);
    function paint() {
      CW.clear(bars);
      if (ds[o.d] > 1800) {
        bars.setAttribute('aria-label', 'No calls completed');
        bars.appendChild(h('p.day-stop', null, 'Stopped by the time limit'));
        CW.say(res, '<p><strong>Killed before it finished.</strong> Providers cap how long one call may run. For an ordinary function the cap is usually counted in minutes, and it changes now and then, so look up the current figure for yours. Cut the job into short steps, or use an ordinary server.</p>', 'bad');
        return;
      }
      var r = CW.simulateDay({ n: ns[o.n], secs: ds[o.d], bursty: o.bursty }), top = Math.max.apply(null, r.bins.map(function (x) { return x[0]; })) || 1;
      r.bins.forEach(function (x) { bars.appendChild(h('i', null, h('u', { style: 'height:' + (x[0] / top * 100) + '%' }, h('s', { style: 'height:' + (x[0] ? x[1] / x[0] * 100 : 0) + '%' })))); });
      bars.setAttribute('aria-label', 'Calls through the day in half hours; ' + r.cold + ' of ' + ns[o.n] + ' started cold');
      var pct = r.cold / ns[o.n] * 100, m = function (v) { return '€' + v.toFixed(v < 0.1 ? 4 : 2); };
      CW.say(res, '<div class="nums"><div><b>' + m(r.pay) + '</b><span>functions, today</span></div><div><b>' + m(r.fixed) + '</b><span>always-on, ' + r.servers + (r.servers === 1 ? ' server' : ' servers') + '</span></div><div><b>' + (pct < 1 ? pct.toFixed(1) : Math.round(pct)) + '%</b><span>calls that started cold (red)</span></div></div><p>' +
        (r.pay < r.fixed ? 'Functions are cheaper here.' : '<strong>The always-on server is cheaper here.</strong> With this much work it is hardly ever idle.') + (pct > 15 ? ' Many callers hit a cold start and wait a couple of extra seconds.' : '') + '</p>', r.pay < r.fixed ? 'good' : '');
    }
    paint();
  };
})();
