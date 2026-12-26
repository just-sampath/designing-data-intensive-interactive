/* Working insets for sheets 5 to 7. */
(function () {
  'use strict';
  var CR = window.CR, ui = CR.ui, rigs = CR.rigs, T = CR.data.tables, by = CR.data.by;
  var $ = ui.$, $$ = ui.$$;

  /* ---------- Sheet 5: both ends ---------- */
  rigs.ends = function (host) {
    ui.rig(host, { cls: 'wide', title: 'Who works on what, asked from both ends', todo: 'With each layout, ask both questions, then add a posting. Add one more with a crash in the middle.', notice: 'Storing the link twice makes both questions easy and lets the two answers disagree.' }, function (b) {
      var s = { lay: 'one' }, crew = T.crew, fer = T.ferries, link, back, idx, log;
      b.innerHTML = ui.seg('Where the link is stored', 'lay', [['one', 'List inside each person'], ['both', 'Lists on both sides'], ['join', 'Join table, indexed both ways']], 'one') + '<div class="two"><div data-st></div><div><div class="chips" role="group" aria-label="Operations"><button type="button" class="chip" data-op="a">What does Wen work on?</button><button type="button" class="chip" data-op="b">Who works on Fulmar?</button><button type="button" class="chip" data-op="add">Post Bea to Fulmar</button><button type="button" class="chip" data-op="crash">Post Jonah to Fulmar, crash halfway</button><button type="button" class="chip" data-op="idx">Index the list inside each person</button></div><ol class="oplog" role="log" aria-label="What happened"></ol></div></div>';
      function reset() { link = T.postings.map(function (p) { return [p.crew_id, p.ferry_id]; }); back = link.slice(); idx = false; log = []; }
      function fName(l) { return l.map(function (x) { return by(fer, x[1]).name; }).join(', ') || 'nothing'; }
      function cName(l) { return l.map(function (x) { return by(crew, x[0]).name.split(' ')[0]; }).join(', '); }
      function say(ok, t) { log.unshift([ok, t]); log = log.slice(0, 6); }
      function has(l, c, f) { return l.some(function (x) { return x[0] === c && x[1] === f; }); }
      function render() {
        var h = '';
        if (s.lay === 'join') h = ui.table(link.map(function (x) { return { crew_id: x[0], ferry_id: x[1] }; }), null, { caption: 'postings (index on crew_id, index on ferry_id)' });
        else {
          h = '<pre class="code" tabindex="0">' + ui.esc(crew.map(function (c) { return '{ name: "' + c.name + '", ferry_ids: [' + link.filter(function (x) { return x[0] === c.id; }).map(function (x) { return x[1]; }).join(', ') + '] }'; }).join('\n')) + (s.lay === 'both' ? '\n\n' + ui.esc(fer.map(function (f) { return '{ name: "' + f.name + '", crew_ids: [' + back.filter(function (x) { return x[1] === f.id; }).map(function (x) { return x[0]; }).join(', ') + '] }'; }).join('\n')) : '') + '</pre>';
        }
        $(b, '[data-st]').innerHTML = h; $(b, '[data-op="idx"]').hidden = s.lay !== 'one';
        $(b, '.oplog').innerHTML = log.map(function (l) { return '<li>' + (l[0] ? ui.icon.ok : ui.icon.no) + '<span>' + l[1] + '</span></li>'; }).join('') || '<li class="none">Pick something to do.</li>';
      }
      ui.on(b, 'click', '[data-op]', function (x) {
        var op = x.getAttribute('data-op'), l = s.lay;
        if (op === 'a') { var w = link.filter(function (p) { return p[0] === 3; }); say(true, 'Wen works on ' + fName(w) + '. ' + (l === 'join' ? 'Index on crew_id: read ' + w.length + ' rows.' : 'Read 1 document.')); }
        if (op === 'b') {
          var src = l === 'both' ? back : link, f = src.filter(function (p) { return p[1] === 2; }), other = l === 'both' && link.filter(function (p) { return p[1] === 2; });
          if (l === 'both' && other.length !== f.length) say(false, 'Fulmar lists ' + cName(f) + '. But ' + other.length + ' people list Fulmar. Two copies of one fact now disagree.');
          else say(true, cName(f) + '. ' + (l === 'join' ? 'Index on ferry_id: read ' + f.length + ' rows.' : l === 'both' ? 'Read 1 document.' : idx ? 'Index on values inside the list: read ' + f.length + ' documents.' : 'Read all ' + crew.length + ' people to find ' + f.length + '. Fine for 8, not for 8 million.'));
        }
        if (op === 'add' || op === 'crash') {
          var c = op === 'add' ? 8 : 7, n = op === 'add' ? 'Bea' : 'Jonah';
          if (has(link, c, 2)) say(true, n + ' is already posted to Fulmar.');
          else if (l === 'both') { link.push([c, 2]); if (op === 'add') { back.push([c, 2]); say(true, '2 documents written: ' + n + ' and Fulmar.'); } else say(false, 'Wrote ' + n + ', then crashed before writing Fulmar. Now ask who works on Fulmar.'); }
          else if (op === 'crash') say(true, 'Crashed before the single write finished. The link is either there or not, never half there.');
          else { link.push([c, 2]); say(true, '1 write. The link lives in one place.'); }
        }
        if (op === 'idx') { idx = true; say(true, 'A secondary index now maps each ferry ID to the people whose list contains it. The database keeps it up to date for you.'); }
        render();
      });
      ui.bind(b, s, function () { reset(); render(); }); reset(); render();
    });
  };

  /* ---------- Sheet 5: name the shape ---------- */
  rigs.shapes = function (host) {
    var Q = [
      { t: 'A ferry and its three or four safety drills this month. You always show them with the ferry.', a: 'few', w: { one: 'Each drill belongs to one ferry, yes, but the question is where to put them. There are few, and you load them together.', many: 'A drill is not shared between ferries, so nothing points both ways.', huge: 'Three or four a month is not a flood.' }, y: 'One-to-few. Nest them inside the ferry document.' },
      { t: 'Thousands of crew, each living at one of eight harbours.', a: 'one', w: { few: 'Nesting the harbour in each person copies it thousands of times.', many: 'Each person lives at one harbour, so only one side has many.', huge: 'The harbour list is short. It is the crew list that is long.' }, y: 'Many-to-one. Store the harbour once and keep its ID on each person.' },
      { t: 'Ferries and the harbours licensed to receive them. Each side can have several of the other.', a: 'many', w: { few: 'If you nest harbours in ferries, the same harbour appears in many documents.', one: 'A ferry can have several harbours, so one ID is not enough.', huge: 'Neither side is enormous here. The point is that both sides are plural.' }, y: 'Many-to-many. A join table, or lists of IDs with an index, so you can ask from either end.' },
      { t: 'A lighthouse and its light readings, one per second, for years.', a: 'huge', w: { few: 'That is 31 million readings a year inside one document.', one: 'It is many readings to one lighthouse, but think about how many before you nest anything.', many: 'A reading belongs to just one lighthouse.' }, y: 'One-to-many without limit. Separate records that point back to the lighthouse.' }
    ], O = [['few', 'Nest it'], ['one', 'One shared record, point to it by ID'], ['many', 'Links both ways'], ['huge', 'Separate records, too many to nest']];
    ui.rig(host, { title: 'Name the shape', todo: 'Decide how you would store each pair before reading on.', notice: 'Two things settle it: how many there are on each side, and whether the number can keep growing.' }, function (b) {
      var i = 0, right = 0, tries = 0;
      function render(fb, ok) {
        if (i >= Q.length) { b.innerHTML = ui.verdict(true, 'All four shapes named, ' + right + ' at the first try. These four cover nearly every relationship you will model.'); return; }
        b.innerHTML = '<p class="shape-q"><b>' + (i + 1) + ' of ' + Q.length + '.</b> ' + Q[i].t + '</p><div class="opts">' + O.map(function (o) { return '<button type="button" class="opt" data-o="' + o[0] + '"' + (ok ? ' disabled' : '') + '>' + o[1] + '</button>'; }).join('') + '</div><div role="status">' + (fb || '') + '</div>' + (ok ? '<button type="button" class="btn" data-n>' + (i === Q.length - 1 ? 'Finish' : 'Next pair') + '</button>' : '');
      }
      ui.on(b, 'click', '[data-o]', function (x) { var o = x.getAttribute('data-o'); if (o === Q[i].a) { if (!tries) right++; render(ui.verdict(true, Q[i].y), true); $(b, '[data-n]').focus({ preventScroll: true }); } else { tries++; render(ui.verdict(false, Q[i].w[o]), false); $(b, '[data-o="' + o + '"]').focus({ preventScroll: true }); } });
      ui.on(b, 'click', '[data-n]', function () { i++; tries = 0; render(); ui.onward(b); });
      render();
    });
  };

  /* ---------- Sheet 5: an order people choose ---------- */
  rigs.reorder = function (host) {
    ui.rig(host, { cls: 'wide', title: 'The pilot rearranges the round', todo: 'Drag the stops into a new order with a pen, finger or mouse, or use the arrows. Then press the stress button.', notice: 'Every method shows the same list. They differ in how many records each move touches.' }, function (b) {
      var s = { by: 'int' }, stops, writes, moves, warn;
      var M = { arr: 'IDs in one array', int: 'Position numbers', link: 'Each points to the next', frac: 'Fractions between neighbours' };
      b.innerHTML = '<div class="two"><div><ol class="stops" aria-label="Pilot round, in order"></ol><p class="vh" role="status" data-live></p></div><div>' + ui.seg('How the order is stored', 'by', Object.keys(M).map(function (k) { return [k, M[k]]; }), 'int') + '<div data-w></div><div class="row"><button type="button" class="btn quiet" data-stress>Insert at the same gap 60 times</button></div><div data-n aria-live="polite"></div></div></div>';
      function reset() { stops = ['Lantern Quay', 'Skerrin', 'Dunnage', 'Morrow Bay', 'Pell Haven', 'Stack Light'].map(function (n, i) { return { id: i + 1, n: n, f: i + 1 }; }); writes = { arr: 0, int: 0, link: 0, frac: 0 }; moves = 0; warn = ''; }
      function next(l) { var o = {}; l.forEach(function (x, i) { o[x.id] = l[i + 1] ? l[i + 1].id : 0; }); return o; }
      function move(from, to) {
        if (to < 0 || to >= stops.length || from === to) return;
        var before = stops.slice(), n0 = next(before), it = stops.splice(from, 1)[0]; stops.splice(to, 0, it);
        writes.arr += 1;
        stops.forEach(function (x, i) { if (before[i] !== x) writes.int++; });
        var n1 = next(stops); Object.keys(n1).forEach(function (k) { if (n0[k] !== n1[k]) writes.link++; });
        var lo = stops[to - 1] ? stops[to - 1].f : stops[to + 1].f - 1, hi = stops[to + 1] ? stops[to + 1].f : lo + 1, mid = (lo + hi) / 2;
        if (mid <= lo || mid >= hi) { stops.forEach(function (x, i) { x.f = i + 1; }); writes.frac += stops.length; warn = 'After about 50 inserts no number was left between those neighbours, so every row had to be renumbered. Real systems use text keys that can grow longer instead.'; } else { it.f = mid; writes.frac += 1; }
        moves++;
        $(b, '[data-live]').textContent = it.n + ' is now stop ' + (to + 1);
      }
      function key(x, i) { if (s.by === 'int') return 'position ' + (i + 1); if (s.by === 'arr') return 'id ' + x.id; if (s.by === 'link') return 'next: ' + (stops[i + 1] ? stops[i + 1].n : 'none'); var t = String(x.f); return 'key ' + (t.length > 18 ? t.slice(0, 17) + '…' : t); }
      function render() {
        $(b, '.stops').innerHTML = stops.map(function (x, i) { return '<li data-i="' + i + '"><span class="grip" aria-hidden="true"><svg viewBox="0 0 12 18" width="12" height="18"><path d="M2 3h8M2 9h8M2 15h8"/></svg></span><span class="s-n">' + x.n + '<small>' + key(x, i) + '</small></span><button type="button" class="mv" data-up="' + i + '" aria-label="Move ' + x.n + ' up"' + (i ? '' : ' disabled') + '><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 10L8 5L13 10"/></svg></button><button type="button" class="mv" data-dn="' + i + '" aria-label="Move ' + x.n + ' down"' + (i < stops.length - 1 ? '' : ' disabled') + '><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 6L8 11L13 6"/></svg></button></li>'; }).join('');
        $(b, '[data-w]').innerHTML = '<h4>Records written after ' + ui.plural(moves, 'move') + '</h4>' + ui.bars(Object.keys(M).map(function (k) { return { label: M[k], value: writes[k], text: String(writes[k]), cls: k === s.by ? 'on' : '' }; }), Math.max(6, writes.int, writes.link, writes.frac));
        var T0 = { arr: 'A JSON array already has an order. One document rewritten, and that is all.', int: 'Moving a stop pushes everything between its old and new place along by one.', link: 'At most three links change, but reading the list in order means hopping from row to row.', frac: 'The moved row gets a key halfway between its new neighbours. One row changes, until the halves get too small to write down.' };
        $(b, '[data-n]').innerHTML = '<p>' + T0[s.by] + '</p>' + (warn && s.by === 'frac' ? ui.verdict(false, warn) : '');
      }
      ui.on(b, 'click', '[data-up]', function (x) { var i = +x.getAttribute('data-up'); move(i, i - 1); render(); foc('data-up', i - 1); });
      ui.on(b, 'click', '[data-dn]', function (x) { var i = +x.getAttribute('data-dn'); move(i, i + 1); render(); foc('data-dn', i + 1); });
      function foc(a, i) { var n = $(b, '[' + a + '="' + i + '"]'); if (!n || n.disabled) n = $(b, 'li[data-i="' + i + '"] button:not([disabled])'); if (n) n.focus({ preventScroll: true }); }
      $(b, '[data-stress]').addEventListener('click', function () { warn = ''; for (var i = 0; i < 60; i++) move(stops.length - 1, 1); render(); });
      /* drag with any pointer; only the grip blocks scrolling for a finger */
      var drag = null, list = $(b, '.stops');
      list.addEventListener('pointerdown', function (e) {
        var g = e.target.closest('.grip') || (e.pointerType !== 'touch' && e.target.closest('.s-n')); if (!g || e.button) return;
        var li = g.closest('li'); e.preventDefault(); drag = { li: li, from: +li.getAttribute('data-i'), y: e.clientY, h: li.offsetHeight + 6, to: +li.getAttribute('data-i') };
        list.setPointerCapture(e.pointerId); li.classList.add('lift'); list.classList.add('dragging');
      });
      list.addEventListener('pointermove', function (e) {
        if (!drag) return; var dy = e.clientY - drag.y; drag.li.style.transform = 'translateY(' + dy + 'px)';
        drag.to = Math.max(0, Math.min(stops.length - 1, drag.from + Math.round(dy / drag.h)));
        $$(list, 'li').forEach(function (l, i) { if (l === drag.li) return; var m = i > drag.from && i <= drag.to ? -1 : i < drag.from && i >= drag.to ? 1 : 0; l.style.transform = m ? 'translateY(' + m * drag.h + 'px)' : ''; });
      });
      function drop(e) { if (!drag) return; var d = drag; drag = null; list.classList.remove('dragging'); if (e.type === 'pointerup') { warn = ''; move(d.from, d.to); } render(); }
      list.addEventListener('pointerup', drop); list.addEventListener('pointercancel', drop);
      ui.bind(b, s, render); reset(); render();
    });
  };

  /* ---------- Sheet 6: changing the shape of live data ---------- */
  rigs.draught = function (host) {
    ui.rig(host, { cls: 'wide', title: 'From feet in text to metres in numbers', todo: 'Harbour depths were saved as text like "31 ft". You want numbers in metres. Make the change both ways, and try saving a broken record in each.', notice: 'Someone always handles the old shape. The question is whether it is one migration or every program that reads.' }, function (b) {
      var s = { side: 'read', rows: 2 }, SZ = [1e3, 1e5, 1e7, 1e9], fix, col, filled, wrote, bad, log;
      var R = [['board', 'Tide board'], ['pilot', 'Pilot alerts'], ['bill', 'Harbour dues']];
      b.innerHTML = ui.seg('Who enforces the shape?', 'side', [['read', 'Nobody, until it is read'], ['write', 'The database, on every write']], 'read') + '<div data-b></div><div class="two"><div data-d></div><div data-o aria-live="polite"></div></div>';
      function reset() { fix = {}; col = false; filled = false; wrote = false; bad = false; log = null; }
      function docs() {
        var l = [{ name: 'Lantern Quay', depth: '31 ft' }, { name: 'Dunnage', depth: '24 ft' }, { name: 'Morrow Bay', depth: '13 ft' }];
        if (wrote) l.push({ name: 'Far Mole', depth_m: 6.5 }); if (bad) l.push({ name: 'Slip 9', dpeth_m: 'deep' }); return l;
      }
      /* the first two programs know only the old shape, the third was written for the new one */
      function reader(k) { var p = null; docs().forEach(function (d) { if (p) return; if (d.depth_m !== undefined) { if (!fix[k] && k !== 'bill') p = 'found no depth on ' + d.name; } else if (d.depth) { if (!fix[k] && k === 'bill') p = 'cannot do sums with "' + d.depth + '"'; } else p = 'hit ' + d.name + ', which has no depth at all'; }); return p; }
      function secs(n, per) { var t = n / per; return t < 1 ? 'under a second' : t < 120 ? 'about ' + Math.round(t) + ' seconds' : t < 7200 ? 'about ' + Math.round(t / 60) + ' minutes' : 'about ' + Math.round(t / 3600) + ' hours'; }
      function act(l) { return '<div class="chips" role="group" aria-label="Actions">' + l.map(function (a) { return '<button type="button" class="chip" data-a="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>'; }
      function render() {
        var B = $(b, '[data-b]'), Dv = $(b, '[data-d]'), O = $(b, '[data-o]');
        if (s.side === 'read') {
          B.innerHTML = act([['new', 'Start saving depth_m'], ['bad', 'Save a broken record']]);
          Dv.innerHTML = '<h4>What is stored</h4><pre class="code" tabindex="0">' + ui.esc(docs().map(function (d) { return ui.json(d); }).join('\n')) + '</pre>';
          O.innerHTML = '<h4>Programs that read it</h4>' + R.map(function (r) { var p = reader(r[0]); return '<div class="reader">' + ui.verdict(!p, '<b>' + r[1] + '</b> ' + (p ? p + '.' : 'works.')) + (fix[r[0]] ? '<span class="small">Reads both shapes.</span>' : '<button type="button" class="btn quiet" data-a="fix" data-r="' + r[0] + '">Teach it both shapes</button>') + '</div>'; }).join('') + (bad ? '<p>The broken record was accepted without a word. Teaching the readers both shapes does not save you from a third shape nobody planned.</p>' : '');
        } else {
          var n = SZ[s.rows];
          if (!$(B, '[data-name="rows"]')) B.innerHTML = ui.range('rows', 'Rows in the table', 0, 3, s.rows) + act([['col', 'Add an empty column'], ['fill', 'Fill in every row'], ['type', 'Change the old column type instead'], ['lazy', 'Fill it in when read'], ['bad', 'Save a broken record']]);
          ui.out(b, 'rows', ui.num(n));
          Dv.innerHTML = ui.table([['Lantern Quay', '31 ft', 9.4], ['Dunnage', '24 ft', 7.3], ['Morrow Bay', '13 ft', 4.0]].map(function (r) { var o = { name: r[0], depth: r[1] }; if (col) o.depth_m = filled ? r[2] : null; return o; }), null, { caption: 'harbours' });
          O.innerHTML = log || '<p>The table has one shape and the database knows it. To change the shape you run a <b>migration</b>.</p>';
        }
      }
      ui.on(b, 'click', '[data-a]', function (x) {
        var a = x.getAttribute('data-a'), n = SZ[s.rows], r = x.getAttribute('data-r');
        if (s.side === 'read') { if (a === 'new') wrote = true; if (a === 'bad') bad = true; if (a === 'fix') fix[r] = true; }
        else {
          if (a === 'col') { col = true; log = ui.code('ALTER TABLE harbours\n  ADD COLUMN depth_m numeric;') + ui.verdict(true, 'Done in moments, whatever the size. The database notes the new column and leaves the rows alone.'); }
          if (a === 'fill') { if (!col) log = ui.verdict(false, 'There is no depth_m column yet. Add it first.'); else { filled = true; log = ui.code('UPDATE harbours\n  SET depth_m = feet_to_metres(depth);') + ui.verdict(n < 1e6, ui.num(n) + ' rows rewritten, ' + secs(n, 30000) + ' at an assumed 30,000 a second. ' + (n < 1e6 ? 'Fine.' : 'Do it in small batches in the background, or use a tool built for this.')); } }
          if (a === 'type') log = ui.code('ALTER TABLE harbours\n  ALTER COLUMN depth TYPE numeric\n  USING feet_to_metres(depth);') + ui.verdict(n < 1e6, 'Changing a type usually copies the entire table: ' + secs(n, 60000) + ' for ' + ui.num(n) + ' rows at an assumed 60,000 a second, often with writers waiting.');
          if (a === 'lazy') { if (!col) log = ui.verdict(false, 'Add the empty column first.'); else log = ui.code('// in the one place that loads a harbour\nconst depth =\n  row.depth_m ?? feetToMetres(row.depth);') + ui.verdict(true, 'No big rewrite. New rows get metres, old rows are converted as they are read. You borrowed the document trick inside a relational database.'); }
          if (a === 'bad') log = ui.code("INSERT INTO harbours (name, dpeth_m)\nVALUES ('Slip 9', 'deep');") + ui.verdict(true, 'Refused: there is no column dpeth_m. The mistake surfaces in front of the person who made it.');
        }
        render(); var f = $(b, r ? '[data-r="' + r + '"]' : '[data-a="' + a + '"]'); if (f) f.focus({ preventScroll: true });
      });
      ui.bind(b, s, function (k) { if (k === 'side') { reset(); $(b, '[data-b]').innerHTML = ''; } else log = null; render(); }); reset(); render();
    });
  };

  /* ---------- Sheet 7: star, snowflake, one big table ---------- */
  function warehouse() {
    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], fair = { '2026-03-07': 'fair day' };
    var W = { dim_harbour: [], dim_island: [], dim_goods: [], dim_category: [], dim_date: [], dim_ferry: [], fact_landing: [] };
    T.islands.forEach(function (i) { W.dim_island.push({ island_key: i.id, island: i.name, district: i.district || 'outlying' }); });
    T.ports.forEach(function (p) { var i = W.dim_island[p.island_id - 1]; W.dim_harbour.push({ harbour_key: p.id, harbour: p.name, island_key: i.island_key, island: i.island, district: i.district }); });
    var cats = []; T.goods.forEach(function (g) { if (cats.indexOf(g.category) < 0) { cats.push(g.category); W.dim_category.push({ category_key: cats.length, category: g.category }); } W.dim_goods.push({ goods_key: g.id, goods: g.name, category_key: cats.indexOf(g.category) + 1, category: g.category }); });
    T.ferries.forEach(function (f) { W.dim_ferry.push({ ferry_key: f.id, ferry: f.name, built: f.built }); });
    var dates = []; T.voyages.forEach(function (v) { if (dates.indexOf(v.sailed) < 0) { dates.push(v.sailed); W.dim_date.push({ date_key: dates.length, day: v.sailed, weekday: DAYS[new Date(v.sailed + 'T12:00:00Z').getUTCDay()], holiday: fair[v.sailed] || 'ordinary day' }); } });
    T.cargo.forEach(function (c) { var v = by(T.voyages, c.voyage_id), r = by(T.runs, v.run_id); W.fact_landing.push({ landing_id: c.id, date_key: dates.indexOf(v.sailed) + 1, harbour_key: r.to_port, goods_key: c.goods_id, ferry_key: r.ferry_id, crates: c.crates, freight: c.crates * (c.goods_id === 6 ? 9 : 4) }); });
    W.landing_obt = W.fact_landing.map(function (f) { var h = W.dim_harbour[f.harbour_key - 1], g = W.dim_goods[f.goods_key - 1], d = W.dim_date[f.date_key - 1], y = W.dim_ferry[f.ferry_key - 1]; return { landing_id: f.landing_id, day: d.day, weekday: d.weekday, holiday: d.holiday, harbour: h.harbour, island: h.island, district: h.district, goods: g.goods, category: g.category, ferry: y.ferry, built: y.built, crates: f.crates, freight: f.freight }; });
    return W;
  }
  rigs.star = function (host) {
    var W = warehouse();
    var ATT = { harbour: ['Harbour', 'dim_harbour'], island: ['Island', 'dim_harbour', 'dim_island'], district: ['District', 'dim_harbour', 'dim_island'], goods: ['Goods', 'dim_goods'], category: ['Goods category', 'dim_goods', 'dim_category'], ferry: ['Ferry', 'dim_ferry'], weekday: ['Weekday', 'dim_date'], holiday: ['Fair day or not', 'dim_date'] };
    var KEY = { dim_harbour: 'harbour_key', dim_goods: 'goods_key', dim_ferry: 'ferry_key', dim_date: 'date_key', dim_island: 'island_key', dim_category: 'category_key' }, AL = { dim_harbour: 'h', dim_goods: 'g', dim_ferry: 'y', dim_date: 'd', dim_island: 'i', dim_category: 'k' };
    ui.rig(host, { cls: 'wide', title: 'The counting house', todo: 'Choose what to break the totals down by. Then switch the layout and compare the SQL.', notice: 'The numbers never change. Only the number of joins and the amount of repeated text do.' }, function (b) {
      var s = { lay: 'star', one: 'district', two: 'category', sum: 'crates' }, used = [];
      var opt = function (v, none) { return (none ? '<option value="">nothing else</option>' : '') + Object.keys(ATT).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + ATT[k][0] + '</option>'; }).join(''); }, i1 = ui.id(), i2 = ui.id(), i3 = ui.id();
      b.innerHTML = '<div class="picks"><div><label for="' + i3 + '">Add up</label><select id="' + i3 + '" data-name="sum"><option value="crates">Crates landed</option><option value="freight">Freight charged</option></select></div><div><label for="' + i1 + '">by</label><select id="' + i1 + '" data-name="one">' + opt(s.one) + '</select></div><div><label for="' + i2 + '">and by</label><select id="' + i2 + '" data-name="two">' + opt(s.two, true) + '</select></div></div>' + ui.seg('Layout', 'lay', [['star', 'Star'], ['snow', 'Snowflake'], ['obt', 'One big table']], 'star') + '<div class="starmap"></div><div class="two"><div data-sql></div><div data-res aria-live="polite"></div></div>';
      function sql() {
        var at = [s.one], us = []; if (s.two && s.two !== s.one) at.push(s.two);
        if (s.lay === 'obt') return { used: ['landing_obt'], q: 'SELECT ' + at.join(', ') + ',\n  sum(' + s.sum + ') AS total\nFROM landing_obt\nGROUP BY ' + at.join(', ') + '\nORDER BY total DESC;' };
        var cols = [], j = '';
        at.forEach(function (a) {
          var d = ATT[a][1], sub = s.lay === 'snow' && ATT[a][2];
          if (us.indexOf(d) < 0) { us.push(d); j += '\nJOIN ' + d + ' ' + AL[d] + '\n  ON ' + AL[d] + '.' + KEY[d] + ' = f.' + KEY[d]; }
          if (sub && us.indexOf(sub) < 0) { us.push(sub); j += '\nJOIN ' + sub + ' ' + AL[sub] + '\n  ON ' + AL[sub] + '.' + KEY[sub] + ' = ' + AL[d] + '.' + KEY[sub]; }
          cols.push(AL[sub || d] + '.' + a);
        });
        return { used: us, q: 'SELECT ' + cols.join(', ') + ',\n  sum(f.' + s.sum + ') AS total\nFROM fact_landing f' + j + '\nGROUP BY ' + cols.join(', ') + '\nORDER BY total DESC;' };
      }
      function cells() {
        var n = W.fact_landing.length, c = n * 7, sn = s.lay === 'snow'; if (s.lay === 'obt') return n * 13;
        return c + 8 * (sn ? 3 : 5) + 6 * (sn ? 3 : 4) + 4 * 3 + W.dim_date.length * 4 + (sn ? 5 * 3 + W.dim_category.length * 2 : 0);
      }
      function node(x, y, t, on, w, sub) { var f = t.indexOf('dim'); return '<g class="' + (on ? 'on' : '') + (f ? ' fact' : '') + '"><rect x="' + (x - w / 2) + '" y="' + (y - (sub ? 26 : 19)) + '" width="' + w + '" height="' + (sub ? 52 : 38) + '" rx="' + (f ? 3 : 19) + '"/><text x="' + x + '" y="' + (y + (sub ? -3 : 5)) + '" text-anchor="middle">' + t + '</text>' + (sub ? '<text class="s" x="' + x + '" y="' + (y + 16) + '" text-anchor="middle">' + sub + '</text>' : '') + '</g>'; }
      function map() {
        var el = $(b, '.starmap'), w = el.clientWidth, small = w < 560, h = small ? 330 : 250, cx = small ? w * 0.4 : w * 0.45, cy = h / 2;
        if (s.lay === 'obt') { el.innerHTML = '<svg width="' + w + '" height="80" aria-hidden="true">' + node(w / 2, 40, 'landing_obt', true, Math.min(w - 20, 420), small ? 'every name copied into every row' : 'every fact, with every name copied into it') + '</svg>'; return; }
        var P = small ? { dim_date: [w * 0.22, 36], dim_harbour: [w * 0.74, 36], dim_ferry: [w * 0.22, h - 36], dim_goods: [w * 0.74, h - 36], dim_island: [w * 0.8, 106], dim_category: [w * 0.8, h - 106] } : { dim_date: [w * 0.14, 40], dim_harbour: [w * 0.66, 40], dim_ferry: [w * 0.14, h - 40], dim_goods: [w * 0.66, h - 40], dim_island: [w * 0.9, 40], dim_category: [w * 0.9, h - 40] };
        var ln = '', nd = '';
        Object.keys(P).forEach(function (k) { var sub = k === 'dim_island' || k === 'dim_category'; if (sub && s.lay !== 'snow') return; var par = k === 'dim_island' ? P.dim_harbour : k === 'dim_category' ? P.dim_goods : [cx, cy], on = used.indexOf(k) >= 0; ln += '<line class="' + (on ? 'on' : '') + '" x1="' + P[k][0] + '" y1="' + P[k][1] + '" x2="' + par[0] + '" y2="' + par[1] + '"/>'; nd += node(P[k][0], P[k][1], k, on, small ? 124 : 138); });
        el.innerHTML = '<svg width="' + w + '" height="' + h + '" aria-hidden="true">' + ln + node(cx, cy, 'fact_landing', true, small ? 140 : 200, small ? '' : W.fact_landing.length + ' landings') + nd + '</svg>';
      }
      function render() {
        var q = sql(), r = CR.engines.sql.run(q.q, { tables: W }); used = q.used; map();
        $(b, '[data-sql]').innerHTML = ui.code(q.q) + ui.bars([{ label: 'Joins', value: r.stats.joins / 4, text: String(r.stats.joins) }, { label: 'Values stored in all', value: cells() / 320, text: ui.num(cells()) }], 1);
        $(b, '[data-res]').innerHTML = ui.table(r.rows, r.cols, { caption: 'Answer, computed from ' + W.fact_landing.length + ' landings' });
      }
      b.addEventListener('change', function (e) { var k = e.target.getAttribute('data-name'); if (e.target.tagName === 'SELECT') { s[k] = e.target.value; render(); } });
      ui.bind(b, s, render); ui.sized($(b, '.starmap'), map); render();
    });
  };
})();
