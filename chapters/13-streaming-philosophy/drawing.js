/* Isometric line drawings: the machine, its fifteen parts, and Cotter the split pin. */
(function () {
  'use strict';
  var C = 0.8660254, D = {};
  function P(x, y, z) { return [(x - y) * C, (x + y) * 0.5 - z]; }
  function f(n) { return Math.round(n * 1000) / 1000; }
  function poly(pts, cls, open) { return '<path class="' + cls + '" d="M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L') + (open ? '' : 'Z') + '"/>'; }
  // A box seen from the front corner. Faces: left = the y side, right = the x side.
  function Box(x, y, z, w, d, h) {
    var b = {};
    b.L = function (u, v) { return P(x + u, y + d, z + v); };      // left face, u along it, v up
    b.R = function (u, v) { return P(x + w, y + d - u, z + v); };  // right face, u from the front corner
    b.T = function (u, v) { return P(x + u, y + v, z + h); };      // top
    b.draw = function () {
      return poly([b.T(0, 0), b.T(w, 0), b.T(w, d), b.T(0, d)], 'fT') + poly([b.L(0, 0), b.L(w, 0), b.L(w, h), b.L(0, h)], 'fL') + poly([b.R(0, 0), b.R(d, 0), b.R(d, h), b.R(0, h)], 'fR');
    };
    b.rect = function (face, u, v, uw, vh, cls) { var F = b[face]; return poly([F(u, v), F(u + uw, v), F(u + uw, v + vh), F(u, v + vh)], cls || 'ln'); };
    b.line = function (face, u1, v1, u2, v2, cls) { var F = b[face]; return poly([F(u1, v1), F(u2, v2)], cls || 'ln', true); };
    b.ring = function (face, u, v, r, cls, a0, a1) {
      var F = b[face], pts = [], n = 28, s = a0 || 0, e = a1 === undefined ? Math.PI * 2 : a1;
      for (var i = 0; i <= n; i++) { var a = s + (e - s) * i / n; pts.push(F(u + Math.cos(a) * r, v + Math.sin(a) * r)); }
      return poly(pts, cls || 'ln', a1 !== undefined);
    };
    b.text = function (face, u, v, size, t) {
      var p = b[face](u, v), m = face === 'L' ? [C, 0.5, 0, 1] : face === 'R' ? [C, -0.5, 0, 1] : [C, 0.5, -C, 0.5];
      return '<text class="iso-t" font-size="' + size + '" transform="matrix(' + m.join(' ') + ' ' + f(p[0]) + ' ' + f(p[1]) + ')">' + t + '</text>';
    };
    return b;
  }

  /* Each part drawn at its place in the closed machine. */
  var PARTS = {
    1: { name: 'Log', box: [0, 0, 0, 8, 8, 1.4], draw: function (b) {
      var s = b.rect('L', 0.5, 0.3, 7, 0.8, 'ln pale') + b.rect('R', 0.5, 0.3, 7, 0.8, 'ln pale'), i;
      for (i = 1; i < 7; i++) s += b.line('L', 0.5 + i, 0.3, 0.5 + i, 1.1) + b.line('R', 0.5 + i, 0.3, 0.5 + i, 1.1);
      return s + b.rect('R', 5.5, 0.3, 1, 0.8, 'ln solid') + b.rect('L', 2.5, 0.3, 1, 0.8, 'ln solid') + b.rect('T', 0.7, 0.7, 6.6, 6.6);
    } },
    3: { name: 'Wiring', box: [0, 0, 1.4, 8, 8, 0.6], draw: function (b) {
      var s = '', i; for (i = 0; i < 4; i++) s += b.ring('L', 1.2 + i * 1.85, 0.3, 0.17, 'ln solid') + b.ring('R', 1.2 + i * 1.85, 0.3, 0.17, 'ln solid');
      [[2, 6], [6, 6], [6, 2], [2, 2]].forEach(function (c) { s += b.ring('T', c[0], c[1], 0.55, 'ln') + b.ring('T', c[0], c[1], 0.22, 'ln solid'); });
      return s + b.line('T', 2.55, 2, 5.45, 2) + b.line('T', 2, 2.55, 2, 5.45) + b.line('T', 6, 2.55, 6, 5.45) + b.line('T', 2.55, 6, 5.45, 6);
    } },
    6: { name: 'Gearbox', box: [0, 0, 2, 4, 4, 2.8], draw: function (b) {
      var s = '', k; ['L', 'R'].forEach(function (F) {
        s += b.ring(F, 1.5, 1.45, 0.85, 'ln pale') + b.ring(F, 1.5, 1.45, 0.28, 'ln solid') + b.ring(F, 2.95, 1.75, 0.5, 'ln') + b.ring(F, 2.95, 1.75, 0.16, 'ln solid');
        for (k = 0; k < 8; k++) { var a = k * Math.PI / 4; s += b.line(F, 1.5 + Math.cos(a) * 0.85, 1.45 + Math.sin(a) * 0.85, 1.5 + Math.cos(a) * 1.08, 1.45 + Math.sin(a) * 1.08); }
      });
      return s + b.ring('T', 2, 2, 1, 'ln');
    } },
    2: { name: 'Index', box: [0, 4, 2, 4, 4, 2.8], draw: function (b) {
      var s = '', r, c; for (r = 0; r < 3; r++) for (c = 0; c < 2; c++) {
        s += b.rect('L', 0.25 + c * 1.8, 0.2 + r * 0.86, 1.65, 0.7, r === 1 && c === 1 ? 'ln solid' : 'ln') + b.line('L', 0.8 + c * 1.8, 0.55 + r * 0.86, 1.35 + c * 1.8, 0.55 + r * 0.86, r === 1 && c === 1 ? 'ln inv' : 'ln');
      }
      return s + b.rect('R', 0.4, 0.4, 3.2, 2);
    } },
    4: { name: 'View', box: [4, 0, 2, 4, 4, 2.8], draw: function (b) {
      var s = b.rect('R', 0.35, 0.4, 3.3, 2.05, 'ln pale'), i, h = [0.6, 1.3, 0.9, 1.6, 0.4];
      for (i = 0; i < 5; i++) s += b.rect('R', 0.6 + i * 0.58, 0.55, 0.4, h[i], 'ln solid');
      return s + b.rect('L', 0.4, 0.4, 3.2, 2);
    } },
    7: { name: 'Cache', box: [4, 4, 2, 4, 4, 2.8], draw: function (b) {
      var s = b.rect('L', 0.3, 0.9, 3.4, 1.6, 'ln pale') + b.rect('R', 0.3, 0.9, 3.4, 1.6, 'ln pale'), i;
      for (i = 0; i < 3; i++) s += b.rect('L', 0.55 + i, 0.9, 0.75, 1 - i * 0.18, i === 0 ? 'ln solid' : 'ln white') + b.rect('R', 0.55 + i, 0.9, 0.75, 0.7 + i * 0.15, 'ln white');
      return s + b.line('L', 0, 0.55, 4, 0.55) + b.line('R', 0, 0.55, 4, 0.55);
    } },
    5: { name: 'Order gate', box: [0, 0, 4.8, 8, 8, 0.6], draw: function (b) {
      var s = b.rect('T', 3.4, 0.6, 1.2, 6.8, 'ln pale'), i; for (i = 0; i < 5; i++) s += b.rect('T', 3.6, 0.9 + i * 1.3, 0.8, 0.8, i === 2 ? 'ln solid' : 'ln');
      return s + b.line('L', 3.4, 0, 3.4, 0.6) + b.line('L', 4.6, 0, 4.6, 0.6) + b.line('T', 0.6, 0.6, 3.4, 3) + b.line('T', 7.4, 0.6, 4.6, 3);
    } },
    12: { name: 'Ledgers', box: [0, 0, 5.4, 4, 4, 2.4], draw: function (b) {
      var s = '', i; ['L', 'R'].forEach(function (F) { for (i = 0; i < 3; i++) s += b.ring(F, 0.8 + i * 1.2, 1.2, 0.48, i === 1 ? 'ln solid' : 'ln pale') + b.ring(F, 0.8 + i * 1.2, 1.2, 0.14, 'ln white'); });
      return s + b.rect('T', 0.5, 0.5, 3, 3);
    } },
    9: { name: 'Question slot', box: [0, 4, 5.4, 4, 4, 2.4], draw: function (b) {
      return b.rect('L', 0.5, 1.45, 3, 0.35, 'ln solid') + b.rect('L', 0.5, 0.35, 3, 0.7, 'ln pale') + b.line('L', 0.8, 0.7, 2.4, 0.7) + b.rect('T', 0.7, 0.7, 2.6, 2.6) + b.rect('R', 0.4, 0.4, 3.2, 1.6);
    } },
    10: { name: 'Label printer', box: [4, 0, 5.4, 4, 4, 2.4], draw: function (b) {
      var s = b.rect('R', 0.5, 1.5, 3, 0.4, 'ln solid') + b.rect('R', 0.9, 0.25, 2.2, 1.25, 'ln white'), i, w = [0.12, 0.28, 0.1, 0.22, 0.14, 0.3], u = 1.15;
      for (i = 0; i < 6; i++) { s += b.rect('R', u, 0.55, w[i], 0.7, 'ln solid thin'); u += w[i] + 0.14; }
      return s + b.ring('T', 2, 2, 1.1, 'ln') + b.ring('T', 2, 2, 0.35, 'ln');
    } },
    11: { name: 'Checker', box: [4, 4, 5.4, 4, 4, 2.4], draw: function (b) {
      return b.ring('L', 2, 0.75, 1.15, 'ln', 0, Math.PI) + b.line('L', 0.85, 0.75, 3.15, 0.75) + b.line('L', 2, 0.75, 2.65, 1.5, 'ln thick') +
        b.rect('R', 0.5, 0.35, 1.3, 1.7, 'ln white') + b.rect('R', 2.2, 0.35, 1.3, 1.7, 'ln solid') + b.line('R', 2.5, 1.2, 2.75, 0.85, 'ln inv') + b.line('R', 2.75, 0.85, 3.2, 1.6, 'ln inv') + b.line('R', 0.85, 0.8, 1.45, 1.6) + b.line('R', 1.45, 0.8, 0.85, 1.6);
    } },
    13: { name: 'Slack springs', box: [0, 0, 7.8, 8, 8, 0.9], draw: function (b) {
      var s = '', i, j; ['L', 'R'].forEach(function (F) { for (i = 0; i < 4; i++) { var u = 0.6 + i * 1.85, pts = []; for (j = 0; j <= 7; j++) pts.push(b[F](u + j * 0.18, j % 2 ? 0.72 : 0.18)); s += poly(pts, 'ln blue', true); } });
      return s + b.rect('T', 0.8, 0.8, 6.4, 6.4);
    } },
    15: { name: 'Lid', box: [0, 0, 8.7, 8, 8, 0.7], draw: function (b) {
      return b.rect('T', 1, 1, 6, 6) + b.text('T', 1.55, 4.55, 1.28, 'database') + [[0.5, 0.5], [7.5, 0.5], [0.5, 7.5], [7.5, 7.5]].map(function (c) { return b.ring('T', c[0], c[1], 0.24, 'ln solid'); }).join('');
    } },
    8: { name: 'Handset', box: [1, 8, 3, 2.4, 0.4, 4.4], draw: function (b) {
      return b.rect('L', 0.22, 0.6, 1.96, 3.4, 'ln pale') + b.rect('L', 0.42, 3.1, 1.56, 0.6, 'ln solid') + b.line('L', 0.42, 2.6, 1.8, 2.6) + b.line('L', 0.42, 2.1, 1.5, 2.1) + b.line('L', 0.42, 1.6, 1.7, 1.6) + b.line('L', 0.9, 0.3, 1.5, 0.3);
    } },
    14: { name: 'Auditor', box: [8, 1.2, 5.2, 0.7, 2.6, 2.6], draw: function (b) {
      return b.ring('R', 1.3, 1.3, 1.05, 'ln pale') + b.ring('R', 1.3, 1.3, 0.72, 'ln white') + b.ring('R', 1.3, 1.3, 0.26, 'ln solid') + b.line('R', 0.75, 1.75, 1.05, 2, 'ln');
    } }
  };
  var ORDER = [1, 3, 6, 2, 4, 7, 5, 12, 9, 10, 11, 13, 15, 8, 14];
  // Where each part goes when the machine is pulled apart, and where its number sits.
  var FAR = {
    tall: { 1: [0, 13.4], 3: [0, 9.6], 6: [0, 1.2], 2: [-7.4, 4.3], 4: [7.4, 4.3], 7: [0, 7.2], 5: [0, -1.4], 12: [0, -8.6], 9: [-7.4, -5.4], 10: [7.4, -5.4], 11: [0, -2.4], 13: [0, -13.8], 15: [0, -17.8], 8: [-13.2, -1.8], 14: [11.8, -0.9] },
    wide: { 1: [-13, 6.6], 3: [-13, 2.8], 6: [-13, -5.6], 2: [-17.4, -2.4], 4: [-8.6, -2.4], 7: [-13, 0.6], 5: [13.6, 8.6], 12: [13.6, 1.4], 9: [9.2, 4.6], 10: [18, 4.6], 11: [13.6, 7.4], 13: [13.6, -1.8], 15: [13.6, -5.4], 8: [2.4, 7.4], 14: [-5.8, -7] }
  };
  var TAG = { // direction the number balloon is pushed, from the anchor on the part
    1: [6.9, 4, 2, 1.2], 3: [-6.9, 2.6, -2, 0.2], 6: [-3.4, 0.4, -2.2, 1.2], 2: [-6.9, -0.6, -1.7, -1], 4: [6.9, -0.6, 1.7, -1], 7: [3.2, 5.2, 2.2, 1.4], 5: [-6.9, -0.7, -2, 0.2], 12: [3.4, -4.6, 2.2, 0.6], 9: [-6.9, -3.6, -1.7, -1], 10: [6.9, -3.6, 1.7, -1], 11: [3.2, 1.9, 2.2, 1.4], 13: [6.9, -4.4, 1.7, 0.4], 15: [-6.9, -5, -1.7, -0.4], 8: [-5.5, 3, -1.3, 1.9], 14: [6.4, -2.8, 1.6, -1.2]
  };
  var WIDE_TAG = { 6: [0, -2.9, 0, -2.2], 8: [-5.2, -2.5, 0.7, -2], 14: [6.4, -2.8, 0.2, -2.5] };
  var VIEW = { tall: [-21.4, -30.6, 42.8, 56], wide: [-27.4, -18.8, 57.4, 34.4] };

  D.machine = function (host, o) {
    var layout = '', zoom = 1, hit = 2, t = 0, svg, stage, nodes = {}, tags = {};
    function build() {
      var h = '<svg class="machine" role="group" aria-label="' + o.label + '"><g class="stage">';
      ORDER.forEach(function (n) {
        var p = PARTS[n], b = Box.apply(null, p.box);
        h += '<a class="mp" data-p="' + n + '" href="#/' + n + '" aria-label="Sheet ' + n + ': ' + o.titles[n] + '"><g class="body">' + b.draw() + p.draw(b) + '</g></a>';
      });
      h += '<g class="tags">';
      ORDER.forEach(function (n) { var g = layout === 'wide' && WIDE_TAG[n] || TAG[n]; h += '<a class="tag" data-t="' + n + '" href="#/' + n + '" tabindex="-1" aria-hidden="true"><path class="lead" d="M' + g[0] + ' ' + g[1] + 'l' + g[2] + ' ' + g[3] + '"/><circle cx="' + (g[0] + g[2]) + '" cy="' + (g[1] + g[3]) + '" r="' + f(1.12 * zoom) + '"/><circle class="hit" cx="' + (g[0] + g[2]) + '" cy="' + (g[1] + g[3]) + '" r="' + f(hit) + '"/><text x="' + (g[0] + g[2]) + '" y="' + (g[1] + g[3] + 0.52 * zoom) + '" font-size="' + f(1.5 * zoom) + '" text-anchor="middle">' + n + '</text></a>'; });
      host.innerHTML = h + '</g></g></svg>';
      svg = host.querySelector('svg'); stage = host.querySelector('.stage');
      host.querySelectorAll('.mp').forEach(function (e) { nodes[e.dataset.p] = e; });
      host.querySelectorAll('.tag').forEach(function (e) { tags[e.dataset.t] = e; });
      api.mark(); api.set(t);
    }
    var api = {
      set: function (v) {
        t = v; if (!svg) return;
        var wide = layout === 'wide', s0 = wide ? 2.2 : 1.85, s = s0 + (1 - s0) * t, cy = wide ? 1.2 : -2;
        stage.setAttribute('transform', 'translate(0 ' + f(cy * (1 - t) * s) + ') scale(' + f(s) + ')');
        Object.keys(FAR[layout]).forEach(function (n) {
          var q = FAR[layout][n], late = 0.12 * (1 - Math.min(1, Math.abs(q[1]) / 15)), k = Math.max(0, Math.min(1, (t - late) / (1 - late)));
          k = k * k * (3 - 2 * k);
          var tr = 'translate(' + f(q[0] * k) + ' ' + f(q[1] * k) + ')';
          nodes[n].setAttribute('transform', tr); tags[n].setAttribute('transform', tr);
        });
        stage.querySelector('.tags').style.opacity = Math.max(0, (t - 0.72) / 0.28);
        svg.classList.toggle('open', t > 0.72);
      },
      get: function () { return t; },
      mark: function () { Object.keys(nodes).forEach(function (n) { var d = o.done(+n), nx = o.next() === +n; [nodes[n], tags[n]].forEach(function (e) { e.classList.toggle('done', d); e.classList.toggle('next', nx); }); }); },
      fit: function () {
        var r = host.getBoundingClientRect(); if (r.width < 40) return;
        var want = r.width / Math.max(1, r.height) > 1.2 ? 'wide' : 'tall';
        var unit = Math.min(r.width / VIEW[want][2], r.height / VIEW[want][3]), z = Math.round(20 * Math.max(1, Math.min(1.35, 8.6 / unit))) / 20; // keep the numbers readable on short screens
        if (want !== layout || z !== zoom) { layout = want; zoom = z; hit = Math.max(1.4, Math.min(2.7, 22.5 / unit)); build(); svg.setAttribute('viewBox', VIEW[layout].join(' ')); }
      }
    };
    api.fit();
    if (window.ResizeObserver) new ResizeObserver(api.fit).observe(host); else window.addEventListener('resize', api.fit);
    return api;
  };

  // One part on its own, cropped to fit.
  D.part = function (n, cls) {
    var p = PARTS[n], b = Box.apply(null, p.box), B = p.box, x0 = P(B[0], B[1] + B[4], 0)[0], x1 = P(B[0] + B[3], B[1], 0)[0], y0 = P(B[0], B[1], B[2] + B[5])[1], y1 = P(B[0] + B[3], B[1] + B[4], B[2])[1], m = 0.25;
    return '<svg class="part ' + (cls || '') + '" aria-hidden="true" viewBox="' + [f(x0 - m), f(y0 - m), f(x1 - x0 + 2 * m), f(y1 - y0 + 2 * m)].join(' ') + '"><g class="body">' + b.draw() + p.draw(b) + '</g></svg>';
  };
  D.partName = function (n) { return PARTS[n].name; };

  /* Cotter: a split pin. The ring is the head, the two prongs are the legs. */
  var ARMS = {
    stand: ['M40 46 Q26 54 24 68', 'M40 46 Q54 54 56 68'],
    point: ['M40 46 Q26 54 25 67', 'M40 46 Q58 48 76 38'],
    wave: ['M40 46 Q26 54 25 67', 'M40 46 Q58 42 64 22'],
    shrug: ['M40 46 Q22 54 12 42', 'M40 46 Q58 54 68 42'],
    lift: ['M40 46 Q22 40 20 16', 'M40 46 Q58 40 60 16'],
    lean: ['M40 46 Q24 46 10 52', 'M40 46 Q58 54 52 66']
  };
  function tube(d) { return '<path class="tube-o" d="' + d + '"/>'; }
  function tubeIn(d) { return '<path class="tube-i" d="' + d + '"/>'; }
  D.cotter = function (pose, hat) {
    var a = ARMS[pose] || ARMS.stand, mouth = pose === 'shrug' ? 'M35 27 L45 27' : 'M34 25 Q40 32 46 25';
    var loop = 'M37 40 Q22 34 22 21 A18 18 0 1 1 58 21 Q58 34 43 40', legs = 'M37 39 L36.4 90 Q36 98 27 98 M43 39 L43.6 94 Q44 103 54 103';
    var hands = a.map(function (d) { var m = d.match(/(-?[\d.]+) (-?[\d.]+)$/); return '<circle class="hand" cx="' + m[1] + '" cy="' + m[2] + '" r="3.6"/>'; }).join('');
    return '<svg class="cotter" viewBox="0 -8 82 116" aria-hidden="true">' + tube(a[0]) + tube(a[1]) + tubeIn(a[0]) + tubeIn(a[1]) + tube(legs) + tube(loop) + tubeIn(legs) + tubeIn(loop) +
      '<circle class="dot" cx="34" cy="18" r="2.3"/><circle class="dot" cx="46" cy="18" r="2.3"/><path class="mouth" d="' + mouth + '"/>' + hands +
      (hat ? '<path class="hat" d="M18 10 Q20 -6 40 -6 Q60 -6 62 10 Z"/><path class="hat" d="M14 10 H66"/><path class="hat-l" d="M40 -6 V6"/>' : '') + '</svg>';
  };
  window.Drawing = D;
})();
