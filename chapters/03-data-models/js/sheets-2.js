/* Sheets 7 to 10: links, schemas, documents against tables, and the shape of a data warehouse. */
(function () {
  'use strict';
  var S = window.CR.sheets, c = window.CR.copy;

  S.push({
    key: 'ends', title: 'Both ends of the rope', q: 'How do you store a link you need to follow from either side?', quick: true, view: [150, 60, 380, 250],
    html:
      c.leg('', `
Relationships come in a few shapes, and the shape decides how you should store them more than anything else does. Sort these four before you read the names for them.

If you get one wrong, the reply tells you what that answer would have cost.`, 'shapes') +
      c.run('Four shapes cover almost everything', `
> Ask how many there are on each side, and whether anything will stop the number growing.

- **One-to-few.** A ferry and this month's safety drills. Nest them.
- **One-to-many without limit.** A lighthouse and its readings. Give them their own records, each pointing back.
- **Many-to-one.** Many crew live at one harbour, and each lives at only one. Store the harbour's ID on the person.
- **Many-to-many.** A person works on several ferries, and a ferry has several crew.`, 'shapes') +
      c.run('Many-to-many has no natural home in a tree', `
> A document has one root, and a many-to-many link belongs equally to two things.

Does the fact "Wen works on Fulmar" belong inside Wen's document or inside Fulmar's? You will be asked about it from both sides. Nest whole ferries inside people and each ferry gets copied once per crew member.

In tables the usual answer is a **join table**, also called an associative table: one row for each link, holding both IDs. The posting of Wen to Fulmar is a row with a crew ID and a ferry ID, and it can carry facts of its own, such as her role aboard. In documents the usual answer is a list of IDs that refer to other documents, with only the truly private parts nested.

The remaining question is which side keeps the list.`) +
      c.rig('ends') +
      c.run('Store each link once and index it from both ends', `
> A **secondary index** is an extra lookup that the database maintains for you, on something other than the main ID.

Keeping a list on both sides makes both questions quick, and stores every link twice. That is denormalised data, with the usual danger: the two lists can come to disagree, and nothing in the data says which of them is right.

Store the link once, and let an index provide the other direction. In a join table that means one index on the crew ID and another on the ferry ID. In documents it means indexing the values *inside* the nested list. Many document databases can do that, and so can several relational databases that hold JSON.`) +
      c.run('Nested things have no address', `
> Outsiders cannot point directly at something nested in a document.

They have to say "the third cargo line of voyage 101", and that stops being true as soon as the list changes. A row in a table has an ID of its own, so anything can refer to it. If other records will need to point at a part, for instance an insurance claim about one cargo line, that is a good reason to give the part a record of its own.`, '', 'full'),
    take: 'Nest one-to-few. Use an ID for many-to-one. For many-to-many, store each link once with an index in both directions, because storing it on both sides invites disagreement.'
  });

  S.push({
    key: 'schema', title: 'Who checks the shape?', q: 'If a database has no schema, where did the schema go?', quick: true, view: [690, 130, 300, 200],
    html:
      c.run('"Schemaless" is the wrong word', `
> There is always a schema. The only question is who enforces it, and when.

Document databases are often called **schemaless**, because you can save any fields you like. But the code that reads a harbour still expects it to have a name and a depth. The rules exist. They live in your programs, and the database neither knows them nor checks them.

There are better names for the two arrangements. With **schema-on-write**, the database holds an explicit schema and checks every record as it goes in. That is how relational tables have always worked. With **schema-on-read**, the structure is assumed by whoever reads the data, and nobody finds out it is wrong until then. Some tools let you pick. XML, for instance, can be checked against a schema if you ask for it, while JSON is usually stored without one, even inside a relational database.

It is much like static and dynamic typing in programming languages, and it starts the same arguments, with no overall winner. You feel the difference most on the day you have to change something.`) +
      c.rig('draught') +
      c.run('Somebody always deals with the old shape', `
> On read, every program copes with old records forever. On write, you pay for one migration.

With documents you simply start saving the new shape. The old records stay as they were, perhaps for years, so every program that reads them needs a branch for each shape that has ever existed. The change is quick to start and slow to finish.

With tables you run a **migration**. Ask one thing about any migration: does it touch the rows? An empty new column does not. The database writes down that it exists, and even a table of a hundred million rows is done in a moment. Working out a value for every old row does touch them all, and so, as a rule, does changing a column's type. Those are the ones that can keep a busy table waiting for hours.`) +
      c.run('Changing a big live table without stopping the app', `
> You can borrow the document trick: add the column empty, and fill it in as rows are read.

There are also tools that do the rewrite in the background while the app keeps running. For MySQL the well-known ones are pt-online-schema-change and gh-ost. For PostgreSQL there are pg-osc and pgroll. They remove most of the downtime. On a very large database the operation still needs planning and somebody watching it.`, '', 'full') +
      c.run('Which side suits your data?', `
> Check on read when the records really do differ. Check on write when they ought to look alike.

**Schema-on-read** suits a collection that holds many kinds of thing, where a table for each kind would be impractical. It also suits data whose shape belongs to someone else, such as messages from an outside system that may change without asking you. A strict schema would get in the way there.

**Schema-on-write** suits everything that is meant to have one shape. The schema is then a piece of documentation that cannot go out of date, and it catches mistakes in front of the person making them.`) +
      c.notice(`Two things that go beyond the chapter. MongoDB can enforce rules on a collection with ~$jsonSchema~ validators, so choosing a document store does not have to mean having no checks. And in PostgreSQL 11 and later, adding a column with a constant default does not rewrite the table, but a default worked out separately for each row, such as a random UUID, still does.`, 'full'),
    take: 'There is always a schema. Either the database checks it when data is written, or every reader assumes it. Changing shape costs one migration in the first case, and a branch in every reader in the second.'
  });

  S.push({
    key: 'either', title: 'Documents or tables?', q: 'How do you query documents, and which of the two should you pick?', quick: false, view: [180, 430, 380, 250],
    html:
      c.run('Document databases do not share one language', `
> Tables have SQL. For documents, what you can ask depends on the product.

Some document stores only fetch a document by its ID. Some add secondary indexes, so that you can search by a value inside the document. Some have a full query language. The best known is MongoDB's **aggregation pipeline**, in which documents flow through a list of stages, each one filtering, unrolling, grouping or sorting what it receives.`) +
      c.rig('pipe') +
      c.run('A pipeline is a slice of SQL in JSON clothing', `
> What the two can express overlaps a great deal. The difference is mostly taste.

` + c.tbl('Pipeline stages and SQL clauses', ['Stage', 'What it does', 'In SQL'], [
        ['~$match~', 'keep some documents', '~WHERE~'],
        ['~$group~', 'collect and total', '~GROUP BY~, ~sum()~'],
        ['~$sort~, ~$limit~', 'order and cut', '~ORDER BY~, ~LIMIT~'],
        ['~$project~', 'choose the fields', 'the ~SELECT~ list'],
        ['~$lookup~', 'fetch related documents', '~LEFT JOIN~'],
        ['~$unwind~', 'one document per list item', 'a join to the child table']
      ]) + `

SQL reads like a sentence whose clauses come in a fixed order, whatever order the work is done in. A pipeline reads from top to bottom in the order the data moves, and some people find that easier to follow.`) +
      c.run('XML had its own languages, and JSON has small ones', `
> **XPath** and **XQuery** let people query XML databases, and XQuery could even join several documents.

For JSON, two small standards do the simpler job of naming a place inside a document. **JSON Pointer** writes a path to exactly one spot, such as ~/manifest/0/crates~. **JSONPath** can match many spots at once, so ~$.manifest[*].crates~ finds every crate count in the list.`, '', 'full') +
      c.run('When people choose the order, an array already has one', `
> Hand-arranged lists are easy in a document, and need a trick in a table.

Somebody sorts the songs in a playlist, or a pilot rearranges the stops on a round. In a document, the list of IDs in a JSON array *is* the order. Rows in a table have no order of their own, so you have to store one, and SQL has no standard way to do that. The common tricks each cost something different.`, '', 'full') +
      c.rig('reorder', 'full') +
      c.run('So, documents or tables?', `
> Let the shape of the relationships decide first, and the other arguments break the tie.

` + c.tbl('Documents or tables', ['Lean to documents when', 'Lean to tables when'], [
        ['the data is a tree, loaded whole', 'links run many-to-one and many-to-many'],
        ['shapes vary, or belong to someone else', 'records should all look alike'],
        ['people arrange the order by hand', 'other records must point at the parts'],
        ['the shape already matches your objects', 'you cannot predict the questions']
      ]) + `

Documents bring a flexible schema, locality, and a closer match to the objects in your program. Tables bring better support for joins and for links that run in every direction. Shredding a plain tree into tables makes for clumsy code, and so does forcing a web of links into documents.`) +
      c.run('You can have both in one database', `
> Strict columns for what you rely on, with one JSON column for the rest, is often the best design.

The two camps have been moving towards each other for years. In PostgreSQL you can index a field buried three levels down in a JSON column. In MongoDB you can join two collections and leave the plan to the database. Twenty years ago either would have meant changing product. So the useful question is no longer which camp to join. Ask it table by table: is this part a tree, or part of a web?

It is an old idea as well. In 1970, in the paper that started relational databases, Codd described rows with small tables tucked inside them, under the name *nonsimple domains*. He then showed how to flatten them out, and flat is what everybody built. JSON columns brought the tucked-in version back decades later.`) +
      c.notice(`Two things from outside the chapter. MongoDB's real pipeline has a stage called ~$graphLookup~, which follows links from document to document for any number of steps. The small engine here leaves it out. And Oracle 23ai, now sold as 26ai, offers "duality views". One set of tables can be read and written either as rows or as JSON documents, and the database keeps the two pictures in step.`, 'full'),
    take: 'Trees that are loaded whole lean towards documents. Links that run both ways, and questions you cannot predict, lean towards tables. Most relational databases now hold JSON too, so mixing them is sensible.'
  });

  S.push({
    key: 'star', title: 'The counting house', q: 'Why does a data warehouse look nothing like your app\'s database?', quick: false, view: [430, 330, 400, 260],
    html:
      c.run('Two jobs, two shapes', `
> Your app asks about one voyage. The harbour board asks about ten years of them.

"How much freight did we land, by season and by district, over the last decade?" Questions like that go to a **data warehouse**. It is a separate database, usually relational, and it is filled in bulk by jobs that copy data out of the working systems and reshape it for analysts. You will hear those jobs called **ETL**: extract, transform, load.

At the centre of the warehouse stands a **fact table**. Each row is one event, and here an event is one line of cargo landed at a harbour. Around it stand **dimension tables** that describe the event: which harbour, which goods, which day, which ferry. If you can put “by” in front of a word in the question, as in “tonnes by harbour by month”, you have probably found a dimension. Drawn on paper with the fact table in the middle, it looks like a **star**, and laying data out this way is known as **dimensional modelling**.`) +
      c.rig('star') +
      c.run('Star, snowflake, one big table', `
> They differ in one thing only: how much descriptive text gets repeated.

- **Star schema.** Dimensions stay flat. The harbour table repeats the island and district names on every row. That is a little untidy, and analysts like it, because there are few tables to understand.
- **Snowflake schema.** Dimensions are split further, so harbour points to island and goods point to category. It is more normalised, and it needs more joins.
- **One big table** (OBT). There are no dimension tables at all. Every name is copied into the fact rows, as if all the joins had been done in advance. It takes more storage and can be quicker to query.`) +
      c.run('What is inside a fact table', `
> Keep single events rather than totals, because a total can never answer a question it was not built for.

- **Size.** One row per event adds up. Large companies hold petabytes of history, most of it in fact tables.
- **Columns.** Some are plain measurements you can add up, such as crates and freight charged. The others are foreign keys to the dimensions.
- **Width.** Warehouse tables are wide. A fact table with over a hundred columns is common, and dimensions carry every detail an analyst might want, down to whether a quay has its own crane.
- **Dates** get a dimension table of their own, so that fair days and public holidays can be marked once and compared with ordinary days.
- **Links** are nearly all many-to-one. A shipment of three kinds of goods is not stored as a thing of its own. It becomes three fact rows that share a date, a harbour and a shipper.`, '', '') +
      c.run('Why all that copying is safe here', `
> History does not change, so the copies have nothing to disagree about.

In your app this much repetition would be reckless, because every update would have to reach every copy. A warehouse is loaded in bulk and then read. Apart from the odd correction, nobody edits last year's landings. Without updates, most of the trouble with denormalised data goes away and the faster reads remain.`),
    take: 'A warehouse puts a huge table of single events in the middle and descriptive tables around it. Copying names into it is safe there, because history rarely changes.'
  });
})();
