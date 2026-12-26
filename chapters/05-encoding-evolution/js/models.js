/* Simulation rules for the benches: plain state in, plain state out. No DOM in here. */
(function (root, make) {
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Models = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- Bay 1: a fleet that is being upgraded ---------- */
  var CHANGES = {
    optional: {
      title: 'Add an optional "insured" field',
      write: function (v, n) { return v === 1 ? { grams: n } : { grams: n, insured: true }; },
      read: function (v, r) { if (typeof r.grams !== 'number') return 'grams is missing'; return null; }
    },
    required: {
      title: 'Add "customs" and insist on it',
      write: function (v, n) { return v === 1 ? { grams: n } : { grams: n, customs: 'tea' }; },
      read: function (v, r) { if (v === 2 && r.customs === undefined) return 'customs is missing, and v2 insists on it'; return null; }
    },
    retype: {
      title: 'Turn grams from 640 into "640 g"',
      write: function (v, n) { return v === 1 ? { grams: n } : { grams: n + ' g' }; },
      read: function (v, r) { if (v === 1 && typeof r.grams !== 'number') return 'v1 tried to add up "' + r.grams + '" as a number'; return null; }
    },
    rename: {
      title: 'Rename grams to weight',
      write: function (v, n) { return v === 1 ? { grams: n } : { weight: n }; },
      read: function (v, r) { var k = v === 1 ? 'grams' : 'weight'; return r[k] === undefined ? 'v' + v + ' looked for ' + k + ' and found nothing' : null; }
    }
  };
  function fleet(change, seed) {
    return { change: change, nodes: [1, 1, 1, 1, 1, 1], shelf: [], grid: { '1-1': [0, 0], '1-2': [0, 0], '2-1': [0, 0], '2-2': [0, 0] }, rand: rng(seed || 7), last: null, n: 0 };
  }
  /* One tick: a random node writes a record, then a random node reads a random record. */
  function fleetTick(s) {
    var c = CHANGES[s.change], r = s.rand;
    var w = Math.floor(r() * s.nodes.length), wv = s.nodes[w];
    var rec = { by: wv, body: c.write(wv, 100 + Math.floor(r() * 900)), id: ++s.n };
    s.shelf.push(rec); if (s.shelf.length > 12) s.shelf.splice(1 + Math.floor(r() * 10), 1);
    var rd = Math.floor(r() * s.nodes.length), rv = s.nodes[rd], pick = s.shelf[Math.floor(r() * s.shelf.length)];
    var why = c.read(rv, pick.body), cell = s.grid[pick.by + '-' + rv];
    cell[why ? 1 : 0]++;
    s.last = { writer: w, wv: wv, wrote: rec, reader: rd, rv: rv, read: pick, why: why };
    return s.last;
  }

  /* ---------- Bay 13: five ways to find a running server ---------- */
  var STRATS = ['fixed', 'dns', 'balancer', 'registry', 'mesh'];
  function doors(seed) {
    var up = [true, true, true, false, false, false];
    return {
      t: 0, up: up, beats: [0, 0, 0, -99, -99, -99], fixedTo: 0, zone: [0, 1, 2], zoneNext: null, cache: [0, 1, 2], cacheAt: 0,
      pool: [0, 1, 2], reg: [0, 1, 2], rand: rng(seed || 3), TTL: 12, EXPIRE: 3, CHECK: 2,
      ok: { fixed: 0, dns: 0, balancer: 0, registry: 0, mesh: 0 }, all: 0, hist: [], retried: 0
    };
  }
  function live(s) { return s.up.map(function (u, i) { return u ? i : -1; }).filter(function (i) { return i >= 0; }); }
  function doorsTick(s) {
    s.t++;
    var now = live(s);
    s.up.forEach(function (u, i) { if (u) s.beats[i] = s.t; });
    /* DNS: the zone itself is republished every 4 ticks, clients cache it for TTL ticks. */
    if (s.t % 4 === 0) s.zone = now.slice();
    if (s.t - s.cacheAt >= s.TTL) { s.cache = s.zone.slice(); s.cacheAt = s.t; }
    /* A balancer probes its servers every CHECK ticks. */
    if (s.t % s.CHECK === 0) s.pool = now.slice();
    /* A registry drops anyone silent for EXPIRE ticks and lists newcomers at once. */
    s.reg = s.beats.map(function (b, i) { return s.t - b < s.EXPIRE ? i : -1; }).filter(function (i) { return i >= 0; });
    var tick = { t: s.t };
    function pick(list) { return list.length ? list[Math.floor(s.rand() * list.length)] : -1; }
    var res = { fixed: 0, dns: 0, balancer: 0, registry: 0, mesh: 0 };
    for (var i = 0; i < 10; i++) {
      if (s.up[s.fixedTo]) res.fixed++;
      var a = pick(s.cache); if (a >= 0 && s.up[a]) res.dns++;
      a = pick(s.pool); if (a >= 0 && s.up[a]) res.balancer++;
      a = pick(s.reg); if (a >= 0 && s.up[a]) res.registry++;
      /* The sidecar uses the same registry but quietly retries once elsewhere. */
      a = pick(s.reg); if (a >= 0 && s.up[a]) res.mesh++;
      else { var rest = s.reg.filter(function (x) { return x !== a; }), b = pick(rest); if (b >= 0 && s.up[b]) { res.mesh++; s.retried++; } }
    }
    s.all += 10;
    STRATS.forEach(function (k) { s.ok[k] += res[k]; tick[k] = res[k]; });
    s.hist.push(tick); if (s.hist.length > 60) s.hist.shift();
    return tick;
  }

  /* ---------- Bay 14: a workflow engine with a journal ---------- */
  var STEPS = {
    slot: { label: 'Reserve a van slot', effect: function (w) { w.slots++; return 'slot #' + (40 + w.slots); } },
    charge: { label: 'Charge the card', effect: function (w, key) {
      if (key) { if (w.keys[key]) { w.refused++; return w.keys[key]; } w.charges++; return (w.keys[key] = 'receipt R-' + (700 + w.charges)); }
      w.charges++; return 'receipt R-' + (700 + w.charges);
    } },
    air: { label: 'Book the plane', effect: function (w) { w.air++; return 'flight 12'; } },
    road: { label: 'Book the lorry', effect: function (w) { w.road++; return 'lorry 7'; } },
    label: { label: 'Print the label', effect: function (w) { w.labels++; return 'label ' + (90 + w.labels); } }
  };
  function engine(opts) {
    return {
      durable: opts.durable, keyed: opts.keyed, clock: opts.clock, order: opts.order || ['slot', 'charge', 'route', 'label'], pinned: opts.pinned, startOrder: null,
      world: { slots: 0, charges: 0, keys: {}, refused: 0, air: 0, road: 0, labels: 0 }, hour: 16.5, startedHour: 16.5,
      journal: [], pc: 0, mid: null, status: 'ready', log: [], runs: 0, replayed: 0
    };
  }
  function engineStart(e) { e.runs++; e.pc = 0; e.mid = null; e.status = 'running'; if (!e.startOrder) e.startOrder = e.order.slice(); }
  function plan(e) { return e.pinned && e.startOrder ? e.startOrder : e.order; }
  function stepName(e, i) {
    var n = plan(e)[i];
    if (n !== 'route') return n;
    /* The code asks "is it before 17:00?" either from the raw clock or from the recorded start time. */
    var h = e.clock === 'raw' ? e.hour : e.startedHour;
    return h < 17 ? 'air' : 'road';
  }
  /* Half a step at a time, so that a crash can land between "it happened" and "we wrote it down". */
  function engineStep(e) {
    if (e.status !== 'running') return null;
    if (e.mid) {
      if (e.durable) e.journal.push({ name: e.mid.name, result: e.mid.result });
      var done = e.mid; e.mid = null; e.pc++;
      if (e.pc >= plan(e).length) e.status = 'done';
      return { kind: 'logged', name: done.name, result: done.result, durable: e.durable };
    }
    var name = stepName(e, e.pc), past = e.durable && e.journal[e.pc];
    if (past) {
      if (past.name !== name) { e.status = 'stuck'; return { kind: 'mismatch', name: name, expected: past.name }; }
      e.pc++; e.replayed++;
      if (e.pc >= plan(e).length) e.status = 'done';
      return { kind: 'replayed', name: name, result: past.result };
    }
    var result = STEPS[name].effect(e.world, name === 'charge' && e.keyed ? 'order-5120/charge' : null);
    e.mid = { name: name, result: result };
    return { kind: 'effect', name: name, result: result };
  }
  function engineCrash(e) { if (e.status !== 'running') return false; e.status = 'crashed'; e.mid = null; e.hour += 1; return true; }

  /* ---------- Bay 15: direct calls, a queue and a topic ---------- */
  function broker(mode) {
    return { mode: mode, t: 0, n: 0, sent: 0, lost: 0, queue: [], subs: [[], [], []], up: [true, true, true], hold: [null, null, null], done: [[], [], []], redelivered: 0, rate: 1, owed: 0, events: [] };
  }
  function brokerTick(s) {
    s.t++; s.events = [];
    /* A consumer needs two ticks per message, so "rate" counts messages per two ticks. */
    s.owed += s.rate / 2;
    for (; s.owed >= 1; s.owed--) {
      var m = { id: ++s.n, tries: 0 }; s.sent++;
      if (s.mode === 'direct') {
        /* The sender dials one address and gets an answer or an error, there and then. */
        if (s.up[0] && !s.hold[0]) { s.hold[0] = { m: m, left: 2 }; s.events.push(['take', 0, m.id]); }
        else { s.lost++; s.events.push(['lost', 0, m.id, s.up[0] ? 'busy' : 'down']); }
      } else if (s.mode === 'queue') s.queue.push(m);
      else s.subs.forEach(function (q) { q.push({ id: m.id, tries: 0 }); });
    }
    for (var c = 0; c < 3; c++) {
      if (s.mode === 'direct' && c > 0) continue;
      if (!s.up[c]) continue;
      if (s.hold[c]) {
        if (--s.hold[c].left <= 0) { s.done[c].push(s.hold[c].m.id); s.events.push(['done', c, s.hold[c].m.id]); s.hold[c] = null; }
      }
      if (!s.hold[c] && s.mode !== 'direct') {
        var q = s.mode === 'queue' ? s.queue : s.subs[c];
        if (q.length) { s.hold[c] = { m: q.shift(), left: 2 }; s.hold[c].m.tries++; s.events.push(['take', c, s.hold[c].m.id]); }
      }
    }
    return s;
  }
  function brokerToggle(s, c) {
    s.up[c] = !s.up[c];
    if (!s.up[c] && s.hold[c]) {
      var m = s.hold[c].m; s.hold[c] = null;
      /* No acknowledgement arrived, so the broker puts the message back at the front. */
      if (s.mode === 'queue') { s.queue.unshift(m); s.redelivered++; }
      else if (s.mode === 'topic') { s.subs[c].unshift(m); s.redelivered++; }
      else s.lost++;
    }
  }

  /* ---------- Bay 11: one remote call in bad weather ---------- */
  var WEATHER = { calm: { ask: 0, slow: 0, reply: 0 }, gusty: { ask: 0.2, slow: 0.15, reply: 0.25 }, reply: { ask: 0, slow: 0, reply: 1 }, ask: { ask: 1, slow: 0, reply: 0 }, slow: { ask: 0, slow: 1, reply: 0 } };
  function callOnce(server, weather, key, rand) {
    var w = WEATHER[weather], x = rand();
    if (x < w.ask) return { fate: 'ask', seen: 'timeout', ms: 1000 };
    var dup = key && server.keys[key];
    if (dup) server.deduped++; else { server.charges++; if (key) server.keys[key] = true; }
    x -= w.ask;
    if (x < w.slow) return { fate: 'slow', seen: 'timeout', ms: 1000, dup: !!dup };
    x -= w.slow;
    if (x < w.reply) return { fate: 'reply', seen: 'timeout', ms: 1000, dup: !!dup };
    return { fate: 'fine', seen: 'ok', ms: 4 + Math.floor(rand() * 60), dup: !!dup };
  }

  /* ---------- Bay 9: what it costs to tell the reader which schema was used ---------- */
  function schemaCost(kind, count, body, schemaBytes) {
    if (kind === 'each') return count * (body + schemaBytes);
    if (kind === 'header') return schemaBytes + 16 + 4 + count * body;
    if (kind === 'version') return count * (body + 5);
    return schemaBytes * 2 + count * body;
  }

  /* ---------- Bay 10: rows of many ages in sorted files ---------- */
  function shelfDb() {
    var ages = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3];
    return { latest: 3, code: [3, 3, 3], files: [ages.slice(0, 6), ages.slice(6, 12), ages.slice(12, 18)], rewritten: 0, deploys: 0 };
  }
  function shelfDeploy(s) { s.latest++; s.deploys++; s.code = s.code.map(function () { return s.latest; }); }
  function shelfWrite(s) { var f = s.files[s.files.length - 1]; if (f.length >= 6) { s.files.push([]); f = s.files[s.files.length - 1]; } for (var i = 0; i < 3; i++) f.push(s.latest); }
  /* Compaction merges the two oldest files. The rows are being copied anyway, so they come out in the latest format. */
  function shelfCompact(s) {
    if (s.files.length < 2) return 0;
    var a = s.files.shift(), b = s.files.shift(), n = a.length + b.length;
    s.files.unshift(new Array(n).fill(s.latest)); s.rewritten += n; return n;
  }
  function shelfMigrate(s) { var n = 0; s.files = s.files.map(function (f) { n += f.length; return f.map(function () { return s.latest; }); }); s.rewritten += n; return n; }

  return {
    rng: rng, CHANGES: CHANGES, fleet: fleet, fleetTick: fleetTick, STRATS: STRATS, doors: doors, doorsTick: doorsTick,
    STEPS: STEPS, engine: engine, engineStart: engineStart, engineStep: engineStep, engineCrash: engineCrash, stepName: stepName, plan: plan,
    broker: broker, brokerTick: brokerTick, brokerToggle: brokerToggle, callOnce: callOnce, WEATHER: WEATHER, schemaCost: schemaCost,
    shelfDb: shelfDb, shelfDeploy: shelfDeploy, shelfWrite: shelfWrite, shelfCompact: shelfCompact, shelfMigrate: shelfMigrate
  };
});
