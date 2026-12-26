(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'nobody', title: 'Nobody is the boss', about: 'Leaderless replication and quorums', ground: 'sky', art: 'yellow', min: 7, quick: 6,
    ask: 'If there is no leader, how do you know which answer is up to date?', sfx: 'VOTE!', tilt: 6,
    cast: [{ who: 'quill' }, { who: 'pim', mood: 'talk' }, { who: 'moss' }, { who: 'tock', mood: 'smug' }],
    test: ['quo.a', 'quo.b', 'letter.quo'],
    moral: 'Write to several, read from several, trust the highest version. If w + r is greater than n, the two groups must share a node, so a read normally meets the latest write. There is no failover, because nobody was in charge.',
    html: () =>
      panel({ w: 6, bg: 'lemon', cap: 'The crew has had enough of elections. From now on, anybody may take a write.', cast: [{ who: 'pim', say: 'I resign.' }, { who: 'fenn', mood: 'shock', say: 'Who do we listen to?' }, { who: 'tock', mood: 'smug', say: 'Everyone. A bit.' }] }) +
      panel({ w: 6, h: 'Leaderless replication', html: '<p>In a <dfn>leaderless</dfn> database, any replica accepts writes. The client sends each write to several of them. In some systems it does so itself, and in others a <dfn>coordinator</dfn> node passes it on. A coordinator is not a leader, because it does not decide an order for the writes. That one difference shapes everything that follows.</p><p>Why would anyone want that? Amazon did, for its shopping baskets. A basket that refuses an item loses a sale, so taking the write mattered more than agreeing on it at once. In 2007 Amazon published how its Dynamo system did this. Cassandra, ScyllaDB and Riak took up the design, and it is still called <b>Dynamo-style</b>.</p><p>Beware of the name: Amazon’s DynamoDB is a different system, and it has a leader for each shard.</p>' }) +
      panel({ w: 12, bg: 'ice', h: 'How to live without a leader', html: '<div class="cols"><p><b>Writing.</b> The client sends the new value to all the replicas at once and waits until enough of them confirm. If one is down, the client does not care. Nothing has to be elected or switched.</p><p><b>Reading.</b> The replica that was down comes back without knowing what it missed. So reading from a single node is risky. The client asks several at once instead, and may get different answers.</p><p><b>Choosing.</b> Every value carries a version number or a timestamp. The client believes the highest one, even if only one node returned it and all the others said something older.</p></div>' }) +
      lab({ play: 'quorum', h: 'The round table', t: 'Knock somebody out, then write a new menu. Bring them back and read. Then change w and r until a read can miss the newest menu.', see: 'Every write gets a version number. A read asks several nodes and believes the highest one. Watch what a read does to a node with an old menu.' }) +
      panel({ w: 5, bg: 'leaf', h: 'Three numbers', html: '<ul><li><b>n</b>: how many replicas store this value</li><li><b>w</b>: how many must confirm a write</li><li><b>r</b>: how many must answer a read</li></ul><p>If <b>w + r &gt; n</b>, the group that took the write and the group that answers the read are too big to miss each other. They have to share at least one node, and that node has the new value. Clubs have the same rule: a decision counts only if enough members turned up, so that no two meetings can decide without somebody who was at both. The club calls that a <dfn>quorum</dfn>, and so do databases.</p><p>Requests usually go to all n nodes. The numbers w and r only say how many answers to wait for.</p>' }) +
      panel({ w: 7, bg: 'ice', h: 'Choosing them', html: table(['n,&nbsp;w,&nbsp;r', 'Nodes you can lose', 'What it suits'], [['3,&nbsp;2,&nbsp;2', '1', 'The usual starting point'], ['5, 3, 3', '2', 'More safety, more copies'], ['3, 3, 1', 'None for writes, 2 for reads', 'Fast reads. One dead node stops all writes'], ['3, 1, 1', '2', 'Fast and hard to stop, with stale reads likely']]) + '<p>A common choice is an odd n, with w and r both just over half. They need not be majorities, as long as the groups overlap.</p><p>You can also go below the line on purpose, with w + r no bigger than n. Requests then finish sooner and survive more failures, and more of the reads are out of date.</p><p>And if too few votes come in? Then your app gets an error, and it is worth deciding now what it will say to the customer. The error only tells you the count, two needed and one received, and not what is wrong with the rest.</p>' }) +
      check('quo.a') +
      lab({ play: 'odds', h: 'How stale can it get?', t: 'Tap a square to choose w and r. The number is the chance that a read misses the latest write, if that write reached exactly w nodes and the read hears from r random ones.', see: 'The zeros begin exactly where w + r passes n. Below that line you trade freshness for speed and for staying up. In real life the odds are usually better, since writes go on to reach the other nodes too.' }) +
      panel({ w: 12, h: 'How a node catches up', html: '<p>A node that was away has gaps, and there is no leader’s log to replay. Three mechanisms fill them. Each misses something, so real systems use them together:</p>' + table(['Mechanism', 'Who fills the gap', 'What it can miss'], [['<dfn>Hinted handoff</dfn>', 'A neighbour. While the node is away, it writes down the missed writes as hints. When the node returns, it delivers them and throws the notes away', 'Writes nobody took a note of, for example because the neighbour failed as well'], ['<dfn>Read repair</dfn>', 'A reader. It asked several nodes, saw that one answered with an old version, and writes the newer one back to it', 'Values that nobody reads. It is good for popular ones'], ['<dfn>Anti-entropy</dfn>', 'A background process that keeps comparing replicas and copies whatever is missing', 'Nothing in the end, but it can take a long time to get there. It also copies in no particular order, unlike a leader’s log']]) }) +
      panel({ w: 5, bg: 'pink', cap: 'No leader means no failover. When a node is out, the others carry on, and nobody holds a vote.', cast: [{ who: 'moss', dead: true }, { who: 'quill', say: 'Moss is out? I hadn’t noticed.' }] }) +
      panel({ w: 7, h: 'n is not the size of the cluster', full: 'quorums in larger clusters', html: '<p>A cluster may have a hundred nodes while each value is stored on just n of them, say three. So the data can be sharded and grow far beyond one machine, and each value still has its own small group and its own quorum.</p>' }) +
      check('quo.b')
  });

  C.play.quorum = function (root) {
    const who = ['quill', 'pim', 'moss', 'tock', 'fenn'], MENU = ['stew', 'curry', 'tacos', 'soup', 'pasta', 'salad', 'dumplings'];
    let n, w, r, nodes, ver, log, tone, wr, rd, hints, seed = 4; const rnd = L.rng(99);
    const init = (N) => { n = N; w = r = (N + 1) / 2; nodes = Array.from({ length: n }, () => ({ v: 'stew', ts: 1, up: true })); ver = 1; wr = []; rd = []; hints = {}; log = 'Everyone has menu 1, stew.'; tone = 'meh'; };
    init(3);
    root.innerHTML = '<div class="ctls"><div class="ctl"><b>Replicas (n)</b>' + seg('n', [[3, 3], [5, 5]], 3, 'Replicas') + '</div><div class="ctl"><b>Write needs (w)</b><span class="stepper"><button data-w="-1" aria-label="Lower w">-</button><output data-ow></output><button data-w="1" aria-label="Raise w">+</button></span></div><div class="ctl"><b>Read needs (r)</b><span class="stepper"><button data-r="-1" aria-label="Lower r">-</button><output data-or></output><button data-r="1" aria-label="Raise r">+</button></span></div><div class="ctl"><b>Overlap?</b><span class="note sum"></span></div></div><div class="qt"></div><p class="verdict" role="status" aria-live="polite"></p><div class="row"><button class="btn hot" data-go="write">Write a new menu</button><button class="btn" data-go="read">Read the menu</button><button class="btn quiet" data-go="slow">Write, but only w nodes get it</button><button class="btn quiet" data-go="anti">Run anti-entropy</button></div>';
    const nm = (l) => l.map((i) => T.name(who[i])).join(l.length === 2 ? ' and ' : ', ');
    const shuffle = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    const draw = () => {
      q('[data-ow]', root).textContent = w; q('[data-or]', root).textContent = r; const s = q('.sum', root); s.textContent = w + ' + ' + r + (w + r > n ? ' > ' : ' ≤ ') + n + (w + r > n ? ', always' : ', not always'); s.className = 'note sum ' + (w + r > n ? 'new' : 'old');
      q('.qt', root).innerHTML = nodes.map((x, i) => '<button class="node' + (x.up ? '' : ' down') + (wr.includes(i) ? ' wr' : '') + (rd.includes(i) ? ' rd' : '') + '" data-i="' + i + '" aria-label="' + T.name(who[i]) + ', menu ' + x.ts + ' ' + x.v + (x.up ? ', tap to knock out' : ', out, tap to bring back') + '">' + T.svg(who[i], { dead: !x.up, mood: rd.includes(i) ? 'talk' : 'ok' }) + '<b>' + T.name(who[i]) + '</b><span class="note ' + (x.ts === ver ? 'new' : 'old') + '">' + x.ts + ': ' + x.v + '</span>' + (hints[i] ? '<small>holds a hint for ' + nm(hints[i]) + '</small>' : '') + '<small>' + (!x.up ? 'out' : rd.includes(i) ? 'answered the read' : wr.includes(i) ? 'took the write' : '') + '</small></button>').join('');
      const v = q('.verdict', root); v.className = 'verdict ' + tone; v.innerHTML = log;
    };
    on(root, 'click', '[data-i]', (b) => {
      const i = +b.dataset.i, x = nodes[i]; x.up = !x.up; wr = []; rd = [];
      if (x.up) { const h = Object.keys(hints).find((k) => hints[k].includes(i) && nodes[k].up); if (h !== undefined) { x.v = nodes[h].v; x.ts = nodes[h].ts; hints[h] = hints[h].filter((z) => z !== i); if (!hints[h].length) delete hints[h]; log = '<b>Hinted handoff.</b> ' + T.name(who[i]) + ' is back, and ' + T.name(who[h]) + ' passed on the write that was missed.'; tone = 'good'; } else { log = T.name(who[i]) + ' is back' + (x.ts < ver ? ' with an old menu. Read, and see what happens.' : '.'); tone = 'meh'; } }
      else { log = T.name(who[i]) + ' is out. Everybody else carries on. No election.'; tone = 'meh'; } draw(); q('[data-i="' + i + '"]', root).focus();
    });
    on(root, 'click', '[data-w],[data-r]', (b) => { if (b.dataset.w) w = Math.max(1, Math.min(n, w + +b.dataset.w)); else r = Math.max(1, Math.min(n, r + +b.dataset.r)); wr = []; rd = []; log = w + r > n ? 'Any ' + w + ' and any ' + r + ' out of ' + n + ' must share at least ' + (w + r - n) + '.' : 'A read of ' + r + ' can miss all ' + w + ' nodes that took the write.'; tone = 'meh'; draw(); });
    on(root, 'click', '[data-seg]', (b) => { init(+b.dataset.v); qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    on(root, 'click', '[data-go]', (b) => {
      const up = nodes.map((x, i) => i).filter((i) => nodes[i].up), go = b.dataset.go; rd = []; wr = [];
      if (go === 'write' || go === 'slow') {
        const got = go === 'slow' ? shuffle(up).slice(0, w) : up; const v = MENU[ver % MENU.length]; ver++; got.forEach((i) => { nodes[i].v = v; nodes[i].ts = ver; }); wr = got; const ok = got.length >= w;
        const away = nodes.map((x, i) => i).filter((i) => !nodes[i].up); hints = {}; if (go === 'write' && away.length && got.length) hints[got[0]] = away;
        log = ok ? '<b>Written.</b> ' + nm(got) + ' confirmed menu ' + ver + ', and ' + w + (w > 1 ? ' were' : ' was') + ' needed.' + (go === 'slow' && got.length < up.length ? ' The rest have not received it yet.' : '') + (hints[got[0]] ? ' ' + T.name(who[got[0]]) + ' keeps a hint for ' + nm(away) + '.' : '') : got.length ? '<b>The write failed.</b> Only ' + got.length + ' of the ' + w + ' needed confirmed. The ones that took it keep it anyway: nothing is rolled back.' : '<b>The write failed.</b> Nobody is awake.'; tone = ok ? 'good' : 'bad';
      }
      if (go === 'read') {
        if (up.length < r) { log = '<b>The read failed.</b> ' + r + ' answers needed, ' + up.length + ' available.'; tone = 'bad'; }
        else { rd = shuffle(up).slice(0, r); const best = Math.max.apply(null, rd.map((i) => nodes[i].ts)), src = nodes[rd.find((i) => nodes[i].ts === best)], old = rd.filter((i) => nodes[i].ts < best), stale = best < ver; log = (stale ? '<b>Out of date.</b> ' : '<b>Up to date.</b> ') + nm(rd) + ' answered, and the highest version was ' + best + ', ' + src.v + '.' + (stale ? ' Menu ' + ver + ' exists, but none of them had it.' : '') + (old.length ? ' <b>Read repair:</b> ' + nm(old) + ' had an old menu and just got the newer one.' : ''); old.forEach((i) => { nodes[i].v = src.v; nodes[i].ts = best; }); tone = stale ? 'bad' : 'good'; }
      }
      if (go === 'anti') { const best = up.reduce((m, i) => (nodes[i].ts > nodes[m].ts ? i : m), up[0]); let c = 0; up.forEach((i) => { if (nodes[i].ts < nodes[best].ts) { nodes[i].v = nodes[best].v; nodes[i].ts = nodes[best].ts; c++; } }); log = '<b>Anti-entropy.</b> ' + (c ? 'Compared the awake nodes and fixed ' + c + '.' : 'Compared the awake nodes and found nothing to fix.'); tone = 'good'; }
      draw();
    });
    draw();
  };

  C.play.odds = function (root) {
    let n = 5, w = 2, r = 2; root.innerHTML = '<div class="ctl"><b>Replicas (n)</b>' + seg('n', [[3, 3], [5, 5], [7, 7]], 5, 'Replicas') + '</div><div class="two a" style="align-items:center"><div class="grid2" style="overflow-x:auto;padding:4px"></div><p class="verdict" role="status"></p></div>';
    const pct = (p) => (p === 0 ? '0' : p === 1 ? '100%' : p < 0.1 ? (p * 100).toFixed(1) + '%' : Math.round(p * 100) + '%');
    const draw = () => {
      const k = Array.from({ length: n }, (x, i) => i + 1); q('.grid2', root).innerHTML = '<table class="heat"><thead><tr><th></th>' + k.map((x) => '<th scope="col">r=' + x + '</th>').join('') + '</tr></thead><tbody>' + k.map((a) => '<tr><th scope="row">w=' + a + '</th>' + k.map((b) => { const p = L.staleOdds(n, a, b); return '<td><button data-c="' + a + ',' + b + '" aria-pressed="' + (a === w && b === r) + '" style="background:' + (p === 0 ? '#45c596' : p < 0.15 ? '#fff0b0' : p < 0.4 ? '#ffc65c' : '#ff9a86') + '">' + pct(p) + '</button></td>'; }).join('') + '</tr>').join('') + '</tbody></table>';
      const p = L.staleOdds(n, w, r), v = q('.verdict', root); v.className = 'verdict ' + (p === 0 ? 'good' : p < 0.4 ? 'meh' : 'bad'); v.innerHTML = '<b>n=' + n + ', w=' + w + ', r=' + r + '.</b> ' + (p === 0 ? 'The groups always overlap, so no read misses the write.' : 'About ' + pct(p) + ' of reads miss it.') + ' Writes keep working with ' + (n - w) + ' ' + (n - w === 1 ? 'node' : 'nodes') + ' down, reads with ' + (n - r) + ' down.';
    };
    on(root, 'click', '[data-c]', (b) => { [w, r] = b.dataset.c.split(',').map(Number); draw(); q('[data-c="' + w + ',' + r + '"]', root).focus(); });
    on(root, 'click', '[data-seg]', (b) => { n = +b.dataset.v; w = Math.min(w, n); r = Math.min(r, n); qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    draw();
  };

  Object.assign(C.bank, {
    'quo.a': { c: 'quo', at: 'lab-quorum', q: 'n = 5 and w = 2. What is the smallest r that guarantees overlap with the last successful write?', o: [
      ['r = 3', false, '2 + 3 = 5, which equals n. The read could hear from exactly the three nodes that missed the write.'],
      ['r = 4', true, '2 + 4 = 6, which is more than 5. At least one of the four must have the write.'],
      ['r = 2, the same as w', false, 'Two writers and two readers out of five can easily be four different nodes.']] },
    'quo.b': { c: 'quo', at: 'lab-quorum', q: 'A node was down for an hour. Some values written in that hour are never read. What brings that node up to date on them?', o: [
      ['Read repair by the clients', false, 'That happens when a client reads the value. Nobody reads these.'],
      ['Hinted handoff or anti-entropy', true, 'Neighbours deliver the hints they saved, and the background comparison finds whatever is left.'],
      ['A failover to a healthier node', false, 'There is no leader here to fail over from.']] }
  });
})();
