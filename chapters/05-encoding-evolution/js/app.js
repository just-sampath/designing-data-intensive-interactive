/* Bays, pace, progress, the counter at the end of each bay, and redeliveries of missed ideas. */
(function () {
  'use strict';
  var el = UI.el, fill = UI.fill, btn = UI.btn;
  /* slug, title, minutes on the full tour, minutes on the quick pass (0 = left out) */
  var BAYS = [
    ['two-versions', 'Two versions on duty', 6, 5], ['packing', 'Objects can\'t be posted', 6, 0], ['text-labels', 'Text formats and their small print', 7, 0],
    ['json-schema', 'A rulebook for JSON', 6, 0], ['weigh-in', 'The weigh-in', 5, 4], ['numbers-for-names', 'Numbers instead of names', 6, 0],
    ['changing-the-form', 'Changing a numbered form', 5, 4], ['two-forms', 'Avro reads with two forms', 8, 7], ['which-form', 'Which form packed this?', 7, 0],
    ['shelves', 'The shelf remembers everything', 6, 5], ['calling', 'Calling another office', 6, 5], ['contracts', 'Contracts between offices', 8, 4],
    ['doors', 'Finding an open door', 6, 0], ['half-done', 'Finishing what was half done', 6, 0], ['messages', 'Leave a message', 7, 5],
    ['night-shift', 'Night shift', 8, 8], ['desk-card', 'Desk card', 0, 0]
  ];
  /* The desk card is the last entry and isn't counted; the night shift is the last counted bay and has no questions. */
  var CARD = BAYS.length - 1, TOTAL = CARD, CORE = BAYS.filter(function (b) { return b[3]; }).length, KEY = 'ddia.05.state', S = { pace: 'full', done: {}, missed: [], last: null, open: {} };
  try { var old = JSON.parse(localStorage.getItem(KEY)); if (old && old.done && Array.isArray(old.missed)) { S = old; S.open = S.open || {}; } } catch (e) { /* start fresh */ }
  /* What each bay is about, in a word or two, for the sheet of stamps on the front counter. */
  var TOPIC = ['Versions', 'Objects', 'Text', 'JSON rules', 'Weigh-in', 'Protobuf', 'Safe edits', 'Avro', 'Registry', 'Databases', 'Remote calls', 'Contracts', 'Discovery', 'Workflows', 'Messages', 'Night shift'];
  var here = -1, stampedNow = -1;

  function doneCount() { return Object.keys(S.done).length; }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      localStorage.setItem('ddia.progress.05', JSON.stringify({ done: doneCount(), total: TOTAL, last: S.last === null ? 'Front counter' : BAYS[S.last][1], updated: Date.now() }));
    } catch (e) { /* works without storage */ }
  }
  function quick() { return S.pace === 'quick'; }
  function mins(i) { return quick() && BAYS[i][3] ? BAYS[i][3] : BAYS[i][2]; }
  function inPass(i) { return !quick() || i === CARD || BAYS[i][3] > 0; }
  function nextOf(i) { for (var n = i + 1; n < BAYS.length; n++) if (inPass(n)) return n; return -1; }
  /* Stamps collected against stamps on offer at this pace. */
  function tally() { var d = 0, t = 0; BAYS.forEach(function (b, i) { if (i < CARD && inPass(i)) { t++; if (S.done[i + 1]) d++; } }); return [d, t]; }
  /* Where to carry on: the bay you were in, or the next one without a stamp. */
  function resumeAt() {
    if (S.last === null) return 0;
    var i, open = function (k) { return k < CARD && inPass(k) && !S.done[k + 1]; };
    if (S.last < CARD && !S.done[S.last + 1]) return S.last;
    for (i = S.last + 1; i < CARD; i++) if (open(i)) return i;
    for (i = 0; i < CARD; i++) if (open(i)) return i;
    return CARD;
  }
  function say(t) { document.getElementById('announce').textContent = t; }

  /* ---------- rack ---------- */
  var rack = document.getElementById('rack'), opener = document.querySelector('.rack-open'), list = document.querySelector('.rack-list');
  function drawRack() {
    fill(list, BAYS.map(function (b, i) {
      var note = i === CARD ? '' : S.done[i + 1] ? 'stamped' : inPass(i) ? '' : 'not in the quick pass';
      return el('li', el('a', { href: '#' + b[0], 'aria-current': i === here ? 'page' : null }, el('span', { html: Stamps.svg(i, 0, !!S.done[i + 1]).replace(/<text[^>]*>.*?<\/text>/, '') }), el('span', (i < CARD ? (i + 1) + '. ' : '') + b[1], note ? el('small', note) : null)));
    }));
    document.querySelector('.rack-now').textContent = here < 0 ? 'Front counter' : (here < CARD ? (here + 1) + '. ' : '') + BAYS[here][1];
    document.querySelector('.rack-short').textContent = here < 0 || here === CARD ? 'Bays' : 'Bay ' + (here + 1);
    var got = tally(); document.querySelector('.rack-count').textContent = got[0] + '/' + got[1];
    opener.setAttribute('aria-label', 'All bays. Now at: ' + document.querySelector('.rack-now').textContent + '. ' + got[0] + ' of ' + got[1] + ' stamped.');
    document.querySelectorAll('input[name=pace-nav], input[name=pace-cover]').forEach(function (r) { r.checked = r.value === S.pace; });
    var begin = document.getElementById('begin'), res = document.getElementById('resume');
    document.getElementById('front-counter').classList.toggle('known', S.last !== null);
    var to = resumeAt(); begin.href = '#' + BAYS[to][0];
    begin.textContent = S.last === null ? 'Start with bay 1' : to === CARD ? 'Open the desk card' : 'Carry on at bay ' + (to + 1);
    res.textContent = S.last === null ? '' : to === CARD ? 'Every bay is stamped.' : BAYS[to][1] + '. ' + got[0] + ' of ' + got[1] + ' stamped.';
    fill(document.querySelector('.sheet-list'), TOPIC.map(function (t, i) {
      var out = !inPass(i), done = !!S.done[i + 1];
      return el('li', el('a' + (out ? '.out' : ''), { href: '#' + BAYS[i][0], 'aria-label': 'Bay ' + (i + 1) + ', ' + BAYS[i][1] + '. ' + (done ? 'Stamped.' : out ? 'Not in the quick pass.' : mins(i) + ' minutes.') }, el('span', { html: Stamps.svg(i, mins(i), done) }), el('b', t)));
    }));
    document.querySelector('.sheet-note').textContent = got[0] + ' of ' + got[1] + ' postmarked so far. Answer the questions at the end of a bay to get its postmark.' + (quick() ? ' The faded ones aren\'t in the quick pass.' : '');
  }
  function shut() { rack.classList.remove('open'); opener.setAttribute('aria-expanded', 'false'); }
  opener.addEventListener('click', function () { var o = rack.classList.toggle('open'); opener.setAttribute('aria-expanded', String(o)); if (o) { var c = rack.querySelector('[aria-current]'); if (c) c.scrollIntoView({ block: 'nearest' }); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && rack.classList.contains('open')) { shut(); opener.focus(); } });
  document.addEventListener('pointerdown', function (e) { if (rack.classList.contains('open') && !e.target.closest('.desk')) shut(); });
  rack.addEventListener('click', function (e) { if (e.target.closest('a')) shut(); });
  document.addEventListener('change', function (e) {
    if (e.target.name !== 'pace-nav' && e.target.name !== 'pace-cover') return;
    S.pace = e.target.value; S.open = {}; save(); drawRack(); if (here >= 0) dress(here);
    say(quick() ? 'Quick pass: ' + CORE + ' bays, some sections folded away.' : 'Full tour: all ' + TOTAL + ' bays.');
  });
  var wipe = document.querySelector('.wipe'), sure = false;
  wipe.addEventListener('click', function () {
    if (!sure) { sure = true; wipe.textContent = 'Tap again to clear everything'; setTimeout(function () { sure = false; wipe.textContent = 'Clear my progress'; }, 4000); return; }
    S = { pace: S.pace, done: {}, missed: [], last: null, open: {} }; sure = false; wipe.textContent = 'Clear my progress';
    try { localStorage.removeItem('ddia.05.parcel'); localStorage.removeItem('ddia.05.shift'); } catch (e) { /* fine */ }
    document.dispatchEvent(new CustomEvent('wiped')); Sample.fresh(); save(); stampedNow = -1; if (here >= 0) dress(here); drawRack(); say('Progress cleared.');
  });

  /* ---------- a bay ---------- */
  function dress(i) {
    var bay = document.getElementById(BAYS[i][0]), head = bay.querySelector('.bay-head'), n = i + 1;
    var st = head.querySelector('.bay-stamp') || head.appendChild(el('div.bay-stamp'));
    st.innerHTML = Stamps.svg(i, mins(i), !!S.done[n]); st.classList.toggle('fresh', stampedNow === n);
    if (n < TOTAL) {
      var tools = head.querySelector('.bay-tools') || head.appendChild(el('div.bay-tools'));
      fill(tools, el('span', 'About ' + mins(i) + ' minutes.'), el('a', { href: '#' + BAYS[i][0], onclick: function (e) { e.preventDefault(); var c = bay.querySelector('.counter'); c.scrollIntoView({ block: 'start' }); var start = [].find.call(c.querySelectorAll('button'), function (b) { return b.textContent === 'Ask me'; }); if (start) start.click(); c.querySelector('h3').focus({ preventScroll: true }); } }, S.done[n] ? 'Stamped. Answer the questions again' : 'Know this already? Go straight to the questions'), !inPass(i) ? el('span', 'This bay isn\'t part of the quick pass.') : null);
    }
    /* The way out of a bay: what to remember on one side, the questions on the other. Stacked on small screens. */
    if (n < TOTAL && !bay.querySelector('.closing')) {
      var take = bay.querySelector(':scope > .takeaway'), wire = take.previousElementSibling, notes = el('div.closing-notes'), end = el('div.closing', notes, el('div.counter'));
      bay.insertBefore(end, take); if (wire.classList.contains('wire')) notes.appendChild(wire); notes.appendChild(take);
      counter(end.querySelector('.counter'), n);
    }
    /* On the quick pass, the extra sections of a core bay fold into one line that says what was left out. */
    bay.querySelectorAll('[data-extra]').forEach(function (x, k) {
      var id = BAYS[i][0] + k, fold = x.previousElementSibling && x.previousElementSibling.classList.contains('folded') ? x.previousElementSibling : null, hide = quick() && BAYS[i][3] > 0 && !S.open[id];
      if (hide && !fold) x.parentNode.insertBefore(el('div.folded', el('span', el('b', 'Left out of the quick pass: '), x.dataset.extra), btn('Show it', function () { S.open[id] = true; save(); dress(i); wake(bay); }, 'quiet')), x);
      if (!hide && fold) fold.remove();
      x.hidden = hide;
    });
    if (!bay.querySelector('.bay-next')) bay.appendChild(el('div.bay-next'));
    var nx = nextOf(i), pv = -1; for (var p = i - 1; p >= 0; p--) if (inPass(p)) { pv = p; break; }
    fill(bay.querySelector('.bay-next'), el('a.btn.quiet', { href: pv < 0 ? '#front-counter' : '#' + BAYS[pv][0] }, pv < 0 ? 'Front counter' : 'Back: ' + BAYS[pv][1]), nx >= 0 ? el('a.btn', { href: '#' + BAYS[nx][0] }, 'Next: ' + BAYS[nx][1]) : el('a.btn', { href: '../06-replication/index.html' }, 'Next chapter: Replication'));
  }
  function wake(scope) {
    scope.querySelectorAll('[data-lab]').forEach(function (r) { if (r.dataset.awake || r.closest('[hidden]')) return; r.dataset.awake = '1'; Labs[r.dataset.lab](r); });
  }
  function route() {
    var slug = decodeURIComponent(location.hash.slice(1)), i = BAYS.findIndex(function (b) { return b[0] === slug; });
    if (slug && slug !== 'front-counter' && i < 0) { if (slug === 'main') return; }
    var first = here === -1 && !route.ran; route.ran = true; here = i;
    document.getElementById('front-counter').hidden = i >= 0;
    BAYS.forEach(function (b, k) { document.getElementById(b[0]).hidden = k !== i; });
    if (i >= 0) { S.last = i; dress(i); wake(document.getElementById(BAYS[i][0])); if (i === CARD) redeliveries(); document.title = BAYS[i][1] + ' | Sorting Office No. 5'; }
    else document.title = 'Sorting Office No. 5: encoding and evolution, byte by byte';
    save(); drawRack(); window.scrollTo(0, first ? spot() : 0); settle();
    /* Keep the current bay in view when the rack is a tall sidebar on a short screen. */
    var now = list.querySelector('[aria-current]'); if (now && list.scrollHeight > list.clientHeight) list.scrollTop = Math.max(0, now.offsetTop - list.offsetTop - list.clientHeight / 2);
    if (!first) document.getElementById('main').focus({ preventScroll: true });
  }

  /* A phone may drop the page while you read a message. Coming back to the same bay brings you back to the same line. */
  var SPOT = 'ddia.05.spot';
  function spot() { try { var p = JSON.parse(sessionStorage.getItem(SPOT)); return p && p.bay === here ? p.y : 0; } catch (e) { return 0; } }
  window.addEventListener('pagehide', mark); document.addEventListener('visibilitychange', function () { if (document.hidden) mark(); });
  function mark() { try { sessionStorage.setItem(SPOT, JSON.stringify({ bay: here, y: Math.round(window.scrollY) })); } catch (e) { /* fine */ } }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* Beside a tall bench the explanation travels along, but only when all of it fits on the screen. */
  function settle() {
    var bay = here < 0 ? null : document.getElementById(BAYS[here][0]), top = window.innerWidth < 1200 ? 76 : 28;
    if (bay) bay.querySelectorAll('.pair > .say, .closing-notes').forEach(function (s) { s.classList.toggle('follows', s.offsetHeight + top + 20 < window.innerHeight); });
  }
  window.addEventListener('resize', settle); if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);

  /* ---------- questions ---------- */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function askOne(box, q, lead, onanswer) {
    var why = el('div', { 'aria-live': 'polite' }), more = el('div.btn-row'), opts = el('div.quiz-a'), answered = false;
    shuffle(q.options.map(function (o, k) { return [o, k]; })).forEach(function (p) {
      var bt = el('button', { type: 'button', onclick: function () {
        if (answered) return; answered = true; var ok = p[1] === 0;
        opts.querySelectorAll('button').forEach(function (x) { x.disabled = true; if (x.right) x.classList.add('right'); });
        if (!ok) bt.classList.add('wrong');
        fill(why, el('p.quiz-why.' + (ok ? 'good' : 'bad'), el('b', ok ? 'Right.' : 'Not quite.'), p[0][1], ok ? '' : ' The answer is marked above: ' + q.options[0][1].charAt(0).toLowerCase() + q.options[0][1].slice(1)));
        fill(more, onanswer(ok)); var f = more.querySelector('button, a'); if (f) f.focus({ preventScroll: true });
      } }, p[0][0]);
      bt.right = p[1] === 0; opts.appendChild(bt);
    });
    fill(box, lead, el('p.quiz-q', q.ask), opts, why, more);
  }
  function miss(bay, idx, form) { S.missed = S.missed.filter(function (m) { return m.bay !== bay || m.idx !== idx; }); S.missed.push({ bay: bay, idx: idx, form: form }); save(); }
  function clear(bay, idx) { S.missed = S.missed.filter(function (m) { return m.bay !== bay || m.idx !== idx; }); save(); }
  function counter(root, n) {
    var box = el('div.counter-in'); root.appendChild(box);
    var set = Questions[n], title = el('h3', { tabindex: '-1' }, 'At the counter'), queue, right, asked, slips;
    function open() {
      /* One idea missed in an earlier bay comes back here first, asked in its other form. */
      var due = S.missed.filter(function (m) { return m.bay !== n; }).slice(0, 1);
      queue = due.map(function (m) { return { bay: m.bay, idx: m.idx, form: m.form, back: true }; }).concat(set.map(function (c, k) { return { bay: n, idx: k, form: 'a' }; }));
      right = 0; asked = 0; slips = 0;
      fill(box, title, el('p', 'Three short questions. Get the first two right and you can skip the third. Miss one and the idea comes back in a later bay, asked another way.' + (due.length ? ' One idea from bay ' + due[0].bay + ' is being redelivered first.' : '')), el('div.btn-row', btn('Ask me', next, 'hot')));
    }
    function next() {
      var it = queue.shift(), c = Questions[it.bay][it.idx];
      askOne(box, c[it.form], el('div', title, el('p', it.back ? 'Redelivered from bay ' + it.bay + ': ' + c.idea.toLowerCase() : 'Question ' + (++asked) + ' of 3: ' + c.idea.toLowerCase())), function (ok) {
        if (ok) { clear(it.bay, it.idx); if (!it.back) right++; } else { miss(it.bay, it.idx, it.form === 'a' ? 'b' : 'a'); if (!it.back) slips++; }
        if (!queue.length) return btn('Stamp this bay', finish, 'hot');
        if (!it.back && right === 2 && !slips && asked === 2) return [btn('Two for two: stamp this bay', finish, 'hot'), btn('Ask the third anyway', next, 'quiet')];
        return btn('Next question', next);
      });
    }
    function finish() {
      stamp(n);
      var nx = nextOf(n - 1);
      fill(box, el('h3', { tabindex: '-1' }, 'Bay ' + n + ' is stamped'), el('p', slips ? (slips === 1 ? 'One idea' : slips + ' ideas') + ' will come back later in another form. That is how it sticks.' : 'You clearly have this one.'), el('div.btn-row', nx >= 0 ? el('a.btn.hot', { href: '#' + BAYS[nx][0] }, 'Next: ' + BAYS[nx][1]) : null, btn('Ask me again', open, 'quiet')));
      box.querySelector('h3').focus({ preventScroll: true });
    }
    open();
  }
  function stamp(n) { S.done[n] = true; stampedNow = n; save(); dress(n - 1); drawRack(); say('Bay ' + n + ' stamped. ' + tally().join(' of ') + '.'); }
  document.addEventListener('shift-over', function () { stamp(TOTAL); });
  function redeliveries() {
    var root = document.getElementById('redeliveries');
    if (!S.missed.length) { fill(root); root.hidden = true; return; }
    root.hidden = false;
    var box = el('div.counter-in'); fill(root, el('div.counter', box));
    var left = S.missed.slice();
    function next() {
      var it = left.shift();
      if (!it) { fill(box, el('h3', 'Redeliveries'), el('p', S.missed.length ? S.missed.length + ' still to settle. They will wait here.' : 'All settled. Nothing is waiting for you.')); return; }
      var c = Questions[it.bay][it.idx];
      askOne(box, c[it.form], el('div', el('h3', 'Redeliveries'), el('p', 'Ideas you missed, asked another way. This one is from bay ' + it.bay + ': ' + c.idea.toLowerCase())), function (ok) { if (ok) clear(it.bay, it.idx); else miss(it.bay, it.idx, it.form === 'a' ? 'b' : 'a'); return btn(left.length ? 'Next' : 'Done', next); });
    }
    next();
  }

  wake(document.getElementById('front-counter'));
  window.addEventListener('hashchange', route);
  route();
})();
