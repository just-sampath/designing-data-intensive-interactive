/* Datalog: facts plus rules, applied in rounds until nothing new appears. */
(function () {
  'use strict';
  var CR = window.CR, Err = CR.Err;
  function lex(src) {
    var out = [], re = /\s+|%[^\n]*|\/\*[\s\S]*?\*\/|\/\/[^\n]*|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(-?\d+(?:\.\d+)?)|([A-Za-z_]\w*)|(:-|\?-|!=|<=|>=|[(),.<>=?])/y, m;
    while (re.lastIndex < src.length) {
      var at = re.lastIndex; m = re.exec(src);
      if (!m) throw Err('I cannot read the character ' + src[at] + '.');
      if (m[1]) out.push({ t: 'lit', v: m[1].slice(1, -1) });
      else if (m[2]) out.push({ t: 'lit', v: +m[2] });
      else if (m[3]) out.push({ t: 'id', v: m[3] });
      else if (m[4]) out.push({ t: 'op', v: m[4] });
    }
    out.push({ t: 'end', v: 'the end' });
    return out;
  }
  function parse(src) {
    var k = lex(src), i = 0, wild = 0, rules = [], query = null;
    function eat(v) { if (k[i].t === 'op' && k[i].v === v) { i++; return true; } return false; }
    function need(v, why) { if (!eat(v)) throw Err('Expected ' + v + (why ? ' ' + why : '') + ' but found ' + k[i].v + '.'); }
    function term() {
      var t = k[i++];
      if (t.t === 'lit') return { c: t.v };
      if (t.t === 'id') { if (t.v === '_') return { v: '_' + (++wild), any: true }; if (/^[A-Z]/.test(t.v)) return { v: t.v }; throw Err(t.v + ' starts with a small letter. Variables start with a capital, and text goes in quotes.'); }
      throw Err('Expected a Variable or a value but found ' + t.v + '.');
    }
    function atom() {
      var n = k[i++]; if (n.t !== 'id') throw Err('Expected a table name but found ' + n.v + '.');
      need('(', 'after ' + n.v); var a = []; do a.push(term()); while (eat(',')); need(')', 'to close ' + n.v); return { name: n.v, args: a };
    }
    function goal() {
      var nx = k[i + 1];
      if (k[i].t === 'lit' || (nx.t === 'op' && ['!=', '=', '<', '>', '<=', '>='].indexOf(nx.v) >= 0)) { var a = term(), op = k[i++].v; return { cmp: op, a: a, b: term() }; }
      return atom();
    }
    while (k[i].t !== 'end') {
      if (eat('?-') || eat('?')) { query = atom(); eat('.'); continue; }
      var h = atom(), body = [];
      if (eat(':-')) do body.push(goal()); while (eat(','));
      need('.', 'at the end of the rule for ' + h.name);
      rules.push({ head: h, body: body, n: rules.length + 1 });
    }
    return { rules: rules, query: query };
  }
  function txt(a) { return a.name + '(' + a.args.map(function (t) { return t.v ? (t.any ? '_' : t.v) : JSON.stringify(t.c); }).join(', ') + ')'; }
  function run(src, opts) {
    var facts = (opts && opts.facts) || CR.data.facts, p = parse(src), db = {}, seen = {}, arity = {};
    Object.keys(facts).forEach(function (n) { db[n] = facts[n].map(function (r) { return r.slice(); }); arity[n] = facts[n][0].length; seen[n] = {}; db[n].forEach(function (r) { seen[n][JSON.stringify(r)] = 1; }); });
    if (!p.rules.length && !p.query) throw Err('Write at least one rule, for example: reach(X, Y) :- run(X, Y).');
    p.rules.forEach(function (r) {
      if (facts[r.head.name]) throw Err(r.head.name + ' holds stored facts. Pick a new name for your rule.');
      if (arity[r.head.name] && arity[r.head.name] !== r.head.args.length) throw Err('Rules for ' + r.head.name + ' disagree on how many columns it has.');
      arity[r.head.name] = r.head.args.length; db[r.head.name] = db[r.head.name] || []; seen[r.head.name] = seen[r.head.name] || {};
    });
    function checkAtom(a) {
      if (!db[a.name]) { var g = CR.near(a.name, Object.keys(db)); throw Err('Nothing defines ' + a.name + '.' + (g ? ' Did you mean ' + g + '?' : ' Stored facts: ' + Object.keys(facts).join(', ') + '.')); }
      if (arity[a.name] !== a.args.length) throw Err(a.name + ' has ' + arity[a.name] + ' columns, not ' + a.args.length + '. Use _ for ones you do not need.');
    }
    p.rules.forEach(function (r) {
      var bound = {}; r.body.forEach(function (g) { if (g.name) { checkAtom(g); g.args.forEach(function (t) { if (t.v) bound[t.v] = 1; }); } });
      r.head.args.forEach(function (t) { if (t.v && !bound[t.v]) throw Err((t.any ? '_' : t.v) + ' is in the head of rule ' + r.n + ' but nothing on the right gives it a value.'); });
      r.body.forEach(function (g) { if (g.cmp) [g.a, g.b].forEach(function (t) { if (t.v && !bound[t.v]) throw Err(t.v + ' is compared in rule ' + r.n + ' but never given a value.'); }); });
    });
    function unify(args, row, b) {
      var c = b, own = false;
      for (var i = 0; i < args.length; i++) { var t = args[i]; if (t.v === undefined) { if (t.c !== row[i]) return null; } else if (c[t.v] !== undefined) { if (c[t.v] !== row[i]) return null; } else { if (!own) { c = Object.assign({}, c); own = true; } c[t.v] = row[i]; } }
      return c;
    }
    function solve(body, delta, di) {
      var sols = [{ b: {}, from: [] }], atoms = body.map(function (g, i) { return { g: g, i: i }; });
      atoms.filter(function (x) { return x.g.name; }).concat(atoms.filter(function (x) { return x.g.cmp; })).forEach(function (x) {
        var g = x.g, next = [];
        if (g.cmp) { sols = sols.filter(function (s) { var l = g.a.v ? s.b[g.a.v] : g.a.c, r = g.b.v ? s.b[g.b.v] : g.b.c; switch (g.cmp) { case '!=': return l !== r; case '=': return l === r; case '<': return l < r; case '>': return l > r; case '<=': return l <= r; default: return l >= r; } }); return; }
        var rows = x.i === di ? (delta[g.name] || []) : db[g.name];
        sols.forEach(function (s) { rows.forEach(function (row) { var u = unify(g.args, row, s.b); if (u) next.push({ b: u, from: s.from.concat([[g.name, row]]) }); }); });
        sols = next;
      });
      return sols;
    }
    /* semi-naive: after round one, a rule only fires if it uses something new */
    var rounds = [], delta = {}, first = true;
    for (var guard = 0; guard < 200; guard++) {
      var fresh = [], nd = {};
      p.rules.forEach(function (r) {
        var idxs = first ? [-1] : r.body.map(function (g, i) { return g.name && delta[g.name] ? i : null; }).filter(function (i) { return i !== null; });
        idxs.forEach(function (di) {
          solve(r.body, delta, di).forEach(function (s) {
            var row = r.head.args.map(function (t) { return t.v ? s.b[t.v] : t.c; }), key = JSON.stringify(row), n = r.head.name;
            if (seen[n][key]) return; seen[n][key] = 1;
            fresh.push({ name: n, row: row, rule: r.n, from: s.from }); (nd[n] = nd[n] || []).push(row);
          });
        });
      });
      if (!fresh.length) break;
      Object.keys(nd).forEach(function (n) { db[n] = db[n].concat(nd[n]); });
      delta = nd; first = false; rounds.push(fresh);
      if (rounds.reduce(function (a, r) { return a + r.length; }, 0) > 5000) throw Err('More than 5,000 derived facts. Narrow the rule.');
    }
    var q = p.query, rows, cols;
    if (!q) { var h = p.rules[p.rules.length - 1].head; q = { name: h.name, args: h.args.map(function (t, i) { return { v: t.v || 'C' + (i + 1) }; }) }; }
    checkAtom(q);
    var vars = q.args.filter(function (t) { return t.v && !t.any; }).map(function (t) { return t.v; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    rows = []; db[q.name].forEach(function (r) { var u = unify(q.args, r, {}); if (u) { var o = {}; vars.forEach(function (v) { o[v] = u[v]; }); if (!vars.length) o.answer = 'yes'; rows.push(o); } });
    cols = vars.length ? vars : ['answer']; if (!vars.length && !rows.length) rows = [{ answer: 'no' }];
    var s2 = {}; rows = rows.filter(function (r) { var k2 = JSON.stringify(r); if (s2[k2]) return false; return (s2[k2] = true); });
    return { kind: 'table', cols: cols, rows: rows, rounds: rounds, rules: p.rules, text: txt, plan: rounds.map(function (r, i) { return 'Round ' + (i + 1) + ': ' + r.length + ' new ' + (r.length === 1 ? 'fact' : 'facts'); }).concat(['Round ' + (rounds.length + 1) + ': nothing new, so stop']) };
  }
  CR.engines.datalog = { run: run };
})();
