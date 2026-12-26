/* The manual itself: sheets, progress, pace, checks. */
(function () {
  'use strict';
  var el = UI.el, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var KEY = 'ddia.13.state', SHARED = 'ddia.progress.13', TOTAL = 15, CORE = [1, 3, 4, 7, 10, 12, 13, 15];
  var QUICK = { 1: 4, 3: 4, 4: 4, 7: 4, 10: 5, 12: 5, 13: 4, 15: 7 };
  var state = { pace: 'full', done: {}, loose: [], last: 0, seen: {} };
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') { Object.keys(state).forEach(function (k) { if (k in s) state[k] = s[k]; }); if (!Array.isArray(state.loose)) state.loose = []; } } catch (e) { /* private mode: carry on without saving */ } }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      localStorage.setItem(SHARED, JSON.stringify({ done: count(), total: TOTAL, last: state.last ? titles[state.last] : 'Start', updated: Date.now() }));
    } catch (e) { /* nothing to do */ }
  }
  var titles = {}, minutes = {}, sheets = {}, mounted = {}, now = 0, machine;
  function count() { return Object.keys(state.done).length; }
  function route() { return state.pace === 'quick' ? CORE : Object.keys(sheets).map(Number); }
  function mins(n) { return state.pace === 'quick' && QUICK[n] ? QUICK[n] : minutes[n]; }
  function sum(list, f) { return list.reduce(function (a, n) { return a + f(n); }, 0); }
  function nextOpen() { var r = route().filter(function (n) { return !state.done[n]; }); if (state.last && !state.done[state.last] && r.indexOf(state.last) >= 0) return state.last; return r[0] || 0; }

  function init() {
    load();
    $$('.sheet').forEach(function (s) { var n = +s.dataset.n; sheets[n] = s; titles[n] = $('h2', s).textContent; minutes[n] = +s.dataset.min; });
    $$('[data-part]').forEach(function (e) { e.innerHTML = Drawing.part(+e.dataset.part, 'big') + '<p>Part ' + e.dataset.part + ': ' + Drawing.partName(+e.dataset.part) + '</p>'; });
    $$('[data-cotter]').forEach(function (e) { e.innerHTML = Drawing.cotter(e.dataset.cotter, e.dataset.hat); });
    $$('.tw table').forEach(function (t) { var heads = $$('thead th', t).map(function (h) { return h.textContent; }); $$('tbody tr', t).forEach(function (r) { $$('td', r).forEach(function (c, i) { c.dataset.l = heads[i + 1]; }); }); });
    $$('.sheet').forEach(prepare);
    buildIndex(); buildCover(); figures(); paint();
    $('#indexBtn').addEventListener('click', function () { openIndex(true); });
    $('#dockIndex').addEventListener('click', function () { openIndex(true); });
    $('#indexClose').addEventListener('click', function () { openIndex(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('index-open')) openIndex(false); });
    $('#index').addEventListener('click', function (e) { if (e.target.closest('a')) openIndex(false, true); });
    window.addEventListener('hashchange', show); show(); save();
  }

  /* Each sheet: meta line, folded rows for the quick pace, bottom navigation. */
  function prepare(s) {
    var n = +s.dataset.n, meta = $('[data-meta]', s);
    meta.append(el('span', { class: 'sh-time' }), el('button', { type: 'button', class: 'btn quiet', 'data-test': n, onclick: function () { testOut(n); } }, 'I know this, test me'), el('span', { class: 'sh-state' }));
    var parts = $$(':scope > .row, :scope > .lab', s), firstRow = parts.findIndex(function (p) { return p.classList.contains('row'); }), rest = parts.slice(firstRow + 1);
    if (rest.length) {
      var heads = []; rest.forEach(function (r) { $$('h3', r).forEach(function (h) { heads.push(h.textContent); }); });
      var fold = el('div', { class: 'fold' }), more = el('div', { class: 'fold-body', id: 'more' + n });
      var b = el('button', { type: 'button', class: 'btn', 'aria-expanded': 'false', 'aria-controls': 'more' + n, onclick: function () { s.classList.add('unfolded'); b.setAttribute('aria-expanded', 'true'); fold.hidden = true; mountAll(s); var h = $('h3', more); h.tabIndex = -1; h.focus({ preventScroll: true }); } }, 'Show the rest of this sheet');
      fold.append(el('p', { html: '<strong>Left out of the quick build:</strong> ' + heads.map(function (h) { return h.replace(/\?$/, ''); }).join('; ') + '.' }), b);
      rest[0].before(fold, more); rest.forEach(function (r) { more.append(r); });
    }
    s.append(el('nav', { class: 'sh-nav', 'aria-label': 'Next and previous sheet' }));
  }
  function mountAll(s) {
    $$('[data-lab]', s).forEach(function (l) {
      if (l.offsetParent === null || mounted[l.dataset.lab]) return;
      var id = l.dataset.lab, body = $('.lab-body', l), cleanup = [];
      function mount() { cleanup.forEach(function (f) { f(); }); cleanup = []; body.innerHTML = ''; Labs[id](body, { off: function (f) { cleanup.push(f); } }); }
      mounted[id] = 1; mount(); $('[data-reset]', l).addEventListener('click', mount);
    });
  }

  function show() {
    var m = location.hash.match(/^#\/(\d+|cheat)$/), id = m ? m[1] : '', n = +id || 0;
    if (n > TOTAL) { n = 0; id = ''; }
    now = n; $('#cover').hidden = !!id; $('#cheat').hidden = id !== 'cheat';
    Object.keys(sheets).forEach(function (k) { sheets[k].hidden = +k !== n; });
    document.body.dataset.view = id ? (n ? 'sheet' : 'cheat') : 'cover';
    if (n) { state.last = n; var s = sheets[n]; mountAll(s); if (!s.dataset.checked) { s.dataset.checked = 1; buildCheck(n, false); } else recheck(n); }
    document.title = (n ? n + '. ' + titles[n] + ' | ' : id === 'cheat' ? 'Cheat sheet | ' : '') + 'Some Assembly Required';
    if (!id && count() === TOTAL && !state.seen.closed) { state.seen.closed = 1; glide(0, 900, 1700); }
    paint(); save(); window.scrollTo(0, 0);
    if (show.ran) { var h = n ? $('h2', sheets[n]) : id === 'cheat' ? $('#cheat h2') : $('#cover h2'); if (h) h.focus({ preventScroll: true }); }
    show.ran = true;
  }

  /* Everything on the page that depends on progress. */
  function paint() {
    var r = route(), quick = state.pace === 'quick', d = count();
    document.body.classList.toggle('quick', quick);
    $$('#index li[data-n]').forEach(function (li) { var n = +li.dataset.n; li.classList.toggle('done', !!state.done[n]); li.classList.toggle('left-out', quick && CORE.indexOf(n) < 0); var a = $('a', li); if (n === now) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); $('.st', li).textContent = state.done[n] ? 'Fitted' : quick && CORE.indexOf(n) < 0 ? 'Optional' : mins(n) + ' min'; });
    $$('[data-count]').forEach(function (e) { e.textContent = d + ' of ' + TOTAL + ' parts fitted'; });
    $$('[data-bar]').forEach(function (e) { e.style.setProperty('--w', (100 * d / TOTAL) + '%'); });
    $$('.pace input').forEach(function (i) { i.checked = i.value === state.pace; });
    var left = r.filter(function (n) { return !state.done[n]; }), go = nextOpen(), b = $('#go');
    b.textContent = !d && !state.last ? 'Start with sheet ' + r[0] : go ? (go === state.last ? 'Carry on: sheet ' + go : 'Go to sheet ' + go) : 'Open the cheat sheet';
    b.href = go ? '#/' + go : '#/cheat';
    $('#left').textContent = left.length ? 'About ' + sum(left, mins) + ' minutes left at this pace. Stop whenever you like. Your place is kept on this device.' : d === TOTAL ? 'All fifteen parts are fitted, so the box is a database again. Slide it open to revisit any sheet.' : 'Every sheet at this pace is done. Switch to the full build for the other parts.';
    Object.keys(sheets).forEach(function (k) {
      var n = +k, s = sheets[k]; $('.sh-time', s).textContent = 'About ' + mins(n) + ' minutes'; $('.sh-state', s).innerHTML = state.done[n] ? UI.icon('ok') + ' Fitted' : '';
      var i = r.indexOf(n), all = Object.keys(sheets).map(Number), prev = i > 0 ? r[i - 1] : all.filter(function (x) { return x < n; }).pop(), nx = i >= 0 ? r[i + 1] : r.filter(function (x) { return x > n; })[0];
      var nav = $('.sh-nav', s); nav.innerHTML = '';
      nav.append(prev ? el('a', { class: 'btn', href: '#/' + prev }, 'Back to sheet ' + prev) : el('a', { class: 'btn', href: '#/' }, 'Back to the cover'));
      nav.append(nx ? el('a', { class: 'btn main', href: '#/' + nx, html: '<span>Next, sheet ' + nx + ':</span> ' + titles[nx] }) : el('a', { class: 'btn main', href: '#/cheat' }, 'Open the cheat sheet'));
      if (n === now) { var p = $('#dockPrev'), q = $('#dockNext'); p.href = prev ? '#/' + prev : '#/'; q.href = nx ? '#/' + nx : '#/cheat'; p.setAttribute('aria-label', prev ? 'Previous, sheet ' + prev : 'Cover'); q.setAttribute('aria-label', nx ? 'Next, sheet ' + nx : 'Cheat sheet'); }
    });
    $('#dockNow').textContent = now ? 'Sheet ' + now + ' of ' + TOTAL : 'Parts list';
    $('#topNow').textContent = now ? now + '. ' + Drawing.partName(now) : '';
    if (machine) machine.mark();
  }

  function openIndex(on, moved) {
    document.body.classList.toggle('index-open', on); $('#indexBtn').setAttribute('aria-expanded', on); $('#dockIndex').setAttribute('aria-expanded', on);
    if (on) { openIndex.from = document.activeElement; $('#indexClose').focus(); var c = $('#index [aria-current]'); if (c) c.scrollIntoView({ block: 'center' }); }
    else if (!moved && openIndex.from) openIndex.from.focus();
  }
  function buildIndex() {
    var ol = $('#indexList');
    Object.keys(sheets).forEach(function (k) { ol.append(el('li', { 'data-n': k }, el('a', { href: '#/' + k }, el('span', { class: 'no', text: k }), el('span', { class: 'ti' }, el('b', { text: Drawing.partName(+k) }), el('span', { text: titles[k] })), el('span', { class: 'st' })))); });
    var list = $('#partsList');
    Object.keys(sheets).forEach(function (k) { list.append(el('li', {}, el('a', { href: '#/' + k, html: Drawing.part(+k) + '<span class="pl-n">' + k + '</span><span class="pl-t"><b>' + Drawing.partName(+k) + '</b>' + titles[k] + '</span>' }))); });
    var skipped = Object.keys(sheets).map(Number).filter(function (n) { return CORE.indexOf(n) < 0; });
    $('#skips').textContent = 'It leaves out ' + skipped.map(function (n) { return Drawing.partName(n).toLowerCase() + ' (' + n + ')'; }).join(', ') + ', and it folds the later sections of each sheet behind a button.';
    $$('.pace').forEach(function (p) { p.addEventListener('change', function (e) { state.pace = e.target.value; paint(); save(); }); });
    $('#mQuick').textContent = '8 sheets, about ' + sum(CORE, function (n) { return QUICK[n]; }) + ' minutes'; $('#mFull').textContent = '15 sheets, about ' + sum(Object.keys(minutes), function (n) { return minutes[n]; }) + ' minutes';
    $$('[data-wipe]').forEach(function (b) { b.addEventListener('click', function () {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again to erase progress'; setTimeout(function () { b.dataset.sure = ''; b.textContent = 'Reset my progress'; }, 5000); return; }
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ddia.13.') === 0) localStorage.removeItem(k); }); } catch (e) { /* nothing stored */ }
      state = { pace: state.pace, done: {}, loose: [], last: 0, seen: {} }; b.dataset.sure = ''; b.textContent = 'Progress erased'; Object.keys(sheets).forEach(function (k) { delete sheets[k].dataset.checked; }); location.hash = '#/'; paint(); save();
    }); });
  }
  var glide = function () {};
  function buildCover() {
    var host = $('#machine'), r = $('#pull'), raf;
    machine = Drawing.machine(host, { label: 'The machine: fifteen numbered parts. Each one opens its sheet.', titles: titles, done: function (n) { return !!state.done[n]; }, next: function () { return nextOpen(); } });
    function set(v) { machine.set(v); r.value = Math.round(v * 100); r.style.setProperty('--p', r.value + '%'); }
    r.addEventListener('input', function () { cancelAnimationFrame(raf); set(r.value / 100); });
    glide = function (to, wait, ms) {
      cancelAnimationFrame(raf); if (UI.still()) { set(to); return; }
      var from = machine.get(), t0 = 0;
      function run(t) { t0 = t0 || t; var k = Math.min(1, Math.max(0, (t - t0 - wait) / ms)); set(from + (to - from) * k * k * (3 - 2 * k)); if (k < 1) raf = requestAnimationFrame(run); }
      raf = requestAnimationFrame(run);
    };
    host.addEventListener('click', function (e) { if (machine.get() < 0.6) { e.preventDefault(); e.stopPropagation(); glide(1, 0, 900); } }, true);
    if (UI.still() || location.hash.length > 2) { set(1); return; }
    set(0); if (count() < TOTAL) glide(1, 1100, 1700);
  }
  function figures() {
    var f = $('[data-fig="fedunb"]'); if (!f) return;
    function box(x, y, w, t, c) { return '<rect class="' + (c || 'n') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="34"/><text x="' + (x + w / 2) + '" y="' + (y + 22) + '" text-anchor="middle">' + t + '</text>'; }
    function arrow(x1, y1, x2, y2) { var a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), s = Math.sin(a), h = 7; return '<path class="a" d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'M' + (x2 - h * Math.cos(a - 0.5)) + ' ' + (y2 - h * Math.sin(a - 0.5)) + 'L' + x2 + ' ' + y2 + 'L' + (x2 - h * Math.cos(a + 0.5)) + ' ' + (y2 - h * Math.sin(a + 0.5)) + '"/>'; }
    f.innerHTML = '<figure><svg viewBox="0 0 300 172" role="img" aria-label="Federation: three stores send results up into one query layer.">' + box(90, 6, 120, 'One query', 's') + [6, 108, 210].map(function (x, i) { return box(x, 126, 84, ['Records', 'Search', 'Reports'][i]) + arrow(x + 42, 124, 120 + i * 30, 44); }).join('') + '</svg><figcaption>Federated: answers are collected when you read.</figcaption></figure>' +
      '<figure><svg viewBox="0 0 300 172" role="img" aria-label="Unbundling: one change is sent down into three stores.">' + box(90, 6, 120, 'One change', 's') + [6, 108, 210].map(function (x, i) { return box(x, 126, 84, ['Records', 'Search', 'Reports'][i]) + arrow(120 + i * 30, 42, x + 42, 122); }).join('') + '</svg><figcaption>Unbundled: changes are sent out when you write.</figcaption></figure>';
  }

  /* Checks. A miss gets its own explanation, a second question, and comes back on a later sheet. */
  function shuffle(a, seed) { var f = Models.rng(seed), b = a.slice(), i, j, t; for (i = b.length - 1; i > 0; i--) { j = Math.floor(f() * (i + 1)); t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  function ask(host, qu, seed, cb) {
    var box = el('div', { class: 'q' }), out = el('div', { class: 'q-out', role: 'status', 'aria-live': 'polite' }), opts = el('div', { class: 'q-opts', role: 'group' });
    var p = el('p', { class: 'q-text', text: qu.q, id: 'q' + seed + Math.floor(Math.random() * 1e6) }); opts.setAttribute('aria-labelledby', p.id);
    shuffle(qu.o, seed).forEach(function (o) {
      var b = el('button', { type: 'button', class: 'opt', onclick: function () {
        if (box.dataset.shut) return; box.dataset.shut = 1;
        $$('.opt', box).forEach(function (x) { x.setAttribute('aria-disabled', 'true'); if (x.dataset.ok) { x.classList.add('right'); x.insertAdjacentHTML('afterbegin', UI.icon('ok')); } });
        if (!o.ok) { b.classList.add('wrong'); b.insertAdjacentHTML('afterbegin', UI.icon('no')); }
        out.className = 'q-out ' + (o.ok ? 'ok' : 'bad'); out.innerHTML = '<p>' + (o.ok ? o.why : '<strong>Not this one.</strong> ' + o.why) + '</p>'; cb(!!o.ok, out);
      } }, el('span', { text: o.t }));
      if (o.ok) b.dataset.ok = 1; opts.append(b);
    });
    box.append(p, opts, out); host.append(box); return box;
  }
  function finish(n) {
    var fresh = !state.done[n]; state.done[n] = 1; paint(); save();
    if (fresh && count() === TOTAL) $('.check', sheets[n]).append(el('p', { class: 'last-part', html: '<strong>That was the last part.</strong> <a href="#/">Watch the machine close</a>' }));
  }
  function loosen(n) { if (state.loose.indexOf(n) < 0) state.loose.push(n); save(); }
  function recheck(n) {
    var host = $('.check', sheets[n]), old = $('.loose', host); if (old && !$('.q-out.ok, .q-out.bad', old)) old.remove();
    var due = state.loose.filter(function (x) { return x !== n; })[0]; if (!due || $('.loose', host)) return;
    var w = el('div', { class: 'loose' }, el('h3', { text: 'A loose screw from sheet ' + due }), el('p', { text: 'You missed this idea earlier. Here it is again from another side.' }));
    ask(w, Checks[due][2], due * 31, function (ok, out) {
      if (ok) { state.loose = state.loose.filter(function (x) { return x !== due; }); out.insertAdjacentHTML('beforeend', '<p>That one is tight now.</p>'); }
      else out.insertAdjacentHTML('beforeend', '<p><a href="#/' + due + '">Look at sheet ' + due + ' again</a>. It will come round once more.</p>');
      save();
    });
    host.prepend(w);
  }
  function buildCheck(n, test) {
    var host = $('.check', sheets[n]), Q = Checks[n]; host.innerHTML = '';
    host.append(el('h3', { text: test ? 'Two questions. Get both right and this part is fitted.' : 'Quick check' }));
    if (test) {
      ask(host, Q[0], n * 7 + 1, function (ok1, out1) {
        if (!ok1) { loosen(n); out1.insertAdjacentHTML('beforeend', '<p>So this sheet is worth your time. Start with the lab at the top, then come back.</p>'); again(host, n); return; }
        ask(host, Q[2], n * 7 + 2, function (ok2, out2) {
          if (ok2) { finish(n); out2.insertAdjacentHTML('beforeend', '<p><strong>Part ' + n + ' fitted.</strong> You can skip this sheet.</p>'); }
          else { loosen(n); out2.insertAdjacentHTML('beforeend', '<p>Close. Read the takeaway below, and the section that covers this, before moving on.</p>'); again(host, n); }
        });
      });
      return;
    }
    ask(host, Q[0], n * 7 + 1, function (ok, out) {
      if (ok) {
        finish(n); out.insertAdjacentHTML('beforeend', '<p><strong>Part ' + n + ' fitted.</strong></p>');
        var b = UI.btn('One more, if you like', function () { b.remove(); ask(host, Q[1], n * 7 + 3, function () {}); }, 'quiet'); out.append(b);
      } else {
        loosen(n); host.append(el('p', { class: 'q-next', text: 'Try a related one:' }));
        ask(host, Q[1], n * 7 + 3, function (ok2, out2) { finish(n); out2.insertAdjacentHTML('beforeend', '<p><strong>Part ' + n + ' fitted.</strong> ' + (ok2 ? 'The first idea will come back on a later sheet, to make sure it holds.' : 'Both ideas are worth another look at the lab. One will come back on a later sheet.') + '</p>'); });
      }
    });
    recheck(n);
  }
  function again(host, n) { host.append(UI.btn('Show the normal check', function () { buildCheck(n, false); }, 'quiet')); }
  function testOut(n) { buildCheck(n, true); var h = $('.check h3', sheets[n]); h.tabIndex = -1; h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start', behavior: UI.still() ? 'auto' : 'smooth' }); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
