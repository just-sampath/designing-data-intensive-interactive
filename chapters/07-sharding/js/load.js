/* Station 1: load tester, copies and splits, names. */
(function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el;

  App.add('s1', '#m-load', function (sel) {
    // One machine in this toy: made-up but believable limits, shown on screen.
    var ONE = { data: 4000, writes: 20000, reads: 50000 };
    var PRESET = { shop: [60, 300, 4000], news: [40, 50, 200000], scooters: [30000, 90000, 2000], chat: [60000, 160000, 900000] };
    var v = {}, first = PRESET.shop;
    var m = K.machine(sel, { name: 'Load tester', pin: true, reset: function () { set(PRESET.shop); picks.set('shop'); }, how: 'Try the four businesses, then drag the sliders. Which slider makes the machine <em>copy</em>, and which makes it <em>split</em>?',
      legend: 'In this toy one machine holds 4 TB and handles 20,000 writes and 50,000 reads a second. Your real numbers depend on hardware and queries, so measure.' });
    var floor = el('div', { class: 'floor' }), gauges = el('div', { class: 'ga' }); m.stage.append(gauges, floor);
    function gauge(name, x) { var over = x > 1; return '<div class="ga-r' + (over ? ' is-over' : '') + '"><span>' + name + '</span><div class="ga-b"><i style="transform:scaleX(' + Math.min(1, x / 2) + ')"></i></div><strong>' + (x < 0.01 ? 'under 1%' : x > 20 ? C.fmt(x) + ' machines' : C.pct(x)) + '</strong></div>'; }
    function log(lo, hi) { return { of: function (x) { return Math.log(x / lo) / Math.log(hi / lo) * 100; }, at: function (p) { var x = lo * Math.pow(hi / lo, p / 100), d = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / d) * d; } }; }
    var S = { data: log(1, 100000), writes: log(10, 1000000), reads: log(10, 1000000) };
    function sl(k, label, fmt) { return K.slider({ label: label, min: 0, max: 100, step: 0.5, value: S[k].of(first[0]), fmt: function (p) { return fmt(S[k].at(p)); }, on: function (p) { v[k] = S[k].at(p); picks.set(''); draw(); } }); }
    var per = function (x) { return C.fmt(x) + ' /s'; };
    var picks = K.seg({ label: 'Whose database?', cls: 'span', value: 'shop', options: [{ v: 'shop', t: 'Small shop' }, { v: 'news', t: 'News site' }, { v: 'scooters', t: 'Scooter rental' }, { v: 'chat', t: 'Chat app' }], on: function (k) { set(PRESET[k]); } });
    var ctl = { data: sl('data', 'Data stored', C.size), writes: sl('writes', 'Writes', per), reads: sl('reads', 'Reads', per) };
    m.add(picks, ctl.data, ctl.writes, ctl.reads);
    function set(a) { v = { data: a[0], writes: a[1], reads: a[2] }; Object.keys(ctl).forEach(function (k) { ctl[k].set(S[k].of(v[k])); }); draw(); }
    function draw() {
      var shards = Math.max(1, Math.ceil(v.data / ONE.data), Math.ceil(v.writes / ONE.writes)), copies = Math.max(1, Math.ceil(v.reads / (shards * ONE.reads)));
      var phone = innerWidth < 600, show = Math.min(shards, phone ? 4 : 10), tall = Math.min(copies, phone && shards > 1 ? 2 : 5);
      gauges.innerHTML = '<p>How much of one machine this needs</p>' + gauge('Data', v.data / ONE.data) + gauge('Writes', v.writes / ONE.writes) + gauge('Reads', v.reads / ONE.reads);
      floor.innerHTML = ''; floor.classList.toggle('is-big', shards * copies < 9); floor.classList.toggle('is-one', shards === 1); floor.classList.toggle('is-solo', shards * copies === 1);
      for (var s = 0; s < show; s++) {
        var col = el('div', { class: 'fl-col' });
        for (var c = 0; c < tall; c++) col.append(el('div', { class: 'fl-box' + (c ? ' is-copy' : ''), html: Art.jar({ fill: Math.min(1, v.data / shards / ONE.data), color: Art.KINDS[s % 6 === 5 ? 5 : s % 6].c, lidColor: c ? '#fff' : '#C90F45' }) }));
        col.append(el('span', { class: 'fl-t', text: 'Shard ' + s })); if (copies > tall) col.append(el('span', { class: 'fl-t', text: '+' + (copies - tall) + ' copies' }));
        floor.append(col);
      }
      if (shards > show) floor.append(el('p', { class: 'fl-more', text: 'and ' + (shards - show) + ' more shards' }));
      m.read('Shards', C.fmt(shards), shards > 1 ? 'bad' : 'good'); m.read('Copies of each', copies); m.read('Machines', C.fmt(shards * copies)); m.read('What forces it', shards > 1 ? (v.data / ONE.data > v.writes / ONE.writes ? 'Data size' : 'Write rate') : copies > 1 ? 'Reads' : 'Nothing yet');
      m.say(shards === 1 && copies === 1 ? '<strong>One machine is plenty.</strong> No sharding, no copies needed for speed. (Keep a copy anyway, in case the machine dies.)'
        : shards === 1 ? '<strong>Do not shard.</strong> Everything fits on one machine, reads are the only pressure, and ' + copies + ' copies can share them.'
          : '<strong>Time to split into ' + C.fmt(shards) + '.</strong> ' + (v.data > ONE.data ? 'The data no longer fits on one machine. ' : '') + (v.writes > ONE.writes ? 'One machine cannot take the writes, and copies would each have to repeat all of them. ' : '') + (copies > 1 ? 'Reads then ask for ' + copies + ' copies of each shard on top.' : ''));
    }
    set(first);
  });

  App.add('s1', '#m-copies', function (sel) {
    // Home of each shard: first its usual leader, then the machine with the second copy.
    var RACK = 'ABC', up, lead, home = [[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]];
    var m = K.machine(sel, { name: 'Copies and splits together', reset: reset, how: 'Six shards, two copies of each, three machines. A red lid marks the leader. Unplug a machine and watch where its red lids go. Then unplug a second one.' , wide: true });
    var floor = el('div', { class: 'cp-floor' }); m.stage.append(floor);
    var back = K.btn('Share the lead evenly again', function () { lead = home.map(function (h, s) { return up[h[0]] ? h[0] : lead[s]; }); draw('Leadership handed back. Each machine that is up leads its own two shards again.'); }, 'btn--plain');
    m.add(el('div', { class: 'span btns' }, [back]));
    function reset() { up = [1, 1, 1]; lead = home.map(function (h) { return h[0]; }); draw('Every machine leads two shards and follows two. A write goes to the leader of its shard, so all three machines take writes.'); }
    function flip(r) {
      up[r] = up[r] ? 0 : 1; var took = [], lost = [];
      home.forEach(function (h, s) {
        var alive = h.filter(function (x) { return up[x]; });
        if (!alive.length) { lead[s] = null; lost.push(s); }
        else if (lead[s] == null || !up[lead[s]]) { lead[s] = alive[0]; took.push('shard ' + s + ' to machine ' + RACK[alive[0]]); }
      });
      var dead = up.filter(function (x) { return !x; }).length;
      draw(up[r] ? 'Machine ' + RACK[r] + (took.length ? ' is back, with the only copies of some shards. New leaders: ' + took.join(', ') + '.' : ' is back, as a follower. It catches up first, and can lead again after that.')
        : (lost.length ? '<strong>Shard' + (lost.length > 1 ? 's ' : ' ') + lost.join(', ') + (lost.length > 1 ? ' are' : ' is') + ' out of reach:</strong> both machines with a copy are off. ' : '') + (took.length ? 'New leaders: ' + took.join(', ') + '.' : '') + (dead === 1 ? ' Its work went to both of the others, so neither is swamped, and no data is lost.' : ''));
    }
    function draw(msg) {
      floor.innerHTML = '';
      up.forEach(function (on, r) {
        var held = home.map(function (h, s) { return h.indexOf(r) >= 0 ? s : -1; }).filter(function (s) { return s >= 0; }), jars = el('div', { class: 'cp-jars' });
        held.forEach(function (s) { var L = lead[s] === r; jars.append(el('div', { class: 'cp-jar' + (L ? ' is-lead' : ''), html: Art.jar({ fill: 0.7, color: Art.KINDS[s].c, lidColor: L ? '#C90F45' : '#fff' }) + '<span>' + s + '</span><small>' + (L ? 'leader' : 'follower') + '</small>' })); });
        var b = K.btn(on ? 'Unplug' : 'Plug in', function () { flip(r); K.$$('.btn', floor)[r].focus({ preventScroll: true }); }, 'btn--plain'); b.setAttribute('aria-label', (on ? 'Unplug' : 'Plug in') + ' machine ' + RACK[r]);
        floor.append(el('div', { class: 'cp-rack' + (on ? '' : ' is-off') }, [el('p', { class: 'cp-n', text: 'Machine ' + RACK[r] + (on ? '' : ' (off)') }), jars, b]));
      });
      var per = up.map(function (on, r) { return lead.filter(function (l) { return l === r; }).length; });
      m.read('Shards available', lead.filter(function (l) { return l != null; }).length + ' of 6', lead.indexOf(null) < 0 ? 'good' : 'bad'); m.read('Most shards led by one', Math.max.apply(null, per)); m.say(msg);
    }
    reset();
  });

  App.add('s1', '#names', function (sel) {
    var N = { Kafka: 'partition', CockroachDB: 'range', HBase: 'region', TiDB: 'region', Bigtable: 'tablet', YugabyteDB: 'tablet', ScyllaDB: 'tablet', Cassandra: 'token range', Riak: 'vnode', Couchbase: 'vBucket' };
    var out = el('p', { class: 'name-out', role: 'status', text: 'Pick a product.' }), box = el('div', { class: 'btns' });
    Object.keys(N).forEach(function (k) { box.append(K.btn(k, function (e) { K.$$('.btn', box).forEach(function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); out.innerHTML = 'In ' + k + ', a shard is called a <strong>' + N[k] + '</strong>.'; }, 'btn--plain')); });
    K.$(sel).append(box, out);
  });
})();
