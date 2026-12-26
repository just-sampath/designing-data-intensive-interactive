/* Core Log benches: map, text, angle, near, orders, and the core box */
(function () {
  'use strict';
  var CL = window.CL, E = CL.E, h = CL.h, num = CL.num, esc = CL.esc;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function chip(x, y, t, bg, fg, size) { var fs = size || 15, w = t.length * fs * .53 + 12; return '<rect x="' + (x - w / 2).toFixed(1) + '" y="' + (y - fs * .95).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (fs * 1.5).toFixed(1) + '" fill="' + bg + '"/><text x="' + x.toFixed(1) + '" y="' + (y + fs * .15).toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" fill="' + fg + '">' + t + '</text>'; }

  /* ---------- a window on a map ---------- */
  CL.bench('map', 'Draw a window on the map', 'drag a rectangle anywhere with a finger, pen or mouse. The list shows how many of the 400 dig sites each index has to look at. Then draw one that is wide and flat, and one that is tall and thin.', function (host, put) {
    var pts = E.sites(400, 8), ix = new E.SiteIndex(pts), q = { x0: .56, y0: .5, x1: .82, y1: .74 }, how = 'concat', from = null, say = CL.say(), list = h('ul', { class: 'cmp' }), H = 300;
    var NAME = { concat: 'Index on (latitude, longitude)', curve: 'Space-filling curve in a B-tree', rtree: 'R-tree' };
    function cells() { var out = []; (function cut(x, y, d) { var s = 1 / (1 << d); if (x > q.x1 || x + s <= q.x0 || y > q.y1 || y + s <= q.y0) return; if (d === 5 || (x >= q.x0 && x + s <= q.x1 && y >= q.y0 && y + s <= q.y1)) { out.push([x, y, s]); return; } cut(x, y, d + 1); cut(x + s / 2, y, d + 1); cut(x, y + s / 2, d + 1); cut(x + s / 2, y + s / 2, d + 1); })(0, 0, 0); return out; }
    function all() { return { concat: ix.concat(q), curve: ix.curve(q), rtree: ix.rtree(q) }; }
    var pic = CL.draw('pit', function (el, w) {
      H = Math.round(clamp(w * .62, 250, 400)); var a = all(), r = a[how], read = new Set(r.read.map(function (p) { return p.id; })), hit = new Set(r.hits.map(function (p) { return p.id; })), s = '<rect width="' + w + '" height="' + H + '" fill="#cfe3d2"/>';
      if (how === 'concat') s += '<rect x="0" y="' + q.y0 * H + '" width="' + w + '" height="' + (q.y1 - q.y0) * H + '" fill="#f2c230" opacity=".55"/>';
      if (how === 'curve') cells().forEach(function (c) { s += '<rect x="' + (c[0] * w).toFixed(1) + '" y="' + (c[1] * H).toFixed(1) + '" width="' + (c[2] * w).toFixed(1) + '" height="' + (c[2] * H).toFixed(1) + '" fill="#f2c230" fill-opacity=".55" stroke="#8a6a10" stroke-width="1"/>'; });
      if (how === 'rtree') r.boxes.forEach(function (n) { if (n.leaf) s += '<rect x="' + (n.box.x0 * w - 4).toFixed(1) + '" y="' + (n.box.y0 * H - 4).toFixed(1) + '" width="' + ((n.box.x1 - n.box.x0) * w + 8).toFixed(1) + '" height="' + ((n.box.y1 - n.box.y0) * H + 8).toFixed(1) + '" fill="#f2c230" fill-opacity=".5" stroke="#8a6a10" stroke-width="1.5"/>'; });
      pts.forEach(function (p) { var k = hit.has(p.id) ? 2 : read.has(p.id) ? 1 : 0; s += '<circle cx="' + (p.x * w).toFixed(1) + '" cy="' + (p.y * H).toFixed(1) + '" r="' + [2.6, 4.2, 5][k] + '" fill="' + ['#6f8f86', '#10284a', '#b93422'][k] + '"/>'; });
      s += '<rect x="' + q.x0 * w + '" y="' + q.y0 * H + '" width="' + (q.x1 - q.x0) * w + '" height="' + (q.y1 - q.y0) * H + '" fill="none" stroke="#b93422" stroke-width="3.5"/>';
      el.innerHTML = '<svg width="' + w + '" height="' + H + '">' + s + '</svg>';
      list.innerHTML = ['concat', 'curve', 'rtree'].map(function (k) { return '<li class="' + (k === how ? 'on' : '') + '"><span>' + NAME[k] + '</span><b>' + a[k].read.length + ' read</b></li>'; }).join('') + '<li><span>Sites really inside your window</span><b>' + a.concat.hits.length + '</b></li>';
      var c = a.concat.read.length, n = a.concat.hits.length, wide = q.x1 - q.x0 > .85, best = Math.min(a.curve.read.length, a.rtree.read.length);
      say.put(how === 'concat' ? (wide ? 'A window this wide suits it: the strip <b>is</b> the window. Make it narrower.' : 'Latitude narrows it to a strip right across the map. <b>' + c + ' sites</b> are checked to find ' + n + '.') : how === 'curve' ? 'The window becomes a few ranges along the curve. <b>' + r.read.length + ' sites</b> checked for ' + n + ', in ' + r.ranges + ' short range' + (r.ranges === 1 ? '' : 's') + ' of an ordinary B-tree.' : '<b>' + r.read.length + ' sites</b> checked for ' + n + '. Only boxes that touch the window were opened, and whole groups were ruled out by looking at one box.' + (c <= best ? ' The plain index does as well here, because the window is so wide.' : ''));
    });
    pic.setAttribute('tabindex', '0'); pic.setAttribute('role', 'application'); pic.setAttribute('aria-label', 'Map with 400 dig sites. Arrow keys move the window, Shift and arrow keys resize it.');
    function at(e) { var b = pic.getBoundingClientRect(); return [clamp((e.clientX - b.left) / b.width, 0, 1), clamp((e.clientY - b.top) / H, 0, 1)]; }
    pic.addEventListener('pointerdown', function (e) { if (e.button) return; pic.setPointerCapture(e.pointerId); from = at(e); });
    pic.addEventListener('pointermove', function (e) { if (!from) return; var p = at(e); if (Math.abs(p[0] - from[0]) < .015 && Math.abs(p[1] - from[1]) < .015) return; q = { x0: Math.min(from[0], p[0]), x1: Math.max(from[0], p[0]), y0: Math.min(from[1], p[1]), y1: Math.max(from[1], p[1]) }; pic.paint(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { pic.addEventListener(n, function () { from = null; }); });
    pic.addEventListener('keydown', function (e) { var d = { ArrowUp: [0, -.03], ArrowDown: [0, .03], ArrowLeft: [-.03, 0], ArrowRight: [.03, 0] }[e.key]; if (!d) return; e.preventDefault(); if (e.shiftKey) { q.x1 = clamp(q.x1 + d[0], q.x0 + .03, 1); q.y1 = clamp(q.y1 + d[1], q.y0 + .03, 1); } else { var dx = clamp(d[0], -q.x0, 1 - q.x1), dy = clamp(d[1], -q.y0, 1 - q.y1); q = { x0: q.x0 + dx, x1: q.x1 + dx, y0: q.y0 + dy, y1: q.y1 + dy }; } pic.paint(); });
    put([h('div', { class: 'b-grid flip after' }, [h('div', { class: 'ctl' }, [CL.pick('Show what is read by', [['concat', '(lat, long)'], ['curve', 'Curve'], ['rtree', 'R-tree']], how, function (v) { how = v; pic.paint(); }), list, h('p', { class: 'note' }, 'Red dots are in your window. Dark dots were read for nothing.')]), h('div', { class: 'stage' }, [pic, say])])]);
  });

  /* ---------- text search ---------- */
  var CAT = ['Clear quartz point, polished on three sides', 'Rough green malachite with banded rings', 'Smoky quartz cluster on dark basalt', 'Polished malachite egg, green and black', 'Raw amethyst cluster, deep violet', 'Slate roof tile, dark grey, drilled twice', 'Green fluorite cube, glows under a lamp', 'Basalt paving block, rough on every side', 'Rose quartz heart, polished, pale pink', 'Fossil fern pressed in dark slate'];
  CL.bench('text', 'Search the catalogue', 'press each example, then type your own. In the first mode every word gets a row of bits, and a document must have a 1 in all of them.', function (host, put) {
    var ix = new E.TextIndex(CAT), mode = 'word', say = CL.say(), bits = h('div', { class: 'bits' }), docs = h('ul', { class: 'docs' }), inp = h('input', { type: 'text', value: 'green polished', maxlength: 40, autocomplete: 'off', spellcheck: 'false', on: { input: run } }), ex = h('div', { class: 'btns' });
    var EX = { word: ['green polished', 'dark slate', 'quartz'], frag: ['achit', 'ro', 'late'], typo: ['quarz', 'bazalt', 'malakite'] };
    function mark(t, qs) { var s = esc(t); if (!qs.length) return s; return s.replace(new RegExp('(' + qs.map(function (x) { return x.replace(/[^a-z0-9 ]/gi, ''); }).filter(Boolean).sort(function (a, b) { return b.length - a.length; }).join('|') + ')', 'gi'), '<mark>$1</mark>'); }
    function row(label, b, res) { return '<div class="' + (res ? 'res' : '') + '"><span>' + esc(label) + '</span><i>' + Array.from(b).map(function (v) { return '<u class="b' + v + '">' + v + '</u>'; }).join('') + '</i></div>'; }
    function run() {
      var t = inp.value.toLowerCase().trim(), hits = [], marks = [], out = '';
      if (!t) { say.put('Type something, or press an example.'); }
      else if (mode === 'word') { var ws = E.words(t).slice(0, 4), a = ix.and(ws); ws.forEach(function (w, i) { out += row(w, a.bits[i]); }); if (ws.length > 1) out += row('AND', a.result, true); hits = CAT.map(function (_, i) { return i; }).filter(function (i) { return a.result[i]; }); marks = ws; var miss = ws.filter(function (w) { return !ix.post[w]; }); say.put(miss.length ? '"' + esc(miss[0]) + '" is not a term in this index, so its bits are all 0. ' + (ix.near(miss[0], 1).length ? 'It is one letter from a real term, though. Try typo mode.' : 'Part of a word doesn\'t count here. Try fragment mode.') : '<b>' + hits.length + ' found</b> without reading a single description. Only ' + ws.length + ' postings list' + (ws.length > 1 ? 's were' : ' was') + ' read, out of ' + ix.terms.length + ' terms.'); }
      else if (mode === 'frag') { var r = ix.substring(t); hits = r.hits; marks = [t]; if (!r.grams.length) say.put('Fewer than three letters gives <b>no trigram to look up</b>, so this index can\'t help and everything would have to be read.'); else { r.grams.slice(0, 6).forEach(function (g) { out += row('"' + g + '"', CAT.map(function (_, i) { return ix.tri[g] && ix.tri[g].has(i) ? 1 : 0; })); }); say.put('Cut into ' + r.grams.length + ' trigram' + (r.grams.length > 1 ? 's' : '') + '. ' + r.cand.length + ' document' + (r.cand.length === 1 ? ' has' : 's have') + ' them all, and a quick look at the text confirms <b>' + hits.length + '</b>. The price is size: ' + Object.keys(ix.tri).length + ' trigrams against ' + ix.terms.length + ' words.'); } }
      else { var w = E.words(t)[0] || '', max = w.length > 6 ? 2 : 1, near = ix.near(w, max); hits = CAT.map(function (_, i) { return i; }).filter(function (i) { return near.some(function (n) { return ix.post[n].has(i); }); }); marks = near; near.slice(0, 5).forEach(function (n) { out += row(n, CAT.map(function (_, i) { return ix.post[n].has(i) ? 1 : 0; })); }); say.put(near.length ? 'Terms within ' + max + ' edit' + (max > 1 ? 's' : '') + ' of "' + esc(w) + '": <b>' + near.map(function (n) { return n + ' (' + E.edit(n, w) + ')'; }).join(', ') + '</b>. Their lists are then used as usual.' : 'No term is within ' + max + ' edit' + (max > 1 ? 's' : '') + ' of "' + esc(w) + '".'); }
      bits.innerHTML = out; bits.hidden = !out;
      docs.innerHTML = CAT.map(function (d, i) { var on = hits.indexOf(i) >= 0; return '<li class="' + (on ? 'on' : '') + '">' + i + '. ' + (on ? mark(d, marks) : esc(d)) + '</li>'; }).join('');
    }
    function examples() { ex.innerHTML = ''; EX[mode].forEach(function (t) { ex.appendChild(CL.btn(t, function () { inp.value = t; run(); }, 'quiet')); }); }
    put([h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [CL.pick('Look for', [['word', 'Words'], ['frag', 'Fragment'], ['typo', 'Typos']], mode, function (v) { mode = v; inp.value = EX[v][0]; examples(); run(); }), h('label', { class: 'f' }, [h('span', null, 'Search'), inp]), ex, h('p', { class: 'note' }, 'The ten bits stand for documents 0 to 9, in order.')]), h('div', { class: 'stage' }, [bits, say, docs])])]);
    examples(); run();
  });

  /* ---------- two ways to be close ---------- */
  CL.bench('angle', 'Two ways to be close', 'drag the tips of the arrows. Point both the same way but make one much shorter, and see how the two measures disagree.', function (host, put) {
    var A = { x: .72, y: .62 }, B = { x: .5, y: .78 }, held = null, w0 = 300, H = 300, say = CL.say(), nums = CL.nums([['c', 'cosine similarity'], ['e', 'Euclidean distance']]);
    function tell() {
      var c = E.cosine(A, B), e = Math.sqrt(E.d2(A, B)); nums.put({ c: num(c, 2), e: num(e, 2) });
      say.put(c > .985 && e > .3 ? 'Same direction, different length. <b>Cosine calls these the same; Euclidean calls them far apart.</b> If length only reflects how long a text is, cosine is the one you want.' : c > .985 ? 'Close by both measures.' : c < .3 ? 'Nearly at right angles. Cosine says they have next to nothing in common.' : 'Cosine is 1 when both point the same way and 0 at right angles. Euclidean is 0 only when the tips touch.');
      s1.set(Math.round(Math.atan2(B.y, B.x) * 180 / Math.PI)); s2.set(Math.round(Math.hypot(B.x, B.y) * 100));
    }
    var pic = CL.draw('pit', function (el, w) {
      w0 = w; H = Math.round(clamp(w * .7, 240, 340)); var k = Math.min(w, H) - 46, o = [26, H - 22]; el.k = k; el.o = o;
      function p(v) { return [o[0] + v.x * k, o[1] - v.y * k]; }
      function arrow(v, col, t) { var e = p(v), a = Math.atan2(e[1] - o[1], e[0] - o[0]), nx = Math.sin(a), ny = -Math.cos(a), bx = e[0] - Math.cos(a) * 20, by = e[1] - Math.sin(a) * 20; var ly = v === B && B.y < A.y ? e[1] + 30 : e[1] - 18; return '<path d="M' + (o[0] + nx * 3) + ' ' + (o[1] + ny * 3) + 'L' + (bx + nx * 4) + ' ' + (by + ny * 4) + 'L' + (bx + nx * 11) + ' ' + (by + ny * 11) + 'L' + e[0] + ' ' + e[1] + 'L' + (bx - nx * 11) + ' ' + (by - ny * 11) + 'L' + (bx - nx * 4) + ' ' + (by - ny * 4) + 'L' + (o[0] - nx * 3) + ' ' + (o[1] - ny * 3) + 'Z" fill="' + col + '"/><circle cx="' + e[0] + '" cy="' + e[1] + '" r="22" fill="' + col + '" opacity=".28"/>' + chip(clamp(e[0] + 26, 60, w - 90), clamp(ly, 18, H - 10), t, col, '#17182b', 16); }
      var a = p(A), b = p(B), ra = Math.atan2(A.y, A.x), rb = Math.atan2(B.y, B.x), R = 58, s = '<path d="M' + o[0] + ' 8V' + o[1] + 'H' + (w - 6) + '" fill="none" stroke="#efbccb" stroke-width="2"/>';
      s += '<path d="M' + o[0] + ' ' + o[1] + 'L' + (o[0] + Math.cos(ra) * R) + ' ' + (o[1] - Math.sin(ra) * R) + 'A' + R + ' ' + R + ' 0 0 ' + (rb > ra ? 0 : 1) + ' ' + (o[0] + Math.cos(rb) * R) + ' ' + (o[1] - Math.sin(rb) * R) + 'Z" fill="#fff1f4" opacity=".35"/><path d="M' + a + 'L' + b + '" stroke="#fff1f4" stroke-width="3" stroke-dasharray="7 6"/>';
      el.innerHTML = '<svg width="' + w + '" height="' + H + '">' + s + arrow(A, '#f2c230', 'amethyst') + arrow(B, '#45bdb6', 'your question') + '</svg>';
    }, 'Two arrows from one corner, with the angle and the straight line between their tips');
    function at(e) { var b = pic.getBoundingClientRect(); return { x: clamp((e.clientX - b.left - pic.o[0]) / pic.k, .04, 1), y: clamp((pic.o[1] - (e.clientY - b.top)) / pic.k, .04, 1) }; }
    pic.addEventListener('pointerdown', function (e) { if (e.button) return; pic.setPointerCapture(e.pointerId); var p = at(e); held = E.d2(p, A) < E.d2(p, B) ? A : B; Object.assign(held, p); pic.paint(); tell(); });
    pic.addEventListener('pointermove', function (e) { if (!held) return; Object.assign(held, at(e)); pic.paint(); tell(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { pic.addEventListener(n, function () { held = null; }); });
    function polar() { var a = +s1.input.value * Math.PI / 180, l = +s2.input.value / 100; B.x = clamp(Math.cos(a) * l, .01, 1); B.y = clamp(Math.sin(a) * l, .01, 1); pic.paint(); tell(); }
    var s1 = CL.slider('Direction of your question', 2, 88, 1, 57, function (v) { return v + '°'; }, polar), s2 = CL.slider('Its length', 10, 100, 1, 90, function (v) { return num(v / 100, 2); }, polar);
    put([h('div', { class: 'b-grid flip after' }, [h('div', { class: 'ctl' }, [nums, s1, s2, h('p', { class: 'note' }, 'Two numbers each, so that you can see them. Real embeddings have hundreds or thousands, and the same two formulas.')]), h('div', { class: 'stage' }, [pic, say])])]);
    tell();
  });

  /* ---------- nearest neighbours ---------- */
  CL.bench('near', 'Find the nearest', 'tap anywhere to ask a question there. Watch how many comparisons each index makes. Tap close to a border in IVF mode until it gives a wrong answer, then raise the setting until it is right.', function (host, put) {
    var r = E.rng(21), HUB = [['violet crystals', .2, .24], ['green stones', .52, .17], ['roofing', .83, .3], ['paving', .77, .72], ['metal ores', .43, .6], ['fossils', .16, .8]], pts = [];
    for (var i = 0; i < 150; i++) { var c = HUB[i % 6], loose = r() < .3; pts.push({ x: clamp(loose ? r() : c[1] + (r() + r() + r() - 1.5) * .22, .02, .98), y: clamp(loose ? r() : c[2] + (r() + r() + r() - 1.5) * .24, .03, .97) }); }
    var ix = new E.VectorIndex(pts, { cells: 9, m: 4, seed: 5 }), mode = 'ivf', q = { x: .31, y: .42 }, probes = 1, ef = 1, held = false, H = 300, say = CL.say(), nums = CL.nums([['n', 'comparisons'], ['ok', 'found the true nearest']]);
    function ask(p) { return mode === 'flat' ? ix.flat(p) : mode === 'ivf' ? ix.ivf(p, probes) : ix.hnsw(p, ef); }
    var pic = CL.draw('pit', function (el, w) {
      H = Math.round(clamp(w * .66, 260, 420)); var a = ask(q), t = ix.flat(q).best, s = '<rect width="' + w + '" height="' + H + '" fill="#2f0714"/>';
      function X(p) { return (p.x * w).toFixed(1); } function Y(p) { return (p.y * H).toFixed(1); }
      if (mode === 'ivf') { var g = 40, cw = w / g, ch = H / 28; for (var i = 0; i < g; i++) for (var j = 0; j < 28; j++) { var p = { x: (i + .5) / g, y: (j + .5) / 28 }, b = 0, bd = 9; ix.cent.forEach(function (c, k) { var d = E.d2(c, p); if (d < bd) { bd = d; b = k; } }); s += '<rect x="' + (i * cw).toFixed(1) + '" y="' + (j * ch).toFixed(1) + '" width="' + (cw + .6).toFixed(1) + '" height="' + (ch + .6).toFixed(1) + '" fill="' + (a.probed.indexOf(b) >= 0 ? '#8d3a55' : b % 2 ? '#48101f' : '#3a0b19') + '"/>'; } }
      if (mode === 'hnsw') { var g0 = ix.links[0], seen0 = {}; Object.keys(g0).forEach(function (k) { g0[k].forEach(function (b) { var id = Math.min(k, b) + '-' + Math.max(k, b); if (seen0[id]) return; seen0[id] = 1; s += '<path d="M' + X(pts[k]) + ' ' + Y(pts[k]) + 'L' + X(pts[b]) + ' ' + Y(pts[b]) + '" stroke="#7d3b50" stroke-width="1.2"/>'; }); }); }
      var seen = a.seen ? new Set(a.seen) : null;
      pts.forEach(function (p, i) { var on = !seen || seen.has(i); s += '<circle cx="' + X(p) + '" cy="' + Y(p) + '" r="' + (on ? 4.6 : 3.2) + '" fill="' + (on ? '#fff1f4' : '#c07f92') + '"/>'; });
      if (mode === 'ivf') ix.cent.forEach(function (c) { s += '<path d="M' + X(c) + ' ' + (c.y * H - 8) + 'l7 8l-7 8l-7 -8Z" fill="#45bdb6"/>'; });
      if (mode === 'hnsw') a.layers.forEach(function (L, k) { s += '<path d="M' + L.path.map(function (i) { return X(pts[i]) + ' ' + Y(pts[i]); }).join('L') + '" fill="none" stroke="' + ['#f2c230', '#45bdb6', '#f09aa0'][k] + '" stroke-width="' + [6, 5, 4][k] + '" stroke-linejoin="round"/>'; if (k === 0) s += '<circle cx="' + X(pts[L.path[0]]) + '" cy="' + Y(pts[L.path[0]]) + '" r="8" fill="#f2c230"/>'; });
      HUB.forEach(function (c) { var lx = clamp(c[1] * w, 58, w - 58), ly = clamp(c[2] * H - (w < 500 ? 34 : 46), 20, H - 12), qx = q.x * w, qy = q.y * H; if (Math.abs(lx - qx) < 72 && Math.abs(ly - qy) < 32) { var up = ly < qy ? qy > 58 : qy > H - 50; ly = qy + (up ? -36 : 38); } s += chip(lx, ly, c[0], '#fff1f4', '#420b1d', w < 500 ? 14 : 15); });
      if (a.best !== t) s += '<circle cx="' + X(pts[t]) + '" cy="' + Y(pts[t]) + '" r="11" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/>';
      s += '<path d="M' + X(q) + ' ' + Y(q) + 'L' + X(pts[a.best]) + ' ' + Y(pts[a.best]) + '" stroke="#f2c230" stroke-width="3.5"/><circle cx="' + X(pts[a.best]) + '" cy="' + Y(pts[a.best]) + '" r="8" fill="' + (a.best === t ? '#f2c230' : '#ef7a66') + '"/><path d="M' + (q.x * w) + ' ' + (q.y * H - 13) + 'l12 13l-12 13l-12 -13Z" fill="#fff" stroke="#420b1d" stroke-width="3"/>';
      el.innerHTML = '<svg width="' + w + '" height="' + H + '">' + s + '</svg>';
      nums.put({ n: a.compared + ' of ' + pts.length, ok: a.best === t ? 'yes' : 'no' });
      say.put(mode === 'flat' ? 'Every vector compared, every time. Never wrong. With 100 million vectors, also never finished.' : a.best !== t ? (mode === 'ivf' ? '<b>Missed.</b> The true nearest (dashed ring) lies in a cluster that wasn\'t checked. Raise the number of probes.' : '<b>Missed.</b> The walk reached a point where no neighbour was closer, and stopped. Keep more candidates, and it can look around the obstacle.') : mode === 'ivf' ? 'The nearest centre' + (probes > 1 ? 's were' : ' was') + ' picked first (turquoise diamonds), then only ' + (probes > 1 ? 'those clusters were' : 'that cluster was') + ' searched. Right this time.' : 'Yellow is the walk on the top layer, turquoise the middle, pink the bottom where every point lives. Right this time.');
    });
    pic.setAttribute('tabindex', '0'); pic.setAttribute('role', 'application'); pic.setAttribute('aria-label', 'Map of 150 vectors. Arrow keys move your question.');
    function at(e) { var b = pic.getBoundingClientRect(); q = { x: clamp((e.clientX - b.left) / b.width, 0, 1), y: clamp((e.clientY - b.top) / H, 0, 1) }; pic.paint(); }
    pic.addEventListener('pointerdown', function (e) { if (e.button) return; pic.setPointerCapture(e.pointerId); held = true; at(e); });
    pic.addEventListener('pointermove', function (e) { if (held) at(e); });
    ['pointerup', 'pointercancel'].forEach(function (n) { pic.addEventListener(n, function () { held = false; }); });
    pic.addEventListener('keydown', function (e) { var d = { ArrowUp: [0, -.02], ArrowDown: [0, .02], ArrowLeft: [-.02, 0], ArrowRight: [.02, 0] }[e.key]; if (!d) return; e.preventDefault(); q = { x: clamp(q.x + d[0], 0, 1), y: clamp(q.y + d[1], 0, 1) }; pic.paint(); });
    function many() { var rr = E.rng(77), ok = 0, n = 0; for (var i = 0; i < 300; i++) { var p = { x: rr(), y: rr() }, a = ask(p); n += a.compared; if (a.best === ix.flat(p).best) ok++; } say.put('300 random questions: <b>' + num(ok / 3) + '% found the true nearest</b>, with ' + num(n / 300) + ' comparisons on average instead of 150. That share is the recall. ' + (mode === 'flat' ? 'Now try the other two.' : ok < 295 ? 'Turn the setting up and ask again.' : 'Turning it up further would only cost time.')); }
    var s1 = CL.slider('Clusters to check (probes)', 1, 5, 1, probes, String, function (v) { probes = v; pic.paint(); }), s2 = CL.slider('Candidates to keep (ef)', 1, 12, 1, ef, String, function (v) { ef = v; pic.paint(); });
    function show() { s1.hidden = mode !== 'ivf'; s2.hidden = mode !== 'hnsw'; }
    show();
    put([h('div', { class: 'b-grid flip after' }, [h('div', { class: 'ctl' }, [CL.pick('Index', [['flat', 'Flat'], ['ivf', 'IVF'], ['hnsw', 'HNSW']], mode, function (v) { mode = v; show(); pic.paint(); }), s1, s2, h('div', { class: 'btns' }, [CL.btn('Ask 300 random questions', many, 'go')]), nums]), h('div', { class: 'stage' }, [pic, say])])]);
  });

  /* ---------- the last orders ---------- */
  var GOOD = {
    till: { btree: 'One row, one short climb, small pages rewritten in place. The boring choice, and right.', leveled: 'It works: Bloom filters keep lookups short, and writes are light. A B-tree gives steadier times with less tuning.' },
    truck: { tiered: 'Every reading goes to memory and leaves in big sorted batches, and size-tiered merging rewrites each one only a few times. You pay in disk space, and you have plenty.' },
    pass: { leveled: 'A few busy keys collapse early, so leveled merging stays cheap and small. Bloom filters answer for the codes that don\'t exist without touching the files.' },
    boss: { col: 'Three thin columns instead of whole rows, squeezed by compression, and only one month\'s worth of blocks opened.' },
    dig: { space: 'Nearby sites share a box, so a window opens only the few boxes it touches.' },
    chat: { vec: 'The question and the catalogue meet in the same space, so different words for the same stone end up side by side. A few misses are the price of speed.' }
  };
  function advice(o, eng, help, bad) {
    var k = bad[0], lsm = eng === 'tiered' || eng === 'leveled', odd = { space: 'a spatial index', inv: 'an inverted index', vec: 'a vector index' }[eng];
    if (o.kind === 'meaning') return eng === 'inv' ? 'Fast, but "sparkly purple rock" shares no word with "amethyst". It only finds what is spelled out. What compares meanings?' : 'Without an index made for this, every description is read for every question, and only exact words match.';
    if (o.kind === 'space') return eng === 'mem' ? 'Even in memory it checks every site, and the machine is too small for them. Which index understands two directions at once?' : 'It narrows down one direction and then checks a strip across the whole map. Which index understands two directions at once?';
    if (o.kind === 'scan') return eng === 'col' ? (help === 'sort' ? '' : 'The right engine, but it still opens all 24 months to find one. What would let it skip the rest?') : eng === 'mem' ? '2 TB will not fit in 64 GB.' : 'It reads all 24 columns of every row to use three. What stores columns apart?';
    if (k === 'ram') return 'The reads are lovely. But the data has to fit in memory, and it doesn\'t.';
    if (odd) return 'You could store these records under ' + odd + ', but plain lookups by ID are not what it is for.';
    if (eng === 'col') return 'A whole record is spread over 24 column files, so reading or writing a single one touches them all. Good for reports, bad for this.';
    if (k === 'disk') return eng === 'btree' ? 'Each small change rewrites a whole page of 16 KB, besides the log. At ' + num(o.w) + ' writes a second the disk can\'t keep up. Which engine turns many small writes into a few big ones?' : 'Better, but leveled merging keeps rewriting files as they move down, and here that is more than the disk can take. Which strategy rewrites less?';
    if (k === 'read' && lsm && help !== 'bloom') return 'Lookups open file after file' + (o.miss ? ', and a code that doesn\'t exist is looked for in all of them' : '') + '. What tells you a key isn\'t in a file without opening it?';
    if (bad.indexOf('room') >= 0) return eng === 'tiered' ? 'Size-tiered merging leaves old copies lying about and needs space for old and new at once. This disk is too small for that. Which strategy stays compact?' : 'It doesn\'t fit on the disk.';
    return 'One of the limits is broken. Look for the striped bar.';
  }
  CL.bench('orders', 'Six customers', 'choose a customer, an engine and one extra. A bar past the white line breaks a limit. Solve all six to reach bedrock.', function (host, put) {
    var won = CL.state.won = CL.state.won || {}, cur = E.ORDERS.filter(function (o) { return !won[o.id]; })[0] || E.ORDERS[0], eng = '', help = 'none', say = CL.say(), meters = h('ul', { class: 'meters' }), row = h('div', { class: 'orders' }), title = h('h4'), ask = h('p');
    var se = h('select', { on: { change: function () { eng = se.value; test(); } } }, [h('option', { value: '' }, 'Choose an engine')].concat(Object.keys(E.ENGINES).map(function (k) { return h('option', { value: k }, E.ENGINES[k]); })));
    var next = CL.btn('Next customer', function () { var o = E.ORDERS.filter(function (x) { return !won[x.id]; })[0]; if (o) choose(o, true); }, 'go'), sh = CL.pick('One extra', Object.keys(E.HELPS).map(function (k) { return [k, E.HELPS[k]]; }), help, function (v) { help = v; test(); });
    function choose(o, focus) { cur = o; eng = ''; help = 'none'; se.value = ''; sh.set('none'); paint(); test(); if (focus) se.focus({ preventScroll: true }); }
    function paint() {
      row.innerHTML = ''; E.ORDERS.forEach(function (o) { row.appendChild(h('button', { type: 'button', class: 'order', 'aria-pressed': String(o === cur), on: { click: function () { choose(o); CL.$('[aria-pressed=true]', row).focus({ preventScroll: true }); } } }, [h('b', null, o.name), h('small', { class: won[o.id] ? 'won' : '' }, won[o.id] ? 'Solved: ' + won[o.id] : 'Waiting')])); });
      title.textContent = cur.name;
      ask.textContent = cur.ask + ' ' + (cur.w >= 1000 ? num(cur.w) + ' writes a second. ' : '') + CL.size(cur.gb * 1e9) + ' of data, ' + cur.ram + ' GB of memory.';
    }
    function test() {
      next.hidden = true;
      if (!eng) { meters.innerHTML = ''; say.put('What does this customer do most: write, look up, or add up? Start there.'); return; }
      var j = E.judge(cur, eng, help);
      meters.innerHTML = j.meters.map(function (m) { return '<li class="meter' + (m.v > m.max ? ' over' : '') + '"><b>' + m.label + '</b><span class="bar"><i style="transform:scaleX(' + clamp(m.v / m.max * .666, .008, 1).toFixed(3) + ')"></i><em></em></span><small>' + m.text + (m.v > m.max ? ', <b>over the limit</b>' : '') + '</small></li>'; }).join('');
      if (!j.ok) { say.put('<b>Not yet.</b> ' + advice(cur, eng, help, j.bad)); return; }
      won[cur.id] = E.ENGINES[eng]; CL.save(); var left = E.ORDERS.filter(function (o) { return !won[o.id]; }).length, used = { btree: { cover: 1 }, tiered: { bloom: 1 }, leveled: { bloom: 1 }, col: { sort: 1 } }[eng];
      say.put('<b>All limits kept.</b> ' + GOOD[cur.id][eng] + (help !== 'none' && !(used && used[help]) ? ' The extra made no difference here, though.' : help === 'cover' ? ' The covering index costs extra writes, and nobody asked for it.' : '') + (left ? '' : ' <b>That was the last one. You have reached bedrock.</b> Your core box is just below.'));
      paint(); next.hidden = !left; if (!left) CL.markDone('rock');
    }
    host.stop = function () { CL.state.won = {}; CL.save(); };
    paint(); test();
    put([row, h('div', { class: 'who' }, [title, ask]), h('div', { class: 'b-grid' }, [h('div', { class: 'ctl' }, [h('label', { class: 'f' }, [h('span', null, 'Engine'), se]), sh]), h('div', { class: 'stage' }, [meters, say, h('div', { class: 'btns' }, [next]), h('p', { class: 'note' }, 'A rough model with round numbers: 16 KB pages, a disk that can write 400 MB a second and read 3 GB a second. It gets the directions right. For real numbers, measure your own workload.')])])]);
  });

  /* ---------- the core box and glossary ---------- */
  var BOX = {
    scan: 'No index: read everything. Index: extra sorted copy, quick reads, slower writes.',
    tree: 'Fixed-size pages, overwritten in place. Hundreds of children each, so 3 or 4 levels hold almost anything. Full page: split.',
    crash: 'Write the change to the log and fsync, then touch the pages. After a crash, replay. Or copy pages and never overwrite.',
    log: 'Append is the fastest write. A hash map in memory finds the newest entry. No ranges, and all keys must fit in memory.',
    lsm: 'Memtable, flush to sorted files, merge in the background. Newest wins. Deletes are tombstones.',
    bloom: '"Not here" is certain, "maybe" needs a look. 10 bits per key gives about 1% false alarms; 5 more bits, ten times fewer.',
    race: 'Size-tiered: fewer rewrites, more space, for heavy writing. Leveled: more rewrites, less space, quicker reads.',
    duel: 'LSM leans to writes, B-tree to steady reads. Ranges hit every LSM file. Test on a full database, for a long time.',
    point: 'Clustered: row in the index. Heap: index holds a location. Covering: the needed columns are copied into the index.',
    core: 'Reports read a few columns of many rows. Keep each column together, in the same row order, in blocks.',
    press: 'Few distinct values: bitmaps and run lengths. Sort whole rows, with the most used filter first. Write in batches.',
    ware: 'Query engine, catalog, table format, file format, object storage. A table is a list of files, and a change is a new list.',
    run: 'Interpreting row by row is slow. Compile the query, or hand each operator a batch of column values.',
    many: 'Concatenated index: useful from the first column on, one range deep. Two ranges: R-tree or a space-filling curve.',
    near: 'Embedding, then nearest neighbour. Flat is exact, IVF checks a few clusters, HNSW walks a layered graph.',
    sst: 'Sorted by key, cut into blocks, one signpost per block kept in memory. A lookup reads one block. Never insert, only write new files.',
    amp: 'Write amplification: bytes on disk per byte of yours. B-tree: log plus whole pages. LSM: log, flush, every merge. SSDs add their own copies.',
    mem: 'Quick because nothing is laid out for disk. Survives a power cut only with a log, snapshots or a copy. Embedded: the same engines as a library.',
    cube: 'Plain view: saved question. Materialized view: saved answer, to be kept up to date. A cube: totals for each combination.',
    words: 'From each word to its documents. Two words are an AND. Trigrams for fragments, edit distance for typos.',
    rock: 'Name the workload first. Then pick the engine, then the knobs, then measure.'
  };
  var GLOSS = 'ANN|Approximate nearest neighbour: a search that is allowed to miss the best match now and then, to be fast.;B-tree|An index of fixed-size pages in sorted order, updated in place.;Backpressure|The engine slows down or stops new writes because flushing and merging cannot keep up.;Bitmap|One bit per row saying whether it has a certain value.;Bloom filter|A small bit array that can say "certainly not here" or "maybe here".;Branching factor|How many children one B-tree page points to. Often several hundred.;Catalog|The service that knows which tables exist and where they are.;Checksum|A short number computed from a record, used to notice damage.;Clustered index|An index with the whole row stored inside it.;Column store|A database that keeps each column\'s values together instead of each row\'s.;Compaction|Merging sorted files in the background and dropping old values.;Compiled query|A query turned into machine code made just for it.;Concatenated index|One index over several columns, glued together in a fixed order.;Copy-on-write|Write a changed page somewhere new, then switch the pointer to it.;Cosine similarity|How alike the directions of two vectors are.;Covering index|An index holding extra columns, so that some queries never need the row.;Data cube|A grid of ready-made totals for every combination of some columns.;Dimension|A column you group totals by, such as day or pit.;Edit distance|How many letters must be added, removed or replaced to turn one word into another.;Embedded engine|A database that runs as a library inside your program.;Embedding|A list of numbers standing for the meaning of a text or picture.;False positive|A "maybe" from a Bloom filter for a key that is not there.;Forwarding pointer|A note at a row\'s old place saying where it moved.;Fragmentation|Space inside a file that is empty but not given back.;fsync|The call that waits until data is really on the disk.;Full scan|Reading every row because nothing narrows the search.;Garbage collection (SSD)|The drive copying live pages together so that it can erase a block.;Heap file|Rows stored in no particular order, found through indexes.;HNSW|A layered graph of vectors: long hops on top, short ones at the bottom.;HTAP|One product that serves both an app and its reports.;Index|An extra structure, derived from the data, that makes one kind of question quick.;Inverted index|From each word to the documents that contain it.;IVF|Vectors grouped into clusters, of which only the nearest few are searched.;Leaf page|The last level of a B-tree, where the keys and values are.;Leveled compaction|Small files in levels. Within a level, key ranges do not overlap.;Log|A file you only ever append to.;LSM-tree|Memtable, sorted files and background merging, taken together.;Materialized view|A query result stored on disk and kept up to date.;Memtable|The sorted structure in memory that takes new writes.;OLAP|Analytics: few, large queries over many rows.;OLTP|App traffic: many small reads and writes by key.;Operator|One step of a query plan, such as a filter or a sum.;Orphan page|A page no parent points to, left over from an interrupted split.;Page|A fixed-size block, the unit a B-tree reads and writes.;Postings list|The documents that contain a given word.;Primary key|The value that names exactly one row.;R-tree|An index of nested boxes, for finding things in space.;Recall|The share of true best matches that an approximate search finds.;Row group|A block of rows inside a column file, stored column by column.;Run-length encoding|Storing a value once, with how many times it repeats.;Secondary index|An index on something other than the primary key.;Segment|One immutable file of a log-structured engine.;Shredding|Splitting nested documents into columns, one per path.;SIMD|Processor instructions that work on several values at once.;Size-tiered compaction|Merging files of similar size into bigger ones.;Skip scan|Using an index without its first column, by hopping from one value of it to the next.;Snapshot|The state of a database frozen at one moment.;Space-filling curve|A path that turns two coordinates into one number and mostly keeps neighbours close.;Sparse index|An index holding only some keys, such as the first of each block.;SSTable|A file of key-value pairs sorted by key, each key once.;Storage engine|The part of a database that puts bytes on disk and fetches them back.;Table format|The layer that records which files make up a table, and allows changes and time travel.;Term|A word as a search index sees it.;Time travel|Querying a table as it was at an earlier moment.;Tombstone|A marker saying that a key was deleted.;Torn page|A page of which only part reached the disk.;Trigram|Three letters in a row, used to index fragments of words.;Vector|A list of numbers read as a position in space.;Vectorized execution|Running ready-made operators on a batch of column values at a time.;Wide-column store|Rows with flexible columns, stored together per column family. Not column storage.;Write amplification|Bytes written to disk for each byte your app wrote.;Write-ahead log|A file where every change is written before the real data is touched.'.split(';').map(function (s) { return s.split('|'); });
  CL.box = function () {
    var ol = CL.$('.cores'), dl = CL.$('.gloss'); ol.innerHTML = '';
    CL.layers.forEach(function (l) { ol.appendChild(h('li', { style: '--c:' + l.bg + ';--ci:' + l.ink }, [h('b', null, h('a', { href: '#' + l.id, on: { click: function (e) { e.preventDefault(); CL.go(l.id); } } }, l.name)), h('span', null, BOX[l.id])])); });
    dl.innerHTML = GLOSS.map(function (g) { return '<div><dt>' + g[0] + '</dt><dd>' + g[1] + '</dd></div>'; }).join('');
  };
})();
