/* Pure models behind the interactives. No DOM in here. */
(function (root) {
  'use strict';
  const L = {};

  L.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------- waiting for copies (sync, async, one, majority, all) ---------- */
  // followers: [{ack: ms round trip, up: bool}], mode: none | one | majority | all, named = index of the usual sync follower
  L.commit = function (followers, mode, named) {
    const n = followers.length + 1;
    const alive = followers.map((f, i) => ({ i, ack: f.ack })).filter((f) => followers[f.i].up).sort((a, b) => a.ack - b.ack);
    let need = 0, waitFor = [];
    let swapped = false;
    if (mode === 'none') need = 0;
    if (mode === 'one') {
      need = 1;
      const usual = followers[named] && followers[named].up ? named : null;
      if (usual !== null) waitFor = [usual];
      else if (alive.length) { waitFor = [alive[0].i]; swapped = true; }
    }
    if (mode === 'majority') { need = Math.floor(n / 2); waitFor = alive.slice(0, need).map((f) => f.i); }
    if (mode === 'all') { need = followers.length; waitFor = alive.map((f) => f.i); }
    if (waitFor.length < need) return { ok: false, need, have: waitFor.length, waitFor, swapped };
    const wait = waitFor.reduce((m, i) => Math.max(m, followers[i].ack), 0);
    // followers that already hold the write at the moment the client hears "done"
    const holders = followers.map((f, i) => i).filter((i) => followers[i].up && followers[i].ack / 2 <= wait);
    return { ok: true, wait, waitFor, need, holders, swapped, guaranteed: 1 + need };
  };

  /* ---------- copying a moving table ---------- */
  // rows: numbers; moves: [{at, from, to, n}] one per tick. Copying row i happens at tick i.
  L.tornCopy = function (rows, moves) {
    const live = rows.slice(), copy = [];
    for (let t = 0; t < rows.length; t++) {
      copy[t] = live[t];
      const m = moves[t];
      if (m) { live[m.from] -= m.n; live[m.to] += m.n; }
    }
    return { live, copy };
  };
  L.snapshotAndReplay = function (rows, moves, snapAt, replayFrom) {
    const live = rows.slice(), snap = rows.slice();
    moves.forEach((m, i) => {
      live[m.from] -= m.n; live[m.to] += m.n;
      if (i < snapAt) { snap[m.from] -= m.n; snap[m.to] += m.n; }
    });
    const copy = snap.slice();
    moves.slice(replayFrom).forEach((m) => { copy[m.from] -= m.n; copy[m.to] += m.n; });
    return { live, snap, copy, equal: copy.every((v, i) => v === live[i]) };
  };

  /* ---------- a follower goes away: how big does the log get? ---------- */
  // rate MB/s written on the leader, away hours, disk GB free, cap GB (0 = keep everything), apply MB/s on the follower
  L.backlog = function (o) {
    const grown = o.rate * 3600 * o.away / 1000; // GB
    const fullAt = o.disk / (o.rate * 3.6);
    const dropAt = o.cap ? o.cap / (o.rate * 3.6) : Infinity;
    if (dropAt < o.away && dropAt <= fullAt) return { state: 'dropped', at: dropAt, grown: o.cap };
    if (fullAt < o.away) return { state: 'full', at: fullAt, grown: o.disk };
    const spare = o.apply - o.rate;
    return { state: 'caught', grown, catchup: spare > 0 ? grown * 1000 / spare / 3600 : Infinity };
  };

  /* ---------- heartbeat silences and the timeout ---------- */
  L.week = function (seed) {
    const r = L.rng(seed), out = [];
    const kinds = [
      ['A dropped packet', 1, 3], ['A long clean-up pause', 4, 9], ['Backup job hogging the disk', 7, 16],
      ['Traffic spike', 10, 24], ['Switch reboot', 14, 34]
    ];
    for (let i = 0; i < 9; i++) {
      const k = kinds[Math.min(4, Math.floor(r() * r() * 7))];
      out.push({ why: k[0], len: Math.round(k[1] + r() * (k[2] - k[1])), dead: false });
    }
    out.splice(4 + Math.floor(r() * 5), 0, { why: 'The leader really died', len: Infinity, dead: true });
    return out;
  };
  // a switch takes switchCost seconds, and the new leader is slow for another `warm` seconds while its caches fill
  L.judgeTimeout = function (week, timeout, switchCost, warm) {
    const res = week.map((e) => {
      if (e.dead) return { fired: true, needed: true, down: timeout + switchCost + warm };
      if (e.len > timeout) return { fired: true, needed: false, down: timeout + switchCost + warm };
      return { fired: false, needed: false, down: e.len };
    });
    return {
      each: res, falseAlarms: res.filter((x) => x.fired && !x.needed).length,
      realDown: timeout + switchCost, total: res.reduce((s, x) => s + x.down, 0)
    };
  };

  /* ---------- succession ---------- */
  // oldPos: last id the old leader handed out; cand.pos: last id the candidate has
  L.succession = function (oldPos, candPos, newWrites, oldBack, extraOnOld) {
    const lost = []; for (let i = candPos + 1; i <= oldPos; i++) lost.push(i);
    const reused = []; for (let i = candPos + 1; i <= candPos + newWrites; i++) if (i <= oldPos) reused.push(i);
    const split = oldBack === 'ignore' ? extraOnOld : 0;
    return { lost, reused, split };
  };

  /* ---------- replication log formats ---------- */
  function applyStmt(db, st, env) {
    db = db.map((r) => Object.assign({}, r));
    const fx = [];
    if (st === 'now') db.push({ id: 4, dish: 'plum pie', serves: 8, at: env.clock });
    if (st === 'rand') db.forEach((r) => { r.table = 1 + Math.floor(env.rand() * 6); });
    if (st === 'plain') db.forEach((r) => { if (r.dish === 'dal') r.serves -= 2; });
    if (st === 'limit') { const i = env.order === 'asc' ? 0 : db.length - 1; db.splice(i, 1); }
    if (st === 'trigger') { db.push({ id: 4, dish: 'corn salad', serves: 5, at: '18:00:00' }); fx.push('text message to the cook'); }
    return { db, fx };
  }
  L.logLab = function (st, format, newer) {
    const base = [{ id: 1, dish: 'dal', serves: 10, at: '17:20:11' }, { id: 2, dish: 'flatbread', serves: 12, at: '17:31:40' }, { id: 3, dish: 'beet dip', serves: 6, at: '17:44:02' }];
    if (st === 'rand') base.forEach((r) => { r.table = 0; });
    const lead = applyStmt(base, st, { clock: '18:00:00', rand: L.rng(7), order: 'asc' });
    let fol, note = 'same';
    if (format === 'statement') fol = applyStmt(base, st, { clock: '18:00:03', rand: L.rng(11), order: 'desc' });
    else if (format === 'frozen') {
      // the leader swaps clock and random calls for the values it got; row order and side effects are still the replica's own
      fol = applyStmt(base, st, { clock: '18:00:00', rand: L.rng(7), order: 'desc' });
    } else if (format === 'wal') {
      if (newer) return { base, lead, fol: { db: base, fx: [] }, refused: true, same: false };
      fol = { db: lead.db.map((r) => Object.assign({}, r)), fx: [] };
    } else fol = { db: lead.db.map((r) => Object.assign({}, r)), fx: [] };
    const same = JSON.stringify(fol.db) === JSON.stringify(lead.db);
    if (fol.fx.length) note = 'sidefx';
    return { base, lead, fol, same, note, refused: false };
  };
  L.rowDiff = function (a, b) {
    const out = [];
    b.forEach((r) => { const o = a.find((x) => x.id === r.id); if (!o) out.push({ op: 'insert', row: r }); else if (JSON.stringify(o) !== JSON.stringify(r)) { const ch = {}; Object.keys(r).forEach((k) => { if (o[k] !== r[k]) ch[k] = r[k]; }); out.push({ op: 'update', id: r.id, set: ch }); } });
    a.forEach((r) => { if (!b.find((x) => x.id === r.id)) out.push({ op: 'delete', id: r.id }); });
    return out;
  };

  /* ---------- leader topologies ---------- */
  // links: [[a,b],...] directed. Every message carries the ids of the nodes it has passed through, and a node drops what it has already had.
  // A leader forwards what is new to it, unless everybody is wired to everybody: then each one only sends its own writes.
  L.spread = function (n, links, start, dead) {
    const got = {}; got[start] = 0; const direct = links.length === n * (n - 1);
    let wave = [{ at: start, tag: [start] }], hop = 0, sent = 0, ignored = 0; const steps = [];
    while (wave.length && hop < 20) {
      hop++; const next = [], step = [];
      wave.forEach((m) => {
        links.forEach(([a, b]) => {
          if (a !== m.at) return;
          sent++;
          if (dead.includes(b)) { step.push({ a, b, r: 'dead' }); return; }
          if (m.tag.includes(b) || b in got) { ignored++; step.push({ a, b, r: 'dup' }); return; }
          got[b] = hop; step.push({ a, b, r: 'new' }); if (!direct) next.push({ at: b, tag: m.tag.concat(b) });
        });
      });
      if (step.length) steps.push(step); wave = next;
    }
    const alive = []; for (let i = 0; i < n; i++) if (!dead.includes(i)) alive.push(i);
    const missed = alive.filter((i) => !(i in got));
    return { got, steps, sent, ignored, direct, missed, hops: Math.max.apply(null, Object.values(got)) };
  };
  L.presetLinks = function (kind, n) {
    const l = [];
    if (kind === 'ring') for (let i = 0; i < n; i++) l.push([i, (i + 1) % n]);
    if (kind === 'star') for (let i = 1; i < n; i++) { l.push([0, i]); l.push([i, 0]); }
    if (kind === 'all') for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) l.push([i, j]);
    return l;
  };
  // which single failures would cut some pair of the remaining leaders off from each other?
  L.weakSpots = function (n, links) {
    const weak = [];
    for (let d = 0; d < n; d++) for (let s = 0; s < n; s++) if (s !== d && L.spread(n, links, s, [d]).missed.length) { weak.push(d); break; }
    return weak;
  };

  /* ---------- text merging ---------- */
  // One edited string against its base, as character operations.
  L.diffOps = function (base, next, site) {
    let p = 0; while (p < base.length && p < next.length && base[p] === next[p]) p++;
    let s = 0; while (s < base.length - p && s < next.length - p && base[base.length - 1 - s] === next[next.length - 1 - s]) s++;
    const ops = [];
    for (let i = 0; i < base.length - p - s; i++) ops.push({ t: 'del', i: p, site });
    const add = next.slice(p, next.length - s);
    for (let i = 0; i < add.length; i++) ops.push({ t: 'ins', i: p + i, c: add[i], site });
    return ops;
  };
  L.applyOps = function (text, ops) {
    const a = text.split('');
    ops.forEach((o) => { if (!o) return; if (o.t === 'ins') a.splice(Math.min(o.i, a.length), 0, o.c); else if (o.i < a.length) a.splice(o.i, 1); });
    return a.join('');
  };
  L.xform = function (a, b) { // a rewritten to run after b
    if (!a || !b) return a;
    const o = Object.assign({}, a);
    if (b.t === 'ins') { if (b.i < a.i || (b.i === a.i && (a.t === 'del' || b.site < a.site))) o.i++; }
    else { if (b.i < a.i) o.i--; else if (b.i === a.i && a.t === 'del') return null; }
    return o;
  };
  L.xformLists = function (A, B) {
    let bs = B.slice(); const outA = [];
    A.forEach((a) => { const nb = []; bs.forEach((b) => { const a2 = L.xform(a, b), b2 = L.xform(b, a); nb.push(b2); a = a2; }); outA.push(a); bs = nb; });
    return { A: outA, B: bs };
  };
  L.otMerge = function (base, a, b) {
    const A = L.diffOps(base, a, 'A'), B = L.diffOps(base, b, 'B');
    const x = L.xformLists(A, B);
    return { A, B, A2: x.A, B2: x.B, atA: L.applyOps(a, x.B), atB: L.applyOps(b, x.A), naiveA: L.applyOps(a, B), naiveB: L.applyOps(b, A) };
  };
  // A small sequence CRDT: every character has a permanent id and remembers its left neighbour.
  L.seqNew = (base) => base.split('').map((c, i) => ({ id: [i + 1, ''], c, after: i ? [i, ''] : null, gone: false }));
  const idEq = (x, y) => (x === null || y === null ? x === y : x[0] === y[0] && x[1] === y[1]);
  const idGt = (x, y) => x[0] > y[0] || (x[0] === y[0] && x[1] > y[1]);
  L.idStr = (id) => (id === null ? 'start' : id[0] + (id[1] || ''));
  L.seqText = (seq) => seq.filter((e) => !e.gone).map((e) => e.c).join('');
  L.seqLocal = function (seq, ops, site) {
    seq = seq.map((e) => Object.assign({}, e)); const msgs = [];
    let clock = seq.reduce((m, e) => Math.max(m, e.id[0]), 0);
    ops.forEach((o) => {
      const live = seq.filter((e) => !e.gone);
      if (o.t === 'del') { const e = live[o.i]; e.gone = true; msgs.push({ t: 'del', id: e.id, c: e.c }); }
      else { const after = o.i ? live[o.i - 1].id : null; const m = { t: 'ins', id: [++clock, site], after, c: o.c }; L.seqApply(seq, m); msgs.push(m); }
    });
    return { seq, msgs };
  };
  L.seqApply = function (seq, m) {
    if (m.t === 'del') { const e = seq.find((x) => idEq(x.id, m.id)); if (e) e.gone = true; return; }
    if (seq.find((x) => idEq(x.id, m.id))) return;
    let p = m.after === null ? 0 : seq.findIndex((x) => idEq(x.id, m.after)) + 1;
    while (p < seq.length && idGt(seq[p].id, m.id)) p++;
    seq.splice(p, 0, { id: m.id, c: m.c, after: m.after, gone: false });
  };
  L.crdtMerge = function (base, a, b) {
    const s = L.seqNew(base);
    const A = L.seqLocal(s, L.diffOps(base, a, 'A'), 'a'), B = L.seqLocal(s, L.diffOps(base, b, 'B'), 'b');
    const atA = A.seq, atB = B.seq; const mA = A.msgs, mB = B.msgs;
    mB.forEach((m) => L.seqApply(atA, m)); mA.forEach((m) => L.seqApply(atB, m));
    return { mA, mB, seq: atA, atA: L.seqText(atA), atB: L.seqText(atB) };
  };

  /* ---------- clean-up scripts on two leaders, and a rule across rows ---------- */
  L.tidy = (rule, a, b) => (rule === 'max' ? [Math.max(a, b), Math.max(a, b)] : rule === 'avg' ? [Math.ceil((a + b) / 2), Math.floor((a + b) / 2)] : [a, b]);
  // every leader checks base + its own newcomer; a single leader checks the second one against the first
  L.fuse = function (base, limit, a, b, single) {
    const okA = base + a <= limit, okB = base + b + (single && okA ? a : 0) <= limit, total = base + (okA ? a : 0) + (okB ? b : 0);
    return { total, blown: total > limit, refused: !okB };
  };

  /* ---------- sets, counters ---------- */
  L.unionMerge = (a, b) => a.concat(b.filter((x) => !a.includes(x)));
  L.trackedMerge = function (base, a, b) { // keeps additions, honours removals either side made
    const gone = base.filter((x) => !a.includes(x) || !b.includes(x));
    return { list: L.unionMerge(a, b).filter((x) => !gone.includes(x)), gone };
  };
  L.counterMerge = (base, a, b) => ({ lww: Math.max(a, b), right: base + (a - base) + (b - base) });

  /* ---------- quorums ---------- */
  L.choose = function (n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  // chance that r random replicas all miss a write that reached exactly w of n
  L.staleOdds = (n, w, r) => L.choose(n - w, r) / L.choose(n, r);
  L.combos = function (list, k) {
    if (k === 0) return [[]]; if (list.length < k) return [];
    const [h, ...t] = list; return L.combos(t, k - 1).map((c) => [h].concat(c)).concat(L.combos(t, k));
  };
  L.readAll = function (nodes, r) { // every possible quorum read and what it returns; nodes: [{v, ts, up}]
    const up = nodes.map((x, i) => i).filter((i) => nodes[i].up !== false);
    return L.combos(up, r).map((set) => ({ set, val: set.reduce((m, i) => (nodes[i].ts > nodes[m].ts ? i : m), set[0]) })).map((x) => ({ set: x.set, v: nodes[x.val].v, ts: nodes[x.val].ts }));
  };

  /* ---------- tail latency: one leader against the fastest r of n ---------- */
  L.latencyRun = function (o) { // {n, r, slow: x factor on node 0, count, seed}
    const rnd = L.rng(o.seed);
    const one = () => { const u = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2831853 * rnd()); let ms = 6 * Math.exp(0.45 * u); if (rnd() < 0.015) ms += 60 + 90 * rnd(); return ms; };
    const lead = [], fast = [];
    for (let i = 0; i < o.count; i++) {
      const t = []; for (let k = 0; k < o.n; k++) t.push(one() * (k === 0 ? o.slow : 1));
      lead.push(t[0]); fast.push(t.slice().sort((a, b) => a - b)[o.r - 1]);
    }
    const pc = (a, p) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
    return { lead, fast, p50: [pc(lead, 0.5), pc(fast, 0.5)], p99: [pc(lead, 0.99), pc(fast, 0.99)] };
  };

  /* ---------- consistency levels over three regions with three replicas each ---------- */
  L.regionWrite = function (level, cut) { // cut: index of an unreachable region or -1; local region is 0
    const oneWay = [1, 80, 115], replicas = [];
    for (let g = 0; g < 3; g++) for (let i = 0; i < 3; i++) if (g !== cut) replicas.push({ g, t: g === 0 ? 2 : 2 * oneWay[g] + (i ? 2 : 0) });
    replicas.sort((a, b) => a.t - b.t);
    let ms = null;
    if (level === 'local') { const l = replicas.filter((x) => x.g === 0); if (l.length >= 2) ms = l[1].t; }
    if (level === 'global') { if (replicas.length >= 5) ms = replicas[4].t; }
    if (level === 'each') { let worst = 0, ok = true; for (let g = 0; g < 3; g++) { const l = replicas.filter((x) => x.g === g); if (l.length < 2) ok = false; else worst = Math.max(worst, l[1].t); } ms = ok ? worst : null; }
    return { ms, crossSmart: cut > 0 ? 1 : 2, crossNaive: cut > 0 ? 3 : 6 };
  };

  // Mina writes in region 0, somebody reads in region `at` before background copying is done. Tries every pair of confirming groups.
  L.farRead = function (writeLevel, readLevel, at) {
    const all = [0, 1, 2, 3, 4, 5, 6, 7, 8], pairOf = (g) => L.combos([g * 3, g * 3 + 1, g * 3 + 2], 2), rtt = [[2, 160, 230], [160, 2, 250], [230, 250, 2]];
    const each = () => [].concat.apply([], pairOf(0).map((a) => [].concat.apply([], pairOf(1).map((b) => pairOf(2).map((c) => a.concat(b, c))))));
    const sets = (lv, g) => (lv === 'local' ? pairOf(g) : lv === 'global' ? L.combos(all, 5) : each());
    const near = (list, g) => list.map((s) => [s, s.reduce((m, k) => m + rtt[g][Math.floor(k / 3)], 0)]).sort((a, b) => a[1] - b[1])[0][0];
    const W = sets(writeLevel, 0), R = sets(readLevel, at); let miss = 0, bad = null;
    W.forEach((w) => R.forEach((r) => { if (!r.some((k) => w.includes(k))) { miss++; bad = bad || [w, r]; } }));
    const pick = bad || [near(W, 0), near(R, at)], far = (s, g) => Math.max.apply(null, s.map((k) => rtt[g][Math.floor(k / 3)]));
    return { miss: miss / (W.length * R.length), write: pick[0], unlucky: pick[1], writeMs: far(near(W, 0), 0), readMs: far(near(R, at), at) };
  };

  /* ---------- an object store as the place where writes land ---------- */
  // how: wait (confirm after the upload), log (confirm from a fast log), memory; ms: batching window; 100 ms per upload, 5 dollars per million
  L.commitPlan = function (how, ms, nodes) {
    const put = 100, cost = 1000 / ms * 2592000 * nodes * 5 / 1e6;
    return { wait: how === 'wait' ? ms / 2 + put : how === 'log' ? 3 : 1, cost, lose: how === 'memory' ? ms + put : 0 };
  };
  // two servers look at a note and then write to it; times are when the store answers the look and receives the write
  L.leaseRace = function (p, z, conditional) {
    const zivTried = z.look < p.write;
    if (!zivTried) return { pim: true, ziv: false, note: 'pim', zivTried };
    const pFirst = p.write <= z.write;
    if (conditional) return { pim: pFirst, ziv: !pFirst, note: pFirst ? 'pim' : 'ziv', zivTried };
    return { pim: true, ziv: true, note: pFirst ? 'ziv' : 'pim', zivTried };
  };

  /* ---------- who knew what ---------- */
  // events: [{id, lane, t}], msgs: [{from, to}] by event id. Vector clocks, then compare.
  L.clocks = function (events, msgs, lanes) {
    const evs = events.slice().sort((a, b) => a.t - b.t), cur = Array.from({ length: lanes }, () => Array(lanes).fill(0)), vc = {};
    evs.forEach((e) => {
      const c = cur[e.lane]; msgs.filter((m) => m.to === e.id).forEach((m) => { const s = vc[m.from]; if (s) s.forEach((v, i) => { c[i] = Math.max(c[i], v); }); });
      c[e.lane]++; vc[e.id] = c.slice();
    });
    return vc;
  };
  L.cmp = function (a, b) {
    const le = a.every((v, i) => v <= b[i]), ge = a.every((v, i) => v >= b[i]);
    return le && ge ? 'same' : le ? 'before' : ge ? 'after' : 'concurrent';
  };

  // One server, one key, one version number.
  L.keyServer = function () {
    const s = { ver: 0, vals: [], hist: [] };
    s.read = () => ({ ver: s.ver, vals: s.vals.map((x) => ({ v: x.v, ver: x.ver })) });
    s.write = function (v, based, who) {
      s.ver++;
      const over = based === null ? [] : s.vals.filter((x) => x.ver <= based);
      s.vals = s.vals.filter((x) => !over.includes(x)).concat([{ v, ver: s.ver }]);
      s.hist.push({ ver: s.ver, who, v, over: over.map((x) => x.ver), based });
      return s.read();
    };
    return s;
  };

  // Several replicas, no leader. A sibling = {v, dot:[replica, n], seen:[...]}.
  L.vvCluster = function (n) {
    const c = { n, reps: Array.from({ length: n }, () => ({ count: 0, sibs: [], seen: Array(n).fill(0) })) };
    const covers = (seen, dot) => seen[dot[0]] >= dot[1];
    const join = (a, b) => a.map((v, i) => Math.max(v, b[i]));
    c.read = (i) => ({ vals: c.reps[i].sibs.map((s) => s.v), ctx: c.reps[i].seen.slice() });
    c.write = function (i, v, ctx) {
      const r = c.reps[i]; r.count = Math.max(r.count, r.seen[i]) + 1;
      const dot = [i, r.count], seen = ctx ? ctx.slice() : Array(n).fill(0);
      r.sibs = r.sibs.filter((s) => !covers(seen, s.dot)); r.sibs.push({ v, dot, seen });
      r.seen = join(r.seen, seen); r.seen[i] = r.count;
      return { dot, seen };
    };
    c.sync = function (i, j) {
      const a = c.reps[i], b = c.reps[j], key = (s) => s.dot.join('.');
      const keep = (mine, other) => mine.sibs.filter((s) => other.sibs.some((o) => key(o) === key(s)) || !covers(other.seen, s.dot));
      const A = keep(a, b), B = keep(b, a), all = A.concat(B.filter((s) => !A.some((o) => key(o) === key(s))));
      const seen = join(a.seen, b.seen);
      all.sort((x, y) => (key(x) < key(y) ? -1 : 1));
      a.sibs = all.slice(); b.sibs = all.slice(); a.seen = seen.slice(); b.seen = seen.slice();
    };
    return c;
  };

  root.Logic = L;
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
