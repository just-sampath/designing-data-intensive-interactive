/* Checks: three questions per sheet. a = first, b = a gentler angle after a miss, c = the same idea in a new form, used later. */
window.Checks = {
 "1": [
  {
   "q": "A signup handler saves the user to PostgreSQL and then adds them to a mailing-list service. What is the main risk over a year of traffic?",
   "o": [
    {
     "t": "Some users end up in one list and not the other, silently",
     "why": "Right. Any crash or reordering between the two writes leaves a difference that nothing repairs.",
     "ok": true
    },
    {
     "t": "Signup slows down as the list grows",
     "why": "It may add time, but slowness is visible and fixable. The quiet problem is that the two lists drift apart and nobody is told."
    },
    {
     "t": "PostgreSQL rolls back the user whenever the second call fails",
     "why": "It cannot. The transaction covers PostgreSQL only, and it may already have committed when the second call fails."
    }
   ]
  },
  {
   "q": "Two caches both read the same change log. One is five minutes behind. What will happen?",
   "o": [
    {
     "t": "It catches up and then matches the other",
     "why": "Right. Same entries, same order, same result. It only needs time.",
     "ok": true
    },
    {
     "t": "They stay different until someone clears both of them",
     "why": "That would be true if each had received its own copy of the writes in its own order. Here both follow one list, so the late one arrives at the same place."
    },
    {
     "t": "The slow one has to copy its contents from the fast one",
     "why": "No copying is needed. The log holds everything it missed."
    }
   ]
  },
  {
   "q": "A teammate suggests a distributed transaction over the database and the search index, \"so they always match\". What is the strongest objection?",
   "o": [
    {
     "t": "If either one is down, neither can accept writes",
     "why": "Right. You would tie the health of your main database to the health of your search engine.",
     "ok": true
    },
    {
     "t": "A distributed transaction cannot keep two stores in step",
     "why": "It can. That is what it is for. The trouble is what happens to everyone else when one participant fails, and how few products support it well."
    },
    {
     "t": "A search index can stay out of date",
     "why": "It does need to match, soon enough. A log gets it there without tying the two together."
    }
   ]
  }
 ],
 "2": [
  {
   "q": "Why does an index build have to process a backlog at the end?",
   "o": [
    {
     "t": "The snapshot misses the writes made during the scan",
     "why": "Right. The snapshot is frozen on purpose, so later writes have to be added afterwards.",
     "ok": true
    },
    {
     "t": "The scan reads rows in the wrong order",
     "why": "Order is handled by sorting. The gap comes from rows that changed after the snapshot was taken."
    },
    {
     "t": "Readers can then use the index sooner",
     "why": "It does the opposite, as readers have to wait a little longer. It is there so the index is correct."
    }
   ]
  },
  {
   "q": "You add a new search cluster to a running system with CDC. What should it do first?",
   "o": [
    {
     "t": "Load a snapshot, then follow the changes made since",
     "why": "Right. The same recipe as an index build.",
     "ok": true
    },
    {
     "t": "Follow changes from now on",
     "why": "Records that nobody edits never appear in the change stream. Everything old would stay missing."
    },
    {
     "t": "Have the app send every new write to it directly",
     "why": "That is a dual write. You would be back to two orders."
    }
   ]
  },
  {
   "q": "The sales team wants one query that combines rows from PostgreSQL with files in cloud storage. Nothing has to be copied or kept in step. What fits?",
   "o": [
    {
     "t": "A federated query engine such as Trino",
     "why": "Right. This is about reading across stores, and federation joins them at read time.",
     "ok": true
    },
    {
     "t": "A change stream from PostgreSQL to the files",
     "why": "That keeps a second store up to date. Here nobody needs a second copy, only one question over both."
    },
    {
     "t": "A distributed transaction over both stores",
     "why": "A transaction coordinates writes. This request only reads."
    }
   ]
  }
 ],
 "3": [
  {
   "q": "The recommendations service, which reads your event log, is down for an hour. What do shoppers notice?",
   "o": [
    {
     "t": "Slightly old recommendations, and nothing else",
     "why": "Right. The log holds the events, and the service catches up afterwards.",
     "ok": true
    },
    {
     "t": "Checkout fails, because the log cannot deliver",
     "why": "The log does not need to deliver to be written to. Checkout appends its event and carries on."
    },
    {
     "t": "Recommendations miss that hour for good",
     "why": "They would if events were simply sent and forgotten. A log keeps them until the reader returns, as long as it stores enough history."
    }
   ]
  },
  {
   "q": "Why is an ordered log easier to use across different products than a shared transaction?",
   "o": [
    {
     "t": "Each one only has to read in order and handle repeats",
     "why": "Right. Almost any store can do that much.",
     "ok": true
    },
    {
     "t": "Appending to a log is always faster than any transaction",
     "why": "Speed is not the point. The two approaches make different demands on the products involved."
    },
    {
     "t": "Readers see new data at once",
     "why": "Readers lag. The gain is that they do not need a common commit protocol."
    }
   ]
  },
  {
   "q": "Your startup has one PostgreSQL, 40 requests a second and three developers. Someone proposes Kafka, Elasticsearch and Flink. What do you say?",
   "o": [
    {
     "t": "Stay with PostgreSQL until it cannot do something we need",
     "why": "Right. Separate parts give you breadth, and they cost you upkeep.",
     "ok": true
    },
    {
     "t": "Do it now, because moving to those tools later will be harder",
     "why": "A design built for imagined scale is often the thing that has to be migrated away from. Wait for a real need."
    },
    {
     "t": "Yes, because one database is a single point of failure",
     "why": "A follower replica solves that. More kinds of systems means more things that can fail."
    }
   ]
  }
 ],
 "4": [
  {
   "q": "You need to change how an order-history view is built. What makes the change safe?",
   "o": [
    {
     "t": "Building beside the old view and moving readers slowly",
     "why": "Right. At every point there is a working view to go back to.",
     "ok": true
    },
    {
     "t": "Testing the new code very carefully on a copy of the data",
     "why": "Good practice, and not enough. Real readers find what tests miss, and then you want a quick way back."
    },
    {
     "t": "Running it at 3 a.m.",
     "why": "Fewer people see it break, but it still breaks, and you still have no way back."
    }
   ]
  },
  {
   "q": "The new view shows wrong numbers for one customer after you moved 10% of readers to it. What next?",
   "o": [
    {
     "t": "Send those readers back, fix the code and replay the log",
     "why": "Right. The log has not changed, so another replay costs only machine time.",
     "ok": true
    },
    {
     "t": "Edit the wrong rows by hand",
     "why": "The next replay would put them back. Fix the function that produced them."
    },
    {
     "t": "Correct the events in the log so that the view comes out right",
     "why": "The events are what happened. Only the code that reads them is wrong."
    }
   ]
  },
  {
   "q": "You replay last year's events this afternoon to get \"loans per day\". Which time do you group by?",
   "o": [
    {
     "t": "The time stored in each event",
     "why": "Right. Otherwise the whole year would land on today.",
     "ok": true
    },
    {
     "t": "The time the processor handles it",
     "why": "Every event is being handled this afternoon, so you would get one very tall bar."
    },
    {
     "t": "Either one, since the order is the same",
     "why": "Order can match while the dates are completely different."
    }
   ]
  }
 ],
 "5": [
  {
   "q": "A user changes their display name twice in a row. How do you make sure the later one wins everywhere?",
   "o": [
    {
     "t": "Use the user ID as the key, so both go to one shard",
     "why": "Right. Order within a shard is kept for you.",
     "ok": true
    },
    {
     "t": "Put all events for all users in one log",
     "why": "It works, and it forces your whole system through one leader to solve a problem that involves one user."
    },
    {
     "t": "Compare the clock times that the servers gave the changes",
     "why": "Clocks on different machines disagree, sometimes by more than the gap between the two changes."
    }
   ]
  },
  {
   "q": "Two events sit in different shards and neither caused the other. Which should be applied first?",
   "o": [
    {
     "t": "It does not matter",
     "why": "Right. They are concurrent, so no order is wrong.",
     "ok": true
    },
    {
     "t": "The one with the earlier clock",
     "why": "You may choose that rule, but it reflects no real truth. Nothing depends on the choice."
    },
    {
     "t": "Consensus has to decide",
     "why": "That would be a lot of coordination to answer a question nobody asked."
    }
   ]
  },
  {
   "q": "A shared shopping list merges edits correctly, whatever order they arrive in. When is that not enough?",
   "o": [
    {
     "t": "When handling an edit also charges a card",
     "why": "Right. The list can be merged afterwards. The charge has already gone out.",
     "ok": true
    },
    {
     "t": "When edits from one phone arrive hours late",
     "why": "That is what it is designed for. The merge gives the same result."
    },
    {
     "t": "When two people change the same item",
     "why": "It has a rule for that case. Its limit is effects outside the data."
    }
   ]
  }
 ],
 "6": [
  {
   "q": "An order service calls the tax service on every order. The tax service goes down. What would a subscribed local table change?",
   "o": [
    {
     "t": "Orders continue, using the last tax rules received",
     "why": "Right. The rules may be a little old, and the shop stays open.",
     "ok": true
    },
    {
     "t": "Nothing, because each order needs the service",
     "why": "It needs the rules, not the service itself at that moment. A subscription delivers them ahead of time."
    },
    {
     "t": "Orders wait in a queue until it returns",
     "why": "They could, but with a local copy there is nothing to wait for."
    }
   ]
  },
  {
   "q": "A replay of last spring's support tickets now files many of them under the wrong team. The tickets are unchanged. Likely cause?",
   "o": [
    {
     "t": "The code looked up who is on which team today",
     "why": "Right. People have changed teams since. A join with changing data needs the version that was valid then.",
     "ok": true
    },
    {
     "t": "Replaying always changes results a little",
     "why": "A deterministic function with the same input gives the same output. Some input must have changed."
    },
    {
     "t": "Some tickets were processed twice",
     "why": "Then you would see duplicates. Here each ticket appears once with the wrong team, so look at the lookup."
    }
   ]
  },
  {
   "q": "Why is application logic usually kept out of the database?",
   "o": [
    {
     "t": "Deploying and versioning code there is awkward",
     "why": "Right. It can be done, but everything around it is hard work.",
     "ok": true
    },
    {
     "t": "Databases are not able to run application code",
     "why": "They can, through triggers and stored procedures."
    },
    {
     "t": "Code that runs inside a database is slower",
     "why": "It is often faster, being so close to the data. The trouble is running and changing it over the years."
    }
   ]
  }
 ],
 "7": [
  {
   "q": "A report is opened twice a month. Its inputs change a thousand times an hour. When should it be computed?",
   "o": [
    {
     "t": "When somebody opens it",
     "why": "Right. Computing it on every change would waste nearly all the work.",
     "ok": true
    },
    {
     "t": "On every change, so that it is always ready",
     "why": "That is hundreds of thousands of updates for two readings."
    },
    {
     "t": "Either way, since the total work is the same",
     "why": "The total work differs enormously. Multiply each cost by how often it happens."
    }
   ]
  },
  {
   "q": "What do a cache, an index and a materialized view have in common?",
   "o": [
    {
     "t": "They do work early so that reads are cheaper",
     "why": "Right. They are different positions on one dial.",
     "ok": true
    },
    {
     "t": "They are systems of record",
     "why": "All three are derived. You could delete them and build them again."
    },
    {
     "t": "They make both reads and writes faster than before",
     "why": "They make writes slower, since there is more to update."
    }
   ]
  },
  {
   "q": "A weather site covers 200,000 places. Fifty big cities get nearly all the visits. What do you prepare in advance?",
   "o": [
    {
     "t": "The fifty cities, and work out the rest on demand",
     "why": "Right. The dial can sit in a different place for each kind of data.",
     "ok": true
    },
    {
     "t": "Every place, so that no visitor ever has to wait for a page",
     "why": "Each new forecast would then update 200,000 pages, most of which nobody opens."
    },
    {
     "t": "Nothing, as forecasts change too often",
     "why": "Then the same few city pages are worked out again for every visitor."
    }
   ]
  }
 ],
 "8": [
  {
   "q": "A tablet has been in a drawer for two days. It kept the offset of the last change it saw. What does it need?",
   "o": [
    {
     "t": "The changes after that offset",
     "why": "Right. It is a consumer that was away for a while.",
     "ok": true
    },
    {
     "t": "A full download, since too much has changed",
     "why": "Possibly, if the server no longer keeps two-day-old changes. Otherwise the offset says exactly what is missing."
    },
    {
     "t": "Nothing, because the changes were queued on the device",
     "why": "The device was off, so nothing reached it. The changes are waiting in the log."
    }
   ]
  },
  {
   "q": "An offline app lets you rename a shared folder. When it reconnects, the server refuses. What was wrong in the design?",
   "o": [
    {
     "t": "Nothing, if the app then tells the user and corrects itself",
     "why": "Right. An offline action is a request that can still be turned down.",
     "ok": true
    },
    {
     "t": "Renaming should be blocked while offline",
     "why": "That gives up the main benefit. Most renames do succeed."
    },
    {
     "t": "The server should accept the change, because the user made it first",
     "why": "The server cannot know who was first, and two people could have chosen different names."
    }
   ]
  },
  {
   "q": "A dashboard polls every 30 seconds. What does a server-sent event stream improve?",
   "o": [
    {
     "t": "Changes appear sooner, and no request is wasted",
     "why": "Right. The server speaks only when it has something to say.",
     "ok": true
    },
    {
     "t": "The page needs no first load",
     "why": "The page still needs a starting state to apply changes to."
    },
    {
     "t": "It keeps working while the user is offline",
     "why": "No connection works offline. What helps there is the local copy."
    }
   ]
  }
 ],
 "9": [
  {
   "q": "How does a subscription differ from a one-off query in the stream-join view?",
   "o": [
    {
     "t": "It stays, and also meets changes that arrive later",
     "why": "Right. The one-off is dropped as soon as it has been answered.",
     "ok": true
    },
    {
     "t": "It reads from a separate table",
     "why": "Both meet the same table. The difference is how long the question is remembered."
    },
    {
     "t": "It is always stored on disk, and a one-off query never is",
     "why": "Either could be stored. What matters is whether later changes meet it."
    }
   ]
  },
  {
   "q": "A dispatcher sent an ambulance the long way round, \"because the map showed the bridge closed\". How could you check that afterwards?",
   "o": [
    {
     "t": "Find the record of what the map showed at that moment",
     "why": "Right. If reads are stored with their answers, the decision can point to one.",
     "ok": true
    },
    {
     "t": "Look at the map now, and see whether the bridge is closed",
     "why": "That shows today's answer. You need the one from the moment they decided."
    },
    {
     "t": "Replay all the calls and ambulance trips from that evening",
     "why": "Those tell you what was done. What the screen displayed was a read, and reads are not usually kept."
    }
   ]
  },
  {
   "q": "Four shards each report their average response time. How do you get the overall average?",
   "o": [
    {
     "t": "Have each one send its total and its count",
     "why": "Right. Add up the totals, add up the counts, and divide once.",
     "ok": true
    },
    {
     "t": "Take the average of the four averages",
     "why": "A shard with ten requests would then count as much as one with ten million."
    },
    {
     "t": "Use the average from the busiest shard",
     "why": "It is only a local fact. The other three may look quite different."
    }
   ]
  }
 ],
 "10": [
  {
   "q": "Where should the request ID be created so that a person who taps twice is charged once?",
   "o": [
    {
     "t": "In the client, when the form is opened",
     "why": "Right. Both taps then carry the same ID.",
     "ok": true
    },
    {
     "t": "In the client, each time the button is tapped",
     "why": "Each tap would get its own ID, so the server would see two different wishes."
    },
    {
     "t": "In the API gateway, before anything else runs",
     "why": "The gateway sees two separate requests and gives each one its own ID."
    }
   ]
  },
  {
   "q": "Your message broker advertises exactly-once delivery. Can a customer still be billed twice?",
   "o": [
    {
     "t": "Yes, if the request reaches the broker twice",
     "why": "Right. The broker removes only the duplicates it can recognise.",
     "ok": true
    },
    {
     "t": "No, that is what exactly-once means",
     "why": "It covers the broker's own part of the journey. A second tap arrives as a new message."
    },
    {
     "t": "Only if the database is not serializable",
     "why": "Isolation deals with transactions running at the same time. Two separate, valid charges satisfy it perfectly."
    }
   ]
  },
  {
   "q": "A file is sent over TLS and arrives corrupted. How is that possible?",
   "o": [
    {
     "t": "It was damaged before sending or after receiving",
     "why": "Right. TLS protects the trip and nothing outside it.",
     "ok": true
    },
    {
     "t": "TLS hides data but does not notice changes",
     "why": "It does detect changes on the way. The damage must have happened outside that stretch."
    },
    {
     "t": "It is not possible",
     "why": "The original is one place to look, but a bug or a bad disk at the receiving end would do it too."
    }
   ]
  }
 ],
 "11": [
  {
   "q": "Two talks must not get the same stage at the same hour. Which key should pick the shard?",
   "o": [
    {
     "t": "The stage plus the hour",
     "why": "Right. Competing requests then meet in one place, in one order.",
     "ok": true
    },
    {
     "t": "The ID of the speaker",
     "why": "Two speakers have different IDs, so their requests may go to different shards, and neither shard sees the clash."
    },
    {
     "t": "The time the request was sent",
     "why": "Requests for the same stage sent at different moments would go to different shards."
    }
   ]
  },
  {
   "q": "Two regions both accept bookings locally and sync later. What can you not promise?",
   "o": [
    {
     "t": "That a clash is refused straight away",
     "why": "Right. The other region's booking may not have arrived yet.",
     "ok": true
    },
    {
     "t": "That an accepted booking survives a crash",
     "why": "Each region can store its own bookings safely. Clashes are the problem."
    },
    {
     "t": "That both regions end up with the same data",
     "why": "They can, once they sync and apply a rule. By then someone may have been told \"yes\" wrongly."
    }
   ]
  },
  {
   "q": "Why can a log-based uniqueness check be spread over many shards?",
   "o": [
    {
     "t": "Different values never have to be compared",
     "why": "Right. Each shard decides on its own values, alone.",
     "ok": true
    },
    {
     "t": "The shards vote on each request",
     "why": "No voting is needed. The one shard that owns the value decides."
    },
    {
     "t": "Any clashes between shards are repaired afterwards",
     "why": "In this scheme they are prevented. The first request in the log wins."
    }
   ]
  }
 ],
 "12": [
  {
   "q": "A processor sends one of its two output messages and then crashes. What happens after the restart?",
   "o": [
    {
     "t": "It sends both messages again, and readers skip the repeat",
     "why": "Right. It rereads the request, and the shared ID makes the second copy harmless.",
     "ok": true
    },
    {
     "t": "It sends only the second message, which is the one still missing",
     "why": "It does not remember how far it got, because its place was never saved. It starts that request again."
    },
    {
     "t": "The first message is rolled back",
     "why": "Messages in a log cannot be taken back, and the request is still there to be read again."
    }
   ]
  },
  {
   "q": "In the three-ledger design, what takes the place of an atomic commit?",
   "o": [
    {
     "t": "The first append of the claim",
     "why": "Right. After that, everything else is certain to follow.",
     "ok": true
    },
    {
     "t": "The hold on the saw",
     "why": "The hold keeps others away while the question is open. It happens after the claim has already been recorded."
    },
    {
     "t": "The last ledger to finish",
     "why": "If the end were the deciding moment, a crash in the middle would leave you stuck. The beginning decides."
    }
   ]
  },
  {
   "q": "Why must a processor not call an outside credit-score service while deciding?",
   "o": [
    {
     "t": "After a crash it might get a different answer",
     "why": "Right. It could then contradict messages it has already sent.",
     "ok": true
    },
    {
     "t": "A network call would slow the log down",
     "why": "It would be slow, but the danger is worse than that. One attempt could say yes and the next could say no."
    },
    {
     "t": "Processors cannot make network calls",
     "why": "It is able to. Put the score in the request event beforehand, and the decision can be repeated safely."
    }
   ]
  }
 ],
 "13": [
  {
   "q": "Three products added in spring still cannot be found by your shop's search. Newer ones show up within seconds. What kind of problem is it?",
   "o": [
    {
     "t": "Integrity: waiting will not repair it",
     "why": "Right. Lag would have gone away by now. Those three were lost on the way.",
     "ok": true
    },
    {
     "t": "Timeliness: the index is behind",
     "why": "Newer products arrive within seconds, so the index is not behind. It skipped something."
    },
    {
     "t": "Neither: search is only approximate",
     "why": "Ranking can be approximate. A product that is missing from the index is simply missing."
    }
   ]
  },
  {
   "q": "For which of these is \"accept now, apologise if needed\" a poor choice?",
   "o": [
    {
     "t": "Releasing a prisoner from custody",
     "why": "Right. You cannot easily undo it, so check first.",
     "ok": true
    },
    {
     "t": "Selling the last three umbrellas in the shop",
     "why": "If two are sold twice, you reorder or refund. The apology is cheap."
    },
    {
     "t": "Reserving a table for Saturday evening",
     "why": "A clash is awkward, and a free drink usually settles it."
    }
   ]
  },
  {
   "q": "A system spans two regions, copies data in the background and never waits for the other side. What can it still guarantee?",
   "o": [
    {
     "t": "Nothing is lost, and derived data matches its input",
     "why": "Right. Integrity does not need the regions to wait for each other.",
     "ok": true
    },
    {
     "t": "Everyone sees the latest data",
     "why": "That would need coordination between the regions on each read or write."
    },
    {
     "t": "Clashing bookings are refused on the spot in both regions",
     "why": "Each region could say yes to the same slot before the other one hears about it."
    }
   ]
  }
 ],
 "14": [
  {
   "q": "A bug made your report code skip refunds. Which check finds it?",
   "o": [
    {
     "t": "Comparing it with separately written code",
     "why": "Right. Only something that does not share the bug can disagree with it.",
     "ok": true
    },
    {
     "t": "Running the same report again from the log",
     "why": "Same code, same bug, same wrong number."
    },
    {
     "t": "Verifying the hashes on every entry in the log",
     "why": "The log is fine. The fault is in the code that reads it."
    }
   ]
  },
  {
   "q": "Backups have succeeded every night for two years. What do you actually know?",
   "o": [
    {
     "t": "That some files were written, and nothing more",
     "why": "Right. Whether they can be restored is unknown until you try.",
     "ok": true
    },
    {
     "t": "That the data is safe if the database dies",
     "why": "The files could be empty, damaged or missing a table. It has happened to real companies."
    },
    {
     "t": "That the backup software is free of bugs",
     "why": "A success message says that the program finished. It may have finished the wrong thing."
    }
   ]
  },
  {
   "q": "Auditors want to be able to prove that a record was in your log last June. Why might a Merkle tree be enough, without a blockchain?",
   "o": [
    {
     "t": "Nobody here needs strangers to agree on an order",
     "why": "Right. The hashes are cheap. Agreement between parties who do not trust each other is the expensive part.",
     "ok": true
    },
    {
     "t": "It stops anyone from changing old records",
     "why": "It reveals changes. It does not prevent them."
    },
    {
     "t": "Blockchains do not use hashes",
     "why": "They use them heavily, and Merkle trees as well."
    }
   ]
  }
 ],
 "15": [
  {
   "q": "A bakery with 50 orders a day wants an event-driven system \"like the big companies\". What do you suggest?",
   "o": [
    {
     "t": "One database, with a request ID on the order form",
     "why": "Right. It covers their needs, and it prevents double orders from the first day.",
     "ok": true
    },
    {
     "t": "A log, a search engine and a stream processor",
     "why": "Three systems to look after for one order every ten minutes. Nothing here needs them."
    },
    {
     "t": "A shared spreadsheet",
     "why": "It may even work, but two people editing at once and repeated orders will hurt. One small database costs little."
    }
   ]
  },
  {
   "q": "Which rule holds whether you use one database or ten systems?",
   "o": [
    {
     "t": "Each fact is written first in one place",
     "why": "Right. Everything else, large or small, follows from that.",
     "ok": true
    },
    {
     "t": "Each service gets a database of its own",
     "why": "That is one way to organise teams. It is not needed to be correct."
    },
    {
     "t": "Each read goes to a cache before the database",
     "why": "Caches are optional. Many systems never need one."
    }
   ]
  },
  {
   "q": "Your design has a log, derived views, request IDs and sharded checks. What is still missing?",
   "o": [
    {
     "t": "Something that checks the results from end to end",
     "why": "Right. All of the parts can have bugs, including yours.",
     "ok": true
    },
    {
     "t": "A distributed transaction to tie it together",
     "why": "You built it so that you would not need one."
    },
    {
     "t": "Nothing, because each part is reliable",
     "why": "Each one probably is. A rare failure in any of them can still go unnoticed for months."
    }
   ]
  }
 ]
};
