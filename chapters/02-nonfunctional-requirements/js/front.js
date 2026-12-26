/* The front window: a live kitchen where every served guest leaves a noodle as long as their wait. */
(function (LT) {
  'use strict';
  var ui = LT.ui, S = LT.sim, C = {};
  ['broth', 'broth-d', 'onion', 'onion-l', 'yolk', 'yolk-d', 'noodle', 'steel', 'steel-d', 'ink', 'paper', 'tile'].forEach(function (n) { C[n] = ui.ink(n); });
  var COATS = [C.yolk, C['onion-l'], '#7FB6C4', '#E9EFEA', '#E58A5A', '#C9B7DE'], SKIN = ['#8A5636', '#C98A5E', '#E8B68C', '#5E3A24', '#D9A077'];

  function fit(cv) {
    var r = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    var g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    return { g: g, w: w, h: h };
  }

  /* One noodle hanging from y0. When it is longer than the room it has, it curls on the floor. */
  function strand(g, x, y0, len, floor, thick, phase, t, colour, edge) {
    var room = floor - y0, L = Math.min(len, room), sway = Math.min(1, thick / 7), y, first = true;
    g.beginPath();
    for (y = 0; ; y += 16) {
      var yy = Math.min(y, L), dx = Math.sin(yy * 0.035 + phase + t * 1.1) * (0.6 + yy / 130) * sway;
      if (first) { g.moveTo(x + dx, y0); first = false; } else g.lineTo(x + dx, y0 + yy);
      if (yy >= L) break;
    }
    if (len > room) {
      var over = Math.min(26, 6 + (len - room) / 14) * sway, bx = x + Math.sin(L * 0.035 + phase + t * 1.1) * (0.6 + L / 130) * sway;
      g.quadraticCurveTo(bx + 2, floor + over * 0.3, bx + over, floor);
      g.quadraticCurveTo(bx + over * 1.1, floor - over * 0.55, bx + over * 0.3, floor - over * 0.35);
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (edge) { g.strokeStyle = edge; g.lineWidth = thick + 2.5; g.stroke(); }
    g.strokeStyle = colour; g.lineWidth = thick; g.stroke();
  }
  function rod(g, x0, x1, y) { g.strokeStyle = C.steel; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y - 2); g.lineTo(x1, y - 2); g.stroke(); }

  function person(g, x, base, s, id, bob) {
    var y = base - bob;
    g.fillStyle = COATS[id % COATS.length]; g.beginPath();
    g.moveTo(x - 12 * s, base); g.lineTo(x - 12 * s, y - 26 * s); g.quadraticCurveTo(x - 12 * s, y - 42 * s, x, y - 42 * s);
    g.quadraticCurveTo(x + 12 * s, y - 42 * s, x + 12 * s, y - 26 * s); g.lineTo(x + 12 * s, base); g.fill();
    g.fillStyle = SKIN[(id * 7) % SKIN.length]; g.beginPath(); g.arc(x, y - 52 * s, 10 * s, 0, 7); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.arc(x, y - 54 * s, 10.5 * s, Math.PI, 0); g.fill();
  }
  function stove(g, x, base, s, busy, t, i) {
    g.fillStyle = C.steel; g.fillRect(x - 30 * s, base - 30 * s, 60 * s, 30 * s);
    g.fillStyle = C['steel-d']; g.fillRect(x - 30 * s, base - 30 * s, 60 * s, 4 * s);
    if (busy) { g.fillStyle = C.yolk; for (var f = -1; f < 2; f++) { var fx = x + f * 13 * s; g.beginPath(); g.moveTo(fx - 5 * s, base - 30 * s); g.quadraticCurveTo(fx + 3 * s * Math.sin(t * 9 + f + i), base - 42 * s, fx + 5 * s, base - 30 * s); g.fill(); } }
    g.fillStyle = C.ink; g.fillRect(x - 23 * s, base - 60 * s, 46 * s, 24 * s); g.fillRect(x - 28 * s, base - 62 * s, 56 * s, 5 * s);
    if (busy) {
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4 * s; g.lineCap = 'round';
      for (var k = -1; k < 2; k++) { g.beginPath(); for (var y = 0; y < 34; y += 5) { var sx = x + k * 12 * s + Math.sin(y * 0.2 - t * 3 + k + i) * 4 * s; if (y) g.lineTo(sx, base - (68 + y) * s); else g.moveTo(sx, base - 68 * s); } g.stroke(); }
    }
  }

  function KitchenView(cv, live, o) {
    this.cv = cv; this.live = live; this.o = o || {}; this.t = 0; this.shown = 0;
  }
  KitchenView.prototype.paint = function (dt) {
    this.t += dt || 0;
    var f = fit(this.cv), g = f.g, W = f.w, H = f.h, L = this.live, t = this.t;
    if (W < 40 || H < 80) return;
    var x0 = this.o.left ? this.o.left(W) : 14, x1 = W - (this.o.right || 14), s = H < 330 ? 0.72 : H > 700 ? 1.45 : 1, base = H - 4, floor = H - 118 * s, top = 16;
    var gap = Math.max(8, Math.min(15, (x1 - x0) / 54)), n = Math.floor((x1 - x0) / gap), list = L.done.slice(-n), px = (floor - top) / 11, i;
    rod(g, x0 - 6, x1 + 6, top);
    for (i = 0; i < list.length; i++) {
      var o = list[i], x = x1 - (list.length - 1 - i) * gap - gap / 2;
      strand(g, x, top, Math.max(8, o.total * px), floor, gap * 0.56, o.id * 1.7, t, C.noodle, 'rgba(60,8,5,.55)');
    }
    /* the line, and the stoves at its head */
    g.fillStyle = this.o.ground || C['broth-d']; g.fillRect(this.o.fullFloor ? 0 : x0 - 20, H - 14 * s, W, 14 * s);
    var step = 68 * s, head = x1 - L.cooks.length * step - 24 * s;
    for (i = 0; i < L.cooks.length; i++) stove(g, x1 - (i + 0.5) * step, base - 8 * s, s, !!L.cooks[i], t, i);
    var pg = 25 * s, room = Math.max(0, Math.floor((head - x0 - 8) / pg)), many = L.queue.length, show = many > room ? room - 2 : many;
    for (i = 0; i < show; i++) person(g, head - i * pg, base - 6 * s, s, L.queue[i].id, Math.abs(Math.sin(t * 2.2 + L.queue[i].id)) * 2.4);
    if (many > room) { g.fillStyle = '#fff'; g.font = '400 ' + (24 * s + 3) + 'px Ranchers, Impact, sans-serif'; g.textAlign = 'left'; g.fillText('+' + (many - show), Math.max(4, x0 - 4), base - 26 * s); }
    this.stats = { n: n, top: top, px: px, floor: floor };
    var tot = S.sorted(list.map(function (q) { return q.total; }));
    this.p50 = S.pct(tot, 50); this.p99 = S.pct(tot, 99); this.p50y = Math.min(floor, top + this.p50 * px); this.p99y = Math.min(floor, top + this.p99 * px);
  };
  LT.kitchen = { View: KitchenView, strand: strand, rod: rod, fit: fit, C: C };

  /* ---------- the window itself ---------- */
  var cv = document.getElementById('noodles'), m50 = document.getElementById('m50'), m99 = document.getElementById('m99'), rate = 1.3, live, view;
  function fresh() { live = new S.Live({ rate: rate, cooks: 3, mean: 2, cv: 0.8, seed: 21, keep: 160, max: 45 }); live.step(260); }
  function marks() {
    if (view.p50 == null) return;
    m50.style.top = view.p50y + 'px'; m99.style.top = Math.max(view.p99y, view.p50y + 34) + 'px';
    m50.textContent = 'Typical ' + ui.trim(view.p50, 0) + ' min'; m99.textContent = 'Unluckiest ' + ui.trim(view.p99, 0) + ' min';
  }
  fresh();
  view = new KitchenView(cv, live, { left: function (W) { return W > 760 && window.innerWidth > window.innerHeight ? W * (W < 1000 ? 0.6 : 0.5) : 16; }, right: 26, fullFloor: true });
  function still() { fresh(); live.step(500); view.live = live; view.paint(0); marks(); }
  document.getElementById('crowd').appendChild(ui.slider({ label: 'Guests arriving', min: 0.3, max: 2, step: 0.1, value: rate, fmt: function (v) { return ui.trim(v, 1) + ' a minute'; }, on: function (v) { rate = v; live.setRate(v); if (ui.still.matches) still(); } }));
  var k = 0;
  ui.loop(cv, function (dt) { live.step(dt * 3.2); view.paint(dt); if (k++ % 12 === 0) marks(); });
  new ResizeObserver(function () { view.paint(0); marks(); }).observe(cv);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { view.paint(0); });
})(window.LT);
