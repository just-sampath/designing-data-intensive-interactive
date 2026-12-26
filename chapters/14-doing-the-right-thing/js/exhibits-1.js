/* Exhibits for the entrance and the first two rooms. Each builds itself into a white sheet. */
(function () {
  'use strict';
  const A = window.App, M = window.Models, el = A.el, svg = A.svg, X = A.exhibits, Notes = A.Notes;

  /* An SVG redrawn at its real width, so text and touch targets never shrink. */
  function fit(host, height, draw) {
    const s = svg('svg', { cls: 'plot', width: '100%' });
    host.append(s);
    let seen = 0;
    const run = () => {
      const w = Math.round(host.clientWidth);
      if (w < 60) return;
      seen = w;
      let h = typeof height === 'function' ? height(w) : height;
      /* A wide, short screen (a phone on its side) keeps the whole chart in view. */
      if (innerWidth > innerHeight && innerHeight < 620) h = Math.min(h, Math.max(260, innerHeight - 96));
      s.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      s.setAttribute('height', h);
      s.replaceChildren();
      draw(s, w, h);
    };
    new ResizeObserver(() => { if (Math.round(host.clientWidth) !== seen) run(); }).observe(host);
    run();
    return { svg: s, redraw: run };
  }
  const txt = (x, y, t, p) => svg('text', Object.assign({ x: x, y: y }, p || {}), t);
  const foot = (...kids) => el('div', { cls: 'ex-foot' }, kids);
  const money = n => n.toLocaleString('en-GB');
  /* One labelled bar. share is 0 to 1 of the track. */
  const bar = (name, share, value, cls) => el('div', { cls: 'bar' }, el('span', { cls: 'bar-name', text: name }), el('span', { cls: 'bar-track' }, el('i', { cls: cls, style: { width: Math.min(100, share * 100) + '%' } })), el('b', { text: value }));
  Object.assign(A, { fit: fit, txt: txt, foot: foot, money: money, bar: bar });

  /* ================= Entrance: one query, three letters ================= */
  X.letters = function (sheet) {
    const SENDERS = {
      help: { name: 'Lift-share volunteers', head: 'Would a lift help?', body: 'You have been travelling less than usual. If getting out has become harder, one of our drivers can take you to the shops or the clinic. It is free, and ignoring this letter changes nothing.', need: 'Gets to the clinic on Thursday, and has somebody to talk to on the way.', mistake: 'Smiles and puts the letter in the bin.' },
      sell: { name: 'Home-alarm sales team', head: 'Our adviser is in your street on Tuesday', body: 'People your age feel safer with SureStep at home. The first month is free, then 48 a month for five years. You can sign on the doorstep.', need: 'Opens the door to a salesman who knows that she is unsteady, and that she is in.', mistake: 'Finds three cards on the mat, and is now on a resold list called "housebound".' },
      cut: { name: 'Pass office, savings review', head: 'Your free pass has been withdrawn', body: 'Our records show that you no longer need it. You may apply again in person at the central office, Monday to Friday, ten till two.', need: 'Loses the pass just as she was hoping to use it again. The central office is two trams away.', mistake: 'Is stopped at the barrier on the day he gets home.' }
    };
    let who = 'help', slip = false;
    const letter = el('div', { cls: 'letter', 'aria-live': 'polite' }), rows = el('div', { cls: 'table-wrap' });
    const paint = () => {
      const list = [['P-1180', '41', '12'], ['P-1642', '38', '9']];
      if (slip) list.push(['P-2207', '46', '3']);
      rows.replaceChildren(el('table', { cls: 'data' },
        el('thead', {}, el('tr', {}, ['pass', 'usual trips', 'last 60 days'].map(t => el('th', { scope: 'col', text: t })))),
        el('tbody', {}, list.map(r => el('tr', { cls: r[0] === 'P-2207' ? 'odd' : null }, r.map((c, i) => el(i ? 'td' : 'th', i ? {} : { scope: 'row' }, c)))))));
      const s = SENDERS[who];
      letter.replaceChildren(el('div', { cls: 'post' }, el('p', { cls: 'from', text: s.name }), el('h4', { text: s.head }), el('p', { text: s.body })),
        el('dl', { cls: 'outcome' }, el('dt', { text: 'P-1642, who broke a hip in the spring' }), el('dd', { text: s.need }),
          slip ? [el('dt', { text: 'P-2207, flagged by mistake: he spent two months at his daughter\'s' }), el('dd', { text: s.mistake })] : null));
    };
    const pick = A.choices({ label: 'Who asked for this list?', value: who, options: Object.keys(SENDERS).map(k => ({ v: k, t: SENDERS[k].name })), note: 'Letter sender', input: v => { who = v; paint(); } });
    const sw = A.toggle({ label: 'Include a mistaken row', value: false, note: 'Mistaken row', input: v => { slip = v; paint(); } });
    const code = el('pre', { cls: 'code', tabindex: 0, 'aria-label': 'The query' }, el('code', {}, ['SELECT pass, usual_trips,', '       last_60_days', 'FROM   travel_passes', 'WHERE  age >= 70', 'AND    last_60_days', '         < 0.4 * usual_trips;'].join(String.fromCharCode(10))));
    sheet.append(code, rows, pick.node, sw.node, letter, foot(A.button('Reset', () => { who = 'help'; slip = false; pick.set('help'); sw.set(false); paint(); }, 'btn quiet')));
    paint();
  };

  /* ================= Room 1: the line ================= */
  X.line = function (sheet) {
    const people = M.tenants(3, 240), BAD = 3000, EMPTY = 400, HURT = 900;
    let line = 70, showAll = false, countAll = false, geo = null, handle, shade;
    const plot = el('div', { cls: 'plot-box' }), bill = el('div', { cls: 'figures' }), say = A.live(), lows = {}, cols = {};
    people.slice().sort((a, b) => (a.bad ? 1 : 0) - (b.bad ? 1 : 0)).forEach(p => { const c = Math.min(32, Math.floor(p.score / 3)); (cols[c] = cols[c] || []).push(p); });
    const tallest = Math.max(...Object.values(cols).map(c => c.length));

    const pic = fit(plot, w => (w < 480 ? 270 : w < 620 ? 340 : 430), (s, w, h) => {
      const L = 6, R = w - 6, base = h - 42, step = (R - L) / 33, d = Math.min(step * 0.44, (base - 26) / tallest / 2);
      geo = { x: v => L + v / 99 * (R - L), v: x => (x - L) / (R - L) * 99 };
      shade = svg('rect', { y: 0, height: base + 4, cls: 'refuse-zone' });
      s.append(shade, svg('line', { x1: L, x2: R, y1: base + 4, y2: base + 4, cls: 'axis' }));
      for (const c in cols) cols[c].forEach((p, i) => {
        p.node = svg('g', { transform: 'translate(' + (L + (Number(c) + 0.5) * step).toFixed(1) + ' ' + (base - d - i * d * 2).toFixed(1) + ')' });
        p.r = d * 0.86;
        s.append(p.node);
      });
      s.append(txt(L, h - 14, 'Looks safe', { cls: 'small-t' }), txt(R, h - 14, 'Looks risky', { cls: 'small-t', 'text-anchor': 'end' }));
      handle = svg('g', { cls: 'line-handle' }, svg('line', { y1: 0, y2: base + 4 }), svg('rect', { x: -22, y: base - 4, width: 44, height: 30 }), svg('path', { d: 'M-9 ' + (base + 11) + 'l5 -5v10zM9 ' + (base + 11) + 'l-5 -5v10z', cls: 'grip' }));
      s.append(handle);
      paint();
    });
    function glyph(p) {
      const no = p.score >= line, r = p.r;
      if (no && !showAll) return svg('circle', { r: r, cls: 'dot unknown' });
      if (p.bad) return svg('path', { d: 'M0 ' + -r * 1.15 + 'L' + r * 1.15 + ' 0L0 ' + r * 1.15 + 'L' + -r * 1.15 + ' 0Z', cls: 'dot bad' });
      return svg('circle', { r: r, cls: no ? 'dot wronged' : 'dot fine' });
    }
    const fig = (big, small) => el('div', {}, el('b', { text: big }), el('span', { text: small }));
    function paint() {
      if (!geo || !handle) return;
      const x = geo.x(line);
      handle.setAttribute('transform', 'translate(' + x + ' 0)');
      shade.setAttribute('x', x); shade.setAttribute('width', Math.max(0, geo.x(99) - x + 6));
      people.forEach(p => p.node.replaceChildren(glyph(p)));
      const o = M.screen(people, line, BAD, EMPTY, HURT), total = o.landlord + (countAll ? o.people : 0), k = countAll ? 'all' : 'own';
      if (!lows[k] || total < lows[k].total) lows[k] = { total: total, line: line };
      bill.replaceChildren(
        fig(money(o.landlord), 'landlord: ' + o.fn + ' tenants who stop paying, ' + o.refused + ' flats empty for longer'),
        countAll ? fig(money(o.people), 'refused good tenants: lost deposits, weeks of searching') : fig('Not shown', 'what the refused people lose. Nobody has asked'),
        fig(String(lows[k].line), 'cheapest line you have found, at ' + money(lows[k].total)));
      say.textContent = showAll
        ? o.fp + ' of the ' + o.refused + ' people refused would have paid every month.' + (o.fp > o.tp ? ' Most of these refusals are mistakes.' : '')
        : o.refused + ' people refused. The platform will never learn how many of them would have paid.';
    }
    const ctl = A.slider({ label: 'Refuse everyone who scores at least', min: 20, max: 95, value: line, show: v => String(v), ends: ['refuse nearly all', 'accept nearly all'], note: 'Refusal line', input: v => { line = v; paint(); } });
    /* drag anywhere on the plot */
    const s = pic.svg;
    s.classList.add('draggable');
    let down = false;
    const move = e => { const b = s.getBoundingClientRect(); line = Math.round(M.clamp(geo.v(e.clientX - b.left), 20, 95)); ctl.set(line); paint(); };
    s.addEventListener('pointerdown', e => { down = true; s.setPointerCapture(e.pointerId); move(e); });
    s.addEventListener('pointermove', e => { if (down) move(e); });
    const up = () => { if (down) { down = false; Notes.add('set', 'Refusal line: ' + line); } };
    s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);

    const reveal = A.toggle({ label: 'Show what the refused people would have done', note: 'Looked at the refused', input: v => { showAll = v; paint(); } });
    const whole = A.toggle({ label: 'Put refused people\'s losses on the bill', note: 'Counted refused people', input: v => { countAll = v; paint(); } });
    const mark = c => svg('svg', { width: 16, height: 16, viewBox: '-8 -8 16 16', 'aria-hidden': 'true' }, c === 'bad' ? svg('path', { d: 'M0 -7L7 0L0 7L-7 0Z', cls: 'dot bad' }) : svg('circle', { r: 6, cls: 'dot ' + c }));
    const key = el('ul', { cls: 'key' }, el('li', {}, mark('fine'), 'accepted, pays'), el('li', {}, mark('bad'), 'would stop paying'), el('li', {}, mark('unknown'), 'refused, unknown'), el('li', {}, mark('wronged'), 'refused, would have paid'));
    sheet.append(plot, key, ctl.node, el('div', { cls: 'switches' }, reveal.node, whole.node), bill, say,
      foot(A.button('Move to the cheapest line', () => { line = M.bestLine(people, BAD, EMPTY, countAll ? HURT : 0); ctl.set(line); paint(); }),
        A.button('Reset', () => { line = 70; showAll = countAll = false; reveal.set(false); whole.set(false); ctl.set(70); delete lows.own; delete lows.all; paint(); }, 'btn quiet')));
    pic.redraw();
  };

  /* ================= Room 1: eight doors ================= */
  X.doors = function (sheet) {
    const NAMES = ['Flat', 'Bank account', 'Car insurance', 'Phone contract', 'Job screening', 'Loan', 'Childcare place', 'Deposit scheme'];
    let k = 1, data = M.doors(5, 400, 1, 0.08);
    const doors = el('ul', { cls: 'door-row' }), crowd = el('div', { cls: 'plot-box' }), table = el('div', { cls: 'bars' }), say = A.live();
    const pic = fit(crowd, w => Math.ceil(400 / Math.floor(w / 15)) * 15 + 4, (s, w) => {
      const per = Math.floor(w / 15);
      data.people.forEach((p, i) => {
        const x = (i % per) * 15 + 7, y = Math.floor(i / per) * 15 + 8;
        const lvl = p.count === 0 ? 0 : p.count <= 2 ? 1 : p.count <= 4 ? 2 : 3;
        s.append(svg('rect', { x: x - 5.5, y: y - 5.5, width: 11, height: 11, cls: 'soul l' + lvl }));
        if (lvl === 3) s.append(svg('path', { d: 'M' + (x - 3) + ' ' + (y - 3) + 'l6 6m0 -6l-6 6', cls: 'soul-x' }));
      });
    });
    function paint() {
      data = M.doors(5, 400, k, 0.08);
      doors.replaceChildren(...NAMES.map((n, i) => { const same = i < k && k > 1; return el('li', { cls: same ? 'shared' : null }, el('span', { cls: 'mini-door', 'aria-hidden': 'true' }), el('span', { text: n }), el('small', { text: same ? 'shared score' : 'own score' })); }));
      pic.redraw();
      const h = data.hist, sum = (a, b) => h.slice(a, b + 1).reduce((x, y) => x + y, 0);
      table.replaceChildren(...[['none', sum(0, 0)], ['one or two', sum(1, 2)], ['three or four', sum(3, 4)], ['five or more', sum(5, 8)]].map((g, i) => bar('Refused by ' + g[0], g[1] / 400, String(g[1]), 'l' + i)));
      say.textContent = data.total + ' wrong refusals among 400 good customers. ' + (data.locked ? data.locked + ' people are now shut out of five or more of the eight services.' : 'Nobody is shut out of five or more. Most people hit by a mistake still find other doors open.');
    }
    const ctl = A.slider({ label: 'Services buying the same score', min: 1, max: 8, value: 1, show: v => (v === 1 ? 'none share' : v + ' of 8'), note: 'Doors sharing a score', input: v => { k = v; paint(); } });
    sheet.append(ctl.node, doors, el('p', { cls: 'cap', text: 'Below: 400 people, all of whom would have been good customers. Each service is wrong about 8 percent of the time.' }), crowd, table, say,
      foot(A.button('Reset', () => { k = 1; ctl.set(1); paint(); }, 'btn quiet')));
    paint();
  };

  /* ================= Room 1: three of ten ================= */
  X.three = function (sheet) {
    const NAMES = ['Rosa', 'Tariq', 'Ines', 'Colm', 'Yuki', 'Bea', 'Samir', 'Olga', 'Dev', 'Nell'];
    let truth, chosen, shown, rounds = 0, hits = 0;
    const grid = el('div', { cls: 'ten' }), say = A.live(), total = el('p', { cls: 'small' });
    const go = A.button('See who missed', reveal), again = A.button('Another ten', deal, 'btn quiet');
    function deal() {
      const order = NAMES.map((n, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      truth = new Set(order.slice(0, 3)); chosen = new Set(); shown = false;
      say.textContent = 'Each of them has the same score: 30 percent. Pick three.';
      paint();
    }
    function reveal() {
      shown = true; rounds++;
      const h = [...chosen].filter(i => truth.has(i)).length;
      hits += h;
      Notes.add('guess', 'Found ' + h + ' of 3 in "Three of ten"');
      say.textContent = 'You found ' + h + ' of the 3. The model was right: three of ten missed. ' + (h === 3 ? 'That was luck. It feels like skill, which is part of the problem.' : 'You accused ' + A.plural(3 - h, 'person', 'people') + ' who paid on time.');
      total.textContent = 'So far: ' + hits + ' right out of ' + rounds * 3 + ' accusations. Blind luck gives about 3 in 10.';
      paint(); again.focus();
    }
    function paint() {
      go.disabled = shown || chosen.size !== 3;
      grid.replaceChildren(...NAMES.map((n, i) => {
        const missed = shown && truth.has(i);
        return el('button', { type: 'button', 'aria-pressed': String(chosen.has(i)), cls: shown ? (missed ? 'missed' : 'paid') : null, disabled: shown, 'data-i': i, onclick() {
          if (chosen.has(i)) chosen.delete(i); else if (chosen.size < 3) chosen.add(i); else say.textContent = 'Three already. Press one again to let them go.';
          paint(); grid.querySelector('[data-i="' + i + '"]').focus();
        } }, el('b', { text: n }), el('span', { text: shown ? (missed ? 'missed one' : 'paid') : '30%' }));
      }));
    }
    sheet.append(grid, say, total, foot(go, again));
    deal();
  };

  /* ================= Room 2: training on the past ================= */
  X.bias = function (sheet) {
    const COLS = [['audition', 'Audition mark', 'audition'], ['west', 'Which bank', 'bank'], ['postcode', 'Postcode', 'postcode'], ['bus', 'Bus line used', 'bus line']];
    const allOn = () => ({ audition: true, west: true, postcode: true, bus: true });
    let prejudice = 1, use = allOn(), runs = [], stale = true;
    const out = el('div', { cls: 'bias-out' }), say = A.live();
    const hist = A.slider({ label: 'How much the old panel marked the west bank down', min: 0, max: 1.4, step: 0.2, value: 1, show: v => (v === 0 ? 'not at all' : v < 0.7 ? 'a little' : v < 1.1 ? 'plainly' : 'heavily'), note: 'Panel prejudice', input: v => { prejudice = v; stale = true; paint(); } });
    const sw = COLS.map(c => A.toggle({ label: c[1], value: true, note: 'Column "' + c[1] + '"', input: v => { use[c[0]] = v; stale = true; paint(); } }));
    sw[0].input.disabled = true;
    const go = A.button('Train the model', () => {
      go.disabled = true; go.textContent = 'Training';
      setTimeout(() => {
        const f = COLS.map(c => c[0]).filter(c => use[c]), r = M.biasRun(11, prejudice, 0.9, f);
        r.used = f; r.prejudice = prejudice; runs.push(r); if (runs.length > 5) runs.shift();
        stale = false; go.disabled = false; go.textContent = 'Train the model';
        Notes.add('train', 'Trained on: ' + f.join(', '));
        paint();
      }, 30);
    });
    const pair = (name, e, w) => el('div', { cls: 'pair' }, el('h4', { text: name }), bar('East bank', e, A.pct(e), 'e'), bar('West bank', w, A.pct(w), 'w'));
    const col = k => COLS.find(c => c[0] === k);
    function paint() {
      const r = runs[runs.length - 1];
      out.replaceChildren();
      if (!r) { say.textContent = 'Not trained yet. Leave every column in for the first run.'; return; }
      out.classList.toggle('stale', stale);
      const wmax = Math.max(...r.model.w.map(Math.abs), 0.01);
      out.append(
        el('div', { cls: 'pairs' }, pair('Share given a place by the panel', r.panel.east, r.panel.west), pair('Share given a place by your model', r.machine.east, r.machine.west), pair('Chance for a child who deserves one', r.ableEast, r.ableWest)),
        el('div', { cls: 'weights' }, el('h4', { text: 'What the model learned to care about' }), r.used.map((c, i) => {
          const v = r.model.w[i];
          return el('div', { cls: 'bar' }, el('span', { cls: 'bar-name', text: c === 'audition' ? 'Good audition' : c === 'west' ? 'West bank' : c === 'postcode' ? 'West postcode' : 'West bus line' }), el('span', { cls: 'bar-track mid' }, el('i', { cls: v < 0 ? 'neg' : 'pos', style: { width: Math.abs(v) / wmax * 50 + '%' } })), el('b', { text: Math.abs(v) < 0.2 ? 'about zero' : v < 0 ? 'counts against' : 'counts for' }));
        })),
        el('div', { cls: 'table-wrap' }, el('table', {}, el('thead', {}, el('tr', {}, ['Columns used', 'East', 'West', 'Matches the panel'].map(t => el('th', { scope: 'col', text: t })))),
          el('tbody', {}, runs.map(q => el('tr', {}, el('th', { scope: 'row', text: q.used.map(c => col(c)[2]).join(', ') }), el('td', { text: A.pct(q.machine.east) }), el('td', { text: A.pct(q.machine.west) }), el('td', { text: (q.agree * 100).toFixed(1) + '%' })))))));
      const gap = r.machine.east - r.machine.west;
      say.textContent = stale ? 'You have changed something. Train again to see the effect.'
        : r.prejudice === 0 ? 'With a fair panel there is nothing unfair to learn, and both banks do about equally well.'
          : r.used.length === 1 ? 'Only the audition mark is left, and the banks come out level. The model also matches the panel less often, because the panel was not level.'
            : r.used.includes('west') ? 'The model has learned to mark the west bank down. Nobody wrote that rule. ' + (gap > r.panel.east - r.panel.west + 0.01 ? 'It is even harsher than the panel: a gap of ' + Math.round(gap * 100) + ' points between the banks, against the panel\'s ' + Math.round((r.panel.east - r.panel.west) * 100) + '. ' : '') + 'Now take "Which bank" away and train again.'
              : 'The bank is no longer in the data, and the west still loses. ' + (r.used.includes('postcode') ? 'Look at the weight on postcode.' : 'The bus line is doing the work now.');
    }
    sheet.append(hist.node, el('fieldset', { cls: 'cols' }, el('legend', { text: 'Columns the model may see' }), sw.map(s => s.node)),
      foot(go, A.button('Reset', () => { prejudice = 1; hist.set(1); use = allOn(); sw.forEach(s => s.set(true)); runs = []; stale = true; paint(); }, 'btn quiet')), say, out);
    paint();
  };

  /* ================= Room 2: three kinds of fair ================= */
  X.fair = function (sheet) {
    let a = 20, b = 40, p = 70;
    const out = el('div', { cls: 'pair' }), say = A.live();
    const paint = () => {
      const fa = M.falseAlarm(a / 100, p / 100, 0.3), fb = M.falseAlarm(b / 100, p / 100, 0.3);
      out.replaceChildren(el('h4', { text: 'Innocent people wrongly flagged' }), bar('Group A', fa * 2, (fa * 100).toFixed(1) + '%', 'e'), bar('Group B', fb * 2, (fb * 100).toFixed(1) + '%', 'w'));
      const ratio = Math.max(fa, fb) / Math.max(1e-6, Math.min(fa, fb));
      say.textContent = a === b ? 'Equal starting rates: all three kinds of fairness can hold at once.' : 'A flag is right ' + p + '% of the time in both groups, and 70% of real cases are caught in both. Yet innocent people in group ' + (fb > fa ? 'B' : 'A') + ' are flagged ' + ratio.toFixed(1) + ' times as often.';
    };
    const S = (label, min, max, get, set) => A.slider({ label: label, min: min, max: max, step: 5, value: get, show: v => v + '%', input: v => { set(v); paint(); } });
    const sa = S('How common the outcome is in group A', 5, 50, a, v => { a = v; }), sb = S('How common it is in group B', 5, 50, b, v => { b = v; }), sp = S('How often a flag is right, same for both', 50, 95, p, v => { p = v; });
    sheet.append(sa.node, sb.node, sp.node, out, say, el('p', { cls: 'small', text: 'Throughout, the model catches 70% of the real cases in each group.' }), foot(A.button('Reset', () => { a = 20; b = 40; p = 70; sa.set(a); sb.set(b); sp.set(p); paint(); }, 'btn quiet')));
    paint();
  };
})();
