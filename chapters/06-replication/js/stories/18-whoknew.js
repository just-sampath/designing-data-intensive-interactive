(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'whoknew', title: 'Who knew what?', about: 'Happens-before, and spotting concurrent writes', ground: 'mint', art: 'lemon', min: 6, quick: 5,
    ask: 'How can a database tell “replaced on purpose” from “changed at the same time”?', sfx: 'AHA!', tilt: 7,
    cast: [{ who: 'quill', mood: 'worry' }, { who: 'bram', mood: 'talk' }, { who: 'moss', mood: 'worry' }],
    test: ['know.a', 'know.b', 'letter.know'],
    moral: 'One write happened before another only if the later one could have known about it. Otherwise they are concurrent. Give each write a note of what its author had seen: replace what they had seen, and keep what they had not.',
    html: () =>
      panel({ w: 6, bg: 'ice', cap: 'Two versions of the party poster reach the replicas in different orders.', cast: [{ who: 'quill', say: 'Mina’s poster is newest.' }, { who: 'moss', say: 'No, Teo’s is.' }] }) +
      panel({ w: 6, h: 'Arrival order proves nothing', html: '<p>Networks delay messages, and nodes miss some. So two replicas may receive the same two writes in opposite orders. If each simply kept whatever came in last, they would disagree, and nothing would ever bring them back together.</p><p>They need a rule that gives the same answer everywhere, and that rule needs to know one thing. Did one of the writes <b>build on</b> the other, or were they made independently?</p><p>The clash is not always noticed straight away. It can surface when the write arrives, or days later, when one replica compares its data with another.</p>' }) +
      panel({ w: 12, h: 'Happens before', html: '<div class="cols"><p>A <dfn>happens before</dfn> B if whoever made B knew about A, or if B builds on A in some way. For any two writes, there are exactly three possibilities: A came before B, B came before A, or neither. “Neither” is what <dfn>concurrent</dfn> means.</p><p>The answer tells you what to do. If B came after A, then B may replace A, because its author saw A and decided to change it. If the two are concurrent, neither has the right to replace the other. That is a conflict, and it has to be resolved.</p><p>Notice that the clock is not part of the definition. Two writes an hour apart are concurrent if no news of the first could reach the second. This is also why a timestamp cannot help you here. It can say which number is larger. It cannot say who knew what.</p><p>Physicists think in a similar way. If two events are so far apart that light could not travel from one to the other in time, neither can have affected the other. In our case, a cut network cable is enough.</p></div>' }) +
      lab({ play: 'before', h: 'Before, after or neither?', t: 'Time runs left to right, and arrows are messages. Could the first yellow event have influenced the second? Follow the lines forward in time.', see: 'Being further left is not enough. There has to be a path: along one person’s line, or across a message.' }) +
      check('know.a') +
      panel({ w: 7, bg: 'leaf', h: 'One rule and one number', html: '<p>Start small, with one server and one key. Everything follows from one rule: <b>a write may delete a stored value only if its author had seen that value.</b></p><p>So the server needs to know what you had seen. It numbers the writes to the key, and every reply ends with the latest number, like a page number: “you are up to date as far as 7”. When you write, you send that 7 along. The server then looks at each value it holds:</p><ul><li><b>Numbered 7 or lower?</b> You had seen it, so your write replaces it.</li><li><b>Numbered 8 or higher?</b> It came in behind your back. Both stay, as siblings.</li><li><b>You sent no number?</b> Then you have proved nothing, and your write replaces nothing. It counts as concurrent with everything.</li></ul><p>That leaves two duties for you. Read before you write. And if the reply holds several values, merge all of them into what you send, because the server is about to delete them. The reply to a write is just as complete, so you can go on writing without another read.</p><p>The server never looks inside the values. It only compares numbers, so the same trick works for text, JSON or pictures.</p>' }) +
      panel({ w: 5, bg: 'lemon', cap: 'So the server never asks what time it is.', cast: [{ who: 'bram', mood: 'smug', say: 'I just ask: what had you seen when you wrote this?' }] }) +
      lab({ play: 'posters', h: 'Three painters, one poster', t: 'Mina, Teo and Ana all work on the party poster, which is one value under one key. Painting adds one shape to the version they know and sends it to the server. Can you make all four things on the list happen?', see: 'Posters pile up when people paint without having seen each other’s work, and they collapse into one as soon as somebody has seen them all. No shape is ever lost.' }) +
      check('know.b')
  });

  C.play.before = function (root) {
    const people = ['mina', 'teo', 'ana'], ID = 'ABCDEFG'; let seed = 3, evs, msgs, vc, pair, done, score = 0, asked = 0;
    root.innerHTML = '<div class="hb"><div class="gx"></div><div style="display:grid;gap:12px"><p class="qq" style="font-weight:800"></p><div class="row"><button class="btn" data-a="before"></button><button class="btn" data-a="after"></button><button class="btn" data-a="concurrent">Neither, they are concurrent</button></div><p class="verdict" role="status" aria-live="polite"></p><div class="row"><button class="btn quiet" data-n>Another one</button><span class="sc" style="font-weight:700"></span></div></div></div>';
    const box = q('.gx', root); let W = 0;
    const make = () => {
      const r = L.rng(seed++ * 7919); evs = []; msgs = []; let last = -1; for (let i = 0; i < 7; i++) { let l = Math.floor(r() * 3); if (l === last) l = (l + 1) % 3; last = l; evs.push({ id: ID[i], lane: l, t: i }); }
      for (let i = 0; i < 40 && msgs.length < 3; i++) { const a = Math.floor(r() * 5), b = a + 1 + Math.floor(r() * (6 - a)); if (evs[a].lane !== evs[b].lane && !msgs.some((m) => m.from === ID[a] || m.to === ID[b])) msgs.push({ from: ID[a], to: ID[b] }); }
      vc = L.clocks(evs, msgs, 3); const all = []; for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) if (evs[i].lane !== evs[j].lane) all.push([i, j]);
      const want = r() < 0.5 ? 'concurrent' : 'before', ok = all.filter(([i, j]) => L.cmp(vc[ID[i]], vc[ID[j]]) === want); const pool = ok.length ? ok : all; pair = pool[Math.floor(r() * pool.length)]; if (r() < 0.35) pair = [pair[1], pair[0]]; done = false;
    };
    const path = (a, b) => { const st = [[a]]; while (st.length) { const p = st.shift(), e = evs.find((x) => x.id === p[p.length - 1]); if (e.id === b) return p; const nx = evs.filter((x) => x.lane === e.lane && x.t > e.t)[0]; if (nx) st.push(p.concat(nx.id)); msgs.filter((m) => m.from === e.id).forEach((m) => st.push(p.concat(m.to))); } return null; };
    const draw = () => {
      W = Math.max(290, Math.min(760, box.clientWidth)); const H = 240, x = (e) => 70 + e.t / 6 * (W - 100), y = (e) => 48 + e.lane * 74, on2 = pair.map((i) => ID[i]); const p = done ? path(on2[0], on2[1]) || path(on2[1], on2[0]) : null;
      const inP = (a, b) => p && p.some((z, i) => z === a && p[i + 1] === b);
      let h = '<svg class="plot" style="max-width:760px;background:var(--ice)" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Events in time order: ' + evs.map((e) => e.id + ' by ' + T.name(people[e.lane])).join(', ') + '. Messages: ' + msgs.map((m) => m.from + ' to ' + m.to).join(', ') + '."><defs><marker id="hb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1c1340"/></marker></defs>';
      people.forEach((w, l) => { h += '<line x1="56" x2="' + (W - 8) + '" y1="' + (48 + l * 74) + '" y2="' + (48 + l * 74) + '" stroke="#1c1340" stroke-width="3"/>' + T.svg(w, { phone: false }).replace('<svg ', '<svg x="4" y="' + (12 + l * 74) + '" width="46" height="64" '); const le = evs.filter((e) => e.lane === l); le.forEach((e, i) => { if (le[i + 1] && inP(e.id, le[i + 1].id)) h += '<line x1="' + x(e) + '" x2="' + x(le[i + 1]) + '" y1="' + y(e) + '" y2="' + y(e) + '" stroke="#d6271a" stroke-width="8"/>'; }); });
      msgs.forEach((m) => { const a = evs.find((e) => e.id === m.from), b = evs.find((e) => e.id === m.to), d = Math.hypot(x(b) - x(a), y(b) - y(a)), k = 1 - 17 / d; h += '<line x1="' + x(a) + '" y1="' + y(a) + '" x2="' + (x(a) + (x(b) - x(a)) * k) + '" y2="' + (y(a) + (y(b) - y(a)) * k) + '" stroke="' + (inP(a.id, b.id) ? '#d6271a' : '#1c1340') + '" stroke-width="' + (inP(a.id, b.id) ? 6 : 3) + '" marker-end="url(#hb)"/>'; });
      evs.forEach((e) => { h += '<circle cx="' + x(e) + '" cy="' + y(e) + '" r="15" fill="' + (on2.includes(e.id) ? '#ffcb1f' : '#fff') + '" stroke="#1c1340" stroke-width="' + (on2.includes(e.id) ? 5 : 3) + '"/><text x="' + x(e) + '" y="' + (y(e) + 5) + '" text-anchor="middle" font-size="15">' + e.id + '</text>'; });
      box.innerHTML = h + '</svg>'; const [a, b] = on2; q('.qq', root).textContent = 'How are ' + a + ' and ' + b + ' related?'; q('[data-a=before]', root).textContent = a + ' happened before ' + b; q('[data-a=after]', root).textContent = b + ' happened before ' + a; q('.sc', root).textContent = asked ? score + ' of ' + asked + ' right' : ''; qa('[data-a]', root).forEach((z) => { z.disabled = done; });
    };
    const idle = () => { const v = q('.verdict', root); v.className = 'verdict meh'; v.textContent = 'Choose an answer to see the path.'; };
    on(root, 'click', '[data-a]', (z) => { if (done) return; const [a, b] = pair.map((i) => ID[i]), rel = L.cmp(vc[a], vc[b]), good = rel === z.dataset.a; done = true; asked++; if (good) score++; const p = path(a, b) || path(b, a), v = q('.verdict', root); v.className = 'verdict ' + (good ? 'good' : 'bad'); v.innerHTML = (good ? '<b>Right.</b> ' : '<b>Not quite.</b> ') + (rel === 'concurrent' ? 'No path leads from one to the other in either direction, so neither could have known. They are concurrent, even though one is drawn further left.' : 'Follow the red path: ' + p.join(', then ') + '. News could travel that way, so ' + p[p.length - 1] + ' may have known about ' + p[0] + '.'); draw(); q('[data-n]', root).focus(); });
    on(root, 'click', '[data-n]', () => { make(); idle(); draw(); }); make(); idle(); draw();
    new ResizeObserver(() => { if (box.clientWidth && Math.abs(Math.min(760, box.clientWidth) - W) > 3) draw(); }).observe(box);
  };

  C.play.posters = function (root) {
    const srv = L.keyServer(), COL = [['coral', '#ff7a63'], ['blue', '#5dbcf2'], ['green', '#45c596']], SH = [['circle', '<circle cx="10" cy="10" r="7.5"/>'], ['square', '<path d="M3 3h14v14H3z"/>'], ['triangle', '<path d="M10 2l8 15H2z"/>'], ['diamond', '<path d="M10 1l8 9-8 9-8-9z"/>']];
    const PAINT = Array.from({ length: 12 }, (x, i) => ({ n: COL[i % 3][0] + ' ' + SH[i % 4][0], svg: '<g transform="translate(' + (4 + i % 4 * 22) + ' ' + (4 + Math.floor(i / 4) * 22) + ')" fill="' + COL[i % 3][1] + '">' + SH[i % 4][1] + '</g>' }));
    const GOALS = ['Two posters exist side by side', 'Three exist side by side', 'One stroke turns several posters back into a single one', 'Somebody who had read a version paints, and replaces nothing'], hit = [false, false, false, false];
    const cl = {}; ['mina', 'teo', 'ana'].forEach((w) => { cl[w] = { ver: null, vals: [] }; }); const merge = (vals) => [...new Set([].concat.apply([], vals))].sort((a, b) => a - b); let k = 0, msg = 'The poster is blank, and nobody has read it. Let somebody paint.', tone = 'meh';
    const pic = (v) => '<svg class="poster" viewBox="0 0 94 72" role="img" aria-label="' + (v.length ? 'Poster with ' + v.map((i) => PAINT[i].n).join(', ') : 'Blank poster') + '"><g stroke="#1c1340" stroke-width="1.8" stroke-linejoin="round">' + v.map((i) => PAINT[i].svg).join('') + '</g></svg>';
    root.innerHTML = '<div class="crew people"></div><p class="verdict" role="status" aria-live="polite"></p><div class="two"><div class="ctl"><b class="sv"></b><div class="posters"></div></div><div class="ctl"><b>Can you make this happen?</b><ul class="goals"></ul></div></div><div class="ctl"><b>What happened</b><ol class="hist"></ol></div>';
    const draw = () => {
      q('.people', root).innerHTML = Object.keys(cl).map((w) => { const c = cl[w]; return '<div class="node" style="min-height:0">' + T.svg(w, {}) + '<b>' + T.name(w) + '</b><span>' + (c.ver === null ? 'has read nothing' : 'saw version ' + c.ver) + '</span>' + pic(merge(c.vals.map((x) => x.v))) + '<button class="btn quiet" data-w="' + w + '" data-a="read">Read</button><button class="btn hot" data-w="' + w + '" data-a="add"' + (k >= PAINT.length ? ' disabled' : '') + '>Paint</button></div>'; }).join('');
      q('.sv', root).textContent = 'On the server: version ' + srv.ver + (srv.vals.length > 1 ? ', ' + srv.vals.length + ' siblings' : ''); q('.posters', root).innerHTML = srv.vals.map((x) => '<figure>' + pic(x.v) + '<figcaption>version ' + x.ver + '</figcaption></figure>').join('') || '<p>Nothing yet.</p>';
      q('.goals', root).innerHTML = GOALS.map((g, i) => '<li class="' + (hit[i] ? 'ok' : '') + '"><i aria-hidden="true">' + (hit[i] ? '✓' : '') + '</i><span>' + g + (hit[i] ? '<span class="vh">, done</span>' : '') + '</span></li>').join('');
      q('.hist', root).innerHTML = srv.hist.slice(-5).map((h) => '<li>' + h.ver + '. ' + T.name(h.who) + ' painted, ' + (h.based === null ? 'having seen nothing' : 'having seen ' + h.based) + '. ' + (h.over.length ? 'Replaced ' + h.over.join(' and ') + '.' : 'Replaced nothing.') + '</li>').join('') || '<li>Nothing yet.</li>';
      const v = q('.verdict', root); v.className = 'verdict ' + tone; v.innerHTML = msg;
    };
    on(root, 'click', '[data-a]', (b) => {
      const w = b.dataset.w, c = cl[w], nm = T.name(w);
      if (b.dataset.a === 'read') { const r = srv.read(); c.ver = r.ver || null; c.vals = r.vals; msg = r.vals.length > 1 ? nm + ' received ' + r.vals.length + ' posters and will merge them with the next stroke.' : r.vals.length ? nm + ' is up to date with version ' + r.ver + '.' : 'There is nothing to read yet.'; tone = 'meh'; }
      else {
        const i = k++, based = c.ver, before = srv.vals.length, r = srv.write(merge(c.vals.map((x) => x.v).concat([[i]])), based, w), h = srv.hist[srv.hist.length - 1], kept = r.vals.length - 1; c.ver = r.ver; c.vals = r.vals;
        if (r.vals.length > 1) hit[0] = true; if (r.vals.length > 2) hit[1] = true; if (h.over.length > 1 && !kept) hit[2] = true; if (based !== null && before && !h.over.length) hit[3] = true;
        msg = '<b>' + nm + ' added a ' + PAINT[i].n + '</b>, ' + (based === null ? 'without having seen any version' : 'based on version ' + based) + '. ' + (h.over.length ? 'The server replaced ' + (h.over.length > 1 ? 'versions ' : 'version ') + h.over.join(' and ') + '. ' : '') + (kept ? 'It kept ' + (kept > 1 ? kept + ' other posters' : 'one other poster') + ', which ' + nm + ' had not seen when painting.' : before ? 'Everything there had been seen, so one poster remains.' : 'It is the first one.') + (hit.every((x) => x) ? ' <b>You have done all four.</b>' : k >= PAINT.length ? ' The poster is full now. Press Reset to start again.' : ''); tone = kept ? 'meh' : 'good';
      }
      draw(); const f = q('[data-w="' + w + '"][data-a="' + b.dataset.a + '"]:not(:disabled)', root); if (f) f.focus();
    });
    draw();
  };

  Object.assign(C.bank, {
    'know.a': { c: 'know', at: 'lab-before', q: 'Mina edits a record at 10:00 on a laptop with no network. Teo edits the same record at 10:30 on the server. Mina reconnects at 11:00. How are the two edits related?', o: [
      ['Mina’s happened before Teo’s', false, 'It was earlier on the clock. But at 10:30 there was no way for Teo to know about it.'],
      ['Teo’s happened before Mina’s', false, 'Mina had finished half an hour earlier and could not have known about a later edit.'],
      ['They are concurrent', true, 'No information went either way before both edits were made.']] },
    'know.b': { c: 'know', at: 'lab-posters', q: 'A client sends a write but forgets to include the version it had read. What should the server do?', o: [
      ['Overwrite everything, since it is the newest write', false, 'That could destroy values the client never saw.'],
      ['Keep it next to the existing values', true, 'With no proof of what the client had seen, the server must treat it as concurrent with everything.'],
      ['Reject it because clocks may be wrong', false, 'Clocks play no part in this. Storing it as one more sibling is safe.']] }
  });
})();
