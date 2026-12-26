/* Core Log: small cut-paper drawings that sit beside the text */
(function () {
  'use strict';
  var CL = window.CL, FIG = {};
  function sheet(x, y, w, hh, seed, fill, extra) { return '<path d="' + CL.cut(x, y, w, hh, seed, 1.8) + '" style="fill:' + fill + '"' + (extra || '') + '/>'; }
  function word(x, y, s, fill, anchor, size) { return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 16) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + ' style="fill:' + (fill || 'var(--ink)') + '">' + s + '</text>'; }
  function wrap(hh, body, label) { return '<svg viewBox="0 0 400 ' + hh + '" role="img" aria-label="' + label + '">' + body + '</svg>'; }
  function line(a, b, style, w, extra) { return '<path d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '" fill="none" style="stroke:' + style + '" stroke-width="' + w + '"' + (extra || '') + '/>'; }
  var CAV = 'var(--cav)', CINK = 'var(--cink)', HOT = 'var(--hot)', HOTINK = 'var(--hotink)', INK = 'var(--ink)', LINE = 'var(--line)';

  /* the walk is worked out here, not drawn by hand: greedy steps on each floor, then down */
  FIG.hnsw = function () {
    var P = [[.06, .3], [.52, .12], [.95, .62], [.3, .78], [.76, .46], [.6, .8], [.17, .56], [.4, .42], [.86, .14], [.72, .62], [.9, .88], [.1, .9], [.28, .1], [.47, .66]], q = [.67, .82];
    var floors = [[0, 1, 2], [0, 1, 2, 3, 4, 5, 6], P.map(function (_, i) { return i; })], names = ['A few vectors, long hops', 'More vectors, shorter hops', 'Every vector'];
    function d(a, b) { return Math.hypot(a[0] - b[0], (a[1] - b[1]) * .7); }
    var at = 0, s = '', over = '', prev = null;
    floors.forEach(function (F, f) {
      var top = 28 + f * 112;
      function xy(p) { return [58 - p[1] * 38 + p[0] * 318, top + 8 + p[1] * 58]; }
      var c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (p) { var z = xy([p[0] * 1.06 - .03, p[1] * 1.24 - .12]); return z[0].toFixed(1) + ',' + z[1].toFixed(1); }).join(' ');
      s += word(20, top - 9, names[f]) + '<polygon points="' + c + '" style="fill:' + CAV + '"/>';
      var near = {}; F.forEach(function (i) { near[i] = F.filter(function (j) { return j !== i; }).sort(function (a, b) { return d(P[i], P[a]) - d(P[i], P[b]); }).slice(0, 3); });
      F.forEach(function (i) { near[i].forEach(function (j) { s += line(xy(P[i]), xy(P[j]), CINK, 1.3, ' opacity=".34"'); if (near[j].indexOf(i) < 0) near[j].push(i); }); });
      if (prev) over += line(prev, xy(P[at]), HOT, 3, ' stroke-dasharray="3 6"');
      var path = [at]; for (;;) { var best = near[at].slice().sort(function (a, b) { return d(P[a], q) - d(P[b], q); })[0]; if (d(P[best], q) >= d(P[at], q)) break; at = best; path.push(at); }
      F.forEach(function (i) { var z = xy(P[i]); s += '<circle cx="' + z[0].toFixed(1) + '" cy="' + z[1].toFixed(1) + '" r="4.5" style="fill:' + CINK + '"/>'; });
      for (var k = 1; k < path.length; k++) over += line(xy(P[path[k - 1]]), xy(P[path[k]]), HOT, 5, ' stroke-linecap="round"');
      path.forEach(function (i) { var z = xy(P[i]); over += '<circle cx="' + z[0].toFixed(1) + '" cy="' + z[1].toFixed(1) + '" r="6" style="fill:' + HOT + '"/>'; });
      prev = xy(P[at]);
      if (f === 2) { var z = xy(q); over += '<path d="M' + z[0] + ' ' + (z[1] - 9) + 'l8 9-8 9-8-9z" fill="#45bdb6" stroke="#fff" stroke-width="2"/>'; }
    });
    return wrap(330, s + over, 'Three floors of linked points. A bold path hops across the top floor, drops to the middle one, then to the bottom, and ends beside the question.');
  };

  /* which files each version of a table lists */
  FIG.versions = function () {
    var files = ['a', 'b', 'c', 'd', 'b2'], rows = [['Version 1', 'at first', [1, 1, 1, 0, 0]], ['Version 2', 'insert', [1, 1, 1, 1, 0]], ['Version 3', 'delete a row', [1, 0, 1, 1, 1]]], s = '';
    files.forEach(function (f, i) { s += word(154 + i * 54, 20, 'file ' + f, INK, 'middle', 15); });
    rows.forEach(function (r, k) {
      var y = 32 + k * 58; s += word(0, y + 20, r[0], INK) + word(0, y + 39, r[1], 'var(--soft)', '', 15);
      r[2].forEach(function (on, i) {
        var x = 131 + i * 54, fresh = on && k && !rows[k - 1][2][i], gone = !on && k && rows[k - 1][2][i];
        if (on) s += sheet(x, y, 46, 44, k * 9 + i + 2, fresh ? HOT : CAV) + word(x + 23, y + 28, files[i], fresh ? HOTINK : CINK, 'middle', 18);
        else if (gone) s += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="42" height="40" fill="none" style="stroke:' + INK + '" stroke-width="2" stroke-dasharray="5 5"/>' + word(x + 23, y + 28, files[i], INK, 'middle', 18);
      });
    });
    return wrap(204, s, 'Version 1 lists files a, b and c. Version 2 adds file d. Version 3 lists b2 in place of b, which is still on disk.');
  };

  /* row groups by columns */
  FIG.groups = function () {
    var g = ['January', 'February', 'March', 'April'], s = '', n = 8;
    s += word(80 + 38 + 17, 18, 'pit', INK, 'middle') + word(80 + 4 * 38 + 17, 18, 'tonnes', INK, 'middle');
    g.forEach(function (m, r) { var y = 28 + r * 44; s += word(0, y + 23, m); for (var c = 0; c < n; c++) { var on = r === 2 && (c === 1 || c === 4); s += sheet(84 + c * 38, y, 33, 36, r * 11 + c + 1, on ? HOT : CAV, !on && r !== 2 && c !== 1 && c !== 4 ? ' opacity=".62"' : ''); } });
    return wrap(206, s, 'A table cut into four monthly row groups and eight columns, 32 pieces in all. Only the pit and tonnes pieces for March are lit.');
  };

  /* asking per row, asking per batch */
  FIG.batch = function () {
    var s = '', i, n = 12;
    s += word(0, 18, 'One row at a time: the plan is read 12 times');
    for (i = 0; i < n; i++) { var x = i * 33.2; s += sheet(x, 28, 14, 40, i + 3, HOT) + word(x + 7, 54, '?', HOTINK, 'middle') + sheet(x + 16, 28, 13, 40, i + 40, CAV); }
    s += word(0, 100, 'One batch: the plan is read once');
    s += sheet(0, 110, 14, 40, 5, HOT) + word(7, 136, '?', HOTINK, 'middle') + sheet(18, 110, n * 15, 40, 9, CAV);
    for (i = 1; i < n; i++) s += line([18 + i * 15, 113], [18 + i * 15, 147], CINK, 1.5, ' opacity=".4"');
    return wrap(154, s, 'Top: twelve values, each with its own question mark. Bottom: one question mark followed by the same twelve values in one block. The bottom row is less than half as long.');
  };

  /* a server next door, or a library inside */
  FIG.inside = function () {
    var s = word(0, 18, 'Database server') + word(222, 18, 'Embedded engine');
    s += sheet(0, 30, 74, 92, 4, CAV) + word(37, 72, 'your', CINK, 'middle') + word(37, 91, 'app', CINK, 'middle');
    s += line([76, 76], [108, 76], INK, 4, ' stroke-dasharray="6 5"') + sheet(110, 30, 74, 92, 6, HOT) + word(147, 82, 'engine', HOTINK, 'middle') + sheet(110, 134, 74, 34, 8, CINK) + word(147, 157, 'files', CAV, 'middle') + word(37, 142, 'network', INK, 'middle', 15) + line([62, 128], [90, 86], INK, 1.5);
    s += sheet(222, 30, 178, 92, 11, CAV) + word(262, 82, 'your app', CINK, 'middle') + sheet(308, 44, 80, 64, 13, HOT) + word(348, 82, 'engine', HOTINK, 'middle') + sheet(308, 134, 80, 34, 15, CINK) + word(348, 157, 'files', CAV, 'middle');
    return wrap(174, s, 'Left: your app talks over a network to a separate engine that owns the files. Right: the engine sits inside your app and opens the files itself.');
  };

  /* terms as a map of letters, searched with one edit allowed */
  FIG.letters = function () {
    var s = '', step = 40;
    function cell(x, y, ch, kind, seed) { return kind === 'on' ? sheet(x, y, 32, 34, seed, HOT) + word(x + 16, y + 23, ch, HOTINK, 'middle', 18) : kind === 'cut' ? '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="30" height="32" style="fill:var(--bg);stroke:' + INK + '" stroke-width="1.6" stroke-dasharray="4 4"/>' + word(x + 16, y + 23, ch, INK, 'middle', 18) : sheet(x, y, 32, 34, seed, CAV) + word(x + 16, y + 23, ch, CINK, 'middle', 18); }
    function link(a, b, on) { return line(a, b, on ? HOT : INK, on ? 5 : 2, on ? '' : ' opacity=".6"'); }
    var y1 = 10, y2 = 66, y3 = 128;
    s += link([26, y1 + 17], [226, y1 + 17], 1) + link([140, y1 + 17], [182, y2 + 17], 0) + link([182, y2 + 17], [222, y2 + 17], 0) + link([26, y3 + 17], [186, y3 + 17], 0);
    'quartz'.split('').forEach(function (c, i) { s += cell(i * step, y1, c, 'on', i + 2); });
    'ry'.split('').forEach(function (c, i) { s += cell(166 + i * step, y2, c, '', i + 12); });
    'slate'.split('').forEach(function (c, i) { s += cell(i * step, y3, c, i > 1 ? 'cut' : '', i + 22); });
    s += word(250, y1 + 23, '1 edit: a match') + word(250, y2 + 23, '2 edits: stop') + word(212, y3 + 23, '2 edits after two letters');
    return wrap(172, s, 'The search for quarz follows q, u, a, r, t, z with one edit. The branch to quarry stops at two edits, and slate is given up after s and l.');
  };

  CL.$$('.fig[data-fig]').forEach(function (f) { f.insertAdjacentHTML('afterbegin', FIG[f.dataset.fig]()); });
})();
