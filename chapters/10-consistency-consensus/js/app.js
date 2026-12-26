/* Navigation, progress, pace, questions and the return of missed ideas. */
(function () {
  "use strict";
  const Moot = window.Moot;
  const { h, store, btn, say, outBox, esc } = Moot.ui;
  const $ = (q, root) => (root || document).querySelector(q);
  const $$ = (q, root) => Array.from((root || document).querySelectorAll(q));

  const sittings = $$(".sitting").map((el, i) => ({ el, i, id: el.id, name: el.dataset.name, q: $("h2", el).textContent, full: +el.dataset.fullMin, quick: +el.dataset.quickMin, part: +el.dataset.part }));
  const byId = (id) => sittings.find((s) => s.id === id);
  const state = {
    pace: store.get("pace", null), done: store.get("done", {}), last: store.get("last", null), beat: store.get("beat", null),
    due: store.get("due", []), /* [{id, from}] ideas that were missed and should return */
    showAll: {},
  };
  const save = () => { ["pace", "done", "last", "beat", "due"].forEach((k) => store.set(k, state[k])); shared(); };
  function shared() {
    const now = byId(state.last) || sittings[0];
    try { localStorage.setItem("ddia.progress.10", JSON.stringify({ done: sittings.filter((x) => state.done[x.id]).length, total: sittings.length, last: now.name, updated: Date.now() })); } catch (e) { /* storage is optional */ }
  }
  const quick = () => state.pace === "quick";
  const inPace = (x) => !quick() || x.quick > 0;
  const mins = (x) => (quick() && x.quick ? x.quick : x.full);
  const left = () => sittings.filter((x) => inPace(x) && !state.done[x.id]);

  /* ---------- lists of sittings ---------- */
  function entry(x, big) {
    const done = state.done[x.id]; const here = current === x.id;
    const a = h("a", { href: "#" + x.id, class: (done ? "done " : "") + (here ? "here " : "") + (inPace(x) ? "" : "off"), "aria-current": here ? "page" : null },
      h("span", { class: "knob", "aria-hidden": "true", text: done ? "✓" : String(x.i + 1) }),
      h("span", { class: "nm", text: big ? x.q : x.name }),
      big ? h("span", { class: "sub", text: x.name + ", " + mins(x) + " min" + (done ? ", done" : inPace(x) ? "" : ", full tour only") }) : done ? h("span", { class: "vh", text: " done" }) : null);
    return h("li", { class: "part" + x.part }, a, big && done ? h("span", { class: "sitter", "aria-hidden": "true", html: Moot.art.owl(x.i) }) : null);
  }
  function lists() {
    $("#railList").replaceChildren(...sittings.map((x) => entry(x)));
    $("#treeList").replaceChildren(...sittings.map((x) => entry(x, true)));
    $("#oakList").replaceChildren(...sittings.map((x) => entry(x, true)));
  }

  /* ---------- pace ---------- */
  function drawPace() {
    const f = sittings.reduce((a, x) => a + x.full, 0); const q = sittings.reduce((a, x) => a + x.quick, 0);
    const opt = (k, title, t, d) => h("label", { class: "ticket" + (state.pace === k ? " on" : "") }, h("input", { type: "radio", name: "pace", value: k, checked: state.pace === k, onchange: () => { state.pace = k; state.showAll = {}; save(); refresh(); } }), h("span", { class: "t-title", text: title }), h("span", { class: "t-min", text: t }), h("span", { class: "t-desc", text: d }));
    $("#pacePicks").replaceChildren(
      opt("quick", "Quick pass", "about " + q + " minutes", "The core: one copy, histories, quorums, CAP, logical clocks, elections, logs, coordination services and the final night."),
      opt("full", "Full tour", "about " + f + " minutes", "All sixteen sittings, in pieces of five to ten minutes. Stop anywhere; it remembers."));
    const off = sittings.filter((x) => !x.quick).map((x) => x.name.toLowerCase());
    $("#paceLeft").textContent = quick() ? "The quick pass skips " + off.slice(0, -1).join(", ") + " and " + off[off.length - 1] + ", plus history and small print inside the others. Each sitting tells you what it left out and can show it." : "";
    const nxt = (state.last && !state.done[state.last] && byId(state.last)) || left()[0];
    const go = $("#goOn");
    if (!nxt) { go.href = "#cheat"; go.textContent = "All done. Open the cheat sheet"; }
    else { const fresh = !state.last; go.href = "#" + nxt.id; go.textContent = fresh ? "Start with one copy" : "Carry on: " + nxt.name.charAt(0).toLowerCase() + nxt.name.slice(1); }
  }
  function applyPace() {
    sittings.forEach((x) => {
      const hide = quick() && !state.showAll[x.id]; const extras = $$(".extra", x.el);
      extras.forEach((b) => { b.hidden = hide; });
      let box = $(".left-out", x.el); if (box) box.remove();
      if (hide && extras.length) { box = h("div", { class: "left-out" }, h("p", { text: "Left out in the quick pass: " + extras.map((b) => b.dataset.full).join("; ") + "." }), btn("Show it here", () => { state.showAll[x.id] = true; applyPace(); extras[0].scrollIntoView({ block: "start" }); extras[0].tabIndex = -1; extras[0].focus({ preventScroll: true }); }, "quiet")); $(".check", x.el).before(box); }
      const meta = $(".sit-meta", x.el);
      meta.replaceChildren(h("span", { class: "time", text: "About " + mins(x) + " minutes" + (state.done[x.id] ? ", already done" : "") }), btn("I know this", () => prove(x), "quiet"), h("label", { class: "pace-mini" }, h("span", { text: "Pace" }), (() => { const s = h("select", { onchange: () => { state.pace = s.value; save(); refresh(); } }, h("option", { value: "quick", text: "quick pass" }), h("option", { value: "full", text: "full tour" })); s.value = state.pace || "full"; return s; })()));
      if (x.fillParts) x.fillParts();
      const nx = sittings[x.i + 1]; const nq = sittings.slice(x.i + 1).find(inPace); const pv = sittings[x.i - 1];
      $(".sit-next", x.el).replaceChildren(...[pv ? h("a", { class: "prev", href: "#" + pv.id, text: "Back: " + pv.name }) : h("a", { class: "prev", href: "../../index.html", text: "All chapters" }), nq ? h("a", { class: "btn", href: "#" + nq.id, text: "Next: " + nq.name }) : h("a", { class: "btn", href: "#cheat", text: "Open the cheat sheet" }), nx && nq !== nx ? h("p", { class: "skip-note" }, "The quick pass skips ", h("a", { href: "#" + nx.id, text: nx.name }), ".") : null].filter(Boolean));
    });
  }
  function refresh() { lists(); drawPace(); applyPace(); }

  /* ---------- questions ---------- */
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  let qn = 0;
  function ask(q, onanswer) {
    const out = outBox(); const id = "q" + ++qn;
    const list = h("div", { class: "opts", role: "group", "aria-labelledby": id });
    shuffle(q.options).forEach((o) => {
      const b = h("button", { type: "button", class: "opt", text: o.t, onclick: () => {
        $$("button", list).forEach((x) => { x.disabled = true; }); b.classList.add(o.ok ? "right" : "wrong"); b.setAttribute("aria-pressed", "true");
        if (!o.ok) { const good = q.options.find((z) => z.ok); $$("button", list).find((z) => z.textContent === good.t).classList.add("was-right"); say(out, "<strong>Not quite.</strong> " + esc(o.why) + "<br><strong>Better:</strong> " + esc(good.t) + ".", "bad"); } else say(out, esc(o.why), "good");
        onanswer(!!o.ok, out);
      } });
      list.append(b);
    });
    return h("div", { class: "quiz" }, h("p", { class: "qtext", id, text: q.ask }), list, out);
  }
  const queue = (id, from) => { if (!state.due.some((d) => d.id === id)) state.due.push({ id, from }); save(); };
  const findQ = (id) => { for (const k of Object.keys(Moot.questions)) { const q = Moot.questions[k].find((z) => z.id === id); if (q) return { q, sit: k }; } return null; };

  function finish(x) { state.done[x.id] = true; save(); lists(); drawPace(); $(".takeaway", x.el).classList.add("won"); }
  const backLink = (x, at) => h("a", { href: "#" + x.id, class: "backto", text: "Look at that part again", onclick: (e) => { e.preventDefault(); const b = document.getElementById(at); if (b.hidden) { state.showAll[x.id] = true; applyPace(); } b.scrollIntoView({ block: "start" }); b.tabIndex = -1; b.focus({ preventScroll: true }); } });

  function check(x) {
    const box = $(".check", x.el); const [q1, q2] = Moot.questions[x.id];
    const body = h("div"); box.replaceChildren(h("h3", { text: "Before you fly on" }), body);
    const second = (why) => { body.append(h("p", { class: "ask", text: why }), ask(q2, (ok, out) => { if (!ok) { queue(q2.id, x.id); out.append(" ", backLink(x, q2.at)); } finish(x); })); };
    body.append(ask(q1, (ok, out) => {
      if (ok) { finish(x); const more = btn("Try the harder one", () => { more.remove(); second("Optional, and trickier."); }, "quiet"); out.after(h("div", { class: "row" }, more)); }
      else { queue(q1.id, x.id); out.append(" ", backLink(x, q1.at)); second("One more. The idea you missed will come back later, in a different form."); }
    }));
  }

  /* prove you already know it: both questions right closes the sitting */
  function prove(x) {
    const slot = $(".recall-slot", x.el); const [q1, q2] = Moot.questions[x.id];
    const box = h("div", { class: "prove", tabindex: "-1" }, h("h3", { text: "Prove it in two" }), h("p", { text: "Get both right and this sitting is done. Miss one and you will know which part to read." }));
    const fail = (q) => (ok, out) => { if (!ok) { queue(q.id, x.id); out.append(" ", backLink(x, q.at)); } };
    box.append(ask(q1, (ok1, o1) => { fail(q1)(ok1, o1); box.append(ask(q2, (ok2, o2) => { fail(q2)(ok2, o2); if (ok1 && ok2) { finish(x); const n = sittings.slice(x.i + 1).find(inPace); box.append(h("p", { class: "ask", text: "Done. You can skip this one." }), h("a", { class: "btn", href: n ? "#" + n.id : "#cheat", text: n ? "Next: " + n.name : "Open the cheat sheet" })); } else box.append(h("p", { class: "ask", text: "Worth staying for. Use the link above to jump to the part you missed." })); })); }));
    slot.replaceChildren(box); box.scrollIntoView({ block: "start" }); box.focus({ preventScroll: true });
  }

  /* missed ideas return at the start of a later sitting; the last sitting collects them all */
  function recall(x) {
    const slot = $(".recall-slot", x.el); slot.replaceChildren();
    const due = state.due.filter((d) => d.from !== x.id); const take = x.id === "night" ? due : due.slice(0, 1); if (!take.length) return;
    const box = h("div", { class: "recall" }, h("h3", { text: take.length > 1 ? "Old matters return" : "An old matter returns" }), h("p", { text: "You missed this earlier. Here it is from another side." }));
    take.forEach((d) => { const f = findQ(d.id); if (!f) return; box.append(ask(f.q.again, (ok, out) => { state.due = state.due.filter((z) => z.id !== d.id); if (!ok) { state.due.push({ id: d.id, from: x.id }); out.append(" It will come back once more. ", h("a", { href: "#" + f.sit, text: "Revisit “" + byId(f.sit).name + "”" })); } save(); })); });
    slot.append(box);
  }

  /* ---------- labs ---------- */
  function mount(el) {
    const name = el.dataset.lab; const rig = $(".rig", el); const make = Moot.labs[name];
    if (!make || rig.dataset.on) return; rig.dataset.on = "1"; make(rig);
    const r = btn("Reset", () => { rig.replaceChildren(); make(rig); r.focus(); }, "quiet reset", { "aria-label": "Reset: " + $("h3", el).textContent }); el.append(r);
  }

  /* ---------- views ---------- */
  let current = null; let first = true; let carryOn = false;
  $("#goOn").addEventListener("click", () => { carryOn = true; });
  const views = $$("[data-view]"); const ready = {};
  function show() {
    const want = decodeURIComponent(location.hash.slice(1)) || "home"; const target = document.getElementById(want);
    const view = target ? target.closest("[data-view]") : $("#home"); if (!view) return;
    const x = byId(view.id); const changed = current !== view.id; current = view.id;
    views.forEach((v) => { v.hidden = v !== view; });
    document.body.dataset.view = x ? "sitting" : view.id;
    $("#barNow").textContent = x ? x.i + 1 + ". " + x.name : view.id === "cheat" ? "Cheat sheet" : "The great oak";
    document.title = (x ? x.name + " | " : view.id === "cheat" ? "Cheat sheet | " : "") + "Hoot Moot: consistency and consensus, settled by owls";
    if (x) {
      if (!state.pace) state.pace = "full";
      if (state.last !== x.id) { state.last = x.id; state.beat = null; }
      if (changed) { if (!ready[x.id]) { ready[x.id] = true; check(x); $$(".lab", x.el).forEach(mount); watch(x.el); } recall(x); }
      save();
    }
    refresh();
    if (changed || target !== view) {
      const resume = (first || carryOn) && x && target === view && store.get("beat", null);
      carryOn = false;
      const el = resume ? document.getElementById(resume) : null;
      if (el && x.el.contains(el) && !el.hidden) {
        el.scrollIntoView();
        /* on a fresh load the browser jumps to the #sitting anchor afterwards, so go to the saved part again */
        if (document.readyState !== "complete") window.addEventListener("load", () => setTimeout(() => el.scrollIntoView(), 0), { once: true });
      } else if (target && target !== view) target.scrollIntoView(); else window.scrollTo(0, 0);
      if (!first) $("#main").focus({ preventScroll: true });
    }
    first = false;
    const here = $("#railList .here"); if (here) { const l = $(".rail"); l.scrollTop = Math.max(0, here.offsetTop - l.clientHeight / 2); }
  }
  /* remember which part of a sitting was on screen */
  const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting && e.target.closest("[data-view]").id === current) { state.beat = e.target.id; store.set("beat", state.beat); } }); }, { rootMargin: "-25% 0px -65% 0px" });
  const watch = (el) => $$(".beat[id]", el).forEach((b) => io.observe(b));

  /* ---------- wordy tables read as cards on a narrow phone ---------- */
  function stackTables() {
    $$(".tablewrap table").forEach((t) => {
      const heads = $$("thead th", t).map((c) => c.textContent.trim()); const rows = $$("tbody tr", t);
      if (heads.length < 3 || !rows.some((r) => $$("td", r).some((c) => c.textContent.trim().length > 30))) return;
      t.classList.add("stack"); t.setAttribute("role", "table");
      $$("thead, tbody", t).forEach((g) => g.setAttribute("role", "rowgroup"));
      $$("tr", t).forEach((r) => { r.setAttribute("role", "row"); Array.from(r.children).forEach((c, i) => {
        c.setAttribute("role", c.tagName === "TD" ? "cell" : c.closest("thead") ? "columnheader" : "rowheader");
        if (c.tagName === "TD" && heads[i]) c.dataset.label = heads[i] + (/[?:]$/.test(heads[i]) ? "" : ":");
      }); });
    });
  }

  /* ---------- what is in a sitting, so a short visit can aim ---------- */
  function partList(x) {
    const parts = $$(".beat", x.el).map((b) => ({ b, t: $("h3", b) })).filter((p) => p.t);
    if (parts.length < 3) return;
    parts.forEach((p, i) => { if (!p.b.id) p.b.id = x.id + "-part" + (i + 1); });
    const list = h("ol");
    const head = h("summary"); const box = h("details", { class: "parts" }, head, list);
    const fill = () => { const shown = parts.filter((p) => !p.b.hidden); head.textContent = "In this sitting: " + shown.length + " parts"; list.replaceChildren(...shown.map((p) => h("li", null, h("a", { href: "#" + p.b.id, text: p.t.textContent, onclick: (e) => { e.preventDefault(); box.open = false; p.b.scrollIntoView({ block: "start" }); p.b.tabIndex = -1; p.b.focus({ preventScroll: true }); } })))); };
    x.fillParts = fill; fill();
    $(".recall-slot", x.el).before(box);
  }

  /* ---------- start ---------- */
  stackTables();
  sittings.forEach(partList);
  $("#heroArt").innerHTML = Moot.art.heroArt();
  Moot.heroMoot($("#heroMoot"));
  sittings.forEach((x) => { $(".sit-owl", x.el).innerHTML = Moot.art.owl(x.i + 1, { leader: x.id === "elect" }) + Moot.art.branch(30 + x.i, 7, x.el.dataset.part); });
  const tree = $("#tree");
  $("#openTree").addEventListener("click", () => { lists(); tree.showModal(); const c = $(".here", tree); if (c) c.focus(); });
  $("#closeTree").addEventListener("click", () => tree.close());
  tree.addEventListener("click", (e) => { if (e.target === tree || e.target.closest("a")) tree.close(); });
  const reset = $("#resetAll"); let sure = false;
  reset.addEventListener("click", () => {
    const note = $("#resetNote");
    if (!sure) { sure = true; reset.textContent = "Yes, forget it all"; note.textContent = "This clears your progress, pace and missed ideas for this chapter only."; setTimeout(() => { sure = false; reset.textContent = "Forget my progress here"; }, 6000); return; }
    sure = false; store.clear(); try { localStorage.removeItem("ddia.progress.10"); } catch (e) { /* storage is optional */ }
    Object.assign(state, { pace: null, done: {}, last: null, beat: null, due: [], showAll: {} }); reset.textContent = "Forget my progress here"; note.textContent = "Forgotten. Fresh snow."; $$(".takeaway.won").forEach((t) => t.classList.remove("won")); sittings.forEach((x) => { if (ready[x.id]) check(x); }); location.hash = "#home"; shared(); refresh();
  });
  window.addEventListener("hashchange", show);
  shared();
  show();
})();
