/* Walking about: rooms, doors, the plan, the notebook panel, pace, and the closing portrait. */
(function () {
  'use strict';
  const A = window.App, N = window.Notebook, Q = window.Questions, el = A.el, visit = A.visit, Notes = A.Notes, ROOMS = A.ROOMS, byId = A.byId;
  const $ = id => document.getElementById(id), main = $('main');
  const TITLE = document.title;
  document.documentElement.classList.add('js');
  main.tabIndex = -1;

  const sections = {};
  ROOMS.forEach(r => { sections[r.id] = $(r.id); });
  const mins = p => ROOMS.reduce((a, r) => a + r[p], 0);
  const jump = node => { node.scrollIntoView({ block: 'start', behavior: A.still() ? 'auto' : 'smooth' }); };
  const nextOf = r => ROOMS[r.i + 1];
  const colours = (node, r) => { node.style.setProperty('--wall', r.wall); node.style.setProperty('--ink', r.ink); node.style.setProperty('--mark', r.mark); return node; };

  /* ================= building a room the first time it opens ================= */
  const built = {}, redrawNoted = {};
  function build(id) {
    if (built[id]) return;
    built[id] = true;
    const sec = sections[id], room = byId[id];
    const ask = sec.querySelector('.room-head .ask');
    if (ask) {
      const line = el('div', { cls: 'room-tools' }, el('span', { cls: 'mins', 'data-room-mins': id }));
      if (Q.byRoom[id]) { const panel = el('div', { cls: 'doorq early', hidden: true }); const b = A.button('I know this already. Test me', () => { panel.hidden = !panel.hidden; b.setAttribute('aria-expanded', String(!panel.hidden)); if (!panel.hidden) ask_(panel, id, true); }, 'btn wall-quiet'); b.setAttribute('aria-expanded', 'false'); line.append(b); ask.after(line, panel); } else ask.after(line);
    }
    sec.querySelectorAll('[data-ex]').forEach(sheet => {
      const inner = el('div', { cls: 'in' });
      sheet.replaceChildren(inner);
      const fn = A.exhibits[sheet.dataset.ex];
      if (fn) fn(inner);
      const fig = sheet.closest('figure');
      if (fig) watch.observe(fig);
    });
    sec.querySelectorAll('.beyond').forEach(b => { if (!b.closest('[data-full]') && !b.querySelector('[data-ex]')) b.dataset.full = b.dataset.full || 'A note that goes beyond the chapter'; });
    sec.querySelectorAll('[data-full]').forEach(part => {
      const stub = el('p', { cls: 'left-out' }, 'Left out of the short visit: ' + part.dataset.full + '. ', A.button('Show it', () => { part.classList.add('shown'); stub.hidden = true; }, 'link'));
      part.before(stub);
    });
    const dq = sec.querySelector('[data-doorq]');
    if (dq) ask_(dq, id, false);
    const nt = sec.querySelector('[data-noted]');
    if (nt) { redrawNoted[id] = N.noted(nt); watchNoted.observe(nt); }
    const nx = nextOf(room);
    if (nx) sec.append(doorway(room, nx));
    showMins();
  }

  function doorway(room, nx) {
    const view = el('span', { cls: 'enfilade', 'aria-hidden': 'true' });
    let into = view;
    ROOMS.slice(nx.i, nx.i + 4).forEach(r => { const o = el('span', { cls: 'opening', style: { background: r.wall } }); into.append(o); into = o; });
    const say = sections[nx.id].querySelector('.ask');
    const a = el('a', { cls: 'doorway', href: '#' + nx.id }, el('span', { cls: 'door-words' }, el('small', { text: 'Walk on' }), el('b', { text: nx.name }), el('span', { text: say ? say.textContent : '' })), view);
    a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (room.id !== 'desk' && !visit.done[room.id]) finish(room.id);
      wash(view.getBoundingClientRect(), nx, () => { location.hash = nx.id; });
    });
    return a;
  }
  function wash(from, room, then) {
    const w = $('wash');
    if (A.still() || !w.animate) return then();
    w.style.background = room.wall; w.style.display = 'block';
    const inset = 'inset(' + Math.max(0, from.top) + 'px ' + Math.max(0, innerWidth - from.right) + 'px ' + Math.max(0, innerHeight - from.bottom) + 'px ' + Math.max(0, from.left) + 'px)';
    const open = w.animate([{ clipPath: inset }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: 460, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
    let gone = false;
    const go = () => { if (gone) return; gone = true; then(); const fade = w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 60, fill: 'both' }); const clear = () => { w.style.display = 'none'; open.cancel(); fade.cancel(); }; fade.onfinish = clear; setTimeout(clear, 600); };
    open.onfinish = go; setTimeout(go, 700);
  }
  function finish(id) { visit.done[id] = true; A.save(); chrome(); }

  /* ================= door questions ================= */
  const SHOWN_BY = { use: 'letters', practice: null, asym: 'line', pile: 'doors', proxy: 'bias', key: 'bias', recourse: 'appeal', bucket: 'sort', spiral: 'riders', whole: 'causal', combine: 'dots', customer: 'words', hide: null, hollow: 'consent', others: 'town', leave: 'town', decide: 'dials', painful: 'memory', holding: 'store', decay: 'store', purpose: 'marker', teeth: 'commons', balance: null };
  const seenAt = new WeakMap();
  const watchQ = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !seenAt.has(e.target)) seenAt.set(e.target, Date.now()); }), { threshold: 0.4 });

  const shuffled = list => list.map(o => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
  const WORDS = ['No', 'One', 'Two', 'Three', 'Four'];

  /* one question; calls done(rightFirstTime) */
  function question(id, lead, count, done, last) {
    const item = Q.all[id], n = visit.asked[id] || 0, form = item.forms[n % 2];
    let first = null, over = false;
    const reply = el('div', { cls: 'reply', role: 'status' }), after = el('div', { cls: 'ex-foot' });
    const box = el('div', { cls: 'question' }, lead ? el('p', { cls: 'lead', text: lead }) : null, count ? el('p', { cls: 'count-q', text: count }) : null, el('p', { cls: 'q', text: form.ask }));
    const opts = el('div', { cls: 'answers' }, shuffled(form.opts).map(o => {
      const b = el('button', { type: 'button', onclick: () => {
        if (over || b.dataset.said) return;
        const t0 = seenAt.get(box);
        if (first === null) {
          first = o.ok; visit.asked[id] = n + 1;
          const at = visit.missed.indexOf(id);
          if (o.ok && at >= 0) visit.missed.splice(at, 1);
          if (!o.ok && at < 0) visit.missed.push(id);
          A.save();
          Notes.add('answer', 'Door question, ' + (o.ok ? 'right' : 'not right') + ' at the first go', { ok: o.ok, ms: t0 ? Date.now() - t0 : undefined });
        }
        b.dataset.said = o.ok ? 'yes' : 'no';
        b.append(el('span', { cls: 'tag', text: o.ok ? 'Right' : 'Not this one' }));
        const parts = [el('p', { text: o.why })];
        if (o.ok) {
          over = true; opts.classList.add('over');
          if (!first) parts.push(el('p', { cls: 'small', text: 'This idea will come back once, in a different form.' }));
          after.replaceChildren(A.button(last ? 'Done' : 'Next question', () => done(first)));
        } else {
          const ex = SHOWN_BY[id] && document.querySelector('[data-ex="' + SHOWN_BY[id] + '"]'), fig = ex && ex.closest('figure');
          const p = el('p', { cls: 'small' }, 'Have another go');
          if (fig && !fig.closest('[hidden]') && fig.getClientRects().length) p.append(', or ', A.button('look at "' + fig.querySelector('h3').textContent + '" again', () => jump(fig), 'link'));
          p.append('.'); parts.push(p);
        }
        reply.replaceChildren(...parts);
      } }, el('span', { text: o.t }));
      return b;
    }));
    box.append(opts, reply, after);
    watchQ.observe(box);
    return box;
  }

  function ask_(host, room, early) {
    const own = Q.byRoom[room].slice();
    const back = early ? [] : visit.missed.filter(id => Q.all[id].room !== room && byId[Q.all[id].room].i < byId[room].i).slice(0, 1);
    const queue = back.concat(visit.pace === 'quick' && !early ? own.slice(0, 1) : own);
    let i = 0, right = 0; const wrong = [];
    const nx = nextOf(byId[room]);
    const title = el('h3', { tabindex: -1, text: early ? WORDS[queue.length] + ' questions. Get them all and skip the room.' : 'At the door' });
    const slot = el('div');
    const show = focus => {
      if (i >= queue.length) return end();
      const id = queue[i], returning = back.includes(id);
      slot.replaceChildren(question(id, returning ? 'This one is from "' + byId[Q.all[id].room].name + '", where it gave you trouble.' : null, 'Question ' + (i + 1) + ' of ' + queue.length, ok => { if (ok) right++; else wrong.push(id); i++; show(true); }, i === queue.length - 1));
      if (focus) { const q = slot.querySelector('button'); if (q) q.focus({ preventScroll: true }); }
    };
    const end = () => {
      const all = right === queue.length;
      if (!early || all) finish(room);
      const again = A.button('Ask me again', () => ask_(host, room, early), 'btn wall-quiet');
      if (early) slot.replaceChildren(el('p', { cls: 'q', text: all ? 'All right at the first go. This room is marked as done.' : 'Not all of them. The room is short, and it covers ' + wrong.map(id => '"' + Q.all[id].idea.toLowerCase() + '"').join(' and ') + '.' }), el('div', { cls: 'ex-foot' }, all && nx ? A.button('Skip to ' + nx.name, () => { location.hash = nx.id; }, 'btn on-wall') : null, again));
      else slot.replaceChildren(el('p', { cls: 'q', text: (all ? 'Right at the first go' + (queue.length > 1 ? ', all ' + queue.length + '.' : '.') : right + ' of ' + queue.length + ' at the first go. The rest will come back in another form.') + ' The door was never locked.' }), el('div', { cls: 'ex-foot' }, again));
    };
    host.replaceChildren(title, slot);
    if (!early && visit.done[room]) {
      slot.replaceChildren(el('p', { cls: 'q', text: 'You have finished this room.' }), el('div', { cls: 'ex-foot' }, A.button('Ask me the questions', () => show(true), 'btn wall-quiet')));
    } else show(false);
  }

  /* the ideas that were missed, gathered at the end */
  function reviewAgain() {
    const host = $('review-again'), list = visit.missed.slice();
    host.replaceChildren();
    if (!list.length) return;
    host.append(el('h3', { text: list.length === 1 ? 'One idea wanted another look' : A.plural(list.length, 'idea') + ' wanted another look' }));
    const slot = el('div', { cls: 'doorq' }); let i = 0;
    const show = () => {
      if (i >= list.length) { slot.replaceChildren(el('p', { cls: 'q', text: visit.missed.length ? 'Still a little slippery: ' + visit.missed.map(id => '"' + Q.all[id].idea.toLowerCase() + '"').join(', ') + '. The catalogue has each of them in a line.' : 'That clears the list.' })); return; }
      const id = list[i];
      slot.replaceChildren(question(id, 'From "' + byId[Q.all[id].room].name + '": ' + Q.all[id].idea.toLowerCase() + '.', null, () => { i++; show(); }, i === list.length - 1));
    };
    show(); host.append(slot);
  }

  /* ================= what the notebook watches ================= */
  const timers = new Map();
  const nameOf = fig => { const h = fig.querySelector('h3'); return h ? h.textContent : 'an exhibit'; };
  function settle(fig) {
    const t = timers.get(fig); if (!t) return; timers.delete(fig);
    const ms = Date.now() - t;
    if (ms > 12000 && ms < 36e5) Notes.add('stay', 'Stayed ' + Math.round(ms / 1000) + ' seconds at "' + nameOf(fig) + '"', { ms: ms, what: nameOf(fig) });
  }
  const watch = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!timers.has(e.target)) timers.set(e.target, Date.now()); } else settle(e.target); }), { threshold: 0.45 });
  const watchNoted = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && redrawNoted[e.target.dataset.noted]) redrawNoted[e.target.dataset.noted](); }), { rootMargin: '200px' });
  let active = Date.now(), leftAt = 0;
  const stir = () => { const now = Date.now(), gap = now - active; active = now; if (gap > 20000 && gap < 36e5 && !document.hidden) Notes.add('pause', 'Paused for ' + Math.round(gap / 1000) + ' seconds', { ms: gap }); };
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(t => addEventListener(t, stir, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { leftAt = Date.now(); [...timers.keys()].forEach(settle); }
    else if (leftAt) { const ms = Date.now() - leftAt; leftAt = 0; active = Date.now(); Notes.add('away', 'Left the tab for ' + Math.round(ms / 1000) + ' seconds', { ms: ms }); }
  });

  /* ================= moving between rooms ================= */
  let here = null, cameIn = Date.now();
  function go(id, first) {
    if (id === here) return;
    const room = byId[id], spent = Math.round((Date.now() - cameIn) / 1000);
    [...timers.keys()].forEach(settle);
    build(id);
    ROOMS.forEach(r => { sections[r.id].hidden = r.id !== id; });
    here = id; cameIn = Date.now();
    visit.room = id;
    if (id !== 'lobby') visit.last = id;
    A.save();
    document.body.dataset.room = id;
    colours(document.documentElement, room);
    document.querySelector('meta[name=theme-color]').content = room.wall;
    document.title = id === 'lobby' ? TITLE : room.name + ', You, Approximately';
    if (!first) { Notes.add('enter', 'Walked into "' + room.name + '" after ' + A.plural(spent, 'second')); scrollTo({ top: 0, behavior: 'instant' }); const h = sections[id].querySelector('h2'); if (h) h.focus({ preventScroll: true }); }
    if (id === 'lobby') lobby();
    if (id === 'yes') ownDoor();
    if (id === 'desk') { reviewAgain(); finale(); }
    chrome();
  }
  const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); return byId[id] ? id : null; };
  addEventListener('hashchange', () => { const id = fromHash(); if (id) { closeAll(); go(id); } else if (!location.hash) go('lobby'); });
  document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); main.focus({ preventScroll: true }); main.scrollIntoView(); });

  /* ================= header, plan ================= */
  const doneCount = () => A.CHUNKS.filter(r => visit.done[r.id]).length;
  function chrome() {
    const room = byId[here] || ROOMS[0];
    $('strip').replaceChildren(...ROOMS.map(r => colours(el('a', { href: '#' + r.id, 'aria-current': r.id === room.id ? 'page' : null, cls: visit.done[r.id] ? 'done' : null, 'aria-label': r.name + (visit.done[r.id] ? ', finished' : '') }, el('span', { text: r.id === room.id ? r.name : '' })), r)));
    $('bar-here').replaceChildren(el('b', { text: room.name }), el('span', { text: doneCount() + ' of ' + A.CHUNKS.length + ' done' }));
    if ($('plan').open) drawPlan();
    counts();
  }
  function showMins() {
    document.querySelectorAll('[data-room-mins]').forEach(n => { const r = byId[n.dataset.roomMins]; n.textContent = 'About ' + r[visit.pace] + ' minutes'; });
    document.querySelectorAll('[data-mins]').forEach(n => { n.textContent = 'about ' + Math.round(mins(n.dataset.mins) / 5) * 5 + ' minutes'; });
  }
  const paceNote = () => (visit.pace === 'quick'
    ? 'The short visit keeps every main idea. It leaves out notes that go beyond the chapter, seven smaller exhibits, the interview practice and a look back at the other chapters, and asks fewer questions. Each gap is marked, with a button to show what was there.'
    : 'The full visit shows everything, in eleven stops of about 5 to 8 minutes. Stop whenever you like: your place is kept.');
  function setPace(p) {
    visit.pace = p; document.body.dataset.pace = p; A.save(); showMins();
    document.querySelectorAll('[data-pace]').forEach(b => { if (b.tagName === 'BUTTON') { b.setAttribute('aria-checked', String(b.dataset.pace === p)); b.tabIndex = b.dataset.pace === p ? 0 : -1; } });
    document.querySelectorAll('.pace-note').forEach(n => { n.textContent = paceNote(); });
  }
  const paceButtons = wrap => {
    const bs = [...wrap.querySelectorAll('button')];
    bs.forEach((b, i) => {
      b.addEventListener('click', () => { setPace(b.dataset.pace); Notes.add('set', 'Pace: ' + (b.dataset.pace === 'quick' ? 'short' : 'full')); });
      b.addEventListener('keydown', e => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); const o = bs[(i + 1) % bs.length]; setPace(o.dataset.pace); o.focus(); });
    });
  };
  const closer = d => el('button', { type: 'button', cls: 'close', onclick: () => d.close() }, 'Close');
  function drawPlan() {
    const d = $('plan');
    const pace = el('div', { cls: 'pace', role: 'radiogroup', 'aria-label': 'Pace of the visit' }, ['full', 'quick'].map(p => el('button', { type: 'button', role: 'radio', 'data-pace': p }, el('b', { text: p === 'full' ? 'Full visit' : 'Short visit' }), el('span', { 'data-mins': p }))));
    d.replaceChildren(el('div', { cls: 'dlg-head' }, el('h2', { id: 'plan-h', text: 'Floor plan' }), closer(d)),
      el('p', { cls: 'small', text: doneCount() + ' of ' + A.CHUNKS.length + ' rooms finished. Every door is open, so go in any order.' }),
      el('ol', { cls: 'floor' }, ROOMS.map(r => colours(el('li', { cls: 'f-p' + r.i + (r.id === here ? ' here' : '') }, el('a', { href: '#' + r.id, 'aria-current': r.id === here ? 'page' : null, onclick: () => { if (r.id === here) d.close(); } }, el('b', { text: r.name }), el('span', { text: r.id === here ? 'You are here' : visit.done[r.id] ? 'Finished' : r[visit.pace] + ' min' }))), r))),
      pace, el('p', { cls: 'small pace-note' }));
    paceButtons(pace); setPace(visit.pace);
  }

  /* ================= the notebook panel ================= */
  function counts() {
    const n = Notes.all().length;
    $('note-count').textContent = Notes.on() ? String(n) : 'off';
    $('open-notes').setAttribute('aria-label', Notes.on() ? 'Notebook, ' + A.plural(n, 'note') + ' about you' : 'Notebook, off');
  }
  function eraseNotes(host) {
    const pic = host && host.querySelector('.portrait');
    const wipe = () => { Notes.erase(); redrawAll(); };
    if (pic && !A.still()) { pic.classList.add('wiping'); setTimeout(wipe, 620); } else wipe();
  }
  const lines = (list, n) => el('ol', { cls: 'lines' }, list.slice(-n).reverse().map(x => el('li', { style: { '--mark': (byId[x.r] || ROOMS[0]).mark } }, el('time', { text: N.clock(x.t) }), el('span', { text: x.l }))));
  function drawNotes(focusTop) {
    const d = $('notes'), on = Notes.on(), list = Notes.all(), kb = (Notes.bytes() / 1024).toFixed(1);
    const said = el('p', { cls: 'status', role: 'status' });
    const parts = [el('div', { cls: 'dlg-head' }, el('h2', { id: 'notes-h', text: 'Notebook' }), closer(d))];
    if (on) {
      const gs = N.guesses(list);
      parts.push(el('div', { cls: 'nb-top' }, el('div', { cls: 'frame' }, N.portrait(list, 'Portrait of you made of ' + A.plural(list.length, 'stroke'))),
        el('div', {}, el('p', { cls: 'big', text: A.plural(list.length, 'line') + ' about you, ' + kb + ' KB' }), el('p', { text: 'Kept in this browser on this device, and nowhere else. Lines older than ' + Notes.KEEP_DAYS + ' days are deleted the next time you open the page.' }), el('p', { cls: 'tally', text: N.tallyText() }),
          el('div', { cls: 'ex-foot' }, A.button('Erase my notes', () => { eraseNotes(d); }, 'btn danger'), A.button('Stop taking notes', () => { A.setConsent('no'); redrawAll(); }, 'btn quiet')))),
        el('h3', { text: 'What it has guessed' }), gs.length ? el('div', { cls: 'guesses' }, gs.map(g => N.guessCard(g, true))) : el('p', { text: 'Nothing yet. The page is blank.' }),
        el('h3', { text: 'Every line, newest first' }), list.length ? lines(list, 300) : el('p', { text: 'Empty.' }));
    } else {
      parts.push(el('div', { cls: 'nb-top' }, el('div', { cls: 'frame' }, N.portrait([], 'An empty portrait')), el('div', {}, el('p', { cls: 'big', text: visit.consent === 'no' ? 'You said no. Nothing is recorded.' : 'You have not answered, so nothing is recorded.' }), el('p', { text: 'All the rooms work the same. Where a guess would be shown, it is about an invented visitor.' }), el('div', { cls: 'ex-foot' }, A.button('Start taking notes', () => { A.setConsent('yes'); Notes.add('door', 'Agreed to notes'); redrawAll(); }, 'btn quiet')))));
    }
    parts.push(el('div', { cls: 'nb-end' }, el('h3', { text: 'Leave no trace' }), el('p', { text: 'This also clears your place, your pace, finished rooms and quiz ideas, on this site only.' }), A.button('Erase everything and start over', e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Yes, erase all of it'; said.textContent = 'This cannot be undone. Press once more to go ahead.'; return; } A.eraseEverything(); }, 'btn danger')), said);
    const y = d.scrollTop; d.replaceChildren(...parts); d.scrollTop = focusTop ? 0 : y;
  }
  const wide = matchMedia('(min-width: 1700px)');
  function dock() {
    const host = $('docked');
    document.body.classList.toggle('has-dock', wide.matches);
    if (!wide.matches) { host.replaceChildren(); return; }
    const on = Notes.on(), list = Notes.all();
    host.replaceChildren(el('aside', { cls: 'dock', 'aria-label': 'Notebook' }, el('h2', { text: 'Notebook' }), el('div', { cls: 'frame' }, N.portrait(on ? list : [], on ? 'Portrait of you so far' : 'An empty portrait')),
      el('p', { text: on ? A.plural(list.length, 'line') + ' about you, on this device only.' : visit.consent === 'no' ? 'You said no. Nothing is recorded.' : 'Nothing is recorded until you answer.' }),
      on && list.length ? lines(list, 5) : null,
      el('div', { cls: 'ex-foot' }, A.button(on ? 'Read it' : 'Open', openNotes, 'btn quiet'), on ? A.button('Erase', () => eraseNotes(host), 'btn danger') : null)));
  }
  wide.addEventListener('change', dock);
  const openNotes = () => { drawNotes(true); $('notes').showModal(); };
  const openPlan = () => { drawPlan(); $('plan').showModal(); };
  const closeAll = () => ['plan', 'notes'].forEach(i => { if ($(i).open) $(i).close(); });
  $('open-notes').addEventListener('click', openNotes);
  $('open-plan').addEventListener('click', openPlan);
  ['plan', 'notes'].forEach(i => $(i).addEventListener('click', e => { if (e.target === $(i)) $(i).close(); }));
  let due = false;
  A.on('notes', () => { if (due) return; due = true; setTimeout(() => { due = false; counts(); dock(); if (here === 'lobby') hero(); }, 60); });
  A.on('verdict', () => document.querySelectorAll('.tally').forEach(t => { t.textContent = N.tallyText(); }));
  A.on('consent', () => { Object.values(redrawNoted).forEach(f => f()); });
  A.on('week-done', () => { if (!visit.done.desk) finish('desk'); });
  A.on('reset', () => { closeAll(); location.hash = ''; location.reload(); });
  function redrawAll() { counts(); dock(); if ($('notes').open) drawNotes(); if (here === 'lobby') lobby(); if (here === 'yes') ownDoor(); if (here === 'desk') finale(); Object.values(redrawNoted).forEach(f => f()); }

  /* ================= the entrance ================= */
  const SITTER = (function () { const r = window.Models.rng(8), out = []; for (let i = 0; i < 122; i++) out.push({ t: 0, r: ROOMS[1 + Math.floor(r() * 10)].id, k: 'x', l: '' }); return out; })();
  const opened = Date.now();
  let drew = null;
  function hero() {
    const on = Notes.on(), list = on ? Notes.all() : SITTER, key = (on ? 'me' : 'other') + list.length;
    if (key === drew) return; drew = key;
    $('hero-portrait').replaceChildren(N.portrait(list, on ? 'Portrait of you, made of ' + A.plural(list.length, 'stroke') : 'Portrait of an invented visitor: a head in profile, built from short horizontal strokes in the colours of the rooms'));
    const plate = document.querySelector('.hero-frame .plate');
    plate.replaceChildren(...(on ? [el('p', {}, el('b', { text: 'Portrait of you' }), ', ' + A.plural(list.length, 'stroke') + ' so far'), el('p', { text: 'One stroke for each line in the notebook, in the colour of the room where it was written.' })]
      : [el('p', {}, el('b', { text: 'Portrait of a visitor' }), ', invented'), el('p', { text: 'One stroke for each thing this person did in the gallery. Yours would start blank.' })]));
  }
  function lobby() {
    hero();
    const said = $('consent-status');
    said.textContent = visit.consent === 'yes' ? 'Yes. Notes are being taken, on this device only. You can stop or erase them from the Notebook button.' : visit.consent === 'no' ? 'No. Nothing is being recorded, and you miss nothing.' : 'You have not answered, so nothing is being recorded.';
    document.querySelectorAll('[data-consent]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.consent === visit.consent)));
    let back = $('welcome-back');
    const where = visit.last && byId[visit.last];
    if (where && !back) { back = el('p', { id: 'welcome-back', cls: 'back-in' }); $('door-ask').before(back); }
    if (back) { if (where) back.replaceChildren('You stopped in ', el('b', { text: where.name }), ', with ' + doneCount() + ' of ' + A.CHUNKS.length + ' rooms finished. ', el('a', { href: '#' + where.id, cls: 'btn on-wall', text: 'Carry on from there' })); else back.remove(); }
  }
  document.querySelectorAll('[data-consent]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.consent, was = visit.consent;
    A.setConsent(v);
    if (v === 'yes' && was !== 'yes') {
      Notes.add('door', 'Agreed to notes', { ms: Date.now() - opened });
      Notes.add('visit', 'Came in with a window ' + innerWidth + ' pixels wide', { w: innerWidth, touch: matchMedia('(pointer: coarse)').matches });
    }
    lobby();
  }));
  paceButtons($('pace'));
  $('pace-note').classList.add('pace-note');

  /* ================= the question at our own door ================= */
  function ownDoor() {
    const said = visit.consent === 'yes' ? 'you said yes' : visit.consent === 'no' ? 'you said no' : 'you walked past without answering, which counts as no';
    $('own-door').replaceChildren(
      el('p', {}, 'This site asked you for something too, and ', el('b', { text: said }), '. Check our work. Two buttons of the same size. Nothing chosen in advance. One purpose, and an entrance that opened whichever you pressed. Not answering was never treated as a yes.'),
      el('p', { text: 'A fair criticism would be that the notes were described in an opening paragraph that most people skim. Informed is the hardest of the four, for us as well.' }),
      el('div', { cls: 'ex-foot' }, visit.consent === 'yes' ? A.button('Change my answer to no', () => { A.setConsent('no'); redrawAll(); }, 'btn on-wall') : A.button('Change my answer to yes', () => { A.setConsent('yes'); Notes.add('door', 'Agreed to notes'); redrawAll(); }, 'btn on-wall')),
      el('p', { cls: 'small', text: visit.consent === 'yes' ? 'Changing it deletes the notes straight away.' : 'You can change back at any time.' }));
  }

  /* ================= the last wall ================= */
  function finale(erased) {
    const on = Notes.on(), list = on ? Notes.all() : N.STAND_IN, words = $('final-words');
    $('final-portrait').replaceChildren(N.portrait(erased ? [] : on ? list : SITTER, on ? 'The finished portrait of you' : 'Portrait of the invented visitor'));
    if (erased) { words.replaceChildren(el('h3', { tabindex: -1, text: 'Gone.' }), el('p', { text: 'There was one copy and you deleted it. No backup, no warehouse, no partner still holding last month\'s export. That took one button because it was designed in on the first day, when it cost almost nothing.' }), el('p', { text: 'Most of what is held about you is not like that. Some of what is held about other people, you will build.' })); words.querySelector('h3').focus({ preventScroll: true }); return; }
    if (on) {
      const gs = N.guesses(list), all = el('details', {}, el('summary', { text: gs.length === 1 ? 'Read and mark the one guess' : 'Read and mark all ' + gs.length + ' guesses' }), el('div', { cls: 'guesses' }, gs.map(g => N.guessCard(g, true))));
      const tally = el('p', { cls: 'tally', text: N.tallyText() });
      words.replaceChildren(el('h3', { text: 'You, approximately' }), el('p', { text: A.plural(list.length, 'line') + ', and from them: ' + gs.map(g => g.claim.toLowerCase()).slice(0, 5).join('; ') + '. A stranger with this file would feel that they knew you.' }), tally, el('p', { text: 'The likeness is good enough to act on and not good enough to be fair. That gap is what this whole exhibition has been about. You may hang on to it, or take it off the wall.' }), el('div', { cls: 'ex-foot' }, A.button('Erase the portrait', () => { const pic = $('final-portrait').querySelector('.portrait'); const wipe = () => { Notes.erase(); counts(); dock(); finale(true); }; if (A.still()) wipe(); else { pic.classList.add('wiping'); setTimeout(wipe, 620); } }, 'btn on-wall big')), gs.length ? all : null);
    } else words.replaceChildren(el('h3', { text: 'Not you' }), el('p', { text: 'You did not agree to notes, so this is a portrait of somebody who does not exist. Every room was open to you anyway. That is roughly how saying no should feel.' }), el('p', { text: 'The likeness in a real one would be good enough to act on and not good enough to be fair. That gap is what this whole exhibition has been about.' }));
  }

  /* the catalogue doubles as a set of doors */
  document.querySelectorAll('#cat-grid article').forEach(a => { const r = byId[a.dataset.c]; if (!r) return; colours(a, r); a.append(el('a', { href: '#' + r.id, text: 'Go to ' + r.name })); });

  /* ================= open the doors ================= */
  setPace(visit.pace);
  go(fromHash() || 'lobby', true);
  dock();
  A.save();
})();
