/* Every idea has two questions: A meets you after the machine, B comes back later or in a test-out.
   Options are [text, isRight, reply]. Replies answer the specific mistake. */
window.Quiz = {
  reads: { s: 1, idea: 'copy or split',
    A: ['A news site: 40 GB of articles, 50 writes a second, 200,000 reads a second. What first?', [
      ['Shard the articles by ID, so each machine serves a part', 0, 'Sharding would share the reads out, but you would pay the whole bill to split 40 GB that fits on a laptop. Copies serve reads without breaking joins or transactions.'],
      ['Add read replicas, maybe a cache', 1, 'Yes. Data and writes are small, only reads are big, and copies solve exactly that.'],
      ['Buy a bigger disk', 0, 'Disk is not the trouble: 40 GB fits anywhere. The machine is running out of ability to answer reads.']]],
    B: ['Your database takes 60,000 writes a second and one machine manages 20,000. You add four read replicas. What happens to writes?', [
      ['Each machine now does a fifth of them', 0, 'That would be sharding. A replica is a full copy, so it has to repeat every single write.'],
      ['Nothing improves', 1, 'Right. Every copy still applies every write. Replicas multiply reads. Only splitting the data divides the writes.'],
      ['Writes get four times faster', 0, 'More machines does not mean more write room when all of them hold the same data. Each still faces 60,000 writes a second.']]] },
  key: { s: 1, idea: 'the partition key',
    A: ['A shared inbox app shards its messages by <em>mailbox</em>. Which request opens a single jar?', [
      ['Every unread message in the company', 0, 'Unread messages sit in every mailbox, and the mailboxes are spread over all the jars. This one asks everybody.'],
      ['The newest messages in the "billing" mailbox', 1, 'Yes. The request names the partition key, so the database knows exactly where to look.'],
      ['The message with ID 90210, whatever mailbox it is in', 0, 'An ID alone does not say which mailbox the message is in, so the database has to ask every shard. Pass the mailbox along and it becomes one jar.']]],
    B: ['Orders are sharded by customer ID. Support searches by order number only. What does the database do?', [
      ['Works out the shard from the order number', 0, 'The shard comes from the customer ID. An order number says nothing about which customer it belongs to.'],
      ['Asks every shard', 1, 'Right. Without the partition key there is no way to know where to look. An index or a customer hint would fix it.'],
      ['Returns an error', 0, 'Most databases will still answer. They simply have to ask everyone, which is slow rather than impossible.']]] },
  terms: { s: 1, idea: 'shards, partitions and copies',
    A: ['A colleague says: "We partitioned the events table by month in Postgres, so writes now scale out." What is wrong?', [
      ['Nothing, partitioning and sharding are the same thing', 0, 'In many products the words mean the same. In PostgreSQL a partitioned table is still on one machine, so there is no second machine to help with the writes.'],
      ['The pieces are all still on one machine', 1, 'Yes. It makes dropping an old month quick, but one machine still takes every write.'],
      ['It should have been done by week', 0, 'Smaller pieces on the same machine still share the same disk and CPU.']]],
    B: ['Six machines hold twelve shards, three copies of each. How many leaders does one shard have?', [
      ['One', 1, 'Right. Each shard has one leader and here two followers. A single machine can lead some shards and follow others.'],
      ['Three, one for each copy', 0, 'Three copies, but only one of them takes the writes. The other two repeat them.'],
      ['Six, one on each machine', 0, 'Leading is per shard, not per machine. With twelve shards on six machines, each machine would lead about two.']]] },
  tenant: { s: 2, idea: 'sharding by tenant',
    A: ['You have 9,000 free-tier tenants of 5 MB each and 3 of 2 TB. Best packing?', [
      ['A shard for each tenant', 0, 'Nine thousand 5 MB shards is mostly overhead: connections, files and migrations for almost no data.'],
      ['Group the small ones, give each big one its own', 1, 'Yes. Just plan how a small tenant moves out on the day it grows.'],
      ['Everyone in one shard, with a good index on the tenant ID', 0, 'Then one heavy report from a 2 TB tenant slows all 9,002 others, which is what tenants in separate shards avoid.']]],
    B: ['A tenant deleted its own data by mistake at noon. When is the fix painless?', [
      ['When that tenant has a shard of its own', 1, 'Right. Restore one shard to 11:59 and no other customer notices.'],
      ['When there are plenty of replicas', 0, 'Replicas copy the delete too, within moments. You need a backup, and a way to restore only this tenant.'],
      ['When all tenants share one well backed-up database', 0, 'A restore would turn back the clock for everyone. You would have to restore elsewhere and pick out one tenant by hand.']]] },
  cell: { s: 2, idea: 'cells and moving tenants',
    A: ['Each group of tenants has its own shard, but all share one fleet of app servers. A bad release goes out. Who is down?', [
      ['Only the tenants on one shard', 0, 'The data is separate, but every tenant\'s requests pass through the same broken app servers.'],
      ['Everybody', 1, 'Yes. To contain that kind of fault, the app servers have to be split along the same lines. That is a cell.'],
      ['Nobody, the data is isolated', 0, 'Isolated data does not help if the code in front of it crashes.']]],
    B: ['A small tenant shares a shard with 200 others and has grown a hundredfold in a year. What do you need?', [
      ['A second index on the tenant ID', 0, 'An index finds its rows faster but leaves the load where it is. The shard is running out of room.'],
      ['A way to move that tenant while it is in use', 1, 'Right. Grouping small tenants is only safe if you can take one out again when it grows.'],
      ['A shard of its own for each of the other 200 tenants', 0, 'You would move 200 quiet tenants to relieve one busy one, and pay the overhead of 200 tiny shards.']]] },
  cuts: { s: 3, idea: 'cutting by key range',
    A: ['You give each jar the same number of letters. Why is one jar far fuller?', [
      ['The hash spreads the names poorly', 0, 'There is no hash here. Keys go to jars by alphabetical position alone.'],
      ['Names are not spread evenly over the alphabet', 1, 'Yes. Equal stretches of keys are not equal amounts of data, so the cuts have to follow the data.'],
      ['Sorted data takes more space than unsorted data does', 0, 'Sorting does not change size. Some letters simply start many more names than others.']]],
    B: ['A table is sharded by key range on postcode. Which query gets the most from that?', [
      ['All customers with postcodes 4000 to 4099', 1, 'Right. Those keys are neighbours in one shard, read in a single sweep.'],
      ['All customers named Ravi', 0, 'Names are not the key, so this has to look in every shard.'],
      ['The customer with the largest order last month', 0, 'Nothing about order size is in the key. All shards must check.']]] },
  counter: { s: 4, idea: 'growing keys on range shards',
    A: ['The key is an order number from a counter, with splitting switched on. After ten splits, how many shards share the new writes?', [
      ['All of them', 0, 'Splits cut old data into smaller pieces, but a new number is always the largest, so it skips all those pieces.'],
      ['One: the last', 1, 'Yes. You get more shards and exactly the same hot spot, now at the new end.'],
      ['The last two, one half each', 0, 'Just after a split it looks that way, but the half with the older numbers will never see a new record.']]],
    B: ['To cool down a hot last shard, a team swaps auto-increment IDs for UUIDv7, which begin with the current time. The table is sharded by key range. What happens?', [
      ['It cools down, because UUIDs look random and never repeat', 0, 'Only the tail is random. Range shards look at the front first, and the front is a clock.'],
      ['It stays hot: the newest ID is still the largest', 1, 'Right. A clock is only another counter. Hash the ID, or put something that varies in front of it.'],
      ['The heat moves to the first shard', 0, 'The first shard holds the smallest keys, and time does not run backwards. New IDs are still the largest.']]] },
  split: { s: 4, idea: 'splitting and pre-splitting',
    A: ['Why can a split make a struggling shard struggle more?', [
      ['It locks every other shard', 0, 'The others carry on. The trouble is inside the shard that is being split.'],
      ['All its data is rewritten while it is already busy', 1, 'Yes. The extra disk work lands on the one machine that has nothing to spare.'],
      ['The two halves together hold more data than the one did before', 0, 'They hold the same data between them. It is the rewriting that costs, not the result.']]],
    B: ['You launch tomorrow on an empty range-sharded table, and expect a flood of sign-ups keyed by email. What helps on the first morning?', [
      ['Nothing, the database will split by itself when it gets busy', 0, 'It will, but it starts with one shard. That one takes the whole flood until it is big enough to split, and splits under full load.'],
      ['Declaring boundaries now, from the usual first letters', 1, 'Right. That is pre-splitting, and it works because you can guess the shape of the keys.'],
      ['Merging shards in advance', 0, 'There is only one, and merging makes fewer. You want more jars ready, not fewer.']]] },
  hashfn: { s: 5, idea: 'what a shard hash needs',
    A: ['What must a hash function used for sharding have?', [
      ['Resistance to attackers', 0, 'That matters for passwords and signatures. Here the hash hides nothing. It only has to spread keys.'],
      ['Even spread, and the same answer on every machine', 1, 'Yes. If two processes disagree about a hash, one of them looks in the wrong shard.'],
      ['Similar keys get similar numbers, so that neighbours stay together', 0, 'The opposite. If neighbours stayed close, bunched-up keys would stay bunched up.']]],
    B: ['A cache written in Python picks a server with <code>hash(key) % 8</code>. Each worker restart drops the hit rate to almost nothing. Why?', [
      ['Eight servers is too few', 0, 'The number of servers did not change on restart. Something else in that line did.'],
      ['Python seeds string hashes differently in each process', 1, 'Right. After a restart the same key points to another server. Use a fixed hash such as Murmur3.'],
      ['Restarting the workers also clears what the cache servers had stored', 0, 'The workers restarted, not the cache servers. The data is still there, the workers are looking in the wrong place.']]] },
  modn: { s: 5, idea: 'hash modulo N',
    A: ['Guess before you run it: 9 racks, hash % racks, and you add a tenth. How many keys move?', [
      ['About 10%', 0, 'That is what the new rack <em>needs</em>. Modulo shuffles keys between the old racks too. Try it below.'],
      ['About half', 0, 'Reasonable, but it is worse. A key stays only if two different divisions leave the same remainder. Try it below.'],
      ['About 90%', 1, 'Yes, nine keys in ten. Watch it happen below.']]],
    B: ['Which change to a hash % N cluster moves the fewest keys?', [
      ['From 10 to 11 machines', 0, 'Ten in every eleven keys would move. One extra machine is the painful case.'],
      ['From 10 to 20 machines', 1, 'Right. Half stay, because a remainder by 20 either matches the old one or is 10 more. That is why some teams only ever double.'],
      ['From 10 to 9 machines', 0, 'Shrinking by one is as bad: about nine in ten move.']]] },
  fixed: { s: 6, idea: 'a fixed number of shards',
    A: ['With 60 jars you add a rack. For one given key, what changes?', [
      ['Its jar number', 0, 'The jar number is hash % 60, and 60 has not changed.'],
      ['At most the rack its jar stands on', 1, 'Yes. The key never leaves its jar. The jar may be wheeled somewhere else.'],
      ['Both its jar number and the rack it is on', 0, 'Only the second step, jar to rack, was edited. That is the whole benefit of having two steps.']]],
    B: ['Jar 12 is halfway through being copied from rack A to rack D. A write arrives for it. Who takes it?', [
      ['Rack D, since it is the future owner', 0, 'D only has half the data. It takes over when the copy is complete.'],
      ['Rack A, until the copy is done', 1, 'Right. The old assignment stays in force while the bytes travel.'],
      ['Nobody. Writes wait', 0, 'A move of many gigabytes takes a while, and stopping writes for that long is not acceptable. The old owner carries on.']]] },
  count: { s: 6, idea: 'choosing the shard count',
    A: ['You fixed 16 shards. The data went from 100 GB to 80 TB. What hurts?', [
      ['Too many shards to keep track of', 0, 'Sixteen is few. Look at the size of each: 5 TB.'],
      ['Each shard is enormous, and 16 machines is the ceiling', 1, 'Yes. Moving or recovering 5 TB takes ages, and a seventeenth machine would have nothing to hold.'],
      ['Nothing, since the hash still spreads the data evenly over them', 0, 'It does, into sixteen equal and gigantic shards. Even is not the same as manageable.']]],
    B: ['A startup has no idea if it will hold 10 GB or 100 TB. Which scheme bends best?', [
      ['A fixed 4,096 shards from the start', 0, 'At 10 GB that is 2.5 MB each: thousands of tiny shards of pure overhead.'],
      ['Hash ranges that split as they grow', 1, 'Right. One shard now, thousands later, each a sensible size.'],
      ['hash % machines', 0, 'This has no shard count to regret, but every growth step would move most of the data.']]] },
  compound: { s: 7, idea: 'keys with two parts',
    A: ['Key is (customer, date), hashed on customer only. Which question opens one jar?', [
      ['All orders in March', 0, 'March is spread over every customer, and customers are spread over every jar.'],
      ['Customer 42 in March', 1, 'Yes. The customer picks the jar, and inside it the dates are in order.'],
      ['Customers 40 to 49', 0, 'Hashing scattered those neighbours. Ten customers could be in ten different jars.']]],
    B: ['For "latest 20 messages in a room", which key suits a hash-sharded store?', [
      ['Hash on message ID', 0, 'One room\'s messages would be everywhere, so each page load asks every shard.'],
      ['Hash on room, sorted by time', 1, 'Right. One shard, one short read from the end.'],
      ['Hash on time, sorted by room', 0, 'Each instant gets its own shard, so one room\'s history is scattered again.']]] },
  hashrange: { s: 7, idea: 'ranges of hash values',
    A: ['Orders keep coming, stamped with consecutive numbers. Why does no hash-range shard become "the last one"?', [
      ['The database moves the boundaries all the time', 0, 'Boundaries only change when a shard splits or merges. The spreading happens earlier, before the range is even looked at.'],
      ['Consecutive keys get unrelated hashes', 1, 'Yes, so they fall in different ranges. The ranges are in order, but the keys no longer arrive in that order.'],
      ['Each shard takes turns', 0, 'Nobody takes turns. If shards did, you could never find a record again. The hash alone decides.']]],
    B: ['One customer sends so many writes that their shard keeps splitting. After a few splits it stops getting better. Why?', [
      ['The database ran out of machines', 0, 'More machines would not help. Think about what is left in the busy shard after several cuts.'],
      ['That customer is now alone in a shard', 1, 'Right, and one hash value cannot be cut. Splitting separates keys from each other. It cannot take one key apart.'],
      ['Splitting only works for key ranges, not for hash ranges', 0, 'It works for hash ranges as well. It has simply gone as far as it can with this key.']]] },
  minimum: { s: 8, idea: 'the least you can move',
    A: ['Four racks hold equal shares and a fifth joins. What is the least data that must move to be even again?', [
      ['None', 0, 'Then the new rack stands empty and you bought it for nothing.'],
      ['A fifth', 1, 'Yes. The newcomer needs its fair share, and nothing else has a reason to move. Now see who gets close.'],
      ['A quarter', 0, 'A quarter is what each rack held <em>before</em>. With five racks, a fair share is a fifth.']]],
    B: ['What does "consistent" mean in consistent hashing?', [
      ['All replicas return the same value', 0, 'That is replica consistency, an unrelated idea with an unlucky shared name.'],
      ['Keys mostly stay put when shards are added', 1, 'Right. Even spread, and as few moves as possible.'],
      ['The hash is the same in every programming language', 0, 'Useful, but not what the word means here. It is about what happens when shards are added or removed.']]] },
  score: { s: 8, idea: 'rendezvous hashing',
    A: ['In rendezvous hashing a fifth rack joins. Which keys move?', [
      ['Those for which the new rack scores highest', 1, 'Yes. The four old scores have not changed, so a key can only move to the newcomer, never between old racks.'],
      ['All of them, since every key is scored again', 0, 'They are scored again, but the old racks get the same scores as before. Only a higher fifth score changes the winner.'],
      ['The keys of the rack next to it', 0, 'There is no "next to" here, that is the loop. Each key looks at every rack separately.']]],
    B: ['Rack B dies in a rendezvous-hashed cluster. Where do its keys go?', [
      ['All to rack C', 0, 'That would double the load on C. Each key goes to its own second choice, and those differ.'],
      ['Each to the rack with its second-highest score', 1, 'Right. Second places are spread over all the others, so everyone takes a little.'],
      ['Nowhere, they are unreachable until B comes back', 0, 'If you keep copies, the data is still there. And the rule still names a winner among the racks that are left.']]] },
  vnodes: { s: 8, idea: 'many slices per machine',
    A: ['Why give each rack 16 slices of the loop when 1 would do?', [
      ['To keep 16 copies of the data, in case some of the racks fail', 0, 'Slices are not copies. Each still holds different data.'],
      ['Random slices vary in size, and many of them average out', 1, 'Yes. It also means a newcomer takes a little from many racks instead of a lot from one.'],
      ['To make lookups faster', 0, 'More slices make the table slightly longer to search. The gain is balance.']]],
    B: ['On a loop with one slice per machine, a machine dies. Who takes over its keys?', [
      ['Everyone, equally', 0, 'That happens with many slices each. With one slice there is just one neighbour next to the gap.'],
      ['The next machine on the loop, all of them', 1, 'Right. Its load may double at once, a second reason to use many small slices.'],
      ['Nobody, until somebody edits the map by hand', 0, 'The neighbour\'s slice simply stretches over the gap, so the keys do have an owner.']]] },
  hot: { s: 9, idea: 'hot keys beat the hash',
    A: ['You double the number of jars. One poll still gets half of all writes. What happens to the busiest jar?', [
      ['Its load halves', 0, 'All those writes carry one key, and one key cannot be in two jars.'],
      ['Almost no change', 1, 'Yes. It loses a few ordinary keys and keeps the monster.'],
      ['It moves to a new jar', 0, 'It might, and then that jar has the problem.']]],
    B: ['In a hash-sharded table of tracking events, one test device sends 30% of all writes. What will a better hash function do?', [
      ['Spread that device over all shards', 0, 'The same input always gives the same output, or you could never find the data again. One key, one shard.'],
      ['Nothing', 1, 'Right. Isolate the device, split its key, or ask why a test device is that chatty.'],
      ['Halve the problem', 0, 'Hash quality affects how <em>different</em> keys spread. This is one key.']]] },
  salt: { s: 9, idea: 'the price of salt',
    A: ['A key is read 5,000 times a second and hardly ever written. You salt it over 50 shards. What happens?', [
      ['Reads fall to 100 a second for each shard', 0, 'That works for writes, which pick one piece. A read needs <em>all</em> the pieces, so each shard still sees all 5,000.'],
      ['Every shard now gets 5,000 reads a second', 1, 'Yes: 250,000 reads in total to serve 5,000. For a read-hot key use a cache or replicas.'],
      ['Nothing changes', 0, 'Something gets much worse. Count how many pieces one read has to gather.']]],
    B: ['You salt the counter of a huge poll. What else must exist?', [
      ['A record of which keys are salted', 1, 'Right. Readers must know to gather 50 pieces for this poll and just 1 for every other.'],
      ['Salt on all the other counters as well, to be fair', 0, 'That would make each cheap read fifty times more expensive, for keys with no problem.'],
      ['A different hash function', 0, 'The hash is fine. It simply sees 50 different keys now.']]] },
  auto: { s: 10, idea: 'automatic rebalancing',
    A: ['Why did the automatic setting turn one slow rack into an outage?', [
      ['Rebalancing had a bug and copied the wrong shards', 0, 'It did what it was told. The trouble is <em>when</em> it did it.'],
      ['Copying shards added load at the worst moment', 1, 'Yes, and it was started by a detector that mistook slow for dead.'],
      ['Too few shards', 0, 'With any number of shards the copying still lands on busy machines.']]],
    B: ['National exam results go online at 10:00 tomorrow. When do you rebalance?', [
      ['Leave it to automation at 10:00', 0, 'It would be copying data in the worst minutes of the year, and may not catch up.'],
      ['Tonight, by hand', 1, 'Right. A known peak is the best argument for a person with a plan.'],
      ['At 10:05, once you have real numbers', 0, 'By then the shards are saturated, and splitting competes with the very writes you want to save.']]] },
  catchup: { s: 10, idea: 'splitting under load',
    A: ['The disk can write 200 MB a second. Customers use 120 of it. In this model, how long does a split take?', [
      ['A bit longer than usual', 0, 'Work it out: 80 MB a second are left for copying, while 120 MB of new data arrive to be copied as well.'],
      ['It never finishes', 1, 'Yes. New data arrives faster than the copy can take it over. You have to slow the writes, or split earlier.'],
      ['It depends on the size of the shard', 0, 'Size only decides how far behind it starts. When the gap grows every second, even a small shard never gets there.']]],
    B: ['Your busiest shard runs at 90% of its write limit and is due for a split. What is the sensible order?', [
      ['Split now, then look at the traffic', 0, 'The split needs disk time that is not there. It may never catch up, and customers feel it at once.'],
      ['Ease the load first, or wait for a quiet hour, then split', 1, 'Right. Throttle, shed or wait. A split needs slack.'],
      ['Leave it alone, since a shard splits faster when it is under pressure', 0, 'Pressure and the split want the same disk. More of one means less of the other.']]] },
  route: { s: 11, idea: 'who holds the map',
    A: ['What makes this harder than balancing load over app servers?', [
      ['There are more machines', 0, 'You can have far more app servers than database machines. The number is not the issue.'],
      ['Only machines holding that shard can answer', 1, 'Yes. The router must know which key is where, and that keeps changing.'],
      ['Databases use other network protocols than web servers do', 0, 'True, but beside the point. Any protocol needs to know <em>which</em> machine.']]],
    B: ['A client library keeps the shard map itself. A shard moves and the client has not heard. What should happen?', [
      ['The old machine returns "not found"', 0, 'Dangerous: the app would believe the record does not exist, when it only moved.'],
      ['The old machine forwards it or says where to go', 1, 'Right. Being wrong for a moment is normal, so the protocol has to plan for it.'],
      ['The client keeps retrying the same machine until it answers', 0, 'It would get the same answer forever. The client needs new information.']]] },
  gossip: { s: 11, idea: 'consensus or gossip',
    A: ['During the network cut, why did the notice board refuse one side?', [
      ['It crashed', 0, 'It is running. It refused on purpose.'],
      ['That side could not reach a majority', 1, 'Yes, so it must not decide. It gives up some availability so there is never more than one official map.'],
      ['Both changes were the same, so one was enough', 0, 'They were different, and that is why allowing both would be a problem.']]],
    B: ['Riak spreads its map by gossip and can end up with two versions. Why is that tolerable there?', [
      ['Gossip is faster than any split', 0, 'No speed helps when the cable between two halves is cut.'],
      ['It has no leaders and promises little consistency', 1, 'Right. Several machines may accept writes for the same data, and conflicts are sorted out afterwards.'],
      ['It never moves shards, so the versions hardly ever matter', 0, 'It does, whenever machines join or leave.']]] },
  local: { s: 12, idea: 'local or global index',
    A: ['Local index, four jars. You save a batch with two ingredients, both indexed. How many shards does the write touch?', [
      ['One', 1, 'Yes. Record and index entries sit in the same shard. Searches pay for that.'],
      ['Three', 0, 'That is the global index: one for the record, and one for each of the two ingredients.'],
      ['Four', 0, 'Four is how many a <em>search</em> asks. The write goes only where the record lives.']]],
    B: ['Your product is searched 500 times for each write, always by one field, with short result lists. Which index?', [
      ['Local, since writes are cheap', 0, 'You would optimise the rare thing. All 500 searches would ask every shard.'],
      ['Global', 1, 'Right. Many reads, few writes and short lists are what it is good at.'],
      ['None, scan everything', 0, 'Scanning each shard on each search is even more work than a local index.']]] },
  which: { s: 12, idea: 'which index for which job',
    A: ['Notes are sharded by user. People search for tags, always <em>inside their own notes</em>. Which index?', [
      ['Global, because it is a search', 0, 'It would work, but every saved note then touches extra shards, one for each tag. And you already know the user.'],
      ['Local, asked on the user\'s own shard', 1, 'Yes. The partition key is known, so the search opens one jar, and writes stay cheap.'],
      ['Local, asked on every shard', 0, 'Right kind of index, but there is no need to ask everyone. All of one user\'s notes are in one shard.']]],
    B: ['With a global index on email, you look up one email and then show the full profile. How many shards at most?', [
      ['One', 0, 'One gives you the ID from the list. The profile itself lives wherever its own partition key put it, usually elsewhere.'],
      ['Two', 1, 'Right: one for the index entry, one for the record. With many matches, the second step visits more.'],
      ['All of them', 0, 'That is what a local index needs. A global one keeps every email in a known place.']]] },
  tail: { s: 13, idea: 'waiting for the slowest',
    A: ['Your searches ask every shard. You double the shards. How many more searches a second can you serve?', [
      ['Twice as many', 0, 'You have twice the machines, but every search still uses all of them.'],
      ['About the same', 1, 'Yes. Each shard must still handle every search. You gained room for data and writes, not searches.'],
      ['Half as many', 0, 'Each shard holds less and may even answer a bit quicker. But it still sees each search.']]],
    B: ['Each shard is slow 1 time in 100. A search asks 100 shards at once. How often is it slow?', [
      ['1% of the time, as before', 0, 'That is one shard. The search needs all 100 to be quick.'],
      ['About 63% of the time', 1, 'Right: 1 minus 0.99 to the power 100. The rare case becomes the usual one.'],
      ['Almost 100% of the time', 0, 'Too high. There is still a 37% chance that all 100 are quick.']]] },
  diy: { s: 13, idea: 'indexes kept in app code',
    A: ['Two servers each save a hazelnut batch and update the same list. Both batches are stored. Why can one be missing from the list?', [
      ['The store dropped one of the two writes because it was busy', 0, 'It kept every write it was given. The second list it was given simply did not contain the first batch.'],
      ['Both read the old list, then one overwrote the other', 1, 'Yes, a lost update. Each server did its job, and together they lost a batch.'],
      ['The list was too long', 0, 'It happens with a list of three. What matters is what each server had read before it wrote.']]],
    B: ['Your app saves the record, then updates the index list. It crashes in between. What does a user see?', [
      ['An error message on every later search, until it is fixed', 0, 'If only. Nothing notices, and that is what makes it nasty.'],
      ['The record opens by its ID, but searches never find it', 1, 'Right. The two are out of step until something compares and repairs them.'],
      ['Neither the record nor the entry', 0, 'That would need a transaction around both. Here the first write was already safe on disk.']]] }
};
