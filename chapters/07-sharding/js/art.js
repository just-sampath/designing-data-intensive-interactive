/* Drawing: sweets, glass jars, the belt, and a stage that animates sweets into jars. */
(function () {
  'use strict';
  var A = {};
  var INK = '#35104A';
  A.INK = INK;
  A.still = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // Eight sweets. Each has its own silhouette as well as its own colour.
  A.KINDS = [
    { name: 'cherry drop', c: '#EA1F4F', d: '#A80B34', shape: 'ball' },
    { name: 'lemon square', c: '#FFD22E', d: '#C98E00', shape: 'square' },
    { name: 'lime star', c: '#7CCB0A', d: '#4A8200', shape: 'star' },
    { name: 'blue diamond', c: '#2B73FF', d: '#0B3FB4', shape: 'diamond' },
    { name: 'orange slice', c: '#FF8B1F', d: '#C25400', shape: 'slice' },
    { name: 'pink wrapper', c: '#FF6FAE', d: '#C32C73', shape: 'wrap' },
    { name: 'mint swirl', c: '#FFFFFF', d: '#19A98B', shape: 'swirl' },
    { name: 'allsort', c: '#FFFFFF', d: '#35104A', shape: 'stack' }
  ];

  function path(ctx, shape, r) {
    var i, a, q;
    ctx.beginPath();
    if (shape === 'square' || shape === 'stack') {
      q = r * 0.84; ctx.roundRect(-q, -q, q * 2, q * 2, r * (shape === 'stack' ? 0.2 : 0.45));
    } else if (shape === 'diamond') {
      ctx.save(); ctx.rotate(Math.PI / 4); q = r * 0.74; ctx.roundRect(-q, -q, q * 2, q * 2, r * 0.25); ctx.restore();
    } else if (shape === 'star') {
      for (i = 0; i < 10; i++) {
        a = -Math.PI / 2 + i * Math.PI / 5; q = i % 2 ? r * 0.62 : r * 1.06;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
      }
      ctx.closePath();
    } else if (shape === 'slice') {
      ctx.arc(0, -r * 0.34, r * 1.06, 0, Math.PI); ctx.closePath();
    } else if (shape === 'wrap') {
      ctx.ellipse(0, 0, r * 0.72, r * 0.66, 0, 0, 7);
      ctx.moveTo(-r * 0.6, 0); ctx.lineTo(-r * 1.1, -r * 0.55); ctx.lineTo(-r * 1.1, r * 0.55); ctx.closePath();
      ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 1.1, -r * 0.55); ctx.lineTo(r * 1.1, r * 0.55); ctx.closePath();
    } else ctx.arc(0, 0, r * 0.94, 0, 7);
  }
  A.paint = function (ctx, kind, r) {
    var k = A.KINDS[kind], i;
    ctx.lineJoin = 'round';
    path(ctx, k.shape, r);
    ctx.fillStyle = k.c; ctx.fill();
    ctx.save(); ctx.clip();
    if (k.shape === 'swirl') {
      ctx.fillStyle = '#19C39E';
      for (i = 0; i < 5; i++) {
        ctx.save(); ctx.rotate(i * 2 * Math.PI / 5);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * 0.7, -r * 0.1, r * 1.05, -r * 0.65);
        ctx.lineTo(r * 1.15, 0); ctx.quadraticCurveTo(r * 0.6, r * 0.25, 0, 0); ctx.fill(); ctx.restore();
      }
    }
    if (k.shape === 'stack') {
      ctx.fillStyle = INK; ctx.fillRect(-r, -r, r * 2, r * 0.48); ctx.fillRect(-r, r * 0.5, r * 2, r);
      ctx.fillStyle = '#FF9EC9'; ctx.fillRect(-r, -r * 0.1, r * 2, r * 0.26);
    }
    if (k.shape === 'slice') {
      ctx.strokeStyle = '#FFE1B8'; ctx.lineWidth = r * 0.1; ctx.beginPath();
      for (i = 1; i < 4; i++) { ctx.moveTo(0, -r * 0.34); ctx.lineTo(Math.cos(i * Math.PI / 4) * r, -r * 0.34 + Math.sin(i * Math.PI / 4) * r); }
      ctx.stroke();
    }
    ctx.globalAlpha = 0.32; ctx.fillStyle = k.d;
    ctx.beginPath(); ctx.ellipse(r * 0.12, r * 1.0, r * 1.25, r * 0.58, 0, 0, 7); ctx.fill();
    ctx.restore();
    path(ctx, k.shape, r); ctx.strokeStyle = k.d; ctx.lineWidth = Math.max(1, r * 0.09); ctx.stroke();
    ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff'; ctx.beginPath();
    if (k.shape === 'slice') ctx.ellipse(-r * 0.4, -r * 0.18, r * 0.3, r * 0.07, 0, 0, 7);
    else ctx.ellipse(-r * 0.3, -r * 0.4, r * 0.24, r * 0.13, -0.6, 0, 7);
    ctx.fill(); ctx.globalAlpha = 1;
  };
  var cache = {};
  A.sprite = function (kind, r) {
    var dpr = Math.min(3, window.devicePixelRatio || 1), key = kind + '/' + Math.round(r * 4) + '/' + dpr;
    if (cache[key]) return cache[key];
    var c = document.createElement('canvas'), s = Math.ceil(r * 2.6 * dpr);
    c.width = c.height = s;
    var x = c.getContext('2d'); x.translate(s / 2, s / 2); x.scale(dpr, dpr);
    A.paint(x, kind, r);
    c.half = s / 2 / dpr;
    return (cache[key] = c);
  };
  A.sweet = function (ctx, kind, x, y, r, rot, stamp) {
    var s = A.sprite(kind, r);
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    ctx.drawImage(s, -s.half, -s.half, s.half * 2, s.half * 2);
    ctx.restore();
    if (stamp != null && r >= 9) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, 7); ctx.fill();
      ctx.fillStyle = INK; ctx.font = '800 ' + Math.max(11, Math.round(r * 0.95)) + 'px "M PLUS Rounded 1c", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(stamp, x, y + 0.5);
    }
  };

  // A DOM sweet, for legends and buttons.
  A.icon = function (kind, size) {
    var c = document.createElement('canvas'), dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = size + 'px';
    c.setAttribute('aria-hidden', 'true'); c.className = 'sweet';
    var x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(size / 2, size / 2); A.paint(x, kind, size * 0.43);
    return c;
  };

  // An SVG jar for navigation, shelves and small readouts. fill 0..1.
  var jarId = 0;
  A.jar = function (o) {
    var id = 'jr' + (++jarId), f = Math.max(0, Math.min(1, o.fill || 0)), top = 62 - 44 * f, col = o.color || '#FF6FAE';
    var bits = '';
    if (f > 0) for (var y = 58, row = 0; y > top + 3; y -= 7.5, row++)
      for (var x = row % 2 ? 13 : 9.5; x < 42; x += 7.6)
        bits += '<circle cx="' + x + '" cy="' + y + '" r="3.7" fill="' + (o.mix ? ['#EA1F4F', '#FFD22E', '#7CCB0A', '#2B73FF', '#FF8B1F', '#fff'][(row * 5 + Math.round(x)) % 6] : 'rgba(255,255,255,' + ((row + Math.round(x)) % 3 ? 0.28 : 0.5) + ')') + '"/>';
    return '<svg class="jar" viewBox="0 0 50 68" aria-hidden="true" focusable="false"><defs><clipPath id="' + id + '"><rect x="6" y="14" width="38" height="50" rx="9"/></clipPath></defs>' +
      '<rect x="6" y="14" width="38" height="50" rx="9" fill="#fff" fill-opacity=".78"/>' +
      (f > 0 ? '<g clip-path="url(#' + id + ')"><rect x="6" y="' + top + '" width="38" height="50" fill="' + col + '"/>' + bits + '</g>' : '') +
      '<rect x="6" y="14" width="38" height="50" rx="9" fill="none" stroke="#35104A" stroke-width="2.6"/>' +
      '<path d="M12 23v26" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>' +
      (o.lid === false ? '<rect x="9" y="10" width="32" height="6" rx="3" fill="#fff" stroke="#35104A" stroke-width="2.4"/>'
        : '<rect x="8" y="4" width="34" height="11" rx="4" fill="' + (o.lidColor || '#C90F45') + '" stroke="#35104A" stroke-width="2.4"/>') +
      '</svg>';
  };

  /* One loop per canvas; it sleeps when the canvas is off screen or the tab is hidden. */
  A.loop = function (el, frame) {
    var on = false, raf = 0, last = 0, dead = false;
    function tick(t) {
      raf = 0; if (!on || dead) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      frame(dt); raf = requestAnimationFrame(tick);
    }
    function wake() { if (on && !raf && !dead && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    var io = new IntersectionObserver(function (es) { on = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: '40px' });
    io.observe(el);
    document.addEventListener('visibilitychange', wake);
    return { stop: function () { dead = true; io.disconnect(); document.removeEventListener('visibilitychange', wake); } };
  };
  // Canvas sized to its box, redrawn at device resolution.
  A.fit = function (canvas, onSize) {
    var g = canvas.getContext('2d');
    function go() {
      var b = canvas.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
      if (b.width < 20 || b.height < 20) return;
      canvas.width = Math.round(b.width * dpr); canvas.height = Math.round(b.height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); onSize(b.width, b.height);
    }
    new ResizeObserver(go).observe(canvas); go();
    return g;
  };

  /* ---------- the live line: belt on top, jars below ---------- */
  A.Stage = function (canvas, o) {
    var S = this, W = 0, H = 0, jars = [], flying = [], g, scroll = 0, dirty = true;
    var cap = o.cap || 26, beltY = 0, r = 9, ground = 0;
    S.spilled = 0; S.jars = jars;
    var draining = o.drain || 0;                    // sweets handled per jar per second (0 = jars only store)

    function layout() {
      var n = jars.length || 1, phone = W < 560, foot = phone ? (jars.some(function (j) { return j.two; }) ? 60 : 44) : 52;
      ground = H - foot; beltY = phone ? 46 : 58;
      var gap = Math.max(8, W * 0.022), left = phone ? 6 : 26, room = W - left * 2 - gap * (n - 1), jw = Math.min(room / n, Math.max(210, Math.min(280, W * 0.14)));
      var used = jw * n + gap * (n - 1), x0 = (W - used) / 2, top = beltY + (phone ? 46 : 54);
      jars.forEach(function (j, i) { j.x = x0 + i * (jw + gap); j.w = jw; j.top = top; j.h = ground - top; });
      var iw = jw - 12, ih = ground - top - 14;
      r = Math.max(5, Math.min(phone ? 12 : 17, Math.sqrt(iw * ih * 0.8 / (cap * 3.46))));
      dirty = true;
    }
    function slot(j, i) {
      var iw = j.w - 12, cols = Math.max(2, Math.floor(iw / (2 * r))), pitch = iw / cols, two = cols * 2 - 1, row = Math.floor(i / two) * 2, c = i % two;
      if (c >= cols) { c -= cols; row++; }
      return { x: j.x + 6 + pitch * (c + 0.5 + (row % 2 ? 0.5 : 0)), y: ground - 8 - r - row * r * 1.74 };
    }
    S.setJars = function (list) {
      while (jars.length > list.length) jars.pop();
      list.forEach(function (d, i) {
        if (!jars[i]) jars[i] = { items: [], owed: 0, shake: 0, seen: 0 };
        for (var k in d) jars[i][k] = d[k];
      });
      if (W) layout();
    };
    S.clear = function () { jars.forEach(function (j) { j.items = []; j.owed = 0; j.seen = 0; j.due = 0; }); flying = []; S.spilled = 0; dirty = true; };
    S.level = function (i) { return jars[i].items.length / cap; };
    S.cap = cap;
    function land(j, s) {
      j.due = Math.max(0, (j.due || 0) - 1); j.seen++;
      if (j.items.length >= cap) { spill(j, s); return; }
      var t = slot(j, j.items.length); s.tx = t.x; s.ty = t.y; j.items.push(s); s.rest = true;
      if (A.still()) { s.x = s.tx; s.y = s.ty; }
    }
    function spill(j, s) {
      S.spilled++; j.shake = 0.4; if (o.onSpill) o.onSpill(j);
      if (A.still()) return;
      s.mode = 'spill'; s.vx = (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 90); s.vy = -170 - Math.random() * 80; s.life = 1.3; flying.push(s);
    }
    S.send = function (kind, ji, stamp) {
      var j = jars[ji]; if (!j) return;
      var s = { kind: kind, stamp: stamp, x: -10, y: beltY - r, rot: Math.random() * 6, jar: ji, mode: 'ride', vy: 0 };
      j.due = (j.due || 0) + 1;
      if (A.still() || !W) land(j, s); else flying.push(s);
      dirty = true;
    };
    // Put a sweet straight into a jar, for starting positions.
    S.fill = function (kind, ji, stamp) {
      var j = jars[ji], t = slot(j, j.items.length);
      j.items.push({ kind: kind, stamp: stamp, x: t.x, y: t.y, tx: t.x, ty: t.y, rot: Math.random() * 6, jar: ji, vy: 0 }); dirty = true;
    };
    // Carry sweets from one jar to another in an arc.
    S.hop = function (from, to, idx) {
      var s = jars[from].items.splice(idx == null ? jars[from].items.length - 1 : idx, 1)[0]; if (!s) return;
      reslot(jars[from]); s.rest = false;
      if (A.still()) { land(jars[to], s); return; }
      s.mode = 'hop'; s.jar = to; s.sx = s.x; s.sy = s.y; s.t = -Math.random() * 0.5; flying.push(s);
    };
    S.dropStray = function (stamp) { flying = flying.filter(function (s) { return s.stamp !== stamp; }); };
    S.take = function (ji) { var s = jars[ji].items.shift(); reslot(jars[ji]); return s; };
    function reslot(j) { j.items.forEach(function (s, i) { var t = slot(j, i); s.tx = t.x; s.ty = t.y; }); dirty = true; }

    function step(dt) {
      if (o.tick) o.tick(dt);
      scroll = (scroll + dt * 150) % 26;
      if (draining) jars.forEach(function (j) {
        if (!j.items.length) { j.owed = 0; return; }
        j.owed += dt * (j.rate || draining);
        var n = Math.min(j.items.length, Math.floor(j.owed));
        if (n) { j.owed -= n; j.items.splice(0, n); reslot(j); }
      });
      flying = flying.filter(function (s) {
        var j = jars[s.jar];
        if (s.mode === 'spill') { s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 6; s.life -= dt; return s.life > 0 && s.y < H + 20; }
        if (!j) return false;
        var mid = j.x + j.w / 2;
        if (s.mode === 'ride') { s.x += dt * Math.max(330, W * 0.5); if (s.x >= mid) { s.x = mid + (Math.random() - 0.5) * j.w * 0.4; s.mode = 'fall'; } return true; }
        if (s.mode === 'hop') {
          s.t += dt * 1.5; if (s.t < 0) return true;
          var k = Math.min(1, s.t), tx = mid, ty = j.top;
          s.x = s.sx + (tx - s.sx) * k; s.y = s.sy + (ty - s.sy) * k - Math.sin(k * Math.PI) * Math.min(70, s.sy - beltY);
          if (k >= 1) { land(j, s); return false; } return true;
        }
        s.vy += 1500 * dt; s.y += s.vy * dt; s.rot += dt * 4;
        if (s.y >= j.top + 4) { land(j, s); return false; }
        return true;
      });
      jars.forEach(function (j) {
        j.shake = Math.max(0, j.shake - dt);
        j.items.forEach(function (s) { var e = Math.min(1, dt * 11); s.x += (s.tx - s.x) * e; s.y += (s.ty - s.y) * e; });
      });
    }
    function drawJar(j, i) {
      var x = j.x, y = j.top, w = j.w, h = j.h, phone = W < 560, hot = j.items.length / cap;
      g.save(); if (j.shake > 0) g.translate(Math.sin(j.shake * 70) * 2.5, 0);
      g.fillStyle = 'rgba(255,255,255,.62)'; g.beginPath(); g.roundRect(x, y, w, h, [8, 8, 20, 20]); g.fill();
      j.items.forEach(function (s) { A.sweet(g, s.kind, s.x, s.y, r, s.stamp != null ? 0 : s.rot, s.stamp); });
      g.strokeStyle = hot >= 0.98 ? '#C90F45' : INK; g.lineWidth = hot >= 0.98 ? 5 : 3; g.beginPath(); g.roundRect(x, y, w, h, [8, 8, 20, 20]); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.roundRect(x + w * 0.08, y + 18, Math.max(4, w * 0.05), h * 0.55, 6); g.fill();
      g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 4, y - 5, w + 8, 11, 6); g.fill(); g.stroke();
      if (j.out) { g.fillStyle = 'rgba(53,16,74,.55)'; g.beginPath(); g.roundRect(x, y, w, h, [8, 8, 20, 20]); g.fill(); }
      g.restore();
      g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      // A label may depend on the jar's width, and may take a second line.
      var lines = String((typeof j.label === 'function' ? j.label(j, i, phone) : j.label) || '').split('\n'), drop = (lines.length - 1) * 15;
      g.font = '800 ' + (phone ? 13 : 16) + 'px "M PLUS Rounded 1c", sans-serif'; lines.forEach(function (t, k) { g.fillText(t, x + w / 2, ground + (phone ? 19 : 22) + k * 15, w + 6); });
      g.font = '700 ' + (phone ? 12 : 13.5) + 'px "M PLUS Rounded 1c", sans-serif'; g.fillText(typeof j.sub === 'function' ? j.sub(j, i, phone) : (j.sub || ''), x + w / 2, ground + (phone ? 35 : 41) + drop, w + 6);
    }
    function draw() {
      if (!W) return;
      g.clearRect(0, 0, W, H);
      // shelf
      g.fillStyle = 'rgba(53,16,74,.16)'; g.fillRect(0, ground, W, 5);
      jars.forEach(drawJar);
      // belt
      var by = beltY, bh = 16;
      g.fillStyle = '#5A2B72'; g.beginPath(); g.roundRect(-20, by, W + 40, bh, 8); g.fill();
      g.fillStyle = '#7D4A97'; for (var x = scroll - 26; x < W; x += 26) g.fillRect(x, by + 2, 12, 4);
      for (x = 14; x < W; x += 52) { g.fillStyle = '#FFE28A'; g.beginPath(); g.arc(x, by + bh + 1, 7, 0, 7); g.fill(); g.fillStyle = '#C98E00'; g.beginPath(); g.arc(x, by + bh + 1, 2.4, 0, 7); g.fill(); }
      jars.forEach(function (j) {
        if (j.due > 0) { g.fillStyle = '#C90F45'; g.beginPath(); g.moveTo(j.x + j.w / 2 - 9, by + bh + 8); g.lineTo(j.x + j.w / 2 + 9, by + bh + 8); g.lineTo(j.x + j.w / 2, by + bh + 20); g.fill(); }
      });
      flying.forEach(function (s) { A.sweet(g, s.kind, s.x, s.y, r, s.stamp != null ? 0 : s.rot, s.stamp); });
    }
    S.setJars(o.jars || []);
    g = canvas.getContext('2d');
    A.fit(canvas, function (w, h) { W = w; H = h; layout(); jars.forEach(reslot); jars.forEach(function (j) { j.items.forEach(function (s) { s.x = s.tx; s.y = s.ty; }); }); draw(); });
    S.loop = A.loop(canvas, function (dt) { step(dt); draw(); });
    S.redraw = draw;
  };
  window.Art = A;
})();
