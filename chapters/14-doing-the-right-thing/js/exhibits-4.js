/* Exhibits for the store room and the river. */
(function () {
  'use strict';
  const A = window.App, M = window.Models, el = A.el, svg = A.svg, X = A.exhibits, Notes = A.Notes, fit = A.fit, txt = A.txt, foot = A.foot, bar = A.bar, fig = A.fig, quiet = A.quiet;

  /* ================= The store room ================= */
  X.store = function (sheet) {
    const KEEP = [0.25, 0.5, 1, 2, 3, 5, 7, 10, 15], YEARS = 15, RUNS = 300;
    const name = k => (k < 1 ? Math.round(k * 12) + ' months' : A.plural(k, 'year'));
    const top = M.storeMany(15, 3, 4, YEARS, RUNS);
    let k = 8, detail = 3, copies = 4, seed = 3, one = M.store(seed, 15, 3, 4, YEARS);
    const box = el('div', { cls: 'plot-box' }), pairs = el('div', { cls: 'bars' }), say = A.live(), log = el('ol', { cls: 'events' });
    const cap = el('p', { cls: 'cap', text: 'One possible future. Columns show how much is in the room each year. Numbers are the days something came for it.' });
    const pic = fit(box, w => (w < 480 ? 250 : 420), (s, w, h) => {
      const L = 4, R = w - 4, B = h - 26, T = 40, step = (R - L) / YEARS;
      const y = v => B - v / 45 * (B - T);
      one.rows.forEach((r, i) => s.append(svg('rect', { x: L + i * step + 2, width: step - 4, y: y(r.held), height: Math.max(1.5, B - y(r.held)), cls: 'held' })));
      const at = {};
      one.events.forEach((e, i) => {
        const c = at[e.y] = (at[e.y] || 0) + 1, cx = L + (e.y - 0.5) * step, cy = Math.max(12, y(one.rows[e.y - 1].held) - 14 - (c - 1) * 24);
        s.append(svg('circle', { cx: cx, cy: cy, r: 11, cls: 'hit' }), txt(cx, cy + 4.5, String(i + 1), { cls: 'hit-t', 'text-anchor': 'middle' }));
      });
      s.append(svg('line', { x1: L, x2: R, y1: B, y2: B, cls: 'axis' }), txt(L, h - 7, 'year 1', { cls: 'small-t' }), txt(R, h - 7, 'year 15', { cls: 'small-t', 'text-anchor': 'end' }));
    });
    function paint() {
      const keep = KEEP[k], all = M.storeMany(keep, detail, copies, YEARS, RUNS), v = all.value / top.value, x = all.mean / top.mean, xs = x < 0.01 ? 'under 1%' : A.pct(x);
      one = M.store(seed, keep, detail, copies, YEARS); pic.redraw();
      pairs.replaceChildren(el('h4', { text: 'Average of 300 futures' }), bar('Usefulness', v, A.pct(v), 'e'), bar('Exposure', x, xs, 'w'));
      log.replaceChildren(...one.events.map(e => el('li', {}, el('b', { text: 'Year ' + e.y + ', ' + e.e.name.toLowerCase() + '. ' }), e.e.text + ' ' + (e.hit < 1.5 ? 'About a year of simple records, or less.' : 'As much as ' + Math.round(e.hit) + ' years of simple records.'))));
      if (!one.events.length) log.append(el('li', { cls: 'none', text: 'A quiet fifteen years. It happens. Try another future.' }));
      say.textContent = v >= 0.55 && x <= 0.12 ? A.pct(v) + ' of the usefulness for ' + xs + ' of the exposure. Most of the danger was in rows that hardly anybody opened.'
        : v < 0.25 ? 'Very safe, and close to useless. Some of these rows were earning their place.'
          : keep >= 7 ? 'The oldest years add almost nothing to usefulness. They are all still there when somebody comes.' : 'Better. Try fewer copies, less detail or a shorter memory, one at a time.';
    }
    const s1 = A.slider({ label: 'Keep each record for', min: 0, max: 8, value: k, show: i => name(KEEP[i]), note: 'Years kept', input: v => { k = v; paint(); } });
    const s2 = A.slider({ label: 'Detail', min: 1, max: 3, value: detail, show: v => ['totals per day', 'one row per visit', 'every tap'][v - 1], note: 'Detail kept', input: v => { detail = v; paint(); } });
    const s3 = A.slider({ label: 'Where copies live', min: 1, max: 4, value: copies, show: v => ['database only', '+ warehouse', '+ backups', '+ laptops'][v - 1], note: 'Copies', input: v => { copies = v; paint(); } });
    sheet.append(box, cap, s1.node, s2.node, s3.node, pairs, say, log, foot(A.button('Another future', () => { seed += 7; paint(); }), quiet('Reset', () => { k = 8; detail = 3; copies = 4; seed = 3; s1.set(8); s2.set(3); s3.set(4); paint(); })),
      el('p', { cls: 'small', text: 'The chances are invented for the exercise: a break-in about one year in ten for each copy, and rarer events such as a sale or a new government. So is the rate at which rows go stale: each older year is worth a bit less than half of the one after it, which suits behaviour logs and would not suit medical records or accounts.' }));
    paint();
  };

  /* ================= Five apps, one town ================= */
  X.commons = function (sheet) {
    const NAMES = ['You', 'Parcelo', 'Mapkin', 'Tunely', 'Dishr'];
    let st, r, seed = 4, fine = 0, chance = 0, took = 0, lastPick = null, years = [];
    const box = el('div', { cls: 'plot-box' }), purse = el('div', { cls: 'bars' }), say = A.live(), hist = el('div', { cls: 'table-wrap' });
    function fresh() { st = M.commonsStart(); r = M.rng(seed); took = 0; lastPick = null; }
    fresh();
    const pic = fit(box, w => (w < 480 ? 220 : 380), (s, w, h) => {
      const L = 34, R = w - 8, T = 24, B = h - 26, x = m => L + m / 12 * (R - L), y = v => T + (100 - v) / 100 * (B - T);
      [0, 50, 100].forEach(v => s.append(svg('line', { x1: L, x2: R, y1: y(v), y2: y(v), cls: 'grid' }), txt(L - 6, y(v) + 4, String(v), { cls: 'small-t', 'text-anchor': 'end' })));
      const pts = [80].concat(st.log.map(l => l.trust)), line = pts.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
      if (pts.length > 1) s.append(svg('path', { cls: 'trust-fill', d: line + 'L' + x(pts.length - 1) + ' ' + y(0) + 'L' + x(0) + ' ' + y(0) + 'Z' }));
      s.append(svg('path', { cls: 'ln lucky', d: line }));
      st.log.forEach((l, i) => { for (let j = 0; j < l.takers; j++) s.append(svg('rect', { x: x(i + 0.5) - 5, y: y(0) - 8 - j * 8, width: 10, height: 6, cls: 'taker' })); });
      s.append(svg('circle', { cx: x(pts.length - 1), cy: y(pts[pts.length - 1]), r: 5, cls: 'now' }), txt(0, 12, 'Trust in apps. Small blocks: who took extra', { cls: 'small-t' }), txt(L, h - 7, 'start', { cls: 'small-t' }), txt(R, h - 7, 'month 12', { cls: 'small-t', 'text-anchor': 'end' }));
    });
    function step(me) {
      if (st.month >= 12) return;
      lastPick = me; st = M.commonsStep(st, me, fine, chance, r); took += me;
      if (st.month < 12) return;
      years.unshift({ took: took, rule: chance === 0 || fine === 0 ? 'none' : 'fine ' + fine + ', ' + A.pct(chance) + ' inspected', trust: st.trust, me: st.cash[0], best: Math.max(...st.cash.slice(1)) });
      years = years.slice(0, 4);
      Notes.add('commons', 'Took extra in ' + took + ' of 12 months', { took: took });
    }
    function paint() {
      pic.redraw();
      const end = st.month >= 12, max = Math.max(60, ...st.cash);
      bA.disabled = bB.disabled = end; bC.disabled = end || lastPick === null;
      purse.replaceChildren(el('h4', { text: 'Earned so far' }), ...NAMES.map((n, i) => bar(n + (st.month && st.fined[i] ? ', fined' : st.month && st.last[i] ? ', took extra' : ''), Math.max(0, st.cash[i]) / max, st.cash[i].toFixed(0), i ? 'w' : 'e')));
      hist.replaceChildren();
      if (years.length) hist.append(el('table', {}, el('thead', {}, el('tr', {}, ['You took extra', 'Rules', 'Trust', 'You', 'Best rival'].map(t => el('th', { scope: 'col', text: t })))), el('tbody', {}, years.map(q => el('tr', {}, el('th', { scope: 'row', text: q.took + ' of 12' }), el('td', { text: q.rule }), el('td', { text: q.trust.toFixed(0) }), el('td', { text: q.me.toFixed(0) }), el('td', { text: q.best.toFixed(0) }))))));
      const takers = st.month ? st.last.reduce((a, b) => a + b, 0) : 0;
      say.textContent = !st.month ? 'Trust starts at 80, and everybody earns more when trust is high. Taking extra pays 45 percent more this month and costs the whole town a little.'
        : !end ? 'Month ' + st.month + '. ' + takers + ' of 5 took extra. Trust is ' + st.trust.toFixed(0) + '.' + (st.fined[0] ? ' The inspector found you: minus ' + fine + '.' : '')
          : st.trust > 70 ? (took <= 3 ? (Math.max(...st.cash.slice(1)) - st.cash[0] > 15 ? 'Trust held, and the whole town earned more than it does without a rule. One rival took extra and was lucky with the inspector. Visits that come more often leave less room for luck.' : 'Trust held. With a rule that bites, behaving well no longer puts you far behind, and the whole town earned more than it does without one.') : 'Trust held because the others kept to the rule. You were the one who did not, and the fines show it.')
            : st.trust > 40 ? 'Trust slipped to ' + st.trust.toFixed(0) + ' and did not collapse. The rule bites in some months and not in others. Raise the fine or the chance of a visit a little and run the year again.'
            : took <= 3 ? 'You behaved, the town was drained anyway, and you finished behind the firms that did not. One good firm cannot hold this alone.'
              : 'You kept pace with the others, and all five of you ended the year in a town that trusts none of its apps.';
    }
    const act = me => { step(me); paint(); };
    const bA = A.button('Collect only what we need', () => act(0)), bB = A.button('Take a bit extra', () => act(1)), bC = quiet('Play out the year like that', () => { while (st.month < 12) step(lastPick); paint(); });
    const s1 = A.slider({ label: 'Chance of an inspection each month', min: 0, max: 60, step: 1, value: 0, show: v => v + '%', note: 'Inspection', input: v => { chance = v / 100; } });
    const s2 = A.slider({ label: 'Fine when caught', min: 0, max: 40, step: 2, value: 0, show: v => String(v), note: 'Fine', input: v => { fine = v; } });
    sheet.append(box, s1.node, s2.node, el('div', { cls: 'ex-foot act' }, bA, bB, bC), purse, say, hist, foot(quiet('Start the year again', () => { fresh(); paint(); }), quiet('Clear everything', () => { years = []; fine = chance = 0; s1.set(0); s2.set(0); fresh(); paint(); })));
    paint();
  };

  /* ================= The marker ================= */
  X.marker = function (sheet) {
    const rows = M.gymRows(), NAME = { name: 'Name', birth: 'Date of birth', postcode: 'Postcode', card: 'Bank card', device: 'Phone ID', time: 'Time', gym: 'Gym', machine: 'Machine' };
    const CAN = { birth: 'Keep the decade', postcode: 'Keep the district', time: 'Keep the part of day' }, PART = ['morning', 'midday', 'evening'];
    let st, show = 3;
    const pad = el('div', { cls: 'marker-pad' }), figs = el('div', { cls: 'figures' }), say = A.live(), chart = el('div', { cls: 'pairs gymchart' }), lines = {};
    const reset = () => { st = {}; M.COLS.forEach(c => { st[c] = 0; }); };
    M.COLS.forEach(c => {
      const head = el('button', { type: 'button', cls: 'mk-name', onclick: () => set(c, st[c] === 2 ? 0 : 2) }), cells = el('div', { cls: 'mk-cells' }), ink = svg('svg', { cls: 'mk-ink', 'aria-hidden': 'true' });
      const strip = el('div', { cls: 'mk-strip', 'data-col': c }, cells, ink), round = CAN[c] ? el('button', { type: 'button', cls: 'mk-round', onclick: () => set(c, st[c] === 1 ? 0 : 1) }, CAN[c]) : null;
      let id = null, pts = [];
      const at = e => { const b = strip.getBoundingClientRect(); return [e.clientX - b.left, Math.max(6, Math.min(b.height - 6, e.clientY - b.top))]; };
      strip.addEventListener('pointerdown', e => { if (st[c] === 2) return; id = e.pointerId; pts = [at(e)]; strip.setPointerCapture(id); });
      strip.addEventListener('pointermove', e => { if (id === null) return; pts.push(at(e)); ink.replaceChildren(svg('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(''), cls: 'stroke-live' })); });
      const end = e => {
        if (id === null) return; id = null;
        const xs = pts.map(p => p[0]), far = Math.max(...xs) - Math.min(...xs);
        if (e.type === 'pointerup' && far > strip.clientWidth * 0.5) return set(c, 2);
        ink.replaceChildren();
        if (e.type === 'pointerup') say.textContent = 'Draw along most of the line to black it out, or press "' + NAME[c] + '".';
      };
      strip.addEventListener('pointerup', end); strip.addEventListener('pointercancel', end);
      lines[c] = { head: head, cells: cells, ink: ink, strip: strip, round: round, node: el('div', { cls: 'mk-line' }, head, strip, round) };
      pad.append(lines[c].node);
    });
    function set(c, v) { st[c] = v; Notes.add('mark', NAME[c] + ': ' + ['kept', 'made coarser', 'blacked out'][v]); paint(c); }
    /* a slightly uneven black band, the same one each time */
    function band(c, w, fresh) {
      const r = M.rng(c.length * 31 + c.charCodeAt(0)), up = [], down = [];
      for (let i = 0; i <= 14; i++) { const x = 3 + (w - 6) * i / 14; up.push(x.toFixed(1) + ' ' + (7 + r() * 3).toFixed(1)); down.unshift(x.toFixed(1) + ' ' + (36 + r() * 3).toFixed(1)); }
      return svg('path', { d: 'M' + up.concat(down).join('L') + 'Z', cls: 'band' + (fresh ? ' fresh' : '') });
    }
    function paint(changed) {
      M.COLS.forEach(c => {
        const L = lines[c], w = L.strip.clientWidth || 300;
        L.head.setAttribute('aria-pressed', String(st[c] === 2));
        L.head.replaceChildren(el('b', { text: NAME[c] }), el('small', { text: ['kept', 'coarser', 'removed'][st[c]] }));
        L.node.className = 'mk-line s' + st[c];
        L.cells.replaceChildren(...(st[c] === 2 ? [] : rows.slice(0, show).map(r => el('span', { text: st[c] === 1 ? M.coarse(c, r[c]) : c === 'birth' ? r[c].split('-').reverse().join('/').replace(/..(..)$/, '$1') : r[c] }))));
        if (L.round) L.round.setAttribute('aria-pressed', String(st[c] === 1));
        L.ink.replaceChildren(...(st[c] === 2 ? [band(c, w, changed === c)] : []));
      });
      const o = M.redact(rows, st);
      figs.replaceChildren(fig(o.unique + ' of 40', 'visits still one of a kind'), fig(o.direct.length ? String(o.direct.length) : 'None', 'fields that point at one person outright'), fig(o.feature ? 'Works' : 'Broken', 'the chart you were asked for'));
      chart.replaceChildren(...(o.feature ? ['Harbour', 'Station'].map(g => el('div', { cls: 'pair' }, el('h4', { text: g }), PART.map(p => { const n = rows.filter(r => r.gym === g && M.coarse('time', r.time) === p).length; return bar(p, n / 16, String(n), 'e'); }))) : [el('p', { cls: 'small', text: 'The chart needs the gym and at least the part of the day.' })]));
      say.textContent = !o.feature ? 'Too far. The chart needs a time and a gym.' : o.direct.length ? 'Still carrying ' + o.direct.map(d => ({ name: 'names', card: 'bank cards', device: 'phone IDs' }[d])).join(', ') + '. The chart uses none of that.' : o.unique > 20 ? 'No names, and ' + o.unique + ' of 40 visits are still one of a kind. Anyone who knows one or two facts about a person can find their row.' : o.unique > 0 ? 'Much better. ' + A.plural(o.unique, 'visit') + ' still stand' + (o.unique === 1 ? 's' : '') + ' alone.' : 'Nobody stands alone now. The smallest group is ' + o.smallest + ', and the chart has not changed. Storing only the counts would be better still.';
    }
    reset();
    sheet.append(el('p', { cls: 'cap', text: 'Gym log, a few of its 40 visits. Each line is one field.' }), pad, say, figs, chart, el('p', { cls: 'small', text: 'Here a black line means the value is deleted. A black box drawn over a value that is still in the file is a classic way to leak it.' }), foot(quiet('Reset', () => { reset(); paint(); })));
    new ResizeObserver(() => { const w = pad.clientWidth; if (!w || pad.dataset.w === String(w)) return; show = w < 480 ? 2 : w < 760 ? 3 : w < 1000 ? 4 : 5; pad.dataset.w = String(w); paint(); }).observe(pad);
    paint();
  };
})();
