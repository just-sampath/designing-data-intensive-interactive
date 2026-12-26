/* Sheets 1 to 6: what a data model is, tables, documents, and one copy or many. */
(function () {
  'use strict';
  var S = window.CR.sheets = window.CR.sheets || [], c = window.CR.copy;

  S.push({
    key: 'layers', group: 'Tables and documents', title: 'One fact, many charts', q: 'What is a data model, and why does choosing one matter so much?', quick: true, view: [120, 90, 400, 260],
    html:
      c.leg('', `
You already use several data models every day. Your code has objects, your API sends JSON, and your database holds tables. A **data model** is a decision about what things exist, what they are called, and how they connect to each other.

These models are stacked. Each layer is written in terms of the layer beneath it, and hides that layer's mess from everybody above. Step down through a single ferry arrival and see how little the layers have in common.`, 'layers') +
      c.run('Each layer lets the people above it stop worrying', `
> A clean layer is a promise: use me, and you need not know what I am made of.

In the inset, your app said ~fulmar.arrive()~. A general-purpose data model turned that into a row or a document. The authors of the database decided how a row becomes bytes, and the makers of the disk decided how bytes become magnetism or trapped charge. Nobody had to understand the level two floors down.

This is what makes large systems possible to build. You can ship a feature without knowing how your disk works, and a database team can replace its whole storage format without asking you to change a line. Real applications often add more floors, because an internal API built on top of another API is a data model as well.

This chapter lives on the second floor, with rows, documents, graphs and their relatives. The floor below, where a database lays those out as bytes, belongs to chapter 4.`) +
      c.run('The model decides which questions are easy', `
> Every data model makes some questions simple to ask and others painful.

Think of flat maps of a round world. Each projection keeps something true and bends the rest, so you pick one to suit the voyage. Data models behave the same way. One of them answers "show me this voyage and everything on it" in a single step, and struggles with "which people could this crate have reached?" Another is good at the second and clumsy at the first.

The choice also gets into your head. If your tools show you tables, you tend to see the world as lists. If they show you connections, you start asking about paths. So a data model shapes how you think about the problem as well as how your software is written, and it is one of the most expensive things to change later.

This site keeps one small set of facts about ferries, crew and cargo, and redraws it as tables, documents, graphs, triples, events and grids of numbers. Watch what gets easy each time, and what gets hard.`, `
## Where the comparison stops

Six maps of one sea sounds as if every drawing holds the same information. They do not quite. A log of events remembers history that a table has forgotten, and a grid of numbers drops the names.`) +
      c.run('Say what you want, and let the database work out how', `
> Most query languages on this site are **declarative**: you describe the result and leave the steps to the database.

In SQL you say which rows you want, how to group them and how to sort them. You do not say how to match up two tables, what to do first, or which **index** to use. (An index is an extra, sorted copy of a column that lets the database jump straight to the right rows, like the index of a book.) A part of the database called the **query optimiser** makes those choices each time a query arrives.

Your everyday code is **imperative**. It is a list of steps in an order that you fixed on the day you wrote it. Here are both, doing the same job.`) +
      c.rig('race') +
      c.run('What you leave out is what can be improved', `
> A declarative query can get faster without anybody editing it.

Declarative queries are usually shorter, which is pleasant. The larger benefit is in what they leave unsaid. You never promised a particular order of steps, so the database is free to change them. It can use the index you added this morning, or a cleverer way of joining that arrives with next year's release.

It can also spread the work over several processor cores or several machines. Doing that by hand in a loop is serious engineering: you have to split the data, run the parts, combine the answers, and cope when one part fails. Whoever wrote the ~SELECT~ gets all of it for nothing.`, `
## Which are which

SQL, Cypher, SPARQL and Datalog are all declarative, and you will run each of them here. DataFrames, in [[numbers]], are the main exception. You steer those one command at a time.`),
    take: 'A data model decides which questions are easy. A declarative query says what you want and leaves the database free to find a better way of getting it.'
  });

  S.push({
    key: 'tables', title: 'Tables, and their rivals', q: 'Why did tables win, and what happened to everything that tried to replace them?', quick: false, view: [560, 60, 420, 270],
    html:
      c.run('Everything is a table, and links are matching values', `
> In the **relational model** all data lives in **relations**, which SQL calls tables.

A relation is an unordered set of **tuples**, which SQL calls rows. That is nearly the whole idea. Nothing is nested inside anything else, there are no pointers to follow, and no row comes first unless you ask for an order.

Links are made by matching values. A ferry's row holds the ID of its home harbour, and that harbour's row holds the same ID. A column that holds another table's ID is called a **foreign key**, and matching the two sides up is a **join**. You have probably written plenty of them. Write a few more against the Tarrow Isles, and keep an eye on what you never have to say.`) +
      c.rig('sql') +
      c.run('Any row can meet any other', `
> You can join tables in ways their designer never imagined, and that is a large part of why this model lasted.

In the query you just ran, nobody had prepared a path from ferries to harbours. The two columns held matching values, and that was enough. Next week someone will want crates by district, or masters who live far from their ferry, and the same tables will answer without being rearranged.

Compare a store in which the links are built in. There the designer decides in advance which way the data can be walked, and every question that goes another way is a fight.`) +
      c.leg('Theory in 1970, the default by the mid-1980s', `
Edgar Codd proposed the relational model in 1970. For years plenty of people doubted that any computer could run it at a sensible speed. By the middle of the 1980s the doubt had gone, and a relational database with SQL on top was what most people reached for whenever their data had a regular structure.

Challengers have turned up about once a decade ever since. Pick one and see what it promised.`, 'tides') +
      c.run('SQL outlasted its rivals by absorbing them', `
> Each challenger brought a good idea, and SQL usually ended up with it.

XML databases came and went, and SQL gained support for XML. Document databases caught on, and relational databases gained JSON columns, with operators and indexes to go with them. Graph queries are now finding their way in too, slowly.

The word **NoSQL** needs care, because it still turns up in job adverts. It never named one technology. It was a label for several wishes that arrived together: other data models, looser schemas (a schema is the declared list of fields and their types), easier scaling over many machines, and open source licences. **NewSQL** was the answer to it, a group of databases that wanted the same scale while keeping tables and proper transactions. Both words have faded, because the ideas behind them became ordinary.

What stayed behind is the **document model**, with data kept as JSON. It gets [[page]] to itself.`, `
## Easy to confuse

An **object database** stored a program's objects directly, and faded in the 1990s. **Object storage**, such as Amazon S3, keeps files in the cloud and is everywhere today.`),
    take: 'Tables won because any row can be joined to any other by matching values, so they can answer questions nobody planned for. SQL then survived by taking in the best ideas of its rivals.'
  });

  S.push({
    key: 'objects', title: 'Objects here, rows there', q: 'Why do your objects never quite fit your tables, and what does an ORM really do about it?', quick: true, view: [230, 380, 380, 250],
    html:
      c.run('Your code and your database disagree about shape', `
> The awkward translation between objects in memory and rows in tables is called the **impedance mismatch**.

To your code, a voyage is one thing that you can hold: it has a crew and it has cargo. To the database it is six rows in three tables. Neither view is wrong, but every load and every save has to cross from one to the other, and somebody has to write that crossing.

The odd name comes from radio and audio work, where two pieces of equipment that do not suit each other lose signal at the plug. Here what gets lost is mostly your afternoon.

An **ORM** (object-relational mapper, such as Hibernate for Java or ActiveRecord for Ruby) does much of the translating for you. It also hides what it is doing, and that hiding is behind one of the most common performance bugs on the web. Cause it yourself first.`) +
      c.rig('nplus') +
      c.run('N+1: one query for the list, then one more for every item', `
> None of the queries is slow. There are just far too many trips.

This is how people walk into it. You load forty voyages, loop over them, and print the name of each master. The line that reads ~v.master~ looks like a field, but it sends a query. One query for the list plus one for each of N items gives the **N+1 query problem** its name.

On your laptop the database is a fraction of a millisecond away, so nobody notices. In production each round trip may cost several milliseconds, and the page has quietly become a second slower. That is why N+1 so often gets past testing.

The cure is to say up front which related data you will need, so that the ORM fetches it with a join, or with one extra query for the whole batch. Most ORMs call this *eager loading*. If you had been writing SQL by hand you would probably have written the join without thinking about it.`) +
      c.run('What an ORM is worth', `
> If your data suits tables, somebody has to write the translation. An ORM writes the dull part of it.

Loading a row into an object and saving it back is the same few lines for every table, and nobody enjoys writing them. With an ORM you do not. Keep plain SQL for the complicated queries, which most ORMs let you mix in.

Many come with useful extras too. A tool for **migrations** (scripted, repeatable changes to your tables) is common, and some keep recent results in memory so that the database is asked less often.`, '', 'full') +
      c.run('Where an ORM lets you down', `
> It narrows the gap between the two worlds without ever closing it.

- **Slow code looks innocent.** You have just seen the most famous example.
- **Other people read your tables.** The ORM serves the app. Analysts and data engineers go straight to the tables, so their design still matters. If the ORM generated them, they may be awkward to query, or slow, and tuning them can cost more effort than the ORM saved.
- **It knows one kind of database.** Most ORMs are written for the relational database behind an app. A search engine, a graph database or another NoSQL store gets thin support or none.
- **The tables show through anyway.** Sooner or later you have to understand the rows as well as the objects.`) +
      c.notice(`Two habits from practice, beyond the chapter. Print the number of queries per request in your development log, and be suspicious of any number that grows with the length of a list. And when an ORM query gets strange, read the SQL it produced before you read the ORM's manual.`, 'full'),
    take: 'Objects nest and rows do not, so somebody has to translate. An ORM saves you the typing, but you still need to know your tables, and you need to tell it early which related data to load.'
  });

  S.push({
    key: 'page', title: 'One voyage, one page', q: 'When should a thing and all its parts be stored as one record?', quick: true, view: [90, 380, 380, 250],
    html:
      c.run('Some things are naturally one page', `
> A **document database** stores a whole thing, parts included, as a single record.

When a ferry finishes a crossing, the mate fills in a voyage sheet: the date, the route, who was aboard, what was in the hold. It is one sheet of paper. When the office wants to see that voyage, somebody pulls out one sheet.

MongoDB and Couchbase are the best-known databases that work like this. Each record is a self-contained document, usually JSON, with lists and objects nested inside it. Most relational databases can now store JSON as well, so this is a choice about shape more than a choice of product.`) +
      c.rig('shred') +
      c.run('One-to-many makes a tree, and a document is that tree written down', `
> If your data is a tree and you nearly always load the whole tree, a document spares you the cutting up and the gluing.

One voyage has several cargo lines, and each line belongs to exactly one voyage. That is a **one-to-many** relationship. Put a few of them together and the data branches like a tree, with the voyage at the root.

Splitting the tree over several tables is called **shredding**. It can be the right thing to do, but it has a price. To show one page, you either send one query per table, or write a join across all of them and untangle the repeated rows in your code.

A document also resembles the object in your program, so it narrows the mismatch from [[objects]]. Some people like the freedom from a fixed schema too. That turns out to be a longer story, told in [[schema]], and JSON has some faults of its own as a way of writing data down, which chapter 5 gets to.`) +
      c.run('Nest a handful, never a crowd', `
> Before you nest a list, ask what will ever stop it growing.

A voyage has perhaps five cargo lines. Some people call that **one-to-few**, and nesting suits it well. The tide gauge at a harbour sends a reading every minute, for years, and nothing will ever stop it. Nest those and the harbour's document grows without end, so give each reading a record of its own that points back at the harbour.

Size matters because of where a document lives on disk. Stretch one and see.`) +
      c.rig('locality') +
      c.run('Stored together helps only if you read it together', `
> Keeping things side by side on disk because they are used together is called **locality**.

A document is normally stored as one unbroken run of bytes, either JSON text or a binary form of it such as MongoDB's BSON. Fetch it and everything arrives at once. The same voyage spread over three tables needs several index lookups, which can mean several separate trips to the disk.

The advantage has two limits. The database generally loads the whole document even when you asked for one field, so a big document is a heavy way to look up a small fact. And changing one number generally means writing the entire document out again.

Hence the usual advice: keep documents fairly small, and avoid designs that make many tiny changes to a large one.`, 'disk') +
      c.run('Tables can keep things together too', `
> Locality is a storage trick, and documents do not own it.

Think of the ferry office filing cabinet. You could keep one drawer of voyages and one of cargo slips, or clip each voyage's slips behind its own card. The paperwork is identical. Only the walking changes.

A relational database can clip things together as well. In **Spanner** you say that cargo is *interleaved* in voyages, and in **Oracle** you put both tables in one *cluster*. Your SQL stays as it was. Wide-column stores such as **Bigtable** and HBase do the clipping by column: you sort columns into **column families** by which ones you tend to read at the same time.`, '', 'full'),
    take: 'If your data is a tree and you load the whole tree at once, a document keeps it in one place. The benefit fades when documents grow large, or when you only need a corner of one.'
  });

  S.push({
    key: 'names', group: 'Copies, links and shapes', title: 'The harbour that changed its name', q: 'Should you store the name, or an ID that points to the name?', quick: true, view: [380, 300, 380, 250],
    html:
      c.rig('rename') +
      c.run('Normalised means each fact is written down once', `
> Keep the name in one place and refer to it by ID, and your data is **normalised**. Copy the name into every record that uses it, and it is **denormalised**.

An ID never has to change, precisely because it means nothing to people. The harbour can be renamed, translated or respelled, and it is still harbour 3. Anything that does mean something to people is likely to change one day, and if you have copied it, every copy has to be found and rewritten.

That costs you extra code, extra writes and extra disk space. Worst of all, as you saw when the program crashed, it can leave some copies saying one thing and some another.

The switch marked **transaction** prevents that last problem. A transaction groups several writes so that either all of them happen or none do. Not every database offers one across many records.`) +
      c.run('What an ID buys you besides easy renaming', `
> If people pick a harbour from a list, store the harbour's ID and keep the text in the list.

- **The list can know more than the name.** It can record that Dunnage is in the Sudder district, so a search for Sudder finds voyages to Dunnage. The bare word "Dunnage" carries no such hint.
- **The list can speak several languages.** The ID stays put, and each reader sees the name in their own.
- **Nobody types it.** So you never collect "Pell Haven", "Pellhaven" and "P. Haven", and two harbours that share a name cannot be mistaken for each other.`) +
      c.run('Turning an ID back into a name is a join', `
> The price of an ID is one more lookup every time a person has to read it.

A relational database does that lookup inside the query. Document databases vary. MongoDB can join with a ~$lookup~ stage, but some have no join at all, and then the work moves into your code: fetch one document, read the ID out of it, and fetch the next.

That weak support for joins is one reason document databases are associated with denormalised data. The other is that JSON makes it very easy to drop in one more field. Neither is a rule. A document can hold IDs, and a table can hold copies.`, `
## The same lookup, twice

---
SELECT v.*, p.name
FROM voyages v
JOIN ports p
  ON p.id = v.port_id
WHERE v.id = 101;
---

---
db.voyages.aggregate([
  { $match: { _id: 101 } },
  { $lookup: {
      from: "ports",
      localField: "port_id",
      foreignField: "_id",
      as: "port"
  } }
])
---
`) +
      c.run('When plain text deserves a record of its own', `
> The day you want to say something *about* a piece of text, it has become a thing.

The shipper on a cargo line can start life as text, and for a while that is fine. Then a crate arrives broken and somebody has to ring the shipper. Where does the phone number go? With plain text it would have to be written on every cargo line, and hunted down on all of them when the shipper moves office.

That is the moment to give shippers records of their own, with a name, a phone number and whatever turns up next, and to store the shipper's ID on the cargo line.`, '', 'full'),
    take: 'Store an ID and each fact stays in one place, so it is cheap to change and costs a lookup to read. Store copies and reading is easy, but a change must reach every copy, and a crash halfway leaves them disagreeing.'
  });

  S.push({
    key: 'copies', title: 'What to copy, what to look up', q: 'How do you decide, field by field, whether a copy is worth keeping?', quick: false, view: [560, 330, 380, 250],
    html:
      c.run('Copying is a trade between reading and writing', `
> Neither "normalised" nor "denormalised" is praise. They put the work in different places.

` + c.tbl('Normalised and denormalised data compared', ['', 'Normalised (IDs)', 'Denormalised (copies)'], [
        ['Writing', 'Usually quicker: one copy to change', 'Slower: every copy has to change'],
        ['Reading', 'Usually slower: IDs need joins', 'Usually quicker: it is all there'],
        ['Space', 'Less', 'More'],
        ['Main risk', 'Joins that get too heavy at very large scale', 'Copies that disagree']
      ]) + `

You do not have to choose once for the whole system, or even once for a whole record. Try it on a list that many people open, holding things that change at very different speeds.`) +
      c.rig('board') +
      c.run('Save the IDs, fetch the details', `
> The best answer is usually a mixture: prepare the expensive part in advance, and look up the part that keeps changing.

Working out *which* voyages belong in a passenger's list is expensive, so do that once and save the result as a list of IDs. When the passenger opens the list, fetch the current details for each ID. That last step is called **hydrating** the IDs. It is a join, carried out by your own code.

This is how X (formerly Twitter) builds home timelines. Finding the posts of everyone you follow is too slow to do at every visit, so each user has a saved timeline. It holds post IDs and author IDs, plus a note of which entries are reposts or replies. The text, the like counts and the profile pictures are looked up when you open it. They change far too often to be copied into millions of timelines, and the copies would take up a great deal of space.`, 'hydrate') +
      c.run('Joins on read are not the enemy of scale', `
> Looking things up by ID is one of the easier jobs to scale.

The lookups are independent of each other, so they can all run side by side. And filling in fifty entries costs the same whether you follow ten people or ten thousand, and however many follow you. So when somebody says "joins do not scale", ask which join. In the timeline, the one that finds the posts was too expensive, and the one that fills in the details is fine.

Look hardest at the extremes. An account with a hundred million followers can cost more than all your ordinary users together, and it may need its own treatment.`, '', 'full') +
      c.run('A copy is derived data, so give it an owner', `
> Call one version the truth, and treat every other version as something you know how to rebuild.

Data that can be recalculated from other data is called **derived**. Seeing copies this way leads to the right two questions. Which program updates them when the original changes? And what happens if that program dies halfway?

One answer to the second is an **atomic transaction**, in which all the writes happen or none do. Not every database can do that across several documents, so check yours. Another answer is to keep the copies up to date from a stream of changes that can be read again after a crash, which is a subject for chapter 12.`) +
      c.run('Rules of thumb', `
- **Everyday app databases** (**OLTP**, online transaction processing: many small reads and writes) lean towards normalised, because reading and writing both need to be quick.
- **Analytics** leans towards denormalised, because data arrives in bulk and is then mostly read. [[star]] shows how far that goes.
- **A small or medium system** should normalise. Joins are cheap enough, and keeping copies in step is a chore.
- **A very large system** may find some joins too expensive. Copy selectively, by how often each thing changes and how often it is read.`, '', 'full'),
    take: 'Copy what rarely changes and is read constantly. Look up what changes often. Whatever you copy is derived data, so decide who keeps it up to date and how to rebuild it.'
  });
})();
