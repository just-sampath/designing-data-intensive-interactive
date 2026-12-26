/* Checks for each part. o: [text, correct?, what to say]. e: the same idea in a new form, asked again later if the first go went wrong. */
window.QUESTIONS = {
  endless: [
    { q: 'A nightly job counts yesterday’s orders. The boss wants the number to be at most a minute old. What is the real obstacle?', o: [
      ['The job is too slow, so it needs a faster machine', 0, 'Speed helps a little, but even an instant job run once a night is a day behind. The delay comes from waiting for a full day of input.'],
      ['The job waits for the day to end before it starts', 1, 'Yes. The day boundary was invented so the job could finish. Make the slices smaller, or drop them, and you are streaming.'],
      ['Orders are stored in a database and not in a file', 0, 'Where the rows live does not matter here. The wait comes from collecting a whole day before starting.']],
      e: { q: 'Which of these can never give a correct answer partway through an endless input?', o: [['Counting events so far', 0, 'A running count is right at every moment. It just keeps changing.'], ['Printing all events sorted by name', 1, 'Right. The very next event might belong at the top of the list, so nothing can be printed safely.'], ['Dropping events from test accounts', 0, 'Filtering looks at one event at a time, so it never needs to see the end.']] } },
    { q: 'You poll a table every second and about one event arrives each minute. What do you mostly get?', o: [
      ['Around 59 of 60 queries that find nothing', 1, 'Exactly. The more often you ask, the smaller the share of useful answers. That is the case for being notified.'],
      ['Events that arrive up to a minute late', 0, 'With a poll each second the delay is under a second. The price here is wasted queries.'],
      ['Duplicate events on most polls', 0, 'A poll that remembers where it got to does not repeat events. The waste is in the empty answers.']],
      e: { q: 'Polling costs too much, so you poll every 5 minutes instead. What did you trade away?', o: [['Correctness of the results', 0, 'The results are still correct. They are just later.'], ['Freshness: events now wait minutes to be seen', 1, 'Yes. With polling, cost and delay pull against each other. Notification avoids the choice.'], ['Nothing, longer intervals are strictly better', 0, 'An event that lands just after a poll now waits almost 5 minutes.']] } }],
  pressure: [
    { q: 'Servers send CPU readings every 10 seconds. The collector sometimes falls behind. What fits best when its buffer is full?', o: [
      ['Make the servers wait until the collector catches up', 0, 'That would stall real work on the servers to protect a reading that is replaced 10 seconds later.'],
      ['Queue everything on disk until it is processed', 0, 'You could, but old CPU readings lose value fast and the backlog makes fresh ones late.'],
      ['Drop some readings, and count how many were dropped', 1, 'Good. The next reading replaces the missing one. Counting the drops matters, because otherwise wrong graphs look like quiet graphs.']],
      e: { q: 'The same collector is reused to count paid downloads. Is dropping still fine?', o: [['Yes, a few losses in thousands average out', 0, 'A count does not average out. Each lost event makes it permanently too low.'], ['No, each one makes the count wrong for good', 1, 'Right. Whether loss is acceptable depends on the use, not on the tool.']] } },
    { q: 'Service A calls a webhook on service B. B is down for ten minutes, and A crashes while waiting to retry. What happens to the event?', o: [
      ['B fetches it from A when it comes back', 0, 'B does not know it missed anything. With a direct call only the sender knew.'],
      ['It is lost, because only A had a copy', 1, 'Yes. Direct messaging assumes both ends are up. A broker moves the job of remembering to a server built for it.'],
      ['The network delivers it when both are up', 0, 'Networks do not store requests. Somebody has to hold on to the event.']],
      e: { q: 'A producer gets an OK from the broker. What does it know?', o: [['The broker has accepted the message', 1, 'Yes, and only that. How safely it is kept depends on whether the broker writes to disk and to replicas.'], ['A consumer has processed the message', 0, 'Consumers work later. It might be milliseconds, or hours if there is a backlog.'], ['The message can never be lost', 0, 'Only if the broker stores it durably. Some keep messages in memory only.']] } }],
  queue: [
    { q: 'Two workers share a queue with “set price to 30”, then “set price to 25”. The worker with the first message hangs until its ack times out. The other one is healthy. What price can the shop end up with?', o: [
      ['25, because the broker delivers in order', 0, 'It hands messages out in order. But the first one has to be handed out again, after the second is done.'],
      ['30, because that message is redelivered last', 1, 'Yes. Sharing plus redelivery let an old change land after a newer one, even though the broker tried to keep the order.'],
      ['25, because the hung message is thrown away', 0, 'It was never acknowledged, so the broker still has it and gives it to someone else.']],
      e: { q: 'Events for one account must be handled in order. What is the simplest safe setup with a queue broker?', o: [['Several workers sharing the queue, with retries', 0, 'This is exactly the mix that reorders messages.'], ['One queue with one consumer for those events', 1, 'Right. Without sharing there is nobody to overtake. You pay with less parallelism.'], ['A dead letter queue', 0, 'That rescues you from bad messages. It has no effect on the order of good ones.']] } },
    { q: 'A worker charges a card, then crashes before sending its ack. What does the broker do?', o: [
      ['Sends it again, so the card may be charged twice', 1, 'Yes. From outside, “done but ack lost” and “never done” look the same. The work itself must be safe to repeat.'],
      ['Marks it as done, because the charge went through', 0, 'The broker cannot see the charge. It only sees acks.'],
      ['Puts it in the dead letter queue at once', 0, 'Dead letter queues are for messages that fail repeatedly. This one gets another try first.']],
      e: { q: 'One message crashes every worker that touches it, and the broker insists on strict order. What do users see?', o: [['Everything behind that message stops', 1, 'Right. Nothing may overtake it, and it never succeeds. Move it aside after a few tries and alert someone.'], ['Everything still works, only more slowly', 0, 'That is what happens if reordering is allowed. With strict order the line stops completely.']] } }],
  tape: [
    { q: 'A topic has 4 partitions. You start a sixth consumer in the group to go faster. What happens?', o: [
      ['Each consumer gets two thirds of a partition', 0, 'In a normal consumer group a partition is not split. Each goes to one consumer.'],
      ['Two consumers sit idle', 1, 'Yes. The number of partitions is the ceiling on parallel work in a normal group. Plan for it early.'],
      ['The broker adds two partitions', 0, 'It does not do that by itself, and adding partitions later changes which partition each key goes to.']],
      e: { q: 'One message in partition 2 takes 40 seconds. Who waits?', o: [['Everything behind it in partition 2', 1, 'Right. Head-of-line blocking: one reader, one line. Other partitions carry on.'], ['The whole topic', 0, 'Other partitions have their own readers and offsets.'], ['Nobody, another consumer takes it over', 0, 'That is how a shared queue behaves. A partition belongs to one consumer.']] } },
    { q: 'Each customer’s events must be processed in order, but customers do not affect each other. What do you use as the partition key?', o: [
      ['The time the event happened', 0, 'That scatters a customer’s events over partitions, where nothing keeps them in order.'],
      ['The event type, such as “order placed”', 0, 'A customer’s “placed” and “cancelled” would land in different partitions and could overtake each other.'],
      ['The customer ID', 1, 'Yes. Same key, same partition, one reader, fixed order. Very busy customers may still make one partition hot.']],
      e: { q: 'Resizing an image takes 30 seconds, order does not matter, and jobs arrive unevenly. Queue or log?', o: [['A work queue', 1, 'Good. Slow independent jobs want to be handed out one by one, so no job waits behind another.'], ['A partitioned log', 0, 'It works, but one slow image blocks its whole partition and you can only go as wide as your partitions.']] } }],
  replay: [
    { q: 'A consumer saves its offset every 100 messages. It crashes 60 messages after the last save. What happens on restart?', o: [
      ['60 messages are skipped', 0, 'It goes back to the saved offset, not forward. Skipping happens if you save before doing the work.'],
      ['60 messages are processed a second time', 1, 'Yes. Saving less often is cheaper and means more repeats after a crash.'],
      ['It continues exactly where it stopped', 0, 'Only the saved offset survives the crash. The one in memory is gone.']],
      e: { q: 'You save the offset after every single message. Are repeats now impossible?', o: [['Yes, since nothing is left unsaved', 0, 'There is still a gap between doing the work and saving. A crash in it repeats one message.'], ['No, but there will be at most one', 1, 'Right. The gap shrinks and never closes. You need one of the tricks from the crash part near the end.']] } },
    { q: 'You find a bug in a consumer that has written wrong totals for two days. The topic keeps seven days. What is the calm way out?', o: [
      ['Ask every producer to send the last two days again', 0, 'No need. The events are still on the log, exactly as they were.'],
      ['Write a script that puts the wrong totals right by hand', 0, 'You could, but you would be guessing at the damage. The original input is still there.'],
      ['Run the fixed code from two days back into a new table', 1, 'Yes. Reading never changes the log. Compare the outputs, then switch over.']],
      e: { q: 'Your test consumer on the production log stopped a month ago and nobody noticed. What harm did it do?', o: [['It filled up the broker with unread messages', 0, 'That happens with abandoned queues. A log keeps messages for a set time whether they are read or not.'], ['None. Only a saved offset was left behind', 1, 'Right. That is why it is fairly safe to experiment on a log. Its own offset now points at deleted messages, though.']] } }],
  race: [
    { q: 'Your code saves a profile to the database, then refreshes its copy in Redis. Both calls succeed every time. Can the two still end up different?', o: [
      ['No, if both calls succeed they agree', 0, 'Two requests can reach the database in one order and Redis in the other. Every call succeeds and the results differ.'],
      ['Yes, when two requests cross on the way', 1, 'Yes, and nothing reports it. Each system simply keeps the last write it saw.'],
      ['Only if one of the two systems is slow', 0, 'Slowness makes it more likely, but ordinary timing is enough.']],
      e: { q: 'You add retries to the second write. Which problem is left?', o: [['Two requests arriving in different orders', 1, 'Right. A retry can even make it worse, by landing after a newer write.'], ['None, a retry takes care of both of them', 0, 'Retries help with a failed write. They do nothing about order.']] } },
    { q: 'Why does it help when the door lock reads the database’s change log?', o: [
      ['The log is faster than a message over the network', 0, 'It is often slower to reach the door. What helps is that there is only one order.'],
      ['The database and the door are locked during a write', 0, 'There are no shared locks. The door follows a moment later.'],
      ['The database decides the order and the door follows', 1, 'Yes. The database becomes the leader and the door a follower, just like the replicas inside a database.']],
      e: { q: 'The door follows the log now. The desk blocks a badge, and the thief is already at the door. What can happen?', o: [['It opens once more, then never again', 1, 'Yes. The follower is a moment behind, so the usual replication lag applies. Then it catches up.'], ['It stays shut, since the log is instant', 0, 'The database does not wait for its followers. That is what keeps it fast.'], ['It keeps opening until someone notices', 0, 'That was the dual write. A follower catches up by itself.']] } }],
  cdc: [
    { q: 'A compacted topic receives a billion updates to 50,000 products. Roughly how big does it stay?', o: [
      ['It keeps growing with the billion updates', 0, 'It would without compaction. Compaction removes values that a newer one has replaced.'],
      ['About 50,000 messages, plus some leftovers', 1, 'Yes. Size follows the number of live keys, not the number of writes.'],
      ['It is cut down to the last seven days', 0, 'That is time-based retention. Compaction keeps the newest value per key however old it is.']],
      e: { q: 'You need a second search index, and the change topic is compacted. Do you need a new snapshot of the database?', o: [['No, read the topic from offset 0', 1, 'Right. It holds at least the latest value for every key, so it doubles as a full copy.'], ['Yes, the topic lacks the old products', 0, 'It would, if old changes had been cut off by age. Compaction keeps the last value of every key.']] } },
    { q: 'You copy the database into a new search index. The copy takes an hour. Then you switch on the change stream “from now”. What is wrong?', o: [
      ['Nothing, the copy has every product in it', 0, 'It has everything as of the moment the copy was taken. Then an hour went by.'],
      ['The changes from that hour are in neither', 1, 'Yes. Note the offset at which the copy was taken, and start the stream right there.'],
      ['The index will hold every product twice', 0, 'Writes go by key, so a second write of the same product replaces the first.']],
      e: { q: 'You are not quite sure at which offset your database copy was taken. Is it safer to start the stream a bit too early or a bit too late?', o: [['Too early', 1, 'Right. Each change carries the complete new value, so applying a few again does no harm.'], ['Too late', 0, 'Then a few changes are missing, and nothing will ever bring them back.']] } }],
  outbox: [
    { q: 'A teammate renames a column in the orders table. Tests pass. Another team’s service breaks an hour later. Why?', o: [
      ['The change stream made the table public', 1, 'Yes. With CDC, a private table quietly becomes a public API. A contract or an outbox table keeps the two apart.'],
      ['The rename corrupted the change log', 0, 'The log is fine. It reported the new shape faithfully, and the reader was not ready for it.'],
      ['The other service read from the wrong offset', 0, 'The offset was right. The events there just look different now.']],
      e: { q: 'An outbox table means writing two rows per change. Why is that not the double-write problem again?', o: [['Both rows go into one database in one transaction', 1, 'Exactly. Either both are there or neither is. The price is extra writes and a mapping to maintain.'], ['The outbox is written later by a background job', 0, 'Then it could be missed. The point is that it happens in the same transaction.']] } },
    { q: 'You use an outbox. When should your code write the outbox row?', o: [
      ['Right after the business transaction has committed', 0, 'If the process dies between the two, the event is never sent. That is the old dual write again.'],
      ['Inside the same transaction as the business row', 1, 'Yes. Both or neither. This works because both tables live in one database.'],
      ['In a job that compares the tables every hour', 0, 'That would be an hour late, and it only sees the latest state, not what happened in between.']],
      e: { q: 'Which change can an outbox not hide from the teams that read it?', o: [['You rename a column they read', 0, 'Your code fills the outbox, so it can go on using the old name there.'], ['You split a table into two parts', 0, 'The outbox row is put together by your code. Where the pieces come from is your business.'], ['You stop storing a value they need', 1, 'Right. Nothing can publish what is no longer there. That is a conversation, and a contract check starts it in time.']] } }],
  mixdown: [
    { q: 'Which of these is an event in the event sourcing sense?', o: [
      ['Row 88 of orders: status went from 2 to 5', 0, 'That is what a change log would show. It says what changed in storage, not what somebody did.'],
      ['Customer 88 cancelled because it was late', 1, 'Yes. It records something that happened in the business, with its reason, and it stays true whatever comes next.'],
      ['Set the stock of item 12 to 40 pieces', 0, 'That is closer to a command or a state. An event says what happened, such as a delivery of 15.']],
      e: { q: 'Why can you compact a change log but not an event-sourced log?', o: [['A newer event does not replace an older one', 1, 'Right. “Sold 2” only means something together with everything before it.'], ['Event-sourced logs are too small to bother', 0, 'They are often larger. They need the full history to compute the state.'], ['Compaction breaks the offsets', 0, 'Offsets survive compaction with gaps. The problem is losing meaning.']] } },
    { q: 'A bug wrote wrong stock levels all day. Your system is event-sourced. What do you do?', o: [
      ['Restore last night’s database backup', 0, 'That would also throw away a day of real sales. The events of today are fine, only the numbers worked out from them are wrong.'],
      ['Fix the code and add up the events again', 1, 'Yes. The events were never touched, so the right answer can still be worked out.'],
      ['Open the log and edit the wrong events', 0, 'The events are what happened, and nothing was wrong with them. If one really is wrong, you add another that corrects it.']],
      e: { q: 'An event-sourced system saves a snapshot of its state every night. What for?', o: [['To start quickly without replaying everything', 1, 'Right. It is only for speed. Delete the snapshot and nothing is lost.'], ['So that all the older events can be deleted', 0, 'Then you could never recompute with better code. The idea is to keep them all.']] } }],
  views: [
    { q: 'A user posts a comment through an event log, and the page reloads without it. What is the likely cause?', o: [
      ['The event got lost on its way to the log', 0, 'If the append succeeded it is there. Something downstream has not caught up yet.'],
      ['The view behind the page is running late', 1, 'Yes. Views follow asynchronously, so people may not see their own writes at once. That is the main cost of splitting writes from reads.'],
      ['Two events were put in the wrong order', 0, 'With one append there is nothing to reorder.']],
      e: { q: 'You want to try a completely new way to show order history. What does an event log let you do?', o: [['Build a new view from offset 0, then switch over', 1, 'Yes. No risky migration, and you can throw either one away.'], ['Change the old table in place, with no downtime', 0, 'That is the hard way which the log lets you avoid.']] } },
    { q: 'A stored view over 40 million orders is refreshed every 10 minutes. People call it slow and stale. What helps with both?', o: [
      ['Refresh it every minute instead', 0, 'Fresher, and ten times the work, nearly all of it on orders that did not change.'],
      ['Update only what has changed', 1, 'Yes. The work follows the number of changes, so it can run all the time.'],
      ['Refresh it only once an hour', 0, 'Cheaper, and even more stale. Refreshing makes you choose one or the other.']],
      e: { q: 'Which view can one simple trigger keep up to date?', o: [['Seats left for each concert', 1, 'Right. Each sale changes one row by one.'], ['The 100 customers most like each other customer', 0, 'One new order could shift thousands of rows. That needs a real incremental engine, or a batch job.']] } }],
  erase: [
    { q: 'A customer invokes a legal right to be forgotten. You append “forget customer 9” to the log. Is that enough?', o: [
      ['Yes, all readers will ignore the older events', 0, 'Your own readers may. The data is still there for anyone who reads the log from the start.'],
      ['No, the old events are still readable', 1, 'Right. You have to rewrite the log, or make the data unreadable by destroying its key.'],
      ['Yes, because compaction removes the older events', 0, 'Only in a log keyed so that the new event replaces the old ones, and backups would still have them.']],
      e: { q: 'You encrypt every customer’s data with one shared key. One customer asks to be deleted. What can you do with the key?', o: [['Nothing, destroying it erases everyone', 1, 'Right. How you divide up keys decides what you can forget later, so you have to choose up front.'], ['Destroy it, for that customer only', 0, 'A key opens everything it locked. There is no destroying it for one person.']] } }],
  uses: [
    { q: 'What is unusual about a “standing query”?', o: [
      ['It runs again and again on a schedule', 0, 'That is a cron job with SQL. A standing query reacts to each event.'],
      ['The query is kept and the data flows past', 1, 'Yes, the reverse of a database, where the data stays put and queries come and go.'],
      ['It only works for searching through text', 0, 'Text search over a stream is one use. Fraud patterns and thresholds are others.']],
      e: { q: 'A library tells you when a book by your favourite author comes in. What does it keep, and what flows by?', o: [['It keeps your request, and new books flow by', 1, 'Right. Each new book is held against the saved requests.'], ['It keeps the books, and your request flows by', 0, 'That is an ordinary search. It answers once, with what is on the shelf today.']] } },
    { q: 'A stream job uses HyperLogLog and is 1% off on unique visitors. Someone says streams are always approximate. Your reply?', o: [
      ['True, doing it live always costs accuracy', 0, 'A stream job can be exact. This one was asked to save memory.'],
      ['No, that is the algorithm, not the stream', 1, 'Exactly. The same estimate would be 1% off in a batch job too.'],
      ['Partly, since only event time can be exact', 0, 'Event time fixes which window an event belongs to. It is a separate matter.']],
      e: { q: 'Finance wants the exact number of invoices paid today, live. Can a stream job deliver that?', o: [['Yes, it can keep an exact count', 1, 'Right. Exact is the normal case. Estimating is something you add when memory runs short.'], ['No, only a nightly batch job can be exact', 0, 'Batch has no monopoly on being right. A stream job can count every event once, as you will see near the end.']] } }],
  clock: [
    { q: 'A chain of cafés sees no coffee sold in one town from 12 to 1, then three times the usual from 1 to 2. The staff remember an ordinary lunch. What happened?', o: [
      ['Everybody in town came an hour late', 0, 'Then the staff would have noticed. The tills were busy as usual, but nobody heard from them.'],
      ['The tills were offline, and sales are filed on arrival', 1, 'Yes. The chart shows when the numbers came in. File each sale under the time in the event, and an ordinary lunch appears.'],
      ['The tills sent each of the sales three times over', 0, 'Repeats do happen, but an empty hour followed by a peak is the mark of a delay.']],
      e: { q: 'You replay last month’s events through a job that windows by processing time. What does the chart show?', o: [['Last month, day by day, just as it was', 0, 'It would with event time. With processing time everything lands in the few minutes the replay took.'], ['One giant spike, today', 1, 'Right. And a second replay at a different speed would look different again.']] } },
    { q: 'A card reader on a ferry reports: paid 10:00, sent 10:30, both by its own clock. Your server gets it at 11:45. When was the payment, in server time?', o: [
      ['11:45', 0, 'That is when the event reached you. The reader held on to it for half an hour first.'],
      ['10:00', 0, 'By the reader’s clock, yes. But that clock is 75 minutes behind the server.'],
      ['11:15', 1, 'Yes. Received minus sent is 75 minutes of clock error, and 10:00 plus 75 minutes is 11:15.']],
      e: { q: 'Why not simply use the server’s receive time for app events?', o: [['Events can arrive hours after they happened', 1, 'Right. The receive time is trustworthy, and it answers a different question.'], ['Server clocks are worse than clocks in phones', 0, 'Usually the other way round. Accuracy is not the problem here.']] } }],
  late: [
    { q: 'The watermark says 12:05. What does that mean?', o: [
      ['Every event before 12:05 has certainly arrived', 0, 'If only. It is an estimate, and a phone in a tunnel can still prove it wrong.'],
      ['The job now expects nothing older than 12:05', 1, 'Yes. It is a promise the system makes to itself so that it can move on.'],
      ['The clock on the processing machine says 12:05', 0, 'That is processing time. The watermark usually runs a little behind it.']],
      e: { q: 'You raise the allowed wait from 5 to 60 seconds. What changes?', o: [['Fewer stragglers missed, and later results', 1, 'Exactly. The knob trades completeness for delay.'], ['Results arrive sooner and are more complete', 0, 'You cannot have both. Waiting is what buys completeness.']] } },
    { q: 'A job reads from 12 sources. One goes silent and all dashboards freeze, though 11 sources are fine. Why?', o: [
      ['The watermark waits for the slowest source', 1, 'Yes. The job cannot know if the silent source is idle or just slow. An idle timeout breaks the freeze and risks missing its late events.'],
      ['The silent source is blocking the network', 0, 'The other events arrive fine. They are being held in windows that will not close.'],
      ['The job lost its checkpoint and starts over', 0, 'A lost checkpoint would cause reprocessing, not a freeze.']],
      e: { q: 'Your hourly totals feed invoices. Stragglers turn up after the hour closed. Drop or correct?', o: [['Correct: send a total that replaces it', 1, 'Right. Readers must be able to accept a replacement, and sometimes you must take back the old value explicitly.'], ['Drop: there are only a few of them', 0, 'Fine for a trend chart, if you track how many. For invoices each one is money.']] } }],
  windows: [
    { q: 'You want to know how long people spend per visit to your site. Which window?', o: [
      ['Tumbling, in slices of 30 minutes', 0, 'That cuts visits at fixed times, so a visit from 9:50 to 10:10 becomes two.'],
      ['Session, ending after a quiet gap', 1, 'Yes. A visit has no fixed length. It ends when the person stops doing things.'],
      ['Hopping, 30 minutes every 5', 0, 'That smooths a chart. It counts one visit in several windows.']],
      e: { q: 'Block an address after 100 requests in any 60 seconds. Which window catches a burst that straddles the minute mark?', o: [['Tumbling, one minute', 0, 'Sixty requests at 10:00:55 and sixty at 10:01:05 land in two windows of 60. Nobody is blocked.'], ['Sliding, 60 seconds', 1, 'Right. It has no fixed edges, so the burst is seen whole.']] } },
    { q: 'Which window needs the most memory for a busy stream?', o: [
      ['A one hour tumbling count', 0, 'That is one number, however many events arrive.'],
      ['A one hour sliding window', 1, 'Yes. It keeps every event of the last hour, so it can drop each one at the right moment.'],
      ['A one hour hopping count, hop 10 minutes', 0, 'That needs six small counters. Cheap.']],
      e: { q: 'How could you build a 5 minute window that hops every minute without keeping all events?', o: [['Keep a count per minute, add up the last five', 1, 'Yes. Small tumbling windows are the building blocks.'], ['Keep five copies of the whole event stream', 0, 'It would work, at five times the cost. One counter per minute is enough.']] } }],
  pair: [
    { q: 'You match “invite sent” with “invite accepted” and want the acceptance rate. Can you skip the join by copying the invite’s details into the accepted event?', o: [
      ['Yes, the event then has the same details', 0, 'Then you only ever see invites that were accepted. The ones ignored leave no trace, and the rate needs them.'],
      ['No, the ignored invites would be missing', 1, 'Right. The join also tells you about the partner that never came.'],
      ['Only if events are in order', 0, 'Order does not fix it. The unaccepted invites are still missing.']],
      e: { q: 'In a window join, the reply arrives before the question. What should the join do?', o: [['Throw it away, there is nothing to match', 0, 'The question may be a second behind on another partition. Then you would miss a good match.'], ['Remember it and wait for the question', 1, 'Yes. Each side is stored and each new event checks the other side.']] } },
    { q: 'You widen a join window from 10 minutes to 24 hours. What is the bill?', o: [
      ['More CPU, as each lookup gets slower', 0, 'Lookups by key stay cheap. The growth is in what you keep.'],
      ['More state, and later news of missing partners', 1, 'Yes. A day of both streams has to be kept, and you only know a partner is missing after a day.'],
      ['More false alarms about missing partners', 0, 'Fewer, in fact. Late partners now fall inside the window.']],
      e: { q: 'A join holds one hour of both inputs. Traffic doubles. What happens to its state?', o: [['It doubles', 1, 'Right. State follows window length times event rate.'], ['It stays the same, since the window did not change', 0, 'The window is a length of time. Twice as many events now fit into it.']] } }],
  lookup: [
    { q: 'Each click must be enriched with the user’s country. Why keep a local copy of the user table, fed by its change log?', o: [
      ['Because the database cannot be reached from a stream job', 0, 'It can. The problem is doing it for every single event.'],
      ['To avoid a slow remote query per event, and still see updates', 1, 'Yes. Local lookups are fast, and the change log keeps the copy fresh.'],
      ['Because the stream must not depend on the database', 0, 'It still depends on it, through the change log. It just does not hammer it.']],
      e: { q: 'How does a stream–table join differ from a stream–stream join?', o: [['It keeps the newest row of every key for good', 1, 'Right. It is like a window with no start, where new versions replace old ones.'], ['It has a side that is not a stream at all', 0, 'It is one: a stream of changes. That is the trick.']] } },
    { q: 'You rerun a job that joins orders with currency rates, on exactly the same input. The totals differ. What is the likely cause?', o: [
      ['The two topics mixed differently this time', 1, 'Yes. There is no order between topics, so “the current rate” depends on timing. Put the rate, or its version, in the order.'],
      ['The broker changed some of the messages', 0, 'Messages on a log do not change.'],
      ['Rounding, which differs between two runs', 0, 'That would give the same rounding each time.']],
      e: { q: 'You give every rate a version ID and store that ID on each order. What do you give up?', o: [['Compacting the rates topic', 1, 'Right. Old versions are still referenced, so you have to keep them all.'], ['Being able to rerun the job', 0, 'The opposite. Reruns now give the same answer.']] } }],
  once: [
    { q: 'A job checkpoints every 10 seconds and sends SMS messages directly. It crashes 6 seconds after a checkpoint. What do customers notice?', o: [
      ['Nothing, checkpoints give exactly-once', 0, 'For state inside the framework, yes. The SMS messages had already left.'],
      ['Some receive a second SMS', 1, 'Yes. Six seconds of events are processed again. Make the send repeat-safe, or tie it to the checkpoint.'],
      ['Some never receive one', 0, 'That happens if you save the position before doing the work. Checkpoints replay, so you get repeats.']],
      e: { q: 'Which of these is safe to run twice as it stands?', o: [['balance = balance + 10', 0, 'Twice means 20. Store the offset with it and skip repeats.'], ['set booking 55 to seat 12A', 1, 'Yes. The second time it is already seat 12A, and nothing changes.'], ['send the welcome email', 0, 'Two emails is not the same as one.']] } },
    { q: 'You make writes repeat-safe by storing the message offset next to the value. When does this break?', o: [
      ['When messages come back in another order', 1, 'Yes. It relies on the same messages in the same order, on processing that gives the same result, and on nobody else writing the value.'],
      ['When the value is written to an external database', 0, 'That is just where it is useful.'],
      ['When the job uses large batches', 0, 'Batch size changes how much is replayed, not whether repeats are recognised.']],
      e: { q: 'A worker was declared dead and replaced, but it is only slow, and now both write. What stops the old one?', o: [['Checkpoints: the old one sees that it is behind', 0, 'They record progress. They do not hold a zombie back.'], ['Fencing: writes with an older number are refused', 1, 'Right. The replacement got a higher number, so the old worker is turned away.']] } }],
  finale: []
};
