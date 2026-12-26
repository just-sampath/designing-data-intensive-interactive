/* Sheets 11 to 17: graphs, paths, triples, rules, and GraphQL. */
(function () {
  'use strict';
  var CR = window.CR, S = CR.sheets, c = CR.copy;

  S.push({
    key: 'graph', group: 'Graphs, triples and rules', title: 'Follow the ferry', q: 'What if the connections are the data?', quick: true, view: [20, 60, 960, 420],
    html:
      c.run('Some questions are about the links', `
> When nearly everything can link to nearly everything, model it as a **graph**: things, and the connections between them.

A tree belongs in a document. A few links that cross each other are easy work for tables. Beyond that there is a third kind of data, in which the connections multiply and the questions are about the connections themselves. How do I get from here to there? Who is linked to whom, and through what?

A graph has two parts. **Vertices** (also called nodes) are the things. **Edges** are the connections. You use graphs every day: the packages your project depends on, bank accounts that pay each other, stations joined by railway lines, friends of friends. Famous algorithms run on them. Route planners look for the shortest path through a road graph, and Google's PageRank judged a web page by the pages that linked to it.`) +
      c.rig('routes') +
      c.run('Three ways to write the same graph down', `
> Two tables, a list of neighbours, or a grid of ones and zeros.

**Two tables**, one of vertices and one of edges, let an ordinary relational database hold a graph, with a JSON column on each for whatever extra details a thing or a link has. Index the edges on both ends and you can walk in either direction.

An **adjacency list** keeps, for each vertex, the IDs of its neighbours. It is good for walking, because taking a step means reading one short list.

An **adjacency matrix** is a grid with a row and a column for every vertex, and a 1 wherever there is an edge. Walking through it is slow, but it is made of plain numbers, which is what machine learning tools want. [[numbers]] comes back to that.`) +
      c.run('One graph can hold many kinds of thing', `
> The vertices do not all have to be the same sort of thing, and that makes graphs far more useful.

In the Tarrow Isles, harbours, islands, districts, ferries and people all share one graph, joined by edges labelled ~RUN~, ~LIVES_IN~, ~WORKS_ON~ and so on. You use one when you search the web for a singer and a box beside the results lists her birthplace, her band and her songs. Each of those is a vertex with edges of its own, in what is called a **knowledge graph**. Wikidata is a public one, and you can query it from your browser.`, '', 'full') +
      c.run('The property graph', `
> In a **property graph**, both vertices and edges carry a label and a set of properties.

- A **vertex** has an ID, a label for its kind, properties as key and value, and its edges in and out.
- An **edge** has an ID, a label for the relationship, properties of its own, and exactly two ends. It starts at the **tail** vertex and points to the **head** vertex.

Neo4j is the best-known database built on this model. There is a second family that cuts everything up into three-word facts. You will meet it in [[threes]].`) +
      c.run('What you gain is freedom to connect', `
> Any vertex may link to any other, and no schema forbids it.

- **You can walk both ways.** From any vertex you can find the edges going out and the edges coming in.
- **Labels keep it tidy.** The edges table is like a join table that accepts every kind of link, and the label says which kind each one is. Indexes on labels and properties help you find where to start.
- **Uneven data fits.** Most of our harbours stand on an island that belongs to a district. Stack Light stands on a rock that belongs to none. Tables would need nulls and special cases for that. In a graph, the edge is just not there. Detail can vary as well: one person's home may be known down to the harbour, and another's only as far as the island. Each edge points at whatever you know.
- **It grows without a fuss.** Suppose you want to track who holds a permit for which dangerous goods. Add a vertex for each permit and two kinds of edge. Nothing already stored has to move, and you can immediately ask which ferries have nobody aboard who may handle lamp oil.`) +
      c.run('An edge joins exactly two things', `
> Facts that involve three things need a vertex of their own.

This is the one place where a humble join table does better than a graph. A row can hold as many foreign keys as you like. An edge has two ends, always.

There are two ways out. Give the event a vertex of its own and join the three things to it, as you can try here. Or use a **hypergraph**, a kind of graph whose edges may join any number of vertices.`, '', 'full') +
      c.rig('threeway', 'full'),
    take: 'When the links matter as much as the things, store vertices and labelled edges. Any two things can be joined and you can walk either way, but one edge joins exactly two vertices.'
  });

  S.push({
    key: 'blight', title: 'Where did the blight go?', q: 'How do you ask about a path when you do not know its length?', quick: true, view: [100, 260, 620, 330],
    html:
      c.run('One hop is easy. How about any number?', `
> Some questions follow a chain, and nobody can tell you in advance how long the chain is.

A crate of seed potatoes came ashore at Skerrin with blight on them. Goods move on from harbour to harbour. **Which of the crew live somewhere the blight could have reached?**

Looking one run away from Skerrin is simple. The trouble is that you do not know how far to look. In **Cypher**, a language for property graphs, you draw the path you are searching for, and a star says "keep going".`) +
      c.rig('cypher') +
      c.run('Reading a Cypher pattern', `
> Round brackets are vertices, square brackets are edges, and the arrow shows the direction.

---
(c:Crew) -[:LIVES_IN]-> (p:Port)
---

This matches every pair of a crew member and the harbour they live in. The names ~c~ and ~p~ catch whatever was matched, so that you can use it later in the query. After the colon comes the label. You can leave out any part you do not care about, so ~()~ is simply "some vertex".

The star works much as it does in a regular expression. ~*1..~ means one step or more, and ~*0..~ means zero or more, which includes staying where you are.

The same notation creates data. The names are only for use inside the query, and are not stored.`, `
## Adding to the graph

---
CREATE
  (m:Port {name: 'The Mole'}),
  (b:Island {name: 'Brack'}),
  (m) -[:ON]-> (b)
---
`) +
      c.run('Where Cypher came from, and its relatives', `
> Learn Cypher once and you can use it in more than one database.

It was made for Neo4j, whose authors later published the language as **openCypher** so that others could adopt it. If your data already lives in PostgreSQL, the extension Apache AGE lets you try it there without a new server. Other graph languages exist, such as Gremlin, where you spell out the walk step by step.

SQL has long had an ISO standard, and since 2024 graph queries have one too: **GQL**, the Graph Query Language. If you can read Cypher you can already read most of it. Check how much of it your product supports before you count on moving.`, '', 'full') +
      c.run('The same query can be run from either end', `
> You describe the pattern, and the database decides where to start.

It could go through all the crew, look up where each of them lives, and trace back to see whether goods from Skerrin ever get there. Or it could look up Skerrin first, follow the runs outward, and then see who lives in the places it reached. Both give the same people. One of them may do far more work.`) +
      c.rig('start') +
      c.run('This is the optimiser at work again', `
> The better starting point is generally the one that rules out the most.

Finding one harbour by name takes a single step if there is an index on names, and from there the search touches only what is connected. Starting from the people means starting once for every person in the fleet. Working backwards from the harbour also depends on being able to follow edges in both directions, which is why a graph store indexes both ends.

You did not have to know any of that to write the query, and you would not have to edit it if the numbers changed. That is the promise from [[layers]] being kept.`),
    take: 'A graph language lets you draw the path you want and say "follow this edge any number of times". You leave the length open, and the database picks the end to start from.'
  });

  S.push({
    key: 'sqlpath', title: 'The long way round, in SQL', q: 'Can a plain relational database follow a chain of unknown length?', quick: false, view: [330, 180, 420, 280],
    html:
      c.run('Every hop is one more join', `
> SQL can follow a chain, but ordinary SQL makes you write down how many hops there are.

If runs are stored in a table, one hop is one join with that table. Two hops are two joins. That works well when you know how many joins you need, as you nearly always do in everyday queries. Here nobody knows, because the blight may have gone one harbour or ten.

The way round it is a **recursive common table expression**, written ~WITH RECURSIVE~. A common table expression is a named result that exists for the length of one query. A recursive one may refer to itself. You give it a few starting rows and a rule for finding more, and the database repeats the rule until a round finds nothing new.`) +
      c.rig('recursive') +
      c.run('Same answer, four times the length', `
> The Cypher version is four lines. This one is sixteen.

Both are correct, and both find the same four people. The difference is how closely the language fits the question. Cypher was made for paths, so the path is one symbol. In SQL you build the machinery for walking a path every time, and whoever reads the query has to recognise it.

That gap is the lesson of this whole chapter in one example. The data model and the language decide how hard a question is, even when the facts are identical.`) +
      c.run('Two things you now look after yourself', `
> **Loops** and **search order** are your job in SQL.

A chain of runs can come back to where it began, as ours does between Lantern Quay, Dunnage and Morrow Bay. If you keep every repeated row, the query never ends. ~UNION~ drops rows it has seen before and ~UNION ALL~ does not, so a small word is all that stands between you and an endless query.

Even ~UNION~ has a catch. It compares whole rows. If each row also carries a hop count, then "Dunnage after 2" and "Dunnage after 5" are different rows, and the query runs forever after all. Keep the changing part out, or set a limit.

Order matters if you want the nearest results first. **Breadth-first** search spreads out one hop at a time. **Depth-first** search runs down one path to its end before trying another.

Oracle also has an older syntax of its own for this kind of question, which it calls hierarchical queries.`) +
      c.notice(`Newer than the chapter. The 2023 edition of the SQL standard added property graph queries to SQL itself, under the name SQL/PGQ, and Oracle has them. PostgreSQL accepted the feature during work on version 19 and then took it out again before the release in November 2026, so there you still use ~WITH RECURSIVE~ or an extension. PostgreSQL 14 and later do have ~SEARCH~ and ~CYCLE~ clauses that handle search order and loops for you. And the original KùzuDB project was archived in October 2025, with a fork named LadybugDB carrying on, so check how alive a graph database is before you build on it.`),
    take: 'SQL can follow a chain of unknown length with WITH RECURSIVE: start with a few rows, then join again and again until nothing new appears. It is longer than a graph language, and loops are yours to handle.'
  });

  S.push({
    key: 'threes', title: 'Say it in threes', q: 'Can everything you know be written as three-word sentences?', quick: false, view: [560, 300, 420, 270],
    html:
      c.leg('Subject, predicate, object', `
A **triple store** keeps every fact as a three-part statement: **subject**, **predicate**, **object**. Fulmar, is based at, Dunnage. It can express much the same as a property graph with fewer moving parts.

The subject is always a thing, which a property graph would call a vertex. The object can be one of two things, and that decides what you have said. If it is a plain value, such as 120, you have written a **property**. If it is another thing, you have written an **edge**, and the predicate is its label.`, 'threes') +
      c.run('Turtle is triples written for people', `
> **Turtle** is a text format in which each statement ends with a full stop, like a sentence.

---
@prefix : <urn:tarrow:> .

:fulmar  a         :Ferry ;
         :name     "Fulmar" ;
         :basedAt  :dunnage .
---

The word ~a~ is short for "is a". A semicolon means "and also, about the same subject", so you do not have to repeat the name. Text in quotes is a value, and a name with a colon is a thing. Turtle is a tidy subset of an older format called Notation3, or N3. You may also see names that begin with an underscore, such as ~_:x1~. They stand for things that have no name outside that file.`, '', 'full') +
      c.run('SPARQL matches triples with gaps in them', `
> Write a triple, put a question mark in front of the parts you do not know, and the database finds everything that fits.

**SPARQL** is pronounced "sparkle". The S stands for SPARQL, so you can never finish spelling it out. Here is the blight question again. Notice how it feels like Cypher with the arrows taken off.`) +
      c.rig('sparql') +
      c.run('A close relative of Cypher', `
> SPARQL came first, and Cypher took its pattern matching from it.

---
// Cypher
(c) -[:LIVES_IN]-> () -[:ON]-> (i)
(p {name: 'Dunnage'})

# SPARQL
?c :livesIn / :on ?i .
?p :name "Dunnage" .
---

A slash chains one step after another, a plus means one or more, and a star means zero or more. The second pair shows the real difference. Cypher has one way to write a property and another to write an edge. Triples have only predicates, so SPARQL matches both with the same syntax.`) +
      c.run('Not always exactly three', `
> Real systems often attach a little more to each triple. The idea underneath stays the same.

Amazon Neptune adds a graph ID, which makes four parts, or *quads*. Datomic adds a transaction ID and a flag saying whether the fact was added or withdrawn, which makes five. AllegroGraph, Blazegraph, OpenLink Virtuoso and Apache Jena are other stores you may come across.`, '', 'full'),
    take: 'A triple says one thing: subject, predicate, object. An object that is a value makes a property, and an object that is a thing makes an edge. SPARQL queries are triples with gaps to fill in.'
  });

  S.push({
    key: 'offices', title: 'Two offices, one word', q: 'What happens when you merge data from people who never agreed on their words?', quick: false, view: [380, 120, 400, 260],
    html:
      c.leg('Merging is easy, meaning is not', `
Because triples have no fixed tables, combining two sets of them is trivial: pour one into the other. That is their great strength when facts come from many places.

It also raises a problem you can cause in one tap. The harbour office and the ferry company both keep a fact they call "berth". Merge the two and ask where Fulmar berths.`, 'merge', 'widen') +
      c.run('Long names keep strangers apart', `
> In **RDF**, the names of things and predicates are usually **URIs**, which are long and unique.

RDF, the Resource Description Framework, is the data model that SPARQL queries. Its designers expected data from all over the internet to be combined by programs whose authors had never met. Under that condition a bare word such as "berth" is a hazard, so each party puts its own address in front of its words.

The address looks like something you could open in a browser. It does not have to lead anywhere. It is only a **namespace**, a prefix nobody else will use. You write it once at the top of the file, give it a short name, and forget about it.`) +
      c.run('The same facts can be written several ways', `
> RDF is the model. Turtle is only one way of writing it down.

Here is the *Fulmar* once more, this time in XML. It takes more typing and says exactly the same, and a converter can turn either form into the other.

---
<Ferry rdf:about="urn:tarrow:fulmar">
  <name>Fulmar</name>
  <basedAt rdf:resource="urn:tarrow:dunnage"/>
</Ferry>
---
`, '', 'full') +
      c.run('What became of the Semantic Web', `
> The grand plan did not come off, but pieces of it are all around you.

All of this grew up around the **Semantic Web**, an effort in the early 2000s to publish data for programs alongside the pages written for people, so that any program could combine facts from anywhere. It never happened in the form people imagined.

What it left behind is in daily use:

- the preview card that appears when you paste a link into a chat, which reads **Open Graph** tags in the page
- the structured data that search engines read, written in **JSON-LD** with a shared vocabulary from **Schema.org**
- **Wikidata**, a public knowledge graph that anyone can query
- the shared vocabularies, called **ontologies**, that biomedical research relies on

A triple store is also a perfectly good internal data model, even if you never publish a single fact.`),
    take: 'Triples from different sources can simply be poured together, as long as each source uses full, unique names. The Semantic Web itself faded, but link previews, Schema.org and Wikidata all come from it.'
  });

  S.push({
    key: 'rules', title: 'Rules that call themselves', q: 'What if a query could be built the way you build functions?', quick: false, view: [320, 330, 460, 280],
    html:
      c.run('Facts, and rules for finding more facts', `
> **Datalog** starts with a pile of facts and a few rules, and works out everything that follows.

It comes from research in the 1980s, so it is older than Cypher and SPARQL, and few engineers have heard of it. That is a pity, because it is very good at the hardest question on this site.

A **fact** is one row of a table, written with the table's name in front. ~run(2, 1)~ says that a run goes from harbour 2 to harbour 1. A **rule** has a head on the left and a body on the right, and reads "the head is true if everything in the body is true".`) +
      c.rig('rules') +
      c.run('How to read a rule', `
> Capital letters are variables, ~:-~ means "if", and a comma means "and".

---
reached(A, C) :- run(A, B), reached(B, C).
---

Read it aloud: goods from A have reached C **if** there is a run from A to some harbour B, **and** goods from B have reached C. An underscore in place of a variable means "anything, I do not care".

Each rule defines a **virtual table**, much like a view in SQL. You can query it, yet nothing is stored. When every part of the body finds a match, the head becomes a new fact, and that new fact may set off other rules.

A rule may also use itself, as this one does. That is how ~reached~ covers any number of hops. It stops by itself when a round produces nothing it did not already know, so loops in the data do no harm.`, 'rule') +
      c.run('Small steps, each with a name', `
> SQL and Cypher ask you to say everything at once. Datalog lets you build up to it.

You define a small rule, check that it does what you expect, and use it in the next rule, the way you split a long function into short ones that call each other. The style takes some getting used to, and it pays off when a query grows complicated.`) +
      c.run('Where Datalog lives', `
> It works on tables rather than on graphs as such, though walking graphs is what it does best.

Datalog is a cut-down form of the logic language Prolog, which you may have met at university. You will find it in databases such as Datomic, LogicBlox and CozoDB, and in LIquid, which LinkedIn built for its own graph. None of them is mainstream. The way of thinking is worth having all the same.`, '', 'full'),
    take: 'Datalog starts from facts and applies small named rules until nothing new appears. Rules can use other rules, and themselves, which makes recursion natural.'
  });

  S.push({
    key: 'order', title: 'Order only what you need', q: 'How can a phone app ask for exactly its screen, and nothing dangerous?', quick: false, view: [740, 480, 240, 170],
    html:
      c.run('A query language for people you cannot trust', `
> **GraphQL** lets a client list the fields it wants, and get back JSON in exactly that outline.

The other languages in this chapter are for you, asking your own database. GraphQL is for code running on somebody else's device, such as an app on a stranger's phone, asking your server for what it needs to draw one screen. It is meant for many small, quick requests, not for reports over all your data.

If the design changes and the screen needs one more field, the client adds a line to its request. The server stays as it is, as long as the field was already on offer.`) +
      c.rig('order') +
      c.run('It is weak on purpose', `
> An expensive query from a stranger could bring your service down, even by accident, so the language leaves the expensive things out.

There is no recursion, so a client cannot say "keep following this until it ends". There is no free-form search either. Clients can follow only the links, and use only the filters, that you wrote into the **GraphQL schema**. If you want to offer a search, you build it and publish it as a field.`) +
      c.run('It repeats itself on purpose', `
> GraphQL accepts a larger answer in exchange for one that is simple to draw.

If two ferries are based at Dunnage, the harbour's name and depth appear twice in the answer. Sending an ID instead would be smaller, but the client might then need a second trip to find out what the ID stands for.

None of that says anything about how you store the data. Your tables can stay fully normalised, with the server doing the joins as it builds the answer. The joins it will do are the ones you declared.`) +
      c.run('What it costs the server', `
> The freedom you give the client has to be paid for somewhere.

- **Translation.** Something must turn each request into calls to your real services, which often speak REST, or gRPC (another common way for one service to call another).
- **Permissions.** Deciding who may see which field is harder when clients choose the fields.
- **Rate limiting.** Ten requests may be tiny or enormous, so counting them tells you little.
- **Speed.** Fetching field by field can bring back the N+1 problem from [[objects]]. Open "How the engine ran it" in the inset and compare the number of lookups with the number needed when they are batched.`) +
      c.run('It is not a graph database', `
> Despite the name, GraphQL sits happily on top of tables, documents or graphs.

The answer looks like something from a document database, and the name says graph. It is neither. It is a way of asking, and it does not care what is underneath.`, '', 'full') +
      c.notice(`Habits from practice, beyond the chapter. Batch the lookups within one request, which is often called the DataLoader pattern. Put a limit on depth and on the total cost of a request. And if the only clients are your own apps, accept only queries you have registered in advance.`),
    take: 'GraphQL lets an untrusted client choose its fields and get JSON in the same shape. It leaves out recursion and free search deliberately, and passes work to the server: joins, permissions and limits.'
  });
})();
