/* What the notebook concludes, and how it is drawn. */
(function () {
  'use strict';
  const A = window.App, el = A.el, svg = A.svg, Notes = A.Notes, visit = A.visit;

  /* ---- a stand-in visitor, used when nobody is being recorded ---- */
  const STAND_IN = (function () {
    const base = new Date(2026, 2, 3, 23, 41).getTime(), out = [];
    const add = (min, r, k, l, x) => out.push(Object.assign({ t: base + min * 6e4, r: r, k: k, l: l }, x || {}));
    add(0, 'lobby', 'door', 'Agreed to notes', { ms: 2100 }); add(1, 'lobby', 'visit', 'Came in', { w: 412, touch: true }); add(2, 'lobby', 'set', 'Pace: short');
    add(4, 'line', 'enter', 'Entered'); add(6, 'line', 'set', 'Refusal line: 31'); add(8, 'line', 'away', 'Left the tab', { ms: 64000 });
    add(11, 'loop', 'enter', 'Entered'); ['sleep', 'sleep', 'money', 'sleep', 'sleep', 'sleep'].forEach((t, i) => add(12 + i, 'loop', 'pick', t, { topic: t }));
    add(20, 'dots', 'enter', 'Entered'); add(22, 'dots', 'away', 'Left the tab', { ms: 220000 });
    add(24, 'past', 'stay', 'Stayed 74 seconds at "Twelve years of decisions"', { ms: 74000, what: 'Twelve years of decisions' }); add(25, 'appeal', 'sort', 'Sorted 4 of 7 facts at the first go');
    add(26, 'dial', 'enter', 'Entered'); add(27, 'dial', 'dial', 'Looking for a new job: hidden from manager', { fact: 'job', hide: 'manager' });
    add(31, 'store', 'set', 'Years kept: 15 years'); add(35, 'river', 'commons', 'Took extra in 9 of 12 months', { took: 9 });
    add(38, 'desk', 'case', 'Asked what the score is for', { voice: 1 }); add(40, 'desk', 'case', 'Raised the night-shift gap', { voice: 1 }); add(43, 'desk', 'case', 'Asked for a pilot', { voice: 1 });
    ['line', 'past', 'loop'].forEach((r, i) => add(9 + i * 4, r, 'answer', 'Door question', { ok: i !== 1, ms: 4000 }));
    return out;
  })();

  const source = () => (Notes.on() ? Notes.all() : STAND_IN);

  /* ---- the guesses ---- */
  /* Each rule is the kind a scoring product might contain. They are deliberately crude. */
  const clock = t => { const d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
  function guesses(list) {
    const out = [];
    const g = (id, room, claim, because, use, but) => out.push({ id: id, room: room, claim: claim, because: because, use: use, but: but });
    if (!list.length) return out;
    const of = k => list.filter(n => n.k === k), last = (k, f) => of(k).filter(f || (() => true)).slice(-1)[0];
    const first = list[0], hour = new Date(first.t).getHours();

    if (hour >= 22 || hour < 6) g('late', 'lobby', 'Sleeps badly', 'You arrived at ' + clock(first.t) + '.', 'Sleep remedies, caffeine, and a note for a life insurer.', 'Night shift, new baby, jet lag, another time zone, or simply a free evening.');
    else if (hour >= 9 && hour < 17 && [1, 2, 3, 4, 5].includes(new Date(first.t).getDay())) g('worktime', 'lobby', 'Not busy at work', 'You arrived at ' + clock(first.t) + ' on a weekday.', 'An employer\'s "engagement" report.', 'Study time, a day off, a lunch break, different hours, or learning for the job.');
    else g('leisure', 'lobby', 'Has evenings to spare', 'You arrived at ' + clock(first.t) + '.', 'Streaming offers and long-form adverts.', 'You may have squeezed this in between two other things.');

    const v = last('visit');
    if (v) {
      if (v.touch && v.w < 500) g('phone', 'lobby', 'Reads on the move, short attention', 'Touch screen, ' + v.w + ' pixels wide.', 'Shorter pages and shorter terms. Higher prices, if the phone looks new.', 'It may be your only computer, or the one that was nearest.');
      else if (v.w >= 1700) g('desk', 'lobby', 'Works at a desk, probably well paid', 'A window ' + v.w + ' pixels wide.', 'A premium price list.', 'A shared monitor, a library, a second-hand screen.');
      else g('middle', 'lobby', 'Owns a laptop or tablet', 'A window ' + v.w + ' pixels wide.', 'Combined with a few more settings it helps to recognise this device again.', 'This one is likely true and dull. Dull facts are what fingerprints are made of.');
    }
    const door = last('door');
    if (door && door.ms != null) {
      if (door.ms < 8000) g('fastyes', 'yes', 'Agrees without reading', 'You said yes at the entrance after ' + Math.max(1, Math.round(door.ms / 1000)) + ' seconds.', 'Pre-ticked add-ons at checkout.', 'You may read quickly, have read it before, or have trusted the page for good reasons.');
      else g('slowyes', 'yes', 'Reads the small print', 'You took ' + Math.round(door.ms / 1000) + ' seconds to answer at the entrance.', 'Marked as "hard to upsell", or as "worried, reassure".', 'Perhaps the kettle boiled.');
    }
    const lineSet = last('set', n => /^Refusal line/.test(n.l));
    if (lineSet) {
      const at = Number((lineSet.l.match(/\d+/) || [50])[0]);
      if (at < 38) g('strict', 'line', 'Harsh with strangers', 'Your last refusal line was at ' + at + ', which turns away many good tenants.', 'A match for debt-collection jobs.', 'You were probably testing the slider, as asked.');
      else if (at > 62) g('soft', 'line', 'Easily taken advantage of', 'Your last refusal line was at ' + at + ', which lets most risky tenants in.', 'Charity appeals. Also scams.', 'You may think wrongful refusals are worse, which is a value and not a weakness.');
      else g('mid', 'line', 'Balanced, slow to commit', 'Your last refusal line was at ' + at + '.', 'Little commercial use, so a broker files it as "undecided".', 'A middling slider on one page says nothing about your life.');
    }
    const away = of('away');
    if (away.length >= 2) g('away', 'dots', 'Easily distracted', 'You left this tab ' + A.plural(away.length, 'time') + '.', 'Productivity scoring by an employer.', 'You may have been looking something up, or answering a child.');
    else if (list.length > 25) g('focus', 'dots', 'Focused, lives alone', A.plural(list.length, 'note') + ' and hardly an interruption.', 'Household-size estimates for a supermarket.', 'Focus says nothing about who else is in the room.');
    const picks = of('pick'), tally = {};
    picks.forEach(n => { tally[n.topic] = (tally[n.topic] || 0) + 1; });
    const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
    if (picks.length >= 3 && tally[top] >= 2) {
      const T = {
        sleep: ['Has insomnia', 'Medication adverts, and a flag for health cover.', 'You might be curious, or a nurse, or tired this week only.'],
        money: ['In debt', 'High-cost credit, offered on a Friday night.', 'Careful savers read about money as well.'],
        moving: ['Going through a separation', 'Letting agents, solicitors, dating apps.', 'People also move for work, for space and for no drama at all.'],
        running: ['Healthy, low risk', 'A discount on insurance, removed when the clicks stop.', 'Reading about running is a well-known substitute for running.'],
        space: ['Male, 25 to 40', 'Gadgets.', 'This stereotype is wrong about a great many people.'],
        cooking: ['Runs a household', 'Family-size offers and nappies.', 'Or hungry.']
      }[top];
      if (T) g('topic-' + top, 'loop', T[0], 'You picked ' + top + ' ' + A.plural(tally[top], 'time') + ' out of ' + picks.length + '.', T[1], T[2]);
    }
    const quick = of('answer').filter(n => n.ms != null);
    if (quick.length >= 2) {
      const mean = quick.reduce((a, n) => a + n.ms, 0) / quick.length / 1000;
      if (mean < 9) g('rash', 'appeal', 'Impulsive', 'You answer door questions in ' + mean.toFixed(0) + ' seconds on average.', 'Countdown timers and "only two left".', 'You may already know the subject.');
      else g('slowread', 'past', 'Weak reader', 'You take ' + mean.toFixed(0) + ' seconds on average to answer a door question.', 'A hiring tool could file this under "low verbal ability".', 'Second language, a screen reader, dyslexia, care, or an interesting question.');
    }
    const stays = of('stay').slice().sort((a, b) => b.ms - a.ms)[0];
    if (stays && stays.ms > 20000) g('stay', 'past', 'Slow to understand', 'Your longest stop was ' + A.plural(Math.round(stays.ms / 1000), 'second') + ' at "' + stays.what + '".', 'A "needs supervision" label in a training system.', 'Interest looks exactly like confusion from here. So does making tea.');
    const sorted = last('sort');
    if (sorted) { const n = Number((sorted.l.match(/\d/) || [0])[0]); if (n >= 6) g('sorter', 'appeal', 'Good judge of evidence', sorted.l + '.', 'Jury consultants, and people selling puzzles.', 'Seven cards is a very small sample.'); else g('sorter', 'appeal', 'Jumps to conclusions about people', sorted.l + '.', 'A mark against any job with responsibility.', 'Seven cards is a very small sample.'); }
    const dial = last('dial');
    if (dial && dial.hide) g('hide', 'dial', dial.fact === 'job' ? 'About to resign' : 'Keeping something from a ' + dial.hide, 'You hid "' + dial.l.split(':')[0].toLowerCase() + '" from a ' + dial.hide + '.', dial.fact === 'job' ? 'A "flight risk" list, sold to employers.' : 'An audience for advertisers: "recent life change".', 'You were answering for an exercise. That is not how the row will look in a table.');
    const keep = last('set', n => /^Years kept/.test(n.l));
    if (keep) {
      const y = /month/.test(keep.l) ? 0.5 : parseFloat((keep.l.match(/[\d.]+/) || [1])[0]);
      if (y >= 5) g('hoard', 'store', 'Hoards things', 'You left the store room keeping ' + keep.l.split(': ')[1] + '.', 'Storage units and larger hard drives.', 'You were probably seeing what the far end of the slider did.');
      else g('tidy', 'store', 'Tidy, may have something to delete', 'You left the store room keeping ' + keep.l.split(': ')[1] + '.', 'A fraud team might read this as "evasive".', 'Deleting on schedule is good practice.');
    }
    const com = last('commons');
    if (com) {
      if (com.took >= 6) g('free', 'river', 'Will cheat if unobserved', com.l + '.', 'Extra checks on your next claim.', 'It was a game with an instruction to experiment.');
      else g('coop', 'river', 'Follows rules, poor negotiator', com.l + '.', 'A lower opening salary offer.', 'You may have been following the exercise.');
    }
    const voices = of('case').filter(n => n.voice > 0).length, all = of('case').length;
    if (all >= 3) {
      if (voices >= all * 0.6) g('voice', 'desk', 'Raises concerns. Possible flight risk', 'You spoke up in ' + voices + ' of ' + all + ' decisions at Tidewell.', 'A "culture fit" score, before an interview.', 'It could as easily read: trusted by colleagues.');
      else g('quiet', 'desk', 'Compliant, manageable', 'You went along with the plan in ' + (all - voices) + ' of ' + all + ' decisions at Tidewell.', 'First in line for the project nobody wants.', 'You may have wanted to see where that road led.');
    }
    return out;
  }

  /* ---- the portrait: a head in profile, one stroke per note ---- */
  const FACE = [[20, 92], [28, 72], [40, 58], [56, 50], [72, 47], [78, 45], [84, 50], [96, 40], [108, 31], [113, 36], [118, 44], [124, 40], [129, 45], [134, 42], [141, 49], [150, 46], [158, 52], [166, 74], [176, 86], [196, 84], [206, 70], [216, 44], [226, 24], [240, 12]];
  const BACK = [[20, 112], [28, 134], [40, 150], [56, 160], [72, 164], [90, 164], [108, 160], [124, 152], [140, 144], [156, 138], [176, 138], [190, 142], [202, 156], [214, 178], [226, 190], [240, 196]];
  function at(line, y) {
    for (let i = 1; i < line.length; i++) if (y <= line[i][0]) {
      const a = line[i - 1], b = line[i];
      return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
    }
    return line[line.length - 1][1];
  }
  const SLOTS = (function () {
    const r = window.Models.rng(20), out = [];
    for (let y = 23; y < 239; y += 3.6) {
      const l = at(FACE, y), rt = at(BACK, y), cut = l + (rt - l) * (0.25 + r() * 0.5);
      out.push({ y: y, a: l, b: cut - 1, o: r() }, { y: y, a: cut + 1, b: rt, o: r() });
    }
    return out.sort((p, q) => p.o - q.o);
  })();
  function portrait(list, label) {
    const g = svg('g', {});
    const pic = svg('svg', { viewBox: '4 10 200 231', role: 'img', 'aria-label': label, cls: 'portrait' }, g);
    SLOTS.forEach((s, i) => {
      if (i >= list.length) g.append(svg('rect', { x: s.a.toFixed(1), y: s.y + 1, width: Math.max(1, s.b - s.a).toFixed(1), height: 0.7, cls: 'ghost' }));
    });
    list.slice(0, SLOTS.length).forEach((n, i) => {
      const s = SLOTS[i], room = A.byId[n.r] || A.ROOMS[0];
      const extra = Math.floor((list.length - 1 - i) / SLOTS.length);
      const h = Math.min(3.4, 2 + extra * 0.7);
      g.append(svg('rect', { x: s.a.toFixed(1), y: s.y, width: Math.max(1, s.b - s.a).toFixed(1), height: h, fill: room.mark, cls: i === Math.min(list.length, SLOTS.length) - 1 ? 'stroke newest' : 'stroke' }));
    });
    return pic;
  }

  /* ---- one guess, with buttons to mark it ---- */
  const VERDICTS = [['right', 'Right'], ['wrong', 'Wrong'], ['pass', 'I would rather not say']];
  /* the same sentence, said about the invented visitor */
  const theirs = t => t.replace(/\bYour\b/g, 'Their').replace(/\byour\b/g, 'their').replace(/\bYou\b/g, 'They').replace(/\byou\b/g, 'they');
  function guessCard(q, mine) {
    const box = el('div', { cls: 'guess' },
      el('p', { cls: 'claim', text: q.claim }),
      el('dl', {}, el('dt', { text: 'Because' }), el('dd', { text: mine ? q.because : theirs(q.because) }),
        el('dt', { text: 'Who would use it' }), el('dd', { text: mine ? q.use : theirs(q.use) }),
        el('dt', { text: 'It could also be' }), el('dd', { text: mine ? q.but : theirs(q.but) })));
    if (!mine) return box;
    const row = el('div', { cls: 'verdict', role: 'group', 'aria-label': 'Is this guess right?' });
    const said = live2();
    const paint = () => {
      const now = visit.verdicts[q.id];
      [...row.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === now)));
      said.textContent = now === 'right' ? 'Noted. You have just labelled a row of training data.' : now === 'wrong' ? 'Noted here. Real systems seldom offer this button.' : now === 'pass' ? 'Fair. Declining is an answer you are allowed to give.' : '';
    };
    VERDICTS.forEach(([v, t]) => row.append(el('button', { type: 'button', 'data-v': v, 'aria-pressed': 'false', onclick() { visit.verdicts[q.id] = visit.verdicts[q.id] === v ? undefined : v; A.save(); paint(); A.emit('verdict'); } }, t)));
    paint();
    box.append(row, said);
    return box;
  }
  const live2 = () => el('p', { cls: 'verdict-said', role: 'status' });

  /* ---- the strip at the end of each room ---- */
  function noted(node) {
    const room = node.dataset.noted;
    const draw = () => {
      const recording = Notes.on();
      const here = guesses(source()).filter(q => q.room === room);
      const body = el('div', { cls: 'noted-body' });
      node.replaceChildren(el('div', { cls: 'noted-head' }, el('h3', { text: recording ? 'What this room noted about you' : 'What this room noted about the stand-in' }),
        recording ? null : el('p', { cls: 'small', text: visit.consent === 'no' ? 'You said no to the notebook, so this is an invented visitor.' : 'The notebook is off, so this is an invented visitor.' })), body);
      if (!here.length) body.append(el('p', { text: recording ? 'Not enough yet for a guess in this room. Use the exhibits and come back, or enjoy the silence.' : 'The stand-in did nothing here worth a guess. An empty file is a perfectly good file.' }));
      here.slice(0, 2).forEach(q => body.append(guessCard(q, recording)));
    };
    draw();
    return draw;
  }

  /* ---- accuracy, as marked by the visitor ---- */
  function tally() {
    const list = Notes.on() ? guesses(Notes.all()) : [];
    const v = list.map(q => visit.verdicts[q.id]);
    return { made: list.length, right: v.filter(x => x === 'right').length, wrong: v.filter(x => x === 'wrong').length, pass: v.filter(x => x === 'pass').length };
  }
  function tallyText() {
    const t = tally(), marked = t.right + t.wrong;
    if (!t.made) return 'No guesses yet.';
    if (!marked) return A.plural(t.made, 'guess', 'guesses') + ' so far. Mark them, and we will find out how good this portrait is.';
    return 'By your own marking, ' + t.right + ' of ' + marked + ' guesses ' + (marked === 1 ? 'was' : 'were') + ' right' + (t.pass ? ', and you kept ' + t.pass + ' to yourself' : '') + '.';
  }

  window.Notebook = { guesses, portrait, guessCard, noted, source, tally, tallyText, clock, STAND_IN };
})();
