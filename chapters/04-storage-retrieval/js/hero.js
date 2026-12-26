/* Core Log: the opening scene, and the tree drawing that later layers reuse */
(function () {
  'use strict';
  var CL = window.CL, E = CL.E, $ = CL.$;

  /* Draws a B-tree growing upwards: root page near the ground, leaf pages in the crown. */
  CL.treeSvg = function (tree, b, o) {
    o = Object.assign({ cell: 19, font: 14, leafW: 62, path: [], wrote: [], lit: null, gap: 8, wood: '#5b3817', page: '#7c4f21', leaf: '#17624b' }, o);
    var lv = tree.levels(), n = lv.length, leaves = lv[n - 1], pos = {}, out = '', i;
    var slot = b.w / leaves.length, lw = Math.min(o.leafW, slot - o.gap), lh = tree.cap * o.cell + 10, inner = o.cell + 10;
    var rise = n > 1 ? Math.min(112, (b.h - lh - 26 - inner) / Math.max(1, n - 1)) : 0, rootY = b.y + b.h - 26 - inner;
    var topY = n > 1 ? rootY - rise * (n - 1) - (lh - inner) : b.y + b.h - 26 - lh, used = Math.min(b.w, leaves.length * (o.leafW + o.gap + 14)), left = b.x + (b.w - used) / 2; slot = used / leaves.length;
    leaves.forEach(function (id, k) { pos[id] = { x: left + slot * (k + .5), y: topY + (n > 1 ? Math.sin((k + .5) / leaves.length * Math.PI) * -Math.min(10, rise * .1) : 0), w: lw, h: lh }; });
    for (i = n - 2; i >= 0; i--) lv[i].forEach(function (id) {
      var p = tree.pages[id], xs = p.kids.map(function (k) { return pos[k].x; }), w = Math.max(38, p.keys.reduce(function (s, k) { return s + String(k).length * o.font * .56 + 13; }, 6));
      pos[id] = { x: (xs[0] + xs[xs.length - 1]) / 2, y: rootY - rise * i, w: w, h: inner };
    });
    var root = pos[tree.root], gy = b.y + b.h + 4;
    var tw = Math.min(34, 14 + n * 6);
    out += '<path d="M' + (root.x - tw / 2) + ' ' + (root.y + root.h - 6) + 'L' + (root.x + tw / 2) + ' ' + (root.y + root.h - 6) + 'L' + (root.x + tw * .9) + ' ' + gy + 'L' + (root.x - tw * .9) + ' ' + gy + 'Z" fill="' + o.wood + '"/>';
    for (i = 0; i < n - 1; i++) lv[i].forEach(function (id) {
      var p = pos[id], t = Math.max(4, 11 - i * 3), kn = tree.pages[id].kids.length;
      tree.pages[id].kids.forEach(function (kid, k) {
        var c = pos[kid], x0 = p.x - p.w / 2 + p.w * (k + .5) / kn, cy = c.y + c.h, my = (p.y + cy) / 2, on = o.path.indexOf(kid) >= 0 && o.path.indexOf(id) >= 0;
        out += '<path d="M' + (x0 - t / 2) + ' ' + (p.y + 3) + 'C' + (x0 - t / 2) + ' ' + my + ' ' + (c.x - 2) + ' ' + my + ' ' + (c.x - 2) + ' ' + (cy - 3) + 'L' + (c.x + 2) + ' ' + (cy - 3) + 'C' + (c.x + 2) + ' ' + my + ' ' + (x0 + t / 2) + ' ' + my + ' ' + (x0 + t / 2) + ' ' + (p.y + 3) + 'Z" fill="' + (on ? '#d2452f' : o.wood) + '"/>';
      });
    });
    lv.forEach(function (row, d) {
      row.forEach(function (id) {
        var p = tree.pages[id], q = pos[id], x = q.x - q.w / 2, leaf = p.leaf, wrote = o.wrote.indexOf(id) >= 0, on = o.path.indexOf(id) >= 0;
        out += '<g' + (wrote && o.anim ? ' class="pop"' : '') + '><path d="' + CL.cut(x + 3, q.y + 4, q.w, q.h, id, 2) + '" fill="rgba(0,0,0,.24)"/><path d="' + CL.cut(x, q.y, q.w, q.h, id, 2.2) + '" fill="' + (leaf ? o.leaf : o.page) + '"' + (wrote ? ' stroke="#d2452f" stroke-width="4"' : on ? ' stroke="#10303a" stroke-width="3"' : '') + '/>';
        if (leaf) {
          for (var c = 0; c < tree.cap; c++) {
            var k = p.keys[c], cy = q.y + 5 + c * o.cell, lit = k !== undefined && o.lit && o.lit(k);
            if (k === undefined) out += '<path d="M' + (x + q.w * .28) + ' ' + (cy + o.cell / 2) + 'h' + (q.w * .44) + '" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>';
            else out += (lit ? '<rect x="' + (x + 3) + '" y="' + (cy + 1) + '" width="' + (q.w - 6) + '" height="' + (o.cell - 1) + '" fill="#f2c230"/>' : '') + '<text x="' + q.x + '" y="' + (cy + o.cell * .74) + '" text-anchor="middle" font-size="' + o.font + '" fill="' + (lit ? '#17182b' : '#fff') + '">' + CL.esc(k) + '</text>';
          }
        } else {
          var step = q.w / p.keys.length;
          p.keys.forEach(function (k2, c2) { out += '<text x="' + (x + step * (c2 + .5)) + '" y="' + (q.y + q.h * .68) + '" text-anchor="middle" font-size="' + o.font + '" fill="#fff">' + CL.esc(k2) + '</text>' + (c2 ? '<path d="M' + (x + step * c2) + ' ' + (q.y + 5) + 'v' + (q.h - 10) + '" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>' : ''); });
        }
        if (o.ids) out += '<text x="' + (leaf ? q.x : x + q.w + 5) + '" y="' + (leaf ? q.y - 6 : q.y + q.h * .68) + '" text-anchor="' + (leaf ? 'middle' : 'start') + '" font-size="13" fill="' + o.idInk + '">p' + id + '</text>';
        out += '</g>';
      });
    });
    return out;
  };

  /* ---------- the scene ---------- */
  var hero = $('.hero'), scene = $('.scene', hero), sky = $('.h-sky', hero), h1 = $('h1', hero), live = $('.live', hero), input = $('#h-key'), HIN = $('.h-in', hero), dig = $('.h-dig', hero);
  var names = ['zircon', 'agate', 'mica', 'topaz', 'flint', 'opal', 'jasper', 'beryl', 'garnet', 'quartz', 'pyrite', 'galena', 'talc', 'onyx'], turn = 0, hi = {};
  var tree, lsm;
  function fresh() {
    tree = new E.BTree(3); lsm = new E.LSM({ mem: 3, wal: false });
    ['quartz', 'mica', 'topaz', 'agate', 'garnet', 'opal', 'jade'].forEach(function (k) { tree.set(k, 1); lsm.set(k, 1); }); hi = {};
  }
  fresh();
  function fit(target) {
    CL.$$('span', h1).forEach(function (s) { s.style.fontSize = '100px'; var w = s.getBoundingClientRect().width; if (w > 20) s.style.fontSize = (100 * target / w).toFixed(1) + 'px'; });
    return h1.offsetHeight;
  }
  function draw() {
    var W = hero.clientWidth; if (W < 60) return;
    var stacked = W + (parseFloat(getComputedStyle(document.body).paddingLeft) || 0) <= 960 && innerHeight > 520, vh = innerHeight, col = sky.clientWidth, gl, H, t, tr, para = $('p', sky);
    if (stacked) {
      fit(Math.min(col, 560));
      var top = sky.offsetTop + sky.offsetHeight, th = W < 560 ? Math.max(170, Math.min(230, vh * .24)) : Math.max(300, vh * .3), dh = W < 560 ? 134 : 230;
      HIN.style.setProperty('--dig', (th + dh + (W < 560 ? 10 : 22)) + 'px'); gl = top + th;
      t = { x: 12, y: top + 6, w: W - 24, h: th - 6 }; tr = { x: 0, w: W, y: gl, h: dh };
    } else {
      var room = Math.max(vh * .56, vh < 480 ? 226 : 0), h = fit(Math.min(col, 640)), want = room - para.offsetHeight - 62;
      if (h > want) fit(Math.min(col, 640) * Math.max(.45, want / h));
      gl = Math.max(room, h1.offsetHeight + para.offsetHeight + 50); HIN.style.setProperty('--gl', gl + 'px');
      var x0 = HIN.offsetLeft + sky.offsetLeft + col + 40;
      t = { x: x0, y: 14, w: W - x0 - 28, h: gl - 14 }; tr = { x: x0 - 10, w: W - x0 + 10, y: gl, h: Math.max(vh, hero.clientHeight) - gl };
    }
    H = Math.max(hero.clientHeight, vh);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs>' + CL.pattern('hp0', 0, 'rgba(0,0,0,.24)') + CL.pattern('hp1', 2, 'rgba(0,0,0,.24)') + CL.pattern('hp2', 3, 'rgba(0,0,0,.22)') + CL.pattern('hp3', 4, 'rgba(0,0,0,.2)') + '</defs>';
    var sx = stacked ? W * .82 : t.x + t.w * .84, sr = Math.min(stacked ? 60 : 120, gl * .2);
    s += '<circle cx="' + sx + '" cy="' + (stacked ? t.y + 40 : gl * .3) + '" r="' + sr + '" fill="#f4ce55"/>';
    function hill(base, amp, seed, col2) { return '<polygon points="' + CL.poly(CL.wave(W, base, amp, seed).concat([[W, gl + 30], [0, gl + 30]])) + '" fill="' + col2 + '"/>'; }
    s += hill(gl - gl * .17, 30, 5, '#a9d3cf') + hill(gl - gl * .085, 22, 9, '#83bdb1');
    s += '<polygon points="' + CL.poly(CL.wave(W, gl - 3, 4, 2).concat([[W, gl + 40], [0, gl + 40]])) + '" fill="#1f7a55"/>';
    s += '<polygon points="' + CL.poly(CL.wave(W, gl + 13, 5, 3).concat([[W, H], [0, H]])) + '" fill="#3a2413"/>';
    s += CL.treeSvg(tree, { x: t.x, y: t.y, w: t.w, h: t.h - 4 }, { cell: W < 560 ? (tree.levels().length > 2 ? 15 : 17) : gl < 380 ? 20 : 25, font: W < 560 ? 13 : gl < 380 ? 15 : 18, leafW: W < 560 ? 60 : gl < 380 ? 76 : 96, path: hi.path || [], wrote: hi.wrote || [], lit: function (k) { return k === hi.key; }, gap: W < 560 ? 4 : 10, anim: 1 });
    /* the cut in the ground */
    var y = gl + 20, poolH = W < 560 ? 34 : 46, segs = lsm.segs, room2 = tr.h - 26 - poolH, bh = Math.min(W < 560 ? 34 : 62, room2 / Math.max(3, segs.length + .4)), fs = W < 560 ? 14 : 17, ex = tr.x + tr.w + 20;
    function band(yy, hh, seed, fill, pat) {
      var a = CL.wave(tr.w + 20, yy, 5, seed, 18).map(function (p) { return [p[0] + tr.x, p[1]]; }), b2 = CL.wave(tr.w + 20, yy + hh, 5, seed + 1, 18).map(function (p) { return [p[0] + tr.x, p[1]]; }).reverse(); if (!stacked) b2.push([tr.x - 6, yy + hh * .86], [tr.x - 14 - seed * 11 % 20, yy + hh * (.42 + seed % 4 * .1)], [tr.x - 8, yy + hh * .2]); /* beds pinch out towards the soil */ var pts = CL.poly(a.concat(b2));
      return '<polygon points="' + pts + '" fill="' + fill + '"/>' + (pat === undefined ? '' : '<polygon points="' + pts + '" fill="url(#hp' + (pat % 4) + ')"/>');
    }
    /* what lies further down: whole-width beds with things buried in them */
    function deep(top) {
      var beds = ['#4a2c5e', '#143f52', '#5c1f33', '#22143a'], d = H - top, out = '', n = Math.max(1, Math.min(4, Math.round(d / 74))), i, each = d / n;
      if (d < 26) return '';
      for (i = 0; i < n; i++) { var fy = top + each * i, bed = beds[i + 4 - n], pts = CL.poly(CL.wave(W, fy, 9, 31 + i * 7).concat([[W, H], [0, H]])); out += '<polygon points="' + pts + '" fill="' + bed + '"/><polygon points="' + pts + '" fill="url(#hp' + (i + 1) % 4 + ')"/>'; }
      if (d < 90) return out;
      function shell(cx, cy, r) { var p = '', a; for (a = 0; a <= 5.4 * Math.PI; a += .3) p += (a ? 'L' : 'M') + (cx + Math.cos(a) * r * a / 17).toFixed(1) + ' ' + (cy + Math.sin(a) * r * a / 17).toFixed(1); var ribs = ''; for (a = 3.5 * Math.PI; a < 5.4 * Math.PI; a += .42) ribs += 'M' + (cx + Math.cos(a) * r * (a - 6.28) / 17).toFixed(1) + ' ' + (cy + Math.sin(a) * r * (a - 6.28) / 17).toFixed(1) + 'L' + (cx + Math.cos(a) * r * a / 17).toFixed(1) + ' ' + (cy + Math.sin(a) * r * a / 17).toFixed(1); return '<path d="' + p + ribs + '" fill="none" stroke="#e6c9a0" stroke-width="' + (r * .1).toFixed(1) + '" stroke-linejoin="round" stroke-linecap="round"/>'; }
      function gem(cx, cy, r, c1, c2) { return '<path d="M' + (cx - r) + ' ' + (cy - r * .3) + 'l' + r * .5 + ' ' + -r * .6 + 'h' + r + 'l' + r * .5 + ' ' + r * .6 + 'l' + -r + ' ' + r * 1.3 + 'Z" fill="' + c1 + '"/><path d="M' + (cx - r * .42) + ' ' + (cy - r * .3) + 'h' + r * .84 + 'l' + -r * .42 + ' ' + r * 1.3 + 'Z" fill="' + c2 + '"/>'; }
      var u = Math.min(46, d * .2), mid = top + d * .56;
      out += shell(W * .15, mid + d * .1, u * 1.15) + gem(W * .3, mid - d * .04, u * .55, '#45bdb6', '#8fe0da') + gem(W * .335, mid + d * .12, u * .36, '#45bdb6', '#8fe0da') + gem(W * .7, mid + d * .2, u * .6, '#f2c230', '#ffe08a') + shell(W * .86, mid + d * .2, u * .8) + gem(W * .5, mid + d * .24, u * .42, '#f09aa0', '#ffd0d2');
      return out;
    }
    function labels(list, yy, ink, wet, fill) { var step = Math.min(120, (tr.w - 24) / Math.max(list.length, 3)); return list.map(function (e, i) { var on = e.k === hi.key; return '<g' + (on && wet ? ' class="drop"' : '') + '>' + (on || !wet ? '<path d="' + CL.cut(tr.x + 13 + step * i, yy - fs, e.k.length * fs * .53 + 14, fs * 1.4, 4 + i, 2) + '" fill="' + (on ? '#fff' : fill) + '"/>' : '') + '<text x="' + (tr.x + 20 + step * i) + '" y="' + yy + '" font-size="' + fs + '" fill="' + (on ? '#17182b' : ink) + '">' + CL.esc(e.k) + '</text></g>'; }).join(''); }
    /* a long bed names what fits and says how many more it holds; the key just written is never hidden */
    function some(all, max) { if (all.length <= max) return all; var show = all.slice(0, max - 1), mine = all.slice(max - 1).filter(function (e) { return e.k === hi.key; })[0]; if (mine) show[show.length - 1] = mine; return show.concat({ k: '+' + (all.length - show.length) + ' more' }); }
    var cols = ['#f2c230', '#d98a4e', '#45bdb6', '#f09aa0', '#b9a1dd', '#8fbf5a'];
    if (!stacked) s += deep(Math.max(gl + 60, dig.lastElementChild.getBoundingClientRect().bottom - hero.getBoundingClientRect().top + 40));
    for (var i = segs.length - 1; i >= 0; i--) { var yy = y + poolH + i * bh; s += band(yy, bh + 5, segs[i].id * 3 + 20, cols[segs[i].id % cols.length], segs[i].id) + labels(some(segs[i].entries, W < 560 ? 6 : 9), yy + bh * .5 + fs * .42 + 2, '#17182b', false, cols[segs[i].id % cols.length]); }
    s += band(y, poolH, 60, '#1d6fa3') + labels(lsm.mem, y + poolH * .5 + fs * .42, '#fff', true);
    if (!lsm.mem.length) s += '<text x="' + (tr.x + 20) + '" y="' + (y + poolH * .5 + fs * .42) + '" font-size="' + fs + '" fill="#fff">empty pool, ready for the next write</text>';
    scene.innerHTML = s + '</svg>';
  }
  $('.h-drop').addEventListener('submit', function (e) {
    e.preventDefault();
    var k = input.value.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 9) || names[turn % names.length], note = '';
    if (tree.count >= 16) { fresh(); note = 'The plot was full, so it was cleared. '; }
    var ev = tree.set(k, 1), r = lsm.set(k, 1), g = '';
    if (r.flushed) { g = 'the pool was full, so it settled as a new sorted layer.'; if (lsm.segs.length >= 4) { lsm.compact(); g += ' Four layers were then pressed into one.'; } } else g = 'it only dropped into the pool: ' + lsm.mem.length + ' of 3.';
    hi = { key: k, path: ev.path, wrote: ev.writes };
    live.innerHTML = note + '<b>Tree:</b> found the right page and rewrote ' + (ev.writes.length > 1 ? ev.writes.length + ' pages, because one was full and split.' : 'it.') + ' <b>Ground:</b> ' + g;
    draw(); turn++; while (tree.get(names[turn % names.length]).hit && turn < 40) turn++; input.value = names[turn % names.length];
  });
  var lastW = 0; new ResizeObserver(function () { var w = hero.clientWidth; if (w !== lastW) { lastW = w; draw(); } }).observe(hero);
  addEventListener('resize', draw); if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); draw();
})();
