/* Labs for sheets 7 to 11. The rules live in models.js. */
(function () {
  'use strict';
  var el = UI.el, btn = UI.btn;

  /* Sheet 7 */
  Labs.boundary = function (body) {
    var NAMES = { scan: 'Just the list of bookings', index: 'One page per day', cache: 'Day pages plus 20 ready answers', all: 'Every date range ready' }, IDS = ['scan', 'index', 'cache', 'all'], at = 1;
    var o = { file: 300, days: 60, writes: 30, reads: 300 }, won = { scan: 0, index: 0, all: 0 };
    function nice(x) { var n = Math.pow(10, x), p = Math.pow(10, Math.floor(x)); return Math.round(n / p) * p; }
    function many(x) { return UI.num(nice(x)); }
    var dial = el('div', { class: 'dial' }), mark = el('input', { type: 'range', min: 0, max: 3, step: 1, value: 1, 'aria-label': 'Where the write path meets the read path' });
    mark.addEventListener('input', function () { at = +mark.value; draw(); });
    var bars = el('div', { class: 'cost' }), v = UI.verdict(), goals = el('ul', { class: 'goals' });
    var ctl = el('div', { class: 'two' },
      UI.slide('Bookings on file', { min: 1, max: 5, step: 0.5, value: 2.5, fmt: many }, function (x) { o.file = nice(x); draw(); }),
      UI.slide('How far ahead people can book', { min: 7, max: 365, value: 60, fmt: function (x) { return x + ' days'; } }, function (x) { o.days = x; draw(); }),
      UI.slide('New bookings per hour', { min: 0, max: 4, step: 0.5, value: 1.5, fmt: many }, function (x) { o.writes = nice(x); draw(); }),
      UI.slide('Searches per hour', { min: 0, max: 5, step: 0.5, value: 2.5, fmt: many }, function (x) { o.reads = nice(x); draw(); }));
    body.append(dial, ctl, bars, v, goals);
    dial.append(el('div', { class: 'dial-ends' }, el('span', { text: 'Do it when asked' }), el('span', { text: 'Do it in advance' })), mark, el('div', { class: 'dial-pic', 'aria-hidden': 'true' }), el('p', { class: 'dial-say' }));
    function draw() {
      var m = Models.boundary(o), max = Math.max.apply(null, m.rows.map(function (r) { return r.total; })), top = Math.log10(max + 1);
      mark.setAttribute('aria-valuetext', NAMES[IDS[at]]);
      mark.style.setProperty('--p', (100 * at / 3) + '%'); dial.querySelector('.dial-pic').innerHTML = '<span style="flex:' + (at + 0.6) + '">write path</span><b></b><span style="flex:' + (3.6 - at) + '">read path</span>';
      dial.querySelector('.dial-say').innerHTML = '<strong>' + NAMES[IDS[at]] + '.</strong> ' + ['Each search reads all ' + UI.num(o.file) + ' bookings to see which ones overlap the dates.', 'Each three-day booking is noted on three day pages. Each search opens the pages for its three days.', 'Four in five searches are for popular dates, and those answers are waiting. Each new booking is checked against all 20.', 'A calendar of ' + o.days + ' days has ' + UI.num(Models.ranges(o.days)) + ' possible date ranges. One booking changes about ' + UI.num(Models.touched(o.days, Models.SPAN)) + ' of them.'][at];
      bars.innerHTML = '<h4>Entries touched per hour<small>The scale is compressed (logarithmic), so read the numbers too</small></h4>';
      m.rows.forEach(function (r, i) {
        function b(kind, x) { return '<div class="cb ' + kind + '"><i style="width:' + Math.max(0.6, 100 * Math.log10(x + 1) / top) + '%"></i><span>' + (kind === 'w' ? 'write ' : 'read ') + UI.num(x) + '</span></div>'; }
        bars.append(el('div', { class: 'cr' + (i === at ? ' on' : ''), html: '<b>' + NAMES[r.id] + (r.id === m.best ? '<em>' + UI.icon('ok') + ' cheapest</em>' : '') + '</b><div>' + b('w', r.write) + b('r', r.read) + '</div>' }));
      });
      var mine = m.rows[at], best = m.rows.filter(function (r) { return r.id === m.best; })[0];
      if (mine.id === m.best) v.say('ok', '<p><strong>Good position for this workload.</strong> ' + UI.num(mine.total) + ' entries an hour in total.</p>');
      else v.say('bad', '<p><strong>' + (mine.total / best.total >= 10 ? UI.num(mine.total / best.total) : (mine.total / best.total).toFixed(1)) + ' times the work of the cheapest option</strong>, which is "' + NAMES[m.best].toLowerCase() + '". Most of yours is on the ' + (mine.write > mine.read ? 'write' : 'read') + ' side.</p>');
      if (m.best in won) won[m.best] = 1;
      goals.innerHTML = ''; [['scan', 'Find a workload where the plain list is cheapest'], ['index', 'Find one where day pages alone win'], ['all', 'Find one where preparing every range wins']].forEach(function (g) { goals.append(el('li', { class: won[g[0]] ? 'got' : '', html: (won[g[0]] ? UI.icon('ok') : '<i></i>') + '<span>' + g[1] + '</span>' })); });
    }
    draw();
  };

  /* Sheet 8 */
  Labs.handset = function (body, lab) {
    var mode = 'push', h, run = true, hist = [], T = Models.Handset.TOOLS;
    var modes = UI.pick('How does the phone hear about changes?', [['reload', 'Reload', 'only when you ask'], ['poll', 'Poll', 'every 5 beats'], ['push', 'Push', 'follow the log']], mode, function (x) { mode = x; fresh(); });
    var under = UI.toggle('In the basement, no signal', false, function (on) { var n = h.setOnline(!on); if (!on) say(n ? 'Signal is back. ' + (mode === 'push' ? 'The phone asked for everything after entry ' + h.from + ' and got ' + n + ' change' + (n > 1 ? 's' : '') + '.' : mode === 'poll' ? 'The phone fetched the whole list again.' : 'The screen is still old. Press "Reload the screen".') : 'Signal is back. Nothing was missed.'); else say('No signal. The other members carry on upstairs.'); tell(); draw(); });
    var play = btn('Pause', function () { run = !run; play.textContent = run ? 'Pause' : 'Run'; draw(); }), step = btn('One beat', function () { beat(); }), rel = btn('Reload the screen', function () { say(h.fetchAll() ? 'Fresh copy of the whole list.' : 'No signal, so there is nothing to load from.'); draw(); });
    var note = el('p', { class: 'say', role: 'status', 'aria-live': 'polite' }), wrap = el('div', { class: 'hs' }), stats = UI.stats([['behind', 'Changes behind right now'], ['avg', 'Behind on average'], ['req', 'Requests sent']]), spark = el('div', { class: 'spark' });
    body.append(modes, el('div', { class: 'ctl' }, play, step, rel, under), note, wrap, stats, spark);
    var top = el('p', { class: 'ph-top' }), bot = el('p', { class: 'ph-bot' });
    var keys = T.map(function (t) { return el('button', { type: 'button', onclick: function () { var x = h.phone[t]; if (x !== null) { say(x === 'you' ? 'You already have it.' : 'The phone thinks ' + x + ' has it.'); return; } h.borrow(t); say(h.online ? '' : 'Shown as yours straight away. The request waits on the phone.'); tell(); draw(); } }); });
    var phone = el('div', {}, top, el('div', { class: 'ph-list' }, keys), bot), srv = el('div', { class: 'panel' });
    wrap.append(srv, phone);
    function say(t) { note.textContent = t; }
    function tell() { h.notes.forEach(function (n) { note.textContent += n.ok ? ' Your ' + n.tool.toLowerCase() + ' is confirmed.' : ' Sorry: ' + n.who + ' took the ' + n.tool.toLowerCase() + ' first, so your request was refused.'; }); h.notes = []; }
    function fresh() { h = new Models.Handset(mode, 11); hist = []; under.input.checked = false; say('Tap a tool on the phone to borrow it.'); draw(); }
    function beat() { h.tick(); hist.push({ n: h.log.length - h.offset, off: !h.online }); if (hist.length > 60) hist.shift(); draw(); }
    function who(x, mine) { return x === null ? 'On the shelf' : x === 'you' ? (mine ? 'Yours, waiting for signal' : 'Yours') : 'With ' + x; }
    function draw() {
      var lag = h.log.length - h.offset, start = Math.max(0, h.log.length - 6); srv.innerHTML = '';
      srv.append(el('h4', { html: 'Server log<small>' + h.log.length + ' entries</small>' }), el('ol', { class: 'rows' }, h.log.slice(start).map(function (e, i) { var n = start + i + 1; return el('li', { class: n > h.offset ? 'fresh' : '', html: '<span class="id">' + n + '</span> ' + e.tool + ' <em>' + (e.who === null ? 'returned' : e.who === 'you' ? 'to you' : 'to ' + e.who) + '</em>' + (n > h.offset ? '<small>phone has not seen it</small>' : '') }); }), !h.log.length ? el('li', { text: 'Nothing yet' }) : null));
      // The phone is built once and updated in place, so a focused or half-tapped button survives each beat.
      phone.className = 'phone' + (h.online ? '' : ' off'); top.innerHTML = h.online ? 'Online' : UI.icon('warn') + ' No signal';
      T.forEach(function (t, i) {
        var x = h.phone[t], wait = h.outbox.some(function (q) { return q.tool === t; }), wrong = x !== h.server[t] && !wait, b = keys[i];
        var html = '<b>' + t + '</b><span>' + who(x, wait) + '</span>' + (wrong ? '<small>' + UI.icon('warn') + ' out of date</small>' : '');
        b.className = wrong ? 'off' : ''; if (x !== null) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
        if (b.html !== html) b.innerHTML = b.html = html;
      });
      bot.textContent = mode === 'push' ? 'Last entry seen: ' + h.offset : 'Showing the list as of entry ' + h.offset;
      rel.hidden = mode !== 'reload'; stats.set('behind', lag, lag > 0); stats.set('avg', h.t ? (h.staleSum / h.t).toFixed(1) : '0'); stats.set('req', h.requests);
      spark.innerHTML = '<p class="small">Changes behind, over the last 60 beats. Striped background: no signal.</p><div>' + hist.map(function (x) { return '<i class="' + (x.off ? 'off' : '') + '"><b style="height:' + Math.min(100, x.n * 10) + '%"></b></i>'; }).join('') + '</div>';
    }
    lab.off(UI.beat(body, 1100, function () { if (run) beat(); }));
    if (UI.still()) { run = false; play.textContent = 'Run'; } fresh();
  };

  /* Sheet 9 */
  Labs.desk = function (body) {
    var d = new Models.Desk(), saw = 'Tile saw', wrap = el('div', { class: 'desk' }), v = UI.verdict();
    function go(e) { d.push(e); v.clear(); draw(); }
    var keep = UI.toggle('Store the questions', false, function (on) { d.keepReads = on; draw(); });
    body.append(el('div', { class: 'ctl' }, btn('Yuki asks once', function () { go({ type: 'ask', who: 'Yuki', tool: saw }); }, 'main'), btn('Keep Yuki posted', function () { go({ type: 'watch', who: 'Yuki', tool: saw }); }, 'main'), btn('Lend or return the saw', function () { go({ type: 'write', tool: saw, status: d.table[saw] === 'free' ? 'out' : 'free' }); }), keep), wrap,
      el('div', { class: 'ctl' }, btn('Why did Yuki go home without a saw?', why)), v);
    function why() {
      var ans = d.out.filter(function (o) { return o.to === 'Yuki'; }).pop();
      if (!d.keepReads) { v.say('bad', '<p><strong>The log cannot say.</strong> It has ' + d.inn.filter(function (e) { return e.type === 'write'; }).length + ' changes to the saw, and no trace of what Yuki was shown. Turn on "Store the questions".</p>'); return; }
      if (!ans) { v.say('info', '<p>Yuki has not asked anything yet. Let her ask, then try again.</p>'); return; }
      var w = d.inn.filter(function (e) { return e.type === 'write' && e.id <= ans.cause; }).pop();
      v.say('ok', '<p><strong>Her last answer was "' + ans.says + '"</strong>, sent because of event ' + ans.cause + '. ' + (w ? 'The saw had that status because of event ' + w.id + '.' : 'Nobody had touched the saw by then.') + (d.table[saw] !== ans.says ? ' It is "' + d.table[saw] + '" now, so looking at the table today would mislead you.' : '') + '</p>');
    }
    function line(e) { return e.type === 'write' ? 'Saw is now ' + e.status : e.type === 'ask' ? 'Yuki: is it free?' : 'Yuki: keep me posted'; }
    function draw() {
      wrap.innerHTML = ''; var ins = d.inn.filter(function (e) { return e.type === 'write' || d.keepReads; });
      wrap.append(el('div', { class: 'panel' }, el('h4', { html: 'Incoming events<small>' + (d.keepReads ? 'questions are stored' : 'only changes are stored') + '</small>' }), ins.length ? el('ol', { class: 'rows' }, ins.slice(-5).map(function (e) { return el('li', { html: '<span class="id">' + e.id + '</span> ' + line(e) }); })) : el('p', { class: 'small', text: 'Empty' })));
      wrap.append(el('div', { class: 'panel strong' }, el('h4', { text: 'On the desk' }), el('p', { html: 'Tile saw: <b>' + d.table[saw] + '</b>' }), el('p', { class: 'small', text: 'Standing questions' }), d.subs.length ? el('p', { class: 'chip', text: 'Yuki, tile saw' }) : el('p', { class: 'small', text: 'None. One-off questions leave nothing behind.' })));
      wrap.append(el('div', { class: 'panel' }, el('h4', { html: 'Answers going out<small>' + d.out.length + ' so far</small>' }), d.out.length ? el('ol', { class: 'rows' }, d.out.slice(-5).map(function (o) { return el('li', { html: 'To Yuki: <b>' + o.says + '</b> <em>from event ' + o.cause + '</em>' }); })) : el('p', { class: 'small', text: 'None yet' })));
    }
    draw();
  };
  var MONTHS = {
    may: [{ Drill: 9, Ladder: 8, Sander: 2 }, { 'Tile saw': 9, Ladder: 8, Drill: 1 }, { Sander: 10, Ladder: 7, 'Tile saw': 3 }],
    june: [{ Drill: 12, Ladder: 3 }, { Drill: 8, 'Tile saw': 5, Ladder: 2 }, { Ladder: 6, Drill: 5, Sander: 1 }],
    july: [{ 'Tile saw': 7, Sander: 6, Ladder: 1 }, { Drill: 6, Sander: 5, Ladder: 2 }, { Drill: 6, Ladder: 5, Sander: 4 }]
  };
  Labs.top = function (body) {
    var month = 'may', send = '1', wrap = el('div', { class: 'three' }), v = UI.verdict();
    body.append(UI.pick('Month', [['may', 'May'], ['june', 'June'], ['july', 'July']], month, function (x) { month = x; draw(); }), UI.pick('What does each shard send back?', [['1', 'Only its winner'], ['2', 'Its top two'], ['9', 'All its counts']], send, function (x) { send = x; draw(); }), wrap, v);
    function draw() {
      var S = MONTHS[month], t = Models.top(S, +send); wrap.innerHTML = '';
      S.forEach(function (s, i) {
        wrap.append(el('div', { class: 'panel' }, el('h4', { html: 'Shard ' + (i + 1) + '<small>members ' + ['A to H', 'I to P', 'Q to Z'][i] + '</small>' }), el('ul', { class: 'rows' }, Object.keys(s).sort(function (a, b) { return s[b] - s[a]; }).map(function (k) { var on = t.parts[i].indexOf(k) >= 0; return el('li', { class: on ? 'sent' : '', html: k + ' <em>' + s[k] + (on ? ', sent' : ', kept back') + '</em>' }); }))));
      });
      if (t.right) v.say('ok', '<p><strong>' + t.says + ', with ' + t.count + ' loans. Correct.</strong> ' + t.sent + ' numbers crossed the network' + (send === '9' ? '. With every count in hand, the last step cannot miss anything.' : ' this time. Try the other months before you trust it.') + '</p>');
      else v.say('bad', '<p><strong>The combined answer is ' + t.says.toLowerCase() + ', with ' + t.count + ' loans.</strong> ' + (t.says === t.truth ? 'The name is right and the number is not: the real count is ' + t.real + '.' : 'The real winner is the ' + t.truth.toLowerCase() + ', with ' + t.real + '. It was popular everywhere and first nowhere, so its counts were kept back.') + '</p>');
    }
    draw();
  };

  /* Sheet 10 */
  Labs.tap = function (body, lab) {
    var ID = [['none', 'No label'], ['server', 'Made by the app server'], ['tap', 'Made on the phone, each tap'], ['form', 'Made on the phone, once per form']], F = [['none', 'Nothing goes wrong'], ['lostIn', 'First request is lost'], ['lostOut', 'Answer to the phone is lost'], ['dbAck', 'Answer from the database is lost']];
    var o = { id: 'none', fault: 'lostOut', resume: false }, seen = {}, timer;
    var ids = UI.pick('Request label', ID, o.id, function (x) { o.id = x; idle(); }), fs = UI.pick('What goes wrong', F, o.fault, function (x) { o.fault = x; idle(); });
    var res = UI.toggle('App can ask the database about an unfinished transaction (as 2PC does)', false, function (x) { o.resume = x; seen = {}; idle(); grid(); });
    var lanes = el('div', { class: 'lanes' }), v = UI.verdict(), g = el('div', { class: 'gridwrap' });
    body.append(el('div', { class: 'two' }, ids, fs), el('div', { class: 'ctl' }, btn('Tap Hire', go, 'main'), res), lanes, v, g);
    lab.off(function () { clearTimeout(timer); });
    function idle() { clearTimeout(timer); v.clear(); lanes.innerHTML = '<p class="small">Press "Tap Hire" to send the request.</p>'; grid(); }
    function go() {
      clearTimeout(timer); var r = Models.tap(o), i = 0, L = { phone: 'Phone', app: 'App server', db: 'Database' }; v.clear(); lanes.innerHTML = '';
      var ol = el('ol', { class: 'hops' }); lanes.append(ol);
      (function next() {
        if (i < r.log.length) { var s = r.log[i++]; ol.append(UI.pop(el('li', { class: 'h-' + s.where + (s.bad ? ' off' : ''), html: '<b>' + L[s.where] + '</b><span>' + s.text + '</span>' }))); if (UI.still()) next(); else timer = setTimeout(next, 330); return; }
        seen[o.id + o.fault] = r.charges; grid();
        if (r.right) v.say('ok', '<p><strong>Charged once.</strong> ' + ({ none: 'Because nothing repeated the work. ', lostIn: 'The first request never arrived, so only one was ever handled. ', lostOut: 'The second tap carried a label the database already had. ', dbAck: o.resume && o.id === 'none' ? 'The app settled the old transaction and did not repeat it. ' : 'The retry carried the same label, and the database refused it. ' })[o.fault] + (o.id === 'form' ? '' : 'Will it survive the other failures?') + '</p>');
        else v.say('bad', '<p><strong>Charged ' + r.charges + ' times: ' + 12 * r.charges + ' credits for one hire.</strong> ' + (o.fault === 'dbAck' ? 'The app could not tell that the first transaction had gone through.' : ({ none: 'Nothing connects the second tap to the first.', server: 'The server gave each request its own label, so the two looked different.', tap: 'Each tap made a new label, so the two looked different.' })[o.id]) + '</p>');
      })();
    }
    function grid() {
      var t = el('table', { class: 'grid', role: 'table' }, el('caption', { text: 'Times charged. Choose a cell to set it up, then press Tap Hire.' }), el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, el('th', { scope: 'col', role: 'columnheader', class: 'corner', text: 'Label' }), F.map(function (f) { return el('th', { scope: 'col', role: 'columnheader', text: f[1] }); }))));
      t.append(el('tbody', { role: 'rowgroup' }, ID.map(function (r) { return el('tr', { role: 'row' }, el('th', { scope: 'row', role: 'rowheader', text: r[1] }), F.map(function (f) { var c = seen[r[0] + f[0]]; return el('td', { role: 'cell' }, el('button', { type: 'button', class: 'cellb' + (o.id === r[0] && o.fault === f[0] ? ' on' : '') + (c === 1 ? ' ok' : c ? ' bad' : ''), 'aria-label': r[1] + ', ' + f[1] + ': ' + (c ? 'charged ' + c + ' times' : 'not tried'), onclick: function () { o.id = r[0]; o.fault = f[0]; ids.set(o.id); fs.set(o.fault); idle(); }, html: c ? (c === 1 ? UI.icon('ok') : UI.icon('warn')) + c : '?' })); })); })));
      g.innerHTML = ''; g.append(t);
    }
    idle();
  };

  /* Sheet 11 */
  Labs.claims = function (body) {
    var o = { rule: 'slot', key: 'region', shards: 3 }, seed = 3, list = null, v = UI.verdict(), wrap = el('div', { class: 'shards' }), info = el('p', { class: 'small' });
    var rule = UI.pick('Rule to protect', [['slot', 'One holder per tool and day'], ['member', 'Two bookings per member at most'], ['both', 'Both rules at once']], o.rule, function (x) { o.rule = x; run(); });
    var key = UI.pick('What picks the shard?', [['region', 'Nearest branch decides'], ['member', 'The member'], ['slot', 'The tool and the day']], o.key, function (x) { o.key = x; run(); });
    var sh = UI.slide('Shards', { min: 2, max: 4, value: 3 }, function (x) { o.shards = x; run(); });
    body.append(rule, key, el('div', { class: 'ctl' }, btn('Send 24 claims', function () { seed++; list = Models.claims(24, seed); run(); }, 'main'), btn('Replay the same claims', function () { if (list) run(true); }), sh), v, info, wrap);
    function run(again) {
      wrap.innerHTML = ''; if (!list) { v.say('info', '<p>Pick a rule and a key, then send some claims.</p>'); info.textContent = ''; return; }
      var r = Models.decide(list, o), late = o.rule === 'both' ? '<p>Each shard can protect only one of the two rules. Sheet 12 chains two shards together to protect both.</p>' : '';
      if (r.broken.length) v.say('bad', '<p><strong>' + r.broken.length + ' broken promise' + (r.broken.length > 1 ? 's' : '') + '.</strong> ' + r.broken.slice(0, 3).join('. ') + (r.broken.length > 3 ? ', and more' : '') + '. The clashing claims went to different shards, and neither shard knew about the other.</p>' + late);
      else v.say('ok', '<p><strong>No broken promises.</strong> ' + (o.rule === 'both' ? 'Lucky this time. Send another batch, because nothing guarantees it.' : again ? 'Same log, same winners.' : 'Every pair of claims that could clash met in the same shard.') + '</p>');
      info.textContent = r.yes + ' accepted, ' + (24 - r.yes) + ' rejected. The busiest shard handled ' + r.busiest + ' of 24.';
      r.shards.forEach(function (s, i) { wrap.append(el('div', { class: 'panel' }, el('h4', { text: 'Shard ' + (i + 1) }), el('ol', { class: 'claims' }, s.log.length ? s.log.map(function (c) { return el('li', { class: c.ok ? 'yes' : 'no', html: UI.icon(c.ok ? 'ok' : 'no') + '<span><b>' + c.c.who + '</b> ' + c.c.tool + ', ' + c.c.day + '</span><small>' + (c.ok ? 'accepted' : 'rejected') + '</small>' }); }) : el('li', { class: 'idle', text: 'Idle' })))); });
    }
    run();
  };
})();
