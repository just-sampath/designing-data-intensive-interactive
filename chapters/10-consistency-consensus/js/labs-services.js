/* The lease desk and the long night. */
(function () {
  "use strict";
  const Moot = window.Moot;
  const { h, btn, say, outBox, pick, toggle, slider, loop, esc } = Moot.ui;
  const M = Moot.models;
  const OWLS = Moot.art.OWLS;
  const N = (i) => OWLS[i].name;

  /* ---------- leases, sessions, fencing ---------- */
  Moot.labs.leases = function (rig) {
    const L = new M.Leases({ workers: 3, jobs: 6, ttl: 4000, beat: 1000, fence: true });
    let running = true; let last = 0; const out = outBox(); const feed = h("ol", { class: "log" });
    const workers = h("div", { class: "votes three" }); const boxes = h("div", { class: "boxes" }); const nums = h("div", { class: "nums" });
    const play = btn("Pause", () => { running = !running; play.textContent = running ? "Pause" : "Play"; if (running) run.start(); else run.stop(); }, "quiet");
    const cards = L.workers.map((w, i) => {
      const bird = h("span", { class: "bird" }); const what = h("span", { class: "vsaid" }); const bar = h("span", { class: "sess", "aria-hidden": "true" }, h("span"));
      const fr = btn("Freeze for 7 s", () => { L.freeze(i, 7000); sync(); }, "quiet"); const kill = btn("Kill", () => { if (w.state === "down") L.start(i); else L.crash(i); sync(); }, "quiet");
      workers.append(h("div", { class: "voter work" }, bird, h("span", { class: "vname", text: N(i) }), what, h("span", { class: "sess-l", text: "session" }), bar, fr, kill));
      return { bird, what, bar: bar.firstChild, fr, kill, key: "" };
    });
    const bx = Array.from({ length: 6 }, (_, j) => { const own = h("strong"); const tok = h("span"); const st = h("span", { class: "bx-s" }); const node = h("div", { class: "nest" }, h("span", { class: "bx-n", text: "Box " + (j + 1) }), own, tok, st); boxes.append(node); return { node, own, tok, st }; });
    rig.append(h("div", { class: "row tools" }, play, toggle({ label: "Storage checks the token", value: true, onchange: (v) => { L.o.fence = v; say(out, v ? "Storage now refuses any token lower than the highest it has seen." : "Storage now accepts every write. Freeze a worker again.", ""); } }), slider({ label: "Session timeout", min: 2, max: 10, value: 4, show: (v) => v + " s", onchange: (v) => { L.o.ttl = v * 1000; } })), workers, h("h4", { text: "Nest boxes, as the storage sees them" }), boxes, nums, out, feed);
    const TXT = {
      claim: (e) => N(e.who) + " gets box " + (e.job + 1) + " with token " + e.token + ".", freeze: (e) => N(e.who) + " freezes. It does not know that.", crash: (e) => N(e.who) + " is dead.", start: (e) => N(e.who) + (e.orphan ? " starts again as a new process. Its old session keeps the boxes until that times out." : " starts again."),
      expire: (e) => N(e.who) + " was silent too long. Its session ends and the others are notified.", thaw: (e) => N(e.who) + " wakes and finishes the writes it had in hand.",
      reject: (e) => "Storage refuses " + N(e.who) + " on box " + (e.job + 1) + ": token " + e.token + " is older than " + e.top + ".", corrupt: (e) => "Box " + (e.job + 1) + " was overwritten by " + N(e.who) + ", who no longer owned it.", learn: (e) => N(e.who) + " learns that its session is gone and lets go.", join: (e) => N(e.who) + " joins with a new session.",
    };
    const run = loop(rig, (dt) => { L.step(dt); sync(); });
    function sync() {
      const fresh = L.events.filter((e) => e.n > last); if (fresh.length) last = fresh[fresh.length - 1].n;
      fresh.filter((e) => e.t > 0).forEach((e) => feed.prepend(h("li", { class: e.kind === "corrupt" || e.kind === "crash" ? "bad" : e.kind === "reject" ? "good" : "", text: TXT[e.kind](e) }))); while (feed.children.length > 8) feed.lastChild.remove();
      const big = fresh.filter((e) => ["corrupt", "reject", "expire", "freeze"].includes(e.kind) && e.t > 0).pop();
      if (big) say(out, esc(TXT[big.kind](big)) + (big.kind === "corrupt" ? " No error was raised." : big.kind === "reject" ? " Damage avoided." : ""), big.kind === "corrupt" ? "bad" : big.kind === "reject" ? "good" : "");
      L.workers.forEach((w, i) => {
        const c = cards[i]; const k = w.state; if (c.key !== k) { c.key = k; c.bird.innerHTML = Moot.art.owl(i, { asleep: k !== "up" }); c.kill.textContent = k === "down" ? "Restart" : "Kill"; c.fr.disabled = k !== "up"; }
        const hold = Object.keys(w.holds).map((j) => +j + 1); const t = k === "down" ? "dead" : (k === "frozen" ? "frozen, thinks it has " : "has ") + (hold.length ? "box " + hold.join(", ") : "no box"); if (c.what.textContent !== t) c.what.textContent = t;
        const left = L.sessions[i] === undefined ? 0 : Math.max(0, Math.min(1, (L.sessions[i] - L.now) / L.o.ttl)); c.bar.style.transform = "scaleX(" + left.toFixed(2) + ")";
      });
      bx.forEach((b, j) => {
        const l = L.lease[j]; const st = L.store[j]; b.own.textContent = l ? N(l.owner) : "free"; b.node.style.setProperty("--own", l ? OWLS[l.owner].fill : "#6b7a63"); b.tok.textContent = l ? "token " + l.token : "no token";
        const f = st.flash && L.now - st.flash.t < 1400 ? st.flash : null; const txt = st.bad ? "damaged " + st.bad + (st.bad === 1 ? " time" : " times") : f && !f.ok && L.o.fence ? "old write refused" : st.last ? "last write by " + N(st.last.who) : ""; if (b.st.textContent !== txt) b.st.textContent = txt; b.node.classList.toggle("harm", st.bad > 0);
      });
      nums.replaceChildren(h("p", null, h("strong", { text: String(L.rejected) }), " late writes refused"), h("p", null, h("strong", { text: String(L.bad) }), " boxes damaged"));
    }
    sync(); run.start(); say(out, "All three workers hold two boxes each. Freeze one.", "");
  };

  /* ---------- the long night ---------- */
  const PARTS = [
    { k: "claim", q: "Where is it recorded who owns a locker?", o: [["vote", "A store that votes on each claim (consensus)"], ["quorum", "A leaderless store with w + r > n, last write wins"], ["script", "One database, an async copy and a script that promotes it"]] },
    { k: "seats", q: "How many voters, and where?", o: [["three", "Three voters in one building"], ["four", "Four voters, two in each region"], ["five", "Five voters across three buildings"]], only: "Only matters if something votes." },
    { k: "patience", q: "How long before the voters give up on a leader? (Round trips take 5 ms, sometimes 80)", o: [["short", "30 ms"], ["mid", "1 second"], ["long", "2 minutes"]] },
    { k: "status", q: "How does the customer’s status page read?", o: [["fresh", "A linearizable read each time"], ["near", "The nearest copy, whatever it says"], ["token", "The nearest copy, but never older than what this customer has seen"]] },
    { k: "stamp", q: "How are the events of a parcel ordered?", o: [["wall", "By each server’s wall clock"], ["hybrid", "By a hybrid logical clock"], ["oracle", "By one central number keeper in the west"]] },
    { k: "bill", q: "How does the billing job run only once?", o: [["flag", "Each server checks a flag, then sets it"], ["lease", "A lease from a coordination service"], ["fence", "A lease, and the ledger refuses old tokens"]] },
  ];
  const ok = (t) => ["held", t]; const meh = (t) => ["limped", t]; const no = (t) => ["broke", t];
  const STORMS = [
    ["20:10", "The machine leading the lockers dies", (c) => c.claim === "script" ? no("The script promoted a copy that was seconds behind. Eleven confirmed claims are gone.") : c.claim === "quorum" ? ok("There is no leader to lose. The other copies carried on.") : c.patience === "long" ? meh("Nothing was lost, but nobody could claim a locker for two minutes.") : c.patience === "short" ? meh("A new leader within moments, then another, then another. See 23:30.") : ok("A new leader after about a second. Every confirmed claim was still there.")],
    ["21:00", "Two couriers claim locker 12 in the same second", (c) => c.claim === "vote" ? ok("One got it and the other was told to pick another locker.") : c.claim === "quorum" ? no("Both heard “OK”. Last write wins kept one claim. Two parcels, one locker.") : ok("One database, one winner. That part is easy while it is up.")],
    ["22:15", "The link between the regions goes down", (c) => c.claim === "quorum" ? meh("Each side went on as far as it could reach a quorum, and answers differed until the link was back.") : c.claim === "script" ? no("The script in the east could not see the west, so it promoted its own copy. Both sides took claims for forty minutes.") : c.seats === "four" ? no("Two voters on each side, and neither side had more than half. Nobody anywhere could claim a locker until the link was back.") : c.stamp === "oracle" ? meh("The voters kept their majority. But the east could not get event numbers, so its parcels stopped.") : ok("The side with the majority went on. The cut-off side refused claims rather than guess, and reopened when the link was back.")],
    ["23:30", "The network turns jumpy", (c) => c.claim === "script" ? no("One slow ping, and the script promoted the copy while the old database was still taking claims. Two mains, until somebody noticed.") : c.claim === "quorum" ? ok("There is no leader to give up on. Requests were slow, and went through.") : c.patience === "short" ? no("Heartbeats came 80 ms late and patience was 30 ms. Election after election. Claims mostly failed for an hour.") : ok("Slow for a while, with the same leader throughout.")],
    ["00:40", "One building loses power", (c) => c.claim !== "vote" ? meh("It depended on which building. Yours survived this one.") : c.seats === "three" ? no("All the voters were in that building. No majority, no claims, until morning.") : c.seats === "four" ? no("It was a building with two of the four voters. Half is not a majority, so claims stopped.") : ok("At least three voters of five were left. Nobody noticed.")],
    ["01:30", "One server’s clock jumps ahead by 90 seconds", (c) => (c.claim === "quorum" ? no("That server’s claims now beat everyone else’s for a minute and a half, even claims made later.") : c.stamp === "wall" ? no("Support sees “collected” before “delivered”. An angry customer is told that he is wrong.") : c.stamp === "hybrid" ? ok("Stamps ran ahead with the fast clock, but no effect came before its cause.") : ok("The number keeper does not look at clocks."))],
    ["02:00", "The billing server freezes for a minute, then carries on", (c) => c.bill === "flag" ? no("Two servers had both read the flag before either set it. Couriers were charged twice.") : c.bill === "lease" ? no("Its lease ran out and another server took over. Then the first one woke and went on charging.") : ok("Another server took over with a higher token. When the first one woke, the ledger refused it.")],
    ["06:45", "Everyone checks the status page before work", (c) => c.status === "fresh" ? meh("Always right, and slow. Every glance needed a check with the leader, which struggled.") : c.status === "near" ? meh("Quick. But some people saw “delivered”, refreshed, and saw “on its way”. The phones rang.") : ok("Quick, and nobody’s page went backwards. A few were some seconds late, which harms nobody.")],
  ];
  const night = (c) => STORMS.map((x) => { const r = x[2](c); return { at: x[0], t: x[1], s: r[0], why: r[1] }; });
  Moot.night = { PARTS, STORMS, night };

  Moot.labs.night = function (rig) {
    const c = {}; let nights = 0; let best = 0;
    const form = h("div", { class: "design" }); const res = h("ol", { class: "storms" }); const out = outBox();
    PARTS.forEach((p) => form.append(pick({ label: p.q, wide: true, options: p.o, onchange: (v) => { c[p.k] = v; const left = PARTS.filter((q) => !c[q.k]).length; if (!res.children.length) say(out, left ? left + (left === 1 ? " choice" : " choices") + " to go." : "Ready.", ""); else say(out, "Changed. Run the night again to see what difference it makes.", ""); } })));
    rig.append(form, h("div", { class: "row" }, btn("Let the night begin", () => {
      const left = PARTS.filter((q) => !c[q.k]); if (left.length) { say(out, "Still open: " + esc(left.map((q) => q.q.replace(/ \(.*\)/, "")).join(" ")), "bad"); return; }
      const r = night(c); nights += 1; const held = r.filter((x) => x.s === "held").length; const broke = r.filter((x) => x.s === "broke").length; best = Math.max(best, held);
      res.replaceChildren(...r.map((x) => h("li", { class: x.s }, h("span", { class: "when", text: x.at }), h("div", null, h("strong", { text: x.t }), h("p", { text: x.why })), h("em", { text: x.s }))));
      say(out, "<strong>" + held + " held, " + (8 - held - broke) + " limped, " + broke + " broke.</strong> " + (held === 8 ? "The whole night without a scratch. Notice how little of it needed a vote: the claims, the lease, and nothing else." : broke === 0 ? "Nothing broke. Look at what limped and decide whether it is worth fixing." : "Change one thing and run it again. Best so far: " + best + " of 8."), broke ? "bad" : "good");
    })), out, res);
    say(out, "Six choices to go.", "");
  };
})();
