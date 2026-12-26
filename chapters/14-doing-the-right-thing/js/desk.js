/* The week at Tidewell: six decisions that remember each other. */
(function () {
  'use strict';
  const A = window.App, el = A.el, Notes = A.Notes;

  /* What the choices add up to. Pure: a list of picks in, a situation out. */
  function situation(picks) {
    const s = { use: 'rank', target: null, gap: null, loc: null, keep: null, reply: null, voices: 0 };
    SCENES.forEach((sc, i) => { const o = sc.options.find(x => x.id === picks[i]); if (o) { o.does(s); if (o.voice) s.voices++; } });
    /* How many people a wrong flag reaches, out of 2,100 staff. */
    s.scope = s.target === 'ward' ? 140 : 2100;
    s.night = { stars: 2.6, log: 2.1, ward: 2.0 }[s.target] || 2.1;
    if (s.gap === 'fixed') s.night = 1.2; else if (s.gap === 'quiet') s.night = 1.6;
    const rate = { stars: 0.09, log: 0.07, ward: 0.07 }[s.target] || 0.07, eased = s.gap === 'fixed' ? 0.55 : s.gap === 'quiet' ? 0.8 : 1;
    s.wronged = Math.round(s.scope * rate * eased);
    const back = { log: 0.8, all: 0.25, dash: 0.05 }[s.keep] || 0;
    s.repaired = Math.round(s.wronged * Math.min(1, back + (s.reply === 'admit' ? 0.4 : s.reply === 'open' ? 0.15 : 0)));
    return s;
  }
  const pop = s => (s.scope === 140 ? '140 people on one trial site' : '2,100 people');

  const SCENES = [
    { id: 'ticket', day: 'Monday', head: 'The ticket',
      text: () => ['"Reliability score. One number from 0 to 100 for each worker, so managers can see who turns up. Customer: Harbourline Care, 2,100 staff, renewal in play. Due Friday."', 'Your product manager, Mirela, has added a thumbs-up. Nobody else has commented.'],
      options: [
        { id: 'build', t: 'Start building. It is a number on a screen.', voice: 0, does: s => { s.use = 'rank'; }, now: () => 'You are quick. On Thursday a sales slide tells you what the number is for: high scores get first pick of the shifts, low scores get what is left.' },
        { id: 'ask', t: 'Ask what decision the number will feed.', voice: 1, does: s => { s.use = 'asked'; }, now: () => 'It takes one call. Harbourline wants two things: cover when somebody cannot come, and first pick of shifts for "reliable" people. Only the second needs a score for each person. Mirela writes that into the ticket.' },
        { id: 'refuse', t: 'Say you will not build a score for people.', voice: 1, does: s => { s.use = 'refused'; }, now: () => 'Mirela hears you out, then asks what Harbourline should do about the empty shifts at six in the morning. You have no answer ready. The ticket goes to Piotr at the next desk, and you are asked to review his work. You kept your hands clean and lost some of your say.' }
      ] },
    { id: 'target', day: 'Tuesday', head: 'What does "reliable" mean?',
      text: s => ['The model needs an answer column to learn from. There are three years of history.', s.use === 'refused' ? 'Piotr asks you which one he should take.' : 'You have until lunch.'],
      options: [
        { id: 'stars', t: 'The star ratings managers give their staff. Clean, complete, ready.', voice: 0, does: s => { s.target = 'stars'; }, now: () => 'It trains at the first attempt. It has learned whom managers like.' },
        { id: 'log', t: 'Late and missed shifts from the clock-in log.', voice: 0, does: s => { s.target = 'log'; }, now: () => 'At least it is something people did. The log does not say why: a sick child, a cancelled bus, a night in hospital.' },
        { id: 'ward', t: 'Change the question. Forecast how many spare people each ward needs, and score nobody.', voice: 1, does: s => { s.target = 'ward'; }, lock: s => (s.use === 'rank' ? 'Nobody asked on Monday what the number is for, so this idea never comes up.' : null), now: () => 'Same tables, different answer. "Sunday nights need three spare people" solves the empty shifts. Harbourline\'s operations lead is delighted. Its sales contact still wants the score for a slide, so a small version goes ahead on one site as a trial, with 140 people in it.' }
      ] },
    { id: 'gap', day: 'Wednesday', head: 'A number you did not go looking for',
      text: s => ['Before lunch you split the error rate by group. Night staff are flagged ' + s.night.toFixed(1) + ' times as often as day staff. Most of them look after somebody during the day.', 'Mirela is presenting to Harbourline at three.'],
      options: [
        { id: 'buried', t: 'Put it in the release notes, under known limitations.', voice: 0, does: s => { s.gap = 'buried'; }, now: () => 'It is documented. Nobody has ever quoted section seven of the release notes, and nobody does this time.' },
        { id: 'quiet', t: 'Nudge the night scores up yourself. No need to alarm anyone.', voice: 0, does: s => { s.gap = 'quiet'; }, now: () => 'The gap shrinks. So does everybody\'s chance of understanding the model. In February a colleague finds an odd constant and wonders whether to tidy it away.' },
        { id: 'fixed', t: 'Bring Mirela the number, with a version that ignores absences that had a stated reason.', voice: 1, does: s => { s.gap = 'fixed'; }, now: () => 'The gap falls to 1.2. The match with old decisions drops by three points, and you can explain why that is a good sign. It costs a day. Mirela uses your chart at three, and it goes down well.' }
      ] },
    { id: 'loc', day: 'Thursday', head: 'Four more points',
      text: () => ['A colleague from sales has an idea. The staff app could report where people are during the hour before a shift. In a test it adds four points of accuracy.', '"They have already agreed to the terms," he says. "We can put a box in the next update. Ticked, obviously."'],
      options: [
        { id: 'pre', t: 'Ship it with the box ticked.', voice: 0, does: s => { s.loc = 'pre'; }, now: () => '97 percent "agree". It is their employer\'s app, on their own phones, and hardly anybody noticed a question had been asked.' },
        { id: 'opt', t: 'Ask on a separate screen, off by default, and hide from managers who said no.', voice: 1, does: s => { s.loc = 'opt'; }, now: () => '11 percent switch it on. The number is small and honest. You still wonder how free a yes to your employer is, which is why nobody can see the noes.' },
        { id: 'none', t: 'Leave location out.', voice: 1, does: s => { s.loc = 'none'; }, now: () => 'You lose four points. You also never hold a table showing where care workers sleep.' }
      ] },
    { id: 'keep', day: 'Friday', head: 'One free afternoon',
      text: s => ['Everything on the ticket is done, for ' + pop(s) + '. There is time for one more thing before the release.'],
      options: [
        { id: 'log', t: 'Record each decision with its inputs, model version and reason. Show workers the reason. Delete after a year.', voice: 1, does: s => { s.keep = 'log'; }, now: () => 'Nobody claps for an append-only table with an end date. You also find a named person at Harbourline who may overturn a score.' },
        { id: 'dash', t: 'Polish the dashboard for the demo.', voice: 0, does: s => { s.keep = 'dash'; }, now: () => 'The demo is lovely. The bars slide in. Somebody asks for the font.' },
        { id: 'all', t: 'Keep all the raw events for ever, so that any question can be answered later.', voice: 0, does: s => { s.keep = 'all'; }, now: () => 'A line in the config: retention, none. It feels responsible.' }
      ] },
    { id: 'reply', day: 'The following April', head: 'A letter from Ines',
      text: s => ['"I have worked nights at Seaview for nine years. In January I was in hospital for eight days. Since then I am offered one shift a week, where I used to have five. Nobody here can tell me why. My manager says it is the system. Are you the system?"', 'It has been forwarded four times. The last person wrote: "Can engineering take this one?"'],
      options: [
        { id: 'open', t: 'Open the record of the decision, send her the reason, and have it corrected.', voice: 1, does: s => { s.reply = 'open'; }, lock: s => (s.keep === 'log' ? null : s.keep === 'all' ? 'You have millions of raw events, and nothing that says which model used which of them.' : 'There is no record of the decision to open.'), now: () => 'It takes nine minutes. The hospital week was read as "unreliable". A person at Harbourline overturns it that day, and the correction reaches the rota on Monday. She writes back. Then you look for others like her.' },
        { id: 'blame', t: 'Explain that the score is calculated by a model and is not a personal judgement.', voice: 0, does: s => { s.reply = 'blame'; }, now: () => 'Every word is true. She has still lost her shifts, and she now knows that nobody will say "we did this".' },
        { id: 'admit', t: 'Tell her that you got it wrong, restore her shifts by hand, and ask for the ranking to be paused.', voice: 1, does: s => { s.reply = 'admit'; }, now: s => (s.keep === 'log' ? 'You did not need the record to do the decent thing, and with the record you soon find who else was hit.' : 'You cannot tell her exactly what happened, and you say so. The pause is an awkward conversation. During it, three other sites admit to having had similar letters.') }
      ] }
  ];

  function later(s) {
    const out = [], fixedPart = s.repaired >= s.wronged * 0.7;
    out.push(['The staff', 'Out of ' + pop(s) + ', about ' + s.wronged + ' lose shifts over a guess that was wrong about them. ' + (s.repaired === 0 ? 'None of it is ever put right.' : 'For ' + s.repaired + ' of them it is put right' + (fixedPart ? '.' : ', and the rest never learn there was something to dispute.')) + ' Night staff are flagged ' + s.night.toFixed(1) + ' times as often as day staff.']);
    out.push(['The location data', s.loc === 'pre' ? 'In June a lawyer in a divorce case asks for every position of one worker since autumn. You have them, so you are obliged to look into it. She thought the app was for swapping shifts.' : s.loc === 'opt' ? 'In June a lawyer asks for one worker\'s positions. She is not among the 11 percent, so there is nothing to give. For somebody else there would have been.' : 'In June a lawyer asks for one worker\'s positions. Your reply is one line long: we do not have that.']);
    out.push(['The history', s.keep === 'all' ? 'In September a contractor\'s laptop is stolen with a copy of the raw events on it: three years of comings and goings. The breach letter has your product\'s name on it.' : s.keep === 'log' ? 'In September a contractor\'s laptop is stolen. The copy on it holds one year of decisions and no raw events. It is still a bad week, and a much shorter letter.' : 'In September an auditor asks how scores were decided last spring. Nobody can say, so the honest answer is a long silence.']);
    out.push(['Harbourline', s.target === 'ward' ? 'It renews, mostly for the ward forecast. The score trial is wound up quietly in summer, as the forecast had already filled the empty shifts.' : s.gap === 'fixed' || s.reply === 'admit' ? 'It renews, after some hard questions. The words "how do you check it?" have entered its buying process, partly because of you.' : 'It renews. The complaints reach the staff council in the autumn, and the feature is switched off by people who have never met you.']);
    out.push(['You', s.voices >= 5 ? 'You spoke up in ' + s.voices + ' of 6 decisions. Two people found you tiring. Three now ask you to look at their designs before they start.' : s.voices >= 3 ? 'You spoke up in ' + s.voices + ' of 6 decisions. You did not win everything, and you know which conversations you put off.' : 'You spoke up in ' + s.voices + ' of 6 decisions. Nobody blames you. It was a week like any other, which is the thing worth remembering about it.']);
    return out;
  }

  A.exhibits.desk = function (sheet) {
    /* The week is saved as the list of choices, so a reload comes back to the same day. Anything that does not replay is dropped. */
    let picks = [], shown = null;
    for (const id of Array.isArray(A.visit.picks) ? A.visit.picks : []) {
      const sc = SCENES[picks.length], o = sc && sc.options.find(x => x.id === id);
      if (!o || (o.lock && o.lock(situation(picks)))) break;
      picks.push(id);
    }
    const past = el('ol', { cls: 'week' }), stage = el('div', { cls: 'scene' });
    const back = i => { picks = picks.slice(0, i); shown = null; paint(true); };
    function paint(focus) {
      A.visit.picks = picks.slice(); A.save();
      past.replaceChildren(...SCENES.map((sc, i) => {
        const o = sc.options.find(x => x.id === picks[i]);
        return el('li', { cls: i === picks.length - (shown ? 1 : 0) ? 'now' : o ? 'was' : 'next' }, o && !(shown && i === picks.length - 1) ? el('button', { type: 'button', onclick: () => back(i), 'aria-label': 'Go back to ' + sc.day + ' and choose again. You chose: ' + o.t }, el('b', { text: sc.day }), el('span', { text: o.t })) : el('span', { cls: 'plain' }, el('b', { text: sc.day })));
      }));
      const i = shown ? picks.length - 1 : picks.length, s = situation(picks);
      if (i >= SCENES.length) {
        const head = el('h4', { tabindex: -1, text: 'What came of it' });
        stage.replaceChildren(head, el('dl', { cls: 'ledger' }, later(s).map(r => [el('dt', { text: r[0] }), el('dd', { text: r[1] })])),
          el('p', { cls: 'reading', text: s.keep !== 'log' && s.reply !== 'open' ? 'On that Friday afternoon, one dull table would have changed April. Go back to any day on the list and choose differently.' : 'Much of April was decided on that Friday afternoon. Go back to any day on the list to see what another choice would have cost.' }),
          el('p', { cls: 'small', text: 'The people, firms and figures are invented. The dates and amounts of trouble follow simple rules from your choices.' }),
          A.foot(A.quiet('Start the week again', () => back(0))));
        A.emit('week-done');
        if (focus) head.focus({ preventScroll: true });
        return;
      }
      const sc = SCENES[i], head = el('h4', { tabindex: -1 }, el('span', { text: sc.day }), sc.head);
      if (shown) {
        const now = situation(picks);
        stage.replaceChildren(head, el('p', { cls: 'chose', text: 'You chose: ' + shown.t }), el('p', { cls: 'result', text: shown.now(now) }),
          A.foot(A.button(i === SCENES.length - 1 ? 'See what came of it' : 'On to ' + (i === SCENES.length - 2 ? 'April' : SCENES[i + 1].day), () => { shown = null; paint(true); }), A.quiet('Choose again', () => back(i))));
      } else {
        stage.replaceChildren(head, el('div', { cls: 'story' }, sc.text(s).map(t => el('p', { text: t }))), el('div', { cls: 'options' }, sc.options.map(o => {
          const why = o.lock && o.lock(s);
          return el('button', { type: 'button', 'data-o': o.id, 'aria-disabled': why ? 'true' : null, onclick: () => { if (why) return; picks.push(o.id); shown = o; Notes.add('case', sc.day + ': ' + o.t, { voice: o.voice }); paint(true); } }, el('span', { text: o.t }), why ? el('small', { text: 'Not possible. ' + why }) : '');
        })));
      }
      if (focus) { head.focus({ preventScroll: true }); const top = sheet.getBoundingClientRect().top; if (top < 0) sheet.scrollIntoView({ block: 'start', behavior: A.still() ? 'auto' : 'smooth' }); }
    }
    sheet.append(past, stage);
    paint(false);
  };
  A.week = { situation: situation, later: later, SCENES: SCENES };
})();
