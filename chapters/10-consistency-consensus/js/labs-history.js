/* The clerk's table (linearizability checker with a drawing board) and the two judges. */
(function () {
  "use strict";
  const Moot = window.Moot;
  const { h, btn, say, outBox, esc, timeline, pick } = Moot.ui;
  const lin = Moot.lin;
  const lanes = [0, 1, 2].map((i) => ({ name: Moot.art.OWLS[i].name, fill: Moot.art.OWLS[i].fill }));
  const SPAN = 20;

  const words = (o) => {
    const who = Moot.owlName(o.who);
    const when = ", from " + o.s + " to " + (o.pending ? "no reply" : o.e);
    if (o.type === "write") return who + " sets " + o.a + when;
    if (o.type === "read") return who + " saw " + o.a + when;
    return who + " swaps " + o.a + " to " + o.b + (o.ok ? ", accepted" : ", refused") + when;
  };
  const toBar = (o, extra) => Object.assign({
    id: o.id, lane: o.who, s: o.s, e: o.e, open: o.pending,
    label: o.type === "write" ? "set " + o.a : o.type === "read" ? "saw " + o.a : o.a + " to " + o.b + (o.ok ? "" : " ✕"),
    long: o.type === "cas" ? "swap " + o.a + " to " + o.b + (o.ok ? "" : ", refused") : null,
    tone: o.type === "write" ? "t-write" : o.type === "read" ? "t-read" : o.ok ? "t-cas" : "t-cas t-no",
    aria: words(o),
  }, extra);

  const W = (id, who, a, s, e) => ({ id, who, type: "write", a, s, e });
  const R = (id, who, a, s, e) => ({ id, who, type: "read", a, s, e });
  const C = (id, who, a, b, ok, s, e) => ({ id, who, type: "cas", a, b, ok, s, e });

  const CASES = [
    { t: "A read in the middle of a write", ops: [W(1, 0, 1, 2, 12), R(2, 1, 0, 5, 9)] },
    { t: "A read after the write is done", ops: [W(1, 0, 1, 2, 7), R(2, 2, 0, 10, 14)] },
    { t: "Two readers, one slow write", ops: [W(1, 0, 1, 2, 18), R(2, 1, 1, 4, 8), R(3, 2, 0, 11, 15)] },
    { t: "Two writers at once", ops: [W(1, 0, 1, 2, 12), W(2, 1, 2, 4, 9), R(3, 2, 1, 14, 18)] },
    { t: "Two swaps, one starting value", ops: [C(1, 0, 0, 1, true, 2, 10), C(2, 1, 0, 2, true, 5, 13)] },
    { t: "A busy evening", ops: [W(1, 0, 1, 2, 18), R(2, 1, 1, 3, 7), C(3, 2, 1, 2, true, 8, 14), R(4, 1, 1, 10, 15)] },
  ];
  Moot.historyCases = CASES;

  function verdictHtml(ops, res) {
    if (res.ok) {
      const steps = res.order.map((p) => { const o = ops.find((q) => q.id === p.id); return Moot.owlName(o.who) + " " + (o.type === "write" ? "set " + o.a : o.type === "read" ? "saw " + o.a : (o.ok ? "swapped " + o.a + " to " + o.b : "was refused a swap from " + o.a)); });
      return "<strong>One copy could have done this.</strong> A valid order: " + esc(steps.join(", then ")) + ".";
    }
    const x = lin.explain(ops, 0, Moot.owlName);
    return "<strong>Impossible for one copy.</strong> " + esc(x.text);
  }

  Moot.labs.history = function (rig) {
    const tabs = h("div", { class: "tabs", role: "group", "aria-label": "Table" });
    const tCases = btn("Six cases", () => show("cases"), "tab");
    const tDraw = btn("Drawing board", () => show("draw"), "tab");
    tabs.append(tCases, tDraw);
    const stage = h("div");
    rig.append(tabs, stage);

    function show(mode) {
      tCases.setAttribute("aria-pressed", mode === "cases");
      tDraw.setAttribute("aria-pressed", mode === "draw");
      stage.replaceChildren();
      (mode === "cases" ? cases : draw)();
    }

    /* ----- guided cases ----- */
    let at = 0;
    const marks = {};
    function cases() {
      const title = h("p", { class: "case-title" });
      const T = timeline({ label: "Request history", role: "img" });
      const out = outBox();
      const yes = btn("Yes, possible", () => answer(true));
      const no = btn("No, impossible", () => answer(false), "berry");
      const next = btn("Next case", () => { at = (at + 1) % CASES.length; load(); }, "quiet");
      const copy = btn("Change it on the drawing board", () => { board = CASES[at].ops.map((o) => Object.assign({}, o)); show("draw"); }, "quiet");
      const dots = h("div", { class: "case-dots", role: "group", "aria-label": "Cases" });
      stage.append(title, dots, T.wrap, h("p", { class: "ask", text: "Starting from 0, could one copy have given these answers?" }), h("div", { class: "row" }, yes, no), out, h("div", { class: "row" }, next, copy));
      function answer(v) {
        const ops = CASES[at].ops;
        const res = lin.check(ops, 0);
        const right = v === res.ok;
        marks[at] = right;
        const core = res.ok ? [] : lin.explain(ops, 0, Moot.owlName).ids;
        T.draw({ lanes, span: SPAN, bars: ops.map((o) => toBar(o, { hot: core.includes(o.id) })), points: res.order });
        say(out, (right ? "You agree with the clerk. " : "The clerk disagrees. ") + verdictHtml(ops, res), right ? "good" : "bad");
        yes.disabled = no.disabled = true;
        drawDots();
      }
      function drawDots() {
        dots.replaceChildren(...CASES.map((c, i) => btn(String(i + 1), () => { at = i; load(); }, "dot" + (i === at ? " here" : "") + (marks[i] === true ? " right" : marks[i] === false ? " wrong" : ""), { "aria-label": "Case " + (i + 1) + (marks[i] === undefined ? "" : marks[i] ? ", you agreed" : ", you disagreed"), "aria-current": i === at ? "true" : null })));
      }
      function load() {
        title.textContent = "Case " + (at + 1) + ". " + CASES[at].t;
        T.svg.setAttribute("aria-label", CASES[at].ops.map(words).join("; "));
        T.draw({ lanes, span: SPAN, bars: CASES[at].ops.map((o) => toBar(o)) });
        yes.disabled = no.disabled = false;
        say(out, "", "");
        drawDots();
      }
      load();
    }

    /* ----- drawing board ----- */
    let board = [];
    let nextId = 100;
    let tool = "write";
    let sel = null;
    const won = {};
    const GOALS = [
      ["Make an impossible history with three requests or fewer", (o, r) => !r.ok && o.length <= 3],
      ["Legally, let someone see a write before its writer hears back", (o, r) => r.ok && o.some((x) => x.type === "read" && x.a !== 0 && o.filter((w) => (w.type === "write" && w.a === x.a) || (w.type === "cas" && w.ok && w.b === x.a)).length === 1 && o.some((w) => ((w.type === "write" && w.a === x.a) || (w.type === "cas" && w.ok && w.b === x.a)) && (w.pending || w.e > x.e)))],
      ["Legally, let the write that was sent first land last", (o, r) => r.ok && o.some((a) => a.type === "write" && !a.pending && o.some((b) => b.type === "write" && !b.pending && b.s > a.s && b.a !== a.a && o.some((x) => x.type === "read" && x.a === a.a && x.s >= a.e && x.s >= b.e && o.filter((w) => w.type !== "read").length === 2)))],
      ["Get a swap refused, legally", (o, r) => r.ok && o.some((x) => x.type === "cas" && !x.ok)],
    ];

    function draw() {
      const tools = pick({ label: "Draw a", value: tool, options: [["write", "write"], ["read", "read"], ["cas", "swap"]], onchange: (v) => { tool = v; } });
      const T = timeline({ label: "Drawing board. Drag along a line to add a request.", focus: true });
      T.wrap.classList.add("board");
      const out = outBox();
      const edit = h("div", { class: "editor" });
      const goals = h("ul", { class: "goals" });
      const addBtn = btn("Add without drawing", () => addFree(), "quiet");
      const undo = btn("Clear the board", () => { board = []; sel = null; render(); }, "quiet");
      stage.append(h("div", { class: "row tools" }, tools, addBtn, undo), T.wrap, out, edit, h("h4", { text: "Things to try" }), goals);

      const clampTo = (op, s, e) => {
        /* one owl waits for its reply before it sends again */
        const mates = board.filter((o) => o.who === op.who && o !== op);
        let lo = 0; let hi = SPAN;
        mates.forEach((o) => { const end = o.pending ? SPAN : o.e; if (end <= op.s) lo = Math.max(lo, end); else if (o.s >= op.e) hi = Math.min(hi, o.s); });
        return [Math.max(lo, Math.min(s, hi - 3)), Math.min(hi, Math.max(e, lo + 3))];
      };
      const fits = (who, s, e, skip) => !board.some((o) => o !== skip && o.who === who && o.s < e && (o.pending ? SPAN : o.e) > s);
      function make(who, s, e) {
        const res = lin.check(board, 0);
        let last = 0;
        if (res.ok) res.order.forEach((p) => { const o = board.find((q) => q.id === p.id); if (o.type === "write") last = o.a; if (o.type === "cas" && o.ok) last = o.b; });
        const used = board.reduce((m, o) => Math.max(m, o.a, o.b || 0), 0);
        const op = { id: ++nextId, who, type: tool, s, e, a: tool === "write" ? Math.min(9, used + 1) : last };
        if (tool === "cas") { op.b = Math.min(9, used + 1); op.ok = true; }
        board.push(op); sel = op.id; render();
      }
      function addFree() {
        for (let who = 0; who < 3; who += 1) for (let s = 1; s + 5 <= SPAN; s += 1) if (fits(who, s, s + 5)) { make(who, s, s + 5); return; }
        say(out, "Every perch is full. Remove a request first.", "bad");
      }

      /* pointer: drag on an empty perch to draw, on a bar to move it, on a bar's end to stretch it */
      let act = null;
      const pos = (ev) => { const r = T.svg.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
      T.svg.addEventListener("pointerdown", (ev) => {
        if (ev.button) return;
        const p = pos(ev);
        const g = ev.target.closest(".bar-op");
        const lane = Math.floor((p.y - 6) / T.gap);
        if (g) {
          const op = board.find((o) => String(o.id) === g.dataset.id);
          const x1 = T.x(op.s); const x2 = op.pending ? T.width : T.x(op.e);
          const grip = Math.min(16, (x2 - x1) / 3.4);
          act = { op, mode: p.x < x1 + grip ? "start" : p.x > x2 - grip && !op.pending ? "end" : "move", x: p.x, s: op.s, e: op.e };
          sel = op.id;
        } else if (lane >= 0 && lane < 3 && p.x > T.left - 6) {
          act = { mode: "new", lane, x: p.x, s: Math.round(Math.max(0, T.t(p.x))) };
          act.e = act.s;
        } else return;
        T.svg.setPointerCapture(ev.pointerId);
        render(true);
      });
      T.svg.addEventListener("pointermove", (ev) => {
        if (!act) return;
        const p = pos(ev);
        const d = Math.round(((p.x - act.x) * SPAN) / (T.width - T.left - 10));
        if (act.mode === "new") { act.e = Math.round(Math.max(0, Math.min(SPAN, T.t(p.x)))); T.ghost(act); return; }
        const op = act.op;
        const len = act.e - act.s;
        if (act.mode === "move") {
          const c = clampTo(op, Math.max(0, act.s + d), Math.max(0, act.s + d) + len);
          let s = Math.max(0, Math.min(SPAN - len, act.s + d));
          s = Math.max(s, c[0]);
          if (fits(op.who, s, s + len, op)) { op.s = s; op.e = s + len; }
        } else if (act.mode === "start") { const s = Math.max(0, Math.min(op.e - 3, act.s + d)); if (fits(op.who, s, op.e, op)) op.s = s; }
        else { const e = Math.min(SPAN, Math.max(op.s + 3, act.e + d)); if (fits(op.who, op.s, e, op)) op.e = e; }
        render(true);
      });
      const lift = (ev) => {
        if (!act) return;
        const a = act; act = null;
        if (a.mode === "new" && ev.type === "pointerup") {
          let s = Math.min(a.s, a.e); let e = Math.max(a.s, a.e);
          if (e - s < 3) { e = Math.min(SPAN, s + 5); s = Math.min(s, e - 3); while (e - s > 3 && !fits(a.lane, s, e)) e -= 1; }
          if (fits(a.lane, s, e)) { make(a.lane, s, e); return; }
          render(); say(out, "That owl is still waiting for an earlier reply. Leave room on the line.", "bad"); return;
        }
        render();
      };
      T.svg.addEventListener("pointerup", lift);
      T.svg.addEventListener("pointercancel", lift);
      T.ghost = (a) => {
        let g = T.svg.querySelector(".ghost");
        if (!g) { g = Moot.ui.s("rect", { class: "ghost", rx: 3 }); T.svg.append(g); }
        const s1 = Math.min(a.s, a.e); const e1 = Math.max(a.s, a.e);
        Moot.ui.set(g, { x: T.x(s1), y: T.laneY(a.lane), width: Math.max(4, T.x(e1) - T.x(s1)), height: T.barH });
      };
      T.svg.addEventListener("focusin", (ev) => { const g = ev.target.closest(".bar-op"); if (g && !act && String(sel) !== g.dataset.id) { sel = Number(g.dataset.id); render(); focusSel(); } });
      T.svg.addEventListener("keydown", (ev) => {
        const op = board.find((o) => o.id === sel);
        if (!op) return;
        const d = ev.key === "ArrowLeft" ? -1 : ev.key === "ArrowRight" ? 1 : 0;
        if (d && ev.shiftKey) { const e = Math.min(SPAN, Math.max(op.s + 3, op.e + d)); if (fits(op.who, op.s, e, op)) op.e = e; }
        else if (d) { if (op.s + d >= 0 && op.e + d <= SPAN && fits(op.who, op.s + d, op.e + d, op)) { op.s += d; op.e += d; } }
        else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") { const w = op.who + (ev.key === "ArrowUp" ? -1 : 1); if (w >= 0 && w < 3 && fits(w, op.s, op.e, op)) op.who = w; }
        else if (ev.key === "Delete" || ev.key === "Backspace") { board = board.filter((o) => o !== op); sel = null; ev.preventDefault(); render(); return; }
        else return;
        ev.preventDefault(); render(); focusSel();
      });
      const focusSel = () => { const g = T.svg.querySelector('[data-id="' + sel + '"]'); if (g) g.focus({ preventScroll: true }); };

      function stepper(label, get, put) {
        const out2 = h("output", { text: get() });
        const go = (d) => { put(Math.max(0, Math.min(9, get() + d))); render(); };
        return h("div", { class: "stepper", role: "group", "aria-label": label }, h("span", { text: label }), btn("−", () => go(-1), "tiny", { "aria-label": label + " less" }), out2, btn("+", () => go(1), "tiny", { "aria-label": label + " more" }));
      }
      function drawEditor() {
        const op = board.find((o) => o.id === sel);
        edit.replaceChildren();
        if (!op) { edit.append(h("p", { class: "hint", text: board.length ? "Tap a bar to change it." : "The board is empty. Drag along any line to add your first request." })); return; }
        edit.append(h("strong", { text: Moot.owlName(op.who) + "’s " + (op.type === "cas" ? "swap" : op.type) }));
        if (op.type === "write") edit.append(stepper("writes", () => op.a, (v) => { op.a = v; }));
        if (op.type === "read") edit.append(stepper("saw", () => op.a, (v) => { op.a = v; }));
        if (op.type === "cas") edit.append(stepper("from", () => op.a, (v) => { op.a = v; }), stepper("to", () => op.b, (v) => { op.b = v; }), Moot.ui.toggle({ label: "accepted", value: op.ok, onchange: (v) => { op.ok = v; render(); } }));
        if (op.type === "write") edit.append(Moot.ui.toggle({ label: "no reply ever came", value: !!op.pending, onchange: (v) => { const free = !board.some((o) => o !== op && o.who === op.who && o.s >= op.e); if (v && !free) { render(); say(out, "Only an owl’s last request can be left without a reply.", "bad"); return; } op.pending = v; render(); } }));
        edit.append(btn("Remove", () => { board = board.filter((o) => o !== op); sel = null; render(); }, "quiet"));
      }
      function render(light) {
        const res = board.length ? lin.check(board, 0) : null;
        const core = res && !res.ok ? lin.explain(board, 0, Moot.owlName).ids : [];
        T.draw({ lanes, span: SPAN, bars: board.map((o) => toBar(o, { sel: o.id === sel, hot: core.includes(o.id) })), points: res && res.ok && !light ? res.order : null });
        if (light) return;
        if (!res) say(out, "", "");
        else say(out, verdictHtml(board, res) + ' <span class="tried">Checked ' + res.explored + (res.explored === 1 ? " position." : " positions.") + "</span>", res.ok ? "good" : "bad");
        GOALS.forEach((g, i) => { if (res && g[1](board, res)) won[i] = true; });
        goals.replaceChildren(...GOALS.map((g, i) => h("li", { class: won[i] ? "done" : "" }, h("span", { text: g[0] }), won[i] ? h("em", { text: " done" }) : null)));
        drawEditor();
      }
      render();
    }
    show("cases");
  };

  /* ---------- the two judges ---------- */
  const r = (k, v, s, e) => ({ type: "read", k, v, s, e });
  const w = (k, v, s, e) => ({ type: "write", k, v, s, e });
  const NIGHTS = [
    { t: "The old report", d: "Bracken empties Ash and finishes. Later, Sorrel counts both stores for a report.", txns: [{ id: 0, s: 1, e: 6, ops: [w("Ash", 0, 1, 6)] }, { id: 1, s: 9, e: 19, ops: [r("Ash", 1, 9, 13), r("Elm", 1, 14, 19)] }],
      why: "The report can be placed before Bracken’s change, so a serial order exists. But Ash was already empty when Sorrel asked, so her answer was old." },
    { t: "Two careful owls", d: "House rule: at least one acorn must remain in total. Each owl checks both stores, then takes one from a different store.", txns: [{ id: 0, s: 0, e: 17, ops: [r("Ash", 1, 0, 4), r("Elm", 1, 5, 9), w("Ash", 0, 12, 17)] }, { id: 1, s: 1, e: 19, ops: [r("Ash", 1, 1, 5), r("Elm", 1, 6, 10), w("Elm", 0, 14, 19)] }],
      why: "Every single read was fresh. Yet whoever went second should have seen one store empty and stopped. This is write skew, and the forest is out of acorns." },
    { t: "A quiet evening", d: "Bracken moves both stores to 3. When that is done, Sorrel counts them.", txns: [{ id: 0, s: 1, e: 9, ops: [w("Ash", 3, 1, 5), w("Elm", 3, 5, 9)] }, { id: 1, s: 11, e: 19, ops: [r("Ash", 3, 11, 15), r("Elm", 3, 15, 19)] }],
      why: "One after the other, and nothing old. This evening is strictly serializable too." },
    { t: "Half and half", d: "Bracken empties both stores and finishes. Then Sorrel counts them and gets one of each kind.", txns: [{ id: 0, s: 1, e: 9, ops: [w("Ash", 0, 1, 5), w("Elm", 0, 5, 9)] }, { id: 1, s: 11, e: 19, ops: [r("Ash", 1, 11, 15), r("Elm", 0, 15, 19)] }],
      why: "She saw half of a transaction, so no serial order fits. And Ash was an old value, so it was not fresh either." },
  ];
  function judge(n) {
    const init = { Ash: 1, Elm: 1 };
    const serial = lin.serial(n.txns, init, false);
    const strict = lin.serial(n.txns, init, true);
    let fresh = true;
    ["Ash", "Elm"].forEach((k) => {
      let id = 0;
      const ops = n.txns.flatMap((t) => t.ops.filter((o) => o.k === k).map((o) => ({ id: ++id, who: t.id, type: o.type, a: o.v, s: o.s, e: o.e })));
      if (!lin.check(ops, 1).ok) fresh = false;
    });
    return { serial, fresh, strict };
  }
  Moot.judge = judge; Moot.nights = NIGHTS;

  Moot.labs.judges = function (rig) {
    let at = 0; let gs = null; let gf = null;
    const nav = h("div", { class: "case-dots", role: "group", "aria-label": "Evenings" });
    const title = h("p", { class: "case-title" });
    const desc = h("p", { class: "ask" });
    const T = timeline({ role: "img", label: "Two transactions" });
    const forms = h("div", { class: "row judges-ask" });
    const out = outBox();
    const go = btn("Ask the judges", () => {
      if (gs === null || gf === null) { say(out, "Give both answers first.", "bad"); return; }
      const v = judge(NIGHTS[at]);
      const line = (name, val, guess) => "<li><strong>" + name + ":</strong> " + (val ? "yes" : "no") + ". You said " + (guess ? "yes" : "no") + (!!val === guess ? ", and that is right." : ".") + "</li>";
      say(out, "<ul>" + line("Serial judge", v.serial, gs) + line("Fresh judge", v.fresh, gf) + "</ul><p>" + NIGHTS[at].why + " " + (v.strict ? "Strictly serializable: yes." : "Strictly serializable: no.") + "</p>", !!v.serial === gs && v.fresh === gf ? "good" : "bad");
    });
    rig.append(nav, title, desc, T.wrap, forms, h("div", { class: "row" }, go, btn("Next evening", () => { at = (at + 1) % 4; load(); }, "quiet")), out);
    function load() {
      gs = gf = null;
      const n = NIGHTS[at];
      nav.replaceChildren(...NIGHTS.map((x, i) => btn(String(i + 1), () => { at = i; load(); }, "dot" + (i === at ? " here" : ""), { "aria-label": "Evening " + (i + 1), "aria-current": i === at ? "true" : null })));
      title.textContent = "Evening " + (at + 1) + ". " + n.t;
      desc.textContent = n.d;
      const bars = n.txns.flatMap((t) => t.ops.map((o, i) => ({ id: t.id + "-" + i, lane: t.id, s: o.s, e: o.e, label: o.k + (o.type === "write" ? " := " : " = ") + o.v, long: (o.type === "write" ? "set " : "saw ") + o.k + " " + o.v, tone: o.type === "write" ? "t-write" : "t-read" })));
      T.svg.setAttribute("aria-label", n.txns.map((t) => Moot.owlName(t.id) + ": " + t.ops.map((o) => (o.type === "write" ? "sets " : "saw ") + o.k + " " + o.v).join(", ")).join(". "));
      T.draw({ lanes: lanes.slice(0, 2), span: SPAN, bars });
      forms.replaceChildren(
        pick({ label: "Serializable?", options: [["y", "yes"], ["n", "no"]], onchange: (v) => { gs = v === "y"; } }),
        pick({ label: "Each row linearizable?", options: [["y", "yes"], ["n", "no"]], onchange: (v) => { gf = v === "y"; } })
      );
      say(out, "", "");
    }
    load();
  };
})();
