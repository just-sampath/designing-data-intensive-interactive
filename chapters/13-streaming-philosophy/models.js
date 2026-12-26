/* The rules behind every lab. No DOM in here, so each one can be checked on its own. */
(function (root) {
  'use strict';
  var M = {};

  M.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  M.copy = copy;

  /* ---- Sheet 1: two people, two stores ---- */
  // Each envelope: who wrote it, which store it is going to. The last to land wins.
  M.race = {
    envelopes: [
      { id: 'ir', who: 'Ines', price: 4, to: 'records' },
      { id: 'ib', who: 'Ines', price: 4, to: 'board' },
      { id: 'tr', who: 'Tobi', price: 6, to: 'records' },
      { id: 'tb', who: 'Tobi', price: 6, to: 'board' }
    ],
    direct: function (order) {
      var s = { records: null, board: null };
      order.forEach(function (id) {
        var e = M.race.envelopes.filter(function (x) { return x.id === id; })[0];
        s[e.to] = e.price;
      });
      s.agree = s.records === s.board;
      return s;
    },
    everyOrder: function () {
      var ids = ['ir', 'ib', 'tr', 'tb'], out = { total: 0, disagree: 0 };
      (function go(left, done) {
        if (!left.length) { out.total++; if (!M.race.direct(done).agree) out.disagree++; return; }
        left.forEach(function (x, i) { go(left.slice(0, i).concat(left.slice(i + 1)), done.concat(x)); });
      })(ids, []);
      return out;
    }
  };

  /* ---- Sheet 2: building an index while writes keep coming ---- */
  function IndexBuild(rows) {
    this.rows = copy(rows); this.phase = 0; this.snapshot = null; this.backlog = []; this.index = null; this.skip = false; this.n = rows.length;
  }
  IndexBuild.put = function (index, ch) {
    Object.keys(index).forEach(function (k) {
      index[k] = index[k].filter(function (id) { return id !== ch.id; });
      if (!index[k].length) delete index[k];
    });
    if (ch.op !== 'remove') { (index[ch.kind] = index[ch.kind] || []).push(ch.id); index[ch.kind].sort(function (a, b) { return a - b; }); }
  };
  IndexBuild.derive = function (rows) {
    var ix = {}; rows.forEach(function (r) { IndexBuild.put(ix, { op: 'put', id: r.id, kind: r.kind }); }); return ix;
  };
  IndexBuild.prototype.write = function (ch) {
    var rows = this.rows.filter(function (r) { return r.id !== ch.id; });
    if (ch.op !== 'remove') rows.push({ id: ch.id, name: ch.name, kind: ch.kind });
    rows.sort(function (a, b) { return a.id - b.id; });
    this.rows = rows;
    if (this.phase === 1 || this.phase === 2) this.backlog.push(ch);
    if (this.phase === 3) IndexBuild.put(this.index, ch);
  };
  IndexBuild.prototype.next = function () {
    if (this.phase === 0) { this.snapshot = copy(this.rows); this.phase = 1; }
    else if (this.phase === 1) { this.index = IndexBuild.derive(this.snapshot); this.phase = 2; }
    else if (this.phase === 2) {
      if (!this.skip) { var ix = this.index; this.backlog.forEach(function (c) { IndexBuild.put(ix, c); }); this.applied = this.backlog.length; }
      else this.applied = 0;
      this.phase = 3;
    }
  };
  IndexBuild.prototype.wrong = function () {
    if (!this.index) return [];
    var want = IndexBuild.derive(this.rows), have = this.index, bad = {};
    function flat(ix) { var o = {}; Object.keys(ix).forEach(function (k) { ix[k].forEach(function (id) { o[id] = k; }); }); return o; }
    var a = flat(want), b = flat(have);
    Object.keys(a).concat(Object.keys(b)).forEach(function (id) { if (a[id] !== b[id]) bad[id] = 1; });
    return Object.keys(bad).map(Number);
  };
  M.IndexBuild = IndexBuild;

  /* ---- Sheet 3: the bench ---- */
  // One log, four derived parts. index, view and tally read the log; front reads what view emits.
  var FEED = { index: 'log', view: 'log', tally: 'log', front: 'view' };
  function emptyPart(name) {
    return { name: name, from: null, pos: 0, broken: false, state: name === 'view' ? { holder: {}, loans: {} } : name === 'tally' ? { count: {}, loans: {} } : {} };
  }
  function Bench() {
    this.log = []; this.viewOut = []; this.sync = false; this.refused = 0; this.loan = 0;
    this.parts = { index: emptyPart('index'), view: emptyPart('view'), tally: emptyPart('tally'), front: emptyPart('front') };
  }
  Bench.FEED = FEED;
  Bench.apply = function (p, e, emit) {
    var s = p.state;
    if (p.name === 'index') { if (e.type === 'add') { var l = s[e.kind] = s[e.kind] || []; if (l.indexOf(e.tool) < 0) l.push(e.tool); } }
    if (p.name === 'view') {
      if (e.type === 'add' && !(e.tool in s.holder)) { s.holder[e.tool] = null; emit({ tool: e.tool, free: true }); }
      if (e.type === 'lend') { s.holder[e.tool] = e.who; s.loans[e.loan] = { tool: e.tool, who: e.who }; emit({ tool: e.tool, free: false }); }
      if (e.type === 'return') { s.holder[e.tool] = null; emit({ tool: e.tool, free: true }); }
      if (e.type === 'fix' && s.loans[e.loan]) {
        var L = s.loans[e.loan];
        if (L.tool !== e.tool) {
          if (s.holder[L.tool] === L.who) { s.holder[L.tool] = null; emit({ tool: L.tool, free: true }); s.holder[e.tool] = L.who; emit({ tool: e.tool, free: false }); }
          L.tool = e.tool;
        }
      }
    }
    if (p.name === 'tally') {
      if (e.type === 'lend') { s.count[e.tool] = (s.count[e.tool] || 0) + 1; s.loans[e.loan] = e.tool; }
      if (e.type === 'fix' && s.loans[e.loan] && s.loans[e.loan] !== e.tool) { s.count[s.loans[e.loan]]--; s.count[e.tool] = (s.count[e.tool] || 0) + 1; s.loans[e.loan] = e.tool; }
    }
    if (p.name === 'front') s[e.tool] = e.free;
  };
  Bench.prototype.source = function (p) { return p.from === 'view' ? this.viewOut : this.log; };
  Bench.prototype.lag = function (name) { var p = this.parts[name]; return p.from ? this.source(p).length - p.pos : 0; };
  Bench.prototype.stepPart = function (name) {
    var p = this.parts[name]; if (!p.from || p.broken || !this.lag(name)) return false;
    var self = this, e = this.source(p)[p.pos];
    Bench.apply(p, e, function (x) { self.viewOut.push(x); });
    p.pos++; return true;
  };
  Bench.prototype.tick = function () { var s = this, any = false; ['index', 'view', 'tally', 'front'].forEach(function (n) { if (s.stepPart(n)) any = true; }); return any; };
  Bench.prototype.settle = function () { var g = 0; while (this.tick() && g++ < 9999); };
  Bench.prototype.plug = function (name, from) {
    if (FEED[name] !== from) return false;
    this.parts[name].from = from; return true;
  };
  Bench.prototype.unplug = function (name) { this.parts[name].from = null; };
  Bench.prototype.rebuild = function (name) {
    var old = this.parts[name], p = emptyPart(name); p.from = old.from; p.broken = old.broken; this.parts[name] = p;
  };
  Bench.prototype.write = function (e) {
    var self = this;
    if (this.sync) {
      var down = Object.keys(this.parts).filter(function (n) { return self.parts[n].from && self.parts[n].broken; });
      if (down.length) { this.refused++; return { ok: false, because: down[0] }; }
    }
    this.log.push(e);
    if (this.sync) this.settle();
    return { ok: true };
  };
  // What would the part hold if it were built from the whole log right now?
  Bench.prototype.truth = function (name) {
    var b = new Bench(); b.log = this.log; ['index', 'view', 'tally', 'front'].forEach(function (n) { b.plug(n, FEED[n]); }); b.settle(); return b.parts[name].state;
  };
  Bench.prototype.matches = function (name) {
    function norm(s) { return JSON.stringify(s, function (k, v) { if (v && typeof v === 'object' && !Array.isArray(v)) { var o = {}; Object.keys(v).sort().forEach(function (x) { if (v[x] !== 0) o[x] = v[x]; }); return o; } return v; }); }
    return norm(this.parts[name].state) === norm(this.truth(name));
  };
  M.Bench = Bench;

  /* ---- Sheet 4: replace a view while people use it ---- */
  var CODE = {
    v1: function (loans) { var o = {}; loans.forEach(function (l) { o[l.tool] = (o[l.tool] || 0) + 1; }); return o; },
    v2a: function (loans) { var o = {}; loans.forEach(function (l) { o[l.tool] = (o[l.tool] || 0) + (l.back === null ? 0 : l.back - l.out); }); return o; },
    v2b: function (loans, today) { var o = {}; loans.forEach(function (l) { o[l.tool] = (o[l.tool] || 0) + ((l.back === null ? today : l.back) - l.out); }); return o; }
  };
  function Swap(loans, today, inPlace) {
    this.loans = copy(loans); this.today = today; this.inPlace = !!inPlace; this.code = null; this.pos = 0; this.share = 0;
    this.old = true; this.readers = 0; this.misled = 0; this.reqs = 0; this.fixed = false; this.tickNo = 0;
  }
  Swap.CODE = CODE;
  Swap.RATE = 4; Swap.READERS = 20;
  Swap.prototype.start = function (code) { this.code = code; this.pos = 0; if (this.inPlace) { this.old = false; this.share = 100; } };
  Swap.prototype.built = function () { return !!this.code && this.pos >= this.loans.length; };
  Swap.prototype.newView = function () { return this.code ? CODE[this.code](this.loans.slice(0, this.pos), this.today) : null; };
  Swap.prototype.oldView = function () { return this.old ? CODE.v1(this.loans) : null; };
  Swap.prototype.truth = function () { return CODE.v2b(this.loans, this.today); };
  Swap.prototype.newIsRight = function () { return this.built() && JSON.stringify(this.newView()) === JSON.stringify(this.truth()); };
  Swap.prototype.tick = function () {
    this.tickNo++;
    if (this.code && this.pos < this.loans.length) this.pos = Math.min(this.loans.length, this.pos + Swap.RATE);
    var onNew = Math.round(Swap.READERS * this.share / 100);
    this.readers += Swap.READERS;
    if (onNew && !this.newIsRight()) this.misled += onNew;
    if (!this.old && !this.code) this.misled += Swap.READERS - onNew;
  };
  Swap.prototype.dropOld = function () { this.old = false; this.share = 100; };
  M.Swap = Swap;

  /* ---- Sheet 5: cause, effect and two lines ---- */
  // A correction is written at t=0. An order is written at t=1, by someone who had seen the correction.
  M.gate = function (o) {
    var a = 0 + o.lagA, b = 1 + o.lagB, r = { fixAt: a, orderAt: b, buyAt: b, note: '' };
    if (o.fix === 'one') { r.orderAt = Math.max(1 + o.lagA, a); r.buyAt = r.orderAt; }
    if (o.fix === 'clock') { r.markerAt = 2 + o.lagA; r.buyAt = Math.max(b, r.markerAt); }
    if (o.fix === 'cause') { r.buyAt = Math.max(b, a); }
    r.held = r.buyAt - r.orderAt;
    r.wrong = r.buyAt < r.fixAt;
    return r;
  };
  M.gateMany = function (fix, n, seed) {
    var f = M.rng(seed || 7), wrong = 0, held = 0;
    for (var i = 0; i < n; i++) { var g = M.gate({ lagA: Math.pow(f(), 3) * 10, lagB: Math.pow(f(), 3) * 10, fix: fix }); if (g.wrong) wrong++; held += g.held; }
    return { n: n, wrong: wrong, held: held / n };
  };

  /* ---- Sheet 6: ask every time, or keep a copy ---- */
  // The training desk owns the badges. Each change is also an event on a feed, and the counter's copy reads that feed.
  function Badges() {
    this.desk = { Ines: true, Tobi: false }; this.copy = copy(this.desk); this.up = true; this.slow = false; this.t = 0;
    this.history = [{ at: 0, who: 'Ines', ok: true }, { at: 0, who: 'Tobi', ok: false }]; this.feed = []; this.loans = [];
    this.ask = { ok: 0, failed: 0, ms: 0 }; this.sub = { ok: 0, failed: 0, ms: 0 };
  }
  Badges.HOP = 40; Badges.LOCAL = 0.5; Badges.WORK = 3;
  Badges.prototype.drain = function () { while (this.feed.length) { var e = this.feed.shift(); this.copy[e.who] = e.ok; } };
  Badges.prototype.setSlow = function (on) { this.slow = on; if (!on) this.drain(); };
  Badges.prototype.change = function (who) {
    if (!this.up) return null;
    var e = { at: ++this.t, who: who, ok: !this.desk[who] };
    this.desk[who] = e.ok; this.history.push(e); this.feed.push(e); if (!this.slow) this.drain(); return e;
  };
  Badges.prototype.lend = function (who) {
    var l = { who: who, at: ++this.t, ask: null };
    if (this.up) { l.ask = this.desk[who]; this.ask.ok++; this.ask.ms += Badges.WORK + Badges.HOP; } else this.ask.failed++;
    l.sub = this.copy[who]; this.sub.ok++; this.sub.ms += Badges.WORK + Badges.LOCAL;
    this.loans.push(l); return l;
  };
  Badges.prototype.asOf = function (at, who) { var r = null; this.history.forEach(function (h) { if (h.at <= at && h.who === who) r = h.ok; }); return r; };
  // Which handed-out saws broke the badge rule? Judged by today's badges, or by the badges at the time.
  Badges.prototype.review = function (how) {
    var s = this, bad = []; this.loans.forEach(function (l, i) { if (l.sub && !(how === 'today' ? s.desk[l.who] : s.asOf(l.at, l.who))) bad.push(i + 1); });
    return bad;
  };
  M.Badges = Badges;

  /* ---- Sheet 7: where to stop precomputing ---- */
  // Question: which tools are booked between day A and day B? Unit: one entry read or written.
  M.SPAN = 3; M.ASK = 3; M.POPULAR = 20; M.HIT = 0.8;
  M.ranges = function (days) { return days * (days + 1) / 2; };
  // Of all date ranges in the calendar, how many does an average booking of k days fall into?
  M.touched = function (days, k) { var m = days - k; return M.ranges(days) - m * (m + 2) / 3; };
  M.boundary = function (o) {
    var n = o.file, H = o.days, w = o.writes, r = o.reads, k = M.SPAN;
    var pages = M.ASK * Math.max(1, n * k / H);
    var rows = [
      { id: 'scan', write: w, read: r * n },
      { id: 'index', write: w * (1 + k), read: r * pages },
      { id: 'cache', write: w * (1 + k + M.POPULAR), read: r * (M.HIT + (1 - M.HIT) * pages) },
      { id: 'all', write: w * (1 + M.touched(H, k)), read: r }
    ];
    rows.forEach(function (x) { x.total = x.write + x.read; });
    return { rows: rows, best: rows.reduce(function (a, b) { return b.total < a.total ? b : a; }).id };
  };

  /* ---- Sheet 8: a phone that keeps up ---- */
  var TOOLS = ['Tile saw', 'Steam mop', 'Post digger', 'Long ladder'];
  function Handset(mode, seed) {
    this.mode = mode || 'push'; this.rand = M.rng(seed || 11); this.log = []; this.server = {}; this.phone = {}; this.offset = 0;
    this.online = true; this.outbox = []; this.requests = 0; this.t = 0; this.staleSum = 0; this.notes = []; this.caught = 0;
    var s = this; TOOLS.forEach(function (x) { s.server[x] = null; s.phone[x] = null; });
  }
  Handset.TOOLS = TOOLS; Handset.POLL = 5;
  Handset.prototype.append = function (tool, who) { this.log.push({ tool: tool, who: who }); this.server[tool] = who; };
  Handset.prototype.fetchAll = function () { this.requests++; if (!this.online) return false; this.phone = copy(this.server); this.offset = this.log.length; return true; };
  Handset.prototype.pull = function () { var n = 0; while (this.offset < this.log.length) { var e = this.log[this.offset++]; this.phone[e.tool] = e.who; n++; } return n; };
  Handset.prototype.sendOutbox = function () {
    var s = this;
    this.outbox.forEach(function (o) {
      s.requests++;
      if (s.server[o.tool] === null || s.server[o.tool] === 'you') { s.append(o.tool, 'you'); s.notes.push({ ok: true, tool: o.tool }); }
      else s.notes.push({ ok: false, tool: o.tool, who: s.server[o.tool] });
    });
    this.outbox = [];
  };
  Handset.prototype.borrow = function (tool) {
    if (this.phone[tool] !== null) return false;
    this.phone[tool] = 'you'; this.outbox.push({ tool: tool }); if (this.online) this.flush(); return true;
  };
  Handset.prototype.flush = function () { if (!this.online) return; this.sendOutbox(); if (this.mode === 'push') this.pull(); else this.fetchAll(); };
  Handset.prototype.setOnline = function (on) {
    this.online = on; if (!on) return 0;
    var n = this.log.length - this.offset; this.from = this.offset; this.sendOutbox();
    if (this.mode === 'push') { this.requests++; this.pull(); } else if (this.notes.length || this.mode === 'poll') this.fetchAll();
    this.caught = n; return n;
  };
  Handset.prototype.tick = function () {
    this.t++;
    if (this.rand() < 0.45) {
      var tool = TOOLS[Math.floor(this.rand() * TOOLS.length)], names = ['Kwame', 'Yuki', 'Marta'];
      if (this.server[tool] === null) this.append(tool, names[Math.floor(this.rand() * 3)]);
      else if (this.server[tool] !== 'you') this.append(tool, null);
    }
    if (this.online && this.mode === 'push') this.pull();
    if (this.mode === 'poll' && this.t % Handset.POLL === 0) this.fetchAll();
    this.staleSum += this.log.length - this.offset;
  };
  M.Handset = Handset;

  /* ---- Sheet 9: questions as events ---- */
  function Desk() { this.table = { 'Tile saw': 'free', 'Post digger': 'free' }; this.subs = []; this.out = []; this.inn = []; this.keepReads = false; this.n = 0; }
  Desk.prototype.push = function (e) {
    e.id = ++this.n; this.inn.push(e); var s = this;
    if (e.type === 'ask') this.out.push({ to: e.who, tool: e.tool, says: this.table[e.tool], cause: e.id });
    if (e.type === 'watch') { this.subs = this.subs.filter(function (x) { return !(x.who === e.who && x.tool === e.tool); }); this.subs.push({ who: e.who, tool: e.tool }); this.out.push({ to: e.who, tool: e.tool, says: this.table[e.tool], cause: e.id }); }
    if (e.type === 'write') { this.table[e.tool] = e.status; this.subs.forEach(function (x) { if (x.tool === e.tool) s.out.push({ to: x.who, tool: e.tool, says: e.status, cause: e.id }); }); }
    return e;
  };
  M.Desk = Desk;
  // Loans are sharded by member, so one tool's loans are spread over every shard.
  M.top = function (shards, send) {
    var all = {}, got = {}, sent = 0;
    function add(o, k, n) { o[k] = (o[k] || 0) + n; }
    function rank(o) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a] || (a < b ? -1 : 1); }); }
    var parts = shards.map(function (s) {
      var ks = rank(s).slice(0, send); Object.keys(s).forEach(function (k) { add(all, k, s[k]); });
      ks.forEach(function (k) { add(got, k, s[k]); sent++; }); return ks;
    });
    var t = rank(all)[0], g = rank(got)[0];
    return { parts: parts, sent: sent, says: g, count: got[g], truth: t, real: all[t], right: g === t && got[g] === all[t] };
  };

  /* ---- Sheet 10: one hire, two taps ---- */
  M.tap = function (o) {
    var db = { seen: {}, charges: 0 }, log = [], n = 0;
    function say(where, text, bad) { log.push({ where: where, text: text, bad: !!bad }); }
    function commit(id) {
      if (id && db.seen[id]) { say('db', 'Label ' + id + ' is already in the table. Nothing charged.'); return; }
      if (id) db.seen[id] = 1;
      db.charges++; say('db', 'Charged 12 credits' + (id ? ' and stored label ' + id : '') + '.', db.charges > 1);
    }
    function app(label, dropAck) {
      var id = label || (o.id === 'server' ? 'S' + (++n) : null);
      say('app', id ? 'Handling request with label ' + id + '.' : 'Handling a request with no label.');
      commit(id);
      if (dropAck) {
        say('app', 'The database committed, but its answer never came back.', true);
        if (o.resume) say('app', 'Reconnects and asks about the same transaction. It had committed.');
        else { say('app', 'Runs the transaction again on a new connection.'); commit(id); }
      }
    }
    var tapNo = 0;
    function label() { tapNo++; return o.id === 'form' ? 'F1' : o.id === 'tap' ? 'T' + tapNo : null; }
    var l1 = label(); say('phone', 'Tap 1' + (l1 ? ', label ' + l1 : '') + '.');
    if (o.fault === 'lostIn') { say('phone', 'The request never arrives. The screen says "Something went wrong".', true); }
    else { app(l1, o.fault === 'dbAck'); if (o.fault === 'lostOut') say('phone', 'The answer gets lost. The screen says "Something went wrong".', true); }
    if (o.fault === 'lostIn' || o.fault === 'lostOut') { var l2 = label(); say('phone', 'Tap 2' + (l2 ? ', label ' + l2 : '') + '.'); app(l2, false); }
    say('phone', 'The screen says "Hired".');
    return { charges: db.charges, log: log, right: db.charges === 1 };
  };

  /* ---- Sheet 11: who gets it ---- */
  M.hash = function (s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; };
  M.claims = function (n, seed) {
    var f = M.rng(seed), tools = ['Tile saw', 'Post digger', 'Long ladder', 'Sander', 'Steam mop', 'Jigsaw'], days = ['Sat', 'Sun'], who = ['Ines', 'Tobi', 'Marta', 'Kwame', 'Yuki', 'Omar', 'Lena', 'Bea'], out = [];
    for (var i = 0; i < n; i++) out.push({ n: i + 1, tool: tools[Math.floor(f() * tools.length)], day: days[Math.floor(f() * 2)], who: who[Math.floor(f() * who.length)], region: f() < 0.5 ? 0 : 1 });
    return out;
  };
  M.decide = function (claims, o) {
    var shards = [], i; for (i = 0; i < o.shards; i++) shards.push({ slot: {}, member: {}, log: [], yes: 0 });
    var res = claims.map(function (c) {
      var key = o.key === 'slot' ? c.tool + '|' + c.day : o.key === 'member' ? c.who : null;
      var s = key === null ? c.region % o.shards : M.hash(key) % o.shards, sh = shards[s], ok = true, slot = c.tool + '|' + c.day;
      if ((o.rule === 'slot' || o.rule === 'both') && sh.slot[slot]) ok = false;
      if ((o.rule === 'member' || o.rule === 'both') && (sh.member[c.who] || 0) >= 2) ok = false;
      if (ok) { sh.slot[slot] = c.who; sh.member[c.who] = (sh.member[c.who] || 0) + 1; sh.yes++; }
      sh.log.push({ c: c, ok: ok }); return { c: c, shard: s, ok: ok };
    });
    var slots = {}, mem = {}, broken = [];
    res.forEach(function (r) { if (!r.ok) return; var k = r.c.tool + ', ' + r.c.day; (slots[k] = slots[k] || []).push(r.c.who); mem[r.c.who] = (mem[r.c.who] || 0) + 1; });
    if (o.rule !== 'member') Object.keys(slots).forEach(function (k) { if (slots[k].length > 1) broken.push(k + ' promised to ' + slots[k].join(' and ')); });
    if (o.rule !== 'slot') Object.keys(mem).forEach(function (k) { if (mem[k] > 2) broken.push(k + ' has ' + mem[k] + ' bookings'); });
    return { shards: shards, results: res, broken: broken, yes: res.filter(function (r) { return r.ok; }).length, busiest: Math.max.apply(null, shards.map(function (s) { return s.log.length; })) };
  };

  /* ---- Sheet 12: two rules on two shards ---- */
  // A claim needs a free slot (slot shard) and room on the member's card (card shard). The shelf shard sets granted tools out.
  function Relay(o) {
    this.o = { dedupe: o ? o.dedupe !== false : true, steady: o ? o.steady !== false : true };
    this.logs = { slot: [], card: [], shelf: [] }; this.asked = {}; this.crashes = 0; this.ignored = 0; this.tries = {}; this.story = [];
    this.p = {
      slot: { pos: 0, db: { slots: {}, seen: {}, done: {} }, work: null },
      card: { pos: 0, db: { count: copy(Relay.START), seen: {} }, work: null },
      shelf: { pos: 0, db: { out: 0, seen: {} }, work: null }
    };
  }
  Relay.START = { Ines: 1, Tobi: 0 }; Relay.LIMIT = 2; Relay.NAMES = ['slot', 'card', 'shelf'];
  Relay.prototype.say = function (t, bad) { this.story.push({ t: t, bad: !!bad }); };
  Relay.prototype.claim = function (id, who, tool) {
    this.logs.slot.push({ k: 'claim', id: id, who: who, tool: tool }); this.asked[id] = { who: who, tool: tool };
    this.say(who + '\'s claim ' + id + ' (' + tool.toLowerCase() + ') is written to the slot log. One write, one log.');
  };
  Relay.prototype.waiting = function (n) { return this.logs[n].length - this.p[n].pos; };
  Relay.prototype.idle = function () { var s = this; return Relay.NAMES.every(function (n) { return !s.p[n].work && !s.waiting(n); }); };
  // What one message does to a private copy of the state. Returns the messages to send and a line for the story.
  Relay.prototype.handle = function (m, db) {
    var d = this.o.dedupe, self = this;
    function skip(what) { self.ignored++; return { emit: [], note: 'Repeat of ' + what + ' ' + m.id + ' recognised and skipped.' }; }
    function msg(to, k) { return { to: to, k: k, id: m.id, who: m.who, tool: m.tool }; }
    if (m.k === 'claim') {
      if (d && db.seen[m.id]) return skip('claim'); db.seen[m.id] = 1;
      if (db.slots[m.tool]) return { emit: [msg('slot', 'refused')], note: 'Slot processor reads claim ' + m.id + ': the ' + m.tool.toLowerCase() + ' is already spoken for, so it says no.' };
      db.slots[m.tool] = { id: m.id, who: m.who, firm: false };
      return { emit: [msg('card', 'check')], note: 'Slot processor reads claim ' + m.id + ': the ' + m.tool.toLowerCase() + ' is free, so it holds it for ' + m.who + '.' };
    }
    if (m.k === 'check') {
      if (d && db.seen[m.id]) return skip('check'); db.seen[m.id] = 1;
      this.tries[m.id] = (this.tries[m.id] || 0) + 1;
      var room = db.count[m.who] < Relay.LIMIT, mood = this.o.steady || this.tries[m.id] % 2 === 1;
      if (room && mood) { db.count[m.who]++; return { emit: [msg('slot', 'yes')], note: 'Card processor checks ' + m.id + ': ' + m.who + ' has room, so it adds one to the card.' }; }
      return { emit: [msg('slot', 'no')], bad: room, note: 'Card processor checks ' + m.id + ': ' + (room ? 'the outside score service changed its answer, so it says no.' : m.who + ' already has ' + db.count[m.who] + ' tools, so it says no.') };
    }
    if (m.k === 'yes') {
      if (d && db.done[m.id]) return skip('answer'); db.done[m.id] = 1;
      if (db.slots[m.tool] && db.slots[m.tool].id === m.id) db.slots[m.tool].firm = true;
      return { emit: [msg('shelf', 'set out'), msg('slot', 'granted')], note: 'Slot processor hears yes for ' + m.id + ': the hold becomes a booking.' };
    }
    if (m.k === 'no') {
      if (d && db.done[m.id]) return skip('answer'); db.done[m.id] = 1;
      if (db.slots[m.tool] && db.slots[m.tool].id === m.id) delete db.slots[m.tool];
      return { emit: [msg('slot', 'refused')], note: 'Slot processor hears no for ' + m.id + ': it lets the ' + m.tool.toLowerCase() + ' go again.' };
    }
    if (m.k === 'set out') { if (d && db.seen[m.id]) return skip('set out'); db.seen[m.id] = 1; db.out++; return { emit: [], note: 'Shelf processor sets a ' + m.tool.toLowerCase() + ' out for ' + m.who + '.' }; }
    return { emit: [], note: '"' + m.k + ' ' + m.id + '" passes by. ' + m.who + '\'s phone is watching this log and shows the answer.' };
  };
  // One small move by one processor. Returns false when it has nothing to do.
  Relay.prototype.step = function (n) {
    var p = this.p[n], w = p.work, m;
    if (!w) {
      if (!this.waiting(n)) return false;
      m = this.logs[n][p.pos]; w = { m: m, db: copy(p.db), at: 0 }; var r = this.handle(m, w.db); w.emit = r.emit; p.work = w; this.say(r.note, r.bad); return true;
    }
    if (w.at < w.emit.length) { m = w.emit[w.at++]; this.logs[m.to].push({ k: m.k, id: m.id, who: m.who, tool: m.tool }); this.say('It writes "' + m.k + ' ' + m.id + '" to the ' + m.to + ' log.'); return true; }
    p.db = w.db; p.pos++; p.work = null; this.say('The ' + n + ' processor saves its state and its place in the log.'); return true;
  };
  Relay.prototype.busy = function () { var s = this; return Relay.NAMES.filter(function (n) { return s.p[n].work; })[0] || null; };
  Relay.prototype.crash = function (n) {
    n = n || this.busy(); if (!n || !this.p[n].work) return false;
    var sent = this.p[n].work.at; this.p[n].work = null; this.crashes++;
    this.say('Crash. The ' + n + ' processor forgets its unsaved work and will read the message again.' + (sent ? ' ' + sent + ' message' + (sent > 1 ? 's' : '') + ' already went out.' : ''), true); return true;
  };
  Relay.prototype.nextUp = function () { var s = this; return this.busy() || Relay.NAMES.filter(function (n) { return s.waiting(n); })[0] || null; };
  Relay.prototype.runAll = function () { var g = 0, n; while ((n = this.nextUp()) && g++ < 999) this.step(n); };
  // Once every log is quiet, the three shards have to tell the same story, and each claim needs exactly one answer.
  Relay.prototype.audit = function () {
    var s = this, slots = this.p.slot.db.slots, count = this.p.card.db.count, firm = {}, booked = 0, added = 0, cards = true, ans = {}, mixed = 0;
    Object.keys(slots).forEach(function (t) { if (slots[t].firm) { booked++; firm[slots[t].who] = (firm[slots[t].who] || 0) + 1; } });
    Object.keys(count).forEach(function (w) { var a = count[w] - Relay.START[w]; added += a; if (a !== (firm[w] || 0)) cards = false; });
    this.logs.slot.forEach(function (m) { if (m.k === 'granted' || m.k === 'refused') { ans[m.id] = ans[m.id] || {}; ans[m.id][m.k] = 1; } });
    Object.keys(this.asked).forEach(function (id) { if (Object.keys(ans[id] || {}).length !== 1) mixed++; });
    return { booked: booked, added: added, out: s.p.shelf.db.out, mixed: mixed, right: cards && s.p.shelf.db.out === booked && !mixed };
  };
  M.Relay = Relay;

  /* ---- Sheet 13: check first or say sorry ---- */
  // A week of bookings at two branches. Clash = both branches gave out the same tool.
  M.week = function (o) {
    var N = 600, f = M.rng(29), P = { strict: 1, loose: 1, mixed: 1 }, out = {};
    var list = []; for (var i = 0; i < N; i++) list.push({ down: f(), clash: f(), dear: f() < 0.15 });
    Object.keys(P).forEach(function (pol) {
      var r = { away: 0, sorry: 0, big: 0, ms: 0 };
      list.forEach(function (b) {
        var ask = pol === 'strict' || (pol === 'mixed' && b.dear);
        var down = b.down < o.down / 100, clash = b.clash < o.clash / 100;
        if (ask) { if (down) r.away++; r.ms += down ? 0 : 90; }
        else { r.ms += 4; if (clash) { r.sorry++; if (b.dear) r.big++; } }
      });
      r.cost = r.away * o.lost + (r.sorry - r.big) * o.sorry + r.big * o.sorry * 20; r.ms = r.ms / N; r.pol = pol; out[pol] = r;
    });
    out.best = ['strict', 'loose', 'mixed'].reduce(function (a, b) { return out[b].cost < out[a].cost ? b : a; });
    out.n = N; return out;
  };

  /* ---- Sheet 14: checking ---- */
  M.hex = function (s) { return ('0000000' + M.hash(s).toString(16)).slice(-8); };
  M.ENTRIES = [['Ines', 12], ['Tobi', 5], ['Ines', 3], ['Yuki', 9], ['Tobi', 7], ['Kwame', 4]];
  M.audit = function (fault) {
    var caught = { wire: false, chain: false, again: false, second: false, world: false };
    var real = M.ENTRIES.map(function (e) { return { who: e[0], amt: e[1] }; });
    function good(log) { var o = {}; log.forEach(function (e) { o[e.who] = (o[e.who] || 0) + e.amt; }); return o; }
    function buggy(log) { var o = {}; log.forEach(function (e, i) { if (i === log.length - 1) return; o[e.who] = (o[e.who] || 0) + e.amt; }); return o; }
    var run = fault === 'code' ? buggy : good;
    var log = [], prev = '';
    real.forEach(function (e, i) {
      var sent = copy(e); if (fault === 'source' && i === 3) sent.amt = 90;
      var sum = M.hex(sent.who + sent.amt), got = copy(sent);
      if (fault === 'wire' && i === 3) got.amt = 41;
      if (M.hex(got.who + got.amt) !== sum) { caught.wire = true; got = copy(sent); }
      prev = M.hex(prev + got.who + got.amt); log.push({ who: got.who, amt: got.amt, h: prev });
    });
    var table = run(log);
    if (fault === 'disk') log[3].amt = 73;
    if (fault === 'table') table.Yuki = 1;
    var p = ''; log.forEach(function (e) { p = M.hex(p + e.who + e.amt); if (p !== e.h) caught.chain = true; });
    function same(a, b) { return ['Ines', 'Tobi', 'Yuki', 'Kwame'].every(function (k) { return (a[k] || 0) === (b[k] || 0); }); }
    caught.again = !same(run(log), table);
    caught.second = !same(good(log), table);
    caught.world = !same(good(real), table);
    return { log: log, table: table, caught: caught, truth: good(real) };
  };
  M.merkle = function (leaves) {
    var levels = [leaves.map(function (l) { return M.hex('leaf' + l); })];
    while (levels[0].length > 1) { var a = levels[0], up = []; for (var i = 0; i < a.length; i += 2) up.push(M.hex(a[i] + a[i + 1])); levels.unshift(up); }
    return levels;
  };

  root.Models = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
