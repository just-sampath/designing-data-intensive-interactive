(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'backwards', title: 'Time runs backwards', about: 'Monotonic reads, consistent prefix, and what to do about lag', ground: 'violet', art: 'yellow', min: 7, quick: 6,
    ask: 'Why would a refresh show you older data, or a result before the change that caused it?', sfx: 'HUH?', tilt: 6,
    cast: [{ who: 'teo', mood: 'worry' }, { who: 'quill', mood: 'smug' }, { who: 'moss', mood: 'asleep' }],
    test: ['mono.a', 'prefix.a', 'letter.mono'],
    moral: 'Monotonic reads: once you have seen something, later reads never go back to before it. Consistent prefix: if one write came before another, nobody sees them the other way round. Ask how your app behaves with an hour of lag, then choose the guarantees you need.',
    html: () =>
      panel({ w: 6, bg: 'ice', cap: 'Saturday, 11:58. Ana posts for everyone: it is raining, so the potluck moves to the barn.', cast: [{ who: 'ana', say: 'Change of plan. Barn!' }] }) +
      panel({ w: 6, bg: 'lemon', cap: 'Teo refreshes twice on the way there. Each refresh lands on whichever follower the load balancer picks.', cast: [{ who: 'teo', mood: 'worry', say: 'Barn. Got it. Wait, field? Did I dream the barn?' }] }) +
      lab({ play: 'mono', h: 'Direct the strip: two refreshes', t: 'Move the two arrivals and Teo’s two refreshes until he sees time run backwards. Then send both refreshes to the same follower.', see: 'If his first refresh had missed the post too, he would never have noticed anything. Seeing it and then not seeing it is the confusing part.' }) +
      panel({ w: 7, h: 'Monotonic reads', html: '<p><dfn>Monotonic reads</dfn> promise that one user, reading several times in a row, never goes back in time. You may get old data. But once you have seen newer data, you will not be shown older data again.</p><p>That places it between two extremes. It is a weaker promise than strong consistency, where every read is current. It is a stronger one than eventual consistency, where anything may turn up in any order.</p><p>A simple way to get it is to let each user always read from the same follower, for example the one picked by a hash of their user id. A single follower only ever moves forward. Different users can still use different followers, so the load stays spread.</p>' }) +
      panel({ w: 5, bg: 'blush', h: 'Even with sticky users', cast: [{ who: 'quill', dead: true }, { who: 'teo', mood: 'cross', say: 'My usual server is gone. The new one never heard of the barn.' }], html: '<p>If that follower dies, its users have to move to another one, which may be further behind. The promise needs care at exactly that moment.</p>' }) +
      check('mono.a') +
      panel({ w: 5, bg: 'yellow', cap: 'Teo cannot eat nuts. Mina swaps the peanuts in her stew for beans. Ana sees the new recipe and gives the stew a “nut-free” label.', cast: [{ who: 'mina', say: 'Beans it is.' }, { who: 'ana', say: 'Then it gets the label.' }] }) +
      panel({ w: 7, h: 'When the label overtakes the recipe', html: '<p>Ana’s label is true only because Mina’s change came first. One write led to the other. That is a <dfn>causal</dfn> link, and everything depends on readers seeing the two in that order.</p><p>How could it break? In a sharded database, recipes may live in one shard and labels in another. Each shard has its own leader and its own log, and nothing orders the entries of one log against the entries of the other. Suppose the recipe shard is slow today and the label shard is quick. A reader then gets a page that was never true at any moment: <b>the old recipe, peanuts included, under a nut-free label.</b></p>' }) +
      lab({ play: 'prefix', h: 'Direct the strip: is it safe to eat?', t: 'Two changes travel to the copy Teo reads. Make the label arrive first. Then keep the recipe and its label in one shard and try again.', see: 'Inside one log, entries keep their order however slow the network is. Between two logs, there is no order to keep. Missing both changes is harmless. Having only the second one is not.' }) +
      panel({ w: 12, bg: 'leaf', h: 'Consistent prefix reads', html: '<div class="cols"><p><dfn>Consistent prefix reads</dfn> promise that you always see the history up to some point, with nothing skipped in the middle. The newest writes may be missing. But if you can see a write, you can also see everything that came before it.</p><p>A database that applies every write in one single order gives you this for free. A sharded one has no such order, so you have to arrange it. The easy way is to keep writes that depend on each other in the same shard, such as everything about one dish. That is not always practical: one shard may end up with far too much, or two related things belong in different places.</p><p>The other way is an algorithm that records which write depended on which. That is the story “Who knew what?”.</p></div>' }) +
      panel({ w: 12, bg: 'ice', h: 'The one-hour test', html: '<p>Do not wait for the bad day to find out what lag does to your app. Go through your screens and imagine that a follower is an hour behind:</p>' + table(['Screen', 'An hour behind, people see', 'So you need'], [['Most popular dishes', 'The favourites of an hour ago', 'Nothing. Nobody will notice'], ['My sign-ups', 'Their own dish missing, so they enter it again', 'Read-your-writes'], ['Barn or field?', 'An announcement that comes and goes', 'Monotonic reads'], ['Allergy labels', 'A label that does not match the recipe', 'Consistent prefix reads']]) }) +
      check('prefix.a') +
      panel({ w: 7, bg: 'lemon', h: 'Who should do the work?', full: 'databases that hide lag, and what a region and a zone are', html: '<ul><li><b>Your code.</b> You choose, read by read, who may answer. It is quick to start with, and every new screen is a new chance to forget.</li><li><b>The database.</b> Some make their replicas behave like a single machine. The words to look for are <dfn>linearizability</dfn> (every read sees the latest write, as if there were one copy) and <dfn>ACID</dfn> transactions (a group of changes happens completely or not at all, and nobody sees it half done). Then you can mostly forget about replicas. Around 2010, NoSQL fans said that nothing with such promises could grow large. Several databases have done it since, a trend often called <dfn>NewSQL</dfn>.</li><li><b>Nobody, on purpose.</b> Weaker designs cope better when the network is cut, and they spend less effort on coordination. The next stories are about them.</li></ul>' }) +
      panel({ w: 5, h: 'Region and zone', full: 'databases that hide lag, and what a region and a zone are', html: '<p>A <dfn>zone</dfn> is one data centre, or a few standing close together, with its own building, power and cooling. A <dfn>region</dfn> is a group of zones in the same area.</p><p>Links between zones of a region are fast enough that most systems can treat them as one place, so spreading over zones is an easy way to survive losing a building. It does not help if the whole region goes. For that you need several regions, and you pay in latency, throughput and network bills.</p>' })
  });

  C.play.mono = function (root) {
    C.director(root, {
      label: 'A post reaches two followers and Teo reads twice', T: 10, scale: 0.5, unit: 'seconds',
      lanes: [{ who: 'pim', leader: true, name: 'Pim' }, { who: 'quill', name: 'Quill' }, { who: 'moss', name: 'Moss' }, { who: 'teo', name: 'Teo' }],
      events: [{ id: 'q', from: 0, to: 1, s: 0.6, a: 2, drag: 'arrive', gap: 0.5, label: '', aria: 'Post reaches Quill' }, { id: 'm', from: 0, to: 2, s: 0.6, a: 8.2, drag: 'arrive', gap: 0.5, label: '“barn”', lp: 0.72, aria: 'Post reaches Moss' }, { id: 'r1', from: 3, to: 1, s: 2.6, a: 3.8, min: 0, drag: 'move', kind: 'read', label: '1st look', lp: 0.2, aria: 'First refresh arrives' }, { id: 'r2', from: 3, to: 2, s: 5.2, a: 6.2, min: 0, drag: 'move', kind: 'read', label: '2nd look', lp: 0.25, aria: 'Second refresh arrives' }],
      state: { how: 'any' },
      controls: (s) => '<div class="ctl"><b>Where Teo’s refreshes go</b>' + seg('how', [['any', 'Any follower'], ['sticky', 'Always Quill, his follower'], ['dies', 'Always Quill, who dies in between']], s.how, 'Routing') + '</div>',
      follow: (e, id) => { // the second look always starts after the first one was answered
        const d1 = e.r1.a - e.r1.s, d2 = e.r2.a - e.r2.s, put = (r, s, d) => { r.s = s; r.a = s + d; };
        if (e.r2.s >= e.r1.a + 0.2) return;
        if (id === 'r2') { put(e.r1, Math.max(0, e.r2.s - 0.2 - d1), d1); if (e.r2.s < e.r1.a + 0.2) put(e.r2, e.r1.a + 0.2, d2); }
        else { put(e.r2, Math.min(10 - d2, e.r1.a + 0.2), d2); if (e.r2.s < e.r1.a + 0.2) put(e.r1, e.r2.s - 0.2 - d1, d1); }
      },
      evaluate: (e, s) => {
        const same = s.how === 'sticky', one = e.r1.a >= e.q.a, two = same ? e.r2.a >= e.q.a : e.r2.a >= e.m.a, back = one && !two, died = s.how === 'dies', srv = same ? 'quill' : 'moss';
        const P = [{ bg: 'leaf', cap: 'Ana’s post is on the leader.', cast: [{ who: 'pim', leader: true, mood: 'talk', say: 'Everyone to the barn!' }] }, { bg: 'ice', cap: 'First look. Quill answers.', cast: [{ who: 'quill', mood: one ? 'talk' : 'ok', say: one ? 'It’s in the barn.' : 'It’s in the field.' }] }, { bg: 'lemon', cap: 'Second look. ' + (same ? 'Quill again.' : died ? 'Quill is gone, so Moss.' : 'Moss answers.'), cast: [{ who: srv, mood: two ? 'talk' : 'ok', say: two ? 'It’s in the barn.' : 'It’s in the field.' }] },
          back ? { bg: 'blush', cap: 'He turns the car around.', cast: [{ who: 'teo', mood: 'shock', say: 'The post vanished!' }] } : one ? { bg: 'paper', cap: 'He drives to the barn.', cast: [{ who: 'teo', say: 'Barn it is.' }] } : two ? { bg: 'paper', cap: 'Old news first, then new.', cast: [{ who: 'teo', say: 'Oh, it moved.' }] } : { bg: 'paper', cap: 'Old news twice. He has no idea.', cast: [{ who: 'teo', say: 'See you in the field.' }] }];
        const v = back ? { tone: 'bad', title: 'Time ran backwards.', text: died ? 'His follower died, and the replacement was further behind. Sticky routing needs a plan for this.' : 'He saw the post, then an older copy that did not have it.' } : same ? { tone: 'good', title: 'It cannot happen now.', text: 'One follower only moves forward, so a second look is never older than the first. It can still be old news.' } : one ? { tone: 'good', title: 'Both looks were up to date.', text: 'Pull the arrival at Moss later than the second look.' } : two ? { tone: 'good', title: 'Old, then new.', text: 'That is lag, but time moved forward. No complaint from Teo.' } : { tone: 'meh', title: 'Out of date twice, and consistent about it.', text: 'Monotonic reads allow this. They only forbid going back.' };
        return { panels: P, verdict: v, key: [one, two, s.how].join(), route: { r2: same ? 1 : 2 }, segs: [{ lane: 0, t0: 0, t1: 0.6, k: 'old' }, { lane: 0, t0: 0.6, t1: 10, k: 'new' }, { lane: 1, t0: 0, t1: e.q.a, k: 'old' }, { lane: 1, t0: e.q.a, t1: 10, k: 'new' }].concat(died ? [{ lane: 1, t0: e.r1.a + 0.6, t1: 10, k: 'dead' }] : []).concat([{ lane: 2, t0: 0, t1: e.m.a, k: 'old' }, { lane: 2, t0: e.m.a, t1: 10, k: 'new' }]) };
      }
    });
  };

  C.play.prefix = function (root) {
    C.director(root, {
      label: 'A recipe change and a label travel to the copy Teo reads', T: 10, scale: 0.5, unit: 'seconds',
      lanes: [{ who: 'pim', leader: true, name: 'Recipes' }, { who: 'fenn', leader: true, name: 'Labels' }, { who: 'teo', name: 'Teo reads' }],
      events: [{ id: 'see', from: 0, to: 1, s: 0.8, a: 2.2, label: 'Ana sees it', lp: 0.5 }, { id: 'a', from: 0, to: 2, s: 0.8, a: 7.4, drag: 'arrive', gap: 0.6, label: 'beans', lp: 0.7, aria: 'The new recipe arrives' }, { id: 'b', from: 1, to: 2, s: 2.4, a: 4.4, drag: 'arrive', gap: 0.6, label: 'nut-free', lp: 0.5, aria: 'The label arrives' }],
      state: { sh: 'two' },
      controls: (s) => '<div class="ctl"><b>Where recipes and labels are stored</b>' + seg('sh', [['two', 'Two shards, two logs'], ['one', 'Together, one log']], s.sh, 'Storage') + '</div>',
      evaluate: (e, s) => {
        const one = s.sh === 'one'; if (one && e.b.a < e.a.a + 0.4) { e.b.a = Math.min(10, e.a.a + 0.4); if (e.b.a < e.a.a + 0.4) e.a.a = e.b.a - 0.4; }
        const good = e.a.a <= e.b.a, other = one ? 'pim' : 'fenn';
        const P = [{ bg: good ? 'ice' : 'blush', cap: 'For a while, Teo’s page says:', cast: [{ who: 'pim', leader: true, mood: 'talk', say: good ? 'Bean stew.' : 'Peanut stew.' }].concat(good ? [] : [{ who: other, leader: true, mood: 'talk', say: 'Nut-free!' }]) }, { bg: 'lemon', cap: 'And once everything has arrived:', cast: [{ who: 'pim', leader: true, mood: 'talk', say: 'Bean stew.' + (one ? ' Nut-free.' : '') }].concat(one ? [] : [{ who: other, leader: true, mood: 'talk', say: 'Nut-free.' }]) },
          good ? { bg: 'leaf', cap: 'At worst, he waits for the label.', cast: [{ who: 'teo', say: 'Beans? I’ll wait for the label.' }] } : { bg: 'blush', cap: 'He trusted the label.', cast: [{ who: 'teo', mood: 'shock', say: 'That was a peanut!' }] }];
        return { panels: P, key: s.sh + good, from: one ? { b: 0 } : {}, hide: one ? ['see'] : [], verdict: good ? { tone: 'good', title: 'Incomplete for a while, never wrong.', text: one ? 'Both changes share one log, so the label queues behind the recipe. Try to drag it ahead.' : 'This time they arrived in order. Nothing guarantees that.' } : { tone: 'bad', title: 'A page that was never true.', text: 'Each shard kept its own order perfectly. Nobody was in charge of the order between them.' }, segs: [{ lane: 2, t0: Math.min(e.a.a, e.b.a), t1: Math.max(e.a.a, e.b.a), k: good ? 'new' : 'alt' }, { lane: 2, t0: Math.max(e.a.a, e.b.a), t1: 10, k: 'new' }] };
      }
    });
  };

  Object.assign(C.bank, {
    'mono.a': { c: 'mono', at: 'lab-mono', q: 'A passenger refreshes your travel site and sees “gate 14”, then “gate not known yet”, then “gate 14” again. A load balancer picks one of three followers at random. What is the smallest fix?', o: [
      ['Send every read to the leader', false, 'It works, and it throws away the read scaling you added followers for. A smaller change is enough.'],
      ['Always send the same user to the same follower', true, 'One follower only moves forward, so the gate cannot vanish again. Plan for that follower dying.'],
      ['Ask users to wait before refreshing', false, 'Lag has no upper limit, so no waiting time would be safe. Change the routing.']] },
    'prefix.a': { c: 'prefix', at: 'lab-prefix', q: 'A payment shows as “refunded” before it shows as “paid”. The two events are stored in different shards. What would prevent this?', o: [
      ['Always send each user to the same follower', false, 'That stops one follower-to-follower jump back in time. Here two separate logs arrive in the wrong order.'],
      ['Keep all events of one payment in one shard', true, 'One log, one order. The refund can never overtake the payment.'],
      ['Read-your-writes for the paying user', false, 'That covers your own changes only. The trouble here is the order between two causally linked writes.']] }
  });
})();
