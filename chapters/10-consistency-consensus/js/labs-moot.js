/* Labs about voting: the opening moot, rulebooks, the workshop, the Raft-style forest, sizes and timeouts. */
(function () {
  "use strict";
  const Moot = window.Moot;
  const { h, s, btn, say, outBox, slider, pick, toggle, loop, resized, esc, still } = Moot.ui;
  const M = Moot.models;
  const OWLS = Moot.art.OWLS;
  const N = (i) => OWLS[i].name;

  /* ---------- front page ---------- */
  Moot.heroMoot = function (root) {
    const pickT = ["oak", "ash", "elm", "yew", "fir"];
    const knows = pickT.slice(); const awake = [true, true, true, true, true]; let settled = null; let round = 0;
    const row = h("div", { class: "perch-row" });
    const out = h("p", { class: "perch-out", "aria-live": "polite", text: "Each owl wants a different tree tonight. Tap an owl to send it to sleep, then call the moot." });
    const birds = OWLS.map((o, i) => {
      const tag = h("span", { class: "tag" }); const art = h("span", { class: "bird" });
      const b = h("button", { type: "button", class: "percher", onclick: () => { awake[i] = !awake[i]; paint(); out.textContent = awake[i] ? N(i) + " wakes up" + (settled && knows[i] !== settled ? " and still believes in the " + knows[i] + ". It missed the vote, so it has to catch up." : ".") : N(i) + " nods off."; } }, tag, art);
      row.append(b); return { b, tag, art };
    });
    const call = btn("Call the moot", () => {
      const up = awake.map((a, i) => (a ? i : -1)).filter((i) => i >= 0);
      if (up.length < 3) { out.textContent = up.length + (up.length === 1 ? " owl is" : " owls are") + " awake. Two groups of three out of five always share an owl; smaller groups may not. So no decision, and no wrong decision."; row.classList.remove("shake"); void row.offsetWidth; row.classList.add("shake"); return; }
      round += 1;
      if (!settled) { settled = knows[up[(round * 2) % up.length]]; }
      up.forEach((i) => { knows[i] = settled; });
      paint(true);
      out.textContent = "Settled: the " + settled + ". " + up.length + " of 5 were awake, which is a majority. " + (up.length < 5 ? "Now wake a sleeper and see what it believes." : "Call it again as often as you like. The answer will not change.");
    });
    const again = btn("Start again", () => { settled = null; round += 1; pickT.forEach((t, i) => { knows[i] = t; awake[i] = true; }); out.textContent = "New night, new arguments."; paint(); }, "quiet");
    root.append(h("div", { class: "low-moon", "aria-hidden": "true", html: Moot.art.moonArt() }), row, h("div", { class: "perch-branch", html: Moot.art.branch(4, 0) }), h("div", { class: "perch-talk" }, out, h("div", { class: "row" }, call, again)));
    function paint(pop) {
      birds.forEach((x, i) => {
        x.tag.textContent = knows[i]; x.tag.className = "tag" + (settled && knows[i] === settled ? " agreed" : "") + (pop && awake[i] ? " pop" : "");
        x.art.innerHTML = Moot.art.owl(i, { asleep: !awake[i] });
        x.b.classList.toggle("out", !awake[i]); x.b.setAttribute("aria-pressed", String(!awake[i]));
        x.b.setAttribute("aria-label", N(i) + ", " + (awake[i] ? "awake" : "asleep") + ", believes the " + knows[i]);
      });
    }
    paint();
  };

  /* ---------- rulebooks ---------- */
  Moot.labs.rules = function (rig) {
    const wants = ["oak", "ash", "elm", "yew", "fir"]; const awake = [true, true, true, true, true];
    const BOOKS = [["blend", "Blend all the names into one"], ["self", "Everyone keeps their own"], ["latest", "Follow whoever spoke last"], ["boss", "Bracken decides"], ["all", "Wait for all five"], ["once", "One round of voting"], ["rounds", "Repeat rounds until a majority agrees"]];
    let book = "blend"; let seed = 1; const broken = {};
    const owls = h("div", { class: "votes" }); const props = h("ul", { class: "props" }); const out = outBox(); const found = h("p", { class: "tally" });
    rig.append(pick({ label: "Rulebook", wide: true, value: book, options: BOOKS, onchange: (v) => { book = v; blank(); } }), owls, h("div", { class: "row" }, btn("Hold the vote", hold)), props, out, found);
    let res = null;
    function blank() { res = null; paint(); say(out, "Tap owls to put them to sleep before the vote.", ""); }
    function hold() {
      seed += 1; res = M.rulebook(book, wants, awake, seed); paint();
      const names = { agreement: "agreement", integrity: "integrity", validity: "validity", termination: "termination" };
      const bad = Object.keys(names).filter((k) => !res[k]); bad.forEach((k) => { broken[k] = true; });
      const why = { agreement: "Owls ended with different answers.", integrity: "An owl announced one answer and then changed it.", validity: "The answer was not suggested by anyone.", termination: "Some owls are awake and still have no answer." };
      say(out, (bad.length ? bad.map((k) => "<strong>Broke " + names[k] + ".</strong> " + why[k]).join(" ") : "<strong>All four kept, this time.</strong>") + (res.note ? " " + esc(res.note) : ""), bad.length ? "bad" : "good");
      const left = Object.keys(names).filter((k) => !broken[k]);
      found.textContent = left.length ? "Still to break: " + left.join(", ") + "." : "You have broken all four promises. Now try the last rulebook with two asleep, then with three.";
    }
    function paint() {
      owls.replaceChildren(...OWLS.map((o, i) => {
        const d = res ? res.said[i] : [];
        const txt = !res ? "wants " + wants[i] : d.length ? (d.length > 1 && new Set(d).size > 1 ? d.slice(-3).join(", then ") : d[d.length - 1]) : awake[i] ? "no answer" : "asleep";
        return h("button", { type: "button", class: "voter" + (awake[i] ? "" : " out") + (res && awake[i] && !d.length ? " stuck" : ""), "aria-pressed": String(!awake[i]), "aria-label": o.name + ", " + (awake[i] ? "awake" : "asleep") + ". " + txt, onclick: () => { awake[i] = !awake[i]; blank(); } }, h("span", { class: "bird", html: Moot.art.owl(i, { asleep: !awake[i], leader: book === "boss" && i === 0 }) }), h("span", { class: "vname", text: o.name }), h("span", { class: "vsaid", text: txt }));
      }));
      props.replaceChildren(...[["agreement", "Agreement"], ["integrity", "Integrity"], ["validity", "Validity"], ["termination", "Termination"]].map((p) => h("li", { class: res ? (res[p[0]] ? "kept" : "broke") : "" }, p[1], h("em", { text: res ? (res[p[0]] ? "kept" : "broken") : "not tested" }))));
    }
    blank();
  };

  /* ---------- the workshop: eight conversions, each a small state machine ---------- */
  const trio = ["oak", "ash", "elm"];
  const RECIPES = [
    { id: "cas-one", name: "Compare-and-set → one value", goal: "Three owls, three suggestions, one box that supports compare-and-set.", tools: "box",
      init: () => ({ box: null, know: [null, null, null] }), next: (x, i) => (x.know[i] ? null : "if empty, put " + trio[i]),
      act(x, i) { if (x.box === null) { x.box = trio[i]; x.know[i] = x.box; return N(i) + " found the box empty and put “" + trio[i] + "” in."; } x.know[i] = x.box; return N(i) + "’s swap was refused. It reads the box and accepts “" + x.box + "”."; },
      show: (x) => [["Box", x.box || "empty"]], end: () => "Whoever arrived first decided, and a sleeper cannot block the others. Consensus, for any number of owls." },
    { id: "one-cas", name: "One value → compare-and-set", goal: "The register holds 7. All three want to swap 7 for something of their own. You only have a vote.", tools: "vote",
      init: () => ({ reg: 7, vote: null, know: [null, null, null] }), next: (x, i) => (x.know[i] ? null : "swap 7 to " + (i + 1)),
      act(x, i) { if (x.vote === null) { x.vote = i + 1; x.reg = i + 1; x.know[i] = "ok"; return "The vote on “what replaces 7” settles on " + (i + 1) + ". " + N(i) + "’s swap succeeds."; } x.know[i] = "refused"; return N(i) + " proposes " + (i + 1) + ", but that vote was already settled on " + x.vote + ". Its swap returns an error."; },
      show: (x) => [["Register", x.reg], ["Vote for “after 7”", x.vote || "open"]], end: () => "One vote for each expected value. Exactly one swap from 7 succeeds. A swap that expects the new value would start a new vote." },
    { id: "log-one", name: "Shared log → one value", goal: "Everybody can append to the same log and read it back.", tools: "log",
      init: () => ({ log: [], know: [null, null, null] }), next: (x, i) => (x.know[i] ? null : "append " + trio[i]),
      act(x, i) { x.log.push(trio[i]); x.know[i] = x.log[0]; return N(i) + " appends “" + trio[i] + "”, reads the log from the start, and accepts the first entry, “" + x.log[0] + "”."; },
      show: (x) => [["Log", x.log.length ? x.log.join(" | ") : "empty"]], end: () => "The first entry is fixed as soon as it exists, and everyone reads the same one." },
    { id: "one-log", name: "One value → shared log", goal: "Three owls each want an entry in the log. You hold one vote per slot.", tools: "slots", 
      init: () => ({ slots: [null, null, null], try: [0, 0, 0], know: [null, null, null] }), next: (x, i) => (x.know[i] ? null : "propose for slot " + (x.try[i] + 1)),
      act(x, i) { const k = x.try[i]; if (x.slots[k] === null) { x.slots[k] = trio[i]; x.know[i] = "slot " + (k + 1); return "Slot " + (k + 1) + " settles on “" + trio[i] + "”. " + N(i) + " is in."; } x.try[i] += 1; return "Slot " + (k + 1) + " had already settled on “" + x.slots[k] + "”. " + N(i) + " will try slot " + (x.try[i] + 1) + "."; },
      show: (x) => x.slots.map((v, i) => ["Slot " + (i + 1), v || "open"]), end: () => "A row of settled votes is a log. Losing one slot only means trying the next." },
    { id: "cas-faa", name: "Compare-and-set → take a number", goal: "Build “add one and give me the old value” from compare-and-set. Each owl needs two steps: read, then swap.", tools: "count",
      init: () => ({ n: 0, read: [null, null, null], know: [null, null, null] }), next: (x, i) => (x.know[i] !== null ? null : x.read[i] === null ? "read the counter" : "swap " + x.read[i] + " to " + (x.read[i] + 1)),
      act(x, i) { if (x.read[i] === null) { x.read[i] = x.n; return N(i) + " reads " + x.n + "."; } if (x.n === x.read[i]) { x.know[i] = "no. " + x.n; x.n += 1; return N(i) + "’s swap works. It owns number " + (x.n - 1) + "."; } const r = x.read[i]; x.read[i] = null; return N(i) + " expected " + r + " but the counter is " + x.n + ". Refused. It must read again."; },
      show: (x) => [["Counter", x.n]], end: () => "It works, with extra laps when owls collide. A built-in counter would be quicker under load. The result is the same." },
    { id: "faa-one", name: "Take a number → one value", goal: "A crash-safe ticket counter. Whoever draws 0 wins, then has to tell the others.", tools: "count", short: true,
      init: () => ({ n: 0, ticket: [null, null, null], told: null, know: [null, null, null] }), next: (x, i) => (x.know[i] && x.told !== null ? null : x.ticket[i] === null ? "take a number" : x.ticket[i] === 0 && x.told === null ? "tell the others" : x.know[i] ? null : "wait for the winner"),
      act(x, i) {
        if (x.ticket[i] === null) { x.ticket[i] = x.n; x.n += 1; if (x.ticket[i] === 0) { x.know[i] = trio[i]; return N(i) + " draws 0 and knows it has won."; } if (x.told) { x.know[i] = x.told; return N(i) + " draws " + x.ticket[i] + ", and reads the winner’s announcement: “" + x.told + "”."; } return N(i) + " draws " + x.ticket[i] + ". It has lost, but it does not know to whom."; }
        if (x.ticket[i] === 0) { x.told = trio[i]; x.ticket.forEach((t, k) => { if (t !== null) x.know[k] = trio[i]; }); return N(i) + " announces “" + trio[i] + "”. Everyone can finish."; }
        return N(i) + " waits. Another owl drew 0, and only that owl knows it.";
      },
      stuck: (x, up) => { const w = x.ticket.indexOf(0); return w >= 0 && !up[w] && x.told === null; }, stuckText: (x) => { const w = x.ticket.indexOf(0); return N(w) + " drew 0 and fell asleep without telling anyone. The others know they lost, but not to whom. They cannot pick someone else, because " + N(w) + " may wake and rightly claim the win. With only two owls this would be easy: if it was not me, it was you."; },
      show: (x) => [["Next number", x.n], ["Announcement", x.told || "none"]], end: () => "It worked because the winner stayed awake. Try again, and put the winner to sleep before it speaks." },
    { id: "one-ac", name: "One value → atomic commit", goal: "Three databases must all commit or all abort. Tap to send each vote. You can also set a database to vote no.", tools: "commit", veto: true,
      init: () => ({ votes: [null, null, null], dec: null, know: [null, null, null] }), next: (x, i, no) => (x.know[i] ? null : x.votes[i] === null ? "vote " + (no[i] ? "no" : "yes") : "count the votes"),
      act(x, i, up, no) {
        if (x.votes[i] === null) { x.votes[i] = no[i] ? "no" : "yes"; return N(i) + " tells everyone: " + x.votes[i] + "."; }
        if (x.dec === null) {
          const missing = x.votes.some((v) => v === null);
          const waitable = x.votes.some((v, k) => v === null && up[k]);
          if (x.votes.includes("no")) x.dec = "abort"; else if (missing && waitable) return N(i) + " still lacks a vote from an owl that is awake, so it keeps waiting."; else x.dec = missing ? "abort" : "commit";
          x.know[i] = x.dec; return N(i) + " has " + (x.dec === "commit" ? "three yes votes and proposes “commit”." : missing ? "waited too long for a vote and proposes “abort”." : "seen a no and proposes “abort”.") + " The consensus vote settles on " + x.dec + ".";
        }
        x.know[i] = x.dec; return N(i) + " asks the consensus vote, and learns: " + x.dec + ".";
      },
      show: (x) => [["Votes", x.votes.map((v) => v || "?").join(", ")], ["Settled on", x.dec || "open"]], end: (x) => (x.dec === "commit" ? "All yes, so all commit." : "One no, or one silence, and all of them abort. Nobody is left half done.") },
    { id: "ac-one", name: "Atomic commit → one value", goal: "You only have crash-safe transactions over three registers. Each owl tries to fill all three in one transaction.", tools: "regs",
      init: () => ({ regs: null, know: [null, null, null] }), next: (x, i) => (x.know[i] ? null : "transaction: fill with " + trio[i]),
      act(x, i) { if (!x.regs) { x.regs = trio[i]; x.know[i] = trio[i]; return "Every register was empty, so every one votes yes. " + N(i) + "’s transaction commits, and “" + trio[i] + "” is the decision."; } x.know[i] = x.regs; return "The registers are taken, so they vote no and " + N(i) + "’s transaction aborts. It reads the winner, “" + x.regs + "”."; },
      show: (x) => [1, 2, 3].map((k) => ["Register " + k, x.regs || "empty"]), end: () => "The first transaction to commit is the decision. With one register down nobody could commit, so a real version asks only for a majority of them." },
  ];
  Moot.recipes = RECIPES;

  Moot.labs.workshop = function (rig) {
    let R = RECIPES[0]; let x; let up; let no; let lines;
    const sel = h("select", { "aria-label": "Recipe", onchange: () => { R = RECIPES[Number(sel.value)]; start(); } }, RECIPES.map((r, i) => h("option", { value: i, text: r.name.replace("→", "to") })));
    const goal = h("p", { class: "ask" }); const state = h("div", { class: "shelf" }); const owls = h("div", { class: "votes three" }); const out = outBox(); const log = h("ol", { class: "log" });
    rig.append(h("label", { class: "field" }, h("span", { text: "Recipe" }), sel), goal, state, owls, h("div", { class: "row" }, btn("Start this recipe again", () => start(), "quiet"), btn("Next recipe", () => { const i = (RECIPES.indexOf(R) + 1) % RECIPES.length; sel.value = i; R = RECIPES[i]; start(); }, "quiet")), out, log);
    function start() { x = R.init(); up = [true, true, true]; no = [false, false, false]; lines = []; log.replaceChildren(); say(out, "Tap an owl to let it take its next step.", ""); paint(); }
    function step(i) {
      const t = R.act(x, i, up, no); log.prepend(h("li", { text: t }));
      const finished = up.every((u, k) => !u || !R.next(x, k, no) );
      if (R.stuck && R.stuck(x, up)) say(out, "<strong>Stuck.</strong> " + esc(R.stuckText(x)), "bad");
      else if (finished) say(out, "<strong>Finished.</strong> " + esc(R.end(x)), "good");
      else say(out, esc(t), "");
      paint();
    }
    function paint() {
      goal.textContent = R.goal;
      state.replaceChildren(...R.show(x).map((k) => h("p", null, h("span", { text: k[0] }), h("strong", { text: String(k[1]) }))));
      owls.replaceChildren(...[0, 1, 2].map((i) => {
        const nx = R.next(x, i, no); const know = x.know[i];
        return h("div", { class: "voter work" + (up[i] ? "" : " out") }, h("span", { class: "bird", html: Moot.art.owl(i, { asleep: !up[i] }) }), h("span", { class: "vname", text: N(i) }), h("span", { class: "vsaid", text: know !== null ? "has " + know : "undecided" }),
          h("button", { type: "button", class: "btn", disabled: !up[i] || !nx, onclick: () => step(i), text: up[i] ? nx || "done" : "asleep" }),
          h("button", { type: "button", class: "btn quiet", onclick: () => { up[i] = !up[i]; if (R.stuck && R.stuck(x, up)) say(out, "<strong>Stuck.</strong> " + esc(R.stuckText(x)), "bad"); else say(out, N(i) + (up[i] ? " wakes and remembers where it was." : " falls asleep."), ""); paint(); }, text: up[i] ? "Put to sleep" : "Wake" }),
          R.veto ? toggle({ label: "votes no", value: no[i], onchange: (v) => { no[i] = v; paint(); } }) : null);
      }));
    }
    start();
  };

  /* ---------- the forest: a Raft-style cluster you can break ---------- */
  function forest(rig, cfg) {
    const R = new Moot.Raft({ seed: cfg.seed || 11 });
    let running = false; let speed = 1; let picked = 0; let written = 0; let lastSeq = 0; let stroke = null;
    const done = {}; const flags = {};
    const F = { R, flags };
    const box = h("div", { class: "forest" }); const svg = s("svg", { role: "group", "aria-label": "Five owls joined by links. Draw a line to cut links." }); box.append(svg);
    const play = btn("Play", () => { running = !running; play.textContent = running ? "Pause" : "Play"; if (running) L.start(); else L.stop(); });
    const step = btn("Step", () => { advance(300); }, "quiet");
    const mend = btn("Mend all links", () => { R.cut.clear(); note("Every link is mended."); F.mended = true; draw(); }, "quiet");
    const out = outBox(); const feed = h("ol", { class: "log feed" });
    const chosen = h("div", { class: "chosen" });
    const tasks = h("ol", { class: "goals tasks" });
    const logs = cfg.logs ? h("div", { class: "logs", role: "group", "aria-label": "Logs" }) : null;
    const client = cfg.logs ? h("div", { class: "row client" }, btn("Write through the leader", () => write()), btn("Read from the leader", () => read(), "quiet")) : null;
    const rules = cfg.logs ? h("div", { class: "row tools" }, toggle({ label: "Voters refuse a candidate with a shorter log", value: true, onchange: (v) => { R.opt.checkLog = v; note(v ? "Voters check logs again." : "Voters no longer check. Any owl may win."); } }), toggle({ label: "Leader checks with a majority before a read", value: true, onchange: (v) => { R.opt.quorumReads = v; note(v ? "Reads need a majority again." : "Leaders now answer reads from memory."); } })) : null;
    rig.append(h("div", { class: "forest-grid" + (cfg.logs ? " with-logs" : "") },
      h("div", { class: "forest-main" }, h("div", { class: "row" }, play, step, mend, slider({ label: "Speed", min: 0.5, max: 3, step: 0.5, value: 1, show: (v) => v + "×", onchange: (v) => { speed = v; } })), box, chosen, client, out),
      h("div", { class: "forest-side" }, logs, rules, h("h4", { text: "Tasks" }), tasks, h("h4", { text: "What happened" }), feed)));
    const note = (t, tone) => say(out, esc(t), tone || "");

    const TXT = {
      campaign: (e) => N(e.who) + " heard nothing for too long and stands in term " + e.term + ".",
      vote: (e) => (e.grant ? N(e.who) + " votes for " + N(e.to) + " in term " + e.term + "." : N(e.who) + " refuses " + N(e.to) + ": " + { old: "that term is over", spent: "its vote for this term is used", behind: "that log is behind its own" }[e.why] + "."),
      leader: (e) => N(e.who) + " wins term " + e.term + " with " + e.votes + " votes.", stepdown: (e) => N(e.who) + " hears of term " + e.term + " and steps down.",
      crash: (e) => N(e.who) + " falls asleep" + (e.was === "leader" ? ". It was leading." : "."), wake: (e) => N(e.who) + " wakes, with its log and term intact.",
      append: (e) => N(e.who) + " adds “" + e.val + "” to its own log. Not confirmed yet.", commit: (e) => "“" + e.val + "” is on a majority. Confirmed, and the client hears “done”.",
      erase: (e) => N(e.who) + " erases " + e.vals.map((v) => "“" + v + "”").join(", ") + ", which the new leader never had.", lost: (e) => "Disaster: “" + e.val + "” was confirmed, and it has been overwritten.",
      read: (e) => N(e.who) + " answers a read: " + (e.val === null ? "nothing yet" : "“" + e.val + "”") + (e.stale ? ". That is old. A newer value was confirmed elsewhere." : "."),
      readfail: (e) => ({ noquorum: N(e.who) + " cannot reach a majority, so it refuses to answer the read.", deposed: N(e.who) + " was replaced before it could answer the read.", notleader: N(e.who) + " is not leading, so it sends the reader away.", asleep: N(e.who) + " is asleep and does not answer." }[e.why]),
      refuse: (e) => N(e.who) + (e.why === "asleep" ? " is asleep." : " is not leading, so it sends the writer to " + (e.leader === null ? "whoever leads" : N(e.leader)) + "."),
    };
    const bad = { lost: 1, crash: 1, erase: 1 };
    function events() {
      const fresh = R.events.filter((e) => e.n > lastSeq); if (!fresh.length) return;
      lastSeq = fresh[fresh.length - 1].n;
      fresh.forEach((e) => { if (!TXT[e.kind]) return; feed.prepend(h("li", { class: bad[e.kind] || e.stale ? "bad" : e.kind === "leader" || e.kind === "commit" ? "good" : "", text: TXT[e.kind](e) })); });
      while (feed.children.length > 9) feed.lastChild.remove();
      const big = fresh.filter((e) => ["leader", "commit", "lost", "erase", "read", "readfail", "refuse", "stepdown"].includes(e.kind)).pop();
      if (big) note(TXT[big.kind](big), big.kind === "lost" || big.stale ? "bad" : big.kind === "leader" || big.kind === "commit" ? "good" : "");
      cfg.tasks.forEach((t, i) => { if (!done[i] && fresh.some((e) => t.on && t.on(e, F))) finish(i); });
    }
    function finish(i) { done[i] = true; drawTasks(); }
    function drawTasks() { const cur = cfg.tasks.findIndex((t, i) => !done[i]); tasks.replaceChildren(...cfg.tasks.map((t, i) => h("li", { class: done[i] ? "done" : i === cur ? "now" : "" }, h("span", { text: t.t }), done[i] ? h("em", { text: " " + t.why }) : i === cur && t.help ? h("em", { text: " " + t.help }) : null))); }
    function advance(ms) { R.step(ms); events(); cfg.tasks.forEach((t, i) => { if (!done[i] && t.when && t.when(R, F)) finish(i); }); draw(); }
    const L = loop(box, (dt) => advance(dt * speed));

    const newest = () => R.leaderIds().sort((a, b) => R.nodes[b].term - R.nodes[a].term)[0];
    function write(id) {
      const to = id === undefined ? newest() : id;
      if (to === undefined) { note("Nobody leads, so the write has nowhere to go. The client gets an error.", "bad"); return; }
      written += 1; R.write(to, "n" + written); if (id !== undefined && R.nodes[to].role === "leader" && to !== newest()) F.oldWrite = true; events(); draw();
    }
    function read(id) { const to = id === undefined ? newest() : id; if (to === undefined) { note("Nobody leads, so nobody can give a fresh answer.", "bad"); return; } R.read(to); events(); draw(); if (!running) note("The leader has asked the others. Press Play or Step to hear the answer."); }

    let W = 0; let P = [];
    resized(box, (w) => { W = w; draw(true); });
    const size = () => { const land = W > 560; const H = land ? Math.min(430, Math.max(300, W * 0.56)) : Math.max(330, W * 0.98); return [W, H, land]; };
    function draw(full) {
      if (!W) return;
      const [w, H] = size(); const rx = Math.min(w / 2 - 52, 250); const ry = H / 2 - 62; const cx = w / 2; const cy = H / 2 + 10;
      P = R.nodes.map((n, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
      if (full || !F.built) build(w, H);
      R.nodes.forEach((n, i) => {
        const g = F.nodes[i]; const key = [n.up, n.role, picked === i].join();
        if (g.key !== key) { g.key = key; g.art.innerHTML = Moot.art.owl(i, { asleep: !n.up, leader: n.up && n.role === "leader" }); g.node.classList.toggle("lead", n.up && n.role === "leader"); g.node.classList.toggle("cand", n.up && n.role === "candidate"); g.node.classList.toggle("out", !n.up); g.node.classList.toggle("picked", picked === i); }
        const st = !n.up ? "asleep" : n.role === "leader" ? "leads term " + n.term : n.role === "candidate" ? "stands, " + n.votes.size + (n.votes.size === 1 ? " vote" : " votes") : "term " + n.term;
        if (g.st !== st) { g.st = st; g.cap.textContent = st; g.node.setAttribute("aria-label", N(i) + ", " + st + ". Choose for actions."); }
        const left = !n.up || n.role === "leader" ? 0 : Math.max(0, Math.min(1, (n.deadline - R.now) / R.opt.tmax));
        g.ring.setAttribute("stroke-dashoffset", (163 * (1 - left)).toFixed(1));
      });
      Object.keys(F.links).forEach((k) => { const c = R.cut.has(k); if (F.links[k].c !== c) { F.links[k].c = c; F.links[k].node.classList.toggle("cut", c); } });
      const seen = new Set();
      R.msgs.slice(-60).forEach((m) => {
        seen.add(m.id); let d = F.msgs.get(m.id);
        if (!d) { const kind = m.type === "ask" ? "ask" : m.type === "answer" ? (m.grant ? "yes" : "no") : m.type === "append" ? (m.entries.some((e) => e.val !== null) ? "cargo" : "beat") : "ack"; d = s("path", { class: "msg " + kind, d: { ask: "M-8 -8H8V8H-8Z", yes: "M0 -9L9 0L0 9L-9 0Z", no: "M-7 -7L7 7M7 -7L-7 7", cargo: "M-9 -6H9V6H-9Z", beat: "M0 -5A5 5 0 1 0 .1 -5Z", ack: "M0 -3A3 3 0 1 0 .1 -3Z" }[kind] }); F.layer.append(d); F.msgs.set(m.id, d); }
        const u = Math.max(0, Math.min(1, (R.now - m.sent) / (m.at - m.sent))); const a = P[m.from]; const b = P[m.to];
        d.setAttribute("transform", "translate(" + (a[0] + (b[0] - a[0]) * (0.14 + u * 0.72)).toFixed(1) + " " + (a[1] + (b[1] - a[1]) * (0.14 + u * 0.72)).toFixed(1) + ")");
      });
      F.msgs.forEach((d, id) => { if (!seen.has(id)) { d.remove(); F.msgs.delete(id); } });
      drawChosen(); if (logs) drawLogs();
    }
    function build(w, H) {
      F.built = true; F.links = {}; F.msgs = new Map();
      svg.setAttribute("viewBox", "0 0 " + w + " " + H); svg.setAttribute("height", H); svg.replaceChildren();
      for (let a = 0; a < 5; a += 1) for (let b = a + 1; b < 5; b += 1) { const p = P[a]; const q = P[b]; const mx = (p[0] + q[0]) / 2; const my = (p[1] + q[1]) / 2; const g = s("g", { class: "tie" }, s("path", { d: "M" + p.join(" ") + "L" + q.join(" ") }), s("path", { class: "snip", d: "M" + (mx - 8) + " " + (my - 8) + "l16 16m0 -16l-16 16" })); svg.append(g); F.links[a + "-" + b] = { node: g, c: false }; }
      F.layer = s("g"); svg.append(F.layer);
      F.nodes = R.nodes.map((n, i) => {
        const p = P[i]; const art = s("g", { class: "art" });
        const holder = s("svg", { x: p[0] - 30, y: p[1] - 42, width: 60, height: 75, viewBox: "0 0 120 150" }, art);
        const ring = s("circle", { class: "ring", cx: p[0], cy: p[1] - 4, r: 40, pathLength: 163, "stroke-dasharray": "163", transform: "rotate(-90 " + p[0] + " " + (p[1] - 4) + ")" });
        const cap = s("text", { x: p[0], y: p[1] + 52, "text-anchor": "middle" });
        const node = s("g", { class: "perched", tabindex: 0, role: "button", "data-owl": i }, s("circle", { class: "disc", cx: p[0], cy: p[1] - 4, r: 40 }), ring, holder, s("text", { class: "who", x: p[0], y: p[1] + 38, "text-anchor": "middle", text: "" }), cap);
        svg.append(node); return { node, art, ring, cap, key: "", st: "" };
      });
      F.stroke = s("path", { class: "slash", d: "" }); svg.append(F.stroke);
    }
    /* draw a cut: every link the stroke crosses is broken */
    const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    const pt = (e) => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    svg.addEventListener("pointerdown", (e) => { if (e.button) return; const g = e.target.closest("[data-owl]"); stroke = { pts: [pt(e)], owl: g ? Number(g.dataset.owl) : null, hit: 0 }; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener("pointermove", (e) => {
      if (!stroke) return; const p = pt(e); const last = stroke.pts[stroke.pts.length - 1]; if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 5) return;
      stroke.pts.push(p); F.stroke.setAttribute("d", "M" + stroke.pts.map((q) => q[0].toFixed(0) + " " + q[1].toFixed(0)).join("L"));
      if (stroke.pts.length < 3) return;
      /* a stroke counts from its third point, and then its opening segment counts too */
      const segs = stroke.pts.length === 3 ? [[stroke.pts[0], last], [last, p]] : [[last, p]];
      Object.keys(F.links).forEach((k) => { const [a, b] = k.split("-").map(Number); if (!R.cut.has(k) && segs.some((g) => cross(g[0], g[1], P[a], P[b]))) { R.cut.add(k); stroke.hit += 1; } }); draw();
    });
    const lift = () => {
      if (!stroke) return; const st = stroke; stroke = null; F.stroke.setAttribute("d", "");
      if (st.pts.length < 3) { if (st.owl !== null) { picked = st.owl; draw(); } return; }
      if (st.hit) describeCut(); draw();
    };
    svg.addEventListener("pointerup", lift); svg.addEventListener("pointercancel", lift);
    svg.addEventListener("keydown", (e) => { const g = e.target.closest("[data-owl]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); picked = Number(g.dataset.owl); draw(); } });
    function describeCut() { const g = R.groups(); note(g.length > 1 ? "The forest is split: " + g.map((x) => x.map(N).join(", ")).join(" | ") + ". A group needs three to elect or confirm." : "Some links are cut, but every owl can still be reached somehow.", g.length > 1 ? "bad" : ""); F.wasCut = true; }
    const act = h("div", { class: "row" }); const actTitle = h("p"); chosen.append(actTitle, act);
    const bSleep = btn("", () => { const n = R.nodes[picked]; if (n.up) R.crash(picked); else R.restart(picked); events(); draw(); }, "berry");
    const bCut = btn("", () => { const ks = Object.keys(F.links).filter((k) => k.split("-").map(Number).includes(picked)); const all = ks.every((k) => R.cut.has(k)); ks.forEach((k) => (all ? R.cut.delete(k) : R.cut.add(k))); if (!all) describeCut(); else note(N(picked) + " is back in touch."); draw(); }, "quiet");
    const bRun = btn("Stand for election now", () => { R.impatient(picked); events(); draw(); if (!running) note(N(picked) + " stands. Press Play or Step to deliver the letters."); }, "quiet");
    act.append(bSleep, bCut, bRun);
    let bW; let bR;
    if (cfg.logs) { bW = btn("Write to this owl", () => write(picked), "quiet"); bR = btn("Read from this owl", () => read(picked), "quiet"); act.append(bW, bR); }
    function drawChosen() {
      const n = R.nodes[picked]; actTitle.textContent = N(picked) + (n.up ? n.role === "leader" ? " believes it leads term " + n.term + "." : " is in term " + n.term + "." : " is asleep."); bSleep.textContent = n.up ? "Put to sleep" : "Wake"; const ks = Object.keys(F.links).filter((k) => k.split("-").map(Number).includes(picked)); bCut.textContent = ks.every((k) => R.cut.has(k)) ? "Reconnect it" : "Cut it off"; bRun.disabled = !n.up || n.role === "leader";
    }
    function drawLogs() {
      const longest = Math.max(...R.nodes.map((n) => n.log.length), 1); const room = Math.max(5, Math.floor((logs.clientWidth - 74) / 38)); const from = Math.max(0, longest - room);
      const key = JSON.stringify([from, R.nodes.map((n) => [n.up, n.role, n.commit, n.log.slice(from).map((e) => e.term + ":" + e.val)])]); if (F.lk === key) return; F.lk = key;
      logs.replaceChildren(...R.nodes.map((n, i) => h("div", { class: "logrow" + (n.up ? "" : " out") }, h("span", { class: "lname" }, h("i", { style: "background:" + OWLS[i].fill, text: OWLS[i].mark }), n.up && n.role === "leader" ? h("b", { text: "leads" }) : null), h("span", { class: "entries", role: "img", "aria-label": N(i) + "’s log: " + (n.log.map((e, k) => (e.val || "blank") + (k < n.commit ? " confirmed" : " proposed")).join(", ") || "empty") }, from ? h("span", { class: "more", text: "+" + from }) : null, n.log.slice(from).map((e, k) => h("span", { class: "entry t" + (e.term % 4) + (k + from < n.commit ? " firm" : "") + (e.val === null ? " blank" : "") }, h("b", { text: e.val || "" }), h("small", { text: "t" + e.term })))))));
    }
    drawTasks(); note(cfg.hello);
    return F;
  }

  Moot.labs.elect = function (rig) {
    forest(rig, { seed: 11, hello: "Press Play. The ring round each owl is its patience, running out.", tasks: [
      { t: "Watch the first election", why: "Three votes of five were enough.", help: "Press Play.", on: (e) => e.kind === "leader" },
      { t: "Put the leader to sleep and get a new one", why: "Nobody had to press a failover button.", help: "Tap the crowned owl, then “Put to sleep”.", on: (e, F) => { if (e.kind === "crash" && e.was === "leader") F.flags.down = true; return e.kind === "leader" && F.flags.down; } },
      { t: "Get two leaders at once, in different terms", why: "Allowed. Only the newer one can do anything.", help: "Wake everyone, then cut the leader’s links with a stroke and wait.", when: (R) => new Set(R.leaderIds().map((i) => R.nodes[i].term)).size > 1 },
      { t: "Mend the links and watch the old leader give way", why: "It met a higher term.", help: "Press “Mend all links”.", on: (e, F) => e.kind === "stepdown" && F.mended },
      { t: "Leave the forest unable to elect anyone", why: "Two of five is not a majority. The owls keep trying, and none wins.", help: "Put three owls to sleep, the leader among them, and wait for a failed attempt.", when: (R) => R.nodes.filter((n) => n.up).length < 3 && R.nodes.some((n) => n.up && n.role === "candidate") && !R.leaderIds().length },
    ] });
  };
  Moot.labs.log = function (rig) {
    const F = forest(rig, { seed: 23, logs: true, hello: "Press Play, wait for a leader, then write something.", tasks: [
      { t: "Get one entry confirmed", why: "Three copies, then “done”.", help: "Press Play, then “Write through the leader”.", on: (e) => e.kind === "commit" },
      { t: "Cut the leader off, then write to it", why: "It accepts the entry, but cannot confirm it.", help: "Tap the leader, “Cut it off”, then “Write to this owl”.", on: (e, X) => { if (e.kind !== "append") return false; const g = X.R.groups().find((q) => q.includes(e.who)); if (g.length < 3) { X.flags.minor = true; return true; } return false; } },
      { t: "Mend the forest and see the unconfirmed entry vanish", why: "Nobody was promised it. The confirmed entries stayed.", help: "Wait until the others have a new leader, then “Mend all links”.", on: (e, X) => e.kind === "erase" && X.flags.minor },
      { t: "Get an old answer from a leader that has been replaced", why: "It read from memory and did not know it had been replaced.", help: "Turn off the read check. Cut the leader off, wait for a new one, write to the new one, then tap the old leader and read.", on: (e) => e.kind === "read" && e.stale },
      { t: "Lose a confirmed entry", why: "That is what the log check prevents. This is unclean leader election.", help: "Turn off the log check. Put a follower to sleep and get a write confirmed without it. Put the leader to sleep. Pause, wake the first owl, make it stand for election, and press Play.", on: (e) => e.kind === "lost" },
    ] });
    Moot.lastForest = F;
  };
  Moot.forest = forest;

  /* ---------- size ---------- */
  Moot.labs.size = function (rig) {
    let n = 3; const seats = h("div", { class: "seats" }); const nums = h("div", { class: "nums" }); const bars = h("div", { class: "bars" }); const out = outBox();
    rig.append(slider({ label: "Voters", min: 1, max: 9, value: n, onchange: (v) => { n = v; draw(); } }), seats, nums, h("p", { class: "ask", text: "Typical time to confirm one write, by number of voters (replies average 20 ms and vary)" }), bars, out);
    const all = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => M.cluster(k, 20, 0.35)); const max = Math.max(...all.map((x) => x.p50));
    function draw() {
      const c = all[n - 1];
      seats.replaceChildren(...Array.from({ length: n }, (_, i) => h("span", { class: "seat" + (i >= n - c.survives ? " spare" : ""), html: Moot.art.owl(i % 5, { asleep: i >= n - c.survives }) }))); 
      nums.replaceChildren(h("p", null, h("strong", { text: String(c.quorum) }), " needed for a majority"), h("p", null, h("strong", { text: String(c.survives) }), c.survives === 1 ? " may fail" : " may fail"), h("p", null, h("strong", { text: String(c.copies) }), c.copies === 1 ? " copy sent per write" : " copies sent per write"));
      bars.replaceChildren(...all.map((x, i) => h("div", { class: "bar-row thin" + (i + 1 === n ? " here" : "") }, h("span", { class: "bar-l", text: String(i + 1) }), h("span", { class: "bar-track" }, h("span", { class: "bar-fill a", style: "transform:scaleX(" + (x.p50 / max).toFixed(3) + ")" })), h("strong", { text: Math.round(x.p50) + " ms" }))));
      say(out, n === 1 ? "Fast, and gone with one machine." : n === 2 ? "Worse than one: both must be up, so either failure stops you." : n % 2 === 0 ? "An even number. " + n + " voters survive no more failures than " + (n - 1) + ", and need one more reply for each write." : n === 3 ? "The usual small choice. You can lose one machine." : n === 5 ? "Common in production. You can lose one while another is down for maintenance." : "This rarely pays off. Consider observers that do not vote.", n % 2 === 0 ? "bad" : "good");
    }
    draw();
  };

  /* ---------- patience ---------- */
  Moot.labs.patience = function (rig) {
    const o = { beat: 100, delay: 20, jitter: 0.6, timeout: 160, n: 5 }; const T = [120, 160, 220, 300, 450, 700, 1000, 1500, 2500, 5000, 10000, 30000];
    const nums = h("div", { class: "nums" }); const out = outBox(); const bars = h("div", { class: "bars" });
    rig.append(h("div", { class: "row tools" }, slider({ label: "Election timeout", min: 0, max: T.length - 1, value: 1, show: (v) => (T[v] < 1000 ? T[v] + " ms" : T[v] / 1000 + " s"), onchange: (v) => { o.timeout = T[v]; draw(); } }), pick({ label: "Network", value: "city", options: [["room", "same room"], ["city", "same city"], ["globe", "three continents"]], onchange: (v) => { Object.assign(o, { room: { delay: 1, jitter: 0.5 }, city: { delay: 20, jitter: 0.6 }, globe: { delay: 110, jitter: 1 } }[v]); draw(); } })), nums, bars, out);
    function draw() {
      const r = M.timeouts(o); const f = r.perHour; const show = f >= 100 ? Math.round(f).toLocaleString("en") : f >= 1 ? Math.round(f) : f > 0 ? "about 1" : "none seen";
      nums.replaceChildren(h("p", null, h("strong", { text: String(show) }), " false alarms an hour"), h("p", null, h("strong", { text: r.recover < 1000 ? Math.round(r.recover) + " ms" : (r.recover / 1000).toFixed(1) + " s" }), " without a leader after a real crash"));
      const a = Math.min(1, Math.log10(1 + f) / 4.6); const b = Math.min(1, Math.log10(1 + r.recover / 50) / 3);
      bars.replaceChildren(...[["Needless elections", a, "b"], ["Slow recovery", b, "a"]].map((x) => h("div", { class: "bar-row nolabel" }, h("span", { class: "bar-l", text: x[0] }), h("span", { class: "bar-track" }, h("span", { class: "bar-fill " + x[2], style: "transform:scaleX(" + Math.max(0.006, x[1]).toFixed(3) + ")" })))));
      say(out, r.busy > 0.02 ? "Roughly " + Math.round(r.busy * 100) + "% of the hour goes on choosing leaders, though nobody has crashed." : f > 1 ? "Better, but still changing leaders for no reason." : r.recover > 4000 ? "Calm, but after a real crash every write waits for " + (r.recover / 1000).toFixed(0) + " seconds." : "A good setting: almost no false alarms, and a quick recovery.", r.busy > 0.02 || r.recover > 4000 ? "bad" : f > 1 ? "" : "good");
    }
    draw();
  };

  /* ---------- one dead link ---------- */
  Moot.labs.bounce = function (rig) {
    let seed = 4; let kind = "quiet"; const box = h("div", { class: "ribbons" }); const out = outBox();
    rig.append(pick({ label: "What is wrong tonight", wide: true, value: kind, options: [["quiet", "one dead link, nothing to write"], ["busy", "one owl hangs by a single link, busy night"]], onchange: (v) => { kind = v; draw(); } }), box, out, h("div", { class: "row" }, btn("Try another minute", () => { seed += 1; draw(); }, "quiet")));
    function draw() {
      const runs = [M.flaky(false, seed, kind), M.flaky(true, seed, kind)]; const a = runs[0]; const [l, far] = a.pair;
      const facts = (r) => r.changes + (r.changes === 1 ? " change" : " changes") + " of leader, " + (r.down ? r.down + " s with no leader" : "never without one") + (r.sent ? ", " + r.stored + " of " + r.sent + " writes stored" : "");
      const ribbon = (r, i) => {
        let x = 0; const kids = r.runs.map((q) => { const e = x; x += q.len; return q.who < 0 ? null : s("rect", { x: e, y: 0, width: q.len, height: 10, fill: OWLS[q.who].fill }); }).filter(Boolean);
        return h("div", { class: "ribbon" }, h("p", null, h("strong", { text: i ? "With a pre-vote" : "Without a pre-vote" }), h("br"), facts(r)), s("svg", { class: "rib", viewBox: "0 0 120 10", preserveAspectRatio: "none", role: "img", "aria-label": (i ? "With" : "Without") + " a pre-vote: " + facts(r) }, ...kids));
      };
      const names = h("p", { class: "keys" }, ...a.who.map((w) => h("span", null, h("i", { style: "background:" + OWLS[w].fill }), N(w))));
      box.replaceChildren(...runs.map(ribbon), names, h("p", { class: "hint", text: "One minute from left to right. The colour shows who leads; a dark gap means nobody does. " + (kind === "quiet" ? "The dead link is between " + N(l) + " and " + N(far) + "." : N(far) + " can reach only " + N(a.friend) + ".") }));
      const last = a.runs[a.runs.length - 1];
      say(out, kind === "quiet"
        ? N(l) + " and " + N(far) + " cannot hear each other, so whichever one is not leading thinks the leader is dead. It stands in a higher term, its log is as good as anyone’s, and it wins. Then the other does the same. With a pre-vote the three in the middle answer that they can hear a leader, and nothing happens."
        : N(far) + " hears no leader, so it keeps raising the term. Its log is too far behind to win, but each new term reaches the others through " + N(a.friend) + " and forces a healthy leader to resign. " + (last.who === a.friend ? "It ended only when " + N(a.friend) + ", the one owl " + N(far) + " can hear, happened to win." : "It was still going on when the minute ended."), "bad");
    }
    draw();
  };
})();
