/* The cast, drawn in code. Every body is one plain shape so it reads at 60 pixels. */
(function () {
  'use strict';
  const INK = '#1c1340';
  const SW = 5;
  const node = {
    pim: { fill: '#ffcb1f', body: '<circle cx="60" cy="72" r="46"/>', top: '<path d="M60 26V10"/><circle cx="60" cy="8" r="6" fill="#f5533d"/>', name: 'Pim' },
    quill: { fill: '#ff6b52', body: '<path d="M53 22q7-12 14 0l44 84q6 13-8 13H17q-14 0-8-13z"/>', top: '<path d="M60 18q-16-4-20-16 18-2 20 16 4-14 18-16-1 13-18 16z" fill="#fff"/>', name: 'Quill', ey: 80 },
    moss: { fill: '#45c596', body: '<path d="M12 118V72a48 46 0 0 1 96 0v46z"/>', top: '<path d="M60 26V12M60 14q-14 0-16-11 14-2 16 11 3-10 15-9-1 9-15 9z" fill="#c8f2df"/>', name: 'Moss' },
    tock: { fill: '#5dbcf2', body: '<path d="M34 26h52l26 46-26 46H34L8 72z"/>', top: '<path d="M60 26V14"/><path d="M48 4h24v11H48z" fill="#fff"/>', name: 'Tock' },
    fenn: { fill: '#ff93bc', body: '<rect x="20" y="22" width="80" height="96" rx="12"/>', top: '<path d="M28 24L22 4l22 18M92 24l6-20-22 18" fill="#ff93bc"/>', name: 'Fenn' },
    bram: { fill: '#a995ff', body: '<path d="M30 26h60l18 92H12z"/>', top: '<path d="M42 26q18-26 36 0" fill="#fff"/>', name: 'Bram' },
    ziv: { fill: '#ff9b3d', body: '<path d="M60 18l50 54-50 48L10 72z"/>', top: '<path d="M60 20V8M52 8h16"/>', name: 'Ziv' }
  };
  const human = {
    mina: { skin: '#b9774a', top: '#ff93bc', name: 'Mina', hair: '<circle cx="60" cy="14" r="13" fill="#1c1340"/><path d="M27 60a33 36 0 0 1 66 0q-8-20-33-20T27 60z" fill="#1c1340"/>' },
    teo: { skin: '#f3c49b', top: '#5dbcf2', name: 'Teo', hair: '<path d="M26 46a34 30 0 0 1 68 0z" fill="#f5533d"/><path d="M84 40h26v8H84z" fill="#f5533d"/>', extra: '<path d="M34 72q26 34 52 0v10q-26 30-52 0z" fill="#8a4b2a"/>' },
    ana: { skin: '#e2a878', top: '#45c596', name: 'Ana', hair: '<path d="M24 92V52a36 36 0 0 1 72 0v40l-12-6V56q-24 0-34-14-4 14-14 16v28z" fill="#ff9b3d"/>' }
  };
  function face(m, y, person) {
    const ex = person ? 13 : 16, r = person ? 7 : 11, cx = 60;
    const p = (x) => {
      if (m === 'dead') return '<path d="M' + (x - 8) + ' ' + (y - 8) + 'l16 16m0-16l-16 16"/>';
      if (m === 'asleep') return '<path d="M' + (x - 9) + ' ' + y + 'q9 8 18 0" fill="none"/>';
      if (person) return '<circle cx="' + x + '" cy="' + y + '" r="' + (m === 'shock' ? 5.5 : 4) + '" fill="' + INK + '" stroke="none"/>' + (m === 'cross' ? '<path d="M' + (x - 9) + ' ' + (y - (x < cx ? 13 : 7)) + 'l18 ' + (x < cx ? 6 : -6) + '" />' : '');
      const dx = m === 'smug' ? 4 : 0, rr = m === 'shock' ? r + 2 : r;
      return '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="#fff"/><circle cx="' + (x + dx) + '" cy="' + (y + (m === 'sad' ? 4 : 1)) + '" r="' + (m === 'shock' ? 3.5 : 5) + '" fill="' + INK + '" stroke="none"/>' +
        (m === 'cross' ? '<path d="M' + (x - 13) + ' ' + (y - (x < cx ? 18 : 10)) + 'l26 ' + (x < cx ? 8 : -8) + '"/>' : '') +
        (m === 'smug' ? '<path d="M' + (x - 11) + ' ' + (y - 5) + 'h22"/>' : '');
    };
    const my = y + (person ? 19 : 21);
    const mouth = {
      ok: '<path d="M50 ' + my + 'q10 9 20 0" fill="none"/>', smug: '<path d="M52 ' + (my + 2) + 'q12 5 18-5" fill="none"/>',
      talk: '<path d="M48 ' + (my - 3) + 'h24q-2 14-12 14t-12-14z" fill="' + (person ? '#fff' : '#f5533d') + '"/>',
      worry: '<path d="M48 ' + (my + 3) + 'q4-6 8 0t8 0 8 0" fill="none"/>', shock: '<ellipse cx="60" cy="' + (my + 4) + '" rx="6" ry="8" fill="' + INK + '"/>',
      sad: '<path d="M50 ' + (my + 6) + 'q10-9 20 0" fill="none"/>', cross: '<path d="M50 ' + (my + 5) + 'q10-7 20 0" fill="none"/>',
      asleep: '<path d="M55 ' + (my + 2) + 'h10"/>', dead: '<path d="M50 ' + (my + 3) + 'h20"/>'
    }[m] || '';
    return p(cx - ex) + p(cx + ex) + mouth;
  }
  function toon(who, o) {
    o = o || {}; const mood = o.dead ? 'dead' : (o.mood || 'ok');
    const st = 'stroke="' + INK + '" stroke-width="' + SW + '" stroke-linejoin="round" stroke-linecap="round"';
    let g;
    if (human[who]) {
      const h = human[who];
      g = '<g ' + st + ' fill="none"><path d="M12 160v-28q0-34 34-38h28q34 4 34 38v28" fill="' + h.top + '"/><circle cx="60" cy="58" r="34" fill="' + h.skin + '"/>' + (h.extra || '') + h.hair +
        face(mood, 62, true) + (o.phone === false ? '' : '<g transform="translate(76 116) rotate(8)"><rect width="26" height="40" rx="5" fill="#fff"/><path d="M8 32h10"/></g>') + '</g>';
    } else {
      const n = node[who]; const fill = o.dead ? '#cfcbdd' : n.fill; const y = n.ey || 66;
      const up = o.arms === 'up' || mood === 'shock';
      g = '<g ' + st + ' fill="none"><path d="M44 116v30m-12 6q12-6 14 0M76 116v30m12 6q-12-6-14 0"/>' +
        '<path d="' + (up ? 'M16 84Q2 70 6 48M104 84q14-14 10-36' : 'M14 86Q-1 98 8 112M106 86q15 12 6 26') + '"/>' +
        '<g fill="' + fill + '">' + n.top + n.body + '</g>' +
        '<path d="M42 ' + (y + 38) + 'h36" stroke-width="4"/><circle cx="' + 84 + '" cy="' + (y + 38) + '" r="1.6" stroke-width="3"/>' + face(mood, y, false) +
        (o.leader ? '<g><path d="M100 40V-14"/><path d="M100-13l-34 11 34 12z" fill="#fff"/></g>' : '') + '</g>';
    }
    const label = (human[who] || node[who]).name + (o.leader ? ', the leader' : '') + (o.dead ? ', knocked out' : '');
    return '<svg class="toon' + (o.dead ? ' is-dead' : '') + '" viewBox="-6 -20 132 182" role="img" aria-label="' + label + '">' + (o.flip ? '<g transform="translate(120 0) scale(-1 1)">' + g + '</g>' : g) + '</svg>';
  }
  function dots(color, up) { // one tile of halftone that thins out as it goes
    let c = ''; const rows = 22, s = 14;
    for (let i = 0; i < rows; i++) { const k = up ? i / rows : 1 - i / rows; const r = (0.6 + 6.6 * k).toFixed(1); c += '<circle cx="' + (i % 2 ? 7 : 0) + '" cy="' + (i * 7 + 7) + '" r="' + r + '"/>' + (i % 2 ? '' : '<circle cx="14" cy="' + (i * 7 + 7) + '" r="' + r + '"/>'); }
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + (rows * 7 + 14) + '" fill="' + color + '">' + c + '</svg>') + '")';
  }
  function burst(word, color, tilt) {
    let d = ''; const n = 15;
    for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - 1.57, r = i % 2 ? 0.7 : (i % 4 ? 0.98 : 0.86); d += (i ? 'L' : 'M') + (110 + 106 * r * Math.cos(a)).toFixed(1) + ' ' + (62 + 60 * r * Math.sin(a)).toFixed(1); }
    return '<svg class="burst" viewBox="0 0 220 124" aria-hidden="true" style="--tilt:' + (tilt || -8) + 'deg"><path d="' + d + 'z" fill="' + (color || '#fff') + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/><text x="110" y="75" text-anchor="middle" font-size="' + Math.min(38, 152 / word.length) + '">' + word + '</text></svg>';
  }
  window.Toon = { svg: toon, dots, burst, name: (w) => (human[w] || node[w]).name, fill: (w) => (node[w] ? node[w].fill : human[w].top), nodes: Object.keys(node), INK };
})();
