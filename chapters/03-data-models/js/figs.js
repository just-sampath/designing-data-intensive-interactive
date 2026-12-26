/* Small drawings that stand beside the prose. All of them are 360 units wide, with lettering big enough to survive a narrow phone. */
(function () {
  'use strict';
  var CR = window.CR, F = CR.figs = {};
  function t(x, y, s, cls, a) { return '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : '') + (a ? ' text-anchor="' + a + '"' : '') + '>' + s + '</text>'; }
  function box(x, y, w, h, cls) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="' + (cls || 'f-box') + '"/>'; }
  function dot(x, y, r, cls) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="' + (cls || 'f-dot') + '"/>'; }
  function line(a, b, c, d, cls) { return '<path d="M' + a + ' ' + b + 'L' + c + ' ' + d + '" class="' + (cls || 'f-line') + '"/>'; }
  function head(x, y, an, cls) { return '<path d="M0 0L-10 -5V5Z" transform="translate(' + x + ' ' + y + ') rotate(' + an + ')" class="' + (cls || 'f-head') + '"/>'; }
  function arrow(a, b, c, d, cls, hc) { return line(a, b, c, d, cls) + head(c, d, Math.atan2(d - b, c - a) * 180 / Math.PI, hc); }
  function fig(name, h, say, note, ink) { F[name] = '<figure class="fig"><svg viewBox="0 0 360 ' + h + '" role="img" aria-label="' + say + '">' + ink + '</svg><figcaption>' + note + '</figcaption></figure>'; }

  /* sheet 4: where the bytes lie */
  function strip(y, on) { var s = ''; for (var i = 0; i < 24; i++) s += box(i * 15 + 0.5, y, 14, 30, on.indexOf(i) >= 0 ? 'f-hot' : 'f-cell'); return s; }
  fig('disk', 158, 'Two strips of disk blocks. As one document, voyage 101 fills seven blocks in a row. As three tables, its blocks lie in three separate places.',
    'The marked blocks belong to voyage 101. One stretch of disk to read, or three.',
    t(0, 16, 'As one document', 'f-b') + strip(26, [8, 9, 10, 11, 12, 13, 14]) + t(0, 96, 'As rows in three tables', 'f-b') + strip(106, [3, 10, 11, 18, 19, 20, 21]) +
    [3.5, 11, 20].map(function (x) { return head(x * 15 + 0.5, 138, -90); }).join(''));

  /* sheet 6: saved IDs, fresh details */
  fig('hydrate', 196, 'A saved list holds only the voyage numbers 104, 107 and 110. Each number is followed to its current arrival time and free seats.',
    'The list is worked out once and saved. The right-hand side is fetched afresh each time somebody opens it.',
    t(0, 16, 'Saved list', 'f-b') + t(150, 16, 'Looked up on opening', 'f-b') +
    [['104', '09:52, 14 seats'], ['107', '10:20, 3 seats'], ['110', '11:05, full']].map(function (r, i) { var y = 28 + i * 54; return box(0.75, y, 78, 42, 'f-log') + t(40, y + 27, r[0], 'f-m', 'middle') + arrow(80, y + 21, 146, y + 21, 'f-run', 'f-mag') + box(150, y, 209, 42) + t(164, y + 27, r[1]); }).join(''));

  /* sheet 7: four shapes */
  function cell(x, y, name, verdict, ink) { return '<g transform="translate(' + x + ' ' + y + ')">' + t(0, 16, name, 'f-b') + ink + t(0, 126, verdict, 'f-s') + '</g>'; }
  function fan(x1, y1, x2, ys) { return ys.map(function (y) { return line(x1, y1, x2, y); }).join(''); }
  var three = [44, 66, 88], many = '', cross = '';
  for (var c = 0; c < 4; c++) for (var k = 0; k < 6; k++) many += '<g opacity="' + (1 - c * 0.24).toFixed(2) + '">' + dot(84 + c * 21, 36 + k * 12, 4.5, 'f-dot2') + '</g>';
  [[0, 0], [0, 1], [1, 0], [1, 2], [2, 1], [2, 2]].forEach(function (p) { cross += line(24, three[p[0]], 130, three[p[1]]); });
  fig('shapes', 282, 'Four small diagrams. One-to-few sits inside one box. One-to-many without limit trails off the edge. Many-to-one has many dots joined to a single dot. Many-to-many has crossing lines between two groups.',
    'What to do with each shape. The box means one record, with its parts inside.',
    cell(0, 0, 'One-to-few', 'Nest them', box(0.75, 28, 152, 78) + fan(30, 66, 116, three) + dot(30, 66, 9) + three.map(function (y) { return dot(116, y, 6, 'f-dot2'); }).join('')) +
    cell(196, 0, 'One-to-many, no limit', 'Each points back by ID', fan(20, 66, 84, [36, 48, 60, 72, 84, 96]) + dot(20, 66, 9) + many) +
    cell(0, 150, 'Many-to-one', 'Store its ID on each', fan(130, 66, 24, [38, 52, 66, 80, 94]) + [38, 52, 66, 80, 94].map(function (y) { return dot(24, y, 6, 'f-dot2'); }).join('') + dot(130, 66, 9)) +
    cell(196, 150, 'Many-to-many', 'One row per link', cross + three.map(function (y) { return dot(24, y, 7) + dot(130, y, 7, 'f-dot2'); }).join('')));

  /* sheet 16: one rule, drawn */
  fig('rule', 158, 'Three harbours in a row. A run goes from A to B, and reached goes from B to C. A new arrow, reached, curves from A over to C.',
    'The two lower arrows are what the body of the rule asks for. The upper one is the fact it adds.',
    '<path d="M36 96C90 22 262 22 320 92" class="f-run"/>' + head(323, 96, 52, 'f-mag') + t(180, 30, 'so: reached', 'f-m f-hotc', 'middle') +
    arrow(46, 110, 164, 110) + arrow(196, 110, 314, 110, 'f-line f-dash') + t(104, 100, 'run', 'f-m', 'middle') + t(254, 100, 'reached', 'f-m', 'middle') +
    [['A', 30], ['B', 180], ['C', 330]].map(function (p) { return dot(p[1], 110, 11) + t(p[1], 146, p[0], 'f-b', 'middle'); }).join(''));

  /* sheet 18: command, check, event, views */
  fig('flow', 330, 'A command, ship 10 crates, reaches a check. It can be refused there. If it is accepted it joins the end of the event log, and three views are worked out from the log.',
    'A command can be turned away at the check. Whatever gets past it is an event, and every view is worked out from the events.',
    '<rect x="0.75" y="6" width="130" height="50" rx="25" class="f-ask"/>' + t(66, 27, 'Command', 'f-b', 'middle') + t(66, 45, 'ship 10', 'f-m', 'middle') +
    arrow(132, 31, 164, 31, 'f-run', 'f-mag') + '<path d="M204 2L240 31L204 60L168 31Z" class="f-box"/>' + t(204, 36, 'Check', 'f-s', 'middle') + arrow(241, 31, 280, 31, 'f-line f-dash') + t(286, 36, 'refused') +
    arrow(204, 61, 204, 96, 'f-run', 'f-mag') + t(0, 90, 'Event log', 'f-b') +
    [['1', 'CratesReceived'], ['2', 'CratesShipped'], ['3', 'CratesCondemned'], ['4', 'CratesShipped']].map(function (r, i) { var y = 100 + i * 32; return box(0.75, y, 358, 32, i === 3 ? 'f-new' : 'f-log') + t(24, y + 21, r[0], 'f-s', 'end') + t(38, y + 21, r[1], 'f-m'); }).join('') +
    [60, 180, 300].map(function (x) { return arrow(x, 229, x, 268); }).join('') + [['Stock', 5], ['Losses', 125], ['Customs', 245]].map(function (v) { return box(v[1], 272, 110, 46) + t(v[1] + 55, 300, v[0], 'f-b', 'middle'); }).join(''));

  /* sheet 19: destroying a key */
  function row(y, title, gone) {
    var key = '<g transform="translate(190 ' + (y + 52) + ')"><circle r="8" cx="-10" class="' + (gone ? 'f-gone' : 'f-key') + '"/><path d="M-2 0H22M14 0V8M21 0V8" class="' + (gone ? 'f-gone' : 'f-key') + '"/>' + (gone ? '<path d="M-16 -14L20 16M20 -14L-16 16" class="f-run"/>' : '') + '</g>';
    return t(0, y + 16, title, 'f-b') + box(0.75, y + 28, 144, 48, 'f-log') + t(12, y + 48, '12 crates') + t(12, y + 67, 'x9f2 71aa 0c4e', 'f-m f-sm') + key + arrow(222, y + 52, 244, y + 52, gone ? 'f-line f-dash' : 'f-line') + t(252, y + 48, gone ? '12 crates' : '12 crates') + t(252, y + 67, gone ? 'from nobody' : 'Tobias Quill', gone ? 'f-s' : 'f-b');
  }
  fig('shred', 176, 'Above, an event with scrambled details and a key gives 12 crates from Tobias Quill. Below, the key has been destroyed, and the same event gives 12 crates from nobody in particular.',
    'The event itself never changes. Only the key goes.', row(0, 'While the key exists', false) + row(96, 'After it is destroyed', true));
})();
