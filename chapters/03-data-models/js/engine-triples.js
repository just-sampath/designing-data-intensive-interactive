/* Triples: a Turtle subset reader and a SPARQL subset with property paths. */
(function () {
  'use strict';
  var CR = window.CR, Err = CR.Err;
  function lex(src) {
    var out = [], re = /\s+|#[^\n]*|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|<([^>\s]*)>|(\?\w+)|(-?\d+(?:\.\d+)?)|([A-Za-z_][\w-]*)?:([A-Za-z_][\w-]*)?|(@?[A-Za-z]+)|(\|\||&&|!=|<=|>=|[{}().;,\/*+|=<>])/y, m;
    while (re.lastIndex < src.length) {
      var at = re.lastIndex; m = re.exec(src);
      if (!m || m[0] === '') throw Err('I cannot read the character ' + src[at] + '.');
      if (m[1]) out.push({ t: 'lit', v: m[1].slice(1, -1) });
      else if (m[2] !== undefined) out.push({ t: 'uri', v: m[2] });
      else if (m[3]) out.push({ t: 'var', v: m[3] });
      else if (m[4]) out.push({ t: 'lit', v: +m[4] });
      else if (m[7]) out.push({ t: 'word', v: m[7] });
      else if (m[8]) out.push({ t: 'op', v: m[8] });
      else if (m[0].indexOf(':') >= 0) out.push({ t: 'name', v: m[0], pre: m[5] || '' });
    }
    out.push({ t: 'end', v: 'the end' });
    return out;
  }
  /* The chart's own names stay in short form (:dunnage), whatever prefix the reader gives to urn:tarrow:. */
  var HOME = 'urn:tarrow:';
  function reader(k) {
    var i = 0, R = {
      prefixes: {},
      peek: function () { return k[i]; }, next: function () { return k[i++]; },
      is: function (v) { return k[i].t === 'op' && k[i].v === v; },
      eat: function (v) { if (R.is(v)) { i++; return true; } return false; },
      need: function (v) { if (!R.eat(v)) throw Err('Expected ' + v + ' but found ' + k[i].v + '.'); },
      word: function (w) { if (k[i].t === 'word' && k[i].v.toLowerCase() === w) { i++; return true; } return false; },
      prefix: function () {
        while (R.word('@prefix') || R.word('prefix')) {
          var n = R.next(), u = R.next(); if (n.t !== 'name' || u.t !== 'uri') throw Err('A prefix line looks like: PREFIX : <urn:tarrow:>');
          R.prefixes[n.v.replace(/:$/, '')] = u.v; R.eat('.');
        }
      },
      term: function () {
        var t = R.next();
        if (t.t === 'lit') return t.v;
        if (t.t === 'var') return { v: t.v };
        if (t.t === 'name') {
          var uri = R.prefixes[t.pre];
          if (uri === undefined) { if (!t.pre) return t.v; throw Err('The prefix ' + t.pre + ': has not been declared. Add a line such as PREFIX ' + t.pre + ': <urn:tarrow:> at the top.'); }
          return full(uri + t.v.slice(t.pre.length + 1));
        }
        if (t.t === 'uri') return full(t.v);
        if (t.t === 'word' && t.v === 'a') return 'a';
        if (t.t === 'word') throw Err('Put a colon before ' + t.v + ' to name a thing, or quotes round it for text.');
        throw Err('Expected a name, a value or a ?variable but found ' + t.v + '.');
      }
    };
    function full(u) { return u.indexOf(HOME) === 0 ? ':' + u.slice(HOME.length) : u; }
    return R;
  }
  function turtle(src) {
    var R = reader(lex(src)), out = []; R.prefix();
    while (R.peek().t !== 'end') {
      var s = R.term();
      do { if (R.is('.')) break; var p = R.term(); do out.push({ s: s, p: p, o: R.term() }); while (R.eat(',')); } while (R.eat(';'));
      R.need('.');
    }
    out.forEach(function (t) { if (typeof t.s !== 'string' || typeof t.p !== 'string') throw Err('Subjects and predicates must be names such as :dunnage.'); });
    return out;
  }

  function run(src, opts) {
    var T = (opts && opts.triples) || CR.data.triples, R = reader(lex(src)), st = { tried: 0 };
    R.prefix();
    if (!R.word('select')) throw Err('Start with SELECT and one or more ?variables.');
    var distinct = R.word('distinct'), vars = [], star = false;
    while (R.peek().t === 'var') vars.push(R.next().v); if (R.eat('*')) star = true;
    if (!vars.length && !star) throw Err('SELECT needs at least one ?variable.');
    R.word('where'); R.need('{');
    var pats = [], filters = [];
    function path() {
      var seq = [step()]; while (R.eat('/')) seq.push(step()); return seq;
    }
    function step() {
      var t = R.peek(); if (t.t === 'var') { R.next(); return { v: t.v }; }
      if (R.eat('(')) { var q = path(); R.need(')'); return mod({ seq: q }); }
      return mod({ p: R.term() });
    }
    function mod(s) { if (R.eat('*')) s.rep = 0; else if (R.eat('+')) s.rep = 1; return s; }
    while (!R.is('}')) {
      if (R.peek().t === 'end') throw Err('The { is never closed.');
      if (R.word('filter')) {
        var par = R.eat('('), a = R.term(), op = R.next().v, b = R.term(); if (par) R.need(')'); R.eat('.');
        if (['=', '!=', '<', '>', '<=', '>='].indexOf(op) < 0) throw Err('FILTER here compares two values, for example FILTER(?d > 5).');
        filters.push({ a: a, op: op, b: b }); continue;
      }
      var s = R.term();
      do { if (R.is('.') || R.is('}')) break; var p = path(); do pats.push({ s: s, p: p, o: R.term() }); while (R.eat(',')); } while (R.eat(';'));
      if (!R.eat('.') && !R.is('}')) throw Err('Each statement ends with a full stop. Found ' + R.peek().v + ' instead.');
    }
    R.next();
    var limit = null, order = null;
    if (R.word('order')) { R.word('by'); var de = R.word('desc'); var po = R.eat('('); order = { v: R.next().v, d: de ? -1 : 1 }; if (po) R.need(')'); }
    if (R.word('limit')) limit = R.next().v;
    if (R.peek().t !== 'end') throw Err('I understood the query up to ' + R.peek().v + ' and then got lost.');

    var preds = {}; T.forEach(function (t) { preds[t.p] = 1; });
    (function check(seq) { seq.forEach(function (x) { if (x.seq) check(x.seq); else if (x.p && !preds[x.p]) { var g = CR.near(x.p, Object.keys(preds)); throw Err('No triple uses the predicate ' + x.p + '.' + (g ? ' Did you mean ' + g + '?' : ' Predicates: ' + Object.keys(preds).join(' ') + '.')); } }); })([].concat.apply([], pats.map(function (p) { return p.p; })));

    function val(x, b) { return x !== null && typeof x === 'object' ? b[x.v] : x; }
    /* all [subject, object] pairs joined by a path, given what is already bound */
    function pairs(seq, s, o) {
      if (seq.length === 1) return one(seq[0], s, o);
      if (s === undefined && o !== undefined) { var last = seq[seq.length - 1], res = []; one(last, undefined, o).forEach(function (m) { pairs(seq.slice(0, -1), undefined, m[0]).forEach(function (h) { res.push([h[0], o]); }); }); return res; }
      var r = []; one(seq[0], s, undefined).forEach(function (h) { pairs(seq.slice(1), h[1], o).forEach(function (m) { r.push([h[0], m[1]]); }); }); return r;
    }
    function uniq(l) { var s = {}; return l.filter(function (x) { var k = JSON.stringify(x); if (s[k]) return false; return (s[k] = true); }); }
    function one(st0, s, o) {
      function base(s, o) {
        if (st0.seq) return pairs(st0.seq, s, o);
        var r = []; T.forEach(function (t) { if (t.p !== st0.p) return; st.tried++; if ((s === undefined || t.s === s) && (o === undefined || t.o === o)) r.push([t.s, t.o]); }); return r;
      }
      if (st0.rep === undefined) return base(s, o);
      var back = s === undefined && o !== undefined;
      var starts = back ? [o] : s !== undefined ? [s] : nodes(), out = [];
      starts.forEach(function (n) {
        var seen = {}, q = [n]; if (st0.rep === 0) out.push([n, n]);
        while (q.length) { var c = q.shift(); (back ? base(undefined, c) : base(c, undefined)).forEach(function (h) { var m = back ? h[0] : h[1]; if (seen[m]) return; seen[m] = 1; out.push([n, m]); q.push(m); }); }
      });
      if (back) out = out.map(function (x) { return [x[1], x[0]]; });
      return uniq(out).filter(function (x) { return (o === undefined || x[1] === o) && (s === undefined || x[0] === s); });
    }
    function nodes() { var s = {}; T.forEach(function (t) { s[t.s] = 1; if (typeof t.o === 'string' && t.o[0] === ':') s[t.o] = 1; }); return Object.keys(s); }
    var sols = [{}], plan = [], todo = pats.slice();
    /* most tightly bound pattern first */
    while (todo.length) {
      var known = sols[0] || {}, best = 0, bs = -1;
      todo.forEach(function (p, i) { var c = (val(p.s, known) !== undefined ? 2 : 0) + (val(p.o, known) !== undefined ? 2 : 0) + (p.p.length === 1 && p.p[0].rep === undefined ? 1 : 0); if (c > bs) { bs = c; best = i; } });
      var p = todo.splice(best, 1)[0], next = [];
      sols.forEach(function (b) {
        var s = val(p.s, b), o = val(p.o, b);
        if (p.p.length === 1 && p.p[0].v) {
          T.forEach(function (t) { st.tried++; var bp = b[p.p[0].v]; if ((s === undefined || s === t.s) && (o === undefined || o === t.o) && (bp === undefined || bp === t.p)) { var c = Object.assign({}, b); if (s === undefined) c[p.s.v] = t.s; if (o === undefined) c[p.o.v] = t.o; c[p.p[0].v] = t.p; next.push(c); } });
          return;
        }
        pairs(p.p, s, o).forEach(function (h) { var c = Object.assign({}, b); if (s === undefined) c[p.s.v] = h[0]; if (o === undefined) { if (c[p.o.v] !== undefined && c[p.o.v] !== h[1]) return; c[p.o.v] = h[1]; } next.push(c); });
      });
      sols = next; plan.push('After ' + txt(p) + ': ' + sols.length + (sols.length === 1 ? ' match' : ' matches'));
      if (!sols.length) break;
    }
    function txt(p) { function w(x) { return x !== null && typeof x === 'object' ? x.v : typeof x === 'string' && x[0] !== ':' && x !== 'a' && x.indexOf(':') < 0 ? '"' + x + '"' : x; } function sq(q) { return q.map(function (x) { return (x.v || (x.seq ? '(' + sq(x.seq) + ')' : x.p)) + (x.rep === 0 ? '*' : x.rep === 1 ? '+' : ''); }).join('/'); } return w(p.s) + ' ' + sq(p.p) + ' ' + w(p.o); }
    sols = sols.filter(function (b) { return filters.every(function (f) { var l = val(f.a, b), r = val(f.b, b); switch (f.op) { case '=': return l === r; case '!=': return l !== r; case '<': return l < r; case '>': return l > r; case '<=': return l <= r; default: return l >= r; } }); });
    var all = {}; pats.forEach(function (p) { [p.s, p.o].concat(p.p).forEach(function (x) { if (x && x.v) all[x.v] = 1; }); });
    if (star) vars = Object.keys(all);
    vars.forEach(function (v) { if (!all[v]) throw Err(v + ' never appears between the braces, so it can have no value.'); });
    if (order) sols.sort(function (x, y) { return (x[order.v] < y[order.v] ? -1 : x[order.v] > y[order.v] ? 1 : 0) * order.d; });
    var rows = sols.map(function (b) { var o = {}; vars.forEach(function (v) { o[v.slice(1)] = b[v]; }); return o; });
    if (distinct) { var sn = {}; rows = rows.filter(function (r) { var k = JSON.stringify(r); if (sn[k]) return false; return (sn[k] = true); }); }
    if (limit !== null) rows = rows.slice(0, limit);
    return { kind: 'table', cols: vars.map(function (v) { return v.slice(1); }), rows: rows, plan: plan, stats: st };
  }
  CR.engines.sparql = { run: run, turtle: turtle };
})();
