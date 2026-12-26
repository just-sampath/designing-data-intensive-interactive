/* An aggregation pipeline over nested documents. Each stage hands its output to the next. */
(function () {
  'use strict';
  var CR = window.CR, Err = CR.Err;

  /* Relaxed JSON: bare keys, single quotes, comments, trailing commas. */
  function relaxed(src, start) {
    var i = start || 0;
    function ws() { for (;;) { if (/\s/.test(src[i] || '')) i++; else if (src.substr(i, 2) === '//') { while (i < src.length && src[i] !== '\n') i++; } else if (src.substr(i, 2) === '/*') { var e = src.indexOf('*/', i); i = e < 0 ? src.length : e + 2; } else return; } }
    function fail(what) { var line = src.slice(0, i).split('\n').length; throw Err('Line ' + line + ': expected ' + what + (src[i] ? ' but found ' + src[i] : ' but the text ended') + '.'); }
    function value() {
      ws(); var c = src[i];
      if (c === '{') {
        var o = {}; i++; ws();
        while (src[i] !== '}') {
          var k = src[i] === '"' || src[i] === "'" ? str() : bare(); ws();
          if (src[i] !== ':') fail('a colon after ' + k); i++;
          o[k] = value(); ws();
          if (src[i] === ',') { i++; ws(); } else if (src[i] !== '}') fail('a comma or }');
        }
        i++; return o;
      }
      if (c === '[') {
        var a = []; i++; ws();
        while (src[i] !== ']') { a.push(value()); ws(); if (src[i] === ',') { i++; ws(); } else if (src[i] !== ']') fail('a comma or ]'); }
        i++; return a;
      }
      if (c === '"' || c === "'") return str();
      var m = /^-?\d+(\.\d+)?/.exec(src.slice(i)); if (m) { i += m[0].length; return +m[0]; }
      m = /^(true|false|null)\b/.exec(src.slice(i)); if (m) { i += m[0].length; return JSON.parse(m[0]); }
      fail('a value (text needs quotes)');
    }
    function str() { var q = src[i++], s = ''; while (src[i] !== q) { if (i >= src.length) fail('a closing quote'); if (src[i] === '\\') i++; s += src[i++]; } i++; return s; }
    function bare() { var m = /^[$\w]+/.exec(src.slice(i)); if (!m) fail('a field name'); i += m[0].length; return m[0]; }
    var v = value(); ws();
    return { value: v, end: i };
  }

  /* Dotted paths fan out through arrays, as document databases do. */
  function path(doc, p) {
    var parts = p.split('.');
    function go(v, i) {
      if (i === parts.length) return v;
      if (Array.isArray(v)) { var out = []; v.forEach(function (x) { var r = go(x, i); if (r !== undefined) out = out.concat(r); }); return out; }
      if (v === null || typeof v !== 'object') return undefined;
      return go(v[parts[i]], i + 1);
    }
    return go(doc, 0);
  }
  function set(doc, p, v) { var a = p.split('.'), o = doc; for (var i = 0; i < a.length - 1; i++) { if (typeof o[a[i]] !== 'object' || o[a[i]] === null) o[a[i]] = {}; o = o[a[i]]; } if (v === undefined) return; o[a[a.length - 1]] = v; }
  /* keep one dotted path of a document, lists and all */
  function keep(src, parts, into) {
    if (Array.isArray(src)) { into = Array.isArray(into) ? into : src.map(function () { return {}; }); return src.map(function (x, i) { return x !== null && typeof x === 'object' ? keep(x, parts, into[i]) : undefined; }).filter(function (x) { return x !== undefined; }); }
    if (src === null || typeof src !== 'object' || src[parts[0]] === undefined) return into;
    into[parts[0]] = parts.length === 1 ? src[parts[0]] : keep(src[parts[0]], parts.slice(1), into[parts[0]] || {}); return into;
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  function test(v, cond) {
    var many = Array.isArray(v) ? v : null;
    function any(f) { return many ? many.some(f) || f(many) : f(v); }
    if (cond === null || typeof cond !== 'object' || Array.isArray(cond)) return any(function (x) { return cond === null ? x === null || x === undefined : same(x, cond); });
    var ops = Object.keys(cond);
    if (!ops.length || ops[0][0] !== '$') return any(function (x) { return same(x, cond); });
    return ops.every(function (o) {
      var c = cond[o];
      switch (o) {
        case '$eq': return any(function (x) { return same(x, c); });
        case '$ne': return !any(function (x) { return same(x, c); });
        case '$gt': return any(function (x) { return typeof x === typeof c && x > c; });
        case '$gte': return any(function (x) { return typeof x === typeof c && x >= c; });
        case '$lt': return any(function (x) { return typeof x === typeof c && x < c; });
        case '$lte': return any(function (x) { return typeof x === typeof c && x <= c; });
        case '$in': return any(function (x) { return c.some(function (y) { return same(x, y); }); });
        case '$exists': return (v !== undefined) === !!c;
        case '$regex': return any(function (x) { return typeof x === 'string' && new RegExp(c).test(x); });
      }
      throw Err('$match here knows $eq, $ne, $gt, $gte, $lt, $lte, $in, $exists and $regex, not ' + o + '.');
    });
  }
  function match(doc, q) {
    return Object.keys(q).every(function (k) {
      if (k === '$or') return q[k].some(function (s) { return match(doc, s); });
      if (k === '$and') return q[k].every(function (s) { return match(doc, s); });
      if (k[0] === '$') throw Err(k + ' cannot start a $match. Try a field name.');
      return test(path(doc, k), q[k]);
    });
  }
  function ex(doc, e) {
    if (typeof e === 'string' && e[0] === '$') return path(doc, e.slice(1));
    if (e === null || typeof e !== 'object') return e;
    if (Array.isArray(e)) return e.map(function (x) { return ex(doc, x); });
    var k = Object.keys(e);
    if (k.length === 1 && k[0][0] === '$') {
      var a = ex(doc, e[k[0]]), l = Array.isArray(a) ? a : [a];
      switch (k[0]) {
        case '$sum': case '$add': return l.reduce(function (s, x) { return s + (typeof x === 'number' ? x : 0); }, 0);
        case '$multiply': return l.reduce(function (s, x) { return s * x; }, 1);
        case '$subtract': return l[0] - l[1];
        case '$divide': return Math.round(l[0] / l[1] * 100) / 100;
        case '$concat': return l.join('');
        case '$size': if (!Array.isArray(a)) throw Err('$size needs a list, and ' + JSON.stringify(e.$size) + ' is not one in every document.'); return a.length;
        case '$year': return +String(a).slice(0, 4);
        case '$month': return +String(a).slice(5, 7);
        case '$dayOfMonth': return +String(a).slice(8, 10);
        case '$ifNull': return l[0] === undefined || l[0] === null ? l[1] : l[0];
      }
      throw Err('This small engine does not know the expression ' + k[0] + '.');
    }
    var o = {}; k.forEach(function (x) { var v = ex(doc, e[x]); if (v !== undefined) o[x] = v; }); return o;
  }

  var stages = {
    $match: function (docs, a) { return docs.filter(function (d) { return match(d, a); }); },
    $limit: function (docs, a) { return docs.slice(0, a); },
    $skip: function (docs, a) { return docs.slice(a); },
    $count: function (docs, a) { var o = {}; o[a] = docs.length; return docs.length ? [o] : []; },
    $addFields: function (docs, a) { return docs.map(function (d) { var c = clone(d); Object.keys(a).forEach(function (k) { set(c, k, ex(d, a[k])); }); return c; }); },
    $unwind: function (docs, a) {
      var p = typeof a === 'string' ? a : a.path; if (!p || p[0] !== '$') throw Err('$unwind takes a path starting with $, for example "$manifest".');
      var out = [];
      docs.forEach(function (d) { var v = path(d, p.slice(1)); if (v === undefined || v === null) return; (Array.isArray(v) ? v : [v]).forEach(function (x) { var c = clone(d); set(c, p.slice(1), x); out.push(c); }); });
      return out;
    },
    $sort: function (docs, a) { var ks = Object.keys(a); return docs.slice().sort(function (x, y) { for (var i = 0; i < ks.length; i++) { var p = path(x, ks[i]), q = path(y, ks[i]); if (p === q) continue; return (p === undefined || p < q ? -1 : 1) * a[ks[i]]; } return 0; }); },
    $project: function (docs, a) {
      var keys = Object.keys(a), ex0 = keys.some(function (k) { return a[k] === 0 && k !== '_id'; });
      return docs.map(function (d) {
        if (ex0) { var c = clone(d); keys.forEach(function (k) { if (!a[k]) { var p = k.split('.'), o = c; for (var i = 0; i < p.length - 1 && o; i++) o = o[p[i]]; if (o) delete o[p[p.length - 1]]; } }); return c; }
        var r = {}; if (a._id !== 0 && d._id !== undefined && !('_id' in a)) r._id = d._id;
        keys.forEach(function (k) { if (a[k] === 0) return; if (a[k] === 1 || a[k] === true) keep(d, k.split('.'), r); else set(r, k, ex(d, a[k])); });
        return r;
      });
    },
    $group: function (docs, a) {
      if (!('_id' in a)) throw Err('$group needs an _id: what to group by. Use null for one total.');
      var g = {}, ord = [];
      docs.forEach(function (d) { var id = ex(d, a._id); if (id === undefined) id = null; var k = JSON.stringify(id); if (!g[k]) { g[k] = { id: id, docs: [] }; ord.push(k); } g[k].docs.push(d); });
      return ord.map(function (k) {
        var r = { _id: g[k].id };
        Object.keys(a).forEach(function (f) {
          if (f === '_id') return;
          var op = Object.keys(a[f] || {})[0], e = a[f][op], v = g[k].docs.map(function (d) { return ex(d, e); }), n = v.filter(function (x) { return typeof x === 'number'; }), some = v.filter(function (x) { return x !== undefined && x !== null; });
          switch (op) {
            case '$sum': r[f] = n.reduce(function (s, x) { return s + x; }, 0); break;
            case '$avg': r[f] = n.length ? Math.round(n.reduce(function (s, x) { return s + x; }, 0) / n.length * 100) / 100 : null; break;
            case '$min': r[f] = some.length ? some.reduce(function (s, x) { return x < s ? x : s; }) : null; break;
            case '$max': r[f] = some.length ? some.reduce(function (s, x) { return x > s ? x : s; }) : null; break;
            case '$first': r[f] = v[0]; break;
            case '$push': r[f] = v.filter(function (x) { return x !== undefined; }); break;
            case '$addToSet': r[f] = v.filter(function (x, i) { return x !== undefined && v.findIndex(function (y) { return same(x, y); }) === i; }); break;
            default: throw Err('$group can use $sum, $avg, $min, $max, $first, $push or $addToSet, not ' + op + '.');
          }
        });
        return r;
      });
    },
    $lookup: function (docs, a, st, cols) {
      if (!cols[a.from]) throw Err('$lookup: there is no collection called ' + a.from + '. Collections: ' + Object.keys(cols).join(', ') + '.');
      if (!a.localField || !a.foreignField || !a.as) throw Err('$lookup needs from, localField, foreignField and as.');
      return docs.map(function (d) { st.lookups++; var v = path(d, a.localField), c = clone(d); set(c, a.as, cols[a.from].filter(function (x) { return test(path(x, a.foreignField), v === undefined ? null : v) || (Array.isArray(v) && v.indexOf(path(x, a.foreignField)) >= 0); })); return c; });
    }
  };

  function parse(src) {
    var m = /^\s*(?:\/\/[^\n]*\n\s*)*db\.(\w+)\.(aggregate|find)\s*\(/.exec(src);
    if (!m) throw Err('Start with db.voyages.aggregate([ ... ]) or db.voyages.find({ ... }).');
    if (/^\s*\)/.test(src.slice(m[0].length))) return { coll: m[1], stages: [] };
    var r = relaxed(src, m[0].length), rest = src.slice(r.end);
    if (!/^\s*\)\s*;?\s*$/.test(rest)) throw Err('Expected a closing ) at the end.');
    if (m[2] === 'find') return { coll: m[1], stages: [{ $match: r.value }] };
    if (!Array.isArray(r.value)) throw Err('aggregate takes a list of stages: [ {...}, {...} ].');
    return { coll: m[1], stages: r.value };
  }
  function run(src, opts) {
    var cols = (opts && opts.collections) || CR.data.collections, q = parse(src);
    if (!cols[q.coll]) throw Err('There is no collection called ' + q.coll + '. Collections: ' + Object.keys(cols).join(', ') + '.');
    var docs = cols[q.coll], st = { lookups: 0 }, trace = [{ name: q.coll, docs: docs }], plan = ['Start with ' + docs.length + ' ' + q.coll + ' documents'];
    q.stages.forEach(function (s, i) {
      var op = Object.keys(s)[0];
      if (!stages[op]) { var g = CR.near(op || '', Object.keys(stages)); throw Err('Stage ' + (i + 1) + ': no stage called ' + op + '.' + (g ? ' Did you mean ' + g + '?' : '')); }
      docs = stages[op](docs, s[op], st, cols);
      trace.push({ name: op, docs: docs }); plan.push(op + ': ' + docs.length + (docs.length === 1 ? ' document' : ' documents'));
    });
    return { kind: 'docs', docs: docs, trace: trace, plan: plan, stats: st };
  }
  CR.engines.pipeline = { run: run, relaxed: relaxed };
})();
