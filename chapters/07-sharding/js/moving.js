/* Station 8: five schemes race, rendezvous scores by hand, and the loop of slices. */
(function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, L = 'ABCDEFGHIJ';

  App.add('s8', '#m-race', function (sel) {
    var KEYS = 6000, keys = [], hs = [], from = 4, to = 5, memo = {}, SHOW = 40;
    for (var i = 0; i < KEYS; i++) { keys.push('user:' + (i * 7 + 13)); hs.push(C.hash(keys[i])); }
    function ids(n) { return Array.from({ length: n }, function (_, x) { return x; }); }
    function fixed(n, a) { // grow or shrink the table step by step from the starting size, as a real cluster would
      var t = null, x = a; for (t = C.assign(null, 60, ids(a).map(w)); x !== n;) { x += n > x ? 1 : -1; t = C.assign(t, 60, ids(x).map(w)); } return t; }
    function w(id) { return { id: id, weight: 1 }; }
    var LANES = [
      { n: 'Hash % racks', f: function (n) { return function (h) { return h % n; }; } },
      { n: '60 fixed jars', f: function (n, a) { var t = fixed(n, a); return function (h) { return t[h % 60]; }; } },
      { n: 'Loop, 16 slices each', f: function (n) { var r = C.ring(ids(n), 16, 1); return function (h) { return C.ringFind(r, h); }; } },
      { n: 'Highest score wins', f: function (n) { var x = ids(n); return function (h, k) { return C.rendezvous(k, x); }; } },
      { n: 'Jump hash', f: function (n) { return function (h) { return C.jump(h, n); }; } }];
    var m = K.machine(sel, { name: 'The moving-day race', first: true, reset: function () { from = 4; to = 5; a.set(4); b.set(5); run(); }, how: 'All five lanes carry the same 6,000 keys. Change the number of racks and compare how much has to move. The dark line is the least possible.', wide: true, legend: 'Tiles show a few of the keys. The letter is the rack each one ends on, and raised tiles have moved.' });
    var floor = el('div', { class: 'rc' }); m.stage.append(floor);
    var a = K.step({ label: 'Racks before', min: 2, max: 9, value: 4, on: function (v) { from = v; run(); } }), b = K.step({ label: 'Racks after', min: 2, max: 9, value: 5, on: function (v) { to = v; run(); } });
    m.add(a, b);
    var rows = LANES.map(function (l) {
      var bar = el('div', { class: 'rc-fill' }), mark = el('div', { class: 'rc-min' }), pct = el('strong', { class: 'rc-pct' }), bal = el('span', { class: 'rc-bal' }), tiles = el('div', { class: 'rc-tiles', 'aria-hidden': 'true' });
      floor.append(el('div', { class: 'rc-lane' }, [el('p', { class: 'rc-n', text: l.n }), el('div', { class: 'rc-bar' }, [bar, mark]), pct, bal, tiles])); return { bar: bar, mark: mark, pct: pct, bal: bal, tiles: tiles };
    });
    function run() {
      var least = Math.abs(to - from) / Math.max(to, from), res = LANES.map(function (l) {
        var f = l.f(from, from), t = l.f(to, from), c = ids(to).map(function () { return 0; }), mv = 0, tiles = [];
        for (var i = 0; i < KEYS; i++) { var x = f(hs[i], keys[i]), y = t(hs[i], keys[i]); if (x !== y) mv++; c[y]++; if (i < SHOW) tiles.push([y, x !== y]); }
        return { moved: mv / KEYS, ratio: C.load(c).ratio, tiles: tiles };
      });
      res.forEach(function (r, i) {
        var u = rows[i]; u.bar.style.transform = 'scaleX(' + r.moved + ')'; u.bar.classList.toggle('is-far', r.moved > least * 1.5 + 0.02); u.mark.style.left = least * 100 + '%'; u.pct.textContent = C.pct(r.moved) + ' moved'; u.bal.textContent = 'fullest rack ' + (r.ratio < 1.005 ? 'exactly fair' : Math.round((r.ratio - 1) * 100) + '% over fair');
        u.tiles.innerHTML = ''; r.tiles.forEach(function (t) { var s = el('i', { class: t[1] ? 'is-moved' : '', text: L[t[0]] }); s.style.background = ['#FFC1D9', '#BFE0FF', '#D9F2A6', '#FFE27A', '#FFD0A6', '#C4F1E0', '#E3D2F4', '#FFFFFF', '#F7B7AE'][t[0]]; u.tiles.append(s); });
      });
      m.read('Least possible', C.pct(least)); m.read('Hash % racks moves', C.pct(res[0].moved), res[0].moved > least * 1.5 + 0.02 ? 'bad' : 'good'); m.read('The other four, at most', C.pct(Math.max.apply(null, res.slice(1).map(function (r) { return r.moved; }))));
      m.say(from === to ? 'Nothing changed, so nothing moves. Pick different numbers.' : (to % from === 0 || from % to === 0) && res[0].moved < least * 1.2 ? 'You ' + (to > from ? 'multiplied' : 'divided') + ' the cluster by a whole number, the one case where % racks behaves.' : 'Four lanes stay near the line. <strong>Hash % racks moved about ' + (res[0].moved / least).toFixed(1) + ' times what it had to.</strong> The loop is a bit off because its slices are random. More slices would fix that.');
    }
    run();
  });

  App.add('s8', '#m-score', function (sel) {
    var N = 'ABCDEF', key = 'mochi-7', on = [1, 1, 1, 1, 0, 0], many = [], before = null;
    for (var i = 0; i < 1000; i++) many.push('item-' + i);
    var m = K.machine(sel, { name: 'Score board', wide: true, reset: function () { on = [1, 1, 1, 1, 0, 0]; key = input.value = 'mochi-7'; before = null; draw(); m.say('Four racks have a score for this key. The highest keeps it.'); }, how: 'Type a few keys and see who wins. Then let rack E join: does your key move? Take out the winner and see who is next.', legend: 'Scores are real hashes of "key@rack", scaled to run from 0 to 999. Each time the racks change, 1,000 other keys are placed again and counted.' });
    var rows = el('div', { class: 'sb' }); m.stage.append(rows);
    var input = el('input', { type: 'text', value: key, maxlength: 20, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', oninput: function () { key = input.value || ' '; before = null; draw(); m.say('Rack ' + N[winner(key)] + ' has the highest score for this key.'); } });
    m.add(el('label', { class: 'field' }, ['Key', input]));
    function ids() { return on.map(function (x, r) { return x ? r : -1; }).filter(function (r) { return r >= 0; }); }
    function winner(k) { return C.rendezvous(k, ids()); }
    function score(r) { return Math.floor(C.hash(key + '@' + r, 97) / C.SPACE * 1000); }
    function flip(r) {
      if (on[r] && ids().length < 3) { m.say('Two racks is the minimum here. Put another one back first.'); return; }
      var was = many.map(winner), old = winner(key); on[r] = on[r] ? 0 : 1;
      var now = many.map(winner), moved = 0, wrong = 0;
      now.forEach(function (x, i) { if (x !== was[i]) { moved++; if (on[r] ? x !== r : was[i] !== r) wrong++; } });
      before = { moved: moved, wrong: wrong }; draw(); K.$$('.btn', rows)[r].focus({ preventScroll: true });
      var me = winner(key), text = on[r]
        ? 'Rack ' + N[r] + ' joined. ' + (me === r ? '<strong>Your key moved to it</strong>, because its score beats all the others.' : 'Your key stays on rack ' + N[me] + ', whose score is still the highest.')
        : 'Rack ' + N[r] + ' left. ' + (old === r ? '<strong>Your key moved to rack ' + N[me] + '</strong>, its second choice.' : 'Your key was not on it, so it stays on rack ' + N[me] + '.');
      m.say(text + ' Of 1,000 other keys, ' + moved + ' moved, all of them ' + (on[r] ? 'to the newcomer.' : 'away from the rack that left.'));
    }
    function draw() {
      var win = winner(key); rows.innerHTML = '';
      N.split('').forEach(function (n, r) {
        var s = score(r), bar = el('i'), b = K.btn(on[r] ? 'Take out' : r > 3 && !on[r] ? 'Join' : 'Put back', function () { flip(r); }, 'btn--plain'); b.setAttribute('aria-label', b.textContent + ' rack ' + n);
        bar.style.transform = 'scaleX(' + (on[r] ? s / 999 : 0) + ')';
        rows.append(el('div', { class: 'sb-r' + (on[r] ? '' : ' is-off') + (r === win ? ' is-win' : '') }, [el('strong', { text: 'Rack ' + n }), el('span', { class: 'sb-b' }, [bar]), el('span', { class: 'sb-n', text: on[r] ? s : 'out' }), el('span', { class: 'sb-w', text: r === win ? 'keeps the key' : '' }), b]));
      });
      m.read('Racks', ids().length); m.read('1,000 other keys: moved', before ? before.moved : '--'); m.read('Moved between racks that stayed', before ? before.wrong : '--', before ? 'good' : '');
    }
    draw(); m.say('Four racks have a score for this key. The highest keeps it.');
  });

  App.add('s8', '#m-loop', function (sel) {
    var per = 1, nodes, next, seed, g, W = 0, H = 0, moved = [], COL = ['#FF6FAE', '#2B73FF', '#7CCB0A', '#FF8B1F', '#19C39E', '#FFD22E', '#B98CE8', '#EA1F4F', '#8A6A50'];
    var m = K.machine(sel, { name: 'The loop belt', pin: true, reset: reset, how: 'Add a rack and see the outer band: that is what moved. Now raise the slices per rack and reshuffle a few times. When do the shares even out?', legend: 'Going round the loop covers every hash value once. Each key belongs to the slice it falls in. The letter names the rack.' });
    var cv = K.canvas('stage-c loop-c', 'A ring of coloured slices, each belonging to a rack'), box = el('div', { class: 'loop' }), bars = el('div', { class: 'loop-b' }); box.append(cv, bars); m.stage.append(box);
    var seg = K.seg({ label: 'Slices per rack', cls: 'span', value: 1, options: [1, 3, 16, 256].map(function (v) { return { v: v, t: String(v) }; }), on: function (v) { per = v; moved = []; draw(); say(); } });
    m.add(seg, el('div', { class: 'btns span' }, [K.btn('Add a rack', function () { if (nodes.length < 9) change(function () { nodes.push(next++); }, 'joined'); else m.say('Nine racks is all this loop has room for.'); }), K.btn('Remove a rack', function () { if (nodes.length > 2) change(function () { nodes.splice(1, 1); }, 'left'); else m.say('Two racks is the minimum here.'); }), K.btn('Reshuffle the edges', function () { seed++; moved = []; draw(); say(); }, 'btn--plain')]));
    function toks(list) { return C.ring(list, per, seed); }
    function reset() { per = 1; seg.set(1); nodes = [0, 1, 2]; next = 3; seed = 4; moved = []; draw(); say(); m.read('Moved last time', '--'); }
    function say() { var r = worst(); m.say(r > 1.5 ? '<strong>Lopsided.</strong> The fullest rack holds ' + r.toFixed(1) + ' times its fair share. ' + (per < 16 ? 'With so few random slices that is just luck. Raise the number.' : '') : r > 1.12 ? 'Better. The fullest rack is ' + Math.round((r - 1) * 100) + '% over fair.' : 'Nearly even: ' + Math.round((r - 1) * 100) + '% over fair at worst. Many small random pieces add up to about the same for everyone.'); }
    function worst() { var s = C.ringShares(toks(nodes)), v = nodes.map(function (n) { return s[n] || 0; }); return Math.max.apply(null, v) * nodes.length; }
    function change(fn, how) {
      var a = toks(nodes), was = nodes.slice(); fn(); var b = toks(nodes), edges = a.concat(b).map(function (t) { return t.at; }).sort(function (x, y) { return x - y; }), sum = 0; moved = [];
      edges.forEach(function (e, i) { var prev = i ? edges[i - 1] : edges[edges.length - 1] - C.SPACE; if (e === prev) return; if (C.ringFind(a, e) !== C.ringFind(b, e)) { sum += (e - prev) / C.SPACE; moved.push([prev, e, C.ringFind(b, e)]); } });
      var givers = {}; moved.forEach(function (q) { givers[how === 'joined' ? C.ringFind(a, q[1]) : q[2]] = 1; }); var gv = Object.keys(givers).length;
      draw(); m.read('Moved last time', C.pct(sum, 1)); m.say(how === 'joined' ? 'Rack ' + L[nodes[nodes.length - 1] % 10] + ' took ' + C.pct(sum) + ' of the loop, from ' + gv + ' of the ' + was.length + ' others. A fair share is ' + C.pct(1 / nodes.length) + '. ' + (gv < was.length ? 'The rest gave nothing, which is quick but uneven.' : 'Everybody gave a little.') : 'Its ' + C.pct(sum) + ' went to ' + gv + ' of the remaining racks. ' + (gv === 1 ? '<strong>One neighbour got all of it.</strong> With more slices the extra load would be shared.' : 'The load of a lost rack is spread.'));
    }
    function draw() {
      var t = toks(nodes), s = C.ringShares(t); m.read('Fullest rack', worst().toFixed(2) + ' x fair', worst() > 1.5 ? 'bad' : worst() < 1.13 ? 'good' : '');
      bars.innerHTML = ''; nodes.forEach(function (n) { var v = s[n] || 0, f = el('i'); f.style.transform = 'scaleX(' + Math.min(1, v) + ')'; f.style.background = COL[n % 9]; bars.append(el('div', {}, [el('strong', { text: L[n % 10] }), el('span', { class: 'loop-bar' }, [f]), el('span', { text: C.pct(v) })])); });
      if (!W) return; g.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 20, wide = R * 0.36, A = function (h) { return h / C.SPACE * Math.PI * 2 - Math.PI / 2; };
      t.forEach(function (k, i) { var p = i ? t[i - 1].at : t[t.length - 1].at - C.SPACE, a = A(p), b = A(k.at); g.beginPath(); g.arc(cx, cy, R - wide / 2, a, b); g.strokeStyle = COL[k.node % 9]; g.lineWidth = wide; g.stroke();
        if (per < 100) { g.beginPath(); g.moveTo(cx + Math.cos(b) * (R - wide), cy + Math.sin(b) * (R - wide)); g.lineTo(cx + Math.cos(b) * R, cy + Math.sin(b) * R); g.strokeStyle = '#fff'; g.lineWidth = per > 4 ? 1.5 : 4; g.stroke(); }
        if ((b - a) * (R - wide / 2) > 24) { var q = (a + b) / 2, x = cx + Math.cos(q) * (R - wide / 2), y = cy + Math.sin(q) * (R - wide / 2); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = Art.INK; g.font = '800 15px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L[k.node % 10], x, y + 1); g.textBaseline = 'alphabetic'; } });
      moved.forEach(function (q) { g.beginPath(); g.arc(cx, cy, R + 9, A(q[0]), Math.max(A(q[1]), A(q[0]) + 0.004)); g.strokeStyle = Art.INK; g.lineWidth = 9; g.stroke(); });
      g.fillStyle = Art.INK; g.textAlign = 'center'; g.font = '800 ' + Math.max(15, R * 0.15) + 'px "M PLUS Rounded 1c",sans-serif'; g.fillText(nodes.length + ' racks', cx, cy - 2); g.font = '700 ' + Math.max(13, R * 0.1) + 'px "M PLUS Rounded 1c",sans-serif'; g.fillText(nodes.length * per + ' slices', cx, cy + R * 0.16 + 4);
    }
    g = cv.getContext('2d'); reset(); Art.fit(cv, function (w, h) { W = w; H = h; draw(); });
  });
})();
