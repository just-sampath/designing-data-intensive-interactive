/*
 * A small physics model of hanging mobiles.
 *
 * A mobile is a tree. A beam hangs from a hook and carries arms; each arm holds a plate or
 * another beam. Every beam turns under real torque: the weight on each arm times its distance
 * from the pivot, against the restoring pull of a beam whose own mass sits below its pivot.
 * Plates swing as damped pendulums, pushed around by the hook they hang from.
 */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var RAD = Math.PI / 180;
  var G = 1100;
  var live = [];
  var ticking = false;
  var last = 0;

  function tick(now) {
    var dt = Math.min(0.034, (now - last) / 1000 || 0.016);
    var busy = false;
    last = now;
    for (var i = 0; i < live.length; i++) {
      var m = live[i];
      if (m.visible && m.awake) {
        m.step(dt);
        m.draw();
        busy = true;
      }
    }
    if (busy) { requestAnimationFrame(tick); } else { ticking = false; }
  }

  function wake() {
    if (!ticking) {
      ticking = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
  }

  function Mobile(host, opts) {
    var self = this;
    this.host = host;
    this.opts = opts || {};
    this.beams = {};
    this.plates = {};
    this.visible = false;
    this.awake = true;
    this.calm = 0;
    this.time = Math.random() * 40;
    this.width = 0;
    this.roots = [];
    this.grab = null;

    host.classList.add('mobile');
    this.svg = document.createElementNS(SVGNS, 'svg');
    this.svg.setAttribute('aria-hidden', 'true');
    this.svg.setAttribute('class', 'mobile-wires');
    this.paths = {};
    ['shadeWire', 'shadeBeam', 'wire', 'beam'].forEach(function (k) {
      var p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('class', 'mw-' + k);
      self.paths[k] = p;
      self.svg.appendChild(p);
    });
    this.shade = document.createElement('div');
    this.shade.className = 'mobile-shade';
    this.shade.setAttribute('aria-hidden', 'true');
    /* Behind everything else, including plates that were already in the host. */
    host.insertBefore(this.svg, host.firstChild);
    host.insertBefore(this.shade, this.svg);

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        self.visible = es[es.length - 1].isIntersecting;
        if (self.visible) { self.stir(); }
      }, { rootMargin: '80px' }).observe(host);
    } else { this.visible = true; }
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        var w = host.clientWidth;
        if (w > 40 && Math.abs(w - self.width) > 1) { self.layout(); }
      }).observe(host);
    } else {
      window.addEventListener('resize', function () { self.layout(); });
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { self.layout(); });
    }
    if (this.opts.pluck !== false) { this.bindPluck(); }
    live.push(this);
  }

  /** Rebuilds the tree from opts.build(width), keeping the motion of parts that stay. */
  Mobile.prototype.layout = function () {
    var w = this.host.clientWidth;
    if (w < 40) { return; }
    this.width = w;
    this.roots = this.opts.build(w);
    var seenB = {}, seenP = {}, bottom = 0, self = this;

    function visit(node, y, depth) {
      if (node.kind === 'beam') {
        seenB[node.id] = 1;
        if (!self.beams[node.id]) { self.beams[node.id] = { th: (node.from || 0) * RAD, om: 0 }; }
        node.s = self.beams[node.id];
        node.k = node.bow === undefined ? 0.0009 : node.bow;
        var len = 1;
        node.arms.forEach(function (a) { len = Math.max(len, Math.abs(a.x)); });
        node.len = len;
        node.stiff = len / Math.tan((node.unit || 8) * RAD);
        node.cap = (node.max || 20) * RAD;
        node.arms.forEach(function (a) { visit(a.node, y + node.drop + node.k * a.x * a.x, depth + 1); });
        return;
      }
      seenP[node.id] = 1;
      var p = self.plates[node.id];
      if (!p) { p = self.plates[node.id] = { ph: 0, pv: 0, hx: null, hv: 0 }; }
      node.p = p;
      p.node = node;
      if (p.el !== node.el) {
        p.el = node.el;
        if (p.shade) { p.shade.remove(); }
        p.shade = document.createElement('i');
        self.shade.appendChild(p.shade);
      }
      if (node.el.parentNode !== self.host) { self.host.appendChild(node.el); }
      node.el.classList.add('hung');
      if (node.w) { node.el.style.width = node.w + 'px'; }
      p.w = node.el.offsetWidth;
      p.h = node.el.offsetHeight;
      p.shade.style.width = p.w + 'px';
      p.shade.style.height = p.h + 'px';
      p.shade.style.borderRadius = getComputedStyle(node.el).borderRadius;
      p.shade.style.opacity = node.ghost ? 0 : 1;
      p.depth = depth;
      bottom = Math.max(bottom, y + node.drop + p.h);
      if (node.below) { visit(node.below, y + node.drop + p.h, depth); }
    }

    this.roots.forEach(function (r) { visit(r.node, r.y || 0, 0); });
    Object.keys(this.plates).forEach(function (id) {
      if (!seenP[id]) {
        var p = self.plates[id];
        if (p.el && p.el.parentNode === self.host) { p.el.remove(); }
        p.shade.remove();
        delete self.plates[id];
      }
    });
    Object.keys(this.beams).forEach(function (id) { if (!seenB[id]) { delete self.beams[id]; } });
    var slack = this.opts.slack === undefined ? 34 : this.opts.slack;
    var top = this.roots.length === 1 && this.roots[0].node;
    if (top && top.kind === 'beam' && top.arms.every(function (a) { return a.node.kind === 'plate'; })) {
      slack = Math.max(slack, top.len * Math.sin(top.cap) + 20); // room for the beam to tip as far as it can
    }
    var height = Math.ceil(Math.max(bottom + slack, this.opts.minHeight || 0));
    this.host.style.height = height + 'px';
    this.svg.setAttribute('width', w);
    this.svg.setAttribute('height', height);
    if (still.matches) { this.settle(); } else { this.draw(); this.stir(); }
  };

  function weigh(node) {
    if (node.kind === 'beam') {
      var t = 0.3;
      for (var i = 0; i < node.arms.length; i++) { t += weigh(node.arms[i].node); }
      return t;
    }
    var m = (node.mass || 0) + (node.p.tug || 0);
    return node.below ? m + weigh(node.below) : m;
  }

  function eachBeam(node, fn) {
    if (node.kind === 'beam') {
      fn(node);
      node.arms.forEach(function (a) { eachBeam(a.node, fn); });
    } else if (node.below) { eachBeam(node.below, fn); }
  }

  function turnOf(b) {
    var turn = 0;
    b.arms.forEach(function (a) { turn += Math.max(0, weigh(a.node)) * a.x; });
    return turn;
  }

  Mobile.prototype.step = function (dt) {
    var self = this, energy = 0, g = this.grab;
    this.time += dt;
    if (g && this.plates[g.id]) {
      this.plates[g.id].tug = Math.max(-2.2, Math.min(3.5, g.dy * 0.03));
      this.plates[g.id].want = Math.max(-0.6, Math.min(0.6, -g.dx / 130));
    }
    this.roots.forEach(function (r) {
      eachBeam(r.node, function (b) {
        var inertia = 0.6 * b.len * b.len, s = b.s;
        b.arms.forEach(function (a) { inertia += Math.max(0, weigh(a.node)) * a.x * a.x; });
        var stiffRate = G * b.stiff / inertia;
        var acc = G * (turnOf(b) * Math.cos(s.th) - b.stiff * Math.sin(s.th)) / inertia - 0.34 * Math.sqrt(stiffRate) * s.om;
        if (self.opts.breeze) { acc += 0.11 * Math.sin(self.time * 0.7 + b.len) * Math.sin(self.time * 0.31); }
        s.om += acc * dt;
        s.th += s.om * dt;
        if (s.th > b.cap) { s.th = b.cap; s.om = Math.min(0, -s.om * 0.25); }
        if (s.th < -b.cap) { s.th = -b.cap; s.om = Math.max(0, -s.om * 0.25); }
        energy = Math.max(energy, Math.abs(s.om));
      });
    });
    Object.keys(this.plates).forEach(function (id) {
      var p = self.plates[id];
      if (p.want !== undefined) {
        p.pv += ((p.want - p.ph) * 160 - 18 * p.pv) * dt;
      } else {
        p.pv += (-30 * p.ph - 1.5 * p.pv) * dt;
      }
      p.ph = Math.max(-0.7, Math.min(0.7, p.ph + p.pv * dt));
      energy = Math.max(energy, Math.abs(p.pv));
    });
    if (energy < 0.004 && !this.opts.breeze && !g) {
      if (++this.calm > 20) { this.awake = false; }
    } else { this.calm = 0; }
  };

  /** Jumps straight to rest, for people who ask for less motion. */
  Mobile.prototype.settle = function () {
    this.roots.forEach(function (r) {
      eachBeam(r.node, function (b) {
        b.s.th = Math.max(-b.cap, Math.min(b.cap, Math.atan2(turnOf(b), b.stiff)));
        b.s.om = 0;
      });
    });
    for (var id in this.plates) { this.plates[id].ph = 0; this.plates[id].pv = 0; }
    this.draw();
    this.awake = false;
  };

  Mobile.prototype.draw = function () {
    var wire = '', beam = '', self = this;
    function n(v) { return v.toFixed(1); }
    function visit(node, hx, hy) {
      if (node.kind === 'beam') {
        var py = hy + node.drop, c = Math.cos(node.s.th), s = Math.sin(node.s.th), k = node.k, a = 0, b = 0;
        var pt = function (x, y) { return n(hx + x * c - y * s) + ' ' + n(py + x * s + y * c); };
        if (node.drop > 0) { wire += 'M' + n(hx) + ' ' + n(hy) + 'L' + n(hx) + ' ' + n(py); }
        node.arms.forEach(function (arm) { a = Math.max(a, -arm.x); b = Math.max(b, arm.x); });
        beam += 'M' + pt(-a, k * a * a) + 'Q' + pt((b - a) / 2, -k * a * b) + ' ' + pt(b, k * b * b);
        beam += 'M' + n(hx - 4) + ' ' + n(py) + 'a4 4 0 1 0 8 0a4 4 0 1 0 -8 0';
        node.arms.forEach(function (arm) {
          var y = k * arm.x * arm.x;
          visit(arm.node, hx + arm.x * c - y * s, py + arm.x * s + y * c);
        });
        return;
      }
      var p = node.p;
      if (p.hx !== null) {
        var v = hx - p.hx;
        p.pv += Math.max(-0.2, Math.min(0.2, (v - p.hv) * 0.16));
        p.hv = v;
      }
      p.hx = hx;
      var cp = Math.cos(p.ph), sp = Math.sin(p.ph);
      wire += 'M' + n(hx) + ' ' + n(hy) + 'L' + n(hx - sp * (node.drop + 9)) + ' ' + n(hy + cp * (node.drop + 9));
      var t = ' rotate(' + (p.ph / RAD).toFixed(2) + 'deg) translate(0,' + node.drop + 'px)';
      node.el.style.transform = 'translate(' + n(hx - p.w / 2) + 'px,' + n(hy) + 'px)' + t;
      var o = 10 + (p.depth % 4) * 4;
      p.shade.style.transform = 'translate(' + n(hx - p.w / 2 + o) + 'px,' + n(hy + o * 1.3) + 'px)' + t;
      if (node.below) {
        var d = node.drop + p.h;
        visit(node.below, hx - sp * d, hy + cp * d);
      }
    }
    this.roots.forEach(function (r) { visit(r.node, r.x, r.y || 0); });
    this.paths.wire.setAttribute('d', wire);
    this.paths.beam.setAttribute('d', beam);
    this.paths.shadeWire.setAttribute('d', wire);
    this.paths.shadeBeam.setAttribute('d', beam);
    if (this.opts.onDraw) { this.opts.onDraw(self); }
  };

  /** Starts moving again after a change. */
  Mobile.prototype.stir = function () {
    if (still.matches) { if (this.roots.length) { this.settle(); } return; }
    this.awake = true;
    this.calm = 0;
    if (this.visible) { wake(); }
  };

  /** Gives one beam a push, in radians per second. */
  Mobile.prototype.push = function (id, v) {
    if (this.beams[id] && !still.matches) { this.beams[id].om += v; this.stir(); }
  };

  /** Resting tilt of a beam in degrees; positive means the right side is lower. */
  Mobile.prototype.rest = function (id) {
    var out = 0;
    this.roots.forEach(function (r) {
      eachBeam(r.node, function (b) {
        if (b.id === id) { out = Math.max(-b.cap, Math.min(b.cap, Math.atan2(turnOf(b), b.stiff))) / RAD; }
      });
    });
    return out;
  };

  /** Lets a finger, pen or mouse tug a plate sideways or down and feel the beam answer. */
  Mobile.prototype.bindPluck = function () {
    var self = this, moved = false;
    this.host.addEventListener('pointerdown', function (e) {
      moved = false;
      if (still.matches || (e.button && e.button !== 0)) { return; }
      for (var id in self.plates) {
        if (self.plates[id].el.contains(e.target)) {
          self.grab = { id: id, x: e.clientX, y: e.clientY, dx: 0, dy: 0, pid: e.pointerId };
          return;
        }
      }
    });
    this.host.addEventListener('pointermove', function (e) {
      var g = self.grab;
      if (!g || g.pid !== e.pointerId) { return; }
      g.dx = e.clientX - g.x;
      g.dy = e.clientY - g.y;
      if (!moved && Math.abs(g.dx) + Math.abs(g.dy) > 9) {
        moved = true;
        try { self.host.setPointerCapture(e.pointerId); } catch (err) { /* the pointer already left */ }
      }
      if (moved) { self.stir(); }
    });
    function drop(e) {
      var g = self.grab;
      if (!g || g.pid !== e.pointerId) { return; }
      var p = self.plates[g.id];
      if (p) { p.tug = 0; p.want = undefined; }
      self.grab = null;
      self.stir();
    }
    this.host.addEventListener('pointerup', drop);
    this.host.addEventListener('pointercancel', drop);
    this.host.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
    this.host.addEventListener('dragstart', function (e) { e.preventDefault(); });
  };

  window.CW = window.CW || {};
  window.CW.Mobile = Mobile;
  window.CW.still = still;
})();
