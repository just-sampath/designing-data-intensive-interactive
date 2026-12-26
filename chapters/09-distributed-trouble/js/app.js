/* Moving through the house: rooms, pace, questions that come back, progress. */
(function () {
  'use strict';
  const { store, h, UI } = window.Core;
  const $ = (q, el) => (el || document).querySelector(q);
  const $$ = (q, el) => [...(el || document).querySelectorAll(q)];
  const rooms = $$('.room[data-title]').map((el) => ({ id: el.id, el, title: el.dataset.title, mins: Number(el.dataset.mins), quick: Number(el.dataset.quick || el.dataset.mins), core: el.dataset.core === '1', gist: el.dataset.gist, skips: el.dataset.skips }));
  const by = Object.fromEntries(rooms.map((r) => [r.id, r]));
  let pace = store.get('pace', 'full');
  let done = store.get('done', {});
  let owed = store.get('owed', []);        /* ideas answered wrongly: {id, form, room} */
  const asked = {};
  const route = () => rooms.filter((r) => pace === 'full' || r.core);
  const mins = (r) => (pace === 'quick' ? r.quick : r.mins);
  const minutes = (list) => list.reduce((a, r) => a + mins(r), 0);
  const total = (list, key) => list.reduce((a, r) => a + r[key], 0);
  let current = null;

  function save() {
    store.set('done', done);
    store.set('owed', owed);
    const list = route();
    const last = by[store.get('last', '')];
    store.shared({ done: list.filter((r) => done[r.id]).length, total: list.length, last: last ? last.title : 'The front hall', updated: Date.now() });
  }
  const nextFrom = (id) => {
    const i = rooms.findIndex((r) => r.id === id);
    const list = route();
    return rooms.slice(i + 1).find((r) => list.includes(r)) || null;
  };
  const firstOpen = () => route().find((r) => !done[r.id]) || rooms[rooms.length - 1];

  /* ---- paint progress everywhere it shows ---- */
  function paint() {
    document.body.dataset.pace = pace;
    const list = route();
    const here = by[store.get('last', '')];
    const target = here && !done[here.id] ? here : firstOpen();
    $$('[data-cell]').forEach((a) => {
      const r = by[a.dataset.cell];
      a.classList.toggle('lit', !!done[r.id]);
      a.classList.toggle('here', r === target && !done[r.id]);
      a.classList.toggle('off', !list.includes(r));
      a.setAttribute('aria-label', r.title + '. ' + (done[r.id] ? 'Lit. ' : '') + (list.includes(r) ? 'About ' + mins(r) + ' minutes.' : 'Not on the quick route.'));
    });
    $$('[data-room-link]').forEach((a) => {
      const r = by[a.dataset.roomLink];
      a.classList.toggle('done', !!done[r.id]);
      if (current === r.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      const t = $('small', a);
      if (t) t.textContent = done[r.id] ? 'lit' : list.includes(r) ? mins(r) + ' min' : 'full tour';
    });
    rooms.forEach((r) => {
      $('.door', r.el).classList.toggle('lit', !!done[r.id]);
      $('.meta', r.el).textContent = 'About ' + mins(r) + ' minutes.' + (r.core ? '' : ' Full tour only.');
    });
    $$('input[data-pace]').forEach((i) => { i.checked = i.value === pace; });
    const n = list.filter((r) => done[r.id]).length;
    const left = minutes(list.filter((r) => !done[r.id]));
    $('#go').querySelector('span').textContent = n === 0 && !store.get('last', '') ? 'Enter by the front hall' : n >= list.length ? 'Back to the roof' : 'Go on to ' + target.title.toLowerCase();
    $('#go').setAttribute('href', '#' + target.id);
    $('#tally').textContent = n ? n + ' of ' + list.length + ' rooms lit' + (left ? ', about ' + left + ' minutes to go.' : '. The whole house is lit.') : 'You can stop at any point. The house remembers where you were.';
    $$('[data-full-min]').forEach((e) => { e.textContent = total(rooms, 'mins'); });
    $$('[data-quick-min]').forEach((e) => { e.textContent = total(rooms.filter((r) => r.core), 'quick'); });
    const owe = $('#owed');
    if (owe) {
      const names = [...new Set(owed.map((o) => window.Bank[o.id].room))];
      owe.hidden = !names.length;
      owe.replaceChildren(...(names.length ? ['Worth another look: ', ...names.flatMap((x, i) => [i ? ', ' : '', h('a', { href: '#' + x }, by[x].title.toLowerCase())]), '.'] : []));
    }
  }
  function light(id) {
    done[id] = Date.now();
    save();
    paint();
  }

  /* ---- questions ---- */
  function shuffled(opts, key) {
    const r = window.Models.rng([...key].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7));
    return opts.map((o) => [r(), o]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  function question(host, item, onDone) {
    const idea = window.Bank[item.id];
    const form = idea[item.form];
    const why = h('div', { cls: 'why', 'aria-live': 'polite', hidden: true });
    const list = h('ol');
    const box = h('div', { cls: 'q' }, item.from ? h('p', { cls: 'from' }, 'Back in a new form, from ' + by[idea.room].title.toLowerCase() + ':') : null, h('p', { cls: 'stem', tabindex: -1 }, form.stem), list, why);
    let first = true;
    shuffled(form.opts, item.id + item.form).forEach((o) => {
      const b = h('button', { type: 'button', onclick: () => {
        const ok = !!o[2];
        b.classList.add(ok ? 'right' : 'wrong');
        b.prepend(h('span', { cls: 'mark' }, ok ? 'Yes: ' : 'Not this: '));
        b.disabled = true;
        why.hidden = false;
        why.textContent = o[1];
        const clean = first;
        first = false;
        if (ok) { $$('button', list).forEach((x) => { x.disabled = true; }); onDone(clean, box); }
      } }, o[0]);
      list.append(h('li', {}, b));
    });
    host.append(box);
    return box;
  }
  function settle(item, clean) {
    owed = owed.filter((o) => o.id !== item.id);
    if (!clean) owed.push({ id: item.id, form: item.form === 'a' ? 'b' : 'a', room: current });
    save();
    paint();
  }
  function askRoom(r) {
    const host = $('.ask-body', r.el);
    host.replaceChildren();
    const back = owed.filter((o) => o.room !== r.id && window.Bank[o.id].room !== r.id).slice(0, r.id === 'roof' ? 6 : 2).map((o) => ({ id: o.id, form: o.form, from: true }));
    const own = window.BankBy(r.id).map((id) => ({ id, form: 'a' }));
    const queue = back.concat(own);
    let i = 0;
    let missed = false;
    const step = (focus) => {
      if (i >= queue.length) { finish(); return; }
      const item = queue[i];
      const box = question(host, item, (clean, el) => {
        if (!clean) missed = true;
        settle(item, clean);
        i++;
        const more = queue.length - i;
        const row = h('div', { cls: 'row' });
        if (!clean) row.append(h('p', {}, 'This idea will come back in a later room, worded differently.'));
        if (more) row.append(UI.btn('Next question', () => { row.remove(); step(true); }));
        const ownDone = i - back.length;
        if (more && !missed && ownDone >= 2) { row.append(UI.btn('I have this, light the room', () => { row.remove(); finish(); }, 'line')); }
        el.append(row);
        if (!more) finish();
      });
      if (focus) { host.replaceChildren(box); $('.stem', box).focus({ preventScroll: false }); }
    };
    const finish = () => {
      light(r.id);
      onward(r, true);
    };
    step(false);
  }
  function testOut(r) {
    const host = $('.testout', r.el);
    host.hidden = false;
    host.replaceChildren(h('h3', {}, 'Two questions, no reading'));
    const ids = window.BankBy(r.id).slice(0, 2);
    let k = 0;
    let bad = 0;
    const step = () => {
      const item = { id: ids[k], form: 'b' };
      const box = question(host, item, (clean, el) => {
        if (!clean) bad++;
        settle(item, clean);
        k++;
        const row = h('div', { cls: 'row' });
        if (k < ids.length) row.append(UI.btn('Second question', () => { box.remove(); step(); $('.stem', host).focus(); }));
        else if (!bad) { light(r.id); const n = nextFrom(r.id); row.append(h('p', {}, h('b', {}, 'You know this one. The room is lit.')), n ? h('a', { cls: 'btn', href: '#' + n.id }, h('span', {}, 'On to ' + n.title.toLowerCase())) : null); }
        else row.append(h('p', {}, 'Close. Try the first interactive below, it covers what you missed.'));
        el.append(row);
      });
    };
    step();
    $('.stem', host).focus();
  }
  function onward(r, fresh) {
    const box = $('.onward', r.el);
    const n = nextFrom(r.id);
    box.replaceChildren(
      n ? h('a', { cls: 'btn big' + (done[r.id] ? ' warm' : ''), href: '#' + n.id }, h('span', {}, 'On to ' + n.title.toLowerCase())) : h('a', { cls: 'btn big warm', href: '#notes' }, h('span', {}, 'Open the notes')),
      h('p', { 'aria-live': 'polite' }, h('span', { cls: 'lamp' }, done[r.id] ? 'This room is lit. ' : ''), n ? 'Next: ' + n.gist : 'The notes fit the whole house on one page.')
    );
    if (fresh) box.scrollIntoView({ block: 'nearest', behavior: window.Core.calm.matches ? 'auto' : 'smooth' });
  }

  /* ---- picking up in the middle of a room ---- */
  const beats = (r) => $$('.beat .say h3:first-child', r.el).filter((x) => x.offsetParent);
  let spotTimer = 0;
  function noteSpot() {
    spotTimer = 0;
    const r = by[current];
    if (!r || done[r.id]) return;
    let at = '';
    beats(r).forEach((x, i) => { if (i && x.getBoundingClientRect().top < window.innerHeight * 0.5) at = x.textContent; });
    if (at) store.set('spot', { room: r.id, at });
  }
  window.addEventListener('scroll', () => { if (!spotTimer) spotTimer = setTimeout(noteSpot, 300); }, { passive: true });
  function offerSpot(r) {
    $$('.carry-on', r.el).forEach((x) => x.remove());
    const spot = store.get('spot', null);
    const head = spot && spot.room === r.id && !done[r.id] ? beats(r).find((x) => x.textContent === spot.at) : null;
    if (!head) return;
    const b = h('button', { type: 'button', cls: 'carry-on inline', onclick: () => {
      b.remove();
      head.tabIndex = -1;
      head.closest('.beat').scrollIntoView({ block: 'start', behavior: window.Core.calm.matches ? 'auto' : 'smooth' });
      head.focus({ preventScroll: true });
    } }, 'Pick up where you left: ' + spot.at);
    $('.door .txt', r.el).append(b);
  }

  /* ---- opening a room ---- */
  function open(id, focus) {
    const r = by[id];
    current = r ? id : null;
    $('#house').hidden = id !== 'house';
    $('#notes').hidden = id !== 'notes';
    rooms.forEach((x) => { x.el.hidden = x !== r; });
    document.body.dataset.view = id;
    $$('.bar [data-view]').forEach((a) => { if (a.dataset.view === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (r) {
      store.set('last', id);
      if (!asked[id]) {
        asked[id] = true;
        $$('.stage', r.el).forEach((st) => window.Core.sims[st.dataset.sim](st));
      }
      const skip = $('.left-out', r.el);
      const text = !r.core && pace === 'quick' ? 'This room isn’t on the quick route. You’re welcome to stay.' : pace === 'quick' && r.skips ? 'Quick pass: this room leaves out ' + r.skips + '.' : '';
      skip.hidden = !text;
      skip.replaceChildren(text, ...(r.skips && r.core && text ? [' ', h('button', { type: 'button', cls: 'inline', onclick: () => setPace('full') }, 'Switch to the full tour')] : []));
      askRoom(r);
      onward(r, false);
      offerSpot(r);
      save();
    }
    document.title = (r ? r.title + ' | ' : id === 'notes' ? 'Notes | ' : '') + 'Perhaps Hall: the trouble with distributed systems';
    paint();
    if (focus) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const head = r ? $('h2', r.el) : id === 'notes' ? $('#notes h2') : $('#house h2');
      head.focus({ preventScroll: true });
    }
  }
  function setPace(p) {
    pace = p;
    store.set('pace', p);
    save();
    paint();
    if (current) open(current, false);
  }
  const fromHash = () => { const x = location.hash.slice(1); return by[x] || x === 'notes' ? x : 'house'; };

  /* Side notes stay beside their interactive. One taller than the window sticks by its foot, so all of it can be read. */
  const pin = new ResizeObserver((list) => { list.forEach((x) => settlePin(x.target)); });
  function settlePin(el) { if (el.offsetHeight) el.style.top = Math.min(78, window.innerHeight - el.offsetHeight - 24) + 'px'; }
  $$('.beat > .say, .take').forEach((el) => pin.observe(el));
  window.addEventListener('resize', () => $$('.beat > .say, .take').forEach(settlePin));

  /* ---- start ---- */
  $$('[data-scene]').forEach((el) => { el.insertAdjacentHTML('afterbegin', window.Art.scene(el.dataset.scene, el.dataset.fitScene)); });
  document.addEventListener('change', (e) => { if (e.target.matches('input[data-pace]')) setPace(e.target.value); });
  $$('.know').forEach((b) => b.addEventListener('click', () => { const r = by[b.closest('.room').id]; b.hidden = true; testOut(r); }));
  const dlg = $('#rooms');
  $('#open-rooms').addEventListener('click', () => { paint(); dlg.showModal(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('a') || e.target.closest('[data-close]')) dlg.close(); });
  const wipe = $('#wipe');
  wipe.addEventListener('click', () => {
    if (!wipe.dataset.sure) { wipe.dataset.sure = '1'; $('span', wipe).textContent = 'Yes, forget everything'; return; }
    store.clear(); done = {}; owed = []; pace = 'full';
    delete wipe.dataset.sure; $('span', wipe).textContent = 'Forget my progress';
    dlg.close(); location.hash = ''; open('house', true); save();
  });
  $$('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));
  window.addEventListener('hashchange', () => open(fromHash(), true));
  document.body.classList.add('ready');
  open(fromHash(), false);
  save();
})();
