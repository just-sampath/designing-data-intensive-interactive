/* The chart: a depth field, contours traced from it, and a projection that can turn the sheet on its side. */
(function () {
  'use strict';
  var CR = window.CR, W = 1000, H = 700;
  var blobs = [
    { n: 'Brack', x: 255, y: 215, rx: 118, ry: 72, a: -0.3 },
    { n: 'Hesk', x: 165, y: 510, rx: 88, ry: 50, a: 0.55 },
    { n: 'Ovenny', x: 570, y: 425, rx: 122, ry: 80, a: 0.22 },
    { n: 'Pell', x: 838, y: 235, rx: 74, ry: 62, a: 0.1 },
    { n: 'Far Stack', x: 868, y: 598, rx: 24, ry: 17, a: 0.4 },
    { x: 392, y: 588, rx: 15, ry: 9, a: 0 }, { x: 612, y: 150, rx: 22, ry: 11, a: 0.6 }, { x: 648, y: 118, rx: 10, ry: 7, a: 0 }, { x: 716, y: 612, rx: 11, ry: 8, a: 0 }
  ];
  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
  /* Depth in metres at a chart position. Negative is above the water. */
  function depth(x, y) {
    var s = 0;
    blobs.forEach(function (b) {
      var c = Math.cos(b.a), t = Math.sin(b.a), dx = x - b.x, dy = y - b.y, u = (dx * c + dy * t) / b.rx, v = (-dx * t + dy * c) / b.ry;
      var d = (Math.sqrt(u * u + v * v) - 1) * Math.min(b.rx, b.ry);
      s += Math.exp(-d / 26);
    });
    var m = -26 * Math.log(s) + (noise(x / 58, y / 58) - 0.5) * 34 + (noise(x / 21 + 9, y / 21) - 0.5) * 17;
    return m * 0.25;
  }
  function P(name) { return CR.data.by(CR.data.tables.ports, name); }

  /* Harbours sit exactly on the generated coast: walk out from the island until the ground meets the water. */
  var aim = { 1: [0, 0.75], 2: [1, -1.05], 3: [-1, -0.35], 4: [-1, 0.45], 5: [0.75, 0.75], 6: [-0.35, -1], 7: [-1, 0.25], 8: [0.6, -0.8] };
  var pos = {};
  CR.data.tables.ports.forEach(function (p) {
    var b = blobs[p.island_id - 1], v = aim[p.id], l = Math.hypot(v[0], v[1]), r = 4;
    while (depth(b.x + v[0] / l * r, b.y + v[1] / l * r) < 0 && r < 260) r += 1.5;
    pos[p.id] = { x: b.x + v[0] / l * r, y: b.y + v[1] / l * r };
  });

  /* Marching squares, stitched into closed rings. */
  var STEP = 8, X0 = -360, Y0 = -240, gw = 216, gh = 148, grid = null;
  function build() { grid = []; for (var j = 0; j < gh; j++) for (var i = 0; i < gw; i++) grid.push(i === 0 || j === 0 || i === gw - 1 || j === gh - 1 ? 99 : depth(X0 + i * STEP, Y0 + j * STEP)); }
  function rings(level) {
    if (!grid) build();
    var link = {}, pts = {};
    function at(i, j) { return grid[j * gw + i]; }
    function pt(i, j, side) { /* side 0: top edge of cell, 1: left edge */
      var key = i + ',' + j + ',' + side; if (pts[key]) return key;
      var a = at(i, j), b = side ? at(i, j + 1) : at(i + 1, j), t = (level - a) / (b - a);
      pts[key] = side ? [X0 + i * STEP, Y0 + (j + t) * STEP] : [X0 + (i + t) * STEP, Y0 + j * STEP]; return key;
    }
    function seg(a, b) { (link[a] = link[a] || []).push(b); (link[b] = link[b] || []).push(a); }
    for (var j = 0; j < gh - 1; j++) for (var i = 0; i < gw - 1; i++) {
      var a = at(i, j) < level, b = at(i + 1, j) < level, c = at(i + 1, j + 1) < level, d = at(i, j + 1) < level, e = [];
      if (a !== b) e.push(pt(i, j, 0)); if (b !== c) e.push(pt(i + 1, j, 1)); if (c !== d) e.push(pt(i, j + 1, 0)); if (d !== a) e.push(pt(i, j, 1));
      if (e.length === 2) seg(e[0], e[1]); else if (e.length === 4) { if (a) { seg(e[0], e[3]); seg(e[1], e[2]); } else { seg(e[0], e[1]); seg(e[2], e[3]); } }
    }
    var out = '', done = {};
    Object.keys(link).forEach(function (s) {
      if (done[s]) return; var ring = [], k = s, prev = null;
      while (k && !done[k]) { done[k] = 1; ring.push(pts[k]); var n = link[k][0] !== prev && !done[link[k][0]] ? link[k][0] : link[k][1]; prev = k; k = done[n] ? null : n; }
      if (ring.length < 4) return;
      function mid(p, q) { return ((p[0] + q[0]) / 2).toFixed(1) + ' ' + ((p[1] + q[1]) / 2).toFixed(1); }
      out += 'M' + mid(ring[ring.length - 1], ring[0]); ring.forEach(function (p, i) { out += 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + mid(p, ring[(i + 1) % ring.length]); }); out += 'Z';
    });
    return out;
  }
  var cache = {}; function ring(l) { return cache[l] || (cache[l] = rings(l)); }

  var water = [{ t: 'Norrin Sound', x: 420, y: 92 }, { t: 'The Throat', x: 392, y: 462 }, { t: 'Pell Roads', x: 690, y: 268 }, { t: 'Sudder Deep', x: 470, y: 640 }];

  /* draw(host, opts) fills host with an SVG sized in real pixels, so lettering never shrinks.
     opts: view [x,y,w,h] in chart units, turn (north to the right), fit 'cover' or 'meet', align 0..1, names, soundings, line (outline only) */
  function draw(host, o) {
    o = o || {};
    var w = Math.max(40, host.clientWidth), h = Math.max(40, host.clientHeight), v = o.view || [0, 0, W, H], turn = !!o.turn;
    var vw = turn ? v[3] : v[2], vh = turn ? v[2] : v[3], s = (o.fit === 'cover' ? Math.max : Math.min)(w / vw, h / vh);
    var ax = o.align === undefined ? 0.5 : o.align, ox = (w - vw * s) * ax, oy = (h - vh * s) * 0.5;
    function map(x, y) { return turn ? { x: ox + (v[1] + v[3] - y) * s, y: oy + (x - v[0]) * s } : { x: ox + (x - v[0]) * s, y: oy + (y - v[1]) * s }; }
    function unmap(px, py) { return turn ? { x: (py - oy) / s + v[0], y: v[1] + v[3] - (px - ox) / s } : { x: (px - ox) / s + v[0], y: (py - oy) / s + v[1] }; }
    var m0 = map(0, 0), mt = turn ? [0, s, -s, 0, m0.x, m0.y] : [s, 0, 0, s, m0.x, m0.y];
    var g = '<g transform="matrix(' + mt.map(function (n) { return n.toFixed(4); }).join(' ') + ')">';
    if (o.line) g += '<path class="c-line" d="' + ring(0) + '"/>';
    else g += '<path class="c-30" d="' + ring(26) + '"/><path class="c-20" d="' + ring(15) + '"/><path class="c-10" d="' + ring(7) + '"/><path class="c-dry" d="' + ring(0) + '"/><path class="c-land" d="' + ring(-1.6) + '"/>' + (s > 0.5 ? '<path class="c-hill" d="' + ring(-7) + '"/><path class="c-hill" d="' + ring(-12) + '"/>' : '');
    g += '</g>';
    var taken = [], txt = '';
    function clear(x, y, hw, hh) { return !taken.some(function (r) { return Math.abs(r[0] - x) < r[2] + hw && Math.abs(r[1] - y) < r[3] + hh; }); }
    var rs = o.rose ? (turn ? map(905, 392) : map(912, 425)) : null; if (rs) taken.push([rs.x, rs.y, 40, 46]);
    if (o.names) {
      CR.data.tables.islands.forEach(function (i, n) { if (n === 4 || o.only || o.bare) return; var q = map(blobs[n].x, blobs[n].y), hw = i.name.length * 5.2 + 3; if (q.x < hw + 4 || q.x > w - hw - 4 || q.y < 14 || q.y > h - 12) return; taken.push([q.x, q.y, hw, 10]); txt += '<text class="c-iname" x="' + q.x.toFixed(1) + '" y="' + (q.y + 6).toFixed(1) + '" text-anchor="middle">' + i.name + '</text>'; });
      var spots = CR.data.tables.ports.filter(function (p) { return !o.only || o.only.indexOf(p.name) >= 0; }).map(function (p) { return { p: p, q: map(pos[p.id].x, pos[p.id].y) }; });
      spots.forEach(function (a) { taken.push([a.q.x, a.q.y, 7, 7]); });
      spots.forEach(function (a) {
        /* try right, left, above, below; keep the one that covers least and leaves the island clear */
        var q = a.q, hw = a.p.name.length * 3.9 + 4, b = map(blobs[a.p.island_id - 1].x, blobs[a.p.island_id - 1].y), best = null;
        [[hw + 9, 0], [-hw - 9, 0], [0, -18], [0, 19], [hw + 4, -14], [-hw - 4, -14], [hw + 4, 15], [-hw - 4, 15]].forEach(function (d, i) {
          var x = q.x + d[0], y = q.y + d[1], cost = i * 0.6;
          taken.forEach(function (r) { if (Math.abs(r[0] - q.x) < 0.1 && Math.abs(r[1] - q.y) < 0.1) return; var ox2 = r[2] + hw - Math.abs(r[0] - x), oy2 = r[3] + 9 - Math.abs(r[1] - y); if (ox2 > 0 && oy2 > 0) cost += 40 + Math.min(ox2, 30); });
          if (x - hw < 4 || x + hw > w - 4 || y < 12 || y > h - 10) cost += 90;
          cost += Math.max(0, 60 - Math.hypot(x - b.x, y - b.y)) * 0.25;
          if (!best || cost < best.c) best = { c: cost, x: x, y: y };
        });
        if (o.drop && best.c > 38) { txt += '<circle class="c-port" cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="4.5"/>'; return; }
        taken.push([best.x, best.y, hw, 10]);
        txt += '<circle class="c-port" cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="4.5"/><text class="c-pname" x="' + best.x.toFixed(1) + '" y="' + (best.y + 4.5).toFixed(1) + '" text-anchor="middle">' + a.p.name + '</text>';
      });
      if (!o.only && !o.bare) water.forEach(function (t) { var q = map(t.x, t.y), hw = t.t.length * 4.4; if (q.x < hw + 8 || q.x > w - hw - 8 || q.y < 16 || q.y > h - 12 || !clear(q.x, q.y, hw, 10)) return; taken.push([q.x, q.y, hw, 11]); txt += '<text class="c-wname" x="' + q.x.toFixed(1) + '" y="' + (q.y + 5).toFixed(1) + '" text-anchor="middle">' + t.t + '</text>'; });
    }
    if (o.soundings) {
      var gap = 58; (o.avoid || []).forEach(function (r) { taken.push(r); });
      for (var y = 20; y < h - 8; y += gap * 0.8) for (var x = 18; x < w - 8; x += gap) {
        var jx = x + (hash(x, y) - 0.5) * 30, jy = y + (hash(y, x) - 0.5) * 24, u = unmap(jx, jy), d = depth(u.x, u.y);
        if (d < 1.5 || jx < 14 || jx > w - 14 || jy < 16 || jy > h - 8 || !clear(jx, jy, 12, 9)) continue;
        txt += '<text class="c-snd" x="' + jx.toFixed(1) + '" y="' + (jy + 4).toFixed(1) + '" text-anchor="middle">' + (d < 10 ? Math.floor(d) + '<tspan class="c-sub" dy="3">' + Math.floor(d * 10 % 10) + '</tspan>' : Math.round(d)) + '</text>';
      }
    }
    if (o.rose) {
      var rx = rs.x, ry = rs.y, tk = '';
      for (var a = 0; a < 360; a += 15) tk += '<line x1="0" y1="-' + (a % 45 ? 25 : 21) + '" x2="0" y2="-29" transform="rotate(' + a + ')"/>';
      txt += '<g class="c-rose" transform="translate(' + rx + ' ' + ry + ')"><g transform="rotate(' + (turn ? 90 : 0) + ')"><circle r="29"/>' + tk + '<path d="M0 -24L5 0L0 24L-5 0Z"/><path class="n" d="M0 -24L5 0H-5Z"/></g><text x="' + (turn ? 40 : 0) + '" y="' + (turn ? 5 : -34) + '" text-anchor="middle">N</text></g>';
    }
    host.innerHTML = '<svg class="chart" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + g + '<g class="c-over"></g>' + txt + '</svg>';
    return { map: map, unmap: unmap, scale: s, w: w, h: h, over: host.querySelector('.c-over'), port: function (id) { return map(pos[id].x, pos[id].y); } };
  }
  /* An arc between two harbours, bowed so that two-way pairs do not overlap. */
  function arc(a, b, r1, r2) {
    var dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, bow = Math.min(34, l * 0.17), nx = -dy / l, ny = dx / l;
    var cx = (a.x + b.x) / 2 + nx * bow, cy = (a.y + b.y) / 2 + ny * bow;
    function toward(p, d) { var ex = cx - p.x, ey = cy - p.y, el = Math.hypot(ex, ey) || 1; return { x: p.x + ex / el * d, y: p.y + ey / el * d }; }
    var s = toward(a, r1 || 8), e = toward(b, r2 || 10), an = Math.atan2(e.y - cy, e.x - cx);
    function wing(t) { return (e.x - 9 * Math.cos(an + t)).toFixed(1) + ' ' + (e.y - 9 * Math.sin(an + t)).toFixed(1); }
    return { d: 'M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + e.x.toFixed(1) + ' ' + e.y.toFixed(1), head: 'M' + e.x.toFixed(1) + ' ' + e.y.toFixed(1) + 'L' + wing(0.45) + 'L' + wing(-0.45) + 'Z', mid: { x: (a.x + b.x) / 4 + cx / 2, y: (a.y + b.y) / 4 + cy / 2 } };
  }
  CR.chart = { draw: draw, depth: depth, pos: pos, arc: arc, W: W, H: H, noise: noise };
})();
