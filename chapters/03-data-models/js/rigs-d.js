/* Working insets for sheets 13 to 15: events, matrices, and the final commissions. */
(function () {
  'use strict';
  var CR = window.CR, ui = CR.ui, rigs = CR.rigs, T = CR.data.tables, by = CR.data.by;
  var $ = ui.$, $$ = ui.$$;

  /* ---------- Sheet 13: the warehouse ledger ---------- */
  var GOODS = ['seed potatoes', 'lamp oil', 'wool'];
  function text(e) {
    switch (e.type) {
      case 'CratesReceived': return e.qty + ' crates of ' + e.goods + ' received from ' + e.by;
      case 'CratesShipped': return e.qty + ' crates of ' + e.goods + ' shipped to ' + e.by;
      case 'CratesCondemned': return e.qty + ' crates of ' + e.goods + ' condemned: ' + e.why;
      case 'ReceiptReversed': return 'receipt ' + e.of + ' reversed: ' + e.qty + ' crates of ' + e.goods + ' never arrived';
    }
  }
  function stockOf(log, bug) {
    var s = {}, neg = null; GOODS.forEach(function (g) { s[g] = 0; });
    log.forEach(function (e) { if (e.type === 'CratesReceived') s[e.goods] += e.qty; if (e.type === 'CratesShipped' || e.type === 'ReceiptReversed' || (e.type === 'CratesCondemned' && !bug)) s[e.goods] -= e.qty; if (s[e.goods] < 0 && !neg) neg = e; });
    return { s: s, neg: neg };
  }
  rigs.ledger = function (host) {
    ui.rig(host, { cls: 'wide', title: 'The Dunnage warehouse', todo: 'Send some commands, including one that should be refused. Find the bug in the stock view, fix it and rebuild. Then build a view nobody planned.', notice: 'The log never changes behind you. Views are disposable: you can throw one away and get it back.' }, function (b) {
      var s = { cmd: 'ship', goods: 'seed potatoes', qty: 10 }, log, fixed, at, busy, msg, shuffled, queue;
      var i1 = ui.id();
      b.innerHTML = '<div class="ledger"><div><h4>1. Send a command</h4>' + ui.seg('<span class="vh">Command</span>', 'cmd', [['receive', 'Receive'], ['ship', 'Ship'], ['condemn', 'Condemn'], ['reverse', 'Undo last receipt']], 'ship') + '<div class="ctl"><div class="picks"><div><label for="' + i1 + '">Goods</label><select id="' + i1 + '" data-sel="goods">' + GOODS.map(function (g) { return '<option>' + g + '</option>'; }).join('') + '</select></div></div>' + ui.range('qty', 'Crates', 5, 80, 10, 5) + '</div><button type="button" class="btn" data-go>Send command</button><div data-m role="status"></div></div>' +
        '<div><h4>2. The event log <span class="small">append only</span></h4><ol class="evlog" tabindex="0" aria-label="Event log"></ol><div class="row"><button type="button" class="btn quiet" data-burst>40 crates arrive at once</button><button type="button" class="btn quiet" data-shuf>Replay in the wrong order</button></div></div>' +
        '<div><h4>3. Views worked out from it</h4><div data-v></div><div class="row"><button type="button" class="btn quiet" data-fix>Fix the bug and rebuild</button><button type="button" class="btn quiet" data-new>Build a new view: busiest contacts</button></div></div></div>';
      function ev(type, goods, qty, who, why, of) { return { n: 0, type: type, goods: goods, qty: qty, by: who, why: why, of: of }; }
      function push(e) { e.n = log.length + 1; e.t = 8 * 60 + e.n * 7; log.push(e); }
      function reset() { log = []; fixed = false; busy = false; msg = ''; shuffled = false; queue = 0; [ev('CratesReceived', 'seed potatoes', 40, 'Harrow & Daughters'), ev('CratesReceived', 'lamp oil', 20, 'Wick & Tallow'), ev('CratesShipped', 'seed potatoes', 15, 'Morrow Bay'), ev('CratesCondemned', 'seed potatoes', 10, 'the store', 'damp')].forEach(push); at = log.length; }
      function clock(t) { return ('0' + Math.floor(t / 60) % 24).slice(-2) + ':' + ('0' + t % 60).slice(-2); }
      function order(l) { if (!shuffled) return l; return l.filter(function (e) { return e.type !== 'CratesReceived'; }).concat(l.filter(function (e) { return e.type === 'CratesReceived'; })); }
      function views() {
        var seen = order(log.slice(0, at)), v = stockOf(seen, !fixed), lost = {}, tot = 0; seen.forEach(function (e) { if (e.type === 'CratesCondemned') { lost[e.why] = (lost[e.why] || 0) + e.qty; tot += e.qty; } });
        var h = (at < log.length ? '<p class="lag">Views have read ' + at + ' of ' + log.length + ' events and are catching up.</p>' : '');
        h += '<div class="view"><h5>Stock on the shelf</h5>' + ui.bars(GOODS.map(function (g) { return { label: g, value: Math.max(0, v.s[g]), text: String(v.s[g]) }; }), Math.max(60, v.s[GOODS[0]], v.s[GOODS[1]], v.s[GOODS[2]])) + '<p class="small">' + (fixed ? 'Code version 2: condemned crates leave the shelf.' : 'Code version 1. Something about the condemned crates is off.') + '</p></div>';
        if (shuffled && v.neg) h += ui.verdict(false, 'Halfway through the replay, ' + v.neg.goods + ' went below zero: it was shipped before it arrived. Every view must read the log in the same order.');
        h += '<div class="view"><h5>Losses, for the insurer</h5><p>' + (tot ? Object.keys(lost).map(function (k) { return ui.plural(lost[k], 'crate') + ' lost to ' + k; }).join(', ') + '.' : 'None.') + '</p></div>';
        if (busy) { var c = {}; seen.forEach(function (e) { if (e.by && e.type !== 'CratesCondemned') c[e.by] = (c[e.by] || 0) + e.qty; }); h += '<div class="view"><h5>Busiest contacts</h5>' + ui.table(Object.keys(c).sort(function (x, y) { return c[y] - c[x]; }).map(function (k) { return { contact: k, crates: c[k] }; })) + '<p class="small">Built today from events recorded before anyone asked for it.</p></div>'; }
        $(b, '[data-v]').innerHTML = h;
      }
      function render() {
        ui.out(b, 'qty', String(s.qty));
        var tail = log.slice(-30); $(b, '.evlog').innerHTML = (log.length > 30 ? '<li class="more">' + (log.length - 30) + ' earlier events</li>' : '') + tail.map(function (e) { return '<li class="' + (e.n <= at ? '' : 'unread') + '"><span>' + e.n + '</span><div><b>' + e.type + '</b><small>' + clock(e.t) + ', ' + ui.esc(text(e)) + '</small></div></li>'; }).join('');
        var l = $(b, '.evlog'); l.scrollTop = l.scrollHeight; $(b, '[data-m]').innerHTML = msg; $(b, '[data-fix]').disabled = fixed; $(b, '[data-new]').disabled = busy; $(b, '[data-shuf]').textContent = shuffled ? 'Replay in log order' : 'Replay in the wrong order'; views();
      }
      function catchUp(all) {
        if (all || ui.reduced()) { at = log.length; render(); return; }
        clearInterval(host._t); host._t = setInterval(function () { if (!host.isConnected) { clearInterval(host._t); return; } if (document.hidden) return; at = Math.min(log.length, at + 3); render(); if (at >= log.length) clearInterval(host._t); }, 170);
      }
      host._off = function () { clearInterval(host._t); };
      $(b, '[data-go]').addEventListener('click', function () {
        clearInterval(host._t); at = log.length; var have = stockOf(log, false).s[s.goods], q = s.qty;
        if (s.cmd === 'reverse') {
          var r = null; log.forEach(function (e) { if (e.type === 'CratesReceived' && !log.some(function (x) { return x.of === e.n; })) r = e; });
          if (!r) msg = ui.verdict(false, 'Refused: there is no receipt left to reverse. Nothing was logged.');
          else if (stockOf(log, false).s[r.goods] < r.qty) msg = ui.verdict(false, 'Refused: some of those crates have already left the store. Nothing was logged.');
          else { push(ev('ReceiptReversed', r.goods, r.qty, r.by, '', r.n)); msg = ui.verdict(true, 'The old receipt stays in the log. A new event cancels its effect, and the views correct themselves.'); }
        } else if (s.cmd === 'receive') { push(ev('CratesReceived', s.goods, q, { 'seed potatoes': 'Harrow & Daughters', 'lamp oil': 'Wick & Tallow', wool: 'Loom House' }[s.goods])); msg = ui.verdict(true, 'Checked and accepted. It is now a fact, so it goes in the log.'); }
        else if (q > have) msg = ui.verdict(false, 'Refused: only ' + have + ' crates of ' + s.goods + ' are really there. A command can be turned down. Nothing was logged.');
        else { push(s.cmd === 'ship' ? ev('CratesShipped', s.goods, q, 'Morrow Bay') : ev('CratesCondemned', s.goods, q, 'the store', q > 20 ? 'blight' : 'damp')); msg = ui.verdict(true, 'Checked against the stock, accepted, and recorded in the past tense.'); }
        at = log.length; render();
      });
      $(b, '[data-burst]').addEventListener('click', function () { for (var i = 0; i < 40; i++) push(ev('CratesReceived', GOODS[i % 3], 1, ['Harrow & Daughters', 'Wick & Tallow', 'Loom House'][i % 3])); msg = '<p>Appending is quick, so the log took all 40 at once. The views follow at their own pace.</p>'; render(); catchUp(); });
      $(b, '[data-shuf]').addEventListener('click', function () { shuffled = !shuffled; at = log.length; render(); });
      $(b, '[data-fix]').addEventListener('click', function () { fixed = true; at = 0; msg = '<p>Old view deleted. Reading the log again from event 1 with the corrected code.</p>'; render(); catchUp(); });
      $(b, '[data-new]').addEventListener('click', function () { busy = true; at = log.length; render(); });
      b.addEventListener('change', function (e) { if (e.target.getAttribute('data-sel')) s.goods = e.target.value; });
      ui.bind(b, s, function () { ui.out(b, 'qty', String(s.qty)); }); reset(); render();
    });
  };

  /* ---------- Sheet 13: three traps ---------- */
  rigs.hazards = function (host) {
    ui.rig(host, { cls: 'wide', title: 'Three rocks just below the surface', todo: 'For each trap, rebuild the view first and see what goes wrong. Then switch on the fix and rebuild again.', notice: 'No fix goes back and edits an old event. Each one is a decision made beforehand: what an event should carry, or which code may react to it.' }, function (b) {
      var s = { h: 'mail' }, fix, n, rate, mails, key;
      function reset() { fix = false; n = 0; rate = 1.2; mails = 3; key = true; }
      b.innerHTML = ui.seg('Trap', 'h', [['mail', 'Side effects'], ['rate', 'Outside facts'], ['gdpr', 'Personal data']], 'mail') + '<div data-o></div>';
      var D = {
        rate: ['The event says that 50 crates were landed. The view shows the duty owed, and asks the customs office for today’s duty per crate.', 'Store the duty inside the event'],
        gdpr: ['Tobias asks you to delete his data. The log is shared by everyone and may never be edited.', 'Encrypt his details with his own key'],
        mail: ['The view also emails each customer as it handles their event. Three events, three emails.', 'Send email only for events seen for the first time']
      };
      function render() {
        var d = D[s.h], o = '', done = '';
        if (s.h === 'rate') { var used = fix ? 1.2 : rate; o = ui.code('{ type: "CratesLanded", crates: 50' + (fix ? ',\n  duty_per_crate: 1.2' : '') + ' }') + ui.bars([{ label: 'Bill shown, first time', value: 60, text: '60.00 crowns' }, { label: n ? 'Bill shown after rebuild ' + n : 'Not rebuilt yet', value: n ? 50 * used : 0, text: n ? (50 * used).toFixed(2) + ' crowns' : '' }], 90); if (n) done = fix ? ui.verdict(true, 'Same events, same code, same answer. Processing is <b>deterministic</b> again. Looking up what the duty was on that date would also do.') : ui.verdict(false, 'The duty changed, so rebuilding changed a bill that was already paid.'); }
        if (s.h === 'gdpr') { o = ui.code('{ type: "CratesReceived", qty: 12, from: ' + (fix ? '"x9f2 71aa 0c4e"' : '"Tobias Quill, 4 Net Loft"') + ' }' + (fix ? '\n\nkeys: { customer_2: ' + (key ? '"k-58c1"' : '(destroyed)') + ' }' : '')) + '<div class="view"><h5>Contact list, rebuilt ' + ui.plural(n, 'time') + '</h5><p>' + (!fix ? 'Tobias Quill, 4 Net Loft' : key ? 'Tobias Quill, 4 Net Loft (unlocked with his key)' : 'Customer 2, details unreadable') + '</p></div>'; if (n || !key) done = !fix ? ui.verdict(false, 'You deleted him from the view, and the rebuild brought him straight back from the log.') : key ? ui.verdict(true, 'Readable for now. Next, destroy his key.') : ui.verdict(true, 'The event is still there and still counts 12 crates, but nobody can read whose they were. This is <b>crypto-shredding</b>. The price: any view that needed his name can no longer be rebuilt in full.'); }
        if (s.h === 'mail') { o = ui.code(fix ? "if (event.n > lastEmailed) {\n  sendEmail(event.customer);\n  lastEmailed = event.n;\n}" : 'sendEmail(event.customer);') + ui.bars([{ label: 'Emails customers have received', value: mails, text: String(mails) }], 15); if (n) done = fix ? ui.verdict(true, 'The view was rebuilt and nobody was written to twice.') : ui.verdict(false, 'Each rebuild wrote to all three customers again.'); }
        $(b, '[data-o]').innerHTML = '<p>' + d[0] + '</p>' + o + '<div class="row"><button type="button" class="btn" data-re>Rebuild the view</button><button type="button" class="btn quiet" data-fx aria-pressed="' + fix + '">' + (fix ? 'Remove the fix' : d[1]) + '</button>' + (s.h === 'gdpr' && fix ? '<button type="button" class="btn quiet" data-key' + (key ? '' : ' disabled') + '>Destroy his key</button>' : '') + '</div><div role="status">' + done + '</div>';
      }
      ui.on(b, 'click', '[data-re]', function () { n++; rate = [1.35, 1.08, 1.62][n % 3]; if (s.h === 'mail' && !fix) mails += 3; render(); $(b, '[data-re]').focus({ preventScroll: true }); });
      ui.on(b, 'click', '[data-fx]', function () { var f = !fix, m = mails; reset(); fix = f; if (s.h === 'mail' && f) mails = m; render(); $(b, '[data-fx]').focus({ preventScroll: true }); });
      ui.on(b, 'click', '[data-key]', function () { key = false; render(); });
      ui.bind(b, s, function () { reset(); render(); }); reset(); render();
    });
  };

  /* ---------- Sheet 14: wrangling ---------- */
  rigs.wrangle = function (host) {
    ui.rig(host, { cls: 'wide wrangler', title: 'From cargo rows to a grid of numbers', todo: 'Apply the steps one at a time and read the table after each. Finish by asking which harbours trade alike.', notice: 'Nobody wrote the whole query first. Each step looks at the last result, which is how data scientists work.' }, function (b) {
      var st = 0, gs = T.goods.map(function (g) { return g.name; });
      var raw = T.cargo.map(function (c) { var v = by(T.voyages, c.voyage_id); return { run_id: v.run_id, goods_id: c.goods_id, crates: c.crates }; });
      var merged = raw.map(function (r) { return { harbour: by(T.ports, by(T.runs, r.run_id).to_port).name, goods: by(T.goods, r.goods_id).name, crates: r.crates }; });
      var agg = []; merged.forEach(function (r) { var f = agg.filter(function (x) { return x.harbour === r.harbour && x.goods === r.goods; })[0]; if (f) f.crates += r.crates; else agg.push({ harbour: r.harbour, goods: r.goods, crates: r.crates }); });
      var hs = T.ports.map(function (p) { return p.name; }).filter(function (h) { return agg.some(function (a) { return a.harbour === h; }); });
      var piv = hs.map(function (h) { var o = { harbour: h }; gs.forEach(function (g) { var f = agg.filter(function (a) { return a.harbour === h && a.goods === g; })[0]; o[g] = f ? f.crates : null; }); return o; });
      function cos(a, c) { var d = 0, x = 0, y = 0; gs.forEach(function (g) { var p = a[g] || 0, q = c[g] || 0; d += p * q; x += p * p; y += q * q; }); return d / Math.sqrt(x * y); }
      var S = [
        { n: 'Start', c: 'cargo = pd.read_csv("cargo.csv")', t: 'Looks like any table: ' + raw.length + ' rows of IDs. The code is Python with the pandas library, slightly shortened.', v: function () { return ui.table(raw, null, { max: 6 }); } },
        { n: 'Merge', c: 'cargo = (cargo.merge(runs)\n    .merge(ports).merge(goods))', t: 'What SQL calls a join, DataFrames call a merge.', v: function () { return ui.table(merged, null, { max: 6 }); } },
        { n: 'Group', c: 'cargo = cargo.groupby(\n    ["harbour", "goods"],\n    as_index=False)["crates"].sum()', t: 'Still one fact per row, like GROUP BY.', v: function () { return ui.table(agg, null, { max: 6 }); } },
        { n: 'Pivot', c: 'grid = cargo.pivot(\n    index="harbour",\n    columns="goods", values="crates")', t: 'Now each kind of goods is a column. With 50,000 kinds this would never fit a normal table. Most cells are blank, so it is a sparse matrix, and that is fine.', v: function () { return heat(false); } },
        { n: 'Fill', c: 'grid = grid.fillna(0)', t: 'Blanks become zeros. It is all numbers now, ready for linear algebra.', v: function () { return heat(true); } },
        { n: 'Compare', c: 'likeness = cosine_similarity(grid)', t: '', v: sim }
      ];
      function heat(fill) { return '<div class="tbl" tabindex="0" role="region" aria-label="Harbours by goods"><table class="mx heat"><thead><tr><th scope="col">harbour</th>' + gs.map(function (g) { return '<th scope="col">' + g + '</th>'; }).join('') + '</tr></thead><tbody>' + piv.map(function (r) { return '<tr><th scope="row">' + r.harbour + '</th>' + gs.map(function (g) { var x = r[g]; return '<td style="--v:' + ((x || 0) / 60).toFixed(2) + '">' + (x === null ? (fill ? '0' : '<i class="nil">blank</i>') : x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
      function sim() {
        var best = [0]; piv.forEach(function (a, i) { piv.forEach(function (c, j) { if (j > i) { var x = cos(a, c); if (x > best[0]) best = [x, a.harbour, c.harbour]; } }); });
        S[5].t = '1 means the same mix of goods, 0 means nothing in common. ' + best[1] + ' and ' + best[2] + ' are the most alike at ' + best[0].toFixed(2) + '. The same sum, on people and products, is the start of a recommendation system.';
        return '<div class="tbl" tabindex="0" role="region" aria-label="Likeness between harbours"><table class="mx heat"><thead><tr><th scope="col"></th>' + piv.map(function (r) { return '<th scope="col">' + r.harbour + '</th>'; }).join('') + '</tr></thead><tbody>' + piv.map(function (a) { return '<tr><th scope="row">' + a.harbour + '</th>' + piv.map(function (c) { var x = cos(a, c); return '<td style="--v:' + x.toFixed(2) + '">' + x.toFixed(2) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      }
      b.innerHTML = '<ol class="steps"></ol><div data-c></div><div data-v aria-live="polite"></div><div class="row"><button type="button" class="btn" data-nx>Next step</button><button type="button" class="btn quiet" data-pv>Undo a step</button></div>';
      function render() {
        $(b, '.steps').innerHTML = S.map(function (x, i) { return '<li><button type="button" class="chip" data-i="' + i + '" aria-pressed="' + (i === st) + '">' + x.n + '</button></li>'; }).join('');
        var v = S[st].v(); $(b, '[data-c]').innerHTML = ui.code(S.slice(0, st + 1).map(function (x) { return x.c; }).join('\n')); $(b, '[data-v]').innerHTML = '<p>' + S[st].t + '</p>' + v; $(b, '[data-nx]').disabled = st === S.length - 1; $(b, '[data-pv]').disabled = st === 0;
      }
      $(b, '[data-nx]').addEventListener('click', function () { st++; render(); }); $(b, '[data-pv]').addEventListener('click', function () { st--; render(); });
      ui.on(b, 'click', '[data-i]', function (x) { st = +x.getAttribute('data-i'); render(); $(b, '[data-i="' + st + '"]').focus({ preventScroll: true }); }); render();
    });
  };

  /* ---------- Sheet 14: everything becomes a number ---------- */
  rigs.encode = function (host) {
    ui.rig(host, { title: 'Turn a voyage into numbers', todo: 'Change the voyage and watch its row in the matrix. Then let it carry two kinds of cargo.', notice: 'Numbering the kinds 1, 2, 3 would claim that cloth is three times food. One column each avoids that lie.' }, function (b) {
      var s = { day: 61 }, K = ['food', 'fuel', 'cloth', 'mail'], on = { food: 1 };
      b.innerHTML = ui.range('day', 'Sailing date', 0, 364, 61) + '<fieldset class="form flat"><legend>Cargo aboard</legend>' + K.map(function (k) { return '<label class="tick"><input type="checkbox" data-k="' + k + '"' + (on[k] ? ' checked' : '') + '><span>' + k + '</span></label>'; }).join('') + '</fieldset><div data-o aria-live="polite"></div>';
      function render() {
        var d = new Date(Date.UTC(2026, 0, 1 + s.day)); ui.out(b, 'day', d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]);
        var n = K.filter(function (k) { return on[k]; }).length, r = { 'date, 0 to 1': +(s.day / 364).toFixed(3) }; K.forEach(function (k) { r[k] = on[k] ? 1 : 0; });
        $(b, '[data-o]').innerHTML = ui.table([r], null, { caption: 'one row of the matrix' }) + '<p>' + (n === 1 ? 'Exactly one 1 among the cargo columns. That is <b>one-hot encoding</b>.' : n === 0 ? 'All zeros: an empty hold is a perfectly good row.' : 'Several 1s. The same columns handle things that belong to more than one group.') + ' The date is squeezed into a sensible range so that it does not drown the others.</p>';
      }
      b.addEventListener('change', function (e) { var k = e.target.getAttribute('data-k'); if (k) { on[k] = e.target.checked ? 1 : 0; render(); } }); ui.bind(b, s, render); render();
    });
  };

  /* ---------- Sheet 14: a grid of soundings ---------- */
  rigs.soundings = function (host) {
    ui.rig(host, { cls: 'wide', title: 'Slice the sea floor', todo: 'Drag a box across the soundings with a pen, finger or mouse. With the keyboard, arrow keys move the box and Shift with arrows resizes it.', notice: 'The position of a number says where it was measured, so the grid stores no coordinates at all.' }, function (b) {
      var NX = 80, NY = 52, D = [], x, y, sel = { x: 30, y: 26, w: 14, h: 10 }, drag = null;
      for (y = 0; y < NY; y++) for (x = 0; x < NX; x++) D.push(CR.chart.depth(40 + x * 11.5, 40 + y * 11.8));
      b.innerHTML = '<div class="two lean"><div><canvas class="grid" tabindex="0" role="application" aria-label="Grid of depth soundings. Arrow keys move the box, Shift with arrow keys resizes it."></canvas><p class="small key"><span class="k1"></span> dry land <span class="k2"></span> shallow <span class="k3"></span> deep</p></div><div data-o aria-live="polite"></div></div>';
      var cv = $(b, 'canvas'), g = cv.getContext('2d'), cs = 1;
      function draw() {
        var w = cv.parentNode.clientWidth, dpr = Math.min(3, window.devicePixelRatio || 1); if (w < 20) return; cs = w / NX; var h = cs * NY; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (var j = 0; j < NY; j++) for (var i = 0; i < NX; i++) { var d = D[j * NX + i]; g.fillStyle = d < 0 ? '#F0D998' : d < 4 ? '#8CC1DB' : d < 8 ? '#A9D3E6' : d < 14 ? '#C6E1EC' : d < 22 ? '#DDECF3' : '#F2F8FA'; g.fillRect(i * cs, j * cs, cs + 0.6, cs + 0.6); }
        g.lineWidth = 2.5; g.strokeStyle = '#A01070'; g.fillStyle = 'rgba(160,16,112,.12)'; g.fillRect(sel.x * cs, sel.y * cs, sel.w * cs, sel.h * cs); g.strokeRect(sel.x * cs, sel.y * cs, sel.w * cs, sel.h * cs);
      }
      function info() {
        var n = 0, wet = 0, sum = 0, min = 99; for (var j = sel.y; j < sel.y + sel.h; j++) for (var i = sel.x; i < sel.x + sel.w; i++) { var d = D[j * NX + i]; n++; if (d > 0) { wet++; sum += d; if (d < min) min = d; } }
        $(b, '[data-o]').innerHTML = ui.code('box = depth[' + sel.y + ':' + (sel.y + sel.h) + ', ' + sel.x + ':' + (sel.x + sel.w) + ']') + '<p>' + (wet ? '<b>' + n + ' cells.</b> Shallowest water ' + min.toFixed(1) + ' m, average ' + (sum / wet).toFixed(1) + ' m.' + (min < 4.5 ? ' Too shallow for Fulmar, which needs 4.5 m.' : ' Safe for Fulmar, which needs 4.5 m.') : 'That box is all land.') + '</p>' + ui.bars([{ label: 'As an array, 4 bytes a cell', value: NX * NY * 4, text: ui.num(NX * NY * 4 / 1024) + ' KB' }, { label: 'As rows of x, y and depth, before row overhead', value: NX * NY * 12, text: ui.num(NX * NY * 12 / 1024) + ' KB' }]) + '<p>To read the box, the array jumps straight to the right cells by arithmetic. No index, no search. Databases such as TileDB specialise in grids like this: maps, medical scans, telescope images.</p>';
      }
      function cell(e) { var r = cv.getBoundingClientRect(); return { x: Math.max(0, Math.min(NX - 1, Math.floor((e.clientX - r.left) / cs))), y: Math.max(0, Math.min(NY - 1, Math.floor((e.clientY - r.top) / cs))) }; }
      cv.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); drag = cell(e); sel = { x: drag.x, y: drag.y, w: 1, h: 1 }; draw(); });
      cv.addEventListener('pointermove', function (e) { if (!drag) return; var c = cell(e); sel = { x: Math.min(c.x, drag.x), y: Math.min(c.y, drag.y), w: Math.abs(c.x - drag.x) + 1, h: Math.abs(c.y - drag.y) + 1 }; draw(); });
      function end() { if (drag) { drag = null; info(); } } cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      cv.addEventListener('keydown', function (e) { var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); if (e.shiftKey) { sel.w = Math.max(1, Math.min(NX - sel.x, sel.w + k[0])); sel.h = Math.max(1, Math.min(NY - sel.y, sel.h + k[1])); } else { sel.x = Math.max(0, Math.min(NX - sel.w, sel.x + k[0])); sel.y = Math.max(0, Math.min(NY - sel.h, sel.y + k[1])); } draw(); info(); });
      ui.sized(cv.parentNode, draw); draw(); info();
    });
  };

  /* ---------- Sheet 15: commissions ---------- */
  var MODELS = { rel: 'Relational tables', doc: 'Documents', graph: 'Graph', ev: 'Event log with views', star: 'Star schema in a warehouse', arr: 'DataFrame or array' };
  var C = [
    { who: 'The festival office', need: 'Each year they publish 80 programme pages. A page has a title, a few acts, a few sponsors. Editors save a page whole and readers load it whole. Every year someone invents a new kind of section.', a: 'doc', sheet: 'page',
      w: { rel: 'It would work, but you would split every page into five tables and glue it back together on every view, and each new section means a migration.', graph: 'Nothing here points at anything else. A graph buys you nothing.', ev: 'They want the current page, not the history of every edit.', star: 'There is nothing to add up.', arr: 'These are pages of text, not numbers.' },
      y: 'A small tree, loaded whole, with a shape that varies. That is home ground for documents.',
      f: 'Next year each act needs its own page, shared by many programmes. What now?', fo: [['Copy the act, with its times, into every programme that uses it', 0, 'Then a changed start time must be fixed in every copy.'], ['Give acts their own records, and store their IDs', 1, 'The relationship became many-to-many, so you reference it. Documents can hold references too.'], ['Move everything to a graph database', 0, 'One many-to-many relationship is easy for tables or documents. Keep what you have.']] },
    { who: 'The ticket desk', need: 'Passengers, sailings, bookings, refunds. Everything refers to everything else by a known path, a seat must not be sold twice, and the manager asks new questions every week.', a: 'rel', sheet: 'tables',
      w: { doc: 'Bookings point at passengers and at sailings, and are asked for from both sides. You would be writing joins by hand.', graph: 'The paths are short and known in advance. Two or three joins, not an unknown number of hops.', ev: 'Possible, and some do, but it is a lot of machinery for a ticket desk with simple rules.', star: 'Star schemas are for analysis after the fact, not for selling seats.', arr: 'Not a place to take orders.' },
      y: 'Regular structure, many-to-one and many-to-many links, transactions, and questions nobody planned. Tables are the safe default.',
      f: 'Overseas partners send booking extras in shapes you do not control. Where do they go?', fo: [['A new table for each partner, with its own columns', 0, 'They change their format without asking you. You would be migrating forever.'], ['A JSON column beside the normal ones', 1, 'A hybrid: strict columns for what you rely on, a flexible one for what you do not control.'], ['Nowhere: refuse bookings in unknown shapes', 0, 'Safe, but the partners bring half the passengers.']] },
    { who: 'The harbour police', need: 'Smuggled lamp oil was found. Which people, boats, sheds and companies are connected to this shed, through any chain of ownership, employment or shared address?', a: 'graph', sheet: 'blight',
      w: { rel: 'Each link is a join and nobody knows how many links there are. You would be writing recursive SQL over a dozen tables.', doc: 'Whatever you nest it under, the next question comes from another side.', ev: 'Useful for evidence, but it does not answer who is connected.', star: 'There is nothing to total up. The question is about connections.', arr: 'A matrix can hold the links, but you want to walk them, with their labels.' },
      y: 'Many kinds of things, many kinds of links, chains of unknown length. That is a graph question.',
      f: 'They must stay on the relational database they already have. Can you still help?', fo: [['No, it is impossible without a graph database', 0, 'Vertices and edges fit in two tables.'], ['Yes: vertices and edges tables, and WITH RECURSIVE', 1, 'Clumsier to write, and you handle loops yourself, but it gives the same answer.'], ['Yes: put GraphQL in front of the tables they have', 0, 'Despite its name GraphQL cannot follow chains of unknown length.']] },
    { who: 'The marine insurer', need: 'For every claim they must show what was known, when, and why each decision changed. Rules change yearly and old cases are re-examined.', a: 'ev', sheet: 'log',
      w: { rel: 'Updating a row destroys what it said before. You could bolt on history tables, and end up building an event log by accident.', doc: 'Overwriting a claim document loses the trail they are asking for.', graph: 'Connections are not the problem. History is.', star: 'A fact table holds past events, but it is for totals. It is not where decisions get made.', arr: 'They need reasons, not numbers.' },
      y: 'Record what happened, in order, and never edit it. The log is the audit trail, and new rules mean a new view.',
      f: 'A claimant uses her right to have her personal data erased. The log is shared. What should you have done?', fo: [['Planned to edit her events out of the log', 0, 'Then the log is no longer append-only, and every view may change on rebuild.'], ['Kept her details apart, or under a key of her own', 1, 'Delete the outside copy or the key, and the events remain but no longer identify her.'], ['Nothing, since logs are exempt from privacy law', 0, 'They are not exempt from privacy law.']] },
    { who: 'The harbour board', need: 'Ten years of landings, 4 billion rows. "Freight by season, by island, by kind of goods, last ten years." Loaded overnight, read by analysts all day.', a: 'star', sheet: 'star',
      w: { rel: 'Right family, wrong shape. Your tidy operational tables would need long chains of joins. Reshape them for analysis.', doc: 'You would read billions of whole documents to add up one field.', graph: 'No chains to follow. This is grouping and adding.', ev: 'Landings are events, but the board wants fast totals with a fixed set of columns.', arr: 'A fine tool for one analyst on a laptop. Not for 4 billion shared rows.' },
      y: 'One fact table of landings in the middle, dimension tables for harbour, date and goods around it.',
      f: 'The analysts complain about joins. Is it safe to fold the dimensions into one wide table?', fo: [['Yes, since history rarely changes', 1, 'That is one big table. Repeated text does little harm there. It takes more space and is sometimes faster.'], ['No, denormalising is always a mistake', 0, 'It is a trade. The danger is updating copies, and nobody updates last year’s landings.'], ['Only if you also drop the date dimension', 0, 'The date is half of every question they ask.']] },
    { who: 'The tide laboratory', need: 'A sensor on every square of a 5,000 by 5,000 grid, read each hour. They average regions, compare hours, and train a model to predict sandbanks.', a: 'arr', sheet: 'numbers',
      w: { rel: '25 million rows an hour, each repeating its own coordinates, and then you turn it back into a grid anyway.', doc: 'There is no document here, only numbers in positions.', graph: 'Neighbouring squares are neighbours by position. You do not need edges to say so.', ev: 'You may well receive readings through a log, but it is not a shape you can do algebra on.', star: 'Close, for simple averages. But the model needs a matrix.' },
      y: 'A dense grid of numbers, sliced by position and fed to linear algebra. Arrays.',
      f: 'They also want the type of sea bed (sand, mud, rock) in the model. How?', fo: [['Number them 1, 2, 3 in a single column', 0, 'That tells the model rock is three times sand.'], ['Three columns with a 1 in the right one', 1, 'One-hot encoding, once more.'], ['Leave it out, as models only take numbers', 0, 'They do take only numbers, which is why you encode it.']] }
  ];
  rigs.commissions = function (host) {
    ui.rig(host, { cls: 'wide final', title: 'Six clients in the waiting room', todo: 'Pick a data model for each client, then answer their awkward follow-up. Most cases have more than one workable answer; look for the one that fits best.', notice: 'Hardly any of the clients name the thing that matters. It is in how they describe their links and their questions.' }, function (b) {
      var i = 0, step = 0, tries = 0, res = [];
      function render(fb) {
        if (i >= C.length) { finish(); return; }
        var c = C[i], h = '<ol class="queue" aria-label="Clients">' + C.map(function (x, j) { return '<li class="' + (j === i ? 'now' : res[j] ? 'been' : '') + '">' + (res[j] ? (res[j].ok ? ui.icon.ok : ui.icon.no) : '') + '<span>' + x.who.replace('The ', '') + '</span></li>'; }).join('') + '</ol><div class="case"><h4>' + c.who + '</h4><p>' + c.need + '</p>';
        if (step === 0) h += '<div class="opts six">' + Object.keys(MODELS).map(function (k) { return '<button type="button" class="opt" data-m="' + k + '">' + MODELS[k] + '</button>'; }).join('') + '</div>';
        else { h += ui.verdict(true, '<b>' + MODELS[c.a] + '.</b> ' + c.y) + '<p class="follow"><b>Follow-up.</b> ' + c.f + '</p>'; if (step === 1) h += '<div class="opts">' + c.fo.map(function (o, j) { var k = (j + i) % 3; return '<button type="button" class="opt" data-f="' + k + '">' + c.fo[k][0] + '</button>'; }).join('') + '</div>'; }
        b.innerHTML = h + '<div role="status" data-fb>' + (fb || '') + '</div>' + (step === 2 ? '<button type="button" class="btn" data-n>' + (i === C.length - 1 ? 'See how you did' : 'Next client') + '</button>' : '') + '</div>';
      }
      function finish() {
        var ok = res.filter(function (r) { return r.ok; }).length, weak = C.filter(function (c, j) { return !res[j].ok; });
        b.innerHTML = '<div class="end"><p class="big">' + ok + ' of ' + C.length + ' clients placed without a wrong turn.</p>' + (weak.length ? '<p>Worth another look:</p><ul>' + weak.map(function (c) { return '<li><a href="#sheet-' + CR.sheetNo(c.sheet) + '">Sheet ' + CR.sheetNo(c.sheet) + ', ' + CR.sheets[CR.sheetNo(c.sheet) - 1].title + '</a>, for ' + c.who.toLowerCase() + '</li>'; }).join('') + '</ul>' : '<p>Notice what decided each one: the shape of the relationships, what is loaded together, and which questions will be asked. Never the fashion of the database.</p>') + '<p>In real life one organisation has all six clients, and a single general database often serves several of them.</p></div>';
      }
      ui.on(b, 'click', '[data-m]', function (x) { var k = x.getAttribute('data-m'), c = C[i]; if (k === c.a) { step = 1; render(); $(b, '[data-f]').focus({ preventScroll: true }); } else { tries++; ui.strike(x); $(b, '[data-fb]').innerHTML = ui.verdict(false, '<b>' + MODELS[k] + '?</b> ' + c.w[k]); } });
      ui.on(b, 'click', '[data-f]', function (x) { var o = C[i].fo[+x.getAttribute('data-f')]; if (o[1]) { res[i] = { ok: tries === 0 }; step = 2; render(ui.verdict(true, '<b>' + o[0] + '.</b> ' + o[2])); $(b, '[data-n]').focus({ preventScroll: true }); } else { tries++; ui.strike(x); $(b, '[data-fb]').innerHTML = ui.verdict(false, o[2]); } });
      ui.on(b, 'click', '[data-n]', function () { i++; step = 0; tries = 0; render(); ui.onward(b); });
      render();
    });
  };
})();
