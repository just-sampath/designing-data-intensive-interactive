/* Rooms about time: clock gallery, guest book, observatory, bedroom. */
(function () {
  'use strict';
  const { h, s, UI, fit, n1, sims } = window.Core;
  const M = window.Models;
  const svg = (w, H, label) => s('svg', { viewBox: '0 0 ' + w + ' ' + H, width: w, height: H, cls: 'draw', role: 'img', 'aria-label': label });
  const secs = (v) => { const a = Math.abs(v); return a >= 172800 ? n1(v / 86400) + ' days' : a >= 7200 ? n1(v / 3600) + ' hours' : a >= 120 ? n1(v / 60) + ' minutes' : a >= 1 ? n1(v) + ' s' : a >= 0.001 ? n1(v * 1000) + ' ms' : n1(v * 1e6) + ' µs'; };

  /* ---------- clock gallery ---------- */
  sims.sorter = (stage) => {
    /* [what the line is for, the code, 1 when the clock is right, why] */
    const cards = [
      ['Log how long an export took.', 'start = calendar_now()\nexport(rows)\nlog(calendar_now() - start)', 0, 'If the calendar clock is corrected during the export, the log gets nonsense, perhaps even a negative number. Read the stopwatch both times.'],
      ['Suspect a room that has been quiet for 3 seconds.', '# last_heard = stopwatch_now(), saved here when its note came in\nif stopwatch_now() - last_heard > 3 s:\n    suspect(room)', 1, 'Both readings come from this machine’s stopwatch, so no correction can set off a false alarm.'],
      ['Record when a guest signed in, for the yearly report.', 'visit.at = stopwatch_now()', 0, 'Next year somebody will read “402,117 seconds”, counted from a restart they know nothing about. This needs the calendar.'],
      ['Open the ticket sale at noon on every server.', 'if calendar_now() >= sale.opens_at:\n    open_sale()', 1, 'The servers share a moment, so it has to be the calendar. They will open a few milliseconds apart, and here nobody minds.'],
      ['Measure the trip of a note from the library.', '# running in the kitchen; the library filled in sent_at\ntrip = calendar_now() - note.sent_at', 0, 'Two machines, two clocks. You measure the trip plus the difference between the clocks, and it can come out below zero. Send the note back and time the round trip on one machine.'],
      ['Wait half a second before trying again.', 'retry_at = stopwatch_now() + 0.5 s', 1, 'It is a length of time and stays on this machine. The stopwatch is made for it.'],
      ['Find out which of two servers saw a guest first.', 'first = min(a.stopwatch_at_visit,\n            b.stopwatch_at_visit)', 0, 'Each stopwatch started from its own zero, so the smaller number says nothing. Calendar time would at least be close. For certainty you need a different idea, and that waits in the next room.']
    ];
    let queue;
    let clean;
    let missed;
    let solved;
    const f = UI.frame(stage, {
      title: 'Seven lines in review',
      task: 'Decide whether each line reads the right clock. One you miss comes round again.',
      notice: 'Nothing in the code looks odd when the clock is wrong. You only see it by asking who will read the number, and what it will be compared with.',
      reset: () => { fresh(); draw(); f.say('Seven lines to review.'); }
    });
    const card = h('div', { cls: 'casecard' });
    const box = h('div', { cls: 'code' });
    const row = h('div', { cls: 'row' });
    f.body.append(card, box, row);
    const next = UI.btn('Next line', () => { queue.shift(); solved = false; draw(); f.say(queue.length + (queue.length === 1 ? ' line' : ' lines') + ' to go.'); const b = row.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 'warm');
    function fresh() { queue = cards.map((_, i) => i); clean = 0; missed = new Set(); solved = false; }
    function answer(v) {
      const i = queue[0];
      const c = cards[i];
      const ok = v === c[2];
      solved = true;
      if (ok) { if (!missed.has(i)) clean++; } else { missed.add(i); queue.push(i); }
      draw();
      const over = queue.length === 1;
      f.say('<p><b>' + (ok ? 'Agreed.' : c[2] ? 'This line is fine.' : 'This one is a bug.') + '</b> ' + c[3] + '</p>' + (over ? '<p>All seven reviewed, ' + clean + ' right the first time.</p>' : ''), ok ? 'good' : 'bad');
      if (!over) next.focus({ preventScroll: true });
    }
    function draw() {
      const c = cards[queue[0]];
      card.replaceChildren(h('p', { cls: 'cnt' }, missed.has(queue[0]) && !solved ? 'Back again' : 'The line should…'), h('p', { cls: 'big' }, c[0]));
      box.replaceChildren(h('pre', { tabindex: 0, 'aria-label': 'Code under review' }, h('code', {}, c[1])));
      row.replaceChildren(...(!solved ? [UI.btn('Right clock', () => answer(1), 'line'), UI.btn('Wrong clock', () => answer(0), 'line')] : queue.length > 1 ? [next] : []));
    }
    fresh();
    draw();
    f.say('Seven lines to review.');
  };

  sims.kettle = (stage) => {
    const st = { kind: 'none', real: 6 };
    const kinds = [['none', 'Nothing odd'], ['back', 'Set back 9 s'], ['fwd', 'Set forward 7 s'], ['leap', 'Leap second'], ['dst', 'Summer time starts'], ['slew', 'NTP slews the clock']];
    const f = UI.frame(stage, {
      title: 'How long did the kettle take?',
      task: 'Choose what happens to the clock while the kettle boils. Try a short boil with the clock set back.',
      notice: 'The stopwatch is right in every case but one, and there it is out by a twentieth of a percent. The wall clock can even say the kettle boiled before you filled it.',
      reset: () => { st.kind = 'none'; st.real = 6; a.set('none'); b.set(6); draw(); }
    });
    const a = UI.choice({ label: 'While it boils', cls: 'grid', options: kinds.map(([v, t]) => ({ v, t })), value: 'none', on: (v) => { st.kind = v; draw(); } });
    const b = UI.slider({ label: 'How long it really takes', min: 2, max: 240, value: 6, fmt: (v) => v + ' s', on: (v) => { st.real = v; draw(); } });
    const pair = h('div', { cls: 'two dials' });
    f.body.append(a, b, pair);
    const stamp = (t) => { const p = (v) => String(Math.floor(v)).padStart(2, '0'); const d = (82805 + t + 86400) % 86400; const ms = Math.round((d % 1) * 1000); return p(d / 3600) + ':' + p((d % 3600) / 60) + ':' + p(d % 60) + (ms ? '.' + String(ms).padStart(3, '0') : ''); };
    const dur = (v) => (Math.round(v * 1000) / 1000).toLocaleString('en-GB', { maximumFractionDigits: 3 }).replace('-', '−') + ' s';
    const face = (t) => { const d = 82805 + t; const c = window.Art.clockFace(40, 40, 32, (d / 3600) % 12, (d % 3600) / 60); return h('span', { html: '<svg viewBox="0 0 80 80" class="dial" aria-hidden="true"><g class="pv">' + c.v + '</g><g class="po still">' + c.o + '</g></svg>' }); };
    const watch = (t) => { const g = (t % 60) / 60 * 6.283; return h('span', { html: '<svg viewBox="0 0 80 80" class="dial" aria-hidden="true"><g class="pv"><rect x="35" y="1" width="10" height="8" class="v"/><circle cx="40" cy="44" r="33" class="v"/><circle cx="40" cy="44" r="28" class="k"/><path d="M40 16v4M68 44h-4M40 72v-4M12 44h4" class="s"/></g><g class="po still"><path d="M40 44L' + (40 + 23 * Math.sin(g)).toFixed(1) + ' ' + (44 - 23 * Math.cos(g)).toFixed(1) + '" class="t"/></g></svg>' }); };
    const box = (name, first, last, d, faces, ok) => {
      const line = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
      return h('div', { cls: 'dialbox' + (ok ? '' : ' off') }, h('b', {}, name), h('span', { cls: 'faces' }, faces), h('dl', {}, line('Start', first), line('End', last), line('End minus start', d)));
    };
    function draw() {
      const r = M.kettle(st.kind, st.real);
      const right = (v) => Math.abs(v - st.real) < 0.2;
      pair.replaceChildren(
        box('Time-of-day clock', stamp(0), stamp(r.wall), dur(r.wall), [face(0), face(r.wall)], right(r.wall)),
        box('Monotonic clock', '402,117.25', (402117.25 + r.mono).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 3 }), dur(r.mono), [watch(0), watch(r.mono)], right(r.mono)));
      const text = {
        none: 'Both agree. This is the test you ran on your laptop.',
        back: r.wall < 0 ? 'The time-of-day clock says the kettle boiled ' + dur(-r.wall) + ' before you filled it. Any code that expects a positive number is about to misbehave.' : 'NTP found the clock 9 seconds fast and yanked it back. Your duration is 9 seconds short.',
        fwd: 'NTP found the clock 7 seconds slow and pushed it forward. Any timeout based on it has just fired early.',
        leap: 'The last minute of the day had an extra second, and the clock showed one second twice. You lost it.',
        dst: 'You used local time, so the kettle took over an hour. In UTC this doesn’t happen.',
        slew: 'The clock was a hair slow, so NTP let it run 0.05% fast until it caught up. No jump, and an error too small to matter here. The monotonic clock feels this one as well.'
      }[st.kind];
      f.say(text, right(r.wall) ? 'good' : 'bad');
    }
    draw();
  };

  sims.drift = (stage) => {
    const gaps = [30, 60, 600, 3600, 21600, 86400];
    const st = { ppm: 100, gap: 3, cut: false };
    const f = UI.frame(stage, {
      title: 'How far does it wander?',
      task: 'Set how bad the quartz is and how often it is corrected. Then block NTP.',
      notice: 'While it is corrected the error is a saw blade: it grows, then drops. With NTP blocked it only grows, and nothing on the machine complains.',
      reset: () => { Object.assign(st, { ppm: 100, gap: 3, cut: false }); a.set(100); b.set(3); c.set(false); draw(); }
    });
    const a = UI.slider({ label: 'Quartz error', min: 5, max: 200, step: 5, value: 100, fmt: (v) => v + ' ppm', on: (v) => { st.ppm = v; draw(); } });
    const b = UI.slider({ label: 'Corrected every', min: 0, max: 5, value: 3, fmt: (v) => ['30 s', 'minute', '10 minutes', 'hour', '6 hours', 'day'][v], on: (v) => { st.gap = v; draw(); } });
    const c = UI.check('A firewall rule blocks NTP', false, (v) => { st.cut = v; draw(); });
    const pic = h('div', { cls: 'pic-box' });
    const figs = h('div');
    f.body.append(h('div', { cls: 'two' }, a, b), c, pic, figs);
    const redraw = fit(pic, (w) => {
      const H = 180;
      const g = svg(w, H, st.cut ? 'Error grows without stopping after NTP is blocked.' : 'Error grows between corrections and drops at each one.');
      const X = (k) => 12 + (w - 24) * (k / 8);
      const stop = 3;
      const top = st.cut ? 6 : 1.25;
      const Y = (v) => H - 34 - (H - 60) * (v / top);
      let d = 'M' + X(0) + ' ' + Y(0);
      for (let k = 0; k < 8; k++) {
        if (st.cut && k >= stop) { d += 'L' + X(8) + ' ' + Y(8 - stop); break; }
        d += 'L' + X(k + 1) + ' ' + Y(1) + 'L' + X(k + 1) + ' ' + Y(0);
      }
      g.append(s('path', { d: 'M12 ' + Y(0) + 'H' + (w - 12), cls: 'rail' }), s('path', { d, cls: 'learned' }));
      for (let k = 1; k <= 8; k++) if (!(st.cut && k > stop)) g.append(s('circle', { cx: X(k), cy: Y(0), r: 5, cls: 'send' }));
      if (st.cut) g.append(s('path', { d: 'M' + X(stop) + ' 16V' + Y(0), cls: 'cutline' }), s('text', { x: X(stop) + 8, y: 26 }, 'blocked'));
      g.append(s('text', { x: 12, y: H - 10 }, 'Error over time. Dots are corrections.'));
      pic.replaceChildren(g);
    });
    function draw() {
      redraw();
      const e = M.driftError(st.ppm, gaps[st.gap]);
      figs.replaceChildren(UI.figures(st.cut ? [['After an hour', secs(M.driftError(st.ppm, 3600))], ['After a day', secs(M.driftError(st.ppm, 86400))], ['After 90 days', secs(M.driftError(st.ppm, 90 * 86400)), 'bad']] : [['Worst error between corrections', secs(e)], ['Two such machines can differ by', secs(2 * e)]]));
      f.say(st.cut ? 'No alarm, no error message. Everything seems to work, and every timestamp this machine writes is a little more wrong than the last.' : 'That is ' + st.ppm + ' millionths of the time between corrections. The network adds its own error on top.', st.cut ? 'bad' : '');
    }
    draw();
  };

  sims.asktime = (stage) => {
    const st = { out: 20, back: 20 };
    const off = 300;
    const f = UI.frame(stage, {
      title: 'Asking the church clock',
      task: 'Your clock is really 300 ms slow. Change how long the trip takes each way.',
      notice: 'Slow trips are fine if both ways are equally slow. Uneven trips leave an error of half the difference, and you never find out.',
      reset: () => { st.out = 20; st.back = 20; a.set(20); b.set(20); draw(); }
    });
    const a = UI.slider({ label: 'Trip there', min: 1, max: 400, value: 20, fmt: (v) => v + ' ms', on: (v) => { st.out = v; draw(); } });
    const b = UI.slider({ label: 'Trip back', min: 1, max: 400, value: 20, fmt: (v) => v + ' ms', on: (v) => { st.back = v; draw(); } });
    const pic = h('div', { cls: 'pic-box' });
    const figs = h('div');
    f.body.append(h('div', { cls: 'two' }, a, b), pic, figs);
    const redraw = fit(pic, (w) => {
      const H = 170;
      const g = svg(w, H, 'You ask, the church answers. The trip there takes ' + st.out + ' and the trip back ' + st.back + ' milliseconds.');
      const X = (t) => 16 + (w - 32) * (t / Math.max(240, (st.out + st.back) * 1.15));
      const half = (st.out + st.back) / 2;
      g.append(s('text', { x: 16, y: 20 }, 'Church clock'), s('text', { x: 16, y: H - 8 }, 'You'), s('path', { d: 'M16 40H' + (w - 16) + 'M16 128H' + (w - 16), cls: 'rail' }), s('path', { d: 'M' + X(0) + ' 128L' + X(st.out) + ' 40L' + X(st.out + st.back) + ' 128', cls: 'msg' }), s('circle', { cx: X(st.out), cy: 40, r: 7, cls: 'send' }), s('path', { d: 'M' + X(half) + ' 32V136', cls: 'guessline' }), s('text', { x: X(half) > w * 0.55 ? X(half) - 8 : X(half) + 8, y: 90, 'text-anchor': X(half) > w * 0.55 ? 'end' : 'start', cls: 'halo' }, 'you assume it answered here'));
      pic.replaceChildren(g);
    });
    function draw() {
      redraw();
      const r = M.askTime(off, st.out, st.back);
      figs.replaceChildren(UI.figures([['Correction you make', '+' + n1(r.guess) + ' ms'], ['Clock is now wrong by', n1(Math.abs(r.error)) + ' ms', Math.abs(r.error) > 25 ? 'bad' : ''], ['All you can promise', '± ' + n1(r.bound) + ' ms']]));
      f.say(Math.abs(r.error) < 1 ? 'Even trips, perfect answer. But you can’t see that they were even. The promise is half the round trip.' : 'The answer came back ' + (st.out > st.back ? 'faster' : 'slower') + ' than your question went out. Your clock is now ' + n1(Math.abs(r.error)) + ' ms ' + (r.error < 0 ? 'slow' : 'fast') + ' and you believe it’s right.', Math.abs(r.error) > 25 ? 'bad' : '');
    }
    draw();
  };

  /* ---------- guest book ---------- */
  sims.guestbook = (stage) => {
    const st = { t: [200, 420], skew: -300, rule: 'wall' };
    const text = ['“Dinner at seven”', '“Dinner at eight”'];
    const where = ['library', 'kitchen'];
    const f = UI.frame(stage, {
      title: 'Which entry survives?',
      task: 'Drag the two entries along the evening, set the kitchen’s clock, then try each rule. News takes 60 ms to travel.',
      notice: 'With wall clocks, a correction can lose to the thing it corrects. The two counting rules never do that. Only the last rule tells you when two entries were written without knowing of each other.',
      reset: () => { st.t = [200, 420]; st.skew = -300; st.rule = 'wall'; a.set(-300); b.set('wall'); move.forEach((m, i) => m.set(st.t[i])); draw(); }
    });
    const a = UI.slider({ label: 'Kitchen clock', min: -400, max: 400, step: 20, value: -300, fmt: (v) => (v === 0 ? 'exact' : Math.abs(v) + ' ms ' + (v < 0 ? 'slow' : 'fast')), on: (v) => { st.skew = v; draw(); } });
    const b = UI.choice({ label: 'Keep the entry with', options: [{ v: 'wall', t: 'the later clock time (LWW)' }, { v: 'bump', t: 'a time above any it has read' }, { v: 'lamport', t: 'the higher count' }, { v: 'vector', t: 'a record of who saw what' }], value: 'wall', on: (v) => { st.rule = v; draw(); } });
    const pic = h('div', { cls: 'pad slide' });
    const page = h('div', { cls: 'gbook' });
    const move = where.map((n, i) => UI.slider({ label: 'The ' + n + ' writes at', min: 0, max: 900, step: 10, value: st.t[i], fmt: (v) => v + ' ms', on: (v) => { st.t[i] = v; draw(); } }));
    f.body.append(a, b, pic, h('div', { cls: 'two' }, move), page);
    let W = 0;
    const X = (t) => 18 + (W - 36) * (t / 1000);
    const result = () => {
      const order = st.t[0] <= st.t[1] ? [0, 1] : [1, 0];
      return M.guestBook(order.map((i) => ({ t: st.t[i], room: i })), [0, st.skew], 60, st.rule);
    };
    const redraw = fit(pic, (w) => {
      W = w;
      const H = 200;
      const r = result();
      const g = svg(w, H, r.writes.map((x) => 'The ' + where[x.room] + ' writes at ' + x.t + ' and stamps it ' + x.stamp).join('. '));
      const Y = [62, 142];
      g.append(s('text', { x: 18, y: 22 }, 'Library'), s('text', { x: 18, y: H - 8 }, 'Kitchen'), s('path', { d: 'M18 62H' + (w - 18) + 'M18 142H' + (w - 18), cls: 'rail' }));
      r.writes.forEach((x) => g.append(s('path', { d: 'M' + X(x.t) + ' ' + Y[x.room] + 'L' + X(x.t + 60) + ' ' + Y[1 - x.room], cls: 'msg' })));
      r.writes.forEach((x) => {
        const kept = r.kept.includes(x);
        const label = st.rule === 'vector' ? 'saw ' + (x.before.size ? 'the other' : 'nothing') : (st.rule === 'lamport' ? 'count ' : 'stamp ') + x.stamp;
        const px = X(x.t);
        g.append(s('circle', { cx: px, cy: Y[x.room], r: 13, cls: kept ? 'send' : 'lostdot' }), s('text', { x: M.clamp(px, 110, w - 60), y: x.room === 0 ? 40 : 172, 'text-anchor': 'middle', cls: 'halo' }, label));
      });
      pic.replaceChildren(g);
    });
    let held = -1;
    const at = (e) => { const q = pic.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
    pic.addEventListener('pointerdown', (e) => { const [x, y] = at(e); const i = y < 102 ? 0 : 1; if (Math.abs(x - X(st.t[i])) < 60) { held = i; pic.setPointerCapture(e.pointerId); } });
    pic.addEventListener('pointermove', (e) => { if (held < 0) return; const [x] = at(e); st.t[held] = Math.round(M.clamp(((x - 18) / (W - 36)) * 1000, 0, 900) / 10) * 10; move[held].set(st.t[held]); draw(); });
    ['pointerup', 'pointercancel'].forEach((n) => pic.addEventListener(n, () => { held = -1; }));
    function draw() {
      redraw();
      const r = result();
      page.replaceChildren(h('b', {}, 'The page everyone sees'), ...r.writes.map((x) => { const kept = r.kept.includes(x); return h('p', { cls: kept ? 'kept' : 'struck' }, h('q', {}, text[x.room] + ', from the ' + where[x.room]), h('span', {}, kept ? 'kept' : 'thrown away')); }));
      const later = r.writes[1];
      const knew = later.before.has(0);
      let say;
      let bad = false;
      if (r.kept.length === 2) say = 'Neither had seen the other, so both are kept and someone must decide. No guessing, nothing lost.';
      else if (r.wronged.length) { bad = true; say = 'Wrong entry. The ' + where[later.room] + ' had read the first entry and was correcting it, but its stamp was lower. The correction is gone, and nobody was told.'; }
      else if (knew) say = 'Right. The later entry was a reply to the first, and it was kept.' + (st.rule === 'bump' ? ' It cost an extra read to learn the first stamp.' : '');
      else { bad = true; say = 'These two were concurrent: neither writer had seen the other. This rule keeps one and drops the other without telling you there was a choice.'; }
      f.say(say, bad ? 'bad' : 'good');
    }
    draw();
  };

  /* ---------- observatory ---------- */
  sims.fog = (stage) => {
    const src = [0.1, 1, 5, 20];
    const st = { src: 1, trip: 30, since: 300, ppm: 100, gap: 40 };
    const f = UI.frame(stage, {
      title: 'Two readings in the fog',
      task: 'Two events happen on two machines. Make the fog thin enough to be sure which was first.',
      notice: 'The trip to the time server is usually the biggest part. After that, it’s how long ago you last asked.',
      reset: () => { Object.assign(st, { src: 1, trip: 30, since: 300, gap: 40 }); a.set(1); b.set(30); c.set(5); d.set(40); draw(); }
    });
    const a = UI.slider({ label: 'Time source is good to', min: 0, max: 3, value: 1, fmt: (v) => '± ' + src[v] + ' ms', on: (v) => { st.src = v; draw(); } });
    const b = UI.slider({ label: 'Round trip to ask it', min: 0, max: 200, value: 30, fmt: (v) => v + ' ms', on: (v) => { st.trip = v; draw(); } });
    const c = UI.slider({ label: 'Last asked', min: 0, max: 60, value: 5, fmt: (v) => (v ? v + ' min ago' : 'just now'), on: (v) => { st.since = v * 60; draw(); } });
    const d = UI.slider({ label: 'Second event is later by', min: 2, max: 300, step: 2, value: 40, fmt: (v) => v + ' ms', on: (v) => { st.gap = v; draw(); } });
    const pic = h('div', { cls: 'pic-box' });
    const figs = h('div');
    f.body.append(h('div', { cls: 'two' }, a, b, c, d), pic, figs);
    const width = () => M.fogWidth({ source: src[st.src], trip: st.trip, ppm: st.ppm, since: st.since });
    const redraw = fit(pic, (w) => {
      const H = 178;
      const e = width();
      const lo = -e - 12;
      const hi = st.gap + e + 12;
      const X = (v) => 12 + (w - 24) * ((v - lo) / (hi - lo));
      const g = svg(w, H, 'Two ranges, each ' + n1(2 * e) + ' milliseconds wide, ' + (2 * e < st.gap ? 'not touching' : 'overlapping'));
      [[0, 26, 'First'], [st.gap, 98, 'Second']].forEach(([t, y, n]) => g.append(s('rect', { x: X(t - e), y, width: Math.max(3, X(t + e) - X(t - e)), height: 44, cls: 'band' }), s('path', { d: 'M' + X(t) + ' ' + y + 'v44', cls: 'truth' }), s('text', { x: M.clamp(X(t), 40, w - 40), y: y - 7, 'text-anchor': 'middle', cls: 'halo' }, n)));
      if (2 * e >= st.gap) g.append(s('rect', { x: X(st.gap - e), y: 26, width: Math.max(2, X(e) - X(st.gap - e)), height: 116, cls: 'clash' }));
      g.append(s('path', { d: 'M12 152H' + (w - 12), cls: 'rail' }), s('text', { x: 12, y: H - 6 }, 'time, black line: when it really happened'));
      pic.replaceChildren(g);
    });
    function draw() {
      redraw();
      const e = width();
      figs.replaceChildren(UI.figures([['Each reading is good to', '± ' + n1(e) + ' ms'], ['From the source', n1(src[st.src]) + ' ms'], ['From the trip', n1(st.trip / 2) + ' ms'], ['From drift since', n1(M.driftError(st.ppm, st.since) * 1000) + ' ms']]));
      f.say(2 * e < st.gap ? 'The ranges don’t touch. The first event came first, whatever the clocks’ faults.' : 'The ranges overlap. Either event could have been first, and the timestamps can’t settle it.', 2 * e < st.gap ? 'good' : 'bad');
    }
    draw();
  };

  sims.commit = (stage) => {
    const st = { eps: 7, wait: false, seed: 2 };
    const f = UI.frame(stage, {
      title: 'Commit, wait, show',
      task: 'Each line joins a write to a second write that had read it. Arrows should point right: later write, later stamp. Turn the wait on.',
      notice: 'With the wait on, no pair is ever out of order, however thick the fog. Thicker fog only makes everyone wait longer.',
      reset: () => { Object.assign(st, { eps: 7, wait: false, seed: 2 }); a.set(7); b.set(false); draw(); }
    });
    const a = UI.slider({ label: 'Clock uncertainty', min: 1, max: 40, value: 7, fmt: (v) => '± ' + v + ' ms', on: (v) => { st.eps = v; draw(); } });
    const b = UI.check('Wait out the uncertainty before showing a write', false, (v) => { st.wait = v; draw(); });
    const pic = h('div', { cls: 'pic-box' });
    const figs = h('div');
    f.body.append(a, h('div', { cls: 'row' }, b, UI.btn('Another set', () => { st.seed++; draw(); }, 'line')), pic, figs);
    const get = (n) => M.commitWait({ seed: st.seed, trials: n, eps: st.eps, wait: st.wait });
    const redraw = fit(pic, (w) => {
      const n = 12;
      const H = 34 + n * 15;
      const r = get(n);
      const max = Math.max(...r.rows.map((x) => Math.max(x.sA, x.sB))) + 1;
      const X = (v) => 16 + (w - 32) * (v / max);
      const g = svg(w, H, r.wrong + ' of 12 pairs have stamps in the wrong order.');
      r.rows.forEach((x, i) => { const y = 14 + i * 15; g.append(s('path', { d: 'M' + X(x.sA) + ' ' + y + 'L' + X(x.sB) + ' ' + y, cls: x.bad ? 'pair bad' : 'pair' }), s('circle', { cx: X(x.sA), cy: y, r: 3.8, cls: 'dot' }), s('path', { d: 'M' + X(x.sB) + ' ' + (y - 6) + (x.bad ? 'l-9 6l9 6Z' : 'l9 6l-9 6Z'), cls: x.bad ? 'dot bad' : 'dot' })); });
      g.append(s('text', { x: 14, y: H - 5 }, 'dot: a write'), s('text', { x: w - 14, y: H - 5, 'text-anchor': 'end' }, 'arrow: one that read it'));
      pic.replaceChildren(g);
    });
    function draw() {
      redraw();
      const r = get(4000);
      figs.replaceChildren(UI.figures([['Wrong order, in 4,000 pairs', r.wrong.toLocaleString('en-GB'), r.wrong ? 'bad' : ''], ['Extra wait for each write', r.cost + ' ms']]));
      f.say(st.wait ? 'Every reader’s stamp is now safely later. The price is ' + r.cost + ' ms on every write, the full width of the range.' : 'Orange pairs are out of order: a snapshot taken between the two stamps would include the later write and miss the one it was based on.', r.wrong ? 'bad' : 'good');
    }
    draw();
  };

  /* ---------- bedroom ---------- */
  sims.lease = (stage) => {
    const base = { sleepAt: 2, sleep: 0, work: 8, clock: 'wall', skew: 0 };
    const st = { ...base };
    const lines = ['lease = cabinet.take("ledger key", 20 s)', 'total = count_the_silver()', 'if now() >= lease.ends_at: stop()', 'ledger.write(total)'];
    const f = UI.frame(stage, {
      title: 'Latch counts the silver',
      task: 'Pick a gap for him to fall asleep in, then lengthen the nap. Next, take the nap away, make the count long and his clock slow. Then give him the stopwatch.',
      notice: 'With an honest clock, anything that delays him before the check is caught. A nap after the check never is, with any clock. A second check would only move the gap.',
      reset: () => { Object.assign(st, base); b.set(0); c.set('wall'); d.set(0); e.set(8); draw(); }
    });
    const code = h('div', { cls: 'code' });
    const b = UI.slider({ label: 'He sleeps for', min: 0, max: 40, value: 0, fmt: (v) => (v ? v + ' s' : 'no nap'), on: (v) => { st.sleep = v; draw(); } });
    const c = UI.choice({ label: 'He checks against', options: [{ v: 'wall', t: 'His wall clock' }, { v: 'mono', t: 'A stopwatch (monotonic)' }], value: 'wall', on: (v) => { st.clock = v; draw(); } });
    const d = UI.slider({ label: 'His wall clock is slow by', min: 0, max: 20, value: 0, fmt: (v) => v + ' s', on: (v) => { st.skew = v; draw(); } });
    const e = UI.slider({ label: 'Counting the silver takes', min: 2, max: 30, value: 8, fmt: (v) => v + ' s', on: (v) => { st.work = v; draw(); } });
    const pic = h('div', { cls: 'pic-box' });
    f.body.append(h('div', { cls: 'two' }, h('div', { cls: 'stack' }, code, pic), h('div', { cls: 'stack' }, b, e, c, d)));
    const get = () => M.leaseJob(st);
    const redraw = fit(pic, (w) => {
      const r = get();
      const H = 196;
      const span = Math.max(28, r.t + 6);
      const X = (t) => 12 + (w - 24) * (t / span);
      const g = svg(w, H, 'The lease ends at 20 seconds. ' + (r.wrote === null ? 'Latch did not write.' : 'Latch wrote at ' + n1(r.wrote) + ' seconds.'));
      const bar = (y, a1, a2, cls, label) => { if (label) g.append(s('text', { x: 12, y: y - 6 }, label)); g.append(s('rect', { x: X(a1), y, width: Math.max(0, X(Math.min(span, a2)) - X(a1)), height: 22, cls })); };
      bar(24, 0, r.expires, 'has', 'Truth: his lease, then anyone’s');
      g.append(s('rect', { x: X(r.expires), y: 24, width: X(span) - X(r.expires), height: 22, cls: 'free2' }));
      bar(80, 0, r.believed, 'thinks', 'Latch’s belief: “I hold the key”');
      bar(136, r.work[0], r.work[1], 'awake', 'Latch’s evening: counting' + (r.asleep ? ', sleeping' : ''));
      if (r.asleep) g.append(s('rect', { x: X(r.asleep[0]), y: 136, width: Math.max(1, X(r.asleep[1]) - X(r.asleep[0])), height: 22, cls: 'nap' }), X(r.asleep[1]) - X(r.asleep[0]) > 52 ? s('text', { x: (X(r.asleep[0]) + X(r.asleep[1])) / 2, y: 152, 'text-anchor': 'middle', cls: 'halo' }, 'asleep') : null);
      if (r.wrote !== null) g.append(s('path', { d: ['22V50', '78V106', '134V166'].map((v) => 'M' + X(r.wrote) + ' ' + v).join(''), cls: r.safe ? 'wline' : 'wline bad' }), s('text', { x: M.clamp(X(r.wrote), 36, w - 36), y: 184, 'text-anchor': 'middle' }, 'writes'));
      pic.replaceChildren(g);
    });
    function draw() {
      d.hidden = st.clock === 'mono';
      code.replaceChildren(...lines.flatMap((t, i) => {
        const row = [h('pre', {}, h('code', {}, t))];
        if (i < 3) row.push(h('button', { type: 'button', cls: 'gap' + (st.sleepAt === i ? ' on' : ''), 'aria-pressed': String(st.sleepAt === i), onclick: () => { st.sleepAt = i; if (!st.sleep) { st.sleep = 15; b.set(15); } draw(); code.querySelectorAll('.gap')[i].focus(); } }, st.sleepAt === i ? (st.sleep ? 'asleep here for ' + st.sleep + ' s' : 'no nap yet') : 'fall asleep here'));
        return row;
      }));
      redraw();
      const r = get();
      const lateCheck = r.checked >= r.expires;
      f.say(r.wrote === null ? 'At ' + n1(r.checked) + ' s he looked at the time, saw that the lease was over, and stopped. The count is wasted and nothing is harmed.'
        : !r.safe ? 'He wrote at ' + n1(r.wrote) + ' s. The lease ended at 20 s, and Hinge may already hold the key. ' + (lateCheck ? 'His clock is slow, so the check told him all was well.' : 'The check had passed before he dozed off.')
          : (st.sleep ? 'He napped, and still finished in time. The lease outlived it.' : 'Awake and on time. He wrote at ' + n1(r.wrote) + ' s, with the lease still good.'), r.safe ? 'good' : 'bad');
    }
    draw();
  };

  sims.naps = (stage) => {
    /* [name, what you would have seen] */
    const why = {
      gc: ['The program’s own memory cleaning', 'the collector’s log would have a line for that moment'],
      lock: ['A crowd at one lock', 'most threads would be standing at the same line of code'],
      disk: ['A read from a slow disk', 'one thread would be held up by a file, and the others would carry on'],
      swap: ['Memory moved out to disk', 'free memory would be close to zero and the disk busy all the time'],
      steal: ['A neighbour using the processor', 'steal time would be high'],
      vm: ['The whole virtual machine frozen', 'every process on the machine would have the same gap'],
      stop: ['Somebody stopped the process', 'the process would be listed as stopped, for as long as it takes somebody to resume it'],
      lid: ['The device went to sleep', 'it would be somebody’s phone or laptop, gone for as long as they like']
    };
    /* [the report, the cause, the other suspects, explanation, what helps, rough range in seconds] */
    const list = [
      ['Every request on one server froze for 1.8 seconds. The garbage collector’s log has a line at that moment: 1,790 ms.', 'gc', ['steal', 'disk', 'stop'], 'Some collectors halt every thread while they clear out memory that the program has finished with. Good modern ones need a few milliseconds. Old or badly tuned ones have needed minutes.', 'Tune it, make less garbage, or clean while no request is waiting.', 0.001, 60],
      ['The server has few threads and little to do, yet everything moves in jerks. The monitoring page shows 40% steal time.', 'steal', ['gc', 'lock', 'swap'], 'Your virtual machine was ready to run, and the host gave the processor to someone else’s. The same happens on a smaller scale inside one machine, each time the operating system lets another thread have a turn.', 'Leave headroom, or move to a host with fewer neighbours.', 0.005, 1],
      ['The service has 200 worker threads. A snapshot shows 190 of them on the same line, asking for a database connection.', 'lock', ['steal', 'vm', 'gc'], 'Nearly the whole program was queueing for one shared thing. Extra processor cores won’t shorten that queue, and they can bring more threads to it.', 'Share less, hold it for less time, and measure how long threads wait.', 0.0001, 10],
      ['Somebody ran a huge report on the same server. Free memory fell to nothing, the disk hasn’t been quiet since, and even tiny functions take seconds.', 'swap', ['lock', 'gc', 'stop'], 'Short of memory, the operating system moved some of yours to disk and has to fetch it back at each touch. When it does little else, that is called thrashing.', 'Many teams switch swapping off on servers, so that the worst program is killed and the rest keep going.', 0.005, 300],
      ['The first person to open the PDF export each morning waits almost a second. It is one request, once. After that it is instant.', 'disk', ['steal', 'swap', 'vm'], 'The first use made the runtime load a library, and the “disk” it came from is at the far end of a network. No line of your code mentions a file. In Java, classes are loaded this way.', 'Do the first use yourself at start-up, before customers arrive.', 0.001, 30],
      ['Every process on the server has the same four-second gap in its log. There is no collector line and no steal time. The cloud’s event page says “live migration”.', 'vm', ['stop', 'gc', 'lock'], 'The host copied the running machine to other hardware and held it still for the last part. The more its memory keeps changing, the longer that part takes.', 'Expect it in any cloud. You may or may not be told.', 0.01, 60],
      ['One process has been silent for twenty minutes while others on the machine work normally. The process list marks it “T”. A colleague was “just testing something”.', 'stop', ['vm', 'swap', 'steal'], 'He pressed Ctrl-Z in the wrong window, which sends SIGTSTP, the keyboard’s version of SIGSTOP. The process is still there, holding its memory and its connections, and simply gets no turns until somebody types fg.', 'Do it on purpose in a test cluster. It is the easiest way to see how your system treats a sleeper.', 1, 36000],
      ['Your app reports how long uploads take. One small photo took 7 hours and 12 minutes, and then succeeded.', 'lid', ['swap', 'lock', 'disk'], 'Halfway through, the phone went into a pocket for the night. The program stopped there and picked up in the same line next morning.', 'On other people’s devices, treat every timer as a suggestion.', 10, 36000]
    ];
    let i;
    let solved;
    let tries;
    let right;
    const f = UI.frame(stage, {
      title: 'Who stopped the clock?',
      task: 'Read each report and name what froze the program. A wrong guess tells you what you would have seen instead.',
      notice: 'Every clue comes from outside the program. Inside, the next line simply ran, later than anybody planned.',
      reset: () => { fresh(); draw(); }
    });
    const card = h('div', { cls: 'casecard' });
    const opts = h('div', { cls: 'guess' });
    const after = h('div', { cls: 'napcard' });
    const row = h('div', { cls: 'row' });
    f.body.append(card, opts, after, row);
    const next = UI.btn('Next report', () => { i++; solved = false; tries = 0; draw(); const b = opts.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 'warm');
    const pos = (v) => ((Math.log10(v) + 4) / (Math.log10(36000) + 4)) * 100;
    /* The right answer sits in a different place each time. */
    const suspects = (x, k) => { const a = x[2].slice(); a.splice((k * 3 + 1) % 4, 0, x[1]); return a; };
    function fresh() { i = 0; solved = false; tries = 0; right = 0; }
    function draw() {
      const x = list[i];
      card.replaceChildren(h('p', { cls: 'cnt' }, 'Report ' + (i + 1) + ' of ' + list.length), h('p', { cls: 'big' }, x[0]));
      opts.hidden = solved;
      opts.replaceChildren(...suspects(x, i).map((k) => { const b = UI.btn(why[k][0], () => pick(k, b), 'line'); return b; }));
      after.hidden = !solved;
      after.replaceChildren(h('b', {}, why[x[1]][0]), h('p', {}, x[3]), h('p', {}, h('b', {}, 'What helps. '), x[4]), h('p', {}, 'How long it can last, by our own rough estimate:'), h('div', { cls: 'scale', role: 'img', 'aria-label': 'Roughly ' + secs(x[5]) + ' to ' + secs(x[6]) }, h('i', { style: 'left:' + pos(x[5]) + '%;right:' + (100 - pos(x[6])) + '%' })), h('div', { cls: 'scale-l', 'aria-hidden': 'true' }, ['1 ms', '1 s', '1 min', '1 h'].map((t, k) => h('span', { style: 'left:' + pos([0.001, 1, 60, 3600][k]) + '%' }, t))));
      row.replaceChildren(solved && i < list.length - 1 ? next : '');
      if (!solved) f.say('Four suspects.');
    }
    function pick(k, b) {
      const x = list[i];
      tries++;
      if (k !== x[1]) { b.disabled = true; f.say('<p><b>Not this one.</b> In that case ' + why[k][1] + '.</p>', 'bad'); return; }
      solved = true;
      if (tries === 1) right++;
      draw();
      f.say('<p><b>Yes.</b>' + (i === list.length - 1 ? ' That was the last report: ' + right + ' of ' + list.length + ' on the first try. You can make each cause rarer or shorter. On an ordinary server you can’t rule them all out.' : '') + '</p>', 'good');
      if (i < list.length - 1) next.focus({ preventScroll: true });
    }
    fresh();
    draw();
  };

  sims.cleaning = (stage) => {
    const st = { pause: 200, drain: false };
    const f = UI.frame(stage, {
      title: 'Clean while nobody waits',
      task: 'Three servers share the work and take turns to stop for cleaning. Turn on the warning.',
      notice: 'The typical request hardly changes. The slowest ones improve enormously, because they were the ones stuck behind a cleaning server.',
      reset: () => { st.pause = 200; st.drain = false; a.set(200); b.set(false); draw(); }
    });
    const a = UI.slider({ label: 'Cleaning takes', min: 10, max: 500, step: 10, value: 200, fmt: (v) => v + ' ms', on: (v) => { st.pause = v; draw(); } });
    const b = UI.check('Servers warn before cleaning, and new work goes elsewhere', false, (v) => { st.drain = v; draw(); });
    const bars = h('div', { cls: 'hbars' });
    f.body.append(a, b, bars);
    function draw() {
      const now = M.cleaning(3, st.drain, st.pause);
      const max = Math.max(60, M.cleaning(3, false, st.pause).max);
      bars.replaceChildren(...[['Typical request', now.p50], ['Slowest 1 in 100', now.p99], ['Slowest of all', now.max]].map(([t, v]) => h('div', {}, h('span', {}, t), h('span', { cls: 'track' }, h('i', { style: 'transform:scaleX(' + Math.max(0.006, v / max) + ')' })), h('b', {}, n1(v) + ' ms'))));
      f.say(st.drain ? 'The pause still happens. No request was waiting for it.' : 'The slowest 1 in 100 land on a server that has just begun to clean, and wait for most of the pause.', st.drain ? 'good' : 'bad');
    }
    draw();
  };
})();
