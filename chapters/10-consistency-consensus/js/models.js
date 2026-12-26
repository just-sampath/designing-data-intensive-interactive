/* The other working models: clocks, ID mints, races, voting rulebooks, timeouts, leases. No drawing here. */
(function (root) {
  "use strict";
  const Moot = (root.Moot = root.Moot || {});
  const rng = Moot.rng;
  const m = (Moot.models = {});

  const normal = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const spread = (r, median, sigma) => median * Math.exp(sigma * normal(r));
  const pct = (list, p) => { const s = list.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  m.pct = pct;

  /* ---------- clocks ----------
     events: [{id, lane, x, from?: id of the event that sent the message received here}] */
  m.clocks = function (events, lanes, skew) {
    const order = events.slice().sort((a, b) => a.x - b.x || a.id - b.id);
    const L = Array(lanes).fill(0);
    const V = Array.from({ length: lanes }, () => Array(lanes).fill(0));
    const H = Array.from({ length: lanes }, () => ({ l: 0, c: 0 }));
    const out = {};
    order.forEach((e) => {
      const src = e.from !== undefined && e.from !== null ? out[e.from] : null;
      const n = e.lane;
      L[n] = Math.max(L[n], src ? src.lamport : 0) + 1;
      if (src) V[n] = V[n].map((v, i) => Math.max(v, src.vector[i]));
      V[n] = V[n].slice();
      V[n][n] += 1;
      const wall = Math.max(0, e.x + (skew ? skew[n] : 0));
      const old = H[n];
      const l = Math.max(old.l, wall, src ? src.hlc.l : 0);
      let c = 0;
      if (l === old.l && src && l === src.hlc.l) c = Math.max(old.c, src.hlc.c) + 1;
      else if (l === old.l) c = old.c + 1;
      else if (src && l === src.hlc.l) c = src.hlc.c + 1;
      H[n] = { l, c };
      out[e.id] = { lamport: L[n], vector: V[n].slice(), hlc: { l, c }, wall, lane: n };
    });
    return out;
  };
  m.cmpLamport = (a, b) => a.lamport - b.lamport || a.lane - b.lane;
  m.cmpHlc = (a, b) => a.hlc.l - b.hlc.l || a.hlc.c - b.hlc.c || a.lane - b.lane;
  m.cmpVector = function (a, b) {
    const le = a.vector.every((v, i) => v <= b.vector[i]);
    const ge = a.vector.every((v, i) => v >= b.vector[i]);
    return le && ge ? "same" : le ? "before" : ge ? "after" : "concurrent";
  };
  /* The truth, by walking the arrows rather than trusting any clock. */
  m.reaches = function (events, a, b) {
    const next = {};
    const lanes = {};
    events.slice().sort((p, q) => p.x - q.x || p.id - q.id).forEach((e) => {
      if (lanes[e.lane] !== undefined) (next[lanes[e.lane]] = next[lanes[e.lane]] || []).push(e.id);
      lanes[e.lane] = e.id;
      if (e.from !== undefined && e.from !== null) (next[e.from] = next[e.from] || []).push(e.id);
    });
    const seen = new Set([a]);
    const q = [a];
    while (q.length) { const x = q.pop(); if (x === b) return a !== b; (next[x] || []).forEach((y) => { if (!seen.has(y)) { seen.add(y); q.push(y); } }); }
    return false;
  };

  /* ---------- ID mints ---------- */
  m.mint = function (scheme, o) {
    const r = rng(o.seed);
    const cnt = [0, 0, 0];
    const block = [null, null, null];
    let central = 0;
    let trips = 0;
    let t = 1000;
    const rows = [];
    const share = [0.5, 0.35, 0.15]; /* uneven traffic, as in real life */
    for (let k = 0; k < o.count; k += 1) {
      t += 3 + Math.floor(r() * 28);
      const p = r();
      const n = p < share[0] ? 0 : p < share[0] + share[1] ? 1 : 2;
      const extra = r();
      let id; let show;
      if (scheme === "counter") { central += 1; trips += 1; id = central; show = String(id); }
      else if (scheme === "shard") { id = cnt[n] * 3 + n + 1; cnt[n] += 1; show = String(id); }
      else if (scheme === "block") {
        if (!block[n] || block[n].next > block[n].end) { block[n] = { next: central + 1, end: central + o.block }; central += o.block; trips += 1; }
        id = block[n].next; block[n].next += 1; show = String(id);
      } else if (scheme === "random") { id = Math.floor(extra * 0xffffffff); show = id.toString(16).padStart(8, "0"); }
      else { cnt[n] += 1; const w = t + o.skew[n]; id = w * 1000 + n * 100 + (cnt[n] % 100); show = w + "." + "BST"[n] + cnt[n]; }
      rows.push({ k, t, n, id, show });
    }
    const byId = rows.slice().sort((a, b) => a.id - b.id);
    byId.forEach((x, i) => { x.rank = i; });
    let flips = 0;
    for (let i = 0; i < rows.length; i += 1) for (let j = i + 1; j < rows.length; j += 1) if (rows[i].id > rows[j].id) flips += 1;
    return { rows, byId, flips, pairs: (rows.length * (rows.length - 1)) / 2, trips, dup: new Set(rows.map((x) => x.id)).size !== rows.length };
  };

  /* ---------- a cache refill racing the replica ----------
     The writer changes the main database and then deletes the cached copy.
     lag: time until the replica has the change. gap: time until the next visitor misses the cache and refills it. */
  m.refill = function (o) {
    const r = rng(o.seed);
    const dots = [];
    for (let i = 0; i < o.pages; i += 1) {
      const lag = spread(r, o.lag, 0.7);
      const gap = spread(r, o.gap, 0.5);
      const gap2 = spread(r, o.gap, 0.5);
      const ready = o.fix === "again" ? 100 + gap2 : gap; /* when the refill that lasts reads its row */
      let wait = 0; let stale = lag > ready;
      if (o.fix === "leader") { wait = 12; stale = false; }
      else if (o.fix === "token") { wait = Math.max(0, lag - gap); stale = false; }
      dots.push({ lag, gap, wait, stale, brief: o.fix === "again" && lag > gap && !stale, margin: ready - lag });
    }
    return { dots, stale: dots.filter((d) => d.stale).length, brief: dots.filter((d) => d.brief).length, wait: dots.reduce((s, d) => s + d.wait, 0) / dots.length };
  };

  /* ---------- quorum read race ----------
     Five copies. The writer sends to all of them and is confirmed when w have replied; arrive[i] is when copy i has the new value.
     One owl looks twice, each time asking three copies. */
  m.quorum = function (o) {
    const have = o.arrive.slice();
    const read = (start, set, hop) => {
      const at = start + hop;
      const saw = set.map((i) => ({ i, val: at >= have[i] ? 1 : 0 }));
      const val = Math.max.apply(null, saw.map((s) => s.val));
      let end = at + hop;
      const fixed = [];
      if (o.repair && val === 1) {
        saw.filter((s) => s.val === 0).forEach((s) => { fixed.push(s.i); have[s.i] = Math.min(have[s.i], end + hop); });
        if (fixed.length) end += hop * 2;
      }
      return { start, end, at, saw, val, fixed, set };
    };
    const a = read(o.aStart, o.aSet, 2);
    const b = read(a.end + 1, o.bSet, 2);
    const wEnd = o.arrive.slice().sort((x, y) => x - y)[o.w - 1] + 1;
    const ops = [
      { id: 1, who: 0, type: "write", a: 1, s: 0, e: wEnd },
      { id: 2, who: 1, type: "read", a: a.val, s: a.start, e: a.end },
      { id: 3, who: 1, type: "read", a: b.val, s: b.start, e: b.end },
    ];
    return { a, b, wEnd, ops, verdict: Moot.lin.check(ops, 0), repaired: have };
  };

  /* ---------- three groves and a network you can cut ----------
     design "one": all writes go to the first grove. "each": every grove accepts writes and merges later. "vote": two of three must agree.
     Under "each" a grove holds one or more notices; a notice carries a count of what each grove knew, so real clashes can be told from late news. */
  m.Groves = function (design) {
    this.design = design; this.off = [false, false, false]; this.n = 0; this.leader = 0;
    this.have = [0, 1, 2].map(() => []);
    this.count = { ok: 0, refused: 0, stale: 0, clash: 0 };
  };
  const covers = (a, b) => a.know.every((x, i) => x >= b.know[i]);
  m.Groves.prototype = {
    near(g) { return this.off[g] ? [g] : [0, 1, 2].filter((x) => !this.off[x]); },
    top(list) { return list.reduce((p, g) => { const x = this.have[g][0]; return x && (!p || x.v > p.v) ? x : p; }, null); },
    settle() {
      let clashed = false;
      [0, 1, 2].forEach((g) => {
        const c = this.near(g); if (c[0] !== g) return;
        if (this.design === "each") {
          const all = [];
          c.forEach((x) => this.have[x].forEach((n) => { if (!all.some((y) => y.v === n.v)) all.push(n); }));
          const heads = all.filter((x) => !all.some((y) => y !== x && covers(y, x))).sort((p, q) => p.v - q.v);
          if (heads.length > 1 && !c.some((x) => this.have[x].length === heads.length)) { this.count.clash += 1; clashed = true; }
          c.forEach((x) => { this.have[x] = heads.slice(); });
        } else if (this.design === "vote" ? c.length > 1 : c.includes(0)) {
          const t = this.design === "vote" ? this.top(c) : this.have[0][0];
          c.forEach((x) => { this.have[x] = t ? [t] : []; });
        }
      });
      return clashed;
    },
    flip(g) { this.off[g] = !this.off[g]; return { clashed: this.settle(), off: this.off[g] }; },
    blocked(g) { const c = this.near(g); return this.design === "one" ? !c.includes(0) : this.design === "vote" ? c.length < 2 : false; },
    lead(g) { const c = this.near(g); if (this.design !== "vote" || c.includes(this.leader)) return false; this.leader = c[0]; return true; },
    write(g) {
      if (this.blocked(g)) { this.count.refused += 1; return { ok: false }; }
      const elected = this.lead(g); this.n += 1; this.count.ok += 1;
      const know = [0, 1, 2].map((i) => Math.max(0, ...this.have[g].map((x) => x.know[i]))); know[g] += 1;
      this.have[this.design === "one" ? 0 : g] = [{ v: this.n, by: g, know }];
      this.settle();
      return { ok: true, v: this.n, elected };
    },
    read(g, fresh) {
      if (fresh && this.blocked(g)) { this.count.refused += 1; return { ok: false }; }
      const elected = fresh ? this.lead(g) : false; this.count.ok += 1;
      const val = fresh && this.design === "one" ? this.have[0] : this.have[g];
      const stale = this.design === "each"
        ? this.have.some((h) => h.some((x) => !val.some((y) => covers(y, x))))
        : (val[0] ? val[0].v : 0) < (this.top([0, 1, 2]) || { v: 0 }).v;
      if (stale) this.count.stale += 1;
      return { ok: true, val, stale, elected };
    },
  };

  /* ---------- latency of a promise ---------- */
  m.latency = function (o) {
    const r = rng(11);
    const strong = []; const local = [];
    for (let i = 0; i < 3000; i += 1) {
      const trips = Array.from({ length: o.n - 1 }, () => spread(r, o.rtt, o.jitter)).sort((a, b) => a - b);
      strong.push(1 + trips[Math.floor(o.n / 2) - 1]);
      local.push(1 + r() * 1.5);
    }
    return { p50: pct(strong, 0.5), p99: pct(strong, 0.99), l50: pct(local, 0.5), l99: pct(local, 0.99) };
  };

  /* ---------- a snapshot across two shards ----------
     The deposit is written first, the loan second. "lamport": each shard uses only its own counter.
     "receipt": the loan shard first catches up with the stamp printed on the receipt. "real": one linearizable source. */
  m.snapshot = function (o) {
    const deposit = o.savings + 1;
    const loan = o.kind === "real" ? deposit + 1 : o.kind === "receipt" ? Math.max(o.loans, deposit) + 1 : o.loans + 1;
    return { deposit, loan, seesDeposit: o.read >= deposit, seesLoan: o.read >= loan, alarm: o.read >= loan && o.read < deposit };
  };

  /* ---------- timestamp oracle with batches ---------- */
  m.oracle = function (batch) {
    return { batch, next: 1, saved: 0, disk: 0, up: true, given: [], skipped: 0 };
  };
  m.oracleTake = function (o) {
    if (!o.up) return null;
    if (o.next > o.saved) { o.saved += o.batch; o.disk += 1; }
    const id = o.next; o.next += 1; o.given.push(id);
    return id;
  };
  m.oracleCrash = function (o) { o.up = false; };
  m.oracleWake = function (o) { o.up = true; const lost = o.saved + 1 - o.next; o.skipped += lost; o.next = o.saved + 1; return lost; };

  /* ---------- wait out the uncertainty ---------- */
  m.commitWait = function (o) {
    const r = rng(o.seed || 5);
    let wrong = 0; let delay = 0; const pairs = 600; let sample = null;
    for (let i = 0; i < pairs; i += 1) {
      const real = (o.lie ? 2.5 : 1) * o.width / 2;
      const offA = (r() * 2 - 1) * real; const offB = (r() * 2 - 1) * real;
      const ta = offA + o.width / 2; /* latest edge of A's interval, true start = 0 */
      const done = o.wait ? Math.max(0.5, ta + o.width / 2 - offA) : 0.5; /* wait until A's earliest edge passes ta */
      delay += done;
      const startB = done + r() * 2;
      const tb = startB + offB + o.width / 2;
      const bad = tb <= ta;
      if (bad) wrong += 1;
      if (!sample || (bad && !sample.bad)) sample = { offA, offB, ta, done, startB, tb, bad };
    }
    return { wrong, pairs, delay: delay / pairs, sample };
  };

  /* ---------- voting rulebooks ----------
     Each returns every decision each owl announced, in order. */
  m.rulebook = function (kind, wants, awake, seed) {
    const r = rng(seed);
    const n = wants.length;
    const said = Array.from({ length: n }, () => []);
    const up = awake.map((a, i) => (a ? i : -1)).filter((i) => i >= 0);
    const quorum = Math.floor(n / 2) + 1;
    const hear = () => up.map((i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.i);
    let note = "";
    if (kind === "blend") { const mix = up.map((i) => wants[i].slice(0, 2)).join("-"); up.forEach((i) => said[i].push(mix)); if (mix) note = "Nobody has ever heard of a tree called “" + mix + "”."; }
    if (kind === "self") up.forEach((i) => said[i].push(wants[i]));
    if (kind === "boss") {
      if (awake[0]) { up.forEach((i) => said[i].push(wants[0])); note = "The boss was awake, so everyone got an answer."; }
      else note = "The boss is asleep. Everyone else waits.";
    }
    if (kind === "latest") up.forEach((i) => hear().forEach((j) => said[i].push(wants[j])));
    if (kind === "all") { if (up.length === n) { up.forEach((i) => said[i].push(wants[0])); note = "All five answered."; } else note = "Somebody has not answered, so nobody may decide."; }
    if (kind === "once") {
      const tally = {};
      up.forEach((i) => { const v = wants[hear()[0]]; tally[v] = (tally[v] || 0) + 1; });
      const best = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
      if (best !== undefined && tally[best] >= quorum) { up.forEach((i) => said[i].push(best)); note = best + " got " + tally[best] + " of 5 votes."; }
      else note = "Votes split " + Object.values(tally).sort((a, b) => b - a).join(", ") + ". No choice reached three, and there is no second round.";
    }
    if (kind === "rounds") {
      if (up.length >= quorum) { const lead = hear()[0]; up.forEach((i) => said[i].push(wants[lead])); note = "A majority was awake, so repeated rounds end with one choice."; }
      else note = "Fewer than three awake. Nobody decides, and nobody decides wrongly.";
    }
    const finals = said.map((d) => d[d.length - 1]).filter((x) => x !== undefined);
    const every = said.flat();
    return {
      said, note,
      agreement: new Set(finals).size <= 1 && (kind === "latest" ? new Set(every).size <= 1 : true),
      integrity: said.every((d) => new Set(d).size <= 1),
      validity: every.every((v) => wants.includes(v)),
      termination: up.every((i) => said[i].length > 0),
    };
  };

  /* ---------- timeouts and cluster size ---------- */
  m.timeouts = function (o) {
    const r = rng(21);
    const N = 30000; let bad = 0; let prev = spread(r, o.delay, o.jitter);
    for (let i = 0; i < N; i += 1) { const d = spread(r, o.delay, o.jitter); if (o.beat + d - prev > o.timeout) bad += 1; prev = d; }
    const perHour = (bad / N) * (3600000 / o.beat) * (o.n - 1);
    const election = 2 * o.delay * Math.exp(o.jitter / 2) * 2;
    const recover = Math.max(0, o.timeout - o.beat / 2) + o.delay + election;
    return { perHour, recover, busy: Math.min(1, (perHour * election) / 3600000) };
  };
  m.cluster = function (n, rtt, jitter) {
    const r = rng(31); const k = Math.floor(n / 2); const list = [];
    if (n === 1) return { quorum: 1, survives: 0, copies: 0, p50: 1, p99: 1 };
    for (let i = 0; i < 4000; i += 1) {
      const t = Array.from({ length: n - 1 }, () => spread(r, rtt, jitter)).sort((a, b) => a - b);
      list.push(1 + 0.15 * (n - 1) + t[k - 1]);
    }
    return { quorum: k + 1, survives: Math.ceil(n / 2) - 1, copies: n - 1, p50: pct(list, 0.5), p99: pct(list, 0.99) };
  };
  /* One minute with a bad link. "quiet": one dead link and no new entries, so all logs stay equal.
     "busy": one owl is left hanging by a single link while entries keep coming. */
  m.flaky = function (preVote, seed, kind) {
    const busy = kind === "busy";
    const R = new Moot.Raft({ n: 5, seed: seed || 4, preVote, blank: busy });
    R.step(9000);
    const l = R.leaderIds()[0];
    const far = (l + 1) % 5; const friend = (far + 1) % 5;
    if (busy) R.nodes.forEach((x) => { if (x.id !== far && x.id !== friend) R.cut.add(R.linkKey(x.id, far)); });
    else R.cut.add(R.linkKey(l, far));
    const start = R.stats.leaders; const line = []; let sent = 0; const c0 = R.stats.committed;
    for (let i = 0; i < 120; i += 1) {
      R.step(500);
      const top = R.leaderIds().sort((a, b) => R.nodes[b].term - R.nodes[a].term)[0];
      line.push(top === undefined ? -1 : top);
      if (busy && i % 2 === 0) { sent += 1; if (top !== undefined) R.write(top, "w" + i); }
    }
    R.step(2000);
    const runs = [];
    line.forEach((x) => { const e = runs[runs.length - 1]; if (e && e.who === x) e.len += 1; else runs.push({ who: x, len: 1 }); });
    const down = line.filter((x) => x < 0).length / 2;
    return { changes: R.stats.leaders - start, line, runs, down, sent, stored: R.stats.committed - c0, pair: [l, far], friend, who: [...new Set(line.filter((x) => x >= 0))] };
  };

  /* ---------- leases, sessions, fencing ---------- */
  m.Leases = function (o) {
    this.o = Object.assign({ workers: 3, jobs: 6, ttl: 4000, beat: 1000, fence: true }, o);
    this.reset();
  };
  m.Leases.prototype = {
    reset() {
      this.now = 0; this.rev = 10; this.events = []; this.seq = 0; this.bad = 0; this.rejected = 0;
      this.workers = Array.from({ length: this.o.workers }, (_, i) => ({ id: i, state: "up", until: 0, holds: {}, nextBeat: 200 * i, nextWrite: 600 + 250 * i, knows: true }));
      this.sessions = {}; this.lease = {}; this.store = {};
      for (let j = 0; j < this.o.jobs; j += 1) { this.lease[j] = null; this.store[j] = { top: 0, last: null, bad: 0 }; }
      this.workers.forEach((w) => { this.sessions[w.id] = this.o.ttl; });
      this.share();
    },
    say(kind, d) { this.events.push(Object.assign({ n: ++this.seq, t: this.now, kind }, d)); if (this.events.length > 200) this.events.splice(0, 60); },
    alive() { return this.workers.filter((w) => this.sessions[w.id] !== undefined); },
    share() {
      const live = this.alive();
      if (!live.length) return;
      const most = Math.ceil(this.o.jobs / live.length);
      const count = (w) => Object.values(this.lease).filter((l) => l && l.owner === w.id).length;
      live.forEach((w) => { Object.keys(this.lease).forEach((j) => { if (w.state === "up" && this.lease[j] && this.lease[j].owner === w.id && count(w) > most) { this.lease[j] = null; delete w.holds[j]; } }); });
      Object.keys(this.lease).forEach((j) => {
        if (this.lease[j]) return;
        const w = live.filter((x) => x.state === "up").sort((a, b) => count(a) - count(b))[0];
        if (!w) return;
        this.rev += 1;
        this.lease[j] = { owner: w.id, token: this.rev };
        w.holds[j] = this.rev;
        this.say("claim", { who: w.id, job: +j, token: this.rev });
      });
    },
    freeze(id, ms) { const w = this.workers[id]; if (w.state !== "up") return; w.state = "frozen"; w.until = this.now + ms; this.say("freeze", { who: id, ms }); },
    crash(id) { const w = this.workers[id]; if (w.state === "down") return; w.state = "down"; w.holds = {}; this.say("crash", { who: id }); },
    start(id) { const w = this.workers[id]; if (w.state !== "down") return; w.state = "up"; w.orphan = this.sessions[id] !== undefined; w.nextBeat = this.now; w.nextWrite = this.now + 900; this.say("start", { who: id, orphan: w.orphan }); },
    write(w) {
      Object.keys(w.holds).forEach((j) => {
        const s = this.store[j]; const token = w.holds[j]; const owner = this.lease[j] && this.lease[j].owner;
        if (this.o.fence && token < s.top) { this.rejected += 1; s.flash = { ok: false, t: this.now }; this.say("reject", { who: w.id, job: +j, token, top: s.top }); return; }
        const zombie = owner !== w.id;
        if (zombie && token < s.top) { this.bad += 1; s.bad += 1; this.say("corrupt", { who: w.id, job: +j, token, top: s.top }); }
        s.top = Math.max(s.top, token); s.last = { who: w.id, token }; s.flash = { ok: !zombie, t: this.now };
      });
      w.nextWrite = this.now + 1000;
    },
    step(ms) {
      const end = this.now + ms;
      while (this.now < end) {
        this.now += 50;
        this.workers.forEach((w) => {
          if (w.state === "frozen" && this.now >= w.until) { w.state = "up"; this.say("thaw", { who: w.id }); this.write(w); w.nextBeat = this.now + 250; }
          if (w.state !== "up") return;
          if (this.now >= w.nextWrite) this.write(w);
          if (this.now >= w.nextBeat) {
            w.nextBeat = this.now + this.o.beat;
            if (w.orphan && this.sessions[w.id] !== undefined) return; /* a restarted process cannot revive its old session; it waits for that to run out */
            w.orphan = false;
            if (this.sessions[w.id] === undefined) {
              if (Object.keys(w.holds).length) this.say("learn", { who: w.id });
              w.holds = {}; this.sessions[w.id] = this.now + this.o.ttl; this.say("join", { who: w.id }); this.share();
            } else this.sessions[w.id] = this.now + this.o.ttl;
          }
        });
        Object.keys(this.sessions).forEach((id) => {
          if (this.sessions[id] > this.now) return;
          delete this.sessions[id];
          Object.keys(this.lease).forEach((j) => { if (this.lease[j] && this.lease[j].owner === +id) this.lease[j] = null; });
          this.say("expire", { who: +id });
          this.share();
        });
      }
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
