(function () {
  'use strict';
  const C = window.Comic, L = window.Logic, T = window.Toon, { cap, cast, panel, lab, bonus, check, seg, slider, table, q, qa, on, esc } = C;

  C.story({
    id: 'truths', title: 'Two truths', about: 'Write conflicts, and why “last write wins” is a coin toss', ground: 'coral', art: 'ice', min: 8, quick: 4,
    ask: 'Two people changed the same thing on two leaders. Whose change counts?', sfx: 'CRASH', tilt: 5,
    cast: [{ who: 'pim', leader: true, mood: 'cross' }, { who: 'quill', leader: true, mood: 'cross' }],
    test: ['conf.a', 'conf.b', 'letter.conf'],
    moral: 'Writes are concurrent when neither knew about the other. Avoid conflicts if you can send each record to one leader. Last write wins is simple and silently throws data away. Keeping both versions loses nothing but hands you the merging.',
    html: () =>
      panel({ w: 4, bg: 'blush', cap: 'Dinner starts at six. Mina changes it to seven on her leader.', cast: [{ who: 'mina', say: 'Seven suits everyone.' }] }) +
      panel({ w: 4, bg: 'leaf', cap: 'At about that time, Teo changes it to five on his.', cast: [{ who: 'teo', say: 'Five, before it gets dark.' }] }) +
      panel({ w: 4, bg: 'lemon', cap: 'Both leaders said “saved”. Then their messages crossed.', cast: [{ who: 'pim', leader: true, mood: 'shock', say: 'Five?' }, { who: 'quill', leader: true, mood: 'shock', say: 'Seven?' }] }) +
      panel({ w: 12, h: 'Concurrent means unaware', html: '<div class="cols"><p>Two writes are <dfn>concurrent</dfn> when neither one knew about the other when it was made. The clock does not matter. Two edits made hours apart on two offline phones are concurrent, because no news travelled between them.</p><p>If Teo had already seen seven and then chose five, there would be no conflict. He would have replaced it on purpose.</p><p>With a single leader this conflict does not come up. That leader handles one write after the other, so the second one simply changes what the first one left behind.</p></div>' }) +
      lab({ play: 'lww', h: 'Direct the strip: whose dinner time?', t: 'Move the two messages. Set Quill’s clock fast or slow. Watch for the case where Teo saw Mina’s change, deliberately replaced it, and still lost.', see: 'Under “latest timestamp wins”, one person’s confirmed write disappears without an error. Which person depends on whose clock runs fast.' }) +
      panel({ w: 7, h: 'Last write wins', html: '<p><dfn>Last write wins</dfn> (LWW) puts a timestamp on each write and keeps the highest. On an exact tie, any fixed rule will do, such as keeping the smaller value. Every copy applies the same rule, so every copy ends up the same. It takes no effort at all, and that is why it is so common.</p><p>The name is flattering. For concurrent writes there is no “last”, so the winner is close to random. What LWW really does is <b>keep one of the writes and throw the others away without telling anybody</b>, although each of them had been confirmed to its user.</p><p>It also trusts clocks. If one node’s clock runs ahead, its writes keep beating newer ones from everyone else. A <dfn>logical clock</dfn>, which counts events and ignores the time of day, fixes that part. It does not bring back the lost writes.</p>' }) +
      panel({ w: 5, bg: 'leaf', h: 'When LWW is fine', cast: [{ who: 'tock', mood: 'smug', say: 'New key for every row. Nothing to fight over.' }], html: '<p>If you only ever insert records under unique keys and never edit them, nothing can be overwritten. Sensor readings and log lines are like that.</p><p>If you edit records, or if two leaders may insert the same key, ask whether losing a write now and then is acceptable. For “last seen online”, sure. For an address, no.</p>' }) +
      check('conf.a') +
      panel({ w: 6, bg: 'ice', h: 'Better: do not have the fight', html: '<p><dfn>Conflict avoidance</dfn> gives every record an address. A potluck in Osaka belongs to the Osaka leader, and all changes to it go there, whoever makes them. Different records can live in different places, but for any single one there is only one leader, so there is nobody to disagree with.</p><p>The weak spot is moving day. If Osaka goes down, or a user moves to Quito and wants their data close by, the record needs a new address. During the move, one write may still go to the old address and the next one to the new. And a phone without a signal cannot use an address at all. It has to write to itself.</p><p>Ids can be shared out in advance too. Let one leader hand out only even numbers and the other only odd ones, and they never pick the same.</p>' }) +
      panel({ w: 6, bg: 'lemon', h: 'Or keep both', html: '<p>When two branches change the same line, Git stops and asks you. A database cannot stop replicating until somebody has time. So some keep every concurrent value. These are called <dfn>siblings</dfn>. A later read can get all of them, and your code or your user writes back one merged answer. CouchDB works roughly like this: it shows one of the versions, the same one everywhere, and lists the others if you ask.</p><p>Nothing is lost. But look at what became of a simple dinner time:</p><ul><li><b>For the developer,</b> “time” is now a list. It nearly always has one entry, and every line of code that reads it must be ready for two.</li><li><b>For the user,</b> there is a screen asking “seven or five?”. Somebody had to design it, and Mina may not know what it wants from her.</li><li><b>For the clever script</b> that answers without asking anybody, there are two ways to go wrong. A sloppy rule brings back things that were deleted, as the next story shows. And two copies of the script can settle the same conflict differently. Try that one below.</li></ul>' }) +
      lab({ play: 'resolve', h: 'Two clean-up scripts', full: 'conflicts caused by resolving conflicts, and conflicts between separate rows', t: 'Mina asked for 40 chairs and Teo for 61, at the same time. A script on each leader settles it. Choose the rule both scripts use, and let them run and sync a few times.', see: 'The scripts run on two leaders at once, so their answers are concurrent writes too. The clean-up only ends when both are certain to write the same thing.' }) +
      panel({ w: 5, bg: 'blush', h: 'Conflicts that hide', full: 'conflicts caused by resolving conflicts, and conflicts between separate rows', html: '<p>Two values in one field are easy to spot. Now think of the barn’s fuse. Every appliance people bring is a new row with its own key, so no two writes ever touch the same record. The rule “no more than 3,000 watts in total” can still be broken.</p><p>“Check first, then insert” does not save you. Both checks can run before either row is visible to the other, and both will say there is room. Double bookings happen in the same way.</p><p>There is no quick fix here. The later chapters about transactions and about consistency deal with it properly. For now, learn to recognise it: <b>a rule about several rows can be broken without any single row being in conflict.</b></p>' }) +
      lab({ play: 'fuse', w: 7, h: 'One fuse, two cooks', full: 'conflicts caused by resolving conflicts, and conflicts between separate rows', t: 'The fuse blows above 3,000 watts, and the lights already use 700. Choose what Mina and Teo plug in at the same moment, and how many leaders there are.', see: 'Both leaders did the sum, and both sums were right for what they could see.' }) +
      check('conf.b')
  });

  C.play.lww = function (root) {
    const hr = (x) => (x > 0 ? x.toFixed(1) + ' s fast' : x < 0 ? (-x).toFixed(1) + ' s slow' : 'exactly right');
    C.director(root, {
      label: 'Two leaders each take a write and exchange them', T: 10, scale: 0.5, unit: 'seconds', fmt: (k, v) => hr(v / 2),
      lanes: [{ who: 'pim', leader: true, name: 'Pim, for Mina' }, { who: 'quill', leader: true, name: 'Quill, for Teo' }],
      events: [{ id: 'm', from: 0, to: 1, s: 2.4, a: 5.4, min: 0, drag: 'move', label: 'seven', lp: 0.3, aria: 'Mina’s change reaches Quill' }, { id: 't', from: 1, to: 0, s: 3.4, a: 6.4, min: 0, drag: 'move', label: 'five', lp: 0.3, aria: 'Teo’s change reaches Pim' }],
      state: { how: 'lww', skew: 0 },
      controls: (s) => '<div class="ctl"><b>What the database does</b>' + seg('how', [['lww', 'Latest timestamp wins'], ['both', 'Keep both'], ['home', 'One home leader (Pim)']], s.how, 'Strategy') + '</div>' + slider('skew', 'Quill’s clock is', -8, 8, 1, 0, 'exactly right'),
      evaluate: (e, s) => {
        const teoSaw = e.t.s >= e.m.a, minaSaw = e.m.s >= e.t.a, conc = !teoSaw && !minaSaw; const tm = e.m.s, tt = e.t.s + s.skew;
        const lwwTeo = tt > tm || (tt === tm && 'five' < 'seven'); let final, lost = null, v;
        const later = teoSaw ? 'teo' : minaSaw ? 'mina' : null;
        if (s.how === 'home') { const atPim = e.t.s + 0.6; final = atPim > e.m.s ? 'five' : 'seven'; v = { tone: 'good', title: 'No conflict.', text: 'Teo’s change also goes to Pim, who handles the two one after the other. The later one replaces the earlier one, and nobody is surprised.' }; }
        else if (s.how === 'both') { if (conc) { final = 'both'; v = { tone: 'meh', title: 'Both survive as siblings.', text: 'Nothing was thrown away. Somebody still has to choose.' }; } else { final = teoSaw ? 'five' : 'seven'; v = { tone: 'good', title: 'No conflict.', text: (teoSaw ? 'Teo had seen seven' : 'Mina had seen five') + ' and replaced it on purpose, so the newer value simply wins.' }; } }
        else { final = lwwTeo ? 'five' : 'seven'; lost = lwwTeo ? 'mina' : 'teo'; const wrong = later && later === lost; v = wrong ? { tone: 'bad', title: 'The newer write lost.', text: T.name(later) + ' saw the other change and replaced it. ' + (later === 'teo' ? 'Quill’s slow clock gave it an older timestamp, so it was ignored.' : 'Quill’s fast clock had given the old value a timestamp from the future.') } : later ? { tone: 'good', title: 'Correct.', text: T.name(later) + ' saw the other change and replaced it, and the clocks agreed.' } : { tone: 'bad', title: T.name(lost) + '’s change vanished.', text: 'Both were told “saved”. ' + (Math.abs(s.skew) > 0.5 ? 'The clocks decided, and one of them is wrong.' : 'The winner was ' + (Math.abs(tt - tm) * 0.5).toFixed(1) + ' seconds later, which nobody can see or cares about.') }; }
        const show = final === 'both' ? 'Seven, or maybe five.' : 'Dinner is at ' + final + '.';
        const P = [{ bg: 'blush', cap: conc || teoSaw ? 'Mina sets seven.' : 'Mina sees five, then sets seven.', cast: [{ who: 'mina', say: 'Seven!' }] }, { bg: 'leaf', cap: teoSaw ? 'Teo sees seven, then sets five.' : 'Teo sets five.', cast: [{ who: 'teo', say: 'Five!' }] }, { bg: 'ice', cap: s.how === 'home' ? 'Pim decides the order.' : 'After syncing, both leaders say:', cast: s.how === 'home' ? [{ who: 'pim', leader: true, mood: 'talk', say: show }] : [{ who: 'pim', leader: true, mood: final === 'both' ? 'worry' : 'talk', say: show }, { who: 'quill', leader: true, mood: final === 'both' ? 'worry' : 'talk' }] },
          final === 'both' ? { bg: 'lemon', cap: 'Someone has to pick.', cast: [{ who: 'ana', mood: 'cross', say: 'Which is it?' }] } : lost && v.tone === 'bad' ? { bg: 'lemon', cap: 'Nobody told ' + T.name(lost) + '.', cast: [{ who: lost, mood: 'shock', say: 'But it said saved!' }] } : { bg: 'lemon', cap: 'Everybody turns up on time.', cast: [{ who: 'ana', say: 'See you at ' + final + '.' }] }];
        return { panels: P, verdict: v, key: [final, lost, conc, teoSaw, s.how, s.skew, v.text].join(), segs: [{ lane: 0, t0: e.m.s, t1: 10, k: 'new' }, { lane: 1, t0: e.t.s, t1: 10, k: 'alt' }].concat(s.how === 'home' ? [] : [{ lane: 0, t0: e.t.a, t1: 10, k: final === 'five' ? 'alt' : 'new' }, { lane: 1, t0: e.m.a, t1: 10, k: final === 'seven' ? 'new' : 'alt' }]) };
      }
    });
  };

  C.play.resolve = function (root) {
    let how = 'avg', a, b, n; const start = () => { a = 40; b = 61; n = 0; };
    root.innerHTML = '<div class="ctl"><b>Both scripts</b>' + seg('how', [['avg', 'take the average'], ['mine', 'prefer the value written here'], ['max', 'take the larger number']], how, 'Clean-up rule') + '</div><div class="two"><div class="ctl"><b data-la></b><div class="bigt" data-a></div></div><div class="ctl"><b data-lb></b><div class="bigt" data-b></div></div></div><div class="row"><button class="btn hot" data-go>Run both scripts, then sync</button></div><p class="verdict" role="status"></p>';
    const draw = () => {
      const same = n > 0 && a === b; q('[data-a]', root).textContent = a + ' chairs'; q('[data-b]', root).textContent = b + ' chairs'; q('[data-la]', root).textContent = n ? 'Pim’s script wrote' : 'Written on Pim, by Mina'; q('[data-lb]', root).textContent = n ? 'Quill’s script wrote' : 'Written on Quill, by Teo';
      qa('.bigt', root).forEach((x) => { x.className = 'bigt ' + (same ? 'good' : 'bad'); }); const v = q('.verdict', root); v.className = 'verdict ' + (same ? 'good' : n ? 'bad' : 'meh');
      v.innerHTML = !n ? 'Two siblings, on both leaders. Run the scripts.' : same ? '<b>Both wrote ' + a + '.</b> Two equal answers are no conflict, so it is over after one round.' : '<b>Round ' + n + ', and still in conflict.</b> ' + (how === 'avg' ? 'The middle is ' + (a + b) / 2 + '. Pim’s version of the script rounds up and Quill’s rounds down, so there are two new siblings.' : 'Each script chose its own side. Nothing has changed.') + (n > 2 ? ' This will go on for ever.' : '');
      q('[data-go]', root).disabled = same || n > 2;
    };
    on(root, 'click', '[data-go]', () => { [a, b] = L.tidy(how, a, b); n++; draw(); });
    on(root, 'click', '[data-seg]', (x) => { how = x.dataset.v; qa('[data-seg]', root).forEach((y) => y.setAttribute('aria-pressed', y === x)); start(); draw(); });
    start(); draw();
  };

  C.play.fuse = function (root) {
    const A = [['slow cooker', 250], ['blender', 800], ['hot plate', 1500], ['kettle', 2000]], s = { m: 3, t: 2, lead: 'two' }, w = (x) => x.toLocaleString('en-US') + ' W', opt = A.map((x, i) => [i, x[0] + ', ' + w(x[1])]);
    root.innerHTML = '<div class="ctl"><b>Mina plugs in</b>' + seg('m', opt, s.m, 'Mina’s appliance') + '</div><div class="ctl"><b>Teo plugs in, at the same moment</b>' + seg('t', opt, s.t, 'Teo’s appliance') + '</div><div class="ctl"><b>Leaders</b>' + seg('lead', [['two', 'Two, one each'], ['one', 'One for both']], s.lead, 'Leaders') + '</div><div class="ctl"><b class="sum"></b><div class="bar-h"><i></i></div></div><p class="verdict" role="status"></p>';
    const draw = () => {
      const r = L.fuse(700, 3000, A[s.m][1], A[s.t][1], s.lead === 'one'), v = q('.verdict', root); q('.sum', root).textContent = 'On the fuse: ' + w(r.total) + ' of 3,000 W'; q('.bar-h', root).className = 'bar-h' + (r.total > 3000 ? ' bad' : ''); q('.bar-h i', root).style.transform = 'scaleX(' + Math.min(1, r.total / 3000) + ')';
      v.className = 'verdict ' + (r.blown ? 'bad' : 'good');
      v.innerHTML = r.blown ? '<b>The barn goes dark.</b> Pim checked: 700 plus ' + w(A[s.m][1]) + ' is fine. Quill checked: 700 plus ' + w(A[s.t][1]) + ' is fine. Nobody added up all three. The rows have different keys, so no field-by-field merge will notice.' : r.refused ? '<b>Teo is refused.</b> The single leader inserted Mina’s row first, and then checked Teo’s against it. This works only if the check and the insert happen as one step.' : '<b>The lights stay on.</b> Together they stay under the limit' + (s.lead === 'two' ? ', so it did no harm that neither leader knew about the other.' : '.');
    };
    on(root, 'click', '[data-seg]', (x) => { const k = x.dataset.seg; s[k] = k === 'lead' ? x.dataset.v : +x.dataset.v; qa('[data-seg="' + k + '"]', root).forEach((y) => y.setAttribute('aria-pressed', y === x)); draw(); });
    draw();
  };

  Object.assign(C.bank, {
    'conf.a': { c: 'conf', at: 'lab-lww', q: 'Two people edit the same note on two offline laptops, one on Monday and one on Wednesday. They sync on Friday. Are the edits concurrent?', o: [
      ['No, Monday comes before Wednesday', false, 'The calendar is no help here. Wednesday’s editor had never seen Monday’s change.'],
      ['Yes, neither knew about the other', true, 'Concurrency is about knowledge. Until Friday, no information travelled between them.'],
      ['Only if they changed the same word', false, 'That decides how hard the merge is. The edits are concurrent either way.']] },
    'conf.b': { c: 'conf', at: 'lab-lww', q: 'A store uses last write wins. Support says that customers’ address changes sometimes disappear, and no errors are logged. Why?', o: [
      ['LWW dropped the write with the older timestamp', true, 'That is LWW working as designed. It confirms every write and silently keeps one.'],
      ['The replicas have not converged yet', false, 'LWW converges quickly. That is the trouble: every copy agreed to forget the address.'],
      ['The database must have a bug', false, 'It did what it promises. The method simply does not report what it throws away.']] }
  });
})();
