/* Progress, pace and the list of questions to bring back. Everything is kept in
   localStorage when it is available and in memory when it is not. */
(function () {
  'use strict';
  var KEY = 'ddia.08.state', SHARED = 'ddia.progress.08';
  var state = { pace: '', done: {}, last: 0, cold: [], opened: 0, bill: null };

  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') Object.keys(state).forEach(function (k) { if (raw[k] != null && (k === 'bill' || (typeof raw[k] === typeof state[k] && Array.isArray(raw[k]) === Array.isArray(state[k])))) state[k] = raw[k]; });
  } catch (e) { /* private mode or damaged data: start fresh */ }

  function inPace() { return Volumes.filter(function (v) { return state.pace !== 'quick' || v.quick; }); }

  function save() {
    var list = inPace(), last = Volumes[(state.last || 1) - 1];
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      localStorage.setItem(SHARED, JSON.stringify({
        done: list.filter(function (v) { return state.done[v.n]; }).length,
        total: list.length, last: last.title, updated: Date.now()
      }));
    } catch (e) { /* nothing to do: the site works without storage */ }
    document.dispatchEvent(new CustomEvent('progress'));
  }

  window.Store = {
    state: state, save: save, inPace: inPace,
    finish: function (n) { state.done[n] = 1; save(); },
    /* A missed question comes back in a new form after a volume or two. */
    miss: function (vol, i) {
      state.cold = state.cold.filter(function (c) { return c.v !== vol; });
      state.cold.push({ v: vol, i: i, due: state.opened + 1 });
      save();
    },
    solved: function (vol) { state.cold = state.cold.filter(function (c) { return c.v !== vol; }); save(); },
    reset: function () {
      try {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ddia.08.') === 0 || k === SHARED) localStorage.removeItem(k); });
      } catch (e) { /* storage unavailable */ }
      location.hash = '';
      location.reload();
    }
  };
})();
