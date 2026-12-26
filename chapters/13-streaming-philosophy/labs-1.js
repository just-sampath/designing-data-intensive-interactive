/* Labs for sheets 1 to 6. The rules live in models.js. */
(function () {
  'use strict';
  var el = UI.el, btn = UI.btn;

  /* Sheet 1 */
  Labs.race = function (body) {
    var mode = 'direct', order = [], log = [], reads = { records: 0, board: 0 }, rounds = 0, split = 0;
    var modes = UI.pick('How does the app save a price?', [['direct', 'Write to both stores'], ['log', 'Write to a log first']], mode, function (v) { mode = v; fresh(); });
    var stage = el('div', { class: 'race' }), v = UI.verdict(), foot = el('div', { class: 'ctl' }), tally = el('p', { class: 'small' });
    body.append(modes, stage, v, foot, tally);
    function store(name, label, list) {
      var last = list[list.length - 1];
      return el('div', { class: 'store' }, el('h4', { text: label }), el('p', { class: 'price' }, last ? el('b', { text: last.price }) : el('b', { text: '?' }), el('span', { text: ' credits' })),
        el('ol', { class: 'arr', 'aria-label': 'Arrivals at ' + label }, list.map(function (e) { return el('li', { text: e.who + ': ' + e.price }); })));
    }
    function env(e, label, fn) { return el('button', { type: 'button', class: 'env', onclick: fn, html: '<b>' + e.who + ': ' + e.price + ' credits</b><span>' + label + '</span>' }); }
    function fresh() { order = []; log = []; reads = { records: 0, board: 0 }; v.clear(); draw(); }
    function end(agree, a, b) {
      rounds++; if (!agree) split++;
      if (agree) v.say('ok', '<p><strong>Both say ' + a + '.</strong> ' + (mode === 'direct' ? 'You got lucky with the order. Run another round and swap one pair.' : 'Whichever change came first in the log, both stores applied them in that order.') + '</p>');
      else v.say('bad', '<p><strong>Records says ' + a + ', the Board says ' + b + '.</strong> No message was lost and nothing crashed. Members see one price and pay another.</p>');
      tally.textContent = 'Rounds: ' + rounds + '. Ended up different: ' + split + '.';
    }
    function draw() {
      stage.innerHTML = ''; foot.innerHTML = ''; stage.className = 'race ' + mode;
      if (mode === 'direct') {
        var left = Models.race.envelopes.filter(function (e) { return order.indexOf(e.id) < 0; });
        var pick = function (to) { return order.map(function (id) { return Models.race.envelopes.filter(function (x) { return x.id === id; })[0]; }).filter(function (e) { return e.to === to; }); };
        stage.append(el('div', { class: 'envs' }, el('h4', { text: left.length ? 'On their way' : 'All delivered' }), left.map(function (e) {
          return env(e, 'to ' + (e.to === 'records' ? 'Records' : 'the Board'), function () { order.push(e.id); draw(); focusFirst(); if (order.length === 4) { var r = Models.race.direct(order); end(r.agree, r.records, r.board); extra(r.agree); } });
        })), el('div', { class: 'stores' }, store('records', 'Records', pick('records')), store('board', 'Board', pick('board'))));
      } else {
        var wrote = log.map(function (e) { return e.who; }), todo = [{ who: 'Ines', price: 4 }, { who: 'Tobi', price: 6 }].filter(function (e) { return wrote.indexOf(e.who) < 0; });
        var left2 = el('div', { class: 'envs' }, el('h4', { text: todo.length ? 'On their way to the log' : 'Now let the stores read' }), todo.map(function (e) { return env(e, 'to the log', function () { log.push(e); draw(); focusFirst(); }); }));
        [['records', 'Records'], ['board', 'The Board']].forEach(function (s) { left2.append(el('button', { type: 'button', class: 'env read', disabled: reads[s[0]] >= log.length, onclick: function () { reads[s[0]]++; draw(); focusFirst(); if (log.length === 2 && reads.records === 2 && reads.board === 2) { end(true, log[1].price, log[1].price); extra(true); } }, html: '<b>' + s[1] + ' reads the next entry</b><span>' + (log.length - reads[s[0]]) + ' waiting</span>' })); });
        stage.append(left2, el('div', { class: 'tape', role: 'list', 'aria-label': 'The log' }, el('h4', { text: 'Log' }), [0, 1].map(function (i) { return el('div', { class: 'cell' + (log[i] ? ' on' : ''), role: 'listitem', html: '<small>' + (i + 1) + '</small>' + (log[i] ? log[i].who + ': ' + log[i].price : 'empty') }); })),
          el('div', { class: 'stores' }, store('records', 'Records', log.slice(0, reads.records)), store('board', 'Board', log.slice(0, reads.board))));
      }
      foot.append(btn('New round', fresh));
      if (mode === 'direct') foot.append(btn('Try all 24 orders for me', function () { var r = Models.race.everyOrder(); v.say('bad', '<p><strong>' + r.disagree + ' of ' + r.total + ' orders end in disagreement.</strong> At low traffic the messages rarely overlap, so you may not see it for months. Then you are busy, and you do.</p>'); }));
    }
    function extra(ok) { if (!ok) foot.prepend(btn('Wait an hour and refresh', function () { var r = Models.race.direct(order); v.say('bad', '<p><strong>An hour later: still ' + r.records + ' and ' + r.board + '.</strong> Neither store knows there is anything to fix.</p>'); })); }
    function focusFirst() { var b = stage.querySelector('.env:not([disabled])'); if (b && body.contains(document.activeElement) === false) b.focus({ preventScroll: true }); }
    draw();
  };

  /* Sheet 2 */
  Labs.build = function (body) {
    var kinds = ['cutting', 'digging', 'cleaning'], names = ['Hedge trimmer', 'Trowel', 'Steam mop', 'Chisel', 'Auger', 'Vacuum', 'Bolt cutter', 'Spade'];
    var b = new Models.IndexBuild([{ id: 1, name: 'Jigsaw', kind: 'cutting' }, { id: 2, name: 'Post digger', kind: 'digging' }, { id: 3, name: 'Tile saw', kind: 'cutting' }, { id: 4, name: 'Steam mop', kind: 'cleaning' }]);
    var next = 5, k = 0, fresh = {};
    var steps = [['Ready', 'The table is in use. No index yet.'], ['Snapshot taken', 'A frozen copy of the table, as it is right now.'], ['Scanned and sorted', 'The index is built from the snapshot. Newer writes are waiting.'], ['Keeping up', 'From now on, each write updates the index as well.']];
    var track = el('ol', { class: 'track' }), say = el('p', { class: 'small', role: 'status', 'aria-live': 'polite' }), wrap = el('div', { class: 'build' }), v = UI.verdict();
    var go = btn('Next stage', function () { b.next(); if (b.phase === 3) judge(); draw(); }, 'main');
    var add = btn('Add a tool', function () { var id = next++; b.write({ op: 'put', id: id, name: names[(id - 5) % names.length], kind: ['cutting', 'digging', 'cleaning', 'cutting', 'digging', 'cleaning', 'cutting', 'digging'][(id - 5) % 8] }); mark(id); });
    var chg = btn('Change a kind', function () { var r = b.rows[k++ % b.rows.length]; b.write({ op: 'put', id: r.id, name: r.name, kind: kinds[(kinds.indexOf(r.kind) + 1) % 3] }); mark(r.id); });
    var skip = UI.toggle('Skip the backlog', false, function (on) { b.skip = on; draw(); });
    function mark(id) { if (b.phase > 0) fresh[id] = 1; draw(); if (b.phase === 3) judge(); }
    body.append(track, say, el('div', { class: 'ctl' }, go, add, chg, skip), wrap, v);
    function judge() {
      var bad = b.wrong();
      if (!bad.length) v.say('ok', '<p><strong>The index matches the table.</strong> ' + (b.applied ? b.applied + ' write' + (b.applied > 1 ? 's' : '') + ' came in during the build, and the backlog covered them.' : 'Nothing changed during this build. Reset, and add a tool between two stages.') + '</p>');
      else v.say('bad', '<p><strong>The index is wrong about ' + bad.map(function (i) { return b.rows.filter(function (r) { return r.id === i; })[0].name; }).join(', ') + '.</strong> A search would miss it or file it under the wrong kind, and it stays that way until someone rebuilds the index.</p>');
    }
    function draw() {
      track.innerHTML = ''; steps.forEach(function (s, i) { track.append(el('li', { class: i < b.phase ? 'past' : i === b.phase ? 'now' : '', 'aria-current': i === b.phase ? 'step' : null, text: s[0] })); });
      say.textContent = steps[b.phase][1]; go.disabled = b.phase === 3; skip.input.disabled = b.phase === 3;
      var bad = b.phase === 3 ? b.wrong() : []; wrap.innerHTML = '';
      wrap.append(el('div', { class: 'panel' }, el('h4', { text: 'Table' }), el('ul', { class: 'rows' }, b.rows.map(function (r) { return el('li', { class: fresh[r.id] ? 'fresh' : '', html: '<span class="id">' + r.id + '</span> ' + r.name + ' <em>' + r.kind + '</em>' + (fresh[r.id] ? '<small>after snapshot</small>' : '') }); }))));
      wrap.append(el('div', { class: 'panel' }, el('h4', { text: 'Backlog' }), b.backlog.length && b.phase < 3 ? el('ul', { class: 'rows' }, b.backlog.map(function (c) { return el('li', { class: 'fresh', html: '<span class="id">' + c.id + '</span><span>is now ' + c.kind + '</span>' }); })) : el('p', { class: 'small', text: b.phase === 3 ? (b.skip && b.backlog.length ? 'Thrown away: ' + b.backlog.length : 'Empty. All applied.') : b.phase ? 'Empty so far. Write something.' : 'Starts when the snapshot is taken.' })));
      var ix = b.index; wrap.append(el('div', { class: 'panel' }, el('h4', { text: 'Index: kind to tool' }), ix ? el('ul', { class: 'drawers' }, kinds.map(function (kd) { return el('li', {}, el('b', { text: kd }), el('span', {}, (ix[kd] || []).map(function (i) { return el('span', { class: 'chip' + (bad.indexOf(i) >= 0 ? ' off' : ''), text: i }); }), !(ix[kd] || []).length ? 'none' : null)); })) : el('p', { class: 'small', text: 'Not built yet.' })));
    }
    draw();
  };

  /* Sheet 3: the bench */
  Labs.bench = function (body, lab) {
    var B = Models.Bench, b = new B(), tools = [['Jigsaw', 'cutting'], ['Tile saw', 'cutting'], ['Post digger', 'digging'], ['Steam mop', 'cleaning'], ['Hedge trimmer', 'cutting'], ['Auger', 'digging'], ['Vacuum', 'cleaning']], people = ['Ines', 'Tobi', 'Marta', 'Kwame', 'Yuki'], added = 0, turn = 0, out = [];
    var INFO = { index: ['2', 'Index', 'Tools by kind'], view: ['4', 'View', 'Who has what'], tally: ['', 'Tally', 'Loans per tool'], front: ['7', 'Front page', 'What is free, kept as a cache'] };
    for (var i = 0; i < 3; i++) add();
    var coupling = UI.pick('How are the parts joined?', [['log', 'Through the log', 'each reads when it can'], ['tx', 'One shared transaction', 'all together or not at all']], 'log', function (v) { b.sync = v === 'tx'; if (b.sync) b.settle(); note(b.sync ? 'Every write now needs a yes from each connected part.' : 'Writes go into the log. The parts follow.'); draw(); });
    var lend = btn('Lend a tool', function () { var free = tools.slice(0, added).map(function (t) { return t[0]; }).filter(function (t) { return !out.some(function (o) { return o.tool === t; }); }); if (!free.length) { note('Everything is out. Take one back first.'); return; } var t = free[turn % free.length], w = people[turn++ % 5], id = b.loan + 1; if (put({ type: 'lend', tool: t, who: w, loan: id }, 'Loan ' + id + ': ' + t + ' to ' + w)) { b.loan = id; out.push({ tool: t, loan: id }); } }, 'main');
    var back = btn('Take one back', function () { if (!out.length) { note('Nothing is out at the moment.'); return; } var o = out[0]; if (put({ type: 'return', tool: o.tool }, o.tool + ' is back')) out.shift(); });
    var more = btn('Add a tool', function () { if (added >= tools.length) { note('The shelf is full.'); return; } add(); });
    var fix = btn('Correct the last loan', function () { var o = out[out.length - 1]; if (!o) { note('Lend something first. Then you can correct it.'); return; } var free = tools.slice(0, added).map(function (t) { return t[0]; }).filter(function (t) { return !out.some(function (x) { return x.tool === t; }); }); if (!free.length) { note('No free tool to swap it with. Add one.'); return; } if (put({ type: 'fix', loan: o.loan, tool: free[0] }, 'Correction: loan ' + o.loan + ' was the ' + free[0])) o.tool = free[0]; });
    var stats = UI.stats([['ok', 'Writes accepted'], ['no', 'Writes refused']]), v = el('p', { class: 'say', role: 'status', 'aria-live': 'polite' });
    var board = el('div', { class: 'bench' }), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'cables'); svg.setAttribute('aria-hidden', 'true');
    body.append(coupling, el('div', { class: 'ctl' }, lend, back, more, fix), v, board, stats);
    function text(e) { return e.type === 'add' ? 'New: ' + e.tool : e.type === 'lend' ? e.tool + ' to ' + e.who : e.type === 'return' ? e.tool + ' back' : 'Fix loan ' + e.loan + ': ' + e.tool; }
    function note(t) { v.textContent = t; }
    function add() { var t = tools[added]; if (!v0(t)) return; added++; if (board) draw(); }
    function v0(t) { var r = b.write({ type: 'add', tool: t[0], kind: t[1] }); if (!r.ok) refuse(r); else if (v) note(t[0] + ' added to the shelf.'); return r.ok; }
    function refuse(r) { note('Refused. The ' + INFO[r.because][1].toLowerCase() + ' is broken, so nobody can write anything.'); }
    function put(e, t) { var r = b.write(e); if (r.ok) note(t + '. Entry ' + b.log.length + '.'); else refuse(r); draw(); return r.ok; }

    var parts = {}, armed = null;
    function socket(kind, name, label) { return el('button', { type: 'button', class: 'sock ' + kind, 'data-kind': kind, 'data-name': name, 'aria-label': label }); }
    var logEl = el('div', { class: 'bp log' }, el('h4', { html: '<span class="no">1</span>Log' }), el('ol', { class: 'entries' }), socket('out', 'log', 'Log output socket'));
    board.append(svg, logEl);
    ['index', 'tally', 'view', 'front'].forEach(function (n) {
      var I = INFO[n], p = parts[n] = { box: el('section', { class: 'bp part-' + n, 'aria-label': I[1] }) };
      p.lag = el('p', { class: 'lag' }); p.data = el('div', { class: 'data' });
      p.plug = btn('Plug in', function () { if (b.parts[n].from) { b.unplug(n); note(I[1] + ' unplugged. It keeps what it had, and stops hearing news.'); } else connect(B.FEED[n], n); draw(); }, 'quiet');
      p.brk = btn('Break', function () { var q = b.parts[n]; q.broken = !q.broken; note(q.broken ? I[1] + ' has crashed.' : I[1] + ' is running again, from entry ' + (q.pos + 1) + '.'); if (!q.broken && b.sync) b.settle(); draw(); }, 'quiet');
      p.reb = btn('Rebuild', function () { b.rebuild(n); note(I[1] + ' was emptied. It rereads everything from the start.'); if (b.sync) b.settle(); draw(); }, 'quiet');
      p.box.append(socket('in', n, I[1] + ' input socket'), el('h4', { html: (I[0] ? '<span class="no">' + I[0] + '</span>' : '') + I[1] + '<small>' + I[2] + '</small>' }), p.data, p.lag, el('div', { class: 'bp-ctl' }, p.plug, p.brk, p.reb));
      if (n === 'view') p.box.append(socket('out', 'view', 'View output socket'));
      board.append(p.box);
    });
    function connect(from, to) {
      if (from === to) return;
      if (b.plug(to, from)) { note(INFO[to][1] + ' plugged into the ' + from + '. It starts at entry ' + (b.parts[to].pos + 1) + '.'); if (b.sync) b.settle(); }
      else note(to === 'front' ? 'The front page needs to know what is free. The view works that out, so plug it in there.' : 'The view only passes on what is free. The ' + INFO[to][1].toLowerCase() + ' needs the full story from the log.');
      draw();
    }
    function sockAt(x, y) { var e = document.elementFromPoint(x, y); return e && e.closest && board.contains(e) ? e.closest('.sock') || (e.closest('.bp') ? e.closest('.bp').querySelector('.sock') : null) : null; }
    function join(a, c) { if (!a || !c || a === c) return false; if (a.dataset.kind === c.dataset.kind) { note('Join an output (blue) to an input (white).'); return false; } var o = a.dataset.kind === 'out' ? a : c, i2 = o === a ? c : a; connect(o.dataset.name, i2.dataset.name); return true; }
    function arm(s) { if (armed) armed.classList.remove('armed'); armed = s; if (s) { s.classList.add('armed'); } }
    board.querySelectorAll('.sock').forEach(function (s) {
      var drag = null;
      s.addEventListener('pointerdown', function (e) { if (e.button) return; drag = { x: e.clientX, y: e.clientY, moved: false }; s.setPointerCapture(e.pointerId); });
      s.addEventListener('pointermove', function (e) { if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true; if (drag.moved) { var r = board.getBoundingClientRect(); live = { from: s, x: e.clientX - r.left, y: e.clientY - r.top }; cables(); } });
      function up(e) {
        if (!drag) return; var d = drag; drag = null; live = null;
        if (d.moved) {
          s.dataset.skip = 1; setTimeout(function () { delete s.dataset.skip; }, 60);
          var t = sockAt(e.clientX, e.clientY);
          if (t && t.dataset.kind === s.dataset.kind && t !== s) { var alt = t.closest('.bp').querySelector('.sock[data-kind="' + (s.dataset.kind === 'out' ? 'in' : 'out') + '"]'); if (alt) t = alt; }
          if (!t || !join(s, t)) { cables(); if (!t) note('Let go on top of another part to connect it.'); }
        } else cables();
      }
      s.addEventListener('pointerup', up); s.addEventListener('pointercancel', function () { drag = null; live = null; cables(); });
      s.addEventListener('click', function () { if (s.dataset.skip) return; if (!armed) { arm(s); note('Now tap the socket at the other end.'); } else { var a = armed; arm(null); if (a !== s) join(a, s); } });
    });
    var live = null, dots = {};
    // Each cable leaves its socket in the direction the stylesheet gives that socket (--nx, --ny).
    function end(s) { var r = s.getBoundingClientRect(), o = board.getBoundingClientRect(), c = getComputedStyle(s); return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, nx: parseFloat(c.getPropertyValue('--nx')) || 0, ny: parseFloat(c.getPropertyValue('--ny')) || 0, reach: parseFloat(c.getPropertyValue('--reach')) || 150 }; }
    function curve(p, q) { var far = Math.max(18, Math.hypot(q.x - p.x, q.y - p.y) * 0.42), d = Math.min(p.reach || 0, far), dq = q.nx || q.ny ? Math.min(q.reach || 0, far) : 0; return 'M' + [p.x, p.y] + 'C' + [p.x + (p.nx || 0) * d, p.y + (p.ny || 0) * d, q.x + q.nx * dq, q.y + q.ny * dq, q.x, q.y].join(' '); }
    function cables() {
      var h = '', w = board.clientWidth, H = board.clientHeight; svg.setAttribute('viewBox', '0 0 ' + w + ' ' + H); svg.setAttribute('width', w); svg.setAttribute('height', H);
      Object.keys(parts).forEach(function (n) { var p = b.parts[n]; if (!p.from) return; var a = end(board.querySelector('.sock.out[data-name="' + p.from + '"]')), c = end(board.querySelector('.sock.in[data-name="' + n + '"]')), d = curve(a, c); h += '<path class="c-o' + (p.broken ? ' cut' : '') + '" d="' + d + '"/><path class="c-i" d="' + d + '"/>' + (dots[n] && !UI.still() ? '<circle class="c-d" r="5"><animateMotion begin="indefinite" dur="0.42s" fill="freeze" path="' + d + '"/></circle>' : ''); });
      if (live) { var s = end(live.from), q = { x: live.x, y: live.y, nx: 0, ny: 0 }, d2 = live.from.dataset.kind === 'out' ? curve(s, q) : curve(q, s); h += '<path class="c-o" d="' + d2 + '"/><path class="c-i" d="' + d2 + '"/>'; }
      svg.innerHTML = h;
      Array.prototype.forEach.call(svg.querySelectorAll('animateMotion'), function (m) { if (m.beginElement) m.beginElement(); });
    }
    function dataOf(n) {
      var s = b.parts[n].state;
      if (n === 'index') return Object.keys(s).map(function (k) { return [k, s[k].join(', ')]; });
      if (n === 'view') return Object.keys(s.holder).map(function (k) { return [k, s.holder[k] || 'on the shelf']; });
      if (n === 'tally') return Object.keys(s.count).filter(function (k) { return s.count[k] > 0; }).sort(function (x, y) { return s.count[y] - s.count[x]; }).map(function (k) { return [k, s.count[k]]; });
      var free = Object.keys(s).filter(function (k) { return s[k]; }); return free.length || Object.keys(s).length ? [['Free now', free.join(', ') || 'nothing']] : [];
    }
    function draw() {
      if (!parts.index) return;
      var ol = logEl.querySelector('.entries'), show = b.log.slice(-7), start = b.log.length - show.length; ol.innerHTML = '';
      if (start) ol.append(el('li', { class: 'more', text: start + ' earlier' }));
      show.forEach(function (e, i) { ol.append(el('li', { html: '<small>' + (start + i + 1) + '</small>' + text(e) })); });
      Object.keys(parts).forEach(function (n) {
        var p = parts[n], m = b.parts[n], rows = dataOf(n), lag = b.lag(n); p.box.classList.toggle('broken', m.broken); p.box.classList.toggle('unplugged', !m.from);
        p.data.innerHTML = ''; p.data.append(rows.length ? el('dl', {}, rows.map(function (r) { return el('div', {}, el('dt', { text: r[0] }), el('dd', { text: r[1] })); })) : el('p', { class: 'small', text: 'Empty' }));
        p.lag.innerHTML = m.broken ? UI.icon('warn') + ' Broken' + (lag ? ', ' + lag + ' behind' : '') : !m.from ? 'No cable' : lag ? lag + ' behind' : UI.icon('ok') + ' Up to date';
        p.plug.textContent = m.from ? 'Unplug' : 'Plug in'; p.brk.textContent = m.broken ? 'Repair' : 'Break'; p.reb.disabled = !m.from;
        board.querySelector('.sock.in[data-name="' + n + '"]').classList.toggle('used', !!m.from);
      });
      stats.set('ok', b.log.length); stats.set('no', b.refused, b.refused > 0); cables();
    }
    lab.off(UI.beat(body, 520, function () {
      if (live || b.sync) return;
      dots = {}; var any = false; Object.keys(parts).forEach(function (n) { if (b.stepPart(n)) { dots[n] = 1; any = true; } }); if (any) draw(); else if (Object.keys(dots).length) dots = {};
      if (any) setTimeout(function () { dots = {}; }, 430);
    }));
    lab.off(UI.onSize(board, function () { cables(); }));
    draw(); note('Nothing is connected yet. The log already has ' + b.log.length + ' entries.');
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(cables);
  };

  /* Sheet 4 */
  var LOANS = (function () {
    var t = [['Drill', 9, 1], ['Cement mixer', 2, 24], ['Tile saw', 3, 4], ['Ladder', 6, 3], ['Sander', 5, 2]], f = Models.rng(5), o = [], id = 0;
    t.forEach(function (x) { for (var i = 0; i < x[1]; i++) { var s = 1 + Math.floor(f() * 26); o.push({ id: ++id, tool: x[0], out: s, back: s + x[2] }); } });
    o.push({ id: ++id, tool: 'Tile saw', out: 8, back: null }); o.push({ id: ++id, tool: 'Ladder', out: 48, back: null });
    return o.sort(function (a, b) { return a.out - b.out; });
  })();
  Labs.swap = function (body, lab) {
    var today = 50, s = new Models.Swap(LOANS, today), code = 'v2a', way = 'beside';
    var how = UI.pick('How do you change it?', [['beside', 'Build beside the old one'], ['over', 'Overwrite in place']], way, function (v) { way = v; restart(); });
    var draft = UI.pick('Code for the new board', [['v2a', 'Draft 1', 'add up days out for each loan that came back'], ['v2b', 'Draft 2', 'the same, and count tools still out up to today']], code, function (v) { code = v; });
    var go = btn('Replay the log', function () { s.start(code); if (way === 'beside') { s.share = 0; share.set(0); } v.clear(); draw(); }, 'main');
    var share = UI.slide('Readers on the new board', { min: 0, max: 100, step: 10, value: 0, fmt: function (x) { return x + '%'; } }, function (x) { s.share = x; draw(); });
    var drop = btn('Delete the old board', function () { s.dropOld(); share.set(100); draw(); judge(); });
    var bar = el('div', { class: 'meter' }, el('span', { class: 'small' }), el('i')), boards = el('div', { class: 'boards' }), crowd = el('div', { class: 'crowd', role: 'img' }), stats = UI.stats([['mis', 'Page views that were wrong'], ['all', 'Page views in total']]), v = UI.verdict();
    body.append(how, draft, el('div', { class: 'ctl' }, go, bar), boards, share, crowd, el('div', { class: 'ctl' }, drop), stats, v);
    function restart() { s = new Models.Swap(LOANS, today, way === 'over'); share.set(0); v.clear(); draw(); }
    function judge() {
      if (!s.old && s.built()) {
        if (s.newIsRight()) v.say('ok', '<p><strong>' + (way === 'over' ? 'It is right in the end.' : 'Swapped.') + '</strong> ' + (s.misled ? s.misled + ' page views were wrong along the way.' : 'Nobody saw a wrong or half-built board.') + '</p>');
        else v.say('bad', '<p><strong>The tile saw and the ladder show too few days, and the old board is gone.</strong> You have nothing to send people back to. Choose draft 2 and replay. Readers see a half-built board until it finishes.</p>');
      }
    }
    function table(title, sub, data, unit, cls, ref) {
      var keys = Object.keys(s.truth()).sort(), max = Math.max.apply(null, keys.map(function (k) { return Math.max((data || {})[k] || 0, ref ? ref[k] : 0); }).concat(1));
      return el('div', { class: 'panel ' + (cls || '') }, el('h4', { html: title + '<small>' + sub + '</small>' }), data ? el('ul', { class: 'bars' }, keys.map(function (k) { var x = data[k] || 0, off = ref && ref[k] !== x; return el('li', { class: off ? 'off' : '' }, el('span', { text: k }), el('i', { style: 'width:' + (100 * x / max) + '%' }), el('b', { text: x + (off ? ' (should be ' + ref[k] + ')' : '') })); })) : el('p', { class: 'small', text: unit }));
    }
    function draw() {
      var tr = s.truth(), nv = s.newView(), done = s.built(); boards.innerHTML = '';
      boards.append(table('Old board', 'loans per tool', s.oldView(), way === 'over' ? 'Overwritten.' : 'Deleted.'), table('New board', 'days out per tool', nv, 'Not built yet. Press "Replay the log".', nv && !done ? 'busy' : '', nv && done ? tr : null));
      if (nv && done && !s.newIsRight()) boards.lastChild.append(el('p', { class: 'small', html: '<strong>Hand count disagrees.</strong> The tile saw went out on day 8 and never came back. A ladder is still out too. Draft 1 ignores loans that are still open.' }));
      bar.firstChild.textContent = s.code ? (done ? 'Replay finished: ' + LOANS.length + ' loans' : 'Replayed ' + s.pos + ' of ' + LOANS.length + ' loans') : LOANS.length + ' loans in the log'; bar.lastChild.style.setProperty('--w', (100 * s.pos / LOANS.length) + '%');
      var on = Math.round(s.share / 5), i; crowd.innerHTML = ''; crowd.setAttribute('aria-label', on + ' of 20 readers are on the new board');
      for (i = 0; i < 20; i++) crowd.append(el('i', { class: i < on ? (s.newIsRight() ? 'new' : 'new off') : s.old ? '' : 'off' }));
      share.input.disabled = way === 'over' || !s.code || !s.old; drop.disabled = way === 'over' || !s.old || s.share < 100 || !done; drop.hidden = share.hidden = way === 'over';
      stats.set('mis', s.misled, s.misled > 0); stats.set('all', s.readers);
    }
    lab.off(UI.beat(body, 480, function () {
      if (!s.code && way === 'beside') return; if (way === 'over' && !s.code) return;
      var was = s.built(); s.tick(); if (!was && s.built()) { judge(); if (s.old) v.say(s.newIsRight() ? 'ok' : 'bad', s.newIsRight() ? '<p><strong>The new board matches the hand count.</strong> Move people over at your own speed.</p>' : '<p><strong>Built, but two tools are short of days.</strong> Move 10% across to feel the damage, then move them back and try draft 2.</p>'); }
      if (s.old || !s.newIsRight() || !was) draw();
    }));
    draw();
  };

  /* Sheet 5 */
  Labs.gate = function (body, lab) {
    var o = { lagA: 1, lagB: 1, fix: 'none' }, names = { none: 'No protection', one: 'One log for both', clock: 'Logical timestamps', cause: 'Name the cause', merge: 'Merge conflicts' };
    var a = UI.slide('Delay on the tools log', { min: 0, max: 10, value: 1, fmt: function (x) { return x + ' min'; } }, function (x) { o.lagA = x; draw(); });
    var c = UI.slide('Delay on the purchases log', { min: 0, max: 10, value: 1, fmt: function (x) { return x + ' min'; } }, function (x) { o.lagB = x; draw(); });
    var fix = UI.pick('Protection', Object.keys(names).map(function (k) { return [k, names[k]]; }), 'none', function (x) { o.fix = x; draw(); });
    var line = el('div', { class: 'line' }), v = UI.verdict(), many = el('div', { class: 'many' });
    var run = btn('Run 200 random delays', function () {
      many.innerHTML = ''; many.append(el('h4', { text: 'Wrong blades out of 200 orders, and the average wait' }), el('ul', { class: 'bars' }, Object.keys(names).map(function (k) { var r = Models.gateMany(k, 200); return el('li', { class: r.wrong ? 'off' : '' }, el('span', { text: names[k] }), el('i', { style: 'width:' + (100 * r.wrong / 100) + '%' }), el('b', { text: r.wrong + ' wrong, ' + (r.held ? r.held.toFixed(1) + ' min wait' : 'no wait') })); })));
    });
    body.append(el('div', { class: 'two' }, a, c), fix, line, v, el('div', { class: 'ctl' }, run), many);
    function draw() {
      var g = Models.gate(o), W = Math.max(260, line.clientWidth || 600), narrow = W < 560, L = narrow ? 8 : 150, R = 16, max = 14, x = function (t) { return L + (W - L - R) * Math.min(t, max) / max; }, lane = narrow ? 66 : 54, y = function (i) { return 34 + i * lane; }, H = y(2) + 46;
      function mark(t, i, txt, cls) { var px = x(t), end = px > W - 150; return '<circle class="' + (cls || '') + '" cx="' + px + '" cy="' + y(i) + '" r="8"/><text x="' + (end ? px - 13 : px + 13) + '" y="' + (y(i) + 5) + '" text-anchor="' + (end ? 'end' : 'start') + '">' + txt + '</text>'; }
      var h = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Timeline. The correction reaches the buying program at minute ' + g.fixAt + '. The blade is bought at minute ' + g.buyAt + '.">';
      ['People act', 'Program hears', 'Blade is bought'].forEach(function (n, i) { h += '<path class="lane" d="M' + L + ' ' + y(i) + 'H' + (W - R) + '"/><text class="lab-t" x="' + (narrow ? L : 0) + '" y="' + (narrow ? y(i) - 16 : y(i) + 5) + '">' + n + '</text>'; });
      h += '<path class="hop" d="M' + x(0) + ' ' + y(0) + 'L' + x(g.fixAt) + ' ' + y(1) + '"/><path class="hop b" d="M' + x(1) + ' ' + y(0) + 'L' + x(g.orderAt) + ' ' + y(1) + '"/>';
      if (g.buyAt > g.orderAt) h += '<path class="hold" d="M' + x(g.orderAt) + ' ' + y(1) + 'L' + x(g.buyAt) + ' ' + y(2) + '"/>'; else h += '<path class="hop b" d="M' + x(g.orderAt) + ' ' + y(1) + 'L' + x(g.buyAt) + ' ' + y(2) + '"/>';
      h += '<circle cx="' + x(0) + '" cy="' + y(0) + '" r="8"/><circle class="b" cx="' + x(1) + '" cy="' + y(0) + '" r="8"/><text x="' + (x(1) + 13) + '" y="' + (y(0) + 5) + '">size corrected, then blade ordered</text>';
      var close = Math.abs(x(g.fixAt) - x(g.orderAt)) < 175;
      h += mark(g.fixAt, 1, close && g.fixAt < g.orderAt ? '' : 'correction') + mark(g.orderAt, 1, close ? (g.fixAt < g.orderAt ? 'correction, then order' : '') : 'order', 'b') + mark(g.buyAt, 2, g.wrong ? '250 mm, wrong' : '210 mm, right', g.wrong ? 'bad' : 'b');
      line.innerHTML = h + '</svg>';
      if (g.wrong) v.say('bad', '<p><strong>The program buys a 250 mm blade for a 210 mm saw.</strong> The order arrived ' + (g.fixAt - g.orderAt) + ' minutes before the corrected size.' + (o.fix === 'merge' ? ' The record does end up right, but the blade is already being cut.' : '') + '</p>');
      else v.say('ok', '<p><strong>The program buys the right blade.</strong> ' + ({ none: o.lagA > o.lagB ? 'Only just.' : 'But only because the tools log happened to be quick enough.', one: 'The correction sits ahead of the order in the same log. In return, every event of both kinds now goes through one leader.', clock: 'The program holds the order until the tools log has shown it something with a higher number, so it knows that nothing earlier is missing. It waited ' + g.held + ' min, and it does so for every order, related or not.', cause: g.held ? 'The order says "I depend on the correction", so the program waited ' + g.held + ' min for it.' : 'The order names the correction, which had already arrived, so there was no wait.', merge: 'Again, only because of lucky timing. Merging does not delay anything.' })[o.fix] + '</p>');
    }
    lab.off(UI.onSize(line, draw)); draw();
  };

  /* Sheet 6 */
  Labs.badges = function (body) {
    var b = new Models.Badges(), svc = el('div', { class: 'svc' }), cols = el('div', { class: 'two' }), v = UI.verdict(), note = el('p', { class: 'say', role: 'status', 'aria-live': 'polite' });
    var up = UI.toggle('Training desk is running', true, function (on) { b.up = on; say(on ? 'The training desk is back.' : 'The training desk is down. Try to lend a saw.'); });
    var slow = UI.toggle('Feed to the counter is delayed', false, function (on) { b.setSlow(on); say(on ? 'Badge changes now wait on the way to the counter.' : 'The feed has caught up.'); });
    function say(t) { note.textContent = t; v.clear(); draw(); }
    function has(x) { return x ? 'badge' : 'no badge'; }
    function lend(who) {
      var l = b.lend(who);
      say('Loan ' + b.loans.length + ', ' + who + ': asking gave ' + (l.ask === null ? 'an error' : '"' + has(l.ask) + '"') + ', the copy says "' + has(l.sub) + '".');
    }
    function change(who) {
      var e = b.change(who);
      if (!e) say('Nobody can change a badge while the training desk is down.');
      else say(who + (e.ok ? ' passed the course and has a badge. ' : '\'s badge has expired. ') + (b.slow ? 'The counter has not heard yet.' : 'The counter heard at once.'));
    }
    body.append(el('div', { class: 'ctl' }, btn('Lend a chainsaw to Ines', function () { lend('Ines'); }, 'main'), btn('Lend one to Tobi', function () { lend('Tobi'); }, 'main'), btn('Change Ines\'s badge', function () { change('Ines'); }), btn('Change Tobi\'s badge', function () { change('Tobi'); })),
      el('div', { class: 'ctl' }, up, slow), note, svc, cols, el('h4', { class: 'sub', text: 'Safety review: which loans approved by the copy broke the badge rule?' }),
      el('div', { class: 'ctl' }, btn('Judge by today\'s badges', function () { review('today'); }), btn('Judge by the badges at the time', function () { review('then'); })), v);
    function list(a) { return (a.length > 1 ? 'loans ' : 'loan ') + a.join(', '); }
    function review(how) {
      if (!b.loans.some(function (l) { return l.sub; })) { v.say('info', '<p>The copy has not approved a loan yet. Lend a saw to someone with a badge first.</p>'); return; }
      var real = b.review('then'), got = b.review(how), extra = got.filter(function (x) { return real.indexOf(x) < 0; }), miss = real.filter(function (x) { return got.indexOf(x) < 0; });
      if (extra.length || miss.length) v.say('bad', '<p><strong>The review is wrong.</strong> ' + (extra.length ? 'It blames ' + list(extra) + ', although the badge was valid that day. ' : '') + (miss.length ? 'It clears ' + list(miss) + ', although there was no valid badge that day. ' : '') + 'The loans have not changed. The badges have.</p>');
      else if (how === 'today') v.say('ok', '<p><strong>' + (got.length ? 'It finds ' + list(got) : 'It finds nothing wrong') + ', and that happens to be right.</strong> No badge that matters has changed since. Lend a saw to Ines, change her badge, and judge again.</p>');
      else v.say(real.length ? 'bad' : 'ok', real.length ? '<p><strong>' + list(real).replace('l', 'L') + ' really did break the rule.</strong> The badge had expired, and the news had not reached the counter. That is the price of a copy that lags, and this review can show it.</p>' : '<p><strong>Every loan was fine on the day it was made.</strong> Run this review next year and you get the same answer.</p>');
    }
    function col(title, sub, s, key) {
      return el('div', { class: 'panel' }, el('h4', { html: title + '<small>' + sub + '</small>' }), el('dl', { class: 'stats' }, el('div', {}, el('dt', { text: 'Average time' }), el('dd', { text: s.ok ? (s.ms / s.ok).toFixed(1) + ' ms' : 'none yet' })), el('div', {}, el('dt', { text: 'Could not answer' }), el('dd', { class: s.failed ? 'bad' : '', text: s.failed }))),
        el('ol', { class: 'rows' }, b.loans.slice(-4).map(function (l) { var x = l[key], stale = x !== null && x !== b.asOf(l.at, l.who); return el('li', { class: x === null || stale ? 'off' : '', html: '<span class="id">' + (b.loans.indexOf(l) + 1) + '</span> ' + l.who + ' <em>' + (x === null ? 'nobody can say' : x ? 'lent' : 'refused') + '</em>' + (stale ? '<small>decided on old news</small>' : '') }); })));
    }
    function draw() {
      svc.className = 'svc' + (b.up ? '' : ' down');
      svc.innerHTML = '<b>Training desk</b><span>' + (b.up ? 'Ines: ' + has(b.desk.Ines) + '. Tobi: ' + has(b.desk.Tobi) : UI.icon('warn') + ' Down') + '</span><b>Counter\'s copy</b><span>Ines: ' + has(b.copy.Ines) + '. Tobi: ' + has(b.copy.Tobi) + (b.feed.length ? ' (' + b.feed.length + ' change' + (b.feed.length > 1 ? 's' : '') + ' on the way)' : '') + '</span>';
      cols.innerHTML = ''; cols.append(col('Ask every time', 'a network call per loan, 40 ms here', b.ask, 'ask'), col('Listen and keep a copy', 'read from local memory, 0.5 ms here', b.sub, 'sub'));
    }
    draw();
  };
})();
