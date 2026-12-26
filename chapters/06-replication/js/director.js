/* The strip director: drag message arrows along a time axis, watch the panels redraw.
   cfg = {lanes:[{who,name,leader}], T, unit, events:[{id,from,to,s,a,drag:'arrive'|'move'|none,label,gap}], controls:html, evaluate(ev,state)} */
(function () {
  'use strict';
  const C = window.Comic, T = window.Toon, NS = 'http://www.w3.org/2000/svg';
  C.strip = (panels) => panels.map((p) => '<div class="sp" style="--bg:var(--' + (p.bg || 'paper') + ')">' + (p.cap ? '<div class="cap">' + p.cap + '</div>' : '') + C.cast((p.cast || [p]).map((a) => Object.assign({ name: false }, a))) + '</div>').join('');
  C.verdict = (v) => '<b>' + v.title + '</b> ' + v.text;

  C.director = function (root, cfg) {
    const st = Object.assign({}, cfg.state || {});
    const ev = {}; cfg.events.forEach((e) => { ev[e.id] = Object.assign({}, e); });
    root.classList.add('director');
    root.innerHTML = '<div class="d-time"><div class="d-svg"></div><p class="d-hint">Pull the round handles along the time line. Keyboard: Tab to a handle, then arrow keys.</p></div><div class="d-out"><div class="strip" aria-hidden="false"></div><p class="verdict" role="status" aria-live="polite"></p></div>' + (cfg.controls ? '<div class="d-ctl">' + cfg.controls(st) + '</div>' : '');
    const box = C.q('.d-svg', root), out = C.q('.strip', root), ver = C.q('.verdict', root);
    let W = 0, H = 0, wide = true, X, svg, handles = {}, lastKey = '';
    const lanePos = (i) => (wide ? 58 + i * ((H - 98) / Math.max(1, cfg.lanes.length - 1)) : 40 + i * ((W - 80) / Math.max(1, cfg.lanes.length - 1)));
    const tpos = (t) => (wide ? 108 + t / cfg.T * (W - 140) : 104 + t / cfg.T * (H - 136));
    const pt = (lane, t) => (wide ? [tpos(t), lanePos(lane)] : [lanePos(lane), tpos(t)]);
    const back = (x, y) => (wide ? (x - 108) / (W - 140) : (y - 104) / (H - 136)) * cfg.T;
    const mk = (tag, at, parent) => { const n = document.createElementNS(NS, tag); Object.keys(at).forEach((k) => n.setAttribute(k, at[k])); (parent || svg).append(n); return n; };

    function build() {
      W = Math.max(260, box.clientWidth); wide = W >= 560; H = wide ? cfg.lanes.length * 92 + 44 : 400;
      box.innerHTML = ''; svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', cfg.label || 'Timeline of messages'); box.append(svg);
      mk('defs', {}).innerHTML = '<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="' + T.INK + '"/></marker>';
      for (let t = 0; t <= cfg.T; t++) { const a = wide ? { x1: tpos(t), x2: tpos(t), y1: 28, y2: H - 8 } : { x1: 12, x2: W - 12, y1: tpos(t), y2: tpos(t) }; mk('line', Object.assign({ class: 'tick' }, a)); }
      mk('g', { class: 'segs' }); 
      cfg.lanes.forEach((l, i) => {
        const g = mk('g', { transform: wide ? 'translate(8 ' + (lanePos(i) - 40) + ')' : 'translate(' + (lanePos(i) - 25) + ' 4)' }); g.innerHTML = T.svg(l.who, { leader: l.leader, mood: l.mood }).replace('<svg ', '<svg width="' + (wide ? 50 : 48) + '" height="' + (wide ? 68 : 64) + '" ');
        const nm = l.name || T.name(l.who), half = nm.length * 3.9 + 5; const tx = mk('text', { class: 'lname', x: wide ? 60 : Math.max(half, Math.min(W - half, lanePos(i))), y: wide ? lanePos(i) - 14 : 84, 'text-anchor': wide ? 'start' : 'middle' }); tx.textContent = nm;
      });
      mk('g', { class: 'arrows' }); mk('g', { class: 'labels' }); const hg = mk('g', { class: 'handles' }); handles = {};
      cfg.events.filter((e) => e.drag).forEach((e) => {
        const g = mk('g', { class: 'handle', tabindex: 0, role: 'slider', 'aria-label': e.aria || e.label, 'aria-valuemin': 0, 'aria-valuemax': cfg.T, 'data-h': e.id }, hg);
        mk('circle', { r: 26, class: 'hit' }, g); mk('circle', { r: 13, class: 'knob' }, g); mk('path', { d: wide ? 'M-6 0H6M-6 0l3-3M-6 0l3 3M6 0l-3-3M6 0l-3 3' : 'M0-6V6M0-6l-3 3M0-6l3 3M0 6l-3-3M0 6l3-3', class: 'grip' }, g);
        handles[e.id] = g;
        g.addEventListener('pointerdown', (p) => { p.preventDefault(); g.setPointerCapture(p.pointerId); g.classList.add('on'); g.focus({ preventScroll: true }); });
        g.addEventListener('pointermove', (p) => { if (!g.hasPointerCapture(p.pointerId)) return; const r = svg.getBoundingClientRect(); move(e.id, back((p.clientX - r.left) * W / r.width, (p.clientY - r.top) * H / r.height)); });
        const up = () => g.classList.remove('on'); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
        g.addEventListener('keydown', (k) => { const d = { ArrowRight: 0.25, ArrowDown: 0.25, ArrowLeft: -0.25, ArrowUp: -0.25, PageUp: 1, PageDown: -1 }[k.key]; const cur = ev[e.id].a; if (d) { k.preventDefault(); move(e.id, cur + d); } if (k.key === 'Home') { k.preventDefault(); move(e.id, 0); } if (k.key === 'End') { k.preventDefault(); move(e.id, cfg.T); } });
      });
      draw(true);
    }
    function move(id, t) {
      const e = ev[id], len = e.gap || 0.4; t = Math.round(t * 20) / 20;
      if (e.drag === 'arrive') e.a = Math.max(e.s + len, Math.min(cfg.T, t));
      else { const d = e.a - e.s; e.a = Math.max((e.min || 0) + d, Math.min(cfg.T, t)); e.s = e.a - d; }
      if (cfg.follow) cfg.follow(ev, id); draw();
    }
    function draw() {
      const r = cfg.evaluate(ev, st); const seg = C.q('.segs', svg), arr = C.q('.arrows', svg), lab = C.q('.labels', svg); seg.innerHTML = arr.innerHTML = lab.innerHTML = '';
      cfg.lanes.forEach((l, i) => { const a = pt(i, 0), b = pt(i, cfg.T); mk('line', { class: 'lane', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, seg); });
      (r.segs || []).forEach((s) => { const a = pt(s.lane, s.t0), b = pt(s.lane, Math.min(cfg.T, s.t1)); mk('line', { class: 'seg-' + s.k, x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, seg); });
      cfg.events.forEach((e0, k) => {
        const e = ev[e0.id]; if (r.hide && r.hide.includes(e.id)) return;
        const to = r.route && r.route[e.id] !== undefined ? r.route[e.id] : e.to; const a = pt(r.from && r.from[e.id] !== undefined ? r.from[e.id] : e.from, e.s), b = pt(to, e.a);
        mk('circle', { class: 'dot', cx: a[0], cy: a[1], r: 5 }, arr);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, cut = e.drag ? 15 : 3; mk('line', { class: 'msg ' + (e.kind || ''), x1: a[0], y1: a[1], x2: b[0] - (b[0] - a[0]) / L * cut, y2: b[1] - (b[1] - a[1]) / L * cut, 'marker-end': 'url(#ah)' }, arr);
        if (e.label) {
          const f = e.lp || 0.5, mx = a[0] + (b[0] - a[0]) * f, my = a[1] + (b[1] - a[1]) * f; const tx = mk('text', { class: 'mlabel', x: Math.max(6 + e.label.length * 3.6, Math.min(W - 6 - e.label.length * 3.6, mx)), y: my + (e.dy || 0) + 5, 'text-anchor': 'middle' }, lab); tx.textContent = e.label;
        }
        if (handles[e.id]) { handles[e.id].setAttribute('transform', 'translate(' + b[0] + ' ' + b[1] + ')'); handles[e.id].setAttribute('aria-valuenow', e.a.toFixed(2)); handles[e.id].setAttribute('aria-valuetext', (e.a * (cfg.scale || 1)).toFixed(1) + ' ' + (cfg.unit || 'seconds')); }
      });
      Object.keys(handles).forEach((id) => { handles[id].style.display = r.hide && r.hide.includes(id) ? 'none' : ''; });
      const key = r.key || JSON.stringify(r.panels); if (key !== lastKey) {
        out.innerHTML = C.strip(r.panels); ver.className = 'verdict ' + r.verdict.tone; ver.innerHTML = C.verdict(r.verdict);
        if (lastKey && !C.reduced()) { out.classList.remove('flash'); void out.offsetWidth; out.classList.add('flash'); } lastKey = key;
      }
    }
    if (cfg.controls) C.on(root, 'click', '[data-seg]', (b) => { st[b.dataset.seg] = b.dataset.v; C.qa('[data-seg="' + b.dataset.seg + '"]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); if (cfg.changed) cfg.changed(ev, st, b.dataset.seg); draw(); });
    C.on(root, 'input', '[data-s]', (i) => { st[i.dataset.s] = +i.value; const o = C.q('[data-out="' + i.dataset.s + '"]', root); if (o) o.textContent = cfg.fmt(i.dataset.s, +i.value); draw(); });
    build(); let lw = box.clientWidth;
    new ResizeObserver(() => { if (box.clientWidth && Math.abs(box.clientWidth - lw) > 2) { lw = box.clientWidth; build(); } }).observe(box);
    return { redraw: draw, ev, st };
  };
})();
