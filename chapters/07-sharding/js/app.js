/* Navigation, pace, progress, questions and the ideas that come back. */
(function () {
  'use strict';
  var K = window.Kit, el = K.el, $ = K.$, $$ = K.$$, App = {}, TOTAL = 14;
  var state = K.get('state', null) || {};
  state.sealed = state.sealed || {}; state.tested = state.tested || {}; state.missed = state.missed || {}; state.right = state.right || {}; state.open = state.open || {};
  if (state.pace !== 'quick') state.pace = state.pace === 'full' ? 'full' : null;
  var rooms = $$('.room'), stations = rooms.filter(function (r) { return r.dataset.n; }), here = null, built = {};
  var WALL = ['#FF6FAE', '#FF9A3C', '#2B73FF', '#EA1F4F', '#5FA800', '#19A98B', '#FF6FAE', '#E3A200', '#EA1F4F', '#2B73FF', '#5FA800', '#FF9A3C', '#8A4FD8', '#EA1F4F'];
  App.machines = {};                                       // station number -> function that builds its machines
  App.pace = function () { return state.pace || 'full'; };

  /* ---------- progress ---------- */
  function sealedCount() { return stations.filter(function (r) { return state.sealed[r.dataset.n]; }).length; }
  function save() {
    K.set('state', state);
    try {
      localStorage.setItem('ddia.progress.07', JSON.stringify({ done: sealedCount(), total: TOTAL, last: state.last ? title(state.last) : 'Plant entrance', updated: Date.now() }));
    } catch (e) { /* storage is off: the site still works, it just forgets */ }
  }
  function room(n) { return $('#s' + n); }
  function title(n) { return room(n).dataset.title; }
  function mins(r) { return +(App.pace() === 'quick' ? r.dataset.quick : r.dataset.full); }
  App.total = function (pace) { return stations.reduce(function (s, r) { return s + (+r.dataset[pace]); }, 0); };
  function status(n) { return state.sealed[n] ? (state.tested[n] ? 'tested out' : 'sealed') : (String(state.last) === String(n) ? 'you are here' : mins(room(n)) + ' min'); }

  function drawNav() {
    var bar = $('#belt-jars'), shelf = $('#shelf'), map = $('#map-list');
    bar.innerHTML = shelf.innerHTML = map.innerHTML = '';
    stations.forEach(function (r, i) {
      var n = r.dataset.n, done = !!state.sealed[n], cur = here === r, art = { fill: done ? 0.92 : cur ? 0.35 : 0, color: WALL[i], lidColor: done ? '#C90F45' : '#FFE28A' };
      bar.append(el('li', {}, [el('a', { href: '#s' + n, 'aria-current': cur ? 'step' : null, 'aria-label': 'Station ' + n + ', ' + r.dataset.title + (done ? ', sealed' : ''), title: r.dataset.title, html: Art.jar(art) + '<span aria-hidden="true">' + n + '</span>' })]));
      shelf.append(el('li', {}, [el('a', { href: '#s' + n }, [el('span', { class: 'shelf-jar', html: Art.jar(art) }), el('span', { class: 'shelf-n', text: n }), el('span', { class: 'shelf-t', text: r.dataset.title }), el('span', { class: 'shelf-s', text: status(n) })])]));
      map.append(el('li', {}, [el('a', { href: '#s' + n, 'aria-current': cur ? 'step' : null, 'data-close': '' }, [el('span', { class: 'map-jar', html: Art.jar(art) }), el('span', { text: n + '. ' + r.dataset.title }), el('small', { text: status(n) })])]));
    });
    shelf.append(el('li', {}, [el('a', { href: '#sheet' }, [el('span', { class: 'shelf-jar', html: Art.jar({ fill: 0.92, color: '#FF6FAE', mix: true }) }), el('span', { class: 'shelf-t', text: 'Recipe card' }), el('span', { class: 'shelf-s', text: '2 min' })])]));
    $('#map-label').textContent = here && here.dataset.n ? here.dataset.n + ' of ' + TOTAL : 'Plant map';
    $('#open-map').setAttribute('aria-label', here && here.dataset.n ? 'Plant map. You are at station ' + here.dataset.n + ' of ' + TOTAL : 'Plant map');
    $('#pace-label').textContent = App.pace() === 'quick' ? 'Quick pass' : 'Full tour';
    var go = $('#go'), next = state.last || 1, n = sealedCount();
    if (n === TOTAL) { go.textContent = 'Every jar is sealed. Open the recipe card'; go.href = '#sheet'; }
    else if (state.last || n) {
      if (state.sealed[next]) { for (next = 1; state.sealed[next];) next++; }
      go.textContent = 'Continue at station ' + next + ': ' + title(next); go.href = '#s' + next;
    } else { go.textContent = 'Start at station 1'; go.href = '#s1'; }
  }

  /* ---------- pace ---------- */
  function paceControl() {
    var box = el('div', { class: 'pace' });
    [['quick', 'Quick pass', 'about ' + App.total('quick') + ' minutes', 'The core of every station. It leaves out how copies and shards combine, tenants of different sizes, pre-splitting, a worked shard count, warehouses, rendezvous scores and the loop belt, salting a live key, splits under load, gossip and index upkeep. Each gap is marked and opens with one tap.'],
      ['full', 'Full tour', 'about ' + App.total('full') + ' minutes', 'Everything the topic covers, one short station at a time. Good over a week of coffee breaks. It remembers where you stopped.']].forEach(function (p) {
      var b = el('button', { type: 'button', class: 'pace-b', 'data-pace': p[0], 'aria-pressed': 'false', onclick: function () { state.pace = p[0]; state.open = {}; save(); applyPace(); drawNav(); } },
        [el('strong', { text: p[1] }), el('span', { class: 'pace-m', text: p[2] }), el('span', { class: 'pace-d', text: p[3] })]);
      box.append(b);
    });
    return box;
  }
  function applyPace() {
    var quick = App.pace() === 'quick';
    $$('.pace-b').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pace === App.pace())); });
    $$('.more').forEach(function (m, i) {
      var id = 'x' + i, hide = quick && !state.open[id], bar = m.previousElementSibling;
      if (!bar || !bar.classList.contains('gap')) {
        bar = el('div', { class: 'gap' }, [el('p', { html: '<strong>Left out on the quick pass:</strong> ' + m.dataset.skip + '.' }), K.btn('Show it', function () { state.open[id] = 1; save(); applyPace(); if (here) build(here); }, 'btn--plain')]);
        m.before(bar);
      }
      m.hidden = hide; bar.hidden = !hide;
    });
    $$('.room-min').forEach(function (e) { e.textContent = 'About ' + mins(e.closest('.room')) + ' minutes'; });
    if (here) build(here);
  }

  /* ---------- questions ---------- */
  App.ask = function (box, id, form, opts) {
    opts = opts || {};
    var q = Quiz[id][form] || Quiz[id].B, tries = 0, legend = 'q-' + id + form + Math.random().toString(36).slice(2, 6);
    var list = el('div', { class: 'opts', role: 'group', 'aria-labelledby': legend }), reply = el('div', { class: 'reply', role: 'status' });
    // Fixed shuffle per question, so the right answer is not always in the same place.
    var order = q[1].map(function (o, i) { return { o: o, k: JarCore.hash(id + form + i) }; }).sort(function (a, b) { return a.k - b.k; });
    order.forEach(function (x, i) {
      var b = el('button', { type: 'button', class: 'opt', onclick: function () { pick(b, x.o); } }, [el('span', { class: 'opt-l', text: 'ABC'[i], 'aria-hidden': 'true' }), el('span', { html: x.o[0] })]);
      list.append(b);
    });
    function pick(b, o) {
      tries++;
      if (o[1]) {
        $$('.opt', list).forEach(function (x) { x.disabled = true; }); b.classList.add('is-right');
        if (tries === 1) { state.right[id] = (state.right[id] || 0) + 1; delete state.missed[id]; }
        reply.className = 'reply is-right';
        reply.innerHTML = '<p><strong>Right.</strong> ' + o[2].replace(/^(Yes|Right)[.,:]?\s*(\w)/, function (m, a, c) { return c.toUpperCase(); }) + '</p>';
        if (tries === 1 && opts.skip) reply.append(el('p', {}, [K.btn(opts.skip.label, function () { opts.skip.to.scrollIntoView({ behavior: Art.still() ? 'auto' : 'smooth', block: 'start' }); }, 'btn--plain')]));
      } else {
        b.disabled = true; b.classList.add('is-wrong');
        if (!state.missed[id]) state.missed[id] = 1;
        reply.className = 'reply is-wrong';
        reply.innerHTML = '<p><strong>Not that one.</strong> ' + o[2] + '</p>' + (opts.noRetry ? '' : '<p class="reply-n">Have another go.' + (opts.later === false ? '' : ' This idea will come round again later.') + '</p>');
        if (opts.noRetry) $$('.opt', list).forEach(function (x) { x.disabled = true; });
      }
      save();
      if (opts.done && (o[1] || opts.noRetry)) opts.done(!!o[1] && tries === 1);
    }
    box.append(el('p', { class: 'ask', id: legend, html: q[0] }), list, reply);
  };

  // Ideas missed earlier return at the top of a later station, asked a new way.
  function recall(r) {
    var box = $('.recall', r), n = +r.dataset.n; box.innerHTML = '';
    var due = Object.keys(state.missed).filter(function (id) { return Quiz[id] && Quiz[id].s < n; }).slice(0, 2);
    box.hidden = !due.length; if (!due.length) return;
    box.append(el('h3', { text: 'Back on the belt' }), el('p', { text: 'You missed this earlier. Same idea, different shape.' }));
    due.forEach(function (id) { var q = el('div', { class: 'recall-q' }); box.append(q); App.ask(q, id, 'B', { later: false, done: function () { delete state.missed[id]; save(); } }); });
  }

  function questions(n) { return Object.keys(Quiz).filter(function (id) { return String(Quiz[id].s) === String(n); }); }
  function testOut(r) {
    var n = r.dataset.n, ids = questions(n).slice(0, 3), box = $('.test', r), good = 0, seen = 0;
    if (!box.hidden) { box.hidden = true; return; }
    box.hidden = false; box.innerHTML = '';
    box.append(el('p', { class: 'test-t', html: '<strong>' + ids.length + (ids.length === 1 ? ' question.' : ' questions.') + '</strong> One try each. Get ' + (ids.length === 1 ? 'it' : 'them all') + ' right and this jar is sealed.' }));
    ids.forEach(function (id) {
      var q = el('div', { class: 'test-q' }); box.append(q);
      App.ask(q, id, 'B', { noRetry: true, done: function (ok) {
        seen++; if (ok) good++;
        if (seen < ids.length) return;
        if (good === ids.length) { state.tested[n] = 1; seal(r); box.append(el('p', { class: 'test-end' }, ['You know this one. The jar is sealed. ', nextLink(n)])); }
        else box.append(el('p', { class: 'test-end', text: 'Got ' + good + ' of ' + ids.length + '. Worth a visit: what you missed is covered below.' }));
      } });
    });
    box.scrollIntoView({ block: 'nearest', behavior: Art.still() ? 'auto' : 'smooth' });
  }
  function nextLink(n) { n = +n; return n < TOTAL ? el('a', { class: 'btn btn--go', href: '#s' + (n + 1), text: 'Go to station ' + (n + 1) + ': ' + title(n + 1) }) : el('a', { class: 'btn btn--go', href: '#sheet', text: 'Open the recipe card' }); }
  function seal(r) { state.sealed[r.dataset.n] = 1; save(); drawNav(); paintEnd(r); }
  function paintEnd(r) {
    var end = $('.end', r), n = r.dataset.n, done = !!state.sealed[n]; end.innerHTML = '';
    end.append(el('div', { class: 'end-jar' + (done ? ' is-done' : ''), html: Art.jar({ fill: done ? 0.92 : 0.6, color: WALL[n - 1], mix: true, lid: done }) }));
    var say = el('div', { class: 'end-say' });
    if (done) say.append(el('p', { text: 'Sealed. ' + sealedCount() + ' of ' + TOTAL + ' jars on the shelf.' }), nextLink(n));
    else say.append(el('p', { text: 'Got it? Put the lid on.' }), K.btn('Seal this jar', function () { seal(r); var a = $('.btn--go', end); if (a) a.focus({ preventScroll: true }); }, 'btn--go'), el('p', { class: 'end-skip' }, [el('a', { href: +n < TOTAL ? '#s' + (+n + 1) : '#sheet', text: 'Move on without sealing' })]));
    end.append(say);
  }

  /* ---------- where you were inside a station ---------- */
  function marks(r) { return $$('.room-body h3, .room-body .mc-top h4', r).filter(function (h) { return h.offsetParent && !h.closest('.recall, .test, .take'); }); }
  var noting = 0;
  function note() {
    noting = 0;
    if (!here || !here.dataset.n || state.sealed[here.dataset.n]) return;
    var at = null; marks(here).forEach(function (h, i) { if (i && h.getBoundingClientRect().top < window.innerHeight * 0.4) at = h.textContent; });
    if (at && (!state.pos || state.pos.t !== at)) { state.pos = { s: here.dataset.n, t: at }; save(); }
  }
  function offerPlace(r) {
    var old = $('.place', r); if (old) old.remove();
    var p = state.pos; if (!p || p.s !== r.dataset.n || state.sealed[p.s]) return;
    var bar = el('div', { class: 'place' }, [el('p', {}, ['Last time you got as far as ', el('strong', { text: p.t }), '.']), K.btn('Jump back there', function () {
      var h = marks(r).filter(function (x) { return x.textContent === p.t; })[0]; bar.remove(); if (!h) return;
      h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start', behavior: Art.still() ? 'auto' : 'smooth' });
    }, 'btn--go')]);
    $('.room-body', r).prepend(bar);
  }

  /* ---------- rooms ---------- */
  function dress(r) {
    if (!r.dataset.n) return;
    var n = r.dataset.n, tools = $('.room-tools', r), body = $('.room-body', r);
    tools.append(el('span', { class: 'room-min' }));
    // The last station is itself the test, so it has nothing to test out of.
    if (questions(n).length) tools.append(K.btn('Test out of this station', function () { testOut(r); }, 'btn--plain'));
    body.prepend(el('div', { class: 'test', hidden: true }), el('div', { class: 'recall', hidden: true }));
    $('.take', r).prepend(el('h3', { text: 'Take this with you' }));
    body.append(el('div', { class: 'end' }));
    $$('.quiz', r).forEach(function (q) {
      var stops = $$('.talk, .row, .more, .take', body).filter(function (x) { return x.parentNode === body && (q.compareDocumentPosition(x) & 4); });
      // A right first answer offers a way past the explanation that follows.
      var target = stops.filter(function (x, i) { return i > 0; })[0], skip = target && !q.nextElementSibling.id ? { label: 'Skip the explanation', to: target } : null;
      App.ask(q, q.dataset.q, 'A', { skip: skip });
    });
  }
  function build(r) {
    var n = r.id; (App.machines[n] || []).forEach(function (m, i) {
      if (built[n + i] || !$(m[0]) || $(m[0]).closest('[hidden]')) return;
      built[n + i] = 1; m[1](m[0]);
    });
  }
  App.add = function (station, sel, fn) { (App.machines[station] = App.machines[station] || []).push([sel, fn]); };

  function show() {
    var id = (location.hash || '#start').slice(1), r = document.getElementById(id);
    if (r && !r.classList.contains('room')) r = r.closest('.room');
    if (!r) r = $('#start');
    var first = !here, same = here === r; here = r;
    rooms.forEach(function (x) { x.hidden = x !== r; });
    if (r.dataset.n) { state.last = +r.dataset.n; recall(r); paintEnd(r); }
    if (r.id === 'sheet') taste();
    save(); drawNav(); applyPace();
    document.title = (r.id === 'start' ? '' : r.dataset.title + ' | ') + 'Jarworks: learn database sharding by running a sweet plant';
    if (!same || !first) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (!first) $('h2', r).focus({ preventScroll: true });
    }
    if (r.dataset.n && !same) offerPlace(r);
    var cur = $('#belt-jars [aria-current]'); if (cur) { var ol = $('#belt-jars'); ol.scrollLeft = cur.parentNode.offsetLeft - ol.clientWidth / 2 + 22; }
  }

  function taste() {
    var box = $('#taste-box'); box.innerHTML = '';
    var ids = Object.keys(Quiz), round = Math.floor(Date.now() / 1000);
    ids.sort(function (a, b) { return (state.missed[b] || 0) - (state.missed[a] || 0) || JarCore.hash(a, round) - JarCore.hash(b, round); });
    var pick = ids.slice(0, 5), i = 0, good = 0;
    function next() {
      box.innerHTML = '';
      if (i >= pick.length) {
        box.append(el('p', { class: 'ask', text: good + ' of 5 at the first try.' }), el('p', { text: good === 5 ? 'Nothing left to sort.' : 'The ones you missed will be first next time.' }), K.btn('Five more', taste, 'btn--go'));
        return;
      }
      var id = pick[i++], q = el('div', {}); box.append(el('p', { class: 'taste-n', text: 'Question ' + i + ' of 5: ' + Quiz[id].idea }), q);
      App.ask(q, id, i % 2 && Quiz[id].A ? 'A' : 'B', { later: false, done: function (ok) { if (ok) good++; box.append(K.btn(i < 5 ? 'Next question' : 'See the result', next, 'btn--go')); } });
    }
    next();
  }

  function dialog(btn, id) {
    var d = $(id); $(btn).addEventListener('click', function () { d.showModal(); });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  }
  App.open = function () {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    $('#pace-inline').append(paceControl()); $('#pace-box').append(paceControl());
    stations.forEach(dress);
    dialog('#open-map', '#map'); dialog('#open-pace', '#pace');
    $('#wipe').addEventListener('click', function () {
      var b = this;
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Press again to empty them all'; setTimeout(function () { delete b.dataset.sure; b.textContent = 'Empty all jars'; }, 5000); return; }
      delete b.dataset.sure; b.textContent = 'Empty all jars';
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ddia.07.') === 0) localStorage.removeItem(k); }); } catch (e) { /* nothing stored */ }
      state = { sealed: {}, tested: {}, missed: {}, right: {}, open: {}, pace: null }; save(); drawNav(); applyPace();
      if (here && here.dataset.n) { recall(here); paintEnd(here); }
      $('#wipe-say').textContent = 'Done. Every jar is empty.';
    });
    window.addEventListener('hashchange', show); show();
    window.addEventListener('scroll', function () { if (!noting) noting = setTimeout(note, 300); }, { passive: true });
  };
  window.App = App;
})();
