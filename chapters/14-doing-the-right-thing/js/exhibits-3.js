/* Exhibits for the dots, the yes, and the dial. */
(function () {
  'use strict';
  const A = window.App, M = window.Models, el = A.el, svg = A.svg, X = A.exhibits, Notes = A.Notes, fit = A.fit, txt = A.txt, foot = A.foot, bar = A.bar;
  const quiet = (label, fn) => A.button(label, fn, 'btn quiet');
  const fig = (big, small) => el('div', {}, el('b', { text: big }), el('span', { text: small }));
  A.fig = fig; A.quiet = quiet;

  /* ================= The dots: a week of pings ================= */
  X.dots = function (sheet) {
    const EVERY = [0.5, 1, 4, 6, 12, 24], ESAY = ['every half hour', 'every hour', 'every 4 hours', 'every 6 hours', 'every 12 hours', 'once a day'];
    const BLUR = [0, 8, 25, 50], BSAY = ['exact', 'to the street', 'to the district', 'to half the town'];
    let e = 0, b = 0, keep = 7, pings = [], d = {};
    const place = {}; M.PLACES.forEach(p => { place[p.id] = p; });
    const box = el('div', { cls: 'plot-box' }), list = el('ul', { cls: 'claims' }), say = A.live(), need = el('p', { cls: 'need' });
    /* key, place, subject when unknown, map label, claim, evidence, other reading */
    const CLAIMS = [
      ['home', 'home', 'Home', 'home', 'Lives in Quarry Lane', q => q.n + ' of the dots from the small hours are there.', 'Or he looks after somebody at night.'],
      ['work', 'work', 'Work', 'work', 'Works at the print works', q => q.n + ' dots there on weekday mornings.', 'Or he teaches there, or repairs the machines.'],
      ['health', 'clinic', 'Health', 'clinic', 'Has a kidney condition', q => 'At the kidney clinic on ' + q.days + ' separate days.', 'Or he drives his neighbour.'],
      ['faith', 'faith', 'Belief', 'faith', 'Religious', () => 'At a meeting house on Sunday morning.', 'Or he was mending the roof.'],
      ['partner', 'friend', 'Love life', 'partner', 'In a relationship', () => 'Friday night was spent in Mill Row.', 'Or on his brother\'s sofa.'],
      ['child', 'school', 'Family', 'child', 'Has a small child', q => 'At the nursery on ' + q.days + ' days.', 'Or he is the caretaker.']
    ];
    const pic = fit(box, w => Math.round(Math.min(520, w * (w < 480 ? 0.92 : 0.74))), (s, w, h) => {
      const x = v => v / 100 * w, y = v => v / 100 * h;
      s.append(svg('path', { cls: 'river', d: 'M' + x(-2) + ' ' + y(36) + 'C' + x(24) + ' ' + y(26) + ' ' + x(38) + ' ' + y(44) + ' ' + x(58) + ' ' + y(46) + 'S' + x(84) + ' ' + y(60) + ' ' + x(102) + ' ' + y(54) }));
      const road = pts => svg('path', { cls: 'road', d: pts.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('') });
      s.append(road([[16, 74], [30, 52], [45, 18], [80, 26]]), road([[16, 74], [36, 86], [60, 70], [88, 80]]), road([[60, 70], [66, 48], [80, 26]]), road([[30, 52], [66, 48], [102, 38]]), road([[45, 18], [40, -2]]), road([[88, 80], [94, 102]]), road([[36, 86], [32, 102]]));
      if (BLUR[b]) {
        const n = {}; pings.forEach(p => { const k = p.x + '|' + p.y; n[k] = (n[k] || 0) + 1; });
        const g = BLUR[b], top = Math.max(1, ...Object.values(n));
        Object.keys(n).forEach(k => { const [px, py] = k.split('|').map(Number); s.append(svg('rect', { cls: 'cell', x: x(px - g / 2) + 1, y: y(py - g / 2) + 1, width: x(g) - 2, height: y(g) - 2, 'fill-opacity': (0.18 + 0.6 * n[k] / top).toFixed(2) })); });
      } else pings.forEach(p => s.append(svg('circle', { cls: 'ping', cx: x(p.x), cy: y(p.y), r: 4.5 })));
      CLAIMS.forEach(c => {
        if (!d[c[0]]) return;
        const p = place[c[1]], right = p.x > 74;
        s.append(svg('circle', { cls: 'ring', cx: x(p.x), cy: y(p.y), r: 17 }), txt(x(p.x) + (right ? -27 : 27), y(p.y) + 5, c[3], { cls: 'tag-t halo', 'text-anchor': right ? 'end' : 'start' }));
      });
    });
    function paint() {
      pings = M.pings(EVERY[e], BLUR[b], keep); d = M.deduce(pings, BLUR[b]); pic.redraw();
      let n = 0;
      list.replaceChildren(...CLAIMS.map(c => {
        const q = d[c[0]];
        if (!q) return el('li', { cls: 'gone' }, el('b', { text: c[2] }), el('span', { text: 'Cannot tell from this.' }));
        n++;
        return el('li', {}, el('b', { text: c[4] }), el('span', { text: c[5](q) }), el('i', { text: c[6] }));
      }));
      need.className = 'need ' + (d.feature ? 'ok' : 'no');
      need.textContent = d.feature ? 'Bus planner: works. It knows which side of town is busy at each part of a weekday.' : 'Bus planner: broken. It no longer has a dot in enough parts of a weekday.';
      say.textContent = pings.length + ' dots. ' + (n === 0 && d.feature ? 'No claims left, and the planner still runs. The feature never needed a biography.' : n === 0 ? 'No claims left, and no feature either. Less data is only better when it still does the job.' : 'The script makes ' + A.plural(n, 'claim') + ' about one man, from times and places alone.');
    }
    const s1 = A.slider({ label: 'His phone reports', min: 0, max: 5, value: 0, show: v => ESAY[v], note: 'Phone reports', input: v => { e = v; paint(); } });
    const s2 = A.slider({ label: 'Position is stored', min: 0, max: 3, value: 0, show: v => BSAY[v], note: 'Position stored', input: v => { b = v; paint(); } });
    const s3 = A.slider({ label: 'Dots are kept for', min: 1, max: 7, value: 7, show: v => A.plural(v, 'day'), note: 'Dots kept', input: v => { keep = v; paint(); } });
    sheet.append(box, s1.node, s2.node, s3.node, need, say, list, foot(quiet('Reset', () => { e = b = 0; keep = 7; s1.set(0); s2.set(0); s3.set(7); paint(); })));
    paint();
  };

  /* ================= The dots: say it with the other word ================= */
  X.words = function (sheet) {
    const SAY = [
      ['Marketing would like last year\'s data joined with the data we bought in.', 'about'],
      ['Ask the interns to play with the customer data and see what turns up.', 'about'],
      ['The onboarding form is too short. We are missing out on data.', 'about'],
      ['The rainfall data arrives every hour from forty weather stations.', 'none']
    ];
    let at = 0;
    const input = el('textarea', { id: 'said-at-work', rows: 3, maxlength: 240, spellcheck: 'false' }), out = el('blockquote', { cls: 'swapped', 'aria-live': 'polite' }), say = A.live();
    const swap = t => t.split(/(data)/i).map(p => (/^data$/i.test(p) ? el('mark', { text: p === 'DATA' ? 'SURVEILLANCE' : p[0] === 'D' ? 'Surveillance' : 'surveillance' }) : p));
    function paint(kind) {
      const t = input.value;
      out.replaceChildren(...swap(t));
      say.textContent = !t.trim() ? 'Type a sentence, or take one of ours.' : !/data/i.test(t) ? 'No "data" in there yet, so nothing changes.' : kind === 'none' ? 'Here the swap sounds silly, because nobody is in that table. That is informative too: the word fits exactly when the rows are people.' : 'Does it still sound like something to be proud of? If the swap feels unfair, ask what would have to be true for it to be unfair.';
    }
    const load = () => { input.value = SAY[at][0]; paint(SAY[at][1]); };
    input.addEventListener('input', () => paint());
    sheet.append(el('label', { for: 'said-at-work', cls: 'ctl-name', text: 'Something said at work' }), input, el('p', { cls: 'cap', text: 'With the other word' }), out, say, foot(A.button('Another example', () => { at = (at + 1) % SAY.length; load(); }), quiet('Clear', () => { input.value = ''; paint(); input.focus(); })));
    load();
  };

  /* ================= The yes: a consent screen ================= */
  X.consent = function (sheet) {
    const START = { preset: true, equal: false, plain: false, wall: true }, KEYS = ['preset', 'equal', 'plain', 'wall'];
    let o = Object.assign({}, START), best = { yes: 0, meant: 0 };
    const mock = el('div', { cls: 'mock', role: 'img' }), flow = el('div', { cls: 'flow' }), figs = el('div', { cls: 'figures' }), tests = el('ul', { cls: 'tests' }), say = A.live();
    function paint() {
      const r = M.consent(1, o);
      mock.setAttribute('aria-label', 'Preview of the screen: ' + (o.plain ? 'one clear question' : 'dense legal wording') + ', ' + (o.preset ? 'box already ticked' : 'no box ticked') + ', ' + (o.equal ? 'two equal buttons' : 'one large accept button and a faint options link') + (o.wall ? ', and no way in without agreeing.' : '.'));
      mock.replaceChildren(
        el('b', { text: o.plain ? 'May we use what you do here to choose adverts for you?' : 'We value your privacy' }),
        el('p', { cls: o.plain ? null : 'dense', text: o.plain ? 'We would keep a list of the pages you open and share your interests with advertisers. You can change your mind in Settings.' : 'We and our 214 partners store and access information on a device, and process unique identifiers, for personalisation, measurement, audience insight and service development as set out in sections 9 to 14 of the policy.' }),
        o.preset ? el('span', { cls: 'mock-tick' }, el('i', {}), 'Personalised experience') : '',
        el('div', { cls: 'mock-btns' + (o.equal ? ' same' : '') }, el('span', { cls: 'm1', text: o.equal ? 'Allow' : 'Accept all' }), el('span', { cls: 'm2', text: o.equal ? 'Don\'t allow' : 'More options' })),
        o.wall ? el('small', { text: 'You need to agree to continue.' }) : '');
      const parts = [['meant', r.meant, 'said yes, understood it and wanted it'], ['shrug', r.yes - r.meant - r.unwanted, 'said yes without reading, and would not have minded'], ['unw', r.unwanted, 'said yes to something they would refuse'], ['ref', r.refused, 'said no'], ['walk', r.walked, 'left']];
      flow.replaceChildren(el('div', { cls: 'stack', 'aria-hidden': 'true' }, parts.filter(p => p[1]).map(p => el('i', { cls: p[0], style: { 'flex-grow': p[1] } }))), el('ul', { cls: 'key' }, parts.map(p => el('li', {}, el('i', { cls: 'sw ' + p[0] }), el('span', {}, el('b', { text: String(p[1]) }), ' ' + p[2])))));
      best = { yes: Math.max(best.yes, r.yes), meant: Math.max(best.meant, r.meant) };
      figs.replaceChildren(fig(A.pct(r.yes / 1000), 'opt-in rate, the number on the dashboard'), fig(String(r.meant), 'yeses that were meant, out of 1,000 people'), fig(best.yes + ' and ' + best.meant, 'your records: most yeses, most meant'));
      const T = [['Free', !o.wall && o.equal, o.wall ? 'No agreement, no service.' : !o.equal ? 'Saying no takes a search.' : 'No costs nothing and is one press away.'], ['Specific', o.plain, o.plain ? 'One purpose: adverts.' : 'Four purposes share one answer.'], ['Informed', o.plain, o.plain ? 'An ordinary reader can follow it.' : 'Few people get past the first line.'], ['Unambiguous', !o.preset, o.preset ? 'The box was ticked for them.' : 'They have to do something to agree.']];
      tests.replaceChildren(...T.map(t => el('li', { cls: t[1] ? 'ok' : 'no' }, el('span', { cls: 'tag', text: t[1] ? 'Holds' : 'Fails' }), el('b', { text: t[0] }), el('span', { text: t[2] }))));
      say.textContent = T.every(t => t[1]) ? 'All four tests hold. Opt-in is ' + A.pct(r.yes / 1000) + ', far below the record, and ' + r.meant + ' people meant it. No trick on this page gets that number any higher.' : r.unwanted > r.meant * 3 ? 'For each yes that was meant, about ' + Math.round(r.unwanted / Math.max(1, r.meant)) + ' came from people who would have refused.' : 'Closer. Look at the tests that still fail.';
    }
    const T = (k, label) => A.toggle({ label: label, value: o[k], note: label, input: v => { o[k] = v; paint(); } });
    const sw = [T('preset', 'Tick the box for them'), T('equal', 'Give "no" a button of the same size'), T('plain', 'Write it in plain words'), T('wall', 'No agreement, no service')];
    sheet.append(mock, el('div', { cls: 'switches' }, sw.map(s => s.node)), figs, flow, say, tests, el('p', { cls: 'small', text: 'The crowd is invented: 32 percent would truly agree to advert profiling, and most people are in a hurry.' }),
      foot(quiet('Reset', () => { o = Object.assign({}, START); best = { yes: 0, meant: 0 }; sw.forEach((s, i) => s.set(o[KEYS[i]])); paint(); })));
    paint();
  };

  /* ================= The yes: the people who never signed ================= */
  X.town = function (sheet) {
    const town = M.town(2, 150, 9);
    let share = 0.1, view = 'known', nodes = [], lines = [];
    const box = el('div', { cls: 'plot-box' }), say = A.live(), figs = el('div', { cls: 'figures' }), key = el('ul', { cls: 'key' });
    const mark = k => (k === 'in' ? [svg('rect', { x: -5, y: -5, width: 10, height: 10, cls: 'res in' })] : k === 'none' ? [svg('circle', { r: 5, cls: 'res none' })] : [svg('circle', { r: 5.5, cls: 'res ' + k }), svg('circle', { r: k === 'lots' ? 3.4 : 1.6, cls: 'res-dot' })]);
    const kind = q => (q.member ? 'in' : q.known === 0 ? 'none' : q.known < 3 ? 'some' : 'lots');
    const icon = k => svg('svg', { width: 18, height: 18, viewBox: '-9 -9 18 18', 'aria-hidden': 'true' }, mark(k));
    fit(box, w => (w < 480 ? 350 : 520), (s, w, h) => {
      const x = p => 12 + p.x * (w - 24), y = p => 12 + p.y * (h - 24);
      lines = town.edges.map(e => { const a = town.pos[e[0]], b = town.pos[e[1]], n = svg('line', { x1: x(a).toFixed(1), y1: y(a).toFixed(1), x2: x(b).toFixed(1), y2: y(b).toFixed(1) }); s.append(n); return n; });
      nodes = town.pos.map(p => { const g = svg('g', { transform: 'translate(' + x(p).toFixed(1) + ' ' + y(p).toFixed(1) + ')' }); s.append(g); return g; });
      paint();
    });
    key.replaceChildren(...[['in', 'joined, and uploaded contacts'], ['none', 'not on file'], ['some', 'on file, from one or two friends'], ['lots', 'on file, from three or more']].map(k => el('li', {}, icon(k[0]), k[1])));
    function paint() {
      const st = M.shadow(town, share), onFile = st.outside ? st.once / st.outside : 0;
      if (nodes.length) {
        st.state.forEach((q, i) => nodes[i].replaceChildren(...mark(kind(q))));
        town.edges.forEach((e, i) => lines[i].setAttribute('class', st.state[e[0]].member !== st.state[e[1]].member ? 'tie leak' : 'tie'));
      }
      figs.replaceChildren(fig(String(st.members), 'joined'), fig(st.once + ' of ' + st.outside, 'who did not join are on file anyway'), fig(A.pct(st.onApp), 'of a non-member\'s friends are now on the app'));
      say.textContent = view === 'known'
        ? (st.members === 0 ? 'Nobody has joined, so the app knows nobody.' : A.pct(share) + ' of the town agreed. ' + A.pct(onFile) + ' of everybody else is on file: name, number, and who they know.' + (onFile > 0.85 ? ' There is no setting they could have changed.' : ''))
        : (st.onApp < 0.25 ? 'Staying out is easy. Most of your friends are out here too.' : st.onApp < 0.6 ? 'Staying out now means missing about ' + A.pct(st.onApp) + ' of your friends\' plans.' : 'About ' + A.pct(st.onApp) + ' of your friends organise their lives in there. You can still refuse, in the way you can refuse a telephone.');
    }
    const ctl = A.slider({ label: 'Share of the town that joined', min: 0, max: 80, step: 5, value: 10, show: v => v + '%', note: 'Town joined', input: v => { share = v / 100; paint(); } });
    const pick = A.choices({ label: 'Read it as', value: 'known', options: [{ v: 'known', t: 'Who is on file?' }, { v: 'out', t: 'What does staying out cost?' }], input: v => { view = v; paint(); } });
    sheet.append(box, key, ctl.node, pick.node, figs, say, foot(quiet('Reset', () => { share = 0.1; view = 'known'; ctl.set(10); pick.set('known'); paint(); })));
    paint();
  };

  /* ================= The dial: who gets to know ================= */
  X.dials = function (sheet) {
    const FACTS = {
      job: { t: 'Looking for a new job', guess: 'evening visits to job pages, and a new CV file', leak: { manager: 'A recruiting tool sells "likely to leave" lists by company. No names on the invoice. The team has five people.', stranger: 'Adverts for interview suits follow you onto a shared screen.' } },
      gamble: { t: 'Giving up gambling', guess: 'three years of late-night taps that stopped in May', leak: { insurer: 'A firm that trades in personal records sells a list called "lifestyle risk, recent change". The premium moves. The reason is not given.', stranger: 'A betting firm buys the audience "lapsed players" and offers you a free bet.' } },
      baby: { t: 'Expecting a baby', guess: 'a change in shopping, and searches at 4 am', leak: { manager: 'A pram catalogue is delivered to the office.', stranger: 'An advertiser picks "expecting, second trimester" from a menu. Your phone lights up on the train.' } },
      care: { t: 'Caring for a parent with dementia', guess: 'searches about memory at midnight, and the same second address every evening', leak: { manager: 'A staffing tool gives each person an "availability" score. Yours has dropped. It does not say why.', stranger: 'Care-home adverts appear on the family tablet. He reads them before you have talked to him.' } }
    };
    const WHO = [['friend', 'Closest friend'], ['doctor', 'Doctor'], ['manager', 'Manager'], ['insurer', 'Health insurer'], ['stranger', 'People on the internet']];
    const STOPS = ['Nothing', 'The gist', 'Everything'], HIDE = { manager: 'manager', insurer: 'health insurer', stranger: 'stranger' };
    let fact = 'job', set = {}, app = false, strict = false;
    const row = el('div', { cls: 'dials' }), after = el('div', { cls: 'after', 'aria-live': 'polite' }), say = A.live();
    function dial(key, name, locked) {
      const v = () => (locked ? 2 : set[key]);
      const needle = svg('g', { cls: 'turn' }, svg('circle', { r: 27, cls: 'knob' }), svg('path', { d: 'M0 -8V-25', cls: 'needle' }));
      const face = svg('svg', { viewBox: '-48 -44 96 84', width: 112, height: 98, 'aria-hidden': 'true' }, [-60, 0, 60].map(a => svg('path', { d: 'M0 -34V-41', cls: 'stop', transform: 'rotate(' + a + ')' })), needle);
      const word = el('span', { cls: 'dial-word' }), k = el('div', { cls: 'dial' + (locked ? ' locked' : ''), role: 'slider', tabindex: 0, 'data-dial': key, 'aria-label': name, 'aria-valuemin': 0, 'aria-valuemax': 2, 'aria-disabled': locked ? 'true' : null }, face, el('b', { text: name }), word);
      const show = () => { needle.style.transform = 'rotate(' + (v() - 1) * 60 + 'deg)'; word.textContent = STOPS[v()]; k.setAttribute('aria-valuenow', v()); k.setAttribute('aria-valuetext', STOPS[v()]); };
      const put = n => { n = Math.max(0, Math.min(2, n)); if (n === set[key]) return; set[key] = n; show(); told(); if (app) leaks(); };
      const stuck = () => { k.classList.remove('jolt'); void k.offsetWidth; k.classList.add('jolt'); say.textContent = 'It does not turn. The app worked this out by itself, so there was never a moment when you could say no.'; };
      let id = null, moved = false, sx = 0, sy = 0;
      k.addEventListener('pointerdown', e => { id = e.pointerId; moved = false; sx = e.clientX; sy = e.clientY; k.setPointerCapture(id); });
      k.addEventListener('pointermove', e => {
        if (id === null || (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 7)) return;
        moved = true; if (locked) return;
        const r = face.getBoundingClientRect(), a = Math.atan2(e.clientX - (r.left + r.width / 2), (r.top + r.height * 0.52) - e.clientY) * 180 / Math.PI;
        put(a < -30 ? 0 : a > 30 ? 2 : 1);
      });
      const up = e => { if (id === null) return; id = null; if (e.type !== 'pointerup') return; if (locked) stuck(); else { if (!moved) put((set[key] + 1) % 3); jot(key); } };
      k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up);
      k.addEventListener('keydown', e => { const m = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!m && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault(); if (locked) return stuck(); put(e.key === 'Home' ? 0 : e.key === 'End' ? 2 : set[key] + m); jot(key); });
      show();
      return k;
    }
    const jot = key => { if (set[key] === 0 && HIDE[key]) Notes.add('dial', FACTS[fact].t + ': hidden from a ' + HIDE[key], { fact: fact, hide: HIDE[key] }); };
    function told() {
      if (app) return;
      const diff = new Set(Object.values(set)).size;
      say.textContent = diff > 1 ? 'Same fact, ' + diff + ' different answers, and no contradiction. Those are your decisions, and making them is what privacy is.' : 'Everyone is on the same setting. Is that how you would really do it? Turn a dial by dragging it, tapping it, or with the arrow keys.';
    }
    function leaks() {
      const f = FACTS[fact], hid = WHO.filter(w => f.leak[w[0]]);
      after.replaceChildren(
        el('h4', { text: 'You told the app nothing. It worked it out from ' + f.guess + '.' }),
        el('ul', { cls: 'leaks' }, hid.map(w => el('li', {}, el('b', { text: w[1] }), el('span', { cls: 'tag', text: ['You said: nothing', 'You said: the gist', 'You had told them'][set[w[0]]] }), el('span', { text: f.leak[w[0]] })))),
        sw.node, strict ? el('p', { text: 'Other users can now see less of your profile. The dial marked "The app" has not moved, because these settings are about other users. What the company does with the data inside the building is described in the policy it wrote.' }) : '');
    }
    const sw = A.toggle({ label: 'Turn on every privacy setting the app offers', note: 'All privacy settings', input: v => { strict = v; leaks(); } });
    function draw() {
      row.replaceChildren(...WHO.map(w => dial(w[0], w[1])));
      if (app) { row.append(dial('app', 'The app', true)); leaks(); } else after.replaceChildren();
      go.disabled = app;
    }
    const start = () => { set = { friend: 1, doctor: 1, manager: 1, insurer: 1, stranger: 1 }; app = strict = false; sw.set(false); draw(); told(); };
    const pick = A.choices({ label: 'A fact about you, for this exercise', value: 'job', options: Object.keys(FACTS).map(k => ({ v: k, t: FACTS[k].t })), note: 'Fact chosen', input: v => { fact = v; start(); } });
    const go = A.button('Now use an app for a month', () => { app = true; draw(); say.textContent = 'A sixth dial has appeared, already set to Everything. Try to turn it.'; Notes.add('press', 'Used the app for a month'); });
    sheet.append(pick.node, row, say, after, foot(go, quiet('Reset', () => { fact = 'job'; pick.set('job'); start(); })));
    start();
  };

  /* ================= The dial: on this day ================= */
  X.memory = function (sheet) {
    const POSTS = [
      { t: 'The two of us at the lake. Best day of the summer.', likes: 184, pic: true, hurt: 'The friend in the photo died in March.' },
      { t: 'Passed my driving test at the fourth try', likes: 96, pic: false },
      { t: 'New kitchen, finally', likes: 41, pic: true },
      { t: 'She said yes!', likes: 163, pic: true, hurt: 'They divorced last year.' },
      { t: 'Does anyone have a ladder I could borrow?', likes: 3, pic: false },
      { t: 'Eleven kilometres and I can no longer use stairs', likes: 58, pic: false },
      { t: 'Sad to say goodbye to our old car', likes: 22, pic: true },
      { t: 'First day in the new office', likes: 74, pic: true, hurt: 'He was sacked from it in June, and has not told his parents.' }
    ];
    let min = 0, photo = false, sad = false, ask = false, mute = false;
    const list = el('ul', { cls: 'posts' }), figs = el('div', { cls: 'figures' }), say = A.live();
    const passes = p => p.likes >= min && (!photo || p.pic) && (!sad || !/sad|goodbye/i.test(p.t));
    function paint() {
      const shown = POSTS.filter(passes), sore = shown.filter(p => p.hurt);
      /* three years of the feature: asking first means nothing lands unannounced; hiding means it lands once */
      const lands = ask ? 0 : mute ? sore.length : sore.length * 3, joy = (shown.length - sore.length) * 3;
      list.replaceChildren(...POSTS.map(p => {
        const on = passes(p);
        return el('li', { cls: (on ? 'on' : 'off') + (on && p.hurt ? ' sore' : '') }, el('b', { text: p.t }), el('span', { text: p.likes + ' likes' + (p.pic ? ', photo' : '') }), el('em', { text: !on ? 'Filtered out' : p.hurt ? (ask ? 'Asked first. The answer was no. ' : 'Shown at breakfast. ') + p.hurt : 'Shown. A smile.' }));
      }));
      figs.replaceChildren(fig(String(joy), 'welcome reminders over three years'), fig(String(lands), 'mornings spoiled over three years'));
      say.textContent = !shown.length ? 'Nothing is shown, so nobody is hurt and nobody uses the feature.' : lands === 0 && sore.length ? 'Nothing painful arrives unannounced, and you did not need to know anybody\'s story to manage that.' : mute && lands ? 'Each painful post lands once, and then the person can stop it. Better. Asking first would avoid the first time too.' : lands === 0 ? 'No pain, but look at how much you threw away to get there.' : min >= 60 ? 'Popular posts are often about the people we love, so a popularity filter makes this worse.' : sad ? 'The word filter removed a car. The posts that hurt were all happy ones when they were written.' : lands + ' bad mornings. Can a filter find the posts that cause them?';
    }
    const s1 = A.slider({ label: 'Only posts with at least', min: 0, max: 180, step: 20, value: 0, show: v => (v ? v + ' likes' : 'any likes'), note: 'Reminder filter', input: v => { min = v; paint(); } });
    const T = (label, fn) => A.toggle({ label: label, note: label, input: v => { fn(v); paint(); } });
    const sw = [T('Only posts with a photo', v => { photo = v; }), T('Skip posts with sad words', v => { sad = v; }), T('Ask before showing: "A post from this day. Want to see it?"', v => { ask = v; }), T('Let people hide a person or a date for good', v => { mute = v; })];
    sheet.append(s1.node, el('div', { cls: 'switches' }, sw.map(s => s.node)), figs, say, list, foot(quiet('Reset', () => { min = 0; photo = sad = ask = mute = false; s1.set(0); sw.forEach(s => s.set(false)); paint(); })));
    paint();
  };
})();
