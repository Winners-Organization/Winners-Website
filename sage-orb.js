/* =========================================================
   SageOrb for the web — a line-by-line port of the iOS app's
   Features/AICloud/Views/SageOrb.swift (Winners 1.2).
   Same particle count rule, palette, tilt, spin, breathing,
   sweep highlight, molten core and lightning as the app.

   Usage:
     const orb = new SageOrb(canvas, { size: 420 });   // canvas is sized for you (size × 1.6 glow room)
     orb.spark();            // fire lightning (the app's lightningTrigger)
     orb.charge = 0.8;       // 0…1, Desk countdown: faster motion, self-crackle past 0.55
     orb.state = 'thinking'; // 'idle' | 'thinking'
   ========================================================= */
(function (root) {
  'use strict';

  var PAL = {
    neutral: { core: [248, 220, 158], mid: [243, 182, 63], energy: [246, 196, 92] },
    bullish: { core: [150, 244, 188], mid: [38, 222, 130], energy: [70, 240, 150] },
    bearish: { core: [255, 168, 176], mid: [255, 78, 96], energy: [255, 104, 120] }
  };
  var WARM = [255, 246, 230], T_GOLD = [243, 188, 70], T_GREEN = [42, 220, 132], T_RED = [255, 86, 104];
  function mix(a, b, t) { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }

  function SageOrb(canvas, opt) {
    opt = opt || {};
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.size = opt.size || 284;
    this.intensity = opt.intensity == null ? 70 : opt.intensity;
    this.mood = opt.mood || 'neutral';
    this.state = opt.state || 'idle';
    this.charge = opt.charge || 0;
    this.tints = !!opt.tints;                  // the app mixes in faint green/red; the website is pure gold by default
    this.follow = opt.follow !== false;          // web-only: a gentle lean toward the cursor
    this.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.bolts = [];
    this.phase = 0; this.spin = 0; this.smoothed = 0; this.last = 0;
    this.lean = { x: 0, y: 0, tx: 0, ty: 0 };
    this.visible = true; this.running = false;
    this.makeParticles();
    this.setSize(this.size);
    var self = this;
    if (this.follow) window.addEventListener('pointermove', function (e) {
      var r = self.c.getBoundingClientRect();
      self.lean.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
      self.lean.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
    }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { self.visible = en[0].isIntersecting; if (self.visible) self.start(); }).observe(canvas);
    }
    this.start();
  }

  SageOrb.prototype.setSize = function (size) {
    this.size = size;
    var box = size * 1.6;                       // glow room, as in the app
    this.c.style.width = box + 'px'; this.c.style.height = box + 'px';
    this.c.width = Math.round(box * this.dpr); this.c.height = Math.round(box * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.box = box;
    var n = Math.max(70, Math.round(620 * size / 272));
    if (!this.p || Math.abs(this.p.length - n) > 40) this.makeParticles();
  };

  SageOrb.prototype.makeParticles = function () {
    var golden = Math.PI * (3 - Math.sqrt(5));
    var n = Math.max(70, Math.round(620 * this.size / 272));
    this.p = [];
    for (var i = 0; i < n; i++) {
      var y = 1 - (i / Math.max(n - 1, 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = i * golden, u = Math.random();
      this.p.push({
        nx: Math.cos(th) * r, ny: y, nz: Math.sin(th) * r,
        phase: Math.random() * Math.PI * 2, flick: Math.random() * Math.PI * 2,
        energy: Math.random() < 0.16, er: 1.08 + Math.random() * 0.5,
        tint: u < 0.15 ? 1 : u < 0.30 ? 2 : 0
      });
    }
  };

  SageOrb.prototype.spark = function (count) {
    if (this.reduce) return;
    var now = performance.now() / 1000, n = count || (7 + Math.floor(Math.random() * 4));
    this.bolts = this.bolts.filter(function (b) { return now - b.born < b.life; });
    for (var k = 0; k < n; k++) {
      var z = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(Math.max(0, 1 - z * z)), segs = 5 + Math.floor(Math.random() * 4), offs = [];
      for (var j = 0; j < segs; j++) offs.push(Math.random() * 2 - 1);
      this.bolts.push({ dx: r * Math.cos(th), dy: r * Math.sin(th), dz: z, rootR: 0.74 + Math.random() * 0.12, reachR: 1.16 + Math.random() * 0.4,
        segs: segs, offs: offs, born: now, life: 0.26 + Math.random() * 0.18 });
    }
  };

  SageOrb.prototype.render = function (now) {
    var dt = this.last ? Math.min(0.1, now - this.last) : 0; this.last = now;
    if (this.reduce) dt = 0;
    // OrbClock: accumulated phase clocks so a changing charge never jumps
    this.smoothed += (this.charge - this.smoothed) * Math.min(1, dt * 2.4);
    this.phase += dt * (1 + this.smoothed * 1.8);
    this.spin += dt * (1 + this.smoothed * 3.2);
    if (this.smoothed > 0.55 && Math.random() < 0.07 * Math.pow((this.smoothed - 0.55) / 0.45, 2.2)) this.spark(1 + Math.floor(Math.random() * 2));

    var ctx = this.ctx, B = this.box, t = this.phase, spinT = this.spin;
    ctx.clearRect(0, 0, B, B);
    var pal = PAL[this.mood] || PAL.neutral;
    var cx = B / 2, cy = B / 2, R = this.size * 0.315, focal = this.size * 1.15;
    var iN = Math.max(0, Math.min(1, this.intensity / 100)), energ = 0.35 + iN * 0.65, thinker = this.state === 'thinking' ? 1 : 0;
    var breath = Math.sin(t * (0.9 + iN * 0.5)) * (0.5 + 0.5 * iN);
    var bR = R * (1 + breath * 0.035 + thinker * 0.02 * Math.sin(t * 6));
    this.lean.x += (this.lean.tx - this.lean.x) * 0.04; this.lean.y += (this.lean.ty - this.lean.y) * 0.04;
    var rot = spinT * (0.08 + iN * 0.08 + thinker * 0.04) + this.lean.x * 0.35;

    // 1. atmospheric glow
    var gA = 0.18 + 0.15 * energ + 0.08 * thinker * (0.5 + 0.5 * Math.sin(t * 5));
    var g = ctx.createRadialGradient(cx, cy, bR * 0.2, cx, cy, bR * 1.95);
    g.addColorStop(0, rgba(pal.mid, gA)); g.addColorStop(0.4, rgba(pal.mid, gA * 0.3));
    g.addColorStop(0.78, rgba(pal.mid, gA * 0.06)); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, B, B);

    // 2. project + depth sort
    var ca = Math.cos(rot), sa = Math.sin(rot), tilt = 0.42 + this.lean.y * 0.18, ct = Math.cos(tilt), st = Math.sin(tilt);
    var sweep = t * (1.4 + thinker * 2.2), pr = [];
    for (var i = 0; i < this.p.length; i++) {
      var q = this.p[i];
      var jit = thinker * 0.05 * Math.sin(t * 9 + q.phase);
      var rad = (q.energy ? q.er : 1) * (1 + Math.sin(t * 1.3 + q.phase) * 0.03 + jit);
      var X = q.nx * rad, Y = q.ny * rad, Z = q.nz * rad;
      var xr = X * ca - Z * sa, zr0 = X * sa + Z * ca, yr = Y * ct - zr0 * st, zr = Y * st + zr0 * ct;
      var persp = focal / (focal + zr * bR);
      pr.push({ sx: cx + xr * bR * persp, sy: cy + yr * bR * persp, d: (zr + 1) / 2, persp: persp, ang: Math.atan2(zr, xr), q: q });
    }
    pr.sort(function (a, b) { return a.d - b.d; });

    // 3. particles, additive
    ctx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < pr.length; k++) {
      var o = pr[k], p = o.q, front = o.d;
      var sw = 0.5 + 0.5 * Math.cos(o.ang - sweep), swB = (0.25 + thinker * 0.55) * Math.pow(sw, 3), col, al, r;
      if (p.energy) {
        var fl = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + p.flick));
        al = (0.08 + 0.38 * front) * fl * (0.6 + energ); r = (0.8 + front * 1.7) * o.persp; col = pal.energy;
      } else {
        var base = !this.tints ? T_GOLD : p.tint === 1 ? T_GREEN : p.tint === 2 ? T_RED : T_GOLD;
        col = mix(mix(base, pal.mid, 0.5), WARM, front * 0.42 + swB * 0.4);
        al = Math.min(1, (0.12 + front * 0.74) * (0.55 + 0.45 * energ) + swB * 0.25); r = (0.5 + front * 1.3) * o.persp;
      }
      r *= this.size / 284;                     // the app draws at point size; scale with the orb
      ctx.fillStyle = rgba(col, al);
      ctx.beginPath(); ctx.arc(o.sx, o.sy, Math.max(0.35, r), 0, 6.2832); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // 4. molten core
    var coreR = bR * 0.52 * (1 + breath * 0.08 + thinker * 0.1 * Math.sin(t * 6.5)), cA = 0.6 + 0.25 * energ + 0.15 * thinker;
    var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
    cg.addColorStop(0, rgba([255, 254, 252], cA)); cg.addColorStop(0.34, rgba(pal.core, cA * 0.78));
    cg.addColorStop(0.68, rgba(pal.mid, cA * 0.32)); cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, coreR, 0, 6.2832); ctx.fill();
    var hotR = coreR * 0.34, hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, hotR);
    hg.addColorStop(0, 'rgba(255,255,248,' + (0.5 + 0.3 * thinker) + ')'); hg.addColorStop(1, rgba(pal.core, 0));
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, hotR, 0, 6.2832); ctx.fill();

    // 5. lightning
    var nowS = performance.now() / 1000, q2 = this.size / 280;
    function proj(dx, dy, dz, rr) {
      var X = dx * rr, Y = dy * rr, Z = dz * rr, xr = X * ca - Z * sa, zr0 = X * sa + Z * ca, yr = Y * ct - zr0 * st, zr = Y * st + zr0 * ct, pp = focal / (focal + zr * bR);
      return { x: cx + xr * bR * pp, y: cy + yr * bR * pp, d: (zr + 1) / 2, p: pp };
    }
    for (var b = 0; b < this.bolts.length; b++) {
      var bo = this.bolts[b], kk = (nowS - bo.born) / bo.life; if (kk >= 1) continue;
      var fl2 = 0.5 + 0.5 * Math.sin(t * 70 + bo.dx * 31 + bo.dy * 17), a0 = proj(bo.dx, bo.dy, bo.dz, bo.rootR), a1 = proj(bo.dx, bo.dy, bo.dz, bo.reachR);
      var alpha = (1 - kk) * (0.4 + 0.6 * fl2) * (0.3 + 0.7 * a1.d); if (alpha <= 0.01) continue;
      var ddx = a1.x - a0.x, ddy = a1.y - a0.y, len = Math.hypot(ddx, ddy); if (len < 0.001) continue;
      var px = -ddy / len, py = ddx / len, w = bR * 0.16 * a1.p;
      ctx.beginPath();
      for (var j = 0; j <= bo.segs; j++) {
        var tt = j / bo.segs, edge = (j === 0 || j === bo.segs) ? 0 : 1, oi = Math.max(0, Math.min(j - 1, bo.offs.length - 1));
        var jt = edge * bo.offs[oi] * w * (0.55 + 0.45 * Math.sin(t * 26 + j * 1.7)), x = a0.x + ddx * tt + px * jt, y = a0.y + ddy * tt + py * jt;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = rgba(pal.mid, alpha * 0.5); ctx.lineWidth = 3.2 * q2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,248,' + alpha.toFixed(3) + ')'; ctx.lineWidth = 0.85 * q2; ctx.stroke();
    }
  };

  SageOrb.prototype.start = function () {
    if (this.running) return; this.running = true;
    var self = this;
    (function loop() {
      if (!self.visible) { self.running = false; return; }
      self.render(performance.now() / 1000);
      if (self.reduce) { self.running = false; return; }
      requestAnimationFrame(loop);
    })();
  };

  root.SageOrb = SageOrb;
})(window);
