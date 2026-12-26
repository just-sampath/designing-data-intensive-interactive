/* Two questions per sitting. The first is the core idea, the second is the harder one.
   Each option carries its own explanation; "again" is the same idea in a new situation, asked later if it was missed.
   Option order is shuffled when shown. */
(function () {
  "use strict";
  const q = (id, at, ask, options, again) => ({ id, at, ask, options, again });
  const y = (t, why) => ({ t, why, ok: true });
  const n = (t, why) => ({ t, why });

  window.Moot.questions = {
    copies: [
      q("copies1", "copies-name", "You save a setting and get “OK”. A colleague then opens the page and sees the old value. What does that tell you about the store?", [
        y("It is not linearizable", "Right. Her read began after your write was confirmed, so one honest copy would have shown the new value."),
        n("It has lost your write", "Not necessarily. The write may be safe on the main copy and simply not have reached the copy she read from."),
        n("Nothing, reads can overlap writes", "They can, but these did not. Your write had finished before her request began. That order is fixed."),
      ], { ask: "A phone shows “paid”. Its owner then opens a laptop, which shows “unpaid” for a few seconds. Which promise was broken?", options: [
        y("Freshness: a later read showed an older value", "Yes. The value had already been seen, so a request sent afterwards may not go back."),
        n("Durability: the payment was not stored", "The payment is stored, or the phone could not have shown it. The laptop just asked a slower copy."),
        n("None, since both devices will match soon", "“Soon” is the eventual consistency promise. It allows exactly this, which is why it is weaker."),
      ] }),
      q("copies2", "copies-two", "A note-taking app must allow editing on a plane. Which stance does that force?", [
        y("Eventual consistency, with a plan for clashes", "Yes. An offline device cannot ask anyone what the latest version is, so copies must diverge and be merged."),
        n("Strong consistency, with a longer timeout", "No timeout is long enough for a flight. Offline edits mean accepting a write that no other copy has seen."),
        n("Either one, if the server is quick enough", "Server speed does not matter while there is no connection to it."),
      ], { ask: "Two internal services sit in one data centre on a fast network, and wrong prices are costly. Which default is sensible?", options: [
        y("Strong, because the wait is small here", "Yes. With short, dependable links the cost is low and your code stays simple."),
        n("Eventual, because it always performs better", "It is quicker, but the gain is tiny inside one building and you take on every stale read yourself."),
        n("Eventual, because replicas demand it", "Replicas make strong consistency cost something. They do not make it impossible."),
      ] }),
    ],
    history: [
      q("history1", "history-rules", "A write of 5 is still waiting for its reply. Owl A reads 5. After that, owl B sends a read. What may B get?", [
        y("Only 5, or something newer", "Yes. Once A has seen 5 the value has flipped, and B started afterwards."),
        n("5 or the old value, as the write is unfinished", "That would be so if nobody had seen 5 yet. A’s completed read settles it: the write has taken effect."),
        n("The old value until the write is confirmed", "The confirmation is only a message to the writer. The change can happen, and be seen, before it arrives."),
      ], { ask: "A price change is in progress. Your first request shows the new price. You send a second request. Can it show the old price in a linearizable store?", options: [
        y("No, the change has already taken effect", "Right. Your second request started after an answer that contained the new price."),
        n("Yes, until the change is confirmed", "Confirmation reaches the person who made the change. Your own reading of it already proves it happened."),
        n("Yes, if a different copy answers", "The number of copies is exactly what must not show."),
      ] }),
      q("history2", "history-odd", "Two writes overlap. X is sent first, Y second. Afterwards everyone reads X’s value. Is that linearizable?", [
        y("Yes, Y may have been applied first", "Yes. Overlapping requests may take effect in either order. X’s message could simply have been slow."),
        n("No, the later request must win", "Only if X had finished before Y was sent. They overlap, so the order is open."),
        n("No, one write has been lost", "It was overwritten, just as it would be on one machine. Both were applied in some order."),
      ], { ask: "You read stock = 1, then set it to 0. In a linearizable store, can someone else have changed it between those two steps?", options: [
        y("Yes, so use a compare-and-set", "Right. Each request is atomic on its own. The gap between two of yours is open to anyone."),
        n("No, linearizable means isolated", "Isolation is about transactions. Linearizability covers single operations on single objects."),
        n("No, your read reserves the row", "A plain read reserves nothing. You would need a lock, a transaction or a compare-and-set."),
      ] }),
    ],
    serial: [
      q("serial1", "serial-text", "A report runs in a serializable database and shows yesterday’s totals, though today’s were committed an hour ago. Is the database keeping its word?", [
        y("Yes, serializable allows old reads", "Yes. Pretending the report ran before today’s work is a valid serial order. Only strict serializability forbids it."),
        n("No, it must show committed data", "It did show committed data, just older. Serializability asks for some serial order, not the latest one."),
        n("No, serializable is the strongest level", "It is the strongest isolation level, but isolation is not freshness."),
      ], { ask: "You need transactions that never interleave and also never look at the past. What do you ask for?", options: [
        y("Strict serializability", "Yes. That is serializable order that also matches real time."),
        n("Serializable transactions", "That permits the past, as long as the order is consistent."),
        n("Linearizability", "That gives freshness for single objects, but does not group operations into transactions."),
      ] }),
      q("serial2", "serial-text", "Every row in your store is linearizable. Two requests each check that two rows add up to enough, and each lowers a different row. The total ends up too low. What went wrong?", [
        y("Nothing broke: this is write skew", "Yes. Each row was always fresh. The rule spans two rows, which only transactions can protect."),
        n("One request read a stale row", "Both read correct, current values. The trouble came from acting on them separately."),
        n("The rows were on different machines", "It can happen on one machine too. Where the rows live does not matter."),
      ], { ask: "Which of these can a linearizable key-value store do by itself, using compare-and-set?", options: [
        y("Let only one user claim a name", "Yes. That is one key, changed from free to taken."),
        n("Keep the sum of two keys above zero", "That rule covers two keys. Each can be correct while the pair breaks it."),
        n("Move money between two keys safely", "That needs two changes that happen together, so it needs a transaction."),
      ] }),
    ],
    need: [
      q("need1", "need-channels", "After a form is saved, the browser is sent to the new page. Now and then it says “not found”, and a refresh cures it. What is the underlying cause?", [
        y("The redirect beat the replication", "Yes. Two routes, no order between them, and the page was read from a copy that was behind."),
        n("The save was not finished in time", "It was. The redirect is only sent once the write is confirmed. The copy that answered was simply late."),
        n("The page is missing a retry", "A retry hides it most of the time. The cause is still an unordered pair of routes."),
      ], { ask: "You change an order, then send a webhook. The partner calls back 20 ms later and is given the old order. What is the most precise fix?", options: [
        y("Send the version, and check it on the way back", "Yes. Your side can then tell that a copy is too old to answer this particular call."),
        n("Send the webhook twice, a few seconds apart", "It helps most of the time. Lag has no upper limit, so the second call can be too early as well."),
        n("Make your API answer faster", "That makes it more likely to win the race it should lose."),
      ] }),
      q("need2", "need-locks", "Which rule needs a linearizable store?", [
        y("At most one worker may run the migration", "Yes. That is a lock, and two views of who holds it means two migrations."),
        n("Every order must name an existing customer", "A foreign key can be enforced without linearizability."),
        n("The status column has only five values", "Each write can be checked on its own. No other node has to agree."),
      ], { ask: "A shop is happy to refund the odd oversold jumper. What does that do to the stock check?", options: [
        y("It may use a looser, faster store", "Yes. If the damage can be undone cheaply, you need not pay for agreement."),
        n("Nothing, stock always needs a lock", "Only a hard limit does. This one has an agreed remedy."),
        n("It must be checked twice instead", "Two stale checks are still stale."),
      ] }),
    ],
    replicas: [
      q("replicas1", "replicas-quorum", "Three copies, writes wait for two, reads ask two. Is that linearizable?", [
        y("No, reads can meet a write halfway", "Yes. During a write some quorums see it and others do not, so a later reader can get an older value."),
        n("Yes, since 2 + 2 is more than 3", "The overlap helps with finished writes only. While a write is spreading, readers can disagree."),
        n("Only if reads ask all three", "That avoids some cases, but not the ordering problem, and one dead node would block every read."),
      ], { ask: "What would make plain quorum reads linearizable?", options: [
        y("Repair the lagging copies before answering", "Yes. After that, any later quorum must include the new value. Writers must also pick a higher version than any before."),
        n("Repair the lagging copies in the background", "Background repair leaves a gap in which the next reader sees the old value."),
        n("Return the value most copies agree on", "Halfway through a write, the majority may still be old."),
      ] }),
      q("replicas2", "replicas-lww", "A leaderless store keeps the write with the later wall-clock time. What can go wrong with no crash at all?", [
        y("A newer write is dropped in silence", "Yes. If its machine’s clock is behind, its timestamp is lower and it loses, though the client was told “OK”."),
        n("Reads return an error on a tie", "Ties are broken by a rule. The danger is a confident wrong answer, not an error."),
        n("Clocks drift, but only when offline", "Every clock is slightly off, all the time."),
      ], { ask: "A leader is paused for 20 seconds. Meanwhile a new leader is chosen. The old one wakes and answers a read. What is the risk?", options: [
        y("It returns an old value as if it were fresh", "Yes. Unless it checks that it still leads, it cannot know."),
        n("None, its data was valid when it paused", "It was. The new leader has accepted writes since."),
        n("The client sees an error", "An error would be safe. The trouble is that it looks normal."),
      ] }),
    ],
    price: [
      q("price1", "price-cap", "Which statement about CAP is accurate?", [
        y("When partitioned, choose consistent or available", "Yes. That is the entire claim. On a working network you can have both."),
        n("Pick any two of the three properties", "You cannot choose to have no partitions. They happen to you."),
        n("It proves strong systems are always slow", "CAP says nothing about speed. That cost is real, but it comes from a different result."),
      ], { ask: "A vendor calls its replicated database “CA”: consistent and available, with no trade-off. What should you ask?", options: [
        y("What does a cut-off replica do?", "Yes. It must refuse or risk a wrong answer. There is no third option."),
        n("How fast is the network?", "A better network makes partitions rarer. It does not make them impossible."),
        n("How many replicas are there?", "More copies do not remove the choice."),
      ] }),
      q("price2", "price-slow", "Why do most databases that give up linearizability do so?", [
        y("To answer faster on ordinary days", "Yes. Waiting for other machines costs time on every request, partition or not."),
        n("Because CAP requires it", "CAP only applies during a partition, and leaves the choice to you."),
        n("Because it cannot be built at scale", "It can, and several large systems offer it. It costs latency."),
      ], { ask: "Your fresh reads are usually 12 ms, but 1 in 100 takes 300 ms. What would shorten that tail most?", options: [
        y("A network with steadier delays", "Yes. The unavoidable cost follows the uncertainty of the delay."),
        n("A smarter consensus algorithm", "There is a proven floor, tied to how unpredictable the network is."),
        n("More replicas in the vote", "More voters means more replies to wait for."),
      ] }),
    ],
    ids: [
      q("ids1", "ids-options", "Two services make IDs from a millisecond clock plus random bits. Row A has a smaller ID than row B. What do you know?", [
        y("A was probably, not certainly, first", "Yes. The clocks may differ, so treat the order as a hint."),
        n("A was created first", "Only if both clocks agreed exactly. A fast clock can stamp an early row later."),
        n("Nothing at all, the IDs are random", "The time comes first, so the order carries real, if fuzzy, information."),
      ], { ask: "The east node is using up IDs 700 to 749, the west node 750 to 799. Is row 751 newer than row 733?", options: [
        y("You cannot tell from the IDs", "Yes. Each node works through its block at its own pace."),
        n("Yes, the number is larger", "Larger only means that it came from the west node’s block."),
        n("Yes, blocks are given out in order", "The blocks are. The numbers inside them are used whenever each node needs one."),
      ] }),
      q("ids2", "ids-lab", "What do you give up when you replace one counter by three independent mints?", [
        y("Trustworthy order", "Yes. Uniqueness is easy to keep. Order needs the mints to stay in touch."),
        n("Uniqueness", "Each scheme keeps IDs unique, by splitting the numbers or by using enough random bits."),
        n("Tolerance of failed nodes", "You gain that: any mint can fail and the others go on."),
      ], { ask: "A single counter restarts after a crash and begins again at 1. What was forgotten?", options: [
        y("Saving the count to disk", "Yes. Without that, a restart repeats old IDs."),
        n("Adding more mints", "More mints would each have the same problem."),
        n("Synchronising its clock", "A counter does not use one."),
      ] }),
    ],
    clocks: [
      q("clocks1", "clocks-lamport", "Event A has Lamport stamp 4 and event B has 9, on different nodes. What can you conclude?", [
        y("B did not cause A", "Yes. A cause always has the smaller stamp, so B cannot come before A. They may well be concurrent."),
        n("A caused B, or could have", "Not established. A quiet node and a busy node can produce 4 and 9 with no contact at all."),
        n("A happened earlier in real time", "The numbers count events, not seconds. A may have happened much later."),
      ], { ask: "Two edits carry vector stamps [3,1] and [2,4]. How are they related?", options: [
        y("They are concurrent", "Yes. Each is ahead in one place, so neither author had seen the other’s edit."),
        n("The second came later, as 6 is more than 4", "Adding up the entries means nothing. Compare them position by position."),
        n("The first came later, as 3 is more than 2", "It is ahead there and behind in the other place, so neither covers the other."),
      ] }),
      q("clocks2", "clocks-hybrid", "What does a hybrid logical clock add to a Lamport clock?", [
        y("Stamps that stay close to real time", "Yes, so you can ask for “last Tuesday” and still respect cause and effect."),
        n("Proof that two events were concurrent", "That takes a vector clock. A hybrid stamp still ranks everything."),
        n("Protection from any clock error", "One fast clock pulls the others forward. Order survives; closeness to real time suffers."),
      ], { ask: "A server’s clock is set back by two seconds. What does its hybrid logical clock do?", options: [
        y("Keeps rising from its last stamp", "Yes. It never issues a stamp lower than the one before, so it runs a little ahead for a while."),
        n("Goes back with the wall clock", "That is the flaw of plain timestamps that it was made to avoid."),
        n("Stops until the clock is right", "No need. It just adds to its counter until the wall clock catches up."),
      ] }),
    ],
    realtime: [
      q("realtime1", "realtime-audit", "You add stock in the warehouse system, then mark the product “on sale” in the shop system. The two systems never exchange a message. Can Lamport stamps put “on sale” before the stock?", [
        y("Yes, neither system knows of the link", "Yes. The connection was in your head, so neither counter could take account of it."),
        n("No, Lamport stamps respect cause and effect", "They respect cause that travels in messages. Nothing told the shop system about the stock."),
        n("No, the later write gets a larger stamp", "That is the linearizable promise. Lamport compares only what each node has seen."),
      ], { ask: "You need the later of two requests to get the larger ID, even across services that never speak. Which fits?", options: [
        y("One shared, crash-safe counter", "Yes. Every request passes through the same place, so real-time order is kept."),
        n("A hybrid clock in each service", "It is close to real time, but the two clocks may still disagree."),
        n("A vector clock in each service", "It would report the two as concurrent, which is correct and not what you need."),
      ] }),
      q("realtime2", "realtime-lock", "Why is “lowest stamp wins the lock” not enough?", [
        y("One silent node blocks the decision", "Yes. It might hold a lower stamp, and you cannot rule that out until it answers."),
        n("Two nodes can get the same stamp", "Stamps include the node name, so ties do not happen."),
        n("Later requests may get lower stamps", "With a linearizable source they cannot. The gap is failure, not order."),
      ], { ask: "A number keeper reserves batches of 100 and crashes at 137. What may it hand out next?", options: [
        y("201, since up to 200 was reserved", "Yes. The rest of the batch is thrown away, so nothing can repeat."),
        n("138, the next unused number", "It only knows that 200 was saved. After a crash it cannot be sure how far it had got."),
        n("101, the start of the saved batch", "That would repeat numbers already given out."),
      ] }),
    ],
    promise: [
      q("promise1", "promise-four", "Four of five nodes are down. What should a good consensus system do with a new request?", [
        y("Stop, without giving a wrong answer", "Yes. It cannot finish without a majority, and must not contradict itself later."),
        n("Let the last node decide alone", "The other four may have settled something while cut off. That risks two answers."),
        n("Decide now and correct it later", "Integrity forbids that. A decision is final."),
      ], { ask: "A group of five splits three against two. Which side may go on deciding?", options: [
        y("Only the three", "Yes. Two groups of three out of five always share a member, so there can be only one."),
        n("Both, and then merge", "Two sets of decisions cannot both be final."),
        n("Neither, until all five are back", "Then a single dead node would stop everything. A majority is enough."),
      ] }),
      q("promise2", "promise-flp", "“FLP proved consensus impossible, so Raft cannot work.” What is the flaw?", [
        y("FLP allows no clocks or randomness", "Yes. Raft uses timeouts to guess at failures. And FLP only denies that you can guarantee to finish."),
        n("FLP only covers nodes that lie", "It covers plain crashes, which makes it striking. The catch is the ban on clocks and randomness."),
        n("Raft needs more than half the nodes", "It does, but that is a separate limit from the FLP result."),
      ], { ask: "A rulebook says: “The first node decides, always.” Which promise fails when that node dies?", options: [
        y("Termination", "Yes. The rest wait for ever, and never get an answer."),
        n("Agreement", "Nobody disagrees. Nobody has an answer at all."),
        n("Validity", "The value would have been a real proposal. There just is not one."),
      ] }),
    ],
    faces: [
      q("faces1", "faces-why", "You have a crash-safe shared log. How do five nodes use it to elect one leader?", [
        y("Each appends its name; the first entry wins", "Yes. Everyone reads the same first entry, so everyone agrees."),
        n("Each appends its name; most entries win", "When do you stop counting? The first entry is settled the moment it is there."),
        n("The leader appends its name first", "That presumes there is already a leader."),
      ], { ask: "Object storage offers “create only if absent”. Three workers need one winner. What do they do?", options: [
        y("All create the same key; one succeeds", "Yes. That is compare-and-set from nothing to a name."),
        n("Each creates its own key; lowest wins", "A late worker could still add a lower one."),
        n("Check if the key exists, then create it", "Two workers can both check before either creates. The check and the write must be one step."),
      ] }),
      q("faces2", "faces-why", "Why can a crash-safe ticket counter not settle a vote between three?", [
        y("Losers may not learn who won", "Yes. If the winner crashes before saying so, the others wait for ever."),
        n("Two of them might both draw 0", "Fetch-and-add is atomic, so exactly one does."),
        n("The counter could crash", "We assumed it is crash-safe. It still falls short."),
      ], { ask: "In a transaction across three shards, one shard says no. With atomic commitment, what may happen?", options: [
        y("Only an abort, everywhere", "Yes. One no is final. This is stricter than consensus, where any proposal may win."),
        n("A commit, if two say yes", "That is majority voting. Here every participant has a veto."),
        n("Commit on two shards and abort on one", "That is exactly what atomic commitment exists to prevent."),
      ] }),
    ],
    elect: [
      q("elect1", "elect-trick", "A leader in term 4 is cut off. The others elect a leader in term 5. How many leaders are there?", [
        y("Two, but only term 5 can get anything done", "Yes. The promise is one leader per term. The old one cannot gather a majority."),
        n("One, the old leader stopped at once", "It cannot know. It still believes it leads until it hears of term 5."),
        n("Two, and both can confirm writes", "Confirming needs a majority, and the term 4 leader cannot reach one."),
      ], { ask: "The cut-off leader from term 4 reconnects and hears from the leader of term 5. What happens?", options: [
        y("It steps down and follows term 5", "Yes. The higher term always wins."),
        n("They hold a run-off election", "No need. The numbers already settle it."),
        n("The one with the longer log stays", "Log length matters when votes are given, not when two leaders meet. The term decides."),
      ] }),
      q("elect2", "elect-two", "Why must a leader collect votes for every entry, not only for its election?", [
        y("It may have been replaced and not know", "Yes. Overlapping majorities mean that somebody would tell it about a higher term."),
        n("To give followers a chance to object to the data", "They do not judge the content. They check for a newer leader."),
        n("Because election votes expire after a while", "Votes do not expire. A newer term replaces the leader."),
      ], { ask: "How does this differ from two-phase commit?", options: [
        y("A majority is enough, and anyone can lead", "Yes. Two-phase commit needs everyone, and a fixed coordinator."),
        n("It takes one round instead of two", "Rounds are not the difference. Who must answer is."),
        n("It does not store anything on disk", "Both have to, in order to survive a restart."),
      ] }),
    ],
    log: [
      q("log1", "log-lab", "A leader has stored an entry on itself and one follower, out of five nodes. It crashes. Was the client told “done”?", [
        y("No, two of five is not a majority", "Yes. The entry may survive or vanish, and no promise has been broken either way."),
        n("Yes, because one copy is safe", "One extra copy is not enough. The remaining three could elect someone who never saw it."),
        n("Yes, the leader confirms its own writes", "It must first hear that a majority has stored it."),
      ], { ask: "A leader has an entry on three of five nodes and tells the client “done”. Then it dies for good. Can the entry be lost?", options: [
        y("No, a winner needs a holder’s vote", "Yes. Any majority includes one of the remaining holders, and it refuses candidates that lack the entry."),
        n("Yes, only two copies are left", "Two are left out of four. A winner needs three votes, so it must ask one of them."),
        n("Yes, if another node starts first", "Starting first does not help. Holders refuse a candidate whose log is behind."),
      ] }),
      q("log2", "log-reads", "A system writes through consensus, but lets the leader answer reads from its own memory without checking. What can happen?", [
        y("An ex-leader serves an old value", "Yes. It needs a majority to confirm that it still leads."),
        n("Nothing, the leader has all writes", "The current leader has. This one may no longer be current."),
        n("Followers will reject the read", "They never hear about it. That is the problem."),
      ], { ask: "A setting allows an out-of-date copy to become leader when no other is available. What do you trade?", options: [
        y("Confirmed writes for a faster return", "Yes. That is unclean leader election."),
        n("Read speed for write speed", "Neither changes much. You are trading safety."),
        n("Nothing, the copy catches up later", "It is the leader now. The others will be made to match it."),
      ] }),
    ],
    limits: [
      q("limits1", "limits-size", "A five-node cluster cannot keep up with writes. Someone suggests seven nodes. What will happen?", [
        y("It will be no faster, and probably slower", "Yes. Each write goes to every node and waits for four instead of three."),
        n("Writes will spread over more nodes", "Every node stores every entry. Nothing is divided. You would need shards for that."),
        n("Nothing, the majority stays the same", "It goes from three to four."),
      ], { ask: "You have four voters. How many can fail?", options: [
        y("One, the same as with three", "Yes. Four voters need three for a majority."),
        n("Two, which is half", "Two left out of four is not more than half."),
        n("Two, if they fail one at a time", "The voter list does not shrink by itself. Two left still cannot form three."),
      ] }),
      q("limits2", "limits-timeout", "Across two regions, your cluster elects a new leader every few minutes, though no node crashes. What is the first suspect?", [
        y("Too short an election timeout", "Yes. Delays jump, heartbeats arrive late, and followers panic."),
        n("Too few nodes in the cluster", "Adding voters would not make the heartbeats arrive sooner."),
        n("A node that lies about its term", "These algorithms assume nobody lies, and a slow network is far more common."),
      ], { ask: "One link of ten is dead and the leader changes every few seconds. What fixes it?", options: [
        y("Asking “would you vote for me?” first", "Yes. The pre-vote stops an owl from disturbing a leader that others can hear."),
        n("Raising the number of voters", "The one badly placed owl would go on calling elections."),
        n("Letting any owl accept writes", "That is split brain, a much worse problem."),
      ] }),
    ],
    coord: [
      q("coord1", "coord-lab", "A worker holds a lease, freezes for a minute, wakes, and writes. The lease had passed to someone else. What stops the damage?", [
        y("Storage that refuses the older token", "Yes. The check has to be where the write lands."),
        n("The worker checking its lease first", "It may freeze again right after the check. There is always a gap."),
        n("A longer lease", "That makes it rarer, and makes every real crash slower to recover from."),
      ], { ask: "Your storage cannot check tokens. The job “send monthly statements” uses only a lease. What can you say about it?", options: [
        y("It may occasionally run twice", "Yes. A lease narrows the odds. It does not make two runs impossible."),
        n("It will run exactly once", "Not if a holder pauses past its lease and carries on."),
        n("It may never run", "If a holder dies, the lease expires and another takes over. That part works."),
      ] }),
      q("coord2", "coord-not", "Which of these belongs in etcd or ZooKeeper?", [
        y("Who leads each shard", "Yes. Small, important, and it rarely changes."),
        n("Page views per second", "It changes far too often. Every write needs a majority."),
        n("User-uploaded images", "Far too large. The data should fit in memory."),
      ], { ask: "A cluster has 2,000 nodes. How many should vote in its coordination service?", options: [
        y("Three or five", "Yes. The rest are clients of that small group."),
        n("All 2,000, for safety", "Every decision would wait for 1,001 of them."),
        n("One, to keep it simple", "Then its failure stops everything."),
      ] }),
    ],
    night: [
      q("night1", "night-one", "Which plan spends agreement most wisely?", [
        y("Consensus only for who owns what", "Yes. Pay for it only where the facts must never fork."),
        n("Consensus for everything, to be safe", "Safe, but each read and write waits for a majority, and the minority side goes dark for things that did not matter."),
        n("Eventual consistency everywhere, for speed", "Fast, until two couriers own one locker."),
      ], { ask: "You need automatic failover for a database. What is the most dangerous option?", options: [
        y("A script that reacts to failed pings", "Yes. It promotes a replica on one machine’s word, and one missed ping is not agreement. You can end up with two leaders."),
        n("An etcd-backed lease for leadership", "That is a sound base, provided that writes are fenced."),
        n("A database with Raft built in", "That is about the safest choice you can make."),
      ] }),
      q("night2", "night-one", "What makes a group of machines behave like one careful clerk?", [
        y("Agreeing on one order of operations", "Yes. The same operations in the same order give every copy the same state."),
        n("Synchronising their clocks", "It helps with rough order. It does not settle who won."),
        n("Copying data as fast as possible", "Fast copies still disagree at the moment that matters."),
      ], { ask: "Two replicas start equal and apply the same log. What else is needed for them to stay equal?", options: [
        y("Each step must be deterministic", "Yes. A random number or a local clock inside a step would split them."),
        n("They must run at the same speed", "One may lag. It will reach the same state later."),
        n("They must vote on each result", "The vote was on the order. The results follow by themselves."),
      ] }),
    ],
  };
})();
