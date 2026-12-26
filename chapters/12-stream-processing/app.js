/* Pages, pace, progress, checks and echoes. */
(function () {
  'use strict';
  var K = window.KIT, h = K.h, store = K.store, Q = window.QUESTIONS, main = document.getElementById('main');
  function $(id) { return document.getElementById(id); }
  var views = [].slice.call(document.querySelectorAll('.view')), chunks = [].slice.call(document.querySelectorAll('.chunk')).map(function (el, i) { return { el: el, id: el.id, i: i, title: el.getAttribute('data-title'), reel: el.getAttribute('data-reel'), skip: el.hasAttribute('data-skip') }; });
  var REELS = { A: 'Reel A: moving events', B: 'Reel B: databases as tapes', C: 'Reel C: working the stream', D: 'Reel D: surviving the night' };
  var pace = store.get('pace', 'quick'), done = store.get('done', {}), echo = store.get('echo', []), last = store.get('last', null), now = null;

  /* honest minutes: words at a normal reading speed, plus time to play */
  chunks.forEach(function (c) {
    function words(el) { return (el.textContent.match(/\S+/g) || []).length; }
    var all = words(c.el), extra = 0; c.el.querySelectorAll('.full').forEach(function (f) { extra += words(f); });
    function play(sel) { return [].reduce.call(c.el.querySelectorAll(sel), function (a, r) { return a + (r.getAttribute('data-rig') === 'patch' ? 5 : 1.2); }, 0) + (Q[c.id].length ? 1 : 0); }
    c.full = Math.round(all / 220 + play('[data-rig]')); c.quick = Math.max(2, Math.round((all - extra) / 220 + play('[data-rig]:not(.full)'))); c.cuts = c.el.querySelectorAll('.full').length;
  });
  function mins(c) { return pace === 'quick' ? c.quick : c.full; }
  function inPace(c) { return pace === 'full' || !c.skip; }
  function total(p) { return chunks.reduce(function (a, c) { return a + (p === 'full' ? c.full : c.skip ? 0 : c.quick); }, 0); }

  function save() {
    store.set('done', done); store.set('echo', echo); store.set('last', last); store.set('pace', pace);
    var list = chunks.filter(inPace), c = chunks.filter(function (x) { return x.id === last; })[0];
    K.store.share({ done: list.filter(function (x) { return done[x.id]; }).length, total: list.length, last: c ? c.title : 'Front panel', updated: Date.now() });
    nav();
  }

  /* the course as a strip of tape */
  function nav() {
    var strip = K.clear($('strip'));
    chunks.forEach(function (c, i) {
      if (i && chunks[i - 1].reel !== c.reel) strip.appendChild(h('span', { 'class': 'splice', 'aria-hidden': 'true' }));
      strip.appendChild(h('a', { href: '#' + c.id, 'class': 'tick' + (done[c.id] ? ' tick-done' : '') + (inPace(c) ? '' : ' tick-out') + (now === c.id ? ' tick-now' : ''), 'aria-current': now === c.id ? 'page' : null, 'aria-label': 'Part ' + i + ', ' + c.title + (done[c.id] ? ', done' : ''), title: c.title }, String(i)));
    });
    var c = chunks.filter(function (x) { return x.id === now; })[0];
    K.clear($('nowText')).appendChild(h('span', { 'class': c ? 'now-n' : '' }, c ? 'Part ' + c.i + ' of ' + (chunks.length - 1) : now === 'sheet' ? 'Cheat sheet' : 'All parts')); if (c) $('nowText').appendChild(h('span', { 'class': 'now-t' }, h('span', { 'class': 'now-c' }, ': '), c.title));
    [$('map'), $('list')].forEach(function (box) {
      K.clear(box); var dlg = box.id === 'list';
      if (dlg) box.appendChild(h('div', { 'class': 'list-top' }, h('p', { 'class': 'list-title' }, 'All parts'), h('button', { type: 'button', 'class': 'btn', onclick: function () { box.close(); } }, 'Close')));
      Object.keys(REELS).forEach(function (r) {
        box.appendChild(h('div', { 'class': 'reel-list' }, h(dlg ? 'p' : 'h2', { 'class': 'reel-name' }, REELS[r]), h('ol', { start: chunks.filter(function (x) { return x.reel === r; })[0].i }, chunks.filter(function (x) { return x.reel === r; }).map(function (x) {
          return h('li', {}, h('a', { href: '#' + x.id, 'class': done[x.id] ? 'is-done' : '', onclick: function () { if (dlg) box.close(); } }, h('span', { 'class': 'li-off' }, String(x.i)), h('span', { 'class': 'li-t' }, x.title), h('span', { 'class': 'li-m' }, done[x.id] ? 'done' : inPace(x) ? mins(x) + ' min' : 'full tour')));
        }))));
      });
      if (dlg) box.appendChild(h('div', { 'class': 'list-foot' }, h('a', { 'class': 'btn', href: '#front', onclick: function () { box.close(); } }, 'Front panel'), h('a', { 'class': 'btn', href: '#sheet', onclick: function () { box.close(); } }, 'Cheat sheet'), h('a', { 'class': 'btn', href: '../../index.html' }, 'All chapters'),
        h('button', { type: 'button', 'class': 'btn', onclick: function () { setPace(pace === 'quick' ? 'full' : 'quick'); } }, pace === 'quick' ? 'Switch to the full tour' : 'Switch to the quick pass')));
    });
  }

  /* answers in a fixed but scattered order, so their place gives nothing away */
  function mixed(o) {
    var seed = 7, l = o.o.slice(); for (var i = 0; i < o.q.length; i++) seed = Math.imul(seed, 31) + o.q.charCodeAt(i) | 0;
    var r = window.SIM.rng(seed); for (var k = l.length - 1; k > 0; k--) { var j = Math.floor(r() * (k + 1)), x = l[k]; l[k] = l[j]; l[j] = x; } return l;
  }

  /* one question. first tells whether the first go was right */
  function ask(o, onDone, level) {
    var said = h('div', { 'class': 'said', 'aria-live': 'polite' }), missed = false, box = h('div', { 'class': 'q' }, h(level || 'h4', {}, o.q)), row = h('div', { 'class': 'opts' });
    mixed(o).forEach(function (p) {
      var b = h('button', { type: 'button', 'class': 'opt', onclick: function () {
        if (box.classList.contains('q-done')) return;
        K.clear(said).appendChild(h('p', {}, h('b', {}, p[1] ? 'Right. ' : 'Not this one. '), p[2].replace(/^(Yes|Right|Exactly|Good)[.,] /, function (m, w) { return p[1] ? '' : m; }).replace(/^./, function (x) { return x.toUpperCase(); })));
        b.classList.add(p[1] ? 'opt-ok' : 'opt-no'); K.sound.play(p[1] ? 'pluck' : 'buzz', 4);
        if (p[1]) { box.classList.add('q-done'); [].forEach.call(row.children, function (x) { x.disabled = true; }); onDone(!missed, said); } else { b.disabled = true; missed = true; if (o.miss) o.miss(said); }
      } }, p[0]); row.appendChild(b);
    });
    box.appendChild(row); box.appendChild(said); return box;
  }

  function check(c, top) {
    var qs = Q[c.id], left = qs.length, clean = true, out = h('p', { 'class': 'check-end', 'aria-live': 'polite' });
    var el = h('div', { 'class': 'check' + (top ? ' check-top' : '') }, h('h3', {}, top ? 'Show what you know' : 'Sound check'), h('p', { 'class': 'check-note' }, top ? 'Get both right at the first try and you can skip this part.' : 'If you miss one, it comes back later as an echo, asked in another way.'));
    qs.forEach(function (q, i) {
      var id = c.id + '.' + i;
      el.appendChild(ask({ q: q.q, o: q.o, miss: function (said) {
        clean = false; if (!echo.some(function (e) { return e === id; })) { echo.push(id); save(); }
        if (pace === 'quick' && c.cuts && !c.el.classList.contains('open')) said.appendChild(K.btn('Open the longer version of this part', function () { c.el.classList.add('open'); c.el.querySelector('.left-out').hidden = true; var f = c.el.querySelector('.full'); if (f) f.scrollIntoView({ block: 'center' }); }));
      } }, function () {
        if (--left) return;
        done[c.id] = 1; save(); ends(c);
        out.textContent = clean ? top ? 'Both right. This part is marked as done, so go on to the next one.' : 'Clean take. This part is done.' : 'Done. What you missed will come back as an echo in a later part.';
        if (top) out.appendChild(nextLink(c, 'Go to the next part'));
      }));
    });
    el.appendChild(out); return el;
  }

  function next(c) { for (var i = c.i + 1; i < chunks.length; i++) if (inPace(chunks[i])) return chunks[i]; return null; }
  function prev(c) { for (var i = c.i - 1; i >= 0; i--) if (inPace(chunks[i])) return chunks[i]; return null; }
  function nextLink(c, text) { var n = next(c); return h('a', { 'class': 'btn btn-main', href: n ? '#' + n.id : '#sheet', onclick: function () { done[c.id] = 1; save(); } }, text || 'Done. Next: ' + (n ? n.title : 'the cheat sheet')); }
  function ends(c) {
    var box = c.el.querySelector('.ends'), p = prev(c); K.clear(box);
    box.appendChild(h('a', { 'class': 'btn', href: p ? '#' + p.id : '#front' }, 'Back: ' + (p ? p.title : 'front panel'))); box.appendChild(nextLink(c));
    if (done[c.id]) box.appendChild(h('button', { type: 'button', 'class': 'plain', onclick: function () { delete done[c.id]; save(); ends(c); } }, 'Mark as not done'));
  }

  chunks.forEach(function (c) {
    var h2 = c.el.querySelector('h2'), askP = c.el.querySelector('.ask'); h2.tabIndex = -1;
    var top = h('header', { 'class': 'chunk-top' }), meta = h('div', { 'class': 'meta' }), slot = h('div', { 'class': 'slot-top' });
    c.el.insertBefore(top, h2); top.appendChild(h('span', { 'class': 'offset', 'aria-hidden': 'true' }, String(c.i))); top.appendChild(h('div', { 'class': 'chunk-head' }, h2, askP, meta)); c.el.insertBefore(slot, top.nextSibling);
    meta.appendChild(h('span', { 'class': 'mins' }));
    if (Q[c.id].length) meta.appendChild(h('button', { type: 'button', 'class': 'plain', onclick: function () { K.clear(slot).appendChild(check(c, true)); slot.scrollIntoView({ block: 'start' }); } }, 'I know this, test me'));
    c.el.appendChild(h('div', { 'class': 'left-out' }));
    if (Q[c.id].length) c.el.appendChild(check(c, false));
    c.el.appendChild(h('nav', { 'class': 'ends', 'aria-label': 'Previous and next part' }));
  });

  function dress(c) {
    var lo = c.el.querySelector('.left-out'); K.clear(lo); var hide = pace === 'quick' && c.cuts && !c.el.classList.contains('open'); lo.hidden = !hide;
    if (hide) { var aside = c.el.querySelector('.extra.full'); var titles = [].map.call(c.el.querySelectorAll('.full:not([data-rig]):not(.extra) h3'), function (x) { return x.textContent; }); if (aside) titles.push('A practical note that goes beyond the book'); lo.appendChild(h('p', {}, h('b', {}, 'The quick pass left something out here.'), titles.length ? '' : ' A few details.')); if (titles.length) lo.appendChild(h('ul', {}, titles.map(function (n) { return h('li', {}, n); }))); lo.appendChild(K.btn('Show it', function () { c.el.classList.add('open'); dress(c); var f = c.el.querySelector('.full'); if (f) f.scrollIntoView({ block: 'center' }); })); }
    c.el.querySelector('.mins').textContent = 'About ' + mins(c) + ' minutes' + (done[c.id] ? ', done' : '');
    ends(c);
  }

  function echoes(c) {
    var slot = c.el.querySelector('.slot-top'); K.clear(slot);
    var due = echo.filter(function (id) { return id.split('.')[0] !== c.id; }); if (c.id !== 'finale') due = due.slice(0, 1);
    if (!due.length) return;
    var el = h('div', { 'class': 'check check-echo' }, h('h3', {}, due.length > 1 ? 'Echoes' : 'An echo'), h('p', { 'class': 'check-note' }, 'You missed this idea earlier, so here it is again in a different form.'));
    due.forEach(function (id) {
      var k = id.split('.'), src = Q[k[0]][+k[1]].e, from = chunks.filter(function (x) { return x.id === k[0]; })[0];
      el.appendChild(ask({ q: src.q, o: src.o, miss: function (said) { said.appendChild(h('a', { 'class': 'btn', href: '#' + from.id }, 'Go back to: ' + from.title)); } }, function (first, said) { if (first) { echo = echo.filter(function (e) { return e !== id; }); said.appendChild(h('p', {}, 'The echo has faded. You have it now.')); } else { echo = echo.filter(function (e) { return e !== id; }).concat(id); said.appendChild(h('p', {}, 'It will come back once more.')); } save(); }));
    });
    slot.appendChild(el);
  }

  function setPace(p) { pace = p; document.body.setAttribute('data-pace', p); save(); chunks.forEach(dress); front(); }

  function front() {
    var c = chunks.filter(function (x) { return x.id === last; })[0], n = chunks.filter(function (x) { return done[x.id]; }).length;
    $('quickTime').textContent = 'about ' + total('quick') + ' min'; $('fullTime').textContent = 'about ' + total('full') + ' min';
    $('pace').querySelector('[value=' + pace + ']').checked = true;
    $('go').textContent = c ? 'Resume at ' + c.i + ', ' + c.title : 'Start';
    $('paceNote').textContent = n ? n + ' of ' + chunks.filter(inPace).length + ' parts done. Each part takes ' + 'a few minutes, so stop wherever you like.' : 'You can change this at any time, and nothing is ever locked.';
  }

  var made = false;
  function route(first) {
    var id = (location.hash || '#front').slice(1), v = document.getElementById(id); if (!v || !v.classList.contains('view')) { id = 'front'; v = $('front'); }
    now = id; views.forEach(function (x) { x.classList.toggle('shown', x === v); });
    var c = chunks.filter(function (x) { return x.id === id; })[0];
    if (c) { last = id; echoes(c); dress(c); }
    if (id === 'front') { front(); if (!made) { made = true; window.FRONT($('frontMachine')); } }
    save();
    v.querySelectorAll('[data-rig]').forEach(K.mount);
    document.title = c ? c.title + ' | Playhead' : id === 'sheet' ? 'Cheat sheet | Playhead' : 'Playhead: learn stream processing on a machine that runs on tape';
    if (!first) { window.scrollTo({ top: 0, behavior: 'instant' }); var f = v.querySelector('h2'); if (c && f) f.focus({ preventScroll: true }); else main.focus({ preventScroll: true }); }
  }

  $('pace').addEventListener('change', function (e) { setPace(e.target.value); });
  $('pace').addEventListener('submit', function (e) { e.preventDefault(); location.hash = '#' + (last || chunks[0].id); });
  $('openList').addEventListener('click', function () { $('list').showModal(); });
  $('list').addEventListener('click', function (e) { if (e.target === $('list')) $('list').close(); });
  $('sound').addEventListener('click', function () { var v = this.getAttribute('aria-checked') !== 'true'; K.sound.set(v); this.setAttribute('aria-checked', K.sound.on ? 'true' : 'false'); if (K.sound.on) K.sound.play('pluck', 5); });
  var sure = false;
  $('wipe').addEventListener('click', function () {
    var b = this; if (!sure) { sure = true; b.textContent = 'Really rewind everything?'; setTimeout(function () { sure = false; b.textContent = 'Rewind my progress to 0'; }, 5000); return; }
    sure = false; store.wipe(); done = {}; echo = []; last = null; chunks.forEach(function (c) { c.el.classList.remove('open'); }); b.textContent = 'Rewind my progress to 0'; setPace('quick');
  });
  window.SITE = { won: function () { done.finale = 1; save(); ends(chunks[chunks.length - 1]); } };
  window.addEventListener('hashchange', function () { route(false); });
  /* pair each side note with the block it sits next to */
  [].forEach.call(document.querySelectorAll('.grid > .txt.w4, .grid > .txt.w5'), function (note) {
    var lead = note.previousElementSibling; if (!lead || !/\bw[78]\b/.test(lead.className)) return;
    var duo = h('div', { 'class': 'duo' + (lead.classList.contains('full') && note.classList.contains('full') ? ' duo-full' : '') }); note.parentNode.insertBefore(duo, lead); duo.appendChild(lead); duo.appendChild(note);
  });
  document.body.setAttribute('data-pace', pace); chunks.forEach(dress); route(true);
})();
