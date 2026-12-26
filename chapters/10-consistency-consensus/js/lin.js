/* A small linearizability checker for a single register.
   It searches for an order of the operations that (1) keeps "A finished before B started"
   and (2) makes every answer true for one copy of the value. */
(function (root) {
  "use strict";
  const Moot = (root.Moot = root.Moot || {});

  /* op = {id, who, type: "write" | "read" | "cas", a, b, ok, s, e, pending}
     write: a = new value. read: a = value returned. cas: a = expected, b = new, ok = succeeded.
     pending = no reply ever arrived, so the operation may or may not have happened. */

  function apply(state, op) {
    if (op.type === "write") return { legal: true, state: op.a };
    if (op.type === "read") return { legal: state === op.a, state };
    if (op.ok) return state === op.a ? { legal: true, state: op.b } : { legal: false, state };
    return { legal: state !== op.a, state };
  }

  const endOf = (op) => (op.pending ? Infinity : op.e);
  const before = (x, y) => endOf(x) <= y.s;

  function check(ops, init) {
    const list = ops.slice().sort((x, y) => x.s - y.s || endOf(x) - endOf(y));
    const n = list.length;
    const seen = new Set();
    let best = [];
    let explored = 0;
    const need = list.reduce((mask, op, i) => (op.pending ? mask : mask | (1 << i)), 0);

    function go(mask, state, path) {
      explored += 1;
      if (path.length > best.length) best = path.slice();
      if ((mask & need) === need) return path;
      const key = mask + "|" + state;
      if (seen.has(key)) return null;
      seen.add(key);
      for (let i = 0; i < n; i += 1) {
        if (mask & (1 << i)) continue;
        let free = true;
        for (let j = 0; j < n && free; j += 1) {
          if (j !== i && !(mask & (1 << j)) && before(list[j], list[i])) free = false;
        }
        if (!free) continue;
        const r = apply(state, list[i]);
        if (!r.legal) continue;
        const found = go(mask | (1 << i), r.state, path.concat(i));
        if (found) return found;
      }
      return null;
    }

    const found = go(0, init, []);
    if (!found) return { ok: false, explored, longest: best.map((i) => list[i].id) };
    let t = -Infinity;
    const order = found.map((i) => {
      const op = list[i];
      t = Math.max(op.s + 0.35, t + 0.25);
      if (!op.pending) t = Math.min(t, op.e - 0.1);
      return { id: op.id, at: t };
    });
    /* a second pass keeps the points strictly increasing when bars are short */
    for (let i = 1; i < order.length; i += 1) if (order[i].at <= order[i - 1].at) order[i].at = order[i - 1].at + 0.02;
    return { ok: true, explored, order };
  }

  const setter = (op, v) => (op.type === "write" && op.a === v) || (op.type === "cas" && op.ok && op.b === v);
  const needs = (op) => (op.type === "read" || (op.type === "cas" && op.ok) ? op.a : undefined);

  /* Shrink an impossible history to the few operations that already clash. */
  function core(ops, init) {
    let keep = ops.slice();
    const orphan = (set) =>
      set.some((o) => {
        const v = needs(o);
        return v !== undefined && v !== init && ops.some((w) => setter(w, v)) && !set.some((w) => setter(w, v));
      });
    let changed = true;
    while (changed) {
      changed = false;
      for (const op of keep) {
        const rest = keep.filter((o) => o !== op);
        if (rest.length && !orphan(rest) && !check(rest, init).ok) {
          keep = rest;
          changed = true;
          break;
        }
      }
    }
    return keep.sort((x, y) => x.s - y.s);
  }

  function explain(ops, init, name) {
    const c = core(ops, init);
    const label = (o) =>
      name(o.who) + (o.type === "write" ? "'s write of " + o.a : o.type === "read" ? "'s read of " + o.a : "'s swap " + o.a + " to " + o.b);
    const ids = c.map((o) => o.id);
    const reads = c.filter((o) => needs(o) !== undefined);
    for (const r of reads) {
      const v = needs(r);
      const writers = c.filter((w) => setter(w, v) && w !== r);
      if (!writers.length && v !== init) return { kind: "orphan", ids: [r.id], text: "Nobody ever wrote " + v + ", yet " + label(r) + " depends on it." };
      if (writers.length && v !== init && writers.every((w) => before(r, w)))
        return { kind: "future", ids: [r.id, writers[0].id], text: label(r) + " finished before " + label(writers[0]) + " was even sent. An answer cannot come from the future." };
    }
    const dead = (v, w2) => c.filter((w) => setter(w, v) && w !== w2).every((w) => before(w, w2)) && !setter(w2, v);
    for (const r of reads) {
      const v = needs(r);
      const w2 = c.find((w) => (w.type === "write" || (w.type === "cas" && w.ok)) && w !== r && before(w, r) && dead(v, w));
      if (w2) return { kind: "stale", ids, text: label(w2) + " was finished before " + label(r) + " started, so the older value " + v + " was already gone. That is a stale read." };
    }
    for (const r2 of reads) {
      for (const r1 of reads) {
        if (r1 === r2 || !before(r1, r2)) continue;
        const v1 = needs(r1);
        const v2 = needs(r2);
        const w1 = c.find((w) => setter(w, v1) && w !== r1);
        if (v1 !== v2 && w1 && dead(v2, w1))
          return { kind: "flip", ids, text: label(r1) + " finished before " + label(r2) + " started. Once anyone has seen " + v1 + ", the value cannot slide back to " + v2 + ", even while the write is still waiting for its reply." };
      }
    }
    const swaps = c.filter((o) => o.type === "cas" && o.ok);
    for (const x of swaps)
      for (const y of swaps)
        if (x !== y && x.a === y.a && x.id < y.id && c.filter((w) => setter(w, x.a)).length + (x.a === init ? 1 : 0) < 2)
          return { kind: "double", ids, text: "Two swaps both claim to have found " + x.a + ". The first one to happen replaced it, so the second should have failed." };
    const failed = c.find((o) => o.type === "cas" && !o.ok);
    if (failed) return { kind: "failcas", ids, text: label(failed) + " was refused, but the value was " + failed.a + " for the whole time that request was open. One copy would have accepted it." };
    return { kind: "order", ids, text: "Every possible order of these " + c.length + " operations makes at least one answer false. The checker tried them all." };
  }

  /* Transactions: is there a serial order that explains every read?
     txn = {id, s, e, ops: [{type, k, v}]} */
  function serial(txns, init, realTime) {
    const n = txns.length;
    function go(done, state, path) {
      if (path.length === n) return path;
      for (const t of txns) {
        if (done.has(t.id)) continue;
        if (realTime && txns.some((u) => u !== t && !done.has(u.id) && u.e <= t.s)) continue;
        const next = Object.assign({}, state);
        let legal = true;
        for (const op of t.ops) {
          if (op.type === "write") next[op.k] = op.v;
          else if (next[op.k] !== op.v) { legal = false; break; }
        }
        if (!legal) continue;
        const found = go(new Set(done).add(t.id), next, path.concat(t.id));
        if (found) return found;
      }
      return null;
    }
    return go(new Set(), init, []);
  }

  Moot.lin = { check, core, explain, serial, before };
})(typeof window !== "undefined" ? window : globalThis);
