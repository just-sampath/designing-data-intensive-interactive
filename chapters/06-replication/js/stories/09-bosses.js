(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'bosses', title: 'Too many bosses', about: 'Several leaders, one per region', ground: 'yellow', art: 'pink', min: 4, quick: 3,
    ask: 'What do you gain, and what do you give up, by letting several nodes take writes?', sfx: 'ME! ME!', tilt: -5,
    cast: [{ who: 'pim', leader: true, mood: 'cross' }, { who: 'quill', leader: true, mood: 'talk' }, { who: 'tock', leader: true, mood: 'smug' }],
    test: ['multi.a', 'multi.b', 'letter.multi'],
    moral: 'A leader per region makes writes local and keeps each region working on its own. The price is conflicts, and rules like “only one winner” can no longer be enforced. Inside one region it is rarely worth it.',
    html: () =>
      panel({ w: 5, bg: 'ice', cap: 'Potluck goes worldwide. The only leader is in Lisbon.', cast: [{ who: 'teo', mood: 'cross', say: 'I’m in Osaka. Why does saving a dish take so long?' }] }) +
      panel({ w: 7, h: 'One leader is one doorway', html: '<p>With a single leader, every write goes through one node. If you cannot reach it, for whatever reason, you cannot write. So why not have more?</p><p>That is <dfn>multi-leader</dfn> replication. Nothing new has to be invented for it. Moss sends his log to Quill, Quill sends hers to Moss, and each plays leader to customers and follower to the other. Vendors like to call it active/active.</p><p>They have to do this asynchronously to be useful. Suppose each write waited for the other leader to confirm. Then a cut link between the two would block everybody, and you would have built an expensive single leader. So from here on, multi-leader means asynchronous.</p>' }) +
      lab({ play: 'regions', h: 'One leader or one per region?', t: 'Compare how long a save takes in each city. Then cut Osaka’s link, or lose Lisbon. Last, let two people claim the only prize.', see: 'Several leaders win on speed and on surviving trouble. Then look at the raffle: each leader made a reasonable decision, and together they broke the rule.' }) +
      panel({ w: 12, h: 'Who is happier with which?', html: table(['Ask', 'With one leader, in Lisbon', 'With a leader in each city'], [['Teo, saving a dish in Osaka', '“I wait for a trip around half the planet, on every save.”', '“It is instant.” The slow trip happens afterwards, out of his sight'], ['The developer, who has rules to keep', '“Easy. One node checks and then writes.” It can even offer <dfn>serializable</dfn> transactions, which behave as if they ran one at a time', '“Some rules are simply gone.” Each leader checks a copy that may be out of date'], ['Teo again, while the cable to Europe is flaky', '“Stuck. Each save has to cross it, and the answer has to come back.”', '“What cable?” His changes queue up and cross later'], ['The person on call, the night Lisbon floods', '“I am failing over to a follower in another region.”', '“The other cities carry on. Lisbon can catch up when it is dry.”']]) + '<div class="cols"><p>The developer’s complaint is the expensive one. Think of any rule that needs a look at <b>all</b> the data: one winner per raffle, no name used twice, stock that never drops below zero. Two leaders can each make a decision that is fine by itself, and together the two break the rule. Faster links only make it rarer, because the trouble is deciding in two places without asking. For data with such a rule, keep a single leader.</p><p>Inside each region, nothing changes. A leader there usually has ordinary followers of its own, often in other zones.</p></div>' }) +
      check('multi.a') +
      panel({ w: 7, bg: 'blush', h: 'Enter with care', full: 'which products do it, and the usual traps', html: '<p>“Does our database support it?” is the wrong first question, because the answer is nearly always yes. MySQL can do it out of the box, PostgreSQL with an add-on such as pglogical, and Redis in its paid edition. Ask how old the feature is and who uses it in earnest.</p><p>In many products the feature came long after the rest of the database, and the two do not always get along. The person on call sees things like these:</p><ul><li><b>The cook gets the same message twice.</b> A trigger ran where the write was made, and again where it arrived.</li><li><b>A sign-up is rejected because its dish does not exist.</b> The dish is still on its way, and a foreign key does not wait.</li><li><b>Two guests share ticket number 501.</b> Each leader has a counter of its own.</li></ul><p>So many experienced people treat it as a last resort.</p>' }) +
      panel({ w: 5, bg: 'leaf', cap: 'Inside one region, the leader is a millisecond away and failover works. Extra leaders would bring conflicts and very little speed.', full: 'which products do it, and the usual traps', cast: [{ who: 'tock', leader: true, mood: 'smug', say: 'We could both lead.' }, { who: 'moss', mood: 'cross', say: 'Why, though?' }] }) +
      check('multi.b')
  });

  C.play.regions = function (root) {
    const city = ['Lisbon', 'Osaka', 'Quito'], rtt = [[0, 230, 160], [230, 0, 250], [160, 250, 0]]; const s = { mode: 'one', cut: false, down: false, claim: false };
    root.innerHTML = '<div class="ctls"><div class="ctl"><b>Leaders</b>' + seg('mode', [['one', 'One, in Lisbon'], ['multi', 'One in each city']], 'one', 'Leaders') + '</div><div class="ctl"><b>Trouble</b><div class="row"><button class="btn quiet" data-t="cut">Cut Osaka’s link</button><button class="btn quiet" data-t="down">Lose Lisbon</button></div></div></div><div class="city"></div><p class="verdict" role="status"></p><div class="row"><button class="btn hot" data-claim>Two people claim the one golden ladle</button></div><div class="cl" aria-live="polite"></div>';
    const draw = () => {
      const lead = s.down ? 2 : 0; const ms = city.map((c, i) => {
        if (s.mode === 'multi') return i === 0 && s.down ? rtt[0][2] + 4 : 4;
        if (i === lead) return 4; if (s.cut && i === 1) return null; return rtt[i][lead] + 4;
      });
      q('.city', root).innerHTML = city.map((c, i) => '<div class="lat"><span style="width:66px">' + c + '</span><div class="bar-h' + (ms[i] === null || ms[i] > 100 ? ' bad' : '') + '"><i style="transform:scaleX(' + (ms[i] === null ? 1 : ms[i] / 260) + ')"></i></div><output>' + (ms[i] === null ? 'stuck' : ms[i] + ' ms') + '</output></div>').join('');
      const one = s.mode === 'one', v = q('.verdict', root), t = [];
      if (one) { if (s.down) t.push('Quito was promoted after a failover, and until it finished nobody could write.'); if (s.cut) t.push('Osaka cannot reach the leader, so nobody there can save anything.'); if (!s.down && !s.cut) t.push('Lisbon is quick. Everybody else waits for a round trip on every save.'); }
      else { if (s.down) t.push('Lisbon’s users are sent to Quito. Osaka noticed nothing. Lisbon will catch up later.'); if (s.cut) t.push('Osaka keeps saving locally, and its changes wait for the link.'); if (!s.down && !s.cut) t.push('Everybody saves locally in a few milliseconds. Changes reach the other cities afterwards.'); }
      v.className = 'verdict ' + (ms.includes(null) ? 'bad' : one ? 'meh' : 'good'); v.textContent = t.join(' ');
      q('.cl', root).innerHTML = !s.claim ? '' : one ? '<p class="verdict ' + (s.cut ? 'meh' : 'good') + '"><b>One yes, one no.</b> ' + (s.cut ? 'The player in Osaka cannot even ask, so that claim fails.' : 'Both claims reached the same leader, which handled them one after the other. The second player was told that the ladle is gone.') + '</p>' : '<p class="verdict bad"><b>Both were told yes.</b> Osaka’s leader checked its own copy and saw an unclaimed ladle. So did Quito’s. When the changes met, there were two winners and one ladle, and both had already told their families.</p>';
    };
    on(root, 'click', '[data-seg]', (b) => { s.mode = b.dataset.v; qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    on(root, 'click', '[data-t]', (b) => { const k = b.dataset.t; s[k] = !s[k]; b.style.background = s[k] ? 'var(--ink)' : ''; b.style.color = s[k] ? '#fff' : ''; b.textContent = k === 'cut' ? (s[k] ? 'Reconnect Osaka' : 'Cut Osaka’s link') : (s[k] ? 'Bring Lisbon back' : 'Lose Lisbon'); draw(); });
    on(root, 'click', '[data-claim]', () => { s.claim = true; draw(); });
    draw();
  };

  Object.assign(C.bank, {
    'multi.a': { c: 'multi', at: 'lab-regions', q: 'A pharmacy chain allows one refill per patient each month. It wants every region to approve refills on its own leader, with leaders syncing in the background. What can go wrong?', o: [
      ['Nothing serious, because the leaders will have synced within a second', false, 'A second is enough. Two branches in two regions can each approve before either has heard of the other.'],
      ['Two approvals, each fine alone, can add up to two refills', true, 'Each leader checks its own copy. A limit across all leaders cannot be enforced this way, so let a single leader approve refills.'],
      ['Approving a refill becomes too slow', false, 'It becomes fast, since each region decides alone. That is also why the rule breaks.']] },
    'multi.b': { c: 'multi', at: 'lab-regions', q: 'All your servers are in one region, and one leader handles the write load easily. Should you go multi-leader?', o: [
      ['Yes, more leaders are always more reliable', false, 'You already get reliability from followers and failover. More leaders add conflicts that you would have to resolve.'],
      ['Probably not, the trouble outweighs the gain', true, 'The big wins are local writes in far-apart regions and working while cut off. Inside one region there is little to gain.'],
      ['Yes, two leaders can take twice as many writes as one', false, 'Every leader still applies every write in the end, so total write capacity hardly improves.']] }
  });
})();
