/*
 * Question bank. Each room has a few ideas; each idea has two different questions (a and b),
 * so an idea that slipped can come back in a new form. The first option is the right one and
 * is shuffled on screen. Every option carries its own reply. Ideas marked extra are taught in
 * folded sections, so the quick pass does not ask about them.
 */
window.CW.questions = {
  basics: [
    { idea: 'data-intensive', at: 0, name: 'what data-intensive means',
      a: { q: 'Which of these is a data-intensive problem?', o: [
        ['Two people book the last kayak at the same moment', 'Right. The arithmetic is trivial; keeping the data correct while people collide is the hard part.'],
        ['Rendering a promo film across 400 processors', 'That is compute-intensive. The trouble is dividing up one big calculation, not looking after shared data.'],
        ['Shrinking the app’s icons so that it opens sooner', 'Worth doing, but nothing is being stored, changed or shared. Look for the option where looking after data is the hard bit.']] },
      b: { q: 'Your nightly job spends 95% of its time on matrix maths and reads one small file. What is it?', o: [
        ['Compute-intensive', 'Yes. The calculation dominates, so faster or more processors are what help.'],
        ['Data-intensive, because it has an input file', 'Everything reads some data. The label is about which part is hard, and here it is the maths.'],
        ['Neither, since it only runs at night', 'When it runs does not matter. What matters is whether the data or the calculation is the hard part.']] } },
    { idea: 'stateless', at: 1, name: 'stateless servers',
      a: { q: 'Baskets vanish at random once you add a second app server. What is the likely cause?', o: [
        ['The basket lives in one server’s memory', 'Yes. The next request can land on the other server, which has never heard of that basket.'],
        ['The database is too slow', 'Slow would give you waiting, not forgetting. Think about which process received the first request.'],
        ['Two servers always need two databases', 'No, the opposite helps. Both servers can share one store, and that is the usual fix.']] },
      b: { q: 'What does it mean that an app server is stateless?', o: [
        ['It keeps nothing between requests', 'Right. What must last goes to the client or the data layer, so any server can take any request.'],
        ['It has no database behind it', 'It usually does have one. Stateless describes the process’s own memory, not the system behind it.'],
        ['It never changes any data anywhere', 'It can change plenty, as long as the changes are saved somewhere other than its own memory.']] } }
  ],
  questions: [
    { idea: 'oltp-olap', at: 1, name: 'telling OLTP from OLAP',
      a: { q: 'Which query belongs on an analytical system?', o: [
        ['Average rental length by month', 'Yes. It reads a great many rows and gives back a dozen numbers.'],
        ['Is this gate code valid right now?', 'That is a lookup by key with a person waiting at the gate. Classic operational work.'],
        ['Change the phone number on one account', 'A single-row write made by a user is operational. Analytical systems mostly take bulk loads.']] },
      b: { q: 'A query reads 40 million rows and returns 12. What are you looking at?', o: [
        ['An analytical query', 'Yes. Huge input, tiny summary: that ratio is the giveaway.'],
        ['A point query', 'A point query uses a key to touch a few rows. This one waded through 40 million.'],
        ['A bug, since it returned only 12 rows', 'Quite normal for a summary. One row per month from 40 million rentals is a fine answer.']] } },
    { idea: 'history', at: 1, name: 'current state versus history',
      a: { q: 'A kayak was moved from Dock 3 to Dock 9. What does the analytical side usually want to keep?', o: [
        ['Every move, with its time', 'Yes. Analysts ask how things changed, so they keep events over time.'],
        ['Only that it is at Dock 9', 'That is what the live app needs. With only the latest value nobody could study movements.'],
        ['Nothing, moves are operational data', 'Operational data is exactly what gets copied across. The difference is that history is kept.']] },
      b: { q: 'The rentals table has one “current dock” per kayak and overwrites it at every move. Which question can it no longer answer?', o: [
        ['How often did kayak 88 move in May?', 'Right. Each overwrite erased a bit of the past. The analytical side keeps the moves themselves.'],
        ['Which dock is kayak 88 at right now?', 'That is the one thing it does know. Look for a question about the past.'],
        ['How many kayaks are at Dock 9 today?', 'It can count the present. Only the past has been overwritten.']] } },
    { idea: 'free-form', at: 1, name: 'who may ask what, and where',
      a: { q: 'Why do most apps not let users type their own SQL against the live database?', o: [
        ['Privacy, and one heavy query slowing everyone', 'Both reasons, yes. So the queries are fixed in code.'],
        ['SQL is too slow to use on a live database', 'Your ORM sends SQL all day long and it is quick enough. The danger lies in who is asking and how much they read.'],
        ['The users would have to learn SQL first', 'Some know it well, and the door stays shut for them too. It is about permission and load.']] },
      b: { q: 'An analyst has twenty odd questions that nobody planned for. Where should they be asked?', o: [
        ['On the analytical copy', 'Yes. Free-form questions are what it is for, and no customer feels a slow one.'],
        ['On the live database, at lunchtime', 'Customers are there at lunch too, and a surprise query can read rows it should not.'],
        ['Nowhere, until a developer codes them', 'That is how the live side works. The analytical side exists so that people can simply ask.']] } },
    { idea: 'realtime', at: 1, extra: true, name: 'real-time analytics',
      a: { q: 'Dock owners want a live chart of today’s rentals inside the app. Which kind of system fits?', o: [
        ['A store like ClickHouse or Pinot', 'Yes: aggregates over many rows, fresh data, and a customer waiting.'],
        ['A nightly batch warehouse', 'It could do the sums, but today’s rentals would only show up tomorrow.'],
        ['A cache with no database behind it', 'A cache can repeat an answer. Something still has to work the answer out from fresh events.']] },
      b: { q: 'Compared with a classic warehouse, a product analytics database is tuned for what?', o: [
        ['Fresh data and quick answers', 'Right. The classic design aims for the most work done overall, loaded in batches.'],
        ['Editing single rows in place', 'That is the OLTP side. Product analytics still reads many rows per question.'],
        ['Storing photos and audio cheaply', 'That sounds like a data lake. Here the point is fast sums over recent events.']] } }
  ],
  warehouse: [
    { idea: 'why-apart', at: 0, name: 'why reports get their own database',
      a: { q: 'Checkout slows to a crawl every Monday at nine, when finance runs its report. Best first move?', o: [
        ['Run the report on a separate copy', 'Yes. The scan and the shoppers stop sharing a machine.'],
        ['Add an index for the report', 'A report that needs most of the table still reads most of the table. The two would go on competing.'],
        ['Run the same report at noon instead', 'Shoppers are there at noon too. The small hours would help, until the report outgrows the night or somebody needs it now.']] },
      b: { q: 'Besides protecting the live database, what does a warehouse give you?', o: [
        ['Data from many systems in one place to join', 'Yes. It breaks down silos: rentals, payments and rotas in one query.'],
        ['The official version of each rental', 'No, the warehouse is a copy. The live system stays the authority.'],
        ['Faster checkouts than the live database', 'It is laid out for big scans, not for quick single-row work.']] } },
    { idea: 'etl', at: 1, name: 'ETL and ELT',
      a: { q: 'You load raw rows into the warehouse and reshape them there. What is that called?', o: [
        ['ELT', 'Yes: extract, load, then transform. The raw rows stay handy for the next question.'],
        ['ETL', 'Close. In ETL the reshaping happens before loading. Here you loaded first.'],
        ['HTAP', 'HTAP is one system doing live work and analysis with no transfer step to speak of.']] },
      b: { q: 'Finance suddenly needs a column that your transform step has been dropping. When is that easiest to fix?', o: [
        ['When the raw data was loaded first', 'Yes. Rerun the transform over data you already have.'],
        ['When the transform ran before loading', 'Then the column never arrived. You must go back to the sources, if they still have it.'],
        ['It is the same either way', 'It would be if nothing were thrown away. The order decides whether you kept the raw rows.']] } },
    { idea: 'htap', at: 1, extra: true, name: 'what HTAP is for',
      a: { q: 'Which job suits an HTAP database best?', o: [
        ['Fraud checks made during a payment', 'Yes. One application needs a scan and a quick write together.'],
        ['Joining the data of 40 separate services', 'That is warehouse work. Those services have their own databases, and HTAP does not gather them.'],
        ['Storing training photos', 'That is a job for files in a lake.']] },
      b: { q: 'A vendor says: “With our HTAP database you will never need a warehouse.” What is the flaw?', o: [
        ['Your data lives in many databases', 'Exactly. The warehouse earns its place by bringing them all together.'],
        ['HTAP cannot run analytical queries', 'It can; that is the A in the name. The gap is everything stored elsewhere.'],
        ['HTAP systems are always one single engine', 'Often they are two engines behind one door. That is worth knowing, but it is not why you still want a warehouse.']] } }
  ],
  truth: [
    { idea: 'record-wins', at: 0, name: 'which copy wins',
      a: { q: 'The cache says €9, the main table says €11. Which is right?', o: [
        ['€11, because the main table is the record', 'Yes, by definition. The cache is out of date.'],
        ['€9, because the cache was read most recently', 'Reading does not make a copy true. A cache only repeats what it was once told.'],
        ['Nobody knows until someone compares them', 'No need. One system was named as the authority so that you never have to investigate.']] },
      b: { q: 'You fix a wrong price straight in the search index. What happens next?', o: [
        ['A rebuild brings the wrong price back', 'Yes. Derived data gets overwritten from its source, so fix the source.'],
        ['The fix spreads back into the database', 'Changes flow from the record outwards, not back up the wire.'],
        ['Nothing more, it is fixed', 'It looks fixed until the index is refreshed. The record still holds the wrong price.']] } },
    { idea: 'role-not-tool', at: 1, name: 'role, not product',
      a: { q: 'Is Redis a system of record or a derived store?', o: [
        ['It depends on how you use it', 'Right. As a cache it is derived. If it holds the only copy of something, it is the record.'],
        ['Always derived, it is a cache', 'Usually, but some teams keep queues or sessions only in Redis. Then losing it loses facts.'],
        ['Always the record, it stores data', 'Storing data is not enough. Ask whether you could rebuild it from somewhere else.']] },
      b: { q: 'What is the quickest test for derived data?', o: [
        ['Could we rebuild it if it were lost?', 'Yes. If something else can regenerate it, it is derived.'],
        ['Is it kept in memory?', 'Where it lives tells you nothing. A summary table on disk is derived as well.'],
        ['Is it read more often than written?', 'Common, but not the test. The record can be read a great deal too.']] } }
  ],
  lake: [
    { idea: 'lake', at: 0, name: 'lake versus warehouse',
      a: { q: 'What does a data lake demand of the data you put in it?', o: [
        ['Nothing much, it takes any file', 'Right. Structure is decided by whoever reads the data, not at the door.'],
        ['That it fits a relational schema', 'That is the warehouse. A lake would happily take your holiday photos.'],
        ['That it is encoded as Parquet', 'Parquet is popular in lakes, but it is a choice rather than a rule.']] },
      b: { q: 'Why keep the raw data when you already have a clean table?', o: [
        ['The clean table left things out', 'Yes. Cleaning is a decision about what matters, and sooner or later someone needs the part you threw away.'],
        ['Raw data is always smaller', 'Usually it is bigger. You keep it because it still has everything.'],
        ['Raw data has no privacy duties', 'It has more, if anything, because nothing was removed. That is a cost of the approach.']] } },
    { idea: 'fresh', at: 1, name: 'batch versus stream',
      a: { q: 'Which job most deserves stream processing?', o: [
        ['Blocking a stolen card during use', 'Yes. Every minute of delay costs money, so seconds are worth paying for.'],
        ['The yearly report for the bank', 'It happens once a year. A batch job is simpler, and nobody will notice an hour.'],
        ['Choosing next season’s paint colour', 'A slow human decision. Fresh-by-the-second data would not change it.']] },
      b: { q: 'Next year’s budget is worked out from last night’s figures. Someone proposes a live stream instead. Best reply?', o: [
        ['What would a day’s delay cost us?', 'Yes. For a budget, almost nothing, so the simpler nightly run wins.'],
        ['Yes, fresher data is always better', 'Fresher also means a pipeline that runs day and night. Somebody has to need that freshness.'],
        ['No, streams are only for fraud', 'They suit anything where delay is costly. Ask about the cost, not the topic.']] } },
    { idea: 'reverse', at: 1, extra: true, name: 'the trip back to the live side',
      a: { q: 'A model trained on analytical data now runs inside the app. What is that flow called?', o: [
        ['Reverse ETL', 'Yes: results travel from the analytical side back to the operational side.'],
        ['ELT', 'That describes loading data into the analytical side. This goes the other way.'],
        ['Data silo', 'A silo is data nobody else can reach. This is data being put to use.']] },
      b: { q: 'The warehouse works out which customers are likely to leave. The support team wants to see that inside its own tool. What do you need?', o: [
        ['A reverse ETL job', 'Yes. It carries results from the analytical side to the tools where people act on them.'],
        ['A second warehouse', 'The answer already exists in the first one. It has to travel to where people work.'],
        ['Live database access for analysts', 'That is the door we were trying to keep shut. Send the result across in a controlled job.']] } }
  ],
  many: [
    { idea: 'forced', at: 0, name: 'reasons that force many machines',
      a: { q: 'Which requirement truly forces more than one machine?', o: [
        ['Rentals survive the loss of a machine', 'Yes. One machine cannot take over from itself.'],
        ['The database has now grown to 300 GB', 'That fits on an ordinary server, with most of it in memory if you like.'],
        ['We might be famous next year', 'Hope is not load. Measure first, then move when the number gets close.']] },
      b: { q: 'Two countries each require their patients’ records to stay inside the country. What follows?', o: [
        ['Machines in both countries', 'Yes. No amount of hardware puts one machine in two places.'],
        ['One bigger machine in either of them', 'Size does not help. One country’s data would still sit abroad.'],
        ['Encrypt it and keep it anywhere', 'Encryption is wise, but such rules are often about where data is stored and processed.']] } },
    { idea: 'reasons', at: 0, name: 'the reasons to distribute',
      a: { q: 'Paddlers in New Zealand wait a third of a second for every tap, though the server is idle. What helps?', o: [
        ['A server nearer to them', 'Yes. The delay is distance, and only moving closer shortens it.'],
        ['A much faster processor', 'The server is idle, so it is not the bottleneck. The packets are still crossing the planet.'],
        ['More memory in the server', 'Memory helps with slow disk reads. This wait happens in cables under the sea.']] },
      b: { q: 'You can run a heavy job any time this week, in any region. What might you gain by being choosy?', o: [
        ['Cheaper, cleaner power', 'Yes. Run when and where renewable power is plentiful.'],
        ['Stronger consistency', 'Where a job runs does not change how its data agrees. Think about power.'],
        ['No need for backups', 'Flexible timing does not protect data. It lets you choose your power supply.']] } }
  ],
  network: [
    { idea: 'timeout', at: 0, name: 'what a timeout tells you',
      a: { q: 'Your charge request times out. Was the customer charged?', o: [
        ['You cannot tell from here', 'Right. Lost request, dead server and lost reply all look like silence.'],
        ['No, a timeout means it failed', 'The work may be done with only the reply missing. Retry blindly and you charge twice.'],
        ['Yes, the server must have got it', 'The request might have been lost on the way. Silence proves nothing either way.']] },
      b: { q: 'Which operation is safe to retry blindly after a timeout?', o: [
        ['Set the kayak’s status to “returned”', 'Yes. Doing it twice leaves the same result as doing it once. The word for that is idempotent.'],
        ['Add €20 to the customer’s wallet', 'If the first one worked, the second adds another €20.'],
        ['Send the customer a receipt by email', 'The first may have gone out. The customer would get two and wonder about the bill.']] } },
    { idea: 'one-beats-many', at: 1, name: 'what moving data costs',
      a: { q: 'A 50 GB job takes 40 seconds on one machine. On 20 machines it takes 55. Why might that be?', o: [
        ['Coordination costs more than the split saves', 'Yes. Small jobs seldom earn back the overhead.'],
        ['Clusters are built with slower processors', 'They could be the same ones. The extra time goes on talking.'],
        ['Twenty is too few, so it needs forty machines', 'More machines means more talking. This job wants fewer.']] },
      b: { q: 'The data is 10 TB on a storage node and your filter keeps 1% of it. What is likely to be faster?', o: [
        ['Run the filter on the storage node', 'Yes. Send a little code to the data and move only the 1%.'],
        ['Copy the 10 TB to a faster machine first', 'The copy alone would take longer than the filter.'],
        ['Copy the 10 TB to twenty new machines', 'All 10 TB would still cross the network first. The saving comes from not moving it.']] } }
  ],
  tracing: [
    { idea: 'observe', at: 0, name: 'finding a fault across services',
      a: { q: 'Checkout is slow and calls six services. Which tool shows where the time went for one request?', o: [
        ['A distributed trace', 'Yes. It records who called whom and how long each call took.'],
        ['The average processor load', 'That shows one machine’s health, not the path of one request.'],
        ['The log of the first service', 'It shows when the reply came back, but not which of the others was slow.']] },
      b: { q: 'One request touched nine services and took four seconds. What does its trace show you?', o: [
        ['Who called whom, and for how long', 'Yes. And the gaps between the bars often say as much as the bars.'],
        ['Which line of code has the bug', 'It narrows the search to one service. The line itself you find in that service’s own logs.'],
        ['How busy every server was that day', 'That is a measurement over time. A trace follows a single request.']] } },
    { idea: 'agree', at: 1, name: 'keeping separate databases in agreement',
      a: { q: 'Rentals and payments have separate databases. Who makes sure they agree?', o: [
        ['Your application code', 'Yes. Each database only looks after itself.'],
        ['The databases, automatically', 'Neither knows the other exists.'],
        ['A distributed transaction, always', 'It exists, but teams with small services rarely use it, because it ties them together again.']] },
      b: { q: 'A rental was saved, its payment was not, and no error appeared anywhere. How can that be?', o: [
        ['Each has a database of its own', 'Right. Each database looked after its own rows. Only your code knows that the two belong together.'],
        ['One database has become corrupt', 'Both can be perfectly healthy. Nobody told them that the two rows belong together.'],
        ['The payment index is out of date', 'A stale index could hide a row that exists. Here the payment was never written.']] } }
  ],
  services: [
    { idea: 'people-problem', at: 0, name: 'when to split into services',
      a: { q: 'A team of four asks whether to start with twelve microservices. What do you say?', o: [
        ['Start with one application', 'Yes. Four people do not block each other enough to pay for twelve sets of operations.'],
        ['Yes, big companies do it', 'They do it because they have dozens of teams. You would copy the cost and miss the benefit.'],
        ['Yes, it will run faster', 'Calls that were function calls would now cross a network, so probably slower.']] },
      b: { q: 'What is the strongest sign that a split would help?', o: [
        ['Teams keep waiting for each other', 'Yes. Independent releases are the main thing you are buying.'],
        ['The code has passed 50,000 lines', 'Size alone is not the problem. One team can live happily in a large codebase.'],
        ['A conference talk recommended it', 'Ask how many teams the speaker had.']] } },
    { idea: 'own-db', at: 0, name: 'why services do not share tables',
      a: { q: 'Why should the payments service not read the rentals tables directly?', o: [
        ['Their layout becomes impossible to change', 'Yes. The tables turn into an API that nobody agreed to, and every column is a promise. Its queries can slow you down as well.'],
        ['Two services cannot log in to one database', 'They can, and that is how teams drift into this. The problem is who then depends on your layout.'],
        ['It would use up far too much disk space', 'Reading uses no more disk. It is the coupling that hurts.']] },
      b: { q: 'Rentals and payments share one table. The rentals team renames a column. What happens?', o: [
        ['The payments service breaks', 'Yes. A shared table is an API that nobody wrote down.'],
        ['The database refuses to do it', 'It renames the column without complaint. It has no idea who depends on the old name.'],
        ['Nothing, each has its own copy', 'They would have, with separate databases. Here both read the same table.']] } },
    { idea: 'api-change', at: 1, name: 'changing an API',
      a: { q: 'You delete a field from an API response that you think nobody uses. When do you usually find out you were wrong?', o: [
        ['In staging or production', 'Sadly, yes, unless an API description such as OpenAPI is checked during the build.'],
        ['When your own service compiles', 'Your service is fine without it. It is the callers that break.'],
        ['Never, clients adapt', 'They expect the field. Many will crash or show a blank.']] },
      b: { q: 'Which change to an API response is usually safe for existing callers?', o: [
        ['Adding an optional new field', 'Yes. Callers normally ignore what they do not know.'],
        ['Giving a field a clearer name', 'To a caller, a rename is a removal plus a surprise.'],
        ['Removing a field you never use', 'You never use it. The question is whether they do.']] } }
  ],
  functions: [
    { idea: 'serverless', at: 0, name: 'what serverless buys',
      a: { q: 'Which workload suits serverless functions best?', o: [
        ['Resizing photos that arrive in unpredictable bursts', 'Yes. Short jobs, uneven demand, and nothing to pay in between.'],
        ['A six-hour video export', 'An ordinary function would be stopped long before the end.'],
        ['A trading engine that must answer in microseconds', 'A cold start alone would be thousands of times too slow.']] },
      b: { q: 'A function now runs flat out, all day, every day. What should you consider?', o: [
        ['An ordinary server, always on', 'Yes. With no quiet hours, paying by the second stops being a bargain.'],
        ['Splitting it into more functions', 'You would pay for the same seconds, plus the calls between them.'],
        ['Nothing, functions are cheapest', 'They are cheap because you skip the idle time. Here there is none to skip.']] } },
    { idea: 'cold', at: 0, name: 'cold starts',
      a: { q: 'The first request of the morning takes three seconds and the rest are quick. What is happening?', o: [
        ['A cold start', 'Yes. Nothing was warm, so the provider had to set up a place to run your code.'],
        ['The provider ran out of servers', 'Unlikely. It had to prepare one for you, and that takes a moment.'],
        ['You used up your monthly quota', 'Then calls would be refused, not just slow the first time.']] },
      b: { q: 'Which function is most likely to keep callers waiting for a cold start?', o: [
        ['One that is called twice a day', 'Yes. It was put away long before the next call arrives.'],
        ['One that is called all day long', 'A copy is nearly always warm. Only a sudden rush needs new ones.'],
        ['One that uses a large database', 'The wait comes from setting up your code, not from the size of the data.']] } }
  ],
  rent: [
    { idea: 'load-shape', at: 1, name: 'load shape and cost',
      a: { q: 'Load is flat all year and your team has run this database for ten years. What tends to be cheaper?', o: [
        ['Your own machines', 'Yes. They are busy all day, and you already have the skill.'],
        ['A pay-per-use service', 'You would pay for flexibility you never use.'],
        ['A new cluster in three regions', 'That costs more either way, and nothing here asks for it.']] },
      b: { q: 'Your load is near zero except for one wild hour a day. Why does owning get expensive?', o: [
        ['You buy for a peak, then sit idle', 'Yes. You pay for 24 hours of hardware and use one.'],
        ['Owned machines run more slowly', 'Not at all. The waste is in the idle hours.'],
        ['Owned machines can never be added to', 'You can add more, only not by nine o’clock and gone again by ten. The waste is in the idle hours.']] } },
    { idea: 'core', at: 0, name: 'build or buy',
      a: { q: 'What should Driftline build itself?', o: [
        ['The dock locks that nobody else has', 'Yes. It is what makes them different.'],
        ['A payroll system of its very own', 'Everyone needs payroll and nobody chooses a kayak for it. Buy it.'],
        ['A database engine built in house', 'Unless databases are the business, a routine tool from a specialist is the better deal.']] },
      b: { q: 'You install open-source PostgreSQL on a rented virtual machine. Who does what?', o: [
        ['Others wrote it, you run it', 'Yes. That is the middle of the range, between writing it yourself and using a finished service.'],
        ['The cloud provider runs the database', 'They run the virtual machine. Patching and backing up Postgres is still up to you.'],
        ['You wrote it, they run it', 'The other way round: the community wrote it, and you keep it going.']] } }
  ],
  control: [
    { idea: 'control', at: 0, name: 'what you give up by renting',
      a: { q: 'Your managed database is down across the whole region. What can you do to repair it?', o: [
        ['Wait for the provider', 'Right. You can work around it, but you cannot fix it.'],
        ['Log in to the server and restart it', 'You normally have no access to the machine underneath.'],
        ['Read its system logs to find the bug', 'Those internals usually belong to the provider. That is part of the trade.']] },
      b: { q: 'Which choice makes it easiest to leave a provider?', o: [
        ['One whose API others offer as well', 'Yes. Something like a Postgres-compatible database can be moved.'],
        ['A service with a unique, clever API', 'That is how lock-in starts. Every clever call is code to rewrite.'],
        ['A longer contract at a lower price', 'That makes leaving harder, though it may cut the price.']] } },
    { idea: 'hybrid', at: 0, name: 'what stays in house',
      a: { q: 'Which system has the best case for staying on your own hardware?', o: [
        ['A robot that must react in a millisecond', 'Yes. The trip to a provider and back takes longer than that, so the computer has to stand next to the robot.'],
        ['A newsletter tool used twice a month', 'Routine and seldom used. That is exactly what to leave to somebody else.'],
        ['A new app that may or may not catch on', 'Unknown load favours renting. You can grow quickly, or give up cheaply.']] },
      b: { q: 'A factory line must keep moving when the internet goes down. Its sales reports can wait. What fits?', o: [
        ['Run the line on site, rent the reporting', 'Yes, a hybrid. Each part goes where its needs are met.'],
        ['Move all of it to one good provider', 'However good the provider is, the line would stop whenever your connection does.'],
        ['Keep all of it on the factory floor', 'It would work, and you would be running a reporting system that a provider could run for you.']] } }
  ],
  native: [
    { idea: 'local-disk', at: 0, name: 'where data survives',
      a: { q: 'In the cloud, why treat an instance’s local disk as a cache?', o: [
        ['It goes when the instance goes', 'Yes. Failure or a simple resize can move you to other hardware, without that disk.'],
        ['It is slower than object storage', 'It is much faster. That is why it makes a good cache.'],
        ['It holds only a few kilobytes', 'It can be large. The issue is how long it lives.']] },
      b: { q: 'What does RAID inside one server not protect you from?', o: [
        ['Losing the whole server', 'Right. All its copies share one box.'],
        ['One disk failing', 'That is exactly what it is for.'],
        ['A disk that wears out with age', 'Same thing: one disk fails and the others carry on.']] } },
    { idea: 'layers', at: 1, name: 'choosing a layer',
      a: { q: 'A new product does nine tenths of what you need, and the last tenth is what your business depends on. What now?', o: [
        ['Go one layer down and build that part', 'Yes. You get more work and more freedom, and you only pay for it where you need it.'],
        ['Buy it and hope the vendor adds the rest', 'You can ask, but you cannot add it yourself, and your business would be waiting on their road map.'],
        ['Start from bare virtual machines', 'That gives up far more help than you need to. Try the next layer down first.']] },
      b: { q: 'What separates a cloud native database from one that is merely hosted?', o: [
        ['It was built on top of other cloud services', 'Right. It leans on things like object storage instead of expecting one computer with a disk.'],
        ['Somebody else runs and patches it for you', 'That is true of any managed service, including an ordinary database on somebody’s server.'],
        ['It has a query language other than SQL', 'Plenty of them speak SQL. The difference is in what lies underneath.']] } }
  ],
  shared: [
    { idea: 'split', at: 0, name: 'separating storage and compute',
      a: { q: 'Your warehouse keeps data in object storage. A big question comes in. How do you get a faster answer?', o: [
        ['Borrow more machines for a minute', 'Yes. The files stay put, and extra workers come and go.'],
        ['Copy all the data onto new disks first', 'Avoiding that is the point of the split. Workers read the shared files.'],
        ['Run the query inside the object store', 'Plain object storage only keeps files. The thinking happens elsewhere.']] },
      b: { q: 'What is the price of keeping storage and compute on different machines?', o: [
        ['Data has to cross the network', 'Yes, on every read that no cache can answer.'],
        ['You can never add storage', 'You can add either one on its own. That is the benefit.'],
        ['Files get lost when workers stop', 'The files do not live on the workers, so nothing is lost.']] } },
    { idea: 'tenants', at: 1, name: 'sharing hardware',
      a: { q: 'What does multitenancy mean?', o: [
        ['Several customers share machines', 'Yes. Better use of hardware, as long as they are kept apart.'],
        ['Each customer gets a machine', 'That is the arrangement multitenancy replaces.'],
        ['One customer uses several clouds', 'That is multi-cloud, a different word for a different headache.']] },
      b: { q: 'Your queries slow down whenever some other customer has a sale. What has failed?', o: [
        ['Isolation between tenants', 'Yes. Sharing only works if one tenant cannot eat another’s share.'],
        ['Your own capacity plan', 'Your load did not change. The provider let a neighbour take your share.'],
        ['The object store’s durability', 'No data was lost. This is about speed being shared unfairly.']] } }
  ],
  ops: [
    { idea: 'still-yours', at: 0, name: 'what operations stays yours',
      a: { q: 'You moved everything to managed services. What is still your job?', o: [
        ['Finding why checkout got slow', 'Yes. Only you can see how your services work together.'],
        ['Replacing a failed disk', 'That one is gone for good.'],
        ['Patching the storage servers', 'The provider does it. Your own libraries still need patching, though.']] },
      b: { q: 'Your provider patches the database servers. Who patches the library your app imports?', o: [
        ['Your own team', 'Yes. The provider’s care stops at the edge of its service.'],
        ['The provider as well', 'Its duty ends where your code begins.'],
        ['Whoever wrote the library', 'They publish the fix. Installing it is up to you.']] } },
    { idea: 'money', at: 0, name: 'planning when everything is metered',
      a: { q: 'On metered storage, what does capacity planning turn into?', o: [
        ['Planning a budget', 'Right. Space no longer runs out, but money does.'],
        ['Nothing at all', 'The meter still runs, and quotas still exist.'],
        ['Buying disks in advance', 'That was the old way. Now you pay as the data grows.']] },
      b: { q: 'A clumsy query reads ten times more than it needs, on a service that bills by data read. Where do you notice?', o: [
        ['On the invoice', 'Yes. What used to be a slow server is now an expensive month.'],
        ['On a full disk', 'Reading does not fill a disk, and the disk is not yours any more.'],
        ['Nowhere at all', 'You can notice, if you watch the bill as closely as you once watched the server.']] } }
  ],
  super: [
    { idea: 'checkpoint', at: 0, name: 'how supercomputers handle failure',
      a: { q: 'Why can a climate model simply stop when a node fails?', o: [
        ['Nobody is waiting for a reply', 'Yes. It resumes from its last checkpoint. A checkout page cannot do that.'],
        ['Supercomputer nodes never fail', 'With thousands of nodes something fails often, and that is why checkpoints exist.'],
        ['It keeps a second copy running', 'That is more like an online service. The usual approach is to save and restart.']] },
      b: { q: 'A simulation needs 300 hours, and something breaks about once a day. What lets it finish at all?', o: [
        ['Saving its state now and then', 'Yes. A crash then costs a few hours, not the whole run.'],
        ['Starting again after each crash', 'With a failure a day, 300 hours in one go would practically never happen.'],
        ['A second copy to answer users', 'There are no users to answer. That is how an online service copes.']] } },
    { idea: 'strangers', at: 0, name: 'trusted and untrusted neighbours',
      a: { q: 'Why do clouds need stronger isolation than most supercomputers?', o: [
        ['Strangers share the hardware', 'Yes. Organisations that do not trust each other run side by side.'],
        ['Cloud machines are faster', 'Speed is not the issue. Think about who the neighbours are.'],
        ['Cloud jobs are longer', 'Supercomputer jobs often run for days. It is a matter of trust.']] },
      b: { q: 'Supercomputer nodes may read each other’s memory directly. Why would a public cloud not allow that between customers?', o: [
        ['Your neighbour may be a stranger', 'Yes. It is fast because it trusts, and strangers need walls between them first.'],
        ['Cloud networks are not able to do it', 'Some are, and providers use it behind their own walls. The question is who may look at whose memory.'],
        ['It would be slower than plain HTTP', 'It is far quicker. That is why supercomputers use it among colleagues.']] } },
    { idea: 'wiring', at: 1, name: 'how the machines are wired',
      a: { q: 'Every machine in one half of a hall sends data to the other half at once. What decides how long that takes?', o: [
        ['How many cables cross the middle', 'Yes. That is bisection bandwidth, and layers of switches exist to supply plenty of it.'],
        ['How fast each processor can work', 'The processors have finished and are waiting. The data is stuck in the cables.'],
        ['How many machines there are overall', 'More machines bring more data along with more cables. What counts is how many of those cables reach the other half.']] },
      b: { q: 'Why does a cloud provider pay for layers of switches when a plain grid needs none?', o: [
        ['Any machine may need any other', 'Right. A grid is quick between neighbours and jams when distant machines talk. A provider cannot know which it will get.'],
        ['A grid cannot join many machines', 'It can. Some of the largest supercomputers have been wired as a grid with joined edges.'],
        ['Switches are free once installed', 'They cost money to buy, power and mend. The provider pays because the traffic cannot be predicted.']] } }
  ],
  people: [
    { idea: 'erasure', at: 0, name: 'deleting a person',
      a: { q: 'You deleted Mara from the main table. This morning she is back in the search index. Why?', o: [
        ['A nightly job rebuilt the index', 'Yes, from a source that still had her. Clear the sources first, then rebuild what hangs from them.'],
        ['Search indexes are unable to delete', 'They can. The rebuild just added her again.'],
        ['She must have signed up again', 'Possible, but check your nightly jobs first.']] },
      b: { q: 'Why is an append-only log awkward for the right to erasure?', o: [
        ['It is meant never to be changed', 'Yes. Cutting out one person breaks the promise the design relies on.'],
        ['Logs are too large to read', 'You can read them. Rewriting is the trouble.'],
        ['GDPR bans the keeping of logs', 'It does not name technologies at all. You have to find a way to honour the request.']] } },
    { idea: 'minimise', at: 1, name: 'collecting less',
      a: { q: 'Someone suggests storing every paddler’s GPS trace “in case it is useful one day”. Best reply?', o: [
        ['What is it for, and until when?', 'Yes. No clear purpose, no collection. If there is one, set an end date.'],
        ['Sure, storage is cheap', 'The disk is cheap. A leaked record of where people go is not.'],
        ['Fine, as long as it is encrypted', 'Encryption helps against thieves. It does not give you a reason to have the data.']] },
      b: { q: 'Renters must be over 16. What should the sign-up form ask for?', o: [
        ['A tick for “over 16”', 'Yes. It answers your question and stores nothing else.'],
        ['The full date of birth', 'That tells you more than you asked, and you would have to guard it for years.'],
        ['A photo of a passport', 'Now you hold a document thieves want, just to learn a yes or a no.']] } },
    { idea: 'principles', at: 0, name: 'what the law asks of a design',
      a: { q: 'Is there a list of GDPR-approved databases?', o: [
        ['No, the law only sets principles', 'Right. You have to show how your design honours them.'],
        ['Yes, the EU publishes one', 'It does not. The law avoids naming technology on purpose.'],
        ['Any database hosted in Europe counts', 'Location can matter, but purpose, time limits and erasure still have to be handled.']] },
      b: { q: 'A vendor offers you “a GDPR-compliant database”. What should you still ask yourself?', o: [
        ['How will we use and delete the data?', 'Yes. The law judges what you collect, why, and for how long. A product can only help with that.'],
        ['Nothing, the label settles the matter', 'No product can settle it, because the duty is about what you do with the data.'],
        ['Is its data centre inside the EU?', 'Worth asking, but location is one part of it. Why you collect and when you delete are the larger part.']] } }
  ],
  commission: []
};
