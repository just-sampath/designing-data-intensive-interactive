/* The interleaving board: two transactions cut into slips that the reader can
   shuffle into any running order. The engine re-runs on every change. */
(function () {
  'use strict';
  var U = UI, h = UI.h, E = TxEngine;

  var WHY = {
    deadlock: function () { return 'Each was waiting for a lock the other held. The database picked this one to abort.'; },
    changed: function () { return 'Somebody else changed this row after the snapshot was taken, so the database aborted it.'; },
    cas: function () { return '0 rows updated: the version had moved on. The app has to start over.'; },
    premise: function (e) {
      return e.how === 'ignored'
        ? 'Aborted at commit: it had skipped over an unfinished change to a row it read, and that change has since committed.'
        : 'Aborted at commit: after it read the row, somebody changed it and committed. The tripwire went off.';
    }
  };
  var DOES = {
    NONE: 'No rules. Everybody reads and writes the newest value.',
    RU: 'Writers lock rows until they finish. Readers see everything, finished or not.',
    RC: 'Writers lock rows. Each read sees whatever is committed at that moment.',
    SI: 'Every read comes from one snapshot. If two write the same row, the second is aborted.',
    SIX: 'Every read comes from one snapshot, but nobody checks for a second writer on the row. MySQL\'s default behaves this way. Only a FOR UPDATE read gets the newest row.',
    '2PL': 'Reads take shared locks, writes take exclusive ones, and all are held to the end.',
    SSI: 'Snapshots, plus a check at commit: is everything I read still true?'
  };

  window.Board = function (root, cfg) {
    var sc = cfg.scene(), level = cfg.level || cfg.levels[0], order, at = null, result, sel = null, timer = null;
    var reached = {}, tried = 0, remedy = cfg.remedies ? cfg.remedies[0].v : null;

    var list = h('ol', { class: 'slips', 'aria-label': 'Running order, first step at the top' });
    var evidence = h('div', { class: 'evidence' });
    var verdict = h('div', { class: 'verdict', 'aria-live': 'polite' });
    var sheet = h('div', { class: 'orders' });
    var goals = h('ul', { class: 'goals' });
    var does = h('p', { class: 'does' });
    var retry = h('div', { class: 'reruns' });
    var hint = h('p', { class: 'hint', hidden: true });
    var status = h('p', { class: 'sr', 'aria-live': 'polite' });
    var earlier = U.button('Move earlier', function () { nudge(sel, -1); }, 'small');
    var later = U.button('Move later', function () { nudge(sel, 1); }, 'small');
    var play = U.button('Play it through', playAll, 'small');
    var pick = null;

    var levelPick = U.choice('Isolation level', cfg.levels.map(function (l) { return { v: l, t: E.LEVELS[l].short }; }), level, function (v) { level = v; at = null; update(); }, 'levels');
    var remedyPick = cfg.remedies ? U.choice(cfg.remedyLabel || 'How the app writes', cfg.remedies.map(function (r) { return { v: r.v, t: r.t }; }), remedy, function (v) { remedy = v; sc = cfg.scene(v); order = start(); at = null; build(); update(); }) : null;

    function start() {
      var full = cfg.order ? cfg.order.split('') : [];
      var na = sc.txs.A.length, nb = sc.txs.B.length;
      if (full.filter(function (x) { return x === 'A'; }).length === na && full.length === na + nb) return full;
      return sc.txs.A.map(function () { return 'A'; }).concat(sc.txs.B.map(function () { return 'B'; }));
    }

    var slips = {};
    function build() {
      U.clear(list); slips = {}; sel = null;
      ['A', 'B'].forEach(function (n) {
        sc.txs[n].forEach(function (s, i) {
          var id = n + (i + 1);
          var grip = h('button', { type: 'button', class: 'grip', 'aria-label': 'Step ' + id + ', ' + s.say + '. Use the up and down arrow keys to move it.', html: '<svg viewBox="0 0 20 30" aria-hidden="true"><path d="M4 11L10 4L16 11M4 19L10 26L16 19"/></svg>' });
          var el = h('li', { class: 'slip slip-' + n.toLowerCase(), 'data-id': id },
            h('span', { class: 'slip-tag', 'aria-hidden': 'true' }, id),
            h('div', { class: 'slip-text' }, h('p', { class: 'say' }, s.say), h('code', {}, s.sql), h('p', { class: 'res' })),
            grip);
          grip.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); nudge(id, e.key === 'ArrowUp' ? -1 : 1); grip.focus(); }
          });
          grip.addEventListener('focus', function () { select(id); });
          el.addEventListener('click', function () { select(id); });
          dragOn(el, grip, id);
          slips[id] = el;
        });
      });
      place(false);
    }

    function ids() { var c = { A: 0, B: 0 }; return order.map(function (n) { return n + (++c[n]); }); }

    function select(id) {
      sel = id;
      Object.keys(slips).forEach(function (k) { slips[k].classList.toggle('is-sel', k === id); });
      earlier.disabled = later.disabled = !id;
    }

    /* Move one slip past n slips of the other transaction. Its own
       transaction's slips are pushed along, never overtaken. */
    function moveTo(id, others) {
      var tx = id[0], k = +id.slice(1) - 1, before = [], seen = 0;
      order.forEach(function (n) { if (n === tx) before.push(seen); else seen++; });
      var max = order.length - before.length;
      others = Math.max(0, Math.min(max, others));
      if (before[k] === others) return false;
      before = before.map(function (b, i) { return i < k ? Math.min(b, others) : i > k ? Math.max(b, others) : others; });
      var out = [], other = tx === 'A' ? 'B' : 'A', i = 0, o = 0;
      while (out.length < order.length) {
        if (i < before.length && before[i] <= o) { out.push(tx); i++; } else { out.push(other); o++; }
      }
      order = out;
      return true;
    }
    function othersBefore(id) { var tx = id[0], n = 0, all = ids(); for (var i = 0; all[i] !== id; i++) if (all[i][0] !== tx) n++; return n; }

    function nudge(id, d) {
      if (!id) return;
      stop();
      if (moveTo(id, othersBefore(id) + d)) {
        tried++; at = null; place(true); update();
        status.textContent = 'Order is now ' + ids().join(', ');
      }
      select(id);
    }

    /* Put slips in order, sliding them from where they were. */
    function place(animate, held) {
      var was = {};
      if (animate) Object.keys(slips).forEach(function (k) { was[k] = slips[k].getBoundingClientRect().top; });
      var want = ids();
      if (held) {                               // never detach the slip being dragged
        var after = false;
        want.forEach(function (id) {
          if (id === held) { after = true; return; }
          if (after) list.appendChild(slips[id]); else list.insertBefore(slips[id], slips[held]);
        });
      } else {
        var focus = document.activeElement;
        want.forEach(function (id) { list.appendChild(slips[id]); });
        if (focus && list.contains(focus)) focus.focus({ preventScroll: true });
      }
      if (animate && !U.still()) Object.keys(slips).forEach(function (k) {
        if (k === held) return;
        var d = was[k] - slips[k].getBoundingClientRect().top;
        if (Math.abs(d) > 1 && slips[k].animate) slips[k].animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' });
      });
    }

    function dragOn(el, grip, id) {
      function down(e) {
        if (e.button || (e.pointerType !== 'mouse' && !grip.contains(e.target))) return;
        stop(); select(id);
        var y0 = e.clientY, moved = false, pid = e.pointerId, base = el.getBoundingClientRect().top;
        try { grip.setPointerCapture(pid); } catch (x) { /* pointer already gone */ }
        var last = null, roll = 0;
        /* Held near the top or bottom of the window, the page rolls along. */
        function edge() {
          roll = 0; if (!moved || !last) return;
          var d = last.clientY > window.innerHeight - 110 ? 9 : last.clientY < 90 ? -9 : 0;
          if (d) { var was = window.scrollY; window.scrollBy({ top: d, behavior: 'instant' }); if (window.scrollY !== was) move(last); }
        }
        function move(ev) {
          if (ev.pointerId !== pid) return;
          last = ev;
          var dy = ev.clientY - y0;
          if (!moved && Math.abs(dy) < 5) return;
          if (!moved) { moved = true; el.classList.add('is-held'); }
          el.style.transform = '';
          var tx = id[0], mid = base + dy + el.offsetHeight / 2, n = 0;
          ids().forEach(function (k) {
            if (k[0] === tx) return;
            var r = slips[k].getBoundingClientRect();
            if (mid > r.top + r.height / 2) n++;
          });
          if (moveTo(id, n)) { tried++; at = null; place(true, id); update(); }
          el.style.transform = 'translateY(' + (base + dy - el.getBoundingClientRect().top) + 'px) rotate(-1deg)';
          if (ev.cancelable) ev.preventDefault();
          if (!roll) roll = requestAnimationFrame(edge);
        }
        function up(ev) {
          if (ev.pointerId !== pid) return;
          if (roll) cancelAnimationFrame(roll);
          roll = 1;
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          el.classList.remove('is-held'); el.style.transform = '';
          if (moved) status.textContent = 'Order is now ' + ids().join(', ');
        }
        window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      }
      el.addEventListener('pointerdown', down);
    }

    function describe(e, step) {
      var show = function (v, k) { return v === null || v === undefined ? 'nothing' : sc.show(k, v); };
      if (e.type === 'wait') return 'Waits for ' + e.on.join(', ') + ' to finish.';
      if (e.type === 'abort') return WHY[e.reason](e);
      if (e.type === 'skip') return 'The check said no, so nothing is written.';
      if (e.type === 'commit') return 'Committed.';
      if (e.type === 'rollback') return 'Rolled back. The change is undone.';
      var pre = e.resumed ? 'After waiting: ' : '';
      if (step.op === 'read' && step.keys) {
        if (step.as === 'slots') return pre + 'has the slots.';
        return pre + 'saw ' + step.keys.map(function (k) { return k + ' ' + show(e.saw[k], k); }).join(', ') + (e.dirty ? ', some of it uncommitted.' : '.');
      }
      if (step.op === 'read') return pre + 'saw ' + show(e.saw, step.key) + (e.dirty ? ', still wet.' : '.');
      if (step.op === 'scan') return pre + (e.saw.length ? 'found somebody there.' : 'found nothing.');
      return pre + 'wrote ' + show(e.wrote, step.key) + '.';
    }

    function update() {
      result = E.run(sc, order, level);
      var j = E.judge(sc, result), n = result.events.length, upto = at === null ? n : at;
      Object.keys(slips).forEach(function (id) {
        var el = slips[id], tx = id[0], i = +id.slice(1) - 1;
        var evs = result.events.filter(function (e, x) { return x < upto && e.tx === tx && e.i === i && e.attempt === 1; });
        var last = evs[evs.length - 1], res = el.querySelector('.res');
        var dead = !last && result.events.slice(0, upto).some(function (e) { return e.tx === tx && e.type === 'abort'; });
        el.classList.toggle('is-wait', evs.some(function (e) { return e.type === 'wait'; }));
        el.classList.toggle('is-dead', dead || !!(last && last.type === 'abort'));
        el.classList.toggle('is-ahead', !last && !dead);
        el.classList.toggle('is-now', at !== null && upto > 0 && result.events[upto - 1].tx === tx && result.events[upto - 1].i === i && result.events[upto - 1].attempt === 1);
        res.textContent = last ? describe(last, sc.txs[tx][i]) : dead ? 'Never ran: the transaction was already aborted.' : '';
      });
      var again = result.events.filter(function (e, x) { return x < upto && e.attempt === 2; });
      U.fill(retry, again.length ? h('div', { class: 'rerun' }, U.mark('retry'), h('p', {}, h('b', {}, again[0].tx + ' runs again from the top. '),
        again.slice(1).map(function (e) { return describe(e, sc.txs[e.tx][e.i]); }).join(' '))) : null);

      var db = upto ? result.events[upto - 1].db : null;
      var keys = Object.keys(sc.rows).concat(Object.keys(result.final).filter(function (k) { return !sc.rows[k] && k.indexOf('slot') !== 0; }));
      U.fill(evidence, h('h4', {}, at === null ? 'The rows at the end' : 'The rows after step ' + upto + ' of ' + n), h('dl', {}, keys.map(function (k) {
        var v = db ? db[k] : { committed: sc.init[k], exists: k in sc.init, wet: null };
        if (level === 'NONE' && at === null) v = { committed: result.final[k], exists: true };
        if (!v) v = { exists: false };
        return h('div', { class: 'row' }, h('dt', {}, sc.rows[k] || (k === 'receipt' ? 'Sales receipt' : 'Licence')),
          h('dd', {}, v.exists ? sc.show(k, v.committed) : 'no row'),
          v.wet ? h('dd', { class: 'wet wet-' + v.wet.by.toLowerCase() }, v.wet.by + ', uncommitted: ' + sc.show(k, v.wet.val)) : null);
      })));

      if (at !== null && at < n) {
        verdict.className = 'verdict'; U.fill(verdict, h('p', {}, 'Playing ' + upto + ' of ' + n + '.'));
      } else {
        verdict.className = 'verdict ' + (j.crime ? 'is-crime' : 'is-clean');
        U.fill(verdict, U.mark(j.crime ? 'crime' : 'clean'), h('div', {}, h('strong', {}, j.crime ? 'Crime' : 'No crime'), h('p', {}, j.crime ? j.story : sc.fine(result))));
      }
      does.textContent = DOES[level];
      drawSheet(j);
      checkGoals(j);
    }

    function drawSheet() {
      var s = E.survey(sc, level), key = order.join('');
      var focus = sheet.contains(document.activeElement);
      var grid = h('div', { class: 'cells' + (s.total > 40 ? ' many' : ''), role: 'group', 'aria-label': 'Every possible order. Choose one to load it.' });
      s.cells.forEach(function (c, i) {
        var kind = c.crime ? 'crime' : c.retried ? 'retry' : c.waited ? 'wait' : 'clean';
        var on = c.order.join('') === key;
        var b = h('button', { type: 'button', class: 'cell cell-' + kind + (on ? ' is-on' : ''), 'data-i': String(i), tabindex: on ? '0' : '-1', 'aria-label': 'Order ' + c.order.join(' ') + ': ' + { crime: 'crime', retry: 'safe after a retry', wait: 'safe after a wait', clean: 'safe' }[kind], html: U.MARK[kind] });
        b.addEventListener('click', function () { load(i); });
        grid.appendChild(b);
      });
      function load(i) { if (s.cells[i].order.join('') === order.join('')) return; stop(); order = s.cells[i].order.slice(); at = null; tried++; place(true); update(); }
      grid.addEventListener('keydown', function (e) {
        var cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length || 10;
        var d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
        if (!d) return;
        e.preventDefault();
        var i = Math.max(0, Math.min(s.total - 1, +e.target.getAttribute('data-i') + d));
        load(i); var t = sheet.querySelector('[data-i="' + i + '"]'); if (t) t.focus();
      });
      grid.addEventListener('pointermove', function (e) {   // sweep a pen or finger across to try them all
        if (!(e.buttons & 1)) return;
        var t = document.elementFromPoint(e.clientX, e.clientY), b = t && t.closest && t.closest('.cell');
        if (b && sheet.contains(b)) load(+b.getAttribute('data-i'));
      });
      U.fill(sheet, h('h4', {}, 'All ' + s.total + ' possible orders at this level'),
        h('p', { class: 'tally' }, h('b', {}, s.crimes ? s.crimes + ' end in a crime' : 'None ends in a crime'), s.retries ? '. ' + s.retries + ' need a retry' : '', s.waits ? '. ' + s.waits + ' make somebody wait' : '', '.'), grid);
      if (focus) { var t = sheet.querySelector('.cell.is-on'); if (t) t.focus({ preventScroll: true }); }
      sheet.survey = s;
    }

    function checkGoals(j) {
      var ctx = { crime: j.crime, survey: sheet.survey, level: level, result: result, remedy: remedy, tried: tried };
      (cfg.goals || []).forEach(function (g, i) { if (!reached[i] && g.met(ctx)) reached[i] = true; });
      U.fill(goals, (cfg.goals || []).map(function (g, i) {
        return h('li', { class: reached[i] ? 'is-met' : '' }, reached[i] ? U.mark('clean') : h('span', { class: 'mark box' }), h('span', {}, g.t, reached[i] ? h('span', { class: 'sr' }, ' Done.') : null));
      }));
      hint.hidden = !(cfg.hint && tried >= 4 && !reached[0]);
      hint.textContent = cfg.hint || '';
    }

    function stop() { if (timer) { clearTimeout(timer); timer = null; } play.textContent = 'Play it through'; }
    function playAll() {
      if (timer) { stop(); at = null; update(); return; }
      at = 0; update(); play.textContent = 'Stop';
      (function next() {
        timer = setTimeout(function () {
          if (document.hidden) { next(); return; }
          at++;
          if (at >= result.events.length) { stop(); at = null; update(); return; }
          update(); next();
        }, U.still() ? 1300 : 950);
      })();
    }

    order = start();
    root.classList.add('board');
    U.fill(root,
      h('div', { class: 'lab-top' }, h('h3', {}, cfg.title), goals),
      remedyPick, levelPick, does,
      h('div', { class: 'board-main' },
        h('div', { class: 'board-left' },
          h('div', { class: 'who' }, h('span', { class: 'who-a' }, h('b', {}, 'A '), sc.who.A), h('span', { class: 'who-b' }, h('b', {}, 'B '), sc.who.B)),
          list, retry,
          h('div', { class: 'tools' }, earlier, later, play, U.button('Reset', function () { stop(); order = start(); at = null; tried = 0; level = cfg.level || cfg.levels[0]; levelPick.set(level);
            if (remedyPick && remedy !== cfg.remedies[0].v) { remedy = cfg.remedies[0].v; remedyPick.set(remedy); sc = cfg.scene(remedy); order = start(); build(); select(null); } else place(true);
            update(); }, 'small plain')), hint),
        h('div', { class: 'board-right' }, verdict, evidence, sheet)),
      status);
    build(); select(null); update();
    return { get: function () { return { order: order, level: level }; } };
  };
})();
