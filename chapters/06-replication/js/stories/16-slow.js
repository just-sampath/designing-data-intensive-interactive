(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'slow', title: 'Slow is worse than dead', about: 'Gray failures, and using the fastest replies', ground: 'pink', art: 'sky', min: 4, quick: 0,
    ask: 'What happens to your users when a server is not dead, just terribly slow?', sfx: 'ZZZ...', tilt: 5,
    cast: [{ who: 'pim', leader: true, mood: 'asleep' }, { who: 'teo', mood: 'cross' }],
    test: ['slow.a', 'slow.b', 'letter.slow'],
    moral: 'With one leader, a slow leader slows everybody. A leaderless client uses whichever replies come first, so one sick node hardly shows. The more replies you insist on, the more of the waiting comes back.',
    html: () =>
      panel({ w: 5, bg: 'lemon', cap: 'Pim is not dead. He is running a backup, his disk is failing, and he answers in his own good time.', cast: [{ who: 'pim', leader: true, mood: 'asleep', say: 'Just... one... moment.' }] }) +
      panel({ w: 7, h: 'The price of asking the leader', html: '<p>Reading from the leader gets you the current value. Without a leader, that is hard or even impossible to match. The price is that everybody now depends on one machine.</p><p>If it dies, at least everyone knows what to do. The awkward case is Pim tonight: a node that is sick but not gone, a so-called <dfn>gray failure</dfn>. He still answers his pings, so nothing sounds the alarm. Meanwhile every request that needs him crawls. Somebody, or some program, has to judge whether this is bad enough for a failover, and a failover brings trouble of its own.</p>' }) +
      lab({ play: 'race', h: 'Let them race', t: 'Each dot is one of 300 requests. Make Pim slower. Then change how many replies the leaderless client waits for.', see: 'With r = 3 of 5, Pim can be twenty times slower and hardly anybody notices. With r = 5 you always wait for the slowest, so the advantage is gone.' }) +
      panel({ w: 6, bg: 'leaf', h: 'Take the first answers', cast: [{ who: 'quill', mood: 'talk', say: 'Here!' }, { who: 'tock', mood: 'talk', say: 'Here!' }, { who: 'pim', mood: 'asleep' }], html: '<p>Sending a request to several nodes and using the quickest replies is called <dfn>request hedging</dfn>. It helps most with <dfn>tail latency</dfn>, the slowest one percent of requests. One percent sounds small, until you remember that a page often makes dozens of requests.</p><p>A leaderless system does this all the time. It has no separate plan for failures. A normal day and a bad day follow the same steps, so nothing has to be detected or decided. That is where its toughness comes from.</p>' }) +
      panel({ w: 6, bg: 'blush', cap: 'The next morning, Pim has a new disk. Everybody has saved up hints for him.', cast: [{ who: 'pim', mood: 'shock', say: 'All of that? At once?' }, { who: 'fenn', mood: 'smug', say: 'You were missed.' }] }) +
      panel({ w: 12, h: 'Good days and bad days', html: '<p>Leaderless is not free either. It pays at different moments:</p>' + table(['What happens', 'Reading and writing through a leader', 'Leaderless'], [['Nothing special', 'One machine answers every read that must be current, so its capacity is your limit', 'Each request waits for several replies. The more you wait for, the likelier it is that one is slow, so quorums above 4 of 7 or 5 of 9 are rare'], ['A node turns slow', 'If it is the leader, everybody is slow until someone decides to replace it', 'The other replies are used. Nobody has to decide anything'], ['A node dies', 'If it is the leader, everybody waits for the timeout and then for the failover', 'Requests go on. The neighbours do have to notice, so that they can save hints'], ['It comes back', 'It follows the new leader and reads the log from where it stopped', 'Hints pour in from all sides. That is extra work at a bad moment, and the node may be slow for a while'], ['The network cuts you off from most replicas', 'You are fine if the leader is on your side, and stuck if it is not', 'You cannot reach a quorum. A sloppy quorum is one way out, with weaker promises']]) }) +
      check('slow.a') +
      panel({ w: 12, bg: 'ice', h: 'And several leaders?', html: '<div class="cols"><p>Multi-leader copes even better with a broken network. A client needs only one leader, which can be close by. Since changes spread later, a read elsewhere may be behind by any amount.</p><p>Quorums sit in between. They survive a fair amount of trouble, and reads are very likely to be up to date. With a single leader, you get the strongest reads, and you feel every problem that leader has.</p></div>' }) +
      check('slow.b')
  });

  C.play.race = function (root) {
    const o = { n: 5, r: 3, slow: 1, count: 300, seed: 21 };
    root.innerHTML = '<div class="ctls">' + slider('slow', 'Pim is', 1, 40, 1, 1, 'as fast as the rest') + slider('r', 'The leaderless client waits for', 1, 5, 1, 3, '3 of 5 replies') + '</div><div class="pl"></div><div class="stat"></div><p class="verdict" role="status"></p>';
    const box = q('.pl', root); let W = 0;
    const draw = () => {
      W = Math.max(280, box.clientWidth); const d = L.latencyRun(o), H = 236, x = (ms) => 14 + (Math.log10(Math.max(2, Math.min(8000, ms))) - 0.3) / 3.6 * (W - 28), j = L.rng(5); let h = '<svg class="plot" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Response times. Asking the leader: slowest one percent ' + Math.round(d.p99[0]) + ' milliseconds. Fastest ' + o.r + ' of 5: ' + Math.round(d.p99[1]) + ' milliseconds.">';
      [10, 100, 1000].forEach((t) => { h += '<line x1="' + x(t) + '" x2="' + x(t) + '" y1="0" y2="' + (H - 24) + '" stroke="#e7e4f0" stroke-width="3"/><text x="' + x(t) + '" y="' + (H - 7) + '" text-anchor="middle">' + (t < 1000 ? t + ' ms' : '1 second') + '</text>'; });
      [['lead', 'Ask Pim, the leader', 0, '#ffcb1f'], ['fast', 'Fastest ' + o.r + ' of 5', 1, '#45c596']].forEach((s) => { const y0 = s[2] * 104; h += d[s[0]].map((ms) => '<circle cx="' + x(ms).toFixed(1) + '" cy="' + (y0 + 34 + j() * 60).toFixed(1) + '" r="4.5" fill="' + s[3] + '" stroke="#1c1340" stroke-width="1.3"/>').join('') + '<line x1="' + x(d.p99[s[2]]) + '" x2="' + x(d.p99[s[2]]) + '" y1="' + (y0 + 26) + '" y2="' + (y0 + 100) + '" stroke="#d6271a" stroke-width="4"/><text x="12" y="' + (y0 + 20) + '" font-size="15">' + s[1] + '</text>'; });
      box.innerHTML = h + '</svg>'; const f = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + ' s' : Math.round(v) + ' ms');
      q('.stat', root).innerHTML = '<div class="' + (d.p99[0] > 200 ? 'hi' : '') + '"><b>' + f(d.p99[0]) + '</b>slowest 1% through the leader</div><div class="' + (d.p99[1] > 200 ? 'hi' : 'lo') + '"><b>' + f(d.p99[1]) + '</b>slowest 1% with the fastest ' + o.r + '</div>';
      const v = q('.verdict', root); v.className = 'verdict ' + (o.r === 5 && o.slow > 3 ? 'bad' : o.slow > 3 ? 'good' : 'meh'); v.textContent = o.slow <= 3 ? 'Everybody is healthy. Even so, the odd request takes far longer than the rest (the red lines mark the slowest 1%).' : o.r === 5 ? 'Waiting for all five includes waiting for Pim. You have rebuilt the leader’s problem.' : 'Pim is ' + o.slow + ' times slower. Everybody who asks him suffers. The leaderless client uses the other replies and never waits for him.';
      q('[data-out=slow]', root).textContent = o.slow === 1 ? 'as fast as the rest' : o.slow + ' times slower'; q('[data-out=r]', root).textContent = o.r + ' of 5 replies';
    };
    on(root, 'input', '[data-s]', (i) => { o[i.dataset.s] = +i.value; draw(); }); draw();
    new ResizeObserver(() => { if (box.clientWidth && Math.abs(box.clientWidth - W) > 3) draw(); }).observe(box);
  };

  Object.assign(C.bank, {
    'slow.a': { c: 'slow', at: 'lab-race', q: 'One of three replicas has a failing disk and answers twenty times slower. The other two are fine. Which setup hides this best?', o: [
      ['A single leader, with the sick node as leader', false, 'Every request that needs the leader would then be twenty times slower.'],
      ['Leaderless with r = 2 and w = 2', true, 'The two healthy nodes answer first. Nobody has to decide whether the third one is “dead enough”.'],
      ['Leaderless with r = 3 and w = 3', false, 'Then every request waits for all three, so it moves at the sick node’s pace.']] },
    'slow.b': { c: 'slow', at: 'lab-race', q: 'You raise n from 3 to 9 and wait for 7 replies to be extra safe. Median latency gets worse. Why?', o: [
      ['Nine nodes need longer than three to agree on the order of the writes', false, 'They do not agree on any order. Each one simply answers for itself.'],
      ['You now wait for the seventh reply, not for the second', true, 'You finish when the last reply you need arrives. The more you need, the further into the slow ones you reach.'],
      ['Every reply has to pass through the leader', false, 'There is no leader here. The client collects the replies directly, or a coordinator does.']] }
  });
})();
