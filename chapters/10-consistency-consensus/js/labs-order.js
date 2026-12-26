/* Labs about order: ID mints, the loom of letters, a snapshot across two shards, the number keeper, waiting out clock error. */
(function () {
  "use strict";
  const Moot = window.Moot;
  const { h, s, btn, say, outBox, slider, pick, toggle, resized, esc } = Moot.ui;
  const M = Moot.models;
  const OWLS = Moot.art.OWLS;

  /* ---------- five mints ---------- */
  Moot.labs.mints = function (rig) {
    const o = { seed: 3, count: 12, block: 5, skew: [0, 0, 0] };
    let kind = "counter"; let fast = 0;
    const box = h("div", { class: "weave" });
    const svg = s("svg", { role: "img" });
    box.append(svg);
    const out = outBox(); const nums = h("div", { class: "nums" });
    const skew = slider({ label: "Bracken’s clock runs ahead by", min: 0, max: 200, step: 10, value: 0, show: (v) => v + " ms", onchange: (v) => { fast = v; draw(); } });
    const block = slider({ label: "Numbers per block", min: 1, max: 10, value: 5, onchange: (v) => { o.block = v; draw(); } });
    rig.append(pick({ label: "Mint", wide: true, value: kind, options: [["counter", "one counter"], ["random", "random"], ["wall", "wall clock"], ["shard", "shard-numbered"], ["block", "blocks"]], onchange: (v) => { kind = v; draw(); } }), h("div", { class: "row tools" }, skew, block, btn("New letters", () => { o.seed += 1; draw(); }, "quiet")), box, nums, out);
    let W = 0; resized(box, (w) => { W = w; draw(); });
    function draw() {
      skew.hidden = kind !== "wall"; block.hidden = kind !== "block";
      if (!W) return;
      o.skew = [fast, 0, 0];
      const r = M.mint(kind, o);
      const small = W < 560;
      const row = 30; const H = 34 + row * 12 + 6;
      const x1 = small ? 62 : 150; const x2 = W - (small ? 106 : 190);
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
      const y = (i) => 46 + i * row;
      const kids = [s("text", { x: 2, y: 18, class: "cap-t", text: small ? "Really sent" : "Order they were sent" }), s("text", { x: W - 2, y: 18, class: "cap-t", "text-anchor": "end", text: "Sorted by ID" })];
      const crossed = (a) => r.rows.some((b) => (b.k < a.k && b.rank > a.rank) || (b.k > a.k && b.rank < a.rank));
      r.rows.forEach((a) => {
        const own = OWLS[a.n]; const bad = crossed(a); const mid = (x1 + x2) / 2;
        kids.push(s("path", { class: "strand" + (bad ? " bad" : ""), stroke: own.fill, d: "M" + x1 + " " + y(a.k) + "C" + mid + " " + y(a.k) + " " + mid + " " + y(a.rank) + " " + x2 + " " + y(a.rank) }));
        kids.push(s("circle", { cx: x1 - 14, cy: y(a.k), r: 11, fill: own.fill }), s("text", { class: "mark", x: x1 - 14, y: y(a.k) + 4.5, "text-anchor": "middle", text: own.mark }), s("text", { x: x1 - 32, y: y(a.k) + 5, "text-anchor": "end", text: (small ? "" : "letter ") + (a.k + 1) }));
        kids.push(s("text", { x: x2 + 8, y: y(a.rank) + 5, class: bad ? "badt" : "", text: a.show + (bad ? "  ✕" : "") }));
      });
      svg.replaceChildren(...kids);
      const clear = r.rows.filter((a) => !crossed(a)).length;
      svg.setAttribute("aria-label", r.flips + " pairs out of order. " + clear + " of 12 letters are in their true position relative to all others.");
      nums.replaceChildren(h("p", null, h("strong", { text: String(r.flips) }), " of 66 pairs reversed"), h("p", null, h("strong", { text: String(r.trips) }), " trips to a central node"), h("p", null, h("strong", { text: kind === "random" ? "128 bits" : "64 bits or so" }), " in real use"), h("p", null, h("strong", { text: String(r.rows.length - new Set(r.rows.map((a) => a.show)).size) }), " duplicates"));
      const t = {
        counter: "Perfect order, and twelve trips to one node. If that node is down, no letters are sent.",
        shard: "Each owl numbers its own letters and never asks anyone. The busiest owl races ahead" + (r.flips ? ", so later letters from quiet owls get smaller numbers." : ". By luck, nothing crossed this time. Try new letters."),
        block: o.block === 1 ? "A block of one is just the single counter again: right order, a trip for every letter." : "Only " + r.trips + " trips. Each owl then spends its block at its own speed" + (r.flips ? ", and the order goes wrong." : ". Try new letters."),
        random: "Nobody asks anybody. The IDs are unique, and their order is noise. (Shown shortened to 32 bits.)",
        wall: r.flips ? "A fast clock files Bracken’s letters under a later time than the letters that really followed them." : fast ? "Off by " + fast + " ms and no harm yet, because the letters are further apart than that. Busy systems are not so lucky." : "With perfect clocks the order is perfect. Now give one owl a fast clock.",
      }[kind];
      say(out, t, r.flips ? "bad" : "good");
    }
  };

  /* ---------- the loom ---------- */
  Moot.labs.loom = function (rig) {
    const STEPS = 12;
    const PRE = {
      story: [[0, 1], [1, 1], [2, 3, 0], [1, 5], [0, 6, 2], [1, 8, 4]],
      drift: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [2, 9]],
    };
    let ev = []; let nid = 0; let acted = false; const snaps = []; let mode = "lamport"; let sel = []; let skew = 0; let from = null; let ghost = null;
    const won = {};
    const box = h("div", { class: "loom" });
    const svg = s("svg", { role: "group", "aria-label": "Loom. Three lines, one for each owl." });
    box.append(svg);
    const out = outBox(); const goals = h("ul", { class: "goals" });
    const skewS = slider({ label: "Sorrel’s wall clock is", min: -3, max: 6, value: 0, show: (v) => (v === 0 ? "exact" : Math.abs(v) + " ticks " + (v < 0 ? "slow" : "fast")), onchange: (v) => { skew = v; acted = true; draw(); } });
    const kb = h("details", { class: "kb" }, h("summary", { text: "Build with buttons instead" }));
    const kbFrom = pick({ label: "From", value: "0", options: [["0", "Bracken"], ["1", "Sorrel"], ["2", "Tansy"]], onchange: () => {} });
    const kbTo = pick({ label: "To", value: "1", options: [["0", "Bracken"], ["1", "Sorrel"], ["2", "Tansy"]], onchange: () => {} });
    const val = (p) => Number(p.querySelector("input:checked").value);
    kb.append(h("div", { class: "row tools" }, kbFrom, kbTo, btn("Add an event on “From”", () => { const x = free(val(kbFrom)); if (x === null) return full(); mark(); addEv(val(kbFrom), x, null); draw(); }, "quiet"), btn("Send a letter", () => {
      const a = val(kbFrom); const b = val(kbTo); if (a === b) return say(out, "Choose two different owls.", "bad");
      const x = Math.max(free(a), 0); const last = ev.filter((e) => e.lane === b).reduce((m, e) => Math.max(m, e.x), -1); const xb = Math.max(x + 1, last + 1);
      if (free(a) === null || xb >= STEPS) return full();
      mark(); const e1 = addEv(a, x, null); addEv(b, xb, e1.id); draw();
    }, "quiet")));
    const full = () => say(out, "That line is full. Undo something or clear the loom.", "bad");
    const free = (lane) => { const m = ev.reduce((q, e) => Math.max(q, e.lane === lane ? e.x : -1), -1); const top = Math.min(STEPS - 1, m + 1); return m + 1 >= STEPS ? null : top; };
    const addEv = (lane, x, src) => { const e = { id: nid++, lane, x, from: src, mine: true }; ev.push(e); return e; };
    const mark = () => { acted = true; snaps.push(ev.map((e) => Object.assign({}, e))); if (snaps.length > 80) snaps.shift(); };
    rig.append(pick({ label: "Show stamps from", value: mode, options: [["lamport", "Lamport"], ["hlc", "hybrid"], ["vector", "vector"]], onchange: (v) => { mode = v; draw(); } }), box, out,
      h("div", { class: "row" }, btn("Undo", () => { undo(); }, "quiet"), btn("Clear", () => { mark(); ev = []; sel = []; draw(); }, "quiet"), btn("Show a short story", () => { mark(); load("story"); }, "quiet"), btn("Show a silent owl", () => { mark(); load("drift"); }, "quiet")), skewS, kb, h("h4", { text: "Things to try" }), goals);
    function undo() { if (!snaps.length) return say(out, "Nothing to undo yet.", ""); ev = snaps.pop(); sel = []; draw(); }
    function load(k) { ev = []; sel = []; const base = nid; PRE[k].forEach((p) => ev.push({ id: nid++, lane: p[0], x: p[1], from: p[2] === undefined ? null : base + p[2] })); draw(); }

    let W = 0; let G = null;
    resized(box, (w) => { W = w; draw(); });
    const at = (lane, x) => (G.tall ? [G.a + lane * G.b, G.c + x * G.d] : [G.c + x * G.d, G.a + lane * G.b]);
    const cell = (px, py) => {
      const u = G.tall ? py : px; const v = G.tall ? px : py;
      const lane = Math.round((v - G.a) / G.b); const x = Math.round((u - G.c) / G.d);
      return lane < 0 || lane > 2 || x < 0 || x >= STEPS ? null : { lane, x };
    };
    const find = (c) => c && ev.find((e) => e.lane === c.lane && e.x === c.x);
    const stamp = (t, e) => (mode === "lamport" ? t.lamport + OWLS[e.lane].mark : mode === "hlc" ? t.hlc.l + "." + t.hlc.c + OWLS[e.lane].mark : "[" + t.vector.join(",") + "]");
    function draw() {
      if (!W) return;
      const tall = W < 640;
      G = tall ? { tall, a: W / 6 - 14, b: W / 3, c: 52, d: 40 } : { tall, a: 52, b: 92, c: 104, d: (W - 160) / (STEPS - 1) };
      const H = tall ? G.c + G.d * (STEPS - 1) + 34 : G.a + G.b * 2 + 56;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
      const T = M.clocks(ev, 3, [0, skew, 0]);
      const kids = [s("defs", null, s("marker", { id: "nib", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }, s("path", { d: "M0 0L10 5L0 10Z", fill: "#eef1df" })))];
      const act = document.activeElement && svg.contains(document.activeElement) ? document.activeElement.dataset.ev : null;
      [0, 1, 2].forEach((l) => {
        const p = at(l, 0); const q = at(l, STEPS - 1);
        kids.push(s("path", { class: "lane", d: "M" + p.join(" ") + "L" + q.join(" ") }));
        for (let x = 0; x < STEPS; x += 1) { const c = at(l, x); kids.push(s("circle", { class: "peg", cx: c[0], cy: c[1], r: 3 })); }
        const n = tall ? [p[0], 18] : [16, p[1]];
        kids.push(s("circle", { cx: n[0], cy: n[1], r: 14, fill: OWLS[l].fill }), s("text", { class: "mark", x: n[0], y: n[1] + 5, "text-anchor": "middle", text: OWLS[l].mark }));
        kids.push(s("text", { x: n[0] + 19, y: n[1] + 5, text: OWLS[l].name }));
      });
      const line = (p, q, cls) => { const dx = q[0] - p[0]; const dy = q[1] - p[1]; const d = Math.hypot(dx, dy) || 1; const e = 15 / d; return s("path", { class: cls, d: "M" + (p[0] + dx * e) + " " + (p[1] + dy * e) + "L" + (q[0] - dx * e) + " " + (q[1] - dy * e), "marker-end": "url(#nib)" }); };
      const path = sel.length === 2 ? route(sel[0], sel[1]) || route(sel[1], sel[0]) : null;
      if (path) for (let i = 1; i < path.length; i += 1) { const a = ev.find((e) => e.id === path[i - 1]); const b = ev.find((e) => e.id === path[i]); kids.push(s("path", { class: "walk", d: "M" + at(a.lane, a.x).join(" ") + "L" + at(b.lane, b.x).join(" ") })); }
      ev.forEach((e) => { if (e.from !== null) { const f = ev.find((q) => q.id === e.from); if (f) kids.push(line(at(f.lane, f.x), at(e.lane, e.x), "letter")); } });
      if (ghost) kids.push(s("path", { class: "letter ghosted", d: "M" + ghost.p.join(" ") + "L" + ghost.q.join(" ") }));
      ev.forEach((e) => {
        const c = at(e.lane, e.x); const t = T[e.id]; const on = sel.includes(e.id);
        const lab = tall ? { x: c[0] + 15, y: c[1] + 5 } : { x: c[0], y: c[1] + 31, "text-anchor": "middle" };
        kids.push(s("g", { class: "knot" + (on ? " sel" : ""), "data-ev": e.id, tabindex: 0, role: "button", "aria-pressed": on ? "true" : "false", "aria-label": OWLS[e.lane].name + ", step " + (e.x + 1) + ", stamp " + stamp(t, e) + (e.from !== null ? ", received a letter" : "") }, s("circle", { class: "hit", cx: c[0], cy: c[1], r: 21 }), s("path", { fill: OWLS[e.lane].fill, d: "M" + (c[0] - 11) + " " + c[1] + "L" + c[0] + " " + (c[1] - 12) + "L" + (c[0] + 12) + " " + (c[1] + 1) + "L" + (c[0] + 1) + " " + (c[1] + 11) + "Z" }), s("text", Object.assign({ class: "stamp", text: stamp(t, e) }, lab))));
      });
      svg.replaceChildren(...kids);
      if (act !== null && act !== undefined) { const g = svg.querySelector('[data-ev="' + act + '"]'); if (g) g.focus({ preventScroll: true }); }
      report(T);
    }
    function route(a, b) {
      const prev = {}; const q = [a]; const seen = new Set([a]);
      const nx = (id) => { const e = ev.find((z) => z.id === id); const same = ev.filter((z) => z.lane === e.lane && z.x > e.x).sort((p, r) => p.x - r.x)[0]; return (same ? [same.id] : []).concat(ev.filter((z) => z.from === id).map((z) => z.id)); };
      while (q.length) { const x = q.shift(); if (x === b) { const p = [b]; while (p[0] !== a) p.unshift(prev[p[0]]); return p; } nx(x).forEach((y) => { if (!seen.has(y)) { seen.add(y); prev[y] = x; q.push(y); } }); }
      return null;
    }
    const GOALS = [
      ["Find two concurrent events whose Lamport numbers differ by 3 or more", (T) => ev.some((a) => ev.some((b) => T[a.id].lamport - T[b.id].lamport >= 3 && M.cmpVector(T[a.id], T[b.id]) === "concurrent"))],
      ["Build a path that visits all three owls", () => ev.some((e) => e.mine) && ev.some((a) => { const f = ev.find((e) => e.id === a.from); if (!f) return false; return ev.some((b) => { const g = ev.find((e) => e.id === b.from); return g && b.lane !== f.lane && b.lane !== a.lane && g.lane === a.lane && g.x >= a.x; }); })],
      ["Make a hybrid clock jump past its own wall clock (give Sorrel a fast clock and let her write)", (T) => ev.some((e) => e.from !== null && e.lane !== 1 && T[e.id].hlc.l > T[e.id].wall)],
    ];
    function report(T) {
      if (acted) GOALS.forEach((g, i) => { if (g[1](T)) won[i] = true; });
      goals.replaceChildren(...GOALS.map((g, i) => h("li", { class: won[i] ? "done" : "" }, h("span", { text: g[0] }), won[i] ? h("em", { text: " done" }) : null)));
      if (sel.length === 2) {
        const [a, b] = sel; const ta = T[a]; const tb = T[b]; const ea = ev.find((e) => e.id === a); const eb = ev.find((e) => e.id === b);
        const nm = (e, t) => OWLS[e.lane].name + " " + stamp(t, e);
        const v = M.cmpVector(ta, tb);
        const truth = v === "before" ? nm(ea, ta) + " happened before " + nm(eb, tb) + ". You can walk the path." : v === "after" ? nm(eb, tb) + " happened before " + nm(ea, ta) + ". You can walk the path." : nm(ea, ta) + " and " + nm(eb, tb) + " are concurrent. No path joins them.";
        const lo = M.cmpLamport(ta, tb) < 0 ? [ea, ta] : [eb, tb];
        const ho = M.cmpHlc(ta, tb) < 0 ? [ea, ta] : [eb, tb];
        const lines = "<ul><li><strong>Lamport</strong> puts " + OWLS[lo[0].lane].name + "’s " + lo[1].lamport + OWLS[lo[0].lane].mark + " first" + (v === "concurrent" ? ", though that ranking is arbitrary." : ", which is right.") + "</li><li><strong>Hybrid</strong> puts " + OWLS[ho[0].lane].name + "’s " + ho[1].hlc.l + "." + ho[1].hlc.c + " first" + (v === "concurrent" ? ". Also a guess." : ", which is right.") + "</li><li><strong>Vector</strong> compares [" + ta.vector.join(",") + "] with [" + tb.vector.join(",") + "] and says " + (v === "concurrent" ? "<strong>concurrent</strong>." : "there is an order.") + "</li></ul>";
        say(out, "<p>" + esc(truth) + "</p>" + lines, v === "concurrent" ? "bad" : "good");
      } else if (sel.length === 1) say(out, "Now tap a second event to compare.", "");
      else if (!ev.length) say(out, "The loom is empty. Tap a peg to add an event, or drag from one line to another.", "");
      else say(out, { lamport: "Each stamp is a counter and the owl’s letter, which breaks ties.", hlc: "Each stamp is a wall clock tick, a dot, and a small counter used when the tick cannot rise by itself.", vector: "Each stamp lists how many events of Bracken, Sorrel and Tansy it knows about." }[mode], "");
    }
    const pt = (e) => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    svg.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      const p = pt(e); const c = cell(p[0], p[1]); if (!c) return;
      from = { c, p, moved: false }; svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => {
      if (!from) return;
      const p = pt(e);
      if (Math.hypot(p[0] - from.p[0], p[1] - from.p[1]) > 14) from.moved = true;
      if (from.moved) { ghost = { p: at(from.c.lane, from.c.x), q: p }; draw(); }
    });
    const end = (e) => {
      if (!from) return;
      const f = from; from = null; ghost = null;
      if (e.type !== "pointerup") { draw(); return; }
      const p = pt(e); const c = cell(p[0], p[1]);
      if (!f.moved || (c && c.lane === f.c.lane && c.x === f.c.x)) {
        const hit = find(f.c);
        if (hit) toggleSel(hit.id); else { mark(); addEv(f.c.lane, f.c.x, null); sel = []; }
        draw(); return;
      }
      draw();
      if (!c || c.lane === f.c.lane) { say(out, "End the letter on another owl’s line.", "bad"); return; }
      if (c.x <= f.c.x) { say(out, "A letter cannot arrive before it is sent. Finish further along the line.", "bad"); return; }
      const dst = find(c);
      if (dst && dst.from !== null) { say(out, "That event already received a letter. Pick another peg.", "bad"); return; }
      mark(); const src = find(f.c) || addEv(f.c.lane, f.c.x, null);
      if (dst) { dst.from = src.id; dst.mine = true; } else addEv(c.lane, c.x, src.id);
      sel = []; draw();
    };
    svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
    const toggleSel = (id) => { if (sel.includes(id)) sel = sel.filter((x) => x !== id); else sel = sel.concat(id).slice(-2); };
    svg.addEventListener("keydown", (e) => { const g = e.target.closest(".knot"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleSel(Number(g.dataset.ev)); draw(); } });
    load("story");
  };

  /* ---------- the audit ---------- */
  Moot.labs.audit = function (rig) {
    const o = { savings: 40, loans: 22, read: 20, kind: "lamport" };
    const box = h("div", { class: "ruler" });
    const svg = s("svg", { role: "img" }); box.append(svg);
    const view = h("div", { class: "peek" });
    const out = outBox();
    rig.append(pick({ label: "How the desks stamp", wide: true, value: o.kind, options: [["lamport", "a Lamport clock at each desk"], ["receipt", "the same, with the stamp printed on the receipt"], ["real", "one linearizable source"]], onchange: (v) => { o.kind = v; draw(); } }), box,
      h("div", { class: "row tools" }, slider({ label: "Tansy’s snapshot is cut at", min: 0, max: 60, value: o.read, onchange: (v) => { o.read = v; draw(); } }), slider({ label: "Loan desk’s counter so far", min: 5, max: 50, value: o.loans, onchange: (v) => { o.loans = v; draw(); } })), view, out);
    let W = 0; resized(box, (w) => { W = w; draw(); });
    function draw() {
      if (!W) return;
      const r = M.snapshot(o); const X = (t) => 16 + (t * (W - 32)) / 62; const H = 132;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
      const kids = [s("path", { class: "lane", d: "M10 74H" + (W - 10) }), s("rect", { class: "seen", x: 10, y: 60, width: Math.max(0, X(o.read) - 10), height: 28 })];
      const tag = (t, label, y, cls) => { const x = X(t); const anchor = x < 110 ? "start" : x > W - 110 ? "end" : "middle"; kids.push(s("path", { class: "stem " + cls, d: "M" + x + " 74V" + (y < 74 ? y + 6 : y - 16) }), s("circle", { class: "head " + cls, cx: x, cy: 74, r: 8 }), s("text", { x: anchor === "start" ? Math.max(8, x - 8) : anchor === "end" ? Math.min(W - 6, x + 8) : x, y, "text-anchor": anchor, text: label })); };
      tag(r.deposit, "1st: deposit, stamp " + r.deposit, 22, "one");
      tag(r.loan, "2nd: loan, stamp " + r.loan, 126, "two");
      kids.push(s("path", { class: "cutline", d: "M" + X(o.read) + " 34V112" }));
      svg.replaceChildren(...kids);
      svg.setAttribute("aria-label", "Snapshot cut at " + o.read + ". The deposit has stamp " + r.deposit + ", the loan has stamp " + r.loan + ".");
      view.replaceChildren(h("p", null, "Tansy’s snapshot holds ", h("strong", { text: r.seesDeposit ? "the deposit" : "no deposit" }), " and ", h("strong", { text: r.seesLoan ? "the loan" : "no loan" }), "."));
      if (r.alarm) say(out, "<strong>False alarm.</strong> The books show a loan to someone who never paid a deposit. That was never true for a single moment, yet the stamps say it was.", "bad");
      else if (o.kind === "real") say(out, "The loan always has the larger stamp now. Try every position: no snapshot can hold the second act without the first.", "good");
      else if (o.kind === "receipt") say(out, "The loan desk read the stamp on the receipt and caught up before it stamped. The link is visible now, so the order is right. It relies on every desk reading every receipt.", "good");
      else if (r.loan > r.deposit) say(out, "Here the loan desk happened to be ahead, so the order came out right by luck. Lower its counter.", "good");
      else say(out, "The books look right at this point. Keep sliding, and stop somewhere between the two stamps.", "");
    }
  };

  /* ---------- the number keeper ---------- */
  Moot.labs.oracle = function (rig) {
    let batch = 10; let o = M.oracle(batch);
    const tape = h("div", { class: "tape", role: "img" });
    const nums = h("div", { class: "nums" }); const out = outBox();
    const take = btn("Take a number", () => { const id = M.oracleTake(o); say(out, "You got <strong>" + id + "</strong>." + (id % 1 === 0 && o.next - 1 === o.saved - o.batch + 1 ? " A new batch was saved first." : " It came straight from memory."), "good"); draw(); });
    const five = btn("Take five", () => { const a = []; for (let i = 0; i < 5; i += 1) a.push(M.oracleTake(o)); say(out, "You got " + a.join(", ") + ".", "good"); draw(); }, "quiet");
    const crash = btn("Crash the keeper", () => { if (o.up) { M.oracleCrash(o); say(out, "The keeper is down. No numbers for anyone, until it wakes or a follower takes over.", "bad"); } else { const lost = M.oracleWake(o); say(out, "Awake. It only knows that " + o.saved + " was the last number reserved, so it goes on from " + o.next + ". " + (lost ? lost + " numbers are skipped for good." : "Nothing was skipped."), "good"); } draw(); }, "berry");
    rig.append(h("div", { class: "row tools" }, slider({ label: "Batch size", min: 1, max: 50, value: batch, onchange: (v) => { batch = v; o = M.oracle(batch); say(out, "A new keeper, reserving " + v + (v === 1 ? " number" : " numbers") + " at a time.", ""); draw(); } })), h("div", { class: "row" }, take, five, crash), tape, nums, out);
    function draw() {
      take.disabled = five.disabled = !o.up; crash.textContent = o.up ? "Crash the keeper" : "Wake the keeper";
      const given = new Set(o.given); const cells = []; const lo = Math.max(1, Math.max(o.saved, o.next) - 39); const hi = Math.max(lo + 39, o.saved);
      for (let i = lo; i <= Math.min(hi, lo + 39); i += 1) cells.push(h("span", { class: given.has(i) ? "given" : i < o.next ? "lost" : i <= o.saved ? "kept" : "", text: String(i) }));
      tape.replaceChildren(...cells); tape.setAttribute("aria-label", o.given.length + " numbers given, " + o.skipped + " skipped, " + Math.max(0, o.saved - o.next + 1) + " reserved");
      nums.replaceChildren(h("p", null, h("strong", { text: String(o.given.length) }), " given out"), h("p", null, h("strong", { text: String(o.disk) }), " saves to disk and follower"), h("p", null, h("strong", { text: String(o.skipped) }), " skipped"), h("p", null, h("strong", { text: String(o.given.length - given.size) }), " repeated"));
    }
    draw(); say(out, "Each solid number has been given out. Outlined ones are reserved.", "");
  };

  /* ---------- wait out the uncertainty ---------- */
  Moot.labs.wait = function (rig) {
    const o = { width: 8, wait: false, lie: false, seed: 5 };
    const box = h("div", { class: "ruler" }); const svg = s("svg", { role: "img" }); box.append(svg);
    const nums = h("div", { class: "nums" }); const out = outBox();
    rig.append(h("div", { class: "row tools" }, slider({ label: "Clock range is this wide", min: 1, max: 20, value: 8, show: (v) => v + " ms", onchange: (v) => { o.width = v; draw(); } }), toggle({ label: "Wait before saying “done”", value: false, onchange: (v) => { o.wait = v; draw(); } }), toggle({ label: "Clocks are worse than they claim", value: false, onchange: (v) => { o.lie = v; draw(); } })), box, nums, out);
    let W = 0; resized(box, (w) => { W = w; draw(); });
    function draw() {
      if (!W) return;
      const r = M.commitWait(o); const p = r.sample; const H = 150;
      const lo = Math.min(-o.width, p.offA - o.width / 2, p.offB + p.startB - o.width / 2) - 1; const hi = Math.max(p.done, p.startB + p.offB + o.width / 2, p.ta) + 2;
      const X = (t) => 12 + ((t - lo) * (W - 24)) / (hi - lo);
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
      const row = (y, start, end, a, b, ts, cls, name) => [s("text", { x: 4, y: y - 20, text: name }), s("path", { class: "lane", d: "M8 " + y + "H" + (W - 8) }), s("rect", { class: "req " + cls, x: X(start), y: y - 11, width: Math.max(5, X(end) - X(start)), height: 22 }), s("path", { class: "range", d: "M" + X(a) + " " + (y + 17) + "V" + (y + 23) + "H" + X(b) + "V" + (y + 17) }), s("path", { class: "stampmark", d: "M" + (X(ts) - 7) + " " + (y - 8) + "l7 8 7-8Z" })];
      svg.replaceChildren(...row(38, 0, p.done, p.offA - o.width / 2, p.offA + o.width / 2, p.ta, "one", "First request, stamp " + p.ta.toFixed(1)), ...row(112, p.startB, p.startB + 0.5, p.startB + p.offB - o.width / 2, p.startB + p.offB + o.width / 2, p.tb, "two", "Later request, stamp " + p.tb.toFixed(1)));
      svg.setAttribute("aria-label", "Example pair: first stamp " + p.ta.toFixed(1) + ", later stamp " + p.tb.toFixed(1));
      nums.replaceChildren(h("p", null, h("strong", { text: String(r.wrong) }), " of 600 pairs stamped in the wrong order"), h("p", null, h("strong", { text: r.delay.toFixed(1) + " ms" }), " until “done”, on average"));
      const t = o.lie ? (o.wait ? (r.wrong ? "The wait is too short, because the clocks are further out than they admitted." : "No mistakes in this run, though the claim is false.") : "No wait, and dishonest clocks. The worst of both.") : o.wait ? "Every later request got a larger stamp, with no messages between the two. You paid with the wait, which is as long as the range is wide." : "The first request was finished, but its stamp was still in the future for other clocks. A later request could get a smaller one.";
      say(out, t, r.wrong ? "bad" : "good");
    }
  };
})();
