/* Kitchen models. No DOM in this file: everything here is plain simulation and arithmetic.
   Time is in shop minutes. A shop minute stands for 100 ms when the page shows backend words. */
(function (root) {
  'use strict';
  var LT = root.LT = root.LT || {};

  /* ---------- random numbers: seeded, so a run can be repeated exactly ---------- */
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function expo(r, mean) { return -Math.log(1 - r()) * mean; }
  function normal(r) {
    return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  }
  /* Positive, right-skewed durations with a chosen mean and coefficient of variation. */
  function skewed(r, mean, cv) {
    if (!cv) return mean;
    var s2 = Math.log(1 + cv * cv);
    return Math.exp(Math.log(mean) - s2 / 2 + Math.sqrt(s2) * normal(r));
  }

  /* ---------- statistics ---------- */
  function sorted(list) { return list.slice().sort(function (a, b) { return a - b; }); }
  function mean(list) {
    if (!list.length) return 0;
    var s = 0;
    for (var i = 0; i < list.length; i++) s += list[i];
    return s / list.length;
  }
  /* Nearest-rank percentile on an already sorted list. */
  function pct(sortedList, p) {
    if (!sortedList.length) return 0;
    var i = Math.ceil(p / 100 * sortedList.length) - 1;
    return sortedList[Math.max(0, Math.min(sortedList.length - 1, i))];
  }

  /* ---------- first-come first-served queue with c cooks ---------- */
  function runQueue(o) {
    var r = rng(o.seed || 7), c = o.cooks, n = o.n || 4000, warm = o.warm == null ? Math.floor(n * 0.1) : o.warm;
    var free = [], i, t = 0, out = [];
    for (i = 0; i < c; i++) free.push(0);
    for (i = 0; i < n + warm; i++) {
      t += expo(r, 1 / o.rate);
      var big = o.bigShare ? r() < o.bigShare : false;
      var work = skewed(r, big ? o.bigMean : o.mean, o.cv == null ? 1 : o.cv);
      var k = 0;
      for (var j = 1; j < c; j++) if (free[j] < free[k]) k = j;
      var start = Math.max(t, free[k]);
      free[k] = start + work;
      if (i >= warm) out.push({ at: t, start: start, end: start + work, wait: start - t, work: work, total: start + work - t, big: big });
    }
    return out;
  }

  /* Fixed list of orders, optional reserved cook for big ones. Used by the stopwatch station. */
  function runList(orders, o) {
    var cooks = o.cooks, free = [], runner = 0, rows = [];
    for (var i = 0; i < cooks; i++) free.push(0);
    orders.forEach(function (ord, idx) {
      var arrive = ord.at + o.walk, k = 0, from = 0, to = cooks;
      if (o.ownLane && cooks > 1) { if (ord.big) { from = cooks - 1; } else { to = cooks - 1; } }
      k = from;
      for (var j = from; j < to; j++) if (free[j] < free[k]) k = j;
      var start = Math.max(arrive, free[k]), cooked = start + ord.work;
      free[k] = cooked;
      rows.push({ i: idx, at: ord.at, arrive: arrive, start: start, cooked: cooked, big: !!ord.big, cook: k });
    });
    rows.slice().sort(function (a, b) { return a.cooked - b.cooked; }).forEach(function (w) {
      w.leave = Math.max(w.cooked, runner);
      runner = w.leave + o.runnerEach;
      w.end = w.leave + o.walk;
      w.total = w.end - w.at;
      w.queue = w.start - w.arrive;
      w.service = w.cooked - w.start;
      w.pass = w.leave - w.cooked;
      w.net = o.walk * 2;
    });
    return rows;
  }

  /* ---------- binary heap for the event-driven night ---------- */
  function Heap() { this.a = []; this.n = 0; }
  Heap.prototype.push = function (t, fn) {
    var e = { t: t, s: this.n++, fn: fn }, a = this.a, i = a.length;
    a.push(e);
    while (i) { var p = (i - 1) >> 1; if (before(a[p], e)) break; a[i] = a[p]; i = p; }
    a[i] = e;
  };
  Heap.prototype.pop = function () {
    var a = this.a, top = a[0], e = a.pop(), n = a.length, i = 0;
    if (n) {
      for (;;) {
        var c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && before(a[c + 1], a[c])) c++;
        if (before(e, a[c])) break;
        a[i] = a[c]; i = c;
      }
      a[i] = e;
    }
    return top;
  };
  function before(x, y) { return x.t < y.t || (x.t === y.t && x.s < y.s); }

  /* ---------- a whole night, with impatient guests ----------
     A guest whose bowl has not come within "patience" stops listening for that ticket.
     The ticket stays on the rail and is still cooked, exactly like a timed-out request
     that the server never hears was abandoned. */
  function night(o) {
    var r = rng(o.seed || 11), rs = rng((o.seed || 11) * 7919 + 13), heap = new Heap();
    var T = o.length, bin = o.bin || 1, bins = Math.ceil(T / bin), B = [];
    for (var i = 0; i < bins; i++) B.push({ t: i * bin, came: 0, tries: 0, good: 0, wasted: 0, refused: 0, lost: 0, queue: 0, busy: 0 });
    var q = [], bigQ = [], busy = 0, bigBusy = 0, now = 0, times = [], guests = 0, lost = 0, refusedAll = 0, wrong = 0, held = 0;
    var outside = [], tokens = 10, recent = [], openUntil = -1, probing = 0;
    var doorsFrom = o.doors ? o.doors[0] : Infinity, doorsTo = o.doors ? o.doors[1] : -Infinity;

    function b(t) { return B[Math.max(0, Math.min(bins - 1, Math.floor(t / bin)))]; }
    function cooksAt(t) { return typeof o.cooks === 'function' ? o.cooks(t) : o.cooks; }
    function rateAt(t) { return typeof o.rate === 'function' ? o.rate(t) : o.rate; }
    function closed(t) { return t >= doorsFrom && t < doorsTo; }

    function arriveNext() {
      var t = now, max = o.maxRate;
      do { t += expo(r, 1 / max); } while (r() > rateAt(t) / max && t < T);
      if (t < T) heap.push(t, function () { arriveNext(); newGuest(); });
    }
    function newGuest() {
      guests++; b(now).came++;
      var g = { t0: now, n: 0, done: false, big: o.bigShare ? r() < o.bigShare : false };
      g.work = skewed(r, g.big ? o.bigMean : o.mean, o.cv == null ? 0.8 : o.cv);
      attempt(g);
    }
    function breakerSays(t) {
      if (!o.breaker) return true;
      if (t < openUntil) return false;
      if (openUntil > 0 && probing < 3) { probing++; return true; }
      return openUntil < 0;
    }
    function outcome(ok) {
      if (!o.breaker) return;
      if (openUntil > 0 && now >= openUntil) {
        if (ok) { openUntil = -1; recent = []; probing = 0; } else { openUntil = now + 4; probing = 0; }
        return;
      }
      recent.push(ok ? 0 : 1);
      if (recent.length > 24) recent.shift();
      if (recent.length >= 12 && mean(recent) > 0.5 && openUntil < 0) { openUntil = now + 6; probing = 0; }
    }
    function attempt(g) {
      if (now >= T) return;
      /* Told to slow down: the guest keeps the order in hand until the kitchen says there is room. */
      if (o.pressure && !closed(now) && (outside.length || q.length >= o.pressure)) { outside.push(g); held++; return; }
      send(g);
    }
    function letIn() { while (o.pressure && outside.length && q.length < o.pressure) send(outside.shift()); }
    function send(g) {
      if (now >= T) return;
      g.n++;
      if (closed(now)) { b(now).refused++; giveUp(g); return; }
      if (!breakerSays(now)) { b(now).refused++; refusedAll++; retry(g, true); return; }
      b(now).tries++;
      if (o.shed && q.length >= o.shed) { b(now).refused++; refusedAll++; outcome(false); retry(g, true); return; }
      var tk = { g: g, t: now, dead: false };
      (g.big && o.bigLane ? bigQ : q).push(tk);
      heap.push(now + o.patience, function () {
        if (g.done || tk.dead) return;
        tk.dead = true; outcome(false); retry(g, false);
      });
      serve();
    }
    function retry(g, refused) {
      if (o.retry === 'none' || g.n >= (o.maxTries || 8)) { giveUp(g); return; }
      if (o.budget) { if (tokens < 1) { giveUp(g); return; } tokens -= 1; }
      var d = refused ? 0.5 : 0.05;
      if (o.retry === 'backoff') d = rs() * Math.min(o.backoffCap || 40, (o.backoffBase || 4) * Math.pow(2, g.n));
      heap.push(now + d, function () { if (!g.done) attempt(g); });
    }
    function giveUp(g) { lost++; b(now).lost++; }
    function serve() {
      var lane = o.bigLane ? 1 : 0, c = Math.max(0, cooksAt(now) - lane);
      while (busy < c && q.length) { busy++; cook(o.newest ? q.pop() : q.shift(), false); }
      while (lane && bigBusy < 1 && cooksAt(now) > 0 && bigQ.length) { bigBusy++; cook(bigQ.shift(), true); }
      letIn();
    }
    function cook(tk, own) {
      var work = tk.g.work * (o.slow ? o.slow(now) : 1);
      heap.push(now + work, function () {
        if (own) bigBusy--; else busy--;
        if (!tk.dead && !tk.g.done && now - tk.t <= o.patience) {
          tk.g.done = true; tk.dead = true;
          if (o.spoil && rs() < o.spoil(now)) { wrong++; b(now).wasted++; }
          else { b(now).good++; times.push(now - tk.g.t0); }
          tokens = Math.min(10, tokens + 0.1); outcome(true);
        } else b(now).wasted++;
        serve();
      });
    }
    /* sample the rail once per bin, and wake cooks when staffing changes */
    function tick() {
      var e = b(now); e.queue = q.length + bigQ.length; e.busy = busy + bigBusy;
      if (o.doors && now >= doorsFrom && now < doorsFrom + bin) {
        q.concat(bigQ).forEach(function (tk) { if (!tk.dead) { tk.dead = true; giveUp(tk.g); } });
        q.length = 0; bigQ.length = 0; openUntil = -1; recent = [];
      }
      serve();
      if (now + bin < T) heap.push(now + bin, tick);
    }
    heap.push(0, tick); arriveNext();
    while (heap.a.length) {
      var e = heap.pop();
      if (e.t > T + 0.001) break;
      now = e.t; e.fn();
    }
    var s = sorted(times), tail = B.slice(Math.floor(bins * 0.8)), came = 0, good = 0;
    tail.forEach(function (x) { came += x.came; good += x.good; });
    return { bins: B, times: s, guests: guests, good: times.length, lost: lost, wrong: wrong, held: held, refused: refusedAll,
      recovered: good >= came * 0.85, tailGood: good, tailCame: came };
  }

  /* ---------- a kitchen that can be watched live ---------- */
  function Live(o) {
    this.r = rng(o.seed || 5); this.rate = o.rate; this.mean = o.mean; this.cv = o.cv == null ? 0.9 : o.cv;
    this.now = 0; this.queue = []; this.done = []; this.served = 0; this.keep = o.keep || 120; this.max = o.max || 400;
    this.setCooks(o.cooks); this.next = expo(this.r, 1 / this.rate); this.id = 0;
  }
  Live.prototype.setCooks = function (n) {
    this.cooks = this.cooks || [];
    while (this.cooks.length < n) this.cooks.push(null);
    while (this.cooks.length > n) { var x = this.cooks.pop(); if (x) this.queue.unshift(x); }
  };
  Live.prototype.setRate = function (x) { this.rate = x; this.next = this.now + expo(this.r, 1 / x); };
  Live.prototype.step = function (dt) {
    var end = this.now + dt, i, guard = 0;
    while (guard++ < 5000) {
      var t = this.next, who = -1;
      for (i = 0; i < this.cooks.length; i++) if (this.cooks[i] && this.cooks[i].end <= t) { t = this.cooks[i].end; who = i; }
      if (t > end) break;
      this.now = t;
      if (who < 0) {
        if (this.queue.length < this.max) this.queue.push({ id: this.id++, at: t, work: skewed(this.r, this.mean, this.cv) });
        this.next = t + expo(this.r, 1 / this.rate);
      } else {
        var o = this.cooks[who]; this.cooks[who] = null; o.total = t - o.at; this.served++;
        this.done.push(o); if (this.done.length > this.keep) this.done.shift();
      }
      for (i = 0; i < this.cooks.length; i++) if (!this.cooks[i] && this.queue.length) {
        var n = this.queue.shift(); n.start = t; n.end = t + n.work; this.cooks[i] = n;
      }
    }
    this.now = end;
  };

  /* ---------- tables that wait for their slowest dish ---------- */
  function tables(n, dishes, slowChance, seed) {
    var r = rng(seed), out = [];
    for (var i = 0; i < n; i++) {
      var d = [], slow = 0, max = 0;
      for (var j = 0; j < dishes; j++) {
        var s = r() < slowChance, t = s ? 14 + 10 * r() : 2 + 4 * r();
        d.push(t); if (s) slow++; if (t > max) max = t;
      }
      out.push({ dishes: d, slow: slow, time: max });
    }
    return out;
  }

  /* ---------- log-spaced histogram: buckets can be added, percentiles cannot ---------- */
  function Hist(growth) { this.g = growth; this.b = {}; this.n = 0; }
  Hist.prototype.add = function (x) { var k = Math.floor(Math.log(Math.max(x, 0.01)) / Math.log(this.g)); this.b[k] = (this.b[k] || 0) + 1; this.n++; };
  Hist.prototype.merge = function (h) { var m = new Hist(this.g), k; for (k in this.b) m.b[k] = this.b[k]; for (k in h.b) m.b[k] = (m.b[k] || 0) + h.b[k]; m.n = this.n + h.n; return m; };
  Hist.prototype.pct = function (p) {
    var keys = Object.keys(this.b).map(Number).sort(function (a, b) { return a - b; }), need = Math.ceil(p / 100 * this.n), seen = 0;
    for (var i = 0; i < keys.length; i++) { seen += this.b[keys[i]]; if (seen >= need) return Math.pow(this.g, keys[i] + 0.5); }
    return 0;
  };
  Hist.prototype.size = function () { return Object.keys(this.b).length; };

  /* ---------- how many cooks keep the promise? ---------- */
  function cooksNeeded(rate, meanWork, squeeze, target, seed, cap) {
    cap = cap || 60;
    for (var c = Math.max(1, Math.floor(rate * meanWork)); c <= cap; c++) {
      var work = meanWork * (1 + squeeze * (c - 1));
      if (rate * work / c > 0.985) continue;
      var got = sorted(runQueue({ rate: rate, cooks: c, mean: work, cv: 0.7, n: 5000, seed: seed }).map(total));
      if (pct(got, 99) <= target) return c;
    }
    return null;
  }
  function total(x) { return x.total; }

  /* ---------- chain of stages, each needing some of its units ---------- */
  function serving(stages) {
    return stages.every(function (s) { return s.units.filter(function (u) { return u; }).length >= s.need; });
  }
  function weakSpots(stages) {
    var out = [];
    stages.forEach(function (s, i) {
      var up = s.units.filter(function (u) { return u; }).length;
      if (up >= s.need && up - 1 < s.need) out.push(i);
    });
    return out;
  }

  /* ---------- several kitchens sharing one crowd: does one loss spread? ---------- */
  function cascade(n, cap, load, shed) {
    var up = [], steps = [], i;
    for (i = 0; i < n; i++) up.push(true);
    up[0] = false;
    for (;;) {
      var alive = up.filter(Boolean).length;
      var each = alive ? load / alive : 0, dropped = 0;
      if (shed && alive && each > cap) { dropped = load - alive * cap; each = cap; }
      steps.push({ up: up.slice(), each: each, dropped: dropped });
      if (!alive || each <= cap) break;
      /* the overloaded kitchens do not all go at the same instant: next in line drops out */
      up[up.indexOf(true)] = false;
    }
    return steps;
  }

  LT.sim = { rng: rng, expo: expo, skewed: skewed, sorted: sorted, mean: mean, pct: pct, runQueue: runQueue, runList: runList,
    night: night, Live: Live, tables: tables, Hist: Hist, cooksNeeded: cooksNeeded, serving: serving, weakSpots: weakSpots, cascade: cascade };
})(typeof window !== 'undefined' ? window : globalThis);
