/* Woodcut artwork: every owl, branch and gouge mark is drawn from these functions. */
(function () {
  "use strict";
  const Moot = window.Moot;
  const f = (n) => Math.round(n * 10) / 10;

  const OWLS = [
    { name: "Bracken", mark: "B", ink: "#152018", fill: "#e3a32f", deep: "#a86c12", ears: "none", face: "heart", chest: "dash", w: 84 },
    { name: "Sorrel", mark: "S", ink: "#152018", fill: "#c93a5e", deep: "#7d1432", ears: "tall", face: "round", chest: "vee", w: 80 },
    { name: "Tansy", mark: "T", ink: "#152018", fill: "#8fb04e", deep: "#4c6b22", ears: "none", face: "round", chest: "dot", w: 92 },
    { name: "Juniper", mark: "J", ink: "#152018", fill: "#8fb3ab", deep: "#446f68", ears: "short", face: "ring", chest: "bar", w: 90 },
    { name: "Fennel", mark: "F", ink: "#152018", fill: "#cd7a3c", deep: "#7c421a", ears: "wide", face: "heart", chest: "vee", w: 76 },
  ];

  /* a gouge: a lens-shaped cut, as a V-tool leaves in lino */
  function gouge(x, y, len, angle, width) {
    const a = (angle * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const p = (u, v) => f(x + u * c - v * s) + " " + f(y + u * s + v * c);
    return "M" + p(0, 0) + "Q" + p(len * 0.4, -width) + " " + p(len, 0) + "Q" + p(len * 0.45, width * 0.8) + " " + p(0, 0) + "Z";
  }

  function chest(o, r) {
    let d = "";
    for (let row = 0; row < 6; row += 1) {
      const y = 82 + row * 9.5;
      const half = 21 - Math.abs(row - 2.2) * 3.4;
      const n = Math.max(2, Math.round(half / 5));
      for (let i = 0; i < n; i += 1) {
        const x = 60 - half + (i + (row % 2 ? 0.5 : 0.1)) * ((half * 2) / n) + (r() - 0.5) * 1.6;
        if (o.chest === "dash") d += gouge(x + 2, y, 8, 84 + r() * 12, 1.7);
        else if (o.chest === "vee") d += gouge(x, y, 6.5, 48, 1.5) + gouge(x + 8.5, y, 6.5, 132, 1.5);
        else if (o.chest === "dot") d += gouge(x, y, 6, 10 - r() * 20, 2.6);
        else d += gouge(x - 2, y, 11, r() * 8 - 4, 1.5);
      }
    }
    return d;
  }

  function owl(i, state) {
    const o = OWLS[i % OWLS.length];
    const s = Object.assign({ asleep: false, leader: false, look: 0 }, state);
    const r = Moot.rng(90 + i * 17);
    const L = 60 - o.w / 2;
    const R = 60 + o.w / 2;
    const top = 22;
    let ears = "";
    if (o.ears === "tall") ears = "M" + (L + 9) + " 42L" + (L + 3) + " 4L" + (L + 31) + " 25ZM" + (R - 9) + " 42L" + (R - 2) + " 6L" + (R - 31) + " 25Z";
    if (o.ears === "short") ears = "M" + (L + 10) + " 38L" + (L + 9) + " 13L" + (L + 30) + " 24ZM" + (R - 10) + " 38L" + (R - 10) + " 12L" + (R - 30) + " 24Z";
    if (o.ears === "wide") ears = "M" + (L + 8) + " 44L" + (L - 11) + " 14L" + (L + 30) + " 25ZM" + (R - 8) + " 44L" + (R + 11) + " 15L" + (R - 30) + " 25Z";
    /* a lighter cut inside each ear, so the ears read on dark ground too */
    let inner = "";
    (ears.match(/M[^Z]+Z/g) || []).forEach((t) => {
      const q = t.slice(1, -1).split("L").map((v) => v.trim().split(" ").map(Number));
      const mx = (q[0][0] + q[1][0] + q[2][0]) / 3;
      const my = (q[0][1] + q[1][1] + q[2][1]) / 3;
      inner += "M" + q.map((v) => f(mx + (v[0] - mx) * 0.52) + " " + f(my + (v[1] - my) * 0.52)).join("L") + "Z";
    });
    const body = "M60 " + top + "C" + (R - 12) + " " + (top - 1) + " " + R + " 36 " + R + " 58C" + (R + 2) + " 92 " + (R - 10) + " 134 60 137C" + (L + 10) + " 134 " + (L - 2) + " 92 " + L + " 58C" + L + " 36 " + (L + 12) + " " + (top - 1) + " 60 " + top + "Z";
    const wing = (side) => {
      const x = side < 0 ? L : R;
      const q = -side;
      return "M" + f(x + q * 1) + " 60C" + f(x - q * 5) + " 88 " + f(x + q * 0) + " 116 " + f(x + q * 24) + " 131C" + f(x + q * 20) + " 104 " + f(x + q * 19) + " 82 " + f(x + q * 11) + " 64Z";
    };
    let feathers = "";
    [-1, 1].forEach((side) => {
      const x = side < 0 ? L : R;
      for (let k = 0; k < 5; k += 1) feathers += gouge(x - side * (4 + k * 1.1), 72 + k * 11, 12 - k * 0.6, side < 0 ? 68 + r() * 10 : 112 - r() * 10, 1.9);
    });
    let brow = "";
    for (let k = 0; k < 7; k += 1) brow += gouge(60 + (k - 3) * 6.2, 24 + Math.abs(k - 3) * 1.3, 8 + r() * 3, 90 + (3 - k) * 7, 1.4);
    const ex = o.face === "heart" ? 17 : 18;
    const ey = 50;
    const er = o.face === "ring" ? 16 : o.face === "heart" ? 15 : 15.5;
    let face = "";
    if (o.face === "heart") face = "M60 39C52 27 28 31 " + (60 - 34) + " 49C28 66 47 73 60 80C73 73 92 66 " + (60 + 34) + " 49C92 31 68 27 60 39Z";
    else face = "M" + (60 - ex - er - 2) + " 50A" + (er + 2) + " " + (er + 2) + " 0 1 1 60 " + (o.face === "ring" ? 54 : 52) + "A" + (er + 2) + " " + (er + 2) + " 0 1 1 " + (60 + ex + er + 2) + " 50A" + (er + 2) + " " + (er + 2) + " 0 0 1 60 60A" + (er + 2) + " " + (er + 2) + " 0 0 1 " + (60 - ex - er - 2) + " 50Z";
    let rays = "";
    [-1, 1].forEach((side) => {
      for (let k = 0; k < 9; k += 1) {
        const a = -150 + k * 38 + r() * 6;
        rays += gouge(60 + side * ex + Math.cos((a * Math.PI) / 180) * 9.5, ey + Math.sin((a * Math.PI) / 180) * 9.5, 5.5, a, 1.1);
      }
    });
    const eyes = s.asleep
      ? '<path d="M' + (60 - ex - 8) + " 50q8 8 16 0M" + (60 + ex - 8) + ' 50q8 8 16 0" fill="none" stroke="' + o.ink + '" stroke-width="3.6" stroke-linecap="round"/>'
      : '<g class="eyes"><circle cx="' + (60 - ex) + '" cy="50" r="9" fill="' + o.ink + '"/><circle cx="' + (60 + ex) + '" cy="50" r="9" fill="' + o.ink + '"/><circle cx="' + (60 - ex + s.look * 2 + 2.4) + '" cy="47" r="3" fill="#eef1df"/><circle cx="' + (60 + ex + s.look * 2 + 2.4) + '" cy="47" r="3" fill="#eef1df"/></g>';
    const crown = s.leader
      ? '<g class="crown"><path fill="#eef1df" stroke="' + o.ink + '" stroke-width="2.4" stroke-linejoin="round" d="M29 20C33 9 42 6 50 11C53 2 67 2 70 11C78 6 87 9 91 20C80 15 70 18 60 19C50 18 40 15 29 20Z"/><path fill="none" stroke="' + o.ink + '" stroke-width="1.7" d="M38 13l5 4M52 8l3 7M68 8l-3 7M82 13l-5 4"/></g>'
      : "";
    return (
      '<svg class="owl' + (s.asleep ? " asleep" : "") + '" viewBox="0 0 120 150" aria-hidden="true" focusable="false">' +
      '<g transform="translate(2.4 1.4)" fill="' + o.fill + '" stroke="' + o.fill + '" stroke-width="4.5" stroke-linejoin="round"><path d="' + (ears || "M0 0") + '"/><path d="' + body + '"/></g>' +
      '<path fill="' + o.ink + '" d="' + (ears || "M0 0") + '"/><path fill="' + o.ink + '" d="' + body + '"/>' +
      (inner ? '<path fill="' + o.fill + '" d="' + inner + '"/>' : "") +
      '<path fill="' + o.fill + '" d="M60 74C78 74 85 88 82 106C79 122 71 131 60 132C49 131 41 122 38 106C35 88 42 74 60 74Z"/>' +
      '<path fill="' + o.ink + '" d="' + chest(o, r) + '"/>' +
      '<path fill="' + o.ink + '" d="' + wing(-1) + wing(1) + '"/>' +
      '<path fill="' + o.fill + '" d="' + feathers + brow + '"/>' +
      '<path fill="#eef1df" d="' + face + '"/>' +
      '<path fill="' + o.deep + '" d="' + rays + '"/>' +
      eyes +
      '<path fill="' + (i % 5 === 1 ? "#e3a32f" : "#a81f43") + '" stroke="' + o.ink + '" stroke-width="1.6" stroke-linejoin="round" d="M54 57L60 53L66 57L60 73Z"/>' +
      '<path fill="' + o.fill + '" stroke="' + o.ink + '" stroke-width="2" d="M44 133l3 11 4-8 4 9 3-12ZM62 133l3 12 4-9 4 8 3-11Z"/>' +
      crown + "</svg>"
    );
  }

  /* a horizontal branch that stretches to its box */
  function branch(seed, leaves, part) {
    /* leaves must not share the colour of the header behind them */
    const tones = { 1: ["#e3a32f", "#7a9a48", "#dbe3c6"], 2: ["#a81f43", "#2b4431", "#5d7f34"] }[part] || ["#e3a32f", "#7a9a48", "#c93a5e"];
    const r = Moot.rng(seed);
    let cuts = "";
    for (let i = 0; i < 46; i += 1) cuts += gouge(8 + i * 21 + r() * 12, 22 + r() * 30, 14 + r() * 30, r() * 7 - 3.5, 1.1 + r() * 1.5);
    let lv = "";
    for (let i = 0; i < (leaves || 0); i += 1) {
      const x = 40 + ((i + r() * 0.6) * 940) / leaves;
      const up = r() < 0.45;
      const y = up ? 27 : 50;
      const a = (up ? -90 : 90) + (r() - 0.5) * 80;
      /* each leaf is its own drawing, pinned to the wood, so it stays attached at any width */
      lv += '<svg viewBox="-60 -60 120 120" style="left:' + (x / 10).toFixed(1) + "%;top:" + (y / 1.2).toFixed(1) + '%">' + leaf(0, 0, 40 + r() * 18, a, tones[i % 3]) + "</svg>";
    }
    return '<svg viewBox="0 0 1000 120" preserveAspectRatio="none" class="branch" aria-hidden="true"><path fill="#4d3020" d="M0 24C120 8 210 26 330 16C470 6 560 28 700 16C820 8 900 24 1000 12L1000 52C900 66 830 48 700 60C560 72 460 52 330 62C200 72 110 54 0 66Z"/><path fill="#b9835a" d="' + cuts + '"/></svg>' + (leaves ? '<span class="leaves" aria-hidden="true">' + lv + "</span>" : "");
  }

  function leaf(x, y, len, angle, fill) {
    const a = (angle * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const p = (u, v) => f(x + u * c - v * s) + " " + f(y + u * s + v * c);
    const w = len * 0.3;
    /* a lobed oak leaf */
    const d = "M" + p(0, 0) + "Q" + p(len * 0.1, -w * 0.7) + " " + p(len * 0.24, -w * 0.4) + "Q" + p(len * 0.34, -w * 1.5) + " " + p(len * 0.5, -w * 0.55) + "Q" + p(len * 0.64, -w * 1.4) + " " + p(len * 0.76, -w * 0.5) + "Q" + p(len * 0.98, -w * 0.7) + " " + p(len, 0) +
      "Q" + p(len * 0.98, w * 0.7) + " " + p(len * 0.76, w * 0.5) + "Q" + p(len * 0.64, w * 1.4) + " " + p(len * 0.5, w * 0.55) + "Q" + p(len * 0.34, w * 1.5) + " " + p(len * 0.24, w * 0.4) + "Q" + p(len * 0.1, w * 0.7) + " " + p(0, 0) + "Z";
    let veins = gouge(x, y, len * 0.92, angle, 1.4);
    [0.3, 0.52, 0.72].forEach((u) => { const q = p(len * u, 0).split(" ").map(Number); veins += gouge(q[0], q[1], len * 0.2, angle - 48, 0.9) + gouge(q[0], q[1], len * 0.2, angle + 48, 0.9); });
    return '<path fill="' + fill + '" d="' + d + '"/><path fill="#152018" d="' + veins + '"/>';
  }

  /* the hero: a low moon with gouged rays behind a great oak */
  function heroArt() {
    const r = Moot.rng(12);
    let rays = "";
    const cx = 1130; const cy = 330;
    for (let ring = 0; ring < 9; ring += 1) {
      const rad = 268 + ring * 62;
      const n = 46 + ring * 7;
      for (let k = 0; k < n; k += 1) {
        const a = (k / n) * 360 + ring * 3.7 + r() * 2.4;
        const x = cx + Math.cos((a * Math.PI) / 180) * rad;
        const y = cy + Math.sin((a * Math.PI) / 180) * rad;
        if (x < -40 || x > 1640 || y < -40 || y > 940) continue;
        rays += gouge(x, y, 38 + r() * 18, a, 2.7 - ring * 0.2);
      }
    }
    let craters = "";
    for (let k = 0; k < 42; k += 1) { const a = r() * 360; const q = Math.sqrt(r()) * 205; craters += gouge(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 22 + r() * 46, -14 + r() * 10, 2 + r() * 2.6); }
    let bark = "";
    for (let k = 0; k < 90; k += 1) { const y = r() * 900; const w = 48 + (y > 600 ? (y - 600) * 0.16 : 0); bark += gouge(1450 + (r() - 0.45) * w * 2, y, 50 + r() * 70, 84 + r() * 10, 2.2 + r() * 2); }
    let lv = "";
    const spots = [[1300, 60, 150], [1370, 110, 200], [1540, 90, 20], [1500, 190, 60], [1230, 40, 170], [1590, 210, 40], [1410, 20, 250], [1330, 160, 160], [1560, 20, -30], [1180, 86, 190], [1480, 60, -80], [1590, 330, 60], [1350, 230, 170]];
    spots.forEach((p, i) => { lv += leaf(p[0], p[1], 84 + r() * 46, p[2], ["#5d7f34", "#e3a32f", "#7a9a48", "#c93a5e"][i % 4]); });
    return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><path fill="#36553b" d="' + rays + '"/>' +
      '<circle cx="1136" cy="334" r="232" fill="#a86c12"/><circle cx="1130" cy="328" r="230" fill="#e3a32f"/><path fill="#a86c12" d="' + craters + '"/>' +
      '<path fill="#0f1a13" d="M1392 -10C1410 180 1398 420 1384 600C1370 740 1310 850 1250 910L1610 910L1610 640C1560 560 1530 420 1538 300C1545 220 1590 170 1610 150L1610 60C1560 110 1530 140 1510 190C1496 120 1506 60 1512 -10Z"/>' +
      '<path fill="#0f1a13" d="M1400 130C1330 90 1250 74 1150 88C1240 92 1320 120 1398 190Z"/>' +
      '<path fill="#7a5233" d="' + bark + '"/>' + lv + "</svg>";
  }

  /* narrow screens: the moon sits low, behind the birds */
  function moonArt() {
    const r = Moot.rng(31);
    let rays = ""; let craters = "";
    for (let ring = 0; ring < 6; ring += 1) for (let k = 0; k < 40 + ring * 6; k += 1) { const a = (k / (40 + ring * 6)) * 360 + ring * 5 + r() * 3; const c = (a * Math.PI) / 180; const q = 172 + ring * 44; rays += gouge(300 + Math.cos(c) * q, 300 + Math.sin(c) * q, 26 + r() * 12, a, 2); }
    for (let k = 0; k < 30; k += 1) { const c = r() * 6.28; const q = Math.sqrt(r()) * 125; craters += gouge(300 + Math.cos(c) * q - 10, 300 + Math.sin(c) * q, 18 + r() * 28, -12 + r() * 10, 1.4 + r() * 1.6); }
    return '<svg viewBox="0 0 600 600" aria-hidden="true"><path fill="#36553b" d="' + rays + '"/><circle cx="305" cy="304" r="150" fill="#a86c12"/><circle cx="300" cy="300" r="149" fill="#e3a32f"/><path fill="#a86c12" d="' + craters + '"/></svg>';
  }

  Moot.art = { OWLS, owl, branch, leaf, gouge, heroArt, moonArt };
})();
