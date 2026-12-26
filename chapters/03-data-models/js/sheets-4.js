/* Sheets 18 to 22: events, numbers, and the final choice. */
(function () {
  'use strict';
  var CR = window.CR, S = CR.sheets, c = CR.copy;

  S.push({
    key: 'log', group: 'Events, numbers, and the choice', title: 'The log that never lies', q: 'What if you stored what happened, instead of how things stand?', quick: true, view: [400, 300, 330, 220],
    html:
      c.run('One shape cannot serve everybody', `
> Until now you have read data in the same form you wrote it. You do not have to.

At the Dunnage warehouse the storeman wants stock levels, the insurer wants losses, and the customs office wants a bill. Any single table that suits one of them is awkward for the others. When that happens, write the data in the form that is best for writing, and work out separate forms for reading.

The simplest thing to write is a **log of events**. Each event is a small self-contained record, with a time and whatever details belong to it, and it goes on the end. Nobody edits an event and nobody deletes one. If something changes, that is another event.`) +
      c.rig('ledger') +
      c.run('The words for what you just did', `
> **Event sourcing** means that the log of events is the truth, and every change is recorded as an event.

- A **materialised view**, also called a projection or a read model, is a result worked out from the log and kept ready for reading. The stock list was one.
- **CQRS**, command query responsibility segregation, is the general principle: one form for writing, and other forms, derived from it, for reading.
- A **command** is a request, and it can still be refused. The warehouse checks it first: are there really forty crates to ship?
- Once accepted, it becomes an **event**, and an event is a fact. Views have no right to reject it, so only valid events may go into the log.

Name events in the past tense. ~CratesShipped~ stays true even if the crates come back tomorrow, and their return is a second event.`, 'flow') +
      c.run('What makes people choose it', `
> The log keeps the reasons and the history, and everything else can be rebuilt from it.

**The history is safe.** "Ten crates condemned for damp" tells you far more than a stock number that went down by ten. Regulated businesses have to keep such a trail anyway. It also makes mistakes easier to undo: one more event cancels the wrong one, and every view puts itself right. Undoing a committed update in an ordinary database is much harder.

**The views are disposable.** When one has a bug, fix the code, throw the view away and replay the log, as often as you like while you hunt for the cause. You can have as many views as you want, each in whatever data model and database suits its readers, with as many copies inside as makes reading quick. A small one can live in memory and be rebuilt whenever the service restarts.

**The system can keep growing.** A view nobody planned can be built from years of old events. New kinds of event, or extra details on an existing kind, leave the old ones untouched. And new behaviour can listen for events that already exist, such as a text message to the shipper when a crate is condemned.

**Writing is quick.** Adding to the end of a file is about the quickest write there is, so the log can swallow a sudden burst. The views catch up at their own pace, and until they do they are slightly out of date.`) +
      c.run('How it differs from a fact table', `
> Both hold things that happened. A log also cares what kind of thing it was, and in what order.

In the fact table from [[star]], every row has the same columns, and the rows are in no particular order. A log mixes many kinds of event, each with its own details, and the order is vital. Shipping crates before they were received makes no sense.

The vocabulary comes from a school of software design called domain-driven design. The idea of rebuilding a state by replaying an ordered log is older than that, and it returns in chapter 10 under the name state machine replication.`, '', 'full'),
    take: 'Record events in order and never change them, then derive as many read-friendly views as you like. Commands can be refused. Events are facts.'
  });

  S.push({
    key: 'rocks', title: 'Rocks below the surface', q: 'What goes wrong when you keep every event for ever?', quick: false, view: [250, 420, 380, 250],
    html:
      c.run('Replaying has to be safe', `
> An event log is only as good as your ability to replay it and get the same result.

You should be able to delete any view and rebuild it from the same events, in the same order, with the same code. Three ordinary things break that promise. Try each of them before you read about them.`) +
      c.rig('hazards') +
      c.run('Side effects', `
> Rebuilding a view must never send the emails again.

Anything that reaches the outside world, such as an email, a payment or a printed label, has to happen once, however many times the log is replayed. Keep that code separate from the code that builds views, and have it remember how far it has got.`) +
      c.run('Facts from outside', `
> If handling an event needs something that changes, store that something with the event.

An event says that 50 crates were landed, and a view shows the duty owed on them. If the view asks the customs office for today's duty per crate, rebuilding it next month gives a different bill. Handling an event has to be **deterministic**: the same input must always give the same output. So put the duty into the event itself, or look up what it was at the time written in the event, from a source that will always give the same reply.`) +
      c.run('Personal data', `
> Privacy law such as the GDPR gives people a right to have their data erased, and a log is built never to forget.

If each person has a log of their own, you can delete the whole of it. Usually one log holds events about many people, and then you have two options. Keep the personal details somewhere else, and store only a reference in the event. Or encrypt each person's details with a key of their own, and destroy the key when they ask. That is called **crypto-shredding**. The event stays, and nobody can read whose it was.

Neither is free. Once the details are gone, any view that needed them can no longer be rebuilt completely.`, 'shred') +
      c.run('What to build it on', `
> Any database can hold an event log. One rule has to hold: every view handles the events in exactly the order of the log.

Some systems are made for the job, such as EventStoreDB, Marten (which runs on PostgreSQL) and Axon Framework. A **message broker** (a system that stores messages and hands them on to other programs) can hold the log as well, and many teams have one already: Apache Kafka. Each view then gets a small program of its own that reads along and updates it. Chapter 12 is about such programs. Keeping the order the same everywhere is easy on one machine. Across several it is harder than it sounds, for reasons chapter 10 explains.`) +
      c.notice(`EventStoreDB has been called KurrentDB since version 25, released in 2025. And some advice from practice, beyond the chapter: do not event-source a whole system because one part of it needs history. Use it where the reasons matter, and keep ordinary tables elsewhere.`),
    take: 'Replaying must give the same result every time. Store outside facts inside the event, keep personal data apart or encrypted with its own key, and keep side effects out of the code that rebuilds views.'
  });

  S.push({
    key: 'numbers', title: 'Down to numbers', q: 'How does a table of cargo become something a model can learn from?', quick: false, view: [690, 420, 300, 200],
    html:
      c.run('Exploring is different from asking', `
> Data scientists rarely start with a finished question, so their tool works one small step at a time.

They load some data, look at it, trim it, look again, and change their mind. The tool for that is the **DataFrame**. Most people meet it in **pandas**, the Python library.

It holds rows and columns, and anything you can ask of a table you can ask of it. The difference is in how you steer it. SQL wants the whole question in one go. Here you type a line, look at what came back, and type the next line about that. People call this **wrangling**. It usually happens on the analyst's own copy, often on a laptop, and only the end result is shared.

That makes this sheet and the next one different from the rest. Tables, documents, graphs and events can all sit behind a running app. DataFrames and matrices belong to analysis and science, and you will rarely find one taking orders.`) +
      c.rig('wrangle') +
      c.run('The pivot is the special trick', `
> A DataFrame can turn a table into a **matrix**, a grid in which every cell is a number and the position says what it means.

Before the pivot, "Dunnage received 40 crates of seed potatoes" was a row. Afterwards it is one cell, where the Dunnage row crosses the seed potatoes column. That grid may need thousands of columns, one for each kind of goods, or product, or word, far more than a relational table is comfortable with.

Most of its cells are empty, because most harbours never receive most goods. Such a matrix is called **sparse**, and that is normal. Libraries in the NumPy family have compact ways to store one, keeping only the cells that are filled in.

Once you have a matrix you can use **linear algebra** on it, which is arithmetic on whole rows and grids of numbers at once. Much of machine learning is built from that. That last step, comparing harbours by what they trade, is how a simple recommendation system starts.`) +
      c.leg('A matrix holds only numbers', `
So what about dates and categories? Each needs a translation.

A date can be **scaled** to a number in a sensible range, so that it does not drown out the other columns. A category becomes one column per possible value, with a 1 in the column that applies and a 0 everywhere else. That is **one-hot encoding**, and it stretches without trouble to things that belong to several categories at once.`, 'encode') +
      c.run('A bridge from tables to machine learning', `
> DataFrames start in the relational world and end in the world of matrices, and you choose where to stop on the way.

That is their real place among the data models. They let you move by degrees from rows that people understand to numbers that an algorithm can use, and at each step you decide how the data is represented. The idea has also spread to clusters of machines. Spark and Flink both offer DataFrames for data that would never fit on a laptop, and chapter 11 picks that up.`, '', 'full'),
    take: 'A DataFrame starts as a table and is reshaped, one command at a time, into a matrix of numbers. Categories become one column each, dates are scaled, and blanks are normal.'
  });

  S.push({
    key: 'soundings', title: 'A sea of soundings', q: 'What do you do with data that is one enormous grid of numbers?', quick: false, view: [560, 330, 420, 320],
    html:
      c.run('Some data was never a table', `
> When every value belongs to a position in a regular grid, the position itself is the key.

A survey ship measures the depth of the water every few metres. The result is a grid with one number in each square. You could store it as rows of x, y and depth, and then spend more space on coordinates than on depths. An **array** stores only the depths, in order. To find the one at column 30, row 26, you do a little arithmetic and go straight to it.`) +
      c.rig('soundings') +
      c.run('Databases built for grids', `
> **Array databases**, such as TileDB, specialise in very large grids with any number of dimensions.

Add time and the grid of depths has three dimensions. Add temperature at several levels and it has more. Typical data includes measurements of the Earth's surface (called **raster** data when it sits on a regular grid), medical scans, and images from telescopes. The typical question is the one you just asked: cut out a box, then summarise what is in it.`) +
      c.run('Finance keeps its time series this way too', `
> Prices of thousands of assets, moment by moment, are a grid of time against asset.

DataFrames are popular there, because analysts want to slice a period, line up two series and calculate. ArcticDB, for one, grew up in a hedge fund to store very large DataFrames of that kind.`, '', 'full'),
    take: 'If the data is numbers on a regular grid, store it as an array. Position replaces the key, slices are quick, and there are databases made for it.'
  });

  S.push({
    key: 'choose', title: 'Choosing the chart', q: 'Given a real problem, which model do you reach for?', quick: true, view: [0, 0, 1000, 660],
    html:
      c.run('Three questions pick the model', `
> Look at the shape of the relationships, at what gets loaded together, and at which questions will be asked.

Six clients are waiting. None of them will tell you which data model they need, and some will use a word that points you the wrong way. Listen for those three things, choose, and then deal with the awkward question each of them asks next.`) +
      c.rig('commissions') +
      c.run('The whole chapter on one page', `
> Each model has a kind of data for which it is the obvious choice.

- **Relational tables** suit regular data with links in many directions, and questions you cannot predict. In analytics, with star schemas and SQL, they are still what nearly everybody uses.
- **Documents** suit self-contained trees that seldom refer to each other.
- **Graphs** suit the opposite case, in which anything may relate to anything and questions follow chains of unknown length.
- **Event logs** suit complicated activities whose history and reasons matter, with views derived for reading.
- **DataFrames and arrays** suit data on its way to statistics and machine learning.`, `
## What they share

The models that are not relational mostly do not enforce a schema. That makes it easier to change your mind. Your code still assumes a structure, so the schema is there, explicit on write or implicit on read.`) +
      c.run('Any model can imitate another, awkwardly', `
> You can keep a graph in tables, or tables in documents. It works, and it tends to be clumsy.

The recursive SQL in [[sqlpath]] was an example. This is why specialised databases exist, each with a language and a storage engine to suit one model. It is also why the general-purpose ones keep growing sideways: JSON columns and some graph support in relational databases, and joins in document databases.

A sensible default follows. Start with one good general-purpose database. Add a specialist when a real question hurts.`) +
      c.run('Off the edge of this chart', `
> Some data fits none of these models.

The warning sign is a question that your query language cannot phrase well. Two that come up at work:

- **"Which of these is nearly the same?"** Equality and ranges are what ordinary indexes are good at. Closeness is something else, whether you compare misspelt names, photographs or strands of DNA. **Full-text search** and vector search are the versions you are most likely to need, and chapter 4 opens them up. Genetics has databases of its own.
- **"Is anything missing?"** The ferry company takes a fare and owes the harbour a share. A **ledger** answers by never changing a balance on its own: each entry takes an amount from one account and gives it to another, so the total is always zero. Tables can do that, and a few databases, TigerBeetle for one, do nothing else. A blockchain is a ledger that strangers keep together.`, '', 'full'),
    take: 'Look at the shape of the relationships, what gets loaded together, and which questions will be asked. Those three pick the model, whatever happens to be in fashion.'
  });
})();
