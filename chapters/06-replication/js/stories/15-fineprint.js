(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'fineprint', title: 'The fine print', about: 'Where quorums leak, and how to notice staleness', ground: 'orange', art: 'blush', min: 4, quick: 0,
    ask: 'If w + r is greater than n, can a read still be wrong?', sfx: 'PSST', tilt: -6,
    cast: [{ who: 'tock', mood: 'smug' }, { who: 'fenn', mood: 'worry' }],
    test: ['fine.a', 'fine.b', 'letter.fine'],
    moral: 'Quorums make stale reads unlikely. They do not make them impossible. Treat w and r as dials for the odds, measure how far behind your replicas are, and use something stronger where a stale read would do harm.',
    html: () =>
      panel({ w: 6, bg: 'lemon', cap: 'Three replicas, w = 2, r = 2. Two plus two is more than three. On paper, every read meets the latest write.', cast: [{ who: 'tock', mood: 'smug', say: 'I’d bet my batteries on it.' }] }) +
      panel({ w: 6, bg: 'blush', cap: 'Bram has been reading the footnotes.', cast: [{ who: 'bram', mood: 'smug', say: 'Seven ways to lose your batteries.' }] }) +
      lab({ play: 'leaks', h: 'Break the quorum', t: 'Choose a mishap and step through it. After each step, the panel lists every pair of nodes a read could hear from, and what that pair would answer.', see: 'Each time, the arithmetic was right and one of its assumptions was not: that nodes keep what they accept, that everyone agrees who the replicas are, or that versions reflect the real order.' }) +
      panel({ w: 7, bg: 'ice', h: 'So what are w and r good for?', html: '<p>They set the odds. Bigger numbers make stale reads rarer. Smaller ones make requests faster and harder to stop. What they do not give you is a promise. Dynamo-style databases are built for jobs that can live with eventual consistency, and w and r are dials for how often it shows.</p><p>Quorums do not give you read-your-writes, monotonic reads or consistent prefix automatically either. If you need those, you need more than a quorum. For something that must be right every time, use transactions or a system that agrees on one order for all writes.</p>' }) +
      panel({ w: 5, bg: 'leaf', h: 'Sloppy quorums', html: '<p>Suppose a network cut hides all the usual replicas of a value, yet other nodes are reachable. A strict quorum has to refuse the write. Or a neighbour can take the parcel in, as neighbours do, and hand it over when the owner is back. That is a <dfn>sloppy quorum</dfn>. In Cassandra you ask for it by writing with the level <code>ANY</code>.</p><p>The write goes through, but no read is guaranteed to find it until it has been handed to its proper owners. For some apps that beats an error message.</p>' }) +
      check('fine.a') +
      panel({ w: 6, h: 'Watch the lag: with a leader', cast: [{ who: 'moss', mood: 'worry', say: 'I’m at 90,954.' }, { who: 'pim', leader: true, say: 'I’m at 91,204.' }], html: '<p>Everybody applies the same log in the same order, so each node has a position in it. Subtract, and you have the lag. Moss is 250 entries behind. At 50 writes a second, that is about five seconds.</p><p>Most databases publish this number, so put it on a dashboard with an alert. Even if your app can live with old data, you want to know when it is suddenly ten minutes old.</p>' }) +
      panel({ w: 6, h: 'Watch the lag: without one', cast: [{ who: 'fenn', mood: 'worry', say: 'I’m at… it’s complicated.' }], html: '<p>With no agreed order, there is no position to subtract. You can count the hints waiting for delivery. That says something about health, but it is hard to turn into “how old are my reads?”.</p><p>Watch it all the same. Falling far behind usually means a sick network or an overloaded node. “Eventually” only helps your operations team once there is a number next to it.</p>' }) +
      bonus({ h: 'The three-hour rule', html: '<p>In Apache Cassandra, neighbours stop collecting hints for a node that has been away longer than <code>max_hint_window</code>, three hours by default. After that, hinted handoff alone will not bring it up to date. Run a repair, which is Cassandra’s name for anti-entropy.</p>' }) +
      check('fine.b')
  });

  C.play.leaks = function (root) {
    const N = (v, ts) => ({ v, ts, up: true }), fresh = () => [N('stew', 1), N('stew', 1), N('stew', 1)], W = ['quill', 'pim', 'moss', 'tock', 'fenn'];
    const set = (l, i, v, ts) => { l[i] = N(v, ts); };
    const CASES = [
      { t: 'A restored disk', n: 3, home: [0, 1, 2], steps: [['The menu changes to curry. Quill and Pim confirm. That is two, so it counts as written.', (x) => { set(x, 0, 'curry', 2); set(x, 1, 'curry', 2); }], ['Pim’s disk dies. He gets a new one, filled from Moss’s copy, which never had the curry.', (x) => { set(x, 1, 'stew', 1); }]], end: 'Curry now lives on one node only, fewer than w. The overlap that the sum promised is gone.' },
      { t: 'A failed write', n: 3, home: [0, 1, 2], steps: [['Mina writes curry. Quill saves it. Pim and Moss have full disks. One confirmation is not enough, so Mina is told it failed.', (x) => { set(x, 0, 'curry', 2); }], ['Nobody undoes it on Quill.', () => {}]], end: 'A write that was reported as failed may show up in a later read, or may not.' },
      { t: 'Reading mid-write', n: 3, home: [0, 1, 2], steps: [['Curry is on its way. It has reached Quill so far. Ana reads from Quill and Pim and sees curry.', (x) => { set(x, 0, 'curry', 2); }], ['A moment later, Teo reads from Pim and Moss. The write has still not arrived there.', () => {}]], end: 'The earlier reader saw the new menu and the later one saw the old menu.' },
      { t: 'A fast clock', n: 3, home: [0, 1, 2], steps: [['Versions here are timestamps. At 12:00 Teo writes soup through a node whose clock is an hour fast. It is stamped 13:00.', (x) => { [0, 1, 2].forEach((i) => set(x, i, 'soup', 1300)); }], ['At 12:05 Mina writes salad, stamped 12:05. Every node compares, finds 13:00 higher, and keeps soup.', () => {}]], end: 'Mina’s newer write was confirmed and dropped. The replicas agree perfectly, on the wrong thing.' },
      { t: 'Moving house', n: 4, home: [0, 1, 3], steps: [['Moss’s share of the data is being moved to Tock. The writer still has the old list, and curry goes to Pim and Moss.', (x) => { set(x, 1, 'curry', 2); set(x, 2, 'curry', 2); }], ['The reader already has the new list: Quill, Pim, Tock.', () => {}]], end: 'Writer and reader disagree about who the three replicas are, so their groups need not overlap.' },
      { t: 'Two writes at once', n: 3, home: [0, 1, 2], tie: true, steps: [['Mina writes soup and Teo writes tacos at the same time. Neither knows about the other.', () => {}], ['Quill hears soup last. Pim and Moss hear tacos last. Each keeps whatever came last.', (x) => { set(x, 0, 'soup', 2); set(x, 1, 'tacos', 2); set(x, 2, 'tacos', 2); }]], end: 'Without a rule for conflicts, the copies stay different for good. The story “Who knew what?” sorts this out.' },
      { t: 'A sloppy quorum', n: 5, home: [0, 1, 2], steps: [['A network cut hides Quill, Pim and Moss from Mina. Tock and Fenn accept her curry on their behalf.', (x) => { set(x, 3, 'curry', 2); set(x, 4, 'curry', 2); }], ['Teo can reach the usual three and reads from them.', () => {}], ['The network heals. Tock and Fenn hand the curry over to the proper owners.', (x) => { [0, 1, 2].forEach((i) => set(x, i, 'curry', 2)); }]], end: 'Two nodes confirmed, but not the two a reader would ask. After the handoff, all is well again.' }];
    let c = 0, k = 0, nodes;
    const reset = () => { k = 0; nodes = fresh(); while (nodes.length < CASES[c].n) nodes.push(N(CASES[c].t === 'Moving house' ? 'stew' : '-', CASES[c].t === 'Moving house' ? 1 : 0)); };
    root.innerHTML = '<div class="ctl"><b>Mishap</b>' + seg('c', CASES.map((x, i) => [i, x.t]), 0, 'Mishap') + '</div><div class="qt"></div><p class="verdict meh" role="status" aria-live="polite"></p><div class="ctl"><b class="rl"></b><div class="reads"></div></div><div class="row"><button class="btn hot" data-next></button></div>';
    const draw = () => {
      const K = CASES[c], end = k === K.steps.length;
      q('.qt', root).innerHTML = nodes.map((x, i) => '<div class="node' + (K.home.includes(i) ? '' : ' down') + '">' + T.svg(W[i], { mood: x.ts > 1 ? 'talk' : 'ok' }).replace('<svg ', '<svg style="width:58px" ') + '<b>' + T.name(W[i]) + '</b><span class="note ' + (x.ts > 1 ? 'new' : nodes.some((z) => z.ts > 1) ? 'old' : '') + '">' + x.v + '</span>' + (K.home.includes(i) ? '' : '<small>not on the reader’s list</small>') + '</div>').join('');
      const rs = L.combos(K.home, 2).map((p) => { const a = nodes[p[0]], b = nodes[p[1]]; return { p, v: a.ts === b.ts && a.v !== b.v ? a.v + ' or ' + b.v : a.ts >= b.ts ? a.v : b.v }; }), kinds = [...new Set(rs.map((x) => x.v))];
      q('.rl', root).textContent = 'What a read of two nodes returns' + (kinds.length > 1 ? ': it depends which two' : ''); q('.reads', root).innerHTML = rs.map((x) => '<span class="note ' + (kinds.length > 1 && x.v === kinds[kinds.length - 1] ? 'old' : '') + '">' + T.name(W[x.p[0]]) + ' and ' + T.name(W[x.p[1]]) + ': ' + x.v + '</span>').join('');
      const v = q('.verdict', root); v.innerHTML = k === 0 ? 'Three replicas, all serving stew. Press the button to begin.' : esc(K.steps[k - 1][0]) + (end ? ' <b>' + K.end + '</b>' : ''); v.className = 'verdict ' + (end ? (c === 6 ? 'good' : 'bad') : 'meh');
      q('[data-next]', root).textContent = end ? 'Play it again' : 'Next panel';
    };
    on(root, 'click', '[data-next]', () => { if (k === CASES[c].steps.length) reset(); else { CASES[c].steps[k][1](nodes); k++; } draw(); });
    on(root, 'click', '[data-seg]', (b) => { c = +b.dataset.v; reset(); qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    reset(); draw();
  };

  Object.assign(C.bank, {
    'fine.a': { c: 'fine', at: 'lab-leaks', q: 'With n = 3, w = 2, r = 2, a write is reported as failed because only one node saved it. What will later reads show?', o: [
      ['Always the old value, since it failed', false, 'Failed here means “not enough confirmations”. The node that did save it keeps it, and a read may ask that node.'],
      ['Sometimes the new value and sometimes the old one', true, 'It depends on whether the read hears from the one node that saved it. Nothing was rolled back.'],
      ['An error, until somebody fixes it', false, 'Reads only need two answers and they will get them. No node knows that anything is wrong.']] },
    'fine.b': { c: 'fine', at: 'lab-leaks', q: 'Why is replication lag easier to measure with a single leader?', o: [
      ['With a leader, replicas are never more than a moment behind', false, 'They can fall minutes behind too. The difference lies in what you can count.'],
      ['Every node has a position in the same log', true, 'Leaderless nodes apply writes in different orders, so there is no common position to compare.'],
      ['The leader refuses to answer when a follower is behind', false, 'It carries on happily, and that is why you need the metric.']] }
  });
})();
