/* Rooms about being sure: study and workshop. */
(function () {
  'use strict';
  const { h, UI, sims, tell } = window.Core;
  const M = window.Models;

  sims.models = (stage) => {
    const st = { timing: 'partial', node: 'recover' };
    const f = UI.frame(stage, {
      title: 'Which nights must you survive?',
      task: 'Choose one assumption of each kind.',
      notice: 'Fewer assumptions means more nights to survive and fewer tools to do it with. In the middle setting, everything that really happens on a normal server is covered except a lost disk and a lie.',
      reset: () => { st.timing = 'partial'; st.node = 'recover'; a.set('partial'); b.set('recover'); draw(); }
    });
    const a = UI.choice({ label: 'Timing', options: [{ v: 'sync', t: 'Synchronous: always on time' }, { v: 'partial', t: 'Partially synchronous: usually' }, { v: 'async', t: 'Asynchronous: no promises' }], value: 'partial', on: (v) => { st.timing = v; draw(); } });
    const b = UI.choice({ label: 'How machines fail', options: [{ v: 'stop', t: 'Crash-stop: gone for good' }, { v: 'recover', t: 'Crash-recovery: may return' }, { v: 'byz', t: 'Byzantine: anything at all' }], value: 'recover', on: (v) => { st.node = v; draw(); } });
    const events = [
      ['A room crashes and never returns', { node: ['stop', 'recover', 'byz'] }],
      ['A room reboots with its disk intact and its memory blank', { node: ['recover', 'byz'] }],
      ['A note turns up two minutes late', { timing: 1 }],
      ['A room sleeps for a minute, then carries on', { timing: 1 }],
      ['One room’s clock is an hour out', { timing: 1 }],
      ['A room answers, a hundred times too slowly', { timing: 1 }],
      ['The bad spell never ends', { timing: 2 }],
      ['A room comes back having lost its disk', { node: ['byz'] }],
      ['A room tells two others different things', { node: ['byz'] }]
    ];
    const list = h('ul', { cls: 'nightlist' });
    f.body.append(h('div', { cls: 'two' }, a, b), list);
    function draw() {
      list.replaceChildren(...events.map(([t, e]) => { const yes = M.allows(e, st.timing, st.node); return h('li', { cls: yes ? 'yes' : 'no' }, h('span', {}, t), h('b', {}, yes ? 'must survive' : 'assumed away')); }));
      const t = { sync: 'You may use tight timeouts, and the first slow message breaks every proof you made. Real networks don’t fit here.', partial: 'You may use clocks and timeouts, as long as a wrong guess only costs time and never correctness.', async: 'You may not use a clock at all, so no timeouts. A few algorithms manage it. Most useful ones can’t.' }[st.timing];
      const n = { stop: 'Machines that never return are simple to reason about, but yours do return, with old ideas.', recover: 'Anything you must remember after a crash has to be on disk before you act on it.', byz: 'You can’t trust a word, so you need more than two thirds of the machines honest.' }[st.node];
      f.say('<p>' + t + '</p><p>' + n + '</p>', st.timing === 'partial' && st.node === 'recover' ? 'good' : '');
    }
    draw();
  };

  sims.judge = (stage) => {
    const kinds = ['double', 'waiting', 'ghost', 'jump'];
    let k = 0;
    let seed = 3;
    let picked = null;
    const f = UI.frame(stage, {
      title: 'The cabinet’s record',
      task: 'Read down the record. Tap the line where a promise was broken, or say there is nothing to point at.',
      notice: 'A broken safety promise has a line you can touch. A missing answer hasn’t, because the record isn’t finished.',
      reset: () => { k = 0; seed = 3; picked = null; draw(); }
    });
    const rec = h('ol', { cls: 'record' });
    const none = UI.btn('Nothing to point at', () => answer(-1), 'line');
    const next = UI.btn('Another record', () => { k = (k + 1) % kinds.length; seed += 7; picked = null; draw(); const b = rec.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 'warm');
    f.body.append(rec, h('div', { cls: 'row' }, none, next));
    const get = () => M.keyRecord(seed, kinds[k]);
    const text = { ask: ' asks for the key', got: ' is given the key', back: ' puts the key back' };
    function draw() {
      const ev = get();
      const j = M.judgeKey(ev);
      const bad = [j.two, j.ghost].filter((x) => x >= 0);
      rec.replaceChildren(...ev.map((e, i) => h('li', {}, h('button', { type: 'button', disabled: picked !== null, cls: picked !== null && bad.includes(i) ? 'culprit' : picked === i ? 'wrongpick' : '', onclick: () => answer(i) }, e.who + text[e.kind]))));
      none.disabled = picked !== null;
      if (picked === null) f.say('Promises: one holder at a time; only someone who is waiting gets the key; everyone who asks gets it eventually.');
    }
    function answer(i) {
      picked = i;
      draw();
      const ev = get();
      const j = M.judgeKey(ev);
      const safe = j.two < 0 && j.ghost < 0;
      const right = safe ? i === -1 : i === j.two || i === j.ghost;
      const holder = j.two < 0 ? '' : ev.slice(0, j.two).filter((e) => e.kind === 'got').pop().who;
      const what = j.two >= 0 ? ev[j.two].who + ' was given the key while ' + holder + ' still had it. That line breaks “one at a time”. It’s a safety violation, and putting both keys back later doesn’t undo it.'
        : j.ghost >= 0 ? ev[j.ghost].who + ' had already been served and hadn’t asked again. That line breaks “no surprises”. It’s what you get when a delayed copy of an old request is treated as a new one.'
          : j.waiting.length ? j.waiting[0] + ' has asked and had no key yet, though the others came and went. Is a promise broken? Not yet. The key may still come, so there’s no line to blame. That’s liveness.'
            : 'Two people were waiting and the later one was served first. It may feel unfair, but none of the three promises mentions the order. If you want that, you have to write it down.';
      f.say('<p><b>' + (right ? 'Yes.' : 'Look again.') + '</b> ' + what + '</p>', right ? 'good' : 'bad');
      next.focus({ preventScroll: true });
    }
    draw();
  };

  const GUARDS = [{ v: 'none', t: 'No guard' }, { v: 'lockout', t: 'Power cut' }, { v: 'token', t: 'Fencing tokens' }, { v: 'cas', t: 'Version check' }];
  const story = (path, open) => h('ol', { cls: 'diary' }, path.map((x, i) => h('li', { cls: x.code === 'torn' ? 'bad' : x.code.startsWith('refused') ? 'no' : '' }, tell(x.a, x.code, x.x))));

  sims.checker = (stage) => {
    const st = { guard: 'none', depth: 5 };
    const f = UI.frame(stage, {
      title: 'A small model checker',
      task: 'Search with no guard and 5 steps. Then allow more steps. Then try the other guards.',
      notice: 'At 5 steps the unguarded design looks fine. The bug needs 6. A clean result means “no bug within these limits”.',
      reset: () => { st.guard = 'none'; st.depth = 5; a.set('none'); b.set(5); out.replaceChildren(); f.say('Rule to check: an older key never writes over a newer one.'); }
    });
    const clear = () => { out.replaceChildren(); f.say('Settings changed. Search again.'); };
    const a = UI.choice({ label: 'The design', options: GUARDS, value: 'none', on: (v) => { st.guard = v; clear(); } });
    const b = UI.slider({ label: 'Stop after this many steps', min: 3, max: 24, value: 5, on: (v) => { st.depth = v; clear(); } });
    const out = h('div', { cls: 'stack' });
    f.body.append(a, b, h('div', { cls: 'row' }, UI.btn('Try every order', run, 'warm')), out);
    f.say('Rule to check: an older key never writes over a newer one.');
    function run() {
      const r = M.explore(st.guard, st.depth, 2);
      out.replaceChildren(UI.figures([['Situations reached', r.states.toLocaleString('en-GB')], ['Moves tried', r.steps.toLocaleString('en-GB')], ['Shortest way to ruin', r.found ? r.found.length + ' steps' : 'none found', r.found ? 'bad' : '']]), r.found ? story(r.found) : '');
      f.say(r.found ? (st.guard === 'lockout' ? 'Found one, even with power cuts. The note had already left before anyone could be shut down.' : 'Found one. Nobody had to imagine it.') : r.exhausted ? 'Every situation in this small world has been visited and the rule holds in all of them: two leases, three writes, one slow note at a time.' : 'No problem within ' + st.depth + ' steps. The search was cut off with situations left to explore, so allow more steps before you relax.', r.found ? 'bad' : r.exhausted ? 'good' : '');
    }
  };

  sims.seeds = (stage) => {
    const st = { real: false, guard: 'none', fails: [], pick: null, again: null, ran: false };
    const N = 240;
    const f = UI.frame(stage, {
      title: 'Two hundred and forty nights',
      task: 'Run the nights. Choose a failed one and replay it. Then switch to real chance and do the same.',
      notice: 'With seeds, a failure is something you can hand to a colleague: “run seed 14”. With real chance, all you have is a story.',
      reset: () => { Object.assign(st, { real: false, guard: 'none', fails: [], pick: null, again: null, ran: false }); a.set('seed'); b.set('none'); draw(); }
    });
    const a = UI.choice({ label: 'Chance comes from', options: [{ v: 'seed', t: 'a seed for each night' }, { v: 'real', t: 'the real world' }], value: 'seed', on: (v) => { st.real = v === 'real'; st.ran = false; st.pick = null; st.again = null; draw(); } });
    const b = UI.choice({ label: 'The code being tested', options: [{ v: 'none', t: 'No guard' }, { v: 'token', t: 'Fencing tokens' }], value: 'none', on: (v) => { st.guard = v; st.ran = false; st.pick = null; st.again = null; draw(); } });
    const grid = h('div', { cls: 'nights240', role: 'group', 'aria-label': 'Results by night' });
    const detail = h('div', { cls: 'two' });
    f.body.append(h('div', { cls: 'two' }, a, b), h('div', { cls: 'row' }, UI.btn('Run 240 nights', () => { st.runs = Array.from({ length: N }, (_, i) => M.wander(st.real ? Math.random : M.rng(i + 1), st.guard, 14)); st.ran = true; st.pick = null; st.again = null; draw(); }, 'warm')), grid, detail);
    const replay = () => { st.again = M.wander(st.real ? Math.random : M.rng(st.pick + 1), st.guard, 14); draw(); };
    function draw() {
      const runs = st.ran ? st.runs : [];
      const bad = runs.map((r, i) => (r.bad ? i : -1)).filter((i) => i >= 0);
      grid.replaceChildren(...Array.from({ length: N }, (_, i) => h('i', { cls: st.ran ? (runs[i].bad ? 'bad' : 'ok') : '' })));
      const nodes = [];
      if (bad.length) nodes.push(h('div', { cls: 'stack failed' }, h('b', {}, 'Failed nights'), h('div', { cls: 'seedpick' }, bad.slice(0, 12).map((i) => h('button', { type: 'button', cls: 'nap-b' + (st.pick === i ? ' on' : ''), 'aria-pressed': String(st.pick === i), onclick: () => { st.pick = i; st.again = null; draw(); const q = detail.querySelector('.on'); if (q) q.focus(); } }, (st.real ? 'night ' : 'seed ') + (i + 1))))));
      if (st.pick !== null) nodes.push(h('div', { cls: 'stack' }, h('b', {}, 'What happened'), story(runs[st.pick].path), UI.btn('Replay it', replay, 'line'), st.again ? h('div', {}, h('b', {}, 'The replay'), story(st.again.path.slice(0, 14))) : ''));
      detail.replaceChildren(...nodes);
      const same = st.again && JSON.stringify(st.again.path) === JSON.stringify(runs[st.pick].path);
      f.say(!st.ran ? 'Nothing run yet.' : st.again ? (same ? 'The same steps in the same order. You can add logging and run it a hundred more times.' : 'A different night altogether' + (st.again.bad ? ', though this one failed too.' : ', and this time nothing went wrong.') + ' The failure you wanted is gone.') : bad.length ? bad.length + ' of ' + N + ' nights ruined the ledger. Pick one.' : 'No failures in ' + N + ' nights. ' + (st.guard === 'token' ? 'That agrees with the model checker, though random nights alone can’t prove it.' : 'Run again.'), st.again ? (same ? 'good' : 'bad') : bad.length ? 'bad' : '');
    }
    draw();
  };
})();
