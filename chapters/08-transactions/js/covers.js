/* Cover art. Every cover is drawn here from flat shapes, as if printed in three
   or four inks with slightly careless registration. */
(function (root) {
  'use strict';

  var INK = { red: '#e2382b', gold: '#f6b718', teal: '#0d8582', navy: '#20133b', pink: '#f58ba6', sky: '#8fd2db', olive: '#8a9a2f', orange: '#f57c22', paper: '#fff8e3', violet: '#6a3da3', mint: '#bfe6d2' };
  var FONT = { anton: "Anton, Impact, 'Arial Narrow', sans-serif", shrik: "Shrikhand, 'Cooper Black', Georgia, serif", bowlby: "'Bowlby One', 'Arial Black', sans-serif", knew: "Knewave, 'Brush Script MT', cursive" };

  function rng(seed) { var s = seed * 7919 + 17; return function () { s = (s * 16807) % 2147483647; return (s & 0xffffff) / 0x1000000; }; }

  /* A title line. textLength pins the width so a fallback font still fits. */
  function line(txt, x, y, size, len, font, fill, extra) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" textLength="' + len + '" lengthAdjust="spacingAndGlyphs" font-family="' + FONT[font] + '" fill="' + fill + '" ' + (extra || '') + '>' + txt + '</text>';
  }
  /* The same line twice, the under-ink slipped sideways. */
  function off(txt, x, y, size, len, font, fill, under, dx, dy) {
    return line(txt, x + (dx || 3), y + (dy || 3), size, len, font, under) + line(txt, x, y, size, len, font, fill);
  }
  function man(x, y, s, fill, extra) {
    return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="' + fill + '" ' + (extra || '') + ' d="M8 44Q30 35 34 32Q36 8 48 10Q54 15 60 10Q72 8 74 32Q88 36 98 44Q86 49 72 50Q73 73 64 80L64 85Q94 92 102 142L6 142Q14 92 44 85L44 80Q35 73 34 50Q18 49 8 44Z"/>';
  }
  function dots(id, fill, r, gap) {
    return '<pattern id="' + id + '" width="' + gap + '" height="' + gap + '" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="' + gap / 2 + '" cy="' + gap / 2 + '" r="' + r + '" fill="' + fill + '"/></pattern>';
  }
  function rays(cx, cy, n, r, fill, op) {
    var d = '';
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2, b = (i + .5) / n * Math.PI * 2;
      d += 'M' + cx + ' ' + cy + 'L' + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1) + 'L' + (cx + r * Math.cos(b)).toFixed(1) + ' ' + (cy + r * Math.sin(b)).toFixed(1) + 'Z';
    }
    return '<path d="' + d + '" fill="' + fill + '" opacity="' + (op || 1) + '"/>';
  }

  var CAR = 'M4 52Q2 38 20 36L62 32Q84 8 100 6L148 6Q164 8 182 32L222 37Q238 40 238 54L236 62L4 62Z M4 46L-8 24L34 36Z';
  function car(dx, dy, rot, clip, c) {
    return '<g transform="translate(' + dx + ' ' + dy + ') rotate(' + rot + ') scale(1.12)"><g clip-path="url(#' + clip + ')"><path d="' + CAR + '" fill="' + c + '"/><path d="M72 32Q88 14 100 12L118 12L118 32Z M125 12L146 12Q158 14 170 32L125 32Z" fill="' + INK.paper + '"/><path d="M0 46H238" stroke="' + INK.paper + '" stroke-width="3"/><circle cx="52" cy="62" r="16" fill="' + INK.navy + '"/><circle cx="188" cy="62" r="16" fill="' + INK.navy + '"/><circle cx="52" cy="62" r="6" fill="' + INK.paper + '"/><circle cx="188" cy="62" r="6" fill="' + INK.paper + '"/></g></g>';
  }
  var GLOVE = 'M118 330Q104 300 96 268Q92 252 102 250Q110 249 114 264L122 288L120 226Q120 212 131 212Q141 212 142 226L145 280L150 216Q152 203 162 204Q172 206 171 219L167 282L182 232Q187 220 196 223Q205 227 201 240L188 296Q200 282 211 276Q222 272 225 281Q226 288 216 297Q198 314 188 334Z';

  var ART = {
    1: function () {
      return '<defs><clipPath id="c1a"><path d="M-20 -20H112L122 4L108 20L124 38L110 56L122 90H-20Z"/></clipPath><clipPath id="c1b"><path d="M260 -20H124L134 4L120 20L136 38L122 56L134 90H260Z"/></clipPath>' + dots('d1', INK.teal, 2.2, 8) + '</defs>' +
        '<circle cx="222" cy="232" r="58" fill="' + INK.gold + '"/><path d="M0 262L48 236L92 258L150 222L214 262L300 240V330H0Z" fill="url(#d1)"/>' +
        '<path d="M0 316H300V470H0Z" fill="' + INK.navy + '"/><path d="M20 440H90M130 440H190M230 440H300" stroke="' + INK.gold + '" stroke-width="7"/>' +
        car(-14, 292, -7, 'c1a', INK.red) + car(62, 262, -3, 'c1b', INK.red) +
        '<g fill="' + INK.paper + '" stroke="' + INK.navy + '" stroke-width="2"><rect x="96" y="376" width="34" height="18" transform="rotate(18 110 380)"/><rect x="134" y="394" width="34" height="18" transform="rotate(-14 150 400)"/><rect x="150" y="352" width="34" height="18" transform="rotate(34 165 360)"/></g>' +
        off('HALF A', 20, 112, 74, 150, 'anton', INK.navy, INK.pink) + off('GETAWAY', 20, 196, 88, 260, 'anton', INK.red, INK.gold);
    },
    2: function () {
      function tile(x, y, w, h, r, bg, fg, ch, f, s) { return '<g transform="rotate(' + r + ' ' + (x + w / 2) + ' ' + (y + h / 2) + ')"><rect x="' + (x + 5) + '" y="' + (y + 6) + '" width="' + w + '" height="' + h + '" fill="' + INK.navy + '" opacity=".55"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + bg + '"/><text x="' + (x + w / 2) + '" y="' + (y + h * .82) + '" text-anchor="middle" font-size="' + s + '" font-family="' + FONT[f] + '" fill="' + fg + '">' + ch + '</text></g>'; }
      return '<defs>' + dots('d2', INK.navy, 1.7, 8) + '</defs><path d="M0 150L300 60V360L0 440Z" fill="url(#d2)" opacity=".5"/>' +
        tile(26, 76, 112, 130, -8, INK.gold, INK.navy, 'A', 'bowlby', 112) + tile(158, 62, 108, 126, 6, INK.paper, INK.red, 'C', 'shrik', 128) +
        tile(44, 220, 84, 128, 5, INK.red, INK.paper, 'I', 'anton', 124) + tile(150, 206, 122, 130, -5, INK.pink, INK.navy, 'D', 'knew', 124) +
        '<g transform="translate(244 372) rotate(24)" fill="none" stroke="' + INK.navy + '" stroke-width="9"><circle cx="-16" cy="40" r="15"/><circle cx="20" cy="40" r="15"/><path d="M-9 26L18 -52M13 26L-14 -52" stroke-width="10"/></g>' +
        off('Four Little', 22, 398, 42, 178, 'shrik', INK.paper, INK.navy, 3, 3) + off('Letters', 22, 444, 54, 180, 'shrik', INK.gold, INK.navy, 3, 3);
    },
    3: function () {
      return '<defs>' + dots('d3', INK.red, 2.4, 8) + '</defs>' + rays(150, 330, 14, 420, INK.paper, .35) +
        '<g style="mix-blend-mode:multiply">' + man(10, 208, 1.72, INK.gold) + man(62, 208, 1.72, INK.sky) + man(114, 208, 1.72, INK.red) + '</g>' +
        '<path d="M0 452H300V470H0Z" fill="' + INK.navy + '"/>' +
        off('TRY THAT', 20, 96, 46, 260, 'bowlby', INK.navy, INK.paper) +
        line('AGAIN', 20, 206, 62, 260, 'bowlby', INK.gold) + line('AGAIN', 20, 178, 62, 260, 'bowlby', INK.sky) + line('AGAIN', 20, 150, 62, 260, 'bowlby', INK.red);
    },
    4: function () {
      return '<defs>' + dots('d4', INK.pink, 2.6, 8) + '</defs><circle cx="190" cy="250" r="150" fill="url(#d4)"/>' +
        '<g transform="translate(186 66) rotate(14)"><path d="M-28 -22Q0 -34 28 -22V20L0 122L-28 20Z" fill="' + INK.gold + '"/><path d="M-28 -22Q0 -34 28 -22V20H-28Z" fill="' + INK.navy + '"/><path d="M-28 4H28" stroke="' + INK.gold + '" stroke-width="5"/><path d="M0 40V118" stroke="' + INK.navy + '" stroke-width="3"/><circle cy="38" r="7" fill="' + INK.navy + '"/></g>' +
        '<path d="M150 158Q214 262 214 310A64 64 0 0 1 86 310Q86 262 150 158Z" fill="' + INK.red + '"/><path d="M104 306Q150 262 196 306Q150 350 104 306Z" fill="' + INK.paper + '"/><circle cx="150" cy="306" r="20" fill="' + INK.teal + '"/><circle cx="150" cy="306" r="9" fill="' + INK.navy + '"/><circle cx="157" cy="299" r="4" fill="' + INK.paper + '"/>' +
        '<path d="M0 420Q60 396 108 418Q150 436 196 414Q250 394 300 420V470H0Z" fill="' + INK.red + '"/>' +
        off('Ink', 18, 104, 82, 118, 'knew', INK.navy, INK.sky) + off('Still', 18, 178, 56, 96, 'knew', INK.navy, INK.sky) + line('Wet', 74, 456, 66, 150, 'knew', INK.paper);
    },
    5: function () {
      return '<defs>' + dots('d5', INK.gold, 2.6, 9) + '</defs><path d="M0 0H300V470H0Z" fill="url(#d5)"/>' +
        '<path d="M52 84Q150 116 248 84Q264 250 214 332Q180 384 150 390Q120 384 86 332Q36 250 52 84Z" fill="' + INK.paper + '" stroke="' + INK.navy + '" stroke-width="6"/>' +
        '<path d="M80 166Q108 138 136 170Q108 190 80 166ZM164 170Q192 138 220 166Q192 190 164 170Z" fill="' + INK.navy + '"/><path d="M76 146Q104 118 138 142M162 142Q196 118 224 146" fill="none" stroke="' + INK.navy + '" stroke-width="7"/><path d="M150 176L138 224H160" fill="none" stroke="' + INK.navy + '" stroke-width="5"/>' +
        '<path d="M-10 236L310 218V330L300 331Q298 372 290 372Q282 372 281 333L226 336Q224 398 214 398Q204 398 203 337L112 342Q110 380 101 380Q92 380 91 343L50 345Q48 420 38 420Q28 420 27 346L-10 348Z" fill="' + INK.violet + '"/>' +
        line('PAINTED', 22, 284, 52, 256, 'bowlby', INK.paper, 'transform="rotate(-3 150 270)"') + line('OVER', 62, 332, 46, 174, 'bowlby', INK.gold, 'transform="rotate(-3 150 310)"');
    },
    6: function () {
      function key(x, y, s, look) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0 -20V-8" stroke="' + INK.paper + '" stroke-width="4"/><path d="M0 -8A15 15 0 1 1 -.1 -8ZM0 2A5 5 0 1 0 .1 2ZM-4 20H4V44H17V52H4V60H17V68H-4Z" ' + look + '/></g>'; }
      function hung(x, y, c) { return key(x, y, 1, 'fill="' + c + '" fill-rule="evenodd"'); }
      return '<defs>' + dots('d6', INK.violet, 2.2, 7) + '</defs><path d="M0 0H300V470H0Z" fill="url(#d6)"/>' +
        '<path d="M36 470L100 196H214L250 470Z" fill="' + INK.gold + '" opacity=".95" transform="translate(-6 0)"/><path d="M100 196H214V330H88Z" fill="' + INK.gold + '"/>' +
        hung(32, 212, INK.red) + hung(68, 212, INK.pink) + hung(236, 212, INK.sky) + hung(270, 212, INK.orange) + hung(32, 312, INK.mint) + hung(68, 312, INK.gold) + hung(236, 312, INK.pink) + hung(270, 312, INK.teal) +
        key(150, 222, 1.62, 'fill="none" stroke="' + INK.navy + '" stroke-width="2.4" stroke-dasharray="5 4"') + '<circle cx="150" cy="188" r="6" fill="' + INK.navy + '"/>' +
        man(108, 352, .86, INK.navy) +
        off('THE NIGHT', 20, 98, 62, 236, 'anton', INK.paper, INK.red) + off('COUNT', 20, 168, 70, 196, 'anton', INK.gold, INK.red);
    },
    7: function () {
      function card(x, y, r, c, h, m) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><rect x="-34" y="-104" width="68" height="112" fill="' + c + '" stroke="' + INK.navy + '" stroke-width="3"/><circle cy="-62" r="23" fill="' + INK.paper + '" stroke="' + INK.navy + '" stroke-width="3"/><path d="M0 -62L' + (13 * Math.sin(h)).toFixed(1) + ' ' + (-62 - 13 * Math.cos(h)).toFixed(1) + 'M0 -62L' + (18 * Math.sin(m)).toFixed(1) + ' ' + (-62 - 18 * Math.cos(m)).toFixed(1) + '" stroke="' + INK.red + '" stroke-width="4"/></g>'; }
      return '<defs>' + dots('d7', INK.navy, 1.6, 9) + '</defs>' + card(74, 356, -34, INK.sky, 1, 3) + card(112, 338, -16, INK.pink, 2, 5) + card(152, 332, 1, INK.gold, 4, 0) + card(192, 338, 17, INK.orange, 5.2, 2) + card(230, 356, 34, INK.paper, .4, 4) +
        '<path d="M14 352H286L272 418H28Z" fill="' + INK.red + '"/><path d="M14 352H286L282 370H18Z" fill="' + INK.navy + '"/><rect x="118" y="384" width="64" height="13" fill="' + INK.gold + '"/><path d="M28 418H272V470H28Z" fill="' + INK.navy + '"/><path d="M28 418H272V470H28Z" fill="url(#d7)"/><rect x="122" y="438" width="56" height="10" fill="' + INK.gold + '"/>' +
        off('A Drawer', 20, 84, 48, 176, 'shrik', INK.paper, INK.navy) + off('Full of', 20, 126, 38, 126, 'shrik', INK.paper, INK.navy) + off('Yesterdays', 20, 184, 54, 262, 'shrik', INK.gold, INK.navy);
    },
    8: function () {
      return '<defs>' + dots('d8', INK.navy, 1.9, 8) + '</defs><path d="M0 150H300V470H0Z" fill="url(#d8)" opacity=".4"/>' +
        '<path d="M224 348L286 434" stroke="' + INK.navy + '" stroke-width="28" stroke-linecap="round"/><path d="M224 348L286 434" stroke="' + INK.gold + '" stroke-width="13" stroke-linecap="round"/>' +
        '<circle cx="158" cy="270" r="106" fill="' + INK.paper + '"/><circle cx="158" cy="270" r="106" fill="none" stroke="' + INK.navy + '" stroke-width="13"/><circle cx="154" cy="266" r="106" fill="none" stroke="' + INK.gold + '" stroke-width="5"/>' +
        '<path d="' + GLOVE + '" fill="' + INK.sky + '" opacity=".55" transform="translate(4 4)"/><path d="' + GLOVE + '" fill="none" stroke="' + INK.navy + '" stroke-width="4" stroke-dasharray="9 7"/>' +
        off('THE CLUE', 20, 88, 48, 260, 'bowlby', INK.paper, INK.navy) + off('WAS HERE', 20, 140, 48, 260, 'bowlby', INK.gold, INK.navy);
    },
    9: function () {
      return '<defs>' + dots('d9', INK.teal, 2, 8) + '</defs><circle cx="226" cy="216" r="46" fill="' + INK.red + '"/><path d="M0 250H300V340H0Z" fill="url(#d9)"/>' +
        '<g transform="rotate(17 150 320)"><path d="M26 312H274L250 360H54Z" fill="' + INK.navy + '"/><path d="M26 312H274L270 322H30Z" fill="' + INK.gold + '"/><rect x="50" y="266" width="46" height="46" fill="' + INK.orange + '" stroke="' + INK.navy + '" stroke-width="4"/><path d="M50 266L96 312M96 266L50 312" stroke="' + INK.navy + '" stroke-width="3"/><rect x="196" y="258" width="54" height="54" fill="' + INK.pink + '" stroke="' + INK.navy + '" stroke-width="4"/><path d="M196 258L250 312M250 258L196 312" stroke="' + INK.navy + '" stroke-width="3"/><rect x="204" y="216" width="42" height="42" fill="' + INK.gold + '" stroke="' + INK.navy + '" stroke-width="4"/><rect x="128" y="276" width="34" height="36" fill="' + INK.paper + '" stroke="' + INK.navy + '" stroke-width="4"/><path d="M144 276V220L176 236L144 250" fill="' + INK.red + '" stroke="' + INK.navy + '" stroke-width="4"/></g>' +
        '<path d="M0 362Q25 342 50 362T100 362T150 362T200 362T250 362T300 362V470H0Z" fill="' + INK.teal + '"/><path d="M0 402Q25 382 50 402T100 402T150 402T200 402T250 402T300 402V470H0Z" fill="' + INK.navy + '"/><path d="M0 442Q25 424 50 442T100 442T150 442T200 442T250 442T300 442V470H0Z" fill="' + INK.teal + '"/>' +
        '<g transform="rotate(-2 20 80)">' + off('TOO HEAVY', 20, 108, 62, 256, 'anton', INK.navy, INK.paper) + '</g><g transform="rotate(6 20 160)">' + off('TO FLOAT', 20, 178, 62, 190, 'anton', INK.red, INK.paper) + '</g>';
    },
    10: function () {
      var rings = '';
      for (var i = 0; i < 6; i++) rings += '<circle cx="150" cy="300" r="' + (60 + i * 30) + '" fill="none" stroke="' + (i % 2 ? INK.pink : INK.gold) + '" stroke-width="' + (9 - i) + '" stroke-dasharray="' + (18 + i * 5) + ' 9"/>';
      return '<defs>' + dots('d10', INK.sky, 2.7, 8) + '</defs>' + rings + '<g fill="url(#d10)">' + man(52, 176, 1.92, 'url(#d10)') + '</g>' +
        '<path d="M144 372H156V470H144Z" fill="' + INK.navy + '"/><path d="M96 268V318Q96 372 150 372Q204 372 204 318V268" fill="none" stroke="' + INK.navy + '" stroke-width="10"/><rect x="112" y="212" width="76" height="136" rx="38" fill="' + INK.red + '" stroke="' + INK.navy + '" stroke-width="7"/><path d="M116 252H184M116 274H184M116 296H184" stroke="' + INK.navy + '" stroke-width="6"/><path d="M130 236Q134 224 144 222" stroke="' + INK.paper + '" stroke-width="6" fill="none"/>' +
        off('The Voice That', 18, 88, 42, 262, 'shrik', INK.paper, INK.navy) + off("Wasn't There", 18, 142, 50, 262, 'shrik', INK.gold, INK.navy);
    },
    11: function () {
      return '<defs>' + dots('d11', INK.orange, 2.4, 8) + '</defs><path d="M0 206H300V470H0Z" fill="url(#d11)"/>' +
        '<circle cx="66" cy="246" r="40" fill="' + INK.navy + '"/><path d="M48 270H84L98 388H34Z" fill="' + INK.navy + '"/><circle cx="66" cy="246" r="26" fill="' + INK.gold + '"/><path d="M56 262H76L86 388H46Z" fill="' + INK.gold + '"/>' +
        '<path d="M0 388H300V470H0Z" fill="' + INK.red + '"/><path d="M34 388H98L300 470H-40Z" fill="' + INK.gold + '"/>' +
        man(56, 324, .5, INK.navy) + man(88, 306, .74, INK.teal) + man(130, 276, 1.08, INK.red) + man(178, 226, 1.72, INK.navy) +
        off('SINGLE', 20, 102, 72, 200, 'anton', INK.red, INK.sky) + off('FILE', 20, 182, 76, 128, 'anton', INK.navy, INK.sky);
    },
    12: function () {
      function key(t, c) { return '<g transform="' + t + '"><circle r="27" fill="none" stroke="' + INK.navy + '" stroke-width="17"/><circle r="27" fill="none" stroke="' + c + '" stroke-width="9"/><path d="M27 0H136M104 0V25M126 0V20" stroke="' + INK.navy + '" stroke-width="17"/><path d="M27 0H132M104 0V22M126 0V17" stroke="' + c + '" stroke-width="9"/></g>'; }
      return '<defs>' + dots('d12', INK.navy, 2, 8) + '</defs>' + rays(150, 300, 18, 400, INK.navy, .16) +
        '<path d="M92 262V214A58 58 0 0 1 208 214V262" fill="none" stroke="' + INK.navy + '" stroke-width="32"/><path d="M92 262V214A58 58 0 0 1 208 214V262" fill="none" stroke="' + INK.paper + '" stroke-width="17"/>' +
        '<rect x="62" y="248" width="176" height="144" fill="' + INK.red + '" stroke="' + INK.navy + '" stroke-width="8"/><path d="M62 340H238V392H62Z" fill="url(#d12)" opacity=".7"/>' +
        '<path d="M98 312Q150 264 202 312Q150 360 98 312Z" fill="' + INK.paper + '" stroke="' + INK.navy + '" stroke-width="6"/><circle cx="150" cy="306" r="14" fill="' + INK.navy + '"/><path d="M144 312H156L162 338H138Z" fill="' + INK.navy + '"/>' +
        key('translate(46 416) rotate(-14)', INK.gold) + key('translate(254 416) rotate(194) scale(1 -1)', INK.pink) +
        off('NOBODY', 20, 88, 50, 250, 'bowlby', INK.paper, INK.navy) + off('MOVES', 20, 142, 50, 206, 'bowlby', INK.gold, INK.navy);
    },
    13: function () {
      return '<defs>' + dots('d13', INK.navy, 2.2, 8) + '</defs><path d="M0 0H300V470H0Z" fill="url(#d13)" opacity=".28"/><path d="M0 400H300V470H0Z" fill="' + INK.navy + '"/>' +
        '<path d="M176 60H262L232 236L250 352H188L186 238Z" fill="' + INK.navy + '" opacity=".28" transform="translate(12 6)"/>' +
        '<path d="M168 44H252L226 232L242 356H190L176 236Z" fill="' + INK.navy + '"/><path d="M84 44H170L144 214L86 336L44 310L98 208Z" fill="' + INK.navy + '"/>' +
        '<path d="M190 352H242L246 382Q250 400 232 400H150Q152 382 190 374Z" fill="' + INK.gold + '" stroke="' + INK.navy + '" stroke-width="5"/><path d="M46 306L88 334L70 368Q62 384 46 374L-14 332Q0 318 34 330Z" fill="' + INK.gold + '" stroke="' + INK.navy + '" stroke-width="5"/>' +
        '<path d="M-10 356L310 348" stroke="' + INK.paper + '" stroke-width="4"/><path d="M272 349V366" stroke="' + INK.paper + '" stroke-width="3"/><path d="M254 398Q258 366 272 366Q286 366 290 398Z" fill="' + INK.pink + '"/><circle cx="272" cy="402" r="5" fill="' + INK.pink + '"/>' +
        off('Trip', 18, 112, 88, 168, 'knew', INK.paper, INK.navy, 4, 4) + off('wire', 120, 190, 88, 166, 'knew', INK.gold, INK.navy, 4, 4);
    },
    14: function () {
      return '<defs>' + dots('d14', INK.red, 2.2, 8) + '</defs>' + rays(150, 300, 12, 420, INK.gold, .45) +
        '<path d="M74 196H226V214H74ZM74 420H226V438H74Z" fill="' + INK.navy + '"/><path d="M88 214H212Q212 286 160 316Q212 348 212 420H88Q88 348 140 316Q88 286 88 214Z" fill="' + INK.paper + '" stroke="' + INK.navy + '" stroke-width="7"/>' +
        '<path d="M102 238H198Q192 284 150 306Q108 284 102 238Z" fill="' + INK.gold + '"/><path d="M148 304H152V404H148Z" fill="' + INK.gold + '"/><path d="M96 416Q104 386 150 378Q196 386 204 416Z" fill="' + INK.gold + '"/>' + man(121, 336, .56, INK.navy) + '<path d="M96 416Q112 402 150 400Q188 402 204 416Z" fill="' + INK.gold + '"/>' +
        '<path d="M300 236Q250 246 262 290T236 350Q236 392 300 390" fill="none" stroke="' + INK.teal + '" stroke-width="7" stroke-dasharray="4 5"/><path d="M0 262Q46 270 38 316T66 392Q66 430 0 432" fill="none" stroke="' + INK.teal + '" stroke-width="7" stroke-dasharray="4 5"/>' +
        off('SAY YES', 20, 106, 66, 260, 'anton', INK.red, INK.paper) + off('AND WAIT', 20, 174, 62, 260, 'anton', INK.navy, INK.paper);
    },
    15: function () {
      function env(x, y, r, c, line2) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><path d="M0 0H172V112H0Z" fill="' + c + '" stroke="' + line2 + '" stroke-width="5"/><path d="M0 0L86 66L172 0" fill="none" stroke="' + line2 + '" stroke-width="5"/><circle cx="86" cy="62" r="17" fill="' + INK.red + '" stroke="' + line2 + '" stroke-width="4"/></g>'; }
      return '<defs>' + dots('d15', INK.violet, 2, 8) + '</defs><path d="M0 188H300V470H0Z" fill="url(#d15)" opacity=".6"/><rect x="24" y="212" width="252" height="42" fill="' + INK.navy + '"/><rect x="36" y="224" width="228" height="17" fill="' + INK.gold + '"/><rect x="40" y="228" width="220" height="9" fill="' + INK.navy + '"/>' +
        env(38, 256, -9, INK.pink, INK.navy) + env(86, 330, 7, INK.paper, INK.navy) +
        off('Delivered', 20, 100, 56, 258, 'shrik', INK.red, INK.paper) + off('Twice', 20, 166, 66, 168, 'shrik', INK.navy, INK.paper) + line('Twice', 122, 186, 66, 160, 'shrik', INK.navy, 'opacity=".28"');
    },
    16: function () {
      return '<defs>' + dots('d16', INK.violet, 2.2, 8) + '</defs><path d="M0 0H300V470H0Z" fill="url(#d16)"/><path d="M122 470L150 208H242L300 470Z" fill="' + INK.gold + '"/><path d="M150 208H242V402H150Z" fill="' + INK.paper + '"/><path d="M242 196L292 172V452L242 402Z" fill="' + INK.red + '"/><path d="M140 198H242V206H150V402H140Z" fill="' + INK.orange + '"/><circle cx="256" cy="312" r="8" fill="' + INK.gold + '"/>' +
        '<path d="M256 318L240 352" stroke="' + INK.paper + '" stroke-width="3"/><path d="M240 350L256 366L236 412L196 396L214 350Z" fill="' + INK.sky + '" stroke="' + INK.navy + '" stroke-width="4"/><text x="224" y="394" text-anchor="middle" font-family="' + FONT.anton + '" font-size="26" fill="' + INK.navy + '" transform="rotate(20 224 390)">5c</text>' +
        man(26, 296, 1.24, INK.navy, 'stroke="' + INK.gold + '" stroke-width="1.6"') +
        off('THE CHEAPEST', 20, 92, 56, 260, 'anton', INK.paper, INK.red) + off('WAY OUT', 20, 162, 62, 190, 'anton', INK.gold, INK.red);
    }
  };

  var BG = { 1: 'sky', 2: 'teal', 3: 'pink', 4: 'paper', 5: 'orange', 6: 'navy', 7: 'olive', 8: 'red', 9: 'mint', 10: 'violet', 11: 'paper', 12: 'teal', 13: 'red', 14: 'pink', 15: 'sky', 16: 'navy' };
  var DARK = { 2: 1, 5: 0, 6: 1, 8: 1, 10: 1, 12: 1, 13: 1, 16: 1 };

  /* Wear: chipped edges, a spine crease and a folded corner, in bare paper. */
  function wear(n) {
    var r = rng(n), d = '', i, x, y, s;
    for (i = 0; i < 34; i++) {
      s = 1.5 + r() * 5;
      if (i % 2) { x = r() * 300; y = r() < .5 ? 0 : 470; } else { x = r() < .4 ? 0 : 300; y = r() * 470; }
      d += 'M' + (x - s).toFixed(1) + ' ' + (y - s * .5).toFixed(1) + 'l' + s.toFixed(1) + ' ' + (-s * r()).toFixed(1) + 'l' + (s * 1.1).toFixed(1) + ' ' + (s * .7).toFixed(1) + 'l' + (-s * .6).toFixed(1) + ' ' + s.toFixed(1) + 'z';
    }
    for (i = 0; i < 26; i++) { x = 20 + r() * 270; y = 20 + r() * 430; s = .5 + r() * 1.3; d += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l' + (s * 2).toFixed(1) + ' ' + (s * .4).toFixed(1) + 'l' + (-s).toFixed(1) + ' ' + (s * 1.4).toFixed(1) + 'z'; }
    var c = 14 + r() * 16;
    return '<path d="' + d + '" fill="' + INK.paper + '" opacity=".85"/><path d="M11 0Q13 120 10 240T12 470" fill="none" stroke="' + INK.paper + '" stroke-width="1.4" opacity=".55"/><path d="M8.500 0V470" stroke="#000" stroke-width="1" opacity=".18"/><path d="M300 ' + (470 - c).toFixed(0) + 'L' + (300 - c).toFixed(0) + ' 470H300Z" fill="' + INK.paper + '" opacity=".9"/>';
  }

  function cover(n) {
    var bg = INK[BG[n]], fg = DARK[n] ? INK.paper : INK.navy;
    return '<svg class="cover" viewBox="0 0 300 470" aria-hidden="true" focusable="false"><rect width="300" height="470" fill="' + bg + '"/>' + ART[n]() +
      '<g font-family="Besley, Georgia, serif" font-weight="800" fill="' + fg + '"><text x="20" y="32" font-size="15">Interleaf Mysteries</text><text x="280" y="32" font-size="15" text-anchor="end">No. ' + n + '</text></g>' + wear(n) + '</svg>';
  }
  root.Covers = { svg: cover, INK: INK, BG: BG, man: man };
})(typeof window !== 'undefined' ? window : globalThis);
