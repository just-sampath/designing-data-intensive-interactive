/* Tickets, pace, progress, questions. */
(function (LT) {
  'use strict';
  var ui = LT.ui, el = ui.el, store = ui.store;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var courses = $$('.course'), ids = courses.map(function (c) { return c.id; });
  var state = { pace: store.get('pace', null), done: store.get('done', []), last: store.get('last', null), missed: store.get('missed', []), place: store.get('place', {}) };
  state.done = state.done.filter(known); state.missed = state.missed.filter(function (m) { return known(m.ch) && otherForm(m); }); if (!known(state.last)) state.last = null;
  var here = 'front';
  function known(id) { return ids.indexOf(id) >= 0; }

  function title(id) { return $('#' + id).dataset.title; }
  function inPace(id) { return state.pace !== 'quick' || $('#' + id).hasAttribute('data-core'); }
  function mins(id) { var d = $('#' + id).dataset; return Number(state.pace === 'quick' && d.quick ? d.quick : d.min); }
  function total(p) { return courses.reduce(function (s, c) { return s + (p === 'quick' ? (c.hasAttribute('data-core') ? Number(c.dataset.quick) : 0) : Number(c.dataset.min)); }, 0); }
  function save() {
    store.set('done', state.done); store.set('last', state.last); store.set('missed', state.missed); store.set('pace', state.pace); store.set('place', state.place);
    try {
      localStorage.setItem('ddia.progress.02', JSON.stringify({ done: state.done.length, total: ids.length, last: state.last ? title(state.last) : title(ids[0]), updated: Date.now() }));
    } catch (e) { /* no storage, no record */ }
  }
  function finish(id) { if (state.done.indexOf(id) < 0) { state.done.push(id); } delete state.place[id]; save(); paintRail(); }

  /* ---------- the ticket rail ---------- */
  var list = $('#tickets'), sheet = $('#sheet'), sheetList = $('#sheet-list');
  ids.forEach(function (id, i) {
    function ticket(cls) {
      return el('li', {}, el('a', { href: '#' + id, cls: cls, 'data-for': id }, el('b', {}, i + 1), el('span', {}, cls === 'tk' ? $('#' + id).dataset.short : title(id)), el('i', { 'aria-hidden': 'true' })));
    }
    list.appendChild(ticket('tk'));
    sheetList.appendChild(ticket('row'));
  });
  /* the same tickets as a menu on the wall of the front page, each with the question it answers */
  ids.forEach(function (id, i) {
    $('#dishes').appendChild(el('li', {}, el('a', { href: '#' + id, cls: 'dish', 'data-for': id }, el('b', {}, i + 1), el('span', { cls: 'dn' }, title(id)), el('span', { cls: 'dm' }), el('span', { cls: 'dq' }, $('#' + id + ' h2').textContent))));
  });
  function paintRail() {
    $$('[data-for]').forEach(function (a) {
      var id = a.dataset.for, done = state.done.indexOf(id) >= 0;
      a.classList.toggle('done', done); a.classList.toggle('skip', !inPace(id));
      if (id === here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      if (a.classList.contains('dish')) { $('.dm', a).textContent = done ? 'Served' : inPace(id) ? mins(id) + ' min' : 'Not on the quick pass'; return; }
      a.setAttribute('aria-label', (ids.indexOf(id) + 1) + ', ' + title(id) + (done ? ', finished' : '') + (inPace(id) ? '' : ', not on the quick pass'));
    });
    var n = ids.indexOf(here);
    $('#where').textContent = n < 0 ? (here === 'menu' ? 'Back of the menu' : 'All tickets') : (n + 1) + ' of ' + ids.length + ': ' + title(here);
    $$('input[name=pace]').forEach(function (i) { i.checked = i.value === (state.pace || 'full'); });
    $('#tally').textContent = state.done.length ? state.done.length + ' of ' + ids.length + ' tickets finished.' : 'Nothing finished yet.';
    var cur = $('.tk[aria-current]');
    if (cur) { var box = list; var li = cur.parentNode; box.scrollTo({ left: li.offsetLeft - box.offsetLeft - box.clientWidth / 2 + li.offsetWidth / 2, top: li.offsetTop - box.offsetTop - box.clientHeight / 2 + li.offsetHeight / 2, behavior: ui.still.matches ? 'auto' : 'smooth' }); }
    var r = $('#resume');
    if (r) {
      r.href = '#' + (state.last || 'paces'); r.textContent = state.last ? 'Carry on: ' + title(state.last) : 'Choose your pace';
    }
    $$('[data-count]').forEach(function (s) { s.textContent = ids.length; });
    $$('[data-total]').forEach(function (s) { s.textContent = total(s.dataset.total); });
  }

  /* ---------- pace ---------- */
  function setPace(p, quiet) {
    state.pace = p; save();
    document.documentElement.dataset.pace = p;
    $$('details.deep, details.off').forEach(function (d) { d.open = p !== 'quick'; });
    $$('.course').forEach(function (c) { $('.mins', c).textContent = 'About ' + mins(c.id) + ' minutes' + ($('.rest', c) && state.pace !== 'quick' ? ' with a rest halfway' : '') + (p === 'quick' && !c.hasAttribute('data-core') ? '. Not on the quick pass, open it if you like.' : '.'); });
    if (!quiet) paintRail(); wireNext();
  }
  function nextOf(id) { for (var i = ids.indexOf(id) + 1; i < ids.length; i++) if (inPace(ids[i])) return ids[i]; return null; }
  function wireNext() {
    courses.forEach(function (c) {
      var n = nextOf(c.id), a = $('.next', c);
      a.href = '#' + (n || 'menu'); a.textContent = n ? 'Next ticket: ' + title(n) : 'Finish at the back of the menu';
      upNext(a, n);
    });
  }
  /* the next ticket hangs beside the takeaway, with its picture and the question it answers */
  function upNext(a, n) {
    var card = a.closest('.upnext');
    if (!card) { card = el('div', { cls: 'upnext' }); a.parentNode.insertBefore(card, a); card.appendChild(el('div', { cls: 'up-art', 'aria-hidden': 'true' })); card.appendChild(el('p', { cls: 'up-q' })); card.appendChild(a); }
    var src = $('#' + (n || 'festival') + ' .art'), pic = $('.up-art', card), board = $('#' + (n || 'festival') + ' .board');
    pic.className = 'up-art ' + board.className.replace('board', '').trim(); pic.textContent = '';
    if (src) pic.appendChild(src.cloneNode(true));
    $('.up-q', card).textContent = n ? $('#' + n + ' h2').textContent : 'The whole evening on one sheet, for the two minutes before an interview.';
  }

  /* ---------- the spot inside a ticket ---------- */
  function heads(id) { return $$('#' + id + ' h3').filter(function (h) { return !h.closest('.testbox, .reheat, .away') && h.getClientRects().length; }); }
  var watching = 0;
  window.addEventListener('scroll', function () {
    if (watching || ids.indexOf(here) < 0) return;
    watching = setTimeout(function () {
      watching = 0;
      if (ids.indexOf(here) < 0 || state.done.indexOf(here) >= 0) return;
      var line = window.innerHeight * 0.45, seen = heads(here).filter(function (h) { return h.getBoundingClientRect().top < line; });
      if (seen.length < 2) return;
      var t = seen[seen.length - 1].textContent;
      if (state.place[here] !== t) { state.place[here] = t; store.set('place', state.place); }
    }, 300);
  }, { passive: true });
  function offerSpot(id) {
    var c = $('#' + id), old = $('.back', c), t = state.place[id];
    if (old) old.remove();
    if (!t || !heads(id).some(function (h) { return h.textContent === t; })) return;
    var strip = el('div', { cls: 'back' }, el('div', { cls: 'wrap' }, el('p', {}, 'Last time you got as far as “' + t + '”.'), ui.button('Go there', function () {
      var h = heads(id).filter(function (x) { return x.textContent === t; })[0]; strip.remove(); if (!h) return;
      h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' });
    })));
    $('.board', c).insertAdjacentElement('afterend', strip);
  }

  /* ---------- pages ---------- */
  function go() {
    var id = decodeURIComponent(location.hash.slice(1)) || 'front', deep = null;
    if (id !== 'front' && id !== 'menu' && ids.indexOf(id) < 0) {
      var t = document.getElementById(id);
      deep = t; id = t && t.closest('.course') ? t.closest('.course').id : 'front';
    }
    var moved = id !== here; here = id;
    $$('.page').forEach(function (p) { p.classList.toggle('on', p.id === id); });
    document.documentElement.dataset.page = id;
    if (ids.indexOf(id) >= 0) { state.last = id; save(); reheat(id); }
    if (id === 'menu') leftovers();
    document.title = (id === 'front' ? 'Long Tail Noodles: performance, reliability, scalability and maintainability' : (id === 'menu' ? 'Back of the menu' : title(id)) + ' | Long Tail Noodles');
    ui.openBenches($('#' + id));
    if (ids.indexOf(id) >= 0 && moved) offerSpot(id);
    paintRail();
    if (sheet.open) sheet.close();
    if (deep) { var d = deep.closest('details') || deep.querySelector('details.deep'); if (d) d.open = true; deep.scrollIntoView({ block: 'start' }); }
    else if (moved) { window.scrollTo(0, 0); var h = $('#' + id + ' h2'); if (h && started) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    started = true;
  }
  var started = false;

  /* ---------- questions ---------- */
  function shuffled(list) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(ch, form) { return LT.questions.filter(function (q) { return q.ch === ch && (!form || q.form === form); }); }
  function miss(q) { if (!state.missed.some(function (m) { return m.idea === q.idea; })) state.missed.push({ idea: q.idea, ch: q.ch, form: q.form }); save(); }
  function forgive(idea) { state.missed = state.missed.filter(function (m) { return m.idea !== idea; }); save(); }

  function ask(q, then) {
    var box = el('div', { cls: 'slip' }), answers = el('div', { cls: 'answers' }), fb = el('div', { cls: 'fb', 'aria-live': 'polite' }), settled = false;
    box.appendChild(el('p', { cls: 'q' }, q.q));
    shuffled(q.a).forEach(function (o) {
      var b = el('button', { type: 'button', cls: 'ans' }, o[0]);
      b.addEventListener('click', function () {
        if (settled) return;
        settled = true;
        $$('.ans', answers).forEach(function (x) { x.disabled = true; });
        b.classList.add(o[1] ? 'right' : 'wrong');
        if (!o[1]) {
          var ok = q.a.filter(function (p) { return p[1]; })[0];
          $$('.ans', answers).forEach(function (x) { if (x.textContent === ok[0]) x.classList.add('right'); });
        }
        fb.appendChild(el('p', {}, el('strong', {}, o[1] ? 'Right. ' : 'Not quite. '), o[2]));
        if (!o[1] && q.at) fb.appendChild(el('p', {}, el('a', { href: '#' + q.at }, 'Go back to that part')));
        if (o[1]) forgive(q.idea); else miss(q);
        then(!!o[1], box);
      });
      answers.appendChild(b);
    });
    ui.add(box, [answers, fb]);
    return box;
  }

  function check(host) {
    var ch = host.dataset.check, qs = shuffled(pick(ch, 'a')), i = 0, area = el('div', { cls: 'slips' });
    ui.add(host, [el('h3', {}, 'Check yourself'), area]);
    function next() {
      var q = qs[i++];
      area.appendChild(ask(q, function (ok) {
        var more = qs[i], foot = el('div', { cls: 'after' });
        if (ok) {
          finish(ch);
          foot.appendChild(el('span', { cls: 'stamp' }, 'Served'));
          if (more) foot.appendChild(ui.button('Ask me one more', function () { foot.remove(); next(); }, 'quiet'));
        } else if (more) {
          foot.appendChild(el('p', {}, 'This idea will come back later in a different form.'));
          foot.appendChild(ui.button('Try the next one', function () { foot.remove(); next(); }, ''));
        } else {
          finish(ch);
          foot.appendChild(el('p', {}, 'This idea will come back later in a different form. You can move on.'));
        }
        area.appendChild(foot);
      }));
    }
    next();
  }

  function testOut(c) {
    var btn = $('.test', c), host = $('.testbox', c);
    btn.addEventListener('click', function () {
      if (!host.hidden) { host.hidden = true; btn.setAttribute('aria-expanded', 'false'); return; }
      host.hidden = false; btn.setAttribute('aria-expanded', 'true'); host.textContent = '';
      var qs = pick(c.id, 'b'), right = 0, left = qs.length, wrong = [];
      host.appendChild(el('p', {}, 'Answer them all correctly and this ticket counts as finished.'));
      var area = el('div', { cls: 'slips two' });
      qs.forEach(function (q) {
        area.appendChild(ask(q, function (ok) {
          left--; if (ok) right++; else wrong.push(q);
          if (left) return;
          var n = nextOf(c.id), foot = el('div', { cls: 'after' });
          if (right === qs.length) {
            finish(c.id);
            ui.add(foot, [el('span', { cls: 'stamp' }, 'Served'), el('p', {}, 'You know this one.'), el('a', { cls: 'btn', href: '#' + (n || 'menu') }, n ? 'Skip to ' + title(n) : 'Skip to the back of the menu')]);
          } else foot.appendChild(el('p', {}, 'Worth a look, then. The links above jump to the part you need.'));
          host.appendChild(foot);
        }));
      });
      host.appendChild(area);
      $('.ans', host).focus();
    });
  }

  function otherForm(m) { return LT.questions.filter(function (q) { return q.idea === m.idea && q.form !== m.form; })[0]; }
  function reheat(id) {
    var host = $('#' + id + ' .reheat');
    if (host.dataset.up) return;
    var m = state.missed.filter(function (x) { return x.ch !== id && ids.indexOf(x.ch) < ids.indexOf(id); })[0], q = m && otherForm(m);
    if (!q) { host.hidden = true; return; }
    host.dataset.up = '1'; host.hidden = false; host.textContent = '';
    ui.add(host, [el('h3', {}, 'Reheated from ' + title(q.ch)), ask(q, function () { m.form = q.form; })]);
  }
  function leftovers() {
    var host = $('#leftovers'); host.textContent = '';
    if (!state.missed.length) { host.appendChild(el('p', {}, state.done.length ? 'Nothing left over. Any question you miss is kept here until you get it right.' : 'Questions you miss along the way are kept here until you get them right.')); return; }
    var area = el('div', { cls: 'slips two' });
    state.missed.slice().forEach(function (m) { var q = otherForm(m); if (q) area.appendChild(ask(q, function () {})); });
    host.appendChild(area);
  }

  /* ---------- wiring ---------- */
  /* on very wide pages an extra sits beside the paragraphs it belongs to */
  $$('.read > .off').forEach(function (x) {
    var p = x.previousElementSibling, text = [];
    while (p && /^(P|UL|OL|PRE)$/.test(p.tagName)) { text.unshift(p); p = p.previousElementSibling; }
    if (!text.length) return;
    var said = text.reduce(function (n, q) { return n + q.textContent.length; }, 0);
    if (said < x.textContent.length * 0.6) return;
    var pair = el('div', { cls: 'pair' }); x.parentNode.insertBefore(pair, x);
    pair.appendChild(el('div', { cls: 'pair-t' }, text)); pair.appendChild(x);
  });
  $$('[data-check]').forEach(check);
  document.addEventListener('served', function (e) { finish(e.detail); });
  courses.forEach(function (c) {
    if (pick(c.id, 'b').length) testOut(c); else $('.test', c).hidden = true;
    $('.next', c).addEventListener('click', function () { finish(c.id); });
  });
  $$('[data-start]').forEach(function (b) {
    b.addEventListener('click', function () { setPace(b.dataset.start); location.hash = '#' + ids[0]; });
  });
  $$('input[name=pace]').forEach(function (i) { i.addEventListener('change', function () { setPace(i.value); }); });
  $('#open-sheet').addEventListener('click', function () { sheet.showModal(); });
  $('#close-sheet').addEventListener('click', function () { sheet.close(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  var wipe = $('#wipe'), sure = false;
  wipe.addEventListener('click', function () {
    if (!sure) { sure = true; wipe.textContent = 'Press again to erase progress'; setTimeout(function () { sure = false; wipe.textContent = 'Start over'; }, 4000); return; }
    store.wipe(); location.hash = ''; location.reload();
  });
  window.addEventListener('hashchange', go);
  setPace(state.pace || 'full', true);
  if (!store.get('pace', null)) { state.pace = null; }
  save(); go();
})(window.LT);
