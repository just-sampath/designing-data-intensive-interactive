(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'cupboard', title: 'The bottomless cupboard', about: 'Databases that keep their data in cloud object storage', ground: 'yellow', art: 'sky', min: 7, quick: 0,
    ask: 'If cloud storage already keeps several copies of every file, why should your database copy anything itself?', sfx: 'CREEEAK', tilt: 5,
    cast: [{ who: 'tock', mood: 'smug' }, { who: 'ziv', mood: 'shock' }],
    test: ['store.a', 'store.b', 'letter.store'],
    moral: 'An object store is cheap, huge and already replicated, but every trip to it is slow and costs money. So databases batch their writes, cache their reads, and often keep a small fast log in front. A conditional write is enough to choose one leader safely.',
    html: () =>
      panel({ w: 5, bg: 'lemon', cap: 'Behind the tents stands a cupboard. It never fills up, it costs almost nothing, and it quietly keeps copies of everything. The door is just very slow.', cast: [{ who: 'tock', mood: 'smug', say: 'Leave it with me. I’ll be a moment.' }, { who: 'pim', mood: 'worry' }] }) +
      panel({ w: 7, h: 'Could cloud storage do the copying?', html: '<p>You have probably used an <dfn>object store</dfn>, such as Amazon S3, Google Cloud Storage or Azure Blob Storage, to keep uploads or backups. You send it a whole file under a name, and later you ask for that name.</p><p>Behind that simple door, the provider already keeps several copies of each file, in different buildings. So a growing number of databases ask: why copy everything again ourselves? They put their <b>live data</b> in the object store, and let it do the replicating.</p><p>It works, and it changes almost every other habit a database has. Start with the biggest one: each trip through the door is slow and has a price.</p>' }) +
      lab({ play: 'batching', h: 'Pay per trip', t: 'A database saves nonstop into an object store. Choose when it tells the client “saved”, and how long it collects writes before each trip. Then add servers.', see: 'Tiny batches cost a fortune, and big ones make people wait. Saying “saved” early is quick and dangerous. A small fast log escapes the choice, at the price of one more thing to run.' }) +
      panel({ w: 12, h: 'Who does the chores now?', html: '<p>A database server has a list of chores. Move the data into the cupboard, and some of them vanish while others get harder.</p>' + table(['Chore', 'On your own servers', 'With an object store'], [['Keep spare copies', 'You run followers and ship them the log, often paying for traffic between zones', '<b>Gone.</b> The store spreads each file over several zones, or even regions if you ask it to'], ['Confirm a save', 'A local disk, or a network disk such as Amazon EBS, answers in a millisecond or so', '<b>Harder.</b> One trip takes roughly a tenth of a second'], ['Save tiny things often', 'Costs nothing extra', '<b>Harder.</b> You usually pay per request, so you collect writes into batches, and collecting takes time'], ['Decide who may write', 'Servers vote, or a controller appoints one', '<b>Easier.</b> The store can referee, as you will see below'], ['Change a few bytes', 'Overwrite them where they are', '<b>Harder.</b> Objects are normally replaced whole, never edited'], ['Keep old data nobody reads', 'It sits on the same pricey disks as everything else', '<b>Easier.</b> It costs little there, while busy data stays in memory and on SSDs'], ['Share with other tools', 'They query your server, or wait for an export', '<b>Easier.</b> If the files use an open format such as Iceberg or Parquet, other tools read them directly'], ['Run software that expects a disk', 'Just works', '<b>Risky.</b> A driver based on FUSE can dress a bucket up as a folder, but symlinks or writes into the middle of a file are often missing']]) }) +
      panel({ w: 12, bg: 'ice', h: 'Pull the plug on one server. What is gone?', html: '<p>That question separates the three common designs better than their names do.</p>' + table(['Design', 'What only that server had', 'What you still look after', 'Who does it'], [['<dfn>Zero-disk</dfn>', 'Nothing. Its disk and memory were only a cache, so you start another one in seconds', 'Very little', 'Cloud warehouses such as Snowflake, and WarpStream, which speaks Kafka’s language without Kafka’s disks'], ['Object store plus a <dfn>fast log</dfn>', 'Nothing that was confirmed. New writes went into a small write-ahead log on separate, quick, durable storage', 'That log', 'Neon, whose replicated Safekeepers hold the log. Others put it on a network disk'], ['<dfn>Tiered</dfn>', 'The fresh and popular data, unless you also run replicas', 'Fast disks and their replicas, only smaller ones', 'Systems that move older data out to the store and keep the rest at home']]) + '<p>Zero-disk is tempting, because so much disappears: no followers to set up, no log to ship, no failover drill. Whether you can have it depends on one question. Can your users wait a tenth of a second for each save? Analysts can, and that is why data warehouses went first.</p>' }) +
      check('store.a') +
      panel({ w: 5, bg: 'orange', cap: 'Two servers want to be in charge. There is no crew to vote, only the cupboard.', cast: [{ who: 'pim', mood: 'talk', say: 'The note says nobody leads.' }, { who: 'ziv', mood: 'talk', say: 'Mine says that too!' }] }) +
      panel({ w: 7, h: '“Only if nobody changed it”', html: '<p>If the object store does the replicating, some server still has to be the only writer. Could they simply leave a note in the cupboard saying who leads?</p><p>With ordinary writes, no. Two servers can both read “nobody leads”, and both write their own name. The second note covers the first without a sound.</p><p>A <dfn>conditional write</dfn> closes that hole. The server says: “save this, but only if the file is still the version I looked at”. The store checks and saves in one step, so only one of the two can succeed. Programmers know the idea as <dfn>compare-and-set</dfn>. On top of this one operation, a database can build leader election and even transactions.</p>' }) +
      lab({ play: 'lease', h: 'Direct the strip: two hands in the cupboard', t: 'Pim and Ziv each look at the leader note, then write their name on it. Drag the handles to change who looks when and whose write lands first. Then switch to conditional writes.', see: 'With plain writes, there is a window in which both believe they won. With conditional writes, you can drag as much as you like and never get two leaders.' }) +
      bonus({ h: 'You can do this on S3 today', html: '<p>Conditional writes used to be the feature that S3 lacked. In August 2024 it learned “create this only if it does not exist” (the <code>If-None-Match</code> header), and in November 2024 “replace this only if it is unchanged” (<code>If-Match</code>). Before that, databases on S3 needed a second system, often DynamoDB, just to settle such races.</p><p>One caution. A leader that went to sleep holding the note may wake up and carry on writing, although somebody else has replaced it since. So the note should expire, and the leader’s later writes should be conditional as well.</p>' }) +
      check('store.b')
  });

  C.play.batching = function (root) {
    const W = [1, 10, 50, 250, 1000, 5000], o = { how: 'wait', k: 2, nodes: 3 };
    root.innerHTML = '<div class="ctl"><b>The server says “saved” when the write is</b>' + seg('how', [['wait', 'in the object store'], ['log', 'in a small fast log'], ['memory', 'in its own memory']], o.how, 'When the server confirms') + '</div><div class="ctls">' + slider('k', 'Collect writes for', 0, 5, 1, o.k, '') + slider('nodes', 'Servers saving', 1, 40, 1, o.nodes, '') + '</div><div class="stat"></div><p class="verdict" role="status"></p>';
    const time = (ms) => (ms >= 1000 ? (ms / 1000).toFixed(ms % 1000 ? 1 : 0) + ' s' : Math.round(ms) + ' ms');
    const draw = () => {
      const r = L.commitPlan(o.how, W[o.k], o.nodes), slow = r.wait > 400, dear = r.cost > 2000, risky = r.lose > 0;
      q('[data-out=k]', root).textContent = time(W[o.k]); q('[data-out=nodes]', root).textContent = o.nodes;
      q('.stat', root).innerHTML = '<div class="' + (slow ? 'hi' : r.wait < 20 ? 'lo' : '') + '"><b>' + time(r.wait) + '</b>until a user hears “saved”, on average</div><div class="' + (dear ? 'hi' : r.cost < 200 ? 'lo' : '') + '"><b>$' + Math.round(r.cost).toLocaleString('en-US') + '</b>a month for the trips alone</div><div class="' + (risky ? 'hi' : 'lo') + '"><b>' + (risky ? 'up to ' + time(r.lose) : 'nothing') + '</b>of confirmed writes lost if a server dies</div>';
      const v = q('.verdict', root); v.className = 'verdict ' + (risky || dear && slow ? 'bad' : dear || slow ? 'meh' : 'good');
      v.innerHTML = risky ? '<b>Quick, and not honest.</b> The server has promised something that only its own memory knows. If it dies before the next trip, those writes are gone.' : dear ? '<b>Safe, and expensive.</b> ' + Math.round(1000 / W[o.k] * o.nodes).toLocaleString('en-US') + ' trips every second add up. Collect for longer.' : slow ? '<b>Cheap and safe, but people wait.</b> Each write sits around until the batch is sent.' : o.how === 'log' ? '<b>Fast, safe and affordable.</b> The log holds each write until the next trip. In exchange, you run a second storage system.' : '<b>A workable middle.</b> Most of the wait is now the trip itself, about 100 ms, and no batch size can remove that.';
    };
    on(root, 'input', '[data-s]', (i) => { o[i.dataset.s] = +i.value; draw(); });
    on(root, 'click', '[data-seg]', (b) => { o.how = b.dataset.v; qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    draw();
  };

  C.play.lease = function (root) {
    C.director(root, {
      label: 'Pim and Ziv both read the leader note, then write to it', T: 10, scale: 0.1, unit: 'seconds',
      lanes: [{ who: 'pim', name: 'Pim' }, { who: 'tock', name: 'Cupboard' }, { who: 'ziv', name: 'Ziv' }],
      events: [
        { id: 'pr', from: 1, to: 0, s: 0.8, a: 2, kind: 'read', label: 'looks' },
        { id: 'pw', from: 0, to: 1, s: 2.6, a: 6, drag: 'arrive', gap: 0.6, label: '“Pim leads”', aria: 'When Pim’s write reaches the cupboard' },
        { id: 'zr', from: 1, to: 2, s: 2.4, a: 3.6, kind: 'read', drag: 'move', min: 0.4, label: 'looks', aria: 'When Ziv looks at the note' },
        { id: 'zw', from: 2, to: 1, s: 4.2, a: 8, drag: 'arrive', gap: 0.6, label: '“Ziv leads”', aria: 'When Ziv’s write reaches the cupboard' }],
      state: { how: 'plain' },
      controls: (s) => '<div class="ctl"><b>They save the note with</b>' + seg('how', [['plain', 'a plain write'], ['cond', 'a conditional write']], s.how, 'Kind of write') + '</div>',
      follow: (e) => { if (e.zr.a > 8.4) { e.zr.s -= e.zr.a - 8.4; e.zr.a = 8.4; } e.zw.s = e.zr.a + 0.6; if (e.zw.a < e.zw.s + 0.6) e.zw.a = e.zw.s + 0.6; },
      evaluate: (e, s) => {
        const r = L.leaseRace({ look: e.pr.s, write: e.pw.a }, { look: e.zr.s, write: e.zw.a }, s.how === 'cond'), both = r.pim && r.ziv, note = r.note === 'pim' ? 'Pim' : 'Ziv';
        const mine = (who, won, tried) => (won ? { who, leader: true, mood: both ? 'cross' : 'smug', say: 'It said “saved”. I lead.' } : { who, mood: tried ? 'worry' : 'ok', say: tried ? 'Refused. Somebody was quicker.' : 'Taken already. I’ll follow.' });
        const P = [{ bg: 'ice', cap: r.zivTried ? 'Both look, and both see “nobody leads”.' : 'Ziv looks after Pim’s write has landed.', cast: [{ who: 'ziv', mood: r.zivTried ? 'talk' : 'ok', say: r.zivTried ? 'Nobody? Then me.' : 'Pim leads. Fine.' }] },
          { bg: 'lemon', cap: 'What Pim believes.', cast: [mine('pim', r.pim, true)] }, { bg: 'mint', cap: 'What Ziv believes.', cast: [mine('ziv', r.ziv, r.zivTried)] },
          { bg: both ? 'orange' : 'leaf', cap: 'The note in the cupboard.', cast: [{ who: 'tock', mood: both ? 'shock' : 'smug', say: '“' + note + ' leads.”' }] }];
        const v = both ? { tone: 'bad', title: 'Two leaders.', text: 'Each looked before the other’s write arrived, and each was told “saved”. The note now says ' + note + ', and the other one has no idea.' }
          : !r.zivTried ? { tone: s.how === 'cond' ? 'good' : 'meh', title: 'One leader' + (s.how === 'cond' ? '.' : ', this time.'), text: s.how === 'cond' ? 'Ziv saw the note and did not even try.' : 'Ziv happened to look late enough. Move his look a little earlier and see how long the luck lasts.' }
            : { tone: 'good', title: 'One leader.', text: (r.pim ? 'Pim' : 'Ziv') + ' got there first. The other write said “only if nobody changed it”, and somebody had. So it was refused, and its sender knows.' };
        const first = Math.min(e.pw.a, r.zivTried ? e.zw.a : 99);
        return { panels: P, verdict: v, key: [s.how, r.pim, r.ziv, r.note, r.zivTried].join(), hide: r.zivTried ? [] : ['zw'], segs: [{ lane: 1, t0: 0, t1: first, k: 'old' }, { lane: 1, t0: first, t1: 10, k: both ? 'alt' : 'new' }] };
      }
    });
  };

  Object.assign(C.bank, {
    'store.a': { c: 'store', at: 'lab-batching', q: 'A payments API must answer in under 20 milliseconds, and must never lose a confirmed payment. The team loves object storage. What would you suggest?', o: [
      ['Zero-disk, with every payment sent straight to the object store', false, 'It would be safe. But each trip takes around 100 ms, so you miss the 20 ms target before you begin.'],
      ['Zero-disk, and confirm as soon as the payment is in memory', false, 'That is fast enough. It also loses confirmed payments whenever a server dies.'],
      ['An object store, with a small replicated log in front', true, 'The log confirms within milliseconds and survives a crash. The bulk of the data still lives somewhere cheap.']] },
    'store.b': { c: 'store', at: 'lab-lease', q: 'Every night, five workers wake up, and exactly one should run a cleanup job. All they share is a bucket. What is a safe way to pick one?', o: [
      ['Each checks whether tonight’s lock file exists, and creates it if not', false, 'Two of them can check at the same moment, both see nothing, and both create it.'],
      ['Each sends “create this lock file only if it is not there”', true, 'The store checks and creates in one step, so exactly one of them succeeds.'],
      ['Each writes its name, waits a second, and the last name wins', false, 'It works until one write takes longer than a second. A pause is not a guarantee.']] }
  });
})();
