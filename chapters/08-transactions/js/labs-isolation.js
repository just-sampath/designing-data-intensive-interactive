/* Interactives for Nos. 4 to 10: the boards, reader stalls, the version
   drawer, the copy-on-write tree, names, merging and the radio dial. */
(function () {
  'use strict';
  var U = UI, h = UI.h, E = TxEngine, top = labTop;
  var weakest = function (lv) { return function (c) { return c.level === lv && c.survey.crimes === 0; }; };
  var crime = function (c) { return c.crime; };

  Labs['board-wet'] = function (el) {
    Board(el, { title: 'Sell the emerald', scene: function () { return Cases.wet; }, order: 'AABBB', levels: ['RU', 'RC'], level: 'RU',
      goals: [{ t: 'Make the shop sell at a price that was never committed', met: crime }, { t: 'Find the level where no order allows it', met: weakest('RC') }],
      hint: 'The till has to look at the tag after the typo goes in and before it is taken back.' });
  };
  Labs['board-paint'] = function (el) {
    Board(el, { title: 'Book the theatre', scene: function () { return Cases.paint; }, order: 'AAABBB', levels: ['NONE', 'RU', 'RC'], level: 'NONE',
      goals: [{ t: 'Get one show on the sign and the other on the stage', met: crime }, { t: 'Find the weakest level that rules it out', met: weakest('RU') }],
      hint: 'Let B change the sign after A did, and let A change the scenery after B did.' });
  };
  Labs['board-count'] = function (el) {
    Board(el, { title: 'Confuse the auditor', scene: function () { return Cases.count; }, order: 'AAABBB', levels: ['RC', 'SI'], level: 'RC',
      goals: [
        { t: 'Make her find a key that nobody signed for', met: crime },
        { t: 'Find a level where she is always right', met: weakest('SI') }],
      hint: 'She has to count the names before the clerk commits, and the keys after.' });
  };
  Labs['board-clue'] = function (el) {
    Board(el, { title: 'Lose a clue', scene: function () { return Cases.clue; }, order: 'AAABBB', levels: ['RC', 'SI', 'SIX'], level: 'RC',
      goals: [{ t: 'Make a committed clue vanish', met: crime }, { t: 'Find a level that catches it, at the price of a retry', met: weakest('SI') }],
      hint: 'Both detectives have to open the file before either saves.' });
  };
  Labs['board-fix'] = function (el) {
    var seen = {};
    Board(el, { title: 'Try the remedies', remedyLabel: 'How the detectives save', order: 'ABABAB', levels: ['RC', 'SI', 'SIX'], level: 'RC',
      remedies: [{ v: 'clue', t: 'Read, change, write back' }, { v: 'clueAtomic', t: 'Atomic update' }, { v: 'clueLock', t: 'SELECT ... FOR UPDATE' }, { v: 'clueCas', t: 'Version check' }],
      scene: function (r) { return Cases[r || 'clue']; },
      goals: [['clueAtomic', 'Atomic update'], ['clueLock', 'Explicit lock'], ['clueCas', 'Version check']].map(function (g) {
        return { t: g[1] + ' at read committed: no order loses a clue', met: function (c) { return c.remedy === g[0] && c.level === 'RC' && !c.survey.crimes; } };
      }) });
  };
  Labs['board-barge'] = function (el) {
    Board(el, { title: 'Load the Marguerite', remedyLabel: 'How each clerk checks', scene: function (r) { return r === 'lock' ? Cases.bargeLock : Cases.barge; }, order: 'AAABBB', levels: ['RC', 'SI', '2PL', 'SSI'], level: 'SI',
      remedies: [{ v: 'plain', t: 'Plain SELECT' }, { v: 'lock', t: 'SELECT ... FOR UPDATE on both holds' }],
      goals: [{ t: 'Sink her at snapshot isolation', met: function (c) { return c.crime && c.level === 'SI'; } },
        { t: 'Save her with locks, without a serializable level', met: function (c) { return c.remedy === 'lock' && !c.survey.crimes && (c.level === 'SI' || c.level === 'RC'); } },
        { t: 'Save her with a plain SELECT', met: function (c) { return c.remedy === 'plain' && !c.survey.crimes; } }],
      hint: 'Both clerks need to add up the holds before either one commits.' });
  };
  Labs['board-safes'] = function (el) {
    Board(el, { title: 'Jam the couriers', scene: function () { return Cases.safes; }, order: 'AAABBB', levels: ['2PL', 'SI'], level: '2PL',
      goals: [{ t: 'Cause a deadlock', met: function (c) { return c.result.deadlock; } },
        { t: 'Make one wait, with no deadlock', met: function (c) { return c.level === '2PL' && c.result.waited && !c.result.deadlock; } },
        { t: 'See what snapshot isolation does with the same order', met: function (c) { return c.level === 'SI' && c.crime; } }],
      hint: 'Let both look in their first safe before either writes.' });
  };
  Labs['board-wire'] = function (el) {
    Board(el, { title: 'Trip the wire', scene: function () { return Cases.barge; }, order: 'AAABBB', levels: ['SI', 'SSI'], level: 'SSI',
      goals: [{ t: 'Abort a clerk whose row was changed after the read', met: function (c) { return how(c, 'tripwire'); } },
        { t: 'Abort a clerk who read past an unfinished change', met: function (c) { return how(c, 'ignored'); } },
        { t: 'Find an order where nobody is turned away', met: function (c) { return c.level === 'SSI' && !c.result.retried.length && c.tried > 0; } }],
      hint: 'For the second kind, let one clerk load a hold, then let the other add up before the first commits.' });
    function how(c, k) { return c.level === 'SSI' && c.result.events.some(function (e) { return e.how === k; }); }
  };

  /* ---------- No. 5: read locks against two versions ---------- */
  Labs.stall = function (root) {
    var mode = 'lock', secs = 12, plot = h('div', { class: 'plot' }), out = U.live('outcome'), redraw;
    var ARR = [1, 3.500, 5, 8, 10.500, 13, 16, 18.500, 22, 26, 31, 36], START = 4, END = 60;
    function model() {
      return ARR.map(function (t) {
        var during = t >= START && t < START + secs;
        return { t: t, wait: mode === 'lock' && during ? START + secs - t : 0, sees: during ? (mode === 'dirty' ? 'new, uncommitted' : mode === 'lock' ? 'new' : 'old') : t < START ? 'old' : 'new', during: during };
      });
    }
    function draw(w) {
      var m = model(), H = 40 + ARR.length * 17 + 26, L = 8, x = function (t) { return L + t / END * (w - L * 2); };
      U.fill(plot, U.svg('svg', { width: w, height: H, role: 'img', 'aria-label': 'One writer and twelve readers over a minute' },
        U.svg('rect', { x: x(START), y: 6, width: x(START + secs) - x(START), height: H - 30, class: 'p-rush' }),
        U.svg('rect', { x: x(START), y: 8, width: x(START + secs) - x(START), height: 20, class: 'p-writer' }),
        U.svg('text', { x: secs > 14 ? x(START) + 7 : x(START + secs) + 7, y: 23, class: secs > 14 ? 't-on' : '' }, 'writer, not committed'),
        m.map(function (r, i) {
          var y = 44 + i * 17;
          return [r.wait ? U.svg('line', { x1: x(r.t), x2: x(r.t + r.wait), y1: y, y2: y, class: 'p-wait' }) : null,
            U.svg('circle', { cx: x(r.t + r.wait), cy: y, r: 5.500, class: r.sees === 'new' ? 'p-new' : r.sees === 'old' ? 'p-old' : 'p-dirty' })];
        }),
        [0, 20, 40, 60].map(function (t) { return U.svg('text', { x: x(t), y: H - 6, 'text-anchor': t === 0 ? 'start' : t === 60 ? 'end' : 'middle' }, t + ' s'); })));
      var stuck = m.filter(function (r) { return r.wait; }), worst = Math.max.apply(0, m.map(function (r) { return r.wait; }));
      var dirty = m.filter(function (r) { return r.sees === 'new, uncommitted'; }).length, old = m.filter(function (r) { return r.during; }).length;
      U.fill(out, h('p', {}, mode === 'lock' ? h('span', {}, h('b', {}, stuck.length + ' of 12 readers got stuck'), ', the unluckiest for ' + worst.toFixed(1) + ' seconds. They only wanted to look.')
        : mode === 'keep' ? h('span', {}, h('b', {}, 'Nobody waited. '), old + ' readers got the last committed value while the writer was busy.')
        : h('span', {}, h('b', {}, dirty + ' readers saw a value that may never be committed. '), 'No waiting, no second copy, and no safety.')));
    }
    function build() {
      mode = 'lock'; secs = 12;
      U.fill(root, top('One slow writer, twelve readers', 'Each dot is a reader getting its answer. Lines are time spent waiting.'),
        U.choice('How readers are kept from dirty data', [{ v: 'lock', t: 'Readers take the row lock' }, { v: 'keep', t: 'Database keeps the old value' }, { v: 'dirty', t: 'Not at all (read uncommitted)' }], mode, function (v) { mode = v; redraw(); }),
        U.slider('The writer stays open for', 2, 50, 1, secs, function (v) { return v + ' s'; }, function (v) { secs = v; redraw(); }), plot,
        h('p', { class: 'key' }, h('span', { class: 'k k-old' }, 'old value'), h('span', { class: 'k k-new' }, 'new value'), h('span', { class: 'k k-dirty' }, 'uncommitted value')), out,
        h('div', { class: 'tools' }, U.button('Reset', build, 'small plain')));
      redraw = U.onWidth(plot, draw); redraw();
    }
    build();
  };

  /* ---------- No. 7: the version drawer ---------- */
  Labs.drawer = function (root) {
    var s, view, quiz, r = U.rng(Date.now() % 99991);
    var cards = h('div', { class: 'drawer' }), txs = h('div', { class: 'txlist' }), say = U.live('outcome'), acts = h('div', { class: 'tools' });
    function code() { return (10 + Math.floor(r() * 89)) + '-' + (10 + Math.floor(r() * 89)) + '-' + (10 + Math.floor(r() * 89)); }
    function fresh() { s = { next: 21, tx: {}, vers: [{ val: '40-17-62', by: 20, del: null }] }; s.tx[20] = { id: 20, kind: 'writer', st: 'committed', active: {} }; view = null; quiz = null; }
    function begin(kind) {
      var t = { id: s.next++, kind: kind, st: 'active', active: {} };
      Object.keys(s.tx).forEach(function (k) { if (s.tx[k].st === 'active') t.active[k] = 1; });
      s.tx[t.id] = t; return t;
    }
    function openWriter() { return Object.keys(s.tx).map(function (k) { return s.tx[k]; }).filter(function (t) { return t.kind === 'writer' && t.st === 'active'; })[0]; }
    function write() {
      var t = begin('writer'), cur = s.vers.filter(function (v) { return st(v.by) === 'committed' && (!v.del || st(v.del) !== 'committed'); })[0];
      cur.del = t.id; s.vers.push({ val: code(), by: t.id, del: null });
    }
    function st(id) { return s.tx[id] ? s.tx[id].st : 'committed'; }
    /* Why writer "by" is hidden from reader t: 1 still running, 2 began later, 3 aborted. 0 when visible. */
    function rule(t, by) { if (by === t.id) return 0; if (st(by) === 'aborted') return 3; if (t.active[by]) return 1; if (by > t.id) return 2; return 0; }
    function sees(t, v) {
      var a = rule(t, v.by);
      if (a) return { ok: false, why: ['', by(v.by) + ' was still running when ' + t.id + ' started, so its work does not count.', by(v.by) + ' started after ' + t.id + ' did.', by(v.by) + ' aborted, so nobody ever sees this.'][a] };
      if (v.del && !rule(t, v.del)) return { ok: false, why: 'Already replaced by ' + v.del + ' before ' + t.id + ' started.' };
      return { ok: true, why: v.del ? 'Marked as deleted by ' + v.del + ', but ' + t.id + ' cannot see that. So this one counts.' : 'Written and committed before ' + t.id + ' started.' };
    }
    function by(id) { return 'Writer ' + id; }
    function needed(v) {
      if (st(v.by) === 'aborted') return false;
      if (!v.del || st(v.del) !== 'committed') return true;
      return Object.keys(s.tx).some(function (k) { var t = s.tx[k]; return t.st === 'active' && sees(t, v).ok; });
    }
    function sweep() {
      var before = s.vers.length, held = s.vers.filter(function (v) { return v.del && st(v.del) === 'committed' && needed(v); }).length;
      s.vers = s.vers.filter(needed);
      var n = before - s.vers.length;
      note((n ? n + (n === 1 ? ' old version' : ' old versions') + ' removed. ' : 'Nothing could be removed. ') + (held ? held + ' kept because a reader that is still open might ask for it.' : ''));
    }
    function note(t, kind) { say.className = 'outcome' + (kind ? ' verdict is-' + kind : ''); U.fill(say, kind ? U.mark(kind) : null, h('div', {}, h('p', {}, t))); }
    function draw() {
      var w = openWriter(), t = view && s.tx[view];
      U.fill(cards, s.vers.map(function (v) {
        var x = t && !quiz ? sees(t, v) : null;
        var inner = [h('span', { class: 'combo' }, v.val), h('span', { class: 'meta' }, 'inserted by ' + v.by, h('br'), v.del ? 'deleted by ' + v.del : 'not deleted'), x ? h('span', { class: 'why' }, U.mark(x.ok ? 'clean' : 'crime'), x.why) : null];
        if (quiz) { var b = h('button', { type: 'button', class: 'vcard' }, inner); b.addEventListener('click', function () { answer(v); }); return b; }
        return h('div', { class: 'vcard' + (x ? x.ok ? ' is-seen' : ' is-hidden' : '') }, inner);
      }));
      U.fill(txs, Object.keys(s.tx).map(function (k) { return s.tx[k]; }).filter(function (x) { return x.st === 'active' || x.kind === 'writer'; }).slice(-9).map(function (x) {
        var running = Object.keys(x.active);
        return h('div', { class: 'txrow tx-' + x.st + (view === x.id ? ' is-sel' : '') }, h('div', {}, h('b', {}, (x.kind === 'reader' ? 'Reader ' : 'Writer ') + x.id), ' ' + (x.st === 'active' ? 'running' : x.st), x.kind === 'reader' || quiz ? h('span', { class: 'small' }, running.length ? 'Running when it started: ' + running.join(', ') : 'Nobody was running when it started') : null),
          quiz ? null : h('div', { class: 'txacts' }, x.st !== 'active' ? null : x.kind === 'reader'
            ? [U.button(view === x.id ? 'Looking' : 'Look through it', function () { view = x.id; draw(); }, 'small'), U.button('End', function () { x.st = 'committed'; if (view === x.id) view = null; draw(); }, 'small plain')]
            : [U.button('Commit', function () { x.st = 'committed'; draw(); }, 'small'), U.button('Abort', function () { x.st = 'aborted'; draw(); }, 'small plain')]));
      }));
      var many = Object.keys(s.tx).filter(function (k) { return s.tx[k].st === 'active'; }).length > 5;
      U.fill(acts, quiz ? U.button('Back to the drawer', function () { fresh(); draw(); note('Open a reader to look through its eyes.'); }, 'plain') : [
        btn('Open a reader', many, function () { var t = begin('reader'); view = t.id; draw(); note('Reader ' + t.id + ' took its snapshot. Whatever happens next, its view stays the same.'); }),
        btn('Change the combination', !!w || s.vers.length > 6, function () { write(); draw(); note('A new version was added. The old one is only marked.'); }),
        btn('Clean up', false, function () { sweep(); draw(); }, 'plain'), btn('Test me', false, ask, 'plain'), btn('Reset', false, function () { fresh(); draw(); note('Open a reader to look through its eyes.'); }, 'plain')],
        w && !quiz ? h('p', { class: 'small' }, 'Writer ' + w.id + ' holds the row lock. Commit or abort it before the next change.') : null);
    }
    function btn(t, off, fn, cls) { var b = U.button(t, fn, 'small ' + (cls || '')); b.disabled = !!off; return b; }
    function ask() {
      fresh(); var i, w, target = null, steps = 7 + Math.floor(r() * 4);
      for (i = 0; i < steps; i++) {
        w = openWriter();
        if (w && r() < .5) w.st = r() < .3 ? 'aborted' : 'committed';
        else if (!w && r() < .75 && s.vers.length < 5) write();
        else if (Object.keys(s.tx).filter(function (k) { return s.tx[k].kind === 'reader'; }).length < 2) target = begin('reader');
      }
      if (!target) { target = begin('reader'); }
      if (openWriter() === undefined && s.vers.length < 5) { write(); s.tx[s.next - 1].st = 'committed'; }
      quiz = target; view = target.id; draw();
      note('Reader ' + target.id + ' asks for the combination. Which card does it get? Tap it.');
    }
    function answer(v) {
      var x = sees(quiz, v);
      if (x.ok) { var id = quiz.id; quiz = null; view = id; draw(); note('Right. ' + x.why + ' The marks show why the others are out.', 'clean'); acts.insertBefore(U.button('Another one', ask, 'small'), acts.firstChild); }
      else note('Not that one. ' + x.why, 'crime');
    }
    fresh();
    U.fill(root, top('The drawer', 'Open a reader, change the combination a few times, then open another reader and compare.'), acts, h('div', { class: 'split drawersplit' }, h('div', {}, h('h4', {}, 'Versions of the one row, oldest first'), cards, say), h('div', {}, h('h4', {}, 'Transactions'), txs)));
    draw(); note('Open a reader to look through its eyes.');
  };

  /* ---------- No. 7: copy-on-write tree ---------- */
  Labs.tree = function (root) {
    var pages, roots, look, plot = h('div', { class: 'plot' }), out = U.live('outcome'), chips = h('div', {}), redraw;
    var LEAF = ['Aldo', 'Bea', 'Cass', 'Dov'];
    function fresh() {
      pages = {}; roots = [];
      LEAF.forEach(function (n, i) { pages['p' + (4 + i)] = { leaf: n + ' 1', v: 1 }; });
      pages.p2 = { kids: ['p4', 'p5'], v: 1 }; pages.p3 = { kids: ['p6', 'p7'], v: 1 }; pages.p1 = { kids: ['p2', 'p3'], v: 1 };
      roots = ['p1']; look = 0;
    }
    function write(i) {
      if (roots.length >= 6) return;
      var v = roots.length + 1, old = pages[roots[roots.length - 1]], side = i < 2 ? 0 : 1, mid = pages[old.kids[side]], n = Object.keys(pages).length;
      var leaf = 'p' + (n + 1), m = 'p' + (n + 2), rt = 'p' + (n + 3), k = mid.kids.slice(), rk = old.kids.slice();
      pages[leaf] = { leaf: LEAF[i] + ' ' + v, v: v }; k[i % 2] = leaf; pages[m] = { kids: k, v: v }; rk[side] = m; pages[rt] = { kids: rk, v: v };
      roots.push(rt); look = roots.length - 1; redraw();
    }
    function draw(w) {
      var H = 236, W = Math.min(w, 640), v = look + 1, bw = Math.min(128, W / 4 - 10), x0 = (w - W) / 2;
      var pos = {}, rt = roots[look], g = [], p = pages[rt];
      pos[rt] = [x0 + W / 2, 30];
      p.kids.forEach(function (k, i) { pos[k] = [x0 + W * (i ? .75 : .25), 112]; pages[k].kids.forEach(function (l, j) { pos[l] = [x0 + W * (.125 + i * .5 + j * .25), 196]; }); });
      function edge(a, b) { var y = pages[b].v === v && look > 0; return U.svg('line', { x1: pos[a][0], y1: pos[a][1] + 19, x2: pos[b][0], y2: pos[b][1] - 19, class: 'edge' + (y ? ' is-new' : '') }); }
      p.kids.forEach(function (k) { g.push(edge(rt, k)); pages[k].kids.forEach(function (l) { g.push(edge(k, l)); }); });
      Object.keys(pos).forEach(function (id) {
        var q = pages[id], isNew = q.v === v && look > 0;
        g.push(U.svg('g', {}, U.svg('rect', { x: pos[id][0] - bw / 2, y: pos[id][1] - 21, width: bw, height: 42, class: 'page' + (isNew ? ' is-new' : '') }),
          U.svg('text', { x: pos[id][0], y: pos[id][1] - (q.leaf ? 3 : -5), 'text-anchor': 'middle', class: 'pg' }, q.leaf || (id === rt ? 'root ' + (look + 1) : 'branch')),
          q.leaf ? U.svg('text', { x: pos[id][0], y: pos[id][1] + 14, 'text-anchor': 'middle', class: 'pgs' }, isNew ? 'new page' : 'page ' + id.slice(1)) : null));
      });
      U.fill(plot, U.svg('svg', { width: w, height: H, role: 'img', 'aria-label': 'Tree as seen from root ' + (look + 1) }, g));
      U.fill(chips, h('fieldset', { class: 'choice' }, h('legend', {}, 'Look at the database from'), roots.map(function (q, i) {
        var inp = h('input', { type: 'radio', name: 'treeroot', value: String(i) }); inp.checked = i === look; inp.addEventListener('change', function () { look = i; redraw(); });
        return h('label', { class: 'chip' }, inp, h('span', {}, 'Root ' + (i + 1)));
      })));
      var reach = Object.keys(pos), mine = reach.filter(function (id) { return pages[id].v === v; }).length, total = Object.keys(pages).length;
      U.fill(out, h('p', {}, look === 0 ? 'Root 1 still shows the original values, whatever happened since. ' : h('b', {}, 'Root ' + v + ' made ' + mine + ' new pages and shares ' + (7 - mine) + '. '), total + ' pages stored in all. ' + (roots.length > 1 ? roots.length + ' complete copies would need ' + roots.length * 7 + '.' : '')));
      btns.forEach(function (b) { b.disabled = roots.length >= 6; });
    }
    var btns = LEAF.map(function (n, i) { return U.button('Change ' + n, function () { write(i); }, 'small'); });
    fresh();
    U.fill(root, top('Never overwrite a page', 'Change a name, then go back and look from an older root.'), h('div', { class: 'tools' }, btns, U.button('Reset', function () { fresh(); redraw(); }, 'small plain')), chips, plot, out);
    redraw = U.onWidth(plot, draw); redraw();
  };

  /* ---------- No. 7: what does the name really mean? ---------- */
  Labs.alias = function (root) {
    var KIND = { rc: 'Read committed', weak: 'Snapshot reads, but lost updates get through', si: 'Snapshot isolation', ser: 'Fully serializable' };
    var DATA = [
      ['PostgreSQL', 'REPEATABLE READ', 'si', 'And it aborts lost updates. Write skew still gets through.'],
      ['Oracle', 'SERIALIZABLE', 'si', 'The name promises more than it gives. Write skew is possible.'],
      ['MySQL (InnoDB)', 'REPEATABLE READ', 'weak', 'This is the default. It keeps old versions, but nobody checks for lost updates.'],
      ['IBM Db2', 'REPEATABLE READ', 'ser', 'Here the same words mean two-phase locking.'],
      ['PostgreSQL', 'READ UNCOMMITTED', 'rc', 'PostgreSQL never shows uncommitted data. Asking for this gives read committed.'],
      ['SQL Server', 'SNAPSHOT', 'si', 'A name that says what it is, for once. It also catches lost updates.'],
      ['PostgreSQL', 'SERIALIZABLE', 'ser', 'The real thing, built with SSI.'],
      ['MySQL (InnoDB)', 'SERIALIZABLE', 'ser', 'The real thing, built with two-phase locking.']
    ];
    var i, right, card = h('div', {}), say = U.live('outcome');
    function show() {
      var d = DATA[i];
      if (!d) { U.fill(card, h('p', { class: 'askname' }, right + ' of ' + DATA.length + ' unmasked.')); U.fill(say, h('p', {}, 'The lesson is not to learn the list. It is to look up the level in your own database\'s manual and see which races it stops.')); say.className = 'outcome'; card.appendChild(U.button('Line them up again', start, 'small')); return; }
      var tried = false;
      U.fill(card, h('p', { class: 'small' }, 'Suspect ' + (i + 1) + ' of ' + DATA.length), h('p', { class: 'askname' }, d[0] + ' says ', h('code', {}, d[1])), h('div', { class: 'answers two' }, Object.keys(KIND).map(function (k) {
        var b = h('button', { type: 'button', class: 'answer' }, h('span', {}, KIND[k]));
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-disabled')) return;
          var ok = k === d[2]; b.setAttribute('aria-disabled', 'true'); b.classList.add(ok ? 'is-right' : 'is-wrong'); b.insertBefore(U.mark(ok ? 'clean' : 'crime'), b.firstChild);
          say.className = 'outcome verdict is-' + (ok ? 'clean' : 'crime');
          U.fill(say, h('div', {}, h('p', {}, ok ? d[3] : 'No, it is not that. Try another.')));
          if (ok) { if (!tried) right++; [].forEach.call(card.querySelectorAll('.answer'), function (x) { x.setAttribute('aria-disabled', 'true'); }); var n = U.button(i + 1 < DATA.length ? 'Next suspect' : 'Finish', function () { i++; U.clear(say); say.className = 'outcome'; show(); }, 'small'); card.appendChild(n); n.focus({ preventScroll: true }); }
          tried = true;
        });
        return b;
      })));
    }
    function start() { i = 0; right = 0; U.clear(say); say.className = 'outcome'; show(); }
    U.fill(root, top('What do you really get?'), card, say, h('div', { class: 'tools' }, U.button('Reset', start, 'small plain'))); start();
  };

  /* ---------- No. 8: two leaders, one row ---------- */
  Labs.merge = function (root) {
    var what = 'add', how = 'lww', out = h('div', { class: 'merge' }), say = U.live('outcome');
    var W = {
      add: { base: ['glove'], a: 'adds ticket', b: 'adds key', va: ['glove', 'ticket'], vb: ['glove', 'key'], f: function (v) { return v.join(', '); }, join: ['glove', 'ticket', 'key'] },
      inc: { base: 10, a: 'adds 1', b: 'adds 1', va: 11, vb: 11, f: String, join: 12 },
      cas: { base: 'open', a: 'sets "solved" if still open', b: 'sets "handed over" if still open', va: 'solved', vb: 'handed over', f: function (v) { return v; }, join: null }
    };
    function draw() {
      var w = W[what], res, ok, txt;
      if (how === 'lww') { res = w.f(w.vb); ok = false; txt = 'London\'s write had the later clock, so it wins on both sides. Lagos was told "saved", and its change is gone.'; }
      else if (how === 'sib') { res = w.f(w.va) + '   and   ' + w.f(w.vb); ok = true; txt = 'Both versions are kept. Nothing is lost, but the next reader gets two answers and code or a person has to combine them.'; }
      else if (w.join === null) { res = '?'; ok = false; txt = 'There is no sensible way to merge "only if still open" after the fact. Both sides checked, both were right, and they contradict each other. This needs one place that decides.'; }
      else { res = w.f(w.join); ok = true; txt = 'The replicas exchange the changes, not the results. Either order gives the same answer, so both count.'; }
      U.fill(out, node('Lagos', w.f(w.base), w.a, w.f(w.va)), node('London', w.f(w.base), w.b, w.f(w.vb)), h('div', { class: 'mnode mres' }, h('h4', {}, 'After they sync'), h('p', { class: 'mval' }, res)));
      say.className = 'outcome verdict is-' + (ok ? 'clean' : 'crime'); U.fill(say, U.mark(ok ? 'clean' : 'crime'), h('div', {}, h('p', {}, txt)));
    }
    function node(n, b, op, v) { return h('div', { class: 'mnode' }, h('h4', {}, n), h('p', {}, 'had ' + b), h('p', {}, op), h('p', { class: 'mval' }, v)); }
    var doing = U.choice('What both sides do', [{ v: 'add', t: 'Add to a list' }, { v: 'inc', t: 'Add 1 to a counter' }, { v: 'cas', t: 'Conditional write' }], what, function (v) { what = v; draw(); });
    var merging = U.choice('How they merge', [{ v: 'lww', t: 'Last write wins' }, { v: 'sib', t: 'Keep both' }, { v: 'crdt', t: 'Merge the changes' }], how, function (v) { how = v; draw(); });
    U.fill(root, top('Two leaders, same row, same second'), doing, merging, out, say,
      h('div', { class: 'tools' }, U.button('Reset', function () { what = 'add'; how = 'lww'; doing.set(what); merging.set(how); draw(); }, 'small plain')));
    draw();
  };

  /* ---------- No. 10: two masts on a map ---------- */
  Labs.masts = function (root) {
    var HILLS = Cases.HILLS, MAP = Cases.MAP, RMIN = 4, RMAX = 16, START = { A: { hill: 1, r: 10 }, B: { hill: 5, r: 7 } }, NAME = { A: 'Vesper', B: 'Moth' };
    var st, plot = h('div', { class: 'dialplot mapplot' }), rows = h('div', { class: 'defences' }), say = U.live('outcome'), redraw, seen = {}, goals = h('ul', { class: 'goals' }), view = { s: 6, x0: 0 }, held = null;
    var DEF = [
      { g: 'none', l: 'SI', t: 'Snapshot isolation, nothing else' },
      { g: 'rows', l: 'SI', t: 'FOR UPDATE on the search' },
      { g: 'unique', l: 'SI', t: 'Unique constraint: one mast per hill' },
      { g: 'slots', l: 'RC', t: 'Lock a stand-in row for every map square' },
      { g: 'none', l: 'SSI', t: 'Serializable (SSI)' }
    ];
    /* Screen position of a mast. Two on one hill stand side by side. */
    function spot(n) {
      var p = HILLS[st[n].hill], side = st.A.hill === st.B.hill ? (n === 'A' ? -15 : 15) : 0;
      return [view.x0 + p.x * view.s + side, p.y * view.s];
    }
    /* The range handle sits on the rim, on the side away from the other mast if the map has room there. */
    function handleAt(n) {
      var p = HILLS[st[n].hill], o = HILLS[st[n === 'A' ? 'B' : 'A'].hill], r = st[n].r, best = null, away = Math.atan2(p.y - o.y, p.x - o.x) || (n === 'A' ? Math.PI : 0);
      for (var i = 0; i < 24 && !best; i++) {
        var a = away + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, x = p.x + r * Math.cos(a), y = p.y + r * Math.sin(a);
        if (x > 3 && x < MAP.w - 3 && y > 3 && y < MAP.h - 3) best = a;
      }
      return best === null ? away : best;
    }
    function draw(w) {
      var tall = Math.max(230, Math.min(520, window.innerHeight * 0.6)), s = Math.min(w / MAP.w, tall / MAP.h), W = MAP.w * s, H = MAP.h * s, x0 = (w - W) / 2;
      view = { s: s, x0: x0 };
      var X = function (km) { return x0 + km * s; }, g = [], mine = { A: {}, B: {} };
      ['A', 'B'].forEach(function (n) { Cases.squares(st[n]).forEach(function (k) { mine[n][k] = 1; }); });
      g.push(U.svg('defs', {}, U.svg('clipPath', { id: 'land' }, U.svg('rect', { x: x0, y: 0, width: W, height: H })), U.svg('clipPath', { id: 'reachA' }, U.svg('circle', { cx: X(HILLS[st.A.hill].x), cy: HILLS[st.A.hill].y * s, r: st.A.r * s }))));
      for (var sy = 0; sy < MAP.h / MAP.square; sy++) for (var sx = 0; sx < MAP.w / MAP.square; sx++) {
        var k = 'slot' + sx + '_' + sy, both = mine.A[k] && mine.B[k], q = MAP.square * s;
        g.push(U.svg('rect', { x: X(sx * MAP.square), y: sy * q, width: q, height: q, class: 'sq' + (both ? ' both' : mine.A[k] || mine.B[k] ? ' one' : '') }));
        if (both) g.push(U.svg('path', { d: 'M' + (X(sx * MAP.square) + 5) + ' ' + ((sy + 1) * q - 5) + 'l9 -9', class: 'sqmark' }));
      }
      var land = U.svg('g', { 'clip-path': 'url(#land)' });
      ['A', 'B'].forEach(function (n) { land.appendChild(U.svg('circle', { cx: X(HILLS[st[n].hill].x), cy: HILLS[st[n].hill].y * s, r: st[n].r * s, class: 'reach reach-' + n.toLowerCase() })); });
      if (Cases.gapBetween(st.A, st.B) < 0) land.appendChild(U.svg('circle', { cx: X(HILLS[st.B.hill].x), cy: HILLS[st.B.hill].y * s, r: st.B.r * s, class: 'clash', 'clip-path': 'url(#reachA)' }));
      g.push(land);
      HILLS.forEach(function (p) {
        var hx = X(p.x), hy = p.y * s;
        g.push(U.svg('path', { d: 'M' + (hx - 11) + ' ' + (hy + 7) + 'L' + hx + ' ' + (hy - 8) + 'L' + (hx + 11) + ' ' + (hy + 7) + 'Z', class: 'hill' }), U.svg('text', { x: hx, y: hy + 23, 'text-anchor': 'middle', class: 'hillname' }, p.name));
      });
      ['A', 'B'].forEach(function (n) {
        var a = held && held.n === n && held.part === 'rim' ? held.a : handleAt(n), p = HILLS[st[n].hill], shared = st.A.hill === st.B.hill, px = shared ? (n === 'A' ? 15 : -15) : 0, rx = X(p.x + st[n].r * Math.cos(a)), ry = (p.y + st[n].r * Math.sin(a)) * s, m = spot(n), low = n.toLowerCase(), top = !shared ? m[1] - 48 : Math.max(1, m[1] - 71) + (n === 'A' ? 0 : 23);
        rx = Math.max(x0 + 12, Math.min(x0 + W - 12, rx)); ry = Math.max(12, Math.min(H - 12, ry));
        g.push(U.svg('g', { 'data-k': n + 'rim', class: 'rim rim-' + low }, U.svg('circle', { cx: rx, cy: ry, r: 23, class: 'grab' }), U.svg('circle', { cx: rx, cy: ry, r: 10, class: 'knob' }), U.svg('path', { d: 'M-5 0H5M-2 -3L-5 0L-2 3M2 -3L5 0L2 3', transform: 'translate(' + rx + ' ' + ry + ') rotate(' + a * 180 / Math.PI + ')', class: 'knobmk' })));
        var mast = U.svg('g', { 'data-k': n + 'mast', class: 'mast mast-' + low, tabindex: '0', role: 'button', 'aria-label': 'Radio ' + NAME[n] + ' on ' + p.name + ', reaching ' + st[n].r + ' kilometres. Arrow keys move the mast to another hill, plus and minus change its reach.' },
          U.svg('circle', { cx: m[0], cy: m[1] - 6, r: 24, class: 'grab' }), U.svg('path', { d: 'M' + (m[0] - 9) + ' ' + (m[1] + 8) + 'L' + m[0] + ' ' + (m[1] - 26) + 'L' + (m[0] + 9) + ' ' + (m[1] + 8) + 'M' + (m[0] - 6) + ' ' + (m[1] - 3) + 'H' + (m[0] + 6), class: 'tower' }),
          U.svg('rect', { x: m[0] - 32 + px, y: top, width: 64, height: 21, class: 'plate' }), U.svg('text', { x: m[0] + px, y: top + 15, 'text-anchor': 'middle', class: 'platename' }, NAME[n]));
        mast.addEventListener('keydown', function (e) { keys(n, e); });
        g.push(mast);
      });
      var had = document.activeElement && plot.contains(document.activeElement) && document.activeElement.getAttribute('data-k');
      U.fill(plot, U.svg('svg', { width: w, height: H, role: 'group', 'aria-label': 'Map with eight hills and two radio masts' }, g));
      if (had) { var f = plot.querySelector('[data-k="' + had + '"]'); if (f) f.focus({ preventScroll: true }); }
    }
    function keys(n, e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], z = { '+': 1, '=': 1, '-': -1 }[e.key];
      if (!d && !z) return;
      e.preventDefault();
      if (z) { set(n, st[n].hill, st[n].r + z); return; }
      var c = HILLS[st[n].hill], best = -1, low = 1e9;           // nearest hill roughly in that direction
      HILLS.forEach(function (p, i) {
        var ax = p.x - c.x, ay = p.y - c.y, along = ax * d[0] + ay * d[1], off = Math.abs(ax * d[1]) + Math.abs(ay * d[0]);
        if (along > 0 && off <= along * 1.6 && along + off < low) { low = along + off; best = i; }
      });
      if (best >= 0) set(n, best, st[n].r);
    }
    plot.addEventListener('pointerdown', function (e) {
      var t = e.target.closest && e.target.closest('[data-k]'); if (!t || e.button) return;
      var k = t.getAttribute('data-k'), n = k[0];
      e.preventDefault();
      held = { n: n, part: k.slice(1), a: handleAt(n) };
      try { plot.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ }
      function mv(ev) {
        var b = plot.getBoundingClientRect(), x = (ev.clientX - b.left - view.x0) / view.s, y = (ev.clientY - b.top - parseFloat(getComputedStyle(plot).paddingTop)) / view.s, c = HILLS[st[n].hill];
        if (held.part === 'rim') {
          held.a = Math.atan2(y - c.y, x - c.x);
          set(n, st[n].hill, Math.round(Math.sqrt((x - c.x) * (x - c.x) + (y - c.y) * (y - c.y))), true);
        } else {
          var best = 0, low = 1e9; HILLS.forEach(function (p, i) { var q = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (q < low) { low = q; best = i; } });
          set(n, best, st[n].r);
        }
      }
      function up() { held = null; plot.removeEventListener('pointermove', mv); plot.removeEventListener('pointerup', up); plot.removeEventListener('pointercancel', up); redraw(); }
      plot.addEventListener('pointermove', mv); plot.addEventListener('pointerup', up); plot.addEventListener('pointercancel', up);
    });
    function set(n, hill, r, turning) {
      r = Math.max(RMIN, Math.min(RMAX, r));
      var same = st[n].hill === hill && st[n].r === r;
      if (same) { if (turning) redraw(); return; }
      st[n] = { hill: hill, r: r }; redraw(); judge();
    }
    function judge() {
      var gap = Cases.gapBetween(st.A, st.B), clash = gap < 0, same = st.A.hill === st.B.hill, res = DEF.map(function (d) { return E.survey(Cases.radio({ a: st.A, b: st.B, guard: d.g }), d.l); });
      U.fill(rows, DEF.map(function (d, i) {
        var s = res[i], bad = s.crimes > 0;
        var idle = !clash && d.g === 'slots' && s.waits;
        return h('div', { class: 'defence ' + (bad ? 'd0' : idle ? 'd2' : clash ? 'd1' : '') }, bad || clash || idle ? U.mark(bad ? 'crime' : idle ? 'wait' : 'clean') : null, h('div', {}, h('b', {}, d.t), h('span', {}, bad ? s.crimes + ' of ' + s.total + ' orders put both on the air' : clash ? 'holds in all ' + s.total + ' orders' + (s.waits ? ', one station waits' : '') + (s.retries ? (s.waits ? ' and' : ',') + ' one station retries' : '') : d.g === 'slots' && s.waits ? 'no danger, and yet one station has to wait' : 'nothing to defend, the circles do not touch')));
      }));
      var neighbour = !clash && res[3].waits > 0;
      if (clash && res[2].crimes) seen.fail = 1; if (clash && same) seen.same = 1; if (neighbour) seen.over = 1;
      U.fill(goals, [['fail', 'Let the circles overlap so that the unique constraint misses it'], ['same', 'Let them overlap so that the unique constraint does catch it'], ['over', 'Keep the circles apart, yet make the stations fight over the same map square']].map(function (g) { return h('li', { class: seen[g[0]] ? 'is-met' : '' }, seen[g[0]] ? U.mark('clean') : h('span', { class: 'mark box' }), h('span', {}, g[1])); }));
      U.fill(say, h('p', {}, h('b', {}, 'Vesper reaches ' + st.A.r + ' km, Moth ' + st.B.r + ' km. '), !clash ? (neighbour ? 'The circles do not touch, but both need the same map square. One station waits for no good reason. Stand-in rows are coarser than the real rule.' : 'The circles do not touch, so there is no conflict. Everyone gets a licence.') : same ? 'Both chose ' + HILLS[st.A.hill].name + ', so "one mast per hill" happens to catch this one. Move either to the next hill and it stops working.' : 'FOR UPDATE changes nothing here: the search found no rows, so it locked no rows.'));
    }
    function build() { st = { A: Object.assign({}, START.A), B: Object.assign({}, START.B) }; held = null; if (redraw) redraw(); judge(); }
    build();
    U.fill(root, h('div', { class: 'lab-top' }, h('h3', {}, 'Two masts, one frequency'), goals), h('div', { class: 'split mapsplit' },
      h('div', {}, plot, h('p', { class: 'key' }, h('span', { class: 'k k-one' }, 'square locked by one station'), h('span', { class: 'k k-both' }, 'square both have to lock, with a stroke')), h('div', { class: 'tools' }, U.button('Reset', build, 'small plain'))), h('div', {}, say, rows)));
    redraw = U.onWidth(plot, draw); redraw();
  };
})();
