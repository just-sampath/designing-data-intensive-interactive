/* Poster pictures, one per track, drawn from the same few shapes: rails, wagons, signals. */
window.Art = (function () {
  'use strict';
  var C = { ink: '#08272b', night: '#0c3b40', deep: '#062a2e', lamp: '#ffc629', stop: '#cf3515', go: '#0c7a4a', sky: '#8fd0e8', mint: '#9fe0be', lilac: '#cbb8f5', clay: '#ff9a5c', white: '#ffffff' };
  var rail = function (d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + (c || C.ink) + '" stroke-width="' + (w || 14) + '" stroke-linejoin="round"/>'; };
  var dot = function (x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; };
  var box = function (x, y, w, h, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; };
  var word = function (x, y, s, t, c) { return '<text x="' + x + '" y="' + y + '" font-family="Sofia Sans Extra Condensed, Arial Narrow, sans-serif" font-weight="900" font-size="' + s + '" text-anchor="middle" fill="' + (c || C.ink) + '">' + t + '</text>'; };
  /* a wagon standing on y */
  var wagon = function (x, y, c, letter, s) {
    s = s || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + box(0, -58, 92, 46, c) + dot(20, -9, 9, C.ink) + dot(72, -9, 9, C.ink) + box(92, -24, 14, 6, C.ink) + (letter ? word(46, -22, 42, letter) : '') + '</g>';
  };
  var A = {};
  A.why = function () { /* a yard clock at ten, wagons waiting under it */
    var s = dot(360, 176, 150, C.white) + rail('M360 176V74', C.ink, 16) + rail('M360 176L300 132', C.ink, 22) + dot(360, 176, 16, C.stop);
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; s += rail('M' + (360 + 118 * Math.sin(a)) + ' ' + (176 - 118 * Math.cos(a)) + 'L' + (360 + 136 * Math.sin(a)) + ' ' + (176 - 136 * Math.cos(a)), C.ink, i % 3 ? 5 : 12); }
    s += box(-10, 400, 640, 12, C.ink);
    ['B', 'C', 'A', 'F', 'D'].forEach(function (l, i) { s += wagon(20 + i * 118, 402, [C.sky, C.stop, C.white, C.mint, C.lilac][i], l, 1.08); });
    return s;
  };
  A.pipe = function () {
    var s = rail('M-20 232H640', C.ink, 26);
    s += box(30, 152, 130, 160, C.stop) + dot(270, 232, 84, C.white) + '<path d="M390 146h150l-50 172H440z" fill="' + C.lamp + '"/>';
    s += rail('M62 196h66M62 232h66M62 268h66', C.white, 14) + rail('M236 206h68M236 232h50M236 258h32', C.ink, 14);
    s += rail('M430 206h70M446 246h38', C.ink, 14);
    return s;
  };
  A.sort = function () {
    var s = rail('M-20 90H190C300 90 300 220 400 220H640', C.white, 16) + rail('M-20 220H640', C.white, 16) + rail('M-20 350H190C300 350 300 220 400 220', C.white, 16);
    [[C.lamp, 1, 90], [C.sky, 2, 220], [C.mint, 3, 350]].forEach(function (r) { for (var i = 0; i < 4; i++) { var h = 26 + (i * 3 + r[1]) * 5; s += box(14 + i * 48, r[2] - 8 - h, 38, h, r[0]); } });
    for (var i = 0; i < 5; i++) s += box(408 + i * 40, 212 - 30 - i * 26, 32, 30 + i * 26, [C.lamp, C.sky, C.mint, C.lamp, C.sky][i]);
    return s;
  };
  A.dfs = function () {
    var s = '', col = [C.lamp, C.sky, C.stop, C.mint];
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
      var x = 40 + c * 142, y = 26 + r * 138, dead = r === 1 && c === 2;
      s += '<path d="M' + x + ' ' + (y + 34) + 'l58 -32 58 32v78h-116z" fill="' + (dead ? C.deep : C.white) + '"/>';
      if (dead) s += rail('M' + (x + 30) + ' ' + (y + 48) + 'l56 50m0 -50l-56 50', C.stop, 13);
      else for (var k = 0; k < 3; k++) s += box(x + 12 + k * 33, y + 58, 26, 40, col[(r * 4 + c + k * (k + 1)) % 4]);
    }
    return s;
  };
  A.objects = function () {
    var s = '<path d="M170 190h300l-44 260H214z" fill="' + C.ink + '"/>' + box(150, 172, 340, 30, C.ink);
    [[200, 60, C.white, -12, 'a/b'], [330, 30, C.lamp, 8, 'a/c/d'], [440, 90, C.stop, 18, 'z']].forEach(function (t) {
      s += '<g transform="translate(' + t[0] + ' ' + t[1] + ') rotate(' + t[3] + ')"><path d="M-62 -26h92l32 26 -32 26h-92z" fill="' + t[2] + '"/>' + dot(34, 0, 7, C.ink) + word(-18, 13, 36, t[4], t[2] === C.stop ? C.white : C.ink) + '</g>';
    });
    return s + rail('M250 262l22 130M320 262v130M390 262l-22 130', C.mint, 12);
  };
  A.sched = function () {
    var s = box(-10, 74, 640, 26, C.ink) + box(70, 74, 20, 380, C.ink) + box(520, 74, 20, 380, C.ink);
    [[150, C.stop, 0], [264, C.go, 1], [378, C.stop, 0]].forEach(function (m) {
      s += box(m[0], 100, 84, 176, C.deep) + dot(m[0] + 42, 144, 30, m[2] ? '#1b4a50' : m[1]) + dot(m[0] + 42, 228, 30, m[2] ? '#39d98a' : '#1b4a50');
    });
    return s + rail('M192 460V300M306 460V300M420 460V300', C.ink, 12) + wagon(258, 400, C.white, 'C', 1.05);
  };
  A.mr = function () {
    var s = '', i, col = [C.stop, C.lamp, C.go];
    for (i = 0; i < 9; i++) s += dot(60 + (i % 3) * 52, 90 + Math.floor(i / 3) * 128 + (i % 2) * 30, 21, col[(i * 2 + Math.floor(i / 3)) % 3]);
    s += '<path d="M232 20L352 150v140L232 420z" fill="' + C.ink + '"/>';
    for (i = 0; i < 3; i++) { s += rail('M352 ' + (170 + i * 50) + 'H470', col[i], 26); s += dot(530, 90 + i * 130, 44 - i * 7, col[i]); s += rail('M470 ' + (170 + i * 50) + 'L530 ' + (90 + i * 130), col[i], 26); }
    return s;
  };
  A.shuffle = function () {
    var s = '', y = [70, 220, 370], col = [C.lamp, C.sky, C.stop];
    y.forEach(function (a) { y.forEach(function (b, j) { s += rail('M110 ' + a + 'C300 ' + a + ' 300 ' + b + ' 470 ' + b, col[j], 17); }); });
    y.forEach(function (a, i) { s += box(20, a - 40, 100, 80, C.white) + word(70, a + 21, 62, ['1', '2', '3'][i]); s += box(464, a - 40, 170, 80, col[i]) + word(530, a + 21, 62, ['A D', 'B E', 'C F'][i], i === 2 ? C.white : C.ink); });
    return s;
  };
  A.faults = function () {
    var s = box(-10, 330, 330, 18, C.ink) + box(420, 330, 260, 18, C.ink);
    for (var i = 0; i < 6; i++) if (i !== 3) s += box(10 + i * 102, 348, 50, 34, C.ink);
    s += wagon(70, 334, C.white, 'E', 1.35) + '<g transform="rotate(38 330 300)">' + wagon(262, 330, C.lamp, 'B', 1.35) + '</g>';
    return s + rail('M506 326V190', C.ink, 16) + dot(506, 128, 82, C.white) + rail('M468 90l76 76m0 -76l-76 76', C.stop, 26);
  };
  A.dataflow = function () {
    var s = '';
    [70, 250, 430].forEach(function (x, i) { s += box(x, 120, 130, 200, [C.white, C.lamp, C.white][i]) + '<path d="M' + (x - 18) + ' 124l83 -62 83 62z" fill="' + C.ink + '"/>'; });
    s += rail('M-20 330H640', C.ink, 18);
    s += '<path d="M-20 212H500c70 0 104 44 104 106H-20z" fill="' + C.stop + '"/>' + '<path d="M486 230c44 0 70 20 82 48h-82z" fill="' + C.sky + '"/>' + rail('M-20 286H470', C.white, 10);
    [60, 150, 330, 420, 540].forEach(function (x) { s += dot(x, 324, 19, C.ink); });
    return s + rail('M20 396H250M320 396H420M70 424H190', C.ink, 8);
  };
  A.joins = function () {
    var s = rail('M-20 80H120C260 80 260 220 390 220H640', C.ink, 20) + rail('M-20 360H120C260 360 260 220 390 220', C.ink, 20);
    s += wagon(-4, 72, C.stop, 'C', 1.25).replace(/fill="#08272b">C/, 'fill="#fff">C') + wagon(-4, 352, C.lamp, 'C', 1.25);
    s += wagon(372, 212, C.stop, '', 1.25) + wagon(498, 212, C.lamp, '', 1.25);
    return s + word(430, 186, 54, 'C', C.white) + word(556, 186, 54, 'C') + dot(262, 220, 26, C.white) + dot(262, 220, 13, C.go);
  };
  A.query = function () {
    var ways = ['M40 220C180 220 160 60 300 60S420 220 560 220', 'M40 220H560', 'M40 220C180 220 160 390 300 390S420 220 560 220'];
    var s = rail(ways[0], C.white, 16) + rail(ways[2], C.white, 16) + rail(ways[1], C.stop, 30);
    s += dot(40, 220, 44, C.ink) + dot(560, 220, 44, C.ink) + dot(300, 60, 20, C.ink) + dot(300, 390, 20, C.ink);
    return s + word(40, 240, 60, '?', C.white) + rail('M540 220l14 16 26 -32', C.lamp, 11);
  };
  A.flows = function () {
    var n = [[80, 110], [80, 330], [250, 110], [410, 220], [410, 60], [250, 380], [560, 150]], e = [[0, 2], [2, 3], [1, 3], [2, 4], [1, 5], [3, 6], [4, 6]];
    var s = e.map(function (x) { return rail('M' + n[x[0]].join(' ') + 'L' + n[x[1]].join(' '), C.ink, 12); }).join('');
    n.forEach(function (p, i) { s += box(p[0] - 40, p[1] - 30, 80, 60, i === 3 ? C.stop : i === 6 ? C.white : C.night); });
    return s + rail('M394 204l32 32m0 -32l-32 32', C.white, 10);
  };
  A.graphs = function () {
    var s = dot(330, 220, 250, '#b7a0ea') + dot(330, 220, 172, C.sky) + dot(330, 220, 96, C.lamp);
    [[0, 0, 0], [96, 40, 1], [96, 165, 1], [96, 280, 1], [172, 15, 2], [172, 100, 2], [172, 200, 2], [172, 320, 2]].forEach(function (p) { var a = p[1] * Math.PI / 180, x = 330 + p[0] * Math.cos(a), y = 220 + p[0] * Math.sin(a); s += dot(x, y, 30, C.ink) + word(x, y + 14, 42, p[2], C.white); });
    return s;
  };
  A.serve = function () {
    var s = '<path d="M90 330a220 220 0 0 1 440 0z" fill="' + C.lamp + '"/>', i;
    for (i = 0; i < 7; i++) { var a = Math.PI * (i + .5) / 7; s += rail('M' + (310 + 244 * Math.cos(a)) + ' ' + (330 - 244 * Math.sin(a)) + 'L' + (310 + 310 * Math.cos(a)) + ' ' + (330 - 310 * Math.sin(a)), C.lamp, 16); }
    return s + box(-10, 330, 640, 130, C.night) + rail('M250 450L304 332M390 450L318 332', C.white, 10) + rail('M262 424h112M278 390h80M291 362h52', C.white, 9) + box(272, 256, 78, 74, C.stop) + dot(311, 286, 13, C.white);
  };
  A.boss = function () {
    var s = dot(120, 118, 66, C.lamp) + dot(94, 104, 58, C.night), i;
    for (i = 0; i < 6; i++) s += rail('M-20 380C160 380 200 ' + (380 - i * 58) + ' 380 ' + (380 - i * 58) + 'H640', C.white, 11);
    [[5, 400, C.stop], [4, 470, C.sky], [3, 400, C.mint], [3, 506, C.mint], [2, 430, C.lilac], [1, 410, C.lamp], [1, 516, C.lamp], [0, 440, C.clay]].forEach(function (w) { s += wagon(w[1], 376 - w[0] * 58, w[2], '', .8); });
    return s;
  };
  A.sheet = function () {
    var s = box(200, 30, 300, 460, C.white);
    for (var i = 0; i < 6; i++) s += box(230, 70 + i * 62, 60, 30, [C.stop, C.ink, C.ink, C.go, C.ink, C.ink][i]) + box(308, 70 + i * 62, 150 - (i * 37) % 60, 30, C.ink);
    return s;
  };
  return { svg: function (id) { return '<svg viewBox="0 0 620 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + (A[id] ? A[id]() : '') + '</svg>'; }, colours: C };
})();
