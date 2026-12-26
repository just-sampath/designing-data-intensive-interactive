(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'copies', title: 'Three heads, one list', about: 'Why copy data, and who takes the writes', ground: 'yellow', art: 'sky', min: 6, quick: 4,
    ask: 'Why keep the same data on several machines, and who is in charge of changing it?', sfx: 'HELLO',
    cast: [{ who: 'quill', mood: 'ok' }, { who: 'pim', leader: true, mood: 'talk', big: true }, { who: 'moss', mood: 'smug' }],
    test: ['copies.a', 'copies.b', 'letter.copies'],
    moral: 'Copies keep you running and spread the reads. With one leader, every write goes through one node and flows out as an ordered log. Copies are no substitute for backups.',
    html: () =>
      panel({ w: 5, bg: 'ice', cap: 'You run Potluck, an app where neighbours sign up to bring dishes. It has one database server, Pim.', cast: [{ who: 'pim', mood: 'worry', say: 'If I trip over my power cable, dinner is cancelled.' }] }) +
      panel({ w: 7, h: 'So you hire two more servers', html: '<p><dfn>Replication</dfn> means keeping the same data on several machines that talk over a network. Each machine holding a copy is a <dfn>replica</dfn>. If you have ever ticked “add a read replica” in a cloud console, you have done it. Here is a month at Potluck, with and without copies:</p>' + table(['What happens', 'Pim alone', 'Pim and copies'], [['Friday at six, everybody opens the list', 'Requests queue up', 'Three machines share the reading. That is <b>read scaling</b>'], ['Pim needs a security patch and a restart', 'The app is down for ten minutes', 'Restart them one by one and nobody notices. That is <b>availability</b>'], ['A user in Osaka taps a dish', 'Every tap travels to Lisbon and back, over 200 milliseconds', 'A nearby copy answers. That is lower <b>latency</b>'], ['Pim’s disk dies for good', 'The data went with it', 'It exists elsewhere too. That is <b>durability</b>'], ['Mina walks into a cellar with no signal', 'The app shows an error', 'Some designs keep a copy on her phone, so she can <b>work offline</b>']]) + '<p>One thing copies do not give you is three times as many writes, because every copy still has to apply every change.</p>' }) +
      lab({ play: 'crew', h: 'Meet the crew', t: 'Add a dish. Then try adding one through Quill. Knock somebody out, add more dishes, and wake them up. Finally, press the big mistake.', see: 'Everyone can answer a read, and only the leader takes a write. The followers replay the leader’s log in the same order, so they end up the same, including after a mistake.' }) +
      panel({ w: 6, bg: 'leaf', h: 'One leader, many followers', html: '<p>Follow one plum pie through the crew. The app may hand it only to Pim, the <dfn>leader</dfn>. Other names for his job are primary and source. Quill and Moss would refuse it, as you saw.</p><p>Pim saves the pie on his own disk and gives the change a place in line: entry 3. That numbered list of changes is the <dfn>replication log</dfn>. He sends it on to the <dfn>followers</dfn>. Your cloud console probably lists them as <b>read replicas</b>. A follower kept only to take over in an emergency is a <b>standby</b>.</p><p>Quill applies entry 3 after entry 2 and before entry 4. So does Moss, perhaps a little later. <b>Same start, same steps, same order, so the same result.</b> And since all three hold the list, any of them can answer someone who only wants to read it.</p><p>The pattern is called <b>single-leader</b> replication. You will also read primary-backup or active/passive, and in old manuals “master” and “slave”. Most projects have dropped that last pair because of what the words mean, and so should you.</p>' }) +
      panel({ w: 6, bg: 'blush', h: 'A copy is not a backup', cast: [{ who: 'fenn', mood: 'worry', say: 'You said delete everything. So I did. Very quickly.' }], html: '<p>To a follower, a disastrous <code>DELETE</code> looks like any other log entry. It is applied within moments, and then every copy is equally empty. Replicas protect you from broken machines. They do nothing about broken data. Some damage is quieter than a <code>DELETE</code>: a bug or a faulty part spoils a few values, nobody gets an error, and the spoiled values may be copied like any others.</p><p>A <dfn>backup</dfn> is an old snapshot that nobody updates, so you can go back to it. You want both, and they help each other. A backup is a good starting point for a new replica. And if you save the replication log along with your backups, you can restore last night’s copy and replay today’s changes up to the minute before the mistake.</p>' }) +
      check('copies.a') +
      panel({ w: 7, h: 'Copying is easy until something changes', html: '<p>If data never changed, you would copy it once and go home. All the trouble is in passing changes around, over networks that delay messages, between machines that can die halfway. Those limits have not moved since people first studied the problem in the 1970s, so the basic answers have not changed much either. There are three families, and this comic visits each one:</p><ul><li><b>Single-leader:</b> one node takes writes. Easiest to reason about, and the most common.</li><li><b>Multi-leader:</b> several nodes take writes and swap them with each other.</li><li><b>Leaderless:</b> clients write to several nodes themselves, and nobody is in charge.</li></ul><p>For now, assume that everything fits on one machine, so every replica has all of it. When data is split into <dfn>shards</dfn> (slices living on different machines), each shard has a leader of its own, and different shards can have their leaders on different nodes. Everything in this comic then applies shard by shard.</p>' }) +
      panel({ w: 5, bg: 'lemon', h: 'You have used this already', full: 'which products use a single leader, and cheaper storage for old snapshots', html: '<ul><li><b>Relational databases:</b> SQL Server availability groups, PostgreSQL, MySQL, Oracle Data Guard.</li><li><b>Other databases:</b> DynamoDB and MongoDB.</li><li><b>Not databases at all:</b> Kafka, which passes messages between services, DRBD, which mirrors a whole disk to a second machine, and some network file systems.</li></ul><p>Systems that pick a new leader by vote also have one at a time. Raft is the best known method, used by CockroachDB, TiDB, etcd and RabbitMQ quorum queues. DynamoDB uses an older relative, Multi-Paxos, and holds a separate vote for each shard.</p>' }) +
      panel({ w: 12, bg: 'ice', h: 'Can the database be its own backup?', full: 'which products use a single leader, and cheaper storage for old snapshots', html: '<div class="cols"><p>Some databases never overwrite old data. They keep unchangeable snapshots of earlier states inside, so you can ask for the table as it was on Tuesday. That works a bit like a built-in backup.</p><p>The catch is where those old versions live: on the same fast, pricey disks as today’s data, and in the same building. With a lot of history, it is often cheaper to put backups in an object store such as S3, which is built for data you rarely read, and keep only the current state on fast disks.</p></div>' }) +
      check('copies.b')
  });

  const DISHES = ['dal', 'plum pie', 'flatbread', 'corn salad', 'beet dip', 'rice', 'pickles', 'fig cake'];
  C.play.crew = function (root) {
    const base = ['dal', 'plum pie'];
    let s = { log: base.map((d) => ['add', d]), pos: { pim: 2, quill: 2, moss: 2 }, down: {}, backup: 2, view: null, msg: 'Everyone has the same two dishes.', tone: 'meh', next: 2, wiped: false };
    const rows = (n) => { let r = []; for (let i = 0; i < n; i++) { const e = s.log[i]; if (e[0] === 'add') r.push(e[1]); if (e[0] === 'wipe') r = []; if (e[0] === 'restore') r = e[1].slice(); } return r; };
    const say = (m, t) => { s.msg = m; s.tone = t || 'meh'; };
    const flow = () => { ['quill', 'moss'].forEach((w) => { if (!s.down[w]) s.pos[w] = s.log.length; }); };
    const push = (e) => { s.log.push(e); s.pos.pim = s.log.length; flow(); };
    root.innerHTML = '<div class="crew"></div><p class="verdict" role="status" aria-live="polite"></p><div class="row"><button class="btn hot" data-a="add">Add a dish</button><button class="btn" data-a="wrong">Add a dish through Quill</button><button class="btn quiet" data-a="wipe">Oops: delete everything</button><button class="btn quiet" data-a="restore">Restore last night’s backup</button><button class="btn quiet" data-a="replay">Backup, then replay the log</button></div><div class="log" aria-label="Replication log"></div>';
    const draw = () => {
      q('.crew', root).innerHTML = ['quill', 'pim', 'moss'].map((w) => {
        const r = rows(s.pos[w]), d = s.down[w], behind = s.log.length - s.pos[w];
        return '<div class="node' + (d ? ' down' : '') + '">' + T.svg(w, { leader: w === 'pim', dead: d, mood: !r.length ? 'shock' : behind ? 'worry' : 'ok' }) + '<b>' + T.name(w) + '</b><span>' + (w === 'pim' ? 'leader' : 'follower') + ', entry ' + s.pos[w] + '</span><ul>' + (r.length ? r.map((x) => '<li>' + x + '</li>').join('') : '<li class="empty">nothing</li>') + '</ul><button class="btn quiet" data-ko="' + w + '">' + (d ? 'Wake up' : 'Knock out') + '</button></div>';
      }).join('');
      const v = q('.verdict', root); v.className = 'verdict ' + s.tone; v.textContent = s.msg;
      q('.log', root).textContent = 'log: ' + s.log.map((e, i) => (i + 1) + ' ' + (e[0] === 'add' ? '+' + e[1] : e[0] === 'wipe' ? 'DELETE ALL' : 'restore')).slice(-7).join('  |  ');
    };
    on(root, 'click', '[data-ko]', (b) => {
      const w = b.dataset.ko; s.down[w] = !s.down[w];
      if (!s.down[w]) { const miss = s.log.length - s.pos[w]; flow(); if (w === 'pim') say('Pim is back and leading again. Writes work.', 'good'); else say(T.name(w) + ' remembered stopping at entry ' + (s.log.length - miss) + ', asked for everything after it, and replayed ' + miss + (miss === 1 ? ' entry.' : ' entries.'), 'good'); }
      else say(w === 'pim' ? 'The leader is out. The other two can still answer reads, but nobody will take a write.' : T.name(w) + ' is out. The other two still answer reads, and Pim still takes writes.', w === 'pim' ? 'bad' : 'meh'); draw();
    });
    on(root, 'click', '[data-a]', (b) => {
      const a = b.dataset.a;
      if (a === 'wrong') { say(s.down.quill ? 'Quill is knocked out and says nothing at all.' : 'Quill says no: “I only take changes from Pim.” For clients, a follower is read-only.', 'bad'); return draw(); }
      if (s.down.pim) { say('Pim is knocked out, so no write can go through. Wake Pim up first.', 'bad'); return draw(); }
      if (a === 'add') { const d = DISHES[s.next++ % DISHES.length]; push(['add', d]); say('Pim wrote “' + d + '” and sent log entry ' + s.log.length + ' to every follower that is awake.', 'good'); }
      if (a === 'wipe') { s.before = rows(s.log.length); push(['wipe']); s.wiped = true; say('Entry ' + s.log.length + ' says delete everything, and the followers obeyed at once. Three copies, zero dishes.', 'bad'); }
      if (a === 'restore') { const bk = rows(s.backup); push(['restore', bk]); say('Back to last night: ' + bk.join(' and ') + '. Anything added since the backup is missing.', 'meh'); s.wiped = false; }
      if (a === 'replay') { if (!s.wiped) say('Nothing to rescue yet. Press the big mistake first.', 'meh'); else { push(['restore', s.before]); s.wiped = false; say('Started from the backup, replayed the saved log, and stopped just before the delete. All dishes are back. This is point-in-time recovery.', 'good'); } }
      draw();
    });
    draw();
  };

  Object.assign(C.bank, {
    'copies.a': { c: 'copies', at: 'lab-crew', q: 'A bad script empties your users table at 14:02. You have four healthy replicas. What now?', o: [
      ['Promote a replica, since it still has the rows', false, 'The delete was an ordinary write, so it went to every replica, usually in under a second. Promoting one gives you an equally empty table.'],
      ['Restore a backup and replay the log up to 14:02', true, 'The backup is a frozen older state, and the archived log fills in everything between it and the mistake.'],
      ['Nothing, the followers will push the rows back', false, 'Changes only flow from the leader to the followers. A follower never corrects its leader.']] },
    'copies.b': { c: 'copies', at: 'lab-crew', q: 'In a single-leader setup, what makes the followers match the leader?', o: [
      ['The client sends each write to all of them', false, 'That is closer to leaderless replication, which has a story of its own. Here the client talks to one node for writes.'],
      ['They apply the same changes in the same order', true, 'The log fixes one order. Start equal, apply the same steps in the same order, end equal.'],
      ['They copy the leader’s whole database every minute', false, 'A full copy is only for starting a new follower. After that, just the changes travel.']] }
  });
})();
