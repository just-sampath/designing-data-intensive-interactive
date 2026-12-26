/* Jarworks core: hashing and shard placement. No DOM in here. */
(function (root) {
  'use strict';
  var C = {};

  /* ---------- numbers ---------- */
  // Small seeded random source so every run can be repeated.
  C.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // 32-bit string hash: FNV-1a followed by a strong bit mix, so near-identical keys land far apart.
  C.hash = function (text, seed) {
    var h = (2166136261 ^ (seed || 0)) >>> 0;
    text = String(text);
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  };
  C.SPACE = 4294967296;

  /* ---------- placement: hash -> node ---------- */
  C.modN = function (h, n) { return h % n; };

  // Highest random weight: every node scores the key, best score keeps it.
  C.rendezvous = function (key, nodeIds) {
    var best = -1, who = nodeIds[0];
    for (var i = 0; i < nodeIds.length; i++) {
      var w = C.hash(key + '@' + nodeIds[i], 97);
      if (w > best) { best = w; who = nodeIds[i]; }
    }
    return who;
  };

  // Jump hash (Lamping and Veach, 2014). Uses a 64-bit generator, so BigInt keeps it exact.
  var MASK = (1n << 64n) - 1n;
  C.jump = function (h, buckets) {
    var key = (BigInt(h) * 0x9E3779B97F4A7C15n) & MASK, b = -1, j = 0;
    while (j < buckets) {
      b = j;
      key = (key * 2862933555777941757n + 1n) & MASK;
      j = Math.floor((b + 1) * (2147483648 / (Number(key >> 33n) + 1)));
    }
    return b;
  };

  // A loop of hash values. Each node owns several slices with random edges.
  // Token t owns everything from the previous token (exclusive) up to t.
  C.ring = function (nodeIds, perNode, seed) {
    var toks = [];
    nodeIds.forEach(function (id) {
      for (var k = 0; k < perNode; k++) toks.push({ at: C.hash('slice-' + id + '-' + k, seed || 1), node: id });
    });
    toks.sort(function (a, b) { return a.at - b.at; });
    return toks;
  };
  C.ringFind = function (toks, h) {
    var lo = 0, hi = toks.length;
    while (lo < hi) { var m = (lo + hi) >> 1; if (toks[m].at < h) lo = m + 1; else hi = m; }
    return toks[lo === toks.length ? 0 : lo].node;
  };
  C.ringShares = function (toks) {
    var out = {};
    toks.forEach(function (t, i) {
      var prev = i ? toks[i - 1].at : toks[toks.length - 1].at - C.SPACE;
      out[t.node] = (out[t.node] || 0) + (t.at - prev) / C.SPACE;
    });
    return out;
  };

  /* ---------- fixed shard count: shard -> node table ---------- */
  // Deal shards out in proportion to weights, moving as few as possible from the current table.
  C.assign = function (current, shardCount, nodes) {
    var total = nodes.reduce(function (s, n) { return s + n.weight; }, 0);
    var want = nodes.map(function (n) { return { id: n.id, exact: shardCount * n.weight / total }; });
    want.forEach(function (w) { w.n = Math.floor(w.exact); });
    var left = shardCount - want.reduce(function (s, w) { return s + w.n; }, 0);
    var have = {};
    for (var s = 0; s < shardCount; s++) if (current && current[s] != null) have[current[s]] = (have[current[s]] || 0) + 1;
    // Spare shards go to the largest remainder; ties go to nodes that already hold more, which saves a move.
    want.slice().sort(function (a, b) {
      return (b.exact - b.n) - (a.exact - a.n) || (have[b.id] || 0) - (have[a.id] || 0);
    }).slice(0, left).forEach(function (w) { w.n++; });
    var quota = {}; want.forEach(function (w) { quota[w.id] = w.n; });
    var table = [], homeless = [], used = {};
    for (s = 0; s < shardCount; s++) {
      var o = current ? current[s] : null;
      if (o != null && quota[o] != null && (used[o] || 0) < quota[o]) { table[s] = o; used[o] = (used[o] || 0) + 1; }
      else { table[s] = null; homeless.push(s); }
    }
    homeless.forEach(function (sh) {
      var pick = null;
      nodes.forEach(function (n) {
        var gap = quota[n.id] - (used[n.id] || 0);
        if (gap > 0 && (!pick || gap > pick.gap)) pick = { id: n.id, gap: gap };
      });
      table[sh] = pick.id; used[pick.id] = (used[pick.id] || 0) + 1;
    });
    return table;
  };
  C.movedCount = function (a, b) {
    var m = 0;
    for (var i = 0; i < b.length; i++) if (a[i] !== b[i]) m++;
    return m;
  };

  /* ---------- key ranges ---------- */
  // cuts is sorted; a cut at c means "keys >= c belong to the next shard".
  C.rangeFind = function (cuts, key) {
    var i = 0;
    while (i < cuts.length && key >= cuts[i]) i++;
    return i;
  };
  C.evenCuts = function (sortedKeys, shards) {
    var cuts = [];
    for (var i = 1; i < shards; i++) {
      var c = sortedKeys[Math.round(i * sortedKeys.length / shards)];
      if (c !== undefined && cuts[cuts.length - 1] !== c) cuts.push(c);
    }
    return cuts;
  };

  /* ---------- control room: racks under load, one tick is about ten seconds ---------- */
  // o: {scene:'hiccup'|'sale', auto:bool, patience:ticks, base:load%}
  C.Cluster = function (o) {
    var S = { t: 0, racks: [], copy: 0, incoming: 0, failed: [], log: [], alert: null, ignored: {}, over: false, added: false, o: o };
    for (var i = 0; i < 8; i++) S.racks.push({ id: i, load: o.base, slow: 0, out: false });
    function traffic() { return o.scene === 'sale' ? 1 + 0.75 * Math.max(0, Math.min(1, (S.t - 18) / 4)) : 1; }
    S.alive = function () { return S.racks.filter(function (r) { return !r.out; }); };
    S.retire = function (r) { r.out = true; r.load = 0; S.copy = 6; S.alert = null; S.log.push([S.t, 'Rack ' + 'ABCDEFGHIJKLM'[r.id] + ' taken out. Its shards are being copied to the others.']); };
    S.grow = function () { if (S.added) return; S.added = true; S.incoming = 8; S.log.push([S.t, 'Three racks are joining. Shards are being copied to them.']); };
    S.tick = function () {
      if (S.over) return; S.t++;
      var up = S.alive(), total = 8 * o.base * traffic(), miss = 0;
      up.forEach(function (r) {
        r.load = total / up.length + (S.copy > 0 ? 16 : 0) + (S.incoming > 0 ? 20 : 0) + (o.scene === 'hiccup' && r.id === 2 && S.t >= 4 && S.t < 11 ? 48 : 0);
        r.slow = r.load > 100 ? r.slow + 1 : 0; if (r.load > 100) miss += r.load - 100; if (!r.slow) S.ignored[r.id] = 0;
      });
      S.failed.push(up.length ? miss / (miss + total) : 1);
      if (S.copy > 0) S.copy--;
      if (S.incoming > 0 && --S.incoming === 0) { for (var k = 0; k < 3; k++) S.racks.push({ id: 8 + k, load: 0, slow: 0, out: false }); S.log.push([S.t, 'The three new racks are serving.']); }
      if (o.scene === 'hiccup') up.forEach(function (r) {
        if (r.slow < o.patience || r.out) return;
        if (o.auto) S.retire(r); else if (!S.alert && !S.ignored[r.id]) S.alert = r;
      });
      else if (o.auto && !S.added && up[0].load > 95) S.grow();
      if (S.alert && !S.alert.slow) S.alert = null;
      if (!S.alive().length) S.failed[S.failed.length - 1] = 1;
      if (!S.alive().length || S.t >= 40) S.over = true;
    };
    return S;
  };

  /* ---------- hash ranges that split and merge ---------- */
  // o: {hot: bool, busy: bool}. Rows belong to customers, and a customer sits at one hash value.
  C.Strip = function (o) {
    var CAP = 120, TOP = 100000, rnd = C.rng(12), S = { t: 0, cap: CAP, top: TOP, custs: [], recent: [], rewritten: 0, splits: 0, merges: 0, over: false, o: o }, i;
    for (i = 0; i < 400; i++) S.custs.push({ h: Math.floor(C.hash('customer-' + i) / C.SPACE * TOP), rows: 0 });
    S.custs.sort(function (a, b) { return a.h - b.h; });
    S.custs = S.custs.filter(function (c, k, all) { return !k || c.h !== all[k - 1].h; });
    S.hot = S.custs[Math.floor(S.custs.length * 0.63)];
    S.shards = [{ lo: 0, hi: TOP, rack: 0, wait: 0 }];
    S.inside = function (s) { return S.custs.filter(function (c) { return c.h >= s.lo && c.h < s.hi; }); };
    S.rows = function (s) { return S.inside(s).reduce(function (n, c) { return n + c.rows; }, 0); };
    S.share = function (s) { return S.recent.length ? S.recent.filter(function (h) { return h >= s.lo && h < s.hi; }).length / S.recent.length : 0; };
    S.rackShare = function (r) { return S.shards.reduce(function (n, s) { return n + (s.rack === r ? S.share(s) : 0); }, 0); };
    S.total = function () { return S.custs.reduce(function (n, c) { return n + c.rows; }, 0); };
    S.alone = function (s) { return S.inside(s).length < 2; };
    function cut(s, why) {
      var list = S.inside(s), w = list.map(function (c) { return why === 'busy' ? S.recent.filter(function (h) { return h === c.h; }).length : c.rows; });
      var all = w.reduce(function (a, b) { return a + b; }, 0), left = 0, best = 1, gap = Infinity;
      // The cut goes between two customers, wherever the two sides come out most equal.
      for (var k = 1; k < list.length; k++) { left += w[k - 1]; if (Math.abs(left - all / 2) < gap) { gap = Math.abs(left - all / 2); best = k; } }
      var quiet = [0, 1, 2, 3].sort(function (a, b) { return S.rackShare(a) - S.rackShare(b) || S.shards.filter(function (x) { return x.rack === a; }).length - S.shards.filter(function (x) { return x.rack === b; }).length; })[0];
      var n = { lo: list[best].h, hi: s.hi, rack: quiet, wait: 8 }; S.rewritten += S.rows(s); s.hi = n.lo; s.wait = 8; S.splits++;
      S.shards.splice(S.shards.indexOf(s) + 1, 0, n);
      return { what: why, at: n.lo };
    }
    S.add = function () {
      var c = o.hot && rnd() < 0.45 ? S.hot : S.custs[Math.floor(rnd() * S.custs.length)];
      c.rows++; S.recent.push(c.h); if (S.recent.length > 60) S.recent.shift(); return c;
    };
    // One tick: ten new rows, then at most one split or merge. Returns what happened.
    S.tick = function () {
      if (S.over) return null; S.t++; var added = [], ev = null, k, s;
      for (k = 0; k < 10; k++) added.push(S.add());
      S.shards.forEach(function (x) { if (x.wait) x.wait--; });
      for (k = 0; k < S.shards.length && !ev; k++) { s = S.shards[k]; if (S.rows(s) >= CAP) { if (S.alone(s)) s.stuck = true; else ev = cut(s, 'size'); } }
      if (o.busy) for (k = 0; k < S.shards.length && !ev; k++) { s = S.shards[k]; if (!s.wait && S.recent.length > 50 && S.share(s) > 0.4) { if (S.alone(s)) s.stuck = true; else ev = cut(s, 'busy'); } }
      for (k = 1; k < S.shards.length && !ev; k++) {
        var a = S.shards[k - 1], b = S.shards[k];
        if (!a.wait && !b.wait && S.rows(a) + S.rows(b) < CAP * 0.4 && (!o.busy || S.share(a) + S.share(b) < 0.25)) { S.rewritten += S.rows(a) + S.rows(b); a.hi = b.hi; a.stuck = false; a.wait = 2; S.shards.splice(k, 1); S.merges++; ev = { what: 'merge' }; }
      }
      if (S.total() >= 1700) S.over = true;
      return { added: added, event: ev };
    };
    S.purge = function () { S.custs.forEach(function (c) { c.rows = Math.floor(c.rows * 0.12); }); S.shards.forEach(function (s) { s.stuck = false; s.wait = 0; }); };
    return S;
  };

  /* ---------- a split that has to outrun new writes ---------- */
  // Disk speed is shared: customers take `writes`, copying gets the rest. New data must be copied as well.
  C.catchUp = function (gb, writes, disk) {
    var copy = disk - writes, net = copy - writes;
    return { copy: copy, net: net, minutes: net > 0 ? gb * 1000 / net / 60 : Infinity, left: function (min) { return Math.max(0, gb - net * min * 60 / 1000); } };
  };

  /* ---------- small facts used in several rooms ---------- */
  C.anySlow = function (shards, pSlow) { return 1 - Math.pow(1 - pSlow, shards); };
  C.pct = function (x, d) { return (100 * x).toFixed(d || 0) + '%'; };
  C.fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  C.size = function (gb) {
    if (!gb) return '0 GB';
    if (gb >= 1000) return (gb / 1000).toFixed(gb >= 10000 ? 0 : 1).replace(/\.0$/, '') + ' TB';
    if (gb >= 1) return gb.toFixed(gb >= 10 ? 0 : 1).replace(/\.0$/, '') + ' GB';
    return Math.max(1, Math.round(gb * 1000)) + ' MB';
  };
  C.load = function (counts) {
    var sum = counts.reduce(function (a, b) { return a + b; }, 0), max = Math.max.apply(null, counts);
    return { sum: sum, max: max, fair: sum / counts.length, ratio: sum ? max / (sum / counts.length) : 1 };
  };

  root.JarCore = C;
})(typeof window !== 'undefined' ? window : globalThis);
