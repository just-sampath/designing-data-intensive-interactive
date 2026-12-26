/* A Raft-style model: terms, votes, log matching, majority commit.
   Time is simulated in milliseconds; messages have delays and links can be cut. */
(function (root) {
  "use strict";
  const Moot = (root.Moot = root.Moot || {});

  Moot.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  function Raft(options) {
    this.opt = Object.assign(
      { n: 5, seed: 7, heartbeat: 500, tmin: 1800, tmax: 3600, dmin: 160, dmax: 320, checkLog: true, preVote: false, quorumReads: true, blank: true },
      options
    );
    this.reset();
  }

  Raft.prototype.reset = function () {
    this.rand = Moot.rng(this.opt.seed);
    this.now = 0;
    this.msgs = [];
    this.events = [];
    this.cut = new Set();
    this.flaky = {};
    this.record = []; /* every entry the cluster has ever confirmed, by position */
    this.reads = [];
    this.leaders = {}; /* term -> leader, used to check there is only one */
    this.stats = { elections: 0, leaders: 0, committed: 0, lost: 0, stale: 0 };
    this.seq = 0;
    this.nodes = [];
    for (let i = 0; i < this.opt.n; i += 1) {
      this.nodes.push({ id: i, up: true, role: "follower", term: 0, voted: null, log: [], commit: 0, votes: new Set(), next: [], match: [], leader: null, heard: -1e9, deadline: 0, beat: 0 });
      this.arm(this.nodes[i]);
    }
  };

  Raft.prototype.majority = function () { return Math.floor(this.opt.n / 2) + 1; };
  Raft.prototype.arm = function (nd) { nd.deadline = this.now + this.opt.tmin + this.rand() * (this.opt.tmax - this.opt.tmin); };
  Raft.prototype.say = function (kind, data) {
    this.events.push(Object.assign({ n: ++this.seq, t: this.now, kind }, data));
    if (this.events.length > 400) this.events.splice(0, 100);
  };
  Raft.prototype.linkKey = (a, b) => (a < b ? a + "-" + b : b + "-" + a);
  Raft.prototype.linked = function (a, b) { return !this.cut.has(this.linkKey(a, b)); };

  Raft.prototype.send = function (from, to, msg) {
    const k = this.linkKey(from, to);
    if (this.cut.has(k)) return;
    if (this.flaky[k] && this.rand() < this.flaky[k]) return;
    const d = this.opt.dmin + this.rand() * (this.opt.dmax - this.opt.dmin);
    this.msgs.push(Object.assign({ id: ++this.seq, from, to, sent: this.now, at: this.now + d }, msg));
  };
  Raft.prototype.others = function (id) { return this.nodes.filter((x) => x.id !== id); };
  const lastTerm = (nd) => (nd.log.length ? nd.log[nd.log.length - 1].term : 0);
  const upToDate = (m, nd) => m.lastTerm > lastTerm(nd) || (m.lastTerm === lastTerm(nd) && m.lastIndex >= nd.log.length);

  Raft.prototype.follow = function (nd, term, leader) {
    if (term > nd.term) { nd.term = term; nd.voted = null; nd.leader = null; }
    if (nd.role === "leader") { this.say("stepdown", { who: nd.id, term }); this.arm(nd); }
    nd.role = "follower";
    if (leader !== undefined) nd.leader = leader;
  };

  Raft.prototype.campaign = function (nd) {
    if (this.opt.preVote && nd.role !== "asking") {
      nd.role = "asking";
      nd.votes = new Set([nd.id]);
      this.arm(nd);
      this.say("prevote", { who: nd.id, term: nd.term + 1 });
      this.others(nd.id).forEach((o) => this.send(nd.id, o.id, { type: "preask", term: nd.term + 1, lastIndex: nd.log.length, lastTerm: lastTerm(nd) }));
      return;
    }
    this.elect(nd);
  };

  Raft.prototype.elect = function (nd) {
    nd.term += 1;
    nd.role = "candidate";
    nd.voted = nd.id;
    nd.leader = null;
    nd.votes = new Set([nd.id]);
    this.arm(nd);
    this.stats.elections += 1;
    this.say("campaign", { who: nd.id, term: nd.term });
    this.others(nd.id).forEach((o) => this.send(nd.id, o.id, { type: "ask", term: nd.term, lastIndex: nd.log.length, lastTerm: lastTerm(nd) }));
    this.tally(nd);
  };

  Raft.prototype.tally = function (nd) {
    if (nd.votes.size < this.majority()) return;
    if (nd.role === "asking") { this.elect(nd); return; }
    if (nd.role !== "candidate") return;
    nd.role = "leader";
    nd.leader = nd.id;
    nd.next = this.nodes.map(() => nd.log.length);
    nd.match = this.nodes.map(() => 0);
    if (this.leaders[nd.term] !== undefined && this.leaders[nd.term] !== nd.id) this.say("bug", { text: "two leaders in one term" });
    this.leaders[nd.term] = nd.id;
    this.stats.leaders += 1;
    this.say("leader", { who: nd.id, term: nd.term, votes: nd.votes.size });
    if (this.opt.blank) nd.log.push({ term: nd.term, val: null }); /* blank opening entry lets the leader confirm older ones */
    this.beat(nd);
  };

  Raft.prototype.beat = function (nd) {
    nd.beat = this.now + this.opt.heartbeat;
    this.others(nd.id).forEach((o) => this.replicate(nd, o.id));
  };
  Raft.prototype.replicate = function (nd, to) {
    const prev = Math.min(nd.next[to], nd.log.length);
    this.send(nd.id, to, { type: "append", term: nd.term, prev, prevTerm: prev ? nd.log[prev - 1].term : 0, entries: nd.log.slice(prev), commit: nd.commit });
  };

  Raft.prototype.confirm = function (nd) {
    for (let n = nd.log.length; n > nd.commit; n -= 1) {
      if (nd.log[n - 1].term !== nd.term) break;
      let have = 1;
      this.others(nd.id).forEach((o) => { if (nd.match[o.id] >= n) have += 1; });
      if (have >= this.majority()) {
        for (let i = nd.commit; i < n; i += 1) this.confirmed(nd, i);
        nd.commit = n;
        this.beat(nd);
        break;
      }
    }
  };
  Raft.prototype.confirmed = function (nd, i) {
    const e = nd.log[i];
    const old = this.record[i];
    if (!old) {
      this.record[i] = { term: e.term, val: e.val };
      if (e.val !== null) { this.stats.committed += 1; this.say("commit", { who: nd.id, val: e.val, index: i + 1, term: e.term }); }
    } else if (old.val !== e.val || old.term !== e.term) {
      if (old.val !== null) { this.stats.lost += 1; this.say("lost", { who: nd.id, val: old.val, by: e.val, index: i + 1 }); }
      this.record[i] = { term: e.term, val: e.val };
      this.record.length = i + 1;
    }
  };

  Raft.prototype.receive = function (m) {
    const nd = this.nodes[m.to];
    if (!nd.up || !this.linked(m.from, m.to)) return;
    if (m.type === "preask") {
      const grant = m.term > nd.term && nd.role !== "leader" && this.now - nd.heard >= this.opt.tmin && upToDate(m, nd);
      this.send(nd.id, m.from, { type: "preanswer", term: nd.term, askTerm: m.term, grant });
      return;
    }
    if (m.type === "preanswer") {
      if (m.term > nd.term) { this.follow(nd, m.term); return; }
      if (nd.role === "asking" && m.askTerm === nd.term + 1 && m.grant) { nd.votes.add(m.from); this.tally(nd); }
      return;
    }
    if (m.term > nd.term) this.follow(nd, m.term);
    if (m.type === "ask") {
      const fresh = upToDate(m, nd);
      const free = nd.voted === null || nd.voted === m.from;
      const grant = m.term === nd.term && free && (fresh || !this.opt.checkLog);
      if (grant) { nd.voted = m.from; this.arm(nd); }
      this.say("vote", { who: nd.id, to: m.from, term: m.term, grant, why: grant ? "" : m.term < nd.term ? "old" : !free ? "spent" : "behind" });
      this.send(nd.id, m.from, { type: "answer", term: nd.term, grant });
    } else if (m.type === "answer") {
      if (nd.role === "candidate" && m.term === nd.term && m.grant) { nd.votes.add(m.from); this.tally(nd); }
    } else if (m.type === "append") {
      if (m.term < nd.term) { this.send(nd.id, m.from, { type: "stored", term: nd.term, ok: false, match: 0, echo: m.sent }); return; }
      if (nd.role !== "follower") this.follow(nd, m.term, m.from);
      nd.leader = m.from;
      nd.heard = this.now;
      this.arm(nd);
      if (m.prev > nd.log.length || (m.prev && nd.log[m.prev - 1].term !== m.prevTerm)) {
        this.send(nd.id, m.from, { type: "stored", term: nd.term, ok: false, hint: Math.min(m.prev - 1, nd.log.length), echo: m.sent });
        return;
      }
      m.entries.forEach((e, k) => {
        const i = m.prev + k;
        if (nd.log[i] && nd.log[i].term !== e.term) {
          const gone = nd.log.splice(i).filter((x) => x.val !== null);
          if (gone.length) this.say("erase", { who: nd.id, vals: gone.map((x) => x.val) });
          nd.commit = Math.min(nd.commit, i);
        }
        if (!nd.log[i]) nd.log[i] = { term: e.term, val: e.val };
      });
      nd.commit = Math.max(nd.commit, Math.min(m.commit, m.prev + m.entries.length));
      this.send(nd.id, m.from, { type: "stored", term: nd.term, ok: true, match: m.prev + m.entries.length, echo: m.sent });
    } else if (m.type === "stored") {
      if (nd.role !== "leader" || m.term !== nd.term) return;
      this.reads.forEach((r) => { if (!r.done && r.node === nd.id && r.term === nd.term && m.echo >= r.start) r.acks.add(m.from); });
      if (m.ok) {
        nd.match[m.from] = Math.max(nd.match[m.from], m.match);
        nd.next[m.from] = Math.max(nd.next[m.from], m.match);
        this.confirm(nd);
      } else {
        nd.next[m.from] = Math.max(0, Math.min(nd.next[m.from] - 1, m.hint === undefined ? 0 : m.hint));
        this.replicate(nd, m.from);
      }
      this.settleReads();
    }
  };

  const latest = (entries) => { for (let i = entries.length - 1; i >= 0; i -= 1) if (entries[i].val !== null) return entries[i].val; return null; };
  Raft.prototype.truth = function () { return latest(this.record); };

  Raft.prototype.read = function (id) {
    const nd = this.nodes[id];
    const r = { id: ++this.seq, node: id, term: nd.term, start: this.now, acks: new Set([id]), want: this.truth(), done: false };
    if (!nd.up) { this.say("readfail", { who: id, why: "asleep" }); return null; }
    if (nd.role !== "leader") { this.say("readfail", { who: id, why: "notleader", leader: nd.leader }); return null; }
    this.reads.push(r);
    if (this.opt.quorumReads) this.beat(nd);
    this.settleReads();
    return r;
  };
  Raft.prototype.settleReads = function () {
    this.reads.forEach((r) => {
      if (r.done) return;
      const nd = this.nodes[r.node];
      const current = nd.commit > 0 && nd.log[nd.commit - 1] && nd.log[nd.commit - 1].term === nd.term;
      if (!nd.up || nd.role !== "leader" || nd.term !== r.term) { r.done = true; this.say("readfail", { who: r.node, why: "deposed" }); return; }
      if (!this.opt.quorumReads || (r.acks.size >= this.majority() && current)) {
        r.done = true;
        r.value = latest(nd.log.slice(0, nd.commit));
        r.stale = r.value !== r.want && r.value !== this.truth();
        if (r.stale) this.stats.stale += 1;
        this.say("read", { who: r.node, val: r.value, stale: r.stale, want: r.want });
      } else if (this.now - r.start > 4000) {
        r.done = true;
        this.say("readfail", { who: r.node, why: "noquorum" });
      }
    });
    this.reads = this.reads.filter((r) => !r.done);
  };

  Raft.prototype.write = function (id, val) {
    const nd = this.nodes[id];
    if (!nd.up) { this.say("refuse", { who: id, why: "asleep", val }); return false; }
    if (nd.role !== "leader") { this.say("refuse", { who: id, why: "notleader", leader: nd.leader, val }); return false; }
    nd.log.push({ term: nd.term, val });
    this.say("append", { who: id, val, term: nd.term });
    this.beat(nd);
    this.confirm(nd);
    return true;
  };
  Raft.prototype.crash = function (id) {
    const nd = this.nodes[id];
    if (!nd.up) return;
    nd.up = false;
    this.say("crash", { who: id, was: nd.role });
    nd.role = "follower"; nd.votes = new Set(); nd.leader = null;
  };
  Raft.prototype.restart = function (id) {
    const nd = this.nodes[id];
    if (nd.up) return;
    nd.up = true; nd.heard = -1e9;
    this.arm(nd);
    this.say("wake", { who: id });
  };
  Raft.prototype.impatient = function (id) { const nd = this.nodes[id]; if (nd.up && nd.role !== "leader") { nd.role = "follower"; this.campaign(nd); } };
  Raft.prototype.leaderIds = function () { return this.nodes.filter((n) => n.up && n.role === "leader").map((n) => n.id); };
  Raft.prototype.groups = function () {
    const seen = new Set(); const out = [];
    this.nodes.forEach((s) => {
      if (seen.has(s.id)) return;
      const g = []; const q = [s.id]; seen.add(s.id);
      while (q.length) { const a = q.pop(); g.push(a); this.nodes.forEach((o) => { if (!seen.has(o.id) && this.linked(a, o.id)) { seen.add(o.id); q.push(o.id); } }); }
      out.push(g.sort());
    });
    return out;
  };

  Raft.prototype.step = function (dt) {
    const until = this.now + dt;
    while (this.now < until) {
      this.now = Math.min(until, this.now + 20);
      const due = this.msgs.filter((m) => m.at <= this.now).sort((a, b) => a.at - b.at);
      this.msgs = this.msgs.filter((m) => m.at > this.now && this.linked(m.from, m.to));
      due.forEach((m) => this.receive(m));
      this.nodes.forEach((nd) => {
        if (!nd.up) return;
        if (nd.role === "leader") { if (this.now >= nd.beat) this.beat(nd); }
        else if (this.now >= nd.deadline) { if (nd.role === "asking") nd.role = "follower"; this.campaign(nd); }
      });
      this.settleReads();
    }
  };

  Moot.Raft = Raft;
})(typeof window !== "undefined" ? window : globalThis);
