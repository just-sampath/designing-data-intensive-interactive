/* The sixteen volumes: titles, times, one-line gists and the questions. */
(function (root) {
  'use strict';

  var V = [
    { n: 1, title: 'Half a Getaway', plain: 'Transactions and atomicity', q: 'What happens to the first two writes when the third one never runs?', min: 5, cut: 1, quick: true,
      gist: 'A transaction groups reads and writes so they all take effect or none do, which makes retrying safe.' },
    { n: 2, title: 'Four Little Letters', plain: 'ACID and durability', q: 'What does a database promise when the box says ACID?', min: 8,
      gist: 'Atomicity is undo, consistency is mostly your job, isolation comes in grades, durability is risk reduction.' },
    { n: 3, title: 'Try That Again', plain: 'One row, many rows, retries', q: 'When is it safe to just run it again?', min: 6,
      gist: 'One row is always written whole. Several rows need a transaction. Retry transient errors only, with limits.' },
    { n: 4, title: 'Ink Still Wet', plain: 'Dirty reads', q: 'Can you act on a value that never officially existed?', min: 5, cut: 1, quick: true,
      gist: 'Read committed hides other people\'s unfinished writes, so you never act on data that gets rolled back.' },
    { n: 5, title: 'Painted Over', plain: 'Dirty writes and read committed', q: 'Two bookings, two tables: how do you end up with half of each?', min: 5,
      gist: 'Row locks held to the end stop two unfinished transactions from overwriting each other.' },
    { n: 6, title: 'The Night Count', plain: 'Read skew and snapshots', q: 'Every number was true when it was read. Why don\'t they match?', min: 5, quick: true,
      gist: 'Snapshot isolation lets a whole transaction read the database as it stood at one instant.' },
    { n: 7, title: 'A Drawer Full of Yesterdays', plain: 'MVCC, or how snapshots work', q: 'How can a database show the past to one reader and the present to another?', min: 8,
      gist: 'Old row versions are kept and tagged with transaction IDs. Visibility rules decide who sees which.' },
    { n: 8, title: 'The Clue Was Here', plain: 'Lost updates', q: 'Both saves succeeded. Where did the first one go?', min: 7, cut: 1, quick: true,
      gist: 'Read, change, write back is a trap. Use an atomic update, a lock, a version check, or a database that detects it.' },
    { n: 9, title: 'Too Heavy to Float', plain: 'Write skew', q: 'How can two careful programs break a rule together?', min: 5, quick: true,
      gist: 'Two transactions check the same fact, then change different rows. Snapshots do not catch it.' },
    { n: 10, title: 'The Voice That Wasn\'t There', plain: 'Phantoms', q: 'How do you lock a row that does not exist yet?', min: 5, quick: true,
      gist: 'When you act on finding nothing, there is no row to lock. You need a constraint, a stand-in row, or real serializability.' },
    { n: 11, title: 'Single File', plain: 'Serial execution', q: 'What if the database just did one thing at a time?', min: 6,
      gist: 'One thread, no races. It works if transactions are tiny, sent as one call, in memory, and stay on one shard.' },
    { n: 12, title: 'Nobody Moves', plain: 'Two-phase locking', q: 'What does it cost to make everyone wait their turn?', min: 7, quick: true,
      gist: 'Readers block writers and writers block readers until commit. Correct, but slow at the tail and prone to deadlock.' },
    { n: 13, title: 'Tripwire', plain: 'Serializable snapshot isolation', q: 'Can you get full safety without readers and writers waiting for each other?', min: 7, quick: true,
      gist: 'Let everyone run on snapshots, track what they read, and abort whoever tries to commit on an outdated premise.' },
    { n: 14, title: 'Say Yes and Wait', plain: 'Two-phase commit', q: 'How do several machines agree to commit, or not, together?', min: 7, cut: 1, quick: true,
      gist: 'Everyone promises first, then one coordinator decides. If the coordinator dies in between, everyone holds their locks.' },
    { n: 15, title: 'Delivered Twice', plain: 'XA and exactly-once', q: 'The same message arrives twice. How do you make it count once?', min: 6,
      gist: 'Store the message ID in the same transaction as its effects. No cross-system commit is needed.' },
    { n: 16, title: 'The Cheapest Way Out', plain: 'Final case: choose the fix', q: 'What is the least you can pay and still be safe?', min: 7, quick: true,
      gist: 'Eight jobs, eight decisions, one bill.' }
  ];

  /* t: text, ok: right answer, why: reply aimed at that choice.
     Each volume has three: the first is asked in the volume, the second comes
     back later if the first went wrong, and all three make up the skip test. */
  var Q = {
    1: [
      { q: 'A checkout writes the order, then crashes before writing the payment. Both were in one transaction. What is in the database after recovery?', o: [
        { t: 'Neither row', ok: 1, why: 'Right. The transaction never committed, so its first write is thrown away too.' },
        { t: 'The order, without the payment', why: 'That is what you get without a transaction. Atomicity means an uncommitted group leaves nothing behind.' },
        { t: 'Both, because the database finishes the job', why: 'The database cannot know what your code was about to write next. It can only undo what it has seen.' }] },
      { q: 'A colleague says "atomic means no other request sees my half-finished work". Which letter of ACID are they describing?', o: [
        { t: 'I, isolation', ok: 1, why: 'Yes. In ACID, atomicity is about undoing after a failure. Who can see unfinished work is isolation.' },
        { t: 'A, atomicity', why: 'That is the multithreading meaning of atomic. In ACID the A is only about all-or-nothing when something fails.' },
        { t: 'D, durability', why: 'Durability is about committed data surviving crashes. Visibility of unfinished work is isolation.' }] },
      { q: 'Why is a rolled-back transaction easy to deal with in your code?', o: [
        { t: 'You know nothing was changed, so you can start over', ok: 1, why: 'Exactly. No detective work about which writes landed.' },
        { t: 'The database retries it for you', why: 'It normally does not. It reports the abort, and retrying is up to your code.' },
        { t: 'The writes are kept in a side table until you resume', why: 'There is no resuming. The writes are discarded and you begin again from the first statement.' }] }],
    2: [
      { q: 'Your rule is "a paid invoice always has a payment row". It is written nowhere in the schema. A bug marks an invoice paid without a payment. What does an ACID database do?', o: [
        { t: 'Commits it', ok: 1, why: 'Right. The database can only protect rules it has been told about. This one lives in your head.' },
        { t: 'Rejects it, because of the C', why: 'The C is not mind reading. Unless you declare a constraint, the database has no idea this state is bad.' },
        { t: 'Commits it, then repairs it in the background', why: 'Nothing goes looking for broken business rules. Undeclared rules are your code\'s responsibility.' }] },
      { q: 'Data is copied to three machines in one rack, all in memory only. The rack loses power. What about recent commits?', o: [
        { t: 'Gone, on all three at once', ok: 1, why: 'Yes. Copies only help when failures are independent. One cause took out all of them, so disk still matters.' },
        { t: 'Safe, three copies is plenty', why: 'Three copies that share one power feed fail together. That is a correlated fault.' },
        { t: 'Safe if the replication was synchronous', why: 'Synchronous copying proves three machines had it in memory. All three memories were just wiped.' }] },
      { q: 'A vendor page says "fully ACID compliant". What do you know about its isolation?', o: [
        { t: 'Little, until you look up its levels', ok: 1, why: 'Right. Many products sold as ACID run at a weak isolation level by default.' },
        { t: 'It is serializable, since that is what the I means', why: 'That is the textbook meaning of the I, but plenty of ACID products default to something weaker.' },
        { t: 'It has none, ACID is only about crashes', why: 'Isolation is the I in ACID. The trouble is that the label does not say how much of it you get.' }] }],
    3: [
      { q: 'Your COMMIT call times out. What do you know?', o: [
        { t: 'Nothing for sure: it may have committed', ok: 1, why: 'Right. The reply was lost, not necessarily the commit. Retry only with something that detects duplicates.' },
        { t: 'It failed, so it is safe to send everything again', why: 'The network may have dropped the reply after a successful commit. A blind retry could do the work twice.' },
        { t: 'It succeeded, because COMMIT was sent', why: 'The request itself might have been lost on the way. From your side both cases look the same.' }] },
      { q: 'An insert fails because the email column must be unique. Retry?', o: [
        { t: 'No, it will fail the same way every time', ok: 1, why: 'Yes. That is a permanent error. Tell the user, do not loop.' },
        { t: 'Yes, with exponential backoff and a limit of five', why: 'Backoff helps when the problem goes away with time. The duplicate email will still be there.' },
        { t: 'Yes, once', why: 'One pointless retry is still pointless. Nothing about the input has changed.' }] },
      { q: 'A key-value store offers a call that sets five keys at once. Is that a transaction?', o: [
        { t: 'Only if it promises all five or none', ok: 1, why: 'Right. Many batch calls just save round trips and can land three of the five.' },
        { t: 'Yes, it is one request', why: 'One request can still half succeed. What counts is the guarantee, not the number of calls.' },
        { t: 'No, key-value stores cannot have transactions', why: 'Some do. The data model does not decide it, the guarantee does.' }] }],
    4: [
      { q: 'At read committed, transaction B reads a row that A has changed but not committed. What does B get?', o: [
        { t: 'The last committed value, straight away', ok: 1, why: 'Right. Most databases keep the old value next to the new one and hand out the old one.' },
        { t: 'A\'s new value, since it is already in the row', why: 'That is a dirty read, the one thing this level forbids for readers.' },
        { t: 'An error, because the row is being changed', why: 'Reading is not a conflict here. The database simply has an older committed value to give.' }] },
      { q: 'A job read a value that was later rolled back, and used it to write other rows. What would the database have to do to put this right?', o: [
        { t: 'Abort the job too, and anyone who read from it', ok: 1, why: 'Yes, cascading aborts. Forbidding dirty reads avoids the whole chain.' },
        { t: 'Nothing, because the job committed on its own terms', why: 'Its rows are based on data that never existed. Leaving them keeps the damage.' },
        { t: 'Re-run the rolled-back transaction', why: 'It was rolled back for a reason. The problem is everyone who believed it.' }] },
      { q: 'Your tests pass, but once a week an order has a wrong total. Why are race conditions so good at hiding?', o: [
        { t: 'They need unlucky timing that tests rarely produce', ok: 1, why: 'Right. And in production a rare timing gets many chances a day.' },
        { t: 'They only occur on old database versions', why: 'They come from the isolation level and your query order, on any version.' },
        { t: 'They only occur once you have several database servers', why: 'One server with two connections is enough.' }] }],
    5: [
      { q: 'How do most databases stop two transactions from overwriting each other\'s uncommitted changes?', o: [
        { t: 'A lock on the row, held until commit or abort', ok: 1, why: 'Right. The second writer waits for the first to finish.' },
        { t: 'A lock on the row, held during the UPDATE statement', why: 'Too short. The first change would still be uncommitted when the second writer came through.' },
        { t: 'By letting the later timestamp win', why: 'That is how you get half of each. Per row, the later write may come from a different transaction.' }] },
      { q: 'Why don\'t most databases use read locks to prevent dirty reads?', o: [
        { t: 'One slow writer would stall every reader of that row', ok: 1, why: 'Yes. Keeping the old committed value lets readers carry on.' },
        { t: 'Read locks have no way of telling whether data is committed', why: 'They would work. A reader would wait until the writer finished. The problem is that wait.' },
        { t: 'Reads never conflict with writes', why: 'They do, that is what a dirty read is. The question is how to avoid it cheaply.' }] },
      { q: 'Does read committed make "read a counter, add one, write it back" safe?', o: [
        { t: 'No, an update can still get lost', ok: 1, why: 'Exactly. The second write lands after the first has committed, so it is not dirty, just wrong. No. 8 is about this.' },
        { t: 'Yes, because the row is locked for the write', why: 'The lock covers the write, not the earlier read. Both can read the same starting number.' },
        { t: 'Yes, if both run in transactions', why: 'Being in a transaction is not enough. The level decides which races are blocked.' }] }],
    6: [
      { q: 'A report runs at read committed and queries 40 tables over ten minutes. What can go wrong?', o: [
        { t: 'Tables are read at different moments, so totals may clash', ok: 1, why: 'Right. Each query sees committed data, but not the same moment.' },
        { t: 'It may include rows that were never committed by anyone', why: 'Read committed rules that out. Every row it sees is real, just not from the same instant.' },
        { t: 'It blocks all writers for ten minutes', why: 'Plain reads do not lock at read committed in most databases. Mixed moments are the issue.' }] },
      { q: 'What does snapshot isolation give a transaction?', o: [
        { t: 'One frozen view of committed data for all its reads', ok: 1, why: 'Yes. Later commits by others stay invisible until it ends.' },
        { t: 'A private copy of the database on disk', why: 'Nothing is copied up front. The database keeps old row versions and picks the right one.' },
        { t: 'A guarantee that nobody else changes the rows it has read', why: 'Others can change it. The transaction just will not see the change.' }] },
      { q: 'Why does it matter that readers and writers do not block each other?', o: [
        { t: 'A long backup can run while normal writes continue', ok: 1, why: 'Right. That is the big practical win of snapshots.' },
        { t: 'Two writers can update the same row without queueing', why: 'Writers still block each other on the same row. Only reads are lock free.' },
        { t: 'It makes transactions serializable', why: 'It does not. Snapshots still allow write skew, as No. 9 shows.' }] }],
    7: [
      { q: 'Reader 40 began while 38 was still running. 38 commits a second later. Does 40 see what 38 wrote?', o: [
        { t: 'No, never', ok: 1, why: 'Right. 38 was on the in-progress list when 40 began, so its writes stay hidden for 40\'s whole life.' },
        { t: 'Yes, as soon as 38 commits', why: 'That is read committed. A snapshot is fixed when the transaction starts.' },
        { t: 'Yes, because 38 is lower than 40', why: 'A lower ID only means it began earlier. It had not committed when 40 took its snapshot.' }] },
      { q: 'Your Postgres table keeps growing although rows are only updated. One analytics session has been open since Monday. What is going on?', o: [
        { t: 'Old versions are kept for that session', ok: 1, why: 'Yes. Long transactions hold back cleanup. Watch for idle ones.' },
        { t: 'The session holds a lock on the whole table', why: 'Its reads take no locks that stop writes. It is blocking garbage collection, not writers.' },
        { t: 'Updates always grow the table forever', why: 'Cleanup normally reclaims old versions. Something is holding it back.' }] },
      { q: 'You need the same behaviour on PostgreSQL and MySQL, so you ask both for "repeatable read". Good plan?', o: [
        { t: 'No, the same name means different guarantees', ok: 1, why: 'Right. PostgreSQL gives snapshot isolation and catches lost updates. InnoDB\'s version does not catch them.' },
        { t: 'Yes, the SQL standard fixes what the name means', why: 'The standard\'s wording is loose and was written before snapshot isolation. Products differ widely.' },
        { t: 'Yes, both give full serializability', why: 'Neither does at that level. In Db2 the name does mean serializable, which adds to the confusion.' }] }],
    8: [
      { q: 'Two requests run: read stock (5), subtract 1 in code, save 4. Both succeed. What is the simplest safe fix?', o: [
        { t: 'UPDATE items SET stock = stock - 1', ok: 1, why: 'Right. The database does the subtraction on the current value while holding the row.' },
        { t: 'Wrap both statements in a transaction at read committed', why: 'Both can still read 5 before either writes. The transaction alone does not help.' },
        { t: 'Read the value twice to be sure', why: 'It can change after the second read too. The gap between reading and writing is the problem.' }] },
      { q: 'You add a version column and update WHERE version = 7. The database reports 0 rows updated. What now?', o: [
        { t: 'Re-read, redo your change, try again', ok: 1, why: 'Yes. Somebody saved first, and zero rows is the signal. Ignoring it turns the safe version back into a silent loss.' },
        { t: 'Nothing, the update is queued', why: 'There is no queue. Zero rows means your change was not saved at all.' },
        { t: 'Run it again without the version check', why: 'That would overwrite the other person\'s work, the exact bug you were avoiding.' }] },
      { q: 'A database accepts writes in two regions and copies them later. Will SELECT ... FOR UPDATE stop lost updates between regions?', o: [
        { t: 'No, there is no single current copy to lock', ok: 1, why: 'Right. You need changes that merge, or you keep both versions and resolve them.' },
        { t: 'Yes, the lock is copied to the other region too', why: 'With asynchronous copying, each region would hold its own lock and both would proceed.' },
        { t: 'Yes, if clocks are in sync', why: 'Timestamps only choose which write to throw away. That still loses an update.' }] }],
    9: [
      { q: 'What makes write skew different from a lost update?', o: [
        { t: 'The two transactions write different rows', ok: 1, why: 'Right. No row is overwritten, so nothing looks like a conflict.' },
        { t: 'One of the two has not committed at the time', why: 'Both commit. The trouble is that each decision depended on what the other changed.' },
        { t: 'It needs more than one database', why: 'One database and two connections will do.' }] },
      { q: 'You cannot use a serializable level. How do you protect a rule that spans two existing rows?', o: [
        { t: 'SELECT both rows FOR UPDATE before deciding', ok: 1, why: 'Yes. The second transaction waits, then reads the new totals.' },
        { t: 'Use SET x = x + 3 on each row', why: 'Each addition is safe on its own. The rule is about both rows together.' },
        { t: 'Lock only the row that you are going to change', why: 'The other transaction changes a different row, so the two locks never meet.' }] },
      { q: 'Postgres at repeatable read aborts lost updates. Does it also abort write skew?', o: [
        { t: 'No, that needs its serializable level', ok: 1, why: 'Right. The check looks for two writers on one row, and here there is only one writer per row.' },
        { t: 'Yes, both are caught by the same check', why: 'The check fires when two transactions write the same row. Here they write different ones.' },
        { t: 'Yes, but only on primary keys', why: 'Keys do not matter here. No row is written twice, so nothing fires.' }] }],
    10: [
      { q: 'You search for clashing rows with FOR UPDATE and find none. What is locked?', o: [
        { t: 'Nothing', ok: 1, why: 'Right. The lock goes on returned rows, and there were none.' },
        { t: 'The whole table', why: 'Row locks attach to rows that came back. Some engines lock index gaps, but you cannot count on it.' },
        { t: 'Any future row that would match', why: 'That is a predicate lock. FOR UPDATE does not promise one.' }] },
      { q: 'What does it mean to materialize a conflict?', o: [
        { t: 'Create rows whose only job is to be locked', ok: 1, why: 'Yes. It turns "nothing there" into something both sides must fight over.' },
        { t: 'Write the conflict to an audit log', why: 'Logging tells you afterwards. The point is to make the second transaction wait.' },
        { t: 'Store the query result in a materialized view', why: 'The names are similar, but this is about lock targets, not cached results.' }] },
      { q: 'Two clerks start the payroll run for March at the same moment. There may be only one run per month. Cheapest reliable fix?', o: [
        { t: 'A unique constraint on the month', ok: 1, why: 'Right. When the rule is plain uniqueness, let the index enforce it.' },
        { t: 'Check first, then insert, in a transaction', why: 'Both checks can run before either insert. That is the phantom.' },
        { t: 'A table with a row for every month, just to lock', why: 'It works, and it is more to build and look after. The constraint already exists for this.' }] }],
    11: [
      { q: 'Why do single-threaded databases refuse transactions that go back and forth with the app?', o: [
        { t: 'The one thread would sit idle during every network trip', ok: 1, why: 'Right. Send the whole thing as one procedure and the thread stays busy.' },
        { t: 'They can only parse one statement for each network call', why: 'Parsing is fine. Waiting for your app between statements is what kills throughput.' },
        { t: 'It would break isolation', why: 'It would be perfectly isolated and terribly slow, because everyone else waits too.' }] },
      { q: 'A serial database runs one thread per shard. 30% of your transactions touch several shards. What happens as you add shards?', o: [
        { t: 'It levels off, however many you add', ok: 1, why: 'Yes. Cross-shard work must run in step on every shard it touches, and holds them all up.' },
        { t: 'It keeps growing in step with the shards', why: 'Only single-shard work does. The rest needs several threads to stop together.' },
        { t: 'Isolation is lost', why: 'It can stay serializable. The price is coordination.' }] },
      { q: 'A database replicates by running the same procedure on every replica. Which line is dangerous?', o: [
        { t: 'id = random()', ok: 1, why: 'Right. Each replica would draw a different number. The procedure must be deterministic.' },
        { t: 'total = total + amount', why: 'Same input, same result on every replica. That one is fine.' },
        { t: 'if stock < 1: abort', why: 'Every replica has the same stock at that point, so all take the same branch.' }] }],
    12: [
      { q: 'Under two-phase locking, A has only read a row. B wants to update it. What happens?', o: [
        { t: 'B waits until A commits or aborts', ok: 1, why: 'Right. Readers hold shared locks to the end, and those block writers.' },
        { t: 'B goes ahead, A keeps its snapshot', why: 'That is snapshot isolation. In 2PL there are no old versions to hide behind.' },
        { t: 'A is aborted', why: 'Nobody is aborted unless there is a cycle of waiting. B simply waits.' }] },
      { q: 'Two transactions each hold a shared lock on the same row and both want to write it. Result?', o: [
        { t: 'Deadlock, one gets aborted and must retry', ok: 1, why: 'Yes. Each waits for the other\'s shared lock. The database picks a victim.' },
        { t: 'The first to ask wins and the other queues', why: 'The first cannot win: the other one\'s shared lock is still in the way.' },
        { t: 'Both writes go through', why: 'An exclusive lock needs everybody else gone. Neither can get it.' }] },
      { q: 'Are two-phase locking and two-phase commit related?', o: [
        { t: 'No, only the names are alike', ok: 1, why: 'Right. One keeps transactions apart, the other makes several machines commit together.' },
        { t: 'Yes, 2PC is 2PL over a network', why: 'They solve different problems. 2PC decides commit or abort for several nodes.' },
        { t: 'Yes, you always need both', why: 'A single-node database can use 2PL alone, and 2PC works with other isolation methods.' }] }],
    13: [
      { q: 'What does serializable snapshot isolation do when it notices somebody overwrote a row you read?', o: [
        { t: 'Notes it, and checks when you try to commit', ok: 1, why: 'Right. The other side might abort, or you might turn out to be read-only.' },
        { t: 'Blocks the other writer until you have committed', why: 'That is locking. Here the mark is a tripwire, not a wall.' },
        { t: 'Aborts you on the spot', why: 'Too eager. The writer may yet abort, and a read-only transaction would be fine.' }] },
      { q: 'When does optimistic concurrency control do badly?', o: [
        { t: 'Many transactions fight over the same few rows', ok: 1, why: 'Yes. Most of the work gets thrown away and redone, just when the system is busy.' },
        { t: 'Transactions mostly read, spread over many rows', why: 'That is its best case. Conflicts are rare and nobody waits.' },
        { t: 'Very short transactions', why: 'Short is good: less time for a conflict to happen.' }] },
      { q: 'You switch Postgres to SERIALIZABLE. What must your application code add?', o: [
        { t: 'A loop that retries on serialization failures', ok: 1, why: 'Right. SQLSTATE 40001 is normal at this level. Run the whole transaction again.' },
        { t: 'FOR UPDATE on every read that a write depends on', why: 'Not needed. The database tracks reads by itself.' },
        { t: 'A nightly consistency check', why: 'If every transaction runs serializable, there is nothing for it to find.' }] }],
    14: [
      { q: 'A participant voted yes. The coordinator goes silent. After a minute, what may the participant do?', o: [
        { t: 'Keep waiting, locks and all', ok: 1, why: 'Right. It promised. Others may have committed or aborted already.' },
        { t: 'Time out, abort and release its locks', why: 'If the decision was commit and somebody else applied it, aborting splits the data.' },
        { t: 'Commit, since it voted yes', why: 'Another participant may have voted no. Its own yes proves nothing.' }] },
      { q: 'What is the exact moment a two-phase commit becomes final?', o: [
        { t: 'When the coordinator\'s decision is on its own disk', ok: 1, why: 'Yes. Before that it can still abort. After that it retries for as long as it takes.' },
        { t: 'When the last participant has voted yes and is prepared', why: 'Close, but the coordinator could still crash before recording a decision, and then it aborts.' },
        { t: 'When the last participant commits', why: 'By then it was decided long ago. Those commits only carry it out.' }] },
      { q: 'An operator uses a heuristic decision to clear a stuck transaction. What does "heuristic" mean here?', o: [
        { t: 'A guess that may break atomicity', ok: 1, why: 'Right. It frees the locks now and may leave the participants disagreeing.' },
        { t: 'The database works out the right answer from statistics', why: 'There is no way to work it out. That is why the transaction is in doubt.' },
        { t: 'A faster form of the normal protocol', why: 'It goes outside the protocol. It is for emergencies.' }] }],
    15: [
      { q: 'A worker handles a queue message by updating a database. How do you get exactly-once effects without a distributed transaction?', o: [
        { t: 'Save the message ID in the same transaction', ok: 1, why: 'Right. A repeat finds the ID and is dropped.' },
        { t: 'Acknowledge the message first, then update the database', why: 'A crash in between loses the message. That is at most once.' },
        { t: 'Update the database first, then acknowledge the message', why: 'A crash in between causes a second delivery and a second update. At least once.' }] },
      { q: 'Why can\'t an XA transaction include sending a text message?', o: [
        { t: 'The SMS provider cannot prepare and roll back', ok: 1, why: 'Yes. Everything in the transaction has to speak the same commit protocol.' },
        { t: 'It can, XA covers any network call', why: 'XA covers systems that implement it, mostly databases and some message brokers.' },
        { t: 'Text messages are too slow to fit in a transaction', why: 'Speed is not the point. A sent message cannot be unsent.' }] },
      { q: 'Why do two-phase commits inside one distributed database cause less trouble than XA?', o: [
        { t: 'Their coordinator is replicated', ok: 1, why: 'Right. And the nodes talk to it directly, so no app server holds the only copy of the decision.' },
        { t: 'They skip the prepare step and save a round trip', why: 'Many still use both phases. They fix what happens when a node dies.' },
        { t: 'They give up atomicity', why: 'They keep it. That is the reason to run the protocol.' }] }]
  };

  root.Volumes = V;
  root.Questions = Q;
})(typeof window !== 'undefined' ? window : globalThis);
