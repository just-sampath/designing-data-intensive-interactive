/* Shared helpers: storage, DOM building, controls, drawing at true pixel size, loops. */
(function () {
  'use strict';
  const PRE = 'ddia.09.';
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem(PRE + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch (e) { /* private mode: memory only */ } },
    shared(v) { try { localStorage.setItem('ddia.progress.09', JSON.stringify(v)); } catch (e) { /* nothing to do */ } },
    clear() { Object.keys(mem).forEach((k) => delete mem[k]); try { Object.keys(localStorage).filter((k) => k.startsWith(PRE)).forEach((k) => localStorage.removeItem(k)); localStorage.removeItem('ddia.progress.09'); } catch (e) { /* nothing to do */ } }
  };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';

  function fill(el, attrs, kids) {
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'cls') el.setAttribute('class', v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(3).forEach((c) => { if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : document.createTextNode(c)); });
    return el;
  }
  const h = (tag, attrs, ...kids) => fill(document.createElement(tag), attrs, kids);
  const s = (tag, attrs, ...kids) => fill(document.createElementNS(NS, tag), attrs, kids);
  let uid = 0;
  const id = (p) => p + '-' + (++uid);

  const UI = {
    btn(label, on, kind) { return h('button', { type: 'button', cls: 'btn ' + (kind || ''), onclick: on }, h('span', {}, label)); },
    slider(o) {
      const key = id('sl');
      const show = h('output', { for: key, cls: 'val' });
      const input = h('input', { type: 'range', id: key, min: o.min, max: o.max, step: o.step || 1, value: o.value });
      const fmt = o.fmt || String;
      const paint = () => { const v = Number(input.value); show.textContent = fmt(v); input.setAttribute('aria-valuetext', fmt(v)); input.style.setProperty('--at', ((v - o.min) / (o.max - o.min)) * 100 + '%'); };
      input.addEventListener('input', () => { paint(); o.on && o.on(Number(input.value)); });
      paint();
      const el = h('div', { cls: 'ctl slider' }, h('label', { for: key }, o.label), show, input);
      el.set = (v) => { input.value = v; paint(); };
      Object.defineProperty(el, 'value', { get: () => Number(input.value) });
      return el;
    },
    choice(o) {
      const name = id('ch');
      const el = h('fieldset', { cls: 'ctl choice' + (o.cls ? ' ' + o.cls : '') }, h('legend', {}, o.label),
        h('div', { cls: 'opts' }, o.options.map((x) => {
          const k = id('r');
          return h('div', { cls: 'opt' }, h('input', { type: 'radio', name, id: k, value: x.v, checked: x.v === o.value, onchange: () => o.on && o.on(x.v) }), h('label', { for: k }, x.t));
        })));
      el.set = (v) => { const f = [...el.querySelectorAll('input')].find((i) => i.value === String(v)); if (f) f.checked = true; };
      Object.defineProperty(el, 'value', { get: () => { const f = el.querySelector('input:checked'); return f ? f.value : null; } });
      return el;
    },
    check(label, val, on) {
      const k = id('ck');
      const input = h('input', { type: 'checkbox', id: k, checked: val, role: 'switch', onchange: () => on(input.checked) });
      const el = h('div', { cls: 'ctl check' }, input, h('label', { for: k }, label));
      el.set = (v) => { input.checked = v; };
      Object.defineProperty(el, 'value', { get: () => input.checked });
      return el;
    },
    /** Standard frame around every interactive: name, what to try, body, live result, what to notice, reset. */
    frame(stage, o) {
      const body = h('div', { cls: 'st-body' });
      const say = h('div', { cls: 'st-say', 'aria-live': 'polite' });
      const head = h('div', { cls: 'st-head' }, h('h4', {}, o.title), o.reset ? UI.btn('Reset', o.reset, 'quiet') : null);
      stage.replaceChildren(head, h('p', { cls: 'st-try' }, o.task), body, say, o.notice ? h('p', { cls: 'st-notice' }, h('b', {}, 'What to notice. '), o.notice) : '');
      return { body, say: (html, mood) => { say.className = 'st-say ' + (mood || ''); say.innerHTML = html; }, stage };
    },
    figures(list) { return h('dl', { cls: 'figs' }, list.map(([k, v, c]) => h('div', { cls: c || '' }, h('dt', {}, k), h('dd', {}, v)))); }
  };

  /** Redraws whenever the box changes width, so SVG text is always real pixels. */
  function fit(box, draw) {
    let w = 0;
    const run = () => { const n = Math.floor(box.clientWidth); if (n > 40) { w = n; draw(n); } };
    const ro = new ResizeObserver(() => { const n = Math.floor(box.clientWidth); if (n > 40 && n !== w) run(); });
    ro.observe(box);
    run();
    return run;
  }
  /** A loop that rests when it is off screen, in a hidden tab, or in a closed room. */
  function loop(el, tick, every) {
    let on = false;
    let seen = false;
    let timer = 0;
    const go = () => {
      clearTimeout(timer);
      if (!on || !seen || document.hidden) return;
      timer = setTimeout(() => { tick(); go(); }, every());
    };
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; go(); }, { rootMargin: '40px' }).observe(el);
    document.addEventListener('visibilitychange', go);
    return { start() { on = true; go(); }, stop() { on = false; clearTimeout(timer); }, get on() { return on; } };
  }
  const n1 = (v) => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-GB') : (Math.round(v * 10) / 10).toString());

  window.Core = { store, h, s, UI, fit, loop, calm, id, n1, sims: {} };
})();
