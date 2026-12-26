/* Benches for tickets 9 to 11: broken equipment, shared causes, safety nets. */
(function (LT) {
  'use strict';
  var ui = LT.ui, S = LT.sim, el = ui.el, svg = ui.svg, lb = ui.label, C = LT.kitchen.C;

  /* ---------- 9: break the kitchen ---------- */
  ui.bench('burnerMap', function (b) {
    b.inner.classList.add('wide');
    var BASE = [['Order window', 'load balancer', 1, 1], ['Ticket printer', 'message queue', 1, 1], ['Burners', 'app servers', 3, 2], ['Fridge', 'database', 1, 1], ['Runner', 'email sender', 1, 1]];
    var st, spares, state = el('div', { cls: 'state', role: 'status' }), grid = el('div', { cls: 'stations' });
    b.stage.appendChild(state); b.stage.appendChild(grid);
    function reset() { st = BASE.map(function (q) { var u = []; for (var i = 0; i < q[2]; i++) u.push(true); return { name: q[0], soft: q[1], units: u, need: q[3] }; }); spares = 3; }
    function draw() {
      var open = S.serving(st), weak = S.weakSpots(st), broken = 0; grid.textContent = '';
      st.forEach(function (s, i) {
        var up = s.units.filter(Boolean).length, down = up < s.need, box = el('div', { cls: 'stn' + (down ? ' down' : '') }); broken += s.units.length - up;
        ui.add(box, [el('h4', {}, s.name), el('p', {}, 'In software: ' + s.soft + '. Needs ' + s.need + ' working.')]);
        var row = el('div', { cls: 'units' });
        s.units.forEach(function (on, j) { row.appendChild(el('button', { type: 'button', cls: 'unit' + (on ? '' : ' off'), 'aria-pressed': String(!on), 'aria-label': s.name + ' ' + (j + 1) + (on ? ', working. Break it' : ', broken. Mend it'), on: { click: function () { s.units[j] = !on; draw(); var x = grid.children[i].querySelectorAll('.unit')[j]; if (x) x.focus(); tell(s, !on); } } }, on ? 'OK' : 'Broken')); });
        box.appendChild(row); box.appendChild(el('p', {}, down ? 'Stopped.' : weak.indexOf(i) >= 0 ? 'No slack: lose one more and the shop shuts.' : 'Can lose ' + (up - s.need) + '.'));
        if (spares) box.appendChild(ui.button('Add a spare', function () { s.units.push(true); spares--; draw(); b.say(s.name + ' now has a stand-in. ' + (spares ? spares + ' left to place.' : 'That was the last spare. Try the chaos hour.')); }, 'quiet add'));
        grid.appendChild(box);
      });
      state.className = 'state' + (open ? '' : ' shut'); state.textContent = open ? (broken ? 'Open. ' + broken + (broken === 1 ? ' fault' : ' faults') + ' inside, and the guests have no idea.' : 'Open. Everything works.') : 'Shut. A fault has become a failure.';
      R1.set(String(weak.length), weak.length ? 'bad' : ''); R2.set(String(spares)); return open;
    }
    function tell(s, on) { b.say(on ? s.name + ' mended.' : S.serving(st) ? 'One of the ' + s.name.toLowerCase() + ' units is broken: a fault. The rest cover for it, so there is no failure.' : 'The ' + s.name.toLowerCase() + ' had nobody to cover for it. That makes it a single point of failure.'); }
    var hits = 0;
    function chaos(n) {
      st.forEach(function (s) { s.units = s.units.map(function () { return true; }); });
      var r = S.rng(Date.now() % 1e6), shut = 0, who = {}, i, k;
      for (i = 0; i < 100; i++) {
        var all = []; st.forEach(function (s, a) { s.units.forEach(function (u, j) { all.push([a, j]); }); }); var hit = [];
        for (k = 0; k < n; k++) hit.push(all.splice(Math.floor(r() * all.length), 1)[0]);
        hit.forEach(function (h) { st[h[0]].units[h[1]] = false; });
        if (!S.serving(st)) { shut++; hit.forEach(function (h) { var s = st[h[0]]; if (s.units.filter(Boolean).length < s.need) who[s.name] = (who[s.name] || 0) + 1; }); }
        hit.forEach(function (h) { st[h[0]].units[h[1]] = true; });
      }
      draw(); R3.set(100 - shut + ' of 100', shut ? 'bad' : ''); var w = Object.keys(who).sort(function (a, c) { return who[c] - who[a]; })[0]; hits++;
      b.say(!shut ? 'A hundred attacks and the shop never closed. ' + (n === 1 ? 'You tolerate any one fault. Now try two at a time.' : 'Any two faults at once, tolerated.') : 'The shop shut ' + shut + ' times, most often because of the ' + w.toLowerCase() + '. ' + (n === 2 ? 'Surviving any single fault does not mean surviving two. Always say how many.' : spares ? 'You still have spares.' : 'There are more weak spots than spares. Which one can your guests live without?'));
    }
    var R1 = ui.readout('Stations with no slack'), R2 = ui.readout('Spares left'), R3 = ui.readout('Chaos rounds survived'); R3.set('?'); b.outs(R1, R2, R3);
    b.actions(ui.button('Chaos hour: break one thing, 100 times', function () { chaos(1); }), ui.button('Break two at once', function () { chaos(2); }), ui.button('Reset', function () { reset(); draw(); R3.set('?'); b.say('Tap a piece to break it.'); }, 'quiet'));
    reset(); draw(); b.say('Tap a piece to break it.');
  });

  ui.bench('burnerNights', function (b) { b.stage.dataset.low = 290;
    var shared = 0, bottle = false;
    function run() {
      var r = S.rng(99), p = 0.04, ps = p * shared / 100, pi = p * (1 - shared / 100) / (1 - ps || 1), n = 200000, dark = 0;
      for (var i = 0; i < n; i++) { var s = ps && r() < ps, a = s || r() < pi, c = s || r() < pi, d = bottle ? r() < p : (s || r() < pi); if (a && c && d) dark++; }
      return dark / 2;
    }
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 290 : 320; }, function (s, W, H) {
      var d = run(), rows = [['One burner', 4000, C['steel-d']], ['Three burners, nothing in common', 6.4, C.onion], ['Your three burners', d, C.broth]], L = 14, max = Math.log10(4000), rh = (H - 20) / 3;
      rows.forEach(function (q, i) {
        var y = 14 + i * rh, len = q[1] < 1 ? 4 : Math.max(6, (Math.log10(q[1]) + 0.1) / (max + 0.1) * (W - 2 * L)); s.appendChild(lb(L, y + 18, q[0], { c: 'big', s: 19 })); s.appendChild(svg('rect', { x: L, y: y + 28, width: len, height: 26, fill: q[2], stroke: C.ink, 'stroke-width': 2 }));
        s.appendChild(lb(L, y + 74, 'dark on about ' + ui.trim(q[1], q[1] < 20 ? 1 : 0) + ' nights in 100,000', { s: 15 }));
      });
      R1.set(ui.trim(d, d < 20 ? 1 : 0), d > 100 ? 'bad' : ''); R2.set(d < 9 ? 'as hoped' : ui.trim(d / 6.4, 0) + '× worse', d > 60 ? 'bad' : '');
      b.say(shared === 0 ? 'With separate causes, all three fail together on 0.04 × 0.04 × 0.04 of nights. That is the sum on the sales brochure. Now let them share some.' : bottle ? 'One burner on bottled gas no longer goes out with the others. Variety beats quantity.' : 'If just ' + shared + '% of outages come from the shared pipe, that pipe now causes nearly all the dark nights. A fourth burner on the same pipe would not help.');
    }, 'Bars on a logarithmic scale comparing dark nights');
    var R1 = ui.readout('Dark nights in 100,000'), R2 = ui.readout('Compared with the simple sum'); b.outs(R1, R2);
    var a = ui.slider({ label: 'Outages caused by something shared', min: 0, max: 60, value: 0, fmt: function (v) { return v + '%'; }, on: function (v) { shared = v; P.draw(); } }), t = ui.toggle({ label: 'Run one burner on bottled gas', hint: 'Like putting a copy in another building', on: function (v) { bottle = v; P.draw(); } }); b.control(a, t);
    b.actions(ui.button('Reset', function () { shared = 0; bottle = false; a.set(0); t.set(false); P.draw(); }, 'quiet'));
  });

  /* ---------- 10: fleets and cascades ---------- */
  ui.bench('recipeFleet', function (b) {
    var v = { srv: 2000, hdd: 6000, ssd: 3000 }, body = el('tbody'), last = '';
    b.stage.appendChild(el('table', { cls: 'ledger' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'What goes wrong'), el('th', { scope: 'col' }, 'Expect one every'))), body));
    function span(perYear) { if (perYear <= 0) return 'never'; var d = 365 / perYear; return d > 730 ? ui.trim(d / 365, 0) + ' years' : d > 60 ? ui.trim(d / 30.4, 0) + ' months' : d >= 2 ? ui.trim(d, 0) + ' days' : d * 24 >= 2 ? ui.trim(d * 24, 0) + ' hours' : ui.trim(d * 1440, 0) + ' minutes'; }
    function draw() {
      body.textContent = '';
      [['A spinning disk dies', '3.5% a year each, middle of the 2 to 5% range', v.hdd * 0.035], ['An SSD dies', '0.75% a year each, middle of the 0.5 to 1% range', v.ssd * 0.0075], ['An SSD returns data it cannot repair', 'about once a year per drive', v.ssd], ['A server hits a memory error it cannot correct', 'just over 1% of servers a year', v.srv * 0.0115]].forEach(function (q) { body.appendChild(el('tr', {}, el('td', {}, el('b', {}, q[0]), el('br'), q[1]), el('td', {}, span(q[2])))); });
      var bad = v.srv / 1000; body.appendChild(el('tr', {}, el('td', {}, el('b', {}, 'Servers with a core that sometimes miscalculates'), el('br'), 'about 1 in 1,000, present all the time'), el('td', {}, bad < 1 ? 'probably none' : 'about ' + ui.trim(bad, 0))));
      var y = v.hdd * 0.035 + v.ssd * 0.0075 + v.srv * 0.0115, t = y < 1 ? 'At this size a hardware fault is a story you tell once. Have backups, and a way to replace a machine.' : y < 52 ? 'A few surprises a year. Write down what to do, because nobody will remember from last time.' : 'Something physical breaks ' + (y > 365 ? 'several times a day' : 'every week') + '. Repairs must be routine, and no single machine may matter.'; if (t !== last) { last = t; b.say(t); }
    }
    function log(key, label, hi) { var c = ui.slider({ label: label, min: 0, max: Math.log10(hi), step: 0.02, value: Math.log10(v[key]), fmt: function (x) { return ui.trim(Number(Math.pow(10, x).toPrecision(2)), 0); }, on: function (x) { v[key] = Number(Math.pow(10, x).toPrecision(2)); draw(); } }); return c; }
    b.control(log('srv', 'Servers', 50000), log('hdd', 'Spinning disks', 200000), log('ssd', 'SSDs', 100000)); b.actions(b.fresh()); draw();
  });

  ui.bench('recipeCascade', function (b) {
    var load = 420, shed = false, split = false, up = [1, 1, 1, 1, 1, 1], drop = 0, timer = 0, busy = false;
    function each() { var n = up.filter(Boolean).length; if (!n) return 0; var e = load / n; drop = 0; if (shed && e > 100) { drop = load - n * 100; e = 100; } return e; }
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 300 : 340; }, function (s, W, H) {
      var e = each(), bw = (W - 20) / 6, base = H - 50, tall = H - 100; function h(v) { return Math.min(1.35, v / 100) / 1.35 * tall; }
      up.forEach(function (u, i) {
        var x = 10 + i * bw + 5, w = bw - 10; s.appendChild(svg('rect', { x: x, y: base - tall, width: w, height: tall, fill: '#EEF5F1' }));
        if (u) s.appendChild(svg('rect', { x: x, y: base - h(e), width: w, height: h(e), fill: e > 100 ? C.broth : C.onion })); else s.appendChild(svg('path', { d: 'M' + (x + w * 0.25) + ' ' + (base - tall * 0.6) + 'l' + w * 0.5 + ' ' + w * 0.5 + 'M' + (x + w * 0.75) + ' ' + (base - tall * 0.6) + 'l' + -w * 0.5 + ' ' + w * 0.5, stroke: C.broth, 'stroke-width': 8, 'stroke-linecap': 'round' }));
        s.appendChild(lb(x + w / 2, base - tall - 12, u ? ui.trim(e, 0) + '%' : 'down', { a: 'middle', c: 'big', s: 19 })); s.appendChild(lb(x + w / 2, H - 26, 'Kitchen ' + (i + 1), { a: 'middle', s: W < 560 ? 12 : 15 }));
        if (W >= 440) s.appendChild(lb(x + w / 2, H - 8, split && i > 2 ? 'old card' : 'new card', { a: 'middle', c: 'm', s: 13 }));
      });
      s.appendChild(svg('line', { x1: 6, x2: W - 6, y1: base - h(100), y2: base - h(100), stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '9 6' }));
      R1.set(String(up.filter(Boolean).length) + ' of 6', up.filter(Boolean).length < 4 ? 'bad' : ''); R2.set(ui.trim(e, 0) + '%', e > 100 ? 'bad' : ''); R3.set(up.some(Boolean) ? ui.trim(drop / load * 100, 0) + '%' : '100%', drop || !up.some(Boolean) ? 'bad' : '');
    }, 'Six kitchens and the share of its capacity each is using');
    function spread() {
      busy = true; P.draw(); var e = each(), n = up.filter(Boolean).length;
      if (!n) { busy = false; b.say('All six are down. Each loss overloaded the kitchens that were left, until none were: a cascading failure. Start with a lower crowd, or let kitchens refuse guests.'); return; }
      if (e <= 100) { busy = false; b.say(drop ? n + (n === 1 ? ' kitchen survives' : ' kitchens survive') + ' by turning away ' + ui.trim(drop / load * 100, 0) + '% of guests. Some unhappy people, and no collapse.' : 'It held. ' + n + ' kitchens carry the crowd at ' + ui.trim(e, 0) + '% each. That spare room was not waste.'); return; }
      b.say('The guests walk on, and each remaining kitchen would need ' + ui.trim(e, 0) + '% of what it can do.'); timer = setTimeout(function () { up[up.indexOf(1)] = 0; spread(); }, ui.still.matches ? 0 : 750);
    }
    function reset(t) { clearTimeout(timer); busy = false; up = [1, 1, 1, 1, 1, 1]; P.draw(); b.say(t || 'Six kitchens, all well. The dashed line is the most each can do.'); }
    var R1 = ui.readout('Kitchens open'), R2 = ui.readout('Load on each'), R3 = ui.readout('Guests turned away'); b.outs(R1, R2, R3);
    var a = ui.slider({ label: 'Total crowd, in kitchens’ worth', min: 200, max: 580, step: 10, value: 420, fmt: function (v) { return ui.trim(v / 100, 1); }, on: function (v) { load = v; reset(); } }), c = ui.toggle({ label: 'Refuse guests when full', hint: 'Load shedding', on: function (v) { shed = v; reset(); } }), d = ui.toggle({ label: 'Keep three kitchens on the old card', hint: 'A slow rollout: two versions side by side', on: function (v) { split = v; reset(); } }); b.control(a, c, d);
    b.actions(ui.button('Lose one kitchen', function () { reset(); up[0] = 0; spread(); }), ui.button('Hit the bug on the new card', function () { reset(); for (var i = 0; i < (split ? 3 : 6); i++) up[i] = 0; if (!split) { P.draw(); b.say('Every kitchen follows the same card, so all six stop in the same minute. Six copies gave no protection at all.'); } else spread(); }), ui.button('Reset', function () { load = 420; shed = split = false; a.set(420); c.set(false); d.set(false); reset(); }, 'quiet'));
    reset(); return { draw: function () { if (!busy) P.draw(); } };
  });

  /* ---------- 11: people ---------- */
  ui.bench('handsReport', function (b) {
    b.inner.classList.add('wide');
    var CARDS = [['The price screen accepted 0 without asking “are you sure?”', 1, 'It was easy to do by accident. Anyone could have done it, and you can fix the screen.'], ['The new list went to all six branches at the same second.', 1, 'With one branch first, five would never have noticed.'], ['No alarm covers “bowls sold for nothing”, so it took over two hours to spot.', 1, 'The damage grew with every minute nobody knew.'], ['Dario must be more careful with prices.', 0, 'He probably will be. The next person, on their first late shift, will not. And next time people will tell you less.'], ['The price system is old and should be rebuilt from scratch.', 0, 'A large, satisfying answer to a different question. The new one could accept 0 too.'], ['Price changes should need three signatures.', 0, 'It slows every change, and the third signature will soon be a reflex. Make the safe way the easy way.']];
    var chosen = [], done = false, grid = el('div', { cls: 'grid shop-items six' }), btns = [];
    b.stage.appendChild(grid); var order = [3, 0, 4, 2, 5, 1];
    order.forEach(function (k) { var x = el('button', { type: 'button', cls: 'pick', 'aria-pressed': 'false' }, CARDS[k][0]); x.addEventListener('click', function () { if (done) return; var i = chosen.indexOf(k); if (i >= 0) chosen.splice(i, 1); else if (chosen.length < 3) chosen.push(k); else { b.refuse('Three at most. Take one off first.'); return; } paint(); }); btns.push([x, k]); grid.appendChild(x); });
    function paint() { btns.forEach(function (q) { q[0].setAttribute('aria-pressed', String(chosen.indexOf(q[1]) >= 0)); }); file.disabled = chosen.length !== 3; b.say(chosen.length + ' of 3 chosen.'); }
    var file = ui.button('File the report', function () {
      done = true; file.disabled = true; var good = chosen.filter(function (k) { return CARDS[k][1]; }).length;
      btns.forEach(function (q) { q[0].textContent = ''; ui.add(q[0], [el('b', {}, (CARDS[q[1]][1] ? 'Useful: ' : 'Dead end: ') + CARDS[q[1]][0]), CARDS[q[1]][2]]); q[0].disabled = true; });
      b.say(good === 3 ? 'All three point at something you can change: easy to do, spread at once, slow to notice.' : good + ' of 3 useful. The dead ends either blame a person or swap a small gap for a huge project. Each note says why.');
    });
    b.actions(file, ui.button('Start again', function () { chosen = []; done = false; btns.forEach(function (q) { q[0].disabled = false; q[0].textContent = CARDS[q[1]][0]; }); paint(); }, 'quiet')); paint();
  });

  var NETS = [['tests', 'Thorough tests', 'Stop 45% of bad changes before they leave'], ['random', 'Tests with random inputs', 'Property testing: stops 25% of what is left'], ['design', 'A screen that discourages mistakes', 'One third fewer bad changes'], ['slow', 'One branch first, then the rest', 'Gradual rollout: 5%, then 25%, then all'], ['alarm', 'Clear monitoring', 'Noticed in about 12 minutes, not 120'], ['undo', 'One-button undo', 'Rollback in 4 minutes, not 45 of digging']];
  function trouble(h) {
    var r = S.rng(17), sum = 0, bad = 0;
    for (var i = 0; i < 6000; i++) {
      var a = r(), t = r(), p = r(), d = S.expo(r, h.alarm ? 12 : 120), fix = S.expo(r, h.undo ? 4 : 45);
      if (a > 0.2 * (h.design ? 0.67 : 1)) continue; if (h.tests && t < 0.45) continue; if (h.random && p < 0.25) continue;
      bad++; var T = d + fix; sum += h.slow ? 0.05 * Math.min(T, 30) + 0.25 * Math.max(0, Math.min(T, 60) - 30) + Math.max(0, T - 60) : T;
    }
    return { min: sum / 150, bad: bad / 150 };
  }
  LT.trouble = trouble;
  ui.bench('handsRollout', function (b) {
    var has = [], grid = el('div', { cls: 'grid shop-items six' }), btns = [], all = null, bar = el('div'), base = trouble({});
    b.stage.appendChild(bar); b.stage.appendChild(grid);
    var P = ui.plot(bar, function () { return 116; }, function (s, W) { var r = trouble(set(has)); [['No nets', base.min, C['steel-d']], ['With yours', r.min, C.onion]].forEach(function (q, i) { var y = 14 + i * 50; s.appendChild(lb(16, y + 14, q[0] + ': ' + ui.trim(q[1], 0) + ' minutes of trouble', { s: 16 })); s.appendChild(svg('rect', { x: 16, y: y + 21, width: Math.max(4, q[1] / base.min * (W - 32)), height: 18, fill: q[2], stroke: C.ink, 'stroke-width': 1.5 })); }); });
    function set(l) { var o = {}; l.forEach(function (k) { o[k] = 1; }); return o; }
    function every() { if (all) return all; all = []; for (var i = 0; i < 6; i++) for (var j = i + 1; j < 6; j++) for (var k = j + 1; k < 6; k++) { var l = [NETS[i][0], NETS[j][0], NETS[k][0]]; all.push([l, trouble(set(l)).min]); } all.sort(function (a, c) { return a[1] - c[1]; }); return all; }
    function draw() {
      btns.forEach(function (q) { q[0].setAttribute('aria-pressed', String(has.indexOf(q[1]) >= 0)); }); P.draw(); var r = trouble(set(has)); R1.set(ui.trim(r.bad, 1)); R2.set(ui.trim(r.min, 0), r.min > 300 ? 'bad' : '');
      if (has.length < 3) { b.say(has.length ? 3 - has.length + ' more to choose.' : 'Pick three. Trouble is counted as minutes with the whole shop affected.'); R3.set('?'); return; }
      var rank = every().findIndex(function (q) { return q[0].every(function (k) { return has.indexOf(k) >= 0; }); }) + 1; R3.set(rank + ' of 20');
      b.say(rank === 1 ? 'The best of all twenty sets. It does not prevent the most mistakes. It keeps them small, noticed and easy to undo.' : rank < 6 ? 'A strong set. Prevention and recovery each do part of the job. Only ' + (rank - 1) + (rank === 2 ? ' set does' : ' sets do') + ' better.' : 'Mistakes still slip through, and then they are ' + (has.indexOf('alarm') < 0 ? 'slow to notice' : has.indexOf('undo') < 0 ? 'slow to undo' : 'everywhere at once') + '. Think about what happens after a bad change gets out.');
    }
    NETS.forEach(function (n) { var x = el('button', { type: 'button', cls: 'pick', 'aria-pressed': 'false' }, el('b', {}, n[1]), n[2]); x.addEventListener('click', function () { var i = has.indexOf(n[0]); if (i >= 0) has.splice(i, 1); else if (has.length < 3) has.push(n[0]); else { b.refuse('You can afford three. Put one back first.'); return; } draw(); }); btns.push([x, n[0]]); grid.appendChild(x); });
    var R1 = ui.readout('Bad changes that reach guests'), R2 = ui.readout('Minutes of trouble'), R3 = ui.readout('Rank of your set'); b.outs(R1, R2, R3);
    b.actions(ui.button('Put them all back', function () { has = []; draw(); }, 'quiet')); draw();
    b.stage.appendChild(el('p', { style: 'padding:0 16px 14px;font-size:1rem' }, 'The percentages and minutes are assumptions, chosen to be plausible. The results come from simulating thousands of changes.'));
  });
})(window.LT);
