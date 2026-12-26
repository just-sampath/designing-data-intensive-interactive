/* Two forms of every question. The first option listed is the right one; the page mixes the order.
   Each wrong option carries the reply for that particular mistake. */
window.Questions = {
  why1: { idea: 'Rerunning beats repairing', at: 'why',
    a: { q: 'A bad deploy doubled some customer totals last night. Which setup is quickest to put right?', o: [
      ['Totals rebuilt each night from the shipment files', 'Yes. Roll back, run the job again, and correct totals replace the bad ones. The input was never harmed.'],
      ['Totals kept in a database that adds each shipment as it arrives', 'Rolling back the code stops new mistakes, but the doubled totals are still in the rows. You would have to work out which ones, and by how much.'],
      ['Either one, as long as you can roll back the code quickly', 'Rolling back code changes what happens next. It does nothing to values already written over.']] },
    b: { q: 'Why does a batch job avoid changing its input files?', o: [
      ['So that any run can be repeated from the same start', 'Right. With the input intact, output is disposable. Any run can be repeated, checked or replaced.'],
      ['Because changing a file in place is slow', 'Speed is not the reason. Even with instant updates you would lose the ability to run again from the same start.'],
      ['Because it saves disk space to keep one copy', 'It costs space, since old inputs are kept. You are buying the freedom to rerun.']] } },
  why2: { idea: 'When batch fits', at: 'why',
    a: { q: 'Which of these should not be a nightly batch job?', o: [
      ['Blocking a stolen card at the moment it is used', 'Right. The answer is worthless a few hours later. Somebody is waiting, so this is online or streaming work.'],
      ['Retraining the model that suggests products', 'This one suits batch well. It reads a lot of data, and a model that is a day old is fine.'],
      ['Checking the month’s payments against the bank statement', 'A classic batch job: large, regular, and nobody needs it within a second.']] },
    b: { q: 'One line of a 3 TB input turns out to be wrong. What does a plain batch job have to do?', o: [
      ['Process the whole input again', 'Yes. The basic form has no idea which outputs one line affects, so it starts over. That is the price of being so simple.'],
      ['Update only the output rows that line touched', 'That needs a record of which output came from which input. Some systems keep one, but a plain batch job does not.'],
      ['Nothing, the error averages out', 'One wrong tonnage means one wrong bill. Fix it and run again.']] } },
  pipe1: { idea: 'Sort before uniq', at: 'pipe',
    a: { q: 'A list holds: Basel, Essen, Basel. You run only <code>uniq -c</code>. What comes out?', o: [
      ['1 Basel, 1 Essen, 1 Basel', 'Exactly. It compares neighbours only, so the two Basels never meet.'],
      ['2 Basel, 1 Essen', 'That is what you would want. But uniq remembers just the previous line. Without a sort the Basels are not neighbours.'],
      ['An error, because the input is not sorted', 'If only it complained. It runs happily and gives a wrong answer, which is worse.']] },
    b: { q: 'Why can <code>uniq -c</code> handle a billion sorted lines with hardly any memory?', o: [
      ['It has to remember just one line and one counter', 'Right. The sort has put equal lines together, so once the line changes, that count is finished.'],
      ['It keeps a small table of every line it has seen', 'A table is how a hash approach would do it. With many different lines that table is not small.'],
      ['It reads the file several times', 'One pass is enough. That is the benefit of sorting first.']] } },
  pipe2: { idea: 'Backpressure', at: 'pipe',
    a: { q: 'In <code>grep | sort | uniq</code>, what happens when grep produces lines faster than sort reads them?', o: [
      ['grep is paused until there is room', 'Yes. That is backpressure. The slow side sets the pace, and no data is lost.'],
      ['The extra lines are written to a temporary file by the pipe', 'A pipe never touches the disk. It has a small memory buffer, and when that is full the writer waits. (sort may use temporary files, but that is its own doing.)'],
      ['The extra lines are dropped', 'A pipe delivers everything in order. It would sooner stop the writer than lose a byte.']] },
    b: { q: 'A program writes into a pipe and seems to have frozen. The machine is fine. Likely cause?', o: [
      ['The program at the other end is not reading quickly enough', 'Right. The buffer is full, so the writer is held. Look downstream.'],
      ['The file it was reading from has run out of lines', 'Then it would finish, not freeze.'],
      ['The pipe has filled up the disk with waiting data', 'Pipes use a little memory and no disk.']] } },
  sort1: { idea: 'Working set', at: 'sort',
    a: { q: 'You count visits per country over 50 billion log lines on a laptop. Hash table or sort?', o: [
      ['Hash table, because there are only about 200 countries', 'Yes. The table has about 200 entries, whatever the number of lines.'],
      ['Sort, because 50 billion lines do not fit in memory', 'The lines do not have to fit. You read them one at a time and keep only the counters.'],
      ['Neither, this needs a cluster', 'It may take a while to read, but the memory needed is tiny. One machine can do it.']] },
    b: { q: 'Which count will outgrow a hash table first?', o: [
      ['Events per session, over 2 billion events', 'Right. Nearly every session is a new key, so the table grows almost as fast as the data.'],
      ['Events per browser type, over 900 billion events', 'Far more events, but only a handful of browsers. The table stays tiny.'],
      ['Events per hour of day, over 900 billion events', 'There are 24 keys. You could keep this table on paper.']] } },
  sort2: { idea: 'External merge sort', at: 'sort',
    a: { q: 'You are merging 40 sorted runs, each 10 GB. How much of them must be in memory?', o: [
      ['A small piece from the front of each', 'Yes. The next item is always at one of the fronts, so nothing further back matters yet.'],
      ['All 400 GB, or the order could be wrong', 'Then nothing would be gained. Because the runs are sorted, the smallest item must be at one of the 40 fronts.'],
      ['One whole run at a time, 10 GB', 'With one run you could not tell whether another has something smaller. You need the front of all of them, and only the front.']] },
    b: { q: 'Why does an external merge sort suit disks so well?', o: [
      ['It reads and writes long stretches in order', 'Right. Sequential access lets the disk stream, with no jumping around.'],
      ['It does nearly all of its work without the disk', 'It uses the disk a lot. What matters is that it does so in long, orderly passes.'],
      ['It compresses the data on the way out', 'Compression can be added, but it is not what makes the pattern disk friendly.']] } },
  dfs1: { idea: 'Metadata service', at: 'dfs',
    a: { q: 'In HDFS, which part knows that block 7 of your file is on machines 2, 5 and 6?', o: [
      ['The metadata service, or NameNode', 'Yes. Data nodes hold the blocks, and the metadata service holds the map.'],
      ['Every data node, since they share the list', 'A data node knows which blocks it stores. It does not have the picture for the whole cluster.'],
      ['The program that is reading the file', 'The program asks. It gets the list from the metadata service, then reads straight from the data nodes.']] },
    b: { q: 'What plays the part of the operating system’s page cache in a distributed filesystem?', o: [
      ['The page cache on that same data node', 'Right. Blocks are ordinary files there, so popular ones stay in memory with no extra effort. Some systems add caches near the reader as well.'],
      ['The memory of the central metadata service', 'That holds names and locations, not the contents of blocks.'],
      ['Nothing does, so every read hits a disk', 'There is, and you get it for free, because blocks are stored as normal files on normal machines.']] } },
  dfs2: { idea: 'Replication or erasure coding', at: 'dfs',
    a: { q: 'You keep old data that is read about once a year. Three copies or erasure coding 4+2?', o: [
      ['Erasure coding: it takes half the space', 'Good call. Both survive two failures. For cold data the space saved is worth the heavier repairs.'],
      ['Three copies: coding cannot survive a lost machine', 'It can. With 4+2 any two of the six pieces may vanish.'],
      ['One copy: nobody reads it anyway', 'You would find out it was gone on the one day somebody needed it.']] },
    b: { q: 'Besides safety, what does keeping three full copies give a batch cluster?', o: [
      ['More machines where a task can read it locally', 'Yes. The scheduler gets a choice, which helps spread the work.'],
      ['Writes that finish faster, as three machines share them', 'The opposite. Each write has to reach three machines.'],
      ['Less for the metadata service to remember', 'There are more locations to remember, not fewer.']] } },
  obj1: { idea: 'Folder renames on object stores', at: 'objects',
    a: { q: 'A job writes 5,000 files under <code>tmp/</code> in a bucket and then "renames" the folder to <code>done/</code>. It crashes halfway. What do readers of <code>done/</code> see?', o: [
      ['Only some of them, whichever were copied first', 'Right. The rename is thousands of copies and deletes. A crash stops it in the middle.'],
      ['None of the files, because a rename is all or nothing', 'True on a filesystem. A bucket has no folder to rename, only 5,000 keys to copy and delete.'],
      ['All of the files, because the store finishes the job', 'The store only saw separate requests. It does not know they belonged together.']] },
    b: { q: 'You delete the last object under <code>logs/2026/</code>. What does listing <code>logs/</code> show now?', o: [
      ['No sign of <code>2026/</code>', 'Yes. The folder was only ever part of the names. With no names left, it is gone.'],
      ['An empty <code>2026/</code> folder', 'That is a filesystem habit. In a bucket you would need a zero-byte object to stand in for it.'],
      ['An error', 'Listing works. There is simply nothing with that prefix to return.']] } },
  obj2: { idea: 'Separating storage from computing', at: 'objects',
    a: { q: 'What do you gain by keeping data in an object store, away from the machines that compute?', o: [
      ['You can add processors or storage without adding both', 'Yes. Rent many machines for one night, and give them back in the morning. The data stays put.'],
      ['Tasks read their input without using the network', 'That is what you give up. Everything comes over the network, which modern datacentres can usually handle.'],
      ['Files can be edited in place', 'Objects are replaced whole. That is a limit of the store, not a gain.']] },
    b: { q: 'Your network is slow and your blocks are huge. What can HDFS do that a plain object store cannot?', o: [
      ['Run the task where the block already is', 'Right. Only the small program travels.'],
      ['Shrink the block before it sends it out', 'Compression is available to both. The special thing is not sending the block at all.'],
      ['Read the block without looking up where it is', 'It still has to find out where the block is. That is how it knows where to run the task.']] } },
  sched1: { idea: 'Parts of an orchestrator', at: 'sched',
    a: { q: 'A machine’s network cable is pulled. How does the cluster find out?', o: [
      ['Its executor’s heartbeats stop arriving', 'Yes. Silence is the signal. After a few missed beats its tasks are started elsewhere.'],
      ['The executor sends a failure message', 'It cannot. The cable is out. That is why the system listens for silence.'],
      ['The scheduler checks each machine before every task', 'That would be slow with thousands of machines. Regular heartbeats keep the picture fresh.']] },
    b: { q: 'Where do Kubernetes and YARN keep the state of the cluster safe?', o: [
      ['In a coordination service: etcd and ZooKeeper', 'Right. The central picture must survive the loss of the machine that holds it.'],
      ['In the memory of the central scheduler', 'Then a restart would forget every running job.'],
      ['On each executor, which keeps its own part', 'An executor knows about its own machine. Somebody needs the whole view.']] } },
  sched2: { idea: 'Deadlock and starvation', at: 'sched',
    a: { q: 'One training job needs 9 machines at once, another needs 8. There are 12. Each has grabbed 6 and is waiting for more. What is this?', o: [
      ['Deadlock: each is holding what the other needs', 'Yes. Neither will finish and neither will let go. Someone has to give up what it holds.'],
      ['Starvation: other jobs keep getting in first', 'Starvation is when one job is passed over again and again while others run. Here nobody runs.'],
      ['Preemption: the scheduler has paused them both', 'Nothing has been killed or paused. They are waiting for each other.']] },
    b: { q: 'A job needs all 12 engines at once. Small jobs keep arriving and take any that come free. What happens to the big one?', o: [
      ['It may wait for ever', 'Right, that is starvation. The scheduler has to hold engines for it, or clear some by force.'],
      ['It starts as soon as the first small job ends', 'That frees only a few engines, and the next small job takes them before the rest come free.'],
      ['It locks up the whole cluster', 'The cluster stays busy, and that is why this is easy to miss. Only the big job suffers.']] } },
  mr1: { idea: 'What mappers and reducers do', at: 'mr',
    a: { q: 'You want total tonnes per customer. What should the mapper emit for each scan?', o: [
      ['The customer as the key, and the tonnes as the value', 'Yes. The framework gathers everything with the same key, and the reducer adds up the values.'],
      ['Tonnes as the key, customer as the value', 'Then records would be gathered by weight. The key is whatever you want to group by.'],
      ['The customer, with a running total so far', 'A mapper sees one record and remembers nothing. Adding up is the reducer’s work.']] },
    b: { q: 'MapReduce has given you a count per page. Now you want the pages ordered by count. What do you do?', o: [
      ['Run a second job, keyed by the count', 'Right. Each job sorts once, by its own key. A new order means another job.'],
      ['Sort the pages by count inside the mapper', 'A mapper sees one record at a time, so it has nothing to sort against.'],
      ['Nothing, the output is already in that order', 'Output is sorted by the key, which was the page. The counts are in no useful order.']] } },
  mr2: { idea: 'Pure functions can be rerun', at: 'mr',
    a: { q: 'Your mapper calls <code>Date.now()</code> and puts the result in its output. Why is that risky?', o: [
      ['If the task is run again, its output will be different', 'Yes. Reruns happen without telling you. Take the time from the record, or pass it in as a job setting.'],
      ['Clocks are too slow to be called for each record', 'It is quick enough. The trouble is that two runs of the same task no longer agree.'],
      ['Mappers may only emit text', 'They can emit numbers and structures. The issue is getting the same answer twice.']] },
    b: { q: 'What lets the framework run a thousand mappers at once without any locks?', o: [
      ['Each call sees only its own record', 'Right. With nothing shared, there is nothing to fight over.'],
      ['Mappers run on separate machines', 'They could still share a database or a counter. It is the lack of shared state that makes it safe.'],
      ['The records have been sorted first', 'The sort comes after the mappers.']] } },
  shuf1: { idea: 'Partition by hash of key', at: 'shuffle',
    a: { q: 'Two map tasks on different machines both emit the key Faro. How do they end up at the same reducer?', o: [
      ['Both hash the key, and so both pick the same reducer', 'Yes. No conversation needed. The same key always gives the same number.'],
      ['The map tasks agree on it between themselves', 'They never talk to each other. The hash gives both the same answer.'],
      ['The reducers search all the map output for Faro', 'A reducer fetches the files made for it. The sorting out was done on the map side.']] },
    b: { q: 'A job has 200 input shards and you set 50 reducers. How many files does each map task prepare?', o: [
      ['50, one for each reducer', 'Right. And each reducer fetches 200 of them, one from every map task.'],
      ['200, one for each shard', 'A map task reads one shard. What it writes depends on the number of reducers.'],
      ['1, which the reducers share', 'Splitting it by reducer up front is what lets each reducer fetch only its own part.']] } },
  shuf2: { idea: 'Shuffled means sorted', at: 'shuffle',
    a: { q: 'What order are the records in when a MapReduce reducer reads them?', o: [
      ['Sorted by their key, lowest first', 'Yes. Despite the name, this shuffle sorts. That is how equal keys end up together.'],
      ['Random, as the name says', 'Unlucky name. Nothing here is random. Every step keeps or creates sorted order.'],
      ['The order in which the map tasks finished', 'The files may arrive in any order, but they are merged by key before your reducer sees them.']] },
    b: { q: 'Why can a reducer merge its files without loading them whole?', o: [
      ['Each file arrives already sorted', 'Right. It is the merge you did by hand: compare the fronts, take the smallest.'],
      ['The files are always small by then', 'They can be huge. It works because they are sorted, whatever their size.'],
      ['The hash has removed duplicates', 'The hash only chooses the reducer. Every record is still there.']] } },
  fault1: { idea: 'Recovering in-between data', at: 'faults',
    a: { q: 'A Spark worker dies with finished in-between data in its memory. What does Spark do by default?', o: [
      ['Computes the lost pieces again', 'Yes. It knows how each piece was made, so it makes only those again.'],
      ['Reads another copy of them from shared storage', 'That is the MapReduce way. Spark avoided writing those copies, which is why it was quick.'],
      ['Restarts the whole job from the beginning', 'Far too wasteful. Most of the work is still safe on other workers.']] },
    b: { q: 'Which plan costs the most when nothing goes wrong?', o: [
      ['Saving every stage to replicated shared storage', 'Right. You pay for that insurance on every run, crash or no crash.'],
      ['Recording the lineage of each piece', 'Noting down the steps costs almost nothing. You pay only if something is lost.'],
      ['Restarting the whole job after any failure', 'That is free until the first crash. Then it costs you everything done so far.']] } },
  fault2: { idea: 'Preemption and short tasks', at: 'faults',
    a: { q: 'You move a batch job to spot machines. Which change helps most?', o: [
      ['Splitting the work into shorter tasks', 'Yes. When a machine is taken you lose minutes, not hours.'],
      ['Fewer, longer tasks, to reduce overhead', 'Each long task is more likely to be killed before it ends, and more is lost when it is.'],
      ['Restarting the whole job when a machine is taken', 'Machines are taken often. The job might never finish.']] },
    b: { q: 'Why is losing a worker less of a drama in batch than in an online service?', o: [
      ['Its task can simply be run again', 'Right. Nobody has seen it, and the input is still there.'],
      ['Batch machines are more reliable', 'If anything less so, since batch often runs on machines that may be reclaimed.'],
      ['Batch jobs hardly use the network at all', 'They use it heavily, for reads and shuffles. It is the ability to repeat work that helps.']] } },
  flow1: { idea: 'When a shuffle is needed', at: 'dataflow',
    a: { q: 'A job does: filter, convert currency, group by customer. Where does the data have to move between machines?', o: [
      ['Only before the grouping', 'Yes. The first two steps look at one record at a time and can run together where the data is.'],
      ['Before every step', 'Filtering and converting do not care where a record lives. Only grouping needs equal keys together.'],
      ['Nowhere, if there is enough memory', 'Memory does not help if one customer’s records are on twenty machines. They still have to meet.']] },
    b: { q: 'Which pair of steps can be fused into a single task?', o: [
      ['Drop cancelled orders, then round prices', 'Right. Both handle one record at a time and leave it where it is.'],
      ['Group by customer, then group by country', 'The key changes, so the records must be gathered again in a different way.'],
      ['Join on wagon, then join on customer', 'Two different keys, so each join needs its own arrangement.']] } },
  flow2: { idea: 'Why dataflow engines are faster', at: 'dataflow',
    a: { q: 'What is the main reason a chain of MapReduce jobs is slower than the same work in Spark?', o: [
      ['Each job writes replicated output before the next starts', 'Yes. Plus sorts nobody asked for and fresh processes for every task.'],
      ['Spark is written in a faster programming language', 'Both mostly run on Java. The savings come from planning the whole route.'],
      ['Spark finds a way to do it without shuffles', 'It shuffles whenever a new key is needed. It just does so only then.']] },
    b: { q: 'A dataflow engine lets a step start before the previous one has finished. Which step cannot give out anything early?', o: [
      ['A sort', 'Right. The very last record to arrive might belong first.'],
      ['A filter', 'A filter can pass on each record the moment it has looked at it.'],
      ['A currency conversion', 'It needs one record at a time, so results flow straight out.']] } },
  join1: { idea: 'Sort-merge join', at: 'joins',
    a: { q: 'In a sort-merge join, why should a customer’s contract arrive before that customer’s scans?', o: [
      ['So the reducer need not store the scans', 'Yes. Otherwise it would have to store scans until the contract turned up.'],
      ['So the whole contract table is loaded into memory', 'It never is. Only the current customer’s row is held.'],
      ['So that less has to travel over the network', 'The same bytes travel either way. What changes is how much the reducer must remember.']] },
    b: { q: 'Why not have each task look up the customer in the live database as it reads a scan?', o: [
      ['A billion round trips are slow and swamp the database', 'Right. Bring the table to the data once, and stay off the live system.'],
      ['Batch jobs are not allowed to read from live databases', 'They can. It is the row-by-row habit that ruins them.'],
      ['The database would return rows with a different schema', 'The schema is fine. The trouble is a billion round trips.']] } },
  join2: { idea: 'Which join when', at: 'joins',
    a: { q: 'You join 4 TB of events with a 20 MB table of countries. Which join?', o: [
      ['Broadcast hash join, copying the countries', 'Yes. Copy 20 MB to every worker and leave the 4 TB where it is.'],
      ['Sort-merge join, because one table is huge', 'It works, but it drags 4 TB across the network for no reason. The size of the <em>small</em> side decides.'],
      ['Neither, copy the events into the countries database', 'That moves the big thing to the small one. Go the other way.']] },
    b: { q: 'Both tables are 3 TB. Each worker has 16 GB of memory. What will do the job?', o: [
      ['Shuffle both by the join key and merge', 'Right. No side fits in memory, and merging never needs one to.'],
      ['Broadcast one of them', 'Every worker would need all 3 TB in 16 GB of memory.'],
      ['It cannot be done without more memory', 'The merge only looks at the fronts of sorted files. That is how it copes with any size.']] } },
  query1: { idea: 'Optimisers', at: 'query',
    a: { q: 'Two people write the same query with the joins in a different order. On a good engine, what differs?', o: [
      ['Probably nothing, because the optimiser picks its own order', 'Yes. The text says what you want. The engine compares ways to get it.'],
      ['The results, because join order changes the answer', 'For ordinary inner joins the answer is the same. Only the work can differ.'],
      ['The first is always faster, because it is read first', 'The engine is not tied to the order in the text.']] },
    b: { q: 'An optimiser picked a terrible join. What is the most likely reason?', o: [
      ['Its figures on table sizes were stale', 'Right. It chooses by estimated cost, so bad estimates give bad plans.'],
      ['SQL only allows it one kind of join to use', 'The engine has several to choose from. It just chose from wrong numbers.'],
      ['Optimisers pick among plans more or less at random', 'They compare estimated costs. The estimates are the weak point.']] } },
  query2: { idea: 'Distributed DataFrames', at: 'query',
    a: { q: 'You call <code>.filter()</code> on a Spark DataFrame and it returns instantly, even on 5 TB. Why?', o: [
      ['It only added a step to a plan', 'Yes. Work starts when you ask for a result, after the whole plan has been optimised.'],
      ['Spark keeps an index on every column', 'There is no such index. It has simply not started.'],
      ['It filtered a small sample', 'It touched no data at all. The plan runs later, on everything.']] },
    b: { q: 'Code that takes "the first row" works in Pandas and gives odd answers on a cluster. Why?', o: [
      ['Its rows have no fixed order', 'Right. The rows are spread over machines. Sort first if you need a first one.'],
      ['The cluster drops a few rows', 'All rows are there. They are just in no promised order.'],
      ['Spark counts rows from one', 'Counting is not the problem. There is no agreed first row to begin with.']] } },
  dag1: { idea: 'Workflow schedulers', at: 'flows',
    a: { q: 'The billing job needs clean scans and orders. Clean scans finished at 02:10. Orders is still running. What should start billing?', o: [
      ['A workflow scheduler, when both are done', 'Yes. It knows what each job depends on, and waits for all of it.'],
      ['A cron entry set for 02:30, to be on the safe side', 'It works until the night orders takes until 02:40. Then you bill from half a file.'],
      ['The clean scans job itself, as soon as it ends', 'It does not know about orders, so billing would start with one input missing.']] },
    b: { q: 'What does Airflow do that Spark’s built-in scheduler does not?', o: [
      ['Start a job when its inputs are ready', 'Right. Spark places the tasks of one job. Airflow decides when each job may run.'],
      ['Split a job into tasks for the workers', 'That is the engine’s work. Airflow sees jobs as whole boxes.'],
      ['Shuffle data between machines', 'It moves no data. It starts things, watches and retries.']] } },
  dag2: { idea: 'Where batch is used', at: 'flows',
    a: { q: 'An analyst asks new questions one after another and waits for each answer. What matters most?', o: [
      ['How quickly each query comes back', 'Yes. Ad hoc work is interactive, even when a batch engine is doing it.'],
      ['Adding everything up in advance', 'That helps with questions you already know. New ones cannot be prepared for.'],
      ['Total throughput overnight', 'Good for scheduled jobs. A person waiting cares about this one answer.']] },
    b: { q: 'An ETL job fails because one supplier now sends dates the other way round. Why is that fairly easy to fix?', o: [
      ['The input is still there, so you can look and rerun', 'Right. Look, fix, run again. Nothing has to be undone.'],
      ['The warehouse will work out which way round they are', 'It will not guess for you, and 03/04 could be either. Somebody has to correct the code or the source.'],
      ['The scheduler will retry it until it succeeds', 'Retries cure passing faults. The dates will be the wrong way round next time too.']] } },
  graph1: { idea: 'Supersteps', at: 'graphs',
    a: { q: 'In the bulk synchronous parallel model, when does a message sent in round 3 get used?', o: [
      ['Not before round 4 begins', 'Yes. Everybody waits at the barrier, and then the messages are handed out.'],
      ['Straight away, in round 3', 'Then the result would depend on who ran first. The barrier rules that out.'],
      ['When the whole job is finished', 'The rounds build on each other. Each uses what the last one sent.']] },
    b: { q: 'How does a hop-counting job in the Pregel style know it is finished?', o: [
      ['No vertex has anything new to send', 'Right. No messages means nothing can change any more.'],
      ['It has run once for every vertex', 'It needs only about as many rounds as the longest shortest path, often far fewer than there are vertices.'],
      ['The starting vertex tells everyone to stop', 'No vertex can see the whole graph. Silence is what ends it.']] } },
  graph2: { idea: 'Batch in machine learning', at: 'graphs',
    a: { q: 'Which step of preparing text for a language model needs a shuffle?', o: [
      ['Removing pages that are duplicates', 'Yes. Two copies may be on different machines, so equal pages must be brought together.'],
      ['Stripping the HTML tags', 'Each page can be handled alone, wherever it is.'],
      ['Splitting the text into tokens', 'Each page can be handled alone, so this runs happily in parallel.']] },
    b: { q: 'You want a churn score for all 9 million customers by Monday. What is that called?', o: [
      ['Batch inference', 'Right. A finished model, run over a whole dataset, with nobody waiting for any one answer.'],
      ['Feature engineering', 'That prepares the numbers which go into the model. Here you are using the model.'],
      ['Model training', 'Training produces the weights. Scoring customers uses them.']] } },
  serve1: { idea: 'Direct writes break promises', at: 'serve',
    a: { q: 'A batch task inserts 5,000 rows into the live database, then dies after 3,000. It is retried. What may happen?', o: [
      ['3,000 rows are in there twice, and pages show it', 'Yes. The framework hides partial output it controls, but it cannot take back rows in somebody else’s database.'],
      ['Nothing. The framework guarantees each task counts once', 'It does for its own output. Writes to an outside system escape that promise.'],
      ['The database undoes the first 3,000', 'Only if all of them were in one open transaction. Row-by-row inserts were saved as they went.']] },
    b: { q: 'Why does a job with 200 tasks often hurt the database it writes to?', o: [
      ['All the tasks write at once and take what customers need', 'Right. The database was sized for customers, not for a flood.'],
      ['Databases refuse most connections from batch jobs', 'They accept them happily. That is the trouble.'],
      ['The rows are too large for a live database', 'Size is seldom the issue. It is the rate, all at once.']] } },
  serve2: { idea: 'Publishing all at once', at: 'serve',
    a: { q: 'You push results through Kafka. How do you stop readers seeing half of tonight’s data?', o: [
      ['Keep new rows hidden until a finished marker arrives', 'Yes. The stream smooths the load. The marker gives you all or nothing.'],
      ['Do nothing, because Kafka takes care of it', 'Not for a whole batch job by itself. Rows are available as they arrive unless the reader holds them back.'],
      ['Send the rows quickly enough to go unseen', 'That shortens the window and does not close it. A crash would still leave half.']] },
    b: { q: 'When is building database files in the job and swapping them in a poor choice?', o: [
      ['When a few rows change every minute', 'Right. You would rebuild everything to change a little. Use row updates for that, or a store that takes both.'],
      ['When loading a new database for the first time', 'That is where it works best.'],
      ['When you may need to go back to the old version', 'Going back is one of its strengths. The old files are still there.']] } }
};
