(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'world', title: 'Three kitchens, three continents', about: 'Leaderless databases across several regions', ground: 'violet', art: 'leaf', min: 6, quick: 0,
    ask: 'When your replicas sit on three continents, whose answers are worth waiting for?', sfx: 'HELLO?', tilt: 5,
    cast: [{ who: 'quill', mood: 'talk' }, { who: 'moss', mood: 'worry' }],
    test: ['world.a', 'world.b', 'letter.world'],
    moral: 'Across regions, the question is whose confirmation you wait for. A quorum near you is quick and survives a distant outage, but readers far away may see old data. A quorum across regions is safer to read from, and every request pays for the distance.',
    html: () =>
      panel({ w: 5, bg: 'lemon', cap: 'Potluck now has a kitchen in Lisbon, one in Quito and one in Osaka. Three servers in each, and still nobody in charge.', cast: [{ who: 'quill', say: 'Did Osaka get it?' }, { who: 'moss', mood: 'worry', say: 'Ask again in a quarter of a second.' }] }) +
      panel({ w: 7, h: 'Leaderless suits a big world', html: '<p>A leaderless database already expects conflicting writes, broken connections and replies that take too long. Links between continents bring plenty of all three, so the design carries over well.</p><p>What changes is the cost of waiting. A neighbour in your own region answers in a millisecond or two. A replica on another continent needs a hundred or two hundred. So it matters a great deal <b>which</b> replicas have to answer, and not only how many.</p>' }) +
      panel({ w: 12, h: 'One trip per region', html: '<div class="cols"><p>In Cassandra and ScyllaDB, your client talks to a <dfn>coordinator</dfn>: a node in its own region that takes care of the request. For a write, the coordinator contacts every replica nearby. To each distant region it sends just <b>one</b> message, and the node that receives it passes the write on to its neighbours there. So the data crosses each expensive link once, however many replicas are on the other side.</p><p>You then choose which confirmations count. The choice is called a <dfn>consistency level</dfn>, and it can be different for every request. All replicas get the write in any case. The level only decides how many of them you wait for, and where.</p></div>' }) +
      lab({ play: 'levels', h: 'Whose answer do you wait for?', t: 'Nine replicas in three regions, and you are in the first. Choose which confirmations a write needs. Then cut off a region.', see: 'A local quorum never waits for an ocean and never notices a distant region going dark. A reader over there may see old data for a while.' }) +
      panel({ w: 12, bg: 'ice', h: 'The three choices by name', html: table(['Wait for', 'Cassandra calls it', 'Good', 'Bad'], [['A majority in your region', '<code>LOCAL_QUORUM</code>', 'Fast, and does not care what happens overseas', 'Distant readers can see old data. If your whole region is destroyed, the newest writes may go with it'], ['A majority of all replicas', '<code>QUORUM</code>', 'Survives the loss of one region, and any two such requests overlap', 'At least one answer has to come from far away'], ['A majority in every region', '<code>EACH_QUORUM</code>', 'Nearby quorum reads are current in every region', 'As slow as the farthest region, and one unreachable region stops all writes']]) }) +
      check('world.a') +
      panel({ w: 5, bg: 'mint', cap: 'The write was confirmed in Lisbon. A moment later, somebody opens the same page in Osaka.', cast: [{ who: 'teo', mood: 'cross', say: 'It says the party is on Friday.' }, { who: 'mina', mood: 'worry', say: 'I just moved it!' }] }) +
      panel({ w: 7, h: 'Two quorums that never meet', html: '<p>The rule “w + r is more than n” only helps if both sides count the <b>same</b> group of replicas. Two of three in Lisbon and two of three in Osaka are both quorums. They have no node in common, so nothing forces the reader to see the write.</p><p>The write is on its way in the background and normally arrives within a second. If that is not good enough for a certain page, raise the level for that one request, or send the user back to the region where the write was made.</p>' }) +
      lab({ play: 'farread', h: 'Write there, read here', t: 'Mina writes in Lisbon. The reader looks an instant later, before any background copying has finished. Choose both levels and move the reader around.', see: 'Two local quorums overlap only inside one region. As soon as the reader sits elsewhere, somebody has to pay for a long trip: the writer in full, or both sides a little.' }) +
      panel({ w: 6, bg: 'leaf', h: 'Riak draws the line elsewhere', html: '<p>In Riak, each region is a complete cluster of its own. Clients only talk to the one near them, and n counts only the replicas in that region. A separate background process copies changes between clusters.</p><p>That is quite close to multi-leader replication, with a whole leaderless cluster in the place of each leader. It is easy to reason about. A request never waits for another continent, even if you would like it to.</p>' }) +
      panel({ w: 6, bg: 'blush', h: 'Conflicts are still yours', html: '<p>None of the levels stops two people on two continents from changing the same record in the same second. Overlapping groups help a reader find the newest value. They do not help when two writes both have a claim to be the newest.</p><p>So everything from “Two truths” still applies: avoid, merge, keep both, or accept that one gets lost. Cassandra and ScyllaDB settle it with timestamps, which means last write wins.</p>' }) +
      check('world.b')
  });

  C.play.levels = function (root) {
    const s = { lv: 'local', cut: -1 }, R = ['Lisbon (you)', 'Quito', 'Osaka'];
    root.innerHTML = '<div class="ctls"><div class="ctl"><b>The write needs</b>' + seg('lv', [['local', 'Two of three here'], ['global', 'Five of all nine'], ['each', 'Two in every region']], 'local', 'Consistency level') + '</div><div class="ctl"><b>Cut off</b>' + seg('cut', [[-1, 'Nobody'], [1, 'Quito'], [2, 'Osaka']], -1, 'Region cut off') + '</div></div><div class="three"></div><p class="verdict" role="status"></p>';
    const draw = () => {
      const r = L.regionWrite(s.lv, s.cut); const need = { local: [2, 0, 0], each: [2, 2, 2], global: null }[s.lv];
      q('.three', root).innerHTML = R.map((n, g) => { const out = s.cut === g, k = (need ? need[g] : s.cut === 1 ? [3, 0, 2][g] : [3, 2, 0][g]); return '<div class="node' + (out ? ' down' : '') + '"><b>' + n + '</b><div class="cast" style="gap:2px">' + ['quill', 'pim', 'moss'].map((w, i) => T.svg(w, { dead: out, mood: i < k ? 'talk' : 'ok' }).replace('<svg ', '<svg style="width:48px" ')).join('') + '</div><span>' + (out ? 'unreachable' : k ? 'you wait for ' + k + ' here' : 'hears about it, no need to wait') + '</span></div>'; }).join('');
      const v = q('.verdict', root); v.className = 'verdict ' + (r.ms === null ? 'bad' : r.ms < 10 ? 'good' : 'meh'); v.innerHTML = (r.ms === null ? '<b>The write fails.</b> One region cannot confirm, and you asked for every region.' : '<b>About ' + r.ms + ' ms.</b> ' + (s.lv === 'local' ? 'Only your neighbours need to answer.' : s.lv === 'each' ? 'You wait for the farthest region.' : s.cut === 1 ? 'Six replicas are left. Five must answer, and two of those are in Osaka.' : 'Three answers are local, and the other two come from Quito.')) + ' The write crosses a long link ' + (r.crossSmart === 1 ? 'once' : 'twice') + ', where contacting each distant replica directly would take ' + r.crossNaive + ' trips.';
    };
    on(root, 'click', '[data-seg]', (b) => { s[b.dataset.seg] = b.dataset.seg === 'cut' ? +b.dataset.v : b.dataset.v; qa('[data-seg="' + b.dataset.seg + '"]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    draw();
  };

  C.play.farread = function (root) {
    const s = { w: 'local', r: 'local', at: 2 }, R = ['Lisbon', 'Quito', 'Osaka'], LV = [['local', 'Two of three nearby'], ['global', 'Five of all nine'], ['each', 'Two in every region']];
    root.innerHTML = '<div class="ctls"><div class="ctl"><b>Mina’s write waits for</b>' + seg('w', LV, s.w, 'Write level') + '</div><div class="ctl"><b>The read waits for</b>' + seg('r', LV.slice(0, 2), s.r, 'Read level') + '</div><div class="ctl"><b>The reader is in</b>' + seg('at', R.map((n, i) => [i, n]), s.at, 'Where the reader is') + '</div></div><div class="three"></div><p class="verdict" role="status"></p>';
    const draw = () => {
      const d = L.farRead(s.w, s.r, s.at), has = d.write, asks = d.unlucky;
      q('.three', root).innerHTML = R.map((n, g) => '<div class="node"><b>' + n + '</b><div class="cast" style="gap:4px">' + ['quill', 'pim', 'moss'].map((w, i) => { const k = g * 3 + i, h = has.includes(k), a = asks.includes(k); return '<div class="rep' + (h ? ' has' : '') + (a ? ' asked' : '') + '">' + T.svg(w, { mood: h ? 'talk' : 'ok' }) + '<small>' + (h ? 'new' : 'old') + (a ? ', asked' : '') + '</small></div>'; }).join('') + '</div></div>').join('');
      const v = q('.verdict', root), pc = Math.round(d.miss * 100); v.className = 'verdict ' + (d.miss === 0 ? 'good' : 'bad');
      v.innerHTML = (d.miss === 0 ? '<b>The read always sees the write.</b> Whichever nodes answer, at least one of them confirmed it.' : d.miss === 1 ? '<b>The read cannot see it yet.</b> The two groups are in different regions and share nobody.' : '<b>It depends on who answers.</b> ' + (pc < 1 ? 'Fewer than one in a hundred' : pc + ' in 100') + ' possible pairs of groups miss each other. The picture shows an unlucky one.') + ' The write takes about ' + d.writeMs + ' ms and the read about ' + d.readMs + ' ms.';
    };
    on(root, 'click', '[data-seg]', (b) => { const k = b.dataset.seg; s[k] = k === 'at' ? +b.dataset.v : b.dataset.v; qa('[data-seg="' + k + '"]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    draw();
  };

  Object.assign(C.bank, {
    'world.a': { c: 'world', at: 'lab-levels', q: 'Your app writes with a quorum in every region. The cable to one distant region breaks. What do users near you notice?', o: [
      ['Nothing, because two of the three regions are still healthy', false, 'That would be true for a local quorum. You asked for confirmations from every region, and one cannot send any.'],
      ['Writes fail everywhere until the cable is repaired', true, 'Every region has a veto. It is the same trap as making every follower synchronous.'],
      ['Writes succeed, but slowly', false, 'No amount of waiting helps. The missing confirmations cannot arrive.']] },
    'world.b': { c: 'world', at: 'lab-farread', q: 'You write in Europe with a local quorum. A second later, a user in Asia reads with a local quorum there. What might they see?', o: [
      ['Certainly the new value, because both used quorums', false, 'Those are two separate groups in two regions. They need not have a single node in common.'],
      ['Possibly the old value', true, 'Your write only waited for European nodes. The copy to Asia travels in the background.'],
      ['An error, because the regions disagree', false, 'The Asian replicas have no idea they are behind. They answer confidently with what they have.']] }
  });
})();
