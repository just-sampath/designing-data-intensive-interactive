/* Station 5: the scrambler, and why hash % racks hurts. */
(function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el;

  App.add('s5', '#m-hash', function (sel) {
    var text = 'order-1001', perProcess = false, seeds = [0, 0], g, W = 0, H = 0;
    var m = K.machine(sel, { name: 'The scrambler', pin: true, reset: function () { text = input.value = 'order-1001'; perProcess = false; tog.set(false); boot(); }, how: 'Change one letter of the key. Then flip the switch to use a hash that differs from process to process.', legend: 'Top row: your key and the 23 after it, in key order. Bottom row: the same keys placed by hash value. Four jars each own a quarter of the hash values.' });
    var cv = K.canvas('stage-c hash-c', 'Twenty-four neighbouring keys in order above, and scattered by their hash below'); m.stage.append(cv);
    var input = el('input', { type: 'text', value: text, maxlength: 24, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: function () { text = input.value || ' '; draw(); } });
    var tog = K.toggle({ label: 'Use a per-process hash', value: false, on: function (v) { perProcess = v; boot(); } });
    m.add(el('label', { class: 'field' }, ['Key', input]), tog, el('div', { class: 'btns' }, [K.btn('Restart both workers', boot)]));
    function jarOf(s) { return Math.floor(C.hash(text, s) / C.SPACE * 4); }
    // Two fresh seeds. For the key on show, skip the one restart in four where the workers agree by luck.
    function boot() { seeds = [0, 0]; for (var t = 0; perProcess && t < 40 && (!t || jarOf(seeds[0]) === jarOf(seeds[1])); t++) seeds = [1 + Math.floor(Math.random() * 1e6), 1 + Math.floor(Math.random() * 1e6)]; draw(); }
    function kin() { var t = /^(.*?)(\d+)$/.exec(text), out = []; for (var i = 0; i < 24; i++) out.push(t ? t[1] + String(+t[2] + i).padStart(t[2].length, '0') : text + (i || '')); return out; }
    function draw() {
      var ks = kin(), a = C.hash(ks[0], seeds[0]), b = C.hash(ks[0], seeds[1]), ja = Math.floor(a / C.SPACE * 4), jb = Math.floor(b / C.SPACE * 4), hit = 0;
      for (var i = 0; i < 400; i++) if (Math.floor(C.hash('k' + i, seeds[0]) / C.SPACE * 4) === Math.floor(C.hash('k' + i, seeds[1]) / C.SPACE * 4)) hit++;
      m.read('Worker 1 writes to', 'Jar ' + ja); m.read('Worker 2 looks in', 'Jar ' + jb, ja === jb ? 'good' : 'bad'); m.read('Hash (32 bits)', a); m.read('Keys found again', C.pct(hit / 400), hit === 400 ? 'good' : 'bad');
      m.say(perProcess ? '<strong>The two workers disagree.</strong> Each process has its own version of the hash, so about three keys in four are looked up in the wrong jar. Fine for a dictionary in memory, useless for finding data on other machines.' : '"' + text.replace(/[<>&]/g, '') + '" always gives ' + a + '. Keys that look alike get numbers that have nothing in common.');
      if (!W) return; g.clearRect(0, 0, W, H);
      var r = Math.min(13, (W - 30) / 50), y1 = H * 0.24, y2 = H * 0.72, L = 16, R = W - 16;
      g.font = '800 ' + (W < 500 ? 13 : 15) + 'px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'center';
      for (i = 0; i < 4; i++) { g.fillStyle = ['#FFD9E8', '#D6EBFF', '#E1F5B8', '#FFE3BF'][i]; g.fillRect(L + (R - L) * i / 4, y2 - r * 2.4, (R - L) / 4 - 2, r * 4.8); g.fillStyle = Art.INK; g.fillText('Jar ' + i, L + (R - L) * (i + 0.5) / 4, y2 + r * 2.4 + 20); }
      g.textAlign = 'left'; g.fillText('In key order', L, y1 - r * 2 - 8);
      ks.forEach(function (k, n) { var x1 = L + r + n * (2 * r + 0.6), x2 = L + r + C.hash(k, seeds[0]) / C.SPACE * (R - L - 2 * r); g.strokeStyle = n ? 'rgba(53,16,74,.2)' : '#C90F45'; g.lineWidth = n ? 1.5 : 4; g.beginPath(); g.moveTo(x1, y1 + r); g.bezierCurveTo(x1, y1 + (y2 - y1) * 0.5, x2, y1 + (y2 - y1) * 0.5, x2, y2 - r); g.stroke(); });
      // Drawn after the threads, with a pale edge, so they never run through the words.
      var cap = 'By hash value, 0 to ' + (W < 500 ? '4.29 billion' : '4,294,967,295'); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#EEF7FF'; g.strokeText(cap, L, y2 - r * 2.4 - 10); g.fillStyle = Art.INK; g.fillText(cap, L, y2 - r * 2.4 - 10);
      for (n = 23; n >= 0; n--) { var kind = n ? 1 + n % 3 : 0, x2 = L + r + C.hash(ks[n], seeds[0]) / C.SPACE * (R - L - 2 * r); Art.sweet(g, kind, L + r + n * (2 * r + 0.6), y1, r); Art.sweet(g, kind, x2, y2, r); }
    }
    var n; g = cv.getContext('2d'); Art.fit(cv, function (w, h) { W = w; H = h; draw(); }); boot();
  });

  App.add('s5', '#m-mod', function (sel) {
    var N = 60, racks, at, moves;
    var m = K.machine(sel, { name: 'Remainder board', pin: true, reset: start, how: 'Sixty sweets, stamped with their hash. Each stands on rack <code>hash % racks</code>. Add racks one at a time, then remove one.', legend: 'Jars here stand for whole racks, showing data stored.' });
    var cv = K.canvas('stage-c', 'Sixty numbered sweets on racks, jumping between racks when the number of racks changes'); m.stage.append(cv);
    var stage = new Art.Stage(cv, { cap: 24, jars: [] });
    var step = K.step({ label: 'Racks', min: 3, max: 8, value: 4, on: to }); m.add(step, el('div', { class: 'btns' }, [K.btn('Jump from 4 to 8', function () { start(); step.set(8); to(8); })]));
    function list() { return Array.from({ length: racks }, function (_, i) { return { label: function (j) { return j.w < 50 ? 'R' + i : 'Rack ' + i; }, sub: function (j) { var c = at.filter(function (x) { return x === i; }).length; return j.w < 58 ? String(c) : c + ' sweets'; } }; }); }
    function start() { racks = 4; step.set(4); at = []; moves = 0; stage.setJars(list()); stage.clear(); for (var h = 0; h < N; h++) { at[h] = h % racks; stage.fill(h % 4 === 3 ? 5 : h % 4, h % racks, h); } stage.redraw(); m.read('Moved this time', '--'); m.read('Least possible', '--'); m.read('Moved in total', 0); m.say('Sweet 7 is on rack 3, because 7 divided by 4 leaves 3. Keep an eye on it.'); }
    function to(n) {
      var old = at.slice(), was = racks, k = 0; racks = n; if (n > was) stage.setJars(list());
      for (var h = 0; h < N; h++) { at[h] = h % n; if (at[h] !== old[h]) { k++; var idx = stage.jars[old[h]].items.findIndex(function (s) { return s.stamp === h; }); if (idx >= 0) stage.hop(old[h], at[h], idx); else flying(h); } }
      if (n < was) stage.setJars(list()); moves += k;
      var least = n > was ? (n - was) / n : (was - n) / was;
      m.read('Moved this time', k + ' of 60', k / N > least * 1.6 ? 'bad' : 'good'); m.read('Least possible', 'about ' + Math.round(least * N)); m.read('Moved in total', moves);
      m.say(n === was * 2 ? '<strong>Doubling is kinder:</strong> ' + k + ' moved, which is about the least possible. Every other step is chaos, and you cannot always double.' : '<strong>' + C.pct(k / N) + ' of the sweets moved.</strong> ' + (n > was ? 'The new rack needed ' : 'Only the lost rack\'s ') + Math.round(least * N) + (n > was ? '.' : ' had to move.') + ' Sweet 7 went from rack ' + (7 % was) + ' to rack ' + (7 % n) + '.');
    }
    // A sweet still in the air when the count changes again is simply put where it belongs.
    function flying(h) { stage.dropStray(h); stage.fill(h % 4 === 3 ? 5 : h % 4, at[h], h); }
    start();
  });
})();
