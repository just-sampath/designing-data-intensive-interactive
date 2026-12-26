/* Small shared helpers: escaping, tables, JSON, segmented controls, the frame around every working inset. */
(function () {
  'use strict';
  var CR = window.CR, uid = 0;
  var ui = CR.ui = {};
  CR.rigs = {};
  ui.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  ui.id = function () { return 'u' + (++uid); };
  ui.$ = function (r, s) { return r.querySelector(s); };
  ui.$$ = function (r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); };
  ui.num = function (n) { return Math.round(n).toLocaleString('en-GB'); };
  ui.plural = function (n, w, p) { return ui.num(n) + ' ' + (n === 1 ? w : p || w + 's'); };
  ui.reduced = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  ui.on = function (root, type, sel, fn) { root.addEventListener(type, function (e) { var t = e.target.closest ? e.target.closest(sel) : null; if (t && root.contains(t)) fn(t, e); }); };

  /* an answer that turns out wrong is switched off, so hand the keyboard on to the next one still open */
  ui.strike = function (x) { var had = document.activeElement === x, l = ui.$$(x.parentNode, '.opt'), i = l.indexOf(x), n = l.slice(i + 1).concat(l.slice(0, i)).filter(function (y) { return !y.disabled; })[0]; x.classList.add('wrong'); x.disabled = true; if (had && n) n.focus({ preventScroll: true }); };

  /* after a Next button has replaced its own panel: keep the reader and the keyboard at the new question */
  ui.onward = function (b) { var h = ui.$(b, '.now, h4, .shape-q, .end, .verdict') || b, f = ui.$(b, '.opt') || h; if (f === h) h.tabIndex = -1; f.focus({ preventScroll: true }); h.scrollIntoView({ block: 'nearest', behavior: ui.reduced() ? 'auto' : 'smooth' }); };

  /* table(rows, cols, {caption, mark(row,i) -> class, max}) */
  ui.table = function (rows, cols, o) {
    o = o || {}; cols = cols || Object.keys(rows[0] || {}); var max = o.max || 60, num = {};
    cols.forEach(function (c) { num[c] = rows.length > 0 && rows.every(function (r) { return typeof r[c] === 'number' || r[c] === null || r[c] === undefined; }) && rows.some(function (r) { return typeof r[c] === 'number'; }); });
    var h = '<div class="tbl" tabindex="0" role="region" aria-label="' + ui.esc(o.caption || 'Result') + '"><table>' + (o.caption ? '<caption>' + ui.esc(o.caption) + '</caption>' : '') + '<thead><tr>' + cols.map(function (c) { return '<th scope="col"' + (num[c] ? ' class="n"' : '') + '>' + ui.esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.slice(0, max).forEach(function (r, i) {
      var k = o.mark ? o.mark(r, i) : '';
      h += '<tr' + (k ? ' class="' + k + '"' : '') + '>' + cols.map(function (c) { var v = r[c]; return '<td' + (num[c] ? ' class="n"' : '') + '>' + (v === null || v === undefined ? '<i class="nil">null</i>' : typeof v === 'object' ? ui.esc(JSON.stringify(v)) : ui.esc(v)) + '</td>'; }).join('') + '</tr>';
    });
    if (!rows.length) h += '<tr><td colspan="' + Math.max(1, cols.length) + '" class="none">No rows match.</td></tr>';
    h += '</tbody></table></div>';
    if (rows.length > max) h += '<p class="small">Showing ' + max + ' of ' + rows.length + '.</p>';
    return h;
  };
  /* JSON that keeps short things on one line */
  ui.json = function (v, width) {
    width = width || 52;
    function f(x, ind) {
      if (x === null || typeof x !== 'object') return JSON.stringify(x);
      var one = Array.isArray(x) ? '[' + x.map(function (y) { return f(y, ''); }).join(', ') + ']' : '{ ' + Object.keys(x).map(function (k) { return k + ': ' + f(x[k], ''); }).join(', ') + ' }';
      if (one.length + ind.length <= width && one.indexOf('\n') < 0) return one;
      var n = ind + '  ';
      return Array.isArray(x) ? '[\n' + x.map(function (y) { return n + f(y, n); }).join(',\n') + '\n' + ind + ']' : '{\n' + Object.keys(x).map(function (k) { return n + k + ': ' + f(x[k], n); }).join(',\n') + '\n' + ind + '}';
    }
    return f(v, '');
  };
  /* light syntax colouring for static code */
  var KW = /\b(SELECT|DISTINCT|FROM|JOIN|LEFT|ON|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|UNION ALL|UNION|WITH RECURSIVE|WITH|AS|AND|OR|NOT|IN|IS NULL|NULL|DESC|INSERT INTO|VALUES|UPDATE|SET|ALTER TABLE|ADD COLUMN|CREATE TABLE|CREATE INDEX|PRIMARY KEY|REFERENCES|MATCH|RETURN|PREFIX|for|if|return|const|let|of|function|query)\b/g;
  ui.code = function (s, cls) {
    var out = '', re = /(--[^\n]*|\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|('[^'\n]*'|"[^"\n]*")/g, last = 0, m;
    function plain(t) { return ui.esc(t).replace(KW, '<b>$1</b>'); }
    while ((m = re.exec(s))) { out += plain(s.slice(last, m.index)) + (m[1] ? '<i>' + ui.esc(m[1]) + '</i>' : '<s>' + ui.esc(m[2]) + '</s>'); last = m.index + m[0].length; }
    return '<pre class="code ' + (cls || '') + '" tabindex="0"><code>' + out + plain(s.slice(last)) + '</code></pre>';
  };
  /* segmented choice: real radio inputs */
  ui.seg = function (label, name, opts, val) {
    var n = name + ui.id();
    return '<fieldset class="seg" data-name="' + name + '"><legend>' + label + '</legend><div>' + opts.map(function (o) {
      return '<label><input type="radio" name="' + n + '" value="' + ui.esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
    }).join('') + '</div></fieldset>';
  };
  ui.check = function (name, label, on) { return '<label class="tick"><input type="checkbox" data-name="' + name + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>'; };
  ui.range = function (name, label, min, max, val, step) { var i = ui.id(); return '<div class="range"><label for="' + i + '">' + label + '</label><output for="' + i + '" data-out="' + name + '"></output><input id="' + i + '" type="range" data-name="' + name + '" min="' + min + '" max="' + max + '" step="' + (step || 1) + '" value="' + val + '"></div>'; };
  ui.out = function (root, name, text) { var o = root.querySelector('[data-out="' + name + '"]'); if (o) { o.textContent = text; var r = root.querySelector('input[data-name="' + name + '"]'); if (r) r.setAttribute('aria-valuetext', text); } };
  /* bind(root, state, render): every control with data-name writes into state */
  ui.bind = function (root, state, render) {
    function h(e) {
      var t = e.target, f = t.closest && t.closest('fieldset.seg');
      var k = t.getAttribute('data-name') || (f && f.getAttribute('data-name')); if (!k || !(k in state)) return;
      var v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
      if (typeof state[k] === 'number') v = +v; if (state[k] === v) return; state[k] = v; render(k);
    }
    root.addEventListener('input', h); root.addEventListener('change', h);
  };
  /* bars([{label, value, text, cls}]) scaled together */
  ui.bars = function (list, max) {
    max = max || Math.max.apply(null, list.map(function (b) { return b.value; })) || 1;
    return '<dl class="bars">' + list.map(function (b) { return '<div class="' + (b.cls || '') + '"><dt>' + b.label + '</dt><dd><span class="bar" style="transform:scaleX(' + Math.max(0.004, Math.min(1, b.value / max)).toFixed(4) + ')"></span><b>' + b.text + '</b></dd></div>'; }).join('') + '</dl>';
  };
  ui.icon = {
    ok: '<svg class="ic ok" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2L17 17H3Z"/></svg>',
    no: '<svg class="ic no" viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="3" width="12" height="14" rx="1.5"/></svg>'
  };
  ui.verdict = function (ok, html) { return '<div class="verdict ' + (ok ? 'ok' : 'no') + '">' + (ok ? ui.icon.ok : ui.icon.no) + '<div>' + CR.copy.smart(html) + '</div></div>'; };

  /* Every interactive lives in the same frame: name, what to try, what to notice, start again. */
  ui.rig = function (host, o, build) {
    var h = ui.id(), sm = CR.copy.smart; ['title', 'todo', 'notice'].forEach(function (k) { if (o[k]) o[k] = sm(o[k]); });
    host.className = 'rig ' + (o.cls || '');
    function mount() {
      host.innerHTML = '<div class="neat"><div class="rig-in"><header class="rig-h"><h3 id="' + h + '">' + o.title + '</h3><button type="button" class="btn quiet rig-reset">Start again</button></header>' +
        '<p class="rig-try"><b>Try</b> ' + o.todo + '</p><div class="rig-b"></div>' + (o.notice ? '<p class="rig-see"><b>Notice</b> ' + o.notice + '</p>' : '') + '</div></div>';
      host.setAttribute('role', 'group'); host.setAttribute('aria-labelledby', h);
      build(ui.$(host, '.rig-b'), host);
      ui.$(host, '.rig-reset').addEventListener('click', function () { if (host._off) host._off(); mount(); var b = ui.$(host, '.rig-reset'); b.focus({ preventScroll: true }); });
    }
    mount();
  };
  /* redraw on size change; stops itself when the element leaves the page */
  ui.sized = function (el, fn) {
    var w = 0;
    if (!window.ResizeObserver) { fn(); return; }
    var ro = new ResizeObserver(function () { requestAnimationFrame(check); });
    function check() { if (!el.isConnected) { ro.disconnect(); return; } if (Math.abs(el.clientWidth - w) < 1) return; w = el.clientWidth; if (w > 20) fn(); }
    ro.observe(el);
  };
})();
