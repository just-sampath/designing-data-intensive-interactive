(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'pocket', title: 'Your phone is a boss too', about: 'Sync engines, offline-first and local-first apps', ground: 'mint', art: 'pink', min: 7, quick: 0,
    ask: 'How do some apps react instantly, and keep working in a tunnel?', sfx: 'TAP!', tilt: 8,
    cast: [{ who: 'teo' }, { who: 'bram', leader: true, mood: 'smug' }],
    test: ['sync.a', 'sync.b', 'letter.sync'],
    moral: 'An app that writes to its own device and syncs later is multi-leader replication with a leader in every pocket. It feels instant and works offline. It needs the data to fit on the device and a plan for conflicts.',
    html: () =>
      panel({ w: 6, bg: 'ice', cap: 'Teo ticks off “buy ice” on the potluck checklist. The train enters a tunnel.', cast: [{ who: 'teo', mood: 'cross', say: 'It’s spinning. It’s still spinning.' }] }) +
      panel({ w: 6, bg: 'leaf', cap: 'Ana does the same in another app, in the same tunnel.', cast: [{ who: 'ana', say: 'Ticked. Next.' }] }) +
      lab({ play: 'apps', h: 'Two apps, one tunnel', t: 'Tick things off in both. Then make the network slower. Then switch it off, tick a few more, and switch it back on.', see: 'The app with a sync engine does not have an “offline mode”. To it, being offline is simply a network that takes a very long time.' }) +
      panel({ w: 7, h: 'Every device is a leader', html: '<p>The app with the sync engine keeps a copy of the data on the phone and writes there first. That copy accepts writes, so by our definition it is a leader. The changes travel later, in the background. So this is asynchronous multi-leader replication, with a phone in place of a region and the least reliable link you can imagine. Lag may be hours or days.</p><p>Apps for editing together work this way too, even if they need a connection. In Google Docs, Figma or Linear, your edit shows up on your own screen at once and reaches the others a moment later. Nobody waits for the server’s permission to see their own letter appear. That makes every open tab a replica that takes writes.</p>' }) +
      panel({ w: 5, bg: 'lemon', h: 'The part that does the work', html: '<p>A <dfn>sync engine</dfn> is a library that does all this for you. Picture two trays next to the local copy.</p><p><b>The out tray.</b> Whenever the user changes something, a note about it lands here. With a network it leaves at once. Without one it waits, for an hour or for a week.</p><p><b>The in tray.</b> Notes about other people’s changes arrive here. The engine works them into the local copy, settles any conflicts, and tells the screen what to redraw.</p><p>Your own code only ever reads and writes the local copy. It does not know that there is a network.</p>' }) +
      panel({ w: 6, bg: 'blush', h: 'Two labels people mix up', html: '<p><dfn>Offline-first</dfn>: you can keep working without a connection.</p><p><dfn>Local-first</dfn>: all of that, and the app goes on working even if the company behind it closes its servers for good. For that, sync has to use an open protocol that several providers can run, so you can move to another one.</p><p>Git is a good example. You commit on your own machine and can sync through GitHub, GitLab or any other host. If one of them vanished tomorrow, you would push somewhere else. It just does not do real-time editing.</p>' }) +
      panel({ w: 6, bg: 'leaf', cap: 'Compare the two trains of thought when somebody ticks “buy ice”.', cast: [{ who: 'bram', leader: true, mood: 'smug', say: 'Noted. I’ll tell the others when I can.' }] }) +
      panel({ w: 12, h: 'What you no longer have to write', html: '<p>Here is the same tick, in an app that asks the server and in one with a sync engine (invented function names, real shape):</p><div style="display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))"><div class="log">// asks the server\nasync function tick(item) {\n  showSpinner(item)\n  try {\n    await api.patch("/items/" + item.id, { done: true })\n    draw(item, true)\n  } catch (e) {\n    draw(item, false)\n    askToRetry(item)   // was it saved or not?\n  }\n}\n// and somewhere: listen for other people’s ticks</div><div class="log">// writes to the local copy\nfunction tick(item) {\n  local.update(item.id, { done: true })\n}\n\n// my changes and everybody else’s\nlocal.watch("items", draw)</div></div><div class="cols"><p><b>No failure branch.</b> A service call can fail halfway, so each one needs a plan for that. A write to the device almost never fails.</p><p><b>No spinner.</b> The change can be on the screen in the next frame. At 60 frames a second, that is within 16 milliseconds, and no round trip can match it.</p><p><b>No listener for other people.</b> Their changes land in the same local copy, and a reactive UI library redraws whatever depends on it.</p><p><b>No offline version.</b> Without a network, the very same line runs. The engine just sends later.</p></div>' }) +
      panel({ w: 12, bg: 'ice', h: 'What it asks of you', html: '<div class="cols"><p>The whole approach rests on one condition: <b>everything the user may need is already on the device</b>. That is fine for one person’s notes, files or projects, because people do not produce that much. It does not work for a library’s ten million scanned books, or for ten years of analytics.</p><p>You also inherit the problems of having many leaders. Two people can change the same thing while neither knows about the other, and somebody’s phone may come back after a week with a week of changes. The next two stories are about that.</p></div>' }) +
      check('sync.a') +
      lab({ play: 'fits', h: 'Does a sync engine fit?', t: 'It needs the user’s data on the device beforehand. Decide for each app.', see: 'Ask how much one user might need. Their own notes fit on a phone. Everybody’s recipes do not.' }) +
      panel({ w: 7, bg: 'leaf', h: 'Old idea, new name', html: '<p>Office workers were doing this in the 1980s with Lotus Notes, over telephone lines. What has changed is that you no longer have to write it yourself. Before you choose an engine, ask one thing: if the vendor closes, does my app still sync? With Firestore, no, because the server side is Google’s. With PouchDB and CouchDB, or with Automerge or Yjs, you can run every part yourself.</p><p>If you have ever seen a player in an online game jump back a step, you have watched the same problem. Games call their answer <b>netcode</b>, and it is too tied to games to borrow.</p>' }) +
      panel({ w: 5, bg: 'ice', cap: 'Meanwhile, two phones come out of the tunnel at the same time.', cast: [{ who: 'teo', say: 'I moved dinner to seven.' }, { who: 'ana', mood: 'shock', say: 'I moved it to five!' }] }) +
      bonus({ h: 'Check who runs the other end', html: '<p>MongoDB ended its Device Sync service, the hosted sync behind Realm, on 30 September 2025. Apps that relied on it had to move. When you choose a sync engine, ask what your users can still do on the day its server goes away.</p>' }) +
      check('sync.b')
  });

  C.play.apps = function (root) {
    const items = ['Buy ice', 'Borrow tables', 'Print name tags']; const st = { rtt: 600, off: false, a: [0, 0, 0], busy: [0, 0, 0], b: [0, 0, 0], sent: [0, 0, 0], queue: 0 };
    root.innerHTML = '<div class="ctls">' + slider('rtt', 'Network round trip', 50, 2500, 50, 600, '600 ms') + '<button class="btn" data-off>Enter the tunnel (offline)</button></div><div class="two"><div class="phone" data-app="a"><h3>Asks the server first</h3><div class="items"></div><p role="status"></p></div><div class="phone" data-app="b"><h3>Has a sync engine</h3><div class="items"></div><p role="status"></p></div></div><p class="verdict meh"></p>';
    const note = (k, t) => { q('[data-app=' + k + '] p', root).textContent = t; };
    const draw = () => {
      ['a', 'b'].forEach((k) => { q('[data-app=' + k + '] .items', root).innerHTML = items.map((t, i) => '<button class="task' + (st[k][i] ? ' on' : '') + (k === 'a' && st.busy[i] ? ' busy' : '') + '" data-k="' + k + '" data-i="' + i + '" aria-pressed="' + !!st[k][i] + '"><i></i>' + t + '</button>').join(''); });
      st.queue = st.b.reduce((m, v, i) => m + (v !== st.sent[i] ? 1 : 0), 0);
      q('.verdict', root).textContent = 'On the server now: ' + (items.filter((t, i) => st.sent[i]).join(', ') || 'nothing') + ' from the sync app. ' + (st.queue ? st.queue + (st.queue > 1 ? ' changes are' : ' change is') + ' waiting on the phone.' : 'Nothing is waiting on the phone.');
    };
    const flush = () => { if (st.off) return; const snap = st.b.slice(); setTimeout(() => { if (!root.isConnected || st.off) return; st.sent = st.sent.map((v, i) => snap[i]); draw(); if (st.b.every((v, i) => v === st.sent[i])) note('b', 'Everything is synced.'); }, st.rtt); };
    on(root, 'click', '.task', (b) => {
      const i = +b.dataset.i, k = b.dataset.k;
      if (k === 'b') { st.b[i] = st.b[i] ? 0 : 1; draw(); note('b', st.off ? 'Saved on the phone. It will be sent later.' : 'Saved on the phone, sending in the background.'); flush(); }
      else { if (st.busy[i]) return; if (st.off) note('a', 'Could not save. Check your connection and try again.'); else { st.busy[i] = 1; const t0 = st.rtt; note('a', 'Saving...'); draw(); setTimeout(() => { if (!root.isConnected) return; st.busy[i] = 0; if (st.off) note('a', 'The connection dropped. Was it saved? The app does not know.'); else { st.a[i] = st.a[i] ? 0 : 1; note('a', 'Saved after ' + t0 + ' ms.'); } draw(); }, st.rtt); } }
      const f = q('.task[data-k="' + k + '"][data-i="' + i + '"]', root); if (f) f.focus();
    });
    on(root, 'input', '[data-s]', (i) => { st.rtt = +i.value; q('output', root).textContent = st.rtt + ' ms'; });
    on(root, 'click', '[data-off]', (b) => { st.off = !st.off; b.textContent = st.off ? 'Leave the tunnel (online)' : 'Enter the tunnel (offline)'; note('b', st.off ? 'Offline. Carry on.' : 'Back online, sending what was waiting.'); note('a', st.off ? 'No connection.' : 'Connected.'); flush(); draw(); });
    draw(); note('a', 'Tap an item.'); note('b', 'Tap an item.');
  };

  C.play.fits = function (root) {
    const Q = [['A personal notes app', 1, 'One person’s notes are small, and people want them on the train.'], ['Searching 40 million recipes from the whole world', 0, 'You cannot send all of them to every phone. Ask the server.'], ['A site inspector’s checklists, filled in where there is no signal', 1, 'Little data, poor network. This is where sync shines.'], ['A dashboard over ten years of company sales', 0, 'Too much data for the device, and nobody edits it. Query it on the server.'], ['A team’s shared planning board', 1, 'A team’s board is modest in size, and everybody wants to see edits at once.']];
    root.innerHTML = '<div class="sortit">' + Q.map((x, i) => '<div data-i="' + i + '"><p><b>' + x[0] + '</b></p><span class="row"><button class="btn quiet" data-v="1">Fits</button><button class="btn quiet" data-v="0">Doesn’t fit</button></span><p class="r" role="status" hidden></p></div>').join('') + '</div>';
    on(root, 'click', '[data-v]', (b) => { const d = b.closest('[data-i]'), x = Q[+d.dataset.i], ok = +b.dataset.v === x[1], r = q('.r', d); r.hidden = false; r.textContent = (ok ? '✓ ' : '✕ ') + x[2]; d.className = ok ? 'okk' : 'noo'; });
  };

  Object.assign(C.bank, {
    'sync.a': { c: 'sync', at: 'lab-apps', q: 'Why does a sync engine count as multi-leader replication?', o: [
      ['Because the servers behind such an app usually have several leaders', false, 'The server might have just one. The other places that accept writes are the devices themselves.'],
      ['Because each device takes writes on its own copy', true, 'A replica that takes writes is a leader, even if it lives in your pocket.'],
      ['Because every write waits for all devices', false, 'It is the opposite. The write finishes on the device, and other devices hear later.']] },
    'sync.b': { c: 'sync', at: 'lab-fits', q: 'What makes an app local-first and not only offline-first?', o: [
      ['It stores all of its data on the phone and not only on a server', false, 'Offline-first apps do that as well. The difference shows when the vendor disappears.'],
      ['Sync goes on even if its maker shuts down', true, 'That usually needs an open sync protocol and more than one provider, as with Git.'],
      ['It never needs a network', false, 'It still uses one to collaborate. It just does not depend on one particular company’s servers.']] }
  });
})();
