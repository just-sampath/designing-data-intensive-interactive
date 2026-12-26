/* The cases. Each is plain data for the engine: starting rows, two statement
   lists, and a way to put the damage into words. */
(function (root) {
  'use strict';

  function has(v, x) { return Array.isArray(v) && v.indexOf(x) >= 0; }
  function sum(h) { return h.bow + h.stern; }

  var S = {};

  S.wet = {
    title: 'Ink Still Wet',
    who: { A: 'Repricing job', B: 'Shop till' },
    init: { price: 4900 },
    rows: { price: 'Emerald, price tag' },
    show: function (k, v) { return '$' + v; },
    txs: {
      A: [
        { op: 'write', key: 'price', val: function () { return 490; }, sql: "UPDATE gems SET price = 490 WHERE id = 7", say: 'Types the new price, with a digit missing' },
        { op: 'rollback', sql: 'ROLLBACK', say: 'Spots the typo and takes it back' }
      ],
      B: [
        { op: 'read', key: 'price', as: 'p', sql: "SELECT price FROM gems WHERE id = 7", say: 'Reads the price tag' },
        { op: 'insert', key: 'receipt', val: function (v) { return v.p; }, sql: "INSERT INTO sales VALUES (7, :price)", say: 'Rings up the sale at that price' },
        { op: 'commit', sql: 'COMMIT', say: 'Sale is final' }
      ]
    },
    tell: function (r) { return 'The emerald sold for $' + r.final.receipt + '. That price was never committed: officially, it never existed.'; },
    fine: function (r) { return 'The emerald sold for $' + r.final.receipt + ', the real price.'; }
  };

  S.paint = {
    title: 'Painted Over',
    who: { A: 'Clerk booking "Lucia"', B: 'Clerk booking "Hazard"' },
    init: { marquee: 'dark', scenery: 'dark' },
    rows: { marquee: 'Marquee sign', scenery: 'Scenery on stage' },
    show: function (k, v) { return v; },
    txs: {
      A: [
        { op: 'write', key: 'marquee', val: function () { return 'Lucia'; }, sql: "UPDATE marquee SET show = 'Lucia'", say: 'Puts Lucia on the sign' },
        { op: 'write', key: 'scenery', val: function () { return 'Lucia'; }, sql: "UPDATE scenery SET show = 'Lucia'", say: 'Sends the Lucia scenery' },
        { op: 'commit', sql: 'COMMIT', say: 'Done' }
      ],
      B: [
        { op: 'write', key: 'marquee', val: function () { return 'Hazard'; }, sql: "UPDATE marquee SET show = 'Hazard'", say: 'Puts Hazard on the sign' },
        { op: 'write', key: 'scenery', val: function () { return 'Hazard'; }, sql: "UPDATE scenery SET show = 'Hazard'", say: 'Sends the Hazard scenery' },
        { op: 'commit', sql: 'COMMIT', say: 'Done' }
      ]
    },
    tell: function (r) { return 'The sign promises ' + r.final.marquee + ' while the stage is set for ' + r.final.scenery + '. Neither clerk asked for that.'; },
    fine: function (r) { return 'Sign and stage agree: tonight is ' + r.final.marquee + '. The later booking won outright.'; }
  };

  S.count = {
    title: 'The Night Count',
    who: { A: 'Night auditor', B: 'Desk clerk checking in a guest' },
    init: { names: 12, keys: 12 },
    rows: { names: 'Names in the register', keys: 'Keys handed out' },
    show: function (k, v) { return String(v); },
    txs: {
      A: [
        { op: 'read', key: 'names', as: 'n', sql: "SELECT count(*) FROM guests", say: 'Counts the names in the register' },
        { op: 'read', key: 'keys', as: 'k', sql: "SELECT count(*) FROM keys WHERE handed_out", say: 'Counts the empty hooks' },
        { op: 'commit', sql: 'COMMIT', say: 'Files the report' }
      ],
      B: [
        { op: 'atomic', key: 'keys', fn: function (n) { return n + 1; }, sql: "UPDATE keys SET handed_out = true WHERE room = 31", say: 'Takes key 31 off its hook' },
        { op: 'atomic', key: 'names', fn: function (n) { return n + 1; }, sql: "INSERT INTO guests (name, room) VALUES ('Smith', 31)", say: 'Has Mr. Smith sign the register' },
        { op: 'commit', sql: 'COMMIT', say: 'Good night, sir' }
      ]
    },
    tell: function (r) { return 'The auditor filed ' + r.reads.A.n + ' names and ' + r.reads.A.k + ' keys. A stranger seems to have a key. Both counts were true, only not at the same moment.'; },
    fine: function (r) { return 'The auditor filed ' + r.reads.A.n + ' names and ' + r.reads.A.k + ' keys. They match, and everybody sleeps well.'; }
  };

  function clue(mode) {
    function tx(item) {
      var read = { op: 'read', key: 'clues', as: 'c', sql: "SELECT clues, version FROM files WHERE id = 3", say: 'Opens the case file' };
      if (mode === 'plain') read.sql = "SELECT clues FROM files WHERE id = 3";
      if (mode === 'lock') { read.lock = true; read.sql = "SELECT clues FROM files WHERE id = 3 FOR UPDATE"; read.say = 'Opens the case file and keeps hold of it'; }
      var write = { op: 'write', key: 'clues', val: function (v) { return v.c.concat(item); }, sql: "UPDATE files SET clues = :list_plus_" + item + " WHERE id = 3", say: 'Saves the whole list, now with the ' + item };
      if (mode === 'atomic') return [
        { op: 'atomic', key: 'clues', fn: function (c) { return c.concat(item); }, sql: "UPDATE files SET clues = array_append(clues, '" + item + "') WHERE id = 3", say: 'Asks the database to add the ' + item },
        { op: 'commit', sql: 'COMMIT', say: 'Done' }
      ];
      if (mode === 'cas') {
        write.op = 'cas';
        write.expect = function (cur, v) { return JSON.stringify(cur) === JSON.stringify(v.c); };
        write.sql = "UPDATE files SET clues = :list_plus_" + item + ", version = version + 1 WHERE id = 3 AND version = :seen";
        write.say = 'Saves only if nobody else has saved since';
      }
      return [read, write, { op: 'commit', sql: 'COMMIT', say: 'Done' }];
    }
    return {
      title: 'The Clue Was Here',
      who: { A: 'Detective Orsini', B: 'Detective Falk' },
      init: { clues: ['glove'] },
      rows: { clues: 'Case file, list of clues' },
      show: function (k, v) { return v.join(', '); },
      txs: { A: tx('ticket'), B: tx('key') },
      tell: function (r) {
        var lost = has(r.final.clues, 'ticket') ? 'key' : 'ticket';
        return 'The file lists: ' + r.final.clues.join(', ') + '. The ' + lost + ' was saved, committed, and is gone.';
      },
      fine: function (r) { return 'The file lists: ' + r.final.clues.join(', ') + '. Both new clues survived.'; }
    };
  }
  S.clue = clue('plain');
  S.clueAtomic = clue('atomic');
  S.clueLock = clue('lock');
  S.clueCas = clue('cas');

  function barge(lock) {
    function tx(me, name) {
      return [
        { op: 'read', keys: ['bow', 'stern'], as: 'h', lock: lock, sql: "SELECT hold, tons FROM holds WHERE boat = 'Marguerite'" + (lock ? ' FOR UPDATE' : ''), say: 'Adds up both holds' },
        { op: 'write', key: me, when: function (v) { return sum(v.h) + 3 <= 10; }, val: function (v) { return v.h[me] + 3; }, sql: "-- only if total + 3 <= 10\nUPDATE holds SET tons = tons + 3 WHERE hold = '" + me + "'", say: 'If 3 more tons fit, loads the ' + name },
        { op: 'commit', sql: 'COMMIT', say: 'Signs the cargo sheet' }
      ];
    }
    return {
      title: 'Too Heavy to Float',
      who: { A: 'Bow clerk', B: 'Stern clerk' },
      init: { bow: 2, stern: 3 },
      rows: { bow: 'Bow hold', stern: 'Stern hold' },
      show: function (k, v) { return v + ' t'; },
      txs: { A: tx('bow', 'bow'), B: tx('stern', 'stern') },
      tell: function (r) { return 'Bow ' + r.final.bow + ' + stern ' + r.final.stern + ' = ' + sum(r.final) + ' tons on a boat rated for 10. Both clerks checked first. Both were right when they looked.'; },
      fine: function (r) { return 'Bow ' + r.final.bow + ' + stern ' + r.final.stern + ' = ' + sum(r.final) + ' tons. She floats, and one clerk was correctly refused.'; }
    };
  }
  S.barge = barge(false);
  S.bargeLock = barge(true);

  /* Radio licences on one frequency: a station covers a circle around its
     mast, and circles must not touch. Hill and range are chosen by the reader,
     so this one is built on demand. Distances are in kilometres. */
  var HILLS = [
    { name: 'Gull', x: 8, y: 8 }, { name: 'Kettle', x: 18, y: 25 }, { name: 'Barrow', x: 22, y: 7 }, { name: 'Old Tom', x: 31, y: 17 },
    { name: 'Crag', x: 7, y: 28 }, { name: 'Saint Ode', x: 41, y: 28 }, { name: 'Marrow', x: 43, y: 8 }, { name: 'Lume', x: 53, y: 19 }
  ];
  var MAP = { w: 60, h: 36, square: 6 };
  function gapBetween(p, q) {                    // below zero: the signals overlap
    var a = HILLS[p.hill], b = HILLS[q.hill];
    return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) - p.r - q.r;
  }
  function squares(p) {                          // map squares the signal touches
    var c = HILLS[p.hill], q = MAP.square, out = [];
    for (var sy = 0; sy < MAP.h / q; sy++) for (var sx = 0; sx < MAP.w / q; sx++) {
      var dx = Math.max(sx * q - c.x, 0, c.x - (sx + 1) * q), dy = Math.max(sy * q - c.y, 0, c.y - (sy + 1) * q);
      if (dx * dx + dy * dy < p.r * p.r) out.push('slot' + sx + '_' + sy);
    }
    return out;
  }
  function radio(opts) {
    var guard = opts.guard || 'none';
    function tx(name, me) {
      var steps = [], c = HILLS[me.hill], circle = "circle '((" + c.x + ',' + c.y + '),' + me.r + ")'";
      if (guard === 'slots') steps.push({ op: 'read', keys: squares(me), as: 'slots', lock: true, sql: "SELECT * FROM map_squares WHERE id IN (...) FOR UPDATE", say: 'Locks every map square it reaches' });
      steps.push({ op: 'scan', match: function (k, v) { return !!v && v.r !== undefined && gapBetween(v, me) < 0; }, as: 'busy', lock: guard === 'rows', sql: "SELECT * FROM licences WHERE coverage && " + circle + (guard === 'rows' ? ' FOR UPDATE' : ''), say: 'Looks for anyone within reach' });
      steps.push({ op: 'insert', key: guard === 'unique' ? 'lic_' + me.hill : 'lic_' + name, when: function (v) { return v.busy.length === 0; }, val: function () { return { who: name, hill: me.hill, r: me.r }; }, sql: "-- only if the search found nothing\nINSERT INTO licences VALUES ('" + name + "', '" + c.name + "', " + circle + ")", say: 'If it is quiet, takes out a licence' });
      steps.push({ op: 'commit', sql: 'COMMIT', say: 'On the air' });
      return steps;
    }
    var init = {};
    if (guard === 'slots') squares(opts.a).concat(squares(opts.b)).forEach(function (s) { init[s] = 'lock'; });
    return {
      title: "The Voice That Wasn't There",
      who: { A: 'Radio Vesper', B: 'Radio Moth' },
      init: init,
      rows: {},
      show: function (k, v) { return v.who + ' on ' + HILLS[v.hill].name; },
      txs: { A: tx('Vesper', opts.a), B: tx('Moth', opts.b) },
      tell: function () { return 'Two licences now cover the same valley. Each station searched first and heard silence.'; },
      fine: function (r) {
        var n = Object.keys(r.final).filter(function (k) { return k.indexOf('lic_') === 0; }).length;
        return n === 2 ? 'Both stations are licensed and their signals do not touch.' : 'One licence was issued. The other station was told it is too close.';
      }
    };
  }
  S.radio = radio;
  S.HILLS = HILLS; S.MAP = MAP; S.squares = squares; S.gapBetween = gapBetween;

  /* Two safes opened in opposite order: harmless result, but it can jam. */
  S.safes = {
    title: 'Nobody Moves',
    who: { A: 'Courier Ines', B: 'Courier Bruno' },
    init: { red: 'ledger', blue: 'map' },
    rows: { red: 'Red safe', blue: 'Blue safe' },
    show: function (k, v) { return v; },
    txs: {
      A: [
        { op: 'read', key: 'red', as: 'r', sql: "SELECT item FROM safes WHERE id = 'red'", say: 'Looks in the red safe' },
        { op: 'write', key: 'blue', val: function (v) { return v.r + ' copy'; }, sql: "UPDATE safes SET item = :copy WHERE id = 'blue'", say: 'Leaves a copy in the blue safe' },
        { op: 'commit', sql: 'COMMIT', say: 'Locks up and leaves' }
      ],
      B: [
        { op: 'read', key: 'blue', as: 'b', sql: "SELECT item FROM safes WHERE id = 'blue'", say: 'Looks in the blue safe' },
        { op: 'write', key: 'red', val: function (v) { return v.b + ' copy'; }, sql: "UPDATE safes SET item = :copy WHERE id = 'red'", say: 'Leaves a copy in the red safe' },
        { op: 'commit', sql: 'COMMIT', say: 'Locks up and leaves' }
      ]
    },
    tell: function (r) { return 'Red holds "' + r.final.red + '", blue holds "' + r.final.blue + '". No one-at-a-time order gives that swap.'; },
    fine: function (r) { return 'Red holds "' + r.final.red + '", blue holds "' + r.final.blue + '", exactly as if one courier had gone first.'; }
  };

  root.Cases = S;
})(typeof window !== 'undefined' ? window : globalThis);
