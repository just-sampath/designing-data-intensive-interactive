(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'passiton', title: 'Pass it on', about: 'The routes between leaders, and changes that overtake each other', ground: 'orange', art: 'mint', min: 6, quick: 0,
    ask: 'With five leaders, who tells whom, and what if the news arrives in the wrong order?', sfx: 'PSST!', tilt: 6,
    cast: [{ who: 'bram', leader: true, mood: 'talk' }, { who: 'fenn', leader: true, mood: 'shock' }, { who: 'moss', leader: true, mood: 'worry' }],
    test: ['topo.a', 'topo.b', 'letter.topo'],
    moral: 'Rings and stars need few links and break when one node dies. All-to-all survives that, but lets one change overtake another. To put changes back in order, record what each one was based on. A timestamp cannot tell you that.',
    html: () =>
      panel({ w: 5, bg: 'lemon', cap: 'Five leaders, one new dish. Somebody has to tell the others.', cast: [{ who: 'bram', leader: true, say: 'I told Fenn.' }, { who: 'fenn', leader: true, mood: 'worry', say: 'I thought Moss was telling everyone.' }] }) +
      panel({ w: 7, h: 'Who tells whom?', html: '<p>Two leaders simply tell each other. With three or more, you have to choose a <dfn>topology</dfn>: the routes that changes travel along.</p><ul><li><b>Ring:</b> each leader passes changes to the next one, its own and everybody else’s.</li><li><b>Star:</b> all changes go through one hub, which hands them on. A star can grow into a tree. (No relation to the star schema in data warehouses.)</li><li><b>All-to-all:</b> every leader sends its changes straight to every other leader.</li></ul>' }) +
      lab({ play: 'topo', h: 'Wire up the leaders', t: 'Draw an arrow from one leader to another with a pen, finger or mouse. Draw it again to remove it. Tap a leader to send a write from there. Then knock some out.', see: 'A ring breaks if any one node dies. A star dies with its hub. All-to-all survives, but needs twenty links where a ring needs five. Add spare links to a ring, and repeats begin to arrive.' }) +
      panel({ w: 6, bg: 'blush', h: 'How does a change stop going round?', html: '<p>In a ring or a star, nodes have to forward changes that are not their own. Without care, a change would circle for ever, applied again on every lap.</p><p>The cure is a passport. Each leader has an id, and every change carries the ids of all the nodes it has visited. When a leader receives a change with its own id already on it, it knows it has handled that one, and drops it.</p><p>With all-to-all, nobody has to forward anything. Each leader tells every other leader about its own writes, and that is all.</p>' }) +
      panel({ w: 6, bg: 'leaf', h: 'What happens when one dies?', html: '<p>In a ring, one dead leader breaks the chain. In a star, a dead hub cuts everybody off from everybody. The survivors are healthy and still cannot talk. You could route around the gap, but in most systems somebody has to do that by hand.</p><p>All-to-all has many paths, so no single failure cuts anybody off. That is its strength, and it brings a new problem.</p>' }) +
      check('topo.a') +
      panel({ w: 5, bg: 'ice', cap: 'Some links are faster than others. So one change can overtake another on the way.', cast: [{ who: 'moss', leader: true, mood: 'shock', say: 'Off? No, 180. Is something burning?' }] }) +
      panel({ w: 7, h: 'An old change that looks new', html: '<p>Ana sets the barn oven to 180 through Pim. The news reaches Quill first. There, Teo sees that the oven is on, finds the pie already done, and switches it off.</p><p>His change takes a fast link to Moss, while Ana’s is still crawling there. So Moss hears “off”, and then “180”. If she believes whatever came last, her oven stays hot while everybody else’s is off, and nothing will ever correct it.</p><p>It is the nut-free label again. One change was a reaction to the other, and the network does not know that. The same overtaking can tell a leader to edit a row that it has not even received yet.</p>' }) +
      lab({ play: 'overtake', h: 'Direct the strip: who left the oven on?', t: 'Ana sets the oven to 180. Teo sees that and turns it off. Make “off” reach Moss before “180” does, then try the three ways of putting them in order.', see: 'Teo’s change was a reaction to Ana’s. Clocks do not know that. Only a record of who had seen what can tell Moss which one is old news.' }) +
      panel({ w: 12, bg: 'lemon', h: 'Do not take ordering for granted', html: '<div class="cols"><p>Stamping each change with the time looks like an easy fix. It fails because clocks on different machines are never exactly right, and a clock that runs a little slow is enough to put a reaction before the thing it reacted to.</p><p>The proper tool is a <dfn>version vector</dfn>, a compact note of which earlier changes this one was based on. You will use one in the story “Three counters”.</p><p>Many multi-leader systems do not order changes well. If you use one, read its documentation closely, and test it under artificial delays, so that you know which guarantees you really have.</p></div>' }) +
      check('topo.b')
  });

  C.play.topo = function (root) {
    const who = ['pim', 'quill', 'moss', 'tock', 'fenn'], N = 5, pos = who.map((w, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [260 + 172 * Math.cos(a), 212 + 158 * Math.sin(a)]; });
    let links = L.presetLinks('ring', N), dead = [], mode = 'send', pick = null, run = 0, msg = 'A ring: each leader passes changes to the next. Tap one to send a write.', tone = 'meh';
    root.innerHTML = '<div class="wire"><div class="ctls"><div class="ctl"><b>Start from</b><div class="row"><button class="btn quiet" data-p="ring">Ring</button><button class="btn quiet" data-p="star">Star</button><button class="btn quiet" data-p="all">All-to-all</button><button class="btn quiet" data-p="none">Blank</button></div></div><div class="ctl"><b>Tapping a leader</b>' + seg('mode', [['send', 'sends a write'], ['ko', 'knocks it out']], mode, 'Tap action') + '</div></div><svg class="topo" viewBox="0 0 520 430" role="group" aria-label="Five leaders and the arrows between them. Keyboard: focus a leader, press L to start an arrow, move to another leader and press L again."></svg><p class="d-hint">Keyboard: Tab to a leader and press Enter to tap it. Press L on two leaders in turn to draw or remove an arrow.</p><p class="verdict" role="status" aria-live="polite"></p></div>';
    const svg = q('svg', root); let hot = [], reached = null, pull = null, moved = false;
    const ends = (a, b) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, o = 7; return [x1 + ux * 46 - uy * o, y1 + uy * 46 + ux * o, x2 - ux * 50 - uy * o, y2 - uy * 50 + ux * o].map((v) => v.toFixed(1)); };
    const draw = () => {
      svg.innerHTML = '<defs><marker id="ta" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1c1340"/></marker><marker id="tb" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#d6271a"/></marker></defs>' + links.map(([a, b]) => { const s = ends(a, b), h = hot.some((x) => x.a === a && x.b === b); return '<line class="' + (h ? 'hot' : 'lk') + '" x1="' + s[0] + '" y1="' + s[1] + '" x2="' + s[2] + '" y2="' + s[3] + '" marker-end="url(#' + (h ? 'tb' : 'ta') + ')"/>'; }).join('') +
        who.map((w, i) => { const d = dead.includes(i), g = reached && i in reached; return '<g class="tn" data-n="' + i + '" tabindex="0" role="button" aria-label="' + T.name(w) + (d ? ', knocked out' : g ? ', has the write' : '') + '" transform="translate(' + pos[i][0] + ' ' + pos[i][1] + ')"><circle r="42" fill="' + (d ? '#cfcbdd' : g ? '#d5f5e6' : '#fff') + '" stroke="#1c1340" stroke-width="' + (pick === i ? 7 : 4) + '"/>' + T.svg(w, { dead: d, mood: g ? 'talk' : 'ok' }).replace('<svg ', '<svg x="-24" y="-36" width="48" height="66" ') + '<text y="60" text-anchor="middle" paint-order="stroke" stroke="#dcf1ff" stroke-width="5">' + T.name(w) + (g && !d ? ' ✓' : '') + '</text></g>'; }).join('') + (pull && moved ? '<line class="pull" x1="' + pos[pull.a][0] + '" y1="' + pos[pull.a][1] + '" x2="' + pull.x + '" y2="' + pull.y + '" pointer-events="none"/>' : '');
      const v = q('.verdict', root); v.className = 'verdict ' + tone; v.innerHTML = msg;
    };
    const weak = () => { const w = L.weakSpots(N, links); return w.length === N ? 'Losing <b>any one leader</b> cuts others off.' : w.length ? 'Losing <b>' + w.map((i) => T.name(who[i])).join(' or ') + '</b> cuts others off.' : 'No single failure cuts anybody off.'; };
    const toggle = (a, b) => { const i = links.findIndex((l) => l[0] === a && l[1] === b); if (i >= 0) links.splice(i, 1); else links.push([a, b]); run++; hot = []; reached = null; tone = 'meh'; msg = (i >= 0 ? 'Removed' : 'Drew') + ' the arrow from ' + T.name(who[a]) + ' to ' + T.name(who[b]) + '. ' + weak(); draw(); };
    const tap = (i) => {
      if (mode === 'ko') { dead = dead.includes(i) ? dead.filter((x) => x !== i) : dead.concat(i); run++; hot = []; reached = null; tone = 'meh'; msg = T.name(who[i]) + (dead.includes(i) ? ' is out. Send a write and see who misses it.' : ' is back.'); return draw(); }
      if (dead.includes(i)) { tone = 'bad'; msg = T.name(who[i]) + ' is knocked out and cannot take a write.'; return draw(); }
      const r = L.spread(N, links, i, dead), me = ++run; reached = { [i]: 0 }; hot = []; draw();
      const end = () => { if (me !== run) return; hot = []; reached = r.got; tone = r.missed.length ? 'bad' : 'good'; msg = (r.missed.length ? '<b>' + r.missed.map((x) => T.name(who[x])).join(' and ') + ' never heard about it.</b> ' : '<b>Everyone awake has it.</b> ') + r.sent + (r.sent === 1 ? ' message' : ' messages') + ', ' + (r.ignored ? r.ignored + ' of them dropped by a leader that already had the change. ' : 'none wasted. ') + (r.direct ? 'Nobody had to forward it. ' : '') + weak(); draw(); };
      if (C.reduced()) return end();
      r.steps.forEach((st, k) => setTimeout(() => { if (me !== run || !svg.isConnected) return; hot = st; st.forEach((x) => { if (x.r === 'new') reached[x.b] = 1; }); draw(); }, k * 600)); setTimeout(end, r.steps.length * 600);
    };
    const xy = (e) => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * 520 / r.width, (e.clientY - r.top) * 430 / r.height]; };
    const near = (x, y) => pos.findIndex((p) => Math.hypot(p[0] - x, p[1] - y) < 52);
    svg.addEventListener('pointerdown', (e) => { const [x, y] = xy(e), i = near(x, y); if (i < 0) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } pull = { a: i, x, y }; moved = false; });
    svg.addEventListener('pointermove', (e) => { if (!pull) return; const [x, y] = xy(e); if (Math.hypot(x - pos[pull.a][0], y - pos[pull.a][1]) > 46) moved = true; pull.x = x; pull.y = y; if (moved) draw(); });
    svg.addEventListener('pointerup', (e) => { if (!pull) return; const [x, y] = xy(e), a = pull.a, b = near(x, y); pull = null; if (moved && b >= 0 && b !== a) toggle(a, b); else if (!moved) tap(a); else { msg = 'Let go on top of another leader to draw an arrow.'; draw(); } });
    svg.addEventListener('pointercancel', () => { pull = null; draw(); });
    svg.addEventListener('keydown', (e) => { const g = e.target.closest('.tn'); if (!g) return; const i = +g.dataset.n; const back = () => q('[data-n="' + i + '"]', svg).focus(); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); back(); } if (e.key.toLowerCase() === 'l') { if (pick === null) { pick = i; msg = 'Arrow starts at ' + T.name(who[i]) + '. Move to another leader and press L.'; draw(); } else { const a = pick; pick = null; if (a !== i) toggle(a, i); else draw(); } back(); } });
    on(root, 'click', '[data-p]', (b) => { links = L.presetLinks(b.dataset.p, N); run++; hot = []; reached = null; tone = 'meh'; msg = { ring: 'A ring: each leader passes changes to the next. ', star: 'A star: Pim is the hub and everything goes through him. ', all: 'All-to-all: everybody tells everybody directly. ', none: 'Blank. Draw your own arrows. ' }[b.dataset.p] + (b.dataset.p === 'none' ? '' : weak()); draw(); });
    on(root, 'click', '[data-seg]', (b) => { mode = b.dataset.v; qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    draw();
  };

  C.play.overtake = function (root) {
    C.director(root, {
      label: 'Two settings for one oven travel to a third leader', T: 10, scale: 0.2, unit: 'seconds',
      lanes: [{ who: 'pim', leader: true, name: 'Pim' }, { who: 'quill', leader: true, name: 'Quill' }, { who: 'moss', leader: true, name: 'Moss' }],
      events: [{ id: 'i1', from: 0, to: 1, s: 0.8, a: 2, label: '' }, { id: 'on', from: 0, to: 2, s: 0.8, a: 7.4, drag: 'arrive', gap: 0.6, label: '180', lp: 0.68, aria: 'Ana’s 180 reaches Moss' }, { id: 'off', from: 1, to: 2, s: 2.8, a: 4.6, drag: 'arrive', gap: 0.6, label: 'off', lp: 0.5, aria: 'Teo’s off reaches Moss' }],
      state: { by: 'arrival' },
      controls: (s) => '<div class="ctl"><b>Leaders decide which change is newer by</b>' + seg('by', [['arrival', 'Arrival'], ['clock', 'Timestamp (Quill’s clock is slow)'], ['vector', 'What each change had seen']], s.by, 'Ordering') + '</div>',
      evaluate: (e, s) => {
        const wrong = e.off.a < e.on.a, by = s.by, ok = by === 'vector' || (by === 'arrival' && !wrong);
        const P = [{ bg: 'leaf', cap: 'Ana, through Pim.', cast: [{ who: 'pim', leader: true, mood: 'talk', say: 'Oven at 180.' }] }, { bg: 'lemon', cap: 'Teo sees 180 and reacts.', cast: [{ who: 'quill', leader: true, mood: 'talk', say: 'Teo says off.' }] },
          { bg: 'ice', cap: wrong ? '“Off” reaches Moss first.' : '“180” reaches Moss first.', cast: [{ who: 'moss', leader: true, mood: wrong ? (by === 'vector' ? 'smug' : 'shock') : 'ok', say: wrong ? (by === 'vector' ? 'Off. And 180 is old news.' : 'Off. And now 180?') : '180. And then off.' }] },
          ok ? { bg: 'paper', cap: 'In the end, Moss has:', cast: [{ who: 'moss', leader: true, say: 'Oven off.' }] } : { bg: 'blush', cap: 'In the end, Moss has:', cast: [{ who: 'moss', leader: true, mood: 'worry', say: 'Oven at 180. Hot!' }] }];
        const v = by === 'vector' ? { tone: 'good', title: 'Right in either order.', text: wrong ? '“Off” says that its author had already seen the 180. So when the 180 turns up late, Moss knows it has been replaced, and drops it.' : '“Off” says that its author had seen the 180, so it may replace it.' } : by === 'clock' ? { tone: 'bad', title: 'The timestamps are wrong.', text: 'Quill’s clock runs behind, so “off” carries an earlier time than the 180 it answers. Every leader believes the 180 is newer, in whatever order they arrive.' } : wrong ? { tone: 'bad', title: 'The oven stays on.', text: 'Moss kept whatever came last, and that was the older change. She now disagrees with the other two for good.' } : { tone: 'good', title: 'Fine, by luck.', text: 'The 180 took a fast link this time. Slow it down.' };
        const a = Math.min(e.on.a, e.off.a), b = Math.max(e.on.a, e.off.a);
        return { panels: P, verdict: v, key: [wrong, by].join(), segs: [{ lane: 0, t0: 0.8, t1: 10, k: 'new' }, { lane: 1, t0: 2, t1: 10, k: 'new' }, { lane: 2, t0: a, t1: b, k: 'new' }, { lane: 2, t0: b, t1: 10, k: ok ? 'new' : 'alt' }] };
      }
    });
  };

  Object.assign(C.bank, {
    'topo.a': { c: 'topo', at: 'lab-topo', q: 'Your four leaders form a ring. One of them loses power for an hour. What do the other three notice?', o: [
      ['Nothing, because the ring closes the gap and carries on by itself', false, 'Most systems do not rewire themselves. Somebody has to change the routes by hand.'],
      ['Some changes no longer reach some of them', true, 'Every change has to pass through every link. One missing node breaks the only path there is.'],
      ['They elect a new hub', false, 'A ring has no hub, and the leaders do not vote on routes.']] },
    'topo.b': { c: 'topo', at: 'lab-overtake', q: 'Support reopens a ticket in one region. A colleague in another region sees that and closes it for good. A third region shows the ticket as open, even days later. All leaders send to each other directly. What probably happened?', o: [
      ['“Closed” arrived there before “reopened”, and the later arrival was kept', true, 'With several paths, a reaction can overtake the change it reacted to. The leader needs to know which of the two had seen the other.'],
      ['The third region is slow, and it will show the ticket as closed once it catches up', false, 'It has received both changes. It applied them in the wrong order, and no further message is coming to fix that.'],
      ['The change went round in a circle', false, 'Then it would arrive twice, and the ids it carries would give that away.']] }
  });
})();
