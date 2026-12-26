/* The working models behind every interactive. Pure functions, no page access. */
(function (root) {
  'use strict';
  var M = {};
  var byBytes = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };

  /* Small repeatable random generator, so every visit sees the same yard. */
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

  /* ---------- Rerun or repair: a ledger edited in place vs totals rebuilt from the log ---------- */
  M.rateV1 = function (s) { return s.tonnes * (s.kind === 'chilled' ? 3 : 2); };
  M.rateV2 = function (s) { return s.tonnes * (s.kind === 'chilled' ? 30 : 2); }; /* the misplaced zero */
  M.customers = ['Alder Mills', 'Brightwater', 'Corvid Steel', 'Dunlin Foods'];
  M.nightShipments = function (night) {
    var r = M.rng(900 + night * 17), out = [];
    M.customers.forEach(function (c, i) {
      out.push({ night: night, customer: c, tonnes: 10 + Math.floor(r() * 5) * 10, kind: i === 3 || (i === 1 && night % 2 === 0) ? 'chilled' : 'dry' });
    });
    return out;
  };
  M.totals = function (shipments, rate) {
    var t = {};
    M.customers.forEach(function (c) { t[c] = 0; });
    shipments.forEach(function (s) { t[s.customer] += rate(s); });
    return t;
  };
  M.newBooks = function () { return { night: 0, code: 'v1', log: [], ledger: M.totals([], M.rateV1), outputs: [], serving: -1 }; };
  M.rebuild = function (b) {
    b.outputs.push({ night: b.night, code: b.code, totals: M.totals(b.log, b.code === 'v1' ? M.rateV1 : M.rateV2) });
    b.serving = b.outputs.length - 1;
    return b;
  };
  M.runNight = function (b) {
    b.night += 1;
    var s = M.nightShipments(b.night), rate = b.code === 'v1' ? M.rateV1 : M.rateV2;
    b.log = b.log.concat(s);
    s.forEach(function (x) { b.ledger[x.customer] += rate(x); });
    return M.rebuild(b);
  };
  M.truth = function (b) { return M.totals(b.log, M.rateV1); };

  /* ---------- A small Unix toolkit over gate scan logs ---------- */
  M.dests = ['Aarhus', 'Basel', 'Cadiz', 'Dresden', 'Essen', 'Faro'];
  M.gateLog = function (n, seed) {
    var r = M.rng(seed || 41), out = [], min = 22 * 60 + 3;
    var cargo = ['steel', 'grain', 'timber', 'acid', 'cars'];
    var pick = [0, 0, 0, 0, 1, 1, 2, 2, 2, 3, 4, 4, 5];
    for (var i = 0; i < n; i++) {
      min += Math.floor(r() * 3);
      var hh = Math.floor(min / 60) % 24, mm = min % 60;
      var c = cargo[Math.floor(r() * cargo.length)];
      var t = 18 + Math.floor(r() * 70);
      var bad = r() < (c === 'acid' ? 0.6 : 0.2);
      out.push([('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2), 'gate' + (1 + Math.floor(r() * 3)), 'W' + (200 + (i * 137 + 61) % 700), c, M.dests[pick[Math.floor(r() * pick.length)]], t, bad ? 'held' : 'ok']);
    }
    /* three wagons pass a gate a second time, one of them straight away */
    [[20, 7], [31, 30], [36, 12]].forEach(function (p) { if (p[0] < n) for (var k = 2; k < 6; k++) out[p[0]][k] = out[p[1]][k]; });
    return out.map(function (x) { return x.join(' '); });
  };
  var field = function (n) { return function (l) { return l.map(function (x) { return x.trim().split(/\s+/)[n - 1] || ''; }); }; };
  M.tools = {
    held: { cmd: "grep 'held'", does: 'keeps only lines containing the word held', run: function (l) { return l.filter(function (x) { return x.indexOf('held') >= 0; }); } },
    heavy: { cmd: "awk '$6 > 60'", does: 'keeps only lines whose sixth field, the tonnes, is above 60', run: function (l) { return l.filter(function (x) { return parseFloat(x.trim().split(/\s+/)[5]) > 60; }); } },
    gate: { cmd: "awk '{print $2}'", does: 'prints field 2, the gate', run: field(2) },
    wagon: { cmd: "awk '{print $3}'", does: 'prints field 3, the wagon number', run: field(3) },
    cargo: { cmd: "awk '{print $4}'", does: 'prints field 4, the cargo', run: field(4) },
    dest: { cmd: "awk '{print $5}'", does: 'prints field 5, the destination', run: field(5) },
    sort: { cmd: 'sort', does: 'puts lines in alphabetical order, so equal lines end up side by side', run: function (l) { return l.slice().sort(byBytes); } },
    uniq: { cmd: 'uniq -c', does: 'merges equal neighbours into one line with a count', run: function (l) {
      var out = [], i = 0;
      while (i < l.length) { var j = i; while (j < l.length && l[j] === l[i]) j++; out.push(('       ' + (j - i)).slice(-7) + ' ' + l[i]); i = j; }
      return out;
    } },
    uniqd: { cmd: 'uniq -d', does: 'prints one copy of each line that is the same as the line before it', run: function (l) {
      var out = [], i = 0;
      while (i < l.length) { var j = i; while (j < l.length && l[j] === l[i]) j++; if (j - i > 1) out.push(l[i]); i = j; }
      return out;
    } },
    sortrn: { cmd: 'sort -rn', does: 'orders by the number at the start of each line, biggest first', run: function (l) {
      return l.slice().sort(function (a, b) { var x = parseFloat(a) || 0, y = parseFloat(b) || 0; return y - x || byBytes(b, a); });
    } },
    head: { cmd: 'head -n 3', does: 'lets three lines through and drops the rest', run: function (l) { return l.slice(0, 3); } }
  };
  M.pipe = function (lines, ids) {
    var stages = [{ id: 'cat', out: lines }], cur = lines;
    ids.forEach(function (id) { cur = M.tools[id].run(cur); stages.push({ id: id, out: cur }); });
    return stages;
  };

  /* ---------- Sorting more than memory holds ---------- */
  M.makeRuns = function (items, mem) {
    var runs = [];
    for (var i = 0; i < items.length; i += mem) runs.push(items.slice(i, i + mem).sort(byBytes));
    return runs;
  };
  M.smallestFront = function (runs) {
    var best = -1;
    runs.forEach(function (r, i) { if (r.length && (best < 0 || r[0] < runs[best][0])) best = i; });
    return best;
  };
  M.mergeAll = function (runs) {
    var rs = runs.map(function (r) { return r.slice(); }), out = [], b;
    while ((b = M.smallestFront(rs)) >= 0) out.push(rs[b].shift());
    return out;
  };
  /* rows, distinct keys, memory in bytes. Assumes 100 bytes per hash entry, 60 bytes per row on disk. */
  M.countPlan = function (o) {
    var entry = 100, row = 60, fan = 64;
    var table = o.keys * entry, data = o.rows * row;
    var runs = Math.max(1, Math.ceil(data / o.mem));
    var passes = runs === 1 ? 0 : Math.max(1, Math.ceil(Math.log(runs) / Math.log(fan) - 1e-9));
    return { table: table, data: data, hashFits: table <= o.mem, runs: runs, passes: passes, io: data * (1 + 2 * passes) };
  };

  /* ---------- Blocks spread over machines ---------- */
  M.blockMath = function (fileBytes, blockBytes) {
    var full = Math.floor(fileBytes / blockBytes), last = fileBytes - full * blockBytes;
    var n = full + (last ? 1 : 0), seek = 0.008, rate = 200e6;
    var read = Math.min(blockBytes, fileBytes) / rate;
    return { full: full, last: last, blocks: n, meta: n * 150, seekShare: seek / (seek + read) };
  };
  M.place = function (scheme, blocks, nodes, seed) {
    var r = M.rng(seed || 7), cells = [], load = [];
    for (var i = 0; i < nodes; i++) load.push(0);
    var spread = function (n) {
      var order = load.map(function (l, i) { return { i: i, k: l + r() * 0.9 }; }).sort(function (a, b) { return a.k - b.k; });
      return order.slice(0, n).map(function (x) { load[x.i]++; return x.i; });
    };
    if (scheme === 'rs') {
      for (var s = 0; s * 4 < blocks; s++) {
        var at = spread(6);
        for (var c = 0; c < 6; c++) cells.push({ group: s, data: c < 4, label: c < 4 ? String.fromCharCode(65 + s * 4 + c) : 'p' + (s * 2 + c - 3), node: at[c] });
      }
    } else {
      var copies = scheme === 'three' ? 3 : 1;
      for (var b = 0; b < blocks; b++) spread(copies).forEach(function (n) { cells.push({ group: b, data: true, label: String.fromCharCode(65 + b), node: n }); });
    }
    return cells;
  };
  M.health = function (scheme, cells, dead) {
    var need = scheme === 'rs' ? 4 : 1, groups = {};
    cells.forEach(function (c) { var g = groups[c.group] || (groups[c.group] = { live: 0, all: 0, lost: [] }); g.all++; if (dead[c.node]) g.lost.push(c); else g.live++; });
    var lostGroups = [], weak = 0;
    Object.keys(groups).forEach(function (k) { if (groups[k].live < need) lostGroups.push(+k); else if (groups[k].lost.length) weak++; });
    return { groups: groups, lostGroups: lostGroups, weak: weak, readable: !lostGroups.length };
  };
  M.repair = function (scheme, cells, dead, nodes) {
    var h = M.health(scheme, cells, dead), reads = 0, writes = 0, stuck = 0, load = [], i;
    var next = cells.map(function (c) { return Object.assign({}, c, { moved: false }); });
    for (i = 0; i < nodes; i++) load.push(0);
    next.forEach(function (c) { load[c.node]++; });
    Object.keys(h.groups).forEach(function (k) {
      if (h.lostGroups.indexOf(+k) >= 0) return;
      var used = {}, fixed = 0;
      next.forEach(function (c) { if (c.group === +k && !dead[c.node]) used[c.node] = 1; });
      next.forEach(function (c) {
        if (c.group !== +k || !dead[c.node]) return;
        var best = -1;
        for (var n = 0; n < nodes; n++) if (!dead[n] && !used[n] && (best < 0 || load[n] < load[best])) best = n;
        if (best < 0) { stuck++; return; }
        used[best] = 1; load[best]++; c.node = best; c.moved = true; writes++; fixed++;
      });
      if (fixed) reads += scheme === 'rs' ? 4 : fixed;
    });
    return { cells: next, reads: reads, writes: writes, stuck: stuck };
  };

  /* ---------- Folders vs keys ---------- */
  M.newStores = function () {
    var files = ['draft/basel.csv', 'draft/cadiz.csv', 'draft/essen.csv', 'draft/late/faro.csv', 'notes/readme.txt'];
    return { fs: { dirs: ['draft', 'draft/late', 'notes'], files: files.slice() }, os: files.slice() };
  };
  M.fsList = function (s, dir) {
    var out = [], inside = function (p) { return p.indexOf(dir + '/') === 0 && p.slice(dir.length + 1).indexOf('/') < 0; };
    s.fs.dirs.forEach(function (d) { if (inside(d)) out.push(d.slice(dir.length + 1) + '/'); });
    s.fs.files.forEach(function (f) { if (inside(f)) out.push(f.slice(dir.length + 1)); });
    return out.sort(byBytes);
  };
  M.osList = function (s, prefix) { return s.os.filter(function (k) { return k.indexOf(prefix) === 0; }).sort(byBytes); };
  M.fsRename = function (s, from, to) {
    var mv = function (p) { return p === from ? to : p.indexOf(from + '/') === 0 ? to + p.slice(from.length) : p; };
    s.fs.dirs = s.fs.dirs.map(mv); s.fs.files = s.fs.files.map(mv);
    return s;
  };
  /* The separate requests an object store needs for a folder rename. */
  M.osRenameSteps = function (s, from, to) {
    var steps = [];
    M.osList(s, from).forEach(function (k) { steps.push({ op: 'COPY', key: k, to: to + k.slice(from.length) }); steps.push({ op: 'DELETE', key: k }); });
    return steps;
  };
  M.osApply = function (s, step) {
    if (step.op === 'COPY' || step.op === 'PUT') { var k = step.to || step.key; if (s.os.indexOf(k) < 0) s.os.push(k); }
    if (step.op === 'DELETE') s.os = s.os.filter(function (x) { return x !== step.key; });
    return s;
  };
  /* Seconds to feed a task: read from the disk beside it, or pull over the network. */
  M.shipData = function (o) {
    var disk = 2, net = o.gbps / 8; /* gigabytes a second */
    var local = o.gb / disk + o.codeMb / 1000 / net, remote = o.gb / Math.min(disk, net);
    return { local: local, remote: remote, ratio: remote / local };
  };

  /* ---------- Sharing engines between jobs ---------- */
  /* jobs: {id, arr, tasks, dur, prio, gang}. Policies: fifo, share, hold, urgent. */
  M.schedule = function (jobs, cores, policy, limit) {
    limit = limit || 80;
    var js = jobs.map(function (j) { return { id: j.id, arr: j.arr, dur: j.dur, prio: j.prio || 0, gang: !!j.gang, todo: j.tasks, held: 0, running: 0, started: null, ended: null, wasted: 0 }; });
    var core = [], i, t, dead = false;
    for (i = 0; i < cores; i++) core.push(null);
    var grid = core.map(function () { return []; });
    var free = function () { return core.filter(function (x) { return !x; }).length; };
    var put = function (j, hold) {
      for (var i = 0; i < cores; i++) if (!core[i]) {
        core[i] = hold ? { job: j, hold: true } : { job: j, left: j.dur };
        if (hold) j.held++; else { j.running++; j.todo--; if (j.started === null) j.started = t; }
        return true;
      }
      return false;
    };
    var launchHeld = function (j) {
      core.forEach(function (x) { if (x && x.hold && x.job === j) { x.hold = false; x.left = j.dur; j.running++; j.todo--; } });
      j.held = 0; if (j.started === null) j.started = t;
    };
    /* gives a job what it can have now; false means it is still waiting at the front */
    var serve = function (j) {
      if (j.gang && j.running === 0) { if (free() < j.todo) return false; while (j.todo) put(j); return true; }
      while (j.todo && free()) put(j);
      return j.todo === 0;
    };
    var fair = function (wait) {
      var moved = true;
      while (moved && free()) {
        moved = false;
        var order = wait.filter(function (j) { return j.todo > 0; }).sort(function (x, y) { return (x.running + x.held) - (y.running + y.held) || x.arr - y.arr; });
        for (var b = 0; b < order.length && !moved; b++) {
          var k = order[b];
          if (!k.gang) moved = put(k);
          else if (policy === 'share') { if (free() >= k.todo) { while (k.todo) put(k); moved = true; } }
          else if (k.held < k.todo) { put(k, true); moved = true; if (k.held === k.todo) launchHeld(k); }
        }
      }
    };
    var makeRoom = function (u) {
      var need = u.todo - free();
      if (need <= 0) return;
      core.map(function (x, i) { return { x: x, i: i }; })
        .filter(function (v) { return v.x && v.x.job.prio < u.prio; })
        .sort(function (p, q) { return q.x.left - p.x.left; })
        .slice(0, need).forEach(function (v) { v.x.job.todo++; v.x.job.running--; v.x.job.wasted += v.x.job.dur - v.x.left; core[v.i] = null; });
    };
    for (t = 0; t < limit; t++) {
      var wait = js.filter(function (j) { return j.arr <= t && j.todo > 0; });
      if (policy === 'fifo') { for (i = 0; i < wait.length; i++) if (!serve(wait[i])) break; }
      else if (policy === 'urgent') {
        wait.sort(function (x, y) { return y.prio - x.prio || x.arr - y.arr; });
        for (i = 0; i < wait.length; i++) { makeRoom(wait[i]); if (!serve(wait[i])) break; }
      } else fair(wait);
      for (i = 0; i < cores; i++) grid[i].push(core[i] ? { id: core[i].job.id, hold: !!core[i].hold } : null);
      var busy = core.some(function (x) { return x && !x.hold; }), more = js.some(function (j) { return j.arr > t; });
      if (!busy && !more && core.some(function (x) { return x && x.hold; })) { dead = true; t++; break; }
      for (i = 0; i < cores; i++) if (core[i] && !core[i].hold && --core[i].left === 0) { var f = core[i].job; f.running--; core[i] = null; if (f.todo === 0 && f.running === 0) f.ended = t + 1; }
      if (js.every(function (j) { return j.ended !== null; })) { t++; break; }
    }
    var used = 0, held = 0, cells = t * cores;
    grid.forEach(function (g) { g.forEach(function (x) { if (x && x.hold) held++; else if (x) used++; }); });
    var wasted = js.reduce(function (s, j) { return s + j.wasted; }, 0);
    return { grid: grid, ticks: t, deadlock: dead, used: used, held: held, wasted: wasted, idle: cells - used - held, util: cells ? (used - wasted) / cells : 0,
      jobs: js.map(function (j) { return { id: j.id, arr: j.arr, started: j.started, ended: j.ended, wait: j.started === null ? null : j.started - j.arr, wasted: j.wasted }; }) };
  };

  /* ---------- MapReduce ---------- */
  /* A toy hash you can do in your head: the first letter's place in the alphabet. */
  M.hash = function (key) { return String(key).toLowerCase().charCodeAt(0) - 96; };
  M.mapReduce = function (shards, mapper, reducer, R, rerun) {
    var maps = shards.map(function (sh, m) {
      var run = function () { var out = []; sh.forEach(function (rec) { mapper(rec, function (k, v) { out.push([k, v]); }); }); return out; };
      var out = run(); if (rerun === m) out = run();
      return out;
    });
    var files = maps.map(function (pairs) {
      var f = []; for (var r = 0; r < R; r++) f.push([]);
      pairs.forEach(function (p) { f[M.hash(p[0]) % R].push(p); });
      f.forEach(function (x) { x.sort(function (a, b) { return byBytes(String(a[0]), String(b[0])); }); });
      return f;
    });
    var outs = [];
    for (var r = 0; r < R; r++) {
      var merged = [], out = [], i = 0;
      files.forEach(function (f) { merged = merged.concat(f[r]); });
      merged.sort(function (a, b) { return byBytes(String(a[0]), String(b[0])); });
      while (i < merged.length) {
        var j = i, vals = [];
        while (j < merged.length && merged[j][0] === merged[i][0]) { vals.push(merged[j][1]); j++; }
        var res = reducer(merged[i][0], vals); if (res !== undefined) out.push([merged[i][0], res]);
        i = j;
      }
      outs.push({ merged: merged, out: out });
    }
    return { maps: maps, files: files, reducers: outs };
  };

  /* ---------- Crashes ---------- */
  /* Three stages of eight tasks on four workers. crashes: [{w, t}], t in minutes. */
  M.faultRun = function (mode, crashes, opt) {
    opt = opt || {};
    var S = 3, N = 8, K = 4, every = opt.every || 6, dt = 0.5, taskTime = mode === 'dfs' ? 5.5 : 4;
    var bars = [], notes = [], seen = {}, t = 0, ci = 0, pauseTill = 0, nextSnap = every, done, run, snap, k, s, i;
    var cr = crashes.slice().sort(function (a, b) { return a.t - b.t; });
    var full = function (s) { return done[s].every(function (x) { return x >= 0; }); };
    var fresh = function () { done = []; run = []; for (var s = 0; s < S; s++) { done.push([]); for (var i = 0; i < N; i++) done[s].push(-1); } for (var k = 0; k < K; k++) run.push(null); };
    var strip = function (x) { return x ? { s: x.s, i: x.i, left: x.left } : null; };
    var copy = function (from) { return { done: from.done.map(function (x) { return x.slice(); }), run: from.run.map(strip) }; };
    var open = function (k) { var r = run[k], id = r.s + '.' + r.i; r.bar = { w: k, s: r.s, i: r.i, start: t, end: null, how: 'ok', again: !!seen[id] }; seen[id] = 1; bars.push(r.bar); };
    var close = function (k, how) { var b = run[k] && run[k].bar; if (!b) return; b.end = t; b.how = how; if (b.end <= b.start) bars.splice(bars.indexOf(b), 1); };
    var nextTask = function () {
      var s = S - 1; while (s > 0 && !full(s - 1)) s--; /* the lowest unfinished stage that something above still needs */
      for (var i = 0; i < N; i++) if (done[s][i] < 0 && !run.some(function (r) { return r && r.s === s && r.i === i; })) return { s: s, i: i, left: taskTime };
      return null;
    };
    fresh(); snap = copy({ done: done, run: run });
    for (var guard = 0; guard < 2000 && !full(S - 1); guard++) {
      for (; ci < cr.length && cr[ci].t <= t + 1e-9; ci++) {
        var w = cr[ci].w;
        if (mode === 'restart') {
          for (k = 0; k < K; k++) close(k, k === w ? 'crash' : 'thrown');
          fresh(); notes.push({ t: t, text: 'everything is thrown away and the job starts from the top.' });
        } else if (mode === 'checkpoint') {
          for (k = 0; k < K; k++) close(k, k === w ? 'crash' : 'thrown');
          var back = copy(snap); done = back.done; run = back.run;
          for (k = 0; k < K; k++) if (run[k]) open(k);
          nextSnap = t + every; notes.push({ t: t, text: 'every worker goes back to the last snapshot.' });
        } else {
          var had = !!run[w], lost = 0; close(w, 'crash'); run[w] = null;
          if (mode === 'lineage') for (s = 0; s < S; s++) for (i = 0; i < N; i++) if (done[s][i] === w) { done[s][i] = -1; lost++; }
          notes.push({ t: t, text: mode === 'dfs' ? (had ? 'one running task is lost and starts again. Finished output is safe in shared storage.' : 'that worker was idle, so nothing is lost.') : (had ? 'the running task is lost' : 'nothing was running') + (lost ? (had ? ', plus ' : ', but the crash took ') + lost + (lost === 1 ? ' finished output' : ' finished outputs') + ' that lived only on that worker.' : had ? '. Nothing else was on that worker yet.' : ', and nothing is lost.') });
        }
      }
      if (mode === 'checkpoint' && t >= nextSnap - 1e-9) { snap = copy({ done: done, run: run }); nextSnap = t + every; pauseTill = t + 0.5; bars.push({ w: -1, start: t, end: pauseTill, how: 'snap' }); }
      if (t < pauseTill - 1e-9) { t += dt; continue; }
      for (k = 0; k < K; k++) if (!run[k]) { run[k] = nextTask(); if (run[k]) open(k); }
      t += dt;
      for (k = 0; k < K; k++) if (run[k]) { run[k].left -= dt; if (run[k].left <= 1e-9) { done[run[k].s][run[k].i] = k; close(k, 'ok'); run[k] = null; } }
    }
    return { bars: bars, end: t, notes: notes, redone: bars.filter(function (b) { return b.how !== 'snap' && b.again; }).length };
  };
  /* Expected cost of a task of h hours when the machine is reclaimed p times an hour on average. */
  M.spot = function (h, p, discount) {
    var hours = p === 0 ? h : (Math.exp(p * h) - 1) / p;
    return { hours: hours, attempts: Math.exp(p * h), cost: hours * (1 - discount), onDemand: h };
  };

  /* ---------- Chained jobs vs one dataflow job ---------- */
  M.dataflow = function (on) {
    /* on: {fuse, sortless, memory, stream, reuse}. All false behaves like a chain of MapReduce jobs. */
    var steps = [], boot = on.reuse ? 0.2 : 1.2;
    var add = function (name, min, kind) { steps.push({ name: name, min: min, kind: kind }); };
    var save = function (gb, last) {
      if (last) add('Save the result', gb * 0.05, 'dfs');
      else if (on.memory) add('Keep on the worker', gb * 0.01, 'mem');
      else add('Save three copies', gb * 0.05, 'dfs');
    };
    add('Start workers', boot, 'boot');
    if (on.fuse) add('Read, drop held, price', 7, 'work');
    else {
      add('Read, drop held', 5.5, 'work'); if (!on.sortless) add('Sort nobody needs', 4, 'waste');
      save(60); add('Start workers', boot, 'boot'); add('Read, price', 4.5, 'work');
    }
    add('Shuffle by customer', 5, 'shuffle'); add('Sum per customer', 2, 'work'); save(20);
    if (!on.reuse) add('Start workers', boot, 'boot');
    if (!on.sortless) add('Sort nobody needs', 1.5, 'waste');
    add('Look up region', 2, 'work');
    if (!on.fuse) { save(22); if (!on.reuse) add('Start workers', boot, 'boot'); }
    add('Shuffle by region', 2, 'shuffle'); add('Sum per region', 1, 'work'); save(2, true);
    var sum = steps.reduce(function (s, x) { return s + x.min; }, 0);
    return { steps: steps, sum: sum, total: sum * (on.stream ? 0.82 : 1), saves: steps.filter(function (x) { return x.kind === 'dfs'; }).length };
  };

  /* ---------- Joins ---------- */
  M.joinRows = function (contractFirst) {
    var rows = [
      { k: 'C2', kind: 'contract', v: 3 }, { k: 'C2', kind: 'scan', at: '22:10', v: 40 }, { k: 'C2', kind: 'scan', at: '23:55', v: 60 }, { k: 'C2', kind: 'scan', at: '01:20', v: 50 },
      { k: 'C5', kind: 'contract', v: 2 }, { k: 'C5', kind: 'scan', at: '22:40', v: 80 },
      { k: 'C7', kind: 'contract', v: 5 }, { k: 'C7', kind: 'scan', at: '00:15', v: 20 }, { k: 'C7', kind: 'scan', at: '03:05', v: 30 }];
    return contractFirst ? rows : [1, 2, 0, 3, 5, 4, 7, 8, 6].map(function (i) { return rows[i]; });
  };
  M.joinTrace = function (rows) {
    var held = null, key = null, buf = [], bill = 0, out = [];
    return rows.map(function (r, i) {
      var did;
      /* a new key means the last customer is complete, because the rows are sorted */
      if (r.k !== key) { if (key !== null) out.push([key, bill]); key = r.k; held = null; buf = []; bill = 0; }
      if (r.kind === 'contract') {
        held = r.v; did = buf.length ? 'flush' : 'keep';
        buf.forEach(function (b) { bill += b.v * held; }); buf = [];
      } else if (held) { bill += r.v * held; did = 'emit'; }
      else { buf.push(r); did = 'park'; }
      if (i === rows.length - 1) out.push([key, bill]);
      return { held: held, parked: buf.length, bill: bill, out: out.slice(), did: did };
    });
  };
  /* sizes in GB, mem = free GB in each worker, 1.25 GB/s network per worker */
  M.joinPlan = function (o) {
    var W = o.workers, net = 1.25, sortRate = 0.5, grow = 2.5;
    var moved = (o.big + o.small) * (W - 1) / W;
    var hot = Math.max(o.skew ? 0.25 : 0, 1 / W), share = (o.big + o.small) / W, worst = o.big * hot + o.small / W;
    var need = o.small * grow;
    return {
      merge: { moved: moved, mem: Math.min(o.mem, share), secs: worst / net + share / sortRate + worst / sortRate + worst, ok: true },
      cast: { moved: o.small * (W - 1), mem: need, secs: o.small / net * Math.max(1, Math.log(W) / Math.LN2 / 2) + o.small / 0.3 + o.big / W, ok: need <= o.mem },
      part: { moved: moved, mem: need / W, secs: worst / net + o.small / W / 0.3 + worst, ok: need / W <= o.mem }
    };
  };

  /* ---------- A query planner over three small tables ---------- */
  M.tables = function () {
    var r = M.rng(77), scans = [], wagons = [], customers = [], i;
    for (i = 0; i < 40; i++) customers.push({ cust: i, country: i < 4 ? 'NO' : 'other' });
    for (i = 0; i < 300; i++) wagons.push({ wagon: i, cust: Math.floor(r() * 40), type: r() < 0.1 ? 'tank' : 'box' });
    for (i = 0; i < 6000; i++) scans.push({ wagon: Math.floor(r() * 300), day: Math.floor(r() * 30) });
    return { scans: scans, wagons: wagons, customers: customers };
  };
  M.queryRun = function (T, order, early, prune) {
    var cols = { scans: 9, wagons: 12, customers: 15 }, need = { scans: 2, wagons: 3, customers: 2 };
    var pass = { scans: function () { return true; }, wagons: function (x) { return x.type === 'tank'; }, customers: function (x) { return x.country === 'NO'; } };
    var link = { 'scans.wagons': 'wagon', 'wagons.scans': 'wagon', 'wagons.customers': 'cust', 'customers.wagons': 'cust' };
    var cells = 0, steps = [], load = function (n) { cells += T[n].length * (prune ? need[n] : cols[n]); return early ? T[n].filter(pass[n]) : T[n]; };
    var cur = load(order[0]), have = [order[0]], work = cur.length, cross = false;
    steps.push({ name: order[0], rows: cur.length });
    for (var i = 1; i < order.length; i++) {
      var n = order[i], side = load(n), key = null, out = [];
      have.forEach(function (h) { key = key || link[h + '.' + n]; });
      if (!key) { work += cur.length * side.length; steps.push({ name: n, rows: cur.length * side.length, cross: true }); cross = true; break; }
      var idx = {}; side.forEach(function (x) { (idx[x[key]] = idx[x[key]] || []).push(x); });
      cur.forEach(function (x) { (idx[x[key]] || []).forEach(function (y) { out.push(Object.assign({}, x, y)); }); });
      work += side.length + out.length; steps.push({ name: n, rows: out.length }); cur = out; have.push(n);
    }
    return { steps: steps, cells: cells, work: work, cross: cross, result: cross ? null : cur.filter(function (x) { return x.type === 'tank' && x.country === 'NO'; }).length };
  };

  /* ---------- A night of dependent jobs ---------- */
  M.flowJobs = [
    { id: 'scans', name: 'Pull gate scans', needs: [], dur: 3 }, { id: 'orders', name: 'Pull orders', needs: [], dur: 2 },
    { id: 'clean', name: 'Clean scans', needs: ['scans'], dur: 3 }, { id: 'bill', name: 'Bill customers', needs: ['clean', 'orders'], dur: 4 },
    { id: 'delays', name: 'Delay report', needs: ['clean'], dur: 2 }, { id: 'forecast', name: 'Demand forecast', needs: ['orders'], dur: 5 },
    { id: 'board', name: 'Morning dashboard', needs: ['bill', 'delays'], dur: 2 }];
  /* faults: {id: 'once' | 'always'}; keep: ids whose output survives from an earlier run */
  M.flowRun = function (faults, retries, keep) {
    var st = {}, t;
    M.flowJobs.forEach(function (j) { st[j.id] = { state: keep && keep[j.id] ? 'kept' : 'wait', tries: 0, spans: [] }; });
    var is = function (n, list) { return list.indexOf(st[n].state) >= 0; };
    for (t = 0; t < 60; t++) {
      M.flowJobs.forEach(function (j) {
        var s = st[j.id]; if (s.state !== 'run' || s.end !== t) return;
        var bad = faults[j.id] === 'always' || (faults[j.id] === 'once' && s.tries === 1);
        s.spans[s.spans.length - 1].bad = bad;
        s.state = !bad ? 'done' : s.tries <= retries ? 'wait' : 'failed';
      });
      M.flowJobs.forEach(function (j) {
        var s = st[j.id]; if (s.state !== 'wait') return;
        if (j.needs.some(function (n) { return is(n, ['failed', 'blocked']); })) s.state = 'blocked';
        else if (j.needs.every(function (n) { return is(n, ['done', 'kept']); })) { s.state = 'run'; s.tries++; s.end = t + j.dur; s.spans.push({ from: t, to: s.end }); }
      });
      if (M.flowJobs.every(function (j) { return is(j.id, ['done', 'kept', 'failed', 'blocked']); })) break;
    }
    return { jobs: st, end: t };
  };

  /* ---------- Supersteps on a small network ---------- */
  M.net = { nodes: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J'], edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['E', 'G'], ['G', 'H'], ['H', 'J'], ['F', 'J']] };
  M.bspStart = function (src) { var v = {}; M.net.nodes.forEach(function (n) { v[n] = n === src ? 0 : Infinity; }); return { round: 0, val: v, active: [src], mail: [], halted: false, sent: 0 }; };
  /* One superstep: read the post sent in the round before, update, write new post. It is delivered after the barrier. */
  M.bspStep = function (s, cut) {
    if (s.halted) return s;
    var mail = [], val = Object.assign({}, s.val), inbox = {}, active = s.round ? [] : s.active.slice();
    s.mail.forEach(function (m) { inbox[m.to] = Math.min(m.v, inbox[m.to] === undefined ? Infinity : inbox[m.to]); });
    Object.keys(inbox).forEach(function (n) { if (inbox[n] < val[n]) { val[n] = inbox[n]; active.push(n); } });
    active.forEach(function (n) { M.net.edges.forEach(function (e, i) { if (cut[i]) return; var to = e[0] === n ? e[1] : e[1] === n ? e[0] : null; if (to) mail.push({ from: n, to: to, v: val[n] + 1, e: i }); }); });
    return { round: s.round + 1, val: val, active: active, mail: mail, halted: !mail.length, sent: s.sent + mail.length };
  };

  /* ---------- Cleaning text for a language model ---------- */
  M.docs = [
    '<p>Hump yards sort wagons by gravity.</p>',
    '<div>Hump yards sort wagons by gravity.</div>',
    '<p>Buy buy buy!!! $$$ click here $$$</p>',
    '<h1>Signals</h1><p>A red lamp means stop &amp; wait.</p>',
    '<p>   </p>',
    '<p>Points move the rails so a train can change track.</p>',
    '<p>zx9 qq 7731 ;;;; //// 00</p>',
    '<li>Points move the rails so a train can change track!</li>'];
  M.prep = function (on) {
    var d = M.docs.map(function (x, i) { return { i: i, text: x }; }), trail = [{ name: 'Raw pages', n: d.length }], why = {};
    if (on.strip) { d.forEach(function (x) { x.text = x.text.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }); trail.push({ name: 'Markup removed', n: d.length }); }
    if (on.quality) {
      d = d.filter(function (x) {
        var plain = x.text.replace(/<[^>]+>/g, ' '), kinds = {}, odd = (plain.match(/[$!;\/0-9]/g) || []).length;
        (plain.match(/[A-Za-z]{3,}/g) || []).forEach(function (w) { kinds[w.toLowerCase()] = 1; });
        var ok = Object.keys(kinds).length >= 4 && odd < 6; if (!ok) why[x.i] = 'low quality'; return ok;
      });
      trail.push({ name: 'Junk dropped', n: d.length });
    }
    if (on.dedupe) {
      var seen = {};
      d = d.filter(function (x) { var k = x.text.toLowerCase().replace(/[.!]/g, '').trim(); if (seen[k]) { why[x.i] = 'duplicate'; return false; } seen[k] = 1; return true; });
      trail.push({ name: 'Copies dropped', n: d.length });
    }
    var tokens = 0;
    d.forEach(function (x) { x.tokens = x.text.toLowerCase().match(/[a-z]+|[0-9]|[^\sa-z0-9]/g) || []; tokens += x.tokens.length; });
    return { docs: d, trail: trail, why: why, tokens: tokens };
  };

  /* ---------- Handing results to the live system ---------- */
  /* 24 tasks of 5,000 rows. The database takes 10,000 operations a second; customers already use 4,000. */
  M.handover = function (o) {
    var CAP = 10000, LIVE = 4000, ROWS = 5000, total = 24 * ROWS, at = 9 * ROWS, REDO = 3000;
    var out = [], stored = 0, visible = 0, dup = 0, q = 0, made = 0, crashed = false, stopped = false, doneAt = null, worst = 0, t;
    var lat = function (load) { return load >= CAP * 0.98 ? 900 : Math.round(8 / (1 - load / CAP)); };
    var rate = o.how === 'direct' ? o.workers * 1500 : 30000;
    for (t = 1; t < 400; t++) {
      var jobLoad = 0, hit = false;
      if (!stopped && made < total) {
        var p = Math.min(rate, total - made);
        if (o.how === 'direct') { jobLoad = p; p = Math.min(p, CAP - LIVE); stored += p; }
        if (o.how === 'stream') q += p;
        made += p;
        hit = o.crash && !crashed && made >= at;
      }
      if (hit) {
        crashed = true;
        if (o.recover === 'abort') stopped = true;
        else if (o.how === 'bulk') made -= REDO; /* unfinished files are binned and written again */
        else { /* the retried task sends its rows again; only a key lets the store see that they are repeats */
          if (!o.key) dup += REDO;
          if (o.how === 'stream') q += REDO; else if (!o.key) stored += REDO;
        }
      }
      if (o.how === 'stream') { jobLoad = Math.min(q, o.pace); q -= jobLoad; stored += jobLoad; }
      var fin = !stopped && made >= total && q <= 0;
      if (o.how === 'bulk') { if (fin && doneAt === null) doneAt = t + 3; if (doneAt) jobLoad = 300; if (doneAt === t) stored = total; visible = stored; }
      else { if (fin && doneAt === null) doneAt = t; visible = o.gate && !fin ? 0 : o.key ? Math.min(stored, total) : stored; }
      var load = LIVE + jobLoad, l = lat(load); worst = Math.max(worst, l);
      out.push({ t: t, load: load, lat: l, visible: visible, queue: q });
      if ((doneAt !== null && t >= doneAt) || (stopped && q <= 0 && t >= 12)) break;
    }
    return { ticks: out, secs: out.length, worst: worst, dup: dup, visible: visible, total: total, finished: doneAt !== null, partialSeen: out.some(function (x) { return x.visible > 0 && x.visible < total; }), cap: CAP, live: LIVE };
  };

  /* ---------- The last round: three nights, six decisions each ---------- */
  /* The facts change from brief to brief, so a choice that saves one night can sink another. */
  M.briefs = {
    bill: { name: 'The big billing run', start: 0, text: '2 TB of scans, ready at 22:00. A 50 MB table of contracts. One customer owns a quarter of all scans.' },
    customs: { name: 'The customs check', start: 0, text: '2 TB of scans, ready at 22:00. Before billing, they must be matched with 900 GB of customs papers. Each worker has 16 GB of memory, and no customer stands out.' },
    late: { name: 'The late delivery', start: 360, text: '500 GB of scans that only arrive at 04:00. A 50 MB table of contracts. Spot machines are being taken back every few minutes tonight, and office staff type notes into the live bills table all day.' }
  };
  M.night = function (d, id) {
    var B = M.briefs[id || 'bill'], late = id === 'late', customs = id === 'customs', f = late ? 0.3 : 1;
    var log = [], min = B.start, wrong = [];
    var add = function (m, text, good, hurt) { log.push({ at: min, min: m, text: text, good: good, hurt: !!hurt }); min += m; if (hurt) wrong.push(hurt); };
    add(late ? 6 : 20, 'The job reads ' + (late ? '500 GB' : '2 TB') + ' of gate scans from the object store.', true);
    if (d.join === 'merge') {
      if (customs) add(130, 'The sort-merge join shuffles both tables, 2.9 TB in all. It takes a while, but no worker holds more than the front of each file.', true);
      else add(late ? 55 : 170, 'The sort-merge join shuffles every scan to meet a table of 50 MB.' + (late ? '' : ' The worker holding the biggest customer runs long after the others are done.'), false);
    } else if (d.join === 'lookup') add(late ? 140 : 480, 'Forty workers ask the live database about every scan, one request at a time.', false);
    else if (customs) add(430, 'Every worker tries to load 900 GB of customs papers into 16 GB of memory, and dies. Each retry dies the same way, until somebody is woken at last and rewrites the join to shuffle both sides.', false);
    else add(late ? 8 : 25, 'The broadcast join copies the 50 MB contract table to every worker. The scans stay where they are.', true);
    if (d.engine === 'chain') add(Math.round(150 * f), 'Four chained MapReduce jobs each save replicated output before the next can begin.', false);
    else add(Math.round(50 * f), 'One dataflow job runs neighbouring steps together and keeps in-between data on the workers.', true);
    if (d.machines === 'spot') { if (late) add(80, 'Spot machines vanish every few minutes. Even five minute tasks are killed again and again before they finish.', false); else add(12, 'Nine spot machines are taken back. Their five minute tasks rerun elsewhere.', true); }
    else if (d.machines === 'spotlong') add(late ? 260 : 120, late ? 'No spot machine stays long enough to finish a two hour task. Somebody gives up and moves the job to normal machines.' : 'Nine spot machines are taken back, most of the way through two hour tasks. All of that work is lost.', false);
    else add(0, late ? 'Spot machines come and go all night. Yours are on demand, so you keep every one of them, at full price.' : 'The cloud reclaims spot machines tonight. Yours are on demand, so nothing happens, at full price.', true);
    if (d.input === 'keep') add(late ? 8 : 20, "Yesterday’s code billed chilled wagons ten times over. You roll back and rebuild the bills from the untouched scans.", true);
    else add(late ? 25 : 70, "Yesterday’s code billed chilled wagons ten times over, and it changed the scans in place. The original tonnes are gone, so the team guesses.", false, 'Bills for chilled wagons are still guesses.');
    if (d.flow === 'cron') add(15, 'The billing job starts by the clock while one of its inputs is still being written.', false, 'Billing read a half-written input.');
    else add(2, 'The scheduler starts billing the moment both inputs are complete.', true);
    if (d.serve === 'direct') add(late ? 25 : 45, 'Every task writes rows straight into the live database. Pages crawl, and customers can see half-finished bills.', false, 'Customers saw partial bills.');
    else if (d.serve === 'stream') add(late ? 15 : 25, 'Bills flow through a stream at a steady pace, and stay hidden until the finished marker arrives.', true);
    else if (late) add(8, 'The store swaps in a complete new set of files. The notes that staff typed into the old one since yesterday are not in it.', false, 'A day of notes from the office is gone.');
    else add(12, 'The job builds the lookup files itself, and the store switches over in one move.', true);
    var spot = d.machines !== 'ondemand', cost = Math.round((min - B.start) / 60 * 40 * (spot ? 0.3 : 1));
    return { log: log, min: min, late: min - 480, wrong: wrong, cost: cost, onTime: min <= 480, right: !wrong.length, cheap: cost <= 70 };
  };

  /* ---------- A cluster you can unplug ---------- */
  /* Four machines with four bays each. The manager only knows what heartbeats tell it. */
  M.newCluster = function () { return { t: 0, job: null, log: [], machines: [0, 1, 2, 3].map(function (i) { return { id: i, gpu: i > 1, bays: 4, cable: true, seen: 0, dead: false }; }) }; };
  M.MISSED = 3;
  M.clusterNote = function (c, who, text) { c.log.push({ t: c.t, who: who, text: text }); };
  M.clusterPlace = function (c) {
    if (!c.job) return 0;
    var got = {}, n = 0;
    c.job.tasks.forEach(function (k) {
      if (k.state !== 'wait') return;
      var best = null, room = 0;
      c.machines.forEach(function (m) { var free = m.bays - c.job.tasks.filter(function (x) { return x.state === 'run' && x.m === m.id; }).length; if (!m.dead && (m.gpu || !c.job.gpu) && free > room) { best = m; room = free; } });
      if (!best) return;
      k.state = 'run'; k.m = best.id; k.left = c.job.dur; (got[best.id] = got[best.id] || []).push(k.id); n++;
    });
    Object.keys(got).forEach(function (i) { M.clusterNote(c, 'Scheduler', 'Machine ' + (+i + 1) + ' gets ' + (got[i].length === 1 ? 'task ' : 'tasks ') + got[i].join(', ') + '.'); });
    return n;
  };
  M.clusterSubmit = function (c, n, gpu, dur) {
    c.job = { gpu: gpu, dur: dur || 8, done: false, tasks: [] };
    for (var i = 1; i <= n; i++) c.job.tasks.push({ id: i, state: 'wait', m: null, left: 0, tries: 0 });
    M.clusterNote(c, 'Your request', n + ' tasks, one bay each' + (gpu ? ', on machines with a GPU.' : ', on any machine.'));
    M.clusterPlace(c);
    var w = c.job.tasks.filter(function (k) { return k.state === 'wait'; }).length;
    if (w) M.clusterNote(c, 'Scheduler', w + ' must wait. No machine that fits has a free bay.');
    return c;
  };
  M.clusterCable = function (c, i) {
    var m = c.machines[i]; m.cable = !m.cable;
    if (m.cable && m.dead) { m.dead = false; M.clusterNote(c, 'Executor ' + (i + 1), 'Back in touch. It drops its old tasks, which run elsewhere now, and offers empty bays.'); }
    if (m.cable) m.seen = c.t;
    return m.cable;
  };
  M.clusterTick = function (c) {
    c.t++;
    c.machines.forEach(function (m) {
      if (m.cable) {
        m.seen = c.t;
        if (c.job) c.job.tasks.forEach(function (k) { if (k.state === 'run' && k.m === m.id && --k.left <= 0) { k.state = 'done'; M.clusterNote(c, 'Executor ' + (m.id + 1), 'Task ' + k.id + ' finished.'); } });
      } else if (!m.dead && c.t - m.seen < M.MISSED) {
        /* cut off, yet still working: nobody hears about it until the cable is back */
        if (c.job) c.job.tasks.forEach(function (k) { if (k.state === 'run' && k.m === m.id) k.left--; });
      } else if (!m.dead) {
        m.dead = true; var lost = [];
        if (c.job) c.job.tasks.forEach(function (k) { if (k.state === 'run' && k.m === m.id) { k.state = 'wait'; k.m = null; k.tries++; lost.push(k.id); } });
        M.clusterNote(c, 'Resource manager', M.MISSED + ' heartbeats missing from machine ' + (m.id + 1) + '. Marked as dead.' + (lost.length ? ' ' + (lost.length === 1 ? 'Task ' : 'Tasks ') + lost.join(', ') + ' must run again.' : ''));
      }
    });
    M.clusterPlace(c);
    if (c.job && !c.job.done && c.job.tasks.every(function (k) { return k.state === 'done'; })) { c.job.done = true; M.clusterNote(c, 'Scheduler', 'All ' + c.job.tasks.length + ' tasks are finished.'); }
    return c;
  };

  /* ---------- The same script, eager and lazy ---------- */
  /* Returns what each line does. Row counts come from really doing the joins and filters. */
  M.frame = function (T, lazy, sorted, seed) {
    var byWagon = {}, tank = T.wagons.filter(function (w) { return w.type === 'tank'; }), isTank = {};
    T.wagons.forEach(function (w) { byWagon[w.wagon] = w; }); tank.forEach(function (w) { isTank[w.wagon] = 1; });
    var hits = []; T.scans.forEach(function (s, i) { if (isTank[s.wagon]) hits.push(i); });
    var first;
    if (sorted || !lazy) first = hits.slice(0, 3);
    else { var part = Math.floor(M.rng(seed * 7919 + 3)() * 8); first = hits.filter(function (i) { return i % 8 === part; }).slice(0, 3); }
    var n = T.scans.length, w = T.wagons.length, sort = sorted ? hits.length : 0;
    var eager = [n, w + n, n, sort, 0], plan = [];
    var big = function (x) { return String(x).replace(/\B(?=(\d{3})+$)/, ','); };
    if (lazy) plan = ['Read wagons, keep tanks: ' + big(w) + ' rows in, ' + tank.length + ' out', 'Read scans, keep only those wagons: ' + big(n) + ' rows in, ' + hits.length + ' out'].concat(sorted ? ['Sort those ' + hits.length + ' rows'] : [], ['Hand over three']);
    return { costs: lazy ? [0, 0, 0, 0, w + n + hits.length + sort] : eager, plan: plan, first: first, total: lazy ? w + n + hits.length + sort : eager.reduce(function (a, b) { return a + b; }, 0), hits: hits.length };
  };

  root.Models = M;
})(typeof window !== 'undefined' ? window : globalThis);
