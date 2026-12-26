/* Moving between tracks, pace, progress, questions and ideas that come back. */
(function () {
  'use strict';
  var U = window.UI, Q = window.Questions, KEY = 'ddia.11.state', SHARE = 'ddia.progress.11';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var tracks = $$('.track').map(function (s) { return { id: s.dataset.id, el: s, title: s.dataset.title, core: s.dataset.core === '1', full: +s.dataset.full, quick: +s.dataset.quick, counts: s.dataset.id !== 'sheet', checks: $$('.check[data-q]', s).map(function (c) { return c.dataset.q; }) }; });
  var byId = {}; tracks.forEach(function (t) { byId[t.id] = t; });
  var fresh = function () { return { pace: 'full', done: {}, last: null, spot: 0, back: [], ans: {} }; };
  var S = fresh(), here = null;

  function load() { try { var r = JSON.parse(localStorage.getItem(KEY)); if (r && r.done) { S = Object.assign(fresh(), r); if (S.last && !byId[S.last]) S.last = null; } } catch (e) { /* storage is off: carry on without it */ } }
  function save() {
    var main = tracks.filter(function (t) { return t.counts; });
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      localStorage.setItem(SHARE, JSON.stringify({ done: main.filter(function (t) { return S.done[t.id]; }).length, total: main.length, last: S.last ? byId[S.last].title : main[0].title, updated: Date.now() }));
    } catch (e) { /* nothing to do */ }
  }
  var quick = function () { return S.pace === 'quick'; };
  var route = function () { return tracks.filter(function (t) { return t.counts && (!quick() || t.core); }); };
  var nextOf = function (id) { var i = tracks.indexOf(byId[id]); for (i++; i < tracks.length; i++) if (!quick() || tracks[i].core || !tracks[i].counts) return tracks[i]; return null; };
  var TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.4 3.5L13 4.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
  var CROSS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8m0-8l-8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';

  /* ---------- Painting status everywhere ---------- */
  function paint() {
    $$('[data-stop]').forEach(function (a) {
      var t = byId[a.dataset.stop], lamp = $('.lamp', a), done = !!S.done[t.id], cur = here === t.id;
      lamp.className = 'lamp' + (done ? ' done' : cur || (!here && S.last === t.id) ? ' here' : '');
      lamp.innerHTML = done ? TICK : '';
      if (cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      a.classList.toggle('off', quick() && !t.core && t.counts); if (a.parentNode.parentNode.classList.contains('times')) a.parentNode.classList.toggle('off', quick() && !t.core && t.counts);
      var st = $('.state', a); if (st) st.textContent = done ? 'Finished' : quick() && !t.core && t.counts ? 'Not in quick pass' : (quick() ? t.quick : t.full) + ' min';
    });
    document.documentElement.classList.toggle('is-quick', quick());
    $$('input[name=pace],input[name=pace2]').forEach(function (i) { i.checked = i.value === S.pace; });
    var r = route(), left = r.filter(function (t) { return !S.done[t.id]; }), mins = left.reduce(function (s, t) { return s + (quick() ? t.quick : t.full); }, 0);
    var go = $('#go-on'), top = $('#go-top'); U.clear(go); U.clear(top);
    var n = S.last && byId[S.last].counts && !S.done[S.last] ? byId[S.last] : left[0];
    if (!n) go.appendChild(U.h('a', { 'class': 'btn main', href: '#/sheet' }, 'Open the two minute recap'));
    else go.appendChild(U.h('a', { 'class': 'btn main', href: '#/' + n.id }, S.last ? 'Carry on: ' + n.title : 'Start the shift'));
    top.appendChild(go.firstChild.cloneNode(true));
    $('#left').textContent = !left.length ? 'Every track on your route is finished. The trains are out.' : (r.length - left.length) + ' of ' + r.length + ' tracks finished, about ' + mins + ' minutes left.';
    var back = $('#returns'); U.clear(back); back.hidden = !S.back.length;
    if (S.back.length) U.add(back, [U.h('p', {}, U.h('b', {}, 'Coming back: '), U.list(S.back.map(function (b) { return Q[b.id].idea.toLowerCase(); })) + '. These turn up again, asked differently, on the next tracks you open.')]);
    $$('.track').forEach(function (s) {
      var tm = $('.ticket .tm', s); if (tm) tm.textContent = quick() ? s.dataset.quick : s.dataset.full;
      $$('[data-full]', s).forEach(function (e) { if (e.dataset.full !== undefined && e !== s) e.hidden = quick() && !e.classList.contains('shown'); });
      var note = $('.skipnote', s), cut = $$('.body [data-full]', s).filter(function (e) { return e.hidden; });
      if (note) { note.hidden = !cut.length; if (cut.length) { var names = []; cut.forEach(function (e) { var h = e.querySelector('h3'); if (h && names.indexOf(h.textContent) < 0) names.push(h.textContent); }); $('.skiplist', note).textContent = names.length ? 'Quick pass left out: ' + names.join('; ') + '.' : 'Quick pass left out a few details.'; } }
    });
  }
  function setPace(p) { S.pace = p; $$('.shown').forEach(function (e) { e.classList.remove('shown'); }); save(); paint(); toast(p === 'quick' ? 'Quick pass. Tracks outside it stay open if you want them.' : 'Full tour. Everything is on the timetable.'); }
  var toastTimer;
  function toast(t) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { e.hidden = true; }, 3600); }
  function finish(id, quiet) { if (S.done[id]) return; S.done[id] = 1; save(); paint(); if (!quiet) toast('Track finished: ' + byId[id].title); }

  /* ---------- Questions ---------- */
  function mix(o, seed) { var r = window.Models.rng(seed), a = o.map(function (x, i) { return { x: x, right: i === 0, k: r() }; }); return a.sort(function (p, q) { return p.k - q.k; }); }
  function seedOf(s) { var h = 7; for (var i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return h >>> 0; }
  function remember(id, form) { S.back = S.back.filter(function (b) { return b.id !== id; }); S.back.push({ id: id, form: form === 'a' ? 'b' : 'a', from: here }); }
  /* Draws one question. o: {title, form, onFirst(right), after(el, right)} */
  function ask(box, id, form, o) {
    var item = Q[id][form], first = true;
    U.clear(box);
    var reply = U.h('div', { 'class': 'reply', role: 'status', 'aria-live': 'polite' }), opts = U.h('div', { 'class': 'opts' });
    mix(item.o, seedOf('6p' + id + form)).forEach(function (m) {
      var lamp = U.h('span', { 'class': 'lamp', 'aria-hidden': 'true' });
      var b = U.h('button', { type: 'button', 'class': 'opt' }, lamp, U.h('span', { html: m.x[0] }));
      b.addEventListener('click', function () {
        b.classList.add(m.right ? 'right' : 'wrong'); lamp.innerHTML = m.right ? TICK : CROSS; b.disabled = true;
        if (m.right) $$('.opt', opts).forEach(function (x) { x.disabled = true; });
        reply.innerHTML = '<p><b>' + (m.right ? 'Right.' : 'Not that one.') + '</b> ' + m.x[1].replace(/^(Yes|Right|Exactly)[.,] ?/, function (x) { return m.right ? '' : x; }) + '</p>' + (m.right ? '' : '<p>Have another go. This idea will come round again later in a new form.</p>');
        if (first) { first = false; o.onFirst(m.right); }
        if (m.right && o.after) o.after(reply);
      });
      opts.appendChild(b);
    });
    U.add(box, [U.h('h3', {}, o.title), U.h('p', { 'class': 'q', html: item.q }), opts, reply]);
  }
  function setChecks(t) {
    $$('.check[data-q]', t.el).forEach(function (box) {
      var id = box.dataset.q;
      ask(box, id, 'a', { title: 'Check', onFirst: function (right) { S.ans[id] = right ? 1 : 0; if (!right) remember(id, 'a'); save(); paint(); if (t.checks.every(function (c) { return S.ans[c] !== undefined; })) finish(t.id, true); },
        after: function (rep) { if (t.checks.every(function (c) { return S.ans[c] === 1; }) && t.checks[t.checks.length - 1] === id) { var n = nextOf(t.id); U.add(rep, [U.h('p', {}, 'Both checks right first time, so this track is finished.'), n ? U.h('a', { 'class': 'btn main', href: '#/' + n.id }, 'Next: ' + n.title) : null]); } } });
    });
    var old = $('.check.back', t.el); if (old) old.parentNode.removeChild(old);
    var due = S.back.filter(function (b) { return b.from !== t.id; })[0], takeaway = $('.take', t.el);
    if (due && takeaway && t.counts) {
      var box = U.h('section', { 'class': 'check back', 'aria-label': 'An idea from an earlier track' });
      takeaway.parentNode.insertBefore(box, takeaway);
      ask(box, due.id, due.form, { title: 'Back on the line: ' + Q[due.id].idea.toLowerCase(), onFirst: function (right) { S.back = S.back.filter(function (b) { return b.id !== due.id; }); if (!right) remember(due.id, due.form); save(); paint(); },
        after: function (rep) { rep.appendChild(U.h('p', {}, U.h('a', { href: '#/' + Q[due.id].at }, 'Open the track this came from'))); } });
    }
  }
  function testOut(t) {
    var box = $('.testout', t.el), right = 0, i = 0; box.hidden = false;
    var step = function () {
      U.clear(box); var id = t.checks[i], card = U.h('section', { 'class': 'check', 'aria-label': 'Test out' }); box.appendChild(card);
      ask(card, id, 'b', { title: 'Test out, question ' + (i + 1) + ' of ' + t.checks.length, onFirst: function (ok) { if (ok) right++; else { remember(id, 'b'); save(); paint(); } },
        after: function (rep) {
          i++;
          if (i < t.checks.length) rep.appendChild(U.btn('Next question', function () { step(); var b = $('.opt', box); if (b) b.focus(); }, 'main'));
          else if (right === t.checks.length) { finish(t.id, true); var n = nextOf(t.id); U.add(rep, [U.h('p', {}, 'You know this one. The track is marked as finished.'), n ? U.h('a', { 'class': 'btn main', href: '#/' + n.id }, 'Next: ' + n.title) : null, U.btn('Read it anyway', function () { box.hidden = true; })]); }
          else U.add(rep, [U.h('p', {}, 'Nearly. The track below covers the part you missed.'), U.btn('Go to that part', function () { box.hidden = true; var c = $('.lab', t.el); c.scrollIntoView({ block: 'start' }); }, 'main')]);
        } });
    };
    step(); box.scrollIntoView({ block: 'nearest' }); var b = $('.opt', box); if (b) b.focus({ preventScroll: true });
  }

  /* ---------- Moving about ---------- */
  var NORESET = ['fit', 'blocksize', 'ship', 'sched', 'mr', 'spot', 'joinplan', 'prep']; /* boards that have no start-again button of their own */
  /* Boards with levers and a picture: the first few parts stand on the left when there is room, the rest beside them. */
  var SPLIT = { sched: 2, handover: 3, race: 2, optimise: 3, fit: 2, mr: 4 };
  function build(l) {
    var s = U.clear($('.stage', l)), k = SPLIT[l.dataset.lab]; window.Labs[l.dataset.lab](s, l);
    if (!k) return;
    var kids = Array.prototype.slice.call(s.children), a = U.h('div', { 'class': 'half' }), b = U.h('div', { 'class': 'half' });
    kids.forEach(function (c, i) { (i < k ? a : b).appendChild(c); }); U.add(s, [a, b]);
  }
  function mount(t) {
    $$('.lab[data-lab]', t.el).forEach(function (l) { if (l.dataset.on) return; l.dataset.on = '1'; if (!window.Labs[l.dataset.lab]) return; build(l);
      /* Boards redraw their buttons. Someone using a keyboard must not be thrown back to the top of the page. */
      l.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b || e.detail !== 0) return;
        var i = $$('button', l).indexOf(b), text = b.textContent;
        setTimeout(function () {
          if (document.activeElement && document.activeElement !== document.body) return;
          var now = $$('button:not([disabled])', l), n = now.filter(function (x) { return x.textContent === text; })[0] || $('.btn.main:not([disabled])', l) || now[Math.min(i, now.length - 1)];
          if (n) n.focus({ preventScroll: true });
        }, 0);
      }, true);
      if (NORESET.indexOf(l.dataset.lab) >= 0) { var again = U.btn('Reset this board', function () { build(l); }); l.insertBefore(U.h('div', { 'class': 'lab-foot' }, again), $('.notice', l)); }
    });
  }
  function show(first) {
    var id = (location.hash.match(/^#\/([a-z]+)/) || [])[1], t = byId[id];
    if (!t && location.hash && location.hash.slice(0, 2) !== '#/' && !first) return; /* an ordinary in-page link */
    var resume = t && first !== 'click' && S.last === id ? S.spot : 0;
    here = t ? id : null;
    $('#home').hidden = !!t; $('#shell').hidden = !t;
    tracks.forEach(function (x) { x.el.hidden = x !== t; });
    $('#now').textContent = t ? t.title : '';
    document.title = t ? t.title + ' | Sorted by Morning' : 'Sorted by Morning: batch processing, learned in a freight yard';
    if (t) {
      if (S.last !== id) { S.last = id; S.spot = 0; resume = 0; }
      $('.testout', t.el).hidden = true; setChecks(t); save(); paint(); mount(t);
      var n = nextOf(id), on = $('.onward', t.el); U.clear(on);
      if (n) on.appendChild(U.h('a', { 'class': 'btn main', href: '#/' + n.id, onclick: function () { finish(id, true); } }, t.counts ? 'Finish, then: ' + n.title : n.title));
      on.appendChild(U.h('a', { 'class': 'btn', href: '#/' }, 'Back to the timetable'));
      var cur = $('.railmap [aria-current]'); if (cur) { var rm = $('.railmap'); rm.scrollTop = Math.max(0, cur.offsetTop - rm.clientHeight / 2); }
    } else { paint(); if (window.Labs.hero && !$('#home').dataset.on) { $('#home').dataset.on = '1'; window.Labs.hero($('#yard')); } }
    var y = resume > 0.03 ? resume * (document.documentElement.scrollHeight - innerHeight) : 0;
    window.scrollTo({ top: y, behavior: 'instant' });
    if (y > 0) toast('Picked up where you stopped.');
    if (!first) { var h = t ? $('h2', t.el) : $('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.style.outline = 'none'; h.focus({ preventScroll: true }); } }
  }
  var spotTimer;
  window.addEventListener('scroll', function () { if (!here) return; clearTimeout(spotTimer); spotTimer = setTimeout(function () { var h = document.documentElement.scrollHeight - innerHeight; if (h > 0 && here) { S.spot = Math.min(1, scrollY / h); if (S.spot > 0.97) S.spot = 0; save(); } }, 300); }, { passive: true });
  window.addEventListener('hashchange', function () { var d = $('#mapbox'); if (d.open) d.close(); show(); });

  /* ---------- Wiring ---------- */
  load();
  $$('[data-art]').forEach(function (e) { e.innerHTML = window.Art.svg(e.dataset.art); });
  document.addEventListener('change', function (e) { if (e.target.name === 'pace' || e.target.name === 'pace2') setPace(e.target.value); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-do]'); if (!b) { if (e.target === $('#mapbox')) e.target.close(); return; }
    var d = b.dataset.do;
    if (d === 'map') $('#mapbox').showModal();
    if (d === 'close-map') $('#mapbox').close();
    if (d === 'test') testOut(byId[here]);
    if (d === 'unfold') { $$('[data-full]', byId[here].el).forEach(function (x) { x.classList.add('shown'); }); paint(); toast('The full version of this track is open.'); }
    if (d === 'reset') { $('#sure').hidden = false; $('#sure .btn').focus(); }
    if (d === 'reset-no') { $('#sure').hidden = true; }
    if (d === 'reset-yes') { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ddia.11.') === 0 || k === SHARE) localStorage.removeItem(k); }); } catch (x) { /* storage is off */ } S = fresh(); $('#sure').hidden = true; save(); location.hash = '#/'; paint(); toast('Your record on this site is cleared.'); }
  });
  save(); show(true);
})();
