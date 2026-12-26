# Site Visit

Fourteen small interactive websites that teach system design, plus a home page that links them. They are made for backend developers with about two years of experience who have never studied system design and have little time.

There is one site for each chapter of *Designing Data-Intensive Applications*. Each has working models to play with, short sections, quick checks and a cheat sheet. The home page keeps track of what you have started and suggests what to open next.

## Chapters

| No. | Topic | Site |
|---|---|---|
| 1 | Trade-Offs in Data Systems Architecture | [Counterweight](chapters/01-trade-offs/index.html) |
| 2 | Defining Nonfunctional Requirements | [Long Tail Noodles](chapters/02-nonfunctional-requirements/index.html) |
| 3 | Data Models and Query Languages | [Six Charts of One Sea](chapters/03-data-models/index.html) |
| 4 | Storage and Retrieval | [Core Log](chapters/04-storage-retrieval/index.html) |
| 5 | Encoding and Evolution | [Sorting Office No. 5](chapters/05-encoding-evolution/index.html) |
| 6 | Replication | [Same Page](chapters/06-replication/index.html) |
| 7 | Sharding | [Jarworks](chapters/07-sharding/index.html) |
| 8 | Transactions | [Interleaf Mysteries](chapters/08-transactions/index.html) |
| 9 | The Trouble with Distributed Systems | [Perhaps Hall](chapters/09-distributed-trouble/index.html) |
| 10 | Consistency and Consensus | [Hoot Moot](chapters/10-consistency-consensus/index.html) |
| 11 | Batch Processing | [Sorted by Morning](chapters/11-batch-processing/index.html) |
| 12 | Stream Processing | [Playhead](chapters/12-stream-processing/index.html) |
| 13 | A Philosophy of Streaming Systems | [Some Assembly Required](chapters/13-streaming-philosophy/index.html) |
| 14 | Doing the Right Thing | [You, Approximately](chapters/14-doing-the-right-thing/index.html) |

## Open it on your computer

Open `index.html` in a browser. There is nothing to install or build.

If your browser does not keep progress between pages opened as files, serve the folder instead and go to <http://localhost:8000>:

```
python -m http.server 8000
```

Fonts come from Google Fonts. Without a connection the pages use fonts already on your device.

## Put it on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, open **Settings**, then **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Choose your main branch and the **/ (root)** folder, then save.
5. After a minute or two the site is at `https://<your-username>.github.io/<repository>/`.

All links are relative, so it works under any repository name. Keep the empty `.nojekyll` file: it tells GitHub Pages to serve the files as they are. Do not publish the book itself. `.gitignore` already leaves out `references/` and PDF files.

## Layout

```
index.html          home page
home/
  home.css          home page styles
  data.js           list of sites, reading times and shorter routes
  art-1.js          pictures for sites 1 to 7
  art-2.js          pictures for sites 8 to 14
  home.js           progress, routes and movement
chapters/
  01-trade-offs/    one self-contained site per chapter
  ...
  14-doing-the-right-thing/
```

The sites are plain HTML, CSS and JavaScript and do not share code. Each one saves its progress in the browser's local storage, and also writes a short record under `ddia.progress.01` to `ddia.progress.14` that the home page reads. If you change the length of a chapter, update its times in `home/data.js`.

## Unofficial companion

This is an unofficial study companion to *Designing Data-Intensive Applications* (2nd ed.) by Martin Kleppmann and Chris Riccomini. All explanations, examples and artwork here are original. Read the book for the full treatment.
