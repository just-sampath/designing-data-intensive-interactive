/* Graph pattern matching in a small Cypher dialect: MATCH, variable-length paths, WHERE, RETURN. */
(function () {
  'use strict';
  var CR = window.CR, Err = CR.Err;

  function lex(src) {
    var out = [], re = /\s+|\/\/[^\n]*|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\d+(?:\.\d+)?(?!\.))|(\d+)|([A-Za-z_]\w*)|(<=|>=|<>|\.\.|[-<>()\[\]{}:,.*|=+])/y, m;
    while (re.lastIndex < src.length) {
      var at = re.lastIndex; m = re.exec(src);
      if (!m) throw Err('I cannot read the character ' + src[at] + '.');
      if (m[1]) out.push({ t: 'str', v: m[1].slice(1, -1).replace(/\\(.)/g, '$1') });
      else if (m[2] || m[3]) out.push({ t: 'num', v: +(m[2] || m[3]) });
      else if (m[4]) out.push({ t: 'id', v: m[4] });
      else if (m[5]) out.push({ t: 'op', v: m[5] });
    }
    out.push({ t: 'end', v: 'the end' });
    return out;
  }
  function parse(src) {
    var k = lex(src), i = 0, anon = 0;
    function kw(w) { return k[i].t === 'id' && k[i].v.toLowerCase() === w; }
    function eatK(w) { if (kw(w)) { i++; return true; } return false; }
    function is(v) { return k[i].t === 'op' && k[i].v === v; }
    function eat(v) { if (is(v)) { i++; return true; } return false; }
    function need(v) { if (!eat(v)) throw Err('Expected ' + v + ' but found ' + k[i].v + '.'); }
    function id(w) { if (k[i].t !== 'id') throw Err('Expected ' + w + ' but found ' + k[i].v + '.'); return k[i++].v; }
    function lit() { var t = k[i]; if (t.t === 'str' || t.t === 'num') { i++; return t.v; } if (eatK('true')) return true; if (eatK('false')) return false; throw Err('Expected a value in quotes, or a number, but found ' + t.v + '.'); }
    function props() { var o = {}; if (eat('{')) { if (!is('}')) do { var n = id('a property name'); need(':'); o[n] = lit(); } while (eat(',')); need('}'); } return o; }
    function node() {
      need('('); var n = { v: null, label: null, props: {} };
      if (k[i].t === 'id') n.v = k[i++].v;
      if (eat(':')) n.label = id('a label');
      n.props = props(); need(')'); n.v = n.v || '_n' + (++anon); return n;
    }
    function rel() {
      var left = eat('<'); need('-');
      var r = { v: null, types: null, min: 1, max: 1, varlen: false, props: {}, dir: 'both' };
      if (eat('[')) {
        if (k[i].t === 'id') r.v = k[i++].v;
        if (eat(':')) { r.types = [id('a relationship type')]; while (eat('|')) { eat(':'); r.types.push(id('a relationship type')); } }
        if (eat('*')) {
          r.varlen = true; r.min = 1; r.max = Infinity;
          if (k[i].t === 'num') { r.min = k[i++].v; r.max = r.min; }
          if (eat('..')) { r.max = k[i].t === 'num' ? k[i++].v : Infinity; }
        }
        r.props = props(); need(']');
      }
      need('-'); var right = eat('>');
      if (left && right) throw Err('An edge points one way: use -[..]-> or <-[..]-, or neither arrowhead to accept both.');
      r.dir = left ? 'in' : right ? 'out' : 'both'; return r;
    }
    function pattern() { var p = { nodes: [node()], rels: [] }; while (is('-') || is('<')) { p.rels.push(rel()); p.nodes.push(node()); } return p; }
    function expr() { var a = and(); while (eatK('or')) a = { op: 'or', a: a, b: and() }; return a; }
    function and() { var a = not(); while (eatK('and')) a = { op: 'and', a: a, b: not() }; return a; }
    function not() { if (eatK('not')) return { op: 'not', a: not() }; return cmp(); }
    function cmp() {
      var a = atom(), ops = ['<=', '>=', '<>', '=', '<', '>'];
      for (var j = 0; j < ops.length; j++) if (eat(ops[j])) return { op: ops[j], a: a, b: atom() };
      if (eatK('is')) { var nn = eatK('not'); if (!eatK('null')) throw Err('Write IS NULL or IS NOT NULL.'); return { op: 'isnull', a: a, not: nn }; }
      if (eatK('contains')) return { op: 'contains', a: a, b: atom() };
      if (kw('starts')) { i++; if (!eatK('with')) throw Err('Write STARTS WITH.'); return { op: 'starts', a: a, b: atom() }; }
      return a;
    }
    function atom() {
      if (eat('(')) { var e = expr(); need(')'); return e; }
      if (k[i].t !== 'id' || kw('true') || kw('false')) return { op: 'lit', v: lit() };
      var n = id('a variable'), l = n.toLowerCase();
      if (eat('(')) {
        if (['count', 'collect', 'sum', 'min', 'max', 'labels', 'type'].indexOf(l) < 0) throw Err('This engine knows count, collect, sum, min, max, labels and type, not ' + n + '.');
        var d = eatK('distinct'), a = null; if (!eat('*')) a = expr(); need(')');
        return { op: 'fn', fn: l, a: a, distinct: d };
      }
      if (eat('.')) return { op: 'prop', v: n, p: id('a property') };
      return { op: 'var', v: n };
    }
    var clause = 0, q = { patterns: [], where: null, items: [], distinct: false, order: [], limit: null };
    if (kw('create')) throw Err('The chart is read-only here. Start with MATCH.');
    if (!kw('match')) throw Err('Start with MATCH, then a pattern such as (p:Port).');
    while (eatK('match')) { clause++; do { var pt = pattern(); pt.clause = clause; q.patterns.push(pt); } while (eat(',')); if (eatK('where')) { var w = expr(); q.where = q.where ? { op: 'and', a: q.where, b: w } : w; } }
    if (!eatK('return')) throw Err('Expected RETURN but found ' + k[i].v + '.');
    q.distinct = eatK('distinct');
    do { var s = i, e = expr(), as = null; if (eatK('as')) as = id('a column name'); q.items.push({ e: e, as: as || k.slice(s, i).map(function (x) { return x.v; }).join('') }); } while (eat(','));
    if (eatK('order')) { if (!eatK('by')) throw Err('Write ORDER BY.'); do { var o = expr(); q.order.push({ e: o, d: eatK('desc') ? -1 : (eatK('asc'), 1) }); } while (eat(',')); }
    if (eatK('limit')) q.limit = lit();
    if (k[i].t !== 'end') throw Err('I understood the query up to ' + k[i].v + ' and then got lost.');
    return q;
  }

  function run(src, opts) {
    var G = (opts && opts.graph) || CR.data.graph, q = parse(src), st = { edges: 0 };
    var V = {}, outE = {}, inE = {}, labels = {}, types = {};
    G.vertices.forEach(function (v) { V[v.id] = v; outE[v.id] = []; inE[v.id] = []; labels[v.label] = 1; });
    G.edges.forEach(function (e) { outE[e.tail].push(e); inE[e.head].push(e); types[e.type] = 1; });
    q.patterns.forEach(function (p) {
      p.nodes.forEach(function (n) { if (n.label && !labels[n.label]) { var g = CR.near(n.label, Object.keys(labels)); throw Err('No vertex is labelled ' + n.label + '.' + (g ? ' Did you mean ' + g + '?' : ' Labels: ' + Object.keys(labels).join(', ') + '.')); } });
      p.rels.forEach(function (r) { (r.types || []).forEach(function (t) { if (!types[t]) { var g = CR.near(t, Object.keys(types)); throw Err('No edge is labelled ' + t + '.' + (g ? ' Did you mean ' + g + '?' : ' Edge labels: ' + Object.keys(types).join(', ') + '.')); } }); });
    });
    function okNode(v, n, b) {
      if (b[n.v] !== undefined && b[n.v] !== v) return false;
      if (n.label && v.label !== n.label) return false;
      return Object.keys(n.props).every(function (p) { return v.props[p] === n.props[p]; });
    }
    function okEdge(e, r) { return (!r.types || r.types.indexOf(e.type) >= 0) && Object.keys(r.props).every(function (p) { return e.props[p] === r.props[p]; }); }
    function steps(v, r) {
      var l = [];
      if (r.dir !== 'in') outE[v.id].forEach(function (e) { st.edges++; if (okEdge(e, r)) l.push([e, V[e.head]]); });
      if (r.dir !== 'out') inE[v.id].forEach(function (e) { st.edges++; if (okEdge(e, r)) l.push([e, V[e.tail]]); });
      return l;
    }
    var found = [], plan = [];
    function matchAll(pi, b, usedE) {
      if (found.length > 5000) throw Err('More than 5,000 matches. Add a label or a condition.');
      if (pi === q.patterns.length) { found.push(b); return; }
      var p = q.patterns[pi];
      /* an edge is used once per match within one MATCH; a second MATCH may use it again */
      if (pi && p.clause !== q.patterns[pi - 1].clause) usedE = [];
      /* start from the end we know most about, then reverse the pattern if needed */
      function score(n) { return b[n.v] ? 3 : Object.keys(n.props).length ? 2 : n.label ? 1 : 0; }
      var nodes = p.nodes, rels = p.rels;
      if (score(nodes[nodes.length - 1]) > score(nodes[0])) {
        nodes = nodes.slice().reverse();
        rels = rels.slice().reverse().map(function (r) { return Object.assign({}, r, { dir: r.dir === 'out' ? 'in' : r.dir === 'in' ? 'out' : 'both' }); });
      }
      var n0 = nodes[0], starts = b[n0.v] ? [b[n0.v]] : G.vertices;
      if (!plan[pi]) plan[pi] = 'Pattern ' + (pi + 1) + ': start at ' + (b[n0.v] ? n0.v + ' (already found)' : Object.keys(n0.props).length ? (n0.label || 'vertex') + ' ' + JSON.stringify(n0.props).replace(/"/g, '') : n0.label ? 'every ' + n0.label : 'every vertex');
      starts.forEach(function (v) { if (okNode(v, n0, b)) { var c = Object.assign({}, b); c[n0.v] = v; walk(nodes, rels, 0, v, c, usedE, pi); } });
    }
    function walk(nodes, rels, i, v, b, usedE, pi) {
      if (i === rels.length) { matchAll(pi + 1, b, usedE); return; }
      var r = rels[i], n = nodes[i + 1];
      function land(u, trail) { if (!okNode(u, n, b)) return; var c = Object.assign({}, b); c[n.v] = u; if (r.v) c[r.v] = r.varlen ? trail : trail[0]; c._edges = (b._edges || []).concat(trail); walk(nodes, rels, i + 1, u, c, usedE.concat(trail), pi); }
      if (!r.varlen) { steps(v, r).forEach(function (s) { if (usedE.indexOf(s[0]) < 0) land(s[1], [s[0]]); }); return; }
      (function go(u, trail) {
        if (trail.length >= r.min) land(u, trail);
        if (trail.length >= r.max) return;
        steps(u, r).forEach(function (s) { if (trail.indexOf(s[0]) < 0 && usedE.indexOf(s[0]) < 0) go(s[1], trail.concat([s[0]])); });
      })(v, []);
    }
    matchAll(0, {}, []);
    var known = {}; q.patterns.forEach(function (p) { p.nodes.forEach(function (n) { known[n.v] = 1; }); p.rels.forEach(function (r) { if (r.v) known[r.v] = 1; }); });
    function ev(e, b) {
      switch (e.op) {
        case 'lit': return e.v;
        case 'var': if (!known[e.v]) throw Err('Nothing in MATCH is called ' + e.v + '.'); var x = b[e.v]; return x;
        case 'prop': if (!known[e.v]) throw Err('Nothing in MATCH is called ' + e.v + '.'); var y = b[e.v]; if (Array.isArray(y)) throw Err(e.v + ' is a whole path of edges, not one, so it has no single ' + e.p + '.'); var z = y && y.props[e.p]; return z === undefined ? null : z;
        /* a missing property is null, and null is neither true nor false */
        case 'and': var a1 = ev(e.a, b), b1 = ev(e.b, b); return a1 === false || b1 === false ? false : a1 === null || b1 === null ? null : true;
        case 'or': var a2 = ev(e.a, b), b2 = ev(e.b, b); return a2 === true || b2 === true ? true : a2 === null || b2 === null ? null : false;
        case 'not': var n = ev(e.a, b); return n === null ? null : !n;
        case 'isnull': return (ev(e.a, b) === null) !== e.not;
        case 'fn': var w = ev(e.a, b); if (e.fn === 'labels') return w.label; if (e.fn === 'type') return w.type; throw Err(e.fn + '() counts over matches, so it belongs in RETURN.');
      }
      var l = ev(e.a, b), r = ev(e.b, b); if (l === null || r === null) return null;
      switch (e.op) { case '=': return l === r; case '<>': return l !== r; case '<': return l < r; case '>': return l > r; case '<=': return l <= r; case '>=': return l >= r; case 'contains': return String(l).indexOf(r) >= 0; case 'starts': return String(l).indexOf(r) === 0; }
    }
    function show(v) { if (v && v.label) return '(:' + v.label + ' ' + v.props.name + ')'; if (v && v.type) return '[:' + v.type + ']'; if (Array.isArray(v)) return v.map(show).join(' '); return v; }
    var hits = found.filter(function (b) { return !q.where || ev(q.where, b) === true; });
    function isAgg(e) { return e.op === 'fn' && e.fn !== 'labels' && e.fn !== 'type'; }
    var agg = q.items.some(function (it) { return isAgg(it.e); }), rows;
    if (agg) {
      var g = {}, ord = [];
      hits.forEach(function (b) { var key = JSON.stringify(q.items.filter(function (it) { return !isAgg(it.e); }).map(function (it) { return show(ev(it.e, b)); })); if (!g[key]) { g[key] = []; ord.push(key); } g[key].push(b); });
      if (!ord.length && q.items.every(function (it) { return isAgg(it.e); })) { ord.push('x'); g.x = []; }
      rows = ord.map(function (key) {
        var o = {}; q.items.forEach(function (it) {
          if (!isAgg(it.e)) { o[it.as] = show(ev(it.e, g[key][0])); return; }
          var v = g[key].map(function (b) { return it.e.a ? show(ev(it.e.a, b)) : 1; }).filter(function (x) { return x !== null; });
          if (it.e.distinct) v = v.filter(function (x, i) { return v.indexOf(x) === i; });
          o[it.as] = it.e.fn === 'count' ? v.length : it.e.fn === 'collect' ? v.join(', ') : it.e.fn === 'sum' ? v.reduce(function (a, c) { return a + c; }, 0) : v.length ? v.reduce(function (a, c) { return (it.e.fn === 'min' ? c < a : c > a) ? c : a; }) : null;
        }); return { o: o, b: g[key][0] };
      });
    } else rows = hits.map(function (b) { var o = {}; q.items.forEach(function (it) { o[it.as] = show(ev(it.e, b)); }); return { o: o, b: b }; });
    if (q.order.length) rows.sort(function (x, y) { for (var i = 0; i < q.order.length; i++) { var e = q.order[i].e, f = function (r) { var a = e.op === 'var' && e.v in r.o ? r.o[e.v] : e.op === 'prop' && (e.v + '.' + e.p) in r.o ? r.o[e.v + '.' + e.p] : show(ev(e, r.b)); return a; }; var a = f(x), b = f(y); if (a !== b) return (a === null ? 1 : b === null ? -1 : a < b ? -1 : 1) * q.order[i].d; } return 0; });
    var res = rows.map(function (r) { return r.o; });
    if (q.distinct) { var s = {}; res = res.filter(function (r) { var key = JSON.stringify(r); if (s[key]) return false; return (s[key] = true); }); }
    if (q.limit !== null) res = res.slice(0, q.limit);
    var touched = {}; hits.forEach(function (b) { (b._edges || []).forEach(function (e) { touched[e.id] = 1; }); });
    return { kind: 'table', cols: q.items.map(function (x) { return x.as; }), rows: res, edges: Object.keys(touched).map(Number), stats: st, plan: plan.concat(['Looked along ' + st.edges + ' edges', 'Found ' + hits.length + ' matching ' + (hits.length === 1 ? 'path' : 'paths')]) };
  }
  CR.engines.cypher = { run: run };
})();
