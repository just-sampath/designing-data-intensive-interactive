/* What you see through holes 1 to 7. Every scene is { w, h, hole, svg, still, start }.
   start(root) returns draw(t): t is seconds of looking, so a paused scene simply stops counting. */
(function (SV) {
  'use strict';
  var A = SV.art = {};
  SV.seeded = function (s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  SV.times = function (n, fn) { var o = ''; for (var i = 0; i < n; i++) o += fn(i); return o; };
  SV.ease = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  var times = SV.times, ease = SV.ease, seeded = SV.seeded;
  var $ = function (r, s) { return r.querySelector(s); }, $$ = function (r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); };
  var set = function (e, k, v) { e.setAttribute(k, v); };
  var move = function (e, x, y, more) { set(e, 'transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')' + (more || '')); };
  SV.kit = { $: $, $$: $$, set: set, move: move };

  /* 1. A mobile: two beams, four painted plates */
  var plate = {
    red: '<path d="M-40 0H40V22Q40 52 0 52T-40 22Z" fill="#c62b1a"/>',
    yellow: '<rect x="-33" width="66" height="46" rx="15" fill="#f6bc1f"/>',
    blue: '<circle cy="25" r="25" fill="#17499a"/>'
  };
  function mobile() {
    return '<path class="w0" fill="none" stroke="#12222e" stroke-width="2.5"/>' +
      '<g class="b1"><path d="M-72 26Q0 -28 72 26" fill="none" stroke="#12222e" stroke-width="6" stroke-linecap="round"/><circle r="6" fill="#12222e"/></g>' +
      '<g class="b2"><path d="M-42 15Q0 -18 42 15" fill="none" stroke="#12222e" stroke-width="5" stroke-linecap="round"/><circle r="5" fill="#12222e"/></g>' +
      ['red', 'yellow', 'blue'].map(function (c) { return '<path class="w-' + c + '" fill="none" stroke="#12222e" stroke-width="2.5"/><g class="p-' + c + '">' + plate[c] + '<circle cy="9" r="4" fill="#c9deea"/></g>'; }).join('');
  }
  A['01'] = { w: 300, h: 330, hole: 'M40 10H260a30 30 0 0 1 30 30V170c0 90-70 150-140 150S10 260 10 170V40a30 30 0 0 1 30-30Z', still: 0.55,
    svg: '<rect x="-30" y="-30" width="360" height="390" fill="#c9deea"/><g class="shade" transform="translate(20 22)">' + mobile() + '</g><g>' + mobile() + '</g>',
    start: function (root) {
      var sets = [$(root, '.shade'), $(root, '.shade').nextElementSibling].map(function (g) {
        var o = {}; ['w0', 'b1', 'b2', 'w-red', 'p-red', 'w-yellow', 'p-yellow', 'w-blue', 'p-blue'].forEach(function (k) { o[k] = $(g, '.' + k); }); return o;
      });
      function spin(x, y, a) { var c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }
      return function (t) {
        var a = 0.13 * Math.sin(t * 1.25), b = 0.2 * Math.sin(t * 1.9 + 0.6), px = 146, py = 84;
        var L = spin(-72, 26, a), R = spin(72, 26, a), qx = px + R[0] - 4, qy = py + R[1] + 38;
        var l = spin(-42, 15, b), r = spin(42, 15, b);
        sets.forEach(function (o) {
          set(o.w0, 'd', 'M146 -40V84'); move(o.b1, px, py, ' rotate(' + a * 57.3 + ')'); move(o.b2, qx, qy, ' rotate(' + b * 57.3 + ')');
          [['red', px + L[0], py + L[1], 74, 0], ['yellow', qx + l[0], qy + l[1], 58, 0], ['blue', qx + r[0], qy + r[1], 16, 0]].forEach(function (p) {
            set(o['w-' + p[0]], 'd', 'M' + p[1] + ' ' + p[2] + 'v' + (p[3] + 6)); move(o['p-' + p[0]], p[1], p[2] + p[3], ' rotate(' + (-a * 20) + ')');
          });
        });
        sets.forEach(function (o) { if (!o.w3) { o.w3 = o.w0.cloneNode(); o.w0.parentNode.insertBefore(o.w3, o.b2); } set(o.w3, 'd', 'M' + (px + R[0]) + ' ' + (py + R[1]) + 'L' + qx + ' ' + qy); });
      };
    } };

  /* 2. One noodle for each guest, as long as the wait. The lengths come from a small queue with one cook. */
  var waits = (function () {
    var r = seeded(19), free = 0, now = 0, out = [];
    for (var i = 0; i < 13; i++) { now += -Math.log(1 - r()) * 2.1; var from = Math.max(now, free); free = from + (i === 7 ? 9 : 0.8 + r() * 1.5); out.push(free - now); }
    var max = Math.max.apply(null, out); return out.map(function (w) { return 34 + 262 * Math.pow(w / max, 1.35); });
  })();
  var longest = waits.indexOf(Math.max.apply(null, waits));
  A['02'] = { w: 300, h: 400, hole: 'M26 10H274a16 16 0 0 1 16 16V366L270 388 250 366 230 388 210 366 190 388 170 366 150 388 130 366 110 388 90 366 70 388 50 366 30 388 10 366V26a16 16 0 0 1 16-16Z', still: 3,
    svg: '<rect x="-30" y="-30" width="360" height="460" fill="#a9201a"/>' +
      '<g class="dark" fill="none" stroke="#741310" stroke-width="12" stroke-linecap="round" transform="translate(5 5)">' + times(13, function () { return '<path/>'; }) + '</g>' +
      '<g class="nood" fill="none" stroke="#f4d484" stroke-width="10" stroke-linecap="round">' + times(13, function () { return '<path/>'; }) + '</g>' +
      '<rect x="-30" y="40" width="360" height="13" rx="6" fill="#c6d2cf"/><rect x="-30" y="49" width="360" height="4" fill="#8da09b"/>' +
      '<g transform="translate(76 322)"><g class="steam" fill="none" stroke="#e58a80" stroke-width="5" stroke-linecap="round"><path d="M-20 -42q-9 -9 0 -18t0 -18"/><path d="M4 -42q-9 -9 0 -18t0 -18"/><path d="M28 -42q-9 -9 0 -18t0 -18"/></g><rect x="-46" y="-32" width="100" height="10" rx="4" fill="#15302a"/><path d="M-38 -22H46V14Q46 24 36 24H-28Q-38 24 -38 14Z" fill="#15302a"/><path d="M-26 40q0-14 9-17q8 8 9 17zM-6 40q0-16 10-19q9 9 10 19zM16 40q0-14 9-17q8 8 9 17z" fill="#f8bc33"/><rect x="-60" y="38" width="130" height="80" fill="#c6d2cf"/></g>' +
      '<g class="tag"><rect x="-6" y="-17" width="78" height="32" rx="5" fill="#15302a"/><text x="33" y="6" text-anchor="middle" font-size="20" fill="#fff">9 min</text></g>',
    start: function (root) {
      var lit = $$(root, '.nood path'), dark = $$(root, '.dark path'), tag = $(root, '.tag'), steam = $(root, '.steam');
      return function (t) {
        for (var i = 0; i < 13; i++) {
          var p = (t / 7 + i * 0.381) % 1, L = waits[i]; if (i !== longest) L *= p < 0.05 ? 1 - ease(p / 0.05) : p < 0.4 ? ease((p - 0.05) / 0.35) : 1; L = Math.max(4, L);
          var x = 24 + i * 21, s = Math.sin(t * 1.4 + i * 0.8) * L * 0.035;
          var d = 'M' + x + ' 46C' + (x + s) + ' ' + (46 + L * 0.35) + ' ' + (x - s * 1.4) + ' ' + (46 + L * 0.7) + ' ' + (x + s * 1.6) + ' ' + (46 + L);
          set(lit[i], 'd', d); set(dark[i], 'd', d); if (i === longest) move(tag, x - 84, 46 + L - 20);
        }
        move(steam, 0, Math.sin(t * 2) * 3); set(steam, 'opacity', 0.75 + 0.25 * Math.sin(t * 1.3));
      };
    } };

  /* 3. A magnifying glass over a small sea. Each island is recorded a different way. */
  var isles = [[-10, 0, 'M96 74q30-26 58-6q30 2 24 32q4 30-30 30q-26 18-48-4q-34-20-4-52Z'], [0, 0, 'M226 140q22-22 44-4q24 14 10 38q-4 26-32 20q-34-2-32-26q-4-16 10-28Z'], [0, 0, 'M110 232q28-18 50 0q30 4 22 30q-12 24-44 18q-34 6-38-20q-4-18 10-28Z']];
  A['03'] = { w: 340, h: 340, hole: 'M170 10a160 160 0 1 1 0 320a160 160 0 1 1 0-320Z', still: 5.4,
    svg: '<rect x="-30" y="-30" width="400" height="400" fill="#dcebf2"/>' +
      isles.map(function (i) { return '<path d="' + i[2] + '" fill="#b5d8e7" stroke="#b5d8e7" stroke-width="66" stroke-linejoin="round" transform="translate(' + i[0] + ' 0)"/>'; }).join('') +
      isles.map(function (i) { return '<g transform="translate(' + i[0] + ' 0)"><path d="' + i[2] + '" fill="#9ccadf" stroke="#9ccadf" stroke-width="38" stroke-linejoin="round"/><path d="' + i[2] + '" fill="#b7c68d" stroke="#b7c68d" stroke-width="16" stroke-linejoin="round"/><path d="' + i[2] + '" fill="#f0d998" stroke="#15293a" stroke-width="2.5"/></g>'; }).join('') +
      '<g font-size="16" fill="#3d6379" font-weight="500">' + [[52, 150, 31], [70, 200, 44], [190, 60, 28], [236, 78, 52], [286, 100, 67], [210, 120, 19], [186, 180, 23], [60, 270, 58], [214, 262, 36], [250, 246, 49], [292, 232, 71], [180, 312, 64], [58, 112, 26]].map(function (d) { return '<text x="' + d[0] + '" y="' + d[1] + '">' + d[2] + '</text>'; }).join('') + '</g>' +
      '<g class="glass"><circle r="76" fill="#a01070"/><circle r="64" fill="#fbfdfc"/>' +
      times(48, function (i) { return '<path d="M0 -' + (i % 4 ? 70 : 74) + 'V-66" stroke="#fbfdfc" stroke-width="1.6" transform="rotate(' + i * 7.5 + ')"/>'; }) +
      '<g class="v0" stroke="#15293a" stroke-width="2.5" fill="none"><path d="M-42 -28H42V30H-42ZM-42 -10H42M-42 10H42M-12 -28V30M16 -28V30"/><path d="M-42 -28H42V-10H-42Z" fill="#15293a"/><path d="M-36 0H-20M-6 0H8M22 0H34M-36 20H-24M-6 20H10M22 20H30" stroke="#a01070" stroke-width="4"/></g>' +
      '<g class="v1" font-size="62" fill="#15293a" font-weight="500"><text x="-50" y="18">{</text><text x="28" y="18">}</text><path d="M-22 -18H16M-14 0H22M-14 18H8" stroke="#a01070" stroke-width="6" stroke-linecap="round"/></g>' +
      '<g class="v2" stroke="#15293a" stroke-width="3"><path d="M-32 -18L10 -34L34 6L-6 32L-32 -18L34 6M10 -34L-6 32" fill="none"/><circle cx="-32" cy="-18" r="10" fill="#f0d998"/><circle cx="10" cy="-34" r="10" fill="#a01070"/><circle cx="34" cy="6" r="10" fill="#f0d998"/><circle cx="-6" cy="32" r="10" fill="#b5d8e7"/></g></g>',
    start: function (root) {
      var g = $(root, '.glass'), v = [0, 1, 2].map(function (i) { return $(root, '.v' + i); }), at = [[120, 112], [238, 166], [138, 256]];
      return function (t) {
        var c = t / 2.6, k = Math.floor(c) % 3, f = ease(((c % 1) - 0.62) / 0.38), a = at[k], b = at[(k + 1) % 3], now = f > 0.5 ? (k + 1) % 3 : k;
        move(g, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); v.forEach(function (e, i) { set(e, 'opacity', i === now ? Math.abs(f - 0.5) * 2 : 0); });
      };
    } };

  /* 4. A tree of pages above, settled layers below, and a drill through all of it */
  function wavy(y, amp, seed) { var r = seeded(seed), d = 'M-30 ' + y, x = -30; while (x < 420) { x += 50; d += 'q25 ' + ((r() - 0.5) * amp).toFixed(1) + ' 50 0'; } return d + 'V420H-30Z'; }
  A['04'] = { w: 380, h: 340, hole: 'M26 42L122 12 248 22 360 50 350 128 368 208 342 316 202 330 58 322 13 230 30 140Z', still: 3.2,
    svg: '<rect x="-30" y="-30" width="440" height="400" fill="#c4e6e0"/><circle cx="256" cy="72" r="30" fill="#f2d05c"/><path d="M-30 128q90-40 190-10t250-14v80H-30Z" fill="#8fc9bd"/><path d="' + wavy(146, 12, 5) + '" fill="#17624b"/><path d="' + wavy(156, 12, 5) + '" fill="#3a2413"/>' +
      '<path d="M112 156L118 122H138L144 156Z" fill="#5b3a1c"/><path d="M124 124Q122 92 78 84M128 124V84M132 124Q134 92 182 84" fill="none" stroke="#5b3a1c" stroke-width="7"/><rect x="94" y="110" width="68" height="22" fill="#8c5a26" stroke="#5b3a1c" stroke-width="2"/><path d="M104 121H122M134 121H152" stroke="#ffe9b8" stroke-width="4"/>' +
      [[52, 48, -3], [104, 38, 0], [158, 48, 3]].map(function (l) { return '<g transform="translate(' + l[0] + ' ' + l[1] + ') rotate(' + l[2] + ' 22 22)"><rect width="46" height="42" fill="#1f7a5c"/><path d="M8 12H34M8 22H38M8 32H28" stroke="#d9f2e3" stroke-width="4"/></g>'; }).join('') +
      '<path d="' + wavy(182, 18, 9) + '" fill="#3d6fd1"/><path d="' + wavy(212, 20, 23) + '" fill="#45bdb6"/><path d="' + wavy(240, 18, 41) + '" fill="#e08a45"/><path d="' + wavy(268, 20, 77) + '" fill="#8a2138"/><path d="' + wavy(296, 16, 91) + '" fill="#17182b"/>' +
      '<g fill="none" stroke-width="3" stroke-linecap="round"><g stroke="#2a4f9e">' + times(9, function (i) { return '<path d="M' + (20 + i * 44) + ' 200h16"/>'; }) + '</g><g stroke="#1c7f7b">' + times(10, function (i) { return '<path d="M' + (6 + i * 40) + ' 231l6-7 6 7"/>'; }) + '</g><g stroke="#9c5420">' + times(9, function (i) { return '<path d="M' + (12 + i * 44) + ' 256h9m7 5h9"/>'; }) + '</g><g stroke="#c25a72">' + times(9, function (i) { return '<path d="M' + (24 + i * 42) + ' 288l8-8"/>'; }) + '</g></g>' +
      '<path d="M118 312l10-9 10 9-10 12z" fill="#9063c0"/><path d="M210 318l9-8 9 8-9 11z" fill="#45bdb6"/>' +
      '<rect x="284" y="150" width="28" class="bore" fill="#0f1020"/><path d="M270 154L292 96H304L326 154" fill="none" stroke="#17182b" stroke-width="6"/><path d="M280 128H316" stroke="#17182b" stroke-width="5"/><g class="rod"><rect x="291" y="-240" width="14" height="250" fill="#f3f7f2"/>' + times(9, function (i) { return '<path d="M291 ' + (-216 + i * 26) + 'l14 -7" stroke="#8a97a3" stroke-width="3"/>'; }) + '<path d="M284 8H312V22L298 44 284 22Z" fill="#f3f7f2"/><path d="M284 14L312 8V17L284 24ZM290 32L309 26 304 34 294 38Z" fill="#d2452f"/></g>',
    start: function (root) {
      var rod = $(root, '.rod'), bore = $(root, '.bore');
      return function (t) { var p = (t % 9) / 9, d = p < 0.75 ? ease(p / 0.75) : 1 - ease((p - 0.75) / 0.25), y = 158 + 118 * d + (p < 0.75 ? Math.sin(t * 22) * 0.8 : 0); move(rod, 0, y); set(bore, 'height', Math.max(0, y - 140)); };
    } };

  /* 5. One record, five encodings. The area of each parcel matches its bytes. */
  var parcels = [['XML', 169], ['JSON', 117], ['MsgPack', 86], ['Protobuf', 46], ['Avro', 43]];
  A['05'] = { w: 440, h: 280, hole: 'M72 12H414a14 14 0 0 1 14 14V254a14 14 0 0 1-14 14H72L11 200V80Z', still: 0,
    svg: '<rect x="-30" y="-30" width="500" height="340" fill="#cfe0ef"/><rect x="-30" y="-10" width="500" height="54" fill="#fcfdfb"/>' + times(18, function (i) { return '<path d="M' + (-30 + i * 32) + ' 44l14-20h15l-14 20z" fill="' + (i % 2 ? '#13235b' : '#b51b2a') + '"/>'; }) +
      '<g class="row">' + (function () { var x = 38, o = ''; parcels.forEach(function (p) {
        var s = Math.sqrt(p[1]) * 5.9, step = Math.max(s, 56) + 13, cx = x + step / 2 - 4;
        o += '<g class="pc" data-x="' + cx + '"><g><rect x="' + -s / 2 + '" y="' + -s + '" width="' + s + '" height="' + s + '" fill="#cda06a" stroke="#6b4420" stroke-width="2.5"/><path d="M0 ' + -s + 'V0" stroke="#b51b2a" stroke-width="4"/><rect x="-19" y="' + (-s / 2 - 13) + '" width="38" height="25" fill="#fcfdfb" stroke="#13235b" stroke-width="1.5"/><text y="' + (-s / 2 + 6) + '" text-anchor="middle" font-size="18" fill="#13235b">' + p[1] + '</text></g><text y="' + (-s - 10) + '" text-anchor="middle" font-size="17" fill="#13235b">' + p[0] + '</text></g>'; x += step; }); return o; })() + '</g>' +
      '<rect x="-30" y="202" width="500" height="26" fill="#13235b"/><path class="dots" d="M-60 215H480" stroke="#fcfdfb" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 22"/><path d="M90 228V320M340 228V320" stroke="#13235b" stroke-width="12"/>',
    start: function (root) {
      var ps = $$(root, '.pc'), dots = $(root, '.dots');
      return function (t) { set(dots, 'stroke-dashoffset', (-t * 26 % 22).toFixed(1)); ps.forEach(function (g, i) { var p = (t * 0.55 - i * 0.16 + 5) % 1, j = t === 0 || p > 0.24 ? 0 : Math.sin(p / 0.24 * Math.PI); move(g, +g.dataset.x, 202 - j * 20); }); };
    } };

  /* 6. A late message between two servers. The bubble on the right changes only when it lands. */
  function face(y) { return '<g stroke="#1c1340" stroke-width="5" fill="#fff"><circle cx="-17" cy="' + y + '" r="12"/><circle cx="17" cy="' + y + '" r="12"/></g><circle cx="-14" cy="' + y + '" r="5" fill="#1c1340"/><circle cx="20" cy="' + y + '" r="5" fill="#1c1340"/>'; }
  A['06'] = { w: 480, h: 350, hole: 'M52 10H428a42 42 0 0 1 42 42V238a42 42 0 0 1-42 42H196L112 339 120 280H52a42 42 0 0 1-42-42V52a42 42 0 0 1 42-42Z', still: 1.7,
    svg: '<rect x="-30" y="-30" width="540" height="410" fill="#5dbcf2"/><g fill="#fff" opacity=".5">' + times(7, function (r) { return times(22, function (c) { return '<circle cx="' + (c * 24 + (r % 2) * 12 - 12) + '" cy="' + (20 + r * 13) + '" r="' + (5.4 - r * 0.75) + '"/>'; }); }) + '</g><path d="M-30 236H510V380H-30Z" fill="#ff93bc" stroke="#1c1340" stroke-width="5"/>' +
      '<g transform="translate(106 192)" stroke="#1c1340" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M-14 40V68h-10M14 40V68h10" fill="none"/><path d="M34 -30V-84L8 -72 34 -58" fill="#fff"/><path d="M0 -44V-58" fill="none"/><circle r="44" fill="#ffcb1f"/><path d="M-13 12H13Q10 27 0 27T-13 12Z" fill="#ff7a63" stroke-width="5"/>' + face(-8) + '</g>' +
      '<g transform="translate(378 192)" stroke="#1c1340" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M-14 40V68h-10M14 40V68h10" fill="none"/><path d="M0 -44V-58q-18 0 -20 -14q18 -2 20 14q2 -16 20 -14q-2 14 -20 14" fill="#fff"/><path d="M-44 42V-2A44 44 0 0 1 44 -2V42Z" fill="#45c596"/><path d="M-12 14Q0 24 12 14" fill="none" stroke-width="5"/>' + face(-8) + '</g>' +
      [['a', 106], ['b', 372]].map(function (b) { return '<g transform="translate(' + b[1] + ' 76)"><path d="M-64 -34H64V18H12L0 32 -8 18H-64Z" fill="#fff" stroke="#1c1340" stroke-width="5" stroke-linejoin="round"/><text class="' + b[0] + '" y="2" text-anchor="middle" font-size="25" fill="#1c1340">8 pm</text></g>'; }).join('') +
      '<path d="M176 150L314 196" stroke="#1c1340" stroke-width="5" stroke-dasharray="3 12" stroke-linecap="round" opacity=".55"/><path class="ln" stroke="#1c1340" stroke-width="7" stroke-linecap="round"/><g class="hd"><circle r="20" fill="#ff7a63" stroke="#1c1340" stroke-width="5"/><path d="M-6 -7L6 0 -6 7" fill="none" stroke="#1c1340" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="rotate(18)"/></g>',
    start: function (root) {
      var ln = $(root, '.ln'), hd = $(root, '.hd'), a = $(root, '.a'), b = $(root, '.b'), ta = '', tb = '';
      return function (t) {
        var c = Math.floor(t / 4), p = ease(((t % 4) - 0.5) / 2.3), hours = [7, 8, 9, 6], now = hours[(c + 1) % 4] + ' pm', old = hours[c % 4] + ' pm', x = 178 + 134 * p, y = 151 + 45 * p, got = p >= 1 ? now : old;
        if (ta !== now) a.textContent = ta = now; if (tb !== got) b.textContent = tb = got;
        set(ln, 'd', 'M176 150L' + x + ' ' + y); move(hd, x, y);
      };
    } };

  /* 7. The hole is the jar. Sweets land on the pile, then the lid goes back on. */
  var sweets = (function () {
    var r = seeded(311), out = [], col = ['#c90f45', '#1450d8', '#ffd84d', '#0b6b3c', '#ff8fb5'], L = 'ABCDEFGHJKLMNPRSTUWY';
    for (var row = 0; row < 5; row++) for (var i = 0; i < 7 - row % 2; i++) if (out.length < 30) { var k = Math.floor(r() * 5); out.push({ x: 44 + i * 42 + (row % 2) * 21 + r() * 5, y: 364 - row * 37 + r() * 4, c: col[k], k: k, l: L[Math.floor(r() * 20)], a: (r() - 0.5) * 50 }); }
    return out;
  })();
  A['07'] = { w: 340, h: 400, hole: 'M80 10H260a16 16 0 0 1 16 16V62a12 12 0 0 1-12 12v10c0 14 66 20 66 70V350a40 40 0 0 1-40 40H50a40 40 0 0 1-40-40V154c0-50 66-56 66-70V74a12 12 0 0 1-12-12V26a16 16 0 0 1 16-16Z', still: 0,
    svg: '<rect x="-30" y="-30" width="400" height="460" fill="#d2e4ff"/><path d="M-30 96H370V460H-30Z" fill="#e9f2ff"/><rect x="-30" y="-30" width="400" height="104" fill="#5a2b72"/>' + times(9, function (i) { return '<circle cx="' + (30 + i * 40) + '" cy="62" r="9" fill="#ffd84d" stroke="#35104a" stroke-width="4"/>'; }) +
      sweets.map(function (s) {
        var shape = s.k === 1 ? '<path d="M0 -23L23 0 0 23 -23 0Z" stroke-linejoin="round"' : s.k === 2 ? '<rect x="-18" y="-18" width="36" height="36" rx="9"' : s.k === 4 ? '<path d="M-16 -7L-27 -15V15L-16 7V12Q0 24 16 12V7L27 15V-15L16 -7V-12Q0 -24 -16 -12Z" stroke-linejoin="round"' : '<circle r="19"';
        return '<g class="sw">' + shape + ' fill="' + s.c + '" stroke="#35104a" stroke-width="4"/><circle r="11" fill="#fff"/><text y="6" text-anchor="middle" font-size="17" fill="#35104a">' + s.l + '</text></g>';
      }).join('') + '<path d="M36 160V320" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".75"/>' +
      '<g class="lid"><rect x="30" y="-20" width="280" height="94" fill="#c90f45"/><path d="M30 60H310V76H30Z" fill="#8f0a30"/>' + times(12, function (i) { return '<path d="M' + (76 + i * 18) + ' 30V56" stroke="#f0668c" stroke-width="5" stroke-linecap="round"/>'; }) + '</g>',
    start: function (root) {
      var g = $$(root, '.sw'), lid = $(root, '.lid'), n = sweets.length, loose = 7;
      return function (t) {
        var c = t % 8, up = t === 0 ? 0 : ease(c / 0.5) * (1 - ease((c - 6.6) / 0.35)); move(lid, 0, -96 * up);
        sweets.forEach(function (s, i) {
          var k = i - (n - loose), y = s.y, turn = s.a;
          if (k >= 0 && t > 0) { var f = (c - 0.9 - k * 0.7) / 0.6; if (c < 0.4) f = 1; if (f < 1) { f = Math.max(0, f); y = -40 + (s.y + 40) * f * f; turn = s.a + (1 - f) * 120; } else if (f < 1.5 && c > 0.4) y -= Math.sin((f - 1) * 2 * Math.PI) * 9; }
          move(g[i], s.x, y, ' rotate(' + turn.toFixed(1) + ')');
        });
      };
    } };
})(window.SV);
