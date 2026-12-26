/* The query table: an editor, a real engine, the answer, and the answer marked on the chart. */
(function () {
  'use strict';
  var CR = window.CR, ui = CR.ui;
  var LANG = { sql: 'SQL', pipeline: 'Aggregation pipeline', cypher: 'Cypher', sparql: 'SPARQL', datalog: 'Datalog', graphql: 'GraphQL' };
  CR.lang = LANG;

  function names(result) {
    var text = JSON.stringify(result.rows || result.docs || result.json || ''), hit = [];
    CR.data.tables.ports.forEach(function (p) { if (text.indexOf('"' + p.name + '"') >= 0 || text.indexOf(':' + CR.data.slug(p.name) + '"') >= 0) hit.push(p); });
    return hit;
  }
  CR.miniChart = function (el, hits, edges) {
    function d() {
      var c = CR.chart.draw(el, { names: true, only: hits.map(function (p) { return p.name; }) }), h = '';
      (edges || []).forEach(function (id) { var e = CR.data.graph.edges[id - 1]; if (!e || e.type !== 'RUN') return; var a = CR.chart.arc(c.port(pid(e.tail)), c.port(pid(e.head))); h += '<path class="c-run" d="' + a.d + '"/><path class="c-head" d="' + a.head + '"/>'; });
      hits.forEach(function (p) { var q = c.port(p.id); h += '<circle class="c-hit" cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="11"/>'; });
      c.over.innerHTML = h;
    }
    function pid(slug) { for (var i = 0; i < CR.data.tables.ports.length; i++) if (CR.data.slug(CR.data.tables.ports[i].name) === slug) return CR.data.tables.ports[i].id; return 1; }
    el._redraw = d; d(); if (!el._ro) { el._ro = true; ui.sized(el, function () { el._redraw(); }); }
  };

  /* opts: engine, presets [{name, src}], tasks [{say, test(result, src), fix}], run options, map, onResult */
  CR.bench = function (host, o) {
    var id = ui.id(), cur = 0, done = {}, trace = null, last = null, ran = '';
    host.innerHTML = '<div class="bench"><div class="b-left">' +
      (o.presets.length > 1 ? '<div class="chips" role="group" aria-label="Ready-made queries">' + o.presets.map(function (p, i) { return '<button type="button" class="chip" data-p="' + i + '" aria-pressed="' + (i === 0) + '">' + p.name + '</button>'; }).join('') + '</div>' : '') +
      '<label class="b-lab" for="' + id + '">' + LANG[o.engine] + ' <span>edit it, then run it</span></label>' +
      '<textarea id="' + id + '" class="b-src" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea>' +
      '<div class="row"><button type="button" class="btn b-run">Run query</button><button type="button" class="btn quiet b-undo">Undo my edits</button><span class="b-key">or Ctrl + Enter</span></div>' +
      (o.tasks ? '<ol class="tasks">' + o.tasks.map(function (t, i) { return '<li data-t="' + i + '"><span class="t-mark" aria-hidden="true"></span><span>' + t.say + ' <button type="button" class="link" data-fix="' + i + '">Do it for me</button></span></li>'; }).join('') + '</ol>' : '') +
      '</div><div class="b-right"><p class="b-say" role="status"></p><div class="b-res"></div>' + (o.map === false ? '' : '<div class="b-map" hidden><div class="mini"></div><p class="small">Harbours in the answer, ringed on the chart.</p></div>') +
      '<details class="b-plan"><summary>How the engine ran it</summary><ol></ol></details></div></div>';
    var ta = ui.$(host, '.b-src'), say = ui.$(host, '.b-say'), res = ui.$(host, '.b-res'), plan = ui.$(host, '.b-plan'), map = ui.$(host, '.b-map');
    function fit() { ta.rows = Math.min(24, Math.max(4, ta.value.split('\n').length + 1)); ta.style.height = ''; if (ta.scrollHeight > ta.clientHeight) ta.style.height = Math.min(ta.scrollHeight + 4, 640) + 'px'; }
    function load(i) { cur = i; ta.value = o.presets[i].src; fit(); ui.$$(host, '.chip').forEach(function (b, j) { b.setAttribute('aria-pressed', String(i === j)); }); }
    function body(r) {
      if (r.kind === 'json') return '<pre class="code out" tabindex="0">' + ui.esc(ui.json(r.json, 46)) + '</pre>';
      if (r.kind === 'docs') {
        var d = trace === null ? r.docs : r.trace[trace].docs;
        return '<div class="chips" role="group" aria-label="Look at the output of each stage">' + r.trace.map(function (t, i) { return '<button type="button" class="chip" data-stage="' + i + '" aria-pressed="' + ((trace === null ? r.trace.length - 1 : trace) === i) + '">' + ui.esc(t.name) + ' <b>' + t.docs.length + '</b></button>'; }).join('') + '</div><pre class="code out" tabindex="0">' + (d.length ? ui.esc(d.slice(0, 12).map(function (x) { return ui.json(x, 50); }).join('\n')) + (d.length > 12 ? '\n... and ' + (d.length - 12) + ' more' : '') : 'No documents match.') + '</pre>';
      }
      return ui.table(r.rows, r.cols, { caption: '' });
    }
    /* after a deliberate run, make sure the reader can see that something happened */
    function show(quiet) { if (quiet) return; say.classList.remove('fresh'); void say.offsetWidth; say.classList.add('fresh'); say.scrollIntoView({ block: 'nearest', behavior: ui.reduced() ? 'auto' : 'smooth' }); }
    function run(quiet) {
      var r, again = ran === ta.value; ran = ta.value;
      try { r = CR.engines[o.engine].run(ta.value, o.opts); }
      catch (e) {
        say.className = 'b-say bad'; say.textContent = e.friendly ? e.message : 'That query confused the engine. Undo your edits and change one thing at a time.';
        res.innerHTML = ''; plan.hidden = true; if (map) map.hidden = true; last = null;
        if (o.onError) o.onError(e, ta.value); check(null, e); show(quiet); return;
      }
      last = r; trace = null;
      var n = r.rows ? r.rows.length : r.docs ? r.docs.length : null;
      say.className = 'b-say'; say.textContent = n === null ? 'Answered with exactly the shape you asked for.' : n + (r.docs ? (n === 1 ? ' document' : ' documents') : n === 1 ? ' row' : ' rows') + '.'; if (again && !quiet) say.textContent += ' Same query, same answer. Change something and run it again.';
      res.innerHTML = body(r); plan.hidden = false; ui.$(plan, 'ol').innerHTML = r.plan.map(function (p) { return '<li>' + ui.esc(p) + '</li>'; }).join('');
      if (map) { var hits = names(r); map.hidden = !hits.length; if (hits.length) CR.miniChart(ui.$(map, '.mini'), hits, r.edges); }
      if (o.onResult) o.onResult(r, ta.value);
      if (!quiet) check(r, null);
      show(quiet);
    }
    function check(r, e) {
      (o.tasks || []).forEach(function (t, i) { var ok = false; try { ok = t.test(r, ta.value, e); } catch (x) { ok = false; } if (ok && !done[i]) { done[i] = 1; var li = ui.$(host, '[data-t="' + i + '"]'); li.classList.add('done'); ui.$(li, '.t-mark').innerHTML = ui.icon.ok; say.textContent = 'Done: ' + (t.praise || 'that is the change.') + ' ' + say.textContent; } });
    }
    ta.addEventListener('input', fit);
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    ui.on(host, 'click', '.b-run', function () { run(); });
    ui.on(host, 'click', '.b-undo', function () { var was = ta.value; load(cur); run(); if (was === ta.value) say.textContent = 'Nothing to undo. This is the query as it came.'; });
    ui.on(host, 'click', '[data-p]', function (b) { load(+b.getAttribute('data-p')); run(); });
    ui.on(host, 'click', '[data-stage]', function (b) { trace = +b.getAttribute('data-stage'); res.innerHTML = body(last); var n = ui.$(res, '[data-stage="' + trace + '"]'); if (n) n.focus({ preventScroll: true }); });
    ui.on(host, 'click', '[data-fix]', function (b) { ta.value = o.tasks[+b.getAttribute('data-fix')].fix; fit(); run(); });
    load(0); run(true);
    return { set: function (src) { ta.value = src; fit(); run(true); }, get: function () { return ta.value; }, run: run };
  };
})();
