/* A small relational engine: SELECT, JOIN, GROUP BY, UNION, WITH RECURSIVE. It plans before it runs. */
(function () {
  'use strict';
  var CR = window.CR;
  var KW = 'select distinct from join inner left on where group by having order asc desc limit union all with recursive as and or not in is null like between true false'.split(' ');

  function Err(msg) { var e = new Error(msg); e.friendly = true; return e; }

  function lex(src) {
    var out = [], re = /\s+|--[^\n]*|\/\*[\s\S]*?\*\/|('(?:[^']|'')*')|(\d+(?:\.\d+)?)|([A-Za-z_][\w]*)|(->>|->|<>|!=|<=|>=|\|\||[-+*\/%=<>(),.;])/y, m;
    while (re.lastIndex < src.length) {
      var at = re.lastIndex; m = re.exec(src);
      if (!m) throw Err('I cannot read the character ' + src[at] + '. Text values go in single quotes.');
      if (m[1]) out.push({ t: 'str', v: m[1].slice(1, -1).replace(/''/g, "'") });
      else if (m[2]) out.push({ t: 'num', v: +m[2] });
      else if (m[3]) { var l = m[3].toLowerCase(); out.push(KW.indexOf(l) >= 0 ? { t: 'kw', v: l } : { t: 'id', v: m[3] }); }
      else if (m[4]) out.push({ t: 'op', v: m[4] });
    }
    out.push({ t: 'end', v: 'the end' });
    return out;
  }

  function parse(src) {
    var k = lex(src), i = 0;
    function is(v) { return (k[i].t === 'kw' || k[i].t === 'op') && k[i].v === v; }
    function eat(v) { if (is(v)) { i++; return true; } return false; }
    function need(v) { if (!eat(v)) throw Err('Expected ' + v.toUpperCase() + ' but found ' + k[i].v + '.'); }
    function name(what) { if (k[i].t !== 'id') throw Err('Expected ' + (what || 'a name') + ' but found ' + k[i].v + '.'); return k[i++].v; }

    function query() {
      var ctes = [];
      if (eat('with')) {
        var rec = eat('recursive');
        do {
          var n = name('a name for the WITH table'), cols = null;
          if (eat('(')) { cols = []; do cols.push(name('a column')); while (eat(',')); need(')'); }
          need('as'); need('(');
          ctes.push({ name: n, cols: cols, recursive: rec, body: setExpr() });
          need(')');
        } while (eat(','));
      }
      var body = setExpr();
      body.ctes = ctes;
      return body;
    }
    function setExpr() {
      var parts = [select()], ops = [];
      while (eat('union')) { ops.push(eat('all') ? 'all' : 'distinct'); parts.push(select()); }
      var q = { parts: parts, ops: ops, order: [], limit: null, ctes: [] };
      if (eat('order')) { need('by'); do { var e = expr(); var d = eat('desc') ? -1 : (eat('asc'), 1); q.order.push({ e: e, d: d }); } while (eat(',')); }
      if (eat('limit')) { if (k[i].t !== 'num') throw Err('LIMIT needs a number.'); q.limit = k[i++].v; }
      return q;
    }
    function table() {
      var n = name('a table name'), a = n;
      if (eat('as')) a = name('an alias'); else if (k[i].t === 'id') a = k[i++].v;
      return { table: n, alias: a };
    }
    function select() {
      need('select');
      var s = { distinct: eat('distinct'), items: [], from: null, joins: [], where: null, group: [], having: null };
      do {
        if (eat('*')) { s.items.push({ star: true }); continue; }
        if (k[i].t === 'id' && k[i + 1].v === '.' && k[i + 2].v === '*') { s.items.push({ star: true, of: k[i].v }); i += 3; continue; }
        var start = i, e = expr(), as = null;
        if (eat('as')) as = name('a column name'); else if (k[i].t === 'id') as = k[i++].v;
        s.items.push({ e: e, as: as || (e.k === 'col' ? e.name : k.slice(start, i).map(function (x) { return x.v; }).join('')) });
      } while (eat(','));
      if (eat('from')) {
        s.from = table();
        for (;;) {
          var kind = null;
          if (eat('left')) { need('join'); kind = 'left'; } else if (eat('inner')) { need('join'); kind = 'inner'; } else if (eat('join')) kind = 'inner';
          if (!kind) break;
          var t = table(); need('on'); s.joins.push({ kind: kind, table: t.table, alias: t.alias, on: expr() });
        }
        if (is(',')) throw Err('List tables with JOIN ... ON ... here, not with commas.');
      }
      if (eat('where')) s.where = expr();
      if (eat('group')) { need('by'); do s.group.push(expr()); while (eat(',')); }
      if (eat('having')) s.having = expr();
      return s;
    }
    function expr() { var a = and(); while (eat('or')) a = { k: 'bin', op: 'or', a: a, b: and() }; return a; }
    function and() { var a = not(); while (eat('and')) a = { k: 'bin', op: 'and', a: a, b: not() }; return a; }
    function not() { return eat('not') ? { k: 'not', a: not() } : cmp(); }
    function cmp() {
      var a = add();
      if (eat('is')) { var n = eat('not'); need('null'); return { k: 'isnull', a: a, not: n }; }
      var neg = false; if (is('not') && /^(in|like|between)$/.test(k[i + 1].v)) { i++; neg = true; }
      var r = null;
      if (eat('in')) {
        need('(');
        if (is('select')) r = { k: 'insub', a: a, q: setExpr() };
        else { var l = []; do l.push(expr()); while (eat(',')); r = { k: 'in', a: a, list: l }; }
        need(')');
      } else if (eat('like')) r = { k: 'like', a: a, b: add() };
      else if (eat('between')) { var lo = add(); need('and'); r = { k: 'bin', op: 'and', a: { k: 'bin', op: '>=', a: a, b: lo }, b: { k: 'bin', op: '<=', a: a, b: add() } }; }
      if (r) return neg ? { k: 'not', a: r } : r;
      var ops = ['=', '<>', '!=', '<=', '>=', '<', '>'];
      for (var j = 0; j < ops.length; j++) if (eat(ops[j])) return { k: 'bin', op: ops[j] === '!=' ? '<>' : ops[j], a: a, b: add() };
      return a;
    }
    function add() { var a = mul(); for (;;) { var o = is('+') ? '+' : is('-') ? '-' : is('||') ? '||' : null; if (!o) return a; i++; a = { k: 'bin', op: o, a: a, b: mul() }; } }
    function mul() { var a = post(); for (;;) { var o = is('*') ? '*' : is('/') ? '/' : is('%') ? '%' : null; if (!o) return a; i++; a = { k: 'bin', op: o, a: a, b: post() }; } }
    function post() { var a = prim(); while (is('->') || is('->>')) { var o = k[i++].v; a = { k: 'json', op: o, a: a, b: prim() }; } return a; }
    function prim() {
      var t = k[i];
      if (t.t === 'num' || t.t === 'str') { i++; return { k: 'lit', v: t.v }; }
      if (eat('null')) return { k: 'lit', v: null };
      if (eat('true')) return { k: 'lit', v: true };
      if (eat('false')) return { k: 'lit', v: false };
      if (eat('-')) return { k: 'bin', op: '-', a: { k: 'lit', v: 0 }, b: prim() };
      if (eat('(')) { var e = expr(); need(')'); return e; }
      if (t.t === 'id') {
        i++;
        if (eat('(')) {
          var f = { k: 'fn', name: t.v.toLowerCase(), args: [], distinct: false };
          if (eat('*')) f.star = true; else if (!is(')')) { f.distinct = eat('distinct'); do f.args.push(expr()); while (eat(',')); }
          need(')'); return f;
        }
        if (eat('.')) return { k: 'col', of: t.v, name: name('a column') };
        return { k: 'col', name: t.v };
      }
      throw Err('Expected a value or a column but found ' + t.v + '.');
    }
    var q = query(); eat(';');
    if (k[i].t !== 'end') throw Err('I understood the query up to ' + k[i].v + ' and then got lost.');
    return q;
  }

  var AGG = { count: 1, sum: 1, avg: 1, min: 1, max: 1 };
  function hasAgg(e) {
    if (!e || typeof e !== 'object') return false;
    if (e.k === 'fn' && AGG[e.name]) return true;
    return hasAgg(e.a) || hasAgg(e.b) || (e.args || []).some(hasAgg);
  }
  function near(word, list) {
    var best = null, bd = 3;
    list.forEach(function (w) {
      var p = []; for (var i = 0; i <= w.length; i++) p[i] = i;
      for (var a = 1; a <= word.length; a++) { var d = p[0]; p[0] = a; for (var b = 1; b <= w.length; b++) { var t = p[b]; p[b] = Math.min(p[b] + 1, p[b - 1] + 1, d + (word[a - 1].toLowerCase() === w[b - 1].toLowerCase() ? 0 : 1)); d = t; } }
      if (p[w.length] < bd) { bd = p[w.length]; best = w; }
    });
    return best;
  }
  CR.near = near;

  /* rows during execution are {alias: rowObject} */
  function run(src, opts) {
    opts = opts || {};
    var tables = opts.tables || CR.data.tables, q = parse(src);
    var st = { read: 0, joins: 0, plan: [], rounds: null };

    function lookup(env, t) {
      if (env[t]) return env[t];
      if (tables[t]) return { rows: tables[t], cols: Object.keys(tables[t][0] || {}) };
      var g = near(t, Object.keys(tables).concat(Object.keys(env)));
      throw Err('There is no table called ' + t + '.' + (g ? ' Did you mean ' + g + '?' : ' Tables: ' + Object.keys(tables).join(', ') + '.'));
    }

    function evalQuery(q, env) {
      env = Object.assign({}, env);
      q.ctes.forEach(function (c) {
        var selfRef = c.recursive && c.body.parts.some(function (p) { return uses(p, c.name); });
        env[c.name] = selfRef ? recurse(c, env) : rename(evalSet(c.body, env), c.cols);
      });
      return evalSet(q, env);
    }
    function uses(p, n) { return (p.from && p.from.table === n) || p.joins.some(function (j) { return j.table === n; }); }
    function rename(r, cols) {
      if (!cols) return r;
      if (cols.length !== r.cols.length) throw Err('The WITH table lists ' + cols.length + ' columns but its query returns ' + r.cols.length + '.');
      return { cols: cols, rows: r.rows.map(function (x) { var o = {}; r.cols.forEach(function (c, i) { o[cols[i]] = x[c]; }); return o; }) };
    }
    function recurse(c, env) {
      var base = c.body.parts.filter(function (p) { return !uses(p, c.name); }), step = c.body.parts.filter(function (p) { return uses(p, c.name); });
      if (!base.length) throw Err('A recursive query needs a starting SELECT that does not mention ' + c.name + '.');
      var all = c.body.ops.indexOf('all') >= 0, cols = c.cols, seen = {}, rows = [], rounds = [];
      function add(list) {
        var fresh = [];
        list.rows.forEach(function (x) {
          var o = {}; (cols = cols || list.cols).forEach(function (n, i) { o[n] = x[list.cols[i]]; });
          var key = JSON.stringify(o); if (!all && seen[key]) return; seen[key] = 1; fresh.push(o); rows.push(o);
        });
        return fresh;
      }
      var delta = []; base.forEach(function (p) { delta = delta.concat(add(select(p, env))); });
      rounds.push(delta.slice());
      while (delta.length) {
        var e2 = Object.assign({}, env); e2[c.name] = { cols: cols, rows: delta };
        delta = []; step.forEach(function (p) { delta = delta.concat(add(select(p, e2))); });
        if (delta.length) rounds.push(delta.slice());
        if (rounds.length > 60 || rows.length > 3000) throw Err('Stopped after ' + rounds.length + ' rounds and ' + rows.length + ' rows. The runs form a loop, and UNION ALL keeps every repeat, so this would never end. UNION on its own drops rows it has already seen.');
      }
      st.rounds = rounds;
      st.plan.push('Recursive ' + c.name + ': ' + rounds.length + ' rounds, ' + rows.length + ' rows');
      return { cols: cols, rows: rows };
    }
    function evalSet(q, env) {
      var res = select(q.parts[0], env, q.parts.length === 1 ? q.order : null);
      for (var i = 1; i < q.parts.length; i++) {
        var r = select(q.parts[i], env);
        if (r.cols.length !== res.cols.length) throw Err('Both sides of UNION must return the same number of columns.');
        res = { cols: res.cols, rows: res.rows.concat(r.rows.map(function (x) { var o = {}; r.cols.forEach(function (c, j) { o[res.cols[j]] = x[c]; }); return o; })) };
        if (q.ops[i - 1] === 'distinct') res.rows = uniq(res.rows);
      }
      if (q.parts.length > 1 && q.order.length) sortRows(res.rows, q.order, function (row, e) { return val(e, { r: row }, {}); });
      if (q.limit !== null) res.rows = res.rows.slice(0, q.limit);
      return res;
    }
    function uniq(rows) { var s = {}; return rows.filter(function (r) { var k = JSON.stringify(r); if (s[k]) return false; return (s[k] = true); }); }
    function cmpv(a, b) { if (a === b) return 0; if (a === null || a === undefined) return 1; if (b === null || b === undefined) return -1; return a < b ? -1 : 1; }
    function sortRows(rows, order, f) { rows.sort(function (x, y) { for (var i = 0; i < order.length; i++) { var c = cmpv(f(x, order[i].e), f(y, order[i].e)) * order[i].d; if (c) return c; } return 0; }); }

    function conj(e, out) { if (e && e.k === 'bin' && e.op === 'and') { conj(e.a, out); conj(e.b, out); } else if (e) out.push(e); return out; }
    function refs(e, sc, out) {
      if (!e || typeof e !== 'object') return out;
      if (e.k === 'col') { out[owner(e, sc)] = 1; return out; }
      refs(e.a, sc, out); refs(e.b, sc, out); (e.args || e.list || []).forEach(function (x) { refs(x, sc, out); });
      return out;
    }
    function owner(e, sc) {
      if (e.of) {
        if (!sc[e.of]) throw Err('Nothing in this query is called ' + e.of + '. Aliases here: ' + Object.keys(sc).join(', ') + '.');
        if (sc[e.of].cols.indexOf(e.name) < 0) { var g = near(e.name, sc[e.of].cols); throw Err(e.of + ' has no column ' + e.name + '. It has ' + sc[e.of].cols.join(', ') + '.' + (g ? ' Did you mean ' + g + '?' : '')); }
        return e.of;
      }
      var hits = Object.keys(sc).filter(function (a) { return sc[a].cols.indexOf(e.name) >= 0; });
      if (hits.length === 1) return hits[0];
      if (hits.length > 1) throw Err(e.name + ' exists in ' + hits.join(' and ') + '. Say which, for example ' + hits[0] + '.' + e.name + '.');
      var allc = []; Object.keys(sc).forEach(function (a) { allc = allc.concat(sc[a].cols); });
      var n = near(e.name, allc);
      throw Err('No column called ' + e.name + ' here.' + (n ? ' Did you mean ' + n + '?' : ' If it is text, put it in single quotes.'));
    }

    function select(s, env, order) {
      s.items.forEach(function (it) { prepare(it.e, env); }); s.joins.forEach(function (j) { prepare(j.on, env); }); prepare(s.where, env); prepare(s.having, env);
      if (!s.from) { var o = {}; s.items.forEach(function (it) { if (it.star) throw Err('SELECT * needs a FROM.'); o[it.as] = val(it.e, {}, {}); }); return { cols: Object.keys(o), rows: [o] }; }
      var sc = {}, first = lookup(env, s.from.table);
      sc[s.from.alias] = first;
      s.joins.forEach(function (j) { if (sc[j.alias]) throw Err('Two tables share the name ' + j.alias + '. Give one an alias.'); sc[j.alias] = lookup(env, j.table); });
      if (hasAgg(s.where)) throw Err('Totals are not known yet in WHERE. Filter groups with HAVING.');
      /* planner: single-table conditions are tried as early as possible (only safe for inner joins) */
      var wh = conj(s.where, []), early = {}, late = [], allInner = s.joins.every(function (j) { return j.kind === 'inner'; });
      wh.forEach(function (c) { var r = Object.keys(refs(c, sc, {})); if (r.length === 1 && (allInner || r[0] === s.from.alias) && !sub(c)) (early[r[0]] = early[r[0]] || []).push(c); else late.push(c); });
      function sub(e) { return e && typeof e === 'object' && (e.k === 'insub' || sub(e.a) || sub(e.b)); }
      function scan(alias, t) {
        st.read += t.rows.length;
        var f = early[alias] || [];
        var out = t.rows.filter(function (r) { var w = {}; w[alias] = r; return f.every(function (c) { return val(c, w, sc) === true; }); });
        st.plan.push('Read ' + alias + ' (' + t.rows.length + ' rows' + (f.length ? ', kept ' + out.length : '') + ')');
        return out;
      }
      var rows = scan(s.from.alias, first).map(function (r) { var w = {}; w[s.from.alias] = r; return w; });
      s.joins.forEach(function (j) {
        st.joins++;
        var right = scan(j.alias, sc[j.alias]), cs = conj(j.on, []), eq = null, rest = [];
        cs.forEach(function (c) {
          if (!eq && c.k === 'bin' && c.op === '=' && c.a.k === 'col' && c.b.k === 'col') {
            var oa = owner(c.a, sc), ob = owner(c.b, sc);
            if (ob === j.alias && oa !== j.alias) { eq = { l: c.a, r: c.b }; return; }
            if (oa === j.alias && ob !== j.alias) { eq = { l: c.b, r: c.a }; return; }
          }
          rest.push(c);
        });
        var idx = {}; if (eq) right.forEach(function (r) { var key = String(r[eq.r.name]); (idx[key] = idx[key] || []).push(r); });
        var out = [];
        rows.forEach(function (w) {
          var cand = eq ? (idx[String(val(eq.l, w, sc))] || []) : right, hit = false;
          cand.forEach(function (r) { var n = Object.assign({}, w); n[j.alias] = r; if (rest.every(function (c) { return val(c, n, sc) === true; })) { hit = true; out.push(n); } });
          if (!hit && j.kind === 'left') { var n2 = Object.assign({}, w), z = {}; sc[j.alias].cols.forEach(function (c) { z[c] = null; }); n2[j.alias] = z; out.push(n2); }
        });
        rows = out;
        st.plan.push((eq ? 'Hash join ' : 'Nested loop join ') + j.alias + ': ' + rows.length + ' rows');
      });
      rows = rows.filter(function (w) { return late.every(function (c) { return val(c, w, sc) === true; }); });

      var items = [];
      s.items.forEach(function (it) {
        if (!it.star) { items.push(it); return; }
        Object.keys(sc).forEach(function (a) { if (!it.of || it.of === a) sc[a].cols.forEach(function (c) { items.push({ e: { k: 'col', of: a, name: c }, as: c }); }); });
        if (it.of && !sc[it.of]) throw Err('Nothing in this query is called ' + it.of + '.');
      });
      var used = {}; items = items.map(function (it) { var n = it.as, c = 2; while (used[n]) n = it.as + '_' + c++; used[n] = 1; return { e: it.e, as: n }; });
      var agg = s.group.length || items.some(function (it) { return hasAgg(it.e); }) || hasAgg(s.having);
      var units;
      /* GROUP BY may use an output alias */
      var groupE = s.group.map(function (g) { if (g.k === 'col' && !g.of) for (var i = 0; i < items.length; i++) if (items[i].as === g.name && !Object.keys(sc).some(function (a) { return sc[a].cols.indexOf(g.name) >= 0; })) return items[i].e; return g; });
      if (agg) {
        var groups = {}, ord = [];
        rows.forEach(function (w) { var key = JSON.stringify(groupE.map(function (g) { return val(g, w, sc); })); if (!groups[key]) { groups[key] = []; ord.push(key); } groups[key].push(w); });
        if (!ord.length && !s.group.length) { ord.push('x'); groups.x = []; }
        units = ord.map(function (key) { return groups[key]; });
        var gk = groupE.map(function (g) { return JSON.stringify(g.k === 'col' ? owner(g, sc) + '.' + g.name : g); });
        items.forEach(function (it) { if (!hasAgg(it.e)) checkGrouped(it.e, gk); });
        st.plan.push('Group into ' + units.length);
      } else units = rows;
      function checkGrouped(e, gk) {
        if (!e || typeof e !== 'object' || e.k === 'lit') return;
        var me = JSON.stringify(e.k === 'col' ? owner(e, sc) + '.' + e.name : e);
        if (gk.indexOf(me) >= 0) return;
        if (e.k === 'col') throw Err(e.name + ' has many values per group. Add it to GROUP BY, or wrap it in count, sum, min or max.');
        checkGrouped(e.a, gk); checkGrouped(e.b, gk); (e.args || []).forEach(function (x) { checkGrouped(x, gk); });
      }
      function out(e, u) { return agg ? aval(e, u, sc) : val(e, u, sc); }
      if (s.having) units = units.filter(function (u) { return aval(s.having, u, sc) === true; });
      var pairs = units.map(function (u) { var o = {}; items.forEach(function (it) { o[it.as] = out(it.e, u); }); return { u: u, o: o }; });
      if (order && order.length) {
        sortRows(pairs, order, function (p, e) { if (e.k === 'col' && !e.of && e.name in p.o) return p.o[e.name]; if (e.k === 'lit' && typeof e.v === 'number') { if (!items[e.v - 1]) throw Err('ORDER BY ' + e.v + ' means column number ' + e.v + ', and this query returns ' + items.length + '.'); return p.o[items[e.v - 1].as]; } return out(e, p.u); });
        st.plan.push('Sort');
      }
      var res = pairs.map(function (p) { return p.o; });
      if (s.distinct) res = uniq(res);
      return { cols: items.map(function (x) { return x.as; }), rows: res };
    }

    function aval(e, g, sc) {
      if (e.k === 'fn' && AGG[e.name]) {
        if (e.star) return g.length;
        if (!e.args.length) throw Err(e.name + '() needs a column, or use count(*).');
        var v = g.map(function (w) { return val(e.args[0], w, sc); }).filter(function (x) { return x !== null && x !== undefined; });
        if (e.distinct) v = v.filter(function (x, i) { return v.indexOf(x) === i; });
        if (e.name === 'count') return v.length;
        if (!v.length) return null;
        if (e.name === 'min') return v.reduce(function (a, b) { return b < a ? b : a; });
        if (e.name === 'max') return v.reduce(function (a, b) { return b > a ? b : a; });
        var s = v.reduce(function (a, b) { return a + Number(b); }, 0);
        return e.name === 'sum' ? s : Math.round(s / v.length * 100) / 100;
      }
      if (!hasAgg(e)) return g.length ? val(e, g[0], sc) : null;
      var c = Object.assign({}, e);
      if (e.a) c.a = { k: 'lit', v: aval(e.a, g, sc) };
      if (e.b) c.b = { k: 'lit', v: aval(e.b, g, sc) };
      if (e.args) c.args = e.args.map(function (x) { return { k: 'lit', v: aval(x, g, sc) }; });
      return val(c, {}, sc);
    }

    /* with a null in the list, "not found" is only "unknown", as in real SQL */
    function isIn(x, list) { return list.indexOf(x) >= 0 ? true : list.indexOf(null) >= 0 ? null : false; }
    /* subqueries run once per SELECT, and can see the WITH tables around them */
    function prepare(e, env) {
      if (!e || typeof e !== 'object') return;
      if (e.k === 'insub') { var r = evalSet(e.q, env); if (r.cols.length !== 1) throw Err('The SELECT inside IN must return one column, and this one returns ' + r.cols.length + '.'); e._s = r.rows.map(function (z) { return z[r.cols[0]]; }); }
      prepare(e.a, env); prepare(e.b, env); (e.args || e.list || []).forEach(function (x) { prepare(x, env); });
    }
    var likeCache = {};
    function val(e, w, sc) {
      switch (e.k) {
        case 'lit': return e.v;
        case 'col':
          if (w.r && !Object.keys(sc).length) { if (!(e.name in w.r)) throw Err('No column called ' + e.name + ' in the combined result.'); return w.r[e.name]; }
          var o = e._o || (e._o = owner(e, sc)); if (!w[o]) o = owner(e, sc);
          var v = w[o] ? w[o][e.name] : null; return v === undefined ? null : v;
        case 'not': var n = val(e.a, w, sc); return n === null ? null : !n;
        case 'isnull': return (val(e.a, w, sc) === null) !== e.not;
        case 'in': var x = val(e.a, w, sc); return x === null ? null : isIn(x, e.list.map(function (l) { return val(l, w, sc); }));
        case 'insub': var y = val(e.a, w, sc); return y === null && e._s.length ? null : isIn(y, e._s);
        case 'like': var p = val(e.b, w, sc), s = val(e.a, w, sc); if (s === null) return null;
          var re = likeCache[p] || (likeCache[p] = new RegExp('^' + String(p).replace(/[.*+?^$()|[\]{}\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 's')); return re.test(String(s));
        case 'json': var j = val(e.a, w, sc); if (j === null || typeof j !== 'object') return null; var u = j[val(e.b, w, sc)]; if (u === undefined) return null; return e.op === '->>' && u !== null ? String(u) : u;
        case 'fn': return fn(e, w, sc);
        case 'bin':
          if (e.op === 'and') { var a1 = val(e.a, w, sc); if (a1 === false) return false; var b1 = val(e.b, w, sc); if (b1 === false) return false; return a1 === null || b1 === null ? null : true; }
          if (e.op === 'or') { var a2 = val(e.a, w, sc); if (a2 === true) return true; var b2 = val(e.b, w, sc); if (b2 === true) return true; return a2 === null || b2 === null ? null : false; }
          var a = val(e.a, w, sc), b = val(e.b, w, sc);
          if (a === null || b === null) return null;
          switch (e.op) { case '=': return a === b; case '<>': return a !== b; case '<': return a < b; case '>': return a > b; case '<=': return a <= b; case '>=': return a >= b; case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return b === 0 ? null : a / b; case '%': return a % b; case '||': return String(a) + b; }
      }
    }
    function fn(e, w, sc) {
      if (AGG[e.name]) throw Err(e.name + '() works on groups of rows, so it cannot be used here.');
      var a = e.args.map(function (x) { return val(x, w, sc); });
      switch (e.name) {
        case 'coalesce': for (var i = 0; i < a.length; i++) if (a[i] !== null) return a[i]; return null;
        case 'lower': return a[0] === null ? null : String(a[0]).toLowerCase();
        case 'upper': return a[0] === null ? null : String(a[0]).toUpperCase();
        case 'length': return a[0] === null ? null : String(a[0]).length;
        case 'round': var m = Math.pow(10, a[1] || 0); return a[0] === null ? null : Math.round(a[0] * m) / m;
      }
      throw Err('This small engine has no function ' + e.name + '(). Try count, sum, avg, min, max, coalesce, lower, upper or round.');
    }

    var r = evalQuery(q, {});
    st.plan.push('Return ' + r.rows.length + (r.rows.length === 1 ? ' row' : ' rows'));
    return { kind: 'table', cols: r.cols, rows: r.rows, plan: st.plan, stats: st };
  }
  CR.engines.sql = { run: run, parse: parse };
  CR.Err = Err;
})();
