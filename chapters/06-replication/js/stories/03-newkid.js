(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'newkid', title: 'The new kid', about: 'Adding a follower, and catching up after a break', ground: 'mint', art: 'orange', min: 6, quick: 0,
    ask: 'How do you copy a database that will not hold still, and what if a follower disappears for a day?', sfx: 'WAIT UP', tilt: 6,
    cast: [{ who: 'pim', leader: true, mood: 'ok' }, { who: 'ziv', mood: 'shock' }],
    test: ['new.a', 'new.b', 'letter.new'],
    moral: 'A new follower is a consistent snapshot plus every log entry after its exact position. A returning follower needs only the entries it missed, provided the leader still has them.',
    html: () =>
      panel({ w: 5, bg: 'lemon', cap: 'Ziv joins on a busy night. Neighbours keep dragging chairs between six tents while Ziv tries to write down the count.', cast: [{ who: 'ziv', mood: 'worry', say: 'Tent one, four chairs. Tent two… hey, put that back.' }] }) +
      panel({ w: 7, h: 'Copying files is not enough', html: '<p>Sooner or later you need a new follower, either to add capacity or to replace a dead one. The obvious plan is to copy the leader’s files across. It does not work, because copying takes time and writes keep landing while it runs.</p><p>The start of your copy shows the database at nine o’clock and the end shows it at ten past. Put together, they describe a state the database was never in: money that left one account and never reached the other, or an order without its customer.</p><p>You could lock the database while you copy. Then nobody can write for ten minutes, or for six hours if the database is big. Staying up was the reason for having replicas in the first place.</p>' }) +
      lab({ play: 'copycat', h: 'Copy a database that keeps moving', t: 'First copy tent by tent and look at the total. Then use a snapshot, and choose which log entry to start replaying from.', see: 'There are always 24 chairs. Only one starting entry gives a perfect copy: the one right after the snapshot. Start too early and moves are applied twice. Start too late and some are skipped.' }) +
      panel({ w: 7, bg: 'leaf', h: 'How Ziv joins without stopping the party', html: '<p>The trick is a frozen picture with a page number on it. Watch the position in the log:</p>' + table(['Time', 'Pim’s log is at', 'What happens'], [['20:00', '8,400', 'Pim takes a <dfn>consistent snapshot</dfn>: everything exactly as it was after entry 8,400, usually without locking anything'], ['until 22:30', '8,401 to 9,900', 'The snapshot travels to Ziv. It is slow, and nobody minds, because Pim keeps taking writes'], ['22:30', '9,900', 'Ziv loads it, reads “8,400” on the label, and asks Pim for everything from 8,401 on'], ['22:50', '10,100', 'Ziv has worked through the backlog and has <dfn>caught up</dfn>. From here on he is a follower like any other']]) + '<p>You rarely do this by hand. With PostgreSQL the command is <code>pg_basebackup</code>. With MySQL many teams use Percona XtraBackup. Both hand you the copy and the label together, because one is no use without the other.</p><p>It pays to recognise a label in the output. A PostgreSQL one looks like <code>0/3000148</code>, an <b>LSN</b>, and is simply a distance in bytes from the start of the log. In MySQL, ask for <b>GTIDs</b>. They number the transactions themselves, so the label still makes sense after a change of leader, which a file name and an offset do not.</p>' }) +
      panel({ w: 5, bg: 'ice', h: 'Let the archive do the lifting', html: '<p>Send snapshots and the log to an object store such as S3 regularly, and you have two things at once: a disaster recovery plan, and a place new followers can download from without bothering the leader.</p><p>You do not have to write this. Search for “continuous archiving” and the name of your database. Even a small app on SQLite can have it, with a tool called Litestream.</p><p>Some databases do the whole thing with one click. Others need a page of manual steps, so read yours before the night you need it.</p>' }) +
      check('new.a') +
      panel({ w: 4, bg: 'blush', cap: 'A week later, Moss loses her network for a while. She has her own copy of the log, so she knows the last entry she applied.', cast: [{ who: 'moss', mood: 'talk', say: 'I stopped at 5,210. What did I miss?' }] }) +
      panel({ w: 8, h: 'Coming back after a break', html: '<p>A follower keeps its own copy of the log on disk. So after a crash or a lost connection, it knows the last change it finished. It reconnects, names that position, and asks for the rest. This is the same recipe as before, minus the snapshot.</p><p>It is simple in principle, and it can be heavy work. After a long break on a busy system, the follower has a mountain of changes to apply while new ones keep arriving, and the leader has to read and send them all on top of its normal job.</p><p>It also raises an awkward question. The leader can throw away old log entries once every follower has confirmed them. How long should it keep them for one that is missing? If it waits for ever, its disk may fill up. If it gives up, the follower cannot use the log any more and has to be rebuilt from a backup.</p>' }) +
      lab({ play: 'camping', h: 'Moss goes camping', t: 'Set how long she is away and how busy the leader is. Then choose whether the leader keeps the log for her or gives up at a limit.', see: 'Keep everything and a missing follower can fill the leader’s disk. Set a limit and she may need rebuilding from a snapshot. You choose which problem you prefer.' }) +
      bonus({ h: 'A default that bites', html: '<p>In PostgreSQL a <b>replication slot</b> makes the leader keep the log for a named follower. By default there is no limit (<code>max_slot_wal_keep_size = -1</code>), so a forgotten slot can fill the disk of a perfectly healthy leader. List your slots, and set a limit or an alert.</p>' }) +
      check('new.b')
  });

  C.play.copycat = function (root) {
    const rows = [4, 4, 4, 4, 4, 4], moves = [{ from: 5, to: 0, n: 2 }, { from: 0, to: 3, n: 1 }, { from: 1, to: 4, n: 3 }, { from: 4, to: 2, n: 1 }, { from: 2, to: 5, n: 2 }, { from: 3, to: 1, n: 1 }];
    let way = 'plain', t = 0, from = 1; const snap = 3;
    root.innerHTML = seg('way', [['plain', 'Copy tent by tent'], ['snap', 'Snapshot, then the log']], way, 'Method') + '<div class="body"></div>';
    const tents = (v, cls) => '<div class="chairs">' + v.map((x, i) => '<div class="' + (cls ? cls(x, i) : '') + '"><b>' + (x === null ? '?' : x) + '</b><small>tent ' + (i + 1) + '</small></div>').join('') + '</div>';
    const sum = (a) => a.reduce((m, x) => m + (x || 0), 0);
    const draw = () => {
      const b = q('.body', root); b.style.cssText = 'display:grid;gap:12px';
      if (way === 'plain') {
        const live = rows.slice(), copy = Array(6).fill(null);
        for (let i = 0; i < t; i++) { copy[i] = live[i]; const m = moves[i]; live[m.from] -= m.n; live[m.to] += m.n; }
        const last = moves[t - 1], full = t === 6;
        b.innerHTML = '<div class="two"><div class="ctl"><b>On the leader right now: ' + sum(live) + ' chairs</b>' + tents(live) + '</div><div class="ctl"><b>Ziv’s copy so far: ' + sum(copy) + ' chairs</b>' + tents(copy, (x, i) => (x === null ? 'wait' : full ? (x === live[i] ? 'ok' : 'bad') : '')) + '</div></div><p class="verdict ' + (full ? 'bad' : 'meh') + '" role="status">' + (full ? '<b>Ziv counted ' + sum(copy) + ' chairs. There are 24.</b> Some were counted twice and some were missed, because they moved while Ziv walked.' : t ? 'Ziv copied tent ' + t + '. Meanwhile someone moved ' + last.n + (last.n > 1 ? ' chairs' : ' chair') + ' from tent ' + (last.from + 1) + ' to tent ' + (last.to + 1) + '.' : 'Six tents, four chairs each. Press the button to copy the first one.') + '</p><div class="row"><button class="btn hot" data-go ' + (full ? 'disabled' : '') + '>Copy the next tent</button>' + (full ? '<button class="btn quiet" data-re>Start over</button>' : '') + '</div>';
      } else {
        const r = L.snapshotAndReplay(rows, moves, snap, from - 1);
        b.innerHTML = '<div class="two"><div class="ctl"><b>Log of moves on the leader</b><ol class="hist">' + moves.map((m, i) => '<li style="' + (i >= from - 1 ? 'background:var(--leaf)' : '') + '">' + (i + 1) + '. move ' + m.n + ' from tent ' + (m.from + 1) + ' to ' + (m.to + 1) + (i === snap - 1 ? ' <span class="note">snapshot taken here</span>' : '') + '</li>').join('') + '</ol></div><div class="ctl"><b>Leader after all six moves</b>' + tents(r.live) + '<b>Ziv: snapshot plus replay</b>' + tents(r.copy, (x, i) => (x === r.live[i] ? 'ok' : 'bad')) + '</div></div><div class="ctl"><b>Replay starts at entry</b>' + seg('from', [1, 2, 3, 4, 5, 6].map((x) => [x, x]), from, 'First entry to replay') + '</div><p class="verdict ' + (r.equal ? 'good' : 'bad') + '" role="status">' + (r.equal ? '<b>Exact match.</b> The snapshot already contains entries 1 to 3, so the replay starts at 4.' : from <= snap ? '<b>Wrong.</b> Entries ' + (from === snap ? snap : from + ' to ' + snap) + ' were already in the snapshot and got applied a second time.' : '<b>Wrong.</b> ' + (from - snap === 2 ? 'Entry 4 was' : 'Entries 4 to ' + (from - 1) + ' were') + ' never applied.') + '</p>';
      }
    };
    on(root, 'click', '[data-go]', () => { t++; draw(); const g = q('[data-go]:not(:disabled), [data-re]', root); if (g) g.focus(); }); on(root, 'click', '[data-re]', () => { t = 0; draw(); q('[data-go]', root).focus(); });
    on(root, 'click', '[data-seg]', (b) => { const k = b.dataset.seg, v = b.dataset.v; if (k === 'way') { way = v; qa('[data-seg=way]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); } else from = +v; draw(); if (k === 'from') q('[data-seg=from][data-v="' + v + '"]', root).focus(); });
    draw();
  };

  C.play.camping = function (root) {
    const o = { away: 12, rate: 8, disk: 600, cap: 0, apply: 30 };
    root.innerHTML = '<div class="ctls">' + slider('away', 'Moss is away for', 1, 72, 1, o.away, '12 hours') + slider('rate', 'Leader writes', 1, 28, 1, o.rate, '8 MB/s') + '</div><div class="ctl"><b>The leader keeps log for a missing follower</b>' + seg('cap', [[0, 'until she returns'], [100, 'up to 100 GB'], [300, 'up to 300 GB']], 0, 'Log limit') + '</div><div class="res" style="display:grid;gap:10px"></div>';
    const hrs = (h) => (h < 1 ? Math.max(1, Math.round(h * 60)) + ' minutes' : h < 10 ? h.toFixed(1) + ' hours' : Math.round(h) + ' hours');
    const draw = () => {
      const r = L.backlog(o); q('[data-out=away]', root).textContent = o.away + ' hours'; q('[data-out=rate]', root).textContent = o.rate + ' MB/s';
      const v = { caught: ['good', '<b>She catches up.</b> ' + Math.round(r.grown) + ' GB is waiting. She applies 30 MB/s while ' + o.rate + ' MB/s of new writes keep arriving, so it takes about ' + (r.catchup === Infinity ? 'forever' : hrs(r.catchup)) + '. Both servers are busy the whole time.'], full: ['bad', '<b>The leader’s disk filled after ' + hrs(r.at) + '.</b> A missing follower just took down a healthy leader.'], dropped: ['meh', '<b>The leader gave up on her after ' + hrs(r.at) + '</b> and deleted entries she had not seen. When she returns, the log cannot help. She must start again from a snapshot.'] }[r.state];
      q('.res', root).innerHTML = '<div class="ctl"><b>Log held for Moss: ' + Math.round(r.grown) + ' GB of the 600 GB free</b><div class="bar-h ' + (r.state === 'full' ? 'bad' : '') + '"><i style="transform:scaleX(' + Math.min(1, r.grown / 600) + ')"></i></div></div><p class="verdict ' + v[0] + '" role="status">' + v[1] + '</p>';
    };
    on(root, 'input', '[data-s]', (i) => { o[i.dataset.s] = +i.value; draw(); });
    on(root, 'click', '[data-seg]', (b) => { o.cap = +b.dataset.v; qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    draw();
  };

  Object.assign(C.bank, {
    'new.a': { c: 'new', at: 'lab-copycat', q: 'You copied a snapshot to a new follower, but nobody wrote down its position in the log. What is the problem?', o: [
      ['None. It can start from the newest entry and carry on from there', false, 'Everything written between the snapshot and now would be missing, and nothing would warn you.'],
      ['The follower cannot tell which entries it still needs', true, 'Too early repeats changes and too late skips them. The position is what joins the snapshot to the log.'],
      ['The leader has to be locked to find out', false, 'Locking now does not tell you when the old snapshot was taken. Take a new one and record the position.']] },
    'new.b': { c: 'new', at: 'lab-camping', q: 'A follower returns after three days, but the leader only keeps one day of log. What next?', o: [
      ['It asks for the last day of log and carries on from there', false, 'It would skip two days of changes and then build on top of the hole.'],
      ['It is rebuilt from a snapshot, like a new one', true, 'With part of the log gone, it is in the same position as a brand-new follower.'],
      ['It becomes the leader so nothing is lost', false, 'It is three days behind. Promoting it would throw away three days of everybody’s writes.']] }
  });
})();
