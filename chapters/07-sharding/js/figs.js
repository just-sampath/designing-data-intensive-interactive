/* Drawn figures that sit beside the text. Each is static and described by its caption. */
(function () {
  'use strict';
  var K = Kit, el = K.el, F = {};

  F.copysplit = function () {
    function row(title, note, jars) {
      return el('div', { class: 'fg-row' }, [el('p', { class: 'fg-t', html: '<strong>' + title + '</strong> ' + note }), el('div', { class: 'fg-jars' }, jars.map(function (j) { return el('div', { html: Art.jar(j) }); }))]);
    }
    return el('div', { class: 'fg' }, [
      row('Copying.', 'The same sweets, three times.', [1, 2, 3].map(function () { return { fill: 0.86, color: '#FF6FAE', mix: true }; })),
      row('Splitting.', 'Different sweets in each.', [{ fill: 0.34, color: '#EA1F4F' }, { fill: 0.34, color: '#FFD22E' }, { fill: 0.34, color: '#2B73FF' }])]);
  };

  F.split = function () {
    function jar(fill, name, size, col) { return el('div', { class: 'fg-one' }, [el('div', { html: Art.jar({ fill: fill, color: col }) }), el('strong', { text: name }), el('span', { text: size })]); }
    return el('div', { class: 'fg fg-split' }, [jar(0.95, 'a to m', '10 GB', '#FF8B1F'), el('p', { class: 'fg-mid', text: 'splits into' }), jar(0.48, 'a to f', '5 GB', '#FF8B1F'), jar(0.48, 'g to m', '5 GB', '#FF8B1F')]);
  };

  F.mod = function () {
    var g = el('div', { class: 'fg fg-mod' });
    for (var h = 0; h < 20; h++) {
      var a = h % 4, b = h % 5, same = a === b;
      g.append(el('div', { class: same ? 'is-same' : '' }, [el('strong', { text: h }), el('span', { text: same ? 'stays on ' + a : 'rack ' + a + ' to ' + b })]));
    }
    return g;
  };

  // On a phone a wide table turns into one block per row, so each cell needs to carry its column name.
  K.$$('.tbl table').forEach(function (t) {
    var heads = K.$$('thead th', t).map(function (h) { return h.textContent; });
    t.setAttribute('role', 'table'); K.$$('thead, tbody', t).forEach(function (x) { x.setAttribute('role', 'rowgroup'); });
    K.$$('tr', t).forEach(function (r) {
      r.setAttribute('role', 'row');
      Array.prototype.forEach.call(r.children, function (c, i) { c.setAttribute('role', c.tagName === 'TD' ? 'cell' : c.scope === 'row' ? 'rowheader' : 'columnheader'); if (c.tagName === 'TD') c.dataset.l = heads[i]; });
    });
  });

  K.$$('[data-fig]').forEach(function (f) { f.prepend(F[f.dataset.fig]()); });
})();
