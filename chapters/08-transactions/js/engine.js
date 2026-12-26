/*
 * A small transaction engine.
 *
 * It really executes two (or more) transactions, one statement at a time, in
 * whatever order it is given, and applies the rules of the chosen isolation
 * level: row versions, visibility, write locks, shared locks, range locks,
 * deadlock detection and commit-time checks. Nothing here is scripted per
 * story; the stories in scenarios.js are only data.
 *
 * Levels
 *   NONE  no isolation at all: reads and writes hit the newest value
 *   RU    read uncommitted: write locks, dirty reads allowed
 *   RC    read committed: write locks, each statement sees committed data
 *   SI    snapshot isolation: one snapshot per transaction, first updater wins
 *   SIX   snapshot isolation without the lost-update check; as in InnoDB, a
 *         locking read still gets the newest committed row
 *   2PL   strict two-phase locking with range (predicate) locks
 *   SSI   snapshot isolation plus a check of every premise at commit
 */
(function (root) {
  'use strict';

  var LEVELS = {
    NONE: { name: 'No isolation', short: 'None', writeLocks: false },
    RU: { name: 'Read uncommitted', short: 'Read uncommitted', writeLocks: true },
    RC: { name: 'Read committed', short: 'Read committed', writeLocks: true },
    SI: { name: 'Snapshot isolation', short: 'Snapshot', writeLocks: true, snapshot: true, detect: true },
    SIX: { name: 'Snapshot, no lost-update check', short: 'Snapshot (no check)', writeLocks: true, snapshot: true },
    '2PL': { name: 'Two-phase locking', short: '2PL', writeLocks: true, readLocks: true },
    SSI: { name: 'Serializable snapshot isolation', short: 'SSI', writeLocks: true, snapshot: true, detect: true, certify: true }
  };

  function copy(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }

  function run(sc, order, level) {
    var L = LEVELS[level];
    var rows = {};            // key -> [{val, by}]
    var status = { 0: 'committed' };
    var commitTime = { 0: 0 };
    var clock = 0;
    var nextTx = sc.firstTx || 11;
    var locks = {};           // key -> {txid: 'S' | 'X'}
    var ranges = [];          // {tx, match}
    var events = [];
    var all = [];             // every transaction attempt
    var live = {};            // name -> current attempt

    Object.keys(sc.init).forEach(function (k) { rows[k] = [{ val: copy(sc.init[k]), by: 0 }]; });

    function begin(name) {
      var t = {
        id: nextTx++, name: name, pc: 0, vars: {}, reads: {}, scans: [], wrote: {},
        backlog: 0, waitingOn: null, active: null, stage: 'running', seq: {}
      };
      status[t.id] = 'active';
      t.active = {};
      all.forEach(function (o) { if (status[o.id] === 'active') t.active[o.id] = true; });
      all.push(t);
      live[name] = t;
      return t;
    }

    function newest(k) {
      var vs = rows[k] || [];
      for (var i = vs.length - 1; i >= 0; i--) if (status[vs[i].by] !== 'aborted') return vs[i];
      return null;
    }
    function newestCommitted(k) {
      var vs = rows[k] || [], best = null;
      for (var i = 0; i < vs.length; i++) if (status[vs[i].by] === 'committed') best = vs[i];
      return best;
    }
    function inSnapshot(t, by) {
      if (by === 0 || by === t.id) return true;
      if (t.active[by]) return false;           // in progress when t began
      if (by > t.id) return false;              // began after t
      return status[by] === 'committed';        // aborted writers never count
    }
    function visible(t, k) {
      var vs = rows[k] || [], i;
      if (level === 'NONE' || level === 'RU') return newest(k);
      for (i = vs.length - 1; i >= 0; i--) {
        if (vs[i].by === t.id) return vs[i];
        if (L.snapshot ? inSnapshot(t, vs[i].by) : status[vs[i].by] === 'committed') return vs[i];
      }
      return null;
    }
    function latestSettled(t, k) {              // what an UPDATE sees once it holds the lock
      var vs = rows[k] || [];
      for (var i = vs.length - 1; i >= 0; i--) {
        if (vs[i].by === t.id || status[vs[i].by] === 'committed') return vs[i];
      }
      return null;
    }

    function holders(t, k, mode) {
      var h = locks[k] || {}, out = [];
      Object.keys(h).forEach(function (id) {
        id = +id;
        if (id !== t.id && (mode === 'X' || h[id] === 'X')) out.push(id);
      });
      return out;
    }
    function grant(t, k, mode) {
      locks[k] = locks[k] || {};
      if (locks[k][t.id] !== 'X') locks[k][t.id] = mode;
    }
    function rangeHolders(t, k, val) {
      var out = [], old = newest(k);
      ranges.forEach(function (r) {
        if (r.tx === t.id || status[r.tx] !== 'active') return;
        if (r.match(k, val) || (old && r.match(k, old.val))) out.push(r.tx);
      });
      return out;
    }

    function put(t, k, val) {
      (rows[k] = rows[k] || []).push({ val: copy(val), by: t.id });
      t.wrote[k] = true;
      t.seq['w:' + k] = ++clock;
    }

    /* Returns null when done, or {wait: [...]} or {abort: reason}. */
    function attempt(t, step, note) {
      var keys, waits, v, i, k;
      switch (step.op) {
        case 'read':
          keys = step.keys || [step.key];
          if (L.readLocks || (step.lock && L.writeLocks)) {
            var mode = step.lock ? 'X' : 'S';
            waits = [];
            keys.forEach(function (q) { waits = waits.concat(holders(t, q, mode)); });
            if (waits.length) return { wait: waits };
            keys.forEach(function (q) { grant(t, q, mode); });
          }
          if (step.lock && L.detect) {
            for (i = 0; i < keys.length; i++) {
              v = newestCommitted(keys[i]);
              if (v && !inSnapshot(t, v.by)) return { abort: 'changed', key: keys[i] };
            }
          }
          var got = {};
          keys.forEach(function (q) {
            // A locking read wants the newest committed row. With the lost-update
            // check that is also the snapshot's row, or we have aborted above.
            var ver = step.lock && L.writeLocks ? latestSettled(t, q) : visible(t, q);
            got[q] = ver ? copy(ver.val) : null;
            t.reads[q] = ++clock;
            if (ver && ver.by !== t.id && status[ver.by] === 'active') note.dirty = true;
          });
          t.vars[step.as || keys[0]] = step.keys ? got : got[step.key];
          note.saw = step.keys ? got : got[step.key];
          return null;

        case 'scan':
          var hits = [];
          if (L.readLocks) {
            waits = [];
            Object.keys(rows).forEach(function (q) {
              // Old value or new value: either one matching makes the row relevant.
              var relevant = rows[q].some(function (ver) { return status[ver.by] !== 'aborted' && step.match(q, ver.val); });
              if (relevant) waits = waits.concat(holders(t, q, 'S'));
            });
            if (waits.length) return { wait: waits };
          }
          Object.keys(rows).forEach(function (q) {
            var ver = visible(t, q);
            if (ver && step.match(q, ver.val)) hits.push(q);
          });
          if (step.lock && L.writeLocks) {      // FOR UPDATE can only lock rows it found
            waits = [];
            hits.forEach(function (q) { waits = waits.concat(holders(t, q, 'X')); });
            if (waits.length) return { wait: waits };
            hits.forEach(function (q) { grant(t, q, 'X'); });
          }
          if (L.readLocks) {
            hits.forEach(function (q) { grant(t, q, 'S'); });
            ranges.push({ tx: t.id, match: step.match });
          }
          t.scans.push({ match: step.match, at: ++clock });
          t.vars[step.as] = hits;
          note.saw = hits;
          return null;

        case 'write':
        case 'insert':
        case 'atomic':
        case 'cas':
          if (step.when && !step.when(t.vars)) { note.skipped = true; return null; }
          k = step.key;
          if (L.writeLocks) {
            waits = holders(t, k, 'X');
            if (L.readLocks) {
              v = latestSettled(t, k);
              waits = waits.concat(rangeHolders(t, k, step.op === 'atomic' ? step.fn(copy(v ? v.val : null)) : step.val(t.vars)));
            }
            if (waits.length) return { wait: waits };
            grant(t, k, 'X');
          }
          if (L.detect) {
            v = newestCommitted(k);
            if (v && !inSnapshot(t, v.by)) return { abort: 'changed', key: k };
          }
          if (step.op === 'atomic') {
            v = L.writeLocks ? latestSettled(t, k) : newest(k);
            put(t, k, step.fn(copy(v ? v.val : null)));
          } else if (step.op === 'cas') {
            v = L.writeLocks ? latestSettled(t, k) : newest(k);
            if (!step.expect(v ? v.val : null, t.vars)) return { abort: 'cas', key: k };
            put(t, k, step.val(t.vars));
          } else {
            put(t, k, step.val(t.vars));
          }
          note.wrote = copy(rows[k][rows[k].length - 1].val);
          return null;

        case 'commit':
          if (L.certify && Object.keys(t.wrote).length) {
            var stale = findStale(t);
            if (stale) return { abort: 'premise', key: stale.key, how: stale.how };
          }
          status[t.id] = 'committed';
          commitTime[t.id] = ++clock;
          t.stage = 'committed';
          release(t);
          return null;

        case 'rollback':
          status[t.id] = 'aborted';
          t.stage = 'rolledback';
          release(t);
          return null;
      }
      return null;
    }

    /* Has anything this transaction read been changed by someone who committed
       after its snapshot was taken? "how" says which of the two cases it was. */
    function findStale(t) {
      var found = null;
      Object.keys(rows).forEach(function (k) {
        rows[k].forEach(function (ver, i) {
          if (found || ver.by === t.id || status[ver.by] !== 'committed' || inSnapshot(t, ver.by)) return;
          var writer = all.filter(function (o) { return o.id === ver.by; })[0];
          var wroteAt = writer ? writer.seq['w:' + k] : 0;
          var readAt = t.reads[k];
          t.scans.forEach(function (s) {
            var before = i > 0 ? rows[k][i - 1].val : undefined;
            if (s.match(k, ver.val) || (before !== undefined && s.match(k, before))) readAt = readAt || s.at;
          });
          if (readAt) found = { key: k, how: wroteAt < readAt ? 'ignored' : 'tripwire' };
        });
      });
      return found;
    }

    function release(t) {
      Object.keys(locks).forEach(function (k) { delete locks[k][t.id]; });
      ranges = ranges.filter(function (r) { return r.tx !== t.id; });
    }

    function byId(id) { return all.filter(function (o) { return o.id === id; })[0]; }

    function closesCycle(t) {
      var seen = {}, stack = (t.waitingOn || []).slice();
      while (stack.length) {
        var id = stack.pop();
        if (id === t.id) return true;
        if (seen[id]) continue;
        seen[id] = true;
        var o = byId(id);
        if (o && o.stage === 'waiting') stack = stack.concat(o.waitingOn);
      }
      return false;
    }

    function picture() {
      var out = {};
      Object.keys(rows).forEach(function (k) {
        var c = newestCommitted(k), n = newest(k);
        out[k] = { committed: c ? copy(c.val) : null, exists: !!c, wet: null };
        if (n && status[n.by] === 'active') {
          var w = byId(n.by);
          out[k].wet = { val: copy(n.val), by: w.name };
        }
      });
      return out;
    }

    function log(t, step, type, extra) {
      var e = { tx: t.name, id: t.id, attempt: t.attempt || 1, i: step ? step.i : -1, type: type, db: picture() };
      Object.keys(extra || {}).forEach(function (k) { e[k] = extra[k]; });
      events.push(e);
      return e;
    }

    function advance(t) {
      var step = sc.txs[t.name][t.pc];
      if (!step) return false;
      step = Object.assign({ i: t.pc }, step);
      var note = {}, r = attempt(t, step, note);
      if (!r) {
        t.stage = t.stage === 'waiting' ? 'running' : t.stage;
        note.resumed = !!t.waitingOn;
        t.waitingOn = null;
        t.pc++;
        log(t, step, step.op === 'commit' ? 'commit' : step.op === 'rollback' ? 'rollback' : note.skipped ? 'skip' : 'do', note);
        return true;
      }
      if (r.wait) {
        t.waitingOn = r.wait.filter(function (x, i, a) { return a.indexOf(x) === i; });
        var first = t.stage !== 'waiting';
        t.stage = 'waiting';
        if (closesCycle(t)) { kill(t, step, 'deadlock'); return true; }
        if (first) log(t, step, 'wait', { on: t.waitingOn.map(function (id) { return byId(id).name; }) });
        return false;
      }
      kill(t, step, r.abort, r);
      return true;
    }

    function kill(t, step, reason, r) {
      status[t.id] = 'aborted';
      t.stage = 'killed';
      release(t);
      log(t, step, 'abort', { reason: reason, key: r && r.key, how: r && r.how });
    }

    function settle() {                         // wake anyone whose wait is over
      var moved = true;
      while (moved) {
        moved = false;
        Object.keys(live).forEach(function (n) {
          var t = live[n];
          while (t.stage === 'waiting' || (t.stage === 'running' && t.backlog > 0)) {
            var wasWaiting = t.stage === 'waiting';
            if (!advance(t)) break;
            moved = true;
            if (!wasWaiting) t.backlog--;
          }
        });
      }
    }

    order.forEach(function (name) {
      var t = live[name] || begin(name);
      if (t.stage === 'waiting') { t.backlog++; return; }
      if (t.stage !== 'running') return;
      advance(t);
      settle();
    });
    settle();

    /* The application runs an aborted transaction again from the top. */
    var retried = [];
    Object.keys(live).forEach(function (n) {
      if (live[n].stage !== 'killed') return;
      retried.push(n);
      var t = begin(n);
      t.attempt = 2;
      log(t, null, 'retry');
      while (t.stage === 'running' && t.pc < sc.txs[n].length) if (!advance(t)) break;
    });

    var final = {}, reads = {}, outcome = {};
    Object.keys(rows).forEach(function (k) {
      var c = level === 'NONE' ? newest(k) : newestCommitted(k);
      if (c) final[k] = copy(c.val);
    });
    Object.keys(live).forEach(function (n) {
      outcome[n] = live[n].stage;
      if (live[n].stage === 'committed') reads[n] = copy(live[n].vars);
    });
    return {
      events: events, final: final, reads: reads, outcome: outcome, retried: retried,
      waited: events.some(function (e) { return e.type === 'wait'; }),
      deadlock: events.some(function (e) { return e.reason === 'deadlock'; }),
      signature: JSON.stringify([sortKeys(final), sortKeys(reads)])
    };
  }

  function sortKeys(o) {
    if (Array.isArray(o)) return o.map(sortKeys);
    if (!o || typeof o !== 'object') return o;
    var out = {};
    Object.keys(o).sort().forEach(function (k) { out[k] = sortKeys(o[k]); });
    return out;
  }

  /* What the same transactions produce when they simply take turns. */
  function serialOutcomes(sc) {
    if (sc._serial) return sc._serial;
    var a = sc.txs.A.map(function () { return 'A'; }), b = sc.txs.B.map(function () { return 'B'; });
    sc._serial = [run(sc, a.concat(b), '2PL'), run(sc, b.concat(a), '2PL')];
    return sc._serial;
  }

  /* "crime" means: no serial order could have produced this result. */
  function judge(sc, result) {
    var ok = serialOutcomes(sc).some(function (s) { return s.signature === result.signature; });
    return { crime: !ok, story: ok ? null : (sc.tell ? sc.tell(result) : null) };
  }

  /* Every way of merging the two statement lists. */
  function allOrders(sc) {
    var na = sc.txs.A.length, nb = sc.txs.B.length, out = [];
    (function rec(a, b, acc) {
      if (a === na && b === nb) { out.push(acc); return; }
      if (a < na) rec(a + 1, b, acc.concat('A'));
      if (b < nb) rec(a, b + 1, acc.concat('B'));
    })(0, 0, []);
    return out;
  }

  function survey(sc, level) {
    var res = allOrders(sc).map(function (o) {
      var r = run(sc, o, level), j = judge(sc, r);
      return { order: o, crime: j.crime, waited: r.waited, retried: r.retried.length > 0, deadlock: r.deadlock };
    });
    return {
      cells: res, total: res.length,
      crimes: res.filter(function (x) { return x.crime; }).length,
      waits: res.filter(function (x) { return x.waited; }).length,
      retries: res.filter(function (x) { return x.retried; }).length
    };
  }

  root.TxEngine = { LEVELS: LEVELS, run: run, judge: judge, allOrders: allOrders, survey: survey, serialOutcomes: serialOutcomes };
})(typeof window !== 'undefined' ? window : globalThis);
