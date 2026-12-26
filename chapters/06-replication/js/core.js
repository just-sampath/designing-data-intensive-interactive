/* Shell: saved state, routing, panels, questions, letters. */
(function () {
  'use strict';
  const T = window.Toon, KEY = 'ddia.06.';
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* private mode: keep it in memory */ } },
    wipe() { Object.keys(mem).forEach((k) => delete mem[k]); try { Object.keys(localStorage).filter((k) => k.indexOf(KEY) === 0).forEach((k) => localStorage.removeItem(k)); localStorage.removeItem('ddia.progress.06'); } catch (e) { /* nothing stored */ } }
  };
  const C = window.Comic = { stories: [], play: {}, bank: {}, store };
  C.story = (s) => { C.stories.push(s); s.n = C.stories.length; };
  C.reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = C.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  C.q = (s, r) => (r || document).querySelector(s);
  C.qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  C.on = (root, ev, sel, fn) => root.addEventListener(ev, (e) => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(t, e); });

  /* ---------- building blocks used inside stories ---------- */
  C.cap = (t, cls) => '<div class="cap ' + (cls || '') + '">' + t + '</div>';
  C.say = (t, cls) => '<div class="say ' + (cls || '') + '"><span>' + t + '</span><i aria-hidden="true"></i></div>';
  C.actor = (a) => '<figure class="actor' + (a.big ? ' big' : '') + (a.cls ? ' ' + a.cls : '') + '">' + (a.say ? C.say(a.say, a.think ? 'think' : '') : '') + T.svg(a.who, a) + (a.name === false ? '' : '<figcaption>' + (a.name || T.name(a.who)) + '</figcaption>') + '</figure>';
  C.cast = (list) => '<div class="cast">' + list.map(C.actor).join('') + '</div>';
  C.panel = (o) => '<section class="p ' + (o.cls || '') + '" style="--w:' + (o.w || 6) + ';--bg:var(--' + (o.bg || 'paper') + ')"' + (o.id ? ' id="' + o.id + '"' : '') + (o.full ? ' data-full="' + esc(o.full) + '"' : '') + '>' +
    (o.h ? '<h2>' + o.h + '</h2>' : '') + (o.cap ? C.cap(o.cap) : '') + (o.html || '') + (o.cast ? C.cast(o.cast) : '') + (o.after ? C.cap(o.after, 'low') : '') + '</section>';
  C.lab = (o) => '<section class="p lab" style="--w:' + (o.w || 12) + ';--bg:var(--paper)" id="lab-' + o.play + '"' + (o.full ? ' data-full="' + esc(o.full) + '"' : '') + '><header class="lab-head"><div><h2>' + o.h + '</h2><p>' + o.t + '</p></div><button class="btn quiet" data-reset="' + o.play + '">Reset</button></header><div class="mount" data-play="' + o.play + '"></div>' + (o.see ? '<p class="see"><b>What to notice.</b> ' + o.see + '</p>' : '') + '</section>';
  C.bonus = (o) => C.panel(Object.assign({ w: 12, bg: 'lilac' }, o, { cls: 'bonus ' + (o.cls || ''), h: '<span class="tagline">Bonus strip, beyond the chapter</span>' + o.h }));
  C.check = (id) => '<section class="p check" style="--w:12;--bg:var(--paper)" data-check="' + id + '"></section>';
  C.seg = (name, opts, val, label) => '<div class="seg" role="group" aria-label="' + (label || name) + '">' + opts.map((o) => '<button type="button" data-seg="' + name + '" data-v="' + o[0] + '" aria-pressed="' + (String(o[0]) === String(val)) + '">' + o[1] + '</button>').join('') + '</div>';
  C.slider = (id, label, min, max, step, val, out) => '<label class="slide"><span>' + label + ' <output data-out="' + id + '">' + out + '</output></span><input type="range" data-s="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
  C.table = (head, rows) => '<div class="tbl"><table><thead><tr>' + head.map((h) => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c, i) => (i ? '<td data-h="' + esc(String(head[i]).replace(/<[^>]+>/g, '')) + '">' + c + '</td>' : '<th scope="row">' + c + '</th>')).join('') + '</tr>').join('') + '</tbody></table></div>';

  /* ---------- questions ---------- */
  // bank[id] = {c: concept, at: anchor, q, o: [[text, ok, why], ...]}
  const queue = () => store.get('letters', []);
  C.missed = (concept, n) => { const l = queue().filter((x) => x.c !== concept); l.push({ c: concept, n }); store.set('letters', l); };
  C.cleared = (concept) => store.set('letters', queue().filter((x) => x.c !== concept));
  const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  C.ask = function (root, id, opt) {
    opt = opt || {}; const Q = C.bank[id]; let tries = 0;
    root.innerHTML = (opt.lead || '') + '<h2 class="qh">' + Q.q + '</h2><div class="opts">' + mix(Q.o.map((o, i) => i)).map((i, k) => '<button type="button" class="opt" data-i="' + i + '"><i aria-hidden="true">' + 'ABCD'[k] + '</i><span>' + Q.o[i][0] + '</span></button>').join('') + '</div><div class="fb" role="status" aria-live="polite"></div>';
    const fb = C.q('.fb', root);
    C.on(root, 'click', '.opt', (b) => {
      if (root.dataset.done) return; const o = Q.o[+b.dataset.i]; tries++;
      if (o[1]) { root.dataset.done = '1'; b.classList.add('right'); C.qa('.opt', root).forEach((x) => { if (x !== b) x.disabled = true; }); fb.className = 'fb good'; fb.innerHTML = '<b>Yes.</b> ' + o[2]; }
      else { b.classList.add('wrong'); b.disabled = true; fb.className = 'fb bad'; fb.innerHTML = '<b>Not that one.</b> ' + o[2] + (opt.once ? '' : ' Try another.'); if (tries === 1 && !opt.noQueue) C.missed(Q.c, C.at); }
      if (opt.done) opt.done(!!o[1], tries, Q);
    });
  };

  /* ---------- the run of stories for the chosen pace ---------- */
  C.pace = () => store.get('pace', 'full');
  C.path = () => C.stories.filter((s) => C.pace() === 'full' || s.quick);
  C.done = () => store.get('done', []);
  C.minutes = (s) => (C.pace() === 'quick' && s.quick ? s.quick : s.min);
  C.total = (p) => C.stories.reduce((m, s) => m + (p === 'full' ? s.min : (s.quick || 0)), 0);
  C.record = function () {
    const path = C.path(), d = C.done().filter((id) => path.some((s) => s.id === id)); const cur = C.stories.find((s) => s.id === store.get('last', ''));
    const v = { done: d.length, total: path.length, last: cur ? cur.title : '', updated: Date.now() };
    try { localStorage.setItem('ddia.progress.06', JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
    drawStrip();
  };
  C.finish = (id) => { const d = C.done(); if (!d.includes(id)) { d.push(id); store.set('done', d); } C.record(); };

  function drawStrip() {
    const nav = C.q('#ticks'); if (!nav) return; const d = C.done(), cur = C.at;
    nav.innerHTML = C.path().map((s) => '<a href="#' + s.id + '" class="' + (d.includes(s.id) ? 'done' : '') + '"' + (cur === s.n ? ' aria-current="page"' : '') + ' title="' + esc(s.title) + '"><span class="vh">' + esc(s.title) + (d.includes(s.id) ? ', finished' : '') + '</span><b aria-hidden="true">' + s.n + '</b></a>').join('');
    const w = C.q('#where'); const p = C.path(), i = p.findIndex((s) => s.n === cur);
    w.textContent = cur ? (i >= 0 ? (i + 1) + ' of ' + p.length : 'Extra story') : p.filter((s) => d.includes(s.id)).length + ' of ' + p.length + ' read';
  }

  /* ---------- pages ---------- */
  const page = () => C.q('#page');
  function mountPlays(root) {
    C.qa('[data-play]', root).forEach((m) => { const f = C.play[m.dataset.play]; if (f) f(m); });
  }
  C.on(document, 'click', '[data-reset]', (b) => { const old = C.q('[data-play="' + b.dataset.reset + '"]'); const m = old.cloneNode(false); old.replaceWith(m); C.play[b.dataset.reset](m); const l = C.q('#live'); l.textContent = 'Reset.'; });

  function storyPage(s) {
    const quick = C.pace() === 'quick' && s.quick; const path = C.path(), i = path.indexOf(s);
    const next = i >= 0 ? path[i + 1] : C.stories[s.n]; const isDone = C.done().includes(s.id);
    const spot = store.get('spot', null), back = spot && spot.id === s.id && !isDone ? spot.i : 0;
    const lead = '<header class="splash" style="--bg:var(--' + s.art + ')"><div class="splash-t"><h1 tabindex="-1">' + s.title + '</h1><p class="ques">' + s.ask + '</p><p class="meta">Story ' + s.n + ', about ' + C.minutes(s) + ' minutes' + (isDone ? '. You have read this one.' : '') + '</p>' + '<div class="row">' + (back ? '<button class="btn hot" data-spot="' + back + '">Go to where you stopped</button>' : '') + (s.test ? '<button class="btn" data-testout>I know this, test me</button>' : '') + '</div></div><div class="splash-a">' + (s.sfx ? T.burst(s.sfx, '#fff', s.tilt) : '') + C.cast(s.cast.map((a) => Object.assign({ name: false }, a))) + '</div></header>';
    const end = '<section class="p moral duo" style="--w:12;--bg:var(--ink);--art:var(--' + s.ground + ')"><h2>Take this with you</h2><p>' + s.moral + '</p><div class="moral-art" aria-hidden="true">' + s.cast.slice(0, 2).map((a) => T.svg(a.who, { leader: a.leader, mood: 'talk' })).join('') + '</div><div class="row">' + (next ? '<a class="btn hot" href="#' + next.id + '" data-finish>Turn the page: ' + next.title + '</a>' : '<a class="btn hot" href="#cheat" data-finish>Open the cheat sheet</a>') + '<a class="btn quiet" href="#cover">Back to the cover</a></div></section>';
    page().innerHTML = '<article class="story" style="--ground:var(--' + s.ground + ');--dots:' + T.dots('rgba(255,255,255,.55)').replace(/"/g, '&quot;') + '">' + lead + '<div class="grid" id="letters"></div><div class="grid">' + s.html() + end + '</div></article>';
    // quick read: fold away the deep panels, say so, and let the reader open them
    if (quick) {
      const deep = C.qa('[data-full]', page()); const names = [...new Set(deep.map((d) => d.dataset.full))];
      deep.forEach((d) => { d.hidden = true; });
      if (deep.length) {
        const n = document.createElement('section'); n.className = 'p folded'; n.style.cssText = '--w:12;--bg:var(--paper)';
        n.innerHTML = '<p><b>The quick read leaves out:</b> ' + names.join('; ') + '.</p><button class="btn quiet">Show those panels</button>';
        C.q('.moral', page()).before(n);
        C.q('button', n).onclick = () => { const first = deep[0]; deep.forEach((d) => { d.hidden = false; }); n.remove(); window.dispatchEvent(new Event('resize')); first.scrollIntoView({ block: 'start', behavior: C.reduced() ? 'auto' : 'smooth' }); };
      }
    }
    // a letter: something missed in an earlier story comes back in a new form
    const due = queue().find((x) => x.n !== s.n && C.bank['letter.' + x.c]);
    if (due) {
      const box = document.createElement('section'); box.className = 'p letter'; box.style.cssText = '--w:12;--bg:var(--lemon)'; C.q('#letters').append(box);
      C.ask(box, 'letter.' + due.c, { lead: '<p class="tagline">Letters page. You tripped on this idea earlier, so here it is again from another angle.</p>', noQueue: true, done: (ok, t) => { if (ok && t === 1) C.cleared(due.c); } });
    }
    const rest = C.q('#allLetters', page());
    if (rest) queue().filter((x) => x !== due && C.bank['letter.' + x.c] && !(due && x.c === due.c)).forEach((x) => {
      const box = document.createElement('section'); box.className = 'p letter'; box.style.cssText = '--w:6;--bg:var(--lemon)'; rest.append(box);
      C.ask(box, 'letter.' + x.c, { lead: '<p class="tagline">One more letter, about an idea you tripped on.</p>', noQueue: true, done: (ok, t) => { if (ok && t === 1) C.cleared(x.c); } });
    });
    // checks: get the first right and the second becomes optional
    const checks = C.qa('[data-check]', page());
    checks.forEach((el, k) => {
      const id = el.dataset.check;
      C.ask(el, id, { lead: '<p class="tagline">Quick check</p>', done: (ok, tries) => {
        const nx = checks[k + 1]; if (k === 0 && ok && tries === 1 && nx && !nx.dataset.done) {
          const inner = document.createElement('div'); inner.className = 'optional'; while (nx.firstChild) inner.append(nx.firstChild); inner.hidden = true;
          const b = document.createElement('div'); b.className = 'skip'; b.innerHTML = '<p>You got the last check first time, so the next one is optional.</p><button class="btn quiet">Ask me anyway</button>';
          nx.append(b, inner); C.q('button', b).onclick = () => { inner.hidden = false; b.remove(); C.q('.opt', inner).focus(); };
        }
      } });
    });
    mountPlays(page());
  }

  // remember how far down the page the reader got, so that a story can be picked up in the middle
  const spots = () => C.qa('.story > .grid:last-child > .p', page());
  let spotT = 0;
  function markSpot() { const s = C.stories[C.at - 1]; if (!s) return; const l = spots(); let i = 0; l.forEach((p, k) => { if (!p.hidden && p.getBoundingClientRect().top < innerHeight * 0.4) i = k; }); if (i > 0) store.set('spot', { id: s.id, i }); }
  C.on(document, 'click', '[data-spot]', (b) => { const p = spots().slice(+b.dataset.spot).find((x) => !x.hidden); if (!p) return; p.scrollIntoView({ block: 'start', behavior: C.reduced() ? 'auto' : 'smooth' }); p.tabIndex = -1; p.focus({ preventScroll: true }); });

  function testOut(s) {
    const d = C.q('#dlg'); let i = 0, good = 0;
    const step = () => {
      if (i >= s.test.length) {
        const pass = good === s.test.length;
        d.innerHTML = '<div class="dlg-in"><h2>' + (pass ? 'You know this one' : 'Worth a read') + '</h2><p>' + (pass ? 'All ' + good + ' right. Marked as read.' : good + ' of ' + s.test.length + ' right. The panels you missed are still worth a few minutes.') + '</p><div class="row"><button class="btn hot" data-x="' + (pass ? 'next' : 'read') + '">' + (pass ? 'Go to the next story' : 'Read the story') + '</button></div></div>';
        if (pass) C.finish(s.id);
        C.q('[data-x]', d).onclick = () => { d.close(); if (pass) { const p = C.path(), n = p[p.indexOf(s) + 1] || C.stories[s.n]; location.hash = n ? n.id : 'cheat'; } else if (s.missAt) { const t = C.q('#' + s.missAt); if (t && !t.hidden) t.scrollIntoView({ block: 'start' }); } };
        C.q('[data-x]', d).focus(); return;
      }
      d.innerHTML = '<div class="dlg-in"><button class="btn quiet x" aria-label="Close the test">Close</button><p class="tagline">Question ' + (i + 1) + ' of ' + s.test.length + '</p><div class="qbox"></div><div class="row nx"></div></div>';
      C.q('.x', d).onclick = () => d.close();
      C.ask(C.q('.qbox', d), s.test[i], { once: true, done: (ok, tries, Q) => {
        if (C.q('.nx button', d)) return; if (ok && tries === 1) good++; else s.missAt = Q.at;
        C.qa('.opt', d).forEach((x) => { x.disabled = true; });
        const b = document.createElement('button'); b.className = 'btn hot'; b.textContent = i + 1 < s.test.length ? 'Next question' : 'See the result'; b.onclick = () => { i++; step(); }; C.q('.nx', d).append(b); b.focus();
      } });
    };
    s.missAt = null; step(); d.showModal();
  }

  function contents() {
    const d = C.q('#dlg'), dn = C.done(), p = C.path();
    d.innerHTML = '<div class="dlg-in wide"><div class="dlg-top"><h2>Contents</h2><button class="btn quiet x">Close</button></div>' + paceBox(true) + '<ol class="toc">' + C.stories.map((s) => '<li class="' + (p.includes(s) ? '' : 'off') + '"><a href="#' + s.id + '"' + (C.at === s.n ? ' aria-current="page"' : '') + '><i style="background:var(--' + s.ground + ')">' + s.n + '</i><span><b>' + s.title + '</b><small>' + s.about + '</small></span><em>' + (dn.includes(s.id) ? 'read' : C.minutes(s) + ' min') + (p.includes(s) ? '' : ', extra') + '</em></a></li>').join('') + '</ol><div class="row"><a class="btn" href="#cheat">Cheat sheet</a><a class="btn quiet" href="#cover">Cover</a><button class="btn quiet" data-wipe>Reset my progress</button></div></div>';
    C.q('.x', d).onclick = () => d.close(); if (!d.open) d.showModal();
  }
  function paceBox(brief) {
    const p = C.pace(), left = C.stories.filter((s) => !s.quick).map((s) => s.about);
    return '<fieldset class="pace"><legend>Your pace</legend>' + [['quick', 'Quick read', C.total('quick'), 'The core in ' + C.stories.filter((s) => s.quick).length + ' stories'], ['full', 'Whole issue', C.total('full'), 'All ' + C.stories.length + ' stories, every panel']].map((o) => '<label><input type="radio" name="pace" value="' + o[0] + '"' + (p === o[0] ? ' checked' : '') + '><span><b>' + o[1] + '</b> about ' + o[2] + ' minutes<small>' + o[3] + '</small></span></label>').join('') + '<p class="leaves">' + (p === 'quick' && brief ? 'The quick read skips the stories marked “extra” below, and folds away some deeper panels in the others.' : p === 'quick' ? 'The quick read leaves out: ' + left.map((t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t)).join('; ') + '. Each story also folds away its deeper panels and says which.' : 'Short on time? The quick read keeps the ideas you would need in a design discussion and tells you what it skips.') + '</p></fieldset>';
  }
  C.on(document, 'change', 'input[name=pace]', (r) => { store.set('pace', r.value); C.record(); const inDlg = r.closest('dialog'); if (inDlg) { contents(); const x = C.q('input[name=pace]:checked', C.q('#dlg')); if (x) x.focus(); C.dirty = true; } else { route(true); const x = C.q('#page input[name=pace]:checked'); if (x) x.focus({ preventScroll: true }); } });
  C.on(document, 'click', '[data-toc]', contents);
  C.on(document, 'click', '[data-testout]', () => testOut(C.stories[C.at - 1]));
  C.on(document, 'click', '[data-finish]', () => C.finish(C.stories[C.at - 1].id));
  C.on(document, 'click', '[data-wipe]', (b) => { if (b.dataset.sure) { store.wipe(); C.q('#dlg').close(); location.hash = 'cover'; route(); C.record(); } else { b.dataset.sure = '1'; b.textContent = 'Tap again to erase progress'; } });
  C.on(document, 'click', 'dialog a[href^="#"]', () => C.q('#dlg').close());

  C.paceBox = paceBox;
  let first = true;
  function route(keep) {
    const h = location.hash.slice(1) || 'cover'; const s = C.stories.find((x) => x.id === h);
    C.at = s ? s.n : 0; const y = scrollY;
    if (s) { store.set('last', s.id); storyPage(s); document.title = s.title + ' | Same Page: replication as a comic'; }
    else if (h === 'cheat') { page().innerHTML = C.cheat(); mountPlays(page()); document.title = 'Cheat sheet | Same Page: replication as a comic'; }
    else { page().innerHTML = C.cover(); mountPlays(page()); document.title = 'Same Page: database replication as a comic'; }
    document.documentElement.style.setProperty('--ground-now', 'var(--' + (s ? s.ground : h === 'cheat' ? 'mint' : 'sky') + ')');
    const meta = C.q('meta[name=theme-color]'); if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--' + (s ? s.ground : h === 'cheat' ? 'mint' : 'sky')).trim();
    C.record();
    if (keep === true) scrollTo(0, y); else { scrollTo(0, 0); if (!first) { const h1 = C.q('h1', page()); if (h1) h1.focus({ preventScroll: true }); } }
    first = false;
  }
  function turn() {
    const w = C.q('#wipe'); if (C.reduced() || !w.animate) return route();
    const s = C.stories.find((x) => x.id === location.hash.slice(1));
    w.style.background = 'var(--' + (s ? s.ground : 'sky') + ')'; w.style.display = 'block';
    const o = { duration: 230, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' };
    w.animate([{ transform: 'translateX(105%) skewX(-8deg)' }, { transform: 'translateX(0) skewX(0)' }], o).finished.then(() => { route(); return w.animate([{ transform: 'translateX(0) skewX(0)' }, { transform: 'translateX(-105%) skewX(-8deg)' }], o).finished; }).then(() => { w.style.display = 'none'; });
  }
  C.start = function () {
    window.addEventListener('hashchange', turn);
    window.addEventListener('scroll', () => { clearTimeout(spotT); spotT = setTimeout(markSpot, 250); }, { passive: true });
    C.q('#dlg').addEventListener('close', () => { if (C.dirty) { C.dirty = false; route(true); } });
    C.q('#dlg').addEventListener('click', (e) => { if (e.target === C.q('#dlg')) C.q('#dlg').close(); });
    route();
  };
})();
