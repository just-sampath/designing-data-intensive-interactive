/* Labs for the first part: lagging keepers, cache refill race, replication styles, quorums, partitions, latency. */
(function () {
  "use strict";
  const Moot = window.Moot;
  const { h, s, btn, say, outBox, slider, pick, toggle, loop, timeline, resized, esc } = Moot.ui;
  const M = Moot.models;
  const OWLS = Moot.art.OWLS;
  const TREES = ["the oak", "the ash", "the elm", "the yew", "the birch", "the rowan", "the holly", "the alder"];

  /* ---------- three keepers ---------- */
  Moot.labs.keepers = function (rig) {
    let lag = 4; let strong = false;
    let v = 0; let seen = 0; let seams = 0; let clock = 0;
    const flights = [];
    const who = [0, 2, 3];
    const have = [0, 0, 0];
    const cards = who.map((o, i) => {
      const note = h("p", { class: "note" });
      const fly = h("div", { class: "flight", "aria-hidden": "true" }, h("span"));
      return { note, fly, node: h("div", { class: "keeper" + (i ? "" : " main") }, h("div", { class: "keeper-owl", html: Moot.art.owl(o) }), h("p", { class: "keeper-name", text: OWLS[o].name + (i ? ", copy" : ", main notice") }), note, fly, btn("Ask " + OWLS[o].name, () => ask(i), "quiet")) };
    });
    const out = outBox();
    const log = h("ol", { class: "log" });
    const tally = h("p", { class: "tally" });
    const move = btn("Move the moot", () => {
      v += 1; have[0] = v; seen = Math.max(seen, v);
      [1, 2].forEach((i) => flights.push({ i, v, at: clock, due: clock + lag * 1000 * (i === 1 ? 1 : 0.7) }));
      paint();
      say(out, "Bracken’s notice now says <strong>" + TREES[v % 8] + "</strong>, and the write is confirmed. Copies will hear in up to " + lag + " s.", "");
      add("You moved the moot to " + TREES[v % 8] + ". Confirmed.");
      L.start();
    });
    function add(t, bad) { log.prepend(h("li", { class: bad ? "bad" : "", text: t })); while (log.children.length > 5) log.lastChild.remove(); }
    function ask(i) {
      const val = strong ? have[0] : have[i];
      const name = OWLS[who[i]].name;
      const old = val < seen;
      if (old) seams += 1;
      const tail = strong && i ? " " + name + " flew to Bracken to check first." : "";
      say(out, name + " says: <strong>" + TREES[val % 8] + "</strong>." + (old ? " But " + TREES[seen % 8] + " had already been confirmed or seen. You caught the copies disagreeing." : " That is the newest answer anyone has seen.") + tail, old ? "bad" : "good");
      add(name + " answered " + TREES[val % 8] + (old ? ". Older than an answer you already had." : "."), old);
      seen = Math.max(seen, val);
      paint();
    }
    function paint() {
      cards.forEach((c, i) => { c.note.textContent = "Tonight at " + TREES[have[i] % 8]; c.node.classList.toggle("behind", have[i] < have[0]); });
      tally.textContent = "Times you caught an old answer: " + seams;
    }
    const L = loop(rig, (dt) => {
      clock += dt;
      for (let k = flights.length - 1; k >= 0; k -= 1) if (flights[k].due <= clock) { have[flights[k].i] = Math.max(have[flights[k].i], flights[k].v); flights.splice(k, 1); paint(); }
      [1, 2].forEach((i) => {
        const x = flights.filter((q) => q.i === i).pop();
        const bar = cards[i].fly;
        bar.classList.toggle("on", !!x);
        if (x) bar.firstChild.style.transform = "scaleX(" + Math.min(1, (clock - x.at) / (x.due - x.at)).toFixed(3) + ")";
      });
      if (!flights.length) L.stop();
    });
    rig.append(h("div", { class: "row tools" }, move, slider({ label: "Slowest copy hears after", min: 1, max: 10, value: lag, show: (x) => x + " s", onchange: (x) => { lag = x; } }), toggle({ label: "Act like one copy", value: false, onchange: (x) => { strong = x; say(out, x ? "Now a copy checks with Bracken before it answers. Every answer is one flight slower." : "Any keeper answers from its own notice.", ""); } })), h("div", { class: "keepers" }, cards.map((c) => c.node)), out, tally, log);
    paint();
  };

  /* ---------- a cache refill racing the replica ---------- */
  Moot.labs.race = function (rig) {
    const o = { lag: 25, gap: 40, fix: "none", seed: 3, pages: 200 };
    const box = h("div", { class: "strip" });
    const svg = s("svg", { role: "img" });
    box.append(svg);
    const out = outBox();
    const nums = h("div", { class: "nums" });
    const lagS = slider({ label: "Typical replica lag", min: 2, max: 150, value: o.lag, show: (x) => x + " ms", onchange: (x) => { o.lag = x; draw(); } });
    rig.append(h("div", { class: "row tools" }, lagS, slider({ label: "Next visitor arrives after", min: 5, max: 150, value: o.gap, show: (x) => x + " ms", onchange: (x) => { o.gap = x; draw(); } })),
      pick({ label: "What the service does", wide: true, value: "none", options: [["none", "deletes the key once"], ["again", "deletes it again after 100 ms"], ["leader", "refills from the main database"], ["token", "rejects rows older than the change"]], onchange: (x) => { o.fix = x; draw(); } }), box, nums, out, h("div", { class: "row" }, btn("Another two hundred", () => { o.seed += 1; draw(); }, "quiet")));
    let W = 0;
    resized(box, (w) => { W = w; draw(); });
    function draw() {
      if (!W) return;
      const res = M.refill(o);
      const cols = W < 560 ? 17 : 31;
      const range = 160; /* ms either side of zero */
      const bins = Array.from({ length: cols }, () => []);
      res.dots.forEach((d) => { const m = o.fix === "leader" || o.fix === "token" ? Math.max(1, d.margin) : d.margin; bins[Math.max(0, Math.min(cols - 1, Math.floor(((m + range) / (2 * range)) * cols)))].push(d); });
      const top = Math.max(...bins.map((b) => b.length));
      const H = 190; const cw = (W - 8) / cols; const zero = 4 + cw * (cols / 2);
      const uh = Math.min(9, (H - 50) / top);
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
      svg.replaceChildren(s("path", { class: "lane", d: "M0 " + (H - 26) + "H" + W }), s("path", { class: "zero", d: "M" + zero + " 6V" + (H - 20) }),
        s("text", { x: 4, y: H - 7, text: W < 560 ? "refilled too early" : "refilled before the replica was ready" }), s("text", { x: W - 4, y: H - 7, "text-anchor": "end", text: W < 560 ? "replica ready" : "replica was ready in time" }));
      let good = ""; let bad = "";
      bins.forEach((b, i) => b.sort((p, q) => p.stale - q.stale).forEach((d, k) => {
        const x = 4 + i * cw + 1.5; const y = H - 29 - (k + 1) * uh; const w = cw - 3; const hh = Math.max(1.6, uh - 1.6);
        if (d.stale) bad += "M" + x + " " + y + "h" + w + "v" + hh + "h" + -w + "Z"; else good += "M" + x + " " + y + "h" + w + "v" + hh + "h" + -w + "Z";
      }));
      svg.append(s("path", { class: "fill-good", d: good || "M0 0" }), s("path", { class: "fill-bad", d: bad || "M0 0" }));
      svg.setAttribute("aria-label", res.stale + " of 200 pages are stuck on the old price");
      nums.replaceChildren(h("p", null, h("strong", { text: String(res.stale) }), " of 200 pages stuck on the old price"), h("p", null, h("strong", { text: Math.round(res.wait) + " ms" }), " extra wait for the average refill"));
      const t = { none: res.stale ? "In " + res.stale + " cases the next visitor came before the replica had the change. The old price went back into the cache and stays until the key expires." : "No failures this time. That is luck, not a guarantee. Raise the lag.",
        again: "The second delete clears up after most early visitors" + (res.brief ? " (" + res.brief + " pages were wrong only for a moment)" : "") + ". " + (res.stale ? "But " + res.stale + " replicas were still behind when the second refill came, because lag has no upper limit." : "None got past it at this lag. Raise the lag and some will."),
        leader: "The main database has the change already, so the refill is right, as long as it really is still the main one. Each refill travels further, and one node gets all of them.",
        token: "The delete leaves a note behind: “version 12 or newer”. A refill that found an older row waits and tries again. Correct, and it waits only when it must, but you had to build it, and it covers only this cache." }[o.fix];
      say(out, t, res.stale ? "bad" : "good");
    }
  };

  /* ---------- quick two-way sorting used by several labs ---------- */
  function sorter(rig, items, a, b, done) {
    let right = 0; let answered = 0;
    const score = h("p", { class: "tally", "aria-live": "polite" });
    const list = h("ul", { class: "sort" });
    items.forEach((it) => {
      const out = outBox();
      const li = h("li", null, h("p", { class: "sort-t", text: it.t }));
      const row = h("div", { class: "row" });
      const choose = (v, me) => {
        const ok = v === it.a;
        answered += 1; if (ok) right += 1;
        row.querySelectorAll("button").forEach((x) => { x.disabled = true; });
        me.setAttribute("aria-pressed", "true");
        li.classList.add(ok ? "right" : "wrong");
        say(out, "<strong>" + (ok ? "Yes." : "Not this one.") + "</strong> " + it.why, ok ? "good" : "bad");
        score.textContent = right + " of " + answered + " so far" + (answered === items.length ? ". " + done(right) : "");
      };
      const ba = btn(a, () => choose(true, ba), "quiet"); const bb = btn(b, () => choose(false, bb), "quiet");
      row.append(ba, bb); li.append(row, out); list.append(li);
    });
    rig.append(list, score);
  }

  Moot.labs.sorter = function (rig) {
    sorter(rig, [
      { t: "Redeem a voucher code that works once", a: true, why: "One code, one use. Two tills must not both be told yes." },
      { t: "Show how many people liked a post", a: false, why: "Being a few likes behind harms nobody." },
      { t: "Decide which server runs the nightly invoices", a: true, why: "It is a lock. Two holders means two sets of invoices." },
      { t: "Check that every order points to a real product", a: false, why: "A foreign key can be enforced without a single fresh global answer." },
      { t: "Rent out the only cargo bike, no cancellations", a: true, why: "A hard limit with no way back needs one current count." },
      { t: "Promise same-day bike repairs, lending a bike if the day runs over", a: false, why: "The workshop has already agreed what to do when it promises too much, so a looser check is enough." },
    ], "Must be fresh", "May be old", (n) => (n === 6 ? "All six. You can already argue this in a design review." : "Look again at the ones you missed: is the harm reversible?"));
  };
  Moot.labs.designs = function (rig) {
    sorter(rig, [
      { t: "Leaderless: clients write to and read from several copies directly", a: false, why: "Assume not, even if every request reaches a majority. The next two tables show how it fails." },
      { t: "Single leader: all writes go to one node, which copies them to the rest", a: true, why: "If reads go to the leader as well, and you are certain it still is the leader. A replaced leader that keeps answering spoils it, and a failover to a copy that lagged can lose confirmed writes." },
      { t: "Multi-leader: several nodes accept writes and swap them later", a: false, why: "Two nodes can accept clashing writes at the same moment. There was never one apparent copy." },
      { t: "Consensus: the copies elect a leader by vote, and a majority must approve every write", a: true, why: "It is built to prevent two leaders. Two leaders cannot both get a majority, and that is the whole defence. It covers writes. A read that skips the majority can still come from a leader that was replaced a moment ago." },
    ], "Yes, with care", "No", () => "Notice that both good answers send every write through one leader.");
  };
  Moot.labs.myths = function (rig) {
    sorter(rig, [
      { t: "You design a system by picking two of C, A and P.", a: false, why: "Partitions are faults. They arrive without asking, so P is not on the menu." },
      { t: "While the network is healthy, a system can be both linearizable and available.", a: true, why: "The choice only bites when messages stop getting through." },
      { t: "CAP tells you what happens when a server crashes.", a: false, why: "It is only about lost messages between living nodes. Crashes and slowness are out of scope." },
      { t: "Some good systems are neither CP nor AP.", a: true, why: "The definitions are narrow. Many designs offer something in between and suit their users well." },
      { t: "The C in CAP is the same as the C in ACID.", a: false, why: "In CAP it means linearizability. In ACID it means that your data obeys your own rules." },
    ], "True", "False", () => "Next time somebody says “CP database”, ask what it does at a cut-off replica.");
  };

  /* ---------- quorum race ---------- */
  Moot.labs.quorum = function (rig) {
    const o = { w: 3, arrive: [3, 6, 18, 11, 12], aStart: 6, aSet: [0, 1, 2], bSet: [2, 3, 4], repair: false };
    const names = [1, 2, 3, 4, 5].map((i) => "Copy " + i);
    const SP = 24; const GAP = 58; const TOP = 42;
    const box = h("div", { class: "timeline" });
    const svg = s("svg", { role: "group", "aria-label": "When the write reaches each copy" });
    box.append(svg);
    const T = timeline({ role: "img", label: "What the clients saw" });
    const out = outBox();
    const sets = [["012", "1, 2, 3"], ["234", "3, 4, 5"], ["024", "1, 3, 5"]];
    const toSet = (v) => v.split("").map(Number);
    rig.append(h("h4", { text: "Inside the store" }), box, h("div", { class: "row tools" },
      pick({ label: "First look asks copies", value: "012", options: sets, onchange: (v) => { o.aSet = toSet(v); draw(); } }),
      pick({ label: "Second look asks copies", value: "234", options: sets, onchange: (v) => { o.bSet = toSet(v); draw(); } }),
      slider({ label: "First look starts at", min: 0, max: 14, value: o.aStart, onchange: (v) => { o.aStart = v; draw(); } }),
      toggle({ label: "Repair lagging copies before answering", value: false, onchange: (v) => { o.repair = v; draw(); } })), h("h4", { text: "What the clients saw" }), T.wrap, out);
    let W = 0; let drag = null;
    const X = (t) => 74 + (t * (W - 92)) / SP;
    resized(box, (w) => { W = w; draw(); });
    svg.addEventListener("pointermove", (ev) => { if (drag === null) return; const r = svg.getBoundingClientRect(); o.arrive[drag] = Math.max(1, Math.min(22, Math.round(((ev.clientX - r.left - 74) * SP) / (W - 92)))); draw(); });
    const stop = () => { drag = null; };
    svg.addEventListener("pointerup", stop); svg.addEventListener("pointercancel", stop);
    svg.addEventListener("keydown", (ev) => {
      const g = ev.target.closest("[data-i]"); if (!g) return;
      const d = ev.key === "ArrowRight" || ev.key === "ArrowUp" ? 1 : ev.key === "ArrowLeft" || ev.key === "ArrowDown" ? -1 : 0;
      if (!d) return;
      ev.preventDefault(); const i = Number(g.dataset.i);
      o.arrive[i] = Math.max(1, Math.min(22, o.arrive[i] + d)); draw(); svg.querySelector('[data-i="' + i + '"]').focus({ preventScroll: true });
    });
    svg.addEventListener("pointerdown", (ev) => { const g = ev.target.closest("[data-i]"); if (!g) return; drag = Number(g.dataset.i); svg.setPointerCapture(ev.pointerId); });
    const list = (a) => a.slice(0, -1).join(", ") + (a.length > 1 ? " and " : "") + a[a.length - 1];
    function draw() {
      if (!W) return;
      const q = M.quorum(o);
      const H = TOP + GAP * 4 + 28;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("height", H);
      const kids = [];
      const probes = [];
      names.forEach((n, i) => {
        const y = TOP + i * GAP;
        kids.push(s("text", { x: 2, y: y + 5, text: n }), s("path", { class: "lane", d: "M70 " + y + "H" + (W - 6) }), s("path", { class: "has", d: "M" + X(o.arrive[i]) + " " + y + "H" + (W - 6) }));
        [[q.a, "1"], [q.b, "2"]].forEach((z) => {
          const hit = z[0].saw.find((k) => k.i === i);
          if (hit) probes.push(s("g", { class: "probe-owl" }, /* looks sit above the acorns, so dragging one never covers a label */
            s("path", { class: "look-tick", d: "M" + X(z[0].at) + " " + (y - 18) + "V" + (y + 6) }), s("circle", { cx: X(z[0].at), cy: y - 28, r: 10, fill: OWLS[1].fill }), s("text", { class: "mark", x: X(z[0].at), y: y - 23.5, "text-anchor": "middle", text: z[1] }), s("text", { x: X(z[0].at) + 14, y: y - 23, text: hit.val ? "new" : "old" })));
        });
        kids.push(s("g", { class: "acorn", "data-i": i, tabindex: 0, role: "slider", "aria-label": "Write reaches " + n, "aria-valuemin": 1, "aria-valuemax": 22, "aria-valuenow": o.arrive[i], transform: "translate(" + X(o.arrive[i]) + " " + y + ")" }, s("circle", { r: 22, class: "hit" }), s("path", { class: "nut", d: "M-9 -3C-10 9 -3 15 0 18C3 15 10 9 9 -3Z" }), s("path", { class: "cap", d: "M-12 -3C-12 -13 12 -13 12 -3ZM-1.5 -11V-17H2V-11Z" })));
      });
      /* keep focus while redrawing */
      const act = document.activeElement && svg.contains(document.activeElement) ? document.activeElement.dataset.i : null;
      svg.replaceChildren(...kids, ...probes);
      if (act) svg.querySelector('[data-i="' + act + '"]').focus({ preventScroll: true });
      const span = Math.max(24, q.b.end + 1, q.wEnd + 1);
      T.draw({ lanes: [0, 1].map((i) => ({ name: OWLS[i].name, fill: OWLS[i].fill })), span, gap: 48, bars: [
        { id: 1, lane: 0, s: 0, e: q.wEnd, label: "set new", tone: "t-write" },
        { id: 2, lane: 1, s: q.a.start, e: q.a.end, label: q.a.val ? "new" : "old", long: "saw " + (q.a.val ? "new" : "old"), tone: "t-read", hot: !q.verdict.ok },
        { id: 3, lane: 1, s: q.b.start, e: q.b.end, label: q.b.val ? "new" : "old", long: "saw " + (q.b.val ? "new" : "old"), tone: "t-read", hot: !q.verdict.ok }], points: q.verdict.order });
      const fixed = q.a.fixed.length ? " Before the first answer, Sorrel brought " + (q.a.fixed.length > 1 ? "copies " : "copy ") + list(q.a.fixed.map((i) => i + 1)) + " up to date." : "";
      if (!q.verdict.ok) say(out, "<strong>Not linearizable.</strong> Sorrel saw the new value, looked again, and it was gone. Every request reached three copies of five, and 3 + 3 is more than 5.", "bad");
      else say(out, "<strong>Still fine.</strong> The first look saw " + (q.a.val ? "new" : "old") + ", the second saw " + (q.b.val ? "new" : "old") + "." + fixed + (o.repair ? "" : " Hint: the first look needs one early copy. The second must find only late ones."), "good");
    }
  };

  /* ---------- last write wins ---------- */
  Moot.labs.lww = function (rig) {
    let skew = 0;
    const gap = 40;
    const row = h("div", { class: "lww" });
    const out = outBox();
    rig.append(slider({ label: "Tansy’s clock is", min: -100, max: 60, step: 10, value: 0, show: (v) => (v === 0 ? "exact" : Math.abs(v) + " ms " + (v < 0 ? "slow" : "fast")), onchange: (v) => { skew = v; draw(); } }), row, out);
    function draw() {
      const a = 500; const b = 500 + gap + skew;
      const win = b > a ? 1 : 0;
      const tie = a === b;
      row.replaceChildren(...[["Sorrel", 1, "elm", a, "written first"], ["Tansy", 2, "yew", b, "written " + gap + " ms later"]].map((x, i) => h("div", { class: "slip" + (win === i ? " win" : "") }, h("div", { class: "mini", html: Moot.art.owl(x[1]) }), h("p", null, h("strong", { text: x[0] + " wrote “" + x[2] + "”" }), h("br"), x[4], h("br"), "stamped …" + x[3] + " ms"), h("p", { class: "fate", text: win === i ? "kept" : "thrown away" }))));
      say(out, win ? "The stamps agree with real life, so the later write survives." : tie ? "Equal stamps. A tie-break rule keeps Sorrel’s, and Tansy’s later write is gone." : "Tansy wrote last, and was told “OK”. Her slow clock gave the write a smaller stamp, so the store keeps Sorrel’s older one.", win ? "good" : "bad");
    }
    draw();
  };

  /* ---------- three groves, and a line you can cut ---------- */
  Moot.labs.cut = function (rig) {
    const NAMES = ["West", "Hill", "East"];
    let G; let design = "one";
    const log = h("ol", { class: "log" }); const out = outBox(); const score = h("div", { class: "nums" });
    const cards = NAMES.map((name, g) => {
      const val = h("p", { class: "note" }); const st = h("p", { class: "grove-st" });
      const cut = btn("", () => flip(g), "berry");
      const node = h("div", { class: "grove" }, h("div", { class: "keeper-owl", html: Moot.art.owl([0, 3, 1][g]) }), h("div", null, h("p", { class: "keeper-name", text: name + " grove" }), st), val, h("div", { class: "stack" }, btn("Post a notice", () => write(g), "quiet", { "aria-label": "Post a notice in the " + name + " grove" }), btn("Read the newest", () => read(g, true), "quiet", { "aria-label": "Read the newest notice in the " + name + " grove" }), btn("Read local copy", () => read(g, false), "quiet", { "aria-label": "Read the local copy in the " + name + " grove" }), cut));
      return { node, val, st, cut };
    });
    rig.append(pick({ label: "Design", wide: true, value: design, options: [["one", "one leader, in the west"], ["vote", "any two groves must agree"], ["each", "every grove takes writes"]], onchange: (v) => { design = v; init(); } }), h("div", { class: "groves" }, cards.map((c) => c.node)), out, score, log);
    const label = (list) => (!list.length ? "No notice yet" : list.length > 1 ? "Clash: notices " + list.map((x) => x.v).join(" and ") : "Notice " + list[0].v + ", from " + NAMES[list[0].by]);
    const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    function note(t, tone) { say(out, esc(t), tone || ""); log.prepend(h("li", { class: tone === "bad" ? "bad" : "", text: t })); while (log.children.length > 5) log.lastChild.remove(); }
    function init() {
      G = new M.Groves(design); log.replaceChildren();
      say(out, { one: "West leads. The other two pass it their writes, and any read that must be the newest.", vote: "Every write and every newest read must be confirmed by two groves of the three.", each: "Every grove accepts writes at once and tells the others afterwards." }[design], "");
      paint();
    }
    const why = () => (design === "one" ? "cannot reach the leader" : "cannot find a second grove to agree");
    const chosen = (r) => (r.elected ? " The old leader was out of reach, so these two chose " + NAMES[G.leader] + " to lead." : "");
    function write(g) {
      const r = G.write(g);
      if (!r.ok) note(NAMES[g] + " " + why() + ". The write is refused, and people there have an outage.", "bad");
      else note("Notice " + r.v + " is posted in the " + NAMES[g] + " grove and confirmed." + chosen(r) + (design === "each" && G.near(g).length < 3 ? " It will be passed on when the line is back." : ""), "good");
      paint();
    }
    function read(g, fresh) {
      const r = G.read(g, fresh);
      if (!r.ok) note(NAMES[g] + " " + why() + ", so it returns an error rather than guess.", "bad");
      else note(NAMES[g] + " answers: " + low(label(r.val)) + "." + chosen(r) + (r.stale ? fresh ? " It was asked for the newest, and cannot know that a newer one exists elsewhere." : " That is out of date." : fresh && design === "each" ? " It cannot promise that this is the newest, only that it has heard of nothing newer." : ""), r.stale ? "bad" : "good");
      paint();
    }
    function flip(g) {
      const r = G.flip(g);
      if (r.off) note("The line to the " + NAMES[g] + " grove is down. Everyone in it is awake and well.");
      else if (r.clashed) note("The line is back, and two groves had each taken a notice without knowing of the other’s. Both were confirmed. Your application must settle it: post a new notice to replace them.", "bad");
      else note("The line is back." + (G.off.some(Boolean) ? "" : " All three groves are in touch again."), "good");
      paint();
    }
    function paint() {
      cards.forEach((c, g) => {
        c.val.textContent = label(G.have[g]); c.node.classList.toggle("off", G.off[g]); c.cut.textContent = G.off[g] ? "Mend the line" : "Cut it off";
        c.cut.setAttribute("aria-label", (G.off[g] ? "Mend the line to the " : "Cut off the ") + NAMES[g] + " grove");
        const lead = design === "one" ? g === 0 : design === "vote" ? g === G.leader : true;
        c.st.textContent = (G.off[g] ? "cut off" : "in touch") + (lead ? ", leads" : "");
      });
      score.replaceChildren(...[["answered", G.count.ok], ["refused", G.count.refused], ["old answers", G.count.stale], ["clashes", G.count.clash]].map((x) => h("p", null, h("strong", { text: String(x[1]) }), " " + x[0])));
    }
    init();
  };

  /* ---------- latency ---------- */
  Moot.labs.latency = function (rig) {
    const o = { n: 3, rtt: 2, jitter: 0.25 };
    const bars = h("div", { class: "bars" });
    const out = outBox();
    const PLACE = [[2, "one building"], [12, "one city"], [35, "one country"], [90, "across an ocean"], [180, "opposite sides of the planet"]];
    rig.append(h("div", { class: "row tools" }, slider({ label: "Copies are in", min: 0, max: 4, value: 0, show: (v) => PLACE[v][1], onchange: (v) => { o.rtt = PLACE[v][0]; draw(); } }), slider({ label: "Network mood", min: 0, max: 3, value: 0, show: (v) => ["steady", "a little uneven", "jumpy", "wild"][v], onchange: (v) => { o.jitter = [0.12, 0.4, 0.8, 1.2][v]; draw(); } }), pick({ label: "Voters", value: "3", options: [["3", "3"], ["5", "5"]], onchange: (v) => { o.n = Number(v); draw(); } })), bars, out);
    function draw() {
      const r = M.latency(o);
      const rows = [["Fresh read, typical", r.p50, "a"], ["Fresh read, slowest 1 in 100", r.p99, "b"], ["Local read, typical", r.l50, "c"], ["Local read, slowest 1 in 100", r.l99, "c"]];
      const max = Math.max(r.p99, 10);
      bars.replaceChildren(...rows.map((x) => h("div", { class: "bar-row" }, h("span", { class: "bar-l", text: x[0] }), h("span", { class: "bar-track" }, h("span", { class: "bar-fill " + x[2], style: "transform:scaleX(" + Math.max(0.006, x[1] / max).toFixed(3) + ")" })), h("strong", { text: (x[1] < 10 ? x[1].toFixed(1) : Math.round(x[1])) + " ms" }))));
      say(out, "A fresh read costs about " + Math.max(1, Math.round(r.p50 / r.l50)) + " times a local one here, on a day when nothing is broken. The slowest one in a hundred takes " + (r.p99 / r.p50).toFixed(1) + " times as long as the typical one.", "");
    }
    draw();
  };
  Moot.sorter = sorter;
})();
