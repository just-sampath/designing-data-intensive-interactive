(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'counters', title: 'Three counters', about: 'Version vectors across several replicas', ground: 'lemon', art: 'pink', min: 6, quick: 0,
    ask: 'One version number works for one server. What do you do when several replicas take writes?', sfx: 'TICK!', tilt: 6,
    cast: [{ who: 'quill', mood: 'talk' }, { who: 'pim', mood: 'ok' }, { who: 'moss', mood: 'ok' }],
    test: ['vv.a', 'vv.b', 'letter.vv'],
    moral: 'Give every replica its own counter, and let each write carry the whole set. If one set is at least as high everywhere, it has seen everything the other has. If each is ahead somewhere, the writes are concurrent, and you keep both.',
    html: () =>
      panel({ w: 5, bg: 'ice', cap: 'Two replicas each take a write at the same moment, and both number it 5.', cast: [{ who: 'quill', mood: 'talk', say: 'Here is version 5!' }, { who: 'moss', mood: 'shock', say: 'I have a different version 5.' }] }) +
      panel({ w: 7, h: 'One counter needs one server', html: '<p>In the last story, a single server handed out version numbers. They worked because there was only one place where “next” was decided.</p><p>In a leaderless or multi-leader system there is no such place. If every replica counts for itself, the same number means different things on different machines. And if one replica did all the counting, it would be a leader again.</p>' }) +
      panel({ w: 12, bg: 'leaf', h: 'So keep one counter per replica', html: '<div class="cols"><p>Every record gets its own set of counters. When a replica accepts a write to that record, it raises its own counter, and it also remembers the highest number it has heard of from each of the others. The whole set is called a <dfn>version vector</dfn>. “Quill 2, Pim 0, Moss 1” means: I have seen Quill’s first two writes, none of Pim’s, and one of Moss’s.</p><p>It is used in the same way as the single number. When you read, the replica hands you its vector together with the values. When you write, you send the vector back. The replica can then tell which of its values you had seen, and which you had not.</p><p>Riak packs the vector into an opaque piece of text and calls it the <b>causal context</b>. Your client does not need to understand it. It only has to return it with the next write.</p></div>' }) +
      lab({ play: 'vectors', h: 'Three replicas, no leader', t: 'Pick a person and an action, then tap a replica. Write through different replicas without reading, sync them, and look for siblings. Then read, write again, and sync.', see: 'A value disappears only when a later writer had seen it. The small label shows which replica numbered the write, and what its author had seen.' }) +
      check('vv.a') +
      panel({ w: 7, h: 'Comparing two vectors', html: '<p>Put the two next to each other and compare them counter by counter.</p><ul><li><b>One is at least as high everywhere.</b> It has seen all that the other has. The other came first and can be replaced.</li><li><b>Each is ahead somewhere.</b> Neither has seen everything the other has. They are concurrent, so keep both as siblings.</li><li><b>All counters match.</b> They are the same version.</li></ul><p>There is no adding up. A vector with a larger total has not necessarily seen more of what matters.</p>' }) +
      panel({ w: 5, bg: 'pink', cap: 'Quill 9, Moss 0 against Quill 8, Moss 1. The totals say nothing.', cast: [{ who: 'quill', mood: 'smug', say: 'My nine beats your eight!' }, { who: 'moss', mood: 'cross', say: 'You never saw my one.' }] }) +
      lab({ play: 'compare', h: 'Which one came first?', t: 'Two versions of the same note, each with its vector. Decide how they are related.', see: 'You never need to know when they were written. Look for a counter where the first is ahead, and one where the second is ahead. If you find both, they are concurrent.' }) +
      panel({ w: 6, bg: 'ice', h: 'Reading here, writing there', html: '<p>Because the vector travels with you, you may read from one replica and send your write to a different one. The second replica can work out exactly what you knew. The worst that can happen is an extra sibling. Nothing disappears, provided that siblings get merged with care and deletions leave a mark.</p>' }) +
      panel({ w: 6, bg: 'lemon', h: 'Similar names, different jobs', html: '<p>You will also hear of <b>vector clocks</b>. They look almost the same, and people often use the two names as if they were one. There are subtle differences in what they track. To compare the state of replicas, the version vector is the right tool.</p><p>Riak 2.0 and later use a refined version called the <dfn>dotted version vector</dfn>. It also notes exactly which write produced each value. That avoids piling up false siblings when several clients write through one replica at the same time.</p>' }) +
      check('vv.b')
  });

  C.play.vectors = function (root) {
    const R = ['quill', 'pim', 'moss'], cl = L.vvCluster(3), ctx = { mina: null, teo: null }, cnt = { mina: 0, teo: 0 }; let who = 'mina', act = 'write', msg = 'Everything is empty. Tap a replica to write through it.', tone = 'meh';
    const vec = (v) => (v ? v.map((n, i) => T.name(R[i]) + ' ' + n).join(', ') : 'nothing');
    root.innerHTML = '<div class="ctls"><div class="ctl"><b>Who</b>' + seg('who', [['mina', 'Mina'], ['teo', 'Teo']], who, 'Person') + '</div><div class="ctl"><b>Action</b>' + seg('act', [['write', 'Write through'], ['read', 'Read from']], act, 'Action') + '</div><div class="ctl"><b>Sync two replicas</b><div class="row"><button class="btn quiet" data-y="0,1">Quill and Pim</button><button class="btn quiet" data-y="1,2">Pim and Moss</button><button class="btn quiet" data-y="0,2">Quill and Moss</button></div></div></div><p class="cx"></p><div class="three"></div><p class="verdict" role="status" aria-live="polite"></p>';
    const draw = () => {
      q('.cx', root).innerHTML = '<b>Mina has seen:</b> ' + vec(ctx.mina) + '. <b>Teo has seen:</b> ' + vec(ctx.teo) + '.';
      q('.three', root).innerHTML = R.map((r, i) => { const s = cl.reps[i]; return '<button class="node" style="cursor:pointer" data-r="' + i + '">' + T.svg(r, { mood: s.sibs.length > 1 ? 'worry' : 'ok' }) + '<b>' + T.name(r) + '</b><span>vector: ' + vec(s.seen) + '</span><span class="sibs' + (s.sibs.length > 1 ? ' multi' : '') + '" style="width:100%">' + (s.sibs.map((x) => '<span class="sib">' + x.v + '<small>' + T.name(R[x.dot[0]]) + ' #' + x.dot[1] + ', had seen ' + (x.seen.some((n) => n) ? vec(x.seen) : 'nothing') + '</small></span>').join('') || '<span class="sib">empty</span>') + '</span></button>'; }).join('');
      const v = q('.verdict', root); v.className = 'verdict ' + tone; v.innerHTML = msg;
    };
    on(root, 'click', '[data-r]', (b) => {
      const i = +b.dataset.r, n = T.name(who);
      if (act === 'read') { const r = cl.read(i); ctx[who] = r.ctx; msg = n + ' read ' + (r.vals.length ? r.vals.join(' and ') : 'nothing') + ' from ' + T.name(R[i]) + ', along with the vector. The next write will carry it.'; tone = 'meh'; }
      else { const old = cl.reps[i].sibs.length, val = n + '’s list ' + (++cnt[who]); const w = cl.write(i, val, ctx[who]); const c = ctx[who] ? ctx[who].slice() : [0, 0, 0]; const now = cl.reps[i].sibs.length; const gone = old + 1 - now; msg = '<b>' + n + ' wrote through ' + T.name(R[i]) + '.</b> ' + (gone ? 'It replaced ' + (gone > 1 ? gone + ' values' : 'one value') + ' that ' + n + ' had seen. ' : '') + (now > 1 ? (now - 1 > 1 ? now - 1 + ' other values stay' : 'Another value stays') + ', because the vector ' + n + ' sent does not cover ' + (now - 1 > 1 ? 'them' : 'it') + '. ' + (cl.reps[i].sibs.some((x) => x.v !== val && x.v.indexOf(n) === 0) ? 'That includes ' + n + '’s own earlier write, which ' + n + ' has not read back.' : 'Reading first would fix that.') : ''); tone = now > 1 ? 'meh' : 'good'; if (now === 1) { c[i] = Math.max(c[i], w.dot[1]); ctx[who] = c; } }
      draw(); q('[data-r="' + i + '"]', root).focus();
    });
    on(root, 'click', '[data-y]', (b) => { const [i, j] = b.dataset.y.split(',').map(Number); cl.sync(i, j); const s = cl.reps[i].sibs.length; msg = '<b>' + T.name(R[i]) + ' and ' + T.name(R[j]) + ' compared vectors.</b> ' + (s > 1 ? 'Neither value was built on the other, so both keep ' + s + ' siblings.' : s ? 'They agree on one value.' : 'Both are empty.'); tone = s > 1 ? 'meh' : 'good'; draw(); });
    on(root, 'click', '[data-seg]', (b) => { if (b.dataset.seg === 'who') who = b.dataset.v; else act = b.dataset.v; qa('[data-seg="' + b.dataset.seg + '"]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    draw();
  };

  C.play.compare = function (root) {
    const R = ['quill', 'pim', 'moss']; let seed = 11, a, b, done = false, right = 0, asked = 0;
    root.innerHTML = '<div class="two pair"></div><div class="row"><button class="btn" data-a="before">The left one came first</button><button class="btn" data-a="after">The right one came first</button><button class="btn" data-a="concurrent">Concurrent, keep both</button></div><p class="verdict meh" role="status" aria-live="polite"></p><div class="row"><button class="btn quiet" data-n>Another pair</button><span class="sc" style="font-weight:700"></span></div>';
    const make = () => { const r = L.rng(seed++ * 104729), want = ['concurrent', 'before', 'after'][Math.floor(r() * 3)]; do { a = R.map(() => Math.floor(r() * 5)); b = a.map((n) => Math.max(0, n + Math.floor(r() * 5) - 2)); } while (L.cmp(a, b) !== want); done = false; };
    const card = (v, o, name) => '<div class="node"><b>' + name + '</b><div class="vec">' + R.map((w, i) => '<div class="' + (done && v[i] > o[i] ? 'up' : '') + '">' + T.svg(w, {}) + '<b>' + v[i] + '</b><small>' + T.name(w) + (done && v[i] > o[i] ? ', ahead' : '') + '</small></div>').join('') + '</div></div>';
    const draw = () => { q('.pair', root).innerHTML = card(a, b, 'Left version') + card(b, a, 'Right version'); qa('[data-a]', root).forEach((z) => { z.disabled = done; }); q('.sc', root).textContent = asked ? right + ' of ' + asked + ' right' : ''; };
    const say = (tone, t) => { const v = q('.verdict', root); v.className = 'verdict ' + tone; v.innerHTML = t; };
    const next = () => { make(); say('meh', 'Compare the counters one by one, then choose.'); draw(); };
    on(root, 'click', '[data-a]', (z) => { if (done) return; const rel = L.cmp(a, b), ok = z.dataset.a === rel; done = true; asked++; if (ok) right++; const up = (x, y) => R.filter((w, i) => x[i] > y[i]).map(T.name).join(' and '); say(ok ? 'good' : 'bad', (ok ? '<b>Right.</b> ' : '<b>Not quite.</b> ') + (rel === 'concurrent' ? 'The left one is ahead on ' + up(a, b) + ', and the right one on ' + up(b, a) + '. Each has missed something, so both stay.' : 'The ' + (rel === 'before' ? 'right' : 'left') + ' one is ahead on ' + (rel === 'before' ? up(b, a) : up(a, b)) + ' and behind on nothing. It has seen everything in the other one and may replace it.')); draw(); q('[data-n]', root).focus(); });
    on(root, 'click', '[data-n]', next); next();
  };

  Object.assign(C.bank, {
    'vv.a': { c: 'vv', at: 'lab-vectors', q: 'You read a value from Quill, and Quill gives you its vector. Then Quill goes down, so you send your write to Moss, with that vector. Is this safe?', o: [
      ['No. A write has to go to the same replica that answered the read, or it may be lost', false, 'You may write anywhere. The vector carries what you knew, so Moss does not have to guess.'],
      ['Yes. Moss can see what you had read, and keeps anything you had not', true, 'At worst there is a sibling to merge. No write gets lost.'],
      ['Only if Moss’s clock agrees with Quill’s', false, 'Clocks play no part. The vector holds counters, and no times.']] },
    'vv.b': { c: 'vv', at: 'lab-compare', q: 'Two copies of a record carry these vectors: “Quill 4, Pim 1” and “Quill 3, Pim 2”. What should the database do?', o: [
      ['Keep the first one, since Quill’s 4 is the highest number', false, 'The second one contains a write through Pim that the first has never seen. It would be lost.'],
      ['Keep both as siblings', true, 'Each is ahead on one counter, so neither has seen all of the other. They are concurrent.'],
      ['Keep either one, since both add up to 5', false, 'Totals mean nothing here. Compare counter by counter.']] }
  });
})();
