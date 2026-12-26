(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'waiting', title: 'Say “done”, but when?', about: 'Synchronous, asynchronous and the middle ground', ground: 'pink', art: 'yellow', min: 5, quick: 4,
    ask: 'Should the leader wait for its followers before it tells you the write is saved?', sfx: 'DONE?', tilt: 7,
    cast: [{ who: 'mina', mood: 'cross' }, { who: 'pim', leader: true, mood: 'worry' }, { who: 'tock', mood: 'asleep' }],
    test: ['wait.a', 'wait.b', 'letter.wait'],
    moral: 'Waiting for a follower buys a second copy and costs speed and uptime. Not waiting is fast, and a confirmed write can still vanish with its leader. Waiting for one follower, or for a majority, is the usual compromise.',
    html: () =>
      panel({ w: 4, bg: 'blush', cap: 'Mina signs up to bring soup. Her request reaches the leader.', cast: [{ who: 'mina', say: 'Saved?' }] }) +
      panel({ w: 4, bg: 'ice', cap: 'Pim has written it to his own disk. Two followers have not heard yet.', cast: [{ who: 'pim', leader: true, mood: 'worry', think: true, say: 'Do I say yes now, or ask the others first?' }] }) +
      panel({ w: 4, bg: 'leaf', cap: 'His answer decides what happens if he crashes a second later.', cast: [{ who: 'quill', mood: 'talk', say: 'Got it!' }, { who: 'moss', mood: 'asleep' }] }) +
      lab({ play: 'wait', h: 'Whom do you wait for?', t: 'Pick a rule. Drag each follower’s bar to make its network slower. Knock followers out. Then burn Pim down the moment he says “done”.', see: 'Mina’s wait is set by the slowest follower you insist on. One dead follower stops every write under “wait for everyone”, and does no harm under the other rules.' }) +
      panel({ w: 6, h: 'Synchronous: the leader waits', html: '<p>With <dfn>synchronous</dfn> replication, the leader sends the change to the follower and then holds its tongue. Until the follower confirms, it does not tell the client “saved”, and it does not show the new value to anyone else.</p><p><b>You gain</b> a follower that is certain to hold every confirmed write. If the leader burns down, nothing you promised is missing.</p><p><b>You pay</b> with uptime. The follower can now hold up your writes. It might have crashed, lost its network, or just be busy. The leader cannot tell which, so it has to stop taking writes and wait.</p>' }) +
      panel({ w: 6, bg: 'blush', h: 'Asynchronous: the leader moves on', html: '<p>With <dfn>asynchronous</dfn> replication, the leader sends the change and answers straight away, without waiting to hear back.</p><p><b>You gain</b> speed and calm. The leader keeps taking writes even if every follower is hours behind.</p><p><b>You pay</b> with certainty. “Saved” now means “saved on one machine”. If that machine dies for good, the writes it had confirmed but not yet passed on are gone. A write that survives failures is called <b>durable</b>. Here, a write can be confirmed without being durable.</p>' }) +
      panel({ w: 12, bg: 'lemon', cls: 'side', h: 'The middle ground', cast: [{ who: 'fenn', mood: 'smug', say: 'I am today’s synchronous one. Lucky me.' }], html: '<div class="stack"><p>Making every follower synchronous is not practical, because any one of them could then stop the whole app. So systems settle somewhere in between.</p><p><dfn>Semi-synchronous</dfn>: one follower is synchronous and the rest are not. If that one gets slow or dies, another is given the job. So there are always two up-to-date copies, the leader and one more. Read the small print of a product that advertises synchronous replication, and you will often find this arrangement.</p><p><dfn>Majority</dfn>: wait until more than half of the replicas, leader included, have the write. With five replicas that is three. The two slowest never hold you up. A group big enough to decide like this is a <dfn>quorum</dfn>, and it returns in the story “Nobody is the boss”. Systems that elect their own leaders usually work this way.</p></div>' }) +
      panel({ w: 12, h: 'The four rules side by side', html: table(['The leader waits for', 'A follower dies', 'The leader dies right after “saved”'], [['Nobody', 'Writes carry on', 'The last confirmed writes may be lost'], ['One follower', 'A short stall, then another follower takes the job', 'Safe, on the follower it waited for'], ['A majority', 'Writes carry on while more than half are alive', 'Safe, on at least one survivor'], ['Everyone', 'All writes stop', 'Safe everywhere']]) }) +
      check('wait.a') +
      panel({ w: 7, bg: 'ice', h: 'So who would choose to lose writes?', html: '<p>Many people, on purpose. If you have lots of followers, or followers on other continents, waiting for them would make each write slow and fragile. And for plenty of data, such as page views or likes, losing the last half second once in a few years is a fair price. Relational databases usually let you pick. Other systems have the choice baked in.</p><p>What matters is knowing which one you have. Followers normally keep up within a second, and that makes it easy to forget that nothing promises it. A follower that is recovering from a crash, running near its limits, or sitting behind a bad network can trail by minutes. If the leader dies then, minutes are what you lose.</p>' }) +
      panel({ w: 5, bg: 'blush', h: 'Why not wait for all of them?', full: 'the arithmetic of waiting for everyone, and real settings to look up', html: '<p>Because uptimes multiply. Drag to see how often all of your followers are up at the same time, if each is up 99.9% of the time.</p><div data-play="multiply"></div>' }) +
      bonus({ h: 'What to look for in your own database', full: 'the arithmetic of waiting for everyone, and real settings to look up', html: '<ul><li><b>PostgreSQL</b> is asynchronous by default. <code>synchronous_standby_names = \'ANY 1 (a, b)\'</code> waits for any one of two standbys.</li><li><b>MySQL</b> has a semi-synchronous plugin. Check what happens on timeout: it falls back to asynchronous so that writes keep flowing.</li><li><b>MongoDB</b> has used <code>w: "majority"</code> as its default write concern since version 5.0.</li></ul><p>On Monday, find out which mode your production database runs in. Then ask how many seconds of writes the team is willing to lose. The two answers should fit together.</p>' }) +
      check('wait.b')
  });

  C.play.multiply = function (root) {
    root.innerHTML = slider('n', 'Followers you must wait for', 1, 30, 1, 3, '3') + '<p role="status"></p>';
    const f = () => { const n = +q('input', root).value, p = Math.pow(0.999, n), h = (1 - p) * 8760; q('output', root).textContent = n; q('[role=status]', root).innerHTML = 'Writes work <b>' + (p * 100).toFixed(2) + '%</b> of the time, which leaves about <b>' + Math.round(h) + ' hours</b> a year when nothing can be saved.'; };
    on(root, 'input', 'input', f); f();
  };

  C.play.wait = function (root) {
    const names = ['quill', 'moss', 'tock', 'fenn'];
    const st = { mode: 'one', f: [{ ack: 30, up: true }, { ack: 80, up: true }, { ack: 240, up: true }, { ack: 120, up: true }], burnt: false };
    root.innerHTML = '<div class="ctl"><b>Pim waits for</b><div class="modes"></div></div><div class="two a"><div class="wf"></div><div class="wo"></div></div>';
    q('.modes', root).innerHTML = seg('mode', [['none', 'nobody'], ['one', 'one follower'], ['majority', 'a majority'], ['all', 'everyone']], st.mode, 'Waiting rule');
    q('.wf', root).innerHTML = names.map((n, i) => '<div class="wl"><span class="t"></span>' + slider(i, T.name(n) + ' answers in', 10, 300, 10, st.f[i].ack, st.f[i].ack + ' ms') + '<button class="btn quiet" data-k="' + i + '">Knock out</button></div>').join('');
    const draw = () => {
      const r = L.commit(st.f, st.mode, 0);
      names.forEach((n, i) => { const f = st.f[i]; q('.wl:nth-child(' + (i + 1) + ') .t', root).innerHTML = T.svg(n, { dead: !f.up, mood: r.waitFor.includes(i) ? 'talk' : 'ok' }).replace('<svg ', '<svg style="width:54px" '); q('[data-k="' + i + '"]', root).textContent = f.up ? 'Knock out' : 'Wake up'; });
      let h = '';
      if (!r.ok) h = '<div class="node" style="background:var(--blush)">' + T.svg('mina', { mood: 'cross' }) + '<b>Mina is still waiting</b><span>Pim needs ' + r.need + ' answers and can only get ' + r.have + '. He may not confirm, so writes are blocked.</span></div>';
      else {
        const lost = st.burnt && r.holders.length === 0;
        h = '<div class="stat"><div class="' + (r.wait > 150 ? 'hi' : 'lo') + '"><b>' + r.wait + ' ms</b>extra wait for Mina</div><div class="' + (r.holders.length ? 'lo' : 'hi') + '"><b>' + (1 + r.holders.length) + ' of 5</b>copies when Pim says done</div></div>' +
          '<p class="verdict ' + (st.burnt ? (lost ? 'bad' : 'good') : 'meh') + '" role="status">' + (st.burnt ? (lost ? '<b>Pim burned down and the soup is lost.</b> Mina was told it was saved. No other server had heard of it.' : '<b>Pim burned down and the soup survives.</b> ' + r.holders.map((i) => T.name(names[i])).join(', ') + (r.holders.length > 1 ? ' have' : ' has') + ' it.' + (r.waitFor.length ? '' : ' That was luck: nobody checked.')) : (r.waitFor.length ? 'Waiting for ' + r.waitFor.map((i) => T.name(names[i])).join(' and ') + '.' : 'Pim waits for nobody. He sends the change and says done.') + (r.swapped ? ' Quill is out, so ' + T.name(names[r.waitFor[0]]) + ' takes over the synchronous job.' : '')) + '</p><button class="btn hot" data-burn>' + (st.burnt ? 'Rebuild Pim' : 'Burn Pim down right after “done”') + '</button>';
      }
      q('.wo', root).innerHTML = '<div style="display:grid;gap:12px">' + h + '</div>';
    };
    on(root, 'input', '[data-s]', (i) => { st.f[+i.dataset.s].ack = +i.value; q('[data-out="' + i.dataset.s + '"]', root).textContent = i.value + ' ms'; draw(); });
    on(root, 'click', '[data-k]', (b) => { const f = st.f[+b.dataset.k]; f.up = !f.up; draw(); });
    on(root, 'click', '[data-burn]', () => { st.burnt = !st.burnt; draw(); q('[data-burn]', root).focus(); });
    on(root, 'click', '[data-seg]', (b) => { st.mode = b.dataset.v; st.burnt = false; qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    draw();
  };

  Object.assign(C.bank, {
    'wait.a': { c: 'wait', at: 'lab-wait', q: 'Replication is fully asynchronous. The API returned 200 for an order, then the leader’s disk died for good. Is the order safe?', o: [
      ['Yes. The API only returns 200 once an order is safely stored', false, 'It was saved on one disk, and that disk is gone. Nothing in the 200 said another machine had it.'],
      ['Only if a follower received it first', true, 'It usually has, because lag is short. “Usually” is the whole guarantee.'],
      ['No, asynchronous followers never have recent data', false, 'They normally have it within a second. The trouble is that nobody checked before saying done.']] },
    'wait.b': { c: 'wait', at: 'lab-wait', q: 'Your team wants a confirmed write to survive any one server dying, without one slow follower freezing the app. Which setup?', o: [
      ['Every follower synchronous, for safety', false, 'It survives a crash, but any one follower going quiet then blocks every write.'],
      ['Every follower asynchronous, for speed', false, 'Nothing freezes, but a confirmed write may exist only on the leader.'],
      ['One synchronous follower, with a stand-in', true, 'Two copies exist before each “done”, and a sick follower loses the job without stopping the show.']] }
  });
})();
