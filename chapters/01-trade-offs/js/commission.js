/* The final commission: seven decisions, one hanging mobile, four very different clients. Plus the cheat sheet's words. */
(function () {
  'use strict';
  var CW = window.CW, h = CW.h, ex = CW.ex;

  var decisions = [
    { id: 'reports', name: 'Reports', o: ['On the live database', 'In a warehouse', 'In a lake and a warehouse'] },
    { id: 'fresh', name: 'Freshness', o: ['Copy every night', 'Stream what is urgent'] },
    { id: 'nodes', name: 'Machines', o: ['One, with backups', 'A few in one region', 'Some in each country'] },
    { id: 'shape', name: 'Code', o: ['One application', 'A handful of services', 'Dozens of services'] },
    { id: 'run', name: 'Run by', o: ['Us, on our own hardware', 'Us, on rented machines', 'Managed services'] },
    { id: 'copies', name: 'Searches', o: ['Ask the main database', 'Cache and search index'] },
    { id: 'keep', name: 'Personal data', o: ['Delete at once', 'Keep for a stated reason, then delete', 'Keep everything'] }];

  // Each option: [pull, reason]. Below zero is too light for this client, above zero is too heavy, zero hangs level.
  var clients = [
    { id: 'tern', name: 'Tern', what: 'Three people who built a booking page for 400 village halls.', facts: ['6 GB of data', 'Quiet, steady traffic', 'An hour of downtime at night is fine', 'One report a month'],
      need: { reports: 'One small report', fresh: 'Monthly is fine', nodes: '6 GB, relaxed', shape: 'Three people', run: 'Nobody on call', copies: '400 halls', keep: 'Names, phone numbers' },
      pull: {
        reports: [[0, 'One small report a month does no harm there.'], [1, 'It would work, but you would run a pipeline for one report.'], [2, 'Two more systems than Tern has reports.']],
        fresh: [[0, 'Nobody here is waiting for fresher figures.'], [2, 'A stream runs day and night for a monthly report.']],
        nodes: [[0, 'Small data, forgiving users. Test the backups.'], [1, 'A sound habit, but Tern can live with an hour off.'], [2, 'Nothing about village halls calls for it.']],
        shape: [[0, 'Three people can talk to each other.'], [1, 'More to deploy, and no team that is blocked.'], [2, 'More services than people. By a lot.']],
        run: [[2, 'Which of the three will swap disks?'], [1, 'Possible, but patches and backups eat evenings Tern does not have.'], [0, 'Small bill, no night shifts.']],
        copies: [[0, '400 halls. The database can search that itself.'], [1, 'Two copies to keep in step, and no speed anyone would notice.']],
        keep: [[-1, 'Then nobody can look up last week’s booking.'], [0, 'Keep bookings for the accounts, then delete.'], [2, 'Phone numbers from ten years ago help no one and could leak.']] } },
    { id: 'halyard', name: 'Halyard', what: 'An exchange where shipping firms trade container space. Trades must match in 40 millionths of a second.', facts: ['Steady load in office hours', 'Twelve experienced operations engineers', 'The regulator wants records for seven years', 'Odd trades must be spotted within a minute'],
      need: { reports: 'Never slow trading', fresh: 'Flag in a minute', nodes: 'No single failure', shape: 'Four teams', run: 'Every microsecond', copies: 'Busy screens', keep: 'Seven years, by law' },
      pull: {
        reports: [[-2, 'One heavy report and trades miss their deadline.'], [0, 'Trading is left alone, and the regulator gets its figures.'], [1, 'Trades are tidy rows. There is little raw material for a lake.']],
        fresh: [[-1, 'By morning the odd trade is old news. The rule says a minute.'], [0, 'Checks run as the trades happen.']],
        nodes: [[-2, 'One failure stops the market.'], [0, 'A standby close by can take over fast.'], [1, 'Distance adds milliseconds, and here even one is an age.']],
        shape: [[-1, 'Matching could be one program, but four teams would queue behind each other for reports and billing.'], [0, 'The fast part stays in one process, and the rest is split by team.'], [2, 'Every extra hop costs more than the whole time budget.']],
        run: [[0, 'Steady load, skilled people, and control down to the cable.'], [-1, 'Ordinary rented machines are shared with strangers, and you cannot tune what lies underneath.'], [-2, 'No provider promises 40 microseconds or will tune for you.']],
        copies: [[-1, 'All those screens would hammer the trading database.'], [0, 'Screens read copies while the record gets on with trading.']],
        keep: [[-2, 'The law says seven years.'], [0, 'Seven years, for a named reason, then gone.'], [1, 'After seven years it is only risk.']] } },
    { id: 'medlark', name: 'Medlark', what: 'Clinic appointments and patient records in three countries, each with a law that keeps records at home.', facts: ['25 engineers in four teams', 'No one who runs hardware', 'Clinics open every day', 'Weekly statistics for each health ministry'],
      need: { reports: 'Weekly statistics', fresh: 'Weekly is fine', nodes: 'Three home laws', shape: 'Four teams', run: 'No hardware staff', copies: 'Find a patient fast', keep: 'Health records' },
      pull: {
        reports: [[-2, 'A clinic would wait while a ministry counts.'], [0, 'One in each country, so the records stay at home.'], [1, 'More raw health data in more places, for weekly counts.']],
        fresh: [[0, 'Weekly figures can wait for a nightly copy.'], [1, 'Nothing here is urgent enough to need it.']],
        nodes: [[-2, 'It cannot stand in three countries, and clinics stop if it dies.'], [-1, 'Safe from failure, and still breaking two countries’ laws.'], [0, 'The law decides this one.']],
        shape: [[-1, 'Four teams in one release queue will wait a lot.'], [0, 'About one per team.'], [2, 'Every service multiplies by three countries.']],
        run: [[2, 'Three server rooms and nobody to look after them.'], [1, 'Workable, but all the patching falls on people hired to build clinic software.'], [0, 'Choose a provider with a site in each country, and check its audit reports.']],
        copies: [[-1, 'Receptionists search by half a name all day long.'], [0, 'Quick to search, and rebuilt from the record. Remember it when someone asks to be erased.']],
        keep: [[-2, 'Doctors need the history, and the law often sets a minimum.'], [0, 'Care needs it for a set time. Write the reason and the date down.'], [2, 'Few things do more harm in the wrong hands.']] } },
    { id: 'kettle', name: 'Big Kettle', what: 'A large online kitchen shop with 45 teams and one country of customers.', facts: ['Sale days bring 60 times normal traffic', 'Learns recommendations from clicks and photos', 'Card fraud every single day', 'Teams wait weeks for each release'],
      need: { reports: 'Reports, photos, clicks', fresh: 'Daily card fraud', nodes: '60 times on sale days', shape: '45 teams in a queue', run: 'Wild peaks', copies: 'Millions of searches', keep: 'Millions of shoppers' },
      pull: {
        reports: [[-2, 'The Monday report would meet the Monday shoppers.'], [-1, 'Good for reports, but photos and raw clicks need somewhere to go as well.'], [0, 'Data scientists read raw files, analysts read tidy tables.']],
        fresh: [[-1, 'A stolen card gets a full day of shopping.'], [0, 'Fraud in seconds, everything else in its own time.']],
        nodes: [[-2, 'It cannot take a sale day, and it cannot fail over.'], [0, 'Add some for the sale, give them back after.'], [1, 'One country of customers. Distance is not the problem.']],
        shape: [[-2, '45 teams in one queue. That is the problem they came with.'], [-1, 'Ten teams per service still wait for each other.'], [0, 'Each team ships when it is ready, and there are enough people to run it all.']],
        run: [[2, 'Hardware for sale day, idle for the rest of the year.'], [1, 'You can grow and shrink, but 45 teams all patching servers is a poor use of them.'], [0, 'Pay for the peak only while it lasts. Watch quotas and the bill.']],
        copies: [[-2, 'Millions of free-text searches would sink the main database.'], [0, 'Search and caches take the load, and the record stays calm.']],
        keep: [[-1, 'Returns and refunds need the order for a while.'], [0, 'Orders for the accounts, clicks for a season, then delete.'], [2, 'A leak would touch millions. Much of it was never used.']] } }];
  CW.commissionData = { decisions: decisions, clients: clients };

  ex.commission = function (host, ctx) {
    var ci = 0, pick = {}, loose = false, needs = {}, tags = {}, solved = {};
    var stage = CW.frame(host, { title: 'Seven beams for one client', tryIt: 'Read what the client needs, choose an answer for each beam, and let go. A beam that drops on your side is too much for them. One that rises is too little.',
      reset: function () { load(ci); } });
    var who = CW.seg('Client', clients.map(function (c, i) { return [i, c.name]; }), 0, function (v) { load(Number(v)); });
    var brief = h('div.client'), box = h('div.com-m'), form = h('div.com-form'), res = CW.live();
    var go = CW.button('Let go', function () { loose = true; score(); CW.hand(res); }, 'main');
    go.style.scrollMarginTop = '84px';
    stage.appendChild(who); stage.appendChild(brief);
    stage.appendChild(h('div.com', null, h('div.com-side', null, form, h('div.row', null, go), res), h('div.com-hang', null, box)));
    decisions.forEach(function (d, i) {
      needs[d.id] = CW.plate('', { color: 'white' });
      tags[d.id] = CW.plate('', { color: 'bare', shape: ['tab', 'fin', 'leaf'][i % 3] });
    });
    var m = new CW.Mobile(box, {
      slack: 40,
      build: function (w) {
        var cols = w < 640 ? 1 : 2, cw = w / cols, per = cols === 1 ? 7 : 4, pw = Math.min(176, cw / 2 - 12), arm = cw / 2 - pw / 2 - 5, roots = [];
        for (var c = 0; c < cols; c++) {
          var below = null, list = decisions.slice(c * per, (c + 1) * per);
          for (var j = list.length - 1; j >= 0; j--) {
            var d = list[j], v = pick[d.id], p = v === undefined ? 0 : clients[ci].pull[d.id][v][0], arms = [
              { x: -arm, node: { kind: 'plate', id: 'n' + d.id, el: needs[d.id], mass: 3, drop: 12, w: pw } },
              { x: arm, node: { kind: 'plate', id: 'c' + d.id, el: tags[d.id], mass: 3 + (loose ? p : 0), drop: 12, w: pw } }];
            if (below) { arms.push({ x: 0, node: below }); }
            below = { kind: 'beam', id: 'b' + d.id, drop: j ? (arm > 130 ? 144 : 124) : 26 + c * 34, unit: 7, max: arm > 130 ? 9 : 13, bow: arm > 130 ? 0.0005 : 0.001, arms: arms };
          }
          roots.push({ x: cw * (c + 0.5), y: 0, node: below });
        }
        return roots;
      }
    });
    function load(i) {
      ci = i; pick = {}; loose = false;
      who.set(i, true);
      var c = clients[ci];
      CW.clear(brief);
      brief.appendChild(h('p', null, h('b', null, c.name + '. '), c.what));
      brief.appendChild(h('ul', null, c.facts.map(function (f) { return h('li', null, f); })));
      CW.clear(form);
      decisions.forEach(function (d) {
        var s = CW.seg(d.name, d.o.map(function (o, k) { return [k, o]; }), -1, function (v) { pick[d.id] = Number(v); paint(); if (loose) { score(d.id); } });
        s.querySelector('.seg-b').tabIndex = 0;
        s.querySelector('.ctl-label').appendChild(h('i.tilt', { 'aria-hidden': 'true', 'data-tilt': d.id }));
        s.appendChild(h('p.com-why', { 'data-why': d.id }));
        form.appendChild(s);
      });
      paint();
      CW.say(res, '<p>Seven choices to make. There is no timer.</p>');
    }
    function paint() {
      decisions.forEach(function (d) {
        var v = pick[d.id], p = v === undefined ? 0 : clients[ci].pull[d.id][v][0];
        needs[d.id].firstChild.innerHTML = '<small>' + d.name + '</small>' + clients[ci].need[d.id];
        tags[d.id].firstChild.textContent = v === undefined ? 'Not chosen' : d.o[v];
        tags[d.id].className = tags[d.id].className.replace(/ (bare|yellow|red|blue)\b/g, '') + ' ' + (v === undefined ? 'bare' : !loose ? 'blue' : p === 0 ? 'yellow' : 'red');
      });
      m.layout();
      var n = Object.keys(pick).length;
      go.disabled = n < decisions.length || loose;
      go.textContent = loose ? 'Hanging free' : n < decisions.length ? 'Let go (' + n + ' of 7 chosen)' : 'Let go';
    }
    function score(only) {
      paint();
      var level = 0;
      decisions.forEach(function (d) {
        var x = clients[ci].pull[d.id][pick[d.id]], el = form.querySelector('[data-why="' + d.id + '"]');
        if (x[0] === 0) { level++; }
        el.innerHTML = '<b>' + (x[0] === 0 ? 'Level.' : x[0] > 0 ? 'Too much.' : 'Too little.') + '</b> ' + x[1];
        el.dataset.tone = x[0] === 0 ? 'good' : 'bad';
        var tilt = form.querySelector('[data-tilt="' + d.id + '"]');
        tilt.className = 'tilt on ' + el.dataset.tone;
        tilt.style.transform = 'rotate(' + x[0] * 9 + 'deg)';
      });
      var note = '';
      if (pick.shape === 2 && pick.nodes === 0) { note += ' Also, dozens of services on one machine all fall over together.'; }
      if (pick.nodes === 2 && pick.run === 0) { note += ' Also, your own hardware in each country means a server room in each country.'; }
      if (pick.copies === 1 && pick.keep === 0) { note += ' Also, deleting at once has to reach the cache and the search index.'; }
      if (level === 7) {
        solved[clients[ci].id] = 1;
        ctx.finish();
        var rest = clients.filter(function (c) { return !solved[c.id]; });
        CW.say(res, '<p><strong>The whole mobile hangs level for ' + clients[ci].name + '.</strong> ' + (rest.length ? 'Now give ' + rest[0].name + ' exactly the same design in your head. Which beams would drop?' : 'All four clients served, with four different designs.') + '</p>', 'good');
        if (rest.length) { res.appendChild(CW.button('Take on ' + rest[0].name, function () { load(clients.indexOf(rest[0])); who.scrollIntoView({ block: 'center' }); })); }
      } else {
        CW.say(res, '<p><strong>' + level + ' of 7 beams are level.</strong> Read the notes on the ones that tip and change your choice. The mobile moves as you do.' + note + '</p>', 'bad');
      }
      if (!only) { (box.offsetTop > form.offsetTop + 200 ? go : box).scrollIntoView({ block: box.offsetTop > form.offsetTop + 200 ? 'start' : 'nearest', behavior: CW.still.matches ? 'auto' : 'smooth' }); }
    }
    load(0);
  };

  CW.cheat = {
    beams: [
      ['What kind of work?', 'Live (OLTP)', ['A few rows, found by key', 'The present', 'Queries fixed in code', 'People waiting at screens'], 'Analytical (OLAP)', ['Millions of rows, summed up', 'The history', 'Any question, any time', 'Analysts and models']],
      ['Where do reports run?', 'On the live database', ['Small data, few reports', 'One system to look after'], 'On a copy', ['Reports would slow users', 'Data sits in many systems', 'Slightly old answers are fine']],
      ['Tidy or raw?', 'Warehouse', ['Business reports in SQL', 'Everyone agrees on the tables'], 'Lake', ['Text, photos, sensor data', 'Future questions unknown', 'Machine learning']],
      ['One machine or many?', 'One', ['The data fits', 'A short outage is bearable', 'You like simple'], 'Many', ['Must survive a failure', 'Users far apart, or laws', 'Load that jumps about']],
      ['Own or rent?', 'Own', ['Steady load', 'A team that knows how', 'Special needs, full control'], 'Rent', ['Spiky load', 'Skills you do not have', 'Routine, not your speciality']],
      ['How many services?', 'One application', ['One or two teams', 'Design still changing'], 'Several services', ['Teams block each other', 'Parts need different hardware']]],
    lists: [
      ['The five blocks', ['<b>Database</b>: keep it. <b>Cache</b>: remember a costly answer.', '<b>Search index</b>: find by words and filters.', '<b>Stream</b> and <b>batch</b>: work on events now, or on a pile later.', 'App servers stay stateless; the blocks do the remembering.']],
      ['Record or copy?', ['The <b>system of record</b> gets each fact first and wins every argument.', '<b>Derived data</b> can be rebuilt: caches, indexes, summaries, models.', 'It depends on how you use the tool, not on the tool.', 'Every copy needs a way to hear about changes.']],
      ['Words for moving data', ['<b>ETL</b>: tidy, then load. <b>ELT</b>: load, then tidy.', '<b>Reverse ETL</b>: results go back to the live app.', '<b>HTAP</b>: one system for both kinds of work; no substitute for a warehouse.', '<b>Stream</b>: act in seconds. <b>Batch</b>: act on a schedule.']],
      ['Reasons for many machines', ['Users apart; services calling services', 'Failure: <b>fault tolerance</b>', 'Size: <b>scalability</b>', 'Distance: <b>latency</b>', 'Uneven load: <b>elasticity</b>', 'Law: <b>data residency</b>', 'Special hardware', 'Clean, cheap power']],
      ['What the network does to you', ['No reply means you <b>do not know</b>.', 'Retry only what is harmless to repeat (<b>idempotent</b>).', 'More machines can be slower.', 'Trace a request to find the slow part.', 'Agreement between databases is your code’s job.']],
      ['Before you rent', ['You gain speed, elasticity and a specialist’s skill.', 'You give up fixing, tuning and looking inside.', 'Ask what leaving would cost. A shared API makes it cheaper.', 'Security, cost and diagnosis are still your job.']],
      ['Services', ['One job, one API, one team, one database each.', 'You buy independent releases.', 'You pay with testing, upkeep and APIs that are hard to change.']],
      ['Functions', ['Pay only while your code runs.', 'Short, bursty, stateless work.', 'Mind the time limit and the cold start.']],
      ['Cloud native in four lines', ['Local disks are caches; machines are disposable.', 'The truth sits in object storage.', 'Storage and compute grow separately.', 'You share hardware, so isolation matters.']],
      ['Operations after the move', ['Gone: dead disks and system patches.', 'Changed: capacity turns into budget, slow turns into expensive, limits turn into quotas.', 'Still yours: security, joining services, watching, finding the cause.']],
      ['Supercomputer or online service?', ['A supercomputer may stop, repair and resume from its last saved state.', 'An online service has to keep answering while parts of it are broken.', 'Trusted colleagues can share memory; strangers need walls.']],
      ['Data about people', ['Collect for a stated reason, then delete.', 'Delete at the source first, then rebuild the copies.', 'Logs, backups and models make erasure hard.', 'Leaks, fines and court orders belong in the cost.']],
      ['Five questions for any design review', ['Who reads this, how much at a time, and how fresh must it be?', 'Which copy is the record, and how do the others hear about changes?', 'What breaks if this machine disappears right now?', 'Could one machine do it? What did we measure?', 'Who gets woken up, and what can they do about it?'], true]]
  };
})();
