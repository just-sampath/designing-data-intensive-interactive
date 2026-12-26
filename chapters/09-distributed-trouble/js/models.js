/* Pure simulation logic for every room. No DOM in here. */
(function (root) {
  'use strict';

  /** Small seeded random generator, so any run can be repeated from its seed. */
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : 0);
  function pct(list, p) {
    if (!list.length) return 0;
    const s = list.slice().sort((x, y) => x - y);
    return s[Math.min(s.length - 1, Math.floor(p * s.length))];
  }
  function gauss(r) {
    const u = Math.max(1e-9, r());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  }

  /* 1. Front hall: one job that needs several rooms, repeated. */
  function dinner(opts) {
    const r = rng(opts.seed);
    const out = [];
    for (let k = 0; k < opts.runs; k++) {
      let done = 0;
      let heard = true;
      let why = '';
      for (let i = 0; i < opts.rooms; i++) {
        const x = r();
        if (x < opts.p * 0.4) { heard = false; why = 'request lost'; break; }
        if (x < opts.p * 0.7) { heard = false; why = 'room stopped'; break; }
        done++;
        if (x < opts.p) { heard = false; why = 'reply lost'; break; }
      }
      const kind = heard ? 'ok' : done === 0 ? 'none' : done === opts.rooms ? 'silent' : 'half';
      out.push({ done, heard, why, kind });
    }
    return out;
  }
  const oddsPerDay = (perSecond, oneIn) => (perSecond * 86400) / oneIn;

  /* 2. Corridor: what happened, and what a retry does. */
  const SILENCES = {
    reqLost:   { first: 0, retry: 1, later: false },
    queued:    { first: 1, retry: 1, later: true },
    crashed:   { first: 0, retry: 0, later: false },
    paused:    { first: 1, retry: 1, later: true },
    replyLost: { first: 1, retry: 1, later: false },
    replyLate: { first: 1, retry: 1, later: false }
  };
  function retry(cause, again, key) {
    const s = SILENCES[cause];
    let times = s.first + (again ? s.retry : 0);
    if (key) times = Math.min(1, times);
    return times;
  }
  /* The note climbs through five places. Power is cut in the far room after "cut" steps. */
  function ackLadder(cut) {
    return {
      left: cut >= 1,
      kernel: cut >= 2,
      ack: cut >= 3,
      handled: cut >= 4,
      reply: cut >= 5,
      senderKnows: cut >= 5 ? 'done' : cut >= 3 ? 'delivered, nothing more' : 'nothing'
    };
  }

  /* 3. Corridors between rooms. up[i][j] is true when i can be heard by j. */
  function corridors(n) {
    return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i !== j));
  }
  function survey(up) {
    const n = up.length;
    const both = (i, j) => up[i][j] && up[j][i];
    const silentTo = up.map((_, j) => up.map((_, i) => i).filter((i) => i !== j && !up[i][j]));
    const oneWay = [];
    const cut = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (up[i][j] !== up[j][i]) oneWay.push(up[i][j] ? [i, j] : [j, i]);
      if (!up[i][j] && !up[j][i]) cut.push([i, j]);
    }
    const seen = Array(n).fill(-1);
    const groups = [];
    for (let i = 0; i < n; i++) {
      if (seen[i] >= 0) continue;
      const g = [i];
      seen[i] = groups.length;
      for (let k = 0; k < g.length; k++) for (let j = 0; j < n; j++) {
        if (seen[j] < 0 && (up[g[k]][j] || up[j][g[k]])) { seen[j] = groups.length; g.push(j); }
      }
      groups.push(g.sort((a, b) => a - b));
    }
    let bent = null;
    for (let b = 0; b < n && !bent; b++) for (let a = 0; a < n && !bent; a++) for (let c = a + 1; c < n; c++) {
      if (a === b || c === b) continue;
      if (both(a, b) && both(b, c) && !both(a, c)) { bent = [a, b, c]; break; }
    }
    const mute = [];
    for (let i = 0; i < n; i++) {
      const others = up.map((_, j) => j).filter((j) => j !== i);
      if (others.every((j) => !up[i][j]) && others.every((j) => up[j][i])) mute.push(i);
    }
    return { silentTo, oneWay, cut, groups, split: groups.length > 1, bent, mute };
  }
  const BELLS = {
    crash:   { own: { rst: 'yes', script: 'yes', port: 'no', icmp: 'no' }, cloud: { rst: 'yes', script: 'yes', port: 'na', icmp: 'no' }, net: { rst: 'yes', script: 'na', port: 'na', icmp: 'no' } },
    power:   { own: { rst: 'no', script: 'no', port: 'yes', icmp: 'maybe' }, cloud: { rst: 'no', script: 'no', port: 'na', icmp: 'maybe' }, net: { rst: 'no', script: 'na', port: 'na', icmp: 'maybe' } },
    cable:   { own: { rst: 'no', script: 'no', port: 'yes', icmp: 'maybe' }, cloud: { rst: 'no', script: 'no', port: 'na', icmp: 'maybe' }, net: { rst: 'no', script: 'na', port: 'na', icmp: 'maybe' } },
    pause:   { own: { rst: 'no', script: 'no', port: 'no', icmp: 'no' }, cloud: { rst: 'no', script: 'no', port: 'na', icmp: 'no' }, net: { rst: 'no', script: 'na', port: 'na', icmp: 'no' } }
  };

  /* 4. Timeouts. Round trips are log-normal with the odd long spike. */
  function trips(seed, n, busy) {
    const r = rng(seed);
    const list = [];
    for (let i = 0; i < n; i++) {
      let ms = Math.exp(Math.log(busy ? 95 : 38) + gauss(r) * (busy ? 0.55 : 0.32));
      if (r() < (busy ? 0.045 : 0.012)) ms += 120 + r() * 620;
      list.push(ms);
    }
    return list;
  }
  function judgeTimeout(list, timeout, beat) {
    const wrong = list.filter((ms) => ms > timeout).length;
    return { wrong, rate: wrong / list.length, notice: beat + timeout };
  }
  /* A night of heartbeats: calm, then busy, then calm. Compare a fixed wait with one that learns. */
  function night(seed, fixed, kDev) {
    const r = rng(seed);
    let srtt = 40;
    let dev = 12;
    const rows = [];
    let fixedWrong = 0;
    let learnWrong = 0;
    for (let i = 0; i < 160; i++) {
      const busy = i >= 55 && i < 115;
      const ramp = busy ? Math.min(1, (i - 54) / 14) : i >= 115 ? Math.max(0, 1 - (i - 114) / 12) : 0;
      let ms = Math.exp(Math.log(38 + 140 * ramp) + gauss(r) * 0.22);
      if (r() < 0.012) ms += 260;
      const wait = srtt + kDev * dev;
      const fw = ms > fixed;
      const lw = ms > wait;
      if (fw) fixedWrong++;
      if (lw) learnWrong++;
      rows.push({ ms, wait, fw, lw });
      const err = Math.abs(ms - srtt);
      dev = 0.75 * dev + 0.25 * err;
      srtt = 0.875 * srtt + 0.125 * ms;
    }
    return { rows, fixedWrong, learnWrong, meanWait: mean(rows.map((x) => x.wait)) };
  }
  /* Probability-based suspicion: how surprising is a silence of t ms given recent beats? */
  function phi(t, avg, sd) {
    const z = (t - avg) / Math.max(1, sd);
    const later = 1 / (1 + Math.exp(1.5976 * z + 0.070566 * z * z * z));
    return -Math.log10(Math.max(1e-12, later));
  }
  /* Shared work moves to the survivors whenever a slow room is written off. */
  function cascade(opts) {
    const cap = 100;
    const base = 40;
    const alive = Array(opts.n).fill(true);
    const total = (opts.load / 100) * cap * opts.n;
    const steps = [];
    let hiccup = opts.hiccup;
    for (let round = 0; round < 12; round++) {
      const up = alive.filter(Boolean).length;
      const share = up ? total / up : 0;
      const rooms = alive.map((ok, i) => {
        if (!ok) return { ok: false, use: 0, ms: 0 };
        const use = Math.min(1.5, (share + (i === 0 ? hiccup : 0)) / cap);
        const ms = use >= 0.985 ? 9999 : base / (1 - use);
        return { ok: true, use, ms };
      });
      const failing = rooms.map((x, i) => (x.ok && x.ms > opts.timeout ? i : -1)).filter((i) => i >= 0);
      steps.push({ rooms, failing, share });
      if (!failing.length) break;
      failing.forEach((i) => { alive[i] = false; });
      hiccup = 0;
      if (!alive.some(Boolean)) { steps.push({ rooms: alive.map(() => ({ ok: false, use: 0, ms: 0 })), failing: [], share: 0 }); break; }
    }
    return { steps, left: alive.filter(Boolean).length };
  }

  /* 5. Stair: three doors feed one step per tick. */
  function Stair(opts) {
    const r = rng(opts.seed);
    const q = [];
    const s = { tick: 0, served: 0, dropped: 0, waits: [], q, sent: 0 };
    const burst = [0, 0, 0];
    s.step = function (load, cap, neighbour) {
      const perDoor = load / 3;
      const arrived = [];
      for (let d = 0; d < 3; d++) {
        /* Each door sends in short bursts, average "perDoor" per tick. */
        if (burst[d] <= 0 && r() < perDoor / (perDoor + 3 * (1 - perDoor))) burst[d] = 1 + Math.floor(r() * 5);
        if (burst[d] > 0) { burst[d]--; arrived.push(d); }
      }
      if (neighbour && s.tick % 60 < 14) arrived.push(3);
      for (const d of arrived) {
        s.sent++;
        if (q.length >= cap) { s.dropped++; continue; }
        q.push({ door: d, at: s.tick, id: s.sent });
      }
      let out = null;
      if (q.length) { out = q.shift(); s.served++; s.waits.push(s.tick - out.at); }
      s.tick++;
      return { arrived, out };
    };
    return s;
  }
  function stairStats(load, cap, neighbour, seed) {
    const s = Stair({ seed: seed || 7 });
    for (let i = 0; i < 6000; i++) s.step(load, cap, neighbour);
    return { avg: mean(s.waits), p99: pct(s.waits, 0.99), drop: s.dropped / Math.max(1, s.sent), busy: s.served / s.tick };
  }
  /* A tune of notes, one every 100 ms, each worthless after its moment. */
  function tune(opts) {
    const r = rng(opts.seed);
    const notes = [];
    let clear = 0;
    for (let i = 0; i < opts.n; i++) {
      const sent = i * 100;
      const lost = r() < opts.loss;
      let arrive = sent + 35 + r() * 20;
      if (opts.mode === 'tcp') {
        if (lost) arrive += 260;
        arrive = Math.max(arrive, clear);
        clear = arrive;
      }
      const gone = opts.mode === 'udp' && lost;
      const due = sent + 80;
      notes.push({ i, lost, gone, late: gone ? 0 : Math.max(0, Math.round(arrive - due)), arrive });
    }
    /* The stream player pauses until the next note is in, so lateness piles up. */
    let shift = 0;
    notes.forEach((x) => { if (opts.mode === 'tcp') { shift = Math.max(shift, x.late); x.play = x.i * 100 + 80 + shift; } else x.play = x.i * 100 + 80; });
    return { notes, gaps: notes.filter((x) => x.gone).length, behind: opts.mode === 'tcp' ? shift : 0 };
  }

  /* 6. One wire, eight slots per tick. */
  function wire(opts) {
    const SLOTS = 8;
    const T = opts.ticks || 40;
    const r = rng(opts.seed);
    const work = [];
    for (let c = 1; c <= opts.senders; c++) {
      let t = Math.floor(r() * 9);
      while (t < T - 6) { work.push({ c, t, size: 6 + Math.floor(r() * 11) }); t += 13 + Math.floor(r() * 12); }
    }
    work.sort((a, b) => a.t - b.t);
    const grid = [];
    const voiceWait = [];
    const finish = [];
    let refused = 0;
    let admitted = opts.senders;
    if (opts.mode === 'reserved') {
      admitted = Math.min(opts.senders, Math.floor((SLOTS - 1) / opts.each));
      refused = opts.senders - admitted;
      const queues = {};
      for (let t = 0; t < T; t++) {
        const row = Array(SLOTS).fill(-1);
        row[0] = 0;
        voiceWait.push(0);
        for (let c = 1; c <= admitted; c++) {
          work.filter((w) => w.c === c && w.t === t).forEach((w) => { (queues[c] = queues[c] || []).push({ left: w.size, t }); });
          for (let k = 0; k < opts.each; k++) {
            const slot = 1 + (c - 1) * opts.each + k;
            const j = (queues[c] || [])[0];
            if (j) { row[slot] = c; j.left--; if (!j.left) { finish.push(t - j.t + 1); queues[c].shift(); } } else row[slot] = -2;
          }
        }
        grid.push(row);
      }
    } else {
      const q = [];
      const left = {};
      let id = 0;
      for (let t = 0; t < T; t++) {
        work.filter((w) => w.t === t).forEach((w) => { id++; left[id] = { left: w.size, t }; for (let k = 0; k < w.size; k++) q.push({ c: w.c, id, t }); });
        q.push({ c: 0, id: 0, t });
        const row = Array(SLOTS).fill(-1);
        for (let k = 0; k < SLOTS && q.length; k++) {
          const p = q.shift();
          row[k] = p.c;
          if (p.c === 0) voiceWait.push(t - p.t);
          else { const j = left[p.id]; j.left--; if (!j.left) finish.push(t - j.t + 1); }
        }
        grid.push(row);
      }
    }
    const used = sum(grid.map((row) => row.filter((x) => x >= 0).length));
    return { grid, used: used / (T * SLOTS), voiceMax: Math.max(0, ...voiceWait), fileAvg: mean(finish), refused, admitted };
  }

  /* 7. Clocks. */
  const driftError = (ppm, seconds) => (ppm / 1e6) * seconds;
  function kettle(kind, real) {
    const shift = { none: 0, back: -9, fwd: 7, leap: -1, slew: 0, dst: 3600, pause: 0 }[kind];
    const slew = kind === 'slew' ? 0.0005 * real : 0;
    return { wall: real + shift + slew, mono: real + slew, real };
  }
  function askTime(offset, out, back) {
    const t0 = 0;
    const t1 = out + offset;
    const t2 = t1;
    const t3 = out + back;
    const guess = ((t1 - t0) + (t2 - t3)) / 2;
    return { guess, error: guess - offset, bound: (out + back) / 2 };
  }

  /* 8. Guest book. writes: [{t, room, text}] in true time order. */
  function guestBook(writes, skew, delay, rule) {
    const w = writes.map((x, i) => ({ ...x, i }));
    w.forEach((x, i) => {
      x.saw = w.slice(0, i).filter((y) => y.room === x.room || y.t + delay <= x.t).map((y) => y.i);
      x.before = new Set(x.saw);
      x.saw.forEach((j) => w[j].before.forEach((k) => x.before.add(k)));
      const wall = x.t + (skew[x.room] || 0);
      const seenMax = Math.max(-Infinity, ...[...x.before].map((j) => w[j].stamp));
      if (rule === 'wall') x.stamp = wall;
      else if (rule === 'bump') x.stamp = Math.max(wall, seenMax + 1);
      else x.stamp = Math.max(0, seenMax) + 1;
    });
    const heads = w.filter((x) => !w.some((y) => y.before.has(x.i)));
    let keep = null;
    w.forEach((x) => { if (!keep || x.stamp > keep.stamp || (x.stamp === keep.stamp && x.room > keep.room)) keep = x; });
    const kept = rule === 'vector' ? heads : keep ? [keep] : [];
    const wronged = rule === 'vector' ? [] : w.filter((x) => keep && x.before.has(keep.i));
    const dropped = rule === 'vector' ? [] : heads.filter((x) => keep && x.i !== keep.i && !x.before.has(keep.i));
    return { writes: w, kept, heads, wronged, dropped };
  }

  /* 9. Fog: a clock reading as a range. */
  const fogWidth = (o) => o.source + o.trip / 2 + driftError(o.ppm, o.since) * 1000;
  function commitWait(opts) {
    const r = rng(opts.seed);
    let wrong = 0;
    const rows = [];
    for (let k = 0; k < opts.trials; k++) {
      const eA = (r() * 2 - 1) * opts.eps;
      const eB = (r() * 2 - 1) * opts.eps;
      const gap = 0.2 + r() * 2.5;
      const sA = eA + opts.eps;
      const seen = opts.wait ? 2 * opts.eps : 0;
      const tB = seen + gap;
      const sB = tB + eB + opts.eps;
      const bad = sB <= sA;
      if (bad) wrong++;
      rows.push({ sA, sB, bad });
    }
    return { wrong, rows, cost: opts.wait ? 2 * opts.eps : 0 };
  }

  /* 10. One job under a lease: take the key, work, check the time, write. Gaps: 0 before the work, 1 before the check, 2 before the write. */
  function leaseJob(o) {
    const LEASE = 20;
    let t = 0;                                     /* true seconds since the key was handed out */
    let asleep = null;
    /* A wall clock that is slow by "skew" reaches the end time that much later. A stopwatch started with the lease doesn't. */
    const believed = LEASE + (o.clock === 'wall' ? o.skew : 0);
    const nap = (gap) => { if (o.sleepAt === gap && o.sleep) { asleep = [t, t + o.sleep]; t += o.sleep; } };
    nap(0);
    const work = [t, t + o.work];
    t += o.work;
    nap(1);
    const checked = t;
    if (checked >= believed) return { t, expires: LEASE, believed, asleep, work, checked, wrote: null, safe: true };
    nap(2);
    return { t, expires: LEASE, believed, asleep, work, checked, wrote: t, safe: t < LEASE };
  }
  /* Three servers that stop for cleaning. Drain sends new work elsewhere first. */
  function cleaning(seed, drain, pause) {
    const r = rng(seed);
    const free = [0, 0, 0];
    const lat = [];
    const per = 1800;
    const from = (i, t) => { const p = i * (per / 3) + 200; const k = Math.floor((t - p) / per); return p + k * per; };
    const stopped = (i, t) => { const s = from(i, t); return t >= s && t < s + pause ? s + pause : 0; };
    let turn = 0;
    for (let k = 0; k < 6000; k++) {
      const t = k * 6;
      let i = turn++ % 3;
      if (drain) for (let j = 0; j < 3; j++) {
        const c = (i + j) % 3;
        const s = from(c, t + 60);
        if (!(t + 60 >= s && t < s + pause)) { i = c; break; }
      }
      let start = Math.max(t, free[i]);
      const s = stopped(i, start);
      if (s) start = s;
      const work = 5 + r() * 5;
      free[i] = start + work;
      lat.push(free[i] - t);
    }
    return { p50: pct(lat, 0.5), p99: pct(lat, 0.99), max: Math.max(...lat) };
  }

  /* 11. Votes. side[i] is a group number, up[i] false means out. */
  function votes(side, up, need) {
    const groups = {};
    side.forEach((g, i) => { (groups[g] = groups[g] || []).push(i); });
    return Object.keys(groups).map((g) => {
      const live = groups[g].filter((i) => up[i]);
      return { group: Number(g), rooms: groups[g], live, can: live.length >= need };
    });
  }

  /* 12. Key cabinet, two people, one ledger. Also used by the exhaustive search in the workshop. */
  const PEOPLE = ['latch', 'hinge'];
  function newHouse() {
    const p = () => ({ awake: true, believes: false, token: 0, tag: 0, locked: false });
    return { holder: null, issued: 0, latch: p(), hinge: p(), moths: [], ledger: { version: 0, top: 0, page: [] }, torn: false };
  }
  const copyHouse = (h) => JSON.parse(JSON.stringify(h));
  /** Returns {house, say, bad, tag} without changing the house passed in. */
  function act(h0, a, guard) {
    const h = copyHouse(h0);
    const p = a.who ? h[a.who] : null;
    const say = (code, extra) => ({ house: h, code, ...(extra || {}) });
    const land = (note) => {
      const L = h.ledger;
      const old = note.token < L.top;
      if (guard === 'token' && old) return say('refusedToken', { note, top: L.top });
      if (guard === 'cas' && note.tag !== L.version) {
        if (h.holder === note.who) h[note.who].tag = L.version;
        return say('refusedCas', { note, version: L.version });
      }
      L.version++;
      L.top = Math.max(L.top, note.token);
      L.page.push({ who: note.who, token: note.token, bad: old });
      if (h[note.who].token === note.token) h[note.who].tag = L.version;
      if (old) { h.torn = true; return say('torn', { note, bad: true }); }
      return say('wrote', { note });
    };
    switch (a.do) {
      case 'take':
        if (p.locked || !p.awake || h.holder) return say('no');
        h.issued++;
        h.holder = a.who;
        p.believes = true;
        p.token = h.issued;
        p.tag = h.ledger.version;
        return say('took', { token: h.issued });
      case 'sleep': if (!p.awake) return say('no'); p.awake = false; return say('slept');
      case 'wake': if (p.awake || p.locked) return say('no'); p.awake = true; return say(p.believes && h.holder !== a.who ? 'zombie' : 'woke');
      case 'write': if (!p.awake || !p.believes || p.locked) return say('no'); return land({ who: a.who, token: p.token, tag: p.tag });
      case 'slow': if (!p.awake || !p.believes || p.locked || h.moths.length >= 2) return say('no'); h.moths.push({ who: a.who, token: p.token, tag: p.tag }); return say('flying');
      case 'land': { if (!h.moths.length) return say('no'); const note = h.moths.splice(a.i || 0, 1)[0]; return land(note); }
      case 'expire': {
        if (!h.holder) return say('no');
        const was = h.holder;
        h.holder = null;
        if (h[was].awake) h[was].believes = false;
        return say('expired', { was, knows: h[was].awake });
      }
      case 'lockout': if (p.locked) return say('no'); p.locked = true; p.awake = false; return say('locked');
      default: return say('no');
    }
  }
  /* Five ledgers that each keep the write with the biggest stamp. A write counts once three have it. Readers ask "ask" of them. */
  function fiveLedgers(o) {
    const stamp = (token, clock) => (o.prefix ? token * 1000 + clock : clock);
    const hinge = { who: 'hinge', stamp: stamp(8, 41) };
    const latch = { who: 'latch', stamp: stamp(7, 73) };
    const shelf = o.hinge.map((_, i) => {
      let v = { who: 'nobody', stamp: 0 };
      if (o.hinge[i] && hinge.stamp > v.stamp) v = hinge;
      if (o.latch[i] && latch.stamp > v.stamp) v = latch;
      return v;
    });
    const enough = o.hinge.filter(Boolean).length >= 3;
    const reads = [];
    for (let bits = 1; bits < 1 << shelf.length; bits++) {
      const group = shelf.map((_, i) => i).filter((i) => (bits >> i) & 1);
      if (group.length === o.ask) reads.push({ group, got: group.map((i) => shelf[i]).reduce((a, b) => (b.stamp > a.stamp ? b : a)) });
    }
    const stale = reads.filter((x) => x.got.who !== 'hinge');
    return { shelf, enough, reads, stale, wrong: enough && stale.length > 0 };
  }

  /* 13. Dinner: a host whispers a plan (0 or 1) to guests, who compare notes and vote. */
  function table(o) {
    const g = o.guests;
    const told = o.told.slice(0, g);
    const says = (i, j) => (o.liar === i + 1 ? o.relay[i + '-' + j] : told[i]);
    const choice = told.map((v, j) => {
      const heard = [v];
      for (let i = 0; i < g; i++) if (i !== j) heard.push(says(i, j));
      const ones = heard.filter((x) => x === 1).length;
      if (ones * 2 === heard.length) return o.tie === 'host' ? v : 0;
      return ones * 2 > heard.length ? 1 : 0;
    });
    const honest = choice.map((_, i) => i).filter((i) => o.liar !== i + 1);
    const agree = honest.every((i) => choice[i] === choice[honest[0]]);
    const obey = o.liar === 0 || honest.every((i) => choice[i] === o.plan);
    return { choice, agree, obey, ok: agree && obey };
  }
  function everyLie(guests, tie) {
    let tried = 0;
    let broke = 0;
    let example = null;
    const byHost = [0, 0];
    for (let liar = 0; liar <= guests; liar++) for (let plan = 0; plan < 2; plan++) {
      const slots = liar === 0 ? guests : guests - 1;
      for (let bits = 0; bits < 1 << slots; bits++) {
        const told = Array(guests).fill(plan);
        const relay = {};
        if (liar === 0) for (let k = 0; k < guests; k++) told[k] = (bits >> k) & 1;
        else { let k = 0; for (let j = 0; j < guests; j++) if (j !== liar - 1) relay[(liar - 1) + '-' + j] = (bits >> k++) & 1; }
        const setup = { guests, liar, plan, told, relay, tie };
        tried++;
        if (!table(setup).ok) { broke++; byHost[liar === 0 ? 0 : 1]++; example = example || setup; }
      }
    }
    return { tried, broke, host: byHost[0], guest: byHost[1], example };
  }
  /* Pick the time range that the most sources agree on. */
  function agreeRange(sources) {
    const edges = [];
    sources.forEach((s) => { edges.push([s.at - s.err, 1]); edges.push([s.at + s.err, -1]); });
    edges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    let n = 0;
    let best = 0;
    let lo = 0;
    let hi = 0;
    edges.forEach(([x, d], i) => { n += d; if (n > best) { best = n; lo = x; hi = edges[i + 1] ? edges[i + 1][0] : x; } });
    const inside = sources.map((s) => s.at - s.err <= hi && s.at + s.err >= lo);
    return { lo, hi, best, inside, majority: best * 2 > sources.length, avg: mean(sources.map((s) => s.at)) };
  }

  /* 14. The key cabinet's record, and three promises about it. */
  function keyRecord(seed, fault) {
    const r = rng(seed);
    const names = ['Ada', 'Bo', 'Cy', 'Di', 'Ed', 'Flo'].map((n) => [r(), n]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const [a, b, c, d, e] = names;
    const ask = (who) => ({ who, kind: 'ask' });
    const got = (who) => ({ who, kind: 'got' });
    const back = (who) => ({ who, kind: 'back' });
    const open = r() < 0.5 ? [ask(d), got(d), back(d)] : [ask(d), got(d), ask(e), back(d), got(e), back(e)];
    const story = {
      /* A second key is handed out while the first is still in somebody's hand. */
      double: [ask(a), got(a), ask(b), back(a), got(b), ask(c), got(c), back(b), back(c)],
      /* An old request is delivered twice, so somebody gets the key without waiting for it. */
      ghost: [ask(a), got(a), ask(b), back(a), got(b), back(b), got(a), back(a), ask(c), got(c)],
      /* c is still waiting when the record stops. */
      waiting: [ask(a), got(a), ask(b), back(a), got(b), ask(c), back(b), ask(a), got(a), back(a)],
      /* c asked after b and was served first. No promise forbids it. */
      jump: [ask(a), got(a), ask(b), ask(c), back(a), got(c), back(c), got(b), back(b)]
    }[fault];
    return open.concat(story);
  }
  function judgeKey(ev) {
    const holding = new Set();
    const waiting = new Set();
    let two = -1;
    let ghost = -1;
    ev.forEach((e, i) => {
      if (e.kind === 'ask') waiting.add(e.who);
      else if (e.kind === 'back') holding.delete(e.who);
      else {
        if (holding.size && two < 0) two = i;
        if (!waiting.has(e.who) && ghost < 0) ghost = i;
        waiting.delete(e.who);
        holding.add(e.who);
      }
    });
    return { two, ghost, waiting: [...waiting] };
  }
  /* What each set of assumptions allows. */
  const TIMING = { sync: 0, partial: 1, async: 2 };
  function allows(evt, timing, node) {
    if (evt.timing) return TIMING[timing] >= evt.timing;
    return evt.node.includes(node);
  }

  /* 15. Try every order of events, breadth first, up to a budget of steps. */
  function moves(h, guard, limit) {
    const out = [];
    /* A small bound on writes keeps the number of possible nights finite. */
    const room = h.ledger.version + h.moths.length < 3;
    const order = PEOPLE.slice().sort((a, b) => h[a].token - h[b].token);
    for (const who of order) {
      const p = h[who];
      if (!h.holder && p.awake && !p.locked && !p.believes && h.issued < limit) out.push({ do: 'take', who });
      if (room && p.awake && p.believes && !p.locked) { out.push({ do: 'write', who }); if (h.moths.length < 1) out.push({ do: 'slow', who }); }
      if (p.awake && !p.locked && p.believes) out.push({ do: 'sleep', who });
      if (!p.awake && !p.locked) out.push({ do: 'wake', who });
      if (guard === 'lockout' && !p.locked && p.token && h.holder && h.holder !== who) out.push({ do: 'lockout', who });
    }
    if (h.holder) out.push({ do: 'expire' });
    h.moths.forEach((_, i) => out.push({ do: 'land', i }));
    return out;
  }
  const keyOf = (h) => JSON.stringify([h.holder, h.issued, h.latch, h.hinge, h.moths, h.ledger.version, h.ledger.top, h.torn]);
  function explore(guard, depth, limit) {
    const start = newHouse();
    const seen = new Set([keyOf(start)]);
    let edge = [{ h: start, path: [] }];
    let steps = 0;
    let found = null;
    for (let d = 0; d < depth && edge.length && !found; d++) {
      const nextEdge = [];
      for (const node of edge) {
        for (const a of moves(node.h, guard, limit || 2)) {
          steps++;
          const res = act(node.h, a, guard);
          if (res.code === 'no') continue;
          const path = node.path.concat({ a, code: res.code, x: { note: res.note, top: res.top, token: res.token } });
          if (res.bad) { found = path; break; }
          const k = keyOf(res.house);
          if (seen.has(k)) continue;
          seen.add(k);
          nextEdge.push({ h: res.house, path });
        }
        if (found) break;
      }
      edge = nextEdge;
    }
    return { states: seen.size, steps, found, exhausted: !found && !edge.length };
  }
  /* One random night, decided entirely by the generator handed in. */
  function wander(r, guard, len) {
    let h = newHouse();
    const path = [];
    for (let i = 0; i < len; i++) {
      const opts = moves(h, guard, 3);
      if (!opts.length) break;
      const a = opts[Math.floor(r() * opts.length)];
      const res = act(h, a, guard);
      path.push({ a, code: res.code, x: { note: res.note, top: res.top, token: res.token } });
      h = res.house;
      if (res.bad) return { bad: true, path };
    }
    return { bad: false, path };
  }

  /* 16. The last night. Every hour looks at the choices that matter to it. */
  const COST = {
    wait: { short: 0, measured: 1, forever: 0 }, again: { plain: 0, key: 1, never: 0 }, order: { clocks: 0, leader: 1, ranges: 4 },
    decide: { one: 0, three: 2, five: 3 }, guard: { check: 0, off: 1, token: 1 }, lies: { nothing: 0, sums: 1, full: 5 }, test: { happy: 0, inject: 1, dst: 3 }
  };
  const priceOf = (c) => Object.keys(COST).reduce((a, k) => a + COST[k][c[k]], 0);
  /** Each entry is [hour, choice looked at, outcome], where outcome is ok, pause or harm. */
  function stormNight(c) {
    return [
      ['20:00', 'again', c.again === 'key' ? 'ok' : 'harm'],
      ['21:00', 'wait', c.wait === 'measured' ? 'ok' : c.wait === 'short' ? 'harm' : 'pause'],
      ['22:00', 'decide', 'ok'],
      ['23:00', 'order', c.order === 'clocks' ? 'harm' : 'ok'],
      ['00:00', 'decide', c.decide === 'one' ? 'harm' : 'ok'],
      ['01:00', 'guard', c.guard === 'check' ? 'harm' : 'ok'],
      ['02:00', 'guard', c.guard === 'token' ? 'ok' : 'harm'],
      ['03:00', 'lies', c.lies === 'nothing' ? 'harm' : 'ok'],
      ['04:00', 'decide', c.decide === 'five' ? 'ok' : 'pause'],
      ['05:00', 'test', c.test === 'happy' ? 'pause' : 'ok']
    ];
  }

  root.Models = {
    COST, priceOf, stormNight,
    rng, clamp, mean, pct, dinner, oddsPerDay, SILENCES, retry, ackLadder, corridors, survey, BELLS, trips, judgeTimeout, night, phi, cascade,
    Stair, stairStats, tune, wire, driftError, kettle, askTime, guestBook, fogWidth, commitWait, leaseJob, cleaning, votes,
    newHouse, act, fiveLedgers, table, everyLie, agreeRange, keyRecord, judgeKey, allows, moves, explore, wander
  };
})(typeof window !== 'undefined' ? window : globalThis);
