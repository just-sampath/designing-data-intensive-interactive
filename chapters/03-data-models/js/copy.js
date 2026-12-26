/* Small writing helpers, so that the sheets can be written as plain text.
   Blank line: new paragraph. "> " key sentence. "- " and "1. " lists. "## " small heading. Lines fenced with ---: code.
   **bold**, *stress*, ~code~, [[key]]: link to another sheet. A side note that is only the name of a drawing becomes that drawing. */
(function () {
  'use strict';
  var CR = window.CR, ui = CR.ui, C = CR.copy = {};

  /* curly quotes in prose, straight ones in code */
  C.smart = function (html) {
    var code = 0;
    return String(html).split(/(<[^>]+>)/).map(function (t) {
      if (t[0] === '<') { if (/^<(code|pre|textarea)\b/.test(t)) code++; if (/^<\/(code|pre|textarea)/.test(t)) code--; return t; }
      if (code) return t;
      return t.replace(/&quot;/g, '"').replace(/(^|[\s(\[])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s(\[“])'/g, '$1‘').replace(/'/g, '’');
    }).join('');
  };
  function inline(t) {
    return t.split(/(~[^~]+~)/).map(function (p) {
      if (p[0] === '~' && p.length > 2) return '<code>' + ui.esc(p.slice(1, -1)) + '</code>';
      return p.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>');
    }).join('');
  }
  C.md = function (s) {
    var out = '', parts = String(s).trim().split(/^---$/m);
    parts.forEach(function (part, i) {
      if (i % 2) { out += ui.code(part.replace(/^\n+|\s+$/g, '')); return; }
      part.trim().split(/\n\s*\n/).forEach(function (b) {
        b = b.trim(); if (!b) return;
        var li = /^(- |\d+\. )/.exec(b);
        if (li) { var tag = li[1] === '- ' ? 'ul' : 'ol'; out += '<' + tag + '>' + b.split(/\n(?=- |\d+\. )/).map(function (l) { return '<li>' + inline(l.replace(/^(- |\d+\. )/, '').replace(/\n\s*/g, ' ')) + '</li>'; }).join('') + '</' + tag + '>'; }
        else if (b.slice(0, 3) === '## ') out += '<h3>' + inline(b.slice(3)) + '</h3>';
        else if (b.slice(0, 2) === '> ') out += '<p class="key">' + inline(b.slice(2).replace(/\n\s*/g, ' ')) + '</p>';
        else if (b[0] === '<') out += b;
        else out += '<p>' + inline(b.replace(/\n\s*/g, ' ')) + '</p>';
      });
    });
    return C.smart(out);
  };
  /* a passage: heading in the margin, prose beside it, and room for a side note */
  C.run = function (h, body, side, cls) {
    return '<section class="run ' + (cls || '') + '"><h2>' + C.smart(inline(h)) + '</h2><div class="say">' + C.md(body) + '</div>' + (side ? CR.figs[side] ? '<div class="side drawn">' + CR.figs[side] + '</div>' : '<aside class="side">' + C.md(side) + '</aside>' : '') + '</section>';
  };
  /* prose standing beside a small inset */
  C.leg = function (h, body, rig, cls) {
    return '<section class="leg ' + (cls || '') + '"><div class="say">' + (h ? '<h2>' + C.smart(inline(h)) + '</h2>' : '') + C.md(body) + '</div><div data-rig="' + rig + '"></div></section>';
  };
  C.rig = function (name, cls) { return '<div class="' + (cls || '') + '" data-rig="' + name + '"></div>'; };
  C.deep = function (title, body, cls) { return '<details class="deep ' + (cls || '') + '"><summary>' + C.smart(inline(title)) + '</summary><div class="say">' + C.md(body) + '</div></details>'; };
  C.notice = function (body, cls) { return '<aside class="notice ' + (cls || '') + '"><h2>Notice to mariners</h2>' + C.md(body) + '</aside>'; };
  C.tbl = function (label, head, rows) {
    return '<div class="tbl" tabindex="0" role="region" aria-label="' + ui.esc(label) + '"><table class="cmp"><thead><tr>' + head.map(function (h) { return h ? '<th scope="col">' + inline(h) + '</th>' : '<td></td>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return i || head[0] ? '<td>' + inline(c) + '</td>' : '<th scope="row">' + inline(c) + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  };
})();
