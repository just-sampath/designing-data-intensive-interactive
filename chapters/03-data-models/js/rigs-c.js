/* Working insets for sheets 8 to 12: graphs, patterns, triples, rules, GraphQL. */
(function () {
  'use strict';
  var CR = window.CR, ui = CR.ui, rigs = CR.rigs, T = CR.data.tables, by = CR.data.by;
  var $ = ui.$, $$ = ui.$$;

  /* A chart that turns on its side when the space is tall and narrow. */
  function sea(el, o) { var n = el.clientWidth < 560; el.style.height = Math.round(n ? el.clientWidth * 1.32 : Math.min(el.clientWidth * 0.68, 560)) + 'px'; return CR.chart.draw(el, Object.assign({ names: true, bare: true, turn: n, view: [30, 40, 940, 620] }, o || {})); }

  /* ---------- Sheet 8: draw the routes ---------- */
  rigs.routes = function (host) {
    ui.rig(host, { cls: 'wide', title: 'Draw the cargo runs', todo: 'Drag from one harbour to another with a pen, finger or mouse to add a one-way run. Tap a run to remove it. Shaded harbours can be reached from Skerrin.', notice: 'One line on the chart is one row in the edges table, one entry in a neighbour list, and one 1 in the grid.' }, function (b, host) {
      var s = { view: 'rows' }, E = T.runs.slice(0, 5).map(function (r) { return [r.from_port, r.to_port]; }), c, drag = null, i1 = ui.id(), i2 = ui.id();
      var opt = T.ports.map(function (p) { return '<option value="' + p.id + '">' + p.name + '</option>'; }).join('');
      b.innerHTML = '<div class="two lean"><div><div class="sea draw"></div><div class="picks"><div><label for="' + i1 + '">From</label><select id="' + i1 + '">' + opt + '</select></div><div><label for="' + i2 + '">to</label><select id="' + i2 + '">' + opt + '</select></div><button type="button" class="btn quiet" data-add>Add or remove run</button></div><p role="status" class="small" data-say></p></div><div>' + ui.seg('The same graph as', 'view', [['rows', 'Two tables'], ['list', 'Adjacency list'], ['grid', 'Adjacency matrix']], 'rows') + '<div data-v></div></div></div>';
      $(b, '#' + i1).value = 4; $(b, '#' + i2).value = 6;
      var box = $(b, '.sea'), say = $(b, '[data-say]');
      function reach() { var seen = {}, q = [2]; while (q.length) { var n = q.shift(); E.forEach(function (e) { if (e[0] === n && !seen[e[1]]) { seen[e[1]] = 1; q.push(e[1]); } }); } return seen; }
      function toggle(a, z) {
        if (a === z) { say.textContent = 'Pick two different harbours.'; return; }
        var i = E.findIndex(function (e) { return e[0] === a && e[1] === z; });
        if (i >= 0) { E.splice(i, 1); say.textContent = 'Removed ' + by(T.ports, a).name + ' to ' + by(T.ports, z).name + '.'; } else { E.push([a, z]); say.textContent = 'Added ' + by(T.ports, a).name + ' to ' + by(T.ports, z).name + '. No table design had to change.'; }
        paint(); view();
      }
      function paint() {
        c = sea(box); var h = '', r = reach();
        T.ports.forEach(function (p) { var q = c.port(p.id); h += '<circle class="' + (p.id === 2 ? 'c-start' : r[p.id] ? 'c-reach' : 'c-ring') + '" cx="' + q.x + '" cy="' + q.y + '" r="15"/>'; });
        E.forEach(function (e, i) { var a = CR.chart.arc(c.port(e[0]), c.port(e[1]), 15, 17); h += '<g data-e="' + i + '"><path class="c-hitline" d="' + a.d + '"/><path class="c-run" d="' + a.d + '"/><path class="c-head" d="' + a.head + '"/></g>'; });
        c.over.innerHTML = h + '<path class="c-draft" d=""/>';
      }
      function near(x, y, d) { var best = null, bd = d; T.ports.forEach(function (p) { var q = c.port(p.id), l = Math.hypot(q.x - x, q.y - y); if (l < bd) { bd = l; best = p.id; } }); return best; }
      function at(e) { var r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      box.addEventListener('pointerdown', function (e) { if (e.button) return; var p = at(e), n = near(p.x, p.y, 30); if (!n) return; e.preventDefault(); drag = { from: n, id: e.pointerId }; box.setPointerCapture(e.pointerId); });
      box.addEventListener('pointermove', function (e) {
        if (!drag) return; var p = at(e), a = c.port(drag.from), t = near(p.x, p.y, 34); if (t && t !== drag.from) p = c.port(t);
        $(box, '.c-draft').setAttribute('d', 'M' + a.x + ' ' + a.y + 'L' + p.x + ' ' + p.y);
      });
      box.addEventListener('pointerup', function (e) { if (!drag) return; var p = at(e), t = near(p.x, p.y, 34), f = drag.from; drag = null; $(box, '.c-draft').setAttribute('d', ''); if (t && t !== f) toggle(f, t); else say.textContent = t === f ? by(T.ports, f).name + ': now drag to another harbour.' : 'Let go on top of a harbour to finish the run.'; });
      box.addEventListener('pointercancel', function () { drag = null; $(box, '.c-draft').setAttribute('d', ''); });
      box.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('[data-e]'); if (!g) return; var x = E[+g.getAttribute('data-e')]; if (x) toggle(x[0], x[1]); });
      /* a finger must be able to start a line on a harbour without the page scrolling away */
      box.addEventListener('touchstart', function (e) { var t = e.touches[0], r = box.getBoundingClientRect(); if (near(t.clientX - r.left, t.clientY - r.top, 30)) e.preventDefault(); }, { passive: false });
      $(b, '[data-add]').addEventListener('click', function () { toggle(+$(b, '#' + i1).value, +$(b, '#' + i2).value); });
      function view() {
        var v = $(b, '[data-v]');
        if (s.view === 'rows') v.innerHTML = '<div class="pairt">' + ui.table(T.ports.map(function (p) { return { vertex_id: p.id, name: p.name }; }), null, { caption: 'vertices' }) + ui.table(E.map(function (e, i) { return { edge_id: i + 1, tail: e[0], head: e[1], label: 'RUN' }; }), ['edge_id', 'tail', 'head', 'label'], { caption: 'edges' }) + '</div><p>An index on <code>tail</code> answers “where can I go from here?” An index on <code>head</code> answers “who sails to here?” With both you can walk the graph in either direction.</p>';
        if (s.view === 'list') v.innerHTML = '<ul class="adj">' + T.ports.map(function (p) { var n = E.filter(function (e) { return e[0] === p.id; }).map(function (e) { return by(T.ports, e[1]).name; }); return '<li><b>' + p.name + '</b> ' + (n.length ? n.join(', ') : '<i class="nil">no runs out</i>') + '</li>'; }).join('') + '</ul><p>Each vertex keeps the IDs of its neighbours. Good for walking: to take a step you read one short list.</p>';
        if (s.view === 'grid') v.innerHTML = '<div class="tbl" tabindex="0" role="region" aria-label="Adjacency matrix"><table class="mx"><thead><tr><th scope="col">from \\ to</th>' + T.ports.map(function (p) { return '<th scope="col"><abbr title="' + p.name + '">' + p.id + '</abbr></th>'; }).join('') + '</tr></thead><tbody>' + T.ports.map(function (p) { return '<tr><th scope="row">' + p.id + ' ' + p.name + '</th>' + T.ports.map(function (q) { var on = E.some(function (e) { return e[0] === p.id && e[1] === q.id; }); return '<td class="' + (on ? 'one' : '') + '">' + (on ? 1 : 0) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div><p>One row and one column per vertex, mostly zeros. Slow to walk, but it is plain numbers, which is what machine learning tools want.</p>';
      }
      ui.bind(b, s, view); ui.sized(box, paint); paint(); view();
    });
  };

  /* ---------- Sheet 8: an edge has two ends ---------- */
  rigs.threeway = function (host) {
    ui.rig(host, { cls: 'beside', title: 'Three things, one fact', todo: 'Record this: Wen steered Fulmar into Dunnage. First with edges only, then with an extra vertex.', notice: 'Three edges can all be true and still not say that it was one event.' }, function (b) {
      var s = { as: 'edge' };
      b.innerHTML = ui.seg('Record it with', 'as', [['edge', 'Edges alone'], ['node', 'A vertex for the event'], ['row', 'A table row']], 'edge') + '<div class="tri"></div><div data-t aria-live="polite"></div>';
      function dot(x, y, t, cls) { return '<g class="' + (cls || '') + '"><circle cx="' + x + '" cy="' + y + '" r="' + (cls ? 11 : 8) + '"/><text x="' + x + '" y="' + (y < 60 ? y - 16 : y + 28) + '" text-anchor="middle">' + t + '</text></g>'; }
      function ln(a, c, t) { return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + c[0] + '" y2="' + c[1] + '"/>' + (t ? '<text class="el" x="' + (a[0] + c[0]) / 2 + '" y="' + ((a[1] + c[1]) / 2 - 7) + '" text-anchor="middle">' + t + '</text>' : ''); }
      function draw() {
        var el = $(b, '.tri'), w = Math.min(el.clientWidth, 640), h = 190, A = [w * 0.18, 44], B = [w * 0.82, 44], C = [w * 0.5, 150], M = [w * 0.5, 80];
        if (s.as === 'row') { el.innerHTML = ui.table([{ crew_id: 3, ferry_id: 2, port_id: 3, at: '3 March' }, { crew_id: 1, ferry_id: 2, port_id: 5, at: '3 March' }], null, { caption: 'steered' }); return; }
        el.innerHTML = '<svg width="' + w + '" height="' + h + '" aria-hidden="true">' + (s.as === 'edge' ? ln(A, B, 'STEERED') + ln(B, C) + ln(A, C) : ln(M, A) + ln(M, B) + ln(M, C)) + dot(A[0], A[1], 'Wen') + dot(B[0], B[1], 'Fulmar') + dot(C[0], C[1], 'Dunnage') + (s.as === 'node' ? dot(M[0], M[1], 'Arrival 77', 'm') : '') + '</svg>';
      }
      function render() {
        draw();
        $(b, '[data-t]').innerHTML = s.as === 'edge' ? ui.verdict(false, 'Three separate edges say Wen steered Fulmar, Fulmar called at Dunnage, Wen was at Dunnage. They do not say it was all one arrival. An edge joins exactly two vertices.') : s.as === 'node' ? ui.verdict(true, 'Give the event its own vertex and hang three edges on it. This is the usual fix. Hypergraphs, whose edges can join more than two vertices, are another.') : ui.verdict(true, 'A relational row handles this without fuss: as many foreign keys as you like, side by side.');
      }
      ui.bind(b, s, render); ui.sized($(b, '.tri'), draw); render();
    });
  };

  /* ---------- Benches ---------- */
  var Q = CR.queries = {
    sqlBlight: "WITH RECURSIVE reached(port) AS (\n  -- first hop out of Skerrin\n  SELECT r.to_port\n  FROM runs r\n  JOIN ports p ON p.id = r.from_port\n  WHERE p.name = 'Skerrin'\n  UNION\n  -- one more hop, again and again\n  SELECT r.to_port\n  FROM runs r\n  JOIN reached x ON r.from_port = x.port\n)\nSELECT c.name AS crew, p.name AS harbour\nFROM crew c\nJOIN reached x ON c.lives_in = x.port\nJOIN ports p ON p.id = x.port;",
    cyBlight: "MATCH (:Port {name: 'Skerrin'})\n      -[:RUN*1..]-> (p:Port)\n      <-[:LIVES_IN]- (c:Crew)\nRETURN DISTINCT c.name AS crew, p.name AS harbour",
    spBlight: 'PREFIX : <urn:tarrow:>\nSELECT DISTINCT ?crew ?harbour WHERE {\n  ?start :name "Skerrin" .\n  ?start :run+ ?port .\n  ?port  :name ?harbour .\n  ?c :livesIn ?port ;\n     :name    ?crew .\n}',
    dlBlight: '% a harbour is reached by one run...\nreached(A, B) :- run(A, B).\n% ...or by a run followed by more runs\nreached(A, C) :- run(A, B), reached(B, C).\n\nat_risk(Name, Harbour) :-\n  port(S, "Skerrin"), reached(S, P),\n  port(P, Harbour),\n  lives_in(C, P), crew(C, Name).'
  };
  function benchRig(name, cfg) { rigs[name] = function (host) { ui.rig(host, { cls: 'wide benchrig', title: cfg.title, todo: cfg.todo, notice: cfg.notice }, function (b) { CR.bench(b, cfg); }); }; }

  benchRig('sql', {
    title: 'Ask the tables', todo: 'Run the first query, then do the three small edits underneath.', notice: 'You never say how to match the rows. Open "How the engine ran it" to see what it chose.',
    engine: 'sql',
    presets: [
      { name: 'Ferries and home harbours', src: 'SELECT f.name AS ferry, p.name AS home\nFROM ferries f\nJOIN ports p ON p.id = f.home_port\nORDER BY f.name;' },
      { name: 'Crates landed', src: 'SELECT p.name AS harbour, sum(c.crates) AS crates\nFROM cargo c\nJOIN voyages v ON v.id = c.voyage_id\nJOIN runs r ON r.id = v.run_id\nJOIN ports p ON p.id = r.to_port\nGROUP BY p.name\nORDER BY crates DESC;' },
      { name: 'Look at a table', src: 'SELECT * FROM ports;' }
    ],
    tasks: [
      { say: 'Add the year each ferry was built.', test: function (r) { return r && r.cols.indexOf('built') >= 0 && r.cols.length >= 3; }, fix: 'SELECT f.name AS ferry, p.name AS home, f.built\nFROM ferries f\nJOIN ports p ON p.id = f.home_port\nORDER BY f.name;', praise: 'a new column, no new code to walk the data.' },
      { say: 'Show only ferries built after 2000.', test: function (r, q) { return r && r.rows.length === 2 && /built/i.test(q) && /where/i.test(q); }, fix: 'SELECT f.name AS ferry, p.name AS home, f.built\nFROM ferries f\nJOIN ports p ON p.id = f.home_port\nWHERE f.built > 2000\nORDER BY f.name;', praise: 'you described the rows you want.' },
      { say: 'Break it: misspell a column and read the error.', test: function (r, q, e) { return !!e; }, fix: 'SELECT f.nmae AS ferry\nFROM ferries f;', praise: 'the schema caught it before any data was read.' }
    ]
  });
  benchRig('pipe', {
    title: 'Ask the documents', todo: 'Tap the stage buttons above the result to see what each stage hands to the next. Then do the edits.', notice: 'A pipeline reads top to bottom in the order the data moves. SQL says the same things in a fixed sentence order.',
    engine: 'pipeline',
    presets: [
      { name: 'Crates by goods, on Fulmar', src: 'db.voyages.aggregate([\n  { $match: { ferry: "Fulmar" } },\n  { $unwind: "$manifest" },\n  { $group: {\n      _id: "$manifest.goods",\n      crates: { $sum: "$manifest.crates" }\n  } },\n  { $sort: { crates: -1 } }\n])' },
      { name: 'Join with $lookup', src: 'db.ferries.aggregate([\n  { $lookup: {\n      from: "ports",\n      localField: "home_port",\n      foreignField: "_id",\n      as: "home"\n  } },\n  { $project: { name: 1, "home.name": 1 } }\n])' },
      { name: 'Search inside a list', src: 'db.voyages.find({\n  "manifest.goods": "rope"\n})' },
      { name: 'Fields only some have', src: 'db.voyages.find({\n  remarks: { $exists: true }\n})' }
    ],
    tasks: [
      { say: 'Do the same for Sandpiper.', test: function (r, q) { return r && /Sandpiper/.test(q) && r.docs.length === 4; }, fix: 'db.voyages.aggregate([\n  { $match: { ferry: "Sandpiper" } },\n  { $unwind: "$manifest" },\n  { $group: {\n      _id: "$manifest.goods",\n      crates: { $sum: "$manifest.crates" }\n  } },\n  { $sort: { crates: -1 } }\n])' },
      { say: 'Drop the $match stage, so all ferries count.', test: function (r, q) { return r && !/\$match/.test(q) && /\$group/.test(q) && r.docs.length === 6; }, fix: 'db.voyages.aggregate([\n  { $unwind: "$manifest" },\n  { $group: {\n      _id: "$manifest.goods",\n      crates: { $sum: "$manifest.crates" }\n  } },\n  { $sort: { crates: -1 } }\n])', praise: 'WHERE is optional in SQL too.' },
      { say: 'Group by shipper instead of goods.', test: function (r, q) { return r && /_id\s*:\s*["']\$manifest\.shipper/.test(q) && r.docs.length > 1; }, fix: 'db.voyages.aggregate([\n  { $unwind: "$manifest" },\n  { $group: {\n      _id: "$manifest.shipper",\n      crates: { $sum: "$manifest.crates" }\n  } },\n  { $sort: { crates: -1 } }\n])' }
    ]
  });
  benchRig('cypher', {
    title: 'Trace the blight', todo: 'Run it, then change where the bad potatoes came ashore.', notice: 'The star in <code>RUN*1..</code> means one hop or more. You never said how many.',
    engine: 'cypher',
    presets: [
      { name: 'Who is at risk?', src: Q.cyBlight },
      { name: 'How far is each harbour?', src: "MATCH (:Port {name: 'Skerrin'}) -[r:RUN*1..3]-> (p:Port)\nRETURN p.name AS harbour, count(*) AS paths" },
      { name: 'Crew on more than one ferry', src: "MATCH (a:Ferry) <-[:WORKS_ON]- (c:Crew) -[:WORKS_ON]-> (b:Ferry)\nWHERE a.name < b.name\nRETURN c.name, a.name, b.name" },
      { name: 'Two kinds of edge', src: "MATCH (f:Ferry) -[:BASED_AT]-> (p:Port) -[:ON]-> (i:Island)\nRETURN f.name, p.name, i.name" }
    ],
    tasks: [
      { say: 'The crate came ashore at Pell Haven instead. Who is at risk?', test: function (r, q) { return r && /Pell Haven/.test(q) && r.rows.length === 6; }, fix: Q.cyBlight.replace('Skerrin', 'Pell Haven'), praise: 'six people this time, and one word changed.' },
      { say: 'Only count harbours exactly one run away.', test: function (r, q) { return r && r.rows.length && !/\*/.test(q) && /RUN/.test(q) || r && /RUN\*1(\.\.1)?\]/.test(q); }, fix: "MATCH (:Port {name: 'Skerrin'})\n      -[:RUN]-> (p:Port)\n      <-[:LIVES_IN]- (c:Crew)\nRETURN DISTINCT c.name AS crew, p.name AS harbour" },
      { say: 'Include Skerrin itself. Hint: zero hops counts.', test: function (r, q) { return r && /\*0/.test(q) && r.rows.length >= 5; }, fix: Q.cyBlight.replace('*1..', '*0..'), praise: 'zero hops means you have not left yet.' }
    ]
  });
  benchRig('sparql', {
    title: 'The same trace, in SPARQL', todo: 'Run it. Then ask for everything known about one harbour, without knowing what is stored.', notice: 'A harbour\'s name and its cargo runs are matched with the same syntax. Triples do not separate properties from edges.',
    engine: 'sparql',
    presets: [
      { name: 'Who is at risk?', src: Q.spBlight },
      { name: 'Everything about Dunnage', src: 'PREFIX : <urn:tarrow:>\nSELECT ?predicate ?object WHERE {\n  :dunnage ?predicate ?object .\n}' },
      { name: 'Crew by district', src: 'PREFIX : <urn:tarrow:>\nSELECT ?name ?district WHERE {\n  ?c :livesIn / :on / :partOf ?d ;\n     :name ?name .\n  ?d :name ?district .\n}\nORDER BY ?district' }
    ],
    tasks: [
      { say: 'Show everything known about Fulmar (its name is <code>:fulmar</code>).', test: function (r, q) { return r && /:fulmar\s/.test(q) && r.rows.length === 5; }, fix: 'PREFIX : <urn:tarrow:>\nSELECT ?predicate ?object WHERE {\n  :fulmar ?predicate ?object .\n}', praise: 'you did not need to know the schema.' },
      { say: 'Harbours deeper than 7 metres. Add a FILTER on <code>:depth</code>.', test: function (r, q) { return r && /filter/i.test(q) && r.rows.length === 3; }, fix: 'PREFIX : <urn:tarrow:>\nSELECT ?harbour ?d WHERE {\n  ?p :name ?harbour ;\n     :depth ?d .\n  FILTER(?d > 7)\n}' }
    ]
  });

  /* ---------- Sheet 9: recursion in SQL, round by round ---------- */
  rigs.recursive = function (host) {
    ui.rig(host, { cls: 'wide benchrig', title: 'The same trace, in SQL', todo: 'Step through the rounds on the chart. Then change UNION to UNION ALL and run it.', notice: 'Every hop is one more join with the runs table, and nobody knows in advance how many. That is why it needs recursion.' }, function (b) {
      b.innerHTML = '<div data-q></div><div class="rounds"><div class="chips" role="group" aria-label="Rounds of the recursion"></div><div class="sea"></div><p role="status" class="small" data-say></p></div>';
      var rounds = null, cur = 0, box = $(b, '.sea');
      function paint() {
        var c = sea(box), h = ''; if (!rounds) { c.over.innerHTML = ''; return; }
        var got = {}; rounds.slice(0, cur + 1).forEach(function (r, i) { r.forEach(function (x) { var v = Object.keys(x)[0]; if (got[x[v]] === undefined) got[x[v]] = i; }); });
        T.runs.forEach(function (r) { var on = got[r.to_port] !== undefined && (r.from_port === 2 || got[r.from_port] !== undefined && got[r.from_port] < cur + (cur ? 0 : 1)); if (cur === 0) on = r.from_port === 2; var a = CR.chart.arc(c.port(r.from_port), c.port(r.to_port), 12, 14); h += '<g class="' + (on ? '' : 'dim') + '"><path class="c-run" d="' + a.d + '"/><path class="c-head" d="' + a.head + '"/></g>'; });
        T.ports.forEach(function (p) { if (got[p.id] === undefined) return; var q = c.port(p.id); h += '<circle class="' + (got[p.id] === cur ? 'c-hit' : 'c-reach') + '" cx="' + q.x + '" cy="' + q.y + '" r="13"/>'; });
        c.over.innerHTML = h;
      }
      function pick(i) { cur = i; $$(b, '.rounds .chip').forEach(function (x, j) { x.setAttribute('aria-pressed', String(i === j)); }); var n = rounds[i].map(function (x) { return (by(T.ports, x[Object.keys(x)[0]]) || {}).name; }).filter(Boolean); $(b, '[data-say]').textContent = 'Round ' + (i + 1) + ' adds ' + (n.join(' and ') || 'rows that are not harbours') + '.' + (i === rounds.length - 1 ? ' The next round finds only harbours it already has, so it stops.' : ''); paint(); }
      CR.bench($(b, '[data-q]'), {
        engine: 'sql', map: false, presets: [{ name: 'Who is at risk?', src: Q.sqlBlight }],
        tasks: [{ say: 'Change UNION to UNION ALL. What happens on the loop between Lantern Quay, Dunnage and Morrow Bay?', test: function (r, q, e) { return !!e && /never end/.test(e.message); }, fix: Q.sqlBlight.replace('UNION\n', 'UNION ALL\n'), praise: 'cycles are your problem in SQL.' }],
        onResult: function (r) { rounds = r.stats.rounds; var ch = $(b, '.rounds .chips'); ch.innerHTML = rounds ? rounds.map(function (x, i) { return '<button type="button" class="chip" data-r="' + i + '">Round ' + (i + 1) + '</button>'; }).join('') : ''; if (rounds) pick(0); else { $(b, '[data-say]').textContent = 'No recursion in that query, so there are no rounds to show.'; paint(); } },
        onError: function (e) { rounds = null; $(b, '.rounds .chips').innerHTML = ''; $(b, '[data-say]').textContent = /never end/.test(e.message) ? 'It went round and round the same three harbours.' : 'Fix the query to see its rounds.'; paint(); }
      });
      $(b, '.b-right').appendChild($(b, '.rounds'));
      ui.on(b, 'click', '[data-r]', function (x) { pick(+x.getAttribute('data-r')); });
      ui.sized(box, paint);
    });
  };

  /* ---------- Sheet 9: which end to start from ---------- */
  rigs.start = function (host) {
    ui.rig(host, { cls: 'wide', title: 'Start at the people, or at the harbour?', todo: 'Grow the number of crew, then the number of harbours reached. Watch which plan does less work.', notice: 'Both plans return the same people. You wrote one query and the engine is free to choose.' }, function (b) {
      var s = { crew: 2, ports: 1 }, C = [100, 1000, 10000, 100000], P = [40, 200, 1000];
      b.innerHTML = '<div class="ctl">' + ui.range('crew', 'Crew in the whole fleet', 0, 3, 2) + ui.range('ports', 'Harbours in the network', 0, 2, 1) + '</div><div data-o aria-live="polite"></div>';
      function render() {
        var n = C[s.crew], m = P[s.ports], x = 11, rnd = function () { x = (Math.imul(x, 48271) >>> 0) % 2147483647; return x / 2147483647; };
        ui.out(b, 'crew', ui.num(n)); ui.out(b, 'ports', ui.num(m));
        var out = [], inn = [], live = [], i; for (i = 0; i < m; i++) { out.push([]); inn.push([]); live.push(0); }
        /* mostly short runs within groups of 25 harbours, so a trace stays local */
        for (i = 0; i < m; i++) for (var k = 0; k < 2; k++) { var g = Math.floor(i / 25) * 25, j = g + Math.floor(rnd() * Math.min(25, m - g)); if (j !== i) { out[i].push(j); inn[j].push(i); } }
        var home = []; for (i = 0; i < n; i++) { var h = Math.floor(rnd() * m); home.push(h); live[h]++; }
        /* plan A: from the source, walk forwards, then look back along LIVES_IN */
        var ea = 0, seen = {}, q = [0], foundA = 0; while (q.length) { var v = q.pop(); out[v].forEach(function (w) { ea++; if (!seen[w]) { seen[w] = 1; q.push(w); } }); }
        Object.keys(seen).forEach(function (w) { ea += live[w]; foundA += live[w]; });
        /* plan B: for every person, walk backwards from home until the source turns up or the trail ends */
        var eb = 0, foundB = 0, memo = {}; home.forEach(function (h0) { eb++; if (memo[h0] === undefined) { var sn = {}, st = [h0], hit = false, cost = 0; while (st.length && !hit) { var u = st.pop(); for (var z = 0; z < inn[u].length; z++) { cost++; var w = inn[u][z]; if (w === 0) { hit = true; break; } if (!sn[w]) { sn[w] = 1; st.push(w); } } } memo[h0] = [hit, cost]; } eb += memo[h0][1]; if (memo[h0][0]) foundB++; });
        $(b, '[data-o]').innerHTML = ui.bars([{ label: 'Start at the source harbour, follow runs forward, then see who lives there', value: ea, text: ui.num(ea) + ' edges', cls: 'on' }, { label: 'Start at every person, follow runs backward from home', value: eb, text: ui.num(eb) + ' edges' }]) + ui.verdict(foundA === foundB, 'Both find ' + ui.num(foundA) + ' people. The first plan looks along ' + (eb / ea < 10 ? (eb / ea).toFixed(1) : ui.num(eb / ea)) + ' times fewer edges, but it needs an index on the harbour name and edges you can follow in both directions.');
      }
      ui.bind(b, s, render); render();
    });
  };

  /* ---------- Sheet 10: build a triple ---------- */
  rigs.threes = function (host) {
    ui.rig(host, { title: 'Say one thing at a time', todo: 'Build a few statements. Mix some that end in a value with some that end in another thing.', notice: 'Each statement is complete by itself. The drawing grows from nothing but short sentences.' }, function (b) {
      var S = [[':fulmar', 'Fulmar'], [':dunnage', 'Dunnage'], [':ines_marrow', 'Ines Marrow'], [':ovenny', 'Ovenny']], PR = [[':built', 'was built in'], [':basedAt', 'is based at'], [':livesIn', 'lives in'], [':on', 'is on'], [':depth', 'has depth']], O = [['2011', '2011', 1], [':dunnage', 'Dunnage'], [':ovenny', 'Ovenny'], ['7.2', '7.2', 1]];
      var fits = { ':built': [[':fulmar'], ['2011']], ':basedAt': [[':fulmar'], [':dunnage']], ':livesIn': [[':ines_marrow'], [':dunnage', ':ovenny']], ':on': [[':dunnage'], [':ovenny']], ':depth': [[':dunnage'], ['7.2']] }, list = [];
      var ids = [ui.id(), ui.id(), ui.id()], names = ['Subject', 'Predicate', 'Object'];
      b.innerHTML = '<div class="picks">' + [S, PR, O].map(function (l, i) { return '<div><label for="' + ids[i] + '">' + names[i] + '</label><select id="' + ids[i] + '">' + l.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select></div>'; }).join('') + '<button type="button" class="btn" data-add>Add statement</button></div><div data-f role="status"></div><div data-l></div>';
      function render() {
        if (!list.length) { $(b, '[data-l]').innerHTML = ''; return; }
        var subj = {}; list.forEach(function (t) { (subj[t[0]] = subj[t[0]] || []).push(t); });
        var ttl = '@prefix : <urn:tarrow:> .\n\n' + Object.keys(subj).map(function (k) { return k + ' ' + subj[k].map(function (t) { return t[1] + ' ' + t[2]; }).join(' ;\n' + Array(k.length + 2).join(' ')) + ' .'; }).join('\n');
        CR.engines.sparql.turtle(ttl);
        $(b, '[data-l]').innerHTML = '<h4>Your statements in Turtle, a text format for triples</h4>' + ui.code(ttl) + (Object.keys(subj).some(function (k) { return subj[k].length > 1; }) ? '<p>The semicolon means “and also, about the same subject”.</p>' : '');
      }
      $(b, '[data-add]').addEventListener('click', function () {
        var t = ids.map(function (i) { return $(b, '#' + i).value; }), f = $(b, '[data-f]'), lit = t[2][0] !== ':', odd = fits[t[1]][0].indexOf(t[0]) < 0 || fits[t[1]][1].indexOf(t[2]) < 0;
        var dup = list.some(function (x) { return x.join() === t.join(); }); if (!dup) list.push(t);
        f.innerHTML = dup ? ui.verdict(true, 'Already said. A set of triples holds each statement once.') : ui.verdict(!odd, (lit ? 'The object is a plain value, so this is a <b>property</b> of ' + S.filter(function (x) { return x[0] === t[0]; })[0][1] + '.' : 'The object is another thing, so this is an <b>edge</b>, and ' + t[1] + ' is its label.') + (odd ? ' It also makes no sense, and the store took it anyway: nothing here restricts what may be connected to what.' : ''));
        render();
      });
    });
  };

  /* ---------- Sheet 10: merging two vocabularies ---------- */
  rigs.merge = function (host) {
    var HARB = [['fulmar', 'berth', 'North quay'], ['sandpiper', 'berth', 'Fish steps'], ['kittiwake', 'berth', 'East mole']], CO = [['fulmar', 'berth', 24], ['kittiwake', 'berth', 8], ['fulmar', 'cabins', 6]];
    ui.rig(host, { cls: 'wide', title: 'Two offices, one word', todo: 'Merge the two lists and ask where Fulmar berths. Then give each office its own namespace.', notice: 'The address in a namespace does not need to open in a browser. It only has to be different from everyone else\'s.' }, function (b) {
      var s = { ns: 'bare' };
      b.innerHTML = ui.seg('Predicates are written as', 'ns', [['bare', 'Bare words'], ['uri', 'Full URIs']], 'bare') + '<div class="two"><div data-t></div><div data-q aria-live="polite"></div></div>';
      function ttl(l, pre) { return l.map(function (t) { return ':' + t[0] + ' ' + pre + ':' + t[1] + ' ' + (typeof t[2] === 'number' ? t[2] : '"' + t[2] + '"') + ' .'; }).join('\n'); }
      function render() {
        var bare = s.ns === 'bare', a = ttl(HARB, bare ? '' : 'office'), c = ttl(CO, bare ? '' : 'fleet');
        var head = bare ? '' : '@prefix office: <http://harbour.example/terms#> .\n@prefix fleet: <http://ferries.example/terms#> .\n\n';
        var q = (bare ? '' : 'PREFIX office: <http://harbour.example/terms#>\n') + 'SELECT ?where WHERE {\n  :fulmar ' + (bare ? '' : 'office') + ':berth ?where .\n}';
        var r = CR.engines.sparql.run(q, { triples: CR.engines.sparql.turtle(head + a + '\n' + c) });
        $(b, '[data-t]').innerHTML = '<h4>Harbour office, where ferries tie up</h4>' + ui.code((bare ? '' : '@prefix office: <http://harbour.example/terms#> .\n') + a) + '<h4>Ferry company, how many can sleep aboard</h4>' + ui.code((bare ? '' : '@prefix fleet: <http://ferries.example/terms#> .\n') + c);
        $(b, '[data-q]').innerHTML = '<h4>Merged, then asked</h4>' + ui.code(q) + ui.table(r.rows, r.cols) + (bare ? ui.verdict(false, 'Fulmar berths at "North quay" and also at 24. One office means a mooring, the other means beds, and the merged data cannot tell them apart.') : ui.verdict(true, 'One answer. The short word stood for <code>&lt;http://harbour.example/terms#berth&gt;</code> all along, so nothing collided.'));
      }
      ui.bind(b, s, render); render();
    });
  };

  /* ---------- Sheet 11: rules in rounds ---------- */
  rigs.rules = function (host) {
    ui.rig(host, { cls: 'wide benchrig', title: 'Let the rules run', todo: 'Step through the rounds. Tap a new fact to see which facts produced it. Then edit the rules.', notice: 'The loop between three harbours is harmless here. A fact can only be new once.' }, function (b) {
      b.innerHTML = '<div data-q></div><div class="rounds"><h4>What each round worked out</h4><div class="chips" role="group" aria-label="Rounds"></div><div class="facts"></div><div data-why role="status"></div></div>';
      var res = null, cur = 0;
      function fact(n, r) { return n + '(' + r.map(function (v) { return JSON.stringify(v); }).join(', ') + ')'; }
      function human(n, r) { var P = function (i) { var p = by(T.ports, i); return p ? p.name : i; }; if ((n === 'reached' || n === 'run') && r.length === 2) return P(r[0]) + ' to ' + P(r[1]); return ''; }
      function pick(i) { cur = i; $$(b, '.rounds .chip').forEach(function (x, j) { x.setAttribute('aria-pressed', String(i === j)); }); $(b, '.facts').innerHTML = res.rounds[i].slice(0, 40).map(function (f, j) { var h = human(f.name, f.row); return '<button type="button" class="fact" data-f="' + j + '"><code>' + ui.esc(fact(f.name, f.row)) + '</code>' + (h ? '<small>' + h + '</small>' : '') + '</button>'; }).join(''); $(b, '[data-why]').innerHTML = ''; }
      CR.bench($(b, '[data-q]'), {
        engine: 'datalog',
        presets: [
          { name: 'Who is at risk?', src: Q.dlBlight },
          { name: 'Round trips', src: 'reached(A, B) :- run(A, B).\nreached(A, C) :- run(A, B), reached(B, C).\n\n% harbours from which you can get back\nround_trip(Name) :- reached(P, P), port(P, Name).' },
          { name: 'Shipmates', src: '% two different people on the same ferry\nshipmates(A, B, Ferry) :-\n  works_on(X, F), works_on(Y, F), X != Y,\n  crew(X, A), crew(Y, B), ferry(F, Ferry).' }
        ],
        tasks: [
          { say: 'Ask the opposite: which harbours can send goods to Morrow Bay? Add a rule <code>sends(Name)</code>.', test: function (r) { return r && r.cols.length === 1 && r.rows.length === 7 && r.rules[r.rules.length - 1].body.some(function (g) { return g.name === 'reached'; }); }, fix: 'reached(A, B) :- run(A, B).\nreached(A, C) :- run(A, B), reached(B, C).\n\nsends(Name) :-\n  port(M, "Morrow Bay"), reached(X, M), port(X, Name).', praise: 'you reused a rule the way you reuse a function.' },
          { say: 'Swap the two parts of the second rule: <code>reached(A, B), run(B, C)</code>. Does the answer change?', test: function (r, q) { return r && /reached\(\s*A\s*,\s*B\s*\)\s*,\s*run\(\s*B\s*,\s*C\s*\)/.test(q); }, fix: Q.dlBlight.replace('run(A, B), reached(B, C)', 'reached(A, B), run(B, C)'), praise: 'same facts, whatever the order.' }
        ],
        onResult: function (r) { res = r; $(b, '.rounds .chips').innerHTML = r.rounds.map(function (x, i) { return '<button type="button" class="chip" data-r="' + i + '">Round ' + (i + 1) + ', <b>' + x.length + ' new</b></button>'; }).join(''); if (r.rounds.length) pick(0); else $(b, '.facts').innerHTML = '<p>No rule found a match.</p>'; },
        onError: function () { $(b, '.rounds .chips').innerHTML = ''; $(b, '.facts').innerHTML = ''; $(b, '[data-why]').innerHTML = ''; }
      });
      ui.on(b, 'click', '[data-r]', function (x) { pick(+x.getAttribute('data-r')); });
      ui.on(b, 'click', '[data-f]', function (x) {
        var f = res.rounds[cur][+x.getAttribute('data-f')], r = res.rules[f.rule - 1]; $$(b, '.fact').forEach(function (y) { y.classList.toggle('on', y === x); });
        $(b, '[data-why]').innerHTML = '<p class="why">Rule ' + f.rule + ' fired: <code>' + ui.esc(res.text(r.head)) + '</code> holds because ' + f.from.map(function (y) { return '<code>' + ui.esc(fact(y[0], y[1])) + '</code>'; }).join(' and ') + ' hold.</p>';
      });
    });
  };

  /* ---------- Sheet 12: GraphQL order form ---------- */
  rigs.order = function (host) {
    var F = [['name'], ['capacity'], ['built'], ['homePort', ['name', 'depth']], ['crew', ['role', 'person.name', 'person.livesIn.name']]];
    ui.rig(host, { cls: 'wide benchrig', title: 'Order only what the screen needs', todo: 'Tick fields to build the request, or edit it by hand. Then try the three things this server will refuse.', notice: 'The answer has the same outline as the question. Dunnage may be written out several times, on purpose.' }, function (b) {
      var on = { 'name': 1, 'homePort.name': 1 };
      b.innerHTML = '<fieldset class="form"><legend>For each ferry, send me</legend>' + F.map(function (f) { return f[1] ? '<div class="sub"><span>' + f[0] + '</span>' + f[1].map(function (x) { return tick(f[0] + '.' + x, x.replace(/\./g, ' ')); }).join('') + '</div>' : tick(f[0], f[0]); }).join('') + '</fieldset><div data-q></div>';
      function tick(p, l) { return '<label class="tick"><input type="checkbox" data-p="' + p + '"' + (on[p] ? ' checked' : '') + '><span>' + l + '</span></label>'; }
      function gen() {
        var tree = {}; Object.keys(on).forEach(function (p) { if (!on[p]) return; var o = tree; p.split('.').forEach(function (k) { o = o[k] = o[k] || {}; }); });
        function w(o, ind) { return Object.keys(o).map(function (k) { return ind + k + (Object.keys(o[k]).length ? ' {\n' + w(o[k], ind + '  ') + '\n' + ind + '}' : ''); }).join('\n'); }
        return 'query FerryScreen {\n  ferries {\n' + (w(tree, '    ') || '    name') + '\n  }\n}';
      }
      var be = CR.bench($(b, '[data-q]'), {
        engine: 'graphql', presets: [{ name: 'Ferry screen', src: gen() }, { name: 'Voyage screen', src: 'query VoyageScreen {\n  voyages(latest: 3) {\n    sailed\n    ferry { name }\n    from { name }\n    to { name }\n    cargo(atLeast: 10) { goods crates }\n  }\n}' }],
        tasks: [
          { say: 'Refusal 1: filter ferries by crew member, <code>ferries(crewName: "Wen")</code>.', test: function (r, q, e) { return !!e && /does not accept/.test(e.message); }, fix: 'query {\n  ferries(crewName: "Wen") {\n    name\n  }\n}', praise: 'only filters the owner built are allowed.' },
          { say: 'Refusal 2: nest far deeper than any screen needs.', test: function (r, q, e) { return !!e && /levels deep/.test(e.message); }, fix: 'query {\n  voyages {\n    ferry {\n      crew {\n        person {\n          livesIn {\n            island { name }\n          }\n        }\n      }\n    }\n  }\n}', praise: 'a depth limit protects the server from strangers.' },
          { say: 'Refusal 3: ask for a field nobody published, <code>salary</code>.', test: function (r, q, e) { return !!e && /has no field/.test(e.message); }, fix: 'query {\n  ferries {\n    crew {\n      person { name salary }\n    }\n  }\n}', praise: 'the schema is the menu.' }
        ]
      });
      b.addEventListener('change', function (e) { var p = e.target.getAttribute('data-p'); if (!p) return; on[p] = e.target.checked ? 1 : 0; be.set(gen()); });
    });
  };
})();
