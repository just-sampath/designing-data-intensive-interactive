/* Saved progress, rooms, the map mobile, pace, checks and returning questions. */
(function () {
  'use strict';
  var CW = window.CW, h = CW.h, rooms = CW.rooms, bank = CW.questions;
  var KEY = 'ddia.01.state', SHARED = 'ddia.progress.01';
  var state = { pace: null, done: {}, last: null, slips: [], spot: null };
  var mounted = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  try {
    var raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && typeof raw === 'object') { for (var k in state) { if (raw[k]) { state[k] = raw[k]; } } }
  } catch (e) { /* storage is off; the workshop still works, it just forgets */ }

  state.slips = state.slips.filter(function (s) { return (bank[s.room] || []).some(function (x) { return x.idea === s.idea; }); });

  function pace() { return state.pace || 'full'; }
  function route() { return rooms.filter(function (r) { return pace() === 'full' || r.core; }); }
  function roomOf(slug) { return rooms.filter(function (r) { return r.slug === slug; })[0]; }
  function mins(r) { return pace() === 'quick' ? r.quick : r.min; }
  function nextOf(slug) {
    var i = rooms.indexOf(roomOf(slug)), list = route();
    for (var j = i + 1; j < rooms.length; j++) { if (list.indexOf(rooms[j]) >= 0) { return rooms[j]; } }
    return null;
  }
  function save() {
    var list = route(), last = roomOf(state.last) || list[0];
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      localStorage.setItem(SHARED, JSON.stringify({
        done: list.filter(function (r) { return state.done[r.slug]; }).length,
        total: list.length, last: last.title, updated: Date.now()
      }));
    } catch (e) { /* nothing to save to */ }
  }

  /* ---- the ceiling rail and the menu ---- */
  function paintRail(current) {
    var nav = CW.clear($('.rail-rooms'));
    rooms.forEach(function (r, i) {
      nav.appendChild(h('a.tag-' + (i % 3) + (state.done[r.slug] ? '.done' : '') + (r.slug === current ? '.here' : ''), {
        href: '#' + r.slug, title: (i + 1) + '. ' + r.title, 'aria-current': r.slug === current ? 'page' : null,
        'aria-label': 'Room ' + (i + 1) + ', ' + r.title + (state.done[r.slug] ? ', finished' : '')
      }, h('span', null, String(i + 1))));
    });
    var at = rooms.indexOf(roomOf(current));
    $('.rail-where').textContent = at >= 0 ? 'Room ' + (at + 1) + ' of ' + rooms.length : 'Rooms';
  }
  function openMenu() {
    var d = $('#menu');
    CW.clear(d);
    d.appendChild(h('div.menu-head', null, h('h2', { id: 'menu-title' }, 'Rooms'), CW.button('Close', function () { d.close(); }, 'plain')));
    d.appendChild(paceControl());
    d.appendChild(h('ol.menu-list', null, rooms.map(function (r) {
      var skip = pace() === 'quick' && !r.core;
      return h('li', null, h('a', { href: '#' + r.slug, onclick: function () { d.close(); }, 'aria-current': r.slug === state.view ? 'page' : null },
        h('b', null, r.title), h('span', null, state.done[r.slug] ? 'Finished' : skip ? 'Not in quick pass' : mins(r) + ' min')));
    })));
    d.appendChild(h('p.menu-foot', null, h('a', { href: '#home', onclick: function () { d.close(); } }, 'Workshop map'),
      h('a', { href: '#cheat', onclick: function () { d.close(); } }, 'Cheat sheet'), h('a', { href: '../../index.html' }, 'All chapters'),
      h('a', { href: '../02-nonfunctional-requirements/index.html' }, 'Next chapter')));
    d.showModal();
  }
  $('.rail-menu').addEventListener('click', openMenu);
  $('#menu').addEventListener('click', function (e) { if (e.target === this) { this.close(); } });

  /* ---- pace ---- */
  function total(p) {
    return rooms.reduce(function (t, r) { return t + (p === 'full' ? r.min : r.core ? r.quick : 0); }, 0);
  }
  function paceControl() {
    return CW.seg('Pace', [['quick', 'Quick pass, ' + total('quick') + ' min'], ['full', 'Full tour, ' + total('full') + ' min']], pace(), function (v) {
      state.pace = v;
      save();
      paintHome();
      foldAll();
      rooms.forEach(function (r) {
        if (!mounted[r.slug] || !bank[r.slug].some(function (x) { return x.extra; })) { return; }
        var sec = $('.room[data-room="' + r.slug + '"]');
        mountTest(sec, r.slug);
        mountCheck(sec, r.slug);
      });
      if (state.view) { paintRail(state.view); paintNext(state.view); paintHead(state.view); }
      $$('.pace .seg').forEach(function (s) { s.set(v, true); });
    });
  }
  function foldAll() {
    $$('details.fold').forEach(function (d) {
      if (!d.dataset.name) { d.dataset.name = $('summary', d).textContent; }
      d.open = pace() === 'full';
      $('summary', d).textContent = pace() === 'quick' ? d.dataset.name + ' (left out of the quick pass)' : d.dataset.name;
    });
  }

  /* ---- the map ---- */
  var map, mapPlates = {}, COL = ['red', 'blue', 'yellow'], SHAPES = ['tab', 'fin', 'leaf', 'disc'];
  function buildMap() {
    var nav = $('#contents'), title = $('#site-title'), lastTurn = 0;
    rooms.forEach(function (r, i) {
      var a = h('a.plate.map-plate.sh-' + SHAPES[(i * 3) % 4], { href: '#' + r.slug }, h('span.map-n', null, String(i + 1)), h('span.plate-t', null, r.name));
      nav.appendChild(a);
      mapPlates[r.slug] = a;
    });
    map = new CW.Mobile(nav, {
      breeze: true, slack: 30,
      build: function (w) {
        var cols = w < 560 ? 1 : w < 1000 ? 2 : 3, cw = w / cols;
        var per = Math.ceil(rooms.length / cols);
        var tall = w >= 1000, pw = Math.min(cols === 1 ? 168 : tall ? 210 : 178, cw / 2 - 14), roots = [];
        function node(r) {
          var on = state.done[r.slug], out = pace() === 'quick' && !r.core;
          return { kind: 'plate', id: r.slug, el: mapPlates[r.slug], mass: on ? 1.6 : out ? 0.35 : 0.5, drop: 12, w: pw };
        }
        function column(list, c) {
          var rows = [], below = null, arm = cw / 2 - pw / 2 - 6;
          for (var i = 0; i < list.length; i += 2) { rows.push(list.slice(i, i + 2)); }
          for (var j = rows.length - 1; j >= 0; j--) {
            var pair = rows[j], shift = (j % 2 ? 1 : -1) * Math.min(14, arm * 0.08), arms;
            arms = [{ x: -arm + (shift > 0 ? shift : 0), node: node(pair[0]) }];
            arms.push(pair[1] ? { x: arm + (shift < 0 ? shift : 0), node: node(pair[1]) } : { x: arm * 0.55, node: { kind: 'plate', id: 'bob' + c, el: bob(c), mass: 0.9, drop: 26 } });
            if (below) { arms.push({ x: 0, node: below }); }
            below = { kind: 'beam', id: 'm' + c + '-' + j, drop: j === 0 ? 34 + (c % 3) * (tall ? 40 : 22) : tall ? 156 : 116, unit: 7, max: 11, bow: 0.0011, arms: arms, from: (c + j) % 2 ? 9 : -9 };
          }
          return below;
        }
        for (var c = 0; c < cols; c++) { roots.push({ x: cw * (c + 0.5), y: 0, node: column(rooms.slice(c * per, (c + 1) * per), c) }); }
        return roots;
      },
      onDraw: function (m) {
        var b = m.beams['m0-0'];
        if (!b) { return; }
        var turn = Math.round(Math.max(-24, Math.min(24, b.th * 180 / Math.PI * 3)));
        if (turn !== lastTurn) { lastTurn = turn; title.style.setProperty('--turn', turn); }
      }
    });
  }
  var bobs = {};
  function bob(c) { if (!bobs[c]) { bobs[c] = h('div.bob', { 'aria-hidden': 'true' }); } return bobs[c]; }

  function paintHome() {
    var list = route(), done = list.filter(function (r) { return state.done[r.slug]; }).length;
    rooms.forEach(function (r, i) {
      var a = mapPlates[r.slug], on = !!state.done[r.slug];
      a.className = a.className.replace(/ (dip-\w+|red|blue|yellow|bare|out)\b/g, '') + ' ' + (on ? COL[i % 3] : 'bare') + (!on ? ' dip-' + COL[i % 3] : '') + (!on && pace() === 'quick' && !r.core ? ' out' : '');
      a.setAttribute('aria-label', 'Room ' + (i + 1) + ': ' + r.title + (on ? '. Finished' : '. ' + mins(r) + ' minutes'));
    });
    var go = CW.clear($('#home-go')), resume = roomOf(state.last);
    var target = resume && !state.done[resume.slug] ? resume : list.filter(function (r) { return !state.done[r.slug]; })[0];
    if (target) {
      go.appendChild(h('a.btn.main', { href: '#' + target.slug, onclick: function () { carryOn = true; } }, (state.last ? 'Carry on: ' : 'Start: ') + target.title));
    } else { go.appendChild(h('a.btn.main', { href: '#cheat' }, 'Open the cheat sheet')); }
    if (state.last && target) { go.appendChild(h('a.btn.plain', { href: '#cheat' }, 'Cheat sheet')); }
    var spot = target && state.spot && state.spot.room === target.slug && state.spot.at > 0 ? state.spot.name : '';
    if (done || spot) {
      go.appendChild(h('p.home-count', null, (spot ? 'You stopped at “' + spot + '”. ' : '') + (done ? done + ' of ' + list.length + ' rooms finished' + (target ? '.' : '. It hangs level.') : '')));
    }
    var left = CW.clear($('#left-out'));
    if (pace() === 'quick') {
      left.appendChild(h('h2', null, 'What the quick pass leaves out'));
      left.appendChild(h('p', null, 'These ' + rooms.filter(function (r) { return !r.core; }).length + ' rooms, and the folded sections inside the others. Here is the short version of each; open any of them whenever you like.'));
      left.appendChild(h('ul.gists', null, rooms.filter(function (r) { return !r.core; }).map(function (r) {
        return h('li', null, h('a', { href: '#' + r.slug }, r.title), h('p', null, r.gist));
      })));
    }
    if (map) { map.layout(); }
  }

  /* ---- questions ---- */
  function shuffle(list, seed) {
    var out = list.slice(), r = CW.rng(seed);
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }
  /** The ideas a room asks about at this pace. The quick pass skips what its folded sections teach. */
  function ideas(slug) { return bank[slug].filter(function (x) { return pace() === 'full' || !x.extra || !roomOf(slug).core; }); }
  var qn = 0;
  /** One question with its own little scale: the right answer brings the beam level. */
  function ask(item, form, onAnswer) {
    var q = item[form], name = 'q' + (++qn), answered = false;
    var scale = h('div.q-scale', { 'aria-hidden': 'true', hidden: true }), reply = CW.live('q-reply');
    var weight = 0, tone = 'bare';
    var qp = CW.plate('Question', { color: 'white' }), ap = CW.plate('Answer', { color: 'bare' });
    var m = new CW.Mobile(scale, {
      pluck: false, slack: 26,
      build: function (w) {
        return [{ x: w / 2, y: 0, node: { kind: 'beam', id: 'q', drop: 12, unit: 7, max: 15, from: -15, arms: [
          { x: -w * 0.3, node: { kind: 'plate', id: 'l', el: qp, mass: 2, drop: 12 } },
          { x: w * 0.3, node: { kind: 'plate', id: 'r', el: ap, mass: weight, drop: 12 } }] } }];
      }
    });
    var opts = h('div.q-opts');
    var box = h('fieldset.q', null, h('legend', null, q.q), opts, scale, reply);
    shuffle(q.o, q.q.length * 7 + q.q.charCodeAt(0)).forEach(function (o) {
      var ok = o === q.o[0];
      opts.appendChild(h('button.q-opt', { type: 'button', name: name, onclick: function () {
        if (answered) { return; }
        answered = true;
        weight = ok ? 2 : o === q.o[1] ? 5 : 0.6;
        tone = ok ? 'yellow' : 'red';
        ap.classList.remove('bare');
        ap.classList.add(tone);
        scale.hidden = false;
        m.layout();
        $$('button', opts).forEach(function (b) { b.disabled = true; if (b.dataset.ok) { b.classList.add('right'); } });
        this.classList.add('chosen');
        CW.say(reply, '<p><strong>' + (ok ? 'Level.' : 'It tips.') + '</strong> ' + o[1] + '</p>' +
          (ok ? '' : '<p>The answer that balances: <b>' + q.o[0][0] + '.</b></p>'), ok ? 'good' : 'bad');
        CW.hand(reply);
        onAnswer(ok);
      }, 'data-ok': ok ? '1' : null }, o[0]));
    });
    return box;
  }
  function slip(slug, idea, form) {
    state.slips = state.slips.filter(function (s) { return !(s.room === slug && s.idea === idea); });
    state.slips.push({ room: slug, idea: idea, form: form === 'a' ? 'b' : 'a' });
    save();
  }
  function find(slug, idea) { return bank[slug].filter(function (x) { return x.idea === idea; })[0]; }

  function finish(slug) {
    state.done[slug] = 1;
    save();
    paintRail(slug);
    paintNext(slug);
    paintHome();
  }

  function mountReturns(sec, slug) {
    var host = CW.clear($('.returns', sec));
    var due = state.slips.filter(function (s) { return s.room !== slug && roomOf(s.room); })[0];
    if (!due) { return; }
    var item = find(due.room, due.idea);
    if (!item) { return; }
    var skip = CW.button('Not now', function () { CW.clear(host); }, 'plain');
    host.appendChild(h('div.ret-head', null, h('h3', null, 'Back for another try: ' + item.name), skip));
    host.appendChild(ask(item, due.form, function (ok) {
      state.slips = state.slips.filter(function (s) { return s !== due; });
      if (!ok) { slip(due.room, due.idea, due.form); }
      save();
      skip.textContent = 'Close';
      if (!ok) { host.appendChild(h('p', null, 'It will come round again. ', h('a', { href: '#' + due.room }, 'Reread ' + roomOf(due.room).title))); }
    }));
  }

  function mountTest(sec, slug) {
    var host = $('.testout', sec), items = ideas(slug);
    if (!items.length) { host.remove(); return; }
    var open = CW.button('I know this. Test me', function () {
      CW.clear(host);
      var right = 0, asked = 0, missed = [], end = CW.live('q-end');
      host.appendChild(h('div.ret-head', null, h('h3', null, items.length === 1 ? 'One question to skip this room' : items.length + ' questions to skip this room'),
        CW.button('Close', function () { CW.clear(host); host.appendChild(open); }, 'plain')));
      var row = h('div.q-row');
      items.forEach(function (it) {
        row.appendChild(ask(it, 'b', function (ok) {
          asked++;
          if (ok) { right++; } else { missed.push(it); slip(slug, it.idea, 'b'); }
          if (asked < items.length) { return; }
          if (!missed.length) {
            finish(slug);
            var n = nextOf(slug);
            CW.say(end, '<p><strong>All level. This room is painted.</strong> ' + (n ? '<a class="btn main" href="#' + n.slug + '">Go to ' + n.title + '</a>' : '') + '</p>', 'good');
          } else {
            CW.say(end, '<p><strong>Worth a visit for ' + missed.map(function (x) { return x.name; }).join(' and ') + '.</strong> You can skim the rest.</p>', 'bad');
            var bay = $$('.bay', sec)[Math.min(missed[0].at, $$('.bay', sec).length - 1)];
            end.appendChild(CW.button('Take me there', function () { bay.scrollIntoView({ block: 'start', behavior: CW.still.matches ? 'auto' : 'smooth' }); }));
          }
        }));
      });
      host.appendChild(row);
      host.appendChild(end);
    }, 'plain');
    CW.clear(host).appendChild(open);
  }

  function mountCheck(sec, slug) {
    var host = CW.clear($('.check', sec)), items = ideas(slug), left = items.length, wrong = 0;
    if (!items.length) { return; }
    host.appendChild(h('h3', null, 'Does it hang level?'));
    host.appendChild(h('p', null, items.length === 1 ? 'One question before you go.' : 'Quick check. If one tips, the idea comes back later in a different form.'));
    var row = h('div.q-row'), end = CW.live('q-end');
    items.forEach(function (it) {
      row.appendChild(ask(it, 'a', function (ok) {
        left--;
        if (ok) { state.slips = state.slips.filter(function (s) { return !(s.room === slug && s.idea === it.idea); }); }
        else { wrong++; slip(slug, it.idea, 'a'); }
        if (left) { return; }
        finish(slug);
        CW.say(end, wrong ? '<p><strong>Room finished.</strong> ' + (wrong === 1 ? 'One idea' : wrong + ' ideas') + ' will meet you again in a later room.</p>'
          : '<p><strong>All level.</strong> Move on; you have this one.</p>', wrong ? '' : 'good');
      }));
    });
    host.appendChild(row);
    host.appendChild(end);
  }

  function paintHead(slug) {
    var r = roomOf(slug), sec = $('.room[data-room="' + slug + '"]');
    $('.room-time', sec).textContent = 'About ' + mins(r) + ' minutes' + (pace() === 'quick' && !r.core ? '. Not part of the quick pass, but open all the same.' : '');
  }
  function paintNext(slug) {
    var sec = $('.room[data-room="' + slug + '"]'), host = CW.clear($('.onward', sec)), n = nextOf(slug), isDone = !!state.done[slug];
    if (n) { host.appendChild(h('a.btn.main', { href: '#' + n.slug }, 'Next: ' + n.title)); }
    else { host.appendChild(h('a.btn.main', { href: '#cheat' }, 'Open the cheat sheet')); }
    host.appendChild(CW.button(isDone ? 'Finished. Undo' : 'Mark as finished', function () {
      if (state.done[slug]) { delete state.done[slug]; save(); paintRail(slug); paintNext(slug); paintHome(); } else { finish(slug); }
    }, 'plain'));
    host.appendChild(h('a.btn.plain', { href: '#home' }, 'Map'));
  }

  /* ---- the exhibits inside a room: a way to jump to them, and the last one you reached ---- */
  function stops(sec) { return $$('.bay', sec).concat($$('.check', sec).filter(function (c) { return c.firstChild; })); }
  function stopName(el) { return el.classList.contains('bay') ? $('.ex-head h3', el).textContent : 'Quick check'; }
  function goTo(el) {
    var head = $('h3', el);
    el.scrollIntoView({ block: 'start', behavior: CW.still.matches ? 'auto' : 'smooth' });
    head.tabIndex = -1;
    head.focus({ preventScroll: true });
  }
  function paintInside(sec, slug) {
    var host = CW.clear($('.inside', sec)), list = stops(sec), spot = state.spot;
    host.hidden = list.length < 2;
    host.appendChild(h('ul', null, list.map(function (el, i) {
      var here = spot && spot.room === slug && spot.at === i && i > 0 && !state.done[slug];
      return h('li', null, h('button', { type: 'button', onclick: function () { goTo(el); } }, stopName(el), here ? h('em', null, 'you stopped here') : null));
    })));
  }
  var settling = 0;
  window.addEventListener('scroll', function () {
    if (settling || !state.view) { return; }
    settling = setTimeout(function () {
      settling = 0;
      if (!state.view) { return; }
      var at = -1, list = stops($('.room[data-room="' + state.view + '"]'));
      list.forEach(function (el, i) { if (el.getBoundingClientRect().top < window.innerHeight * 0.55) { at = i; } });
      if (at < 0 || (state.spot && state.spot.room === state.view && state.spot.at === at)) { return; }
      state.spot = { room: state.view, at: at, name: stopName(list[at]) };
      save();
    }, 400);
  }, { passive: true });

  /** On wide screens the outcome and the thing to notice stand side by side. */
  function pairUp(bay) {
    var stage = $('.ex-stage', bay), notice = $('.ex-notice', bay), res = stage && stage.lastElementChild;
    if (!notice || !res.classList.contains('result')) { return; }
    if (['chart', 'draw', 'truth-m', 'pair-m', 'lr', 'rack', 'hall'].some(function (c) { return $('.' + c, stage); })) { return; }
    stage.appendChild(h('div.ex-foot', null, res, notice));
  }

  function mount(slug) {
    var r = roomOf(slug), sec = $('.room[data-room="' + slug + '"]');
    if (!mounted[slug]) {
      mounted[slug] = 1;
      sec.setAttribute('aria-labelledby', 'h-' + slug);
      sec.insertBefore(h('header.room-head', null,
        h('h2', { id: 'h-' + slug, tabindex: '-1' }, r.title),
        h('p.ask', null, r.ask), h('p.room-time'), h('div.testout'), h('nav.inside', { 'aria-label': 'In this room' })), sec.firstChild);
      sec.insertBefore(h('div.returns'), sec.children[1]);
      sec.appendChild(h('p.takeaway', null, h('b', null, 'Takeaway'), ' ', r.take));
      sec.appendChild(h('div.check'));
      sec.appendChild(h('div.onward'));
      $$('[data-ex]', sec).forEach(function (el) {
        CW.ex[el.dataset.ex](el, { finish: function () { finish(slug); } });
        if (el.classList.contains('bay')) { pairUp(el); }
      });
      mountTest(sec, slug);
      mountCheck(sec, slug);
    }
    paintHead(slug);
    paintInside(sec, slug);
    mountReturns(sec, slug);
    paintNext(slug);
  }

  /* ---- moving between rooms ---- */
  var first = true, carryOn = false;
  function go() {
    var slug = location.hash.slice(1) || 'home', r = roomOf(slug);
    if (!r && slug !== 'cheat') { slug = 'home'; }
    $$('main > section').forEach(function (s) { s.hidden = true; });
    state.view = r ? slug : null;
    if (r) {
      state.last = slug;
      save();
      var sec = $('.room[data-room="' + slug + '"]');
      sec.hidden = false;
      mount(slug);
      document.title = r.title + ' | Counterweight';
    } else {
      $(slug === 'cheat' ? '#view-cheat' : '#view-home').hidden = false;
      document.title = (slug === 'cheat' ? 'Cheat sheet | Counterweight' : 'Counterweight: trade-offs in data systems architecture');
      if (slug === 'home') { paintHome(); }
    }
    paintRail(r ? slug : null);
    if (!first) {
      window.scrollTo(0, 0);
      var head = r ? $('#h-' + slug) : $('#main');
      head.focus({ preventScroll: true });
      if (r && carryOn && state.spot && state.spot.room === slug) {
        var stop = stops(sec)[state.spot.at];
        if (stop) { stop.scrollIntoView({ block: 'start', behavior: 'auto' }); }
      }
    }
    carryOn = false;
    first = false;
  }

  /* ---- cheat sheet ---- */
  function cheat() {
    var beams = $('#cheat-beams'), lists = $('#cheat-lists');
    CW.cheat.beams.forEach(function (b) {
      beams.appendChild(h('article.cb', null, h('h3', null, b[0]),
        h('div.cb-bar', { 'aria-hidden': 'true' }),
        h('div.cb-side.l', null, h('h4', null, b[1]), h('ul', null, b[2].map(function (x) { return h('li', null, x); }))),
        h('div.cb-side.r', null, h('h4', null, b[3]), h('ul', null, b[4].map(function (x) { return h('li', null, x); })))));
    });
    CW.cheat.lists.forEach(function (l) {
      lists.appendChild(h('article.bit', null, h('h3', null, l[0]), h(l[2] ? 'ol' : 'ul', null, l[1].map(function (x) { return h('li', { html: x }); }))));
    });
  }

  $('.skip').addEventListener('click', function (e) {
    e.preventDefault();
    $('#main').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });

  $('#wipe').addEventListener('click', function () {
    var b = this;
    if (b.dataset.sure) {
      try { localStorage.removeItem(KEY); localStorage.removeItem(SHARED); } catch (e) { /* already gone */ }
      location.hash = '';
      location.reload();
      return;
    }
    b.dataset.sure = '1';
    b.textContent = 'Press again to erase it';
    setTimeout(function () { delete b.dataset.sure; b.textContent = 'Erase my progress'; }, 4000);
  });

  $('#pace').appendChild(paceControl());
  buildMap();
  foldAll();
  cheat();
  save();
  window.addEventListener('hashchange', go);
  go();
})();
