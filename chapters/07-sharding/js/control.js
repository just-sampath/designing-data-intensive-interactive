/* Station 10: the control room, then a split racing against new writes. */
App.add('s10', '#m-room', function (sel) {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, L = 'ABCDEFGHIJKLM', o, S, timer = 0, seen = 0, touched = '';
  function base() { return { scene: 'hiccup', auto: true, patience: 3, base: 78 }; }
  var m = K.machine(sel, { name: 'Control room', pin: true, reset: function () { o = base(); sc.set(o.scene); au.set('1'); pa.set(3); ld.set(78); fresh(); }, how: 'Press Run with the settings as they are. Then find two different ways to survive the same hiccup.', legend: 'Bars show how busy each rack is. Over 100% it answers slowly and some requests fail. One tick is about ten seconds.' });
  var bars = el('div', { class: 'cr-bars' }), spark = el('div', { class: 'cr-fail', 'aria-hidden': 'true' }), log = el('ol', { class: 'cr-log', 'aria-label': 'Event log' }), ask = el('div', { class: 'cr-ask', role: 'alert' });
  m.stage.append(el('div', { class: 'cr' }, [bars, el('div', { class: 'cr-low' }, [el('div', {}, [el('p', { class: 'cr-h', text: 'Failed requests' }), spark]), log])]), ask);
  var run = K.btn('Run', function () { if (!S.over && timer) stop(); else { if (S.over) fresh(); go(); } }, 'btn--go'), grow = K.btn('Add 3 racks now', function () { S.grow(); touched = S.t < 16 ? 'early' : 'late'; grow.disabled = true; draw(); if (!timer) m.say('Copying starts when you press Run.'); });
  var sc = K.seg({ label: 'What happens', value: 'hiccup', options: [{ v: 'hiccup', t: 'Rack C gets slow for a minute' }, { v: 'sale', t: 'Exam results go online, you knew' }], on: function (v) { o.scene = v; o.base = v === 'sale' ? 62 : 78; ld.set(o.base); fresh(); } });
  var au = K.seg({ label: 'Who moves shards', value: '1', options: [{ v: '1', t: 'The cluster itself' }, { v: '0', t: 'It asks a human' }], on: function (v) { o.auto = v === '1'; fresh(); } });
  var pa = K.slider({ label: 'Declare a rack dead after', min: 2, max: 10, value: 3, fmt: function (v) { return v * 10 + ' s'; }, on: function (v) { o.patience = v; fresh(); } });
  var ld = K.slider({ label: 'Everyday load', min: 40, max: 90, step: 2, value: 78, fmt: function (v) { return v + '%'; }, on: function (v) { o.base = v; fresh(); } });
  m.add(el('div', { class: 'span btns' }, [run, grow]), sc, au, pa, ld);
  o = base();
  function fresh() { stop(); S = C.Cluster({ scene: o.scene, auto: o.auto, patience: o.patience, base: o.base }); seen = 0; touched = ''; log.innerHTML = '<li>The log fills in while it runs.</li>'; ask.innerHTML = ''; grow.hidden = o.scene !== 'sale' || o.auto; grow.disabled = false; pa.hidden = o.scene === 'sale'; draw(); m.say(o.scene === 'sale' ? (o.auto ? 'Everybody logs in three minutes from now. The cluster will add racks when it notices.' : 'Everybody logs in three minutes from now. You can add racks whenever you like, before or during.') : 'Eight healthy racks. In 40 seconds rack C will get busy with something else.'); }
  function go() { run.textContent = 'Pause'; timer = setInterval(step, 420); }
  function stop() { clearInterval(timer); timer = 0; run.textContent = 'Run'; }
  function step() {
    if (document.hidden || m.root.closest('[hidden]')) return;
    S.tick();
    if (S.alert && !ask.firstChild) {
      stop(); var r = S.alert; ask.append(el('p', { text: 'Rack ' + L[r.id] + ' has been slow for ' + r.slow * 10 + ' seconds. Copy its shards to the others?' }), el('div', { class: 'btns' }, [K.btn('Wait and see', function () { S.ignored[r.id] = 1; S.alert = null; answer('wait'); }, 'btn--go'), K.btn('Take it out', function () { S.retire(r); answer('out'); })])); K.$('.btn', ask).focus({ preventScroll: true });
    }
    draw(); if (S.over) { stop(); run.textContent = 'Run again'; end(); }
  }
  function answer(t) { touched = t; ask.innerHTML = ''; draw(); go(); run.focus({ preventScroll: true }); }
  function draw() {
    if (bars.children.length !== S.racks.length) { bars.innerHTML = ''; S.racks.forEach(function (r) { bars.append(el('div', { class: 'cr-r' }, [el('span', { class: 'cr-v' }), el('div', { class: 'cr-tube' }, [el('i')]), el('span', { class: 'cr-n', text: L[r.id] })])); }); }
    S.racks.forEach(function (r, i) { var b = bars.children[i], hot = r.load > 100; b.className = 'cr-r' + (r.out ? ' is-out' : hot ? ' is-hot' : ''); K.$('.cr-v', b).textContent = r.out ? 'out' : Math.round(r.load) + '%'; K.$('i', b).style.transform = 'scaleY(' + Math.min(1, r.load / 130) + ')'; });
    spark.innerHTML = ''; for (var i = 0; i < 40; i++) { var f = S.failed[i], b = el('i'); b.style.transform = 'scaleY(' + (f == null ? 0.02 : Math.max(0.05, Math.min(1, f * 2.5))) + ')'; if (f > 0.001) b.className = 'is-bad'; spark.append(b); }
    for (; seen < S.log.length; seen++) { if (!seen) log.innerHTML = ''; log.prepend(el('li', { text: S.log[seen][0] * 10 + ' s: ' + S.log[seen][1] })); }
    var up = S.alive().length; m.read('Racks serving', up + ' of ' + S.racks.length, up < S.racks.length ? 'bad' : 'good'); m.read('Clock', S.t * 10 + ' s'); var mx = S.failed.length ? Math.max.apply(null, S.failed) : 0; m.read('Worst moment', C.pct(mx) + ' failed', mx > 0.02 ? 'bad' : 'good');
  }
  function end() {
    var up = S.alive().length, bad = S.failed.filter(function (f) { return f > 0.001; }).length * 10;
    m.say(o.scene === 'sale' ? (S.added ? (bad ? '<strong>Slow for ' + bad + ' seconds.</strong> Copying began when the racks were already full, so it made the rush worse before it got better.' : '<strong>Not one slow second.</strong> ' + (o.auto ? 'There was enough room to do it late.' : 'You did the heavy work while it was quiet.')) : 'Nobody added racks. ' + (bad ? 'The rush was too much for eight.' : 'With this much room it did not matter.'))
      : up === 0 ? '<strong>Total outage, from one slow rack.</strong> Taking C out pushed its work and the copying onto the others. They got slow, so they were declared dead as well. Try more patience, more spare room, or a human.'
        : up < 8 ? (touched === 'out' ? 'You took C out. The others had a rough ' + bad + ' seconds while copying, and all of it because of a hiccup that would have ended by itself.' : 'The cluster took C out, and the other racks had room for its work. Spare capacity is what makes automation safe. C itself was never broken, though.')
          : '<strong>All eight still running.</strong> ' + (touched === 'wait' ? 'You waited, and the hiccup passed. One slow minute on one rack.' : 'C was slow for a minute and recovered before anybody gave up on it. The other side of patience: a rack that is really dead would also go unnoticed for longer.'));
  }
  fresh();
});

