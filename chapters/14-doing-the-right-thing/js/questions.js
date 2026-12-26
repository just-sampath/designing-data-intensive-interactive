/* Door questions. Each idea has two forms, so a missed one can come back looking different.
   Every option carries its own reply. The page shuffles the options. */
(function () {
  'use strict';
  const Q = {};
  const add = (id, room, idea, a, b) => { Q[id] = { id: id, room: room, idea: idea, forms: [a, b] }; };
  const q = (ask, ...opts) => ({ ask: ask, opts: opts.map(o => ({ ok: o[0] === '+', t: o[1], why: o[2] })) });

  add('use', 'lobby', 'The use is part of the design',
    q('A colleague says: "It\'s only a query that finds older people who stopped travelling. Queries are neutral." What is the best reply?',
      ['-', 'True, so the ethics of it belong to whoever runs the query, not to us who wrote it.', 'Whoever runs it does carry responsibility. But you know who asked for it and why, so part of the choice passes through your hands too.'],
      ['+', 'The text is. Who gets the list, and what they send, is part of our design.', 'Yes. The same rows can bring a lift to the clinic or a salesman. The purpose belongs in the review.'],
      ['-', 'Then we should not store how often anyone travels.', 'That would also stop the volunteers from finding people to help. The tool is not the problem by itself.']),
    q('Your map feature can show which streets are empty at midday. A burglar and a district nurse would both love it. What follows for the team?',
      ['-', 'Nothing special, because both of them would be using the same code and the same map.', 'Shared code is exactly why you have to think about it: one release serves both.'],
      ['-', 'Cancel it, because a harmful use exists.', 'Almost everything has a harmful use. That test would cancel kitchen knives and email.'],
      ['+', 'Shape precision and access around who will use it, and for what.', 'Yes. Purpose and consequences become design inputs, like load or latency.']));
  add('practice', 'lobby', 'Ethics is ongoing work with the people affected',
    q('Your team filled in an ethics form in January and every box is ticked. It is now June. Are you finished?',
      ['-', 'Yes. The form was approved.', 'The form records what you believed in January. Users, data and uses have moved on since, even if the code has not.'],
      ['+', 'No. Keep looking at what it does, and ask the people it touches.', 'Yes. It is closer to monitoring than to a launch gate.'],
      ['-', 'Yes, unless a law has changed.', 'Law is one input. Harm can grow while the law stands still.']),
    q('Two thoughtful people on your team disagree about whether a feature is "fair". What does that tell you?',
      ['+', 'The word has to be worked out openly, with people the feature touches.', 'Yes. These words have no single fixed meaning, which makes the conversation necessary.'],
      ['-', 'Fairness is a matter of taste, so the product owner should simply decide.', 'Hard to define is not the same as meaningless. You make judgement calls about code quality every week, and you can still be wrong.'],
      ['-', 'One of them is using the wrong definition, and a good reference would settle it.', 'There are several serious definitions of fairness, and some contradict each other. A reference will not settle it.']));

  add('asym', 'line', 'An institution counts its own losses',
    q('A van-hire firm finds that a stolen van costs 400 times what a lost booking costs. What will its risk rule tend to do?',
      ['+', 'Refuse a good many honest customers along with the thieves.', 'Yes. With a sum that lopsided, refusing whenever in doubt is cheapest for the firm.'],
      ['-', 'Treat good and bad customers equally.', 'It would only settle there if somebody counted the refused customers\' losses. The firm\'s own books do not.'],
      ['-', 'Refuse only the people who really would steal.', 'It would like to. A score cannot separate the two groups cleanly, so every line catches some of the wrong people.']),
    q('A clinic\'s model double-books patients it thinks will not turn up. Whose losses does the clinic\'s own dashboard leave out?',
      ['-', 'Nobody\'s. Double booking fills the empty slots, so everyone gains.', 'The clinic gains. Somebody who did turn up is sitting there for two hours because of a guess.'],
      ['+', 'Those of patients who came and had to wait.', 'Yes. The error lands on them and never shows up as a cost to the clinic.'],
      ['-', 'Those of the vendor, whose model gets the blame for bad days.', 'The vendor was paid. Ask who bears the cost when the guess about a person is wrong.']));
  add('pile', 'line', 'Shared scores concentrate errors on the same people',
    q('Ten insurers each wrongly refuse 3 percent of good customers. They switch to one shared score that is also wrong 3 percent of the time. What changes?',
      ['-', 'Nothing. It is 3 percent either way.', 'The average is the same, but before the switch almost nobody was refused by all ten. Now the same 3 percent are.'],
      ['+', 'The same few people are now refused by all ten.', 'Yes. Independent mistakes spread out. Shared ones pile up on a few people.'],
      ['-', 'It gets better, because one well-kept model makes fewer mistakes than ten.', 'The question says it is wrong just as often. And a person hit by the error now has nowhere else to go.']),
    q('Someone flagged by mistake cannot rent, open an account or hire a car, though no court ever found anything. Why is it hard to escape?',
      ['-', 'Questioning a risk score is usually illegal.', 'It is not. The problem is practical: often nobody shows you the evidence or owns the appeal.'],
      ['-', 'Because a flag that several firms agree on is very unlikely to be wrong.', 'They agree because they bought the same score. That is one opinion, repeated.'],
      ['+', 'Many systems repeat one label, and none of them has to prove it.', 'Yes. Add a missing appeal, and you have what the phrase "algorithmic prison" describes.']));

  add('proxy', 'past', 'Proxies carry what you deleted',
    q('You remove "age" from a hiring model. Which remaining field most deserves suspicion?',
      ['-', 'A randomly generated applicant ID.', 'If it is truly random it carries nothing. If it counts upwards, though, look again.'],
      ['+', 'Year of graduation.', 'Yes. It nearly spells out age. That is a proxy.'],
      ['-', 'None, now that the field is gone.', 'The column is gone. The information may still sit in fields that move together with it.']),
    q('A delivery firm offers same-day service by postcode. It never recorded ethnicity. Could the result still be discriminatory?',
      ['+', 'Yes, where housing is divided along those lines.', 'Right. Postcode then stands in for ethnicity. You can treat groups differently without ever storing the group, and you may struggle to detect it.'],
      ['-', 'No. It never had the data to do that.', 'It can still do it, through anything correlated with the missing column. Not having the column only makes it harder to see.'],
      ['-', 'Only if somebody at the firm chose the postcodes with that in mind.', 'The households left out are left out either way. Intent matters for blame, and less for the effect.']));
  add('key', 'past', 'Accuracy against biased labels rewards bias',
    q('Your new model is fairer between groups, but agrees with past human decisions 6 points less. The past decisions were known to be skewed. What do you conclude?',
      ['-', 'It has become worse at the job, so the fairness change should be rolled back.', 'Worse at copying. If the old answers were skewed, a drop in agreement can be what improvement looks like.'],
      ['+', 'Agreement with those decisions is the wrong yardstick.', 'Yes. The answer key has the bias in it. Find a better measure of what you care about.'],
      ['-', 'It has become better, because lower accuracy means less bias.', 'Not always. It could simply be a poor model. You need a measure that does not depend on the skewed answers.']),
    q('A model predicts "number of police stops" and the team calls it a prediction of crime. What is the first thing to ask?',
      ['-', 'Whether the model is large enough.', 'It would predict the same column more closely, whatever that column really measures.'],
      ['-', 'Whether there are enough years of data.', 'More rows of the wrong measurement give you more confidence in the wrong thing.'],
      ['+', 'Whether stops record crime, or where officers were sent.', 'Yes. What the target column really records matters more than how well you fit it.']));

  add('recourse', 'appeal', 'Recourse has to be built in',
    q('A customer was refused eleven months ago and asks why. Which missing piece makes a good answer impossible?',
      ['-', 'A monthly dashboard of refusals.', 'Useful for spotting patterns. It says nothing about why this one person was refused.'],
      ['+', 'The inputs and model version used that day.', 'Yes. Without them nobody can replay it, and today\'s data may say something else.'],
      ['-', 'A larger training set.', 'It might have changed the decision. It cannot explain the one that was made.']),
    q('Support staff can see that a score is wrong but have no way to change the outcome. What is missing?',
      ['+', 'A person with authority to overturn it.', 'Yes. A human who can only read the screen aloud is not a review.'],
      ['-', 'A more accurate score, so that this stops happening.', 'It will still be wrong sometimes. Something has to happen on those days.'],
      ['-', 'Better training for staff in how the score is calculated.', 'They already know it is wrong. Knowing why does not give them a button to press.']));
  add('bucket', 'appeal', 'Judged by the crowd you resemble',
    q('Every fact stored about Dana is correct. The model still rates her a poor risk because people in her line of work tend to miss payments. What went wrong?',
      ['-', 'Bad data. Her record needs correcting.', 'There is nothing to correct. That is what makes this kind of error so hard to contest.'],
      ['-', 'Nothing went wrong, because the statistics about her line of work are sound.', 'Sound about the group. Dana has never missed a payment and is being charged for others who did.'],
      ['+', 'She was judged by a group and not by what she did.', 'Yes. That is stereotyping with numbers, and clean data does not prevent it.']),
    q('Which statement is about the person, and not about people who resemble them?',
      ['+', '"He returned his last four library books."', 'Yes. His own record, and he could check and dispute it.'],
      ['-', '"Users with his kind of phone return fewer books."', 'That is about other people who happen to own the same phone.'],
      ['-', '"His street has a high rate of late returns."', 'That is about his neighbours.']));

  add('spiral', 'loop', 'Decisions feed the next prediction',
    q('An app shows new sellers lower in search because they have few reviews. What is likely?',
      ['-', 'Good sellers soon catch up.', 'Quality needs to be seen first. Low placement means few sales, so few reviews, so low placement.'],
      ['+', 'They stay low, because few people see them.', 'Yes. Few views, few sales, few reviews, and round again. The rule produces the evidence that justifies it.'],
      ['-', 'Nothing changes, because a ranking only describes the sellers.', 'It would, if nobody acted on it. Buyers click what is on top, so the ranking changes the thing it measures.']),
    q('A school gives extra teaching to pupils a test predicts will do well. After five years the prediction looks very accurate. What should you suspect?',
      ['+', 'The extra teaching helped to make it true.', 'Yes. When a forecast hands out the help, its accuracy partly measures its own effect.'],
      ['-', 'The test finds natural ability.', 'Possibly a little, but you cannot tell. The chosen pupils were also taught more.'],
      ['-', 'The test is too strict, and should be passing more of the pupils.', 'Then more would benefit from the teaching. It still would not show that the test measures ability.']));
  add('whole', 'loop', 'Draw the whole system, people included',
    q('Two shops\' pricing programs have never exchanged a message, yet both prices rose. Which explanation fits what you saw?',
      ['-', 'A hidden link between them, such as a shared server.', 'None is needed. Each only had to see prices and learn how the other reacts.'],
      ['-', 'A quiet deal between the owners, who told the programs.', 'That is how it used to be done. Learners that watch each other can get there with no deal at all.'],
      ['+', 'Each learned that a price cut gets answered and does not pay.', 'Yes. The effect lives between the two systems, so studying one alone would miss it.']),
    q('You are reviewing a chatbot that reduces support calls. Which diagram is most likely to reveal an unwanted loop?',
      ['-', 'One of every service it calls, with the queues and databases in between.', 'It shows the software well, but the customers who give up and leave are not on it.'],
      ['+', 'One with customers, agents, staff budgets and the bot.', 'Yes. Fewer calls may mean fewer staff, so longer waits, so more use of the bot, whether or not it helps.'],
      ['-', 'One of the conversation, with each reply the bot can give and what follows.', 'Too close in. The loop runs through people and budgets.']));

  add('combine', 'dots', 'Dull fields combine into intimate facts',
    q('"It\'s only door-badge times, nothing personal." What can a year of them show?',
      ['-', 'When each door was opened, which is useful for security and not much else.', 'Each row, yes. A year of rows shows prayer breaks, medical appointments, who arrives together and whose hours collapsed in March.'],
      ['+', 'Routines, illness, beliefs and relationships.', 'Yes. The pattern is the sensitive part, not any single row.'],
      ['-', 'Nothing about anybody, provided that names are replaced with numbers.', 'A routine is close to a signature. One known person\'s arrival times would identify their number.']),
    q('A bus company wants to know which stops are crowded at which hours. Which design fits best?',
      ['-', 'Store each phone\'s route under a random ID.', 'A route from one home to one workplace points at one person, whatever the ID says. And the question was about stops.'],
      ['+', 'Count devices per stop per hour and keep the counts.', 'Yes. The question is about stops, so store facts about stops.'],
      ['-', 'Collect nothing, as location data can be misused.', 'Better buses are a real good. There is a way to get them without the biographies.']));
  add('customer', 'dots', 'Who is the tracking for?',
    q('A free game logs how long you pause on each screen, keeps it for six years and sells audiences. Who is the customer?',
      ['+', 'The advertiser.', 'Yes. The player\'s attention is what is sold. When interests clash, the paying side tends to win.'],
      ['-', 'The player, since they are the one using it.', 'Using something and paying for it are different roles. Here they belong to different people.'],
      ['-', 'Nobody, since the game is free.', 'Someone is paying for the servers. Finding out who explains most design decisions.']),
    q('Three teams use the same log of search clicks. Whose use is mainly for somebody other than the searcher?',
      ['-', 'The team that moves often-clicked results nearer to the top.', 'She gains from that: her next search is better.'],
      ['+', 'The team that builds lists of people by worry and rents them out.', 'Yes. Same rows, but this use serves whoever pays for the list.'],
      ['-', 'The team that tries out two page layouts to see which confuses fewer people.', 'She gains from the clearer page, and nobody needs her name for it.']));
  add('hide', 'dots', '"Nothing to hide" depends on who is in charge',
    q('"I don\'t mind being tracked, I have nothing to hide." What does this overlook?',
      ['-', 'That everybody has some secret.', 'Perhaps, but that misses the stronger point. The speaker may really be safe. Others are not.'],
      ['-', 'That encryption would protect the data anyway.', 'Encryption protects against outsiders. The question here is about the party collecting.'],
      ['+', 'That others are less safe, and that who is in favour can change.', 'Yes. It also assumes the data will never feed decisions about insurance or work.']),
    q('A film app learns when you are ill, from when you watch. "It only improves the suggestions," the team says. When does that stop being a good answer?',
      ['-', 'When the suggestions turn out to be poor.', 'Poor suggestions are a nuisance. Look at who else would like to know about the illness.'],
      ['+', 'When an insurer or employer can use it too.', 'Yes. A harmless purpose today does not bind the next user of the same rows.'],
      ['-', 'When the app adds a new kind of sensor to do it better.', 'A new sensor would tell it more, but the viewing times are already enough. The use is what changes the stakes.']));

  add('hollow', 'yes', 'A yes can be manufactured',
    q('Opt-in jumps from 30 to 88 percent after a redesign that hides "decline" behind a settings page. What did the redesign raise?',
      ['-', 'People\'s trust.', 'Their feelings did not change overnight. The amount of work needed to say no did.'],
      ['+', 'The effort it takes to refuse.', 'Yes. The number measures the screen. Meaningful agreement may even have fallen.'],
      ['-', 'How well people understand the question.', 'Nothing was explained better. The exit was moved.']),
    q('Which of these would count as a proper yes?',
      ['-', 'Carrying on past a banner about data use.', 'Scrolling is what people do to read. Silence or carrying on is not agreement.'],
      ['-', 'Ticking one box that covers adverts and research.', 'Two purposes, one answer. Somebody who wants to help research must also accept the adverts.'],
      ['+', 'Pressing "allow" for one purpose, where "don\'t allow" is as easy.', 'Yes. Specific, active, and free to refuse, as long as the words are plain and the service works either way.']));
  add('others', 'yes', 'Data about you describes people who never agreed',
    q('Kemi has never used a messaging app. The app can still suggest her as a contact to strangers. How?',
      ['+', 'People who know her uploaded their contacts.', 'Yes. Their consent was used for her data. She was never asked.'],
      ['-', 'She signed up once and forgot.', 'No need. A few friends sharing contacts is plenty, as the town showed.'],
      ['-', 'The app tried numbers at random until one matched.', 'It does not have to guess when her friends supply it.']),
    q('Your cousin sends a spit sample to a DNA-testing firm and agrees to everything. Whose data does the firm now hold?',
      ['-', 'Only your cousin\'s, since only your cousin signed.', 'Close relatives share long stretches of DNA. One signature covered a family.'],
      ['+', 'Your cousin\'s, and some of yours.', 'Yes. Relatives share DNA, so one yes describes people who were never asked.'],
      ['-', 'Nobody\'s, because a sample is not data until it is published.', 'The firm turned it into data on the first day. Publishing it is a separate step.']));
  add('leave', 'yes', 'Leaving has a price',
    q('"Anyone who dislikes our terms is free to leave." When is that weakest?',
      ['-', 'When the terms are long.', 'That hurts understanding. It does not change what leaving costs.'],
      ['+', 'When their school, friends and job all use it.', 'Yes. Network effects raise the price of leaving until it is hardly a choice.'],
      ['-', 'When there is a rival service that charges a small fee.', 'A rival makes leaving easier, at least for those who can pay and whose friends would follow.']),
    q('Only 2 percent of people ever leave a service that everyone\'s employer uses. The team reads this as approval. What is wrong with that?',
      ['-', 'Two percent is too small a sample.', 'It may be thousands of people. The sample is not the problem.'],
      ['+', 'Staying is what you see when leaving costs too much.', 'Yes. Low departure can mean love, or it can mean there is no door. The number alone cannot tell you.'],
      ['-', 'Nothing. People who are unhappy with a service stop using it.', 'They do if they can. Here the rota is posted there.']));

  add('decide', 'dial', 'Privacy is a right to decide',
    q('Someone writes openly online about her divorce, and is angry that her bank learned of it from a firm that trades in personal records. Is she being inconsistent?',
      ['-', 'Yes. Once something has been posted, it is public and anybody may use it.', 'She chose an audience and a purpose. The firm chose another one for her.'],
      ['+', 'No. She chose whom to tell. The bank was not her choice.', 'Yes. Privacy is about who holds the decision, not how much is told.'],
      ['-', 'A little. People who value privacy do not post about their divorce.', 'Then only hermits would have privacy. Most people share some things with some people.']),
    q('A company promises: "We never sell your data." Which right might it still have taken?',
      ['-', 'None, as long as the promise is kept.', 'It covers sale. It says nothing about internal profiling, or letting advertisers pick audiences built from the data.'],
      ['-', 'Your right to see your own posts, photos and messages.', 'You can probably still see those. Look at who decides what is worked out from them.'],
      ['+', 'The say over what is worked out about you, and who acts on it.', 'Yes. That decision can move to the company without a single row being sold.']));
  add('painful', 'dial', 'Correct data can still be the wrong thing to show',
    q('An app congratulates a user on "one year at your new address". The date is right. She moved there to escape someone. What should the design have had?',
      ['+', 'A question first, and a way to say "never mention this".', 'Yes. You cannot detect every painful fact. You can plan for meeting one.'],
      ['-', 'A second source for checking dates.', 'The date was perfect. Accuracy was not what failed.'],
      ['-', 'A model that spots painful house moves and skips them.', 'It would need to infer something even more private, and would still miss some.']),
    q('Which mindset leads to better failure handling for personal data?',
      ['-', '"Our data is clean and well tested, so mistakes will be rare."', 'Rare across millions of people is many people. And clean data can still be unwelcome.'],
      ['+', '"Some of this will be unwelcome. What can the person do then?"', 'Yes. Humility, turned into a feature.'],
      ['-', '"Let us run it past marketing, so that nothing we show looks creepy."', 'That manages appearances. The person still has no way out when it goes wrong.']));

  add('holding', 'store', 'Kept data is exposed to the future',
    q('Your company has never had a breach and has strong security. Is ten years of location history now safe to keep?',
      ['-', 'Yes. A break-in is how data gets out.', 'It is one way. Security does nothing about a court order, a sale of the company, or a new government.'],
      ['+', 'No. A court order, a sale or an insider could reach it.', 'Yes. You are vouching for every future holder of those rows.'],
      ['-', 'Yes, provided that it is encrypted and the keys are kept separately.', 'You hold the keys, so whoever can compel or buy you gets them too.']),
    q('A start-up goes bankrupt. What can happen to its customer database?',
      ['-', 'It has to be deleted on the day the company closes.', 'Not as a rule. A database is an asset, and creditors want assets sold.'],
      ['-', 'It stays with the founders, who promised to look after it.', 'The promise was the company\'s, and the company is being taken apart.'],
      ['+', 'It can be sold with the other assets.', 'Yes. Law may set conditions, but the new owner can end up with the data, whatever tone the old privacy page took.']));
  add('decay', 'store', 'Useful for a while, hazardous for as long as you keep it',
    q('Extending retention of click logs from two years to ten mostly adds what?',
      ['+', 'Exposure.', 'Yes. In the store room, value flattened out while the pile of risk kept growing.'],
      ['-', 'Value, since models improve with more history.', 'For behaviour logs, last month tells you far more than eight years ago. Medical records or accounts would be another story.'],
      ['-', 'Very little, since storage is cheap.', 'The disk is cheap. The breach letter to ten years of customers is not.']),
    q('Why is "hazardous material" a more useful name for personal data than "oil"?',
      ['-', 'Because most of the data is worthless.', 'Hazardous materials are often very useful. That is why anybody handles them.'],
      ['+', 'Because you store little of it, label it and dispose of it.', 'Yes. The name admits use and danger together, and suggests a procedure. "Oil" suggests a bigger tank.'],
      ['-', 'Because holding personal data without a licence is illegal.', 'It is not. It needs a reason, care and an end date.']));

  add('purpose', 'river', 'Purpose first, then the minimum',
    q('"Log everything, we may find a use." Which principle does that break first?',
      ['+', 'Purpose limitation.', 'Yes. A purpose found later is by definition not the one you collected for.'],
      ['-', 'Availability.', 'The logs may be highly available. That is part of the worry.'],
      ['-', 'None, if the logs are encrypted.', 'Encryption protects what you hold. This is about whether you should hold it.']),
    q('You need a chart of visits per hour. Which record is enough?',
      ['-', 'User ID, exact time and IP address.', 'It would work, and it stores three things the chart never uses.'],
      ['+', 'The hour and a count.', 'Yes. The smallest thing that answers the question.'],
      ['-', 'Hashed user ID and exact time.', 'A hash still points to the same person each time, so their routine stays visible.']));
  add('teeth', 'river', 'Rules work when enforcement is real',
    q('A town sets a very large fine for over-collecting, but inspects almost nobody. What did the model show?',
      ['-', 'Firms fall into line to avoid the fine.', 'Firms weigh the fine by the chance of paying it. Large times almost never is small.'],
      ['+', 'Little changes, because the fine almost never arrives.', 'Yes. And the firms that behave are undercut by the ones that do not.'],
      ['-', 'Rules make no difference, because firms always find a way round them.', 'Raise the inspection rate and trust recovers. The weak part was enforcement.']),
    q('You run the one app that collects only what it needs. Rivals take more and earn more. What would help you most to stay that way?',
      ['-', 'Matching them for a year.', 'That is the reasoning every rival is using. In the game, it drained the town.'],
      ['+', 'A modest fine, with inspectors who really come.', 'Yes. It removes the reward for taking extra, so behaving well no longer costs you the business.'],
      ['-', 'A public pledge that all five firms sign, with nobody checking it.', 'Each signer still gains by taking a little more, and nobody would find out.']));
  add('balance', 'river', 'Collecting is a risk, and so is forbidding it',
    q('A hospital group argues that strict data rules would block research that saves lives. How should you take it?',
      ['-', 'As an excuse. Firms always say that.', 'Sometimes it is one. But pooled records have a real chance of revealing better treatment.'],
      ['-', 'As decisive. Saving lives comes before privacy.', 'Privacy protects lives too. People who fear exposure may avoid care.'],
      ['+', 'As a real cost, to weigh against the risks in this case.', 'Yes. Over-tight and over-loose rules both hurt people. The work is in the balance.']),
    q('Researchers need answers from records held by thirty clinics. Pooling them all in one place feels risky, and so does doing nothing. What is worth trying first?',
      ['-', 'Copy everything to the researchers, without names.', 'Without names, a birth date, a postcode and a clinic visit can still single out a person.'],
      ['+', 'Send the question to the records and return only totals.', 'Yes. It keeps much of the benefit with far fewer copies. Very small totals still need care.'],
      ['-', 'Wait for a method with no risk at all.', 'There will not be one, and waiting has its own cost in patients.']));

  const byRoom = {};
  Object.keys(Q).forEach(k => (byRoom[Q[k].room] = byRoom[Q[k].room] || []).push(k));
  window.Questions = { all: Q, byRoom: byRoom };
})();
