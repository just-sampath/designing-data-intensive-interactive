/* Questions. Each has two forms: a, and b for when the idea comes back later. Every wrong answer has its own reply. */
(function () {
  'use strict';
  var Q = {};

  Q.layers = [
    { id: 'layers-1',
      a: { q: "You add an index and a report written in SQL gets faster. You did not touch the report. Why was that possible?",
        o: [
          ["SQL runs closer to the hardware, so an index speeds it up directly", 0, "It is not about speed of the language. SQL is turned into steps too, just not by you."],
          ["The query never said how to find the rows, so the plan could change", 1, "Right. What you leave out is what the database can improve."],
          ["Adding the index made the database rewrite the report's query text", 0, "The text is untouched. The plan behind it changed."]
        ] },
      b: { q: "A colleague replaced a SQL query with a hand-written loop over all rows \"so we control it\". What did they give up?",
        o: [
          ["Correct results, because hand-written loops miss rows", 0, "A careful loop can be correct. Something else is lost."],
          ["The database's freedom to choose a better plan", 1, "Yes. The loop fixes one plan for good."],
          ["The ability to filter and sort rows in one pass", 0, "Loops can do both. They just do it one fixed way."]
        ] } },
    { id: 'layers-2',
      a: { q: "What does each layer in a stack of data models do for the layer above?",
        o: [
          ["Keeps a second copy of its data, in case something fails", 0, "Layers are translations, not copies for safety."],
          ["Offers a simpler picture and hides the detail underneath", 1, "Yes, and that lets different teams work without knowing each other's details."],
          ["Makes it use the same data types as the layer below it", 0, "Quite the opposite: an object, a row and a string of bytes are very different shapes."]
        ] },
      b: { q: "Your team swaps the disks under the database. The app needs no change. Which idea is that?",
        o: [
          ["Each layer hides what it is built from", 1, "Yes. The app sees rows, not disks."],
          ["The query was declarative, so the plan adapted", 0, "A close cousin, but this would hold for a hand-written loop as well."],
          ["The data was denormalised, so copies could move", 0, "That is about copies of data. Sheet 5 covers it."]
        ] } }
  ];

  Q.tables = [
    { id: 'tables-1',
      a: { q: "What does \"NoSQL\" precisely refer to?",
        o: [
          ["Databases that store JSON documents in place of tables", 0, "Some do, but key-value, wide-column and graph stores carried the label too."],
          ["A loose set of ideas, never one single technology", 1, "Yes: other data models, flexible schemas, scaling out, open source. The word faded as those became ordinary."],
          ["Databases that cannot join tables or run transactions", 0, "Several of them can do both."]
        ] },
      b: { q: "A job advert asks for \"NoSQL experience\". What is the sensible reply?",
        o: [
          ["Ask which system they use, and what they use it for", 1, "Exactly. A document store and a graph store share little beyond the label."],
          ["Say you know MongoDB, since that is the same thing", 0, "It is one example, not the definition."],
          ["Say relational databases are by now mostly obsolete", 0, "They remain the default for a great deal of work, analytics above all."]
        ] } },
    { id: 'tables-2',
      a: { q: "Your tables were designed for ticket sales. Now someone asks how weather affected refunds, and there is a weather table in the same database. What makes that possible?",
        o: [
          ["The designer must have foreseen it and prepared a link", 0, "Nobody had to. A link between tables is only a pair of matching values."],
          ["Rows can be matched on any value they share, planned or not", 1, "Yes. A shared date is enough. That is what the older models with built-in links could not do."],
          ["SQL keeps a pointer from every table to every other table", 0, "It stores no pointers at all. The match is worked out when you ask."]
        ] },
      b: { q: "An analyst wants to compare two tables that no foreign key connects. Both have a postcode column. What does the relational model say?",
        o: [
          ["They cannot be joined until a foreign key is declared", 0, "A foreign key guards a link against breaking. Joining does not need one."],
          ["They can be joined on postcode, as matching values are enough", 1, "Yes. Nobody had to plan it."],
          ["One of the tables has to be nested inside the other first", 0, "Nesting belongs to documents. Tables stay flat."]
        ] } },
    { id: 'tables-3',
      a: { q: "You run SELECT name FROM ferries twice, with no ORDER BY, and get the rows in a different order. What went wrong?",
        o: [
          ["Nothing: no order was asked for, so none is promised", 1, "Yes. If you care about order, ask for it."],
          ["An index is damaged, and some rows were read twice", 0, "The rows are all there. Order was simply never promised."],
          ["Another program renumbered the rows in between", 0, "Rows have no numbers unless you store some."]
        ] },
      b: { q: "A colleague relies on the newest order being the last row that comes back. What do you tell them?",
        o: [
          ["It is safe, because rows come back in the order they were added", 0, "It often looks that way, until an update, an index or a parallel plan changes it."],
          ["Sort by the date, because a table has no order of its own", 1, "Yes. ORDER BY is the only promise you get."],
          ["Use documents, because only they can keep things in order", 0, "Tables sort perfectly well. You only have to ask."]
        ] } }
  ];

  Q.objects = [
    { id: 'objects-1',
      a: { q: "A page lists 50 orders and each customer's name. The log shows 51 queries. What is the best first fix?",
        o: [
          ["Add an index on the customer ID column of the table", 0, "It probably has one already. Each query is quick; there are simply too many trips."],
          ["Tell the ORM to load the customers with the orders", 1, "Yes. One join, or two queries, instead of 51."],
          ["Drop the ORM and write each of the queries by hand", 0, "You can write N+1 by hand too. The fix is to fetch related rows in one go."]
        ] },
      b: { q: "Locally a page takes 40 ms. In production, where the database is 8 ms away, it takes a second. The same queries run in both. What do you suspect?",
        o: [
          ["Production has slower disks than your laptop does", 0, "Possible, but the network distance is a bigger hint."],
          ["Many small queries, each paying for a round trip", 1, "Yes. N+1 hides on a laptop because the round trip is nearly free."],
          ["The pool of database connections is set too large", 0, "That would not make a single quiet page slow."]
        ] } },
    { id: 'objects-2',
      a: { q: "Your team uses an ORM, and someone says the table design no longer matters because the ORM takes care of it. Who will disagree first?",
        o: [
          ["The analysts who query those tables directly", 1, "Yes. The ORM serves your app. Everyone else sees the tables underneath."],
          ["Nobody, since the ORM hides the tables completely", 0, "It hides them only from code that goes through it, and not always well."],
          ["The browser, which reads the tables through the API", 0, "It sees what your API sends, whatever the tables look like."]
        ] },
      b: { q: "Your ORM generates the tables for you, and a data engineer complains about them. What is the most likely complaint?",
        o: [
          ["The tables are awkward to query without the ORM", 1, "Yes. What suits the generator does not always suit people, or the database."],
          ["The tables cannot be read except through the ORM", 0, "They are ordinary tables. Anyone with access can query them."],
          ["The tables hold whole objects rather than plain rows", 0, "That would be an object database. An ORM still writes rows."]
        ] } }
  ];

  Q.page = [
    { id: 'page-1',
      a: { q: "You store each user's settings (30 small fields, always loaded together). Which is the better reason to use one document?",
        o: [
          ["Documents are always faster to read than tables are", 0, "Only when you want most of what you load."],
          ["It is one small tree that is always loaded whole", 1, "Yes: a small, bounded tree loaded whole."],
          ["Documents spare you from having to design anything", 0, "Deciding what to nest is the design."]
        ] },
      b: { q: "A 4 MB document holds a customer and all their invoices. The home screen shows only the customer's name. What happens?",
        o: [
          ["The database usually loads the whole document", 1, "Yes. Locality works against you when you need a corner."],
          ["It reads the name alone, because JSON is indexed", 0, "An index can help find the document. The document itself is generally read whole."],
          ["Nothing much, because 4 MB is tiny for a database", 0, "Not when thousands of people open the home screen."]
        ] } },
    { id: 'page-2',
      a: { q: "Chat messages in a busy channel: nest them inside the channel document?",
        o: [
          ["Yes, because a channel and its messages form a tree", 0, "It is a tree, but one with no limit. Each new message would rewrite an ever larger document."],
          ["No, because the list of messages never stops growing", 1, "Yes. One-to-few nests well, one-to-thousands does not."],
          ["No, because documents cannot hold lists of objects", 0, "They hold lists happily. Size is the issue."]
        ] },
      b: { q: "Which of these is safest to nest inside its parent document?",
        o: [
          ["The readings of a weather buoy, one every minute", 0, "Those never stop arriving."],
          ["The two or three delivery addresses of a customer", 1, "Yes. Few, bounded, and used with the customer."],
          ["The followers of a celebrity's social media account", 0, "Millions, and constantly changing."]
        ] } }
  ];

  Q.names = [
    { id: 'names-1',
      a: { q: "A program copies a new company name into 5,000 records and dies at 3,000. What are you left with, without a transaction?",
        o: [
          ["The old name everywhere, because the database rolls it back", 0, "Only if the writes were in one transaction, which not every store offers across documents."],
          ["Two names for the same company in your records", 1, "Yes. That is the price of copies."],
          ["Missing records, because the update was cut short", 0, "Nothing is deleted. It is the disagreement that hurts."]
        ] },
      b: { q: "You decide to denormalise for speed. What must you decide at the same time?",
        o: [
          ["Which of the indexes on the table you can now drop", 0, "Not needed."],
          ["How the copies are updated, and repaired after a crash", 1, "Yes. Treat them as derived data with a way to rebuild."],
          ["Which NoSQL database would suit the data better", 0, "You can denormalise in any database."]
        ] } },
    { id: 'names-2',
      a: { q: "Why does an ID never have to change?",
        o: [
          ["Databases forbid changing it once it has been stored", 0, "Many would let you. There is just never a reason to."],
          ["It means nothing to people, so nothing makes it wrong", 1, "Yes. Names, spellings and addresses all mean something, so one day they change."],
          ["It is a number, and numbers stay the same for good", 0, "A phone number is a number too, and people change those."]
        ] },
      b: { q: "Staff type the supplier's name by hand on every delivery. Which problem will an ID chosen from a list NOT solve?",
        o: [
          ["Three different spellings of one supplier", 0, "A list solves that. There is one spelling, stored once."],
          ["The extra lookup needed to show the name", 1, "Right. That is what you pay for the other benefits."],
          ["Fixing the name when a supplier changes it", 0, "An ID solves that: one record to edit."]
        ] } }
  ];

  Q.copies = [
    { id: 'copies-1',
      a: { q: "Which field is the best candidate for copying into millions of saved lists?",
        o: [
          ["A view counter that goes up all day long", 0, "It changes constantly. Every change would touch every list."],
          ["The date on which something was published", 1, "Yes. It never changes, so the copies can never go stale."],
          ["The profile picture of whoever wrote it", 0, "People do change these, and then millions of copies are wrong."]
        ] },
      b: { q: "Orders store the price paid at the time of purchase, copied from the product. Is that a normalisation mistake?",
        o: [
          ["Yes, because a price belongs on the product and nowhere else", 0, "Today's price does. What this customer paid is a different fact."],
          ["No, because the price paid is a fact about the order", 1, "Yes. Not every repeated value is a copy of the same fact."],
          ["No, because a number takes up less space than an ID", 0, "Size is not the point. What matters is whether it is a copy of the same fact at all."]
        ] } },
    { id: 'copies-2',
      a: { q: "What does \"hydrating\" a list of IDs mean?",
        o: [
          ["Compressing the list so that it takes up less space", 0, "The other direction: the list gets fuller."],
          ["Fetching the current details for each ID on reading", 1, "Yes, a join carried out by application code."],
          ["Copying the details into the list when it is saved", 0, "That is denormalising. Hydrating happens at read time."]
        ] },
      b: { q: "Your cache holds the IDs of the top 100 products. On each page view you fetch the 100 records by ID. A reviewer says \"never join on read\". Your reply?",
        o: [
          ["They are right, so store the full records in the cache", 0, "Then every stock or price change means rewriting the cache."],
          ["Lookups by ID are cheap, and keep the prices fresh", 1, "Yes. This is one of the easier things to scale."],
          ["They are right, so a graph database would fit better", 0, "Nothing here follows a chain of links."]
        ] } }
  ];

  Q.ends = [
    { id: 'ends-1',
      a: { q: "Students and courses, asked from both sides. Which storage needs no second copy of any link?",
        o: [
          ["Course IDs in each student and student IDs in each course", 0, "That is two copies of each link, and they can drift apart."],
          ["An enrolments table with indexes on both columns", 1, "Yes. One row per link, quick from either end."],
          ["Whole course documents nested in each student", 0, "Now every course is copied once per student."]
        ] },
      b: { q: "In a document database, each article holds a list of tag IDs. You need \"all articles with this tag\". What do you add?",
        o: [
          ["A list of article IDs in each tag, kept in step by hand", 0, "It works until the two lists disagree."],
          ["An index on the values inside the tag list", 1, "Yes. One copy of the link, and the database maintains the lookup."],
          ["Nothing, reading every article is fine", 0, "For a hundred articles, perhaps."]
        ] } },
    { id: 'ends-2',
      a: { q: "An insurance claim has to refer to one particular cargo line of a voyage. Cargo lines are nested inside voyage documents. What is the trouble?",
        o: [
          ["Nested items have no ID that outsiders can point at", 1, "Yes, and positions shift when the list changes. A part that others refer to deserves its own record."],
          ["A document can only be opened by one program at a time", 0, "Several can read it at once. The trouble is naming the part you mean."],
          ["Claims have to be stored in tables, not in documents", 0, "They could be documents too. The question is what they can point at."]
        ] },
      b: { q: "Thousands of players each belong to one club. Where does the link go?",
        o: [
          ["A list of all players inside each club", 0, "It could work, but the list grows, and finding a player's club means searching inside the lists."],
          ["The club's ID on each player", 1, "Yes. Many-to-one: the side with one thing to point at does the pointing."],
          ["The whole club record copied into each player", 0, "Then a new club address means thousands of edits."]
        ] } }
  ];

  Q.schema = [
    { id: 'schema-1',
      a: { q: "You switch to a document store \"so we never have to do migrations\". What actually happens when a field changes?",
        o: [
          ["Nothing, because old documents are updated for you", 0, "They stay exactly as they were written."],
          ["Every reader has to cope with old and new shapes", 1, "Yes. The work moved from one migration into every reader."],
          ["The database rejects documents in the new shape", 0, "It accepts it, and almost anything else."]
        ] },
      b: { q: "A webhook from a payment provider arrives as JSON, and they add fields without notice. How do you store the raw payload?",
        o: [
          ["In a strict table with one column for each field", 0, "You would be chasing their changes forever."],
          ["As a JSON document or column, read with care", 1, "Yes. When someone else controls the shape, checking on read fits."],
          ["Only after rejecting payloads with unknown fields", 0, "You would drop real payments because of a new field."]
        ] } },
    { id: 'schema-2',
      a: { q: "Which change to a 2 billion row table is likely to hurt?",
        o: [
          ["Adding an empty column", 0, "Usually just a note in the catalogue."],
          ["Changing a column from text to number", 1, "Yes. That typically rewrites the whole table."],
          ["Reading old rows and converting them in code", 0, "That is the gentle way round."]
        ] },
      b: { q: "You need a new column filled from an old one, on a huge live table, with no downtime. A sensible plan?",
        o: [
          ["Run one UPDATE over the whole table at a quiet hour", 0, "Quiet or not, it is one very long rewrite."],
          ["Add it empty, then fill it in small batches", 1, "Yes, and convert rows as they are read until the batches are done. An online schema change tool does much the same."],
          ["Move the data to a document database beforehand", 0, "A much larger migration to avoid a smaller one."]
        ] } }
  ];

  Q.either = [
    { id: 'either-1',
      a: { q: "In an aggregation pipeline, which stage does the job of SQL's WHERE?",
        o: [
          ["$group", 0, "That is GROUP BY."],
          ["$match", 1, "Yes. It filters documents before they reach the next stage."],
          ["$lookup", 0, "That one is the join."]
        ] },
      b: { q: "What does $unwind do before a $group by goods?",
        o: [
          ["Makes one document for each cargo line in the list", 1, "Yes, so that each line can be grouped separately."],
          ["Sorts the cargo lines of every voyage by goods", 0, "That would be $sort."],
          ["Undoes the grouping done by an earlier stage", 0, "Stages do not undo. It unrolls a list."]
        ] } },
    { id: 'either-2',
      a: { q: "People drag the photos of an album into any order, and the rows store position 1, 2, 3... Why does a move get expensive?",
        o: [
          ["Sorting by whole numbers is slow in a large table", 0, "They sort very quickly."],
          ["The rows between the two places are renumbered", 1, "Yes. Keys halfway between neighbours avoid that, until the gaps run out."],
          ["Each row has to be deleted and inserted again", 0, "They are updated in place. The trouble is how many."]
        ] },
      b: { q: "You use fractional keys for a playlist and it has worked for a year. What should you still plan for?",
        o: [
          ["Keys that run out of room between two neighbours", 1, "Yes. Use text keys that can grow, or rebalance now and then."],
          ["Rows that lose their place when others are deleted", 0, "Deleting a row leaves its neighbours' keys as they were, and still in order."],
          ["A chain of links that gets too slow to walk", 0, "That is another method altogether."]
        ] } },
    { id: 'either-3',
      a: { q: "Half of your app is customer orders, loaded whole. The other half is stock, suppliers and warehouses, linked every which way. What is a sensible store?",
        o: [
          ["Documents for everything, so that there is one style", 0, "The stock half is a web of links, and you would write its joins by hand."],
          ["One relational database, with JSON for the tree parts", 1, "Yes. The two models work well side by side in one database."],
          ["Two databases from day one, each for its own half", 0, "You may end up there. It is a lot to run, and to keep in step, before you know you need it."]
        ] },
      b: { q: "A colleague says document databases cannot join, so your many-to-many data rules them out. How accurate is that?",
        o: [
          ["Accurate: no document database has a join to this day", 0, "It was closer to true around 2010."],
          ["Outdated: several can, though tables still do it better", 1, "Yes. The two camps have grown alike, and the strengths have not quite levelled out."],
          ["Wrong: by now they join better than relational ones", 0, "They have caught up in part. Joining is still what relational databases are built around."]
        ] } }
  ];

  Q.star = [
    { id: 'star-1',
      a: { q: "In a star schema for a cinema chain, what would one row of the fact table be?",
        o: [
          ["One cinema in the chain", 0, "That describes an event. It is a dimension."],
          ["One ticket sold", 1, "Yes. A single event, with keys to film, cinema and date."],
          ["One month of sales, added up", 0, "Totals throw away detail. Keep events and add them up later."]
        ] },
      b: { q: "Which column of a fact table is a measure rather than a link to a dimension?",
        o: [
          ["payment_type_key", 0, "That points at a dimension of payment types."],
          ["discount_amount", 1, "Yes. You add it up. You do not look it up."],
          ["store_key", 0, "That points at the store dimension."]
        ] } },
    { id: 'star-2',
      a: { q: "Why is heavy denormalisation acceptable in a warehouse?",
        o: [
          ["A warehouse has transactions that protect the copies", 0, "That is not the reason."],
          ["The data is history, and is hardly ever edited", 1, "Yes. Copies only cause trouble when they need updating."],
          ["Storage in a warehouse costs next to nothing", 0, "Cheap, not free. And storage was never the main danger."]
        ] },
      b: { q: "A retailer corrects the name of a product. In which system is a copied name the bigger worry?",
        o: [
          ["The shop's app, where records change all day", 1, "Yes. Copies hurt where data keeps being updated."],
          ["The warehouse, because its tables are much larger", 0, "Size is not the danger. Corrections there are rare and can wait for the next load."],
          ["Neither, because a copied name never gets updated", 0, "Here is one that must be. The question is how often that happens, and how fast it has to be right."]
        ] } },
    { id: 'star-3',
      a: { q: "An analyst wants brand and category split out of the product dimension into their own tables. What is this layout called, and what does it cost?",
        o: [
          ["Snowflake, which is tidier but needs extra joins", 1, "Yes. Many teams stay with a star because it is simpler to use."],
          ["One big table, which takes up far more storage", 0, "That goes the other way, folding everything in."],
          ["Event sourcing, which needs several extra views", 0, "Different idea, in sheet 18."]
        ] },
      b: { q: "The product, store and date details are folded into the fact table itself. What do you expect?",
        o: [
          ["More joins in each query, but much less storage", 0, "That describes a snowflake, which goes the other way."],
          ["No joins in the query, but much more storage", 1, "Yes. This is one big table: the joins were done in advance."],
          ["Wrong totals, because each fact is now repeated", 0, "Each fact still appears once. Only the descriptions repeat."]
        ] } }
  ];

  Q.graph = [
    { id: 'graph-1',
      a: { q: "You store a graph in two SQL tables. Which indexes let you walk it in both directions?",
        o: [
          ["One index on the labels of all the edges", 0, "Useful, but it does not tell you what touches a given vertex."],
          ["One on the tail column, one on the head column", 1, "Yes: edges out, and edges in."],
          ["One on the properties of vertices and edges", 0, "That helps you find where to start, not where to go."]
        ] },
      b: { q: "You can quickly list who a person follows, but listing their followers scans everything. What is missing?",
        o: [
          ["An index on the head end of the edges", 1, "Yes. Only one direction is indexed."],
          ["A second copy of every person who is followed", 0, "No copies needed."],
          ["A document database, one document per person", 0, "The gap would still be there: each document would say who that person follows, not who follows them."]
        ] } },
    { id: 'graph-2',
      a: { q: "A doctor prescribed a drug to a patient. How do you put that in a property graph?",
        o: [
          ["One edge that touches the doctor, drug and patient", 0, "An edge has exactly two ends."],
          ["A vertex for the prescription, with three edges", 1, "Yes. The event becomes a thing of its own."],
          ["Three edges that join each pair of the three", 0, "With two prescriptions you could no longer tell which drug went with which doctor."]
        ] },
      b: { q: "Which graph layout suits a machine learning library, and which suits hopping from neighbour to neighbour?",
        o: [
          ["Matrix for learning, adjacency list for hopping", 1, "Yes. A grid of numbers for algebra, short lists for walking."],
          ["Adjacency list for learning, matrix for hopping", 0, "The other way round."],
          ["Matrix for both, as it holds all of the edges", 0, "To find the neighbours of one vertex you would read a whole row of mostly zeros."]
        ] } }
  ];

  Q.blight = [
    { id: 'blight-1',
      a: { q: "Why is \"everyone who reports to Ana, at any level\" awkward in ordinary SQL?",
        o: [
          ["SQL has no way to join a table with itself", 0, "It can. The catch is how many times."],
          ["Nobody knows how many joins it will take", 1, "Yes. Each level is one more join, and you cannot say how many levels there are. That is what recursion is for."],
          ["Names repeat, so people cannot be matched", 0, "Use IDs. That is not the hard part."]
        ] },
      b: { q: "Someone finds \"friends of friends of friends\" with three joins and it works. When does this approach fail?",
        o: [
          ["When the chain may be of any length at all", 1, "Yes. No fixed number of joins covers an unknown distance."],
          ["When there are more than a few hundred people", 0, "The number of people is fine. The number of hops is the issue."],
          ["When two of the people are friends already", 0, "That is only a shorter chain, and the joins still cope."]
        ] } },
    { id: 'blight-2',
      a: { q: "In a Cypher pattern, what is the difference between <code>RUN*1..</code> and <code>RUN*0..</code>?",
        o: [
          ["The second one also matches the starting point itself", 1, "Yes. Zero steps means you have not moved, and that counts as a match."],
          ["The second has no upper limit, and the first one has", 0, "Both are open at the far end. They differ at the near end."],
          ["The first one follows the edges backwards instead", 0, "The arrow sets the direction, and it is the same in both."]
        ] },
      b: { q: "RUN*1.. from Skerrin finds every harbour that can be reached, but Skerrin itself is missing. It lies on no loop. What is the simplest change?",
        o: [
          ["Write RUN*0.. so that taking no step also counts", 1, "Yes. Zero hops matches the place you started from."],
          ["Write RUN*2.. so that the search goes one step further", 0, "That would only drop the nearest harbours as well."],
          ["Leave out the arrow so that runs count in both directions", 0, "That follows runs the wrong way, and brings in harbours nothing was shipped to."]
        ] } },
    { id: 'blight-3',
      a: { q: "You search for one named account and everyone it paid, among ten million accounts. Which plan would you expect from a good optimiser?",
        o: [
          ["Go through all accounts and test each one of them", 0, "Correct, but it touches ten million accounts to find a few."],
          ["Find that account by index, then follow its edges", 1, "Yes. Start where the most is ruled out."],
          ["Follow whatever order you wrote the pattern in", 0, "The pattern says what you want. It does not fix the order of the work."]
        ] },
      b: { q: "A graph query can start from the one named harbour or from all 100,000 people. Who decides?",
        o: [
          ["You do, through the order in which you write the pattern", 0, "In a declarative language the written order is not a command."],
          ["The optimiser, from the indexes and the likely sizes", 1, "Yes, and either plan gives the same answer."],
          ["Nobody, because it always begins at the left-hand end", 0, "That would throw away the benefit of being declarative."]
        ] } }
  ];

  Q.sqlpath = [
    { id: 'sqlpath-1',
      a: { q: "Your recursive SQL query never finishes on real data but worked in tests. Most likely cause?",
        o: [
          ["There are too few indexes for so many rows", 0, "That would make it slow, not endless."],
          ["The data has a loop and you wrote UNION ALL", 1, "Yes. UNION drops repeats, so the search stops when nothing is new."],
          ["The recursion hit its limit of 100 levels", 0, "Then it would have stopped with an error."]
        ] },
      b: { q: "Your recursive query keeps only harbour IDs and uses plain UNION. The data contains a loop. What happens?",
        o: [
          ["It stops once a round finds only IDs it has seen", 1, "Yes. UNION drops repeats, so nothing is left to continue from."],
          ["It goes round the loop until the memory runs out", 0, "That is UNION ALL, which keeps every repeat."],
          ["It refuses to run as soon as it comes to the loop", 0, "It never notices the loop. It only drops rows it already has."]
        ] } },
    { id: 'sqlpath-2',
      a: { q: "What does each round of a WITH RECURSIVE query do?",
        o: [
          ["Runs the whole query again from the beginning", 0, "It carries on from the rows that the last round found."],
          ["Joins the newest rows to find the next ones", 1, "Yes, and it stops when a round adds nothing."],
          ["Doubles the number of hops that are allowed", 0, "It goes one hop further each time, with no set limit."]
        ] },
      b: { q: "When does a WITH RECURSIVE query stop by itself?",
        o: [
          ["After a number of rounds that you set beforehand", 0, "You can add a limit like that, but it does not need one."],
          ["When a round finds nothing new to continue from", 1, "Yes. No new rows, no next round."],
          ["When it has read every row of the table just once", 0, "It may read the table again in every round."]
        ] } },
    { id: 'sqlpath-3',
      a: { q: "You want everyone within an unknown distance of a person, nearest first. Which search order do you want?",
        o: [
          ["Depth-first, following one path at a time", 0, "That runs to the end of one path before it tries the next, so near people can turn up late."],
          ["Breadth-first, taking one distance at a time", 1, "Yes. It finishes each distance before moving further out."],
          ["Alphabetical, sorting names as it finds them", 0, "That is a way to sort the answer, not a way to search."]
        ] },
      b: { q: "A search follows the first run it finds all the way to the end before it tries another. What might surprise the reader?",
        o: [
          ["Far places can be listed ahead of near ones", 1, "Yes. That is depth-first search. Breadth-first lists the near ones first."],
          ["Some of the places might never be listed at all", 0, "It still visits everything, as long as loops are handled."],
          ["Each place is listed once for every ferry there", 0, "Repeats depend on whether you drop them, not on the search order."]
        ] } }
  ];

  Q.threes = [
    { id: 'threes-1',
      a: { q: "Which triple describes an edge rather than a property?",
        o: [
          ["(:kittiwake, :capacity, 60)", 0, "60 is a plain value, so that is a property."],
          ["(:kittiwake, :basedAt, :lantern_quay)", 1, "Yes. The object is another thing."],
          ["(:kittiwake, :name, \"Kittiwake\")", 0, "Text in quotes is a value."]
        ] },
      b: { q: "In SPARQL you match a person's name and their employer with the same syntax. Why?",
        o: [
          ["RDF has only predicates, with no separate properties", 1, "Yes. What differs is whether the object is a value or a thing."],
          ["RDF keeps every single name as a vertex of its own", 0, "They are plain values."],
          ["SPARQL turns both of them into joins on SQL tables", 0, "It may, underneath, but that is not the reason."]
        ] } },
    { id: 'threes-2',
      a: { q: "Look at this Turtle: <code>:fulmar :name \"Fulmar\" ; :built 2011 .</code> What does the semicolon save you from?",
        o: [
          ["Repeating the subject", 1, "Yes. Both statements are about :fulmar."],
          ["Repeating the predicate", 0, "The predicates differ, name and built. It is the subject that is shared."],
          ["Writing a prefix", 0, "The prefix is declared at the top. The semicolon is about the subject."]
        ] },
      b: { q: "In Turtle, how can you tell whether the object of a statement is a thing or a plain value?",
        o: [
          ["Values are quoted or numbers, and things have a colon", 1, "Yes. \"Fulmar\" is text, :fulmar is the ferry."],
          ["Things follow a semicolon, and values follow a full stop", 0, "Those two only separate one statement from the next."],
          ["You cannot, until you have looked up the predicate", 0, "The way it is written tells you."]
        ] } },
    { id: 'threes-3',
      a: { q: "Someone calls a database a triple store, though each of its records has five parts. Are they wrong?",
        o: [
          ["Yes, because a triple has three parts by definition", 0, "In spirit it still is three. The extra parts are bookkeeping, such as a transaction ID."],
          ["No, because the core of each one is still a triple", 1, "Yes. Datomic is an example, and Neptune adds one extra part."],
          ["No, because the edges of a property graph have five", 0, "A property graph edge is a different thing, with a label and properties of its own."]
        ] },
      b: { q: "Datomic adds a transaction ID and an added-or-withdrawn flag to each statement. What does that change about the model?",
        o: [
          ["It turns the triple store into a property graph", 0, "A property graph has labels and properties on its edges. This is bookkeeping."],
          ["Very little, since each still says one simple thing", 1, "Yes. Subject, predicate and object carry the meaning."],
          ["Every statement now has to match a fixed schema", 0, "Nothing here restricts what may be said."]
        ] } }
  ];

  Q.offices = [
    { id: 'offices-1',
      a: { q: "Why does RDF use names such as http://harbour.example/terms#berth?",
        o: [
          ["So that programs can download what the word means", 0, "It need not lead anywhere. A name that works is a bonus."],
          ["So that two parties' short words do not collide", 1, "Yes. It is a namespace that looks like an address."],
          ["Because names on the web have to start with http", 0, "You can use other URIs too. Being unique is what counts."]
        ] },
      b: { q: "You merge product data from two suppliers and \"size\" means litres in one and shoe size in the other. RDF's remedy?",
        o: [
          ["Convert both of them to text before the merge", 0, "Then you have two meanings as text."],
          ["Give each supplier's \"size\" its own full name", 1, "Yes. The two never meet, and the short form is only for reading."],
          ["Keep the size from the larger supplier only", 0, "You would lose data to avoid naming it."]
        ] } },
    { id: 'offices-2',
      a: { q: "You paste a link into a chat and a card appears with a title and a picture. Where does that come from?",
        o: [
          ["The chat app works it out from the text of your link", 0, "It may fall back on that. Usually the page tells it."],
          ["The page carries tags that are meant for machines", 1, "Yes, usually Open Graph tags, a descendant of the Semantic Web."],
          ["The app sends a SPARQL query to the site's database", 0, "Nothing so grand. The app reads a few tags from the page."]
        ] },
      b: { q: "Is a triple store any use to a company that will never publish linked data?",
        o: [
          ["No, because it exists to serve the Semantic Web", 0, "That is where much of the work came from, but the model stands on its own."],
          ["Yes, as a model for facts from many sources", 1, "Yes. Merging is as easy inside a company as outside."],
          ["Yes, but only once it switches to RDF/XML", 0, "That is only one way of writing triples down, and a wordy one."]
        ] } }
  ];

  Q.rules = [
    { id: 'rules-1',
      a: { q: "ancestor(A, C) :- parent(A, B), ancestor(B, C). What else do you need?",
        o: [
          ["A first step: ancestor(A, B) :- parent(A, B).", 1, "Yes. Without a first step the recursion has nothing to stand on."],
          ["A loop in your code that calls the rule again", 0, "The engine applies rules by itself until nothing changes."],
          ["A limit on how many generations it goes back", 0, "It stops when no new facts appear."]
        ] },
      b: { q: "Your rules run over data with a loop in it. Why does Datalog still finish?",
        o: [
          ["It gives up after a fixed number of rounds", 0, "No limit is needed."],
          ["Going round again adds no fact that is new", 1, "Yes. When a round adds nothing, it stops."],
          ["It finds the loop first and leaves it out", 0, "It handles loops without complaint."]
        ] } },
    { id: 'rules-2',
      a: { q: "What does a Datalog rule most resemble in SQL?",
        o: [
          ["A trigger", 0, "Triggers change stored data. Rules describe data that can be worked out."],
          ["A view", 1, "Yes. A named, virtual table that later queries can build on."],
          ["An index", 0, "An index speeds things up. It does not define new facts."]
        ] },
      b: { q: "A colleague splits a monstrous SQL query into five named views, each using the last. Which language is built around that habit?",
        o: [
          ["GraphQL", 0, "It cannot build on derived results at all."],
          ["Datalog", 1, "Yes. Small rules that refer to each other are the whole language."],
          ["Turtle", 0, "Turtle writes data down. It does not query."]
        ] } }
  ];

  Q.order = [
    { id: 'order-1',
      a: { q: "Can a mobile client use GraphQL to find \"all ferries reachable from Skerrin by any number of runs\"?",
        o: [
          ["Yes, by nesting the query as deep as it needs to go", 0, "You can nest a fixed number of levels, never \"any number\"."],
          ["Only if the server publishes a field that does it", 1, "Yes. The language has no recursion, so the server must offer it."],
          ["Yes, because GraphQL is made for querying graphs", 0, "In name. It offers what the schema offers."]
        ] },
      b: { q: "Your team wants to expose GraphQL to partners. Which problem is new compared with fixed REST endpoints?",
        o: [
          ["Partners will have to learn to read JSON answers", 0, "They needed it before."],
          ["Counting requests no longer tells you the load", 1, "Yes. One request can be cheap or very expensive, so you need limits on depth or cost."],
          ["You will have to move to a graph database first", 0, "Any database will do."]
        ] } },
    { id: 'order-2',
      a: { q: "A GraphQL answer contains the same sender's name 30 times. Is this a bug?",
        o: [
          ["Yes, because it ought to send an ID and not a name", 0, "Then the client would have to fetch the names itself."],
          ["No, it trades size for an answer easy to draw", 1, "Yes. The storage behind it can still hold the name once."],
          ["Yes, because it shows the database is denormalised", 0, "The answer is. The database need not be."]
        ] },
      b: { q: "A reviewer wants the server to send each harbour once and refer to it by ID everywhere else. What would the client lose?",
        o: [
          ["An answer it can draw without looking anything up", 1, "Yes. That is what the repetition pays for."],
          ["The right to ask for the depth of the harbour as well", 0, "It could still ask for any field in the schema."],
          ["The certainty that both copies of the name are the same", 0, "Both come out of one answer, from one stored name. They agree already."]
        ] } },
    { id: 'order-3',
      a: { q: "The design changes and a screen needs the ferry's build year. With GraphQL, who does what?",
        o: [
          ["The server team builds a new endpoint for the screen", 0, "That is the round trip GraphQL avoids."],
          ["The client adds one more field to its request", 1, "Yes, provided the field is already in the schema."],
          ["The database team adds a new column for the year", 0, "Only if the year was never stored."]
        ] },
      b: { q: "A screen no longer shows the crew list. With GraphQL, how do you stop sending it?",
        o: [
          ["Remove the crew field from the client's request", 1, "Yes. The answer shrinks with the question."],
          ["Remove the crew field from the server's schema", 0, "Other clients may still be asking for it."],
          ["Release a smaller version of the server endpoint", 0, "There is one endpoint, and it already answers smaller questions."]
        ] } }
  ];

  Q.log = [
    { id: 'log-1',
      a: { q: "A customer asks to withdraw more than their balance. In an event-sourced bank, what goes in the log?",
        o: [
          ["A request event, which the balance view then rejects", 0, "Views cannot reject. By the time something is an event it is a fact."],
          ["No withdrawal, because the command is refused", 1, "Yes. Checking happens before anything becomes an event."],
          ["A withdrawal, and then a second event to undo it", 0, "Nothing is deleted from the log, and this withdrawal never happened."]
        ] },
      b: { q: "Which is the best name for an event?",
        o: [
          ["CancelBooking", 0, "That sounds like a command, which might be refused."],
          ["BookingCancelled", 1, "Yes. Past tense: it happened."],
          ["BookingStatus", 0, "That is a state, not something that happened."]
        ] } },
    { id: 'log-2',
      a: { q: "You find a bug that has miscounted loyalty points for months. With event sourcing you:",
        o: [
          ["Fix the code, drop the view and replay the log", 1, "Yes. The events were right all along. Only the view was wrong."],
          ["Edit the events that were counted the wrong way", 0, "The events are correct, and you never edit them."],
          ["Restore last month's backup and start from there", 0, "You would lose a month to fix a sum."]
        ] },
      b: { q: "You log every arrival and departure. In year three, marketing asks how long goods usually stay in store. What do you need?",
        o: [
          ["A new view, built by replaying the old events", 1, "Yes. The history was there before the question was."],
          ["Three more years, because nobody kept that figure", 0, "Nobody kept the figure, but the events it comes from are all there."],
          ["A new column, filled in on each of the old events", 0, "Old events are never edited, and they need nothing added."]
        ] } },
    { id: 'log-3',
      a: { q: "What is the price of absorbing a burst of writes in a log?",
        o: [
          ["Some events may be lost before they are stored", 0, "They are safely appended."],
          ["Readers may see old numbers for a little while", 1, "Yes. The views catch up at their own speed."],
          ["The log has to be sorted once the burst is over", 0, "It is already in order."]
        ] },
      b: { q: "You ship some crates, and the stock page still shows the old count. The event is in the log. What is going on?",
        o: [
          ["The stock view looked at the event and rejected it", 0, "Views may not reject events."],
          ["The stock view has not caught up with the log yet", 1, "Yes. Views follow the log, so they can be a moment behind."],
          ["The event was added to the wrong end of the log", 0, "There is only one end to add to."]
        ] } }
  ];

  Q.rocks = [
    { id: 'rocks-1',
      a: { q: "Rebuilding a view gives different totals than last week, from the same events. What should you look for?",
        o: [
          ["Code that fetches an outside fact as it runs", 1, "Yes. Put the value in the event, or look up the historical one."],
          ["Too many views that read from the same log", 0, "The number of views does not change their results."],
          ["Events that were written by an older program", 0, "Old events stay as they are, and reading them gives the same facts each time."]
        ] },
      b: { q: "Two copies of a view, on two machines, disagree although they read the same events with the same code. What would you check first?",
        o: [
          ["Whether they read the events in the same order", 1, "Yes. Same events, same code and same order should give the same result."],
          ["Whether one of the machines has more memory", 0, "That might make it slower. It should not change the answer."],
          ["Whether the events are named in the past tense", 0, "That is a naming habit. It does not affect the sums."]
        ] } },
    { id: 'rocks-2',
      a: { q: "You rebuild the \"orders\" view, and 12,000 customers receive their welcome voucher a second time. What was the design mistake?",
        o: [
          ["Rebuilding the view while the system was busy", 0, "At night they would have got the vouchers too."],
          ["Sending vouchers from the code that builds the view", 1, "Yes. Replays must have no effect on the outside world."],
          ["Keeping old events that had been handled already", 0, "Keeping them is the whole idea. Reacting to them twice is the mistake."]
        ] },
      b: { q: "A view handler charges a card whenever it sees OrderConfirmed. Why is that a trap?",
        o: [
          ["Taking a payment is too slow to do while reading a log", 0, "Slow would only make it late. Something worse can happen."],
          ["Every replay of the log would charge the cards again", 1, "Yes. Keep the outside world out of the code that builds views."],
          ["OrderConfirmed is a command, and might still be refused", 0, "It is in the past tense. It is an event, and a fact."]
        ] } },
    { id: 'rocks-3',
      a: { q: "You want to be able to honour deletion requests in a shared, append-only log. What do you set up from the start?",
        o: [
          ["A nightly job that edits the person's old events", 0, "Then it is not append-only, and rebuilds change."],
          ["A key for each person, which you can destroy", 1, "Yes, or keep personal details in a separate store."],
          ["Shorter names for every event about a person", 0, "That does not hide anybody."]
        ] },
      b: { q: "You destroyed a customer's key and now rebuild the mailing list. What happens to her entry?",
        o: [
          ["It is back, because the log never forgets a thing", 0, "The event is still there, but her details in it are locked for good."],
          ["It cannot be filled in, as her details are unreadable", 1, "Yes. That is the point, and also the price."],
          ["The rebuild fails, because her events were deleted", 0, "No event was deleted. Only the key is gone."]
        ] } }
  ];

  Q.numbers = [
    { id: 'numbers-1',
      a: { q: "A feature \"colour\" is red, green or blue. How do you feed it to a model?",
        o: [
          ["One column: red = 1, green = 2, blue = 3", 0, "Now blue is three times red, and green is halfway between them."],
          ["Three columns, with a 1 in the matching one", 1, "Yes: one-hot encoding."],
          ["One column that holds the colour as text", 0, "A matrix takes numbers only."]
        ] },
      b: { q: "A crate can be marked both fragile and perishable. Does one column per marking still work?",
        o: [
          ["No, because only one of the columns may hold a 1", 0, "For exclusive categories, yes. The columns do not insist on it."],
          ["Yes, because both of the columns can hold a 1", 1, "Yes. The same layout covers several memberships."],
          ["No, it needs a column for each combination", 0, "And then one for every other combination."]
        ] } },
    { id: 'numbers-2',
      a: { q: "A matrix of 100,000 customers by 50,000 products is 99.9% blank. Is that a sign of bad design?",
        o: [
          ["Yes, so it should be normalised into two tables", 0, "You came from the normalised form on purpose."],
          ["No, libraries store only the cells that are filled", 1, "Yes. Most customers never touch most products."],
          ["Yes, so the blanks need to be filled with averages", 0, "Sometimes useful, but the blanks are no fault."]
        ] },
      b: { q: "Why is a grid of 100,000 customers by 50,000 products an awkward fit for a relational table?",
        o: [
          ["It would need a column for each of the products", 1, "Yes, far more than tables are made for. DataFrames and sparse arrays are."],
          ["It would need an order, and rows do not have one", 0, "You can sort rows, and a grid can label them. Order is not the problem."],
          ["It would need numbers, and tables are meant for text", 0, "Tables hold numbers happily."]
        ] } },
    { id: 'numbers-3',
      a: { q: "What is the main difference between working in SQL and in a DataFrame?",
        o: [
          ["DataFrames cannot join one table with another", 0, "They can. They call it merge."],
          ["DataFrames change step by step, by commands", 1, "Yes. It suits exploring, when you do not yet know the question."],
          ["DataFrames check a strict schema on every write", 0, "Quite the opposite in spirit."]
        ] },
      b: { q: "An analyst loads data, drops odd rows, looks, groups, and looks again. Why does a DataFrame suit that?",
        o: [
          ["Each command works on the result of the last one", 1, "Yes. You can stop, look and change your mind at any point."],
          ["Each command is saved to the shared database at once", 0, "Usually it all happens on a private copy."],
          ["Each command is a finished question about the data", 0, "That is closer to how SQL works."]
        ] } }
  ];

  Q.soundings = [
    { id: 'soundings-1',
      a: { q: "Why can an array find the value at row 26, column 30 without an index?",
        o: [
          ["It reads every cell, but does so very quickly", 0, "It does not search at all."],
          ["It works out the place by simple arithmetic", 1, "Yes. Every row has the same length, so a little arithmetic gives the place."],
          ["It keeps each coordinate beside its value", 0, "It keeps none. That is where the space is saved."]
        ] },
      b: { q: "You store a grid of temperatures as table rows of x, y and temperature. What is the main waste?",
        o: [
          ["The coordinates, which take more space than the data", 1, "Yes, and they are perfectly regular, so they tell you nothing new."],
          ["The decimals, which a table has to store as text", 0, "Tables hold decimals happily."],
          ["The foreign key, which every one of the rows needs", 0, "Not in this case. Nothing refers to anything else."]
        ] } },
    { id: 'soundings-2',
      a: { q: "Which of these belongs in an array database?",
        o: [
          ["A satellite image of cloud height every ten minutes", 1, "Yes. A regular grid, with time as a third dimension."],
          ["A list of customers, their addresses and orders", 0, "Those are records with named fields. A table suits them."],
          ["A record of who follows whom on a social network", 0, "That is a graph. It can be written as a grid, but nearly every cell would be zero."]
        ] },
      b: { q: "An analyst stores daily prices for 3,000 assets as a grid of day by asset. What does that make easy?",
        o: [
          ["Cutting out a period and comparing two assets", 1, "Yes. Slices and sums over whole columns are what grids are good at."],
          ["Refusing an order that is not properly formed", 0, "That is a job for the system that takes orders."],
          ["Finding the chain of owners behind an asset", 0, "That is a path question, for a graph."]
        ] } }
  ];

  Q.choose = [
    { id: 'choose-1',
      a: { q: "What do the non-relational models here mostly have in common?",
        o: [
          ["They are faster than relational databases are", 0, "Each is faster at something and slower at something else."],
          ["They usually leave the schema to your code", 1, "Yes. Explicit on write, or implicit on read."],
          ["They have no way of expressing relationships", 0, "Graphs are nothing but relationships."]
        ] },
      b: { q: "Someone picks a graph database because \"there is no schema to worry about\". What have they overlooked?",
        o: [
          ["Graph databases always enforce a very strict schema", 0, "Most do not. Any vertex may usually link to any other."],
          ["Their own code will still assume one, unchecked", 1, "Yes. The schema moves into the programs that read the data."],
          ["A schema is only useful when data is kept in tables", 0, "Documents and graphs have a structure too, and code that relies on it."]
        ] } },
    { id: 'choose-2',
      a: { q: "In a meeting someone says \"our data is connected, so we need a graph database\". What is the best question to ask back?",
        o: [
          ["Which of the graph databases is the fastest one today?", 0, "That takes the conclusion for granted."],
          ["Do we ask about chains whose length is unknown?", 1, "Yes. Nearly all data is connected. A few known joins are easy in tables."],
          ["How many rows will we have by the end of next year?", 0, "Useful later. Size does not tell you what shape the questions have."]
        ] },
      b: { q: "Which clue points most strongly to an event log?",
        o: [
          ["There is so much data that one machine cannot hold it", 0, "Large can be anything."],
          ["People ask how and why things came to be this way", 1, "Yes. History and reasons are what other models overwrite."],
          ["Records of the same kind tend to have different fields", 0, "That points to documents more than anything."]
        ] } },
    { id: 'choose-3',
      a: { q: "Your start-up has one service, a few hundred thousand rows, and mixed needs. Best first choice?",
        o: [
          ["One database for each data model, to be ready", 0, "Five systems to run and keep in step before you have a problem."],
          ["One relational database, with JSON where shapes vary", 1, "Yes. Add a specialist when a real question hurts."],
          ["A graph database, since anything can be a graph", 0, "Anything can. Most of it would be awkward."]
        ] },
      b: { q: "Your app runs on one relational database. A single monthly report follows chains of unknown length. What do you try first?",
        o: [
          ["Move the whole of the app to a graph database", 0, "That is a large move for one report a month."],
          ["Write the report with WITH RECURSIVE and see", 1, "Yes. If it stays slow or grows unreadable, then think about a specialist."],
          ["Copy all the data into a graph store every night", 0, "Perhaps one day. It is one more system to run before you know you need it."]
        ] } }
  ];

  window.CR.sheets.forEach(function (s) { s.checks = Q[s.key]; });
})();
