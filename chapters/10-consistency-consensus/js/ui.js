/* Small helpers shared by the labs on this page: DOM, storage, loops, the timeline drawer. */
(function () {
  "use strict";
  const Moot = window.Moot;
  const NS = "http://www.w3.org/2000/svg";

  function set(node, attrs) {
    Object.keys(attrs || {}).forEach((k) => {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === "text") node.textContent = v;
      else if (k === "html") node.innerHTML = v;
      else if (k.slice(0, 2) === "on") node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    });
    return node;
  }
  function add(node, kids) {
    kids.forEach((c) => { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) add(node, c); else node.append(c); });
    return node;
  }
  const h = (tag, attrs, ...kids) => add(set(document.createElement(tag), attrs), kids);
  const s = (tag, attrs, ...kids) => add(set(document.createElementNS(NS, tag), attrs), kids);

  const store = {
    get(key, dflt) { try { const v = localStorage.getItem("ddia.10." + key); return v === null ? dflt : JSON.parse(v); } catch (e) { return dflt; } },
    set(key, v) { try { localStorage.setItem("ddia.10." + key, JSON.stringify(v)); } catch (e) { /* storage is optional */ } },
    clear() { try { Object.keys(localStorage).filter((k) => k.indexOf("ddia.10.") === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* storage is optional */ } },
  };

  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* run fn(ms) every frame, but only while the element is on screen and the tab is visible */
  function loop(node, fn) {
    let seen = false; let raf = 0; let last = 0; let on = false;
    const tick = (t) => {
      raf = 0;
      if (!on || !seen || document.hidden) return;
      const dt = last ? Math.min(60, t - last) : 16;
      last = t;
      fn(dt);
      raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (on && seen && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; kick(); }).observe(node);
    document.addEventListener("visibilitychange", kick);
    return { start() { on = true; kick(); }, stop() { on = false; }, get on() { return on; } };
  }

  /* labelled slider with a live value */
  function slider(o) {
    const out = h("output", { text: o.show ? o.show(o.value) : o.value });
    const input = h("input", { type: "range", min: o.min, max: o.max, step: o.step || 1, value: o.value, "aria-label": o.label });
    input.setAttribute("aria-valuetext", out.textContent);
    input.addEventListener("input", () => {
      const v = Number(input.value);
      out.textContent = o.show ? o.show(v) : v;
      input.setAttribute("aria-valuetext", out.textContent);
      o.onchange(v);
    });
    const node = h("label", { class: "slide" }, h("span", { class: "slide-top" }, h("span", { text: o.label }), out), input);
    node.set = (v) => { input.value = v; out.textContent = o.show ? o.show(v) : v; input.setAttribute("aria-valuetext", out.textContent); };
    return node;
  }

  /* one choice out of several */
  let groups = 0;
  function pick(o) {
    const name = "g" + ++groups;
    const box = h("fieldset", { class: "pick" + (o.wide ? " wide" : "") }, h("legend", { text: o.label }));
    o.options.forEach((opt) => {
      const input = h("input", { type: "radio", name, value: opt[0], checked: opt[0] === o.value });
      input.addEventListener("change", () => o.onchange(opt[0]));
      box.append(h("label", null, input, h("span", { text: opt[1] })));
    });
    box.set = (v) => { box.querySelectorAll("input").forEach((i) => { i.checked = i.value === String(v); }); };
    return box;
  }
  function toggle(o) {
    const input = h("input", { type: "checkbox", role: "switch", checked: o.value });
    input.addEventListener("change", () => o.onchange(input.checked));
    const node = h("label", { class: "switch" }, input, h("span", { class: "track", "aria-hidden": "true" }), h("span", { text: o.label }));
    node.set = (v) => { input.checked = v; };
    return node;
  }
  const btn = (text, onclick, cls, extra) => h("button", Object.assign({ type: "button", class: "btn " + (cls || ""), text, onclick }, extra));

  function say(node, html, tone) {
    node.className = "say-out " + (tone || "");
    node.innerHTML = html;
  }
  const outBox = () => h("div", { class: "say-out", "aria-live": "polite" });
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function resized(node, fn) {
    let w = 0;
    new ResizeObserver((es) => { const n = Math.round(es[0].contentRect.width); if (n && n !== w) { w = n; requestAnimationFrame(() => fn(n)); } }).observe(node);
  }

  /* ---------- timeline drawer ----------
     lanes: [{name, fill}], bars: [{id, lane, s, e, label, tone, open}], span: ticks */
  function timeline(o) {
    const wrap = h("div", { class: "timeline" });
    const svg = s("svg", { role: o.role || "group", "aria-label": o.label || "Timeline" });
    wrap.append(svg);
    const T = { wrap, svg, width: 0, data: null };
    T.x = (t) => T.left + (t * (T.width - T.left - 10)) / T.data.span;
    T.t = (x) => ((x - T.left) * T.data.span) / (T.width - T.left - 10);
    T.laneY = (i) => 14 + i * T.gap;
    T.draw = (data) => {
      if (data) T.data = data;
      if (!T.data || !T.width) return;
      const d = T.data;
      const small = T.width < 560;
      T.left = small ? 34 : 92;
      T.gap = d.gap || (small ? 62 : 66);
      T.barH = 38;
      const H = T.laneY(d.lanes.length) + (d.foot === undefined ? 22 : d.foot);
      svg.setAttribute("viewBox", "0 0 " + T.width + " " + H);
      svg.setAttribute("height", H);
      svg.replaceChildren();
      const defs = s("defs", null, s("marker", { id: "tip" + T.uid, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" }, s("path", { d: "M0 0L10 5L0 10Z", fill: "#eef1df" })));
      svg.append(defs);
      d.lanes.forEach((l, i) => {
        const y = T.laneY(i) + T.barH / 2;
        svg.append(s("path", { class: "lane", d: "M" + T.left + " " + y + "Q" + (T.left + (T.width - T.left) / 2) + " " + (y + 3) + " " + (T.width - 6) + " " + y }));
        const g = s("g", { class: "lane-name" }, s("title", { text: l.name }), s("circle", { cx: 16, cy: y, r: 13, fill: l.fill }), s("text", { x: 16, y: y + 5, "text-anchor": "middle", class: "mark", text: l.mark || l.name[0] }));
        if (!small) g.append(s("text", { x: 36, y: y + 5, class: "nm", text: l.name }));
        svg.append(g);
      });
      if (!d.noAxis) svg.append(s("text", { x: T.width - 8, y: H - 4, "text-anchor": "end", class: "axis", text: "time runs this way" }), s("path", { d: "M" + T.left + " " + (H - 9) + "H" + (T.width - 128), class: "axis-line", "marker-end": "url(#tip" + T.uid + ")" }));
      d.bars.forEach((b) => {
        const x = T.x(b.s);
        const x2 = b.open ? T.width - 4 : T.x(b.e);
        const y = T.laneY(b.lane);
        const w = Math.max(10, x2 - x);
        const g = s("g", { class: "bar-op " + (b.tone || "") + (b.sel ? " sel" : "") + (b.hot ? " hot" : ""), "data-id": b.id });
        if (o.focus) set(g, { tabindex: 0, role: "button", "aria-label": b.aria || b.label });
        const j = 2.2;
        const right = b.open ? "L" + (x + w) + " " + y + "l-5 7 5 8-5 8 5 8-3 7" : "L" + (x + w - j) + " " + (y + 1) + "L" + (x + w) + " " + (y + T.barH - j);
        g.append(s("path", { class: "slab", d: "M" + (x + j) + " " + (y + j) + right + "L" + (x + 1) + " " + (y + T.barH) + "Z" }));
        const long = b.long && w > b.long.length * 7.6 + 12;
        /* with a thread on show, the label sits low so the thread passes above it */
        g.append(s("text", { x: x + w / 2, y: d.points && d.points.length ? y + T.barH - 7 : y + T.barH / 2 + 5, "text-anchor": "middle", text: long ? b.long : b.label }));
        svg.append(g);
      });
      if (d.points && d.points.length) {
        const pts = d.points.map((p) => { const b = d.bars.find((q) => q.id === p.id); return [T.x(p.at), T.laneY(b.lane) + 14]; });
        svg.append(s("path", { class: "thread", d: "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") }));
        pts.forEach((p, i) => svg.append(s("g", { class: "pin" }, s("path", { d: "M" + p[0] + " " + (p[1] - 19) + "V" + (p[1] + 6) }), s("circle", { cx: p[0], cy: p[1] - 19, r: 9 }), s("text", { x: p[0], y: p[1] - 14.5, "text-anchor": "middle", text: i + 1 }))));
      }
      if (o.after) o.after(T);
    };
    T.uid = ++groups;
    resized(wrap, (w) => { T.width = w; T.draw(); });
    return T;
  }

  Moot.labs = {};
  Moot.ui = { h, s, set, store, still, loop, slider, pick, toggle, btn, say, outBox, esc, resized, timeline };
  Moot.owlName = (i) => Moot.art.OWLS[i].name;
})();
