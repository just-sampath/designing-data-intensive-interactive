/* What you see through holes 8 to 14. Same shape as art-1.js. */
(function (SV) {
  'use strict';
  var A = SV.art, times = SV.times, ease = SV.ease, seeded = SV.seeded, $ = SV.kit.$, $$ = SV.kit.$$, set = SV.kit.set, move = SV.kit.move;

  /* 8. Two programs in torn slips. In one order the second write wipes out the first. In the other nothing is lost. */
  function slip(cls, col, text, left) {
    var edge = left ? 'M0 0H94l-5 7 6 7-6 7 5 7-6 6 5 6H0Z' : 'M0 0H94V40H0l6-6-6-7 5-7-5-7 6-7Z';
    return '<g class="' + cls + '"><path d="' + edge + '" fill="#20133b" transform="translate(4 5)"/><path d="' + edge + '" fill="' + col + '"/><path d="M8 5H86" stroke="#fffdf4" stroke-width="2" stroke-dasharray="1 5" opacity=".7"/><text x="47" y="28" text-anchor="middle" font-size="21" fill="#fffdf4">' + text + '</text></g>';
  }
  A['08'] = { w: 300, h: 400, hole: 'M90 234A120 120 0 1 1 210 234L262 371a14 14 0 0 1-13 19H51a14 14 0 0 1-13-19Z', still: 1,
    svg: '<rect x="-30" y="-30" width="360" height="460" fill="#f6b718"/><g fill="#f08a1d" opacity=".55">' + times(12, function (i) { return '<path d="M150 130L' + (150 + 420 * Math.cos(i * 0.5236)).toFixed(0) + ' ' + (130 + 420 * Math.sin(i * 0.5236)).toFixed(0) + 'L' + (150 + 420 * Math.cos(i * 0.5236 + 0.24)).toFixed(0) + ' ' + (130 + 420 * Math.sin(i * 0.5236 + 0.24)).toFixed(0) + 'Z"/>'; }) + '</g>' +
      slip('s0', '#c4291f', 'read 5', true) + slip('s1', '#0b6f6c', 'read 5', false) + slip('s2', '#c4291f', 'write 6', true) + slip('s3', '#0b6f6c', 'write 6', false) +
      '<g transform="translate(150 316) rotate(-9)"><g class="bad"><rect x="-58" y="-28" width="116" height="52" fill="#fffdf4" stroke="#b3211a" stroke-width="6"/><text y="9" text-anchor="middle" font-size="31" fill="#b3211a">Crime</text></g><g class="ok"><rect x="-74" y="-28" width="148" height="52" fill="#fffdf4" stroke="#0b6f6c" stroke-width="6"/><text y="9" text-anchor="middle" font-size="29" fill="#0b5f5c">No crime</text></g></g>',
    start: function (root) {
      var s = [0, 1, 2, 3].map(function (i) { return $(root, '.s' + i); }), bad = $(root, '.bad'), ok = $(root, '.ok'), t1 = $(s[1], 'text'), t3 = $(s[3], 'text'), state = -1;
      return function (t) {
        var c = t % 8, f = c < 5 ? ease((c - 2.4) / 0.7) : 1 - ease((c - 6.9) / 0.7), y = function (i) { return 50 + i * 46; };
        move(s[0], 64, y(0), ' rotate(-2)'); move(s[1], 158, y(1) + 46 * f, ' rotate(1.5)'); move(s[2], 58, y(2) - 46 * f, ' rotate(1)'); move(s[3], 144, y(3), ' rotate(-1.5)');
        var now = f > 0.5 ? 1 : 0; if (now !== state) { state = now; t1.textContent = now ? 'read 6' : 'read 5'; t3.textContent = now ? 'write 7' : 'write 6'; }
        set(bad, 'opacity', f < 0.1 ? 1 : 0); set(ok, 'opacity', f > 0.9 ? 1 : 0);
      };
    } };

  /* 9. A candle that may be the only one awake, and a moth with a letter. Orange is printed a little off the violet. */
  A['09'] = { w: 300, h: 400, hole: 'M10 390V170C10 90 84 44 150 10C216 44 290 90 290 170V390Z', still: 1.1,
    svg: '<rect x="-30" y="-30" width="360" height="460" fill="#45259a"/><g fill="#2c1470">' + times(17, function (r) { return times(14, function (c) { var d = Math.hypot(c * 24 + (r % 2) * 12 - 158, r * 21 - 214); return '<circle cx="' + (c * 24 + (r % 2) * 12) + '" cy="' + r * 21 + '" r="' + Math.min(12, Math.max(1.5, d / 21)).toFixed(1) + '"/>'; }); }) + '</g>' +
      '<g fill="#ff8a3c">' + times(9, function (r) { return times(9, function (c) { var x = (c - 4) * 18 + (r % 2) * 9, y = (r - 4) * 16, d = Math.hypot(x, y); return d > 76 ? '' : '<circle cx="' + (163 + x) + '" cy="' + (216 + y) + '" r="' + (6.5 - d / 15).toFixed(1) + '"/>'; }); }) + '</g>' +
      '<path d="M-30 352H330V460H-30Z" fill="#e3ddf4"/><path d="M-30 352H330" stroke="#26104f" stroke-width="6"/><path d="M96 352q4-22 34-22h52q30 0 34 22Z" fill="#26104f"/><rect x="134" y="250" width="44" height="86" fill="#f1edfb" stroke="#26104f" stroke-width="5"/><path d="M134 262q8 20 14 0t12 6 18-8" fill="none" stroke="#26104f" stroke-width="4"/><path d="M156 250V236" stroke="#26104f" stroke-width="5"/>' +
      '<g transform="translate(161 240)"><path class="fl" d="M0 0C-26 -16 -18 -44 2 -74C10 -48 28 -34 18 -10Q10 2 0 0Z" fill="#ff8a3c"/></g><g transform="translate(155 240)"><path class="fl" d="M0 0C-26 -16 -18 -44 2 -74C10 -48 28 -34 18 -10Q10 2 0 0Z" fill="none" stroke="#f1edfb" stroke-width="4" stroke-linejoin="round"/></g>' +
      '<g class="moth"><g class="wl"><path d="M0 0C-20 -40 -56 -34 -50 -8C-48 8 -24 12 0 4C-18 14 -26 30 -12 34C-2 34 0 18 0 8Z" fill="#ffd2ad" stroke="#26104f" stroke-width="3.5" stroke-linejoin="round"/><circle cx="-32" cy="-14" r="6" fill="#ff8a3c"/></g><g class="wr"><path d="M0 0C-20 -40 -56 -34 -50 -8C-48 8 -24 12 0 4C-18 14 -26 30 -12 34C-2 34 0 18 0 8Z" fill="#ffd2ad" stroke="#26104f" stroke-width="3.5" stroke-linejoin="round"/><circle cx="-32" cy="-14" r="6" fill="#ff8a3c"/></g><path d="M0 -10V22" stroke="#26104f" stroke-width="8" stroke-linecap="round"/><path d="M-2 -14q-4-12-12-14M2 -14q4-12 12-14" fill="none" stroke="#26104f" stroke-width="3"/><path d="M0 24V42" stroke="#f1edfb" stroke-width="2.5"/><rect x="-20" y="42" width="40" height="27" fill="#fff" stroke="#26104f" stroke-width="3.5"/><path d="M-20 42L0 58 20 42" fill="none" stroke="#26104f" stroke-width="3.5"/></g>',
    start: function (root) {
      var fl = $$(root, '.fl'), m = $(root, '.moth'), wl = $(root, '.wl'), wr = $(root, '.wr');
      return function (t) {
        var k = 1 + 0.07 * Math.sin(t * 7) + 0.05 * Math.sin(t * 11.3); fl.forEach(function (f) { set(f, 'transform', 'skewX(' + (4 * Math.sin(t * 3.1)).toFixed(1) + ') scale(1 ' + k.toFixed(3) + ')'); });
        var a = t * 0.8; move(m, 100 + 62 * Math.sin(a - 0.88), 118 + 24 * Math.sin(a * 2.3 + 1.2), ' rotate(' + (12 * Math.cos(a - 0.88)).toFixed(1) + ')');
        var w = 0.72 + 0.28 * Math.sin(t * 13); set(wl, 'transform', 'scale(' + w.toFixed(3) + ' 1)'); set(wr, 'transform', 'scale(' + (-w).toFixed(3) + ' 1)');
      };
    } };

  /* 10. Five owls vote on a tree. Two may nod off and the other three still carry the vote. */
  var owls = [['#e3a32f', 'oak'], ['#c93a5e', 'ash'], ['#7d9f3f', 'elm'], ['#8fb0a8', 'yew'], ['#cf7a35', 'fir']];
  A['10'] = { w: 480, h: 340, hole: 'M14 32L112 60C190 38 290 38 368 60L466 32C462 88 470 130 470 172C470 272 380 330 240 330S10 272 10 172C10 130 18 88 14 32Z', still: 0.5,
    svg: '<rect x="-30" y="-30" width="540" height="400" fill="#1c3022"/><g stroke="#38573d" stroke-width="3" stroke-linecap="round">' + (function () { var r = seeded(57); return times(70, function () { var a = r() * 6.283, d = 150 + r() * 160, x = 240 + Math.cos(a) * d, y = 150 + Math.sin(a) * d; return '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'l' + (Math.cos(a) * 15).toFixed(0) + ' ' + (Math.sin(a) * 15).toFixed(0) + '"/>'; }); })() + '</g>' +
      '<circle cx="248" cy="162" r="124" fill="#a56a13"/><circle cx="242" cy="156" r="124" fill="#e3a32f"/><g stroke="#a56a13" stroke-width="3.5" stroke-linecap="round"><path d="M190 60l26-5M270 74l34-7M160 108l22-5M300 110l30-7M206 92l20-4M226 48l14-2"/></g>' +
      '<path d="M-30 268Q120 254 250 266T510 260V286Q380 292 250 288T-30 292Z" fill="#4d3020"/><path d="M10 278l60-3M110 275l50 2M200 277l70 2M320 277l60-2M410 275l40-1" stroke="#8a5a3a" stroke-width="3" stroke-linecap="round"/>' +
      owls.map(function (o, i) {
        var ears = i % 2 ? 'M-26 -48L-30 -76 -8 -60ZM26 -48L30 -76 8 -60Z' : '';
        return '<g transform="translate(' + (80 + i * 80) + ' 262)"><path d="' + ears + '" fill="#152018" stroke="#152018" stroke-width="4" stroke-linejoin="round"/><ellipse cx="3" cy="-34" rx="33" ry="36" fill="' + o[0] + '"/><ellipse cy="-34" rx="32" ry="36" fill="#152018"/><path d="M0 -6C-24 -8 -22 -34 0 -34S24 -8 0 -6Z" fill="' + o[0] + '"/><path d="M-9 -24l4 5M0 -26v6M9 -24l-4 5M-4 -14l3 4M5 -14l-3 4" stroke="#152018" stroke-width="3" stroke-linecap="round"/><path d="M0 -32C-14 -34 -28 -40 -27 -52C-26 -66 -6 -68 0 -57C6 -68 26 -66 27 -52C28 -40 14 -34 0 -32Z" fill="#eef1df"/><path d="M-5 -45H5L0 -35Z" fill="#a81f43"/><g class="open" fill="#152018"><circle cx="-13" cy="-51" r="7"/><circle cx="13" cy="-51" r="7"/><g fill="#eef1df"><circle cx="-11" cy="-53" r="2.3"/><circle cx="15" cy="-53" r="2.3"/></g></g><path class="shut" d="M-20 -50q7 6 14 0M6 -50q7 6 14 0" fill="none" stroke="#152018" stroke-width="3.5" stroke-linecap="round"/><path d="M-10 1v7M-4 1v7M5 1v7M11 1v7" stroke="#e3a32f" stroke-width="4" stroke-linecap="round"/>' +
          '<g class="sg"><path d="M-27 -122H27V-94H7L0 -86 -7 -94H-27Z" fill="#eef1df" stroke="#152018" stroke-width="3" stroke-linejoin="round"/><text y="-102" text-anchor="middle" font-size="20" fill="#152018">' + o[1] + '</text></g></g>';
      }).join(''),
    start: function (root) {
      var open = $$(root, '.open'), shut = $$(root, '.shut'), sg = $$(root, '.sg'), tx = $$(root, '.sg text'), said = [];
      var sleepers = [[1, 4], [0, 3], [2, 4]], pick = ['elm', 'oak', 'yew'];
      return function (t) {
        var r = Math.floor(t / 7) % 3, c = t % 7;
        owls.forEach(function (o, i) {
          var z = sleepers[r].indexOf(i), down = z >= 0 && c > 1.2 + z * 0.8 && c < 6.4, word = !down && c > 3.4 + i * 0.16 && c < 6.4 ? pick[r] : o[1];
          set(open[i], 'opacity', down ? 0 : 1); set(shut[i], 'opacity', down ? 1 : 0); set(sg[i], 'opacity', down ? 0 : 1);
          if (said[i] !== word) tx[i].textContent = said[i] = word;
        });
      };
    } };

  /* 11. Wagons arrive mixed and leave by letter */
  var lanes = { A: 72, B: 140, C: 208 }, park = { A: 362, B: 345, C: 328 }, wagon = { A: '#ffc629', B: '#8fd0e8', C: '#ff9a5c' };
  function lane(y) { return 'M-60 140H130C200 140 196 ' + y + ' 268 ' + y + 'H470'; }
  function car(l) { return '<rect x="-21" y="-17" width="42" height="34" rx="3" fill="' + wagon[l] + '" stroke="#062a2e" stroke-width="4"/><text y="8" text-anchor="middle" font-size="23" fill="#08272b">' + l + '</text>'; }
  A['11'] = { w: 420, h: 280, hole: 'M74 12H408L346 268H12Z', still: 3.05,
    svg: '<rect x="-30" y="-30" width="480" height="340" fill="#0c3b40"/><g fill="none">' + ['A', 'B', 'C'].map(function (l) { return '<path d="' + lane(lanes[l]) + '" stroke="#062a2e" stroke-width="30" stroke-dasharray="7 11"/>'; }).join('') + ['A', 'B', 'C'].map(function (l) { return '<path class="t' + l + '" d="' + lane(lanes[l]) + '" stroke="#a9c1c1" stroke-width="17"/>'; }).join('') + ['A', 'B', 'C'].map(function (l) { return '<path d="' + lane(lanes[l]) + '" stroke="#0c3b40" stroke-width="10"/>'; }).join('') + '</g>' +
      '<rect x="118" y="86" width="12" height="28" fill="#ffc629"/><rect x="118" y="166" width="12" height="28" fill="#ffc629"/><g class="cars">' + times(5, function () { return '<g>' + ['A', 'B', 'C'].map(function (l) { return '<g class="' + l + '">' + car(l) + '</g>'; }).join('') + '</g>'; }) + '</g>' + ['A', 'B', 'C'].map(function (l) { return '<g transform="translate(' + park[l] + ' ' + lanes[l] + ')">' + car(l) + '</g>'; }).join(''),
    start: function (root) {
      var track = {}, cars = $$(root, '.cars > g').map(function (g) { return { g: g, A: $(g, '.A'), B: $(g, '.B'), C: $(g, '.C'), l: '' }; }), order = 'BACABCCBAC';
      ['A', 'B', 'C'].forEach(function (l) { track[l] = $(root, '.t' + l); });
      return function (t) {
        cars.forEach(function (c, i) {
          var u = t / 6 + i / 5, k = Math.floor(u), f = u - k, l = order[(k * 5 + i) % 10], p = track[l].getPointAtLength(30 + f * (park[l] + (l === 'B' ? 30 : 44)));
          if (c.l !== l) { c.l = l; ['A', 'B', 'C'].forEach(function (x) { set(c[x], 'display', x === l ? 'inline' : 'none'); }); }
          move(c.g, p.x, p.y); set(c.g, 'opacity', Math.min(1, (1 - f) * 9).toFixed(2));
        });
      };
    } };

  /* 12. The tape stays put. Drag the flag back and the same events are read, and counted, again. */
  var marks = ['c', 't', 'c', 's', 't', 'c', 'd', 'c'];
  A['12'] = { w: 620, h: 300, hole: 'M150 10H470a140 140 0 0 1 0 280H150a140 140 0 0 1 0-280Z', still: 4.1,
    svg: '<rect x="-30" y="-30" width="680" height="360" fill="#0a4b52"/><path d="M-30 176H650V340H-30Z" fill="#06363c"/>' +
      [118, 502].map(function (x) { return '<g transform="translate(' + x + ' 150)"><circle r="104" fill="#13646c"/><circle r="92" fill="#062a2f"/><g class="hub"><g fill="#ff9cc5"><path d="M-15 0L-24 -76Q0 -88 24 -76L15 0Z"/><path d="M-15 0L-24 -76Q0 -88 24 -76L15 0Z" transform="rotate(120)"/><path d="M-15 0L-24 -76Q0 -88 24 -76L15 0Z" transform="rotate(240)"/><circle r="28"/></g><circle r="11" fill="#062a2f"/></g></g>'; }).join('') +
      '<rect x="86" y="148" width="448" height="74" fill="#ffe38a"/>' + marks.map(function (m, i) {
        var x = 114 + i * 56, s = { c: '<circle r="10"/>', t: '<path d="M0 -11L11 9H-11Z"/>', s: '<rect x="-9.5" y="-9.5" width="19" height="19"/>', d: '<path d="M0 -13L12 0 0 13 -12 0Z"/>' }[m];
        return (i ? '<path d="M' + (x - 28) + ' 148V222" stroke="#b99a34" stroke-width="2"/>' : '') + '<g transform="translate(' + x + ' 173)" fill="' + (m === 's' || m === 'd' ? '#a10d4d' : '#052e33') + '">' + s + '</g><text x="' + x + '" y="213" text-anchor="middle" font-size="18" fill="#052e33">' + i + '</text>'; }).join('') +
      '<g class="flag"><path d="M0 -56V74" stroke="#ff9cc5" stroke-width="8"/><path d="M-4 -56H88L70 -34 88 -12H-4Z" fill="#ff9cc5"/><text x="36" y="-26" text-anchor="middle" font-size="24" fill="#052e33">read</text></g>' +
      '<g transform="translate(310 256)"><text class="n" text-anchor="middle" font-size="25" fill="#f3faf8">0 circles so far</text></g>',
    start: function (root) {
      var hubs = $$(root, '.hub'), flag = $(root, '.flag'), n = $(root, '.n'), said = '';
      return function (t) {
        var c = t % 9, p = c < 6.4 ? c / 6.4 : 1 - ease((c - 7) / 1.4), x = 90 + 440 * Math.max(0, p), count = 0;
        marks.forEach(function (m, i) { if (m === 'c' && x > 114 + i * 56) count++; });
        move(flag, x, 148); hubs.forEach(function (h) { set(h, 'transform', 'rotate(' + (p * 520).toFixed(1) + ')'); });
        var s = count + (count === 1 ? ' circle' : ' circles') + ' so far'; if (s !== said) n.textContent = said = s;
      };
    } };

  /* 13. A box that comes apart into numbered slices */
  function slab(h, top, side, right, extra) {
    return '<g stroke="#0e1a44" stroke-width="3" stroke-linejoin="round"><path d="M-78 0L0 39V' + (39 + h) + 'L-78 ' + h + 'Z" fill="' + side + '"/><path d="M78 0L0 39V' + (39 + h) + 'L78 ' + h + 'Z" fill="' + right + '"/><path d="M0 -39L78 0 0 39 -78 0Z" fill="' + top + '"/>' + (extra || '') + '</g>';
  }
  function balloon(n, x, y, lx) { return '<path d="M' + lx + ' ' + y + 'H' + x + '" stroke="#0e1a44" stroke-width="2"/><circle cx="' + x + '" cy="' + y + '" r="15" fill="#fff" stroke="#0e1a44" stroke-width="2.5"/><text x="' + x + '" y="' + (y + 7) + '" text-anchor="middle" font-size="20" fill="#0e1a44">' + n + '</text>'; }
  A['13'] = { w: 300, h: 340, hole: 'M150 10L288 90V250L150 330 12 250V90Z', still: 2.4,
    svg: '<rect x="-30" y="-30" width="360" height="400" fill="#fff"/><g transform="translate(22 26) scale(.87)"><path class="axis" d="M150 40V310" stroke="#9fb0ff" stroke-width="2.5" stroke-dasharray="7 6"/>' +
      '<g class="q0">' + slab(22, '#fff', '#fff', '#e9edff', '<path d="M-64 18l12 6M-44 28l12 6M-24 38l12 6" stroke="#1f35e0" stroke-width="5"/>') + balloon(1, 112, 12, 78) + '</g>' +
      '<g class="q1">' + slab(22, '#5468f0', '#1f35e0', '#1626a8', '<path d="M-34 -5L0 -22 34 -5M-34 5L0 22 34 5" fill="none" stroke="#fff"/>') + balloon(2, -112, 12, -78) + '</g>' +
      '<g class="q2">' + slab(22, '#fff', '#fff', '#e9edff', '<path d="M14 46V34M28 39V20M42 32V22M56 25V8" stroke="#1f35e0" stroke-width="7"/>') + balloon(3, 112, 12, 78) + '</g>' +
      '<g class="q3">' + slab(10, '#fff', '#fff', '#e9edff', '<text transform="matrix(.894 -.447 .894 .447 5.5 2.7)" text-anchor="middle" font-size="17" fill="#0e1a44" stroke="none">database</text>') + balloon(4, -112, 5, -78) + '</g></g>',
    start: function (root) {
      var q = [0, 1, 2, 3].map(function (i) { return $(root, '.q' + i); }), b = $$(root, 'circle, text, .q0 > path, .q1 > path, .q2 > path, .q3 > path');
      return function (t) {
        var c = t % 7, g = c < 3.5 ? ease((c - 0.3) / 1.6) : 1 - ease((c - 4.6) / 1.4), base = 205 + 38 * g;
        [0, 22, 44, 54].forEach(function (up, i) { move(q[i], 150, base - up - i * 36 * g); });
        b.forEach(function (e) { if (e.parentNode.tagName === 'g' && /^q/.test(e.parentNode.getAttribute('class') || '')) set(e, 'opacity', Math.max(0, g * 2 - 1).toFixed(2)); });
      };
    } };

  /* 14. A person, drawn from nothing but short strokes */
  var edge = [[48, 128, 172], [62, 106, 196], [80, 92, 212], [100, 84, 222], [122, 81, 227], [140, 80, 228], [152, 72, 227], [166, 62, 225], [178, 54, 221], [188, 68, 216], [197, 73, 212], [205, 69, 208], [213, 76, 205], [221, 71, 202], [234, 76, 198], [248, 90, 194], [260, 116, 192], [276, 124, 194], [290, 112, 208], [304, 80, 238], [320, 48, 262]];
  function span(y) { for (var i = 1; i < edge.length; i++) if (y <= edge[i][0]) { var a = edge[i - 1], b = edge[i], f = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; } return [48, 262]; }
  A['14'] = { w: 300, h: 340, hole: 'M10 10H290V330H10Z', still: 0,
    svg: '<rect x="-30" y="-30" width="360" height="400" fill="#d3dedd"/><rect x="34" y="34" width="244" height="282" fill="#9fb0ae"/><rect x="26" y="26" width="244" height="282" fill="#141c1b"/><rect x="40" y="40" width="216" height="254" fill="#fdfefd"/><g transform="translate(16 7) scale(.88 .895)">' +
      (function () { var r = seeded(88), col = ['#b98500', '#a32a52', '#6d5fae', '#15808a', '#3e86b8', '#d4527f', '#3a8a60', '#e06a0d', '#5f8a53', '#3f57b0'], o = '';
        for (var y = 50; y < 320; y += 8) { var s = span(y), x = s[0]; while (x < s[1] - 8) { var w = Math.min(s[1] - x, 16 + r() * 46); o += '<path d="M' + x.toFixed(0) + ' ' + y + 'h' + Math.max(5, w - 6).toFixed(0) + '" data-y="' + y + '" stroke="' + col[Math.floor(r() * 10)] + '" stroke-width="4.5"/>'; x += w; } } return o; })() + '</g>',
    start: function (root) {
      var p = $$(root, 'path'), y = p.map(function (e) { return +e.dataset.y; });
      return function (t) {
        var c = t % 9; p.forEach(function (e, i) {
          var gone = t > 0 && c > 0.4 ? ease((c - 0.4 - y[i] / 900) * 4) : 0, back = ease((c - 1.8 - ((i * 37) % 100) / 100 * 4.6) * 3);
          var v = 1 - gone + gone * back; set(e, 'opacity', (0.22 + 0.78 * v).toFixed(2));
        });
      };
    } };
})(window.SV);
