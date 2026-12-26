/* A GraphQL style server: a declared schema, a depth limit, and resolvers that count their database lookups. */
(function () {
  'use strict';
  var CR = window.CR, Err = CR.Err, T = CR.data.tables, by = CR.data.by;
  var MAX_DEPTH = 5;
  var schema = {
    Query: {
      ferries: { type: 'Ferry', list: true, args: ['homePort'] }, ferry: { type: 'Ferry', args: ['name'] },
      port: { type: 'Port', args: ['name'] }, ports: { type: 'Port', list: true, args: [] },
      voyages: { type: 'Voyage', list: true, args: ['latest'] }
    },
    Ferry: { name: {}, capacity: {}, built: {}, homePort: { type: 'Port' }, crew: { type: 'Posting', list: true } },
    Posting: { role: {}, person: { type: 'Person' } },
    Person: { name: {}, livesIn: { type: 'Port' } },
    Port: { name: {}, depth: {}, island: { type: 'Island' } },
    Island: { name: {}, district: {} },
    Voyage: { id: {}, sailed: {}, passengers: {}, ferry: { type: 'Ferry' }, from: { type: 'Port' }, to: { type: 'Port' }, cargo: { type: 'CargoLine', list: true, args: ['atLeast'] } },
    CargoLine: { goods: {}, crates: {}, shipper: {} }
  };
  /* Lookups counted per request. Batching can only merge lookups made at the same level of the query. */
  var C;
  function get(table, id) { C.lookups++; C.keys[table + ':' + id] = 1; C.batch[C.level + table] = 1; return by(T[table], id); }
  function many(table, col, id) { C.lookups++; C.keys[table + '.' + col + ':' + id] = 1; C.batch[C.level + table + '.' + col] = 1; return T[table].filter(function (r) { return r[col] === id; }); }
  function all(table) { C.lookups++; C.keys[table] = 1; C.batch[C.level + table + '*'] = 1; return T[table]; }
  var resolve = {
    Query: {
      ferries: function (o, a) { var l = all('ferries'); if (a.homePort === undefined) return l; return l.filter(function (f) { return get('ports', f.home_port).name === a.homePort; }); },
      ferry: function (o, a) { return all('ferries').filter(function (f) { return f.name === a.name; })[0] || null; },
      port: function (o, a) { return all('ports').filter(function (p) { return p.name === a.name; })[0] || null; },
      ports: function () { return all('ports'); },
      voyages: function (o, a) { var l = all('voyages').slice().reverse(); return a.latest === undefined ? l : l.slice(0, a.latest); }
    },
    Ferry: { homePort: function (f) { return get('ports', f.home_port); }, crew: function (f) { return many('postings', 'ferry_id', f.id); } },
    Posting: { person: function (p) { return get('crew', p.crew_id); } },
    Person: { livesIn: function (p) { return get('ports', p.lives_in); } },
    Port: { depth: function (p) { return p.depth_m; }, island: function (p) { return get('islands', p.island_id); } },
    Voyage: { ferry: function (v) { return get('ferries', get('runs', v.run_id).ferry_id); }, from: function (v) { return get('ports', get('runs', v.run_id).from_port); }, to: function (v) { return get('ports', get('runs', v.run_id).to_port); }, cargo: function (v, a) { return many('cargo', 'voyage_id', v.id).filter(function (c) { return a.atLeast === undefined || c.crates >= a.atLeast; }); } },
    CargoLine: { goods: function (c) { return get('goods', c.goods_id).name; }, shipper: function (c) { return get('shippers', c.shipper_id).name; } }
  };
  function parse(src) {
    var k = [], re = /[\s,]+|#[^\n]*|("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?)|([A-Za-z_]\w*)|([{}():])/y, m, i = 0;
    while (re.lastIndex < src.length) { var at = re.lastIndex; m = re.exec(src); if (!m) throw Err('I cannot read the character ' + src[at] + '. Text values use double quotes.'); if (m[1]) k.push({ t: 'lit', v: m[1].slice(1, -1) }); else if (m[2]) k.push({ t: 'lit', v: +m[2] }); else if (m[3]) k.push({ t: 'id', v: m[3] }); else if (m[4]) k.push({ t: 'op', v: m[4] }); }
    k.push({ t: 'end', v: 'the end' });
    function eat(v) { if (k[i].t === 'op' && k[i].v === v) { i++; return true; } return false; }
    function sel() {
      if (!eat('{')) throw Err('Expected { but found ' + k[i].v + '.');
      var l = [];
      while (!eat('}')) {
        if (k[i].t !== 'id') throw Err('Expected a field name or } but found ' + k[i].v + '.');
        var f = { name: k[i++].v, args: {}, sel: null }; f.as = f.name;
        if (eat(':')) f.name = k[i++].v;
        if (eat('(')) { while (!eat(')')) { var n = k[i++]; if (n.t !== 'id' || !eat(':')) throw Err('Arguments look like (name: "Fulmar").'); if (k[i].t !== 'lit') throw Err('The argument ' + n.v + ' needs a number or text in double quotes.'); f.args[n.v] = k[i++].v; } }
        if (k[i].t === 'op' && k[i].v === '{') f.sel = sel();
        l.push(f);
      }
      if (!l.length) throw Err('Ask for at least one field between the braces.');
      return l;
    }
    if (k[i].t === 'id' && k[i].v === 'query') { i++; if (k[i].t === 'id') i++; }
    if (k[i].t === 'id' && k[i].v === 'mutation') throw Err('This server only answers queries.');
    var s = sel(); if (k[i].t !== 'end') throw Err('Unexpected ' + k[i].v + ' after the query.');
    return s;
  }
  function check(sel, type, depth, trail) {
    if (depth > MAX_DEPTH) throw Err('Refused: ' + trail.join(' > ') + ' is ' + depth + ' levels deep and this server stops at ' + MAX_DEPTH + '. There is no "keep going until you find it" in GraphQL, so you cannot ask for that either.');
    sel.forEach(function (f) {
      var d = schema[type][f.name];
      if (!d) { var g = CR.near(f.name, Object.keys(schema[type])); throw Err(type + ' has no field ' + f.name + '. The schema offers ' + Object.keys(schema[type]).join(', ') + '.' + (g ? ' Did you mean ' + g + '?' : '')); }
      Object.keys(f.args).forEach(function (a) { if ((d.args || []).indexOf(a) < 0) throw Err(f.name + ' does not accept ' + a + '. ' + (d.args && d.args.length ? 'It accepts ' + d.args.join(', ') + '. ' : '') + 'You can only filter where the service owner built a filter.'); });
      if (d.type && !f.sel) throw Err(f.name + ' is a ' + d.type + '. Say which of its fields you want: ' + f.name + ' { ' + Object.keys(schema[d.type])[0] + ' }.');
      if (!d.type && f.sel) throw Err(f.name + ' is a plain value and has nothing inside it.');
      if (f.sel) check(f.sel, d.type, depth + 1, trail.concat(f.name));
    });
  }
  function exec(sel, type, obj, level) {
    if (obj === null || obj === undefined) return null;
    var o = {};
    sel.forEach(function (f) {
      var d = schema[type][f.name], r = resolve[type] && resolve[type][f.name]; C.level = level + ':'; var v = r ? r(obj, f.args) : obj[f.name];
      if (d.type) v = d.list ? v.map(function (x) { return exec(f.sel, d.type, x, level + 1); }) : exec(f.sel, d.type, v, level + 1);
      o[f.as] = v === undefined ? null : v;
    });
    return o;
  }
  function run(src) {
    var s = parse(src); check(s, 'Query', 1, ['query']);
    C = { lookups: 0, keys: {}, batch: {}, level: '' };
    var data = exec(s, 'Query', {}, 1), n = JSON.stringify(data).length;
    return { kind: 'json', json: { data: data }, stats: { lookups: C.lookups, distinct: Object.keys(C.keys).length, batched: Object.keys(C.batch).length, bytes: n }, plan: ['Client sent 1 request', 'Server made ' + C.lookups + (C.lookups === 1 ? ' lookup' : ' lookups') + ' resolving field by field', 'Batched by table at each level, the same answer needs ' + Object.keys(C.batch).length + (Object.keys(C.batch).length === 1 ? ' lookup' : ' lookups'), 'Response: ' + n + ' bytes'] };
  }
  CR.engines.graphql = { run: run, schema: schema, parse: parse };
})();
