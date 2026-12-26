/* Progress and preferences. Works without storage; it just forgets when the tab closes. */
(function () {
  'use strict';
  var CR = window.CR, KEY = 'ddia.03.log', PUB = 'ddia.progress.03';
  var fresh = function () { return { pace: null, done: {}, last: null, due: {}, seen: {}, streak: 0, spot: null }; };
  var s = fresh();
  try { var raw = localStorage.getItem(KEY); if (raw) { var p = JSON.parse(raw), f = fresh(); Object.keys(f).forEach(function (k) { if (p && p[k] !== undefined && p[k] !== null) f[k] = p[k]; }); s = f; } } catch (e) { /* storage unavailable */ }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
      var list = CR.sheets || [], cur = list[(s.last || 1) - 1];
      localStorage.setItem(PUB, JSON.stringify({ done: Object.keys(s.done).length, total: list.length, last: cur ? cur.title : '', updated: Date.now() }));
    } catch (e) { /* storage unavailable */ }
  }
  CR.store = {
    get: function () { return s; }, save: save,
    reset: function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ddia.03.') === 0) localStorage.removeItem(k); }); } catch (e) { /* storage unavailable */ } s = fresh(); save(); }
  };
})();
