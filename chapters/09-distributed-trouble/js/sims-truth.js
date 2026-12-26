/* Rooms about agreement: parlour, key cabinet, dining room. */
(function () {
  'use strict';
  const { h, s, UI, fit, loop, calm, n1, sims } = window.Core;
  const M = window.Models;
  const Art = window.Art;

  /* ---------- parlour ---------- */
  sims.votes = (stage) => {
    const st = { n: 5, need: 'half', side: Array(7).fill(0), up: Array(7).fill(true), wall: null };
    const names = ['Library', 'Kitchen', 'Cellar', 'Attic', 'Study', 'Nursery', 'Pantry'];
    const f = UI.frame(stage, {
      title: 'Two camps, one decision',
      task: 'Draw a wall across the house. Tap a room to put its candle out. Try to get both camps deciding.',
      notice: 'With “more than half” there is at most one camp that can act, and sometimes none. With “any two” you can get two leaders without trying.',
      reset: () => { Object.assign(st, { n: 5, need: 'half', side: Array(7).fill(0), up: Array(7).fill(true), wall: null }); a.set(5); b.set('half'); draw(); }
    });
    const a = UI.choice({ label: 'Rooms with a vote', options: [3, 4, 5, 7].map((v) => ({ v, t: String(v) })), value: 5, on: (v) => { st.n = v; st.side.fill(0); st.up.fill(true); st.wall = null; draw(); } });
    const b = UI.choice({ label: 'A decision needs', options: [{ v: 'half', t: 'more than half' }, { v: 'two', t: 'any two' }], value: 'half', on: (v) => { st.need = v; draw(); } });
    const map = h('div', { cls: 'pad map' });
    const camps = h('div', { cls: 'two camps' });
    const hand = h('details', {}, h('summary', {}, 'Room list (works by keyboard)'), h('div', { cls: 'edges' }));
    f.body.append(h('div', { cls: 'two' }, a, b), map, camps, hand);
    const box = {};
    let pts = [];
    const places = () => Array.from({ length: st.n }, (_, i) => { const t = -Math.PI / 2 + (i / st.n) * 6.2832; return [box.w / 2 + Math.cos(t) * (box.w / 2 - 62), box.h / 2 + 4 + Math.sin(t) * (box.h / 2 - 48)]; });
    const redraw = fit(map, (w) => {
      box.w = w;
      box.h = Math.min(360, Math.max(250, w * 0.52));
      paint();
    });
    function paint() {
      if (!box.w) return;
      const p = places();
      const g = s('svg', { viewBox: '0 0 ' + box.w + ' ' + box.h, width: box.w, height: box.h, cls: 'draw', role: 'img', 'aria-label': st.n + ' rooms. ' + (st.wall ? 'A wall splits them into two camps.' : 'No wall yet.') });
      for (let i = 0; i < st.n; i++) for (let j = i + 1; j < st.n; j++) if (st.side[i] === st.side[j] && st.up[i] && st.up[j]) g.append(s('path', { d: 'M' + p[i] + 'L' + p[j], cls: 'cor soft' }));
      if (st.wall) g.append(s('path', { d: 'M' + st.wall.map((q) => q.join(' ')).join('L'), cls: 'wall' }));
      p.forEach(([x, y], i) => g.append(s('path', { d: 'M' + (x - 22) + ' ' + (y + 22) + 'v-24a22 22 0 0 1 44 0v24Z', cls: 'nodebox' + (st.side[i] ? ' alt' : '') + (st.up[i] ? '' : ' out') }), st.up[i] ? s('g', { html: Art.flame(x, y + 7, 'fl', 1.1) }) : null, s('text', { x, y: y + 39, 'text-anchor': 'middle', cls: 'halo' }, names[i])));
      if (pts.length > 1) g.append(s('path', { d: 'M' + pts.map((q) => q.join(' ')).join('L'), cls: 'stroke' }));
      map.replaceChildren(...[g]);
    }
    const at = (e) => { const r = map.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    map.addEventListener('pointerdown', (e) => { map.setPointerCapture(e.pointerId); pts = [at(e)]; });
    map.addEventListener('pointermove', (e) => { if (pts.length) { pts.push(at(e)); paint(); } });
    map.addEventListener('pointercancel', () => { pts = []; paint(); });
    map.addEventListener('pointerup', () => {
      if (!pts.length) return;
      const A = pts[0];
      const B = pts[pts.length - 1];
      const line = pts;
      pts = [];
      if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 14) {
        const i = places().findIndex(([x, y]) => Math.abs(x - A[0]) < 34 && Math.abs(y - A[1]) < 38);
        if (i >= 0) st.up[i] = !st.up[i];
      } else {
        places().forEach(([x, y], i) => { st.side[i] = (B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0]) > 0 ? 1 : 0; });
        st.wall = line;
      }
      draw();
    });
    function draw() {
      paint();
      const need = st.need === 'half' ? Math.floor(st.n / 2) + 1 : 2;
      const v = M.votes(st.side.slice(0, st.n), st.up, need);
      camps.replaceChildren(...v.map((c) => h('div', { cls: 'camp' + (c.can ? ' can' : '') }, h('b', {}, c.rooms.map((i) => names[i]).join(', ')), h('span', {}, c.live.length + (c.live.length === 1 ? ' vote, needs ' : ' votes, needs ') + need), h('strong', {}, c.can ? 'Can decide' : 'Must wait'))));
      hand.querySelector('.edges').replaceChildren(...Array.from({ length: st.n }, (_, i) => UI.btn(names[i] + ': ' + (st.up[i] ? (st.side[i] ? 'second camp' : 'first camp') : 'out'), () => { if (!st.up[i]) { st.up[i] = true; st.side[i] = 0; } else if (st.side[i]) st.up[i] = false; else st.side[i] = 1; st.wall = null; draw(); hand.querySelectorAll('.edges button')[i].focus(); }, 'line')));
      const can = v.filter((c) => c.can).length;
      const down = st.up.slice(0, st.n).filter((x) => !x).length;
      f.say(can === 2 ? 'Split brain. Both camps can choose a leader and accept writes, and when the wall comes down there are two histories to untangle.'
        : can === 1 ? (v.length > 1 ? 'One camp carries on. The other knows it is too small and waits. Nothing contradictory can happen.' : down ? down + ' out of ' + st.n + ' gone, and there is still a majority. ' + (down === Math.ceil(st.n / 2) - 1 ? 'Lose one more and everything waits.' : '') : 'Everyone can hear everyone, so decisions go through.')
          : 'Nobody has enough votes. The house stops deciding until rooms come back. That is annoying, and safe.', can === 2 ? 'bad' : can ? 'good' : '');
    }
    draw();
  };

  /* ---------- key cabinet ---------- */
  const WHO = { latch: 'Latch', hinge: 'Hinge' };
  const HE = { latch: 'He', hinge: 'She' };
  /** One plain sentence for each thing that can happen. Shared with the workshop. */
  function tell(a, code, x) {
    const n = a.who ? WHO[a.who] : '';
    x = x || {};
    const who = x.note ? WHO[x.note.who] : n;
    return {
      took: n + ' takes the key' + (x.token ? ' (number ' + x.token + ').' : '.'),
      slept: n + ' falls asleep.',
      woke: n + ' wakes up.',
      zombie: n + ' wakes, still sure the key is ' + (a.who === 'latch' ? 'his' : 'hers') + '.',
      wrote: who + '’s entry goes into the ledger.',
      torn: who + '’s old entry goes over newer work. The ledger is ruined.',
      flying: n + ' sends an entry, and it gets stuck in the corridor.',
      expired: 'The lease runs out.' + (x.was ? (x.knows ? ' ' + WHO[x.was] + ' is awake and notices.' : ' ' + WHO[x.was] + ' is asleep and does not.') : ''),
      locked: n + '’s power is cut.',
      refusedToken: 'The ledger refuses ' + who + '’s entry: number ' + (x.note ? x.note.token : '') + ' is lower than ' + (x.top || 'one it has seen') + '.',
      refusedCas: 'The ledger refuses ' + who + '’s entry: somebody has written since ' + (x.note && x.note.who === 'latch' ? 'he' : 'she') + ' last read it.'
    }[code] || '';
  }
  window.Core.tell = tell;

  sims.sandbox = (stage) => {
    let house;
    let guard = 'none';
    let log = [];
    const ruined = {};
    let script = [];
    const f = UI.frame(stage, {
      title: 'The key and the ledger',
      task: 'Press the buttons in any order. Or let the house act out one of the two classic disasters, then choose a guard and replay it.',
      notice: 'With tokens or a version check, you can press anything in any order and never ruin the ledger. The late writer isn’t stopped from trying. The ledger just says no.',
      reset: () => { fresh(); guard = 'none'; g.set('none'); draw(); }
    });
    const g = UI.choice({ label: 'The ledger is guarded by', options: [{ v: 'none', t: 'nothing' }, { v: 'lockout', t: 'cutting the old holder’s power' }, { v: 'token', t: 'fencing tokens' }, { v: 'cas', t: 'a version check' }], value: 'none', on: (v) => { guard = v; fresh(); draw(); } });
    const show = h('div', { cls: 'row' }, UI.btn('Act out: the nap', () => play('nap'), 'warm'), UI.btn('Act out: the slow note', () => play('slow'), 'warm'));
    const people = h('div', { cls: 'folk' });
    const world = h('div', { cls: 'cab' });
    const book = h('div', { cls: 'ledger' });
    const diary = h('ol', { cls: 'diary', 'aria-label': 'What has happened' });
    f.body.append(g, show, people, world, h('div', { cls: 'two' }, book, diary));
    const SCRIPTS = {
      nap: () => [{ do: 'take', who: 'latch' }, { do: 'write', who: 'latch' }, { do: 'sleep', who: 'latch' }, { do: 'expire' }, ...(guard === 'lockout' ? [{ do: 'lockout', who: 'latch' }] : []), { do: 'take', who: 'hinge' }, { do: 'write', who: 'hinge' }, { do: 'wake', who: 'latch' }, { do: 'write', who: 'latch' }],
      slow: () => [{ do: 'take', who: 'latch' }, { do: 'slow', who: 'latch' }, { do: 'sleep', who: 'latch' }, { do: 'expire' }, ...(guard === 'lockout' ? [{ do: 'lockout', who: 'latch' }] : []), { do: 'take', who: 'hinge' }, { do: 'write', who: 'hinge' }, { do: 'land', i: 0 }]
    };
    const lp = loop(stage, () => { if (!script.length) { lp.stop(); return; } go(script.shift(), true); if (!script.length) lp.stop(); }, () => 1050);
    function fresh() { house = M.newHouse(); log = []; script = []; lp && lp.stop(); }
    function play(k) {
      fresh();
      script = SCRIPTS[k]();
      if (calm.matches) { while (script.length) go(script.shift(), true); } else { go(script.shift(), true); lp.start(); }
    }
    const can = (a) => M.act(house, a, guard).code !== 'no';
    function go(a, scripted) {
      if (!scripted) { script = []; lp.stop(); }
      const r = M.act(house, a, guard);
      if (r.code === 'no') {
        if (scripted) { log.push(['off', WHO[a.who] + (a.do === 'wake' ? ' can’t wake: the power is off.' : ' can’t do that now.')]); draw(); }
        return;
      }
      house = r.house;
      log.push([r.code === 'torn' ? 'bad' : r.code.startsWith('refused') ? 'no' : '', tell(a, r.code, r)]);
      if (r.bad) ruined[guard] = true;
      draw(r);
    }
    function person(who) {
      const p = house[who];
      const holds = house.holder === who;
      const state = p.locked ? 'power cut' : !p.awake ? 'asleep' : p.believes ? (holds ? 'holds key ' + p.token : 'thinks ' + (who === 'latch' ? 'he' : 'she') + ' holds key ' + p.token) : 'no key';
      const pic = '<svg viewBox="-34 -92 72 100" class="who' + (p.awake ? '' : ' down') + '" aria-hidden="true"><g class="pv">' + (who === 'latch' ? Art.latchV(p.awake ? '' : 'out') : Art.hingeV()) + '</g><g class="po still">' + (p.believes && !p.locked ? Art.ring(who === 'latch' ? 16 : 18, -22) : '') + '</g>' + (!p.awake && !p.locked ? '<text x="14" y="-66" class="zz">z z</text>' : '') + '</svg>';
      const B = (label, a) => { const b = UI.btn(label, () => go(a), 'line'); b.disabled = !can(a); return b; };
      return h('div', { cls: 'person' + (p.believes && !holds && !p.locked ? ' zombie' : '') }, h('div', { cls: 'pp', html: pic }), h('div', {}, h('b', {}, who === 'latch' ? 'Odo Latch' : 'Perpetua Hinge'), h('p', {}, state)),
        h('div', { cls: 'acts' }, B('Take the key', { do: 'take', who }), B('Write now', { do: 'write', who }), B('Send a slow note', { do: 'slow', who }), p.awake || p.locked ? B('Fall asleep', { do: 'sleep', who }) : B('Wake up', { do: 'wake', who }), guard === 'lockout' ? B('Cut the power', { do: 'lockout', who }) : null));
    }
    function draw(r) {
      const keep = document.activeElement && stage.contains(document.activeElement) ? document.activeElement.textContent + '|' + (document.activeElement.closest('.person') ? [...people.children].indexOf(document.activeElement.closest('.person')) : 'x') : null;
      people.replaceChildren(person('latch'), person('hinge'));
      const E = (label, a) => { const b = UI.btn(label, () => go(a)); b.disabled = !can(a); return b; };
      world.replaceChildren(h('p', {}, h('b', {}, 'Key cabinet: '), house.holder ? 'key ' + house.issued + ' is out to ' + WHO[house.holder] + '.' : 'the key is free.' + (house.issued ? ' Next number: ' + (house.issued + 1) + '.' : '')), h('div', { cls: 'row' }, E('Let the lease run out', { do: 'expire' }), E(house.moths.length ? 'Slow note lands (from ' + WHO[house.moths[0].who] + ')' : 'Slow note lands', { do: 'land', i: 0 })));
      const page = house.ledger.page.slice(-5);
      book.className = 'ledger' + (house.torn ? ' torn' : '');
      book.replaceChildren(h('b', {}, 'The ledger'), h('span', { cls: 'top' }, guard === 'token' ? 'Highest number seen: ' + (house.ledger.top || 'none') : guard === 'cas' ? 'Version ' + house.ledger.version : 'No checks'), ...(page.length ? page.map((e) => h('p', { cls: e.bad ? 'over' : '' }, WHO[e.who] + ', key ' + e.token + (e.bad ? ', written over newer work' : ''))) : [h('p', {}, 'Empty page.')]));
      diary.replaceChildren(...(log.length ? log.slice(-8).map(([c, t]) => h('li', { cls: c }, t)) : [h('li', {}, 'Nothing has happened yet.')]));
      if (keep) { const [t, i] = keep.split('|'); const pool = i === 'x' ? world : people.children[Number(i)]; const b = pool && [...pool.querySelectorAll('button')].find((x) => x.textContent === t && !x.disabled); if (b) b.focus({ preventScroll: true }); }
      const last = r && r.code;
      f.say(!log.length ? 'The key is in the cabinet. Somebody should take it.'
        : last === 'torn' ? 'Ruined. ' + (r.note.who === 'latch' ? 'Latch' : 'Hinge') + ' did nothing wrong by ' + (r.note.who === 'latch' ? 'his' : 'her') + ' own lights. The ledger simply took whatever arrived.' + (guard === 'lockout' ? ' Cutting the power could not stop a note that had already left.' : '')
          : last === 'refusedToken' ? 'Refused. The ledger doesn’t know who is asleep and doesn’t need to. A smaller number is enough.'
            : last === 'refusedCas' ? 'Refused. Someone has changed the ledger since this writer last looked. The rightful holder can read again and retry.'
              : house.torn ? 'The ledger is already ruined. Reset, or choose a guard and try the same thing.' : log[log.length - 1][1], last === 'torn' ? 'bad' : last && last.startsWith('refused') ? 'good' : '');
    }
    fresh();
    draw();
  };

  sims.shelves = (stage) => {
    const base = () => ({ prefix: false, ask: 3, hinge: [true, false, true, true, false], latch: [false, true, true, false, true] });
    let st = base();
    const f = UI.frame(stage, {
      title: 'Five copies of the ledger',
      task: 'Hinge has the newer key (8). Latch, asleep since key 7, wakes later and writes with a later clock. Put the key number first. Then lower the number of copies a reader asks.',
      notice: 'With time alone, the sleepwalker wins because he wrote last. With the key number first, his stamp is smaller however late it is. Three written and three read must share a copy, since there are only five.',
      reset: () => { st = base(); a.set(false); b.set(3); setReach(); draw(); }
    });
    const a = UI.check('Put the key number in front of the time', false, (v) => { st.prefix = v; draw(); });
    const b = UI.slider({ label: 'Copies a reader asks', min: 1, max: 5, value: 3, on: (v) => { st.ask = v; draw(); } });
    const reach = h('div', { cls: 'two' });
    const row = h('div', { cls: 'three shelf' });
    const figs = h('div');
    f.body.append(h('div', { cls: 'two' }, a, b), row, figs, reach);
    const boxes = (who, label) => h('fieldset', { cls: 'ctl' }, h('legend', {}, label), h('div', { cls: 'reach' }, st[who].map((on, i) => UI.check('Copy ' + (i + 1), on, (v) => { st[who][i] = v; draw(); }))));
    const setReach = () => reach.replaceChildren(boxes('hinge', 'Hinge (key 8) can reach'), boxes('latch', 'Latch (key 7) can reach'));
    setReach();
    const list = (g) => 'copies ' + g.map((i) => i + 1).join(', ').replace(/, (\d)$/, ' and $1');
    function draw() {
      const r = M.fiveLedgers(st);
      const fmt = (x) => (x.stamp ? (st.prefix ? x.who === 'hinge' ? '8 · 21:41' : '7 · 22:13' : x.who === 'hinge' ? '21:41' : '22:13') : 'empty');
      row.replaceChildren(...r.shelf.map((x, i) => h('div', { cls: 'copy ' + x.who }, h('b', {}, 'Copy ' + (i + 1)), h('span', {}, x.who === 'nobody' ? 'Nothing written' : 'Keeps ' + WHO[x.who] + '’s entry'), h('strong', {}, fmt(x)))));
      figs.replaceChildren(UI.figures([['Copies that took Hinge’s entry', st.hinge.filter(Boolean).length + ' of 5'], ['Ways to pick ' + st.ask + (st.ask === 1 ? ' copy' : ' copies'), r.reads.length], ['Of those, readers given old news', r.stale.length, r.stale.length ? 'bad' : '']]));
      const old = r.shelf.some((x) => x.who === 'latch');
      const bad = r.stale[0];
      f.say(!r.enough ? 'Hinge’s entry reached fewer than three copies, so it doesn’t count yet and she must keep trying.'
        : r.wrong ? (st.prefix ? 'A reader who asks only ' + (st.ask === 1 ? 'copy ' + (bad.group[0] + 1) : list(bad.group)) + ' never meets Hinge’s entry. The stamps are right, and the reader didn’t ask enough copies to see them.' : 'A reader can be handed Latch’s old entry. His clock said later, and later won.')
          : old ? 'Latch got into a copy Hinge couldn’t reach. Every group of ' + st.ask + ' still includes her entry, and the old one will be repaired on a later read or by a background sweep.' : 'Every reader gets Hinge’s entry. Latch’s writes were ignored wherever hers had landed.', !r.enough || r.wrong ? 'bad' : 'good');
    }
    draw();
  };

  /* ---------- dining room ---------- */
  sims.liar = (stage) => {
    const G = ['Ada', 'Bram', 'Cleo'];
    const door = ['front door', 'garden door'];
    const st = { guests: 2, liar: 1, tie: 'front', told: [1, 1, 1], relay: {} };
    const f = UI.frame(stage, {
      title: 'Split the table',
      task: 'Choose who you are and what to tell each person. You win if the honest guests don’t all use the same door, or if they disobey an honest host.',
      notice: 'With three people, each rule for ties saves the guests from one liar and hands them to the other. With four there are no ties, and no lie wins.',
      reset: () => { Object.assign(st, { guests: 2, liar: 1, tie: 'front', told: [1, 1, 1], relay: {} }); a.set(2); b.set(1); c.set('front'); draw(); }
    });
    const a = UI.choice({ label: 'At the table', options: [{ v: 2, t: 'Host and 2 guests' }, { v: 3, t: 'Host and 3 guests' }], value: 2, on: (v) => { st.guests = v; draw(); } });
    const b = UI.choice({ label: 'You are', options: [{ v: 0, t: 'the host' }, { v: 1, t: 'Ada, a guest' }], value: 1, on: (v) => { st.liar = v; st.told = [1, 1, 1]; draw(); } });
    const c = UI.choice({ label: 'On a tie, a guest', options: [{ v: 'front', t: 'uses the front door' }, { v: 'host', t: 'believes the host' }], value: 'front', on: (v) => { st.tie = v; draw(); } });
    const lies = h('div', { cls: 'lies' });
    const seats = h('div', { cls: 'seats' });
    f.body.append(h('div', { cls: 'two' }, a, b, c), lies, seats, h('div', { cls: 'row' }, UI.btn('Try every lie', () => {
      const r = M.everyLie(st.guests, st.tie);
      f.say('<p><b>' + r.tried + ' different lies tried, ' + r.broke + ' worked.</b></p><p>' + (r.broke ? 'That covers every seat and every mix of lies. With this rule for ties it is the ' + (r.host ? 'host' : 'guest') + ' who can win. Under the other rule it is the ' + (r.host ? 'guest' : 'host') + '. An honest guest hears one voice against another and can’t tell which is false.' : 'Whoever lies, and however they mix it, the honest majority outvotes them.') + '</p>', r.broke ? 'bad' : 'good');
    }, 'warm')));
    function draw() {
      const g = st.guests;
      c.hidden = g !== 2;
      const key = (j) => '0-' + j;
      const targets = st.liar === 0 ? G.slice(0, g).map((n, i) => [n, i]) : G.slice(1, g).map((n, i) => [n, i + 1]);
      targets.forEach(([, j]) => { if (st.liar && st.relay[key(j)] === undefined) st.relay[key(j)] = 1; });
      const told = st.liar === 0 ? st.told : [1, 1, 1];
      const setup = { guests: g, liar: st.liar, plan: 1, told, relay: st.relay, tie: st.tie };
      const r = M.table(setup);
      const old = lies.querySelector('input:focus');
      const oldIdx = old ? [...lies.querySelectorAll('input')].indexOf(old) : -1;
      lies.replaceChildren(h('p', {}, st.liar === 0 ? 'You are the host. Tell each guest a door.' : 'The host told everyone “garden door”. What do you claim you were told?'), h('div', { cls: 'two' }, targets.map(([n, j]) => UI.choice({ label: 'To ' + n + ' you say', options: [{ v: 0, t: 'front door' }, { v: 1, t: 'garden door' }], value: st.liar === 0 ? told[j] : st.relay[key(j)], on: (v) => { if (st.liar === 0) st.told[j] = v; else st.relay[key(j)] = v; draw(); } }))));
      if (oldIdx >= 0) { const q = lies.querySelectorAll('input')[oldIdx]; if (q) { const c = q.closest('.choice').querySelector('input:checked'); (c || q).focus(); } }
      seats.replaceChildren(...G.slice(0, g).map((n, j) => {
        if (st.liar === j + 1) return h('div', { cls: 'seat you' }, h('b', {}, n), h('span', {}, 'That’s you.'));
        const heard = [['the host', told[j]]].concat(G.slice(0, g).map((m, i) => [m, i]).filter(([, i]) => i !== j).map(([m, i]) => [m, st.liar === i + 1 ? st.relay[i + '-' + j] : told[i]]));
        return h('div', { cls: 'seat d' + r.choice[j] }, h('b', {}, n), h('ul', {}, heard.map(([m, v]) => h('li', {}, m + ': ' + door[v]))), h('strong', {}, 'Leaves by the ' + door[r.choice[j]]));
      }));
      f.say(r.ok ? 'The honest guests agree' + (st.liar ? ', and they do what the host asked' : '') + '. ' + (g === 2 ? 'This rule for ties holds against you here. Try another lie, another seat or the other rule.' : 'Your lie was outvoted. Try another.') : !r.agree ? 'You split them. Two honest people used different doors, and each followed the rules.' : 'You won. The host was honest and said “garden door”. It was one word against another, so the tie sent Bram through the front door.', r.ok ? 'good' : 'bad');
    }
    draw();
  };

  sims.worth = (stage) => {
    const cases = [
      ['A flight computer, where radiation can flip bits in memory', 1, 'Yes. A wrong answer could cost lives, so aircraft and spacecraft compare several computers and expect some to be wrong.'],
      ['Five API servers your own team runs in one data centre', 0, 'No. You control them all. Protection from liars would cost far more than the problem does.'],
      ['A payment record shared by companies that don’t trust each other, with no referee', 1, 'Yes. Some of them may cheat. Blockchains exist for this case.'],
      ['A web form filled in by anyone on the internet', 0, 'No voting needed. Browsers may certainly lie, but your server decides what is allowed. Check and escape what they send.'],
      ['Your own bug, shipped to every node in the cluster', 0, 'It wouldn’t help. Every node runs the same code and tells the same lie. You’d need several versions written independently.'],
      ['Customers who share your cloud servers and don’t trust each other', 0, 'No voting needed. Keep them apart instead: separate virtual machines, firewalls and access rules.'],
      ['An intruder who has broken into one of your servers', 0, 'Usually no. If one can be broken into, so can the rest, in the same way. Logins, access rules, encryption and firewalls are what protect you.'],
      ['A peer-to-peer network of strangers’ computers', 1, 'Yes, it makes sense here. There’s no central server to have the last word.']
    ];
    let i = 0;
    let right = 0;
    let done = false;
    const f = UI.frame(stage, { title: 'Is it worth it?', task: 'For each system: would you pay for Byzantine fault tolerance?', notice: 'It’s worth it when wrong answers are very costly, or when nobody is in charge. Otherwise make one side the authority.', reset: () => { i = 0; right = 0; done = false; draw(); } });
    const card = h('div', { cls: 'casecard' });
    f.body.append(card);
    const nextB = UI.btn('Next', () => { if (i < cases.length - 1) { i++; done = false; draw(); } });
    function draw() {
      const c = cases[i];
      card.replaceChildren(h('p', { cls: 'cnt' }, (i + 1) + ' of ' + cases.length), h('p', { cls: 'big' }, c[0]), h('div', { cls: 'row' }, done ? (i < cases.length - 1 ? nextB : h('b', {}, right + ' of ' + cases.length + ' right')) : [UI.btn('Worth it', () => answer(1), 'line'), UI.btn('Not worth it', () => answer(0), 'line')]));
      if (!done) f.say(i ? right + ' of ' + i + ' right so far.' : 'Ask what a wrong answer would cost, and who has the last word.');
    }
    function answer(v) { const c = cases[i]; done = true; if (v === c[1]) right++; draw(); f.say('<p><b>' + (v === c[1] ? 'Agreed.' : 'Think again.') + '</b> ' + c[2] + '</p>', v === c[1] ? 'good' : 'bad'); if (i < cases.length - 1) nextB.focus({ preventScroll: true }); }
    draw();
  };

  sims.bells5 = (stage) => {
    const start = [{ at: 0, err: 12 }, { at: 7, err: 14 }, { at: -6, err: 10 }, { at: 90, err: 9 }, { at: 3, err: 11 }];
    let src = start.map((x) => ({ ...x }));
    const names = ['Church', 'School', 'Station', 'Bakery', 'Harbour'];
    const f = UI.frame(stage, {
      title: 'Five bells, one time',
      task: 'Each bar is one time server’s answer with its possible error. Drag them, or focus one and use the arrow keys.',
      notice: 'One wild server drags the average with it and leaves the agreed range alone. It takes three bad ones, agreeing with each other, to fool you.',
      reset: () => { src = start.map((x) => ({ ...x })); draw(); }
    });
    const rows = h('div', { cls: 'chimes' });
    const figs = h('div');
    f.body.append(rows, figs);
    const pos = (v) => ((v + 120) / 240) * 100;
    const els = names.map((n, i) => {
      const bar = h('div', { cls: 'bar5', role: 'slider', tabindex: 0, 'aria-label': n + ' server, milliseconds from true time', 'aria-valuemin': -110, 'aria-valuemax': 110 });
      const track = h('div', { cls: 'trk' }, h('i', { cls: 'zone' }), bar);
      let held = null;
      bar.addEventListener('pointerdown', (e) => { held = [e.clientX, src[i].at]; bar.setPointerCapture(e.pointerId); });
      bar.addEventListener('pointermove', (e) => { if (!held) return; src[i].at = Math.round(M.clamp(held[1] + ((e.clientX - held[0]) / track.clientWidth) * 240, -110, 110)); draw(); });
      ['pointerup', 'pointercancel'].forEach((k) => bar.addEventListener(k, () => { held = null; }));
      bar.addEventListener('keydown', (e) => { const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (d) { e.preventDefault(); src[i].at = M.clamp(src[i].at + d, -110, 110); draw(); } });
      rows.append(h('span', {}, n), track);
      return { bar, track };
    });
    function draw() {
      const r = M.agreeRange(src);
      els.forEach(({ bar, track }, i) => {
        const x = src[i];
        bar.style.left = pos(x.at - x.err) + '%';
        bar.style.width = (x.err / 120) * 100 + '%';
        bar.classList.toggle('odd', !r.inside[i]);
        bar.setAttribute('aria-valuenow', x.at);
        bar.setAttribute('aria-valuetext', x.at + ' milliseconds, ' + (r.inside[i] ? 'agrees' : 'ignored'));
        const z = track.querySelector('.zone');
        z.style.left = pos(r.lo) + '%';
        z.style.width = Math.max(0.6, pos(r.hi) - pos(r.lo)) + '%';
        z.hidden = !r.majority;
      });
      const mid = (r.lo + r.hi) / 2;
      figs.replaceChildren(UI.figures([['Servers that agree', r.best + ' of 5'], ['Using the agreed range', r.majority ? 'off by ' + n1(Math.abs(mid)) + ' ms' : 'no decision'], ['Using a plain average', 'off by ' + n1(Math.abs(r.avg)) + ' ms', Math.abs(r.avg) > Math.abs(mid) + 3 ? 'bad' : '']]));
      const fooled = r.majority && Math.abs(mid) > 30;
      f.say(!r.majority ? 'No range has a majority behind it. A careful client leaves its clock alone.' : fooled ? 'Fooled. A majority of the servers agree on the wrong time.' : r.best < 5 ? 'The orange ' + (5 - r.best === 1 ? 'one is' : 'ones are') + ' ignored.' : 'All five overlap.', fooled || !r.majority ? 'bad' : 'good');
    }
    draw();
  };
})();
