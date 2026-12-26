/* Station 11: three ways to route, a jar that moves, and how the news spreads. */
(function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, L = 'ABCD';

  App.add('s11', '#m-route', function (sel) {
    var mode = 'any', push = true, owner, maps, busy = 0, hops, last = 0, turn = 0;
    var m = K.machine(sel, { name: 'Dispatch', reset: reset, how: 'Tap any jar to ask for it. Then move a jar, turn off the map updates, move another, and ask for that one.', legend: 'A hop is one request over the network, not counting the reply.' });
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'rt-svg'); svg.setAttribute('aria-hidden', 'true');
    var client = el('div', { class: 'rt-box rt-client' }), tier = el('div', { class: 'rt-box rt-tier' }), racks = el('div', { class: 'rt-racks' }), ball = el('div', { class: 'rt-ball', 'aria-hidden': 'true' }, [Art.icon(0, 30)]), board = el('div', { class: 'rt' }, [svg, client, tier, racks, ball]); m.stage.append(board);
    var seg = K.seg({ label: 'Who knows the map?', cls: 'span', value: mode, options: [{ v: 'any', t: 'Every rack' }, { v: 'tier', t: 'A routing tier' }, { v: 'client', t: 'The client' }], on: function (v) { mode = v; fresh(); } });
    var tog = K.toggle({ label: 'Send map updates to everyone', value: true, on: function (v) { push = v; if (v) { Object.keys(maps).forEach(function (k) { maps[k] = owner.slice(); }); draw(); m.say('Everyone subscribed, and got the latest map at once.'); } else m.say('Updates are off. From now on only the two racks involved know about a move.'); } });
    m.add(seg, tog, el('div', { class: 'btns' }, [K.btn('Move jar ' + 5, move), K.btn('Ask for 6 jars at random', function () { many(6); }, 'btn--plain')]));
    var mover = K.$$('.btn', m.side)[0], nextMove = 5;
    function reset() { mode = 'any'; seg.set('any'); push = true; tog.set(true); owner = [0, 1, 2, 3, 0, 1, 2, 3]; nextMove = 5; fresh(); }
    function fresh() { busy++; maps = { client: owner.slice(), tier: owner.slice(), 0: owner.slice(), 1: owner.slice(), 2: owner.slice(), 3: owner.slice() }; hops = []; draw(); m.read('Hops, last request', '--'); m.read('Average', '--'); m.say({ any: 'The client knocks at any rack. That rack answers, or fetches from the right one.', tier: 'Everything goes through the router. It knows the map and holds no data.', client: 'The client has the map and goes straight to the right rack.' }[mode]); }
    function stale(k) { return maps[k].some(function (o, j) { return o !== owner[j]; }); }
    function chip(k) { return '<span class="rt-map' + (stale(k) ? ' is-old' : '') + '">' + (stale(k) ? 'old map' : 'map up to date') + '</span>'; }
    function draw() {
      client.innerHTML = '<strong>Client</strong>' + (mode === 'client' ? chip('client') : '<span class="rt-map is-no">no map</span>'); tier.innerHTML = '<strong>Router</strong>' + chip('tier'); tier.hidden = mode !== 'tier'; board.classList.toggle('has-tier', mode === 'tier');
      racks.innerHTML = ''; for (var r = 0; r < 4; r++) { var jars = el('div', { class: 'rt-jars' }); owner.forEach(function (o, j) { if (o === r) jars.append(el('button', { type: 'button', class: 'rt-jar', 'data-j': j, 'aria-label': 'Ask for jar ' + j, onclick: function (e) { ask(+e.currentTarget.dataset.j); } , html: Art.jar({ fill: 0.75, color: Art.KINDS[[0, 1, 2, 3, 4, 5, 2, 3][j]].c }) + '<span>' + j + '</span>' })); }); racks.append(el('div', { class: 'rt-box rt-rack', 'data-r': r }, [el('strong', { text: 'Rack ' + L[r] }), jars, mode === 'any' ? el('span', { html: chip(r) }) : null])); }
      mover.textContent = 'Move jar ' + nextMove + ' to rack ' + L[(owner[nextMove] + 1) % 4]; lines([]);
    }
    function centre(k) { var n = k === 'client' ? client : k === 'tier' ? tier : racks.children[k], a = n.getBoundingClientRect(), b = board.getBoundingClientRect(); return [a.left - b.left + a.width / 2, a.top - b.top + (k === 'client' || k === 'tier' ? a.height / 2 : 16)]; }
    function lines(path) { var h = ''; for (var i = 1; i < path.length; i++) { var a = centre(path[i - 1]), b = centre(path[i]), same = Math.abs(a[1] - b[1]) < 20; h += '<path d="M' + a + (same ? ' C' + a[0] + ',' + (a[1] - 60) + ' ' + b[0] + ',' + (b[1] - 60) + ' ' : ' L') + b + '"/>'; } svg.innerHTML = h; }
    function plan(j) {
      var path = ['client'], wrong = [], at;
      if (mode === 'tier') path.push('tier');
      if (mode === 'any') { at = turn++ % 4; path.push(at); if (owner[j] !== at) { var to = maps[at][j]; if (to !== owner[j]) wrong.push(at); if (to !== at) path.push(to); at = to; } }
      else { at = maps[mode][j]; path.push(at); if (at !== owner[j]) wrong.push(mode); }
      if (at !== owner[j]) path.push(owner[j]);
      return { path: path, wrong: wrong };
    }
    async function ask(j, quiet) {
      var me = ++busy, p = plan(j); lines(p.path); hops.push(p.path.length - 1);
      if (!Art.still()) { ball.style.opacity = 1; for (var i = 1; i < p.path.length; i++) { var a = centre(p.path[i - 1]), b = centre(p.path[i]); await ball.animate([{ transform: 'translate(' + (a[0] - 15) + 'px,' + (a[1] - 15) + 'px)' }, { transform: 'translate(' + (b[0] - 15) + 'px,' + (b[1] - 15) + 'px)' }], { duration: quiet ? 200 : 480, easing: 'ease-in-out', fill: 'forwards' }).finished; if (me !== busy) return false; } ball.style.opacity = 0; }
      p.wrong.forEach(function (k) { maps[k][j] = owner[j]; });
      draw(); lines(p.path); m.read('Hops, last request', p.path.length - 1, p.wrong.length ? 'bad' : 'good'); m.read('Average', (hops.reduce(function (s, x) { return s + x; }, 0) / hops.length).toFixed(1));
      var names = p.path.map(function (k) { return k === 'client' ? 'client' : k === 'tier' ? 'router' : 'rack ' + L[k]; }).join(', then ');
      m.say((p.wrong.length ? '<strong>Old map.</strong> The request went to the previous owner of jar ' + j + ', which passed it on. Whoever routed it now knows better, for this one jar. ' : '') + 'Path: ' + names + '.'); return true;
    }
    async function many(n) { for (var i = 0; i < n; i++) if (!(await ask(Math.floor(Math.random() * 8), true))) return; }
    function move() { busy++; ball.style.opacity = 0; var j = nextMove, from = owner[j], to = (from + 1) % 4; owner[j] = to; maps[from][j] = to; maps[to][j] = to; if (push) Object.keys(maps).forEach(function (k) { maps[k] = owner.slice(); }); nextMove = (nextMove + 3) % 8; draw(); m.say('Jar ' + j + ' moved from rack ' + L[from] + ' to rack ' + L[to] + '. ' + (push ? 'Everybody with a map was told.' : '<strong>Nobody else was told.</strong> Ask for jar ' + j + '.')); }
    reset(); new ResizeObserver(function () { lines([]); }).observe(board);
  });

  App.add('s11', '#m-gossip', function (sel) {
    var N = 10, mode = 'gossip', cut = false, know, stamp, name, timer, rounds, COL = ['#FFFFFF', '#7CCB0A', '#FFB400', '#FF6FAE', '#6BA8EA', '#19C39E'];
    var m = K.machine(sel, { name: 'How the news spreads', pin: true, reset: function () { mode = 'gossip'; seg.set(mode); reset(); }, how: 'Change the map from the left and watch it travel. Reset, cut the network, then change it on <em>both</em> sides. Compare the two methods.' });
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 420 300'); svg.setAttribute('class', 'gs'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Ten machines, each showing the version of the map it believes'); m.stage.append(svg);
    var seg = K.seg({ label: 'Method', cls: 'span', value: mode, options: [{ v: 'gossip', t: 'Gossip' }, { v: 'board', t: 'Notice board (consensus)' }], on: function (v) { mode = v; reset(); } });
    var wire = K.toggle({ label: 'Cut the network in half', value: false, on: function (v) { cut = v; if (!v) mend(); else m.say('The left six and the right four can no longer reach each other.'); draw(); } });
    m.add(seg, wire, el('div', { class: 'btns span' }, [K.btn('Change the map on the left', function () { change(0); }), K.btn('Change the map on the right', function () { change(9); })]));
    var pos = Array.from({ length: N }, function (_, i) { return i < 6 ? [[60, 60], [150, 40], [40, 150], [140, 130], [70, 240], [165, 215]][i] : [[270, 55], [370, 95], [285, 170], [365, 235]][i - 6]; });
    function side(i) { return i < 6 ? 0 : 1; }
    function reset() { clearInterval(timer); know = Array(N).fill(0); stamp = 0; name = ['1']; cut = false; wire.set(false); rounds = 0; draw(); m.read('Rounds of news', '--'); m.say(mode === 'gossip' ? 'All ten machines believe map 1. In each round, everyone who knows something newer tells one random machine.' : 'The board is three small servers, two on the left and one on the right. A change counts only if at least two of the three agree.'); }
    function change(at) {
      if (mode === 'board' && cut && side(at) === 1) { m.say('<strong>Refused.</strong> The right side reaches one board server of three. Without a majority nothing may change there. Annoying, but there will never be two official maps.'); return; }
      if (stamp >= 5) { m.say('Enough changes for one afternoon. Press Reset to start again.'); return; }
      stamp++; name[stamp] = String(stamp + 1); clearInterval(timer); rounds = 0;
      if (mode === 'board') { know = know.map(function (k, i) { return cut && side(i) === 1 ? k : stamp; }); rounds = 1; draw(); m.read('Rounds of news', 1); m.say('Map ' + name[stamp] + ' was agreed by a majority and sent to every ' + (cut ? 'machine that can be reached. The right side still has the old map and knows it may be old.' : 'subscriber at once.')); return; }
      know[at] = stamp; draw(); m.say('One machine knows map ' + name[stamp] + '. Now it starts talking.'); timer = setInterval(round, 700);
    }
    function round() {
      if (document.hidden) return; rounds++; var was = know.slice();
      was.forEach(function (k, i) { if (!k) return; var peers = pos.map(function (_, x) { return x; }).filter(function (x) { return x !== i && (!cut || side(x) === side(i)); }), p = peers[Math.floor(Math.random() * peers.length)]; if (know[p] < k) know[p] = k; });
      draw(); m.read('Rounds of news', rounds); var kinds = distinct(), quiet = [0, 1].every(function (s) { var g = know.filter(function (k, i) { return !cut || side(i) === s; }); return g.every(function (k) { return k === g[0]; }); });
      if (quiet || rounds > 25) { clearInterval(timer); m.say(kinds > 1 ? (know[0] && know[9] ? '<strong>Split brain.</strong> Each half believes its own map, so one jar can have two owners. Mend the cable to see them settle.' : 'The left knows and the right cannot hear. Now change it on the right as well.') : 'Everybody agrees, after ' + rounds + ' rounds. For a moment some machines were using an old map.'); }
    }
    function mend() { if (distinct() < 2) { m.say('The cable is back.'); return; } if (mode === 'board') { know = know.map(function () { return stamp; }); draw(); m.say('Cable mended. The right side simply catches up with the one official map.'); return; } rounds = 0; clearInterval(timer); timer = setInterval(round, 700); m.say('Cable mended. The two maps meet, and here the newest wins. Anything written under the losing map has to be sorted out.'); }
    function distinct() { return know.filter(function (k, i) { return know.indexOf(k) === i; }).length; }
    function draw() {
      var h = ''; for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) if (side(i) === side(j) || !cut) if ((i * 7 + j * 3) % 3 !== 1 || side(i) !== side(j)) if (side(i) === side(j) || (i + j) % 3 === 0) h += '<line x1="' + pos[i][0] + '" y1="' + pos[i][1] + '" x2="' + pos[j][0] + '" y2="' + pos[j][1] + '" stroke="#35104A" stroke-opacity=".17" stroke-width="3"/>';
      if (cut) h += '<path d="M222 0l-14 60 22 40-20 50 20 50-16 40 10 60" fill="none" stroke="#C90F45" stroke-width="7" stroke-dasharray="16 10"/>';
      if (mode === 'board') [[105, 90, 0], [108, 185, 0], [320, 122, 1]].forEach(function (b) { h += '<rect x="' + (b[0] - 16) + '" y="' + (b[1] - 13) + '" width="32" height="26" rx="6" fill="' + (cut && b[2] ? '#D9CFE0' : '#5A2B72') + '"/><path d="M' + (b[0] - 9) + ' ' + (b[1] - 4) + 'h18m-18 7h12" stroke="#fff" stroke-width="3"/>'; });
      pos.forEach(function (p, i) { h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="24" fill="' + COL[know[i]] + '" stroke="#35104A" stroke-width="4"/><text x="' + p[0] + '" y="' + (p[1] + 8) + '" text-anchor="middle" font-size="22" font-weight="800" fill="#35104A">' + name[know[i]] + '</text>'; });
      svg.innerHTML = h; var d = distinct(); m.read('Different maps in use', d, d > 1 ? 'bad' : 'good');
    }
    reset();
  });
})();
