(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'annual', title: 'The big annual', about: 'Design four systems and survive a bad week', ground: 'coral', art: 'yellow', min: 8, quick: 6,
    ask: 'Four clients, four different problems. Which kind of replication would you give each of them?', sfx: 'FINALE', tilt: -6,
    cast: [{ who: 'quill' }, { who: 'pim', leader: true, mood: 'talk' }, { who: 'moss', mood: 'smug' }],
    moral: 'Start with one leader and a few followers. Add leaders when people must write while far apart or offline. Go leaderless when refusing a write is worse than an occasionally old read. Then say plainly what happens to a write that nobody else has seen yet.',
    html: () =>
      panel({ w: 5, bg: 'lemon', cap: 'The crew goes freelance. Four clients are waiting outside.', cast: [{ who: 'pim', leader: true, mood: 'talk', say: 'We do databases. What’s your problem?' }, { who: 'ana', say: 'How long have you got?' }] }) +
      panel({ w: 7, h: 'Three questions settle most designs', html: '<ol><li><b>Where are people when they write?</b> Close together and online: one leader. Far apart or offline: several leaders, down to one per device.</li><li><b>Which is worse, a refused write or a write that needs merging later?</b> If refusing is safer, use one leader. If refusing costs you, go multi-leader or leaderless.</li><li><b>What must a reader never see?</b> Their own change missing, time going backwards, a result before its cause. Add only the guarantees you need.</li></ol>' }) +
      lab({ play: 'pitch', h: 'The pitch', t: 'Choose a client, set the four options, and run their bad week. Get through it without a single ✕, for all four.', see: 'No setup suits everyone. The strictest settings that save the ticket booth would sink the rangers.' }) +
      '<div class="grid" id="allLetters" style="margin:0;width:100%"></div>' +
      panel({ w: 12, h: 'The three families, side by side', html: table(['', 'Single leader', 'Multi-leader', 'Leaderless'], [['Who takes writes', 'One node', 'One node per region or device', 'Any replica, several at once'], ['If a node dies', 'Failover, with a pause', 'The other leaders carry on', 'Nothing special happens'], ['Can writes conflict?', 'No', 'Yes', 'Yes'], ['Strongest reads', 'Strong, from the leader', 'Whatever has arrived locally', 'Probably current, with w + r > n'], ['Good for', 'Most apps, money, unique names', 'Several regions, offline apps, live editing', 'Always accepting writes, steady response times']]) }) +
      bonus({ h: 'If somebody asks in an interview', html: '<ul><li><b>“How would you scale reads?”</b> Followers. Then bring up lag before they do, and explain how you keep read-your-writes.</li><li><b>“What if the leader dies?”</b> Timeout, choose the most up-to-date follower, redirect, fence off the old one. Say what is lost if replication is asynchronous.</li><li><b>“How do you handle conflicts?”</b> Avoid them if you can, merge them if you cannot, and use last write wins only if losing a write is acceptable.</li><li><b>“Why 3, 2, 2?”</b> Two plus two is more than three, and it survives one dead node. Then list a couple of ways it can still leak.</li></ul>' }) +
      bonus({ h: 'On Monday', html: '<ul><li>Find out whether your production database waits for a follower before confirming.</li><li>Put replication lag on a dashboard, with an alert.</li><li>Find one screen that saves and then immediately reads. Check which server answers that read.</li><li>Ask when the last failover practice was, and when somebody last restored a backup.</li></ul>' })
  });

  const CL = {
    booth: { n: 'Ticket Booth', who: 'ana', say: 'Four hundred seats. Never sell one twice. Never lose a paid order.', bio: 'All customers are in one country. Refusing a sale for a few seconds is acceptable.' },
    ranger: { n: 'Forest Rangers', who: 'teo', say: 'We write field notes for days without a signal. Several of us edit the same form.', bio: 'Small amounts of data, on phones. Every note matters.' },
    radio: { n: 'Barn Radio', who: 'mina', say: 'Listeners all over the world vote for songs. Never turn a vote away.', bio: 'Counts may be a little old. Losing votes would look bad.' },
    forum: { n: 'Village Forum', who: 'ana', say: 'A hundred people read for each one who writes. They panic if their post disappears.', bio: 'One region. In a real disaster, losing a second of posts would be forgivable.' }
  };
  const rules = L.pitch = function (c, k) { // k: topo, ack, read, conf
    const out = [], add = (e, tone, t) => out.push({ e, tone, t }); const one = k.topo === 'one', multi = k.topo === 'multi', none = k.topo === 'none', fast = k.ack === 'fast';
    // 1. a node dies right after confirming
    if (fast) add('A node dies just after saying “done”', c === 'booth' ? 'bad' : 'meh', c === 'booth' ? 'Paid orders that existed on one machine only are gone.' : c === 'ranger' ? 'A phone lost before it syncs takes its notes along. Hard to avoid with no signal.' : 'About a second of ' + (c === 'radio' ? 'votes' : 'posts') + ' is lost. They said they could live with that.');
    else add('A node dies just after saying “done”', 'good', 'A second copy already existed, so nothing confirmed is lost.');
    if (one) add('The leader needs replacing', c === 'radio' ? 'bad' : 'meh', c === 'radio' ? 'During the failover every vote is refused. They asked you never to do that.' : 'A short pause while a follower takes over.'); else if (none) add('A node needs replacing', 'good', 'The others keep answering. There is no failover.'); else add('A leader is out', 'good', 'The other leaders keep working.');
    // 2. cut off
    const cut = 'The network splits, or the signal drops';
    if (one) add(cut, c === 'ranger' || c === 'radio' ? 'bad' : c === 'booth' ? 'good' : 'meh', c === 'ranger' ? 'No signal, no leader, no notes. The rangers go back to paper.' : c === 'radio' ? 'Regions that cannot reach the leader cannot vote.' : c === 'booth' ? 'Whoever is cut off cannot buy. Better than selling a seat twice.' : 'Whoever is cut off cannot post for a while.');
    if (multi) { if (!fast) add(cut, c === 'booth' || c === 'forum' ? 'meh' : 'bad', 'You told each leader to wait for another copy, and it cannot reach one. Writes stop, which defeats the point of having several leaders.'); else add(cut, c === 'booth' ? 'bad' : 'good', c === 'booth' ? 'Both sides go on selling the same 400 seats.' : c === 'ranger' ? 'Each phone keeps taking notes and syncs later.' : 'Each side carries on and they sync later.'); }
    if (none) { if (c === 'ranger') add(cut, 'bad', 'A phone in the woods cannot reach any of the replicas, so it cannot save.'); else if (!fast) add(cut, c === 'radio' ? 'bad' : 'meh', 'The smaller side cannot reach enough nodes and has to refuse ' + (c === 'radio' ? 'votes.' : 'writes.')); else add(cut, c === 'booth' ? 'bad' : 'good', c === 'booth' ? 'Both sides go on selling the same 400 seats.' : 'Any reachable node will do, so writes continue.'); }
    // 3. same thing at the same time
    const same = 'Two people change the same thing at once';
    if (one) add(same, 'good', 'The leader takes them one after the other. No conflict.');
    else if (c === 'booth') add(same, 'bad', k.conf === 'merge' ? 'No merge can seat two people on one chair.' : k.conf === 'lww' ? 'Both customers paid. One ticket silently stops existing.' : 'Both sales are kept, for one seat.');
    else if (k.conf === 'lww') add(same, 'bad', c === 'ranger' ? 'One ranger’s notes are silently thrown away.' : c === 'radio' ? 'One total overwrites the other and votes vanish.' : 'One edit silently vanishes.');
    else if (k.conf === 'both') add(same, c === 'radio' ? 'bad' : 'meh', c === 'radio' ? 'Two totals, and nobody around to pick one.' : 'Nothing is lost, but somebody has to choose.');
    else add(same, 'good', c === 'radio' ? 'The counter adds up everybody’s votes.' : 'Both edits end up in the text.');
    // 4. save and reload
    const re = 'Somebody saves and reloads straight away';
    if (multi || k.read !== 'any' || (none && !fast)) add(re, 'good', multi ? 'They read from the place they wrote to.' : k.read === 'any' ? 'The write and read groups overlap, so it is almost certainly there.' : 'Their own change is there.'); else add(re, c === 'radio' ? 'meh' : c === 'ranger' ? 'meh' : 'bad', c === 'booth' ? 'The order page says “no tickets”. They buy again.' : c === 'forum' ? 'The post is missing. They post it again, and then complain.' : 'It may be missing for a moment. Acceptable here.');
    // 5. reads triple
    const rd = 'Three times as many readers show up';
    if (k.read === 'strong') { if (one) add(rd, c === 'forum' || c === 'radio' ? 'bad' : 'meh', c === 'forum' || c === 'radio' ? 'Every read goes to the leader, which falls over.' : 'The leader takes all the reads. It copes, for now.'); else add(rd, 'meh', 'Always wanting the latest means asking more nodes each time, and without one leader it is still no guarantee.'); } else add(rd, 'good', one ? 'Add another follower.' : multi ? 'Each leader can have followers of its own.' : 'Spread over all the nodes.');
    if (!one && (c === 'booth' || c === 'forum')) add('The team has to look after it', 'meh', 'You now have conflicts to handle, for a client who did not need several writers.');
    return out;
  };

  C.play.pitch = function (root) {
    let c = 'booth', ran = false; const won = {}, mk = () => ({ topo: 'one', ack: 'fast', read: 'any', conf: 'lww' }), k = { booth: mk(), ranger: mk(), radio: mk(), forum: mk() };
    root.innerHTML = '<div class="ctl"><b>Client</b><div class="cs"></div></div><div class="body brief"></div>';
    const draw = () => {
      const x = CL[c], o = k[c], opt = (n, l, list) => '<div class="ctl"><b>' + l + '</b>' + seg(n, list, o[n], l) + '</div>'; const res = ran ? rules(c, o) : null, bad = res && res.filter((r) => r.tone === 'bad').length; if (res && !bad) won[c] = 1;
      q('.cs', root).innerHTML = seg('c', Object.keys(CL).map((i) => [i, CL[i].n + (won[i] ? ' ✓' : '')]), c, 'Client');
      q('.body', root).innerHTML = '<div class="two" style="align-items:center"><div class="cast" style="background:var(--ice);border:var(--line) solid var(--ink);padding:14px 10px 0">' + C.actor({ who: x.who, say: x.say, name: false }) + '</div><p>' + x.bio + '</p></div><div class="knobs">' + opt('topo', 'Who takes writes?', [['one', 'One leader'], ['multi', 'Many leaders'], ['none', 'No leader']]) + opt('ack', 'When is a write “done”?', [['fast', 'After one copy'], ['two', 'After a second copy or a majority']]) + opt('read', 'Reads', [['any', 'Any replica'], ['mine', 'Any, plus read-your-writes'], ['strong', 'Always the latest']]) + opt('conf', 'If writes conflict', [['lww', 'Last write wins'], ['both', 'Keep both'], ['merge', 'Merge automatically']]) + '</div><div class="row"><button class="btn hot" data-run>Run the bad week</button></div><div aria-live="polite" style="display:grid;gap:10px">' + (res ? '<ol class="bad-week">' + res.map((r) => '<li class="' + r.tone + '"><b>' + (r.tone === 'bad' ? '✕ ' : r.tone === 'good' ? '✓ ' : '') + r.e + '.</b> ' + r.t + '</li>').join('') + '</ol><p class="verdict ' + (bad ? 'bad' : 'good') + '">' + (bad ? '<b>' + x.n + ' is not happy.</b> ' + bad + (bad > 1 ? ' things' : ' thing') + ' went badly. Change an option and run it again.' : Object.keys(won).length === 4 ? '<b>All four hired you.</b> The booth and the forum could even share a design. The rangers could not use it, because their phones have to be leaders.' : '<b>' + x.n + ' hired you.</b> ' + (4 - Object.keys(won).length) + ' to go.') + '</p>' : '') + '</div>';
    };
    on(root, 'click', '[data-seg]', (b) => { const n = b.dataset.seg, v = b.dataset.v; if (n === 'c') c = v; else k[c][n] = v; ran = false; draw(); const f = q('[data-seg="' + n + '"][data-v="' + v + '"]', root); if (f) f.focus(); });
    on(root, 'click', '[data-run]', () => { ran = true; draw(); q('[data-run]', root).focus({ preventScroll: true }); });
    draw();
  };
})();
