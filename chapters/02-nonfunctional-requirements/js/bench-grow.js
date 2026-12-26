/* Benches for tickets 12 to 15: growth, upkeep, and festival night. */
(function (LT) {
  'use strict';
  var ui = LT.ui, S = LT.sim, el = ui.el, svg = ui.svg, lb = ui.label, w = ui.w, dur = ui.dur, C = LT.kitchen.C;

  /* ---------- 12: growth ---------- */
  ui.bench('scaleCrowd', function (b) {
    var sq = 0, L = [1, 2, 4, 8, 16], need = [], cap = 48;
    function calc() { need = L.map(function (k) { return S.cooksNeeded(k * 0.75, 2, sq / 100, 9, 5, cap); }); }
    calc();
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 330 : 400; }, function (s, W, H) {
      var bw = (W - 24) / 5, base = H - 58, tall = base - 50; function h(n) { return Math.min(1, n / cap) * tall; }
      L.forEach(function (k, i) {
        var x = 12 + i * bw, n = need[i], lin = need[0] * k; s.appendChild(lb(x + bw / 2, H - 34, k === 1 ? 'today' : k + '×', { a: 'middle', c: 'big', s: 20 }));
        s.appendChild(lb(x + bw / 2, H - 12, W < 560 ? '' : ui.rate(k * 0.75), { a: 'middle', c: 'm', s: 13 }));
        if (lin <= cap && n && n < lin) s.appendChild(svg('line', { x1: x + 2, x2: x + bw - 2, y1: base - h(lin), y2: base - h(lin), stroke: C.ink, 'stroke-width': 4, 'stroke-dasharray': '3 6' }));
        if (n) { s.appendChild(svg('rect', { x: x + 8, y: base - h(n), width: bw - 16, height: h(n), fill: n > lin ? C.broth : C.onion, stroke: C.ink, 'stroke-width': 2 })); var top = base - h(n) - 10, dash = base - h(lin); if (n < lin && lin <= cap && dash > top - 24 && dash < top + 6) top = dash - 9; s.appendChild(lb(x + bw / 2, top, String(n), { a: 'middle', c: 'big h', s: 24 })); }
        if (lin <= cap && n && n >= lin) s.appendChild(svg('line', { x1: x + 2, x2: x + bw - 2, y1: base - h(lin), y2: base - h(lin), stroke: C.yolk, 'stroke-width': 5, 'stroke-dasharray': '3 6' }));
        if (!n) { s.appendChild(svg('rect', { x: x + 8, y: 50, width: bw - 16, height: tall, fill: '#F8DEDA', stroke: C.broth, 'stroke-width': 3, 'stroke-dasharray': '8 6' })); s.appendChild(lb(x + bw / 2, 82, 'no', { a: 'middle', c: 'big', s: 22 })); s.appendChild(lb(x + bw / 2, 106, 'number', { a: 'middle', s: 14 })); s.appendChild(lb(x + bw / 2, 124, 'works', { a: 'middle', s: 14 })); }
      });
      s.appendChild(svg('line', { x1: 8, x2: W - 8, y1: base, y2: base, stroke: C.ink, 'stroke-width': 4 })); s.appendChild(lb(12, 24, w('Cooks needed to keep the promise', 'Workers needed to keep the p99'), { c: 'big', s: 19 }));
      var last = need[4], mid = need[2]; R1.set(String(need[0])); R2.set(last ? String(last) : 'none', last ? '' : 'bad'); R3.set(last ? ui.trim(last / need[0], 1) + '×' : 'no limit', last && last / need[0] <= 16 ? '' : 'bad');
      b.say(sq === 0 ? 'Sixteen times the crowd needs only ' + ui.trim(last / need[0], 1) + ' times the ' + w('cooks', 'workers') + '. The dotted lines show linear growth. A big kitchen does better than that, because someone is nearly always free: an economy of scale.' : !last ? 'Each new ' + w('cook', 'worker') + ' slows all the others by ' + sq + '%. At ' + (mid ? 'the larger crowds' : 'even four times the crowd') + ', adding more makes things worse. You must remove what they share, not hire.' : 'Each new ' + w('cook', 'worker') + ' slows the others by ' + sq + '%, so they queue for the same fridge. The cost now climbs faster than the crowd.');
    }, 'Bars of cooks needed at five crowd sizes, against a linear line');
    var R1 = ui.readout('Needed today'), R2 = ui.readout('Needed at 16×'), R3 = ui.readout('Growth in cost for 16× load'); b.outs(R1, R2, R3);
    var a = ui.slider({ label: function () { return w('Each extra cook slows the rest by', 'Contention per extra worker'); }, min: 0, max: 4, step: 0.5, value: 0, fmt: function (v) { return v + '%'; }, on: function (v) { sq = v; calc(); P.draw(); } }); b.control(a);
    b.actions(ui.button('Reset', function () { sq = 0; a.set(0); calc(); P.draw(); }, 'quiet')); return { draw: P.draw };
  });

  ui.bench('scaleBuy', function (b) {
    var x = 0, hot = false, split = false;
    function up(L) { var s = Math.pow(L, 1 / 0.85); return s > 32 ? null : Math.pow(s, 1.3); }
    function disk(L) { var a = 0.055, n = L * (1 - a) / (1 - a * L); return n <= 0 || n > 200 ? null : 2.5 + 1.15 * Math.max(1, n); }
    function out(L) { if (hot && !split && L * 0.2 > 1) return null; var a = 0.004, n = L * (1 - a) / (1 - a * L); return 3.5 + 1.05 * Math.max(1, n); }
    var F = [['One bigger machine', up, C.broth, null], ['Shared disks', disk, '#8A5A00', '12 6'], ['Many small machines', out, C.onion, '3 6']];
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 340 : 420; }, function (s, W, H) {
      var L0 = 44, R = 14, T = 40, B = H - 50, top = Math.log2(180); function X(v) { return L0 + v / 6 * (W - L0 - R); } function Y(c) { return B - Math.log2(Math.max(1, c)) / top * (B - T); }
      s.appendChild(lb(12, 22, 'Cost, in units of today’s machine', { c: 'big', s: 18 }));
      [1, 4, 16, 64].forEach(function (c) { s.appendChild(svg('line', { x1: L0, x2: W - R, y1: Y(c), y2: Y(c), stroke: c === 1 ? C.ink : '#DDE8E2', 'stroke-width': c === 1 ? 4 : 2 })); s.appendChild(lb(L0 - 8, Y(c) + 5, String(c), { a: 'end', c: 'm' })); });
      [0, 1, 2, 3, 4, 5, 6].forEach(function (v) { s.appendChild(lb(X(v), H - 26, Math.pow(2, v) + '×', { a: v === 6 ? 'end' : 'middle', c: 'm' })); }); s.appendChild(lb(X(3), H - 6, 'Crowd, compared with today', { a: 'middle' }));
      s.appendChild(svg('line', { x1: X(x), x2: X(x), y1: T, y2: B, stroke: C.yolk, 'stroke-width': 9 }));
      F.forEach(function (f) { var d = '', end = null; for (var v = 0; v <= 6.001; v += 0.05) { var c = f[1](Math.pow(2, v)); if (c == null || c > 180) break; d += (d ? 'L' : 'M') + X(v) + ' ' + Y(c); end = [X(v), Y(c), v]; } if (!d) return; s.appendChild(svg('path', { d: d, fill: 'none', stroke: f[2], 'stroke-width': 5, 'stroke-dasharray': f[3] })); if (end[2] < 5.9) s.appendChild(svg('path', { d: 'M' + end[0] + ' ' + (end[1] - 14) + 'v28', stroke: f[2], 'stroke-width': 8, 'stroke-linecap': 'round' })); var now = f[1](Math.pow(2, x)); if (now) s.appendChild(svg('circle', { cx: X(x), cy: Y(now), r: 7, fill: f[2], stroke: '#fff', 'stroke-width': 2 })); });
      var L = Math.pow(2, x), c = F.map(function (f) { return f[1](L); }); [R1, R2, R3].forEach(function (r, i) { r.set(c[i] ? ui.trim(c[i], 1) : 'cannot', c[i] ? '' : 'bad'); });
      var ok = c.filter(Boolean), best = ok.length ? c.indexOf(Math.min.apply(null, ok)) : -1;
      b.say(best < 0 ? 'Nothing copes. One popular shard is a single machine doing a fifth of all the work. Split that shard and look again.' : best === 0 ? (L > 1 ? 'At ' + ui.trim(L, 1) + ' times today' : 'At the size you are today') + ', one bigger machine is cheapest and by far the simplest. Do that.' : best === 1 ? 'Shared disks win in this small range, before the machines start queueing for the same locks.' : 'At ' + ui.trim(L, 1) + ' times today, many small machines are cheapest' + (c[0] ? ', though a bigger machine would still do and is simpler to run.' : '. The single machine ran out of sizes to buy.') + ' The price is sharding, and everything that comes with a distributed system.');
    }, 'Cost against load for three architectures');
    function k(c, d, t) { return el('li', {}, svg('svg', { viewBox: '0 0 26 16', 'aria-hidden': 'true' }, svg('line', { x1: 1, x2: 25, y1: 8, y2: 8, stroke: c, 'stroke-width': 5, 'stroke-dasharray': d })), t); }
    b.stage.appendChild(el('ul', { cls: 'key' }, F.map(function (f) { return k(f[2], f[3] ? '5 4' : null, f[0]); }), el('li', {}, 'Illustrative figures. A short upright bar marks where a line stops.')));
    var R1 = ui.readout('One bigger machine'), R2 = ui.readout('Shared disks'), R3 = ui.readout('Many small machines'); b.outs(R1, R2, R3);
    var a = ui.slider({ label: 'Crowd', min: 0, max: 6, step: 0.1, value: 0, fmt: function (v) { return ui.trim(Math.pow(2, v), 1) + '×'; }, on: function (v) { x = v; P.draw(); } }), h = ui.toggle({ label: 'One shard (one machine’s slice) is very popular', hint: 'One slice of the data gets a fifth of all orders', on: function (v) { hot = v; P.draw(); } }), z = ui.toggle({ label: 'Split the popular shard', on: function (v) { split = v; P.draw(); } }); b.control(a, h, z); ui.scrub(P.svg, a, 44, 14);
    b.actions(ui.button('Reset', function () { x = 0; hot = split = false; a.set(0); h.set(false); z.set(false); P.draw(); }, 'quiet'));
  });

  /* ---------- 13: upkeep ---------- */
  ui.bench('upkeepSlice', function (b) { b.stage.dataset.low = 330;
    var NODE = { orders: ['Orders', 0.16, 0.14], menu: ['Menu', 0.5, 0.1], prices: ['Prices', 0.85, 0.17], pay: ['Payments', 0.84, 0.5], stove: ['Stove', 0.5, 0.5], stock: ['Stock', 0.16, 0.5], ship: ['Deliveries', 0.5, 0.9], rota: ['Staff rota', 0.17, 0.87], rep: ['Reports', 0.84, 0.86] };
    var ALL = [['orders', 'menu', 1, 'Without it, orders would not know which dishes exist.'], ['orders', 'stove', 1, 'Orders have to reach the stove somehow. That is the whole business.'], ['menu', 'stock', 1, 'The menu has to know what has run out.'], ['pay', 'prices', 1, 'You cannot charge without knowing the price.'], ['ship', 'orders', 1, 'Deliveries carry orders. There is nothing to deliver without this.'], ['rep', 'pay', 1, 'Reports add up payments.'], ['pay', 'stove', 0, 'Payments was reading the stove’s log to guess when to charge.'], ['rota', 'stove', 0, 'The rota was peeking at burner numbers.'], ['rep', 'stove', 0, 'Reports was reading the stove’s private notes.'], ['prices', 'stove', 0, 'Prices had the gas consumption written into it.'], ['ship', 'stove', 0, 'Deliveries was watching the burners directly instead of asking Orders.'], ['menu', 'stove', 0, 'The menu contained the stove’s model number.'], ['prices', 'menu', 0, 'Prices was borrowing the menu’s date code.'], ['stock', 'rota', 0, 'Stock was guessing deliveries from who was on shift.']];
    var links, hatch, target = 'stove', cuts, flash = null, geo = {}, sel;
    function reset() { links = ALL.map(function (l) { return { a: l[0], b: l[1], keep: l[2], why: l[3], on: true }; }); hatch = false; cuts = 0; }
    reset();
    function ripple() { var hit = {}, go = [target]; hit[target] = 1; while (go.length) { var n = go.pop(); links.forEach(function (l) { if (!l.on || l.b !== n || hit[l.a]) return; if (hatch && n === 'stove' && l.keep) return; hit[l.a] = 1; go.push(l.a); }); } return hit; }
    function curve(l, W, H) { var p = NODE[l.a], q = NODE[l.b], x1 = p[1] * W, y1 = p[2] * H, x2 = q[1] * W, y2 = q[2] * H, i = ALL.findIndex(function (z) { return z[0] === l.a && z[1] === l.b; }), side = (i % 2 ? 1 : -1) * (18 + (i * 7) % 24), mx = (x1 + x2) / 2 + (y2 - y1) / 260 * side, my = (y1 + y2) / 2 - (x2 - x1) / 260 * side, pts = []; for (var t = 0; t <= 1.001; t += 0.05) pts.push([(1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * mx + t * t * x2, (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * my + t * t * y2]); return { d: 'M' + x1 + ' ' + y1 + 'Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2, pts: pts }; }
    var trail = null;
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 430 : 500; }, function (s, W, H) {
      var hit = ripple(), bw = Math.min(150, W * 0.27), bh = W < 560 ? 42 : 50; geo = { W: W, H: H };
      links.forEach(function (l) { if (!l.on) return; var c = curve(l, W, H); l.pts = c.pts; var hot = hit[l.a] && hit[l.b] && !(hatch && l.b === 'stove' && l.keep && !false); s.appendChild(svg('path', { d: c.d, fill: 'none', stroke: C.ink, 'stroke-width': l === flash ? 14 : 10, 'stroke-linecap': 'round' })); s.appendChild(svg('path', { d: c.d, fill: 'none', stroke: l === flash ? C['onion-l'] : hot ? '#E8705F' : C.noodle, 'stroke-width': l === flash ? 9 : 6, 'stroke-linecap': 'round' })); });
      Object.keys(NODE).forEach(function (k) {
        var n = NODE[k], x = n[1] * W, y = n[2] * H, me = k === target; if (k === 'stove' && hatch) s.appendChild(svg('rect', { x: x - bw / 2 - 11, y: y - bh / 2 - 11, width: bw + 22, height: bh + 22, fill: '#fff', stroke: C.onion, 'stroke-width': 7 }));
        s.appendChild(svg('rect', { x: x - bw / 2, y: y - bh / 2, width: bw, height: bh, fill: me ? C.yolk : hit[k] ? C.broth : '#EEF5F1', stroke: C.ink, 'stroke-width': 3 })); s.appendChild(lb(x, y + 6, n[0] + (hit[k] && !me ? ' !' : ''), { a: 'middle', c: 'big' + (hit[k] && !me ? ' w' : ''), s: W < 560 ? 17 : 21 }));
      });
      if (trail && trail.length > 1) s.appendChild(svg('path', { d: 'M' + trail.map(function (p) { return p.join(' '); }).join('L'), fill: 'none', stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '2 6', 'stroke-linecap': 'round' }));
      var n = Object.keys(hit).length - 1, left = links.filter(function (l) { return l.on; }); R1.set(String(n), n > 3 ? 'bad' : ''); R2.set(String(left.length)); R3.set(String(left.filter(function (l) { return !l.keep; }).length));
    }, 'Nine parts of a system joined by noodles');
    P.svg.classList.add('draw');
    function cut(l) {
      if (l.keep) { flash = l; b.say(NODE[l.a][0] + ' to ' + NODE[l.b][0] + ' springs back. ' + l.why + ' This is essential complexity: the problem itself has it.'); setTimeout(function () { flash = null; P.draw(); }, 900); }
      else { l.on = false; cuts++; var n = Object.keys(ripple()).length - 1, more = links.some(function (q) { return q.on && !q.keep; }); b.say('Cut. ' + l.why + ' ' + (more ? n + (n === 1 ? ' part is' : ' parts are') + ' still affected by a change to ' + NODE[target][0].toLowerCase() + '.' : 'All the accidental links are gone. What remains is the problem itself.' + (hatch ? '' : ' Now give the stove a hatch.'))); }
      fill(); P.draw();
    }
    function cross(a, c, p, q) { function o(m, n, r) { return (n[0] - m[0]) * (r[1] - m[1]) - (n[1] - m[1]) * (r[0] - m[0]); } return o(a, c, p) * o(a, c, q) < 0 && o(p, q, a) * o(p, q, c) < 0; }
    function at(e) { var r = P.svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    P.svg.style.touchAction = 'none'; var seen = [];
    P.svg.addEventListener('pointerdown', function (e) { trail = [at(e)]; seen = []; P.svg.setPointerCapture(e.pointerId); });
    P.svg.addEventListener('pointermove', function (e) { if (!trail) return; var p = at(e), o = trail[trail.length - 1]; if (Math.abs(p[0] - o[0]) + Math.abs(p[1] - o[1]) < 4) return; trail.push(p); links.forEach(function (l) { if (!l.on || seen.indexOf(l) >= 0) return; for (var i = 1; i < l.pts.length; i++) if (cross(o, p, l.pts[i - 1], l.pts[i])) { seen.push(l); cut(l); break; } }); P.draw(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { P.svg.addEventListener(n, function () { trail = null; P.draw(); }); });
    sel = el('select', { 'aria-label': 'Link to cut', style: 'min-height:44px;flex:1 1 180px;min-width:0;max-width:100%;padding:0 8px;background:#fff;color:#15302A;border:0;font:inherit;font-size:1rem' });
    function fill() { sel.textContent = ''; links.forEach(function (l, i) { if (l.on) sel.appendChild(el('option', { value: i }, NODE[l.a][0] + ' to ' + NODE[l.b][0])); }); }
    fill();
    var R1 = ui.readout('Parts to recheck'), R2 = ui.readout('Links left'), R3 = ui.readout('Accidental links left'); b.outs(R1, R2, R3);
    var t = ui.choice({ label: 'I want to change the', value: 'stove', options: [['stove', 'Stove'], ['prices', 'Prices'], ['stock', 'Stock']], on: function (v) { target = v; P.draw(); b.say('A change to ' + NODE[v][0].toLowerCase() + ' reaches ' + (Object.keys(ripple()).length - 1) + ' other parts.'); } });
    var h = ui.toggle({ label: 'Put the stove behind a hatch', hint: 'An abstraction: orders go through one small opening', on: function (v) { hatch = v; P.draw(); var n = Object.keys(ripple()).length - 1; b.say(!v ? 'The stove is out in the open again.' : n ? 'Orders now use the hatch and do not care what stove is behind it. But some parts still reach round the side. Cut those links.' : 'Swap the stove, change the fuel, buy two. Nobody outside the hatch notices, as long as bowls come through it.'); } });
    b.control(t, h, el('div', { cls: 'ctl', style: 'display:flex;flex-wrap:wrap;gap:8px' }, sel, ui.button('Cut this link', function () { var l = links[Number(sel.value)]; if (l) cut(l); }, '')));
    b.actions(ui.button('Tangle it again', function () { reset(); target = 'stove'; t.set('stove'); h.set(false); fill(); P.draw(); b.say('Change the stove and nearly everything needs checking.'); }, 'quiet')); b.say('Right now, changing the stove means rechecking almost everything. Slash away.');
  });

  ui.bench('upkeepDial', function (b) {
    var a = 20, skill = 1, found = false;
    function cost(p) { var x = p / 100; return [160 * (1 - x), 26 * x * x, 16 * (1 + 7 * x * x * x) / skill]; } function sum(p) { var c = cost(p); return c[0] + c[1] + c[2]; }
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 300 : 350; }, function (s, W, H) {
      var L = 14, R = 14, B = H - 38, T = 20, max = 250; function x(p) { return L + p / 100 * (W - L - R); } function y(v) { return B - Math.min(v, max) / max * (B - T); }
      function area(lo, hi, fill) { var d = 'M', p; for (p = 0; p <= 100; p += 4) d += (p ? 'L' : '') + x(p) + ' ' + y(hi(p)); for (p = 100; p >= 0; p -= 4) d += 'L' + x(p) + ' ' + y(lo(p)); s.appendChild(svg('path', { d: d + 'Z', fill: fill, stroke: C.ink, 'stroke-width': 1.5 })); }
      area(function () { return 0; }, function (p) { return cost(p)[2]; }, C.broth); area(function (p) { return cost(p)[2]; }, function (p) { return cost(p)[2] + cost(p)[1]; }, C.steel); area(function (p) { return cost(p)[2] + cost(p)[1]; }, sum, C.noodle);
      var best = 0; for (var p = 0; p <= 100; p++) if (sum(p) < sum(best)) best = p; s.appendChild(svg('line', { x1: x(a), x2: x(a), y1: T - 8, y2: B, stroke: C.ink, 'stroke-width': 6 })); s.appendChild(svg('circle', { cx: x(a), cy: y(sum(a)), r: 9, fill: C.yolk, stroke: C.ink, 'stroke-width': 3 }));
      s.appendChild(lb(L, H - 12, 'all by hand', { c: 'm' })); s.appendChild(lb(W - R, H - 12, 'all automatic', { a: 'end', c: 'm' })); var c = cost(a); R1.set(ui.trim(sum(a), 0) + ' h'); R2.set(ui.trim(c[2], 0) + ' h', c[2] > 60 ? 'bad' : ''); if (Math.abs(a - best) <= 6) found = true; R3.set(found ? best + '%' : '?');
      b.say(Math.abs(a - best) <= 6 ? 'About the lowest point for this crew. Another crew, or another system, would find it somewhere else.' : a < best ? 'People spend their days on routine jobs a script could do.' : 'Routine work is gone, but what is left are the odd cases, in a system nobody has touched by hand for months.');
    }, 'Hours of work per week against the degree of automation');
    function k(c, t) { return el('li', {}, svg('svg', { viewBox: '0 0 26 16', 'aria-hidden': 'true' }, svg('rect', { x: 1, y: 1, width: 24, height: 14, fill: c, stroke: C.ink })), t); }
    b.stage.appendChild(el('ul', { cls: 'key' }, k(C.noodle, 'Routine work by hand'), k(C.steel, 'Looking after the automation'), k(C.broth, 'Strange incidents'), el('li', {}, 'Illustrative hours.')));
    var R1 = ui.readout('Work per week'), R2 = ui.readout('Of that, strange incidents'), R3 = ui.readout('Best setting for this crew'); b.outs(R1, R2, R3);
    var dial = ui.slider({ label: 'Automation', min: 0, max: 100, value: 20, fmt: function (v) { return v + '%'; }, on: function (v) { a = v; P.draw(); } }); ui.scrub(P.svg, dial, 14, 14); b.control(dial, ui.choice({ label: 'The crew', value: '1', options: [['0.5', 'New'], ['1', 'Mixed'], ['2', 'Veteran']], on: function (v) { skill = Number(v); found = false; P.draw(); } })); b.actions(b.fresh());
  });

  ui.bench('upkeepDoor', function (b) {
    var way = 'jump', odds = 25, res = null;
    function sim(k) { var r = S.rng(55), out = [0, 0, 0, 0], sum = 0; for (var i = 0; i < 1000; i++) { var bad = r() < odds / 100, h = S.skewed(r, k === 'jump' ? 11 : 0.35, 0.9), loss = r() < 0.18; if (!bad) out[0]++; else { sum += h; if (k === 'jump' && loss) out[3]++; else if (h < 1) out[1]++; else out[2]++; } } return { out: out, avg: sum / 1000 }; }
    var P = ui.plot(b.stage, function (W) { return W < 560 ? 290 : 330; }, function (s, W, H) {
      if (!res) { s.appendChild(lb(W / 2, H / 2, 'Not moved yet', { a: 'middle', c: 'big', s: 32 })); return; }
      var rh = (H - 16) / 4, name = ['Nothing went wrong', 'Trouble for under an hour', 'Trouble for longer', 'Data lost for good'], col = [C['onion-l'], C.yolk, '#E8705F', C.broth];
      res.out.forEach(function (n, i) { var y = 10 + i * rh; s.appendChild(lb(14, y + 18, name[i] + ': ' + n, { c: 'big', s: 19 })); s.appendChild(svg('rect', { x: 14, y: y + 27, width: Math.max(n ? 3 : 0, n / 1000 * (W - 28)), height: Math.max(8, rh - 46), fill: col[i], stroke: C.ink, 'stroke-width': 1.5 })); });
    }, 'Outcomes of a thousand simulated migrations');
    function run() { res = sim(way); P.draw(); R1.set(ui.trim(res.avg, 1) + ' h', res.avg > 1 ? 'bad' : ''); R2.set(String(res.out[3]), res.out[3] ? 'bad' : ''); R3.set(way === 'jump' ? '1 week' : '4 weeks'); b.say(way === 'jump' ? 'Quick and cheap, until a problem turns up with no road back. ' + (odds < 6 ? 'With odds this good you might accept it, if losing the data would be bearable.' : 'Then you repair forwards, at night, with orders waiting.') : 'Problems turn up just as often. But the old system is still running, so each one ends with a step back and a quiet morning. You pay for it with weeks of keeping two systems in step.'); }
    var R1 = ui.readout('Average trouble per move'), R2 = ui.readout('Moves that lost data'), R3 = ui.readout('Work before you are done'); [R1, R2, R3].forEach(function (r) { r.set('?'); }); b.outs(R1, R2, R3);
    b.control(ui.choice({ label: 'How to switch', value: 'jump', options: [['jump', 'All in one night'], ['step', 'In steps, old system kept in sync']], on: function (v) { way = v; if (res) run(); } }), ui.slider({ label: 'Chance of a hidden problem', min: 1, max: 60, value: 25, fmt: function (v) { return v + '%'; }, on: function (v) { odds = v; if (res) run(); } }));
    b.actions(ui.button('Make the move, 1,000 times', run), b.fresh()); b.say('Choose a way and make the move. The trouble hours are assumptions, and the counts are simulated.');
  });

  /* ---------- 14: festival night ---------- */
  var KIT = [['cook', 4, 'A fifth cook', 'More capacity all night'], ['pipe', 3, 'Second gas pipe', 'A dead pipe takes one burner, not three'], ['retry', 2, 'Ask guests to wait before reordering', 'Backoff plus a retry limit'], ['shed', 2, 'Refuse orders above 14 tickets', 'Load shedding'], ['lane', 2, 'One cook for banquet orders', 'Keeps big pots out of the way of small bowls'], ['canary', 2, 'New prices at one table first', 'Gradual rollout: 12% of orders at risk, not all'], ['lantern', 2, 'New lanterns', 'They look lovely'], ['alarm', 1, 'An alarm for odd prices', 'Mistake found in 6 minutes, not 45']];
  function festival(h, seed) {
    var n = 4 + (h.cook ? 1 : 0), lost = h.pipe ? 1 : 3, det = h.alarm ? 6 : 45, expo = h.canary ? 0.12 : 1;
    return S.night({ length: 240, rate: function (t) { return t >= 50 && t < 68 ? 3.4 : 1.3; }, maxRate: 3.4, cooks: function (t) { return t >= 110 && t < 140 ? Math.max(1, n - lost) : n; }, mean: 2, cv: 0.6, bigShare: 0.02, bigMean: 14, patience: 12, retry: h.retry ? 'backoff' : 'now', maxTries: h.retry ? 4 : 8, budget: h.retry, shed: h.shed ? 14 : 0, bigLane: h.lane, spoil: function (t) { return t >= 180 && t < 180 + det ? expo : 0; }, seed: seed });
  }
  ui.bench('festival', function (b) {
    b.inner.classList.add('wide');
    var has = {}, seed = 3, run = null, shown = 0, playing = false, goal = 80, limit = 25, grid = el('div', { cls: 'grid shop-items' }), chart = el('div'), rep = el('div', { cls: 'report', hidden: true }), btns = [];
    b.stage.appendChild(grid); b.stage.appendChild(chart); b.stage.appendChild(rep);
    function spent() { return KIT.reduce(function (s, k) { return s + (has[k[0]] ? k[1] : 0); }, 0); }
    KIT.forEach(function (k) { var x = el('button', { type: 'button', cls: 'pick', 'aria-pressed': 'false' }, el('span', { cls: 'cost' }, k[1] + (k[1] === 1 ? ' coin' : ' coins')), el('b', {}, k[2]), k[3]); x.addEventListener('click', function () { if (has[k[0]]) has[k[0]] = false; else if (spent() + k[1] > 12) { b.refuse('That costs ' + k[1] + ' and you have ' + (12 - spent()) + ' left. Put something back first.'); return; } else has[k[0]] = true; run = null; rep.hidden = true; paint(); }); btns.push([x, k[0]]); grid.appendChild(x); });
    function paint() { btns.forEach(function (q) { q[0].setAttribute('aria-pressed', String(!!has[q[1]])); }); R1.set(String(12 - spent())); if (!run) { R2.set('?'); R3.set('?'); } P.draw(); if (!run) b.say(spent() ? 12 - spent() + ' coins left. Open the doors whenever you like.' : 'Choose what to buy. You can run the night with nothing, to see how bad it gets.'); }
    var P = ui.plot(chart, function (W) { return W < 560 ? 270 : 260; }, function (s, W, H) {
      var L = 40, R = 12, T = 66, B = H - 34; function x(t) { return L + t / 240 * (W - L - R); }
      [[50, 68, 'Crowd'], [110, 140, 'Dead pipe'], [180, 225, 'Bad prices']].forEach(function (q) { s.appendChild(svg('rect', { x: x(q[0]), y: T - 24, width: x(q[1]) - x(q[0]), height: B - T + 24, fill: '#F4D484' })); s.appendChild(lb((x(q[0]) + x(q[1])) / 2, T - 30, q[2], { a: 'middle', s: W < 560 ? 13 : 15 })); });
      s.appendChild(lb(L, 20, run ? 'Bowls served right (green) and wasted (red), per minute' : 'The evening ahead', { s: W < 560 ? 13 : 16 }));
      if (run) { var n = Math.min(48, Math.ceil(shown / 5)), bw = x(5) - x(0); for (var i = 0; i < n; i++) { var g = 0, z = 0; for (var j = 0; j < 5; j++) { g += run.bins[i * 5 + j].good / 5; z += run.bins[i * 5 + j].wasted / 5; } var hg = Math.min(1, g / 4) * (B - T), hz = Math.min(1 - Math.min(1, g / 4), z / 4) * (B - T); s.appendChild(svg('rect', { x: x(i * 5) + 1, y: B - hg, width: bw - 2, height: hg, fill: C.onion })); if (hz > 0) s.appendChild(svg('rect', { x: x(i * 5) + 1, y: B - hg - hz, width: bw - 2, height: hz, fill: C.broth, opacity: 0.85 })); } }
      s.appendChild(svg('line', { x1: L, x2: W - R, y1: B, y2: B, stroke: C.ink, 'stroke-width': 4 })); s.appendChild(lb(L - 6, T + 5, w('4', '40'), { a: 'end', c: 'm', s: 13 })); s.appendChild(lb(L - 6, B, '0', { a: 'end', c: 'm', s: 13 }));
      [0, 60, 120, 180, 240].forEach(function (t) { s.appendChild(lb(x(t), H - 12, (18 + t / 60) + ':00', { a: t === 0 ? 'start' : t === 240 ? 'end' : 'middle', c: 'm' })); });
    }, 'Timeline of the evening with bowls served and wasted');
    function share(h) { var s = 0; for (var i = 1; i <= 6; i++) { var x = festival(h, seed * 10 + i); s += x.good / x.guests / 6; } return s * 100; }
    function open() { run = festival(has, seed * 10 + 1); rep.hidden = true; shown = ui.still.matches ? 240 : 0; playing = !ui.still.matches; P.draw(); b.say('The doors are open.'); if (!playing) { end(); document.dispatchEvent(new CustomEvent('served', { detail: 'festival' })); } chart.scrollIntoView({ block: 'nearest', behavior: ui.still.matches ? 'auto' : 'smooth' }); }
    function end() {
      var g = run.good / run.guests * 100, z = S.pct(run.times, 99), ok = g >= goal && z <= limit; R2.set(ui.trim(g, 0) + '%', g < goal ? 'bad' : ''); R3.set(dur(z), z > limit ? 'bad' : ''); rep.hidden = false; rep.textContent = '';
      var base = share(has), rows = KIT.map(function (k) { var h = {}; KIT.forEach(function (q) { h[q[0]] = !!has[q[0]]; }); h[k[0]] = !h[k[0]]; var d = share(h) - base; return { name: k[2], own: !!has[k[0]], d: has[k[0]] ? -d : d }; }).sort(function (a, c) { return c.d - a.d; }), top = Math.max(5, Math.abs(rows[0].d));
      rep.appendChild(el('p', { cls: 'verdict ' + (ok ? 'ok' : 'no') }, ok ? 'Promise kept: ' + ui.trim(g, 0) + ' of 100 guests served right, p99 ' + dur(z) + '.' : 'Promise broken' + (g < goal ? ': only ' + ui.trim(g, 0) + ' of 100 guests served right.' : ': 99 in 100 took up to ' + dur(z) + '.')));
      [[true, 'What your purchases were worth'], [false, 'What the others would have added']].forEach(function (q) { var l = rows.filter(function (r) { return r.own === q[0]; }); if (!l.length) return; rep.appendChild(el('h4', {}, q[1])); rep.appendChild(el('ul', {}, l.map(function (r) { return el('li', { cls: 'worth' + (r.d < 0.5 ? ' neg' : '') }, el('span', {}, r.name), el('i', { style: 'width:' + Math.max(0, r.d / top * 100) + '%', 'aria-hidden': 'true' }), el('b', {}, (r.d >= 0.05 ? '+' : '') + ui.trim(Math.abs(r.d) < 0.05 ? 0 : r.d, 1) + ' in 100')); }))); });
      rep.appendChild(el('p', {}, 'Each line changes one purchase and replays the evening six times. The effects depend on each other: an alarm is worth nothing in a kitchen that has been drowning in repeat orders since seven o’clock.'));
      var bestMissing = rows.filter(function (r) { return !r.own; })[0]; b.say(ok ? 'The kitchen held. Try to do it with fewer coins, or tighten the promise.' : run.recovered ? 'It got through, but not well enough. ' + (bestMissing && bestMissing.d > 1 ? 'The biggest gap was “' + bestMissing.name.toLowerCase() + '”.' : '') : 'The early crowd started a ticket storm and the kitchen never got clear of it. Everything after that was too late. Break the loop first.');
    }
    var R1 = ui.readout('Coins left'), R2 = ui.readout('Guests served right'), R3 = ui.readout('p99 wait'); b.outs(R1, R2, R3);
    b.control(ui.choice({ label: 'Your promise', value: '80', options: [['60', '60% right, p99 30'], ['80', '80% right, p99 25'], ['88', '88% right, p99 20']], on: function (v) { goal = Number(v); limit = { 60: 30, 80: 25, 88: 20 }[v]; if (run && !playing) end(); } }));
    b.actions(ui.button('Open the doors', open), ui.button('A different evening', function () { seed++; open(); }, 'quiet'), ui.button('Take everything back', function () { has = {}; run = null; rep.hidden = true; paint(); }, 'quiet'));
    paint(); ui.loop(chart, function (dt) { if (!playing) return; shown += dt * 70; if (shown >= 240) { shown = 240; playing = false; end(); document.dispatchEvent(new CustomEvent('served', { detail: 'festival' })); } P.draw(); }); return { draw: function () { P.draw(); if (run && !playing) end(); } };
  });
})(window.LT);
