/* Models behind the exhibits. Pure functions: numbers in, numbers out, no page access. */
(function (root) {
  'use strict';
  var M = {};

  /* Small seeded random generator, so a reset gives the same crowd back. */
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
  M.gauss = function (r) {
    var u = 0;
    while (u === 0) u = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  };
  function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  M.clamp = clamp;

  /* ---------- Room 1: the line ---------- */
  /* Each tenant has a hidden outcome and a noisy score. Higher score = looks riskier. */
  M.tenants = function (seed, n) {
    var r = M.rng(seed), out = [];
    for (var i = 0; i < n; i++) {
      var defaults = r() < 0.2;
      var score = clamp((defaults ? 60 : 38) + M.gauss(r) * 14, 1, 99);
      out.push({ id: i, bad: defaults, score: score });
    }
    return out;
  };
  /* Refuse everyone at or above the line. */
  M.screen = function (people, line, costBad, costEmpty, costRefused) {
    var o = { tp: 0, fp: 0, fn: 0, tn: 0 };
    people.forEach(function (p) {
      var no = p.score >= line;
      if (no && p.bad) o.tp++; else if (no) o.fp++; else if (p.bad) o.fn++; else o.tn++;
    });
    o.landlord = o.fn * costBad + (o.fp + o.tp) * costEmpty;
    o.people = o.fp * costRefused;
    o.refused = o.fp + o.tp;
    return o;
  };
  M.bestLine = function (people, a, b, c) {
    var best = null;
    for (var l = 5; l <= 100; l++) {
      var o = M.screen(people, l, a, b, c), t = o.landlord + o.people;
      if (!best || t < best.total) best = { line: l, total: t };
    }
    return best.line;
  };

  /* ---------- Room 1: eight doors ---------- */
  /* Everybody here would have been fine. Each service wrongly refuses with chance err.
     The first k services buy one shared score, so they make the same mistake together. */
  M.doors = function (seed, n, k, err) {
    var r = M.rng(seed), people = [], hist = [0, 0, 0, 0, 0, 0, 0, 0, 0], total = 0;
    for (var i = 0; i < n; i++) {
      var draws = [];
      for (var d = 0; d < 9; d++) draws.push(r());
      var closed = [];
      for (d = 0; d < 8; d++) closed.push((d < k && k > 1 ? draws[8] : draws[d]) < err);
      var c = closed.filter(Boolean).length;
      hist[c]++; total += c;
      people.push({ closed: closed, count: c });
    }
    return { people: people, hist: hist, total: total,
      locked: people.filter(function (p) { return p.count >= 5; }).length };
  };

  /* ---------- Room 2: learning from old decisions ---------- */
  /* Applicants to an instrument-loan scheme. Talent has the same spread on both banks of the river. */
  M.applicants = function (seed, n, prejudice, segregation) {
    var r = M.rng(seed), out = [];
    for (var i = 0; i < n; i++) {
      var west = r() < 0.5 ? 1 : 0;
      var talent = M.gauss(r);
      var audition = talent + M.gauss(r) * 0.6;
      var postcode = r() < segregation ? west : 1 - west;            /* 1 = a west-bank postcode */
      var bus = r() < (0.5 + (segregation - 0.5) * 0.8) ? west : 1 - west; /* arrives on the west line */
      var noise = M.gauss(r) * 0.35;
      out.push({ west: west, talent: talent, audition: audition, postcode: postcode, bus: bus,
        merit: talent + noise, panel: talent - prejudice * west + noise });
    }
    var cut = out.map(function (a) { return a.panel; }).sort(function (a, b) { return b - a; })[Math.floor(n * 0.3)];
    out.forEach(function (a) { a.accepted = a.panel > cut ? 1 : 0; });
    return out;
  };
  /* Plain logistic regression by gradient descent. No library, 400 steps. */
  M.train = function (rows, features) {
    var w = features.map(function () { return 0; }), b = 0, n = rows.length, lr = 0.6;
    for (var s = 0; s < 400; s++) {
      var gw = w.map(function () { return 0; }), gb = 0;
      for (var i = 0; i < n; i++) {
        var z = b;
        for (var j = 0; j < w.length; j++) z += w[j] * rows[i][features[j]];
        var e = sigmoid(z) - rows[i].accepted;
        gb += e;
        for (j = 0; j < w.length; j++) gw[j] += e * rows[i][features[j]];
      }
      b -= lr * gb / n;
      for (j = 0; j < w.length; j++) w[j] -= lr * gw[j] / n;
    }
    return { b: b, w: w, features: features,
      score: function (row) { var z = b; features.forEach(function (f, j) { z += w[j] * row[f]; }); return sigmoid(z); } };
  };
  function rate(rows, group, pick) {
    var g = rows.filter(function (a) { return a.west === group; });
    return g.length ? g.filter(pick).length / g.length : 0;
  }
  /* Train on the panel's past, then let the model fill the same share of places for a new intake. */
  M.biasRun = function (seed, prejudice, segregation, features) {
    var past = M.applicants(seed, 1600, prejudice, segregation);
    var next = M.applicants(seed + 99, 1600, prejudice, segregation);
    var model = M.train(past, features);
    next.forEach(function (a) { a.s = model.score(a) + a.audition * 1e-7; });
    var k = Math.floor(next.length * 0.3);
    var order = next.slice().sort(function (a, b) { return b.s - a.s; });
    order.forEach(function (a, i) { a.chosen = i < k ? 1 : 0; });
    var able = next.slice().sort(function (a, b) { return b.merit - a.merit; }).slice(0, k);
    var ch = function (a) { return a.chosen; }, ac = function (a) { return a.accepted; };
    return {
      model: model,
      panel: { east: rate(next, 0, ac), west: rate(next, 1, ac) },
      machine: { east: rate(next, 0, ch), west: rate(next, 1, ch) },
      ableEast: rate(able, 0, ch), ableWest: rate(able, 1, ch),
      agree: next.filter(function (a) { return a.chosen === a.accepted; }).length / next.length
    };
  };
  /* Chouldechova's identity: with equal precision and equal miss rate, the false-alarm rate depends on the base rate. */
  M.falseAlarm = function (base, precision, miss) {
    return clamp(base / (1 - base) * (1 - precision) / precision * (1 - miss), 0, 1);
  };

  /* ---------- Room 4: a feed that learns ---------- */
  M.feedStart = function (topics) { return topics.map(function () { return 1; }); };
  M.feedClick = function (weights, i, pull) {
    return weights.map(function (w, j) { return j === i ? w * pull : w; });
  };
  M.feedShares = function (weights, explore) {
    var t = weights.reduce(function (a, b) { return a + b; }, 0), n = weights.length;
    return weights.map(function (w) { return (1 - explore) * w / t + explore / n; });
  };
  M.feedDeal = function (r, weights, explore, slots) {
    var sh = M.feedShares(weights, explore), out = [];
    for (var s = 0; s < slots; s++) {
      var x = r(), i = 0;
      while (i < sh.length - 1 && x > sh[i]) { x -= sh[i]; i++; }
      out.push(i);
    }
    return out;
  };

  /* ---------- Room 4: the riders ---------- */
  /* Two riders, same skill. One has a bad week 3. Rating decides the slots; slots affect the rating. */
  M.riders = function (coupling, memory, weeks, strike) {
    function one(unlucky) {
      var hist = [], out = [];
      for (var w = 0; w < weeks; w++) {
        var recent = hist.slice(-memory);
        var rating = recent.length ? recent.reduce(function (a, b) { return a + b; }, 0) / recent.length : 90;
        var slots = clamp(1 - coupling * (90 - rating) / 12, 0, 1);  /* share of easy, well-paid slots */
        var week = 66 + 24 * slots;                                   /* late rainy slots go worse for anybody */
        var accident = unlucky && w === 3;
        if (accident) week -= 45;
        if (!(accident && strike)) hist.push(week);                   /* a struck-out week never enters the average */
        out.push({ rating: rating, slots: slots, pay: 180 + 340 * slots });
      }
      return out;
    }
    return { lucky: one(false), unlucky: one(true) };
  };

  /* ---------- Room 4: two pricing bots ---------- */
  /* Independent Q-learners with logit demand, a cut-down version of a published research design.
     They never message each other. Each sees last round's prices. A patient bot counts later rounds, the other counts only this one. */
  M.PRICES = [1.40, 1.50, 1.60, 1.70, 1.80, 1.90, 2.00];
  M.market = function () {
    var P = M.PRICES, cost = 1, mu = 0.25, a = 2, n = P.length, prof = [];
    for (var i = 0; i < n; i++) {
      prof.push([]);
      for (var j = 0; j < n; j++) {
        var ei = Math.exp((a - P[i]) / mu), ej = Math.exp((a - P[j]) / mu);
        prof[i].push((P[i] - cost) * ei / (ei + ej + 1));
      }
    }
    var nash = 0;
    for (i = 0; i < n; i++) {
      var ok = true;
      for (j = 0; j < n; j++) if (prof[j][i] > prof[i][i] + 1e-12) ok = false;
      if (ok) { nash = i; break; }
    }
    var mono = 0;
    for (i = 1; i < n; i++) if (prof[i][i] > prof[mono][mono]) mono = i;
    return { prof: prof, nash: nash, mono: mono };
  };
  M.bots = function (seed, rounds, patient) {
    var m = M.market(), n = M.PRICES.length, S = n * n, r = M.rng(seed);
    var alpha = 0.15, gamma = patient ? 0.95 : 0, beta = 9 / rounds;
    var Q = [new Float64Array(S * n), new Float64Array(S * n)];
    for (var p = 0; p < 2; p++) for (var s = 0; s < S; s++) for (var a = 0; a < n; a++) {
      var avg = 0; for (var j = 0; j < n; j++) avg += m.prof[a][j];
      Q[p][s * n + a] = avg / n / (1 - gamma);
    }
    var state = 0, trace = [], sum = 0, cnt = 0, step = Math.floor(rounds / 60);
    function best(q, s) { var b = 0, v = -1; for (var x = 0; x < n; x++) if (q[s * n + x] > v) { v = q[s * n + x]; b = x; } return b; }
    for (var t = 0; t < rounds; t++) {
      var eps = Math.exp(-beta * t);
      var a0 = r() < eps ? Math.floor(r() * n) : best(Q[0], state);
      var a1 = r() < eps ? Math.floor(r() * n) : best(Q[1], state);
      var ns = a0 * n + a1;
      var m0 = Q[0][ns * n + best(Q[0], ns)], m1 = Q[1][ns * n + best(Q[1], ns)];
      var i0 = state * n + a0, i1 = state * n + a1;
      Q[0][i0] += alpha * (m.prof[a0][a1] + gamma * m0 - Q[0][i0]);
      Q[1][i1] += alpha * (m.prof[a1][a0] + gamma * m1 - Q[1][i1]);
      state = ns;
      sum += (M.PRICES[a0] + M.PRICES[a1]) / 2; cnt++;
      if (cnt === step) { trace.push(sum / cnt); sum = 0; cnt = 0; }
    }
    /* After learning: let them settle, then force bot A to its best one-round undercut and watch. */
    var z = state, w = 0, x, k;
    for (k = 0; k < 200; k++) z = best(Q[0], z) * n + best(Q[1], z);
    var pa = best(Q[0], z), pb = best(Q[1], z);
    for (x = 1; x < n; x++) if (m.prof[x][pb] > m.prof[w][pb]) w = x;
    var path = [[M.PRICES[pa], M.PRICES[pb]], [M.PRICES[w], M.PRICES[pb]]], cut = w * n + pb, stay = z, got = m.prof[w][pb], kept = 0, f = 1;
    for (k = 0; k < 12; k++) {
      var c0 = best(Q[0], cut), c1 = best(Q[1], cut), d0 = best(Q[0], stay), d1 = best(Q[1], stay);
      kept += f * m.prof[d0][d1]; f *= 0.95; got += f * m.prof[c0][c1];
      if (k < 5) path.push([M.PRICES[c0], M.PRICES[c1]]);
      cut = c0 * n + c1; stay = d0 * n + d1;
    }
    kept += f * m.prof[best(Q[0], stay)][best(Q[1], stay)];
    return { path: path, cutPaid: got >= kept, trace: trace, nash: M.PRICES[m.nash], mono: M.PRICES[m.mono], end: trace.slice(-5).reduce(function (x, y) { return x + y; }, 0) / 5 };
  };

  /* ---------- Room 5: a week of dots ---------- */
  M.PLACES = [
    { id: 'home', name: 'Flat, Quarry Lane', x: 16, y: 74 },
    { id: 'work', name: 'Print works', x: 80, y: 26 },
    { id: 'school', name: 'Nursery', x: 30, y: 52 },
    { id: 'clinic', name: 'Kidney clinic', x: 60, y: 70 },
    { id: 'faith', name: 'Meeting house', x: 45, y: 18 },
    { id: 'friend', name: 'Another flat, Mill Row', x: 88, y: 80 },
    { id: 'shop', name: 'Food shop', x: 36, y: 86 }
  ];
  /* Where the invented resident is at each hour of an invented week (0 = Monday 00:00). */
  M.where = function (h) {
    var d = Math.floor(h / 24), t = h % 24;
    if (d < 5) {
      if ((d === 1 || d === 3) && t >= 14 && t < 18) return 'clinic';
      if (t >= 8 && t < 9) return 'school';
      if (t >= 9 && t < 17) return 'work';
      if (t >= 17 && t < 18) return 'school';
      if (d === 4 && t >= 20) return 'friend';
    } else {
      if (d === 5 && t < 9) return 'friend';
      if (d === 5 && t >= 11 && t < 13) return 'shop';
      if (d === 6 && t >= 10 && t < 12) return 'faith';
    }
    return 'home';
  };
  /* every: hours between pings. blur: grid size in map units (0 = exact). keep: days kept. */
  M.pings = function (every, blur, keep) {
    var r = M.rng(7), out = [], by = {};
    M.PLACES.forEach(function (p) { by[p.id] = p; });
    for (var h = 0; h < 168; h += every) {
      var jx = M.gauss(r) * 1.1, jy = M.gauss(r) * 1.1;
      var p = by[M.where(h)], x = p.x + jx, y = p.y + jy;
      if (blur) { x = (Math.floor(x / blur) + 0.5) * blur; y = (Math.floor(y / blur) + 0.5) * blur; }
      if (h >= 168 - keep * 24) out.push({ h: h, x: x, y: y });
    }
    return out;
  };
  /* Which known place is a dot closest to, and how close? */
  M.nearest = function (x, y) {
    var best = null;
    M.PLACES.forEach(function (p) {
      var d = Math.hypot(p.x - x, p.y - y);
      if (!best || d < best.d) best = { p: p, d: d };
    });
    return { place: best.p, d: best.d };
  };
  /* What an analyst's script would claim. Uses only the pings, never M.where. */
  M.deduce = function (pings, blur) {
    var fine = blur <= 8;
    function mode(list) {
      var c = {}, top = null;
      list.forEach(function (q) { var n = M.nearest(q.x, q.y); if (n.d < 7) c[n.place.id] = (c[n.place.id] || 0) + 1; });
      Object.keys(c).forEach(function (k) { if (!top || c[k] > c[top]) top = k; });
      return top ? { id: top, n: c[top], share: c[top] / list.length } : null;
    }
    function hits(id) { return pings.filter(function (q) { var n = M.nearest(q.x, q.y); return n.place.id === id && n.d < 7; }); }
    function days(list) { var s = {}; list.forEach(function (q) { s[Math.floor(q.h / 24)] = 1; }); return Object.keys(s).length; }
    var night = pings.filter(function (q) { return q.h % 24 < 5; });
    var office = pings.filter(function (q) { var t = q.h % 24, d = Math.floor(q.h / 24); return d < 5 && t >= 9 && t < 14; });
    var home = mode(night), work = mode(office), out = {};
    out.home = fine && home && home.n >= 2 ? home : null;
    out.work = fine && work && work.n >= 2 ? work : null;
    var cl = hits('clinic'), fa = hits('faith'), sc = hits('school');
    var fr = hits('friend').filter(function (q) { return q.h % 24 < 6; });
    out.health = fine && days(cl) >= 2 ? { n: cl.length, days: days(cl) } : null;
    out.faith = fine && fa.length >= 1 ? { n: fa.length } : null;
    out.partner = fine && fr.length >= 1 ? { n: fr.length } : null;
    out.child = fine && days(sc) >= 2 ? { n: sc.length, days: days(sc) } : null;
    /* The honest feature: which quarter of town is busy in which part of a weekday? */
    var got = [0, 1, 2, 3].filter(function (b) {
      return pings.some(function (q) { var d = Math.floor(q.h / 24), t = q.h % 24; return d < 5 && Math.floor(t / 6) === b; });
    });
    out.feature = got.length >= 3 && blur <= 50;
    return out;
  };

  /* ---------- Room 6: the consent screen ---------- */
  /* 1,000 visitors. Each has a view they would hold if they understood, and a patience level. */
  M.consent = function (seed, o) {
    var r = M.rng(seed), res = { yes: 0, meant: 0, unwanted: 0, refused: 0, walked: 0 };
    for (var i = 0; i < 1000; i++) {
      var would = r() < 0.32;            /* would agree to ad profiling if they understood it */
      var patience = r();                 /* 0 = swipes anything away */
      var needs = r();                    /* how much they need the service */
      var coin = r();
      var reads = patience > (o.plain ? 0.45 : 0.86);
      var said;
      if (reads) said = would;
      else if (patience < 0.3) said = o.preset;                  /* accepts whatever is already set */
      else said = coin < (o.equal ? 0.5 : 0.9);                  /* equal buttons, or one bright one */
      if (!said && !o.equal && patience < 0.5 && (patience >= 0.3 || o.preset)) said = true; /* gives up hunting for the no */
      if (!said && o.wall) {
        if (needs > 0.35) said = true; else { res.walked++; continue; }
      }
      if (said) {
        res.yes++;
        if (would && reads) res.meant++; else if (!would) res.unwanted++;
      } else res.refused++;
    }
    return res;
  };

  /* ---------- Room 6: the people who never signed ---------- */
  M.town = function (seed, n, avg) {
    var r = M.rng(seed), pos = [], edges = [], adj = [];
    for (var i = 0; i < n; i++) { pos.push({ x: r(), y: r(), order: r() }); adj.push([]); }
    var want = Math.round(n * avg / 2), seen = {}, guard = 0;
    while (edges.length < want && guard++ < 200000) {
      var a = Math.floor(r() * n), b = Math.floor(r() * n);
      if (a === b) continue;
      var d = Math.hypot(pos[a].x - pos[b].x, pos[a].y - pos[b].y);
      if (r() > Math.exp(-d * 5)) continue;
      var key = Math.min(a, b) + '-' + Math.max(a, b);
      if (seen[key]) continue;
      seen[key] = 1; edges.push([a, b]); adj[a].push(b); adj[b].push(a);
    }
    var rank = pos.map(function (p, i) { return i; }).sort(function (a, b) { return pos[a].order - pos[b].order; });
    rank.forEach(function (id, k) { pos[id].rank = k; });
    return { pos: pos, edges: edges, adj: adj, n: n };
  };
  M.shadow = function (town, share) {
    var k = Math.round(town.n * share), out = 0, once = 0, thrice = 0, reach = 0, friends = 0, state = [];
    for (var i = 0; i < town.n; i++) {
      var member = town.pos[i].rank < k;
      var known = town.adj[i].filter(function (j) { return town.pos[j].rank < k; }).length;
      state.push({ member: member, known: known });
      if (!member) { out++; if (known >= 1) once++; if (known >= 3) thrice++; friends += town.adj[i].length; reach += known; }
    }
    return { members: k, outside: out, once: once, thrice: thrice, onApp: friends ? reach / friends : 0, state: state };
  };

  /* ---------- Room 8: the store room ---------- */
  M.EVENTS = [
    { id: 'breach', p: 0.10, share: 1.0, name: 'Break-in', text: 'Attackers copy everything they can reach.' },
    { id: 'insider', p: 0.07, share: 0.15, name: 'Insider', text: 'Somebody with a valid login looks people up.' },
    { id: 'order', p: 0.08, share: 0.3, name: 'Legal order', text: 'An authority compels you to hand records over.' },
    { id: 'sale', p: 0.05, share: 1.0, name: 'Company sold', text: 'The records change hands along with the furniture.' },
    { id: 'regime', p: 0.03, share: 1.0, name: 'New government', text: 'It wants what the last one never asked for.' }
  ];
  /* keep = years kept, detail 1..3, copies 1..4. One unit = one year of one table at detail 1. */
  M.store = function (seed, keep, detail, copies, years) {
    var r = M.rng(seed), rows = [], events = [], exposed = 0, value = 0;
    for (var y = 1; y <= years; y++) {
      var span = Math.min(y, keep), held = span * detail, v = 0;
      for (var a = 0; a < Math.ceil(span); a++) {
        v += 10 * Math.sqrt(detail) * Math.pow(0.45, a) * Math.min(1, span - a); /* old rows stop being useful quickly */
      }
      value += v;
      M.EVENTS.forEach(function (e) {
        var u = r(), p = (e.id === 'breach' || e.id === 'insider') ? 1 - Math.pow(1 - e.p, copies) : e.p;
        if (u < p) { var hit = held * e.share; exposed += hit; events.push({ y: y, e: e, hit: hit }); }
      });
      rows.push({ y: y, held: held, value: v });
    }
    return { rows: rows, events: events, exposed: exposed, value: value };
  };
  M.storeMany = function (keep, detail, copies, years, runs) {
    var list = [], v = 0;
    for (var i = 0; i < runs; i++) { var s = M.store(1000 + i * 17, keep, detail, copies, years); list.push(s.exposed); v = s.value; }
    list.sort(function (a, b) { return a - b; });
    return { mean: list.reduce(function (a, b) { return a + b; }, 0) / runs, p90: list[Math.floor(runs * 0.9)], value: v };
  };

  /* ---------- Room 9: five apps, one town ---------- */
  /* Trust is shared. Taking extra data pays the taker and wears down trust for all. */
  M.commonsStart = function () { return { month: 0, trust: 80, cash: [0, 0, 0, 0, 0], last: [0, 0, 0, 0, 0], fined: [0, 0, 0, 0, 0], log: [] }; };
  M.commonsStep = function (st, mine, fine, chance, r) {
    var acts = [mine], trust = st.trust, fined = [];
    for (var i = 1; i < 5; i++) acts.push(0.45 * trust / 10 * (i <= 2 ? 1 : 0.7) > fine * chance ? 1 : 0);
    var takers = acts.reduce(function (a, b) { return a + b; }, 0);
    var cash = st.cash.map(function (c, i) {
      var caught = acts[i] && r() < chance;
      fined.push(caught ? 1 : 0);
      return c + trust / 10 * (acts[i] ? 1.45 : 1) - (caught ? fine : 0);
    });
    var next = clamp(trust + 4 - takers * 2.6, 5, 100);
    return { month: st.month + 1, trust: next, cash: cash, last: acts, fined: fined,
      log: st.log.concat([{ trust: next, takers: takers, me: cash[0], best: Math.max.apply(null, cash.slice(1)) }]) };
  };

  /* ---------- Room 9: the marker ---------- */
  M.COLS = ['name', 'birth', 'postcode', 'card', 'device', 'time', 'gym', 'machine'];
  M.gymRows = function () {
    var r = M.rng(41), first = ['Ada', 'Bo', 'Cem', 'Dara', 'Esi', 'Finn', 'Gus', 'Hana', 'Ivo', 'Jude', 'Kit', 'Lena', 'Milo', 'Nia', 'Omar', 'Pia', 'Rory', 'Sana', 'Teo', 'Uma'];
    var last = ['Okoro', 'Lind', 'Marsh', 'Pires', 'Quill', 'Rahman', 'Sato', 'Tully', 'Voss', 'Wren'];
    var mach = ['rower', 'bike', 'weights', 'mat', 'treadmill'], out = [];
    function two(n) { return ('0' + n).slice(-2); }
    for (var i = 0; i < 40; i++) {
      var hr = [7, 7, 7, 12, 12, 18, 18, 18, 18, 19][Math.floor(r() * 10)], mn = Math.floor(r() * 60);
      var day = ['Mon', 'Wed', 'Fri'][Math.floor(r() * 3)];
      out.push({
        name: first[Math.floor(r() * 20)] + ' ' + last[Math.floor(r() * 10)],
        birth: (1958 + Math.floor(r() * 47)) + '-' + two(1 + Math.floor(r() * 12)) + '-' + two(1 + Math.floor(r() * 28)),
        postcode: ['QL1 4', 'QL2 7', 'QL3 1'][Math.floor(r() * 3)] + 'ABCD'[Math.floor(r() * 4)] + 'XY'[Math.floor(r() * 2)],
        card: 'ends ' + (1000 + Math.floor(r() * 9000)),
        device: 'f' + Math.floor(r() * 1048575).toString(16),
        time: day + ' ' + two(hr) + ':' + two(mn),
        gym: ['Harbour', 'Station'][Math.floor(r() * 2)],
        machine: mach[Math.floor(r() * 5)]
      });
    }
    return out;
  };
  /* state per column: 0 keep, 1 coarsen, 2 remove */
  M.coarse = function (col, v) {
    if (col === 'birth') return v.slice(0, 3) + '0s';
    if (col === 'postcode') return v.slice(0, 3);
    if (col === 'time') { var h = Number(v.slice(4, 6)); return h < 11 ? 'morning' : h < 16 ? 'midday' : 'evening'; }
    return v;
  };
  M.redact = function (rows, state) {
    var seen = {}, keys = rows.map(function (row) {
      return M.COLS.map(function (c) { return state[c] === 2 ? '' : state[c] === 1 ? M.coarse(c, row[c]) : row[c]; }).join('|');
    });
    keys.forEach(function (k) { seen[k] = (seen[k] || 0) + 1; });
    return {
      unique: keys.filter(function (k) { return seen[k] === 1; }).length,
      smallest: Math.min.apply(null, keys.map(function (k) { return seen[k]; })),
      feature: state.time !== 2 && state.gym !== 2,
      direct: ['name', 'card', 'device'].filter(function (c) { return state[c] !== 2; })
    };
  };

  root.Models = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
