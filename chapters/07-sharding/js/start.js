/* The live line at the entrance: a queue model. Each jar empties at a fixed speed. */
App.add('start', '#hero-desk', function () {
  'use strict';
  var K = Kit, C = JarCore, el = K.el, canvas = K.$('#hero-canvas'), note = K.$('#hero-note');
  var FIRST = 'Aarav Ada Aisha Alba Amir Ana Andre Anya Asha Bea Ben Carla Chen Dana Diego Ella Emre Eva Farid Finn Gia Hana Hugo Ines Ivan Jack Jada James Jamal Jana Jay Joao Joel Jonas Julia June Kai Kofi Lena Leo Lina Luca Maja Mara Marco Maria Mateo Maya Mei Mia Milan Mina Moses Musa Nadia Nico Nora Omar Oscar Pia Priya Rae Rana Ravi Rosa Sam Sana Sara Sasha Sofia Sven Tara Theo Tom Uma Vera Wei Yara Zoe'.split(' ');
  var rule = 'letter', jars = 4, viralFor = 0, clock = 0, owed = 0, inFlow = 15, recent = [], KIND = [0, 1, 2, 3, 5];
  var RANGES = { 4: ['A-F', 'G-L', 'M-R', 'S-Z'], 5: ['A-D', 'E-I', 'J-L', 'M-Q', 'R-Z'], 6: ['A-C', 'D-G', 'H-K', 'L-N', 'O-R', 'S-Z'] };
  function list() { return Array.from({ length: jars }, function (_, i) { return { label: rule === 'letter' ? RANGES[jars][i] : 'Jar ' + i, sub: function (j, n, phone) { return share(i) + (phone ? '' : ' of sweets'); } }; }); }
  function share(i) { var n = recent.length; return n < 12 ? '--' : Math.round(recent.filter(function (x) { return x === i; }).length / n * 100) + '%'; }
  function where(name) {
    if (rule === 'hash') return C.hash(name) % jars;
    var c = name[0]; return RANGES[jars].findIndex(function (r) { return c >= r[0] && c <= r[2]; });
  }
  var stage = new Art.Stage(canvas, { cap: 30, drain: 4.6, jars: list(), tick: tick });
  function tick(dt) {
    clock += dt; owed += dt * inFlow; if (viralFor > 0) { viralFor -= dt; if (viralFor <= 0) { viral.textContent = 'Make one sweet go viral'; tell(); } }
    while (owed >= 1) {
      owed--; var hot = viralFor > 0 && Math.random() < 0.6, name = hot ? 'Mochi' : FIRST[Math.floor(Math.random() * FIRST.length)], j = where(name);
      stage.send(hot ? 6 : KIND[C.hash(name) % 5], j, name[0]); recent.push(j); if (recent.length > 160) recent.shift();
    }
  }
  function tell() {
    note.innerHTML = viralFor > 0 ? '<strong>Everybody wants Mochi.</strong> One sweet is one key, so it always goes to the same jar. More jars will not help. Station 9 has what does.'
      : rule === 'letter' ? 'Sorted by first letter: far more names begin with some letters than others, so <strong>one jar overflows</strong> while its neighbours have room. Try sorting by hash.'
        : 'Sorted by hash: each name becomes a random-looking number, so <strong>every jar gets about the same</strong>. Now make one sweet go viral.';
  }
  function fresh() { recent = []; stage.setJars(list()); tell(); }
  var viral = K.btn('Make one sweet go viral', function () { viralFor = 14; viral.textContent = 'Viral now'; recent = []; tell(); }, 'btn--go');
  K.$('#hero-desk').append(
    K.seg({ label: 'Pick a jar by', options: [{ v: 'letter', t: 'First letter' }, { v: 'hash', t: 'Hash of the name' }], value: rule, on: function (v) { rule = v; stage.clear(); fresh(); } }),
    K.step({ label: 'Jars', min: 4, max: 6, value: 4, on: function (v) { jars = v; stage.clear(); fresh(); } }), viral);
  fresh();
  // Open with the line already running.
  for (var i = 0; i < 74; i++) { var nm = FIRST[(i * 29) % FIRST.length], at = where(nm); recent.push(at); if (i % 2 || at === 2) stage.fill(KIND[C.hash(nm) % 5], at, nm[0]); }
  stage.redraw();
  if (Art.still()) setInterval(function () { if (!document.hidden && !K.$('#start').hidden) stage.redraw(); }, 1000);
});
