/* The roof: seven choices, one storm, then the reports. */
(function () {
  'use strict';
  const { h, UI, loop, calm, sims } = window.Core;
  const M = window.Models;
  const BUDGET = 10;
  const ASK = [
    ['wait', 'How long do servers wait for each other?', [['short', 'A fixed 200 ms'], ['measured', 'Measured, and adjusting'], ['forever', 'As long as it takes']]],
    ['again', 'A booking call times out. Then what?', [['plain', 'Send it again'], ['key', 'Send it again with the same job number'], ['never', 'Show an error, don’t retry']]],
    ['order', 'What decides which booking came last?', [['clocks', 'Each server’s clock'], ['leader', 'One leader numbers them'], ['ranges', 'Atomic clocks and time ranges']]],
    ['decide', 'Who picks the leader?', [['one', 'One monitoring server'], ['three', 'A majority of three'], ['five', 'A majority of five']]],
    ['guard', 'What protects the seat list from an old leader?', [['check', 'He checks his lease first'], ['off', 'We cut his power'], ['token', 'Fencing tokens in storage']]],
    ['lies', 'What about corrupted messages?', [['nothing', 'Nothing'], ['sums', 'Checksums and input checks'], ['full', 'Full Byzantine tolerance']]],
    ['test', 'How was it tested?', [['happy', 'Unit tests, all green'], ['inject', 'Fault injection before release'], ['dst', 'Deterministic simulation']]]
  ];
  /* What each hour says, by choice. */
  const TALE = {
    '20:00': ['A booking is saved and the reply is lost.', { plain: 'The client tried again. One family now has two sets of tickets and two charges.', key: 'The retry carried the same job number. The server answered “already done”.', never: 'The client showed an error. The family had been charged and doesn’t know it, so they book elsewhere.' }],
    '21:00': ['A popular show goes on sale and everything slows down.', { short: 'Busy servers missed the 200 ms limit and were declared dead. Their load sank the others.', measured: 'Response times rose and patience rose with them. Nobody was written off.', forever: 'One stuck server held every thread that was waiting for it. Bookings froze for an hour.' }],
    '22:00': ['One server dies for real.', { one: 'The monitor noticed and moved the work. Fine, this time.', three: 'Two of three agreed it was gone and moved the work.', five: 'Four of five agreed it was gone and moved the work.' }],
    '23:00': ['One server’s clock is two seconds slow.', { clocks: 'For two seconds, each cancellation it wrote lost to the older booking. Eleven seats vanished without an error.', leader: 'Bookings are numbered by the leader. The clock didn’t matter.', ranges: 'The wide range showed itself, writes waited longer, and the order stayed right.' }],
    '00:00': ['The network splits in two.', { one: 'The monitor was on the wrong side. It promoted a second leader while the first was still selling.', three: 'Only one side has a majority. It carried on and the other waited.', five: 'Only one side has a majority. It carried on and the other waited.' }],
    '01:00': ['The leader freezes for forty seconds, then wakes.', { check: 'He had checked just before he froze. He woke and sold seats that the new leader had sold.', off: 'His power was cut before he woke. Just in time.', token: 'He tried to write with an old number. Refused.' }],
    '02:00': ['A write from the old leader arrives a minute late.', { check: 'It landed on top of newer bookings.', off: 'The old leader was off, but the write had already left. It landed on top of newer bookings.', token: 'Old number, refused.' }],
    '03:00': ['A faulty network card flips a bit.', { nothing: 'Row 5 became row 21. Row 21 was taken.', sums: 'The checksum didn’t match. The message was dropped and sent again.', full: 'Spotted and outvoted. It cost half your budget.' }],
    '04:00': ['A second server dies before the first is repaired.', { one: 'Too few machines left to trust. Bookings stopped until morning.', three: 'One of three isn’t a majority. Bookings stopped until a server came back. Nothing was lost.', five: 'Three of five are still up. Bookings went on.' }],
    '05:00': ['The network heals and everyone reconnects at once.', { happy: 'Nobody had ever tried this. The servers deadlocked on reconnecting and stayed stuck until someone restarted them.', inject: 'You had cut the cables on purpose last month, found the deadlock, and fixed it.', dst: 'Seed 90,412 found this deadlock weeks ago.' }]
  };

  sims.finale = (stage) => {
    const first = { wait: 'short', again: 'plain', order: 'clocks', decide: 'one', guard: 'check', lies: 'nothing', test: 'happy' };
    const st = { c: { ...first }, hour: -1 };
    const f = UI.frame(stage, {
      title: 'Seven choices before the storm',
      task: 'You have ' + BUDGET + ' candles to spend. Choose, then start the night.',
      notice: 'Two kinds of bad hour are not equal. “Closed for a while” is a liveness problem and it passes. “Damage done” is a safety problem, and you’ll be sorting it out for days.',
      reset: () => { st.c = { ...first }; st.hour = -1; lp.stop(); build(); draw(); }
    });
    const form = h('div', { cls: 'choices7' });
    const purse = h('p', { cls: 'purse', 'aria-live': 'polite' });
    const go = UI.btn('Start the night', () => { if (calm.matches) { st.hour = 9; draw(); } else { st.hour = 0; draw(); lp.start(); } hours.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }, 'warm big');
    const skip = UI.btn('Skip to dawn', () => { lp.stop(); st.hour = 9; draw(); }, 'line');
    const hours = h('ol', { cls: 'hours' });
    f.body.append(form, purse, h('div', { cls: 'row' }, go, skip), hours);
    const lp = loop(stage, () => { if (st.hour < 9) { st.hour++; draw(); } if (st.hour >= 9) lp.stop(); }, () => 1300);
    function build() {
      form.replaceChildren(...ASK.map(([k, q, opts]) => UI.choice({ label: q, cls: 'col', options: opts.map(([v, t]) => ({ v, t: h('span', { cls: 'price' }, h('span', {}, t), h('b', {}, M.COST[k][v] ? String(M.COST[k][v]) : 'free')) })), value: st.c[k], on: (v) => { st.c[k] = v; st.hour = -1; lp.stop(); draw(); } })));
    }
    function draw() {
      const cost = M.priceOf(st.c);
      const over = cost > BUDGET;
      purse.className = 'purse' + (over ? ' over' : '');
      purse.replaceChildren(h('span', { cls: 'cands', 'aria-hidden': 'true' }, Array.from({ length: Math.max(BUDGET, cost) }, (_, i) => h('i', { cls: i < cost ? (i >= BUDGET ? 'too' : 'used') : '' }))), h('b', {}, cost + ' of ' + BUDGET + ' candles spent' + (over ? '. Too many. Give something up.' : '.')));
      go.disabled = over;
      skip.hidden = st.hour < 0 || st.hour >= 9;
      const r = M.stormNight(st.c);
      hours.replaceChildren(...(st.hour < 0 ? [] : r.slice(0, st.hour + 1).map(([t, k, out]) => h('li', { cls: out }, h('time', {}, t), h('div', {}, h('b', {}, TALE[t][0]), h('p', {}, TALE[t][1][st.c[k]])), h('strong', {}, out === 'ok' ? 'Fine' : out === 'pause' ? 'Closed for a while' : 'Damage done')))));
      if (st.hour < 0) { f.say('The sky is darkening.'); return; }
      const soFar = r.slice(0, st.hour + 1);
      const harm = soFar.filter((x) => x[2] === 'harm').length;
      const pause = soFar.filter((x) => x[2] === 'pause').length;
      if (st.hour < 9) { f.say('It is ' + r[st.hour][0] + '. ' + (harm ? harm + (harm === 1 ? ' hour' : ' hours') + ' of damage so far.' : 'No damage so far.'), harm ? 'bad' : ''); return; }
      const say = harm === 0 && pause === 0 ? 'Dawn, and the box office never closed. You could defend this design in an interview, choice by choice.'
        : harm === 0 ? 'Dawn, and nothing was lost. You were closed ' + (pause === 1 ? 'once' : pause + ' times') + ', and that is a fair price for a small theatre. Can you do it without closing?'
          : harm <= 3 ? 'Dawn, with ' + harm + (harm === 1 ? ' hour' : ' hours') + ' of damage. Close. Look at the first one: what would have caught it?'
            : 'Dawn, and ' + harm + ' hours of damage. This is the design most systems start with. Each fix below ten candles has a room in this house.';
      f.say(say, harm ? 'bad' : 'good');
    }
    build();
    draw();
  };

  sims.cases = (stage) => {
    const causes = {
      dup: ['A retry after a lost reply', 'Look for the same job done twice, seconds apart, by healthy servers.'],
      skew: ['A slow clock with last write wins', 'Look for a newer edit that vanished without an error, always from the same server.'],
      pause: ['An old leader that woke up', 'Look for a gap in one server’s log, then a write from it after someone else took over.'],
      casc: ['Short timeouts under load', 'Look for servers called dead one after another while all of them were running.'],
      grey: ['A machine that limps', 'Look for one server with green health checks and terrible response times.'],
      split: ['Two groups both in charge', 'Look for a network fault and two leaders working through the same minutes.']
    };
    const list = [
      ['“Some customers get two identical welcome emails, about five seconds apart. Our email provider was slow that day. No server restarted.”', 'dup', 'Five seconds is your client’s timeout. The provider had sent the email and answered late, so the client asked again.'],
      ['“A quarter of requests take twenty seconds. All four servers are green on the dashboard.”', 'grey', 'One server in four gets a quarter of the traffic. It says it’s healthy and hardly works.'],
      ['“When users change their name it sometimes changes back. Only for people whose requests go through server 3. Nothing in the logs.”', 'skew', 'Server 3’s clock runs slow, so its edits carry older timestamps than what they replace, and they’re dropped.'],
      ['“The log of server A has nothing between 14:02:10 and 14:02:55. At 14:02:56 it saved a file that server B had already replaced.”', 'pause', 'Forty-five silent seconds, long enough for the lease to pass to B. Then A picked up where it left off. A fencing token would have stopped the save.'],
      ['“At noon, traffic doubled. Node 4 was marked dead, then 2, then 6, then all of them. Every process was still running afterwards.”', 'casc', 'Busy isn’t dead. Each eviction moved work to the others and slowed them past the same limit.'],
      ['“A switch failed for ten minutes. Afterwards the database had two different orders with the number 70,113.”', 'split', 'Each side of the split kept taking orders. With a majority rule, one side would have waited.']
    ];
    let i = 0;
    let right = 0;
    let solved = false;
    let tries = 0;
    const f = UI.frame(stage, {
      title: 'Six reports',
      task: 'Read the report and name the likeliest cause.',
      notice: 'What’s missing from the logs is a clue too: a gap, a missing error, a server that thinks it is fine.',
      reset: () => { i = 0; right = 0; solved = false; tries = 0; draw(); }
    });
    const card = h('div', { cls: 'casecard' });
    const opts = h('div', { cls: 'guess' });
    const next = UI.btn('Next report', () => { i++; solved = false; tries = 0; draw(); }, 'warm');
    f.body.append(card, opts, h('div', { cls: 'row' }, next));
    function draw() {
      const c = list[i];
      card.replaceChildren(h('p', { cls: 'cnt' }, 'Report ' + (i + 1) + ' of ' + list.length), h('p', { cls: 'big' }, c[0]));
      opts.replaceChildren(...Object.entries(causes).map(([k, v]) => { const b = UI.btn(v[0], () => pick(k, b), solved && k === c[1] ? '' : 'line'); b.disabled = solved && k !== c[1]; return b; }));
      next.hidden = !solved || i >= list.length - 1;
      if (!solved) f.say('Six causes, one of them likeliest.');
    }
    function pick(k, b) {
      if (solved) return;
      const c = list[i];
      tries++;
      if (k === c[1]) {
        solved = true;
        if (tries === 1) right++;
        draw();
        f.say('<p><b>' + causes[k][0] + '.</b> ' + c[2] + '</p>' + (i === list.length - 1 ? '<p>' + right + ' of ' + list.length + ' on the first try.</p>' : ''), 'good');
        if (!next.hidden) next.focus({ preventScroll: true });
      } else {
        b.disabled = true;
        f.say('<p><b>Not this one.</b> If it were: ' + causes[k][1].replace('Look for', 'you would see') + ' Compare that with the report.</p>', 'bad');
      }
    }
    draw();
  };
})();
