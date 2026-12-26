/* Pages, progress, and questions that adapt to how you answer. */
(function () {
  'use strict';
  var CR = window.CR, ui = CR.ui, S = CR.sheets, st = CR.store.get(), main = document.getElementById('main');
  CR.sheetNo = function (key) { for (var i = 0; i < S.length; i++) if (S[i].key === key) return i + 1; return 1; };
  /* [[key]] in the copy becomes a link to that sheet */
  function refs(h) { return h.replace(/\[\[(\w+)\]\]/g, function (m, k) { var n = CR.sheetNo(k); return '<a class="ref" href="#sheet-' + n + '">sheet ' + n + '</a>'; }).replace(/(^|[.>] )(<a class="ref" href="#sheet-\d+">)s/g, '$1$2S'); }
  var groups = [], NEXT = '../04-storage-retrieval/index.html';
  S.forEach(function (s) { if (s.group) groups.push({ t: s.group, l: [] }); groups[groups.length - 1].l.push(s); s.html = refs(s.html); s.take = CR.copy.smart(s.take); s.title = CR.copy.smart(s.title); s.q = CR.copy.smart(s.q); });
  S.forEach(function (s, i) { s.n = i + 1; s.id = 'sheet-' + (i + 1); s.mins = CR.minutes[i][0]; s.qmins = CR.minutes[i][1]; s.checks.forEach(function (c) { c.sheet = s; }); });
  var checkBy = {}; S.forEach(function (s) { s.checks.forEach(function (c) { checkBy[c.id] = c; }); });
  function quick() { return st.pace === 'quick'; }
  function route() { return S.filter(function (s) { return !quick() || s.quick; }); }
  function mins(s) { return quick() && s.quick ? s.qmins : s.mins; }
  function total(l) { return l.reduce(function (a, s) { return a + mins(s); }, 0); }
  function nextOf(s) { var r = route(), i; for (i = 0; i < r.length; i++) if (r[i].n > s.n) return r[i]; return null; }
  function resume() { var l = S[(st.last || 1) - 1]; if (l && !st.done[l.n]) return l; var r = route().filter(function (s) { return !st.done[s.n]; }); return r[0] || S[0]; }

  /* ---------- header ---------- */
  var bar = document.getElementById('bar'), drawer = document.getElementById('drawer');
  function head() {
    var way = route(), d = way.filter(function (s) { return st.done[s.n]; }).length;
    ui.$(bar, '.where').innerHTML = '<span class="w1">Sheets</span> <span class="w2">' + d + ' of ' + way.length + ' done</span>';
    ui.$(bar, '.track').innerHTML = S.map(function (s) { return '<i class="' + (st.done[s.n] ? 'd' : '') + (cur === s.n ? ' c' : '') + (quick() && !s.quick ? ' o' : '') + '"></i>'; }).join('');
    ui.$(drawer, '.list').innerHTML = list(true);
  }
  function list(small) {
    return groups.map(function (g) { return '<section class="grp"><h3>' + g.t + '</h3><ol class="plan-l' + (small ? ' small-l' : '') + '">' + g.l.map(function (s) {
      var off = quick() && !s.quick;
      return '<li class="' + (st.done[s.n] ? 'done ' : '') + (off ? 'off ' : '') + (cur === s.n ? 'cur' : '') + '"><a href="#sheet-' + s.n + '"' + (cur === s.n ? ' aria-current="page"' : '') + '><span class="p-n">' + s.n + '</span><span class="p-t"><b>' + s.title + '</b>' + (small ? '' : '<small>' + s.q + '</small>') + '</span><span class="p-m">' + (st.done[s.n] ? ui.icon.ok + '<span class="vh">done, </span>' : '') + (off ? 'optional, ' : '') + mins(s) + ' min</span></a></li>';
    }).join('') + '</ol></section>'; }).join('');
  }
  function open(o) { drawer.hidden = !o; ui.$(bar, '.where').setAttribute('aria-expanded', String(o)); if (o) { var c = ui.$(drawer, '.cur a') || ui.$(drawer, 'a'); c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest' }); } }
  ui.$(bar, '.where').addEventListener('click', function () { open(drawer.hidden); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) { open(false); ui.$(bar, '.where').focus(); } });
  document.addEventListener('pointerdown', function (e) { if (!drawer.hidden && !drawer.contains(e.target) && !bar.contains(e.target)) open(false); });

  /* ---------- questions ---------- */
  function shuffle(o, seed) { var a = o.slice(), x = seed; for (var i = a.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; var j = Math.floor(x / 233280 * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* one question; form is 'a' or 'b'. onDone(rightFirstTime) */
  function ask(host, c, form, onDone, label) {
    var f = c[form], sm = CR.copy.smart, wrong = 0, opts = shuffle(f.o, c.id.charCodeAt(0) * 31 + c.id.length * 7 + f.q.length);
    host.className = 'ask'; host.innerHTML = (label ? '<p class="ask-l">' + label + '</p>' : '') + '<p class="ask-q">' + sm(f.q) + '</p><div class="opts">' + opts.map(function (o, i) { return '<button type="button" class="opt" data-i="' + i + '">' + sm(o[0]) + '</button>'; }).join('') + '</div><div role="status" class="ask-f"></div>';
    ui.on(host, 'click', '[data-i]', function (b) {
      var o = opts[+b.getAttribute('data-i')], fb = ui.$(host, '.ask-f'); if (host.classList.contains('solved')) return;
      if (o[1]) { b.classList.add('right'); host.classList.add('solved'); ui.$$(host, '.opt').forEach(function (x) { if (x !== b) x.disabled = true; }); fb.innerHTML = ui.verdict(true, o[2]); onDone(wrong === 0); }
      else { wrong++; ui.strike(b); fb.innerHTML = ui.verdict(false, o[2] + (wrong === 1 ? ' Have another go.' : '')); if (wrong === 1) onDone(false, true); }
    });
  }
  function due(id, form) { st.due[id] = { form: form, at: Date.now() }; st.streak = 0; CR.store.save(); }
  function good(id) { delete st.due[id]; st.streak++; st.seen[id] = (st.seen[id] || 0) + 1; CR.store.save(); }
  function recall(s) { var ids = Object.keys(st.due).filter(function (id) { return checkBy[id] && checkBy[id].sheet !== s; }); ids.sort(function (a, b) { return st.due[a].at - st.due[b].at; }); return ids[0] ? checkBy[ids[0]] : null; }
  function finish(s) { if (st.done[s.n]) return; st.done[s.n] = Date.now(); CR.store.save(); head(); }

  /* ---------- a sheet ---------- */
  var cur = null;
  function sheet(s) {
    var spot = st.spot && st.spot.n === s.n && !st.done[s.n] ? st.spot : null;
    cur = s.n; st.last = s.n; CR.store.save();
    var q = quick(), nx = nextOf(s), rc = recall(s), known = {};
    document.title = s.title + ', sheet ' + s.n + ' of ' + S.length + ' | Six Charts of One Sea';
    main.className = 'sheet' + (q ? ' is-quick' : '');
    main.innerHTML = '<header class="sh"><div class="sh-t"><p class="sh-n">Sheet ' + s.n + ' of ' + S.length + ', about ' + mins(s) + ' minutes' + (q && !s.quick ? ', not in the quick pass' : '') + '</p><h1 tabindex="-1">' + s.title + '</h1><p class="sh-q">' + s.q + '</p><p class="sh-o"><button type="button" class="btn quiet" data-test>I know this, test me</button>' + (spot ? '<button type="button" class="btn quiet" data-spot>Go to where you stopped</button>' : '') + '</p></div><div class="sh-m" aria-hidden="true"></div></header>' +
      '<div class="testout" hidden></div>' + (rc ? '<section class="carried" aria-label="A question from earlier"><div></div></section>' : '') + '<div class="body">' + s.html + '</div>' +
      '<section class="after"><div class="take"><h2>Before you roll it up</h2><p>' + s.take + '</p></div><div class="checks" aria-label="Check yourself"></div><nav class="onward" aria-label="Next">' + (nx ? '<a class="btn big" href="#sheet-' + nx.n + '">Sheet ' + nx.n + ': ' + nx.title + '</a>' : '<a class="btn big" href="#cheat">Open the cheat sheet</a><a class="btn quiet" href="' + NEXT + '">Go on to chapter 4</a>' + (dueIds().length ? '<a class="btn quiet" href="#review">Settle your loose ends</a>' : '')) + '<button type="button" class="btn quiet" data-done></button></nav></section>';
    if (q) ui.$$(main, '.full').forEach(function (n) { n.remove(); });
    if (q) ui.$$(main, '.leg').forEach(function (n) { if (!n.children.length) n.remove(); });
    ui.$$(main, '.leg').forEach(function (n) { if (n.children.length === 1) n.classList.add('single'); });
    if (q && /class="[^"]*full/.test(s.html)) { var m = document.createElement('p'); m.className = 'small skipped'; m.innerHTML = 'Quick pass: some asides on this sheet are left out. <button type="button" class="link" data-full>Show the full tour</button>'; ui.$(main, '.body').appendChild(m); }
    var mEl = ui.$(main, '.sh-m'); var drawM = function () { CR.chart.draw(mEl, { view: s.view, fit: 'cover', names: true, soundings: true, drop: true }); }; drawM(); ui.sized(mEl, drawM);
    ui.$$(main, '[data-rig]').forEach(function (h) { CR.rigs[h.getAttribute('data-rig')](h); });

    if (rc) { var form = st.due[rc.id].form; ask(ui.$(main, '.carried > div'), rc, form, function (ok) { if (ok) good(rc.id); else due(rc.id, form === 'a' ? 'b' : 'a'); }, 'Carried over from sheet ' + rc.sheet.n + ', ' + rc.sheet.title); }

    /* end of sheet: fewer questions when things are going well */
    var box = ui.$(main, '.checks'), all = s.checks.slice(), few = st.streak >= 4 && all.length > 1;
    function checks(l, note) {
      box.innerHTML = '<h2>Check yourself</h2>' + (note ? '<p class="small">' + note + ' <button type="button" class="link" data-all>Show them all</button></p>' : '');
      var left = l.length; l.forEach(function (c) { var d = document.createElement('div'), counted = false; box.appendChild(d); ask(d, c, st.due[c.id] ? st.due[c.id].form : 'a', function (ok, still) { if (!counted) { counted = true; if (ok) good(c.id); else due(c.id, 'b'); } if (!still) { left--; if (left === 0) finish(s), doneBtn(); } }); });
    }
    checks(few ? [all[all.length - 1]] : all, few ? 'You have answered the last ' + st.streak + ' first time, so here is just one.' : '');
    function doneBtn() { var b = ui.$(main, '[data-done]'); b.textContent = st.done[s.n] ? 'Marked as done. Undo' : 'Mark as done'; }
    doneBtn();
    main.onclick = function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-done')) { if (st.done[s.n]) { delete st.done[s.n]; CR.store.save(); head(); } else finish(s); doneBtn(); }
      if (t.hasAttribute('data-all')) checks(all, '');
      if (t.hasAttribute('data-full')) { st.pace = 'full'; CR.store.save(); show(); }
      if (t.hasAttribute('data-test')) test();
      if (t.hasAttribute('data-spot')) { var to = ui.$(main, '.body').children[spot.i]; if (to) { to.scrollIntoView({ block: 'start', behavior: ui.reduced() ? 'auto' : 'smooth' }); var hd = ui.$(to, 'h2, h3'); if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); } } }
    };
    function test() {
      var h = ui.$(main, '.testout'), i = 0, miss = [], l = s.checks; h.hidden = false;
      function step() {
        if (i === l.length) {
          if (!miss.length) { finish(s); doneBtn(); h.innerHTML = ui.verdict(true, 'You know this one. In short: ' + s.take) + '<p>' + (nx ? '<a class="btn" href="#sheet-' + nx.n + '">Skip to sheet ' + nx.n + ': ' + nx.title + '</a>' : '<a class="btn" href="#cheat">Open the cheat sheet</a>') + '</p>'; }
          else h.innerHTML = '<p><b>' + (l.length - miss.length) + ' of ' + l.length + '.</b> Worth reading this sheet. The ' + (miss.length === 1 ? 'question you missed' : 'questions you missed') + ' will come back later in another form.</p>';
          h.className = 'testout'; return;
        }
        var d = document.createElement('div'); h.innerHTML = ''; h.appendChild(d); h.className = 'testout';
        ask(d, l[i], 'b', function (ok, still) { if (still) { miss.push(l[i].id); due(l[i].id, 'a'); return; } if (ok) good(l[i].id); i++; var n = document.createElement('button'); n.type = 'button'; n.className = 'btn'; n.textContent = i < l.length ? 'Next question' : 'See the result'; n.addEventListener('click', step); d.appendChild(n); n.focus({ preventScroll: true }); }, 'Question ' + (i + 1) + ' of ' + l.length);
      }
      step(); h.scrollIntoView({ block: 'start', behavior: ui.reduced() ? 'auto' : 'smooth' }); var fo = ui.$(h, '.opt'); if (fo) fo.focus({ preventScroll: true });
    }
  }

  /* remember the passage being read, so that a reader can come back to it */
  var tick = 0;
  window.addEventListener('scroll', function () {
    if (tick || !cur) return;
    tick = setTimeout(function () {
      tick = 0; var body = ui.$(main, '.body'); if (!cur || !body) return; var i = -1;
      Array.prototype.forEach.call(body.children, function (el, j) { if (el.getBoundingClientRect().top < window.innerHeight * 0.4) i = j; });
      if (i < 1) return; if (st.spot && st.spot.n === cur && st.spot.i === i) return; st.spot = { n: cur, i: i }; CR.store.save();
    }, 500);
  }, { passive: true });

  /* ---------- questions still open ---------- */
  function dueIds() { return Object.keys(st.due).filter(function (id) { return checkBy[id]; }).sort(function (a, b) { return st.due[a].at - st.due[b].at; }); }
  function review() {
    cur = null; main.className = 'review'; document.title = 'Loose ends | Six Charts of One Sea'; main.onclick = null;
    var l = dueIds();
    main.innerHTML = '<header class="pg"><h1 tabindex="-1">Loose ends</h1><p>' + (l.length ? 'You missed ' + (l.length === 1 ? 'this question' : 'these ' + l.length + ' questions') + ' the first time. ' + (l.length === 1 ? 'It comes' : 'Each one comes') + ' back in another form. Get it right and it goes away for good.' : 'Nothing is waiting. When you miss a question, it comes back here and on later sheets in another form.') + '</p></header><section class="checks rv"></section><p class="rv-e"><a class="btn quiet" href="#plan">Back to the list of sheets</a></p>';
    var box = ui.$(main, '.rv');
    l.forEach(function (id) { var c = checkBy[id], d = document.createElement('div'), form = st.due[id].form; box.appendChild(d); ask(d, c, form, function (ok) { if (ok) { good(id); return; } due(id, form === 'a' ? 'b' : 'a'); }, 'From <a href="#sheet-' + c.sheet.n + '">sheet ' + c.sheet.n + ', ' + c.sheet.title + '</a>'); });
  }

  /* ---------- home ---------- */
  function home() {
    cur = null; main.className = 'home'; document.title = 'Six Charts of One Sea: data models and query languages';
    var r = resume(), any = Object.keys(st.done).length || st.last, skip = S.filter(function (s) { return !s.quick; });
    var tf = S.reduce(function (a, s) { return a + s.mins; }, 0), tq = S.reduce(function (a, s) { return a + (s.quick ? s.qmins : 0); }, 0);
    main.innerHTML = '<div id="loupe"></div><section id="plan" class="plan"><div class="plan-h"><div><h2>Plan your passage</h2><p>Each sheet takes a few minutes and answers one question. Do them in order, or go straight to the one you need. Nothing is locked, and your place is kept on this device.</p>' +
      (any ? '<p class="row"><a class="btn" href="#sheet-' + r.n + '">Carry on with sheet ' + r.n + ': ' + r.title + '</a>' + (dueIds().length ? '<a class="btn quiet" href="#review">Loose ends: ' + ui.plural(dueIds().length, 'question') + '</a>' : '') + '</p>' : '') +
      '<p class="legend"><span class="notice-k"></span> <span>Boxes titled “Notice to mariners” go beyond the chapter. Printed charts get corrections under that name after they are published.</span></p>' +
      '<p class="also"><a href="#cheat">Cheat sheet</a><span>the whole chapter on one page</span><a href="#bench">Query table</a><span>all six languages on the same data</span></p></div>' +
      '<div><fieldset class="pace"><legend>How much time do you have?</legend>' +
      '<label><input type="radio" name="pace" value="quick"' + (quick() ? ' checked' : '') + '><span><b>Quick pass, about ' + tq + ' minutes</b>' + S.filter(function (s) { return s.quick; }).length + ' sheets with the ideas you will use most.</span></label>' +
      '<label><input type="radio" name="pace" value="full"' + (quick() ? '' : ' checked') + '><span><b>Full tour, about ' + (tf / 60).toFixed(1).replace('.0', '') + ' hours</b>All ' + S.length + ' sheets, with every aside. Best spread over a week.</span></label></fieldset></div></div>' +
      '<div class="leaves"' + (quick() ? '' : ' hidden') + '><h3>What the quick pass leaves out</h3><p>These sheets are optional in the quick pass. Here is each of them in a sentence or two.</p><ul>' + skip.map(function (s) { return '<li><a href="#sheet-' + s.n + '">' + s.title + '</a>. ' + s.take + '</li>'; }).join('') + '</ul></div>' +
      '<div class="plan-b">' + list(false) + '</div><p class="small"><button type="button" class="link" data-reset>Erase my progress on this chapter</button></p></section>';
    CR.loupe(document.getElementById('loupe')); var go = ui.$(main, '[data-start]'); if (any) { go.href = '#sheet-' + r.n; go.textContent = 'Carry on with sheet ' + r.n; }
    main.onclick = function (e) { var t = e.target.closest('[data-reset]'); if (!t) return; if (t.dataset.sure) { CR.store.reset(); st = CR.store.get(); show(); } else { t.dataset.sure = '1'; t.textContent = 'Really erase it? Tap again'; } };
    ui.$$(main, '[name="pace"]').forEach(function (i) { i.addEventListener('change', function () { st.pace = i.value; CR.store.save(); ui.$(main, '.leaves').hidden = !quick(); ui.$(main, '.plan-b').innerHTML = list(false); head(); }); });
  }

  /* ---------- query table ---------- */
  function bench() {
    cur = null; main.className = 'benchp'; document.title = 'Query table | Six Charts of One Sea';
    var Q = CR.queries, L = {
      sql: [{ name: 'Blight trace', src: Q.sqlBlight }, { name: 'Freight by goods', src: 'SELECT g.name AS goods, sum(c.crates) AS crates\nFROM cargo c\nJOIN goods g ON g.id = c.goods_id\nGROUP BY g.name\nORDER BY crates DESC;' }],
      pipeline: [{ name: 'Busiest routes', src: 'db.voyages.aggregate([\n  { $group: {\n      _id: { from: "$from", to: "$to" },\n      passengers: { $sum: "$passengers" }\n  } },\n  { $sort: { passengers: -1 } },\n  { $limit: 3 }\n])' }, { name: 'One voyage', src: 'db.voyages.find({ _id: 104 })' }],
      cypher: [{ name: 'Blight trace', src: Q.cyBlight }, { name: 'Neighbours of Dunnage', src: "MATCH (:Port {name: 'Dunnage'}) -[r:RUN]- (p:Port)\nRETURN p.name, r.ferry, r.minutes" }],
      sparql: [{ name: 'Blight trace', src: Q.spBlight }, { name: 'Who works with whom', src: 'PREFIX : <urn:tarrow:>\nSELECT ?a ?ferry WHERE {\n  ?x :worksOn ?f ; :name ?a .\n  ?f :name ?ferry .\n}\nORDER BY ?ferry' }],
      datalog: [{ name: 'Blight trace', src: Q.dlBlight }],
      graphql: [{ name: 'One harbour', src: 'query {\n  port(name: "Dunnage") {\n    name\n    depth\n    island { name district }\n  }\n}' }]
    }, k = 'sql', tk = 'ports';
    main.innerHTML = '<header class="pg"><h1 tabindex="-1">The query table</h1><p>Six small engines, one set of facts. The blight question from sheet ' + CR.sheetNo('blight') + ' is loaded in four of them, so you can compare. The other two cannot follow a chain of unknown length here. GraphQL leaves that out by design, and this small pipeline engine has no such stage.</p></header>' + ui.seg('Language', 'lang', Object.keys(CR.lang).map(function (x) { return [x, CR.lang[x]]; }), 'sql') + '<div class="paper" data-b></div><section class="dataset"><h2>The data</h2><div class="chips" role="group" aria-label="Tables">' + Object.keys(CR.data.tables).map(function (t) { return '<button type="button" class="chip" data-t="' + t + '">' + t + '</button>'; }).join('') + '</div><div data-tab></div><p class="small">Documents are in the collections voyages, ports and ferries. Graph labels: Port, Island, District, Ferry, Crew. Edges: RUN, ON, PART_OF, LIVES_IN, WORKS_ON, BASED_AT. Datalog facts: port, run, crew, lives_in, works_on, ferry.</p></section>';
    function set() { CR.bench(ui.$(main, '[data-b]'), { engine: k, presets: L[k] }); }
    function tab() { ui.$(main, '[data-tab]').innerHTML = ui.table(CR.data.tables[tk]); ui.$$(main, '[data-t]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-t') === tk)); }); }
    ui.$$(main, 'fieldset.seg input').forEach(function (i) { i.addEventListener('change', function () { k = i.value; set(); }); });
    main.onclick = function (e) { var b = e.target.closest('[data-t]'); if (b && b.classList.contains('chip')) { tk = b.getAttribute('data-t'); tab(); } }; set(); tab();
  }

  /* ---------- cheat sheet ---------- */
  function cheat() {
    cur = null; main.className = 'cheat'; document.title = 'Cheat sheet | Six Charts of One Sea';
    var M = [
      ['Relational tables', 'Many-to-one and many-to-many links; questions you cannot predict', 'Deep trees loaded whole; chains of unknown length', 'SQL', 'PostgreSQL, MySQL', 'tables'],
      ['Documents', 'A small tree loaded whole; varied shapes', 'Links asked from both sides; lists without end', 'Aggregation pipeline', 'MongoDB, Couchbase', 'page'],
      ['Star schema', 'Totals over a huge history', 'Everyday updates', 'SQL', 'Any warehouse', 'star'],
      ['Property graph', 'Many kinds of link; paths of unknown length', 'Simple lists and totals', 'Cypher, GQL', 'Neo4j, Memgraph', 'graph'],
      ['Triples', 'Merging facts from many sources', 'Wide, regular records', 'SPARQL', 'Jena, AllegroGraph', 'threes'],
      ['Event log and views', 'History, reasons, many ways of reading', 'Simple screens over simple data', 'Your own view code', 'KurrentDB, Marten, Kafka', 'log'],
      ['DataFrames and arrays', 'Exploring, algebra, machine learning, grids', 'Taking orders from users', 'pandas, NumPy', 'Spark, TileDB', 'numbers']
    ];
    main.innerHTML = '<header class="pg"><h1 tabindex="-1">Cheat sheet</h1><p>Read the first table before an interview or a design meeting. It takes about two minutes.</p></header>' +
      '<section><h2>Which model?</h2><div class="cards">' + M.map(function (m) { return '<article><h3><a href="#sheet-' + CR.sheetNo(m[5]) + '">' + m[0] + '</a></h3><dl><dt>Good at</dt><dd>' + m[1] + '</dd><dt>Awkward for</dt><dd>' + m[2] + '</dd><dt>Ask it with</dt><dd>' + m[3] + '</dd><dt>For example</dt><dd>' + m[4] + '</dd></dl></article>'; }).join('') + '<article class="unsure"><h3><a href="#sheet-' + S.length + '">Still not sure?</a></h3><p>Start with relational tables, and add a JSON column where the shapes vary. That covers most applications for years.</p></article></div></section>' +
      '<section class="cols2"><div><h2>Three questions that decide it</h2><ol><li>What shape are the relationships: tree, a few links, or a web?</li><li>What is loaded together, and how big does it get?</li><li>Which questions will be asked, and can you predict them?</li></ol><h2>Copy it or look it up?</h2><ul><li>Copy what rarely changes and is read all the time.</li><li>Store an ID for what changes often, or matters if wrong.</li><li>Every copy needs an owner who updates it and a way to rebuild it.</li><li>One link, stored once, indexed from both ends.</li></ul></div><div><h2>Things to say in an interview</h2><ul><li>“There is always a schema. It is checked on write or assumed on read.”</li><li>“Joins by ID scale well. Fan-out writes are what hurt.”</li><li>“N+1 is a round-trip problem, not a slow-query problem.”</li><li>“Commands can be refused. Events are facts.”</li><li>“I would start with one general database and add a specialist when a real question hurts.”</li></ul><aside class="notice"><h2>On Monday</h2><p>Beyond the chapter. Turn on query logging for one page and count the queries. Find one text column that ought to be an ID. Find one copied field and ask who updates it. Look for one list in a document that has no upper limit.</p></aside></div></section>' +
      '<section><h2>Every sheet in a sentence or two</h2><ol class="takes">' + S.map(function (s) { return '<li><a href="#sheet-' + s.n + '">' + s.title + '</a><p>' + s.take + '</p></li>'; }).join('') + '</ol></section><section><p class="row"><a class="btn" href="' + NEXT + '">Go on to chapter 4, Storage and Retrieval</a></p></section>';
    main.onclick = null;
  }

  /* ---------- routing ---------- */
  var first = true;
  function show() {
    var h = location.hash.slice(1), m = /^sheet-(\d+)$/.exec(h); ui.$$(main, '.rig').forEach(function (r) { if (r._off) r._off(); }); open(false);
    if (m && S[m[1] - 1]) sheet(S[m[1] - 1]); else if (h === 'bench') bench(); else if (h === 'cheat') cheat(); else if (h === 'review') review(); else home();
    head(); document.body.setAttribute('data-page', main.className.split(' ')[0]);
    if (h === 'plan') document.getElementById('plan').scrollIntoView(); else window.scrollTo(0, 0);
    if (!first && h && h !== 'plan') { var t = ui.$(main, 'h1'); if (t) t.focus({ preventScroll: true }); } first = false;
  }
  window.addEventListener('hashchange', function () { if (location.hash === '#plan' && main.className === 'home') { document.getElementById('plan').scrollIntoView({ behavior: ui.reduced() ? 'auto' : 'smooth' }); return; } if (location.hash === '#main') return; show(); });
  ui.$(document, '.skip').addEventListener('click', function (e) { e.preventDefault(); var t = ui.$(main, 'h1'); t.setAttribute('tabindex', '-1'); t.focus(); });
  CR.store.save(); show();
})();
