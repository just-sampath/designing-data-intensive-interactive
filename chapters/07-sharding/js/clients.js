/* Station 14: design for three clients. Load figures come from sampled traffic, not from a script. */
App.add('s14', '#m-boss', function (sel) {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, MACHINES = 16, WMAX = 8000;
  var solved = K.get('orders', {});
  function zipf(n, rnd, s) { var t = 0, i, w = []; for (i = 1; i <= n; i++) { t += 1 / Math.pow(i, s); w.push(t); } return function () { var x = rnd() * t; for (var k = 0; k < n; k++) if (w[k] >= x) return k; return n - 1; }; }
  var CASES = [
    { id: 'parcel', n: 'Beeline Parcels', gb: 40000, writes: 60000, grow: 5,
      brief: 'Couriers scan parcels: 60,000 scans a second, 40 TB today and five times that in three years. The app\'s main screen lists all scans of <strong>one parcel in time order</strong>. Customers also look up parcels <strong>by phone number</strong> 4,000 times a second. A phone number is saved once for each parcel.',
      facts: ['60,000 writes a second', '40 TB, growing 5x', '4,000 phone searches a second'],
      keys: { a: ['Hash of parcel ID, then scan time', 1, 'One parcel\'s scans sit together in time order: one jar for each screen.'], b: ['Scan time, in ranges', 16, 'A parcel\'s scans are spread over weeks of time ranges.'], c: ['Hash of depot ID, then scan time', 16, 'A parcel passes through several depots, so you must ask everywhere.'] },
      sample: function (rnd) { var z = zipf(40, rnd, 1.1); return function () { return { a: 'p' + Math.floor(rnd() * 1e6), b: null, c: 'd' + z() }; }; },
      hot: ['none'], hotWhy: 'No single parcel is popular, so salt would only make reads dearer.', index: { global: ['good', 'Phone searches start at one index shard. The number is written once, so upkeep is light.'], local: ['bad', 'Each of 4,000 phone searches a second would ask all 16 machines: 64,000 requests a second.'], none: ['bad', 'Phone lookups would have to scan 40 TB.'] } },
    { id: 'chat', n: 'Loudhailer Chat', gb: 12000, writes: 30000, grow: 6,
      brief: 'Team chat with 30,000 messages a second. Opening a room shows its <strong>last 20 messages</strong>. One company-wide room gets 40% of all messages whenever the boss speaks. People also search for words, but <strong>only inside the room they are in</strong>.',
      facts: ['30,000 writes a second', '12 TB, growing 6x', 'One room has 40% of messages'],
      keys: { a: ['Hash of room ID, then time', 1, 'A room\'s newest messages are one short read.'], b: ['Hash of message ID', 16, 'The load is perfectly even, but opening any room asks every machine.'], c: ['Time, in ranges', 1, 'The latest messages are all in the last range, and so is every single write.'] },
      sample: function (rnd) { return function () { return { a: rnd() < 0.4 ? 'big' : 'r' + Math.floor(rnd() * 20000), b: 'm' + rnd(), c: null }; }; },
      hot: ['few'], hotWhy: '', index: { local: ['good', 'You always know the room, so you know the shard. A local index is asked in one place, and stays cheap for 30,000 writes a second.'], global: ['meh', 'It works, but each message holds many words, so each write touches many index shards. You know the room, so you do not need it.'], none: ['bad', 'Searching a big room would read every message in it.'] } },
    { id: 'books', n: 'Tidy Ledger', gb: 300, writes: 500, grow: 2,
      brief: 'Accounting for 900 small firms: 300 GB, 500 writes and 6,000 reads a second, doubling in three years. Invoices, payments and stock are joined all over the place and must <strong>change together in transactions</strong>. The founder read that serious companies shard.',
      facts: ['500 writes a second', '300 GB, growing 2x', 'Lots of joins and transactions'],
      keys: { a: ['Hash of firm ID', 1, 'All of one firm\'s records share a jar, so most joins still work.'], b: ['Hash of invoice ID', 16, 'Payments and stock end up on other machines than their invoice.'], c: ['Invoice date, in ranges', 16, 'A firm\'s history is spread over every range.'] },
      sample: function (rnd) { return function () { return { a: 'f' + Math.floor(rnd() * 900), b: 'i' + rnd(), c: null }; }; },
      hot: ['none'], hotWhy: 'No firm is that busy.', index: { local: ['good', 'Fine: on one machine, or when you know the firm.'], global: ['meh', 'More moving parts than this needs.'], none: ['meh', 'Accountants search by all sorts of fields. Keep ordinary indexes.'] } }];
  var cur = 0, set, m = K.machine(sel, { name: 'Order desk', reset: function () { fresh(); }, how: 'Read the brief, choose the settings, run the traffic. Fix what is red and run again.', wide: true, legend: 'In this toy the plant has 16 machines, each good for 8,000 writes a second. One machine without sharding is a stronger one: 20,000 writes a second and 4 TB.' });
  var tabs = K.seg({ label: 'Client', cls: 'span', value: 0, options: CASES.map(function (c, i) { return { v: i, t: c.n }; }), on: function (v) { cur = +v; fresh(); } });
  var brief = el('div', { class: 'bo-brief' }), bars = el('div', { class: 'bo-bars' }), list = el('ul', { class: 'bo-list' }), form = el('div', { class: 'bo-form' }), out = el('div', { class: 'bo-out' }, [bars, list]);
  m.root.insertBefore(tabs, m.root.children[1]); m.stage.append(el('div', { class: 'bo' }, [el('div', {}, [brief, form]), out]));
  function pickKey(id, label, opts) { return K.seg({ label: label, value: set[id], options: opts, on: function (v) { set[id] = v; if (id === 'split') { draw(); K.$('input:checked', form).focus({ preventScroll: true }); } } }); }
  function fresh() { set = { split: 'yes', key: 'b', grow: 'fixed', hot: 'none', index: 'none' }; draw(); bars.innerHTML = list.innerHTML = ''; list.append(el('li', { class: 'bo-wait', text: 'The report appears here once you run the traffic.' })); m.read('Orders shipped', Object.keys(solved).length + ' of 3'); m.read('Problems', '--'); m.say(''); }
  function draw() {
    var c = CASES[cur]; brief.innerHTML = '<p>' + c.brief + '</p><p class="bo-facts">' + c.facts.map(function (f) { return '<span>' + f + '</span>'; }).join(' ') + '</p>'; form.innerHTML = '';
    form.append(pickKey('split', 'Shard it?', [{ v: 'yes', t: 'Yes, 16 machines' }, { v: 'no', t: 'No, one machine and replicas' }]));
    if (set.split === 'yes') form.append(pickKey('key', 'Partition key', ['a', 'b', 'c'].sort(function (x, y) { return C.hash(x + c.id) - C.hash(y + c.id); }).map(function (k) { return { v: k, t: c.keys[k][0] }; })), pickKey('grow', 'Number of shards', [{ v: 'fixed', t: '16, fixed' }, { v: 'split', t: 'Split as they fill' }]), pickKey('hot', 'Hot keys', [{ v: 'none', t: 'No special plan' }, { v: 'few', t: 'Salt the hot few' }, { v: 'all', t: 'Salt every key' }]), pickKey('index', 'Search by other fields', [{ v: 'none', t: 'No index' }, { v: 'local', t: 'Local index' }, { v: 'global', t: 'Global index' }]));
    form.append(K.btn('Run the traffic', run, 'btn--go'));
  }
  function traffic(c) {
    // 12,000 sampled writes. Sampled keys that are hot get ten salted pieces when asked to.
    var rnd = C.rng(41), next = c.sample(rnd), load = Array(MACHINES).fill(0), i, s, n = 12000, all = [], seen = {};
    for (i = 0; i < n; i++) { s = next()[set.key]; all.push(s); if (s) seen[s] = (seen[s] || 0) + 1; }
    all.forEach(function (k) { if (k == null) { load[MACHINES - 1]++; return; } var salt = set.hot === 'all' || (set.hot === 'few' && seen[k] / n > 0.05); load[C.hash(k + (salt ? '#' + Math.floor(rnd() * 10) : '')) % MACHINES]++; });
    return load.map(function (x) { return x / n * c.writes; });
  }
  function run() {
    var c = CASES[cur], r = [], small = c.gb * c.grow <= 4000 && c.writes * c.grow <= 20000, add = function (mood, t) { r.push([mood, t]); }; bars.innerHTML = '';
    if (set.split === 'no') {
      if (small) { add('good', 'It fits today and in three years: ' + C.size(c.gb * c.grow) + ' and ' + C.fmt(c.writes * c.grow) + ' writes a second on a machine good for 20,000.'); add('good', 'Joins and transactions stay ordinary, quick and local.'); add('good', 'Replicas share the reads and take over if the machine dies.'); }
      else { if (c.writes > 20000) add('bad', C.fmt(c.writes) + ' writes a second on a machine good for 20,000. Replicas repeat every write, so they do not help.'); if (c.gb > 4000) add('bad', C.size(c.gb) + ' of data and one machine with room for 4 TB.'); }
    } else {
      var load = traffic(c), top = Math.max.apply(null, load); load.forEach(function (x, i) { var b = el('i'); b.style.transform = 'scaleY(' + Math.max(0.02, Math.min(1, x / WMAX / 1.4)) + ')'; if (x > WMAX) b.className = 'is-bad'; bars.append(b); });
      bars.setAttribute('role', 'img'); bars.setAttribute('aria-label', 'Writes on each of 16 machines. The busiest gets ' + C.fmt(top) + ' a second, the limit is 8,000.');
      if (small) add('bad', 'All this runs on one machine. You bought distributed transactions, 16 servers and awkward joins for ' + C.size(c.gb) + '.');
      add(top > WMAX ? 'bad' : 'good', 'Busiest machine: ' + C.fmt(top) + ' writes a second of 8,000. ' + (top <= WMAX ? 'The load is spread.' : c.keys[set.key][0].indexOf('ranges') > 0 ? 'New records always land in the last range.' : set.key === 'a' ? 'One key is too popular for one shard.' : 'A few values of this key cover most of the traffic.'));
      var fan = c.keys[set.key][1]; add(fan > 1 ? 'bad' : 'good', 'Main question asks ' + (fan > 1 ? 'all 16 machines. ' : '1 machine. ') + c.keys[set.key][2]);
      if (set.hot === 'all') add('bad', 'Every key is salted, so every read gathers 10 pieces, even for keys nobody visits.');
      else if (set.hot === 'few' && c.hot[0] === 'none') add('meh', c.hotWhy + ' Nothing got hot enough to salt here, so you only added bookkeeping.');
      else if (set.hot === 'few' && set.key === 'a') add('good', 'Only the crowded room is salted. Reading it gathers 10 pieces, and every other room stays at one.');
      var each = c.gb * c.grow / 16; if (set.grow === 'fixed') add(each > 50 ? 'bad' : 'good', 'In three years a fixed 16 shards hold ' + C.size(each) + ' each. ' + (each > 50 ? 'Slow to move, slow to recover, and 16 machines is the ceiling.' : 'That is manageable.')); else add('good', 'Shards split at 10 GB, about ' + C.fmt(c.gb * c.grow / 7.5) + ' of them in three years, on as many machines as you need.');
      var ix = c.index[set.index], salted = c.id === 'chat' && set.index === 'local' && set.hot === 'few'; add(ix[0], ix[1] + (salted ? ' In the salted room, one place becomes ten.' : ''));
    }
    list.innerHTML = ''; r.forEach(function (x) { list.append(el('li', { class: 'is-' + x[0] }, [el('strong', { text: { good: 'Fine', bad: 'Problem', meh: 'Wasteful' }[x[0]] }), ' ' + x[1]])); });
    var bad = r.filter(function (x) { return x[0] === 'bad'; }).length, meh = r.filter(function (x) { return x[0] === 'meh'; }).length;
    if (!bad) { solved[c.id] = 1; K.set('orders', solved); }
    var done = Object.keys(solved).length; m.read('Problems', bad, bad ? 'bad' : 'good'); m.read('Orders shipped', done + ' of 3', done === 3 ? 'good' : '');
    m.say(bad ? bad + (bad === 1 ? ' problem' : ' problems') + ' to fix. Change a setting and run it again.' : '<strong>Shipped' + (meh ? ', with some waste' : '') + '.</strong> ' + (done === 3 ? 'All three clients are happy. Seal the jar.' : c.id === 'books' ? 'Telling a client not to shard is a design decision too.' : 'Next client, please.'));
    if (innerWidth < 900) out.scrollIntoView({ behavior: Art.still() ? 'auto' : 'smooth', block: 'center' });
  }
  fresh();
});
