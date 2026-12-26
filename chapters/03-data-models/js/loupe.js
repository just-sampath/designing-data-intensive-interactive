/* The opening chart. A loupe slides over it, and inside the glass the same places are redrawn in another data model. */
(function () {
  'use strict';
  var CR = window.CR, ui = CR.ui, T = CR.data.tables, by = CR.data.by, slug = CR.data.slug;
  var LENS = [
    { k: 'tab', n: 'Tables', s: 'tables', say: 'Rows that share columns. Links are made by matching IDs.', good: 'Any row can be joined to any other, even in ways nobody planned.', bad: 'One thing with many parts ends up spread over several tables.' },
    { k: 'doc', n: 'Documents', s: 'page', say: 'One self-contained record, with its parts nested inside.', good: 'Everything about one harbour arrives in a single read.', bad: 'Links to other harbours are only names or IDs, and you follow them yourself.' },
    { k: 'graph', n: 'Graph', s: 'graph', say: 'Things and labelled connections, followed in either direction.', good: 'You can follow connections as far as they go.', bad: 'Totals and long lists are easier in a table.' },
    { k: 'tri', n: 'Triples', s: 'threes', say: 'Everything as subject, predicate, object.', good: 'Facts from different sources can be poured together.', bad: 'One harbour takes many small statements to describe.' },
    { k: 'ev', n: 'Events', s: 'log', say: 'What happened, in order, never edited.', good: 'You can see how things came to be this way.', bad: 'To know how things stand now, you have to add it all up.' },
    { k: 'mx', n: 'Matrix', s: 'numbers', say: 'Only numbers. Position carries the meaning.', good: 'Ready for statistics and machine learning.', bad: 'Without the row and column labels it means nothing to a person.' }
  ];
  function out(id) { return T.runs.filter(function (r) { return r.from_port === id; }); }
  function landed(id) { return T.voyages.filter(function (v) { return by(T.runs, v.run_id).to_port === id; }); }
  function row(id) { return T.goods.map(function (g) { var n = 0; landed(id).forEach(function (v) { T.cargo.forEach(function (c) { if (c.voyage_id === v.id && c.goods_id === g.id) n += c.crates; }); }); return n; }); }

  /* what sits at each harbour inside the glass */
  function chip(k, p, small) {
    var isl = by(T.islands, p.island_id);
    if (k === 'tab') return '<span class="lz tab"><i>' + p.id + '</i><i>' + p.name + '</i><i>' + p.island_id + '</i>' + (small ? '' : '<i>' + p.depth_m + '</i>') + '</span>';
    if (k === 'doc') return '<span class="lz doc">{ name: "' + p.name + '",<br>&nbsp; island: "' + isl.name + '",<br>&nbsp; crew: [' + T.crew.filter(function (c) { return c.lives_in === p.id; }).map(function (c) { return '"' + c.name.split(' ')[0] + '"'; }).join(', ') + '] }</span>';
    if (k === 'graph') return '<span class="lz node"><u></u>' + p.name + '</span>';
    if (k === 'tri') { var o = out(p.id); return '<span class="lz tri">:' + slug(p.name) + '<br>' + (o.length ? ':run :' + slug(by(T.ports, o[0].to_port).name) : ':on :' + slug(isl.name)) + '</span>'; }
    if (k === 'ev') { var l = landed(p.id); return '<span class="lz ev">' + (l.length ? l.slice(0, small ? 1 : 2).map(function (v) { return v.sailed.slice(8) + ' Mar <b>arrived</b> ' + by(T.ferries, by(T.runs, v.run_id).ferry_id).name; }).join('<br>') : 'no arrivals yet') + '</span>'; }
    return '<span class="lz mx">' + row(p.id).map(function (n) { return '<i style="--v:' + (n / 60).toFixed(2) + '">' + n + '</i>'; }).join('') + '</span>';
  }
  /* the same harbour in full, beside the chart */
  function full(k, p) {
    var isl = by(T.islands, p.island_id);
    if (k === 'tab') return ui.table([p], null, { caption: 'ports' }) + ui.table(T.crew.filter(function (c) { return c.lives_in === p.id; }), ['id', 'name', 'lives_in'], { caption: 'crew where lives_in = ' + p.id });
    if (k === 'doc') return ui.code(ui.json({ _id: p.id, name: p.name, island: isl.name, depth_m: p.depth_m, crew: T.crew.filter(function (c) { return c.lives_in === p.id; }).map(function (c) { return c.name; }), runs: out(p.id).map(function (r) { return { to: by(T.ports, r.to_port).name, minutes: r.minutes }; }) }, window.innerWidth < 500 ? 30 : 40));
    if (k === 'graph') return ui.code(['(' + slug(p.name) + ') -[:ON]-> (' + slug(isl.name) + ')'].concat(out(p.id).map(function (r) { return '(' + slug(p.name) + ') -[:RUN]-> (' + slug(by(T.ports, r.to_port).name) + ')'; }), T.crew.filter(function (c) { return c.lives_in === p.id; }).map(function (c) { return '(' + slug(c.name) + ') -[:LIVES_IN]-> (' + slug(p.name) + ')'; })).join('\n'));
    if (k === 'tri') return ui.code(CR.data.triples.filter(function (t) { return t.s === ':' + slug(p.name); }).map(function (t) { return t.s + ' ' + t.p + ' ' + (typeof t.o === 'string' && t.o[0] === ':' ? t.o : JSON.stringify(t.o)) + ' .'; }).join('\n'));
    if (k === 'ev') { var l = landed(p.id); return l.length ? '<ol class="evlog short">' + l.map(function (v) { return '<li><span>' + v.id + '</span><div><b>VoyageArrived</b><small>' + v.sailed + ', ' + by(T.ferries, by(T.runs, v.run_id).ferry_id).name + ' from ' + by(T.ports, by(T.runs, v.run_id).from_port).name + '</small></div></li>'; }).join('') + '</ol>' : '<p>Nothing has arrived at ' + p.name + ' yet, so the log has nothing to say about it.</p>'; }
    var r = {}; T.goods.forEach(function (g, i) { r[g.name] = row(p.id)[i]; }); return ui.table([r], null, { caption: 'crates landed at ' + p.name });
  }

  CR.loupe = function (host) {
    var cur = 1, c, at = null, near = null, R = 120;
    host.innerHTML = '<div class="hero"><div class="hero-t"><h1>Six Charts of One Sea</h1><p class="lead">Data models and query languages, taught on one invented archipelago. The same ferries, crews and cargo, redrawn six ways until you can feel which way suits which question.</p><p class="hero-go"><a class="btn big" href="#sheet-1" data-start>Start with sheet 1</a> <a class="plain" href="#plan">Choose your pace first</a></p></div>' +
      '<div class="hero-c"><div class="hero-base"></div><div class="hero-in" aria-hidden="true"></div><div class="loupe" tabindex="0" role="slider" aria-label="Loupe over the chart. Arrow keys move it from harbour to harbour." aria-valuemin="1" aria-valuemax="8"><svg viewBox="-110 -110 220 220" aria-hidden="true"><circle class="l-r" r="100"/><circle class="l-r2" r="107"/><g class="l-t"></g></svg></div></div></div>' +
      '<div class="glass"><fieldset class="seg lens"><legend>Put this model in the glass</legend><div>' + LENS.map(function (l, i) { return '<label><input type="radio" name="lens" value="' + i + '"' + (i === cur ? ' checked' : '') + '><span>' + l.n + '</span></label>'; }).join('') + '</div></fieldset><div class="glass-b"><div class="glass-s"><h2></h2><p></p><a href="#">Go to the sheet about this</a></div><div class="glass-f" aria-live="polite"></div><dl class="glass-d"><dt>Easy here</dt><dd></dd><dt>Harder here</dt><dd></dd></dl></div></div>';
    var box = ui.$(host, '.hero-c'), base = ui.$(host, '.hero-base'), inn = ui.$(host, '.hero-in'), lp = ui.$(host, '.loupe'), hero = ui.$(host, '.hero');
    var tk = ''; for (var a = 0; a < 360; a += 6) tk += '<path d="M0 -100V-' + (a % 30 ? 104 : 107) + '" transform="rotate(' + a + ')"/>'; ui.$(host, '.l-t').innerHTML = tk;

    function layout() {
      var w = box.clientWidth, h, turn = w < 600, vw = document.documentElement.clientHeight;
      if (turn) h = Math.round(w * 1.36); else h = Math.round(Math.max(w < 1000 ? 320 : 430, Math.min(w * 0.5, w < 1000 ? w : (w - 400) * 0.62, vw * 0.78, 760)));
      if (!turn && w < 1000) h = Math.round(Math.min(w * 0.7, Math.max(300, vw * 0.86)));
      box.style.height = h + 'px';
      var side = !turn && w >= 1000; hero.classList.toggle('beside', side);
      R = turn ? Math.round(w * 0.29) : Math.round(Math.min(h * 0.3, 185)); if (R < 96) R = 96;
      var o = { names: true, soundings: true, turn: turn, view: [20, 60, 950, 590], align: side ? 1 : 0.5, rose: true };
      if (side) { var tb = ui.$(host, '.hero-t').getBoundingClientRect(), bb = box.getBoundingClientRect(); o.avoid = [[(tb.left + tb.width / 2) - bb.left, (tb.top + tb.height / 2) - bb.top, tb.width / 2 + 24, tb.height / 2 + 16]]; }
      c = CR.chart.draw(base, o); lp.style.width = lp.style.height = R * 2.2 + 'px';
      if (!at) at = { id: 3 }; if (at.id) { var p = c.port(at.id); at.x = p.x; at.y = p.y; }
      paint(); move();
    }
    function paint() {
      var k = LENS[cur].k, small = c.w < 600, g = document.createElement('div'); g.className = 'hero-line'; inn.innerHTML = ''; inn.appendChild(g);
      g.style.width = c.w + 'px'; g.style.height = c.h + 'px'; inn.style.setProperty('--w', c.w + 'px');
      var b2 = CR.chart.draw(g, { line: true, turn: small, view: [20, 60, 950, 590], align: hero.classList.contains('beside') ? 1 : 0.5 });
      if (k === 'graph') b2.over.innerHTML = T.runs.map(function (r) { var a = CR.chart.arc(c.port(r.from_port), c.port(r.to_port)); return '<path class="c-run" d="' + a.d + '"/><path class="c-head" d="' + a.head + '"/>'; }).join('');
      T.ports.forEach(function (p) { var q = c.port(p.id), s = document.createElement('div'); s.className = 'lz-w'; s.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) translate(-50%,-50%)'; s.innerHTML = chip(k, p, small); inn.appendChild(s); });
    }
    function move() {
      var x = at.x, y = at.y; lp.style.transform = 'translate(' + (x - R * 1.1) + 'px,' + (y - R * 1.1) + 'px)';
      inn.style.clipPath = 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)';
      var best = null, bd = 1e9; T.ports.forEach(function (p) { var q = c.port(p.id), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = p; } });
      /* a record cut in half by the rim reads as noise, so it fades until its harbour is under the glass */
      inn.querySelectorAll('.lz-w').forEach(function (w, i) { var q = c.port(T.ports[i].id); w.style.opacity = Math.max(0, Math.min(1, 6 - 5.6 * Math.hypot(q.x - x, q.y - y) / R)).toFixed(2); });
      if (best !== near) { near = best; tell(); }
    }
    function tell() {
      var l = LENS[cur]; lp.setAttribute('aria-valuenow', near.id); lp.setAttribute('aria-valuetext', near.name + ' as ' + l.n.toLowerCase());
      ui.$(host, '.glass-s h2').textContent = near.name + ', as ' + { tab: 'table rows', doc: 'a document', graph: 'part of a graph', tri: 'triples', ev: 'events', mx: 'a row of numbers' }[l.k];
      ui.$(host, '.glass-s p').textContent = l.say; var dd = host.querySelectorAll('.glass-d dd'); dd[0].textContent = l.good; dd[1].textContent = l.bad; ui.$(host, '.glass-s a').setAttribute('href', '#sheet-' + CR.sheetNo(l.s)); ui.$(host, '.glass-f').innerHTML = full(l.k, near);
    }
    ui.on(host, 'change', '[name="lens"]', function (r) { cur = +r.value; paint(); move(); tell(); });
    var drag = null;
    lp.addEventListener('pointerdown', function (e) { if (e.button) return; drag = { dx: e.clientX - at.x, dy: e.clientY - at.y }; lp.setPointerCapture(e.pointerId); lp.classList.add('held'); });
    lp.addEventListener('pointermove', function (e) { if (!drag) return; at = { x: Math.max(0, Math.min(c.w, e.clientX - drag.dx)), y: Math.max(0, Math.min(c.h, e.clientY - drag.dy)) }; move(); });
    function end() { drag = null; lp.classList.remove('held'); } lp.addEventListener('pointerup', end); lp.addEventListener('pointercancel', end);
    box.addEventListener('click', function (e) { if (e.target.closest('.loupe')) return; var r = box.getBoundingClientRect(); at = { x: e.clientX - r.left, y: e.clientY - r.top }; move(); });
    lp.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
      var me = c.port(near.id), best = null, bs = 1e9; T.ports.forEach(function (p) { if (p === near) return; var q = c.port(p.id), vx = q.x - me.x, vy = q.y - me.y, along = vx * d[0] + vy * d[1], off = Math.abs(vx * d[1]) + Math.abs(vy * d[0]); if (along < 8) return; var s = along + off * 1.6; if (s < bs) { bs = s; best = p; } });
      if (!best) return; var p = c.port(best.id); at = { id: best.id, x: p.x, y: p.y }; move();
    });
    layout(); ui.sized(box, function () { near = null; layout(); });
  };
})();
