/* Builds the wall, reads progress, lays out routes and runs the scenes. */
(function (SV) {
  'use strict';
  var doc = document, byN = {}, live = [], NS = 'http://www.w3.org/2000/svg', PLY = 12;
  var $ = function (s, r) { return (r || doc).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  function el(tag, attrs, kids) { var e = doc.createElement(tag); for (var k in attrs || {}) if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); (kids || []).forEach(function (c) { if (c) e.appendChild(c); }); return e; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function hours(min) { var h = Math.floor(min / 60), m = Math.round(min % 60 / 5) * 5; if (m === 60) { h++; m = 0; } return h ? plural(h, 'hour') + (m ? ' ' + m + ' min' : '') : m + ' min'; }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode: the page works without it */ } }

  /* ---- the holes ---- */
  function windowSvg(s) {
    var a = SV.art[s.n], id = 'hole' + s.n, ply = '', tones = ['#8f6236', '#dcb176', '#a97843', '#e8c48d', '#b98850', '#f0d3a2'];
    for (var i = 0; i < 6; i++) ply += '<path d="' + a.hole + '" fill="' + tones[i] + '" transform="translate(' + i * PLY / 6 + ' ' + i * PLY / 6 + ')"/>';
    return '<svg viewBox="0 0 ' + a.w + ' ' + a.h + '" aria-hidden="true" focusable="false"><defs><clipPath id="' + id + 'o"><path d="' + a.hole + '"/></clipPath><clipPath id="' + id + 'i" clip-path="url(#' + id + 'o)"><path d="' + a.hole + '" transform="translate(' + PLY + ' ' + PLY + ')"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + 'o)">' + ply + '</g><g clip-path="url(#' + id + 'i)"><g class="lean"><g class="scene s' + s.n + '">' + a.svg + '</g></g><path d="' + a.hole + '" transform="translate(' + PLY + ' ' + PLY + ')" fill="none" stroke="#1a0d14" stroke-width="14" opacity=".22"/></g>' +
      '<path class="rim" d="' + a.hole + '"/><path class="paint" d="' + a.hole + '" pathLength="100" stroke-dasharray="0 200"/></svg>';
  }
  SV.sites.forEach(function (s) {
    byN[s.n] = s;
    var art = $('#c' + s.n), num = String(+s.n);
    var pic = el('div', { 'class': 'pic' }); pic.innerHTML = windowSvg(s);
    s.badge = el('span', { 'class': 'badge', 'aria-hidden': 'true', hidden: '' }); pic.appendChild(s.badge);
    s.link = $('h3 a', art); s.state = el('p', { 'class': 'state' }); s.onroute = el('p', { 'class': 'onroute', hidden: '' });
    art.insertBefore(pic, art.firstChild);
    var cap = $('.cap', art); cap.appendChild(el('p', { 'class': 'mins', text: s.quick + ' min quick, ' + s.full + ' min full' })); cap.appendChild(s.state); cap.appendChild(s.onroute);
    s.art = art; s.pic = pic; s.num = num; s.paint = $('.paint', pic); s.lean = $('.lean', pic);
    s.draw = SV.art[s.n].start($('.scene', pic)); s.t = SV.art[s.n].still; s.draw(s.t); s.seen = false; s.held = false; s.until = 0;
    s.link.addEventListener('focus', function () { s.focus = true; wake(); }); s.link.addEventListener('blur', function () { s.focus = false; });
    art.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { s.held = true; wake(); } }); art.addEventListener('pointerleave', function () { s.held = false; });
  });

  /* ---- movement: a scene runs while you look at it ---- */
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(hover: none)'), choice = load('ddia.home.motion'), moving, running = false, last = 0, sw = $('#motion');
  function setMotion(on, keep) { moving = on; sw.setAttribute('aria-checked', String(on)); doc.documentElement.classList.toggle('still', !on); if (keep) save('ddia.home.motion', on ? 'on' : 'off'); lean(); wake(); }
  function wanted(s) {
    if (!s.seen) return false; if (s.held || s.focus || performance.now() < s.until) return true;
    if (!coarse.matches) return false; var r = s.pic.getBoundingClientRect(), m = r.top + r.height / 2; return m > innerHeight * 0.14 && m < innerHeight * 0.8;
  }
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000), any = false; last = now;
    if (moving && !doc.hidden) SV.sites.forEach(function (s) { if (wanted(s)) { any = true; s.t += dt; s.draw(s.t); } });
    if (any) requestAnimationFrame(frame); else running = false;
  }
  function wake() { if (!running && moving && !doc.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  /* the view behind a hole shifts a little as you scroll past or move the mouse, as it would through a real one */
  var mx = 0, my = 0, queued = false;
  function lean() {
    queued = false; if (moving) SV.sites.forEach(function (s) {
      if (!s.seen) return; var r = s.pic.getBoundingClientRect(), dx = coarse.matches ? 0 : (r.left + r.width / 2 - mx) / innerWidth * 16, dy = ((r.top + r.height / 2) - (coarse.matches ? innerHeight / 2 : my)) / innerHeight * 16, lim = function (v) { return Math.max(-11, Math.min(11, v)).toFixed(1); };
      s.lean.setAttribute('transform', 'translate(' + lim(dx) + ' ' + lim(dy) + ')');
    }); else SV.sites.forEach(function (s) { s.lean.removeAttribute('transform'); });
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(lean); } wake(); }
  mx = innerWidth / 2; my = innerHeight / 2;
  addEventListener('scroll', ask, { passive: true }); addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') { mx = e.clientX; my = e.clientY; ask(); } }, { passive: true });
  if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { SV.sites.forEach(function (s) { if (s.pic === e.target) s.seen = e.isIntersecting; }); }); ask(); }); SV.sites.forEach(function (s) { io.observe(s.pic); }); } else SV.sites.forEach(function (s) { s.seen = true; });
  sw.addEventListener('click', function () { setMotion(!moving, true); });
  if (calm.addEventListener) calm.addEventListener('change', function () { if (!load('ddia.home.motion')) setMotion(!calm.matches); });
  byN['01'].until = byN['02'].until = performance.now() + 4800;
  setMotion(choice ? choice === 'on' : !calm.matches);
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) { read(); wake(); } });

  /* ---- progress ---- */
  function record(n) {
    try { var r = JSON.parse(load('ddia.progress.' + n)); if (!r || typeof r !== 'object') return null; var total = Math.floor(+r.total), done = Math.floor(+r.done);
      if (!(total > 0)) return null; done = Math.max(0, Math.min(total, done || 0)); return { done: done, total: total, last: typeof r.last === 'string' ? r.last.trim().slice(0, 90) : '', updated: +r.updated || 0 }; } catch (e) { return null; }
  }
  function finished(s) { return !!s.rec && s.rec.done >= s.rec.total; }
  function read() {
    SV.sites.forEach(function (s) {
      s.rec = record(s.n); var r = s.rec, all = finished(s);
      s.paint.setAttribute('stroke-dasharray', (r ? r.done / r.total * 100 : 0) + ' 200'); s.paint.style.display = r && r.done ? '' : 'none';
      s.state.textContent = !r ? 'Not opened yet' : all ? 'Finished, all ' + r.total + ' parts' : r.done ? r.done + ' of ' + r.total + ' parts done' : 'Opened, nothing finished yet';
      s.art.classList.toggle('done', all); s.art.classList.toggle('begun', !!r && !all);
    });
    hero(); routePanel();
  }
  function nextAfter(s) { var i = SV.sites.indexOf(s); for (var k = 1; k <= 14; k++) { var c = SV.sites[(i + k) % 14]; if (!finished(c)) return c; } return null; }
  function hero() {
    var seen = SV.sites.filter(function (s) { return s.rec; }).sort(function (a, b) { return b.rec.updated - a.rec.updated; }), n = SV.sites.filter(finished).length, at = seen.filter(function (x) { return x.rec.done; })[0] || seen[0], peek = seen[0], s, label, note;
    /* a site that was only looked at does not push aside the one with work in it */
    if (!seen.length) { s = byN['01']; label = 'Start with 1: ' + s.name; note = 'It is the gentlest way in and needs nothing before it. The quick pass takes about ' + s.quick + ' minutes, in pieces of a few minutes each.'; }
    else if (n === 14) { s = seen[13]; label = 'Go back to ' + s.num + ': ' + s.name; note = 'All 14 are finished. This is the one you have left alone the longest, so it is the one you are most likely to be forgetting.'; }
    else if (!finished(at)) { s = at; label = 'Continue ' + s.num + ': ' + s.name; note = s.rec.done ? s.rec.done + ' of ' + s.rec.total + ' parts done.' + (s.rec.last ? ' You were at “' + s.rec.last + '”.' : '') : 'You have opened it but not finished a part yet.' + (s.rec.last ? ' It begins with “' + s.rec.last + '”.' : ''); }
    else { s = nextAfter(at); label = (s.rec ? 'Continue ' : 'Open ') + s.num + ': ' + s.name; note = 'You finished ' + at.name + '. This one is next: ' + s.world + '.'; }
    var go = $('#go'); go.href = s.href; go.textContent = label; $('#goNote').textContent = note; $('#go').dataset.n = s.n;
    SV.sites.forEach(function (x) { x.art.classList.toggle('next', x === s); });
    var others = seen.filter(function (x) { return x !== s && !finished(x) && x.rec.done; }).slice(0, 2), box = $('#others'); box.textContent = ''; box.hidden = !seen.length;
    if (seen.length) {
      box.appendChild(doc.createTextNode(n ? n + ' of 14 finished.' : 'None of the 14 finished yet.'));
      if (others.length) { box.appendChild(doc.createTextNode(' Also begun: ')); others.forEach(function (o, i) { if (i) box.appendChild(doc.createTextNode(' and ')); box.appendChild(el('a', { href: o.href, text: o.num + ': ' + o.name })); }); box.appendChild(doc.createTextNode('.')); }
      if (peek !== s && !peek.rec.done) { box.appendChild(doc.createTextNode(' You last looked into ')); box.appendChild(el('a', { href: peek.href, text: peek.num + ': ' + peek.name })); box.appendChild(doc.createTextNode('.')); }
    }
  }

  /* ---- routes ---- */
  var tabs = $('#tabs'), panel = $('#panel'), marked = load('ddia.home.route'), shown = 0;
  SV.routes.forEach(function (r, i) {
    if (r.id === marked) shown = i;
    var b = el('button', { type: 'button', role: 'tab', id: 'tab' + i, 'aria-controls': 'panel', text: r.tab }); tabs.appendChild(b);
    b.addEventListener('click', function () { show(i); });
    b.addEventListener('keydown', function (e) { var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], k = e.key === 'Home' ? 0 : e.key === 'End' ? SV.routes.length - 1 : d ? (i + d + SV.routes.length) % SV.routes.length : -1; if (k >= 0) { e.preventDefault(); show(k); tabs.children[k].focus(); } });
  });
  if (marked && !SV.routes.some(function (r) { return r.id === marked; })) marked = null;
  function show(i) { shown = i; if (marked) { marked = SV.routes[i].id; save('ddia.home.route', marked); } routePanel(); chalk(); }
  function routePanel() {
    var r = SV.routes[shown], stops = r.stops.map(function (x) { return byN[x[0]]; }), on = marked === r.id, sum = function (k) { return stops.reduce(function (t, s) { return t + s[k]; }, 0); }, next = stops.filter(function (s) { return !finished(s); })[0];
    $$('button', tabs).forEach(function (b, i) { b.setAttribute('aria-selected', String(i === shown)); b.tabIndex = i === shown ? 0 : -1; });
    panel.hidden = false; panel.setAttribute('aria-labelledby', 'tab' + shown);
    $('#why').textContent = r.why; $('#sum').textContent = plural(stops.length, 'site') + '. About ' + hours(sum('quick')) + ' at the quick pace, or ' + hours(sum('full')) + ' in full.';
    var ol = $('#stops'); ol.textContent = '';
    r.stops.forEach(function (x) { var s = byN[x[0]], fin = finished(s); ol.appendChild(el('li', { 'class': (fin ? 'fin' : '') + (s === next ? ' nx' : '') }, [el('a', { href: s.href }, [el('b', { text: s.topic }), el('span', { text: 'Site ' + s.num + ', ' + s.name })]), el('p', { text: x[1] }), fin ? el('em', { text: 'Finished' }) : s === next && s.rec ? el('em', { text: 'Next for you' }) : null])); });
    ol.style.setProperty('--n', stops.length);
    var m = $('#mark'); m.setAttribute('aria-pressed', String(on)); m.textContent = on ? 'Rub out the chalk' : 'Chalk this route on the fence';
    SV.sites.forEach(function (s) { var k = on ? stops.indexOf(s) : -1; s.badge.hidden = s.onroute.hidden = k < 0; s.badge.textContent = k + 1; s.onroute.textContent = 'Stop ' + (k + 1) + ' of ' + stops.length + ' on your route'; s.art.classList.toggle('stop', k >= 0); });
  }
  $('#mark').addEventListener('click', function () { marked = marked === SV.routes[shown].id ? null : SV.routes[shown].id; save('ddia.home.route', marked); routePanel(); chalk(); $('#said').textContent = marked ? 'Route marked. Its stops are numbered on the fence.' : 'Route rubbed out.'; });

  /* a chalk line down the edge of the fence, with a branch that runs behind the pictures to each stop */
  function chalk() {
    var svg = $('#chalk'), wall = $('#wall'), w = wall.getBoundingClientRect(); svg.textContent = ''; if (!marked) return;
    var left = $('.hero').getBoundingClientRect().left - w.left, x = left < 32 ? left / 2 - 1 : left - 21;
    var pts = SV.routes[shown].stops.map(function (s) { var r = byN[s[0]].pic.getBoundingClientRect(); return [r.left - w.left + 8, r.top - w.top + 15]; }).sort(function (a, b) { return a[1] - b[1]; });
    svg.setAttribute('viewBox', '0 0 ' + w.width + ' ' + w.height);
    var d = 'M' + x + ' ' + pts[0][1] + 'V' + pts[pts.length - 1][1] + pts.map(function (p) { return 'M' + x + ' ' + p[1] + 'H' + p[0]; }).join('');
    ['dust', 'line'].forEach(function (c) { var p = doc.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', c); svg.appendChild(p); });
  }
  if ('ResizeObserver' in window) new ResizeObserver(chalk).observe($('#wall')); else addEventListener('resize', chalk);

  read(); chalk(); lean();
  addEventListener('pageshow', read); addEventListener('focus', read); addEventListener('storage', function (e) { if (!e.key || e.key.indexOf('ddia.') === 0) read(); });
})(window.SV);
