/* Shelf, routing, questions and pace. */
(function () {
  'use strict';
  var U = UI, h = UI.h, st = Store.state, mounted = {};
  var main = document.getElementById('main');

  function vol(n) { return Volumes[n - 1]; }
  function mins(v) { return st.pace === 'quick' ? v.min - (v.cut || 0) : v.min; }     // side stories fold away on the quick pass
  var QUICK = Volumes.filter(function (v) { return v.quick; });
  var quickMin = QUICK.reduce(function (s, v) { return s + v.min - (v.cut || 0); }, 0);
  var fullMin = Volumes.reduce(function (s, v) { return s + v.min; }, 0);

  /* ---------- pace ---------- */
  function paceChooser() {
    var box = U.choice('How much time do you have?', [
      { v: 'quick', t: 'Quick pass: ' + QUICK.length + ' volumes, about ' + quickMin + ' min' },
      { v: 'full', t: 'Whole series: 16 volumes, about ' + fullMin + ' min' }], st.pace || 'full', function (v) { st.pace = v; Store.save(); render(); }, 'pace');
    return h('div', {}, box, h('p', { class: 'leaves' }, 'The quick pass leaves out ACID and durability, retries, dirty writes, how MVCC works, serial execution, and exactly-once with XA. They stay on the shelf. Inside each volume it folds away the side stories, and you can open any of them.'));
  }
  function nextUp() {
    var list = Store.inPace();
    if (st.last && !st.done[st.last]) return vol(st.last);
    return list.filter(function (v) { return !st.done[v.n]; })[0] || null;
  }

  /* ---------- shelf ---------- */
  function drawShelf() {
    var next = nextUp(), begun = st.last > 0;
    U.fill(document.getElementById('start'),
      begun ? null : paceChooser(),
      next ? h('a', { class: 'btn big-btn', href: '#vol-' + next.n }, (begun ? 'Continue with No. ' + next.n + ', ' : 'Open No. ' + next.n + ', ') + next.title)
        : h('p', { class: 'alldone' }, 'Every volume in this pace is closed. The pocket card is there when you need it.'));
    var ol = document.getElementById('covers');
    U.fill(ol, Volumes.map(function (v) {
      var done = st.done[v.n], skip = st.pace === 'quick' && !v.quick;
      return h('li', { class: (done ? 'is-done ' : '') + (skip ? 'is-skipped ' : '') + (next && next.n === v.n ? 'is-next' : '') },
        h('a', { href: '#vol-' + v.n, 'data-cover': String(v.n) },
          h('span', { class: 'jacket', html: Covers.svg(v.n) }, done ? h('span', { class: 'closed' }, 'Closed') : null),
          h('span', { class: 'sr' }, 'No. ' + v.n + ', ' + v.title + '. '),
          h('span', { class: 'about' }, h('b', {}, v.plain), h('span', {}, mins(v) + ' min' + (skip ? ', not in the quick pass' : ''))),
          skip ? h('span', { class: 'gist' }, v.gist) : null));
    }));
    var cold = document.getElementById('cold-shelf');
    if (!st.cold.length) { U.clear(cold); return; }
    var c = st.cold[0];
    U.fill(cold, h('section', { class: 'cold', 'aria-label': 'Cold case' }, h('h2', {}, 'Cold case from No. ' + c.v),
      h('p', {}, 'You missed one about ' + vol(c.v).plain.toLowerCase() + '. Here it is from another side.'), question(c.v, c.i, function () { setTimeout(drawShelf, 2600); })));
  }

  /* ---------- questions ---------- */
  function shuffled(list, seed) {
    var r = U.rng(seed), a = list.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* One question. A wrong pick explains that pick and lets the reader try on. */
  function question(v, i, ondone, opts) {
    opts = opts || {};
    var item = Questions[v][i], missed = false, reply = U.live('reply');
    var box = h('div', { class: 'question' }, h('p', { class: 'ask' }, item.q));
    var list = h('div', { class: 'answers', role: 'group', 'aria-label': 'Answers' });
    shuffled(item.o, v * 31 + i * 7 + st.opened).forEach(function (o) {
      var b = h('button', { type: 'button', class: 'answer' }, h('span', {}, o.t));
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-disabled')) return;
        b.setAttribute('aria-disabled', 'true');
        b.classList.add(o.ok ? 'is-right' : 'is-wrong');
        b.insertBefore(U.mark(o.ok ? 'clean' : 'crime'), b.firstChild);
        U.fill(reply, h('p', {}, o.why));
        if (o.ok) {
          [].forEach.call(list.children, function (x) { x.setAttribute('aria-disabled', 'true'); });
          if (!missed && !opts.test) Store.solved(v);
          if (ondone) ondone(!missed);
        } else {
          if (!missed && !opts.test) Store.miss(v, (i + 1) % 3);
          missed = true;
          if (opts.test && ondone) { [].forEach.call(list.children, function (x) { x.setAttribute('aria-disabled', 'true'); }); ondone(false); }
        }
      });
      list.appendChild(b);
    });
    box.appendChild(list); box.appendChild(reply);
    return box;
  }

  /* ---------- volume ---------- */
  function build(n) {
    var v = vol(n), art = document.getElementById('vol-' + n), color = Covers.INK[Covers.BG[n]];
    art.style.setProperty('--edge', color);
    var body = h('div', { class: 'pages' });
    while (art.firstChild) body.appendChild(art.firstChild);

    var skipBox = h('div', { class: 'skiptest', hidden: true });
    var skipBtn = h('button', { type: 'button', class: 'btn plain' , 'aria-expanded': 'false' }, 'I know this one, test me');
    skipBtn.addEventListener('click', function () {
      if (!skipBox.hidden) { skipBox.hidden = true; skipBtn.setAttribute('aria-expanded', 'false'); return; }
      skipBox.hidden = false; skipBtn.setAttribute('aria-expanded', 'true'); skipTest(n, skipBox);
    });
    var opener = h('header', { class: 'opener' },
      h('div', { class: 'intro' }, h('h2', {}, v.title), h('p', { class: 'topic' }, v.plain + ', about ' + mins(v) + ' minutes'),
        h('p', { class: 'bigq' }, v.q)), Questions[n] ? h('div', { class: 'skiprow' }, skipBtn) : null, skipBox);
    var coldSlot = h('div', { class: 'cold-slot' });
    var rail = h('aside', { class: 'rail', 'aria-label': 'About this volume' }, h('div', { class: 'jacket', html: Covers.svg(n) }), h('nav', { class: 'contents', 'aria-label': 'In this volume' }));

    /* Side stories fold away on the quick pass. */
    [].forEach.call(body.querySelectorAll('[data-extra]'), function (sec) {
      var name = sec.getAttribute('data-extra');
      var btn = h('button', { type: 'button', class: 'btn plain unfold' }, 'Left out of the quick pass: ' + name + '. Show it');
      btn.addEventListener('click', function () { mounted['open-' + name] = true; sec.hidden = false; btn.hidden = true; mount(sec); });
      sec.parentNode.insertBefore(btn, sec);
    });

    var end = h('section', { class: 'ending' });
    if (Questions[n]) {
      end.appendChild(h('h3', {}, 'Before you close the book'));
      end.appendChild(question(n, 0, function (clean) { finish(n, end, clean); }));
    } else end.appendChild(h('div', { class: 'wrap', id: 'wrap-' + n }));
    end.appendChild(h('div', { class: 'after' }));
    body.appendChild(end);

    art.appendChild(rail); art.appendChild(h('div', { class: 'leaf' }, opener, coldSlot, body));

    var toc = rail.querySelector('.contents');
    var heads = [].slice.call(body.querySelectorAll('.prose h3'));
    toc.appendChild(h('ul', {}, heads.map(function (x, i) {
      x.id = 'v' + n + '-' + i; x.tabIndex = -1;
      var b = h('button', { type: 'button' }, x.textContent);
      b.addEventListener('click', function () {
        var sec = x.closest('[data-extra]'); if (sec && sec.hidden) sec.previousSibling.click();
        x.scrollIntoView({ behavior: U.still() ? 'auto' : 'smooth', block: 'start' }); x.focus({ preventScroll: true });
      });
      return h('li', {}, b);
    })));
    after(n);
    art.setAttribute('aria-label', 'No. ' + n + ', ' + v.title);
  }

  function skipTest(n, box) {
    var i = 0, right = 0, slot = h('div', {}), say = U.live('');
    U.fill(box, h('p', {}, 'Three questions. Get all three right first time and the volume is closed for you.'), slot, say);
    (function next() {
      U.fill(slot, h('p', { class: 'ofthree' }, 'Question ' + (i + 1) + ' of 3'), question(n, i, function (ok) {
        if (ok) right++;
        i++;
        var go = i < 3 ? U.button('Next question', next, 'small') : null;
        if (go) { slot.appendChild(go); go.focus({ preventScroll: true }); return; }
        if (right === 3) { U.fill(say, h('p', {}, 'Three out of three. This one is closed. You can still read it.')); finish(n, document.querySelector('#vol-' + n + ' .ending'), true); box.appendChild(nextLink(n)); }
        else U.fill(say, h('p', {}, right + ' out of three. Worth a read, and it will go quickly.'));
      }, { test: true }));
    })();
  }

  function nextLink(n) {
    var list = Store.inPace(), nx = list.filter(function (v) { return v.n > n && !st.done[v.n]; })[0] || list.filter(function (v) { return !st.done[v.n]; })[0];
    return nx ? h('a', { class: 'btn', href: '#vol-' + nx.n }, 'Open No. ' + nx.n + ', ' + nx.title) : h('a', { class: 'btn', href: '#card' }, 'Take the pocket card');
  }
  function finish(n, end, clean) {
    if (!st.done[n]) Store.finish(n);
    after(n, clean);
  }
  function after(n, clean) {
    var end = document.querySelector('#vol-' + n + ' .after');
    if (!end) return;
    var v = vol(n), done = st.done[n];
    U.fill(end, done ? h('div', { class: 'takeaway' }, h('p', { class: 'stamp', 'aria-hidden': 'true' }, 'Closed'), h('div', {}, h('p', {}, v.gist),
      clean === false ? h('p', { class: 'later' }, 'You will meet this one again, asked differently.') : null)) : null,
      h('p', { class: 'onward' }, nextLink(n), ' ', h('a', { class: 'btn plain', href: '#shelf' }, 'Back to the shelf')));
  }

  function mount(scope) {
    [].forEach.call(scope.querySelectorAll('[data-lab]'), function (el) {
      if (el.closest('[hidden]') || mounted[el.getAttribute('data-lab')]) return;
      var id = el.getAttribute('data-lab');
      mounted[id] = true;
      Labs[id](el);
    });
  }

  function openVolume(n) {
    var art = document.getElementById('vol-' + n);
    if (!art.querySelector('.rail')) build(n);
    st.last = n; st.opened++; Store.save();
    [].forEach.call(art.querySelectorAll('[data-extra]'), function (sec) {
      var fold = st.pace === 'quick' && !mounted['open-' + sec.getAttribute('data-extra')];
      sec.hidden = fold; sec.previousSibling.hidden = !fold;
    });
    art.hidden = false;
    mount(art);
    var slot = art.querySelector('.cold-slot'), c = st.cold.filter(function (x) { return x.v !== n && x.due < st.opened; })[0];
    U.fill(slot, c ? h('section', { class: 'cold' }, h('h3', {}, 'Cold case from No. ' + c.v), h('p', {}, 'First, something you missed about ' + vol(c.v).plain.toLowerCase() + '.'), question(c.v, c.i)) : null);
    after(n);
    return art;
  }

  window.App = { finish: function (n) { finish(n, null, true); }, question: question };

  /* ---------- pocket card ---------- */
  function drawCard() {
    var box = document.getElementById('matrix');
    if (box.firstChild) return;
    var a = { hill: 1, r: 10 }, b = { hill: 3, r: 8 };
    var cases = [['Dirty write', Cases.paint, 5], ['Dirty read', Cases.wet, 4], ['Read skew', Cases.count, 6], ['Lost update', Cases.clue, 8], ['Write skew', Cases.barge, 9], ['Phantom, then write', Cases.radio({ a: a, b: b }), 10]];
    var levels = ['RU', 'RC', 'SIX', 'SI', '2PL', 'SSI'];
    var names = { RU: 'Read uncommitted', RC: 'Read committed', SIX: 'Snapshot, no lost-update check', SI: 'Snapshot isolation', '2PL': 'Serializable (2PL)', SSI: 'Serializable (SSI)' };
    var t = h('table', { class: 'matrix' }, h('caption', {}, 'How many of all possible orders end in a crime'),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Level'), cases.map(function (c) { return h('th', { scope: 'col' }, h('a', { href: '#vol-' + c[2] }, c[0])); }))));
    var tb = h('tbody', {});
    levels.forEach(function (l) {
      tb.appendChild(h('tr', {}, h('th', { scope: 'row' }, names[l]), cases.map(function (c) {
        var s = TxEngine.survey(c[1], l);
        return h('td', { class: s.crimes ? 'no' : 'yes', 'data-h': c[0] }, U.mark(s.crimes ? 'crime' : 'clean'), h('span', {}, s.crimes ? s.crimes + ' of ' + s.total : 'none'));
      })));
    });
    t.appendChild(tb);
    box.appendChild(h('div', { class: 'matrix-wrap' }, t));
    box.appendChild(h('p', { class: 'fine' }, 'A transaction that only reads never sees a phantom under snapshot isolation. The last column is the harder case, where it searches and then writes.'));
    U.fill(document.getElementById('gists'), Volumes.slice(0, 15).map(function (v) {
      return h('a', { class: 'gistcard', href: '#vol-' + v.n, style: '--c:' + Covers.INK[Covers.BG[v.n]] }, h('b', {}, v.plain), h('span', {}, v.gist));
    }));
  }

  /* ---------- routing ---------- */
  var current = null;
  function render(jump) {
    var hash = location.hash.replace('#', '') || 'shelf';
    var m = /^vol-(\d+)$/.exec(hash), n = m && vol(+m[1]) ? +m[1] : 0;
    if (!n && hash !== 'card') hash = 'shelf';
    [].forEach.call(main.children, function (c) { c.hidden = true; });
    if (n) openVolume(n);
    else if (hash === 'card') { document.getElementById('card').hidden = false; drawCard(); }
    else { document.getElementById('shelf').hidden = false; drawShelf(); }
    document.body.className = n ? 'at-vol' : 'at-' + hash;
    document.title = (n ? vol(n).title + ', ' : hash === 'card' ? 'Pocket card, ' : '') + 'Interleaf Mysteries: database transactions as sixteen short whodunits';
    [].forEach.call(document.querySelectorAll('[data-nav]'), function (a) { if (a.getAttribute('data-nav') === hash) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    bar();
    current = hash;
    if (jump) { window.scrollTo({ top: 0, behavior: 'instant' }); main.focus({ preventScroll: true }); }
  }
  function go() {
    var from = current, to = location.hash.replace('#', '') || 'shelf';
    if (from === to) return;
    var n = (/^vol-(\d+)$/.exec(to) || [])[1];
    var hot = n && document.querySelector('[data-cover="' + n + '"] .jacket');
    if (!document.startViewTransition || U.still() || !hot || from !== 'shelf') { render(true); return; }
    hot.style.viewTransitionName = 'jacket';          // the cover you tapped becomes the cover you read beside
    var t = document.startViewTransition(function () {
      hot.style.viewTransitionName = ''; render(true);
      var j = document.querySelector('#vol-' + n + ' .rail .jacket'); if (j) j.style.viewTransitionName = 'jacket';
    });
    t.finished.then(function () { var j = document.querySelector('#vol-' + n + ' .rail .jacket'); if (j) j.style.viewTransitionName = ''; }, function () {});
  }

  function bar() {
    var list = Store.inPace(), done = list.filter(function (v) { return st.done[v.n]; }).length;
    document.getElementById('count').textContent = done + ' of ' + list.length + ' closed';
    U.fill(document.querySelector('.spines'), Volumes.map(function (v) {
      return h('i', { class: (st.done[v.n] ? 'on ' : '') + (current === 'vol-' + v.n || location.hash === '#vol-' + v.n ? 'now' : ''), style: '--c:' + Covers.INK[Covers.BG[v.n]] });
    }));
  }

  /* ---------- settings ---------- */
  var dlg = document.getElementById('settings');
  document.getElementById('open-settings').addEventListener('click', function () {
    var sure = false;
    var reset = U.button('Erase my progress', function () { if (!sure) { sure = true; reset.textContent = 'Tap again to erase'; return; } Store.reset(); }, 'plain');
    U.fill(document.getElementById('settings-body'), paceChooser(),
      h('p', {}, 'Your progress is kept in this browser only.'),
      h('div', { class: 'dlg-row' }, U.button('Done', function () { dlg.close(); }), reset, h('a', { class: 'btn plain', href: '../../index.html' }, 'All chapters')));
    dlg.showModal();
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

  document.addEventListener('progress', bar);
  window.addEventListener('hashchange', go);
  render(false);
  Store.save();
})();
