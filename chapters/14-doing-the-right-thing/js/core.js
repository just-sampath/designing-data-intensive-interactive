/* Shared helpers: element builder, storage, visit state, and the notebook's record keeping. */
(function (root) {
  'use strict';
  const NN = 'ddia.14.';
  const HOME = 'ddia.progress.14';

  /* ---- storage that never throws ---- */
  const memory = {};
  let works = true;
  try { localStorage.setItem(NN + 'probe', '1'); localStorage.removeItem(NN + 'probe'); } catch (e) { works = false; }
  const disk = {
    works: works,
    get(key, fallback) {
      try {
        const raw = works ? localStorage.getItem(key) : memory[key];
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      try { if (works) { localStorage.setItem(key, raw); return; } } catch (e) { /* storage full: keep going in memory */ }
      memory[key] = raw;
    },
    remove(key) {
      try { if (works) localStorage.removeItem(key); } catch (e) { /* nothing to remove */ }
      delete memory[key];
    }
  };

  /* ---- rooms ---- */
  const ROOMS = [
    { id: 'lobby', name: 'Entrance', wall: '#d3dedd', ink: '#13201f', mark: '#4f6f6c', full: 5, quick: 4 },
    { id: 'dots', name: 'The dots', wall: '#9cc9ea', ink: '#0b2136', mark: '#3e86b8', full: 7, quick: 5 },
    { id: 'yes', name: 'The yes', wall: '#f5a3c0', ink: '#34081d', mark: '#d4527f', full: 7, quick: 5 },
    { id: 'dial', name: 'The dial', wall: '#1e4a34', ink: '#e8f5e3', mark: '#3a8a60', full: 6, quick: 4 },
    { id: 'store', name: 'The store room', wall: '#f27a1a', ink: '#231000', mark: '#c95a05', full: 5, quick: 5 },
    { id: 'line', name: 'The line', wall: '#edb321', ink: '#231a04', mark: '#b98500', full: 7, quick: 5 },
    { id: 'past', name: 'The past', wall: '#6e1a37', ink: '#ffe9ec', mark: '#a32a52', full: 7, quick: 4 },
    { id: 'appeal', name: 'The appeal desk', wall: '#c6bfe0', ink: '#211a3a', mark: '#6d5fae', full: 6, quick: 4 },
    { id: 'loop', name: 'The loop', wall: '#0b4f55', ink: '#e2f6f1', mark: '#15808a', full: 8, quick: 5 },
    { id: 'river', name: 'The river', wall: '#a9c4a0', ink: '#13240f', mark: '#5f8a53', full: 8, quick: 6 },
    { id: 'desk', name: 'Your desk', wall: '#1b2a5e', ink: '#eaf0ff', mark: '#3f57b0', full: 8, quick: 7 },
    { id: 'catalogue', name: 'Catalogue', wall: '#f1f3f0', ink: '#171b1a', mark: '#6a716f', full: 2, quick: 2, extra: true }
  ];
  const byId = {};
  ROOMS.forEach((r, i) => { r.i = i; byId[r.id] = r; });
  const CHUNKS = ROOMS.filter(r => !r.extra);

  /* ---- visit state: what is needed to resume. Kept apart from the notebook. ---- */
  const blank = () => ({ pace: 'full', room: 'lobby', done: {}, last: null, asked: {}, missed: [], shown: {}, consent: null, verdicts: {}, week: false, picks: [] });
  const saved = disk.get(NN + 'visit', null);
  const visit = Object.assign(blank(), saved || {});
  if (!byId[visit.room]) visit.room = 'lobby';
  if (visit.last && !byId[visit.last]) visit.last = null;

  /* ---- a tiny event bus ---- */
  const subs = {};
  const on = (name, fn) => { (subs[name] = subs[name] || []).push(fn); };
  const emit = (name, data) => { (subs[name] || []).forEach(fn => fn(data)); };

  const EMPTY = JSON.stringify(blank());
  function save() {
    /* a visitor who has only looked in leaves nothing behind, and neither does one who erased everything */
    if (JSON.stringify(visit) === EMPTY && disk.get(NN + 'visit', null) === null) return;
    disk.set(NN + 'visit', visit);
    const done = CHUNKS.filter(r => visit.done[r.id]).length;
    const here = byId[visit.last || visit.room] || ROOMS[0];
    disk.set(HOME, { done: done, total: CHUNKS.length, last: here.name, updated: Date.now() });
  }

  /* ---- the notebook ---- */
  const KEEP_DAYS = 30, MAX = 300;
  let notes = [];
  function prune(list) {
    const oldest = Date.now() - KEEP_DAYS * 864e5;
    return list.filter(n => n && n.t > oldest).slice(-MAX);
  }
  if (visit.consent === 'yes') { notes = prune(disk.get(NN + 'notes', [])); disk.set(NN + 'notes', notes); }

  const Notes = {
    on() { return visit.consent === 'yes'; },
    all() { return notes; },
    /* Every record is made here, and nowhere else. No consent, no record. */
    add(kind, label, extra) {
      if (!Notes.on()) return;
      notes.push(Object.assign({ t: Date.now(), r: visit.room, k: kind, l: label }, extra || {}));
      if (notes.length > MAX) notes = notes.slice(-MAX);
      disk.set(NN + 'notes', notes);
      emit('notes');
    },
    bytes() { return JSON.stringify(notes).length; },
    erase() { notes = []; visit.verdicts = {}; disk.remove(NN + 'notes'); save(); emit('notes'); },
    KEEP_DAYS: KEEP_DAYS, MAX: MAX
  };

  function setConsent(answer) {
    visit.consent = answer;
    if (answer !== 'yes') { notes = []; visit.verdicts = {}; disk.remove(NN + 'notes'); }
    save();
    emit('consent');
    emit('notes');
  }

  function eraseEverything() {
    notes = [];
    Object.keys(visit).forEach(k => delete visit[k]);
    Object.assign(visit, blank());
    disk.remove(NN + 'notes');
    disk.remove(NN + 'visit');
    disk.remove(HOME);
    emit('reset');
  }

  /* ---- element builder ---- */
  const SVG = 'http://www.w3.org/2000/svg';
  function fill(node, props, kids) {
    for (const key in (props || {})) {
      const v = props[key];
      if (v == null || v === false) continue;
      if (key === 'text') node.textContent = v;
      else if (key === 'html') node.innerHTML = v;
      else if (key === 'style' && typeof v === 'object') { for (const s in v) node.style.setProperty(s, v[s]); }
      else if (key.slice(0, 2) === 'on') node.addEventListener(key.slice(2), v);
      else node.setAttribute(key === 'cls' ? 'class' : key, v === true ? '' : v);
    }
    kids.flat(9).forEach(k => { if (k != null && k !== false) node.append(k.nodeType ? k : document.createTextNode(k)); });
    return node;
  }
  const el = (tag, props, ...kids) => fill(document.createElement(tag), props, kids);
  const svg = (tag, props, ...kids) => fill(document.createElementNS(SVG, tag), props, kids);

  /* ---- small controls used in many exhibits ---- */
  let uid = 0;
  function slider(o) {
    const id = 'c' + (++uid);
    const out = el('output', { for: id, cls: 'val' });
    const input = el('input', { type: 'range', id: id, min: o.min, max: o.max, step: o.step || 1, value: o.value });
    const show = () => {
      const t = o.show ? o.show(Number(input.value)) : input.value;
      out.textContent = t;
      input.setAttribute('aria-valuetext', t);
      const pct = (input.value - o.min) / (o.max - o.min) * 100;
      input.style.setProperty('--at', pct + '%');
    };
    input.addEventListener('input', () => { show(); o.input(Number(input.value)); });
    input.addEventListener('change', () => { if (o.note) Notes.add('set', o.note + ': ' + out.textContent); });
    show();
    const node = el('div', { cls: 'ctl' }, el('label', { for: id }, o.label), out, input, o.ends ? el('div', { cls: 'ends', 'aria-hidden': 'true' }, el('span', { text: o.ends[0] }), el('span', { text: o.ends[1] })) : null);
    return { node: node, input: input, get: () => Number(input.value), set(v) { input.value = v; show(); } };
  }
  /* A row of choices, one active. */
  function choices(o) {
    const wrap = el('div', { cls: 'choices', role: 'radiogroup', 'aria-label': o.label });
    let value = o.value;
    const btns = o.options.map(op => {
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(op.v === value), tabindex: op.v === value ? 0 : -1 }, op.t);
      b.addEventListener('click', () => pick(op.v, true));
      b.addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const i = (o.options.findIndex(x => x.v === value) + d + o.options.length) % o.options.length;
        pick(o.options[i].v, true); btns[i].focus();
      });
      wrap.append(b);
      return b;
    });
    function pick(v, user) {
      value = v;
      o.options.forEach((op, i) => { const yes = op.v === v; btns[i].setAttribute('aria-checked', String(yes)); btns[i].tabIndex = yes ? 0 : -1; });
      if (user) { if (o.note) Notes.add('set', o.note + ': ' + o.options.find(x => x.v === v).t); o.input(v); }
    }
    return { node: el('div', { cls: 'ctl' }, el('span', { cls: 'ctl-name', 'aria-hidden': 'true', text: o.label }), wrap), get: () => value, set: v => pick(v, false) };
  }
  /* An on/off switch. */
  function toggle(o) {
    const id = 'c' + (++uid);
    const input = el('input', { type: 'checkbox', id: id, role: 'switch' });
    input.checked = !!o.value;
    input.addEventListener('change', () => { if (o.note) Notes.add('set', o.note + ': ' + (input.checked ? 'on' : 'off')); o.input(input.checked); });
    return { node: el('label', { cls: 'switch', for: id }, input, el('span', { cls: 'track', 'aria-hidden': 'true' }), el('span', { cls: 'switch-text' }, o.label)), input: input, get: () => input.checked, set(v) { input.checked = v; } };
  }
  const button = (text, fn, cls) => el('button', { type: 'button', cls: cls || 'btn', onclick: fn }, text);
  const live = cls => el('p', { cls: cls || 'reading', role: 'status' });

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pct = x => Math.round(x * 100) + '%';
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));

  /* Exhibits register themselves here and are built when their room first opens. */
  const exhibits = {};

  root.App = { ROOMS, CHUNKS, byId, visit, save, Notes, setConsent, eraseEverything, on, emit, el, svg, slider, choices, toggle, button, live, still, pct, plural, exhibits, disk, NN };
})(window);
