/* The postage stamps, one per bay. The value printed on each is the bay's reading time in minutes. */
var Stamps = (function () {
  'use strict';
  var I = '#13235B', R = '#BE1E2D', K = '#CDA06A', G = '#2F7D57', P = '#FCFDFB', Y = '#F7DF80', A = '#9DBFDC';
  function box(x, y, w, h, f, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" ' + (extra || '') + '/>'; }
  function dot(x, y, r, f, extra) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '" ' + (extra || '') + '/>'; }
  function line(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + (c || I) + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function shape(d, f) { return '<path d="' + d + '" fill="' + f + '"/>'; }
  function parcel(x, y, w, h) { return box(x, y, w, h, K) + box(x + w * 0.44, y, w * 0.12, h, R) + box(x, y + h * 0.42, w, h * 0.14, R); }
  /* Art area is 80 wide and 74 high. */
  var ART = [
    [A, dot(26, 30, 15, P) + line('M26 21v9l7 4') + dot(56, 44, 15, Y) + line('M56 35v9h8', R)],
    [Y, parcel(18, 26, 44, 34) + line('M40 26c-14-18-20 0 0 0c20 0 14-18 0 0', R)],
    ['#E8B9B4', shape('M14 24h38l14 14-14 14H14z', P) + dot(52, 38, 3.5, I) + line('M21 33h22M21 42h16')],
    ['#C4E3C8', box(18, 12, 34, 48, P) + line('M24 22h20M24 30h14', G) + dot(50, 46, 12, A, 'stroke="' + I + '" stroke-width="4"') + line('M59 55l9 9', I, 5)],
    [K, line('M40 16v40M22 26h36M28 60h24') + shape('M12 40h20a10 8 0 0 1-20 0z', P) + shape('M48 34h20a10 8 0 0 1-20 0z', P) + line('M22 26v14M58 26v8', I, 2)],
    ['#D7E7D9', box(14, 48, 52, 8, I) + line('M22 42l36-10', R, 6) + dot(60, 28, 7, I) + line('M18 20h4M28 20h14M48 20h4', I, 4)],
    ['#D9C2A0', [0, 1, 2].map(function (r) { return [0, 1, 2].map(function (c) { return box(16 + c * 17, 12 + r * 17, 14, 14, r === 1 && c === 1 ? R : P, 'stroke="' + I + '" stroke-width="2"'); }).join(''); }).join('')],
    ['#C4E3C8', box(10, 14, 22, 46, P) + box(48, 14, 22, 46, P) + line('M27 24C40 24 40 48 53 48M27 48C40 48 40 24 53 24', R) + line('M27 36h26', I)],
    [A, box(20, 10, 40, 52, I) + box(24, 14, 32, 13, Y) + box(24, 30, 32, 13, P) + box(24, 46, 32, 13, P) + line('M36 21h8M36 37h8M36 53h8')],
    ['#E3C397', line('M10 36h60M10 62h60', I, 4) + parcel(14, 18, 20, 16) + parcel(42, 12, 24, 22) + parcel(20, 46, 26, 14) + parcel(52, 48, 14, 12)],
    [Y, shape('M18 50a22 22 0 0 1 44 0z', R) + box(12, 50, 56, 7, I) + dot(40, 26, 4, I) + line('M14 24l6 5M66 24l-6 5', I)],
    ['#D7E7D9', box(14, 12, 30, 40, P, 'transform="rotate(-6 29 32)"') + box(38, 18, 30, 40, P, 'transform="rotate(5 53 38)" stroke="' + I + '" stroke-width="1.5"') + line('M20 24h16M20 32h16M44 28h18M44 36h12') + dot(42, 54, 10, R) + line('M37 54l4 4 6-8', P, 3)],
    ['#F0D9BE', box(12, 18, 16, 44, G) + box(32, 18, 16, 44, R) + box(52, 18, 16, 44, I) + dot(25, 41, 2, P) + dot(45, 41, 2, P) + dot(65, 41, 2, P)],
    [A, dot(40, 36, 20, P, 'stroke="' + I + '" stroke-width="5" stroke-dasharray="8 5"') + dot(40, 36, 6, R) + line('M40 36l10-9', R, 4)],
    ['#E8B9B4', shape('M22 62V28a18 18 0 0 1 36 0v34z', R) + box(30, 28, 20, 5, I) + box(18, 60, 44, 5, I) + box(32, 40, 16, 11, P)],
    [I, dot(56, 20, 9, Y) + dot(60, 17, 8, I) + box(12, 34, 52, 28, P) + [18, 30, 42, 54].map(function (x) { return box(x - 1, 41, 7, 9, Y); }).join('') + shape('M8 34L38 20l30 14z', R)],
    ['#E3C397', box(16, 14, 48, 46, '#C4E3C8') + line('M24 24h32M24 33h32M24 42h20', G)]
  ];
  function edge() {
    /* Perforations: half circles bitten out of a 100 by 120 sheet. */
    var d = 'M0 0', i;
    for (i = 0; i < 10; i++) d += 'h2.5a2.5 2.5 0 0 0 5 0h2.5';
    for (i = 0; i < 12; i++) d += 'v2.5a2.5 2.5 0 0 0 0 5v2.5';
    for (i = 0; i < 10; i++) d += 'h-2.5a2.5 2.5 0 0 0 -5 0h-2.5';
    for (i = 0; i < 12; i++) d += 'v-2.5a2.5 2.5 0 0 0 0 -5v-2.5';
    return d + 'z';
  }
  var EDGE = edge();
  /* The postmark. On a navy picture it gets a paper disc behind it, or the ink would vanish. */
  function mark(dark) {
    return '<g class="postmark" fill="none" stroke="' + I + '" stroke-width="2.6">' + (dark ? '<circle cx="66" cy="78" r="26" fill="' + P + '" stroke="none"/>' : '') +
      '<g opacity=".82"><circle cx="66" cy="78" r="23"/><circle cx="66" cy="78" r="16"/><path d="M2 66q7-6 14 0t14 0t13 0M2 77q7-6 14 0t14 0t13 0M2 88q7-6 14 0t14 0t13 0"/><path d="M58 78l6 6l11-13" stroke-width="4"/></g></g>';
  }
  function svg(i, minutes, cancelled) {
    var a = ART[i];
    return '<svg viewBox="0 0 100 120" aria-hidden="true" focusable="false"><path d="' + EDGE + '" fill="' + P + '"/>' +
      '<g transform="translate(10 10)">' + box(0, 0, 80, 74, a[0]) + a[1] + '</g>' +
      '<text x="11" y="107" font-family="Sofia Sans Extra Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="24" fill="' + I + '">' + (minutes ? minutes + ' min' : 'Desk') + '</text>' +
      (cancelled ? mark(a[0] === I) : '') + '</svg>';
  }
  return { svg: svg };
})();
