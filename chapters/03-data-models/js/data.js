/* The Tarrow Isles: one small invented dataset, kept once as rows and reshaped for every other model. */
(function () {
  'use strict';
  var CR = window.CR = window.CR || {};

  var islands = [
    { id: 1, name: 'Brack', district: 'Norrin' },
    { id: 2, name: 'Hesk', district: 'Norrin' },
    { id: 3, name: 'Ovenny', district: 'Sudder' },
    { id: 4, name: 'Pell', district: 'Sudder' },
    { id: 5, name: 'Far Stack', district: null }
  ];
  var ports = [
    { id: 1, name: 'Lantern Quay', island_id: 1, depth_m: 9.5 },
    { id: 2, name: 'Skerrin', island_id: 2, depth_m: 6.0 },
    { id: 3, name: 'Dunnage', island_id: 3, depth_m: 7.2 },
    { id: 4, name: 'Pell Haven', island_id: 4, depth_m: 5.5 },
    { id: 5, name: 'Morrow Bay', island_id: 3, depth_m: 4.1 },
    { id: 6, name: 'Northhaven', island_id: 1, depth_m: 3.8 },
    { id: 7, name: 'Cold Slip', island_id: 2, depth_m: 2.9 },
    { id: 8, name: 'Stack Light', island_id: 5, depth_m: 12.0 }
  ];
  var ferries = [
    { id: 1, name: 'Kittiwake', capacity: 60, built: 1998, home_port: 1 },
    { id: 2, name: 'Fulmar', capacity: 120, built: 2011, home_port: 3 },
    { id: 3, name: 'Old Margaret', capacity: 35, built: 1974, home_port: 7 },
    { id: 4, name: 'Sandpiper', capacity: 48, built: 2019, home_port: 4 }
  ];
  var crew = [
    { id: 1, name: 'Ines Marrow', lives_in: 3 },
    { id: 2, name: 'Tobias Quill', lives_in: 2 },
    { id: 3, name: 'Wen Adair', lives_in: 1 },
    { id: 4, name: 'Sunniva Roe', lives_in: 4 },
    { id: 5, name: 'Idris Fenn', lives_in: 5 },
    { id: 6, name: 'Marta Obi', lives_in: 6 },
    { id: 7, name: 'Jonah Pike', lives_in: 8 },
    { id: 8, name: 'Bea Larkin', lives_in: 7 }
  ];
  var postings = [
    { crew_id: 1, ferry_id: 2, role: 'master' },
    { crew_id: 2, ferry_id: 1, role: 'master' },
    { crew_id: 3, ferry_id: 1, role: 'deckhand' },
    { crew_id: 3, ferry_id: 2, role: 'engineer' },
    { crew_id: 4, ferry_id: 4, role: 'master' },
    { crew_id: 5, ferry_id: 2, role: 'deckhand' },
    { crew_id: 5, ferry_id: 3, role: 'engineer' },
    { crew_id: 6, ferry_id: 1, role: 'engineer' },
    { crew_id: 7, ferry_id: 4, role: 'engineer' },
    { crew_id: 8, ferry_id: 3, role: 'master' }
  ];
  /* One-way cargo runs. 1 > 3 > 5 > 1 is a loop, on purpose. */
  var runs = [
    { id: 1, from_port: 2, to_port: 1, ferry_id: 1, minutes: 50 },
    { id: 2, from_port: 1, to_port: 3, ferry_id: 2, minutes: 45 },
    { id: 3, from_port: 3, to_port: 5, ferry_id: 2, minutes: 60 },
    { id: 4, from_port: 5, to_port: 1, ferry_id: 2, minutes: 95 },
    { id: 5, from_port: 1, to_port: 6, ferry_id: 1, minutes: 55 },
    { id: 6, from_port: 7, to_port: 2, ferry_id: 3, minutes: 40 },
    { id: 7, from_port: 4, to_port: 3, ferry_id: 4, minutes: 80 },
    { id: 8, from_port: 4, to_port: 8, ferry_id: 4, minutes: 70 },
    { id: 9, from_port: 8, to_port: 4, ferry_id: 4, minutes: 70 }
  ];
  var goods = [
    { id: 1, name: 'seed potatoes', category: 'food' },
    { id: 2, name: 'salt cod', category: 'food' },
    { id: 3, name: 'lamp oil', category: 'fuel' },
    { id: 4, name: 'rope', category: 'stores' },
    { id: 5, name: 'wool', category: 'cloth' },
    { id: 6, name: 'post', category: 'mail' }
  ];
  var shippers = [
    { id: 1, name: 'Harrow & Daughters' },
    { id: 2, name: 'Loom House' },
    { id: 3, name: 'Isles Post' },
    { id: 4, name: 'Brine Brothers' },
    { id: 5, name: 'Wick & Tallow' }
  ];
  var voyages = [
    { id: 101, run_id: 1, sailed: '2026-03-02', passengers: 41 },
    { id: 102, run_id: 2, sailed: '2026-03-03', passengers: 77 },
    { id: 103, run_id: 3, sailed: '2026-03-03', passengers: 30 },
    { id: 104, run_id: 4, sailed: '2026-03-04', passengers: 52 },
    { id: 105, run_id: 5, sailed: '2026-03-05', passengers: 18 },
    { id: 106, run_id: 7, sailed: '2026-03-07', passengers: 48 },
    { id: 107, run_id: 9, sailed: '2026-03-08', passengers: 3 },
    { id: 108, run_id: 6, sailed: '2026-03-09', passengers: 11 },
    { id: 109, run_id: 2, sailed: '2026-03-10', passengers: 64 },
    { id: 110, run_id: 1, sailed: '2026-03-12', passengers: 38 },
    { id: 111, run_id: 8, sailed: '2026-03-13', passengers: 5 }
  ];
  var cargoSrc = [
    [101, 1, 40, 1], [101, 5, 12, 2], [101, 6, 3, 3],
    [102, 1, 25, 1], [102, 3, 10, 5], [102, 6, 5, 3],
    [103, 1, 10, 1], [103, 2, 30, 4],
    [104, 2, 22, 4], [104, 5, 8, 2],
    [105, 3, 14, 5], [105, 6, 4, 3], [105, 4, 6, 5],
    [106, 2, 45, 4], [106, 4, 9, 5],
    [107, 6, 1, 3],
    [108, 5, 26, 2], [108, 4, 3, 5],
    [109, 3, 18, 5], [109, 1, 15, 1],
    [110, 5, 20, 2], [110, 1, 16, 1],
    [111, 3, 5, 5], [111, 6, 2, 3]
  ];
  var cargo = cargoSrc.map(function (c, i) {
    return { id: i + 1, voyage_id: c[0], goods_id: c[1], crates: c[2], shipper_id: c[3] };
  });

  function by(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  /* Voyage sheets as self-contained documents. Optional fields differ on purpose. */
  var extras = {
    101: { remarks: 'Fog off Hesk. Sounded horn from 06:10.' },
    104: { weather: { wind: 'SW 6', sea: 'rough' }, remarks: 'Two crates shifted.' },
    106: { event: 'Herring Fair' },
    108: { towed: true }
  };
  var voyageDocs = voyages.map(function (v) {
    var r = by(runs, v.run_id), f = by(ferries, r.ferry_id);
    var d = {
      _id: v.id, ferry: f.name, from: by(ports, r.from_port).name, to: by(ports, r.to_port).name,
      sailed: v.sailed, passengers: v.passengers,
      crew: postings.filter(function (p) { return p.ferry_id === f.id; }).map(function (p) { return { name: by(crew, p.crew_id).name, role: p.role }; }),
      manifest: cargo.filter(function (c) { return c.voyage_id === v.id; }).map(function (c) {
        return { goods: by(goods, c.goods_id).name, crates: c.crates, shipper: by(shippers, c.shipper_id).name };
      })
    };
    var e = extras[v.id] || {};
    Object.keys(e).forEach(function (k) { d[k] = e[k]; });
    return d;
  });
  var portDocs = ports.map(function (p) {
    var i = by(islands, p.island_id);
    var d = { _id: p.id, name: p.name, island: i.name, depth_m: p.depth_m };
    if (i.district) d.district = i.district;
    return d;
  });
  var ferryDocs = ferries.map(function (f) { return { _id: f.id, name: f.name, capacity: f.capacity, built: f.built, home_port: f.home_port }; });

  /* Property graph. */
  var vertices = [], edges = [];
  function slug(s) { return s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '_'); }
  ports.forEach(function (p) { vertices.push({ id: slug(p.name), label: 'Port', props: { name: p.name, depth: p.depth_m } }); });
  islands.forEach(function (p) { vertices.push({ id: slug(p.name), label: 'Island', props: { name: p.name } }); });
  ['Norrin', 'Sudder'].forEach(function (n) { vertices.push({ id: slug(n), label: 'District', props: { name: n } }); });
  ferries.forEach(function (f) { vertices.push({ id: slug(f.name), label: 'Ferry', props: { name: f.name, capacity: f.capacity, built: f.built } }); });
  crew.forEach(function (c) { vertices.push({ id: slug(c.name), label: 'Crew', props: { name: c.name } }); });
  function edge(a, type, b, props) { edges.push({ id: edges.length + 1, tail: a, head: b, type: type, props: props || {} }); }
  runs.forEach(function (r) { edge(slug(by(ports, r.from_port).name), 'RUN', slug(by(ports, r.to_port).name), { minutes: r.minutes, ferry: by(ferries, r.ferry_id).name }); });
  ports.forEach(function (p) { edge(slug(p.name), 'ON', slug(by(islands, p.island_id).name)); });
  islands.forEach(function (i) { if (i.district) edge(slug(i.name), 'PART_OF', slug(i.district)); });
  crew.forEach(function (c) { edge(slug(c.name), 'LIVES_IN', slug(by(ports, c.lives_in).name)); });
  postings.forEach(function (p) { edge(slug(by(crew, p.crew_id).name), 'WORKS_ON', slug(by(ferries, p.ferry_id).name), { role: p.role }); });
  ferries.forEach(function (f) { edge(slug(f.name), 'BASED_AT', slug(by(ports, f.home_port).name)); });

  /* Triples: properties and edges look exactly the same here. */
  var predicate = { RUN: 'run', ON: 'on', PART_OF: 'partOf', LIVES_IN: 'livesIn', WORKS_ON: 'worksOn', BASED_AT: 'basedAt' };
  var triples = [];
  vertices.forEach(function (v) {
    triples.push({ s: ':' + v.id, p: 'a', o: ':' + v.label });
    Object.keys(v.props).forEach(function (k) { triples.push({ s: ':' + v.id, p: ':' + k, o: v.props[k] }); });
  });
  edges.forEach(function (e) { triples.push({ s: ':' + e.tail, p: ':' + predicate[e.type], o: ':' + e.head }); });

  /* Datalog facts mirror the tables. */
  var facts = {
    port: ports.map(function (p) { return [p.id, p.name]; }),
    run: runs.map(function (r) { return [r.from_port, r.to_port]; }),
    crew: crew.map(function (c) { return [c.id, c.name]; }),
    lives_in: crew.map(function (c) { return [c.id, c.lives_in]; }),
    works_on: postings.map(function (p) { return [p.crew_id, p.ferry_id]; }),
    ferry: ferries.map(function (f) { return [f.id, f.name]; })
  };

  CR.data = {
    tables: { islands: islands, ports: ports, ferries: ferries, crew: crew, postings: postings, runs: runs, goods: goods, shippers: shippers, voyages: voyages, cargo: cargo },
    collections: { voyages: voyageDocs, ports: portDocs, ferries: ferryDocs },
    graph: { vertices: vertices, edges: edges },
    triples: triples, facts: facts, by: by, slug: slug
  };
  CR.engines = {};
})();
