/* Station 2: pack tenants into jars, then send in the bad days. */
App.add('s2', '#m-pack', function (sel) {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, CAP = 1000;
  var BASE = [
    { id: 'dental', n: 'Bright Dental', gb: 120, eu: 1 }, { id: 'harbour', n: 'Harbour Clinic', gb: 200, eu: 1 },
    { id: 'iron', n: 'Ironside Gym', gb: 90 }, { id: 'kite', n: 'Kite School', gb: 5 },
    { id: 'yoga', n: 'Calm Yoga', gb: 8 }, { id: 'barber', n: 'Two Barbers', gb: 6 },
    { id: 'swim', n: 'Splash Swim', gb: 10 }, { id: 'mega', n: 'MegaFit chain', gb: 1400 }];
  var JARS = [{ n: 'Jar A', where: 'Frankfurt', eu: 1 }, { n: 'Jar B', where: 'Frankfurt', eu: 1 }, { n: 'Jar C', where: 'Virginia' }, { n: 'Jar D', where: 'Virginia' }];
  var T, at, held, split = false, cells = false;
  var m = K.machine(sel, { name: 'Packing room', reset: reset, how: 'Put all eight businesses in jars: drag them, or tap a business and then a jar. Then press the bad days one by one and see who gets hurt.', wide: true, legend: 'Jars show data stored here. Each holds up to 1,000 GB. Businesses marked EU must keep their data in the EU.' });
  var bench = el('div', { class: 'pk-bench', 'aria-label': 'Waiting to be packed' }), shelf = el('div', { class: 'pk-jars' }), wrap = el('div', { class: 'pk' }, [bench, shelf]); m.stage.append(wrap);
  var splitT = K.toggle({ label: 'Shard MegaFit itself in two', value: false, on: function (v) { split = v; delete at.mega; delete at.mega2; make(); draw(); m.say(v ? 'MegaFit is now two halves, divided by member ID. That is ordinary sharding again, inside one tenant.' : ''); } });
  var cellT = K.toggle({ label: 'Give each jar its own app servers (a cell)', value: false, on: function (v) { cells = v; } });
  var BAD = [
    ['Kite School deletes everything', 'undo', function () { var o = mates('kite'); return [o.length, o.length ? 'Restoring the jar would also turn back ' + names(o) + '. You will be picking rows out by hand.' : 'Restore one jar from backup. Nobody else notices.', 'Separate backups mean separate undo.']; }],
    ['A permission check has a bug', 'leak', function () { var o = mates('yoga'); return [o.length, o.length ? 'A query from Calm Yoga forgets its filter and can read ' + names(o) + '.' : 'The query from Calm Yoga forgets its filter and finds only Calm Yoga.', 'Data stored elsewhere is harder to leak by accident.']; }],
    ['An auditor asks where EU data lives', 'law', function () { var o = T.filter(function (t) { return t.eu && at[t.id] != null && !JARS[at[t.id]].eu; }); return [o.length, o.length ? names(o) + ' must stay in the EU but ' + (o.length > 1 ? 'sit' : 'sits') + ' in Virginia.' : 'All EU tenants are in Frankfurt.', 'A shard can be pinned to a region.']; }],
    ['A schema change goes wrong', 'schema', function () { var used = JARS.map(function (j, i) { return inJar(i); }).filter(function (a) { return a.length; }).sort(function (a, b) { return a.length - b.length; }), o = used[0]; return [o.length, 'You started with the jar with the fewest tenants and stopped there. Affected: ' + names(o) + '.', used.length > 1 ? 'The other jars still run the old schema, safely.' : 'With a single jar there was no small place to start.']; }],
    ['Ironside runs a huge report', 'load', function (g) { var o = mates('iron'); return [o.length, o.length ? 'The report slows ' + names(o) + ', who share its jar.' : 'Only Ironside waits. Its jar has nobody else in it.', 'Load stays inside the shard.']; }],
    ['Someone ships a broken release', 'cell', function () { var first = JARS.findIndex(function (j, i) { return inJar(i).length; }), o = cells ? inJar(first) : T; return [o.length, cells ? 'Rolled out to ' + JARS[first].n + ' first, it breaks only ' + names(o) + '.' : 'All tenants share the same app servers, so all of them are down.', cells ? 'The cell held the fault.' : 'Turn on cells and ship it again.']; }]];
  var bad = el('div', { class: 'span' }, [el('p', { class: 'pk-h', text: 'Bad days' })]), row = el('div', { class: 'btns' }); bad.append(row);
  BAD.forEach(function (b) { row.append(K.btn(b[0], function (e) { fire(b, e.currentTarget); }, 'btn--plain')); });
  m.add(el('div', { class: 'span btns' }, [K.btn('Pack it all in jar C', function () { T.forEach(function (t) { at[t.id] = 2; }); draw(); m.say('Cheap and simple. Now try the bad days.'); }), K.btn('Pack by region and size', function () { packWell(); }), K.btn('Empty the jars', function () { at = {}; draw(); m.say(''); }, 'btn--plain')]), splitT, cellT, bad);

  function make() { T = []; BASE.forEach(function (b) { if (b.id === 'mega' && split) { T.push({ id: 'mega', n: 'MegaFit 1 of 2', gb: 700 }, { id: 'mega2', n: 'MegaFit 2 of 2', gb: 700 }); } else T.push(b); }); }
  function inJar(i) { return T.filter(function (t) { return at[t.id] === i; }); }
  function mates(id) { return T.filter(function (t) { return t.id !== id && at[t.id] === at[id]; }); }
  function names(a) { var n = a.map(function (t) { return t.n; }); return n.length > 3 ? n.slice(0, 2).join(', ') + ' and ' + (n.length - 2) + ' more' : n.join(' and '); }
  function sum(a) { return a.reduce(function (s, t) { return s + t.gb; }, 0); }
  function packWell() {
    split = true; splitT.set(true); make(); at = { dental: 0, harbour: 0, iron: 1, kite: 1, yoga: 1, barber: 1, swim: 1, mega: 2, mega2: 3 }; draw();
    m.say('Clinics in one EU jar, the small ones grouped in another, and MegaFit in two halves. The small ones still share, so they still feel each other. That is the price of not paying for a jar each.');
  }
  function fire(b, btn) {
    var left = T.filter(function (t) { return at[t.id] == null; });
    if (left.length) { m.say('Still on the bench: ' + names(left) + '. Pack every business first.'); return; }
    var r = b[2](); K.$$('.is-hit', wrap).forEach(function (x) { x.classList.remove('is-hit'); });
    m.read('Tenants hurt', r[0] + ' of 8', r[0] > 1 ? 'bad' : 'good'); m.say('<strong>' + b[0] + '.</strong> ' + r[1] + ' ' + r[2]);
  }
  function put(id, j) { if (j == null) delete at[id]; else at[id] = j; held = null; draw(); var t = T.find(function (x) { return x.id === id; }); if (j != null) { var over = sum(inJar(j)) > CAP; m.say(over ? '<strong>' + JARS[j].n + ' is over its limit.</strong> ' + (t.gb > CAP ? t.n + ' alone is bigger than a machine. You will have to shard inside this one tenant: use the switch below.' : 'Move somebody out. This is what happens when a small tenant grows.') : t.n + ' is in ' + JARS[j].n + '.'); } }
  function chip(t) {
    var b = el('button', { type: 'button', class: 'pk-t' + (held === t.id ? ' is-held' : ''), 'data-id': t.id, 'aria-pressed': String(held === t.id) }, [el('span', { text: t.n }), el('small', { text: C.size(t.gb) + (t.eu ? ', EU' : '') })]);
    b.style.setProperty('--c', Art.KINDS[[3, 4, 0, 2, 5, 1, 3, 5, 5][T.indexOf(t)]].c);
    return b;
  }
  function draw() {
    bench.innerHTML = shelf.innerHTML = '';
    var left = T.filter(function (t) { return at[t.id] == null; });
    left.forEach(function (t) { bench.append(chip(t)); }); if (!left.length) bench.append(el('p', { class: 'pk-done', text: 'All packed. Now try the bad days below.' }));
    JARS.forEach(function (j, i) {
      var list = inJar(i), gb = sum(list), box = el('div', { class: 'pk-jar' + (gb > CAP ? ' is-over' : ''), 'data-jar': i }), inside = el('div', { class: 'pk-in' });
      list.forEach(function (t) { inside.append(chip(t)); });
      var drop = el('button', { type: 'button', class: 'pk-put', 'data-jar': i, text: held ? 'Put it here' : j.n, 'aria-label': held ? 'Put ' + T.find(function (t) { return t.id === held; }).n + ' in ' + j.n + ', ' + j.where : j.n + ', ' + j.where });
      box.append(drop, el('span', { class: 'pk-w', text: j.where }), inside, el('div', { class: 'pk-lv', style: 'transform:scaleY(' + Math.min(1, gb / CAP) + ')' }), el('span', { class: 'pk-gb', text: C.size(gb) + ' of 1 TB' })); shelf.append(box);
    });
    m.read('Jars used', JARS.filter(function (j, i) { return inJar(i).length; }).length); 
  }
  // Drag with pen, finger or mouse. A press without movement counts as a tap.
  var ghost = null, from = null, x0, y0, moved;
  K.drag(wrap, {
    down: function (p) { var c = p.e.target.closest('.pk-t'); if (!c) return false; from = c; x0 = p.cx; y0 = p.cy; moved = false; },
    move: function (p) {
      if (!moved && Math.hypot(p.cx - x0, p.cy - y0) < 8) return;
      if (!moved) { moved = true; ghost = from.cloneNode(true); ghost.classList.add('pk-ghost'); ghost.style.width = from.offsetWidth + 'px'; document.body.append(ghost); from.classList.add('is-gone'); }
      ghost.style.transform = 'translate(' + (p.cx - from.offsetWidth / 2) + 'px,' + (p.cy - 26) + 'px)';
      var o = over(p); K.$$('.pk-jar', shelf).forEach(function (j) { j.classList.toggle('is-over-me', j === o); });
    },
    up: function (p, cancelled) {
      var id = from.dataset.id, was = moved; if (ghost) ghost.remove(); ghost = null; 
      if (was) { swallow = performance.now(); if (cancelled) { draw(); return; } var j = over(p), b = wrap.getBoundingClientRect(), onBench = p.cy < shelf.getBoundingClientRect().top; if (j) put(id, +j.dataset.jar); else if (onBench) put(id, null); else draw(); }
    }
  });
  function over(p) { var e = document.elementsFromPoint(p.cx, p.cy).map(function (x) { return x.closest && x.closest('.pk-jar'); }).filter(Boolean)[0]; return e || null; }
  var swallow = -1e9;
  wrap.addEventListener('click', function (e) {
    if (performance.now() - swallow < 80) return;
    // Pointer capture can retarget the click, so look up what is under the pointer.
    var hit = e.detail ? document.elementFromPoint(e.clientX, e.clientY) : e.target, c = hit && hit.closest('.pk-t'), j = hit && hit.closest('[data-jar]');
    if (c && !(held && held !== c.dataset.id && j)) { held = held === c.dataset.id ? null : c.dataset.id; var id = c.dataset.id; draw(); var again = K.$('[data-id="' + id + '"]', wrap); if (again) again.focus({ preventScroll: true }); m.say(held ? 'Holding ' + T.find(function (t) { return t.id === held; }).n + '. Now choose a jar.' : 'Put back down.'); }
    else if (j && held) { var k = +j.dataset.jar; put(held, k); K.$$('.pk-put', shelf)[k].focus({ preventScroll: true }); }
  });
  function reset() { at = {}; held = null; split = false; splitT.set(false); cells = false; cellT.set(false); make(); draw(); m.read('Tenants hurt', '--'); m.say('Eight businesses are waiting on the bench.'); }
  reset();
});
