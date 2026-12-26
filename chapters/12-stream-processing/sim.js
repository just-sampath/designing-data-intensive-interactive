/* The models behind every machine on this site. Pure functions and small state objects, no DOM. */
(function (root) {
  'use strict';
  var SIM = {};

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  SIM.rng = rng;
  function gap(r, mean) { return -Math.log(1 - r()) * mean; }
  function round(n, d) { var k = Math.pow(10, d || 0); return Math.round(n * k) / k; }

  /* 1. Polling a table for new rows, compared with being told about them. */
  SIM.poll = function (o) {
    var span = o.span || 60, r = rng(o.seed || 7), t = 0, events = [], polls = [], delay = 0, worst = 0, i = 0;
    while ((t += gap(r, 60 / o.rate)) < span) events.push(t);
    for (var p = o.every; p <= span + o.every; p += o.every) {
      var found = 0;
      while (i < events.length && events[i] <= p) { delay += p - events[i]; worst = Math.max(worst, p - events[i]); found++; i++; }
      if (p <= span) polls.push({ t: p, found: found });
    }
    var empty = polls.filter(function (x) { return !x.found; }).length;
    return { events: events, polls: polls, empty: empty, emptyPct: polls.length ? round(100 * empty / polls.length) : 0,
      avgDelay: events.length ? round(delay / events.length, 1) : 0, worst: round(worst, 1) };
  };

  /* 2. Producer, buffer, consumer. */
  SIM.MEM = 20; SIM.DISK = 40;
  SIM.tank = function () { return { t: 0, made: 0, done: 0, dropped: 0, blockedFor: 0, blocked: false, queue: 0, pa: 0, ca: 0, broken: null }; };
  SIM.tankStep = function (s, c, dt) {
    if (s.broken) return s;
    s.t += dt; s.pa += c.make * dt; s.blocked = false;
    var cap = c.policy === 'queue' && c.spill ? SIM.MEM + SIM.DISK : SIM.MEM;
    while (s.pa >= 1) {
      if (s.queue < cap) { s.queue++; s.made++; s.pa--; }
      else if (c.policy === 'drop') { s.dropped++; s.made++; s.pa--; }
      else if (c.policy === 'back') { s.blocked = true; s.pa = 1; break; }
      else { s.broken = c.spill ? 'disk' : 'memory'; return s; }
    }
    if (s.blocked) s.blockedFor += dt;
    s.ca += c.take * (s.queue > SIM.MEM ? 0.6 : 1) * dt;
    while (s.ca >= 1) { if (s.queue > 0) { s.queue--; s.done++; s.ca--; } else { s.ca = 0; } }
    return s;
  };

  /* 3. A queue broker that hands out single messages and waits for acks. */
  var WORK = 3;
  SIM.broker = function (o) {
    var ids = []; for (var i = 1; i <= (o.n || 8); i++) ids.push(i);
    return { o: o, tick: 0, q: o.mode === 'copy' ? [ids.slice(), ids.slice()] : [ids], back: [], done: [], dlq: [], tries: {},
      loseAck: false, note: '', w: [{ name: 'A', cur: null, left: 0, down: 0 }, { name: 'B', cur: null, left: 0, down: 0 }] };
  };
  function qOf(s, i) { return s.q[s.o.mode === 'copy' ? i : 0]; }
  function giveBack(s, i, id) {
    if (s.o.dlq && (s.tries[id] || 0) >= 3) { if (s.dlq.indexOf(id) < 0) s.dlq.push(id); s.note = 'Message ' + id + ' failed 3 times, so the broker moved it to the dead letter queue.'; }
    else if (id === s.o.poison && !s.o.strict) qOf(s, i).splice(2, 0, id); /* retried soon, behind the next two */
    else qOf(s, i).unshift(id);
  }
  SIM.brokerKill = function (s, i) {
    var w = s.w[i]; if (w.down) return;
    if (w.cur) { s.note = 'Worker ' + w.name + ' died holding message ' + w.cur + '. No ack arrived, so the broker takes it back.'; qOf(s, i).unshift(w.cur); w.cur = null; }
    else s.note = 'Worker ' + w.name + ' is down.';
    w.down = 4;
  };
  SIM.brokerStep = function (s) {
    s.tick++; s.note = '';
    s.w.forEach(function (w, i) {
      if (w.down > 0) { w.down--; return; }
      if (!w.cur) return;
      if (--w.left > 0) return;
      var id = w.cur; w.cur = null;
      if (id === s.o.poison) { w.down = 2; s.note = 'Message ' + id + ' is malformed. It crashed worker ' + w.name + '.'; giveBack(s, i, id); return; }
      var mine = s.done.filter(function (d) { return s.o.mode !== 'copy' || d.w === i; });
      s.done.push({ id: id, w: i, dup: mine.some(function (d) { return d.id === id; }), late: mine.some(function (d) { return d.id > id; }) });
      if (s.loseAck) { s.loseAck = false; s.back.push({ id: id, w: i, at: s.tick + 3 }); s.note = 'Worker ' + w.name + ' finished message ' + id + ', but its ack got lost on the network.'; }
    });
    s.back = s.back.filter(function (b) { if (b.at > s.tick) return true; giveBack(s, b.w, b.id); s.note = 'No ack for message ' + b.id + ' before the timeout. The broker sends it again.'; return false; });
    s.w.forEach(function (w, i) {
      var q = qOf(s, i);
      if (w.cur || w.down || !q.length) return;
      if (s.o.strict && s.o.mode !== 'copy' && (s.back.length || s.w.some(function (x) { return x.cur; }))) return;
      w.cur = q.shift(); s.tries[w.cur] = (s.tries[w.cur] || 0) + 1; w.left = w.cur === s.o.poison ? 1 : WORK;
    });
    return s;
  };
  SIM.brokerIdle = function (s) { return s.q.every(function (q) { return !q.length; }) && !s.back.length && s.w.every(function (w) { return !w.cur; }); };

  /* 4. A partitioned log read by a consumer group. */
  SIM.KEYS = ['ana', 'bo', 'cy', 'dev'];
  SIM.STEPS = ['open', 'edit', 'pay', 'close'];
  var COST = [5, 2, 1, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 4, 1, 2];
  var ORDER = [0, 1, 0, 2, 3, 1, 0, 2, 1, 3, 2, 0, 3, 1, 2, 3];
  SIM.laneOf = function (key, lanes) { var h = 2166136261; for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) >>> 7) % lanes; };
  SIM.lanes = function (o) {
    var seq = [0, 0, 0, 0], tapes = [], msgs = [], i;
    for (i = 0; i < o.lanes; i++) tapes.push([]);
    ORDER.forEach(function (k, n) {
      var lane = o.route === 'key' ? SIM.laneOf(SIM.KEYS[k], o.lanes) : n % o.lanes;
      var m = { n: n, key: k, seq: seq[k]++, lane: lane, off: tapes[lane].length, slow: !!o.slow && n === 1 };
      tapes[lane].push(m); msgs.push(m);
    });
    var cons = [];
    for (i = 0; i < o.consumers; i++) cons.push({ id: i, lanes: [], t: 0 });
    tapes.forEach(function (tp, l) { cons[l % o.consumers].lanes.push(l); });
    cons.forEach(function (c) {
      var pos = c.lanes.map(function () { return 0; }), left = c.lanes.reduce(function (a, l) { return a + tapes[l].length; }, 0), j = 0;
      while (left) {
        var l = c.lanes[j % c.lanes.length], p = pos[j % c.lanes.length];
        if (p < tapes[l].length) { var m = tapes[l][p]; m.consumer = c.id; m.start = c.t; c.t += m.slow ? 16 : COST[m.n]; m.end = c.t; pos[j % c.lanes.length]++; left--; }
        j++;
      }
    });
    var bad = msgs.filter(function (m) { return msgs.some(function (x) { return x.key === m.key && x.seq < m.seq && x.end > m.end; }); });
    bad.forEach(function (m) { m.bad = true; });
    return { tapes: tapes, msgs: msgs, consumers: cons, bad: bad.length, idle: cons.filter(function (c) { return !c.lanes.length; }).length,
      end: Math.max.apply(null, msgs.map(function (m) { return m.end; })) };
  };

  /* 5. One playhead that commits its position every k messages. */
  SIM.SALES = [40, 25, -25, 60, 15, 30, -30, 80, 20, 45, 10, -10, 55, 35, 25, -60, 70, 20];
  SIM.reader = function () { return { pos: 0, saved: 0, seen: {}, dup: 0, sum: 0, code: 1, crashes: 0 }; };
  SIM.readStep = function (s, every) {
    if (s.pos >= SIM.SALES.length) { s.saved = s.pos; return false; }
    var v = SIM.SALES[s.pos];
    if (s.seen[s.pos]) s.dup++;
    s.seen[s.pos] = (s.seen[s.pos] || 0) + 1;
    s.sum += s.code === 1 ? Math.abs(v) : v;
    s.pos++;
    if (s.pos - s.saved >= every || s.pos < s.saved) s.saved = s.pos;
    return true;
  };
  SIM.retentionHours = function (tb, mbs) { return tb * 1e6 / mbs / 3600; };

  /* 6. A badge is renewed and blocked at nearly the same time. Each program tells the database and the door lock.
     Times are arrivals in milliseconds. Each system keeps whatever reaches it last. */
  SIM.door = function (o) {
    var LAG = 30, RETRY = 80, at, first, db = o.db.renew > o.db.block ? 'renew' : 'block';
    if (o.mode === 'log') { /* the door reads the database's log in its order, and asks again for a change it did not get */
      first = db === 'renew' ? 'block' : 'renew'; at = {};
      at[first] = o.db[first] + LAG + (o.drop && first === 'block' ? RETRY : 0);
      at[db] = Math.max(o.db[db] + LAG + (o.drop && db === 'block' ? RETRY : 0), at[first] + 10);
    } else at = { renew: o.door.renew, block: o.drop ? null : o.door.block };
    var door = at.block === null || at.renew > at.block ? 'renew' : 'block';
    return { db: db, door: door, at: at, same: db === door };
  };
  SIM.doorMany = function (n, gapMs, jitter, mode, seed) {
    var r = rng(seed || 9), off = 0, open = 0;
    function trip() { return 5 + gap(r, jitter); }
    for (var i = 0; i < n; i++) {
      var x = SIM.door({ mode: mode, drop: false, db: { renew: trip(), block: gapMs + trip() }, door: { renew: trip(), block: gapMs + trip() } });
      if (!x.same) { off++; if (x.db === 'block') open++; }
    }
    return { off: off, open: open };
  };

  /* 7. Change log helpers: apply, snapshot plus tail, compaction. */
  SIM.apply = function (log, from) { var st = from ? Object.assign({}, from) : {}; log.forEach(function (e) { if (e.v === null) delete st[e.k]; else st[e.k] = e.v; }); return st; };
  SIM.CHANGES = [['fuzz', 90], ['delay', 140], ['reverb', 120], ['fuzz', 85], ['wah', 75], ['delay', 150], ['chorus', 99], ['reverb', 110], ['wah', null], ['fuzz', 95], ['phaser', 130], ['chorus', 89]]
    .map(function (c, i) { return { k: c[0], v: c[1], off: i }; });
  SIM.splice = function (snapAt, startAt) {
    var full = SIM.apply(SIM.CHANGES), snap = SIM.apply(SIM.CHANGES.slice(0, snapAt)), got = SIM.apply(SIM.CHANGES.slice(startAt), snap), wrong = [];
    Object.keys(Object.assign({}, full, got)).forEach(function (k) { if (full[k] !== got[k]) wrong.push(k); });
    return { full: full, snap: snap, got: got, wrong: wrong, skipped: Math.max(0, startAt - snapAt), again: Math.max(0, snapAt - startAt) };
  };
  SIM.compact = function (tape) {
    var last = {}; tape.forEach(function (e, i) { last[e.k] = i; });
    return tape.filter(function (e, i) { return last[e.k] === i && !(e.v === null && e.old); }).map(function (e) { return e.v === null ? Object.assign({}, e, { old: true }) : e; });
  };

  /* 8. A shelf of pedals, stored as events. */
  SIM.STOCK = [
    { t: 'delivered', p: 'fuzz', n: 6, day: 1 }, { t: 'delivered', p: 'delay', n: 5, day: 1 }, { t: 'sold', p: 'fuzz', n: 2, day: 1 }, { t: 'sold', p: 'delay', n: 1, day: 2 },
    { t: 'returned', p: 'fuzz', n: 1, day: 2 }, { t: 'sold', p: 'fuzz', n: 3, day: 2 }, { t: 'sold', p: 'delay', n: 2, day: 3 }, { t: 'returned', p: 'delay', n: 2, day: 3 },
    { t: 'delivered', p: 'fuzz', n: 4, day: 3 }, { t: 'sold', p: 'delay', n: 1, day: 4 }, { t: 'returned', p: 'delay', n: 1, day: 4 }, { t: 'sold', p: 'fuzz', n: 2, day: 4 }];
  SIM.delta = function (e) { return e.t === 'sold' ? -e.n : e.n; };
  SIM.views = function (events) {
    var stock = { fuzz: 0, delay: 0 }, back = { fuzz: [0, 0], delay: [0, 0] }, days = {};
    events.forEach(function (e) {
      stock[e.p] += SIM.delta(e);
      if (e.t === 'sold') { back[e.p][1] += e.n; days[e.day] = (days[e.day] || 0) + e.n; }
      if (e.t === 'returned') back[e.p][0] += e.n;
    });
    return { stock: stock, back: back, days: days };
  };
  SIM.compactEvents = function (events) { var last = {}; events.forEach(function (e, i) { last[e.p] = i; }); return events.filter(function (e, i) { return last[e.p] === i; }); };

  /* 9. Forgetting someone when the history is immutable. grain: one key for 'all', per 'person', or per 'field'. */
  SIM.PEOPLE = ['Noor', 'Eli', 'Tam'];
  SIM.shred = function (o) {
    /* o: {grain, note, excise, shred} for a request to forget Noor */
    var copies = ['Live log', 'Replica', 'Last night’s backup'];
    var res = copies.map(function (c, i) {
      var present = !(o.excise && i < 2);
      return { name: c, present: present, readable: present && !(o.shred && o.grain !== 'none') };
    });
    return { copies: res, noorReadable: res.some(function (r) { return r.readable; }), othersLost: !!(o.shred && o.grain === 'all'),
      keys: { none: 0, all: 1, person: SIM.PEOPLE.length, field: SIM.PEOPLE.length * 4 }[o.grain] };
  };

  /* 10. A standing query: three wrong passwords, then a right one, inside 20 seconds. */
  SIM.trap = function () { return { now: 0, fails: [], hits: [], log: [] }; };
  SIM.trapFeed = function (s, kind) {
    if (kind === 'wait') s.now += 8; else s.now += 2;
    s.fails = s.fails.filter(function (t) { return s.now - t <= 20; });
    var hit = false;
    if (kind === 'bad') { s.fails.push(s.now); if (s.fails.length > 3) s.fails.shift(); }
    if (kind === 'good') { hit = s.fails.length === 3; if (hit) s.hits.push(s.now); s.fails = []; }
    if (kind !== 'wait') s.log.push({ t: s.now, kind: kind, hit: hit });
    return hit;
  };
  SIM.ivm = function (o) { /* rows, changes per minute, refresh every m minutes */
    var perHour = 60 / o.every;
    return { full: o.rows * perHour, inc: o.changes * 60, stale: o.every };
  };

  /* 11. Night buses count who gets on. Minutes from 20:00 to 10:00. A count is filed when the ride happened, or when the processor got to it. */
  SIM.SPAN = 840; SIM.BIN = 30;
  SIM.buses = function (o) { /* o.send: live, stop or depot. o.off: processor down 00:00 to 01:00. o.again: the whole night is read again at 09:00 */
    var r = rng(23), ev = [], PER = 20, free = 0, N = SIM.SPAN / SIM.BIN;
    for (var b = 0; b < 8; b++) {
      var home = 385 + b * 13, t = 0;
      while ((t += gap(r, 2.5)) < home - 10) {
        if (r() > (0.04 + 0.34 * Math.exp(-Math.pow(t - 200, 2) / 6050)) / 0.4) continue;
        ev.push({ bus: b, t: t, sent: o.send === 'depot' ? home : o.send === 'stop' ? Math.min(home, Math.ceil((t - b * 5) / 45) * 45 + b * 5) : t + 0.2 });
      }
    }
    ev.sort(function (x, y) { return x.sent - y.sent || x.t - y.t; });
    ev.forEach(function (e) {
      var s = Math.max(free, o.again ? 780 : e.sent); if (o.off && !o.again && s >= 240 && s < 300) s = 300;
      free = s + 1 / PER; e.done = free;
    });
    function bins(now) {
      var a = [], c = [], i; for (i = 0; i < N; i++) { a.push(0); c.push(0); }
      ev.forEach(function (e) { if (e.done > now) return; a[Math.min(N - 1, Math.floor(e.done / SIM.BIN))]++; c[Math.floor(e.t / SIM.BIN)]++; });
      return { byProc: a, byRide: c };
    }
    return { events: ev, bins: bins, at: function (now) { return { rode: ev.filter(function (e) { return e.t <= now; }).length, counted: ev.filter(function (e) { return e.done <= now; }).length }; } };
  };
  SIM.fixClock = function (o) { /* minutes: true event time, device offset, offline wait, network; moved = clock changed while waiting */
    var t1 = o.at + o.skew, t2 = o.at + o.wait + o.skew + (o.moved || 0), t3 = o.at + o.wait + o.net;
    return { event: t1, sent: t2, received: t3, offset: t3 - t2, guess: t1 + (t3 - t2) };
  };

  /* 12. Three gates, ten second bars, a watermark. */
  SIM.GATES = ['North', 'South', 'East'];
  SIM.marks = function (o) {
    var r = rng(o.seed || 12), ev = [], win = [], frames = [], hi = [-1, -1, -1], seenAt = [0, 0, 0], W = 10, N = 6, i;
    for (var g = 0; g < 3; g++) {
      var e = r() * 2;
      while (e < 96) {
        var q = r(), d = q < 0.66 ? 0.3 + r() * 1.7 : q < 0.88 ? 3 + r() * 6 : 9 + r() * 9;
        var p = e + d;
        if (o.offline && g === 1 && e >= 21 && e < 43) p = 45 + (e - 21) * 0.08;
        ev.push({ g: g, e: e, p: p }); e += 1.1 + r() * 2.4;
      }
    }
    ev.sort(function (a, b) { return a.p - b.p; });
    for (i = 0; i < N; i++) win.push({ s: i * W, e: (i + 1) * W, truth: 0, count: 0, pubAt: null, first: null, late: 0, fixes: 0 });
    ev.forEach(function (x) { if (x.e < N * W) win[Math.floor(x.e / W)].truth++; });
    var wm = -Infinity, dropped = 0, fixes = 0;
    function advance(now) {
      var lows = [];
      for (var g = 0; g < 3; g++) if (!(o.skipIdle && now - seenAt[g] > 6)) lows.push(hi[g] < 0 ? -Infinity : hi[g] - o.slack);
      var m = lows.length ? Math.min.apply(null, lows) : wm;
      if (m > wm) wm = m;
      win.forEach(function (w) { if (w.pubAt === null && wm >= w.e) { w.pubAt = now; w.first = w.count; } });
    }
    var k = 0;
    for (var now = 0; now <= 120; now += 0.5) {
      while (k < ev.length && ev[k].p <= now) {
        var x = ev[k++]; seenAt[x.g] = now;
        if (x.e < N * W) {
          var w = win[Math.floor(x.e / W)];
          if (w.pubAt === null) { w.count++; x.fate = 'in'; }
          else { w.late++; if (o.policy === 'fix') { w.count++; w.fixes++; fixes++; x.fate = 'fixed'; } else { dropped++; x.fate = 'dropped'; } }
        } else x.fate = 'after';
        if (x.e > hi[x.g]) hi[x.g] = x.e;
        advance(now);
      }
      advance(now);
      frames.push({ now: now, wm: wm, win: win.map(function (w) { return { count: w.count, open: w.pubAt === null, first: w.first, fixes: w.fixes, late: w.late }; }), seen: k, dropped: dropped, fixes: fixes });
    }
    var pub = win.filter(function (w) { return w.pubAt !== null; });
    return { events: ev, windows: win, frames: frames, dropped: dropped, fixes: fixes, wrongFirst: win.filter(function (w) { return w.first !== null && w.first !== w.truth; }).length,
      wait: pub.length ? round(pub.reduce(function (a, w) { return a + w.pubAt - w.e; }, 0) / pub.length, 1) : null };
  };

  /* 13. Windows over a set of timestamps (minutes 0 to 60). */
  SIM.windows = function (ts, o) {
    ts = ts.slice().sort(function (a, b) { return a - b; });
    var out = [], s;
    function take(a, b) { return ts.filter(function (t) { return t >= a && t < b; }); }
    if (o.type === 'tumbling') for (s = 0; s < 60; s += o.size) out.push({ s: s, e: s + o.size, n: take(s, s + o.size).length });
    if (o.type === 'hopping') for (s = 0; s < 60; s += o.hop) out.push({ s: s, e: s + o.size, n: take(s, s + o.size).length });
    if (o.type === 'sliding') ts.forEach(function (t) { var g = ts.filter(function (x) { return x <= t && x > t - o.size; }); out.push({ s: g[0], e: t, n: g.length }); });
    if (o.type === 'session') { var cur = null; ts.forEach(function (t) { if (cur && t - cur.last <= o.gap) { cur.last = t; cur.n++; } else { cur = { s: t, last: t, n: 1 }; out.push(cur); } }); out.forEach(function (w) { w.e = w.last + o.gap; }); }
    return out;
  };

  /* 14. Pairing "payment started" with "bank confirmed". Minutes. */
  SIM.payments = function (seed) {
    var r = rng(seed || 5), a = [], b = [], t = 0;
    for (var i = 0; i < 16; i++) {
      t += 1 + r() * 4;
      a.push({ id: i, t: t });
      var q = r();
      if (i === 3) b.push({ id: i, t: t - 0.8 });
      else if (q < 0.6) b.push({ id: i, t: t + 0.5 + r() * 3 });
      else if (q < 0.8) b.push({ id: i, t: t + 5 + r() * 9 });
      else if (q < 0.9) b.push({ id: i, t: t + 20 + r() * 12 });
    }
    return { a: a, b: b };
  };
  SIM.pair = function (data, W) {
    var all = data.a.map(function (x) { return { id: x.id, t: x.t, side: 'a' }; }).concat(data.b.map(function (x) { return { id: x.id, t: x.t, side: 'b' }; })).sort(function (x, y) { return x.t - y.t; });
    var state = { a: {}, b: {} }, matched = [], expired = [], orphans = [], peak = 0, size = 0;
    function sweep(now) {
      ['a', 'b'].forEach(function (s) { Object.keys(state[s]).forEach(function (id) { if (now - state[s][id] > W) { (s === 'a' ? expired : orphans).push({ id: +id, t: state[s][id] + W }); delete state[s][id]; } }); });
    }
    all.forEach(function (x) {
      sweep(x.t);
      var other = x.side === 'a' ? 'b' : 'a';
      if (x.id in state[other]) { matched.push({ id: x.id, t: x.t, first: other }); delete state[other][x.id]; }
      else state[x.side][x.id] = x.t;
      /* the join keeps everything younger than the window, matched or not, because one start can have several partners */
      size = all.filter(function (y) { return y.t <= x.t && x.t - y.t <= W; }).length; peak = Math.max(peak, size);
    });
    sweep(Infinity);
    var conf = {}; data.b.forEach(function (x) { conf[x.id] = 1; });
    return { matched: matched, expired: expired, orphans: orphans, peak: peak, wrong: expired.filter(function (x) { return conf[x.id]; }).length };
  };

  /* 15a. Tickets joined with a plan table that changes under them. */
  SIM.PLANS = [{ t: 1, who: 'Kite', plan: 'free', v: 1 }, { t: 2, who: 'Moss', plan: 'pro', v: 1 }, { t: 12, who: 'Kite', plan: 'pro', v: 2 }, { t: 22, who: 'Moss', plan: 'free', v: 2 }, { t: 30, who: 'Kite', plan: 'free', v: 3 }];
  SIM.TICKETS = [{ t: 8, who: 'Kite' }, { t: 11, who: 'Moss' }, { t: 13, who: 'Kite' }, { t: 21, who: 'Moss' }, { t: 24, who: 'Moss' }, { t: 29, who: 'Kite' }, { t: 33, who: 'Kite' }];
  SIM.planAt = function (who, t, plans) { var p = null; plans.forEach(function (x) { if (x.who === who && x.t <= t) p = x; }); return p; };
  SIM.enrich = function (seed, stamped, compacted) {
    var r = rng(seed), i = 0, j = 0, table = {}, byVer = {}, out = [], feed = [], P = SIM.PLANS, T = SIM.TICKETS;
    var keep = P.filter(function (p) { return !compacted || !P.some(function (q) { return q.who === p.who && q.v > p.v; }); });
    /* two inputs, each in its own order, no order between them: the plan input runs up to 6 minutes ahead or behind */
    var skew = compacted ? 0 : (r() - 0.5) * 12;
    while (i < keep.length || j < T.length) {
      var takePlan = j >= T.length || (i < keep.length && (i < 1 && !compacted || keep[i].t + skew + (r() - 0.5) * 4 <= T[j].t));
      if (compacted && i < keep.length) takePlan = true; /* the table was rebuilt from the compacted tape first */
      if (takePlan) { var p = keep[i++]; table[p.who] = p; byVer[p.who + p.v] = p; feed.push({ kind: 'plan', x: p }); }
      else {
        var t = T[j++], right = SIM.planAt(t.who, t.t, P), got = stamped ? byVer[t.who + right.v] || (compacted ? null : right) : table[t.who];
        var row = { t: t.t, who: t.who, want: right.plan, v: right.v, got: got ? got.plan : null }; row.ok = row.got === row.want; out.push(row); feed.push({ kind: 'ticket', x: row });
      }
    }
    return { rows: out, feed: feed, wrong: out.filter(function (o) { return !o.ok; }).length };
  };

  /* 15b. Two changelogs joined: who is on call, and which alerts are open. */
  SIM.pager = function () { return { rota: { api: 'Ines', billing: 'Ines', search: 'Omar' }, alerts: [], next: 1, view: { Ines: [], Omar: [], Pia: [] }, log: [] }; };
  SIM.pagerOp = function (s, op) {
    var d = [];
    if (op.kind === 'open') { var a = { id: s.next++, svc: op.svc }; s.alerts.push(a); var who = s.rota[a.svc]; s.view[who].push(a.id); d.push('+' + a.id + ' ' + who); }
    if (op.kind === 'close') { var c = s.alerts.filter(function (x) { return x.id === op.id; })[0]; if (!c) return d; s.alerts = s.alerts.filter(function (x) { return x !== c; }); var w = s.rota[c.svc]; s.view[w] = s.view[w].filter(function (i) { return i !== c.id; }); d.push('-' + c.id + ' ' + w); }
    if (op.kind === 'rota') { var from = s.rota[op.svc]; if (from === op.who) return d; s.rota[op.svc] = op.who; s.alerts.forEach(function (x) { if (x.svc !== op.svc) return; s.view[from] = s.view[from].filter(function (i) { return i !== x.id; }); s.view[op.who].push(x.id); d.push('-' + x.id + ' ' + from, '+' + x.id + ' ' + op.who); }); }
    return d;
  };
  SIM.pagerFull = function (s) { var v = { Ines: [], Omar: [], Pia: [] }; s.alerts.forEach(function (a) { v[s.rota[a.svc]].push(a.id); }); return v; };

  /* 16. Pull the plug. Batches of 5. db = total written outside, mem = counter inside the processor. */
  SIM.plug = function (mode) { return { mode: mode, n: 20, B: 5, pos: 0, saved: 0, mem: 0, memSaved: 0, sent: [], hold: [], last: -1, skipped: 0, crashes: 0 }; };
  SIM.plugStep = function (s) {
    if (s.pos >= s.n) return false;
    if (s.mode === 'first' && s.pos % s.B === 0) s.saved = Math.min(s.n, s.pos + s.B);
    var off = s.pos; s.mem++;
    if (s.mode === 'tx') s.hold.push(off);
    else if (s.mode === 'idem') { if (off > s.last) { s.sent.push(off); s.last = off; } else s.skipped++; }
    else s.sent.push(off);
    s.pos++;
    if (s.pos % s.B === 0 || s.pos === s.n) {
      if (s.mode !== 'first') { s.saved = s.pos; s.memSaved = s.mem; }
      if (s.mode === 'tx') { s.sent = s.sent.concat(s.hold); s.hold = []; }
    }
    return true;
  };
  SIM.plugPull = function (s) { s.crashes++; s.pos = s.saved; s.hold = []; s.mem = s.mode === 'first' || s.mode === 'after' ? 0 : s.memSaved; return s; };
  SIM.plugTally = function (s) {
    var c = {}; s.sent.forEach(function (o) { c[o] = (c[o] || 0) + 1; });
    var lost = 0, dup = 0; for (var i = 0; i < s.pos; i++) { if (!c[i] && s.hold.indexOf(i) < 0) lost++; }
    Object.keys(c).forEach(function (k) { dup += c[k] - 1; });
    return { lost: lost, dup: dup, db: s.sent.length, held: s.hold.length };
  };

  /* 17. The whole rig, for one night at a festival. Minutes from gates opening. */
  SIM.night = function (cfg, seed) {
    var r = rng(seed || 31), taps = [], G = 4, SKEW = [0, 17, 0, 0], i, clones = 5, people = 150, tiers = ['day', 'crew', 'guest'];
    var tier = [], up = [];
    for (i = 0; i < people; i++) { tier[i] = tiers[r() < 0.75 ? 0 : r() < 0.6 ? 1 : 2]; up[i] = r() < 0.12 ? { at: 40 + r() * 120, to: 'guest' } : null; }
    function tap(p, g, e, clone) {
      var off = g === 2 && e > 60 && e < 95, sent = off ? 95 + r() * 1.5 : e + r() * 0.2, net = r() * 0.3;
      taps.push({ p: p, g: g, e: e, sent: sent, got: sent + net, dev: e + SKEW[g], devSent: sent + SKEW[g], clone: clone });
    }
    for (i = 0; i < people; i++) {
      var e = 3 + Math.pow(r(), 1.3) * 205; tap(i, Math.floor(r() * G), e, false);
      if (r() < 0.3 && e < 170) tap(i, Math.floor(r() * G), e + 20 + r() * 40, false);
    }
    for (i = 0; i < clones; i++) { var base = 20 + i * 37, a = i % G; tap(people + i, a, base, false); tap(people + i, (a + 1 + i % 3) % G, base + 1 + r() * 1.5, true); tier[people + i] = 'day'; up[people + i] = null; }
    taps.forEach(function (t, n) { t.n = n; });
    var DOWN = [150, 158], PARTS = 4, LAG = [0.1, 1.4, 0.4, 2.2];
    var lost = 0, dup = 0, seen = [];
    taps.forEach(function (t) {
      var part = cfg.transport === 'log' ? (cfg.key === 'person' ? t.p % PARTS : cfg.key === 'gate' ? t.g : Math.floor(r() * PARTS)) : Math.floor(r() * PARTS);
      var at = t.got;
      if (at >= DOWN[0] && at < DOWN[1]) { if (cfg.transport === 'hook') { lost++; return; } at = DOWN[1] + (at - DOWN[0]) * 0.2; }
      seen.push({ t: t, part: part, at: at + LAG[part] });
    });
    seen.sort(function (a, b) { return a.at - b.at; });
    /* arrivals per 15 minutes */
    var W = 15, N = 15, truth = [], got = [], pub = [];
    for (i = 0; i < N; i++) { truth[i] = 0; got[i] = 0; pub[i] = null; }
    taps.forEach(function (t) { truth[Math.min(N - 1, Math.floor(t.e / W))]++; });
    var slack = { now: 0, five: 5, hour: 60 }[cfg.close], hi = -Infinity, late = 0, fixed = 0;
    seen.forEach(function (x) {
      var t = x.t, ts = cfg.clock === 'arrival' ? x.at : cfg.clock === 'device' ? t.dev : t.dev + (t.got - t.devSent);
      var w = Math.max(0, Math.min(N - 1, Math.floor(ts / W)));
      if (ts > hi) hi = ts;
      if (pub[w] !== null) { late++; if (cfg.close === 'five') { got[w]++; fixed++; } } else got[w]++;
      for (var q = 0; q < N; q++) if (pub[q] === null && hi - slack >= (q + 1) * W) pub[q] = x.at;
    });
    var err = 0; for (i = 0; i < N; i++) err += Math.abs(truth[i] - got[i]);
    /* cloned bands: two entries for one person within 4 minutes, seen by the same consumer */
    var mem = {}, caught = {};
    seen.forEach(function (x) {
      var k = x.part + ':' + x.t.p, ts = cfg.clock === 'arrival' ? x.at : cfg.clock === 'device' ? x.t.dev : x.t.dev + (x.t.got - x.t.devSent);
      (mem[k] = mem[k] || []).forEach(function (o) { if (Math.abs(o.ts - ts) <= 4 && o.g !== x.t.g) caught[x.t.p] = 1; });
      mem[k].push({ ts: ts, g: x.t.g });
    });
    var hits = Object.keys(caught).filter(function (p) { return +p >= people; }).length, falseHits = Object.keys(caught).length - hits;
    /* greeting by ticket type */
    var wrongTier = 0;
    seen.forEach(function (x) { var u = up[x.t.p], now = u && u.at <= x.t.e ? u.to : tier[x.t.p], said = cfg.tier === 'copy' ? tier[x.t.p] : now; if (said !== now) wrongTier++; });
    /* money: the crash repeats or skips the unsaved part of a batch */
    var batch = 0; seen.forEach(function (x) { if (x.at >= DOWN[0] - 6 && x.at < DOWN[0]) batch++; }); batch = Math.max(3, Math.min(9, batch));
    /* a work queue has no offsets, so there is nothing to store next to the credit and a redelivered tap looks new */
    if (cfg.transport !== 'hook') { if (cfg.sink === 'add' || (cfg.sink === 'idem' && cfg.transport === 'queue')) dup = batch; if (cfg.sink === 'first') lost += batch; }
    var wait = 0, wn = 0; for (i = 0; i < N; i++) if (pub[i] !== null) { wait += Math.max(0, pub[i] - (i + 1) * W); wn++; }
    return { taps: taps.length, truth: truth, got: got, err: err, errPct: round(100 * err / taps.length, 1), wait: wn ? round(wait / wn, 1) : 60, late: late, fixed: fixed, clones: clones, caught: hits, falseHits: falseHits,
      wrongTier: wrongTier, remote: cfg.tier === 'remote' ? taps.length : 0, dup: dup, lost: lost, replay: cfg.transport === 'log' };
  };
  SIM.judge = function (o) {
    return [
      { id: 'chart', ok: o.errPct <= 3 && o.wait <= 12 }, { id: 'clones', ok: o.caught === o.clones && o.falseHits === 0 },
      { id: 'greet', ok: o.wrongTier === 0 && o.remote === 0 }, { id: 'money', ok: o.dup === 0 && o.lost === 0 }, { id: 'rerun', ok: o.replay }];
  };

  /* 18. Consumer groups: every group gets each message, one live member of the group handles it. */
  SIM.split = function (groups, down, n) {
    var got = groups.map(function () { return []; }), turn = {}, waiting = {}, names = groups.filter(function (g, i) { return groups.indexOf(g) === i; });
    for (var m = 1; m <= n; m++) names.forEach(function (g) {
      var live = groups.map(function (x, i) { return x === g && down.indexOf(i) < 0 ? i : -1; }).filter(function (i) { return i >= 0; });
      if (!live.length) { (waiting[g] = waiting[g] || []).push(m); return; }
      turn[g] = turn[g] || 0; got[live[turn[g]++ % live.length]].push(m);
    });
    var pattern = names.length === 1 ? 'share' : names.length === groups.length ? 'fan' : 'both';
    return { got: got, waiting: waiting, names: names, pattern: pattern, deliveries: got.reduce(function (a, x) { return a + x.length; }, 0) };
  };

  /* 19. Publishing a table, or an outbox, to three other teams. */
  SIM.READERS = [{ name: 'Shipping', needs: ['id', 'status'] }, { name: 'Receipts', needs: ['id', 'total', 'email'] }, { name: 'Finance', needs: ['total', 'status'] }];
  SIM.contract = function () { return { cols: ['id', 'status', 'total', 'email'], pub: ['id', 'status', 'total', 'email'], shipped: 0, blocked: 0, outages: 0, broken: [] }; };
  SIM.contractOp = function (s, op, o) {
    var cols = s.cols.slice(), pub = s.pub.slice(), has = function (l, x) { return l.indexOf(x) >= 0; };
    if (op === 'add') cols.push('coupon');
    if (op === 'rename') cols = cols.map(function (x) { return x === 'total' ? 'amount' : x; });
    if (op === 'drop') cols = cols.filter(function (x) { return x !== 'email'; });
    /* the outbox row is built by the service's own code, so a rename is absorbed there; a value that no longer exists cannot be */
    if (o.outbox) pub = pub.filter(function (x) { return x !== 'email' || has(cols, 'email'); }); else pub = cols.slice();
    var broken = SIM.READERS.filter(function (r) { return r.needs.some(function (n) { return !has(pub, n); }); }).map(function (r) { return r.name; });
    var fresh = broken.filter(function (n) { return !has(s.broken, n); });
    if (o.check && fresh.length) { s.blocked++; return { blocked: true, hit: fresh }; }
    s.cols = cols; s.pub = pub; s.broken = broken; s.shipped++; s.outages += fresh.length;
    return { blocked: false, hit: fresh };
  };

  /* 20. A comment is written, the page is loaded again, and the view may not have caught up. Seconds. */
  SIM.stale = function (o) {
    var LIMIT = 3, write = 0.02, load = 0.05, sees = false, failed = false, ready = o.down ? Infinity : o.lag, left = Math.max(0, ready - o.after);
    if (o.how === 'sync') { if (o.down) failed = true; else { write += o.lag; ready = 0; left = 0; } }
    if (o.how === 'wait') { var w = Math.min(left, LIMIT); load += w; sees = left <= LIMIT; } else sees = left <= 0 && !failed;
    if (o.how === 'own' && o.who === 'same') sees = true;
    return { sees: sees, failed: failed, write: round(write, 2), load: round(load, 2), left: left };
  };

  /* 21. HyperLogLog, for real: 2^b small registers, each remembering the longest run of zeros it has seen. */
  function mix(x) { x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; }
  SIM.hll = function (n, b, seed) {
    var m = 1 << b, reg = new Uint8Array(m), i, sum = 0, zero = 0;
    for (i = 1; i <= n; i++) { var x = mix(Math.imul(i, 0x9e3779b1) + (seed || 0)), k = x >>> (32 - b), rest = (x << b) >>> 0, run = Math.min(32 - b, Math.clz32(rest)) + 1; if (run > reg[k]) reg[k] = run; }
    for (i = 0; i < m; i++) { sum += Math.pow(2, -reg[i]); if (!reg[i]) zero++; }
    var a = m === 16 ? 0.673 : m === 32 ? 0.697 : m === 64 ? 0.709 : 0.7213 / (1 + 1.079 / m), e = a * m * m / sum;
    if (e <= 2.5 * m && zero) e = m * Math.log(m / zero);
    return { guess: Math.round(e), off: n ? (e - n) / n : 0, bytes: Math.ceil(m * 6 / 8), exact: n * 16, typical: 1.04 / Math.sqrt(m), reg: reg };
  };

  /* 22. How often to save: one minute at 50 events a second, with a crash at 37.3 s. */
  SIM.beat = function (o) {
    var RATE = 50, COST = 0.012, SPAN = 60, CRASH = 37.3, T = o.every, delay = [], spent = 0, i, n = SPAN * RATE, free = 0, saved = 0;
    if (o.mode === 'micro') {
      for (var k = 0; k * T < SPAN - 1e-9; k++) {
        var to = Math.min(SPAN, (k + 1) * T), list = []; for (i = Math.ceil(k * T * RATE - 1e-9); i / RATE < to - 1e-9; i++) list.push(i / RATE);
        var start = Math.max(free, to); free = start + 0.12 + list.length * COST; spent += 0.12;
        for (i = 0; i < list.length; i++) delay.push([list[i], free - list[i]]);
        if (free <= CRASH) saved = to;
      }
    } else {
      var next = T, waiting = [], flush = function (at) { waiting.forEach(function (t) { delay.push([t, at - t]); }); waiting = []; };
      for (i = 0; i < n; i++) {
        var t = i / RATE;
        while (next <= t) { free = Math.max(free, next) + 0.03; spent += 0.03; if (o.mode === 'hold') flush(free); if (free <= CRASH) saved = next; next += T; }
        free = Math.max(free, t) + COST; if (o.mode === 'hold') waiting.push(t); else delay.push([t, free - t]);
      }
      if (o.mode === 'hold') flush(Math.max(free, next) + 0.03);
    }
    delay.sort(function (a, b) { return a[0] - b[0]; });
    var avg = delay.reduce(function (a, d) { return a + d[1]; }, 0) / delay.length;
    return { delay: delay, avg: avg, busy: round(100 * spent / SPAN), behind: free > SPAN + T + 1.5, redo: Math.round((CRASH - saved) * RATE), saved: saved, crash: CRASH };
  };

  root.SIM = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
