/* Second forms of each idea. They appear when a reader tripped on the first, and as the last question of a test-out. */
(function () {
  'use strict';
  Object.assign(window.Comic.bank, {
    'letter.copies': { c: 'copies', at: 'lab-crew', q: '“We have three replicas, so we cancelled our backups to save money. Good idea?”', o: [
      ['Yes, three copies are plenty for a normal web app', false, 'Three copies of the present. The next bad deployment damages all three within a second.'],
      ['No. A replica cannot take you back to yesterday', true, 'Replicas protect you from broken machines. Backups protect you from broken data.'],
      ['Only if the replicas are synchronous', false, 'Synchronous replicas copy your mistake even more reliably.']] },
    'letter.wait': { c: 'wait', at: 'lab-wait', q: '“Our followers are all synchronous. Last night one of them rebooted, and nobody could save anything. Why?”', o: [
      ['The leader waited for the missing follower', true, 'If every follower must confirm, each of them can stop all writes. Wait for one, or for a majority.'],
      ['The leader rebooted at the same time as the follower', false, 'The leader was fine. It was keeping its promise to wait for everybody.'],
      ['The followers were too far behind', false, 'Synchronous followers are not behind. The trouble is one that says nothing.']] },
    'letter.new': { c: 'new', at: 'lab-copycat', q: '“I copied the database files to a new server while the app was running, and now the totals do not add up.” What went wrong?', o: [
      ['Rows changed while the copy was running', true, 'The copy mixes several moments. Use a consistent snapshot, and then replay the log from its position.'],
      ['The new server has a different clock', false, 'The clock does not affect the files. They were copied while they were changing.'],
      ['The network damaged some of the files on the way there', false, 'Possible, but unlikely. The simpler cause is that data moved during the copy.']] },
    'letter.store': { c: 'store', at: 'lab-batching', q: '“We moved our log service onto object storage. It is cheap, but each message takes a second to be confirmed.” Which setting would you look at first?', o: [
      ['The number of copies that the object store keeps of each file', false, 'You cannot usually change that, and it is not where the second goes. One upload takes roughly a tenth of a second.'],
      ['How long it collects messages before each upload', true, 'A long window saves money and adds waiting. Shorten it, or put a small fast log in front.'],
      ['The size of the servers’ disks', false, 'In this design, the disks are only a cache. The time is spent collecting and uploading.']] },
    'letter.topo': { c: 'topo', at: 'lab-overtake', q: '“Our three leaders all talk directly to each other. Sometimes “alarm cancelled” is applied before “alarm raised”, so we now sort by timestamp. It still happens.” Why?', o: [
      ['The leaders’ clocks do not agree exactly', true, 'A clock cannot tell you what depended on what. Record which changes the cancellation was based on, with a version vector.'],
      ['Timestamps need more decimal places', false, 'More digits do not make two clocks agree. The order is wrong and not merely imprecise.'],
      ['Direct links are too slow, and a ring would fix it', false, 'A ring would keep more order. It would also stop working whenever one leader died.']] },
    'letter.world': { c: 'world', at: 'lab-farread', q: '“Writes in Sydney use a local quorum, and support staff in Dublin read with a local quorum. They sometimes see an old address.” What fixes it for that one screen?', o: [
      ['Use a majority of all replicas for that write and that read', true, 'Then the two groups have to share a node. It costs a long trip, but only for this screen.'],
      ['Add two more replicas in Dublin, so that more nodes can answer there', false, 'They would hear about the write just as late as the others there.'],
      ['Raise only the Dublin read to all three local replicas', false, 'All three may still be waiting for the write from Sydney.']] },
    'letter.vv': { c: 'vv', at: 'lab-compare', q: 'A replica holds a value with vector “Quill 2, Moss 5”. A new one arrives with “Quill 3, Moss 5”. What should happen?', o: [
      ['The new value replaces the old one', true, 'It is at least as high on every counter, so its author had seen the old value.'],
      ['Both are kept as siblings', false, 'For that, the old one would have to be ahead somewhere. It is not.'],
      ['The old value stays, because Moss’s 5 is the biggest number', false, 'Both have Moss 5. What matters is whether either is ahead, and only the new one is.']] },
    'letter.fail': { c: 'fail', at: 'lab-throne', q: '“Our leader died. Follower A is 0.2 seconds behind, and follower B has a faster CPU but is an hour behind. Whom do we promote?”', o: [
      ['B, for the hardware', false, 'You would throw away an hour of confirmed writes for a nicer CPU.'],
      ['A, because it loses the least', true, 'The most up-to-date follower comes first. You can switch to better hardware calmly later.'],
      ['Both, to share the load', false, 'Two leaders with no plan for conflicts is split brain.']] },
    'letter.log': { c: 'log', at: 'lab-logs', q: '“We want to feed our search index from the database’s changes.” Which log is easiest for an outside program to read?', o: [
      ['The write-ahead log, since it has everything', false, 'It has everything as byte positions in disk blocks, which mean little outside that database version.'],
      ['The SQL statements', false, 'The search index would need its own copy of the data to work out what each statement did.'],
      ['A logical, row-based log', true, 'It says which row changed and to what. That is why change data capture builds on it.']] },
    'letter.ryw': { c: 'ryw', at: 'lab-ryw', q: '“For one minute after saving, we read from the leader. It works on the phone, but the laptop still shows old data. Why?”', o: [
      ['The laptop’s network is slower than the phone’s', false, 'Speed is not the issue. The laptop does not know there is anything to wait for.'],
      ['Only the phone knows that a save just happened', true, 'Keep the time or position of the last write on the server, so that all of a user’s devices can use it.'],
      ['The leader only serves the first device it sees', false, 'It would answer happily. Nobody sent the laptop’s read to it.']] },
    'letter.mono': { c: 'mono', at: 'lab-mono', q: '“My order was ‘shipped’. I refreshed and it was ‘packing’. I refreshed again and it was ‘shipped’.” Which guarantee is missing?', o: [
      ['Consistent prefix reads', false, 'That concerns the order of different writes. Here one reader jumps between a fresh copy and an old one.'],
      ['Monotonic reads', true, 'After seeing newer data, the reader should never see older data. Send them to the same replica each time.'],
      ['Durability', false, 'Nothing was lost. Two replicas were simply at different points.']] },
    'letter.prefix': { c: 'prefix', at: 'lab-prefix', q: '“Our audit page shows ‘access revoked’ before ‘access granted’.” The two entries live in different shards. What helps?', o: [
      ['Put entries about the same person in the same shard', true, 'One log keeps cause before effect. Two logs have no order between them.'],
      ['Read each shard twice, and show the newer of the two answers', false, 'A second read may be fresher, and still nothing sets the order between shards.'],
      ['Make the page refresh more often', false, 'It will settle sooner, and it can still be wrong for a while.']] },
    'letter.multi': { c: 'multi', at: 'lab-regions', q: '“We want instant answers on every continent, and each voucher code must work only once.” What do you tell them?', o: [
      ['Use multi-leader. The leaders will notice a clash and accept only one of the two', false, 'Two leaders can both accept the same code before they hear from each other.'],
      ['Vouchers must be redeemed through a single leader', true, '“Only once” needs one place that decides. Keep that one step central and the others fast.'],
      ['Use bigger servers', false, 'It is a matter of distance and agreement. More CPU does not help.']] },
    'letter.sync': { c: 'sync', at: 'lab-apps', q: '“Our app shows a spinner on every tap. Would a sync engine help?” When is the answer yes?', o: [
      ['When the data each user needs fits on their device', true, 'Taps then read and write locally, and the network does its part in the background.'],
      ['Always, since a spinner means a slow server', false, 'If users browse millions of records, you cannot store all that on the phone.'],
      ['Only if the app is read-only and never saves', false, 'Changes are where it shines. They are saved locally at once and sent later.']] },
    'letter.conf': { c: 'conf', at: 'lab-lww', q: '“One server’s clock was two minutes fast. We use last write wins. For two minutes, edits made on the other servers did not stick.” Why?', o: [
      ['The fast server’s writes had higher timestamps', true, 'Newer edits looked older and were thrown away. Logical clocks avoid this.'],
      ['The other servers were read-only', false, 'They accepted the writes and confirmed them. The values lost the comparison afterwards.'],
      ['Replication stops when clocks differ', false, 'It carried on perfectly, and spread the wrong winner everywhere.']] },
    'letter.crdt': { c: 'crdt', at: 'lab-count', q: '“Two phones counted visitors offline. Both started at 100. One reached 110 and the other 105. What should the merged count be?”', o: [
      ['110, the larger one', false, 'That ignores five real visitors. Taking the maximum is not the same as adding.'],
      ['115', true, 'Ten more and five more. Merge what changed, and nobody is lost or counted twice.'],
      ['215', false, 'The first hundred would be counted twice.']] },
    'letter.quo': { c: 'quo', at: 'lab-odds', q: '“We run n = 3, w = 1, r = 1 because it is fast. Sometimes we read old values.” What is the smallest change that makes the groups overlap?', o: [
      ['Make w = 2 and leave r at 1', false, '2 + 1 = 3, which is not more than 3. The read could hit the one node without the write.'],
      ['Make w = 2 and r = 2', true, '2 + 2 = 4, more than 3. You can still lose one node.'],
      ['Make n = 5 and keep w and r', false, 'With more nodes and the same w and r, a read is even less likely to hit the right one.']] },
    'letter.fine': { c: 'fine', at: 'lab-leaks', q: '“We have w + r greater than n, so our bank balance reads are always current, right?”', o: [
      ['Yes. The write group and the read group always share a node', false, 'The maths assumes no lost disks, no half-failed writes, no moving data and no clock trouble.'],
      ['Usually, but not always, so do not bet money on it', true, 'Quorums set the odds. Something that must be right needs a stronger system.'],
      ['Only if n is odd', false, 'Odd numbers are efficient. They do not close the gaps.']] },
    'letter.slow': { c: 'slow', at: 'lab-race', q: '“Our leader passes its health checks but takes three seconds per query. The automatic failover never happens.” What is this?', o: [
      ['Split brain', false, 'There is only one leader. It is just barely working.'],
      ['A gray failure', true, 'It is alive enough to pass the check and too sick to be useful. Leaderless systems avoid it by using faster replies.'],
      ['Eventual consistency', false, 'That is about old data. This is about slow answers.']] },
    'letter.know': { c: 'know', at: 'lab-posters', q: 'A client read version 4 and then writes. Meanwhile, version 5 has appeared. What should the server keep?', o: [
      ['Only the new write, now version 6', false, 'The client never saw version 5, so it cannot have meant to replace it.'],
      ['The new write and version 5', true, 'Everything up to 4 was seen and merged. Version 5 is concurrent, so it stays as a sibling.'],
      ['Only version 5', false, 'Then the client’s confirmed write would be lost.']] }
  });
})();
