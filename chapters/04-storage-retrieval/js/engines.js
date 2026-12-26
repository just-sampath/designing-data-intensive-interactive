/* Core Log: the working models behind every bench. No DOM in this file. */
(function (root) {
  'use strict';
  var E = {};

  /* ---------- small helpers ---------- */
  E.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  E.hash = function (s, seed) {
    var h = (2166136261 ^ (seed || 0)) >>> 0;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  };
  E.bytes = function (s) { return unescape(encodeURIComponent(String(s))).length; };

  /* ---------- B+ tree with fixed-capacity pages ---------- */
  function BTree(cap) { this.cap = cap || 4; this.reset(); }
  BTree.prototype.reset = function () {
    this.nextId = 1; this.pages = {}; this.root = this._page(true).id; this.count = 0; this.totalWrites = 0;
  };
  BTree.prototype._page = function (leaf) {
    var p = { id: this.nextId++, leaf: leaf, keys: [], vals: [], kids: [], next: 0 };
    this.pages[p.id] = p; return p;
  };
  function lower(a, k) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < k) lo = m + 1; else hi = m; } return lo; }
  function upper(a, k) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] <= k) lo = m + 1; else hi = m; } return lo; }
  E.lower = lower; E.upper = upper;
  BTree.prototype.path = function (key) {
    var p = this.pages[this.root], out = [p.id];
    while (!p.leaf) { p = this.pages[p.kids[upper(p.keys, key)]]; out.push(p.id); }
    return out;
  };
  BTree.prototype.get = function (key) {
    var path = this.path(key), leaf = this.pages[path[path.length - 1]], i = lower(leaf.keys, key);
    var hit = leaf.keys[i] === key;
    return { path: path, hit: hit, value: hit ? leaf.vals[i] : undefined };
  };
  BTree.prototype.set = function (key, value) {
    var path = this.path(key), leaf = this.pages[path[path.length - 1]], i = lower(leaf.keys, key);
    var ev = { path: path, splits: [], writes: [leaf.id], updated: false, newRoot: 0 };
    if (leaf.keys[i] === key) { leaf.vals[i] = value; ev.updated = true; this.totalWrites += 1; return ev; }
    leaf.keys.splice(i, 0, key); leaf.vals.splice(i, 0, value); this.count++;
    var node = leaf, depth = path.length - 1;
    while (node.keys.length > this.cap) {
      var right = this._page(node.leaf), mid = Math.ceil(node.keys.length / 2), sep;
      if (node.leaf) {
        sep = node.keys[mid];
        right.keys = node.keys.splice(mid); right.vals = node.vals.splice(mid);
        right.next = node.next; node.next = right.id;
      } else {
        mid = Math.floor(node.keys.length / 2);
        sep = node.keys[mid];
        right.keys = node.keys.splice(mid + 1); node.keys.pop();
        right.kids = node.kids.splice(mid + 1);
      }
      var parent;
      if (depth === 0) {
        parent = this._page(false); parent.kids = [node.id]; this.root = parent.id; ev.newRoot = parent.id;
      } else { parent = this.pages[path[depth - 1]]; }
      var at = upper(parent.keys, sep);
      parent.keys.splice(at, 0, sep); parent.kids.splice(at + 1, 0, right.id);
      ev.splits.push({ from: node.id, to: right.id, sep: sep, parent: parent.id });
      [right.id, parent.id].forEach(function (x) { if (ev.writes.indexOf(x) < 0) ev.writes.push(x); });
      node = parent; depth--;
    }
    this.totalWrites += ev.writes.length;
    return ev;
  };
  BTree.prototype.range = function (a, b) {
    var path = this.path(a), leaf = this.pages[path[path.length - 1]], out = [], leaves = [];
    for (;;) {
      leaves.push(leaf.id);
      for (var i = 0; i < leaf.keys.length; i++) {
        if (leaf.keys[i] > b) return { path: path, leaves: leaves, rows: out };
        if (leaf.keys[i] >= a) out.push([leaf.keys[i], leaf.vals[i]]);
      }
      if (!leaf.next) return { path: path, leaves: leaves, rows: out };
      leaf = this.pages[leaf.next];
    }
  };
  BTree.prototype.levels = function () {
    var out = [], row = [this.root], self = this;
    while (row.length) {
      out.push(row);
      var nx = [];
      row.forEach(function (id) { var p = self.pages[id]; if (!p.leaf) nx.push.apply(nx, p.kids); });
      row = nx;
    }
    return out;
  };
  BTree.prototype.fill = function () {
    var used = 0, room = 0, k;
    for (k in this.pages) if (this.pages[k].leaf) { used += this.pages[k].keys.length; room += this.cap; }
    return room ? used / room : 0;
  };
  E.BTree = BTree;

  /* how tall is a real tree? */
  E.treeShape = function (rows, pageBytes, keyBytes, rowBytes) {
    var fan = Math.max(2, Math.floor(pageBytes * 0.7 / (keyBytes + 8)));
    var perLeaf = Math.max(1, Math.floor(pageBytes * 0.7 / (keyBytes + rowBytes)));
    var pages = Math.ceil(rows / perLeaf), levels = 1, total = pages, inner = 0;
    while (pages > 1) { pages = Math.ceil(pages / fan); levels++; total += pages; inner += pages; }
    return { fan: fan, perLeaf: perLeaf, levels: levels, totalPages: total, innerBytes: inner * pageBytes };
  };

  /* ---------- crash bench: a page split written to disk one step at a time ---------- */
  E.splitPlan = function (mode, fsync) {
    /* before: root page 1 -> pages 2 and 3. Page 3 is full; key 57 must go in. */
    var before = {
      root: 1,
      pages: { 1: { kids: [2, 3], keys: [40] }, 2: { keys: [12, 25, 31] }, 3: { keys: [40, 52, 66, 78] } }
    };
    var L = { keys: [40, 52, 57] }, R = { keys: [66, 78] };
    var steps;
    if (mode === 'cow') {
      steps = [
        { t: 'page', id: 4, page: L, say: 'write the left half to an unused page (4)' },
        { t: 'page', id: 5, page: R, say: 'write the right half to an unused page (5)' },
        { t: 'page', id: 6, page: { kids: [2, 4, 5], keys: [40, 66] }, say: 'write a new root page (6) that points at 2, 4 and 5' },
        { t: 'root', id: 6, say: 'flip the one root pointer from page 1 to page 6' },
        { t: 'ack', say: 'tell the client: saved' }
      ];
    } else {
      var pages = [
        { t: 'page', id: 3, page: L, say: 'overwrite page 3 with the left half' },
        { t: 'page', id: 4, page: R, say: 'write the right half to page 4' },
        { t: 'page', id: 1, page: { kids: [2, 3, 4], keys: [40, 66] }, say: 'overwrite the root so it also points at page 4' }
      ];
      if (mode === 'wal') {
        steps = [{ t: 'log', say: 'append the new contents of all three pages to the write-ahead log' }];
        if (fsync) steps.push({ t: 'fsync', say: 'fsync: force the log onto the disk itself' });
        steps.push({ t: 'ack', say: 'tell the client: saved' });
        steps = steps.concat(pages);
      } else {
        steps = pages.concat([{ t: 'ack', say: 'tell the client: saved' }]);
      }
    }
    return { before: before, steps: steps, key: 57 };
  };
  E.crashAt = function (mode, fsync, at, torn) {
    /* "at" steps finished; if torn, the page write after them got halfway. */
    var plan = E.splitPlan(mode, fsync), disk = JSON.parse(JSON.stringify(plan.before)), log = 'none', acked = false, i;
    function put(s) { disk.pages[s.id] = JSON.parse(JSON.stringify(s.page)); }
    for (i = 0; i < at; i++) {
      var s = plan.steps[i];
      if (s.t === 'page') put(s);
      if (s.t === 'root') disk.root = s.id;
      if (s.t === 'log') log = 'cache';
      if (s.t === 'fsync') log = 'disk';
      if (s.t === 'ack') acked = true;
    }
    var nx = plan.steps[at];
    if (torn && nx && nx.t === 'page') disk.pages[nx.id] = { torn: true, keys: nx.page.keys.slice(0, 1) };
    var tornLog = !!(torn && nx && nx.t === 'log');
    var found = E.inspect(disk, [12, 25, 31, 40, 52, 66, 78]);
    var replayed = false;
    if (mode === 'wal' && log === 'disk') {
      plan.steps.forEach(function (s) { if (s.t === 'page') put(s); });
      replayed = true;
    }
    var after = E.inspect(disk, [12, 25, 31, 40, 52, 66, 78]);
    if (mode === 'cow') { after.spare = after.orphans; after.orphans = []; }
    var hasNew = after.keys.indexOf(plan.key) >= 0;
    var ok = !after.torn.length && !after.lost.length && !after.orphans.length && (hasNew || !acked);
    return { disk: disk, found: found, after: after, replayed: replayed, tornLog: tornLog, logLost: mode === 'wal' && log === 'cache', acked: acked, hasNew: hasNew, ok: ok, done: at >= plan.steps.length };
  };
  E.inspect = function (disk, expect) {
    var seen = {}, keys = [], torn = [];
    (function walk(id) {
      if (seen[id]) return; seen[id] = 1;
      var p = disk.pages[id]; if (!p) return;
      if (p.torn) { torn.push(id); return; }
      if (p.kids) p.kids.forEach(walk); else keys = keys.concat(p.keys);
    })(disk.root);
    var orphans = Object.keys(disk.pages).map(Number).filter(function (id) { return !seen[id]; });
    return { keys: keys, torn: torn, orphans: orphans, lost: expect.filter(function (k) { return keys.indexOf(k) < 0; }) };
  };

  /* ---------- append-only log with an in-memory hash index ---------- */
  function HashLog() { this.reset(); }
  HashLog.prototype.reset = function () { this.lines = []; this.size = 0; this.map = {}; this.up = true; };
  HashLog.prototype.set = function (k, v) {
    var text = k + ',' + v + '\n', len = E.bytes(text);
    this.lines.push({ k: k, v: v, at: this.size, len: len });
    this.map[k] = this.size; this.size += len;
    return { at: this.size - len, len: len };
  };
  HashLog.prototype.scan = function (k) {
    var read = 0, hit = null;
    this.lines.forEach(function (l) { read += l.len; if (l.k === k) hit = l; });
    return { bytes: read, hit: hit };
  };
  HashLog.prototype.get = function (k) {
    if (!Object.prototype.hasOwnProperty.call(this.map, k)) return { bytes: 0, hit: null };
    var at = this.map[k], hit = null;
    this.lines.forEach(function (l) { if (l.at === at) hit = l; });
    return { bytes: hit.len, hit: hit };
  };
  HashLog.prototype.live = function (l) { return this.map[l.k] === l.at; };
  HashLog.prototype.deadBytes = function () { var s = this, n = 0; this.lines.forEach(function (l) { if (!s.live(l)) n += l.len; }); return n; };
  HashLog.prototype.crash = function () { this.map = {}; this.up = false; };
  HashLog.prototype.rebuild = function () {
    var s = this; this.map = {}; this.lines.forEach(function (l) { s.map[l.k] = l.at; }); this.up = true; return this.size;
  };
  HashLog.prototype.compact = function () {
    var keep = this.lines.filter(this.live, this), old = this.size, s = this;
    this.lines = []; this.size = 0; this.map = {};
    keep.forEach(function (l) { s.set(l.k, l.v); });
    return { before: old, after: this.size };
  };
  E.HashLog = HashLog;

  /* ---------- Bloom filter ---------- */
  function Bloom(m, k) { this.m = m; this.k = k; this.bits = new Uint8Array(m); this.n = 0; }
  Bloom.prototype.spots = function (key) {
    var a = E.hash(key, 17), b = E.hash(key, 9176) | 1, out = [], m = this.m;
    for (var i = 0; i < this.k; i++) out.push(((a + Math.imul(i, b)) >>> 0) % m);
    return out;
  };
  Bloom.prototype.add = function (key) { var s = this; this.spots(key).forEach(function (i) { s.bits[i] = 1; }); this.n++; };
  Bloom.prototype.maybe = function (key) { var s = this; return this.spots(key).every(function (i) { return s.bits[i]; }); };
  E.Bloom = Bloom;
  E.bloomRate = function (bitsPerKey, k) { return Math.pow(1 - Math.exp(-k / bitsPerKey), k); };
  E.bestK = function (bitsPerKey) { return Math.max(1, Math.round(bitsPerKey * Math.LN2)); };
  E.measureBloom = function (bitsPerKey, n, probes) {
    var b = new Bloom(Math.max(8, Math.round(bitsPerKey * n)), E.bestK(bitsPerKey)), i, fp = 0;
    for (i = 0; i < n; i++) b.add('in' + i);
    for (i = 0; i < probes; i++) if (b.maybe('out' + i)) fp++;
    return { fp: fp, probes: probes, k: b.k };
  };

  /* ---------- merge of sorted runs: newest run first in the array ---------- */
  E.mergeRuns = function (runs, dropTombs) {
    var at = runs.map(function () { return 0; }), out = [], dropped = 0;
    for (;;) {
      var best = null;
      runs.forEach(function (r, i) { var e = r[at[i]]; if (e && (best === null || e.k < best)) best = e.k; });
      if (best === null) break;
      var taken = false;
      runs.forEach(function (r, i) {
        var e = r[at[i]];
        if (e && e.k === best) {
          at[i]++;
          if (!taken) { taken = true; if (e.del && dropTombs) dropped++; else out.push(e); } else dropped++;
        }
      });
    }
    return { out: out, dropped: dropped };
  };

  /* ---------- LSM tree ---------- */
  function LSM(opt) { this.opt = Object.assign({ mem: 6, block: 3, bitsPerKey: 10, wal: true, bloom: true }, opt); this.reset(); }
  LSM.prototype.reset = function () { this.mem = []; this.segs = []; this.log = []; this.nextId = 1; this.seq = 0; this.diskWrites = 0; this.userWrites = 0; };
  LSM.prototype._memAt = function (k) { var lo = 0, hi = this.mem.length; while (lo < hi) { var m = (lo + hi) >> 1; if (this.mem[m].k < k) lo = m + 1; else hi = m; } return lo; };
  LSM.prototype._put = function (e) { var i = this._memAt(e.k); if (this.mem[i] && this.mem[i].k === e.k) this.mem[i] = e; else this.mem.splice(i, 0, e); };
  LSM.prototype.set = function (k, v, del) {
    var e = { k: k, v: v, seq: ++this.seq, del: !!del };
    this.userWrites++;
    if (this.opt.wal) { this.log.push(e); this.diskWrites++; }
    this._put(e);
    if (this.mem.length >= this.opt.mem) return { flushed: this.flush() };
    return { flushed: null };
  };
  LSM.prototype.del = function (k) { return this.set(k, null, true); };
  LSM.prototype.makeSeg = function (entries, gen) {
    var b = new Bloom(Math.max(8, entries.length * this.opt.bitsPerKey), E.bestK(this.opt.bitsPerKey));
    entries.forEach(function (e) { b.add(e.k); });
    var idx = []; for (var i = 0; i < entries.length; i += this.opt.block) idx.push({ k: entries[i].k, at: i });
    return { id: this.nextId++, entries: entries, bloom: b, index: idx, gen: gen || 0 };
  };
  LSM.prototype.flush = function () {
    if (!this.mem.length) return null;
    var s = this.makeSeg(this.mem, 0); this.segs.unshift(s); this.diskWrites += s.entries.length; this.mem = []; this.log = []; return s;
  };
  LSM.prototype.readSeg = function (s, k) {
    if (this.opt.bloom && !s.bloom.maybe(k)) return { seg: s.id, bloom: 'no', read: 0, hit: null };
    var b = -1; s.index.forEach(function (x, i) { if (x.k <= k) b = i; });
    if (b < 0) return { seg: s.id, bloom: 'maybe', read: 0, block: -1, hit: null, before: true };
    var from = s.index[b].at, blk = s.entries.slice(from, from + this.opt.block), hit = null;
    blk.forEach(function (e) { if (e.k === k) hit = e; });
    return { seg: s.id, bloom: 'maybe', read: 1, block: b, from: from, hit: hit };
  };
  LSM.prototype.get = function (k) {
    var i = this._memAt(k), e = this.mem[i], trace = [], hit = null;
    if (e && e.k === k) return { hit: e.del ? null : e, tomb: e.del, trace: trace, blocks: 0, inMem: true };
    var blocks = 0;
    for (var j = 0; j < this.segs.length; j++) {
      var r = this.readSeg(this.segs[j], k); trace.push(r); blocks += r.read;
      if (r.hit) { hit = r.hit; break; }
    }
    return { hit: hit && !hit.del ? hit : null, tomb: !!(hit && hit.del), trace: trace, blocks: blocks, inMem: false };
  };
  LSM.prototype.compact = function (from, count) {
    from = from || 0; count = count || this.segs.length - from;
    var ins = this.segs.slice(from, from + count);
    if (ins.length < 2) return null;
    var oldest = from + count === this.segs.length;
    var m = E.mergeRuns(ins.map(function (s) { return s.entries; }), oldest);
    var gen = Math.max.apply(null, ins.map(function (s) { return s.gen; })) + 1;
    var repl = m.out.length ? [this.makeSeg(m.out, gen)] : [];
    this.segs.splice.apply(this.segs, [from, count].concat(repl));
    this.diskWrites += m.out.length;
    return { inputs: ins, output: repl[0] || null, dropped: m.dropped, oldest: oldest };
  };
  LSM.prototype.crash = function () { var lost = this.mem.length; this.mem = []; return lost; };
  LSM.prototype.recover = function () { var s = this; this.log.forEach(function (e) { s._put(e); }); return this.log.length; };
  E.LSM = LSM;

  /* ---------- compaction race: numeric keys, two strategies ---------- */
  function mergeNum(runs) { /* newest first; each run {k:[], n} sorted */
    var set = [], seen = new Set();
    runs.forEach(function (r) { r.forEach(function (k) { if (!seen.has(k)) { seen.add(k); set.push(k); } }); });
    return set.sort(function (a, b) { return a - b; });
  }
  function Compactor(kind, opt) {
    this.kind = kind; this.o = Object.assign({ mem: 64, fan: 4, l0: 4, mult: 10, file: 64 }, opt);
    this.mem = new Set(); this.live = new Set(); this.user = 0; this.written = 0; this.moved = 0; this.big = 0; this.peak = 0;
    this.runs = [];          /* tiered: [{keys, gen}] newest first */
    this.levels = [[], []];  /* leveled: levels[0] overlapping newest first; others range partitioned */
  }
  Compactor.prototype.write = function (k) {
    this.user++; this.live.add(k); this.mem.add(k);
    if (this.mem.size >= this.o.mem) this.flush();
  };
  Compactor.prototype.note = function (extra) { var t = this.stored() + (extra || 0); if (t > this.peak) this.peak = t; };
  Compactor.prototype.flush = function () {
    var keys = Array.from(this.mem).sort(function (a, b) { return a - b; }); this.mem.clear(); this.written += keys.length;
    if (this.kind === 'tiered') { this.runs.unshift({ keys: keys, gen: 0 }); this.note(); this.tier(); }
    else { this.levels[0].unshift(keys); this.note(); this.level(); }
  };
  Compactor.prototype.tier = function () {
    for (var g = 0; g < 20; g++) {
      var idx = []; this.runs.forEach(function (r, i) { if (r.gen === g) idx.push(i); });
      if (idx.length < this.o.fan) continue;
      var ins = idx.map(function (i) { return this.runs[i]; }, this);
      var out = mergeNum(ins.map(function (r) { return r.keys; }));
      this.note(out.length); this.written += out.length; this.moved += out.length; this.big = Math.max(this.big, out.length);
      this.runs.splice(idx[0], idx.length, { keys: out, gen: g + 1 });
    }
  };
  Compactor.prototype.cut = function (keys) { var f = [], n = this.o.file; for (var i = 0; i < keys.length; i += n) f.push(keys.slice(i, i + n)); return f; };
  Compactor.prototype.into = function (ups, lv) {
    if (!this.levels[lv]) this.levels[lv] = [];
    var lo = Math.min.apply(null, ups.map(function (r) { return r[0]; })), hi = Math.max.apply(null, ups.map(function (r) { return r[r.length - 1]; }));
    var L = this.levels[lv], a = [], keepL = [], keepR = [];
    L.forEach(function (f) { if (f[f.length - 1] < lo) keepL.push(f); else if (f[0] > hi) keepR.push(f); else a.push(f); });
    var out = mergeNum(ups.concat(a));
    this.note(out.length); this.written += out.length; this.moved += out.length; this.big = Math.max(this.big, out.length);
    this.levels[lv] = keepL.concat(this.cut(out), keepR);
  };
  Compactor.prototype.cap = function (lv) { return this.o.l0 * Math.pow(this.o.mult, lv - 1); };
  Compactor.prototype.level = function () {
    if (this.levels[0].length >= this.o.l0) { var ups = this.levels[0]; this.into(ups, 1); this.levels[0] = []; }
    for (var lv = 1; lv < this.levels.length; lv++) {
      while (this.levels[lv].length > this.cap(lv)) {
        this.ptr = this.ptr || {};
        var i = (this.ptr[lv] || 0) % this.levels[lv].length, f = this.levels[lv][i];
        this.ptr[lv] = i + 1;
        this.into([f], lv + 1); this.levels[lv].splice(i, 1);
      }
    }
  };
  Compactor.prototype.stored = function () {
    var n = 0;
    if (this.kind === 'tiered') this.runs.forEach(function (r) { n += r.keys.length; });
    else this.levels.forEach(function (l) { l.forEach(function (f) { n += f.length; }); });
    return n;
  };
  Compactor.prototype.stats = function () {
    var runs = this.kind === 'tiered' ? this.runs.length : this.levels[0].length + this.levels.slice(1).filter(function (l) { return l.length; }).length;
    var liveN = Math.max(1, this.live.size);
    return { writeAmp: this.written / Math.max(1, this.user), space: this.stored() / liveN, peak: this.peak / liveN, files: runs, stored: this.stored(), live: this.live.size, user: this.user, big: this.big };
  };
  E.Compactor = Compactor;

  /* ---------- flash drive with erase blocks and garbage collection ---------- */
  function Flash(opt) {
    this.o = Object.assign({ blocks: 20, pages: 16, fill: 0.8 }, opt);
    var o = this.o; this.state = new Uint8Array(o.blocks * o.pages); /* 0 free, 1 valid, 2 stale */
    this.owner = new Int32Array(o.blocks * o.pages).fill(-1);
    this.where = {}; this.free = []; for (var i = 1; i < o.blocks; i++) this.free.push(i);
    this.active = 0; this.at = 0; this.host = 0; this.moved = 0; this.erases = 0; this.wear = new Uint16Array(o.blocks); this.inGc = false; this.last = null;
    this.logical = Math.floor((o.blocks * o.fill) ) * o.pages;
  }
  Flash.prototype._place = function (lp) {
    if (this.at >= this.o.pages) { this.active = this.free.shift(); this.at = 0; }
    var pos = this.active * this.o.pages + this.at++;
    if (this.where[lp] !== undefined) this.state[this.where[lp]] = 2;
    this.where[lp] = pos; this.state[pos] = 1; this.owner[pos] = lp;
  };
  Flash.prototype.write = function (lp) {
    this._place(lp); this.host++;
    while (this.free.length < 2) this.gc();
  };
  Flash.prototype.gc = function () {
    var P = this.o.pages, best = -1, most = -1;
    for (var b = 0; b < this.o.blocks; b++) {
      if (b === this.active || this.free.indexOf(b) >= 0) continue;
      var stale = 0; for (var p = 0; p < P; p++) if (this.state[b * P + p] === 2) stale++;
      if (stale > most) { most = stale; best = b; }
    }
    var mv = 0;
    for (p = 0; p < P; p++) if (this.state[best * P + p] === 1) { this._place(this.owner[best * P + p]); mv++; }
    for (p = 0; p < P; p++) { this.state[best * P + p] = 0; this.owner[best * P + p] = -1; }
    this.moved += mv; this.erases++; this.wear[best]++; this.free.push(best); this.last = { block: best, moved: mv };
  };
  Flash.prototype.amp = function () { return this.host ? (this.host + this.moved) / this.host : 1; };
  E.Flash = Flash;

  /* ---------- a benchmark that is stopped too early ---------- */
  E.loadTest = function (offered, seconds) {
    var disk = 500, out = [], data = 0, debt = 0, limit = 1;
    for (var t = 0; t < seconds; t++) {
      var levels = data < 300 ? 0 : Math.log(data / 300) / Math.LN10 + 0.6;
      var owe = Math.min(14, levels * 5);                 /* MB of merge work caused by each new MB */
      var files = debt / 160;
      limit = files > 36 ? 0 : files > 20 ? 1 - (files - 20) / 18 : 1;
      var take = Math.min(offered, disk / 2) * limit;
      var spare = Math.max(0, disk - take * 2), pay = Math.min(debt + take * owe, spare);
      debt = Math.max(0, debt + take * owe - pay); data += take;
      out.push({ t: t, take: take, merge: pay, files: files, limit: limit, owe: owe });
    }
    return out;
  };

  /* ---------- write amplification, simple arithmetic ---------- */
  E.writeAmp = function (o) {
    var log = 1;
    var bt = log + (o.dirtyPerPage ? o.page / (o.row * o.dirtyPerPage) : 0);
    var lsm = log + 1 + o.levels * o.perLevel;
    var sep = (o.keyBytes / o.row) * (1 + o.levels * o.perLevel) + 1 + 1;
    return { btree: bt, lsm: lsm, separated: sep };
  };

  /* ---------- haul log: the analytics table ---------- */
  E.ROCKS = ['basalt', 'chalk', 'flint', 'gneiss', 'marl', 'slate'];
  E.PITS = ['Aldur', 'Brenna', 'Corrie', 'Dunn'];
  E.hauls = function (n, seed) {
    var r = E.rng(seed || 7), out = [];
    for (var i = 0; i < n; i++) {
      var pit = Math.floor(Math.pow(r(), 1.3) * E.PITS.length), rock = Math.min(5, Math.floor((r() * 0.6 + (pit / 4) * 0.5) * 6));
      out.push({ day: 1 + Math.floor(r() * 12), pit: pit, rock: rock, truck: Math.floor(r() * 14), tonnes: 8 + Math.floor(r() * 24) });
    }
    return out;
  };
  E.sortRows = function (rows, cols) {
    return rows.map(function (r, i) { return [r, i]; }).sort(function (a, b) {
      for (var i = 0; i < cols.length; i++) { var d = a[0][cols[i]] - b[0][cols[i]]; if (d) return d; }
      return a[1] - b[1];
    }).map(function (x) { return x[0]; });
  };
  E.runs = function (vals) { var out = []; vals.forEach(function (v) { var l = out[out.length - 1]; if (l && l.v === v) l.n++; else out.push({ v: v, n: 1 }); }); return out; };
  E.columnBytes = function (vals) {
    var distinct = new Set(vals).size, n = vals.length, rl = E.runs(vals).length;
    var bitmapRuns = 0;
    new Set(vals).forEach(function (d) { bitmapRuns += E.runs(vals.map(function (v) { return v === d ? 1 : 0; })).length; });
    return { plain: n, rle: rl * 2, bitmap: distinct * Math.ceil(n / 8), bitmapRle: bitmapRuns, runs: rl, distinct: distinct };
  };

  /* ---------- points on a map: three ways to index two numbers ---------- */
  E.sites = function (n, seed) {
    var r = E.rng(seed || 3), out = [], hubs = [[0.22, 0.3], [0.7, 0.62], [0.45, 0.8], [0.82, 0.2]];
    for (var i = 0; i < n; i++) {
      var h = hubs[Math.floor(r() * hubs.length)], loose = r() < 0.4;
      var x = loose ? r() : h[0] + (r() + r() + r() - 1.5) * 0.2, y = loose ? r() : h[1] + (r() + r() + r() - 1.5) * 0.2;
      out.push({ id: i, x: Math.min(0.999, Math.max(0, x)), y: Math.min(0.999, Math.max(0, y)) });
    }
    return out;
  };
  E.zcode = function (x, y, bits) {
    var X = Math.floor(x * (1 << bits)), Y = Math.floor(y * (1 << bits)), z = 0;
    for (var i = 0; i < bits; i++) z += ((X >> i) & 1) * Math.pow(2, 2 * i) + ((Y >> i) & 1) * Math.pow(2, 2 * i + 1);
    return z;
  };
  function SiteIndex(pts) {
    var B = 8; this.pts = pts; this.B = B;
    this.byY = pts.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    this.ys = this.byY.map(function (p) { return p.y; });
    this.byZ = pts.map(function (p) { return { p: p, z: E.zcode(p.x, p.y, B) }; }).sort(function (a, b) { return a.z - b.z; });
    this.zs = this.byZ.map(function (e) { return e.z; });
    this.rt = E.packTree(pts, 8);
  }
  function inside(p, q) { return p.x >= q.x0 && p.x <= q.x1 && p.y >= q.y0 && p.y <= q.y1; }
  E.inside = inside;
  SiteIndex.prototype.concat = function (q) {
    var a = lower(this.ys, q.y0), b = upper(this.ys, q.y1), read = this.byY.slice(a, b);
    return { read: read, hits: read.filter(function (p) { return inside(p, q); }) };
  };
  SiteIndex.prototype.curve = function (q, maxDepth) {
    var B = this.B, ranges = []; maxDepth = maxDepth || 5;
    (function cut(x, y, d, z) {
      var s = 1 / (1 << d);
      if (x > q.x1 || x + s <= q.x0 || y > q.y1 || y + s <= q.y0) return;
      var full = x >= q.x0 && x + s <= q.x1 && y >= q.y0 && y + s <= q.y1, span = Math.pow(4, B - d);
      if (full || d === maxDepth) { var l = ranges[ranges.length - 1]; if (l && l[1] === z) l[1] = z + span; else ranges.push([z, z + span]); return; }
      var h = s / 2, c = span / 4;
      cut(x, y, d + 1, z); cut(x + h, y, d + 1, z + c); cut(x, y + h, d + 1, z + 2 * c); cut(x + h, y + h, d + 1, z + 3 * c);
    })(0, 0, 0, 0);
    var read = [], self = this;
    ranges.forEach(function (r) { var a = lower(self.zs, r[0]), b = lower(self.zs, r[1]); for (var i = a; i < b; i++) read.push(self.byZ[i].p); });
    return { read: read, ranges: ranges.length, hits: read.filter(function (p) { return inside(p, q); }) };
  };
  E.packTree = function (pts, cap) {
    function boxOf(items) { var b = { x0: 9, y0: 9, x1: -9, y1: -9 }; items.forEach(function (i) { var q = i.box || { x0: i.x, y0: i.y, x1: i.x, y1: i.y }; b.x0 = Math.min(b.x0, q.x0); b.y0 = Math.min(b.y0, q.y0); b.x1 = Math.max(b.x1, q.x1); b.y1 = Math.max(b.y1, q.y1); }); return b; }
    function cx(i) { return i.box ? (i.box.x0 + i.box.x1) / 2 : i.x; }
    function cy(i) { return i.box ? (i.box.y0 + i.box.y1) / 2 : i.y; }
    var level = pts.slice(), leaf = true;
    do {
      var nodes = [], slabs = Math.ceil(Math.sqrt(Math.ceil(level.length / cap))), per = slabs * cap;
      level.sort(function (a, b) { return cx(a) - cx(b); });
      for (var i = 0; i < level.length; i += per) {
        var slab = level.slice(i, i + per).sort(function (a, b) { return cy(a) - cy(b); });
        for (var j = 0; j < slab.length; j += cap) { var kids = slab.slice(j, j + cap); nodes.push({ leaf: leaf, kids: kids, box: boxOf(kids) }); }
      }
      level = nodes; leaf = false;
    } while (level.length > 1);
    return level[0];
  };
  SiteIndex.prototype.rtree = function (q) {
    var read = [], boxes = [];
    (function visit(n) {
      if (n.box.x0 > q.x1 || n.box.x1 < q.x0 || n.box.y0 > q.y1 || n.box.y1 < q.y0) return;
      boxes.push(n);
      if (n.leaf) read = read.concat(n.kids); else n.kids.forEach(visit);
    })(this.rt);
    return { read: read, boxes: boxes, hits: read.filter(function (p) { return inside(p, q); }) };
  };
  E.SiteIndex = SiteIndex;

  /* ---------- text search ---------- */
  E.words = function (s) { return String(s).toLowerCase().match(/[a-z0-9]+/g) || []; };
  E.grams = function (w, n) { var o = []; for (var i = 0; i + n <= w.length; i++) o.push(w.slice(i, i + n)); return o; };
  function TextIndex(docs) {
    this.docs = docs; this.post = {}; this.tri = {};
    var s = this;
    docs.forEach(function (d, id) {
      E.words(d).forEach(function (w) { (s.post[w] = s.post[w] || new Set()).add(id); });
      E.grams(d.toLowerCase(), 3).forEach(function (g) { (s.tri[g] = s.tri[g] || new Set()).add(id); });
    });
    this.terms = Object.keys(this.post).sort();
  }
  TextIndex.prototype.list = function (w) { return this.post[w] ? Array.from(this.post[w]).sort(function (a, b) { return a - b; }) : []; };
  TextIndex.prototype.and = function (words) {
    var n = this.docs.length, bits = words.map(function (w) { var b = new Uint8Array(n); this.list(w).forEach(function (i) { b[i] = 1; }); return b; }, this);
    var res = new Uint8Array(n); for (var i = 0; i < n; i++) res[i] = bits.length && bits.every(function (b) { return b[i]; }) ? 1 : 0;
    return { bits: bits, result: res };
  };
  TextIndex.prototype.substring = function (q) {
    q = q.toLowerCase(); var gs = E.grams(q, 3), s = this;
    if (!gs.length) return { grams: [], cand: [], hits: [] };
    var cand = this.docs.map(function (_, i) { return i; }).filter(function (i) { return gs.every(function (g) { return s.tri[g] && s.tri[g].has(i); }); });
    return { grams: gs, cand: cand, hits: cand.filter(function (i) { return s.docs[i].toLowerCase().indexOf(q) >= 0; }) };
  };
  E.edit = function (a, b) {
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var d = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
    return p[b.length];
  };
  TextIndex.prototype.near = function (w, max) { return this.terms.filter(function (t) { return Math.abs(t.length - w.length) <= max && E.edit(t, w) <= max; }); };
  E.TextIndex = TextIndex;

  /* ---------- nearest neighbours: flat, IVF, HNSW ---------- */
  function d2(a, b) { var x = a.x - b.x, y = a.y - b.y; return x * x + y * y; }
  E.d2 = d2;
  function VectorIndex(pts, opt) {
    var o = Object.assign({ cells: 9, m: 4, seed: 5 }, opt), r = E.rng(o.seed), s = this, i, j;
    this.pts = pts;
    /* k-means for IVF */
    var c = [pts[Math.floor(r() * pts.length)]];
    while (c.length < o.cells) { var far = null, fd = -1; pts.forEach(function (p) { var m = Math.min.apply(null, c.map(function (q) { return d2(p, q); })); if (m > fd) { fd = m; far = p; } }); c.push(far); }
    c = c.map(function (p) { return { x: p.x, y: p.y }; });
    for (i = 0; i < 14; i++) {
      var sum = c.map(function () { return [0, 0, 0]; });
      pts.forEach(function (p) { var b = near(c, p); sum[b][0] += p.x; sum[b][1] += p.y; sum[b][2]++; });
      c = c.map(function (q, k) { return sum[k][2] ? { x: sum[k][0] / sum[k][2], y: sum[k][1] / sum[k][2] } : q; });
    }
    this.cent = c; this.cell = pts.map(function (p) { return near(c, p); });
    /* HNSW */
    this.top = pts.map(function () { var l = 0; while (l < 2 && r() < 0.27) l++; return l; });
    if (this.top.indexOf(2) < 0) this.top[0] = 2;
    this.maxL = 2; this.links = [];
    for (var L = 0; L <= this.maxL; L++) {
      var ids = []; for (i = 0; i < pts.length; i++) if (this.top[i] >= L) ids.push(i);
      var g = {}; ids.forEach(function (x) { g[x] = new Set(); });
      ids.forEach(function (a) {
        var cand = ids.filter(function (b) { return b !== a; }).sort(function (b, e) { return d2(pts[a], pts[b]) - d2(pts[a], pts[e]); }), pick = [];
        for (j = 0; j < cand.length && pick.length < o.m; j++) {
          var b = cand[j];
          if (pick.every(function (q) { return d2(pts[q], pts[b]) > d2(pts[a], pts[b]); })) pick.push(b);
        }
        pick.forEach(function (b) { g[a].add(b); g[b].add(a); });
      });
      this.links.push(g);
    }
    this.entry = this.top.indexOf(2);
    function near(cs, p) { var bi = 0, bd = Infinity; cs.forEach(function (q, k) { var d = d2(p, q); if (d < bd) { bd = d; bi = k; } }); return bi; }
  }
  VectorIndex.prototype.flat = function (q) { var bi = 0, bd = Infinity; this.pts.forEach(function (p, i) { var d = d2(p, q); if (d < bd) { bd = d; bi = i; } }); return { best: bi, compared: this.pts.length }; };
  VectorIndex.prototype.ivf = function (q, probes) {
    var s = this, order = this.cent.map(function (c, i) { return i; }).sort(function (a, b) { return d2(s.cent[a], q) - d2(s.cent[b], q); }).slice(0, probes);
    var bi = -1, bd = Infinity, n = this.cent.length, seen = [];
    this.pts.forEach(function (p, i) { if (order.indexOf(s.cell[i]) < 0) return; n++; seen.push(i); var d = d2(p, q); if (d < bd) { bd = d; bi = i; } });
    return { best: bi, compared: n, probed: order, seen: seen };
  };
  VectorIndex.prototype.hnsw = function (q, ef) {
    var s = this, cur = this.entry, cd = d2(this.pts[cur], q), n = 1, layers = [];
    for (var L = this.maxL; L > 0; L--) {
      var path = [cur], moved = true;
      while (moved) { moved = false; s.links[L][cur].forEach(function (b) { n++; var d = d2(s.pts[b], q); if (d < cd) { cd = d; cur = b; moved = true; } }); if (moved) path.push(cur); }
      layers.push({ level: L, path: path });
    }
    /* bottom layer: keep the ef best candidates */
    var visited = {}, best = [[cd, cur]], todo = [[cd, cur]], from = {}; visited[cur] = 1; from[cur] = -1;
    while (todo.length) {
      todo.sort(function (a, b) { return a[0] - b[0]; });
      var c = todo.shift(); if (best.length >= ef && c[0] > best[best.length - 1][0]) break;
      s.links[0][c[1]].forEach(function (b) {
        if (visited[b]) return; visited[b] = 1; n++;
        var d = d2(s.pts[b], q);
        if (best.length < ef || d < best[best.length - 1][0]) { best.push([d, b]); best.sort(function (x, y) { return x[0] - y[0]; }); if (best.length > ef) best.pop(); todo.push([d, b]); from[b] = c[1]; }
      });
    }
    var p = [], k = best[0][1]; while (k !== -1 && k !== undefined) { p.unshift(k); k = from[k]; }
    layers.push({ level: 0, path: p });
    return { best: best[0][1], compared: n, layers: layers, seen: Object.keys(visited).map(Number) };
  };
  E.VectorIndex = VectorIndex;
  E.cosine = function (a, b) { return (a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y) || 1); };

  /* ---------- final orders: a small cost model ---------- */
  E.ORDERS = [
    { id: 'till', name: 'The till', ask: 'Orders are read and changed one at a time, by ID, all day. Customers are standing there.', w: 2000, row: 400, gb: 80, ram: 16, kind: 'point', target: 1, room: 160, miss: 0, hot: 0 },
    { id: 'truck', name: 'Truck sensors', ask: 'A quarter of a million small readings every second. Hardly anyone looks at them.', w: 250000, row: 120, gb: 900, ram: 64, kind: 'point', target: 10, room: 3000, miss: 0, hot: 0 },
    { id: 'pass', name: 'Gate passes', ask: 'Every gate scan checks a pass. Half the codes tried do not exist, and a few busy passes are updated all the time.', w: 60000, row: 200, gb: 150, ram: 16, kind: 'point', target: .5, room: 220, miss: .5, hot: .8 },
    { id: 'boss', name: 'The Monday report', ask: 'Tonnes per pit for one month, out of two years of truckloads. 2 TB of rows, 3 of 24 columns. Loaded in bulk each night.', w: 0, row: 300, gb: 2000, ram: 64, kind: 'scan', target: 5000, room: 3000, miss: 0, hot: 0 },
    { id: 'dig', name: 'The site map', ask: 'People drag a map around. Show the dig sites inside the window, out of 5 million.', w: 5, row: 300, gb: 2, ram: 1, kind: 'space', target: 30, room: 10, miss: 0, hot: 0 },
    { id: 'chat', name: 'Ask the catalogue', ask: 'Customers describe a stone in their own words and expect to find it.', w: 1, row: 2000, gb: 4, ram: 8, kind: 'meaning', target: 60, room: 40, miss: 0, hot: 0 }
  ];
  E.ENGINES = { btree: 'B-tree', tiered: 'LSM, size-tiered', leveled: 'LSM, leveled', mem: 'In memory, with a log', col: 'Column store', space: 'Spatial index', inv: 'Inverted index', vec: 'Vector index' };
  E.HELPS = { none: 'Nothing extra', bloom: 'Bloom filters', cover: 'Covering index', sort: 'Sort rows by date' };
  E.judge = function (o, eng, help) {
    var lsm = eng === 'tiered' || eng === 'leveled', wa, reads, room, share = 1, ms, BLOCK = .15, DISK = 400, SCAN = 3;
    /* bytes on disk per byte written */
    wa = eng === 'tiered' ? 6 : eng === 'leveled' ? (o.hot > .5 ? 9 : 18) : eng === 'mem' ? 1 : eng === 'col' ? (o.w > 0 ? 40 : 1.5) : 1 + 16384 / (o.row * Math.min(1.5, 16384 / o.row));
    if (help === 'cover' && eng === 'btree') wa += 16384 / (o.row * 1.5) * .6;
    /* room, as GB */
    room = o.gb * (eng === 'tiered' ? 2.4 : eng === 'leveled' ? 1.1 : eng === 'col' ? .2 : eng === 'mem' ? 1 : 1.45);
    if (help === 'cover' && eng === 'btree') room *= 1.3;
    /* time for the slow 1% of reads, in ms */
    if (o.kind === 'point') {
      if (eng === 'btree') reads = 1.5;
      else if (lsm) { var files = eng === 'tiered' ? 12 : 6, f = help === 'bloom' ? .01 : 1; reads = o.miss * files * f + (1 - o.miss) * (1 + (files / 2 - 1) * f); reads *= eng === 'tiered' ? 2.2 : 1.6; }
      else reads = eng === 'mem' ? .1 : eng === 'col' ? 24 * 3 : 40;
      ms = reads * BLOCK * 2;
    } else if (o.kind === 'scan') {
      var gb = eng === 'col' ? o.gb * (3 / 24) * .2 : eng === 'mem' ? o.gb / 8 : o.gb;
      if (help === 'sort' && eng === 'col') gb /= 24;
      ms = gb / SCAN * 1000;
    } else if (o.kind === 'space') ms = eng === 'space' ? 8 : eng === 'mem' ? 45 : eng === 'col' ? 220 : 380;
    else { ms = eng === 'vec' ? 14 : eng === 'inv' ? 6 : eng === 'mem' ? 700 : 2400; share = eng === 'vec' ? .95 : .35; }
    var mb = o.w * o.row * wa / 1e6, out = [];
    out.push({ k: 'disk', label: 'Written to disk', v: mb, max: DISK, text: (mb < 10 ? mb.toFixed(1) : Math.round(mb)) + ' MB/s of ' + DISK });
    out.push({ k: 'read', label: 'Slow reads', v: ms, max: o.target, text: E.ms(ms) + ', wanted ' + E.ms(o.target) });
    if (eng === 'mem') out.push({ k: 'ram', label: 'Memory', v: room, max: o.ram, text: Math.round(room) + ' GB, the machine has ' + o.ram });
    else out.push({ k: 'room', label: 'Disk space', v: room, max: o.room, text: (room < 10 ? room.toFixed(1) : Math.round(room)) + ' GB of ' + o.room });
    if (o.kind === 'meaning') out.push({ k: 'found', label: 'Not found', v: 1 - share, max: .15, text: Math.round((1 - share) * 100) + '% of questions miss, 15% is allowed' });
    var bad = out.filter(function (m) { return m.v > m.max; });
    return { meters: out, bad: bad.map(function (m) { return m.k; }), ok: !bad.length, wa: wa };
  };
  E.ms = function (v) { return v >= 60000 ? (v / 60000).toFixed(1) + ' min' : v >= 1000 ? (v / 1000).toFixed(1) + ' s' : (v < 10 ? v.toFixed(2).replace(/0$/, '') : Math.round(v)) + ' ms'; };

  /* ---------- a sorted file cut into blocks, with one signpost per block ---------- */
  E.packed = function (s) { /* size after a simple dictionary coder: repeats of 4+ characters cost 3 bytes */
    var n = 0, i = 0, seen = {};
    while (i < s.length) {
      var best = 0, at = seen[s.substr(i, 4)];
      if (at !== undefined && i + 4 <= s.length) { while (best < 200 && i + best < s.length && s[at + best] === s[i + best]) best++; }
      var step = best >= 4 ? best : 1; n += best >= 4 ? 3 : 1;
      for (var j = 0; j < step; j++) { if (i + j + 4 <= s.length) seen[s.substr(i + j, 4)] = i + j; }
      i += step;
    }
    return n;
  };
  function SortedFile(rows, per) {
    this.rows = rows; this.per = per; this.blocks = [];
    for (var i = 0; i < rows.length; i += per) {
      var part = rows.slice(i, i + per), text = part.map(function (r) { return r.k + ',' + r.v + '\n'; }).join('');
      this.blocks.push({ first: part[0].k, from: i, n: part.length, raw: text.length, zip: E.packed(text) });
    }
  }
  SortedFile.prototype.size = function (zip) { return this.blocks.reduce(function (n, b) { return n + (zip ? b.zip : b.raw); }, 0); };
  SortedFile.prototype.find = function (k, zip) {
    var lo = 0, hi = this.blocks.length, looked = [];
    while (lo < hi) { var m = (lo + hi) >> 1; looked.push(m); if (this.blocks[m].first <= k) lo = m + 1; else hi = m; }
    var b = lo - 1; if (b < 0) return { looked: looked, block: -1, scanned: 0, hit: -1, bytes: 0 };
    var B = this.blocks[b], scanned = 0, hit = -1;
    for (var i = B.from; i < B.from + B.n; i++) { scanned++; if (this.rows[i].k === k) hit = i; if (this.rows[i].k >= k) break; }
    return { looked: looked, block: b, scanned: scanned, hit: hit, bytes: zip ? B.zip : B.raw };
  };
  SortedFile.prototype.range = function (a, b, zip) {
    var first = Math.max(0, this.find(a, zip).block), hit = [], used = [], bytes = 0;
    for (var i = first; i < this.blocks.length && this.blocks[i].first <= b; i++) {
      used.push(i); bytes += zip ? this.blocks[i].zip : this.blocks[i].raw;
      for (var j = this.blocks[i].from; j < this.blocks[i].from + this.blocks[i].n; j++) if (this.rows[j].k >= a && this.rows[j].k <= b) hit.push(j);
    }
    return { blocks: used, hits: hit, bytes: bytes };
  };
  E.SortedFile = SortedFile;

  /* a range read on the LSM tree: every file has to hand over its share */
  LSM.prototype.range = function (a, b) {
    var per = this.opt.block, runs = [], blocks = 0, files = 0;
    function cut(list) { return list.filter(function (e) { return e.k >= a && e.k <= b; }); }
    runs.push(cut(this.mem));
    this.segs.forEach(function (s) {
      var lo = 0, hi = 0, L = s.entries; while (lo < L.length && L[lo].k < a) lo++; hi = lo; while (hi < L.length && L[hi].k <= b) hi++;
      var n = L.length && hi > 0 && lo < L.length ? Math.floor((Math.max(lo, hi - 1)) / per) - Math.floor(lo / per) + 1 : 0;
      if (n) { files++; blocks += n; } runs.push(cut(L));
    });
    return { rows: E.mergeRuns(runs, true).out, blocks: blocks, files: files };
  };

  /* ---------- an index over two columns: how far does a question narrow it? ---------- */
  E.prefixScan = function (rows, cols, q) {
    var sorted = E.sortRows(rows, cols), use = [], i;
    for (i = 0; i < cols.length; i++) { var c = q[cols[i]]; if (!c) break; use.push(cols[i]); if (c[0] !== c[1]) break; }
    function fits(r, keys) { return keys.every(function (k) { return r[k] >= q[k][0] && r[k] <= q[k][1]; }); }
    var read = sorted.map(function (r) { return fits(r, use); }), hit = sorted.map(function (r) { return fits(r, Object.keys(q)); });
    var stretches = 0; hit.forEach(function (h, j) { if (h && !hit[j - 1]) stretches++; });
    return { rows: sorted, read: read, hit: hit, used: use, reads: read.filter(Boolean).length, hits: hit.filter(Boolean).length, stretches: stretches };
  };

  /* ---------- pulling the plug on a database that lives in memory ---------- */
  E.pullPlug = function (mode, at) {
    var RATE = 20000, GB = 10, LOAD = 1, REPLAY = 400000, EVERY = 60, snap = Math.floor(at / EVERY) * EVERY, safe, back, wait = 0;
    if (mode === 'none') { safe = 0; back = 0; }
    else if (mode === 'snap') { safe = snap; back = GB / LOAD; }
    else if (mode === 'sec') { safe = Math.floor(at); back = GB / LOAD + (safe - snap) * RATE / REPLAY; }
    else if (mode === 'each') { safe = at; back = GB / LOAD + (at - snap) * RATE / REPLAY; wait = .5; }
    else { safe = Math.max(0, at - .002); back = 2; }
    return { safe: safe, lost: Math.round((at - safe) * RATE), total: Math.round(at * RATE), back: back, wait: wait, snap: snap, every: EVERY, gb: GB };
  };

  root.CoreEngines = E;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
