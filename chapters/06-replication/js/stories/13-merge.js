(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'merge', title: 'The merge machine', about: 'Automatic merging with CRDTs and OT', ground: 'violet', art: 'lemon', min: 7, quick: 0,
    ask: 'Can software merge two people’s edits without losing either, and without asking anybody?', sfx: 'CLUNK', tilt: -7,
    cast: [{ who: 'mina' }, { who: 'ziv', mood: 'talk', big: true }, { who: 'teo' }],
    test: ['crdt.a', 'crdt.b', 'letter.crdt'],
    moral: 'A good merge gives every replica the same result whatever order the changes arrive in, and keeps what each person meant. OT shifts positions to fit the other edits. CRDTs give each element a permanent id. Neither can enforce a rule like “only eight seats”.',
    html: () =>
      panel({ w: 5, bg: 'blush', cap: 'Mina and Teo edit the same sign, each on their own phone. No signal.', cast: [{ who: 'mina', say: 'More than one soup.' }, { who: 'teo', say: 'Half past six.' }] }) +
      panel({ w: 7, h: 'What a merge has to promise', html: '<p>The first promise is agreement. All replicas that have seen the same set of changes must show the same result, even if the changes came in a different order. That is <dfn>convergence</dfn>. Eventual consistency plus convergence is called <dfn>strong eventual consistency</dfn>.</p><p>Agreement alone is cheap. Last write wins also converges, by throwing work away. The merges in this story make a second promise: they try to <b>keep what everybody meant to do</b>. How to do that depends on the data, so text, lists and counters each get their own rule.</p>' }) +
      lab({ play: 'text', h: 'Merge a sign', t: 'Edit either phone. Then compare what happens if the edits are swapped as they are, with operational transformation, and with a CRDT.', see: 'A position such as “insert at 9” is only right for the text it was written against. One approach corrects the position. The other never uses positions.' }) +
      panel({ w: 6, bg: 'ice', h: 'Fix the positions: OT', html: '<p><dfn>Operational transformation</dfn> (OT) records edits as positions: “insert this at 9”. A position is only right for the text it was written against. So before a replica applies somebody else’s edit, it adjusts the position for the changes it has already made. If a letter went in earlier in the text, 9 becomes 10.</p><p>Google Docs works this way. It suits a service where one server sees every edit and can put them in order, because the adjusting gets hard to do right without one.</p>' }) +
      panel({ w: 6, bg: 'leaf', h: 'Name every letter: CRDTs', html: '<p>A <dfn>conflict-free replicated data type</dfn> (CRDT) never uses positions. It gives each character a permanent, unique id. An insert says “put this after the character with that id”, and that stays true whatever happens to the rest of the text. So there is nothing to adjust.</p><p>If two people insert in the same spot, the ids decide the order, and everyone gets the same one. Deleted characters are only marked as deleted, so that later inserts can still refer to them.</p><p>Most people meet CRDTs through a library. Automerge and Yjs let you put one into a note-taking app this week. Some databases use them inside as well, so that regions can merge without asking you: Riak and Redis Enterprise do.</p>' }) +
      check('crdt.a') +
      lab({ play: 'lists', h: 'Merge the washing-up rota', t: 'Both phones start with the same three helpers. Let somebody drop out on one phone, and add a helper on the other. Then compare the two merges.', see: 'With a plain union, a helper who dropped out is back on duty if the other phone still had the name. The better merge remembers who left.' }) +
      panel({ w: 5, bg: 'lemon', h: 'The items that came back', cast: [{ who: 'fenn', mood: 'shock', say: 'I took that out!' }], html: '<p>Amazon’s shopping cart once merged siblings by keeping everything that appeared in any of them. No added item was ever lost, which sounds ideal for a shop. But customers who had removed something could find it in the cart again, because another sibling still listed it.</p><p>So a deletion has to leave a trace, often called a <dfn>tombstone</dfn>. Without one, no merge can tell “removed” from “never heard of it”.</p>' }) +
      lab({ play: 'count', w: 7, h: 'Merge a head count', t: 'Guests confirm or cancel on two offline phones. Tap plus and minus on both.', see: 'If each phone sends “the total is now 23”, one overwrites the other. If each sends what it added and removed, both survive and nothing counts twice.' }) +
      panel({ w: 6, h: 'And everything else', html: '<ul><li><b>Lists and arrays</b> merge like text, with items in place of letters. A to-do list keeps its order that way.</li><li><b>Counters</b> merge by adding up what each side added and removed.</li><li><b>Key-value maps</b> merge key by key. Changes to different keys never collide. If both sides changed the same key, use whichever merge suits its value.</li></ul><p>Put these together and you can merge a whole JSON document. Both families can do it. They differ in speed, memory and features, and newer algorithms combine ideas from the two.</p>' }) +
      panel({ w: 6, bg: 'blush', h: 'What no merge can do', cast: [{ who: 'ziv', mood: 'sad', say: 'Eight seats. Eleven yeses. I can only disappoint someone.' }], html: '<p>Say a table seats eight. While offline, two phones each accept guests and stay within the limit. Together they go over it. No clever merge can honour every yes and also the limit, so somebody has to be dropped.</p><p>That still leaves plenty of apps where automatic merging works well. And if people will edit offline, conflicts are certain to happen. So let the software handle all those it can, and keep the questions for the few it cannot.</p>' }) +
      bonus({ h: 'The two families are growing together', html: '<p>For years you had to pick a side. OT keeps little extra data, but merging long branches that grew apart is slow. Text CRDTs merge such branches well, and carry an id for every character ever typed. Newer algorithms, such as Eg-walker (published in 2025), store plain edits the way OT does and build the CRDT bookkeeping only for the moments when two people really did type at once.</p>' }) +
      check('crdt.b')
  });

  C.play.text = function (root) {
    const PRE = { a: ['SOUP AT 6', 'SOUPS AT 6', 'SOUP AT 6:30'], b: ['BRING PIE', 'BRING PEACH PIE', 'BRING PLUM PIE'], c: ['NO DOGS IN THE BARN', 'DOGS IN THE BARN', 'NO DOGS IN THE TENT'] };
    let base = PRE.a[0], how = 'raw';
    root.innerHTML = '<div class="row"><b>Try:</b><button class="btn quiet" data-p="a">Different places</button><button class="btn quiet" data-p="b">Same place</button><button class="btn quiet" data-p="c">A deletion</button></div><p>The sign said: <b data-base></b></p><div class="two"><label class="ctl"><b>Mina’s phone</b><input type="text" data-f="a" maxlength="26" autocomplete="off" spellcheck="false"></label><label class="ctl"><b>Teo’s phone</b><input type="text" data-f="b" maxlength="26" autocomplete="off" spellcheck="false"></label></div><div class="ctl"><b>Then they swap edits</b>' + seg('how', [['raw', 'As they are'], ['ot', 'OT'], ['crdt', 'CRDT']], how, 'Merge method') + '</div><div class="res" style="display:grid;gap:12px" aria-live="polite"></div>';
    const fa = q('[data-f=a]', root), fb = q('[data-f=b]', root);
    const ops = (o) => { if (!o.length) return 'no change'; const d = o.filter((x) => x && x.t === 'del').length, i = o.filter((x) => x && x.t === 'ins'); return [d ? 'delete ' + d + (d > 1 ? ' characters' : ' character') + ' at ' + o.find((x) => x && x.t === 'del').i : '', i.length ? 'insert “' + i.map((x) => x.c).join('') + '” at ' + i[0].i : ''].filter(Boolean).join(', then ') || 'nothing left to do'; };
    const draw = () => {
      q('[data-base]', root).textContent = base; const o = L.otMerge(base, fa.value, fb.value), c = L.crdtMerge(base, fa.value, fb.value); let h = '';
      const pair = (x, y) => '<div class="two"><div class="ctl"><b>Mina ends with</b><div class="bigt ' + (x === y ? 'good' : 'bad') + '">' + esc(x || ' ') + '</div></div><div class="ctl"><b>Teo ends with</b><div class="bigt ' + (x === y ? 'good' : 'bad') + '">' + esc(y || ' ') + '</div></div></div>';
      if (how === 'raw') { const same = o.naiveA === o.naiveB, right = same && o.naiveA === o.atA; h = pair(o.naiveA, o.naiveB) + '<p class="verdict ' + (right ? 'good' : 'bad') + '">' + (right ? '<b>It worked this time.</b> Neither edit moved the other one’s position.' : '<b>' + (same ? 'Both match, but the text is damaged.' : 'Two phones, two signs.') + '</b> Teo’s edit was <b>' + esc(ops(o.B)) + '</b>. Mina’s was <b>' + esc(ops(o.A)) + '</b>. Those positions refer to the original sign, which neither phone shows any more.') + '</p>'; }
      if (how === 'ot') h = pair(o.atA, o.atB) + '<p class="verdict good"><b>Same on both.</b> On Mina’s phone, Teo’s edit went from <b>' + esc(ops(o.B)) + '</b> to <b>' + esc(ops(o.B2)) + '</b>. On Teo’s phone, Mina’s went from <b>' + esc(ops(o.A)) + '</b> to <b>' + esc(ops(o.A2)) + '</b>.</p>';
      if (how === 'crdt') h = pair(c.atA, c.atB) + '<div class="ctl"><b>Every character and its id (a: Mina’s, b: Teo’s, crossed out: deleted)</b><div class="chars">' + c.seq.map((e) => '<span class="' + (e.gone ? 'g' : e.id[1]) + '">' + (e.c === ' ' ? '␣' : esc(e.c)) + '<small>' + L.idStr(e.id) + '</small></span>').join('') + '</div></div><p class="verdict good"><b>Same on both, with nothing to adjust.</b> ' + (c.mB[0] ? 'Teo’s first message was “' + (c.mB[0].t === 'ins' ? 'put ' + esc(c.mB[0].c === ' ' ? 'a space' : c.mB[0].c) + ' after ' + L.idStr(c.mB[0].after) : 'delete ' + L.idStr(c.mB[0].id)) + '”.' : 'Teo changed nothing.') + '</p>';
      q('.res', root).innerHTML = h;
    };
    const load = (k) => { base = PRE[k][0]; fa.value = PRE[k][1]; fb.value = PRE[k][2]; draw(); };
    on(root, 'click', '[data-p]', (b) => load(b.dataset.p)); on(root, 'input', '[data-f]', draw);
    on(root, 'click', '[data-seg]', (b) => { how = b.dataset.v; qa('[data-seg]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); }); load('a');
  };

  C.play.lists = function (root) {
    const base = ['Ana', 'Jonas', 'Priya'], extra = ['Lin', 'Omar']; let a = base.slice(), b = base.slice();
    root.innerHTML = '<div class="two"><div class="phone" data-w="a"><h3>Mina’s phone</h3><div class="items"></div></div><div class="phone" data-w="b"><h3>Teo’s phone</h3><div class="items"></div></div></div><div class="two res" aria-live="polite"></div>';
    const draw = () => {
      [['a', a], ['b', b]].forEach(([k, l]) => { q('[data-w=' + k + '] .items', root).innerHTML = base.concat(extra).map((x) => { const has = l.includes(x); return '<button class="task" data-k="' + k + '" data-x="' + x + '" aria-pressed="' + has + '" style="justify-content:space-between;' + (has ? 'background:var(--leaf)' : 'opacity:1') + '"><span>' + x + '</span><b>' + (has ? 'Remove' : 'Add') + '</b></button>'; }).join(''); });
      const u = L.unionMerge(a, b), t = L.trackedMerge(base, a, b), z = u.filter((x) => t.gone.includes(x)); const li = (l, zz) => (l.length ? l.map((x) => '<span class="note ' + (zz && zz.includes(x) ? 'gone' : 'new') + '" style="text-decoration:none">' + x + (zz && zz.includes(x) ? ', back again' : '') + '</span>').join(' ') : '<span class="note">empty</span>');
      q('.res', root).innerHTML = '<div class="verdict ' + (z.length ? 'bad' : 'good') + '"><b>Keep everything on either list.</b><div class="ids" style="margin:8px 0">' + li(u, z) + '</div>' + (z.length ? z.join(' and ') + ' dropped out, and the merge put the name back on the rota.' : 'Fine so far. Take a helper off just one phone.') + '</div><div class="verdict good"><b>Also remember removals.</b><div class="ids" style="margin:8px 0">' + li(t.list) + '</div>' + (t.gone.length ? 'Marked as removed: ' + t.gone.join(', ') + '.' : 'No removals yet.') + '</div>';
    };
    on(root, 'click', '[data-x]', (e) => { const k = e.dataset.k, x = e.dataset.x, l = k === 'a' ? a : b, n = l.includes(x) ? l.filter((y) => y !== x) : l.concat(x); if (k === 'a') a = n; else b = n; draw(); q('[data-k="' + k + '"][data-x="' + x + '"]', root).focus(); });
    draw();
  };

  C.play.count = function (root) {
    const base = 20, d = { a: [2, 0], b: [3, 1] };
    root.innerHTML = '<div class="two"><div class="node" data-w="a"></div><div class="node" data-w="b"></div></div><div class="two res" aria-live="polite"></div>';
    const draw = () => {
      ['a', 'b'].forEach((k) => { q('[data-w=' + k + ']', root).innerHTML = '<b>' + (k === 'a' ? 'Mina’s phone' : 'Teo’s phone') + '</b><b style="font:400 2rem/1 var(--show)">' + (base + d[k][0] - d[k][1]) + '</b><span>started at 20, plus ' + d[k][0] + ', minus ' + d[k][1] + '</span><span class="row" style="justify-content:center"><button class="btn" style="width:auto" data-k="' + k + '" data-d="0" aria-label="One more guest">+1</button><button class="btn quiet" style="width:auto" data-k="' + k + '" data-d="1" aria-label="One guest fewer">-1</button></span>'; });
      const m = L.counterMerge(base, base + d.a[0] - d.a[1], base + d.b[0] - d.b[1]);
      q('.res', root).innerHTML = '<p class="verdict ' + (m.lww === m.right ? 'good' : 'bad') + '"><b>Send the total: ' + m.lww + '.</b> ' + (m.lww === m.right ? 'Right, by coincidence.' : 'One phone’s total replaced the other’s.') + '</p><p class="verdict good"><b>Send the changes: ' + m.right + '.</b> 20, plus ' + (d.a[0] + d.b[0]) + ', minus ' + (d.a[1] + d.b[1]) + '.</p>';
    };
    on(root, 'click', '[data-d]', (b) => { const k = b.dataset.k, i = b.dataset.d; if (d[k][i] < 15) d[k][i]++; draw(); q('[data-k="' + k + '"][data-d="' + i + '"]', root).focus(); });
    draw();
  };

  Object.assign(C.bank, {
    'crdt.a': { c: 'crdt', at: 'lab-text', q: 'Why can a text CRDT apply a remote insert without adjusting it?', o: [
      ['Because it applies all the edits in the order of their timestamps', false, 'It works in any order. That is one of the reasons to use it.'],
      ['Because the insert names a neighbour’s permanent id', true, 'Positions shift when the text changes. Ids do not.'],
      ['Because only one user may type at a time', false, 'Nothing is locked. Everybody types at once and the results still match.']] },
    'crdt.b': { c: 'crdt', at: 'lab-lists', q: 'You sync a to-do list by keeping any item found on either device. Deleted items keep coming back. What is missing?', o: [
      ['A faster network', false, 'Speed would make it rarer. The merge still cannot tell a deletion from an item it never saw.'],
      ['A record of deletions that is synced as well', true, 'With tombstones, the merge knows that the item was removed on purpose.'],
      ['Last write wins on the whole list', false, 'Then one device’s list replaces the other’s, and its new items disappear.']] }
  });
})();