App.add('s10', '#m-catch', function (sel) {
  'use strict';
  var K = Kit, C = JarCore, DISK = 200, gb = 50, writes = 40, g, W = 0, H = 0, FONT = '"M PLUS Rounded 1c",sans-serif';
  var m = K.machine(sel, { name: 'Can the split catch up?', pin: true, reset: function () { gb = 50; writes = 40; size.set(50); w.set(40); draw(); }, how: 'Drag the customer writes upwards and watch the line. At what point does the split never finish? Does a smaller shard change that?',
    legend: 'A simple model. The disk writes 200 MB a second in all. Customers go first, the copy gets the rest, and everything customers write during the split must be copied too.' });
  var cv = K.canvas('stage-c', 'Data still to be copied, over one hour'); m.stage.append(cv);
  var w = K.slider({ label: 'Customer writes', min: 0, max: 180, step: 5, value: 40, fmt: function (v) { return v + ' MB/s'; }, on: function (v) { writes = v; draw(); } });
  var size = K.seg({ label: 'Size of the shard', value: 50, options: [{ v: 10, t: '10 GB' }, { v: 50, t: '50 GB' }, { v: 200, t: '200 GB' }], on: function (v) { gb = v; draw(); } });
  m.add(w, size);
  function time(min) { return min < 1 ? 'under a minute' : min < 90 ? Math.round(min) + (Math.round(min) === 1 ? ' minute' : ' minutes') : min < 2880 ? Math.round(min / 60) + ' hours' : Math.round(min / 1440) + ' days'; }
  function draw() {
    var r = C.catchUp(gb, writes, DISK), never = r.minutes === Infinity;
    m.read('Speed left for copying', r.copy + ' MB/s'); m.read('New data to copy as well', writes + ' MB/s'); m.read('The split takes', never ? 'for ever' : time(r.minutes), never || r.minutes > 60 ? 'bad' : 'good');
    m.say(never ? '<strong>It never finishes.</strong> ' + (r.net === 0 ? 'New data arrives exactly as fast as the copy can take it.' : 'Every second, ' + -r.net + ' MB more is waiting than the second before.') + ' Slow the customers down, or split earlier next time.'
      : r.minutes > 60 ? 'It will finish, some day. Only ' + r.net + ' MB a second of real progress is left. One busy evening more and it would never be done.' : 'It gains ' + r.net + ' MB a second and is done in ' + time(r.minutes) + '. Now give it more writes.');
    if (!W) return;
    g.clearRect(0, 0, W, H);
    var x0 = 74, x1 = W - 18, y0 = H - 42, y1 = 34, top = gb * 2, X = function (t) { return x0 + t / 60 * (x1 - x0); }, Y = function (v) { return y0 - v / top * (y0 - y1); };
    g.font = '700 13px ' + FONT; g.textBaseline = 'alphabetic';
    [0, 0.5, 1].forEach(function (f) { g.fillStyle = 'rgba(53,16,74,.16)'; g.fillRect(x0, Y(top * f), x1 - x0, 2); g.fillStyle = Art.INK; g.textAlign = 'right'; g.fillText(C.fmt(top * f) + ' GB', x0 - 16, Y(top * f) + 4); });
    g.textAlign = 'center'; [0, 20, 40, 60].forEach(function (t) { g.fillText(t + (t === 60 ? ' min' : ''), Math.min(X(t), W - 24), y0 + 20); });
    g.textAlign = 'left'; g.font = '800 14px ' + FONT; g.fillText('Still to copy', x0, 22);
    g.save(); g.beginPath(); g.rect(x0, y1 - 8, x1 - x0 + 4, y0 - y1 + 10); g.clip();
    g.beginPath(); g.moveTo(X(0), y0); for (var t = 0; t <= 60; t++) g.lineTo(X(t), Y(r.left(t))); g.lineTo(X(60), y0); g.closePath(); g.fillStyle = never ? 'rgba(201,15,69,.22)' : 'rgba(95,168,0,.28)'; g.fill();
    g.beginPath(); for (t = 0; t <= 60; t++) g[t ? 'lineTo' : 'moveTo'](X(t), Y(r.left(t))); g.strokeStyle = never ? '#C90F45' : '#0B6B3C'; g.lineWidth = 6; g.lineJoin = 'round'; if (never) g.setLineDash([14, 8]); g.stroke(); g.setLineDash([]); g.restore();
    Art.sweet(g, never ? 0 : 2, X(0), Y(gb), 12);
    if (r.minutes <= 60) { Art.sweet(g, 1, X(r.minutes), y0, 13); g.fillStyle = '#0B6B3C'; var right = X(r.minutes) > W * 0.6; g.textAlign = right ? 'right' : 'left'; g.fillText('done', X(r.minutes) + (right ? -18 : 18), y0 - 14); }
  }
  g = cv.getContext('2d'); Art.fit(cv, function (a, b) { W = a; H = b; draw(); }); draw();
});
