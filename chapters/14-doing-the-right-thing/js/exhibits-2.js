/* Exhibits for the appeal desk and the loop. */
(function () {
  'use strict';
  const A = window.App, M = window.Models, el = A.el, svg = A.svg, X = A.exhibits, Notes = A.Notes, fit = A.fit, txt = A.txt, foot = A.foot, bar = A.bar;

  /* ================= Room 3: the appeal desk ================= */
  X.appeal = function (sheet) {
    const PARTS = [
      ['inputs', 2, 'Keep the exact inputs of every decision', 'An append-only record of what the model saw that day.'],
      ['version', 1, 'Store the model version with it', 'One more column.'],
      ['reason', 2, 'Tell people the main reasons', 'Sent with the refusal, in ordinary words.'],
      ['human', 2, 'A reviewer who can overturn it', 'Trained, paid, and allowed to disagree with the score.'],
      ['push', 2, 'Send corrections to everyone who got the data', 'A change feed to partners and other services.'],
      ['groups', 1, 'Watch refusal rates by group', 'A monthly query, and a person who reads it.']
    ];
    const CASES = [
      { who: 'Mr Osei', why: 'Refused because of a debt that belongs to another man with the same name.', steps: [
        ['reason', 'He learns that a debt was the reason.', 'He is told "you did not meet our criteria". He has no idea what to dispute.'],
        ['inputs', 'The desk opens the record used that day and sees the wrong date of birth.', 'The desk can see his file today, but not what the model saw in March.'],
        ['human', 'A reviewer cancels the refusal.', 'Support agrees with him and has no button to press.'],
        ['push', 'Three partners receive the correction. It stays fixed.', 'Fixed here. A partner still holds the old row, and he is refused again next month.']] },
      { who: 'Dana', why: 'All her facts are right. She scored badly because people on her kind of contract miss rent more often.', steps: [
        ['reason', 'She learns that contract type weighed most.', 'She checks her data, finds it correct, and gives up.'],
        ['human', 'A reviewer looks at nine years of paid rent and overturns it.', 'She is told that the score is final.']] },
      { who: 'Nobody in particular', why: 'People from one estate are refused twice as often. No single applicant can know that.', steps: [
        ['groups', 'The monthly query shows it in week five.', 'No complaint ever arrives. From the inside, each refusal looks like bad luck.'],
        ['inputs', 'The team can study the actual decisions.', 'The team knows something is off, and has no records to study.'],
        ['version', 'They trace it to the February model and roll back.', 'They cannot tell which model did it, so they cannot tell whether it is fixed.']] }
    ];
    const LIMIT = 6;
    let have = new Set(), free = false;
    const left = el('p', { cls: 'budget', role: 'status' }), list = el('div', { cls: 'parts' }), res = el('div', { cls: 'cases', 'aria-live': 'polite' });
    const spent = () => PARTS.filter(p => have.has(p[0])).reduce((a, p) => a + p[1], 0);
    function paint() {
      left.textContent = free ? 'No limit. ' + spent() + ' of 10 points in use.' : (LIMIT - spent()) + ' of ' + LIMIT + ' points left this quarter.';
      list.replaceChildren(...PARTS.map(p => {
        const on = have.has(p[0]), dear = !on && !free && spent() + p[1] > LIMIT;
        return el('button', { type: 'button', 'aria-pressed': String(on), 'aria-disabled': dear ? 'true' : null, 'data-p': p[0], onclick() {
          if (dear) { left.textContent = 'That costs ' + p[1] + '. Take something else off first.'; return; }
          if (on) have.delete(p[0]); else have.add(p[0]);
          res.replaceChildren(); paint(); list.querySelector('[data-p="' + p[0] + '"]').focus();
        } }, el('span', { cls: 'cost' }, String(p[1])), el('b', { text: p[2] }), el('small', { text: p[3] }));
      }));
    }
    const go = A.button('Open the desk', () => {
      Notes.add('appeal', 'Appeal desk built with: ' + ([...have].join(', ') || 'nothing'));
      let solved = 0;
      res.replaceChildren(...CASES.map(c => {
        const items = []; let stuck = false;
        for (const s of c.steps) {
          if (stuck) break;
          const ok = have.has(s[0]);
          items.push(el('li', { cls: ok ? 'ok' : 'no' }, el('span', { cls: 'tag', text: ok ? 'Done' : 'Stuck' }), el('span', { text: ok ? s[1] : s[2] })));
          stuck = !ok;
        }
        if (!stuck) solved++;
        return el('div', { cls: 'case' }, el('h4', { text: c.who }), el('p', { text: c.why }), el('ol', {}, items));
      }));
      res.append(el('p', { cls: 'reading', text: solved === 3 ? 'All three reach the end, and it took every feature on the list. That is the real price of deciding things about people automatically.' : solved + ' of 3 put right. ' + (free ? 'Something is still switched off.' : 'Six points can never cover all three, so a tight quarter quietly decides whose mistakes will stand. Try lifting the limit.') }));
    });
    const sw = A.toggle({ label: 'Lift the limit', note: 'Appeal desk limit lifted', input: v => { free = v; if (!v) while (spent() > LIMIT) have.delete([...have].pop()); res.replaceChildren(); paint(); } });
    sheet.append(left, list, sw.node, foot(go, A.button('Reset', () => { have = new Set(); free = false; sw.set(false); res.replaceChildren(); paint(); }, 'btn quiet')), res);
    paint();
  };

  /* ================= Room 3: sort the evidence ================= */
  X.sort = function (sheet) {
    const ITEMS = [
      ['Paid rent on time for six years', 'you', 'Her own record. She could check it, and dispute it.'],
      ['Lives in a street with many late payers', 'like', 'That is about her neighbours.'],
      ['Fills in forms in capitals, like some past defaulters', 'like', 'A habit shared with strangers. It explains nothing about why anyone paid late.'],
      ['Missed one phone bill in 2021', 'you', 'Her own act. Old and small, but hers.'],
      ['Has a phone model popular with students', 'like', 'About who else buys that phone.'],
      ['Has two friends with poor scores', 'like', 'About her friends, who are not applying.'],
      ['Changes jobs as often as people who later defaulted', 'like', 'A close one. The job changes are hers, but what they are taken to mean comes from other people.']
    ];
    let left, picked = null, right;
    const say = A.live(), tray = el('div', { cls: 'tray', role: 'group', 'aria-label': 'Facts to sort' });
    const side = (k, name, sub) => el('div', { cls: 'bin', 'data-bin': k }, el('button', { type: 'button', onclick() { if (picked != null) place(picked, k); else say.textContent = 'Choose a fact first, then a side.'; } }, el('b', { text: name }), el('span', { text: sub })), el('ul', {}));
    const you = side('you', 'About her', 'something she did'), like = side('like', 'About people like her', 'something others did');
    const inside = (z, e) => { const r = z.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
    function reset() { left = ITEMS.map((x, i) => i); picked = null; right = 0; [you, like].forEach(b => b.querySelector('ul').replaceChildren()); say.textContent = 'Seven inputs from a tenant-scoring model. Drag each one to a side.'; draw(); }
    function place(i, k) {
      const it = ITEMS[i], ok = it[1] === k;
      if (ok) right++;
      left = left.filter(x => x !== i); picked = null;
      (it[1] === 'you' ? you : like).querySelector('ul').append(el('li', { text: it[0] }));
      say.textContent = (ok ? 'Yes. ' : 'It belongs on the other side. ') + it[2] + (left.length ? '' : ' All sorted, ' + right + ' of 7 at the first go. Two inputs are about her. Five are about other people.');
      if (!left.length) Notes.add('sort', 'Sorted ' + right + ' of 7 facts at the first go');
      draw();
      const n = tray.querySelector('button'); if (n) n.focus({ preventScroll: true });
    }
    function draw() {
      tray.replaceChildren(...left.map(i => {
        const b = el('button', { type: 'button', cls: 'chip', 'aria-pressed': String(picked === i) }, ITEMS[i][0]);
        let sx, sy, moved = false, id = null;
        b.addEventListener('pointerdown', e => { id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; b.setPointerCapture(id); });
        b.addEventListener('pointermove', e => {
          if (id === null) return;
          const dx = e.clientX - sx, dy = e.clientY - sy;
          if (!moved && Math.hypot(dx, dy) < 6) return;
          moved = true; b.classList.add('lifted'); b.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(-1.5deg)';
          [you, like].forEach(z => z.classList.toggle('over', inside(z, e)));
        });
        const drop = e => {
          if (id === null) return; id = null;
          b.classList.remove('lifted'); b.style.transform = '';
          const z = [you, like].find(q => inside(q, e));
          [you, like].forEach(q => q.classList.remove('over'));
          if (moved && z && e.type === 'pointerup') place(i, z.dataset.bin);
        };
        b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
        b.addEventListener('click', () => {
          if (moved) { moved = false; return; }
          picked = picked === i ? null : i;
          [...tray.children].forEach((c, j) => c.setAttribute('aria-pressed', String(left[j] === picked)));
          say.textContent = picked === null ? 'Put back.' : 'Now choose a side.';
        });
        return b;
      }));
    }
    sheet.append(tray, el('div', { cls: 'bins' }, you, like), say, foot(A.button('Start again', reset, 'btn quiet')));
    reset();
  };

  /* ================= Room 4: the feed ================= */
  X.feed = function (sheet) {
    const T = [
      ['sleep', 'Sleep', ['Why you wake at four', 'The nap that ruins your night', 'What a bad week does to you', 'Blackout curtains, tested', 'Is melatonin worth it?', 'Dreaming about work again']],
      ['money', 'Money', ['The bill people forget in March', 'Ten minutes to a budget', 'Should you fix your mortgage?', 'What lunch costs now', 'Saving when it feels pointless', 'How to read a payslip']],
      ['moving', 'Moving house', ['Boxes: how many is too many?', 'Questions to ask at a viewing', 'Living alone for the first time', 'Which room to paint first', 'How to leave a flat clean', 'The street you nearly chose']],
      ['running', 'Running', ['Five kilometres from nothing', 'Shoes need not be dear', 'Rain is not an excuse, sadly', 'Knees: a short defence', 'Running with a pram', 'The case for walking bits of it']],
      ['space', 'Space', ['A moon with an ocean inside', 'How to find Saturn tonight', 'What a rover does on Sundays', 'The quietest place in orbit', 'Counting comets by hand', 'Your first telescope']],
      ['cooking', 'Cooking', ['Onions, slowly', 'One pan, four dinners', 'The bread that forgives you', 'Beans deserve better', 'Half a cabbage, what now?', 'Soup for a crowd']]
    ];
    let w, round, explore = 0, r, seed = 4, hand;
    const cards = el('div', { cls: 'feed' }), bars = el('div', { cls: 'bars' }), say = A.live(), head = el('p', { cls: 'cap' });
    function deal(first) {
      const ids = first ? [0, 1, 2, 3, 4, 5] : M.feedDeal(r, w, explore, 6), used = {};
      hand = ids.map(i => { const n = used[i] = (used[i] == null ? round : used[i] + 1); return [i, T[i][2][n % 6]]; });
    }
    function reset() { w = M.feedStart(T); round = 0; r = M.rng(++seed); deal(true); paint(); }
    function pick(i) {
      if (round >= 6) return;
      w = M.feedClick(w, i, 2.4); round++;
      Notes.add('pick', T[i][1], { topic: T[i][0] });
      deal(false); paint();
      const b = cards.querySelector('button:not(:disabled)'); if (b) b.focus({ preventScroll: true });
    }
    function paint() {
      const done = round >= 6, sh = M.feedShares(w, explore), n = new Set(hand.map(h => h[0])).size;
      head.textContent = done ? 'What the feed offers you now' : 'Round ' + (round + 1) + ' of 6. Which would you open?';
      cards.replaceChildren(...hand.map(h => el('button', { type: 'button', disabled: done, onclick: () => pick(h[0]) }, el('span', { text: T[h[0]][1] }), el('b', { text: h[1] }))));
      bars.replaceChildren(el('h4', { text: 'What it believes you want' }), ...T.map((t, i) => bar(t[1], sh[i], A.pct(sh[i]), 'e')));
      say.textContent = !round ? 'All six subjects start level.' : !done ? 'This page shows ' + n + ' of the 6 subjects.'
        : 'Six clicks. One subject now holds ' + A.pct(Math.max(...sh)) + ' of your feed, and this page shows ' + n + ' of the 6 subjects. ' + (explore ? 'The surprise slots keep the others alive.' : 'It cannot learn that you would have enjoyed the rest, because it has nearly stopped offering them.');
    }
    const ctl = A.slider({ label: 'Slots kept for surprises', min: 0, max: 60, step: 10, value: 0, show: v => v + '%', note: 'Feed surprises', input: v => { explore = v / 100; paint(); } });
    sheet.append(head, cards, say, bars, ctl.node, foot(A.button('Start again', reset, 'btn quiet')));
    reset();
  };

  /* ================= Room 4: riders ================= */
  X.riders = function (sheet) {
    const W = 40;
    let c = 0.2, mem = 8, strike = false, d = M.riders(c, mem, W, strike);
    const box = el('div', { cls: 'plot-box' }), say = A.live();
    const pic = fit(box, w => (w < 480 ? 240 : 370), (s, w, h) => {
      const L = 34, R = w - 8, T = 24, B = h - 30, x = i => L + i / (W - 1) * (R - L), y = v => T + (100 - v) / 50 * (B - T);
      [100, 80, 60].forEach(v => s.append(svg('line', { x1: L, x2: R, y1: y(v), y2: y(v), cls: 'grid' }), txt(L - 6, y(v) + 4, String(v), { cls: 'small-t', 'text-anchor': 'end' })));
      const path = rows => rows.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.rating).toFixed(1)).join('');
      s.append(svg('line', { x1: x(3), x2: x(3), y1: T, y2: B, cls: 'event' }), txt(x(3) + 6, B - 6, strike ? 'puncture, struck out' : 'puncture', { cls: 'small-t' }));
      s.append(svg('path', { d: path(d.lucky), cls: 'ln lucky' }), svg('path', { d: path(d.unlucky), cls: 'ln unlucky' }), txt(R, y(90) - 9, 'Ama', { cls: 'tag-t', 'text-anchor': 'end' }));
      const end = d.unlucky[W - 1].rating;
      if (end < 84) s.append(txt(R, y(end) + 20, 'Bryn', { cls: 'tag-t un', 'text-anchor': 'end' })); else s.append(txt(x(8), y(d.unlucky[8].rating) + 20, 'Bryn', { cls: 'tag-t un' }));
      s.append(txt(L, h - 8, 'week 1', { cls: 'small-t' }), txt(R, h - 8, 'week 40', { cls: 'small-t', 'text-anchor': 'end' }), txt(0, 12, 'Rating', { cls: 'small-t' }));
    });
    function paint() {
      d = M.riders(c, mem, W, strike); pic.redraw();
      const a = d.lucky[W - 1], b = d.unlucky[W - 1], lost = A.money(Math.round(d.lucky.reduce((x, p, i) => x + p.pay - d.unlucky[i].pay, 0) / 100) * 100);
      say.textContent = strike ? 'The accident was documented and struck out, so it never touched her average. A way to correct the record beats a cleverer formula.'
        : c === 0 ? 'Rating is only a number here. It dips and recovers, and Bryn\'s pay never changes.'
          : b.rating > 87 ? 'Bryn is back level by week 40. The puncture cost her about ' + lost + ' in pay on the way.'
            : b.rating > 70 ? 'Bryn is at ' + b.rating.toFixed(0) + ' against Ama\'s ' + a.rating.toFixed(0) + ' in week 40, and about ' + lost + ' down in pay.'
              : 'Bryn never recovers. Same skill, one puncture: ' + b.rating.toFixed(0) + ' against ' + a.rating.toFixed(0) + ', and about ' + lost + ' less pay. Past about 50% the bad shifts cost her rating faster than good work can restore it.';
    }
    const s1 = A.slider({ label: 'Rating decides shifts', min: 0, max: 100, step: 5, value: 20, show: v => (v === 0 ? 'not at all' : v + '%'), note: 'Rating decides shifts', input: v => { c = v / 100; paint(); } });
    const s2 = A.slider({ label: 'How long the rating remembers', min: 4, max: 26, step: 2, value: 8, show: v => v + ' weeks', note: 'Rating memory', input: v => { mem = v; paint(); } });
    const sw = A.toggle({ label: 'Let a rider strike out a documented accident', note: 'Accident struck out', input: v => { strike = v; paint(); } });
    sheet.append(box, s1.node, s2.node, sw.node, say, foot(A.button('Reset', () => { c = 0.2; mem = 8; strike = false; s1.set(20); s2.set(8); sw.set(false); paint(); }, 'btn quiet')));
    paint();
  };

  /* ================= Room 4: pricing bots ================= */
  X.bots = function (sheet) {
    const ROUNDS = 240000, MARKETS = 8;
    let runs = { far: null, near: null }, busy = 0, probes = [], shown = -1;
    const box = el('div', { cls: 'plot-box' }), say = A.live(), probe = el('div', { cls: 'table-wrap' });
    const pic = fit(box, w => (w < 480 ? 270 : 390), (s, w, h) => {
      const L = 40, R = w - 8, T = 16, B = h - 30, y = v => T + (2 - v) / 0.68 * (B - T), x = i => L + i / 59 * (R - L);
      s.append(svg('rect', { x: L, width: R - L, y: y(1.5), height: y(1.4) - y(1.5), cls: 'band' }), txt(L + 8, y(1.4) + 16, 'shaded: where competition would settle', { cls: 'small-t' }));
      s.append(svg('line', { x1: L, x2: R, y1: y(1.9), y2: y(1.9), cls: 'event' }), txt(L + 8, y(1.9) - 6, 'what one owner of both would charge', { cls: 'small-t' }));
      [1.4, 1.6, 1.8, 2].forEach(v => s.append(txt(L - 6, y(v) + 4, v.toFixed(2), { cls: 'small-t', 'text-anchor': 'end' })));
      const draw = (t, c, name, dy) => { if (t) s.append(svg('path', { d: t.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(''), cls: 'ln ' + c }), txt(R - 2, y(t[59]) + dy, name, { cls: 'tag-t' + (c === 'unlucky' ? ' un' : ''), 'text-anchor': 'end' })); };
      draw(runs.near, 'lucky', 'only this round', -9); draw(runs.far, 'unlucky', 'plans ahead', 22);
      s.append(txt(L, h - 8, 'first round', { cls: 'small-t' }), txt(R, h - 8, 'round 240,000', { cls: 'small-t', 'text-anchor': 'end' }));
    });
    function run(far) {
      const me = ++busy, sum = new Array(60).fill(0); let i = 0, ends = 0;
      Notes.add('bots', 'Ran the pricing bots, ' + (far ? 'planning ahead' : 'one round at a time'));
      b1.disabled = b2.disabled = b3.disabled = true; probe.replaceChildren(); shown = -1;
      if (far) probes = [];
      (function one() {
        if (me !== busy) return;
        const o = M.bots(++i, ROUNDS, far);
        o.trace.forEach((v, j) => { sum[j] += v; }); ends += o.end;
        if (far) probes.push(o);
        runs[far ? 'far' : 'near'] = sum.map(v => v / i); pic.redraw();
        if (i < MARKETS) { say.textContent = 'Market ' + i + ' of ' + MARKETS + ' has settled.'; return setTimeout(one, 40); }
        b1.disabled = b2.disabled = false; b3.disabled = !probes.length;
        const m = (ends / MARKETS).toFixed(2);
        say.textContent = far ? 'Average final price ' + m + ', well above the 1.40 to 1.50 of ordinary competition. Why does neither bot undercut the other? Press "Make one undercut" to find out.'
          : 'Average final price ' + m + ', close to ordinary competition. A bot that counts only this round keeps finding a cut worth making, until there is hardly any margin left to cut.' + (runs.far ? '' : ' Now let them plan ahead.');
      })();
    }
    /* one market at a time: what the rival does when bot A is forced to cut */
    function undercut() {
      const real = probes.filter(p => p.path[1][0] < p.path[0][0]), answered = real.filter(p => p.path[2][1] < p.path[0][1]), list = answered.length ? answered : probes;
      shown = (shown + 1) % list.length;
      const p = list[shown], lost = real.filter(q => !q.cutPaid).length;
      Notes.add('bots', 'Made a pricing bot undercut');
      probe.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ['Round', 'Bot A', 'Bot B'].map(t => el('th', { scope: 'col', text: t })))),
        el('tbody', {}, p.path.map((r, j) => el('tr', {}, el('th', { scope: 'row', text: j === 0 ? 'Before' : j === 1 ? 'We force a cut' : j - 1 + ' later' }), el('td', { text: r[0].toFixed(2) }), el('td', { text: r[1].toFixed(2) }))))));
      say.textContent = 'Bot A cuts to ' + p.path[1][0].toFixed(2) + ' for one round. Bot B answers with ' + p.path[2][1].toFixed(2) + '. In ' + real.length + ' of the 8 markets a cut would pay bot A today. The rival answered it at once in ' + answered.length + ' of them, and in ' + lost + ' bot A ended up worse off over the next dozen rounds. That is what each of them learned.';
    }
    const b1 = A.button('Run, planning ahead', () => run(true)), b2 = A.button('Run, only this round', () => run(false)), b3 = A.button('Make one undercut', undercut);
    b3.disabled = true;
    const idle = () => { say.textContent = 'Each bot tries prices from 1.40 to 2.00, sees what the other charged last time, and experiments less as it learns. The line will be the average of 8 separate markets.'; };
    sheet.append(box, say, probe, foot(b1, b2, b3, A.button('Reset', () => { busy++; runs = { far: null, near: null }; probes = []; shown = -1; probe.replaceChildren(); b1.disabled = b2.disabled = false; b3.disabled = true; pic.redraw(); idle(); }, 'btn quiet')));
    idle();
  };

  /* ================= Room 4: draw the loop ================= */
  X.causal = function (sheet) {
    /* label, centre on wide sheets, centre on narrow ones (percent) */
    const N = {
      bot: ['Customers sent to the bot first', [50, 12], [50, 9]], calls: ['Calls that reach a person', [83, 40], [75, 32]],
      staff: ['Support staff employed', [70, 85], [75, 67]], wait: ['Waiting time', [27, 85], [25, 91]], leave: ['Customers who give up', [16, 42], [24, 48]]
    };
    /* +1: both move the same way. -1: opposite ways. */
    const E = {
      'bot>calls': [-1, 'More customers with the bot, fewer calls to people.'], 'calls>staff': [1, 'Fewer calls, so the budget for staff is cut.'],
      'staff>wait': [-1, 'Fewer staff, longer waits.'], 'wait>bot': [1, 'Long waits, so more customers are pushed to the bot.'],
      'calls>wait': [1, 'Fewer calls, shorter waits. This one works in the firm\'s favour.'], 'wait>leave': [1, 'Longer waits, more people give up.'],
      'leave>calls': [-1, 'People who gave up stop calling. The chart says "problem solved".'], 'bot>leave': [1, 'A bot that cannot help makes some people give up.']
    };
    const NO = { 'staff>calls': 'Customers do not know how many staff there are. They notice the wait.', 'bot>wait': 'Only by way of the calls that still reach people.', 'bot>staff': 'Through something else first. What does a manager look at before cutting staff?', 'calls>bot': 'The other direction is the direct one.', 'leave>staff': 'A manager sees fewer calls, not the people who left. That is the danger.', 'wait>staff': 'It should, but nobody\'s budget in this firm is tied to waiting time.', 'leave>bot': 'Those who gave up do not use the bot either.' };
    const ORDER = ['bot>calls', 'calls>staff', 'staff>wait', 'wait>bot', 'wait>leave', 'leave>calls', 'calls>wait', 'bot>leave'];
    let edges = [], from = null, feeds = new Set();
    const area = el('div', { cls: 'causal' }), wires = svg('svg', { cls: 'wires', 'aria-hidden': 'true' }), say = A.live(), found = el('ul', { cls: 'found' }), nodes = {};
    area.append(wires);
    const press = () => Object.keys(nodes).forEach(n => nodes[n].setAttribute('aria-pressed', String(n === from)));
    const hit = e => Object.keys(nodes).find(n => { const r = nodes[n].getBoundingClientRect(); return e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; });
    const centre = k => { const n = nodes[k]; return { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth / 2, h: n.offsetHeight / 2 }; };
    /* where a line from p towards the middle of box c meets its edge */
    const rim = (c, p) => { const dx = p.x - c.x, dy = p.y - c.y, k = Math.min((c.w + 5) / Math.max(1e-6, Math.abs(dx)), (c.h + 5) / Math.max(1e-6, Math.abs(dy))); return { x: c.x + dx * k, y: c.y + dy * k }; };
    function arrow(a, b, cls, label) {
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, bend = Math.min(26, len * 0.16), mx = (a.x + b.x) / 2 - (b.y - a.y) / len * bend, my = (a.y + b.y) / 2 + (b.x - a.x) / len * bend, an = Math.atan2(b.y - my, b.x - mx);
      const p = (t, r) => (b.x - r * Math.cos(an + t)).toFixed(1) + ' ' + (b.y - r * Math.sin(an + t)).toFixed(1);
      const g = svg('g', { cls: 'wire ' + cls }, svg('path', { d: 'M' + a.x + ' ' + a.y + 'Q' + mx + ' ' + my + ' ' + b.x + ' ' + b.y }), svg('path', { cls: 'tip', d: 'M' + b.x + ' ' + b.y + 'L' + p(-0.45, 13) + 'L' + p(0.45, 13) + 'Z' }));
      if (label) { const lx = (a.x + 2 * mx + b.x) / 4, ly = (a.y + 2 * my + b.y) / 4; g.append(svg('circle', { cx: lx, cy: ly, r: 11 }), txt(lx, ly + 5, label, { 'text-anchor': 'middle' })); }
      return g;
    }
    function draw() { wires.replaceChildren(...edges.map(e => { const [f, t] = e.split('>'), a = centre(f), b = centre(t); return arrow(rim(a, b), rim(b, a), feeds.has(e) ? 'in-loop' : '', E[e][0] > 0 ? '+' : '-'); })); }
    const sign = l => l.reduce((a, e) => a * E[e][0], 1);
    function loops() {
      const out = [], keys = Object.keys(N);
      const walk = (start, at, path) => edges.forEach(e => { const [f, t] = e.split('>'); if (f !== at) return; if (t === start) out.push(path.concat(e)); else if (!path.some(p => p.split('>')[0] === t) && keys.indexOf(t) > keys.indexOf(start)) walk(start, t, path.concat(e)); });
      keys.forEach(s => walk(s, s, []));
      return out;
    }
    function link(f, t) {
      const key = f + '>' + t;
      if (!E[key]) { say.textContent = NO[key] || 'Not directly. Look for the step in between.'; draw(); return; }
      if (edges.includes(key)) { say.textContent = 'You have that one already.'; draw(); return; }
      const before = loops().length;
      edges.push(key);
      const ls = loops(), own = ls.filter(l => sign(l) > 0);
      feeds = new Set(own.flat());
      found.replaceChildren(...ls.map(l => el('li', { cls: sign(l) > 0 ? 're' : 'ba' }, el('b', { text: sign(l) > 0 ? 'A loop that feeds itself. ' : 'A loop that steadies itself. ' }), N[l[0].split('>')[0]][0] + l.slice(1).map(e => ', then ' + N[e.split('>')[0]][0].toLowerCase()).join('') + ', and round again.')));
      say.textContent = E[key][1] + (ls.length > before ? ' That closes a circle.' + (own.length ? ' The bot helps to create the waiting that sends people to the bot.' : '') : '');
      Notes.add('draw', 'Drew an arrow: ' + N[f][0].toLowerCase() + ' to ' + N[t][0].toLowerCase());
      draw();
    }
    Object.keys(N).forEach(k => {
      const b = nodes[k] = el('button', { type: 'button', cls: 'node', 'data-n': k, 'aria-pressed': 'false' }, N[k][0]);
      let id = null, moved = false, sx, sy;
      b.addEventListener('pointerdown', e => { id = e.pointerId; moved = false; sx = e.clientX; sy = e.clientY; b.setPointerCapture(id); });
      b.addEventListener('pointermove', e => {
        if (id === null || (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 8)) return;
        moved = true; const a = area.getBoundingClientRect(), p = { x: e.clientX - a.left, y: e.clientY - a.top }, t = hit(e);
        draw(); if (t !== k) wires.append(arrow(rim(centre(k), p), p, 'temp'));
        Object.keys(nodes).forEach(n => nodes[n].classList.toggle('over', n === t && n !== k));
      });
      const end = e => { if (id === null) return; id = null; Object.values(nodes).forEach(n => n.classList.remove('over')); if (!moved) return; const t = hit(e); draw(); if (e.type === 'pointerup' && t && t !== k) link(k, t); };
      b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
      b.addEventListener('click', () => {
        if (moved) { moved = false; return; }
        if (from === null) { from = k; say.textContent = '"' + N[k][0] + '" pushes on which other box?'; } else if (from === k) { from = null; say.textContent = 'Let go.'; } else { const f = from; from = null; link(f, k); }
        press();
      });
      area.append(b);
    });
    const place = () => { const w = area.clientWidth; if (!w) return; Object.keys(N).forEach(k => { const p = N[k][w < 620 ? 2 : 1]; nodes[k].style.left = p[0] + '%'; nodes[k].style.top = p[1] + '%'; }); draw(); };
    new ResizeObserver(place).observe(area);
    const start = () => { edges = []; feeds = new Set(); from = null; press(); found.replaceChildren(); draw(); say.textContent = 'A firm adds a support bot and measures "calls handled by staff". What does each box push on?'; };
    sheet.append(area, el('p', { cls: 'cap', text: 'A plus means both move the same way. A minus means one goes up as the other goes down.' }), say, found, foot(
      A.button('Show me an arrow', () => { const next = ORDER.find(e => !edges.includes(e)); if (next) link(...next.split('>')); else say.textContent = 'That is all of them.'; }),
      A.button('Clear', start, 'btn quiet')));
    start();
  };
})();
