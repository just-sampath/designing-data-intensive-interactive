/* Five more machines: consumer groups, table contracts, stale views, estimated counts, and how often to save. */
(function () {
  'use strict';
  var K = window.KIT, S = window.SIM, h = K.h, s = K.s, many = K.many;
  function show(box, list) { K.clear(box); K.dials(list).forEach(function (d) { box.appendChild(d); }); }
  function redraw(el, f) { if ('ResizeObserver' in window) { var w = 0; new ResizeObserver(function () { if (el.isConnected && el.clientWidth && el.clientWidth !== w) { w = el.clientWidth; f(); } }).observe(el); } else requestAnimationFrame(f); }
  function svg(box, H, label) { var W = Math.max(250, box.clientWidth || 600), g = s('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, role: 'img', 'aria-label': label }); K.clear(box).appendChild(g); g.W = W; return g; }
  function sec(x) { return x < 1 ? Math.round(x * 1000) + ' ms' : K.fmt(x, 2) + ' s'; }

  /* 3b. consumer groups */
  K.rig('split', { name: 'The splitter', shell: 'butter',
    tryit: 'Four consumers read one topic. Put all four in the same group and send. Then give them different groups. Then mix the two, and unplug one.',
    notice: 'You never tell the broker to share or to copy. It follows from who is in which group: inside a group messages are shared, and every group gets its own copy.',
    build: function (c) {
      var G = [['email', 'Email'], ['search', 'Search'], ['stats', 'Stats']], label = { email: 'Email', search: 'Search', stats: 'Stats' }, mine = ['email', 'email', 'search', 'stats'], down = [], sent = 0, desk = h('div', { 'class': 'mixer' }), outs = [];
      function draw() {
        var r = S.split(mine, down, sent);
        outs.forEach(function (o, i) {
          K.clear(o); var off = down.indexOf(i) >= 0; o.parentNode.className = 'strip-ch strip-' + mine[i] + (off ? ' strip-off' : '');
          if (off) o.appendChild(h('span', { 'class': 'faint' }, 'unplugged')); else if (!r.got[i].length) o.appendChild(h('span', { 'class': 'faint' }, sent ? 'nothing' : 'waiting'));
          else r.got[i].forEach(function (m) { o.appendChild(h('span', { 'class': 'chip' }, String(m))); });
        });
        var stuck = Object.keys(r.waiting), word = { share: 'One group, so this is <b>load balancing</b>. Each message is handled once.', fan: 'Every consumer has a group to itself, so this is <b>fan-out</b>.', both: many(r.names.length, 'group') + ', so it is <b>both at once</b>. Each group gets every message, and inside a group one member handles it.' }[r.pattern];
        c.tell((sent ? many(sent, 'message') + ' sent, ' + many(r.deliveries, 'delivery', 'deliveries') + '. ' : '') + word + (stuck.length ? ' ' + stuck.map(function (g) { return label[g]; }).join(' and ') + ' has nobody left, so its messages wait.' : down.length && sent ? ' The unplugged consumer’s share went to its group.' : ''));
      }
      for (var i = 0; i < 4; i++) (function (i) {
        var out = h('div', { 'class': 'strip-out' }); outs.push(out);
        desk.appendChild(h('div', { 'class': 'strip-ch' }, h('b', {}, 'Consumer ' + (i + 1)), K.pick({ label: 'In group', value: mine[i], options: G, cls: 'pick-col', on: function (v) { mine[i] = v; draw(); } }).el, out,
          K.flip({ label: 'Unplug', value: false, on: function (v) { down = down.filter(function (x) { return x !== i; }); if (v) down.push(i); K.sound.play(v ? 'buzz' : 'thump', 0); draw(); } }).el));
      })(i);
      c.body.appendChild(desk); c.body.appendChild(h('div', { 'class': 'row' }, K.btn('Send 6 messages', function () { sent = 6; K.sound.play('pluck', 5); draw(); }, 'btn-main'), K.btn('Clear', function () { sent = 0; draw(); }))); draw();
    } });

  /* 7c. a private table that became public */
  K.rig('contract', { name: 'Change your own table', shell: 'pink',
    tryit: 'You own the orders table and three teams follow it through CDC. Make all three changes. Then press Reset, publish an outbox instead, and try again. Then switch on the contract check.',
    notice: 'The outbox absorbs a rename, because your own code fills it. It cannot conjure up a value you no longer store, and only the check catches that.',
    build: function (c) {
      var st = S.contract(), o = { outbox: false, check: false }, view = h('div', { 'class': 'scr wire' }), nums = h('div', { 'class': 'dials' }), btns = h('div', { 'class': 'row' });
      function cols(name, list, note) { return h('div', { 'class': 'wire-tab' }, h('span', { 'class': 'kv-name' }, name), h('div', { 'class': 'desk-chips' }, list.map(function (x) { return h('span', { 'class': 'chip' }, x); })), note ? h('span', { 'class': 'faint' }, note) : null); }
      function draw() {
        K.clear(view); view.appendChild(cols('Your orders table', st.cols)); view.appendChild(cols(o.outbox ? 'Published: the outbox' : 'Published: the same table', st.pub, o.outbox ? 'filled by your code, in the same transaction' : 'whatever the table has, others see'));
        view.appendChild(h('div', { 'class': 'wire-readers' }, S.READERS.map(function (r) { var bad = st.broken.indexOf(r.name) >= 0; return h('div', { 'class': 'worker' + (bad ? ' worker-bad' : '') }, h('b', {}, r.name), h('span', {}, 'reads ' + r.needs.join(', ')), h('span', { 'class': 'lamp ' + (bad ? 'lamp-dark' : 'lamp-ok') }, bad ? 'Down: a field is gone' : 'Running')); })));
        show(nums, [[st.shipped, 'changes released'], [st.blocked, 'stopped by the check'], [st.outages, 'teams you broke'], [o.outbox ? 2 : 1, 'rows written per change']]);
        K.clear(btns); [['add', 'Add coupon', st.cols.indexOf('coupon') >= 0], ['rename', 'Rename total to amount', st.cols.indexOf('total') < 0], ['drop', 'Drop email', st.cols.indexOf('email') < 0]].forEach(function (x) { var b = K.btn(x[1], function () { act(x[0]); }, 'btn-main'); b.disabled = x[2]; btns.appendChild(b); });
      }
      function act(op) {
        var r = S.contractOp(st, op, o); K.sound.play(r.hit.length ? 'buzz' : 'thump', 2); draw(); var who = r.hit.join(' and ');
        c.tell(r.blocked ? '<b>Stopped before release.</b> The check saw that ' + who + ' still ' + (r.hit.length > 1 ? 'read' : 'reads') + ' that field. No outage, but also no change until you have talked to them.' : r.hit.length ? '<b>' + who + ' just went down.</b> ' + (o.outbox ? 'Your code has no email to put in the outbox any more.' : 'Your tests were green. Nobody told you that they read your table.') : op === 'add' ? o.outbox ? 'Released. The new column stays private until you decide to publish it.' : 'Released, nothing broke. But the coupon is public now, and someone will start to rely on it.' : op === 'rename' && o.outbox ? 'Released. You changed one line in the code that fills the outbox. The others still see “total”.' : 'Released. Nobody was reading that field.');
      }
      function fresh() { st = S.contract(); draw(); c.tell(o.outbox ? 'The other teams read the outbox. Your own table is yours again.' : 'The other teams read a copy of your table, column for column.'); }
      c.body.appendChild(K.pick({ label: 'What do the other teams follow?', value: 'table', options: [['table', 'The orders table'], ['outbox', 'An outbox table']], on: function (v) { o.outbox = v === 'outbox'; fresh(); } }).el);
      c.body.appendChild(view); c.body.appendChild(nums); c.body.appendChild(btns); c.body.appendChild(h('div', { 'class': 'row' }, K.flip({ label: 'Contract check before every release', value: false, on: function (v) { o.check = v; fresh(); } }).el)); fresh();
    } });

  /* 8b. reading your own writes */
  K.rig('stale', { name: 'Where did my comment go?', shell: 'white',
    tryit: 'You post a comment and load the page again. The page is served from a view that runs behind. Try each way of dealing with it, then look from a friend’s phone, then take the view down.',
    notice: 'Waiting costs the reader time, showing it from the browser helps only the writer, and updating both together makes saving depend on the view being healthy.',
    build: function (c) {
      var o = { lag: 3, after: 1, how: 'view', who: 'same', down: false }, box = h('div', { 'class': 'scr' }), line = h('div'), page = h('div', { 'class': 'page' }), nums = h('div', { 'class': 'dials' });
      box.appendChild(line); box.appendChild(page);
      function draw() {
        var r = S.stale(o), T = 13.5, H = 118, g = svg(line, H, 'Timeline in seconds: comment saved, page loaded, view up to date'), x = function (t) { return 12 + Math.min(T, t) / T * (g.W - 24); }, ready = o.how === 'sync' ? r.write : o.lag, end = o.after + r.load;
        g.appendChild(s('path', { d: 'M12 58H' + (g.W - 12), 'class': 'axis' }));
        [0, 2, 4, 6, 8, 10, 12].forEach(function (t) { g.appendChild(s('path', { d: 'M' + x(t) + ' 54V62', 'class': 'axis' })); g.appendChild(s('text', { x: x(t), y: 78, 'class': 'st', 'text-anchor': 'middle' }, String(t))); });
        g.appendChild(s('text', { x: g.W - 10, y: 78, 'class': 'st', 'text-anchor': 'end' }, 's'));
        if (!o.down) { g.appendChild(s('rect', { x: x(0), y: 50, width: Math.max(2, x(ready) - x(0)), height: 16, rx: 3, 'class': 'gap' })); g.appendChild(s('text', { x: x(0), y: 104, 'class': 'st' }, 'view is behind for ' + sec(ready))); } else { g.appendChild(s('rect', { x: x(0), y: 50, width: g.W - 24, height: 16, rx: 3, 'class': 'gap' })); g.appendChild(s('text', { x: x(0), y: 104, 'class': 'st' }, 'view is down and falls further behind')); }
        g.appendChild(s('circle', { cx: x(0), cy: 58, r: 7, 'class': 'f-butter' })); g.appendChild(s('text', { x: x(0) - 6, y: 24, 'class': 'st' }, 'post'));
        g.appendChild(s('path', { d: 'M' + x(o.after) + ' 34V82', 'class': 'now-line' })); if (r.load > 0.1) g.appendChild(s('path', { d: 'M' + x(o.after) + ' 36H' + x(end), 'class': 'now-line' }));
        g.appendChild(s('text', { x: Math.max(x(o.after) - 6, x(0) + 34), y: 24, 'class': 'st' }, r.load > 0.1 ? 'load, then wait' : 'load the page'));
        K.clear(page); page.appendChild(h('span', { 'class': 'kv-name' }, o.who === 'same' ? 'What your browser shows' : 'What your friend sees')); page.appendChild(h('p', { 'class': 'cm' }, h('b', {}, 'Ada'), ' Love the bass on this.'));
        page.appendChild(r.failed ? h('p', { 'class': 'cm cm-bad' }, 'Your comment could not be saved.') : r.sees ? h('p', { 'class': 'cm cm-mine' }, h('b', {}, 'You'), ' Same here, on repeat.') : h('p', { 'class': 'cm cm-gone' }, 'your comment is not here'));
        show(nums, [[r.failed ? 'failed' : sec(r.write), 'to save the comment'], [sec(r.load), 'to load the page']]);
        c.tell(r.failed ? '<b>Nobody can post.</b> The view is down, and saving now needs both.' : o.how === 'view' ? r.sees ? 'By the time the page loads, the view has caught up. Most of the time users are this lucky.' : 'The comment is safe in the log. The view just has not read it yet. To you it looks lost, so you post it again.' : o.how === 'wait' ? r.sees ? 'The page asks for “at least the offset of my comment” and waits until the view is there. Right for everyone, ' + (r.load > 0.1 ? 'and slower.' : 'and here it cost nothing.') : 'After 3 seconds the page gives up and shows what it has. Waiting needs a limit, and a limit can be hit.' : o.how === 'own' ? o.who === 'same' ? 'Your browser adds the comment itself, because it knows what you just sent. No waiting at all.' : r.sees ? 'The view caught up in time, so your friend sees it too.' : 'Your friend’s phone knows nothing about your comment yet. For other people that is usually fine.' : 'Log and view change together, so everyone sees it at once. Saving took ' + sec(r.write) + ', and it needs a transaction across two systems.');
      }
      c.body.appendChild(box); c.body.appendChild(nums);
      c.body.appendChild(K.pick({ label: 'How should the page deal with it?', value: 'view', options: [['view', 'Just read the view'], ['wait', 'Wait for the view'], ['own', 'Add it in the browser'], ['sync', 'Update log and view together']], on: function (v) { o.how = v; draw(); } }).el);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'View runs behind by', values: [0.2, 1, 3, 6, 12], value: 3, show: function (v) { return v + ' s'; }, on: function (v) { o.lag = v; draw(); } }).el, K.knob({ label: 'You reload after', values: [0.5, 1, 2, 5, 10], value: 1, show: function (v) { return v + ' s'; }, on: function (v) { o.after = v; draw(); } }).el,
        h('div', { 'class': 'stack' }, K.pick({ label: 'Who is looking?', value: 'same', options: [['same', 'You'], ['other', 'A friend']], on: function (v) { o.who = v; draw(); } }).el, h('div', { 'class': 'row' }, K.flip({ label: 'The view is down', value: false, on: function (v) { o.down = v; draw(); } }).el)))); redraw(line, draw);
    } });

  /* 10c. estimating how many different visitors */
  K.rig('guests', { name: 'Counting heads', shell: 'white',
    tryit: 'How many different people visited? Turn up the visitors and compare the memory. Then turn the counters down until the estimate gets silly.',
    notice: 'The exact way remembers every visitor. HyperLogLog only remembers how rare the rarest pattern was in each counter, so its size does not grow at all.',
    build: function (c) {
      var o = { n: 1e5, b: 10, seed: 3 }, box = h('div', { 'class': 'scr' }), bars = h('div'), nums = h('div', { 'class': 'dials' });
      box.appendChild(h('p', { 'class': 'chart-name' }, 'Longest run of zeros seen by each counter')); box.appendChild(bars);
      function bytes(b) { return b >= 1e6 ? K.fmt(b / 1e6) + ' MB' : b >= 1e3 ? K.fmt(b / 1e3) + ' kB' : b + ' bytes'; }
      function draw() {
        var r = S.hll(o.n, o.b, o.seed * 7919), g = svg(bars, 84, r.reg.length + ' counters'), n = Math.min(r.reg.length, Math.floor(g.W / 5)), w = g.W / n;
        for (var i = 0; i < n; i++) g.appendChild(s('rect', { x: i * w, y: 80 - r.reg[i] * 3.4, width: Math.max(1.5, w - 1.5), height: Math.max(1, r.reg[i] * 3.4), 'class': i % 2 ? 'f-butter' : 'f-pink' }));
        var off = Math.abs(r.off * 100); show(nums, [[K.fmt(o.n, 0), 'really came'], [K.fmt(r.guess, 0), 'estimated'], [bytes(r.exact), 'to remember every ID'], [bytes(r.bytes), 'for the counters']]);
        c.tell('Off by ' + K.fmt(off) + '%, using ' + (r.exact > r.bytes ? K.fmt(r.exact / r.bytes, 0) + ' times less memory. ' : 'more memory than a plain list. For small numbers, just count. ') + 'With ' + K.fmt(r.reg.length, 0) + ' counters you should expect to be off by about ' + K.fmt(r.typical * 100) + '%.' + (n < r.reg.length ? ' The picture shows the first ' + n + '.' : ''));
      }
      c.body.appendChild(box); c.body.appendChild(nums);
      c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Different visitors', values: [100, 1e3, 1e4, 1e5, 1e6], value: 1e5, show: function (v) { return K.fmt(v, 0); }, on: function (v) { o.n = v; draw(); } }).el, K.knob({ label: 'Counters', values: [4, 6, 8, 10, 12, 14], value: 10, show: function (v) { return K.fmt(1 << v, 0); }, on: function (v) { o.b = v; draw(); } }).el, K.btn('Different people, same number', function () { o.seed++; K.sound.play('thump'); draw(); }))); redraw(bars, draw);
    } });

  /* 16b. how often to save */
  K.rig('beat', { name: 'Set the metronome', shell: 'butter',
    tryit: 'The job gets 50 events a second, saves on every beat and crashes after 37 seconds. Make the beat faster and slower. Then compare the three ways of working.',
    notice: 'A fast beat spends its time on saving. A slow one makes results wait, or has more to redo. About a second is where microbatches usually settle.',
    build: function (c) {
      var o = { every: 1, mode: 'micro' }, box = h('div', { 'class': 'scr' }), plot = h('div'), nums = h('div', { 'class': 'dials' });
      box.appendChild(h('p', { 'class': 'chart-name' }, 'How long each event waits for its result, over one minute')); box.appendChild(plot);
      function draw() {
        var r = S.beat(o), H = 150, g = svg(plot, H, 'Delay of each event over one minute, average ' + sec(r.avg)), max = Math.max(0.4, r.delay.reduce(function (a, d) { return Math.max(a, d[1]); }, 0)), x = function (t) { return 44 + t / 60 * (g.W - 50); }, y = function (v) { return H - 24 - v / max * (H - 40); };
        [0, max / 2, max].forEach(function (v) { g.appendChild(s('path', { d: 'M44 ' + y(v) + 'H' + g.W, 'class': 'axis' })); g.appendChild(s('text', { x: 38, y: y(v) + 4, 'class': 'st', 'text-anchor': 'end' }, v ? K.fmt(v, 1) + ' s' : '0')); });
        [0, 20, 40, 60].forEach(function (t) { g.appendChild(s('text', { x: x(t), y: H - 4, 'class': 'st', 'text-anchor': t === 60 ? 'end' : 'middle' }, t + (t === 60 ? ' s' : ''))); });
        var step = 2, d = r.delay.filter(function (p, i) { return i % step === 0; }).map(function (p, i) { return (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1); }).join('');
        g.appendChild(s('rect', { x: x(r.saved), y: 6, width: Math.max(2, x(r.crash) - x(r.saved)), height: H - 30, 'class': 'redo' })); g.appendChild(s('path', { d: d, 'class': 'line line-butter' })); g.appendChild(s('path', { d: 'M' + x(r.crash) + ' 6V' + (H - 24), 'class': 'now-line' }));
        show(nums, [[sec(r.avg), 'average wait for a result'], [r.busy > 100 ? 'over 100%' : r.busy + '%', 'of its time spent saving'], [K.fmt(r.redo, 0), 'events redone after the crash']]);
        var tail = ' The crash at 37 s throws away everything since second ' + K.fmt(r.saved, 1) + '.';
        c.tell(r.behind ? '<b>It can’t keep up.</b> Saving takes so much of its time that events pile up faster than it works through them. Slow the beat down.' : o.mode === 'micro' ? 'Every event waits for its batch to fill and then to run, ' + sec(r.avg) + ' on average.' + tail : o.mode === 'flow' ? 'Events are handled as they come. The beat only decides how much is redone, but a redone event sends its output again.' + tail : 'Results are held until the next save, so a crash can take them back. You wait about half a beat for that.' + tail);
      }
      c.body.appendChild(K.pick({ label: 'How does the job work?', value: 'micro', options: [['micro', 'Microbatches'], ['flow', 'Checkpoints'], ['hold', 'Checkpoints, output held back']], on: function (v) { o.mode = v; draw(); } }).el);
      c.body.appendChild(box); c.body.appendChild(nums); c.body.appendChild(h('div', { 'class': 'panel' }, K.knob({ label: 'Save every', values: [0.1, 0.2, 0.5, 1, 2, 5, 10, 30], value: 1, show: function (v) { return v + ' s'; }, on: function (v) { o.every = v; draw(); } }).el, h('p', { 'class': 'panel-note' }, 'Pink line: the crash. Shaded: work that has to be done again.'))); redraw(plot, draw);
    } });
})();
