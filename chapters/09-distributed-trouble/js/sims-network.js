/* Rooms about messages: front hall, corridor, storm, waiting room, stair, telephone. */
(function () {
  'use strict';
  const { h, s, UI, fit, loop, calm, n1, sims } = window.Core;
  const M = window.Models;
  const Art = window.Art;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b || a + 's');
  window.Core.plural = plural;

  /* ---------- front hall ---------- */
  sims.dinner = (stage) => {
    const st = { rooms: 5, p: 8, cut: false, seed: 11, rung: false };
    const pane = (kind) => {
      const g = s('svg', { viewBox: '0 0 24 32', cls: 'pane ' + kind, 'aria-hidden': 'true' });
      const shape = 'M2 31V12a10 10 0 0 1 20 0V31Z';
      g.append(s('path', { d: shape, cls: 'glass' }));
      if (kind === 'half') g.append(s('path', { d: 'M2 31V18H22V31Z', cls: 'lit' }));
      if (kind === 'silent') g.append(s('path', { d: 'M8.5 12.5q0 -4 3.6 -4t3.5 3.4q0 2.4 -3.5 4.2v2.4M12 22.4v.6', cls: 'qm' }));
      if (kind === 'ok') g.append(s('path', { d: 'M7 18l4 4.5L17.5 13', cls: 'tick' }));
      if (kind === 'none') g.append(s('path', { d: 'M7.5 14l9 9M16.5 14l-9 9', cls: 'cross' }));
      return g;
    };
    const f = UI.frame(stage, {
      title: 'Dinner, twenty times over',
      task: 'Ring the bell to run the same job on twenty nights. Then change the number of rooms.',
      notice: 'The top row is always all of one kind. The bottom row is a mixture, and it changes each time you ring, with the same code and the same order.',
      reset: () => { Object.assign(st, { rooms: 5, p: 8, cut: false, seed: 11, rung: false }); a.set(5); b.set(8); c.set(false); draw(); }
    });
    const a = UI.slider({ label: 'Rooms the job must visit', min: 1, max: 8, value: 5, on: (v) => { st.rooms = v; draw(); } });
    const b = UI.slider({ label: 'Chance of trouble at each visit', min: 0, max: 25, value: 8, fmt: (v) => v + '%', on: (v) => { st.p = v; draw(); } });
    const c = UI.check('Cut the single machine’s power', false, (v) => { st.cut = v; st.rung = true; draw(); });
    const one = h('div', { cls: 'nights' });
    const many = h('div', { cls: 'nights' });
    const key = h('ul', { cls: 'key' }, [['ok', 'Done, and you know it'], ['silent', 'Done, but nobody told you'], ['half', 'Half done'], ['none', 'Not done']].map(([k, t]) => h('li', {}, pane(k), t)));
    f.body.append(h('div', { cls: 'two' }, a, b), h('div', { cls: 'row' }, UI.btn('Ring for dinner', () => { st.seed = 1 + Math.floor(Math.random() * 1e6); st.rung = true; draw(); }, 'warm'), c), h('p', { cls: 'lab' }, 'One machine'), one, h('p', { cls: 'lab' }, 'Several rooms and the corridors between them'), many, key);
    function draw() {
      const runs = M.dinner({ runs: 20, rooms: st.rooms, p: st.p / 100, seed: st.seed });
      const k = { ok: 0, none: 0, half: 0, silent: 0 };
      runs.forEach((r) => { k[r.kind]++; });
      one.replaceChildren(...runs.map(() => pane(st.cut ? 'none' : 'ok')));
      many.replaceChildren(...runs.map((r) => pane(r.kind)));
      if (!st.rung) { f.say('Here is one set of twenty nights. Ring for another.'); return; }
      const odd = k.half + k.silent;
      f.say('<p><b>One machine:</b> ' + (st.cut ? 'no power, so twenty clear failures.' : 'twenty identical results.') + ' <b>Several rooms:</b> ' + k.ok + ' fine, ' + k.half + ' half done, ' + k.silent + ' finished in silence, ' + k.none + ' never started.</p>' +
        (odd ? '<p>In ' + plural(k.half + k.silent + k.none, 'night') + ' you saw the same thing: no answer. You could not tell those apart.</p>' : '<p>A quiet set. Ring again, or raise the chance of trouble.</p>'), odd ? 'bad' : '');
    }
    draw();
  };

  sims.odds = (stage) => {
    const f = UI.frame(stage, {
      title: 'How often is “almost never”?',
      task: 'Set your traffic and how rare the fault is.',
      notice: 'Each step on either slider is a factor of about three. Growth turns “never seen it” into “twice a week” without any change in your code.',
      reset: () => { a.set(7); b.set(2); draw(); }
    });
    const rate = (v) => Math.round(Math.pow(10, v / 2));
    const big = (v) => Math.round(v).toLocaleString('en-GB');
    const rare = [1e4, 1e5, 1e6, 1e7, 1e8, 1e9];
    const word = ['ten thousand', 'a hundred thousand', 'a million', 'ten million', 'a hundred million', 'a billion'];
    const a = UI.slider({ label: 'Requests per second', min: 0, max: 11, value: 7, fmt: (v) => big(rate(v)), on: draw });
    const b = UI.slider({ label: 'The fault hits one request in', min: 0, max: 5, value: 2, fmt: (v) => word[v], on: draw });
    const out = h('div', { cls: 'bigline' });
    const dots = h('div', { cls: 'dots', 'aria-hidden': 'true' });
    f.body.append(h('div', { cls: 'two' }, a, b), out, dots);
    function draw() {
      const day = M.oddsPerDay(rate(a.value), rare[b.value]);
      const text = day >= 1.5 ? 'about ' + big(day) + ' times a day' : day >= 1 / 7 ? 'about ' + n1(day * 7) + ' times a week' : day >= 1 / 45 ? 'about once every ' + big(1 / day) + ' days' : day >= 1 / 365 ? 'about ' + n1(day * 365) + ' times a year' : 'about once in ' + n1(1 / day / 365) + ' years';
      out.textContent = text.charAt(0).toUpperCase() + text.slice(1);
      const n = Math.min(300, Math.round(day));
      dots.replaceChildren(...Array.from({ length: n }, () => h('i')));
      f.say(day >= 1 ? 'Each dot is one time it happens today' + (day > 300 ? ' (300 shown)' : '') + '. You need a plan for it, not a hope.' : 'Not today, probably. It’s still worth knowing what your code would do.');
    }
    b.set(2);
    draw();
  };

  sims.rolling = (stage) => {
    const f = UI.frame(stage, {
      title: 'Update five rooms at noon',
      task: 'Choose how many rooms go dark at once, and how many it takes to carry the load.',
      notice: 'You can take out as many as you have to spare. With no spare rooms, every update is an outage.',
      reset: () => { a.set(5); b.set(3); draw(); }
    });
    const a = UI.slider({ label: 'Rooms restarted at once', min: 1, max: 5, value: 5, on: draw });
    const b = UI.slider({ label: 'Rooms needed for today’s load', min: 1, max: 5, value: 3, on: draw });
    const grid = h('div', { cls: 'shifts' });
    f.body.append(h('div', { cls: 'two' }, a, b), grid);
    function draw() {
      const k = a.value;
      const need = b.value;
      const rounds = Math.ceil(5 / k);
      let worst = 1;
      grid.replaceChildren(...Array.from({ length: rounds }, (_, r) => {
        const dark = [0, 1, 2, 3, 4].filter((i) => i >= r * k && i < (r + 1) * k);
        const served = Math.min(1, (5 - dark.length) / need);
        worst = Math.min(worst, served);
        return h('div', { cls: 'shift' }, h('span', { cls: 'sh-n' }, 'Step ' + (r + 1)), h('span', { cls: 'sh-r' }, [0, 1, 2, 3, 4].map((i) => h('i', { cls: dark.includes(i) ? 'dark' : i < r * k ? 'new' : 'old' }))), h('span', { cls: served < 1 ? 'low' : '' }, Math.round(served * 100) + '% served'));
      }));
      f.say(worst === 1 ? 'Nobody noticed. Outlined windows are restarting, orange ones already run the new version.' : worst === 0 ? 'Everything is dark at once. That is what a single machine has to do for every update.' : 'At the worst moment only ' + Math.round(worst * 100) + '% of requests are served. Restart fewer at a time.', worst < 1 ? 'bad' : 'good');
    }
    draw();
  };

  /* ---------- corridor ---------- */
  const CAUSES = [
    ['reqLost', 'My note was lost on the way', 'Your note never arrived. The kitchen did nothing.'],
    ['queued', 'My note is stuck in a queue', 'Your note was waiting in the corridor. It arrived after you gave up, and the kitchen did the job then.'],
    ['crashed', 'The kitchen is down', 'The kitchen had crashed. Nothing was done.'],
    ['paused', 'The kitchen is asleep', 'The kitchen stood still for a while, then woke and did the job. You had already given up.'],
    ['replyLost', 'The answer was lost', 'The kitchen did the job straight away. The answer never made it back.'],
    ['replyLate', 'The answer is slow', 'The kitchen did the job straight away. The answer arrived after you gave up.']
  ];
  /* A picture of time: library on top, kitchen below, time running right. */
  function timeline(w, cause, fog) {
    const H = 190;
    const x0 = 16, x1 = w - 14, top = 40, low = 146;
    const at = (t) => x0 + (x1 - x0) * t;
    const giveUp = 0.66;
    const g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw tl', role: 'img', 'aria-label': fog ? 'You sent a note and no answer came before you gave up. The rest is hidden by fog.' : CAUSES.find((c) => c[0] === cause)[2] });
    const line = (a, y1, b, y2, c) => s('path', { d: 'M' + at(a) + ' ' + y1 + 'L' + at(b) + ' ' + y2, cls: c });
    const cross = (t, y) => s('path', { d: 'M' + (at(t) - 7) + ' ' + (y - 7) + 'l14 14m0 -14l-14 14', cls: 'xx' });
    const work = (t) => s('g', {}, s('circle', { cx: at(t), cy: low, r: 9, cls: 'done' }), s('path', { d: 'M' + (at(t) - 4) + ' ' + low + 'l3 4l6 -8', cls: 'tk' }));
    const mid = (top + low) / 2;
    g.append(s('text', { x: x0, y: 20 }, 'You, in the library'), s('text', { x: x0, y: H - 14 }, 'The kitchen'), line(0, top, 1, top, 'rail'));
    if (!fog) {
      if (cause === 'crashed') g.append(line(0, low, 0.12, low, 'rail'), cross(0.12, low), line(0.12, low, 1, low, 'rail gone'));
      else if (cause === 'paused') g.append(line(0, low, 0.12, low, 'rail'), line(0.12, low, 0.78, low, 'rail gone'), line(0.78, low, 1, low, 'rail'), s('text', { x: at(0.4), y: low - 10 }, 'asleep'));
      else g.append(line(0, low, 1, low, 'rail'));
      if (cause === 'reqLost') g.append(line(0.05, top, 0.13, mid, 'msg'), cross(0.13, mid));
      if (cause === 'queued') g.append(line(0.05, top, 0.13, mid, 'msg'), line(0.13, mid, 0.72, mid, 'msg wait'), line(0.72, mid, 0.8, low, 'msg'), work(0.8), s('text', { x: at(0.28), y: mid - 9 }, 'waiting'));
      if (cause === 'crashed') g.append(line(0.05, top, 0.2, low, 'msg'));
      if (cause === 'paused') g.append(line(0.05, top, 0.2, low, 'msg'), work(0.82));
      if (cause === 'replyLost') g.append(line(0.05, top, 0.2, low, 'msg'), work(0.22), line(0.25, low, 0.33, mid, 'msg'), cross(0.33, mid));
      if (cause === 'replyLate') g.append(line(0.05, top, 0.2, low, 'msg'), work(0.22), line(0.25, low, 0.32, mid, 'msg'), line(0.32, mid, 0.78, mid, 'msg wait'), line(0.78, mid, 0.86, top, 'msg'));
    } else {
      g.append(s('rect', { x: 0, y: top + 12, width: w, height: H - top - 40, cls: 'fogbank' }), line(0.05, top, 0.068, top + 14, 'msg'), s('text', { x: w / 2, y: mid + 6, 'text-anchor': 'middle' }, 'fog'));
    }
    g.append(s('circle', { cx: at(0.05), cy: top, r: 6, cls: 'send' }), s('path', { d: 'M' + at(giveUp) + ' ' + (top - 12) + 'V' + (top + 12), cls: 'quit' }), s('text', { x: at(giveUp), y: 20, 'text-anchor': 'middle' }, 'gave up'));
    return g;
  }

  sims.silence = (stage) => {
    const st = { cause: null, shown: false, rounds: 0, right: 0, last: null };
    const f = UI.frame(stage, {
      title: 'Guess the silence',
      task: 'Send a note, wait, and guess why no answer came. Then lift the fog.',
      notice: 'The top line never changes. Whatever happened below, you saw the same thing, so guessing right is luck: about one time in six.',
      reset: () => { Object.assign(st, { cause: null, shown: false, rounds: 0, right: 0 }); draw(); }
    });
    const pic = h('div', { cls: 'pic-box' });
    const opts = h('div', { cls: 'guess' });
    const send = UI.btn('Send a note to the kitchen', () => { st.cause = pick(CAUSES.map((c) => c[0]).filter((c) => c !== st.last)); st.last = st.cause; st.shown = false; draw(); const b = opts.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 'warm');
    f.body.append(pic, h('div', { cls: 'row' }, send), opts);
    const redraw = fit(pic, (w) => pic.replaceChildren(timeline(w, st.cause || 'reqLost', !st.shown)));
    function draw() {
      redraw();
      send.hidden = !!st.cause && !st.shown;
      send.querySelector('span').textContent = st.rounds ? 'Send another' : 'Send a note to the kitchen';
      opts.hidden = !st.cause || st.shown;
      opts.replaceChildren(...CAUSES.map(([k, t]) => UI.btn(t, () => guess(k), 'line')));
      if (!st.cause) f.say('“Please light the stove.” The moth is ready.');
      else if (!st.shown) f.say('No answer, and you have given up waiting. What went wrong?');
    }
    function guess(k) {
      st.shown = true;
      st.rounds++;
      const ok = k === st.cause;
      if (ok) st.right++;
      draw();
      f.say('<p><b>' + (ok ? 'Lucky guess.' : 'No.') + '</b> ' + CAUSES.find((c) => c[0] === st.cause)[2] + '</p><p>Right ' + st.right + ' of ' + st.rounds + '. ' + (st.rounds >= 3 ? 'No amount of practice will improve that.' : 'Try again.') + '</p>', ok ? 'good' : 'bad');
      send.querySelector('button, span').focus && send.focus();
    }
    draw();
  };

  sims.retry = (stage) => {
    const st = { cause: 'replyLost', again: true, key: false };
    const f = UI.frame(stage, {
      title: 'Charge £40, once',
      task: 'You timed out. Choose what really happened, then flip the switches.',
      notice: 'Without retries some orders are never paid. With plain retries some are paid twice. Adding the key fixes every double. Only a dead kitchen still needs you to try later.',
      reset: () => { Object.assign(st, { cause: 'replyLost', again: true, key: false }); a.set('replyLost'); b.set(true); c.set(false); draw(); }
    });
    const a = UI.choice({ label: 'What really happened', cls: 'grid', options: CAUSES.map(([k]) => ({ v: k, t: { reqLost: 'Note lost', queued: 'Note queued', crashed: 'Kitchen down', paused: 'Kitchen asleep', replyLost: 'Answer lost', replyLate: 'Answer slow' }[k] })), value: st.cause, on: (v) => { st.cause = v; draw(); } });
    const b = UI.check('Send it again after the timeout', true, (v) => { st.again = v; draw(); });
    const c = UI.check('Put the same job number on both notes', false, (v) => { st.key = v; draw(); });
    const bill = h('div', { cls: 'bill' });
    const all = h('div', { cls: 'tallies' });
    f.body.append(a, h('div', { cls: 'two' }, b, c), h('div', { cls: 'two' }, bill, all));
    function draw() {
      const n = M.retry(st.cause, st.again, st.key);
      bill.replaceChildren(h('b', {}, 'Kitchen’s bill'), ...Array.from({ length: n }, (_, i) => h('span', {}, 'Charge ' + (i + 1) + ': £40')), n ? h('strong', {}, 'Total £' + n * 40) : h('span', {}, 'No charge'));
      bill.className = 'bill' + (n === 1 ? ' fine' : ' off');
      all.replaceChildren(h('b', {}, 'All six cases with these settings'), h('ul', {}, CAUSES.map(([k]) => { const m = M.retry(k, st.again, st.key); return h('li', { cls: (k === st.cause ? 'cur ' : '') + (m === 1 ? 'fine' : 'off') }, h('span', {}, a.querySelector('input[value=' + k + ']').nextSibling.textContent), h('b', {}, m === 1 ? 'once' : m === 0 ? 'never' : 'twice')); })));
      const why = n === 2 ? (st.cause === 'queued' || st.cause === 'paused' ? 'Both notes were waiting, and the kitchen handled both.' : 'The kitchen had already charged the card. Your second note looked like a new order.') : n === 0 ? (st.cause === 'crashed' ? 'The kitchen is still down. A retry needs somebody there to receive it.' : 'The job was never done and nobody tried again.') : st.key && st.again && M.SILENCES[st.cause].first ? 'The kitchen saw the same job number twice and charged once.' : 'Charged once. ' + (st.again ? '' : 'You don’t know that, though. From here it looks like a failure.');
      f.say(why, n === 1 ? 'good' : 'bad');
    }
    draw();
  };

  sims.ladder = (stage) => {
    const rungs = [
      ['Your program writes to the socket', 'The bytes sit in your own operating system’s buffer. Nothing has left yet.'],
      ['Packets cross the network', 'TCP resends any that go missing.'],
      ['The far kernel stores them and sends an ACK', 'Your side now knows the other machine has the bytes.'],
      ['The far program reads the request and does the work', 'This is the part you care about, and TCP can’t see it.'],
      ['The far program sends its own answer', 'Now you know.']
    ];
    let cut = 3;
    const f = UI.frame(stage, {
      title: 'Up the ladder',
      task: 'Choose the moment the kitchen loses power.',
      notice: 'After rung three, TCP is satisfied and you know nothing about the work. Rungs three and four look the same from your side.',
      reset: () => { cut = 3; a.set(3); draw(); }
    });
    const a = UI.slider({ label: 'Steps completed before the power goes', min: 0, max: 5, value: 3, on: (v) => { cut = v; draw(); } });
    const list = h('ol', { cls: 'ladder' });
    f.body.append(a, list);
    function draw() {
      const r = M.ackLadder(cut);
      list.replaceChildren(...rungs.map(([t, d], i) => h('li', { cls: i < cut ? 'did' : i === cut ? 'cut' : 'not' }, h('b', {}, t), h('span', {}, i < cut ? d : i === cut ? 'Power gone. This never happened.' : 'Never happened.'))));
      f.say('<p><b>The work:</b> ' + (r.handled ? 'done' : 'not done') + '. <b>What you can prove:</b> ' + (r.senderKnows === 'done' ? 'that it was done' : r.senderKnows === 'nothing' ? 'nothing at all' : 'that the bytes arrived, and nothing more') + '.</p>' + (r.handled && !r.reply ? '<p>The job was done and you will probably report an error.</p>' : ''), cut === 5 ? 'good' : cut === 4 ? 'bad' : '');
    }
    draw();
  };

  /* ---------- storm ---------- */
  sims.cuts = (stage) => {
    const names = ['Library', 'Kitchen', 'Cellar', 'Attic', 'Study'];
    let up = M.corridors(5);
    let mode = 'both';
    const won = {};
    const goals = [['split', 'Split the house into two groups'], ['bent', 'A and C can’t talk, though B can reach both'], ['oneWay', 'A corridor that works in one direction only'], ['mute', 'A room that hears everyone and is heard by nobody']];
    const f = UI.frame(stage, {
      title: 'Cut the corridors',
      task: 'Draw a stroke across corridors to cut them. Try to make all four faults on the list.',
      notice: 'Only a full split gives neat groups that agree with each other. In the other three, healthy rooms hold different opinions about who is alive.',
      reset: () => { up = M.corridors(5); Object.keys(won).forEach((k) => delete won[k]); draw(); }
    });
    const how = UI.choice({ label: 'Your stroke', options: [{ v: 'both', t: 'Cuts both ways' }, { v: 'one', t: 'Cuts one way' }, { v: 'mend', t: 'Mends' }], value: 'both', on: (v) => { mode = v; } });
    const map = h('div', { cls: 'pad map' });
    const views = h('div', { cls: 'views' });
    const list = h('ul', { cls: 'goals' });
    const edges = [];
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) edges.push([i, j]);
    const hand = h('details', {}, h('summary', {}, 'Corridor list (works by keyboard)'), h('div', { cls: 'edges' }));
    f.body.append(how, h('div', { cls: 'wide-split two' }, map, h('div', { cls: 'stack' }, list, views)), hand);
    let pts = [];
    const box = { w: 0, h: 0 };
    const state = ([i, j]) => (up[i][j] && up[j][i] ? 'open' : !up[i][j] && !up[j][i] ? 'cut' : up[i][j] ? 'ij' : 'ji');
    const change = (e, to) => { const [i, j] = e; up[i][j] = to === 'open' || to === 'ij'; up[j][i] = to === 'open' || to === 'ji'; };
    const label = (e) => { const x = state(e); const [a, b] = [names[e[0]], names[e[1]]]; return x === 'open' ? a + ' and ' + b + ': open' : x === 'cut' ? a + ' and ' + b + ': cut' : x === 'ij' ? a + ' to ' + b + ' only' : b + ' to ' + a + ' only'; };
    const redraw = fit(map, (w) => {
      const H = Math.min(430, Math.max(290, w * 0.78));
      box.w = w; box.h = H;
      box.p = names.map((_, i) => { const a = -Math.PI / 2 + i * 1.2566; return [w / 2 + Math.cos(a) * (w / 2 - 54), H / 2 + 8 + Math.sin(a) * (H / 2 - 52)]; });
      paint();
    });
    function paint() {
      const { w, h: H, p } = box;
      const g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw', role: 'img', 'aria-label': 'Five rooms joined by ten corridors. ' + edges.map(label).join('. ') });
      edges.forEach((e) => {
        const [a, b] = [p[e[0]], p[e[1]]];
        const x = state(e);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (x === 'cut') g.append(s('path', { d: 'M' + a + 'L' + b, cls: 'cor cut' }));
        else g.append(s('path', { d: 'M' + a + 'L' + b, cls: 'cor ' + (x === 'open' ? '' : 'one') }));
        if (x === 'ij' || x === 'ji') { const k = x === 'ij' ? 1 : -1; const v = [u[0] * k, u[1] * k]; g.append(s('path', { d: 'M' + (m[0] - v[0] * 10 - v[1] * 9) + ' ' + (m[1] - v[1] * 10 + v[0] * 9) + 'L' + (m[0] + v[0] * 12) + ' ' + (m[1] + v[1] * 12) + 'L' + (m[0] - v[0] * 10 + v[1] * 9) + ' ' + (m[1] - v[1] * 10 - v[0] * 9) + 'Z', cls: 'tip' })); }
      });
      names.forEach((n, i) => { const [x, y] = p[i]; g.append(s('path', { d: 'M' + (x - 21) + ' ' + (y + 24) + 'v-26a21 21 0 0 1 42 0v26Z', cls: 'nodebox' }), s('g', { html: Art.flame(x, y + 8, 'fl', 1.1) }), s('text', { x, y: y + 41, 'text-anchor': 'middle', cls: 'halo' }, n)); });
      if (pts.length > 1) g.append(s('path', { d: 'M' + pts.map((q) => q.join(' ')).join('L'), cls: 'stroke' }));
      map.replaceChildren(g);
    }
    const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    const hit = new Set();
    const at = (e) => { const r = map.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    map.addEventListener('pointerdown', (e) => { map.setPointerCapture(e.pointerId); pts = [at(e)]; hit.clear(); });
    map.addEventListener('pointermove', (e) => {
      if (!pts.length) return;
      const q = at(e);
      const last = pts[pts.length - 1];
      if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 3) return;
      edges.forEach((edge, k) => {
        if (hit.has(k) || !cross(last, q, box.p[edge[0]], box.p[edge[1]])) return;
        hit.add(k);
        change(edge, mode === 'mend' ? 'open' : mode === 'both' ? 'cut' : state(edge) === 'ij' ? 'ji' : 'ij');
      });
      pts.push(q);
      paint();
    });
    const end = () => { if (!pts.length) return; pts = []; draw(); };
    map.addEventListener('pointerup', end);
    map.addEventListener('pointercancel', end);
    function draw() {
      if (box.w) paint();
      const v = M.survey(up);
      if (v.split) won.split = 1;
      if (v.bent) won.bent = 1;
      if (v.oneWay.length) won.oneWay = 1;
      if (v.mute.length) won.mute = 1;
      list.replaceChildren(...goals.map(([k, t]) => h('li', { cls: won[k] ? 'got' : '' }, t, h('span', { cls: 'sr' }, won[k] ? ' (done)' : ' (not yet)'))));
      views.replaceChildren(h('b', {}, 'Who each room believes is gone'), h('ul', {}, names.map((n, i) => h('li', {}, h('span', {}, n), h('span', { cls: v.silentTo[i].length ? 'off' : '' }, v.silentTo[i].length ? v.silentTo[i].map((j) => names[j].toLowerCase()).join(', ') : 'nobody')))));
      hand.querySelector('.edges').replaceChildren(...edges.map((e, k) => { const b = UI.btn(label(e), () => { const order = ['open', 'cut', 'ij', 'ji']; change(e, order[(order.indexOf(state(e)) + 1) % 4]); draw(); hand.querySelectorAll('.edges button')[k].focus(); }, 'line'); return b; }));
      const say = v.split ? 'A split: ' + v.groups.map((g) => g.map((i) => names[i].toLowerCase()).join(' and ')).join(' on one side, ') + ' on the other. Each side thinks the other has died.'
        : v.mute.length ? 'The ' + names[v.mute[0]].toLowerCase() + ' hears every word and nobody hears it. The others will call it dead while it goes on working.'
          : v.bent ? 'The ' + names[v.bent[0]].toLowerCase() + ' and the ' + names[v.bent[2]].toLowerCase() + ' can’t reach each other, though the ' + names[v.bent[1]].toLowerCase() + ' talks to both. Ask three rooms and you get three opinions.'
            : v.oneWay.length ? 'The ' + names[v.oneWay[0][0]].toLowerCase() + ' can be heard by the ' + names[v.oneWay[0][1]].toLowerCase() + ', but gets nothing back. A link that works one way tells you nothing about the other.'
              : v.cut.length ? 'Some corridors are cut, but every room still knows someone who can reach the rest.' : 'All ten corridors are open. Everyone hears everyone.';
      f.say(say, v.cut.length || v.oneWay.length ? 'bad' : '');
    }
    draw();
  };

  sims.bells = (stage) => {
    const st = { fault: 'crash', place: 'own' };
    const f = UI.frame(stage, {
      title: 'Which bells ring?',
      task: 'Break something in the kitchen, then move the house.',
      notice: 'Bells report what a machine or a switch happens to know. None of them can see a frozen program, and the further away you are, the fewer you can hear.',
      reset: () => { st.fault = 'crash'; st.place = 'own'; a.set('crash'); b.set('own'); draw(); }
    });
    const a = UI.choice({ label: 'The fault', options: [{ v: 'crash', t: 'Program crashed' }, { v: 'power', t: 'Machine lost power' }, { v: 'cable', t: 'Cable cut' }, { v: 'pause', t: 'Program frozen' }], value: 'crash', on: (v) => { st.fault = v; draw(); } });
    const b = UI.choice({ label: 'Where the servers are', options: [{ v: 'own', t: 'Our own data centre' }, { v: 'cloud', t: 'Shared cloud' }, { v: 'net', t: 'Across the internet' }], value: 'own', on: (v) => { st.place = v; draw(); } });
    const B = [
      ['rst', 'Connection refused', 'The machine’s operating system answers for the missing program (TCP RST or FIN).'],
      ['script', 'A crash report', 'A small watcher on the same machine tells the others at once. HBase works this way.'],
      ['port', 'The switch', 'You ask the network switch whether the machine’s link is up.'],
      ['icmp', 'A router’s note', 'A router says the address can’t be reached (ICMP). It’s guessing too.']
    ];
    const row = h('div', { cls: 'bells' });
    f.body.append(h('div', { cls: 'two' }, a, b), row);
    function draw() {
      const r = M.BELLS[st.fault][st.place];
      const word = { yes: 'Rings', no: 'Silent', maybe: 'Perhaps', na: 'Out of reach' };
      row.replaceChildren(...B.map(([k, t, d]) => h('div', { cls: 'bell ' + r[k] }, s('svg', { viewBox: '0 0 48 50', 'aria-hidden': 'true' }, s('path', { d: 'M24 4v5M10 36c5-5 4-9 5-15a9 9 0 0 1 18 0c1 6 0 10 5 15Z', cls: 'body' }), s('circle', { cx: 24, cy: 40, r: 4.5, cls: 'clap' })), h('b', {}, t), h('strong', {}, word[r[k]]), h('p', {}, d))));
      const n = Object.values(r).filter((x) => x === 'yes').length;
      const maybe = Object.values(r).includes('maybe');
      f.say(n ? 'You hear about it in milliseconds, without waiting for a timeout.' : maybe ? 'If you are lucky, a router says something. Otherwise you wait for the timeout.' : 'Nothing rings. The machine is up and the port is open. All you can do is wait and then decide.', n ? 'good' : 'bad');
    }
    draw();
  };

  /* ---------- waiting room ---------- */
  sims.timeout = (stage) => {
    const st = { t: 150, busy: false };
    const f = UI.frame(stage, {
      title: 'Where do you give up?',
      task: 'Drag the line, or use the slider. Then make the network busy without moving it.',
      notice: 'There is a long thin tail to the right that no line fully catches. A line that suits a calm hour is wrong for a busy one.',
      reset: () => { st.t = 150; st.busy = false; a.set(150); b.set('calm'); draw(); }
    });
    const b = UI.choice({ label: 'The network is', options: [{ v: 'calm', t: 'Calm' }, { v: 'busy', t: 'Busy' }], value: 'calm', on: (v) => { st.busy = v === 'busy'; draw(); } });
    const a = UI.slider({ label: 'Give up after', min: 20, max: 1000, step: 10, value: 150, fmt: (v) => v + ' ms', on: (v) => { st.t = v; draw(); } });
    const pic = h('div', { cls: 'pad slide' });
    const figs = h('div');
    f.body.append(b, pic, a, figs);
    let W = 0;
    const X = (ms) => 14 + (W - 28) * Math.min(1, ms / 1000);
    const redraw = fit(pic, (w) => {
      W = w;
      const H = 190;
      const list = M.trips(st.busy ? 21 : 9, 360, st.busy);
      const r = M.rng(5);
      const bins = {};
      const g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw', role: 'img', 'aria-label': 'Round trips as dots along a scale from 0 to 1,000 milliseconds, with your timeout at ' + st.t });
      g.append(s('rect', { x: X(st.t), y: 12, width: Math.max(0, w - X(st.t)), height: H - 40, cls: 'late' }));
      const step = Math.max(6, (w - 28) / 70);
      list.forEach((ms) => { const k = Math.floor((X(ms) - 14) / step); bins[k] = (bins[k] || 0) + 1; const n = bins[k]; const y = n <= 20 ? H - 34 - n * 6.4 : H - 34 - r() * 128; g.append(s('circle', { cx: 14 + (k + 0.5) * step, cy: y, r: 2.8, cls: ms > st.t ? 'dot bad' : 'dot' })); });
      g.append(s('path', { d: 'M14 ' + (H - 28) + 'H' + (w - 14), cls: 'rail' }));
      [0, 250, 500, 750, 1000].forEach((v) => g.append(s('text', { x: X(v), y: H - 8, 'text-anchor': v === 0 ? 'start' : v === 1000 ? 'end' : 'middle' }, v === 1000 ? '1 s' : String(v))));
      g.append(s('path', { d: 'M' + X(st.t) + ' 6V' + (H - 24), cls: 'cutline' }), s('path', { d: 'M' + (X(st.t) - 13) + ' 2h26v16l-13 11l-13 -11Z', cls: 'grip' }));
      pic.replaceChildren(g);
    });
    const move = (e) => { const r = pic.getBoundingClientRect(); st.t = Math.round(M.clamp(((e.clientX - r.left - 14) / (W - 28)) * 1000, 20, 1000) / 10) * 10; a.set(st.t); draw(); };
    let held = false;
    pic.addEventListener('pointerdown', (e) => { held = true; pic.setPointerCapture(e.pointerId); move(e); });
    pic.addEventListener('pointermove', (e) => { if (held) move(e); });
    ['pointerup', 'pointercancel'].forEach((n) => pic.addEventListener(n, () => { held = false; }));
    function draw() {
      redraw();
      const j = M.judgeTimeout(M.trips(st.busy ? 77 : 78, 20000, st.busy), st.t, 1000);
      const perHour = j.rate * 3600;
      figs.replaceChildren(UI.figures([['Healthy room called dead', perHour < 0.5 ? 'under 1 an hour' : Math.round(perHour).toLocaleString('en-GB') + ' an hour', perHour > 20 ? 'bad' : ''], ['Real death noticed within', n1(j.notice / 1000) + ' s', '']]));
      f.say(perHour > 600 ? 'You are burying healthy rooms all night long.' : perHour > 20 ? 'A false alarm every ' + (perHour > 60 ? 'few seconds to a minute' : 'couple of minutes') + '. Each one may mean work done twice.' : 'Few false alarms. In return, everyone waits up to ' + n1(j.notice / 1000) + ' seconds when the room really dies. (Real systems also ask for several misses in a row.)', perHour > 20 ? 'bad' : 'good');
    }
    draw();
  };

  sims.cascade = (stage) => {
    const st = { load: 70, timeout: 150, hic: true, step: 0 };
    const names = ['Library', 'Kitchen', 'Cellar', 'Attic', 'Study', 'Clocks'];
    const f = UI.frame(stage, {
      title: 'One slow room',
      task: 'Run the night. Then find a load and a timeout that survive the hiccup.',
      notice: 'The library was never broken. A patient timeout or a little spare capacity saves the house. An impatient one brings it down.',
      reset: () => { Object.assign(st, { load: 70, timeout: 150, hic: true, step: 0 }); a.set(70); b.set(150); c.set(true); lp.stop(); draw(); }
    });
    const change = () => { st.step = 0; lp.stop(); draw(); };
    const a = UI.slider({ label: 'Load on the house', min: 40, max: 90, step: 5, value: 70, fmt: (v) => v + '%', on: (v) => { st.load = v; change(); } });
    const b = UI.slider({ label: 'Called dead after', min: 100, max: 1500, step: 50, value: 150, fmt: (v) => v + ' ms', on: (v) => { st.timeout = v; change(); } });
    const c = UI.check('A short burst of extra work hits the library', true, (v) => { st.hic = v; change(); });
    const go = UI.btn('Run the night', () => { st.step = 0; draw(); if (calm.matches) { st.step = run().steps.length - 1; draw(); } else lp.start(); }, 'warm');
    const next = UI.btn('One step', () => { lp.stop(); st.step = (st.step + 1) % run().steps.length; draw(); }, 'line');
    const row = h('div', { cls: 'tanks' });
    f.body.append(h('div', { cls: 'two' }, a, b), c, h('div', { cls: 'row' }, go, next), row);
    const run = () => M.cascade({ n: 6, load: st.load, timeout: st.timeout, hiccup: st.hic ? 20 : 0 });
    const lp = loop(stage, () => { if (st.step < run().steps.length - 1) { st.step++; draw(); } else lp.stop(); }, () => 1100);
    function draw() {
      const r = run();
      const x = r.steps[Math.min(st.step, r.steps.length - 1)];
      row.replaceChildren(...x.rooms.map((m, i) => h('div', { cls: 'tank' + (m.ok ? '' : ' gone') + (x.failing.includes(i) ? ' slow' : '') }, h('span', { cls: 'fill', style: 'transform:scaleY(' + Math.min(1, m.use) + ')' }), h('b', {}, names[i]), h('span', {}, m.ok ? Math.round(m.use * 100) + '% busy' : 'written off'), h('span', {}, m.ok ? (m.ms > 5000 ? 'stuck' : Math.round(m.ms) + ' ms') : ''))));
      const last = st.step >= r.steps.length - 1;
      const text = x.failing.length ? 'Round ' + (st.step + 1) + ': ' + plural(x.failing.length, 'room') + ' slower than ' + st.timeout + ' ms, so ' + (x.failing.length === 1 ? 'it is' : 'they are') + ' declared dead. The work moves to whoever is left.' : r.left === 0 ? 'Every room has been written off. Not one of them was broken.' : r.left === 6 ? 'Every room answers in time. The house is steady.' : 'It settles with ' + plural(r.left, 'room') + ' left, each busier than before.';
      f.say(text + (last || st.step ? '' : ' Press “One step” to see what follows.'), x.failing.length || r.left === 0 && last ? 'bad' : last && r.left === 6 ? 'good' : '');
    }
    draw();
  };

  sims.learn = (stage) => {
    const st = { fixed: 120, seed: 4 };
    const f = UI.frame(stage, {
      title: 'Fixed wait against learned wait',
      task: 'Traffic gets heavy in the middle of the night. Move the fixed wait and try to beat the learner.',
      notice: 'The learned line rises with the load and comes back down after it. The fixed line has to choose which part of the night to be wrong in.',
      reset: () => { st.fixed = 120; st.seed = 4; a.set(120); draw(); }
    });
    const a = UI.slider({ label: 'Fixed wait', min: 50, max: 700, step: 10, value: 120, fmt: (v) => v + ' ms', on: (v) => { st.fixed = v; draw(); } });
    const pic = h('div', { cls: 'pic-box' });
    const figs = h('div');
    f.body.append(a, pic, h('ul', { cls: 'key' }, h('li', {}, h('i', { cls: 'sw fixed' }), 'Fixed wait'), h('li', {}, h('i', { cls: 'sw learned' }), 'Learned wait: average + 4 × wobble'), h('li', {}, h('i', { cls: 'sw trip' }), 'One round trip')), h('div', { cls: 'row' }, UI.btn('Another night', () => { st.seed++; draw(); }, 'line')), figs);
    const redraw = fit(pic, (w) => {
      const H = 230;
      const r = M.night(st.seed, st.fixed, 4);
      const X = (i) => 40 + (w - 52) * (i / 159);
      const Y = (ms) => H - 28 - (H - 44) * Math.min(1, ms / 720);
      const g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw', role: 'img', 'aria-label': 'Round trips over a night with a busy middle. The learned wait follows them.' });
      [0, 200, 400, 600].forEach((v) => g.append(s('path', { d: 'M40 ' + Y(v) + 'H' + (w - 8), cls: 'grid' }), s('text', { x: 34, y: Y(v) + 5, 'text-anchor': 'end' }, String(v))));
      g.append(s('text', { x: X(0), y: H - 6 }, 'dusk'), s('text', { x: X(85), y: H - 6, 'text-anchor': 'middle' }, 'busy hours'), s('text', { x: X(159), y: H - 6, 'text-anchor': 'end' }, 'dawn'));
      r.rows.forEach((x, i) => g.append(s('circle', { cx: X(i), cy: Y(x.ms), r: x.fw ? 3.6 : 2.6, cls: x.fw ? 'dot bad' : 'dot' })));
      g.append(s('path', { d: 'M' + r.rows.map((x, i) => X(i).toFixed(1) + ' ' + Y(x.wait).toFixed(1)).join('L'), cls: 'learned' }), s('path', { d: 'M40 ' + Y(st.fixed) + 'H' + (w - 8), cls: 'fixed' }));
      pic.replaceChildren(g);
    });
    function draw() {
      redraw();
      const r = M.night(st.seed, st.fixed, 4);
      figs.replaceChildren(UI.figures([['False alarms, fixed', r.fixedWrong, r.fixedWrong > r.learnWrong ? 'bad' : ''], ['False alarms, learned', r.learnWrong], ['Fixed wait', st.fixed + ' ms'], ['Learned wait, on average', Math.round(r.meanWait) + ' ms']]));
      f.say(st.fixed > r.meanWait * 1.4 ? 'Few false alarms, but you would wait ' + st.fixed + ' ms for a dead room even in the quiet hours.' : r.fixedWrong > r.learnWrong * 2 ? 'The fixed wait was set for a quiet night. When traffic rose, healthy rooms were blamed.' : 'Close. Now press “Another night”, or imagine the busy hours twice as busy.', r.fixedWrong > r.learnWrong * 2 ? 'bad' : '');
    }
    draw();
  };

  sims.suspicion = (stage) => {
    const base = { quiet: 1.2, act: 8 };
    const st = { ...base };
    /* Two rooms that should write every second. One is punctual, the other isn’t. */
    const rooms = [['Library, always punctual', 0.05, 31], ['Attic, often late', 0.33, 32]].map(([name, wobble, seed]) => {
      const r = M.rng(seed);
      const gaps = Array.from({ length: 60 }, () => Math.max(0.2, 1 + wobble * Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r())));
      const avg = M.mean(gaps);
      return { name, avg, sd: Math.sqrt(M.mean(gaps.map((g) => (g - avg) * (g - avg)))) };
    });
    const score = (x, t) => M.phi(t * 1000, x.avg * 1000, x.sd * 1000);
    const crosses = (x) => { for (let t = 0; t <= 6; t += 0.01) if (score(x, t) >= st.act) return t; return null; };
    const f = UI.frame(stage, {
      title: 'How worried should you be?',
      task: 'Both rooms should write every second, and both have gone quiet. Lengthen the silence and watch the two scores.',
      notice: 'The same silence means different things from different rooms. One setting suits both, because the score already includes each room’s habits.',
      reset: () => { Object.assign(st, base); a.set(st.quiet * 10); b.set(st.act); draw(); }
    });
    const a = UI.slider({ label: 'Silence so far', min: 0, max: 50, value: base.quiet * 10, fmt: (v) => (v / 10).toFixed(1) + ' s', on: (v) => { st.quiet = v / 10; draw(); } });
    const b = UI.slider({ label: 'Call it dead at a score of', min: 1, max: 11, value: base.act, on: (v) => { st.act = v; draw(); } });
    const pic = h('div', { cls: 'pic-box' });
    const figs = h('div');
    f.body.append(h('div', { cls: 'two' }, a, b), pic, h('ul', { cls: 'key' }, h('li', {}, h('i', { cls: 'sw learned' }), 'Library'), h('li', {}, h('i', { cls: 'sw fixed' }), 'Attic'), h('li', {}, h('i', { cls: 'sw dash' }), 'Score at which you act')), figs);
    const redraw = fit(pic, (w) => {
      const H = 220;
      const X = (t) => 34 + (w - 46) * (t / 5);
      const Y = (v) => H - 28 - (H - 44) * (Math.min(12, v) / 12);
      const g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw', role: 'img', 'aria-label': 'Suspicion against seconds of silence. The punctual room’s score shoots up just after one second. The unreliable room’s score rises slowly.' });
      [0, 4, 8, 12].forEach((v) => g.append(s('path', { d: 'M34 ' + Y(v) + 'H' + (w - 8), cls: 'grid' }), s('text', { x: 28, y: Y(v) + 5, 'text-anchor': 'end' }, String(v))));
      [1, 2, 3, 4].forEach((v) => g.append(s('text', { x: X(v), y: H - 7, 'text-anchor': 'middle' }, v + ' s')));
      rooms.forEach((x, k) => { const p = []; for (let t = 0; t <= 5.001; t += 0.025) { const v = score(x, t); p.push(X(t).toFixed(1) + ' ' + Y(v).toFixed(1)); } g.append(s('path', { d: 'M' + p.join('L'), cls: k ? 'fixed' : 'learned' })); });
      g.append(s('path', { d: 'M34 ' + Y(st.act) + 'H' + (w - 8), cls: 'actline' }), s('path', { d: 'M' + X(st.quiet) + ' 8V' + (H - 26), cls: 'cutline' }));
      rooms.forEach((x) => g.append(s('circle', { cx: X(st.quiet), cy: Y(score(x, st.quiet)), r: 6.5, cls: 'send' })));
      pic.replaceChildren(g);
    });
    const odds = (v) => (v < 0.7 ? 'quite normal' : v >= 11.9 ? 'under 1 in a trillion' : '1 in ' + Number(Math.pow(10, v).toPrecision(1)).toLocaleString('en-GB'));
    function draw() {
      redraw();
      const v = rooms.map((x) => score(x, st.quiet));
      const dead = v.map((x) => x >= st.act);
      figs.replaceChildren(UI.figures(rooms.flatMap((x, k) => { const n = k ? 'Attic' : 'Library'; const t = crosses(x); return [[n + ': score now', v[k] >= 11.9 ? '12 or more' : v[k].toFixed(1), dead[k] ? 'bad' : ''], [n + ': dead after', t === null ? 'over 6 s' : t.toFixed(1) + ' s']]; })));
      f.say('<p>Chance that this silence is innocent: <b>library</b> ' + odds(v[0]) + ', <b>attic</b> ' + odds(v[1]) + '.</p><p>' + (dead[0] && dead[1] ? 'Both are past your line. You would give both jobs away.' : dead[0] ? 'You would replace the library now. The attic has done this before, so it gets more time.' : dead[1] ? 'Only the attic is past your line.' : 'Neither has reached your line. You keep waiting.') + (st.act <= 2 ? ' A line this low blames an innocent room every hundred messages or so.' : '') + '</p>', dead[0] || dead[1] ? 'bad' : '');
    }
    draw();
  };

  /* ---------- stair ---------- */
  sims.stair = (stage) => {
    const st = { load: 60, cap: 20, noisy: false };
    let sim = M.Stair({ seed: 3 });
    let flash = 0;
    const f = UI.frame(stage, {
      title: 'The stair at rush hour',
      task: 'Raise the traffic a little at a time. Then shorten the queue, or let the noisy neighbour in.',
      notice: 'Between 20% and 60% you hardly feel it. The curve turns up near the end. A short queue keeps waits down by throwing moths away, and each of those must be sent again.',
      reset: () => { Object.assign(st, { load: 60, cap: 20, noisy: false }); a.set(60); b.set(20); c.set(false); sim = M.Stair({ seed: 3 }); flash = 0; if (!calm.matches) lp.start(); pause.querySelector('span').textContent = calm.matches ? 'Let it run' : 'Pause'; draw(); curve(); }
    });
    const a = UI.slider({ label: 'Traffic, as a share of what the stair can carry', min: 20, max: 110, step: 5, value: 60, fmt: (v) => v + '%', on: (v) => { st.load = v; draw(); curve(); } });
    const b = UI.slider({ label: 'Places in the queue', min: 4, max: 30, value: 20, on: (v) => { st.cap = v; draw(); curve(); } });
    const c = UI.check('Noisy neighbour', false, (v) => { st.noisy = v; draw(); curve(); });
    const q = h('div', { cls: 'queue', 'aria-hidden': 'true' });
    const figs = h('div');
    const plot = h('div', { cls: 'pic-box' });
    const pause = UI.btn(calm.matches ? 'Let it run' : 'Pause', () => { if (lp.on) lp.stop(); else lp.start(); pause.querySelector('span').textContent = lp.on ? 'Pause' : 'Let it run'; }, 'line');
    f.body.append(h('div', { cls: 'two' }, a, b), h('div', { cls: 'row' }, c, pause, UI.btn('One tick', () => tick(), 'line')), h('p', { cls: 'lab' }, 'Waiting for the stair, front of the queue first'), q, h('div', { cls: 'two' }, figs, h('div', { cls: 'stack' }, h('p', { cls: 'lab' }, 'Ticks spent waiting, by traffic'), plot, h('ul', { cls: 'key' }, h('li', {}, h('i', { cls: 'sw learned' }), 'Average'), h('li', {}, h('i', { cls: 'sw fixed' }), 'Slowest 1%')))));
    const tick = () => { const before = sim.dropped; sim.step(st.load / 100, st.cap, st.noisy); flash = sim.dropped > before ? 4 : Math.max(0, flash - 1); draw(); };
    const lp = loop(stage, tick, () => 170);
    const doors = ['da', 'db', 'dc', 'dn'];
    function draw() {
      q.replaceChildren(...Array.from({ length: st.cap }, (_, i) => h('i', { cls: sim.q[i] ? doors[sim.q[i].door] : '' })));
      q.classList.toggle('full', flash > 0);
      const recent = sim.waits.slice(-80);
      figs.replaceChildren(UI.figures([['In the queue now', sim.q.length + ' of ' + st.cap], ['Average wait lately', n1(M.mean(recent)) + ' ticks'], ['Dropped so far', sim.dropped, sim.dropped ? 'bad' : '']]));
    }
    let cached = null;
    const redraw = fit(plot, (w) => {
      const H = 210;
      if (!cached) return;
      const top = Math.max(10, ...cached.map((x) => x.p99)) * 1.08;
      const X = (l) => 38 + (w - 50) * ((l - 20) / 90);
      const Y = (v) => H - 30 - (H - 48) * Math.min(1, v / top);
      const g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw', role: 'img', 'aria-label': 'Waiting time against traffic. It is low until about 70 percent and then climbs steeply.' });
      const lines = Math.round(top / 3 / 5) * 5 || 5;
      for (let v = 0; v <= top; v += lines) g.append(s('path', { d: 'M38 ' + Y(v) + 'H' + (w - 8), cls: 'grid' }), s('text', { x: 32, y: Y(v) + 5, 'text-anchor': 'end' }, String(v)));
      [20, 60, 100].forEach((v) => g.append(s('text', { x: X(v), y: H - 8, 'text-anchor': 'middle' }, v + '%')));
      g.append(s('path', { d: 'M' + cached.map((x) => X(x.l) + ' ' + Y(x.p99)).join('L'), cls: 'fixed' }), s('path', { d: 'M' + cached.map((x) => X(x.l) + ' ' + Y(x.avg)).join('L'), cls: 'learned' }), s('path', { d: 'M' + X(st.load) + ' 10V' + (H - 30), cls: 'cutline' }));
      plot.replaceChildren(g);
    });
    function curve() {
      cached = [];
      for (let l = 20; l <= 110; l += 10) cached.push({ l, ...M.stairStats(l / 100, st.cap, st.noisy, 7) });
      redraw();
      const x = M.stairStats(st.load / 100, st.cap, st.noisy, 7);
      f.say('<p>Over 6,000 ticks at this setting: average wait ' + n1(x.avg) + ', slowest 1% wait ' + x.p99 + ' or more, ' + n1(x.drop * 100) + '% dropped.</p>' + (st.noisy ? '<p>The neighbour’s bursts come and go. Your own traffic did not change.</p>' : ''), x.p99 >= 20 || x.drop > 0.02 ? 'bad' : 'good');
    }
    draw();
    curve();
    if (!calm.matches) lp.start();
  };

  sims.tune = (stage) => {
    /* An original little tune, as steps above A3. */
    const steps = [0, 3, 7, 10, 12, 10, 7, 3, 5, 8, 12, 15, 14, 12, 8, 5, 3, 7, 10, 14, 12, 7, 3, 0];
    const st = { mode: 'tcp', loss: 10, seed: 5 };
    let audio = null;
    const f = UI.frame(stage, {
      title: 'A song down the line',
      task: 'Send it with TCP, then with UDP. Listening is optional.',
      notice: 'TCP plays every note, but each loss pushes the rest of the song later. UDP stays on the beat and leaves holes.',
      reset: () => { Object.assign(st, { mode: 'tcp', loss: 10, seed: 5 }); a.set('tcp'); b.set(10); draw(); }
    });
    const a = UI.choice({ label: 'Carried by', options: [{ v: 'tcp', t: 'TCP' }, { v: 'udp', t: 'UDP' }], value: 'tcp', on: (v) => { st.mode = v; draw(); } });
    const b = UI.slider({ label: 'Packets lost', min: 0, max: 30, value: 10, fmt: (v) => v + '%', on: (v) => { st.loss = v; draw(); } });
    const pic = h('div', { cls: 'pic-box' });
    f.body.append(h('div', { cls: 'two' }, a, b), pic, h('div', { cls: 'row' }, UI.btn('Listen', play, 'line'), UI.btn('Send it again', () => { st.seed++; draw(); }, 'warm')));
    const get = () => M.tune({ n: 24, loss: st.loss / 100, mode: st.mode, seed: st.seed });
    const redraw = fit(pic, (w) => {
      const r = get();
      const H = 170;
      const span = 2400 + 700;
      const X = (t) => 10 + (w - 24) * (t / span);
      const g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw', role: 'img', 'aria-label': st.mode === 'tcp' ? 'All 24 notes arrive, the last ones ' + r.behind + ' milliseconds late.' : r.gaps + ' of 24 notes are missing, the rest are on time.' });
      g.append(s('text', { x: 10, y: 16 }, 'Sung'), s('text', { x: 10, y: H - 6 }, 'Heard'), s('path', { d: 'M10 52H' + (w - 14) + 'M10 122H' + (w - 14), cls: 'grid' }));
      r.notes.forEach((x) => {
        const y = 52 - steps[x.i] * 1.3;
        const y2 = 132 - steps[x.i] * 1.3;
        g.append(s('circle', { cx: X(x.i * 100), cy: y, r: Math.min(5, w / 90), cls: 'dot' }));
        if (x.gone) g.append(s('path', { d: 'M' + (X(x.play) - 4) + ' ' + (y2 - 4) + 'l8 8m0 -8l-8 8', cls: 'xx' }));
        else g.append(s('path', { d: 'M' + X(x.i * 100) + ' ' + (y + 6) + 'L' + X(x.play) + ' ' + (y2 - 7), cls: x.lost ? 'thread lost' : 'thread' }), s('circle', { cx: X(x.play), cy: y2, r: Math.min(5, w / 90), cls: 'dot heard' }));
      });
      pic.replaceChildren(g);
    });
    function draw() {
      redraw();
      const r = get();
      const lost = r.notes.filter((x) => x.lost).length;
      f.say(st.mode === 'tcp' ? plural(lost, 'packet') + ' lost and resent. Every note is there, and the song now runs ' + r.behind + ' ms behind.' + (r.behind > 200 ? ' In a conversation you would start talking over each other.' : '') : plural(r.gaps, 'note') + ' missing for good. The rest are on time.' + (r.gaps > 4 ? ' That is enough holes to ask for a repeat.' : ''), (st.mode === 'tcp' ? r.behind > 200 : r.gaps > 4) ? 'bad' : 'good');
    }
    function play() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (audio) { audio.close(); audio = null; }
      audio = new AC();
      const t0 = audio.currentTime + 0.05;
      get().notes.forEach((x) => {
        if (x.gone) return;
        const o = audio.createOscillator();
        const g = audio.createGain();
        const at = t0 + (x.play / 1000) * 1.6;
        o.type = 'triangle';
        o.frequency.value = 220 * Math.pow(2, steps[x.i] / 12);
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.16, at + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.3);
        o.connect(g).connect(audio.destination);
        o.start(at);
        o.stop(at + 0.32);
      });
    }
    draw();
  };

  /* ---------- telephone ---------- */
  sims.wire = (stage) => {
    const st = { mode: 'reserved', senders: 4, each: 1, seed: 4 };
    const f = UI.frame(stage, {
      title: 'One wire, eight places',
      task: 'One phone call needs one place every moment. The others send files in bursts. Compare the two ways to divide the wire.',
      notice: 'Reserved: the call never waits, and most of the wire is bare. Shared: files finish much sooner and nobody is refused, but the call has to queue behind bursts.',
      reset: () => { Object.assign(st, { mode: 'reserved', senders: 4, each: 1, seed: 4 }); a.set('reserved'); b.set(4); c.set(1); draw(); }
    });
    const a = UI.choice({ label: 'The wire is', options: [{ v: 'reserved', t: 'Reserved in advance' }, { v: 'shared', t: 'Shared as needed' }], value: 'reserved', on: (v) => { st.mode = v; draw(); } });
    const b = UI.slider({ label: 'People sending files', min: 1, max: 8, value: 4, on: (v) => { st.senders = v; draw(); } });
    const c = UI.slider({ label: 'Places reserved for each', min: 1, max: 4, value: 1, on: (v) => { st.each = v; draw(); } });
    const pic = h('div', { cls: 'pic-box' });
    const figs = h('div');
    f.body.append(a, h('div', { cls: 'two' }, b, c), pic, h('ul', { cls: 'key' }, h('li', {}, h('i', { cls: 'sw voice' }), 'The phone call'), h('li', {}, h('i', { cls: 'sw file' }), 'Files'), h('li', { cls: 'kr' }, h('i', { cls: 'sw held' }), 'Reserved, unused'), h('li', {}, h('i', { cls: 'sw free' }), 'Empty')), figs);
    const get = () => M.wire({ mode: st.mode, senders: st.senders, each: st.each, seed: st.seed, ticks: 40 });
    const redraw = fit(pic, (w) => {
      const r = get();
      const T = 40;
      const cw = (w - 2) / T;
      const ch = Math.max(16, Math.min(26, cw * 1.05));
      const H = ch * 8 + 26;
      const g = s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw wire', role: 'img', 'aria-label': 'The wire over 40 moments. ' + Math.round(r.used * 100) + ' percent of it is used.' });
      r.grid.forEach((row, t) => row.forEach((v, k) => g.append(s('rect', { x: (1 + t * cw).toFixed(2), y: k * ch, width: (cw - 1.4).toFixed(2), height: ch - 2, cls: v === 0 ? 'voice' : v > 0 ? 'file f' + (v % 3) : v === -2 ? 'held' : 'free' }))));
      g.append(s('text', { x: 1, y: H - 5 }, 'earlier'), s('text', { x: w - 1, y: H - 5, 'text-anchor': 'end' }, 'later'));
      pic.replaceChildren(g);
    });
    function draw() {
      redraw();
      const r = get();
      c.hidden = st.mode === 'shared';
      figs.replaceChildren(UI.figures([['Wire in use', Math.round(r.used * 100) + '%'], ['Longest wait for the call', plural(r.voiceMax, 'tick'), r.voiceMax ? 'bad' : ''], ['A file takes, on average', r.fileAvg ? plural(Math.round(r.fileAvg), 'tick') : 'no files'], ['Turned away', r.refused, r.refused ? 'bad' : '']]));
      f.say(st.mode === 'reserved' ? (r.refused ? plural(r.refused, 'sender') + ' couldn’t get a line at all. The places were promised to others, busy or not.' : st.each === 1 ? 'Everyone fits. Files crawl through one place each while the rest of the wire sits idle.' : 'Bigger reservations make files quicker and leave less room for anyone else.') : r.voiceMax ? 'No one is turned away and files fly. The call was held up by ' + plural(r.voiceMax, 'tick') + ' at the worst moment.' : 'With this little traffic, sharing costs the call nothing. Add senders.', r.refused || r.voiceMax > 1 ? 'bad' : '');
    }
    draw();
  };
})();
