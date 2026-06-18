/* ============================================================
   Winners — SAGE ORB (vanilla port)
   A self-contained canvas particle-sphere: breathes, rotates,
   crackles. Gold core with live green/red ticker specks.
   Usage:  createSageOrb({ canvas, size:360, count:520 })
   ============================================================ */
(function () {
  const WARM = [255, 246, 230];
  const MOOD = {
    neutral: { core: [248, 220, 158], mid: [243, 182, 63], energy: [246, 196, 92] },
    bullish: { core: [150, 244, 188], mid: [38, 222, 130], energy: [70, 240, 150] },
    bearish: { core: [255, 168, 176], mid: [255, 78, 96], energy: [255, 104, 120] },
  };
  const TINTS = { gold: [243, 188, 70], green: [42, 220, 132], red: [255, 86, 104] };
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  function buildSphere(n) {
    const pts = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * golden;
      const u = Math.random();
      const tint = u < 0.15 ? 'green' : u < 0.30 ? 'red' : 'gold';
      pts.push({
        x: Math.cos(theta) * r, y, z: Math.sin(theta) * r,
        phase: Math.random() * Math.PI * 2,
        energy: Math.random() < 0.16,
        tint,
        er: 1.08 + Math.random() * 0.5,
        flick: Math.random() * Math.PI * 2,
      });
    }
    return pts;
  }

  function createSageOrb(opts) {
    const canvas = opts.canvas;
    const size = opts.size || 320;
    const count = opts.count || 520;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr; canvas.height = size * dpr;
    canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
    ctx.scale(dpr, dpr);

    const cx = size / 2, cy = size / 2;
    const R = size * 0.315;
    const focal = size * 1.15;
    const q_scale = Math.max(0.5, size / 280);
    const pts = buildSphere(count);
    let mood = opts.mood || 'neutral';
    let intensity = opts.intensity != null ? opts.intensity : 78;

    const s = {
      rot: 0, breath: 0, t: 0,
      inten: intensity / 100, think: 0,
      curCore: MOOD[mood].core.slice(),
      curMid: MOOD[mood].mid.slice(),
      curEn: MOOD[mood].energy.slice(),
      moodBias: mood === 'neutral' ? 0 : 1,
      flash: 0,
    };
    const tilt = 0.42, ct = Math.cos(tilt), st = Math.sin(tilt);

    const bolts = [];
    const randUnit = () => {
      const z = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      return { x: r * Math.cos(th), y: r * Math.sin(th), z };
    };
    const spawnBolts = () => {
      const n = 7 + (Math.random() * 4 | 0);
      for (let i = 0; i < n; i++) {
        const segs = 5 + (Math.random() * 3 | 0);
        const offs = [];
        for (let j = 0; j < segs; j++) offs.push(Math.random() * 2 - 1);
        bolts.push({
          dir: randUnit(),
          root: 0.74 + Math.random() * 0.12,
          reach: 1.16 + Math.random() * 0.4,
          segs, offs, born: s.t, life: 0.26 + Math.random() * 0.18,
        });
      }
      s.flash = 1;
    };

    let raf, running = true, paused = false;
    let curMood = mood, curInten = intensity, curThink = 0;

    const api = {
      zap: spawnBolts,
      set: (patch) => {
        if (patch.mood) curMood = patch.mood;
        if (patch.intensity != null) curInten = patch.intensity;
        if (patch.thinking != null) curThink = patch.thinking ? 1 : 0;
      },
      pause: () => { paused = true; },
      resume: () => { if (paused) { paused = false; } },
      destroy: () => { running = false; raf && cancelAnimationFrame(raf); },
    };

    const render = () => {
      const target = MOOD[curMood] || MOOD.neutral;
      s.inten = lerp(s.inten, (curInten || 0) / 100, 0.05);
      s.think = lerp(s.think, curThink, 0.06);
      s.curCore = mix(s.curCore, target.core, 0.05);
      s.curMid = mix(s.curMid, target.mid, 0.05);
      s.curEn = mix(s.curEn, target.energy, 0.05);
      s.moodBias = lerp(s.moodBias, curMood === 'neutral' ? 0 : 1, 0.05);
      s.flash = s.flash * 0.9;

      const energ = 0.35 + s.inten * 0.65;
      const spin = (0.0016 + s.inten * 0.0052 + s.think * 0.004);
      s.rot += spin;
      s.t += 0.016;
      s.breath = Math.sin(s.t * (0.9 + s.inten * 0.5)) * (0.5 + 0.5 * s.inten);

      ctx.clearRect(0, 0, size, size);

      const breathR = R * (1 + s.breath * 0.035 + s.think * 0.02 * Math.sin(s.t * 6));
      const gA = 0.18 + 0.15 * energ + 0.08 * s.think * (0.5 + 0.5 * Math.sin(s.t * 5)) + 0.22 * s.flash;
      const og = ctx.createRadialGradient(cx, cy, breathR * 0.2, cx, cy, breathR * 1.95);
      og.addColorStop(0, rgba(s.curMid, gA));
      og.addColorStop(0.4, rgba(s.curMid, gA * 0.3));
      og.addColorStop(0.78, rgba(s.curMid, gA * 0.06));
      og.addColorStop(1, rgba(s.curMid, 0));
      ctx.fillStyle = og;
      ctx.fillRect(0, 0, size, size);

      const a = s.rot, ca = Math.cos(a), sa = Math.sin(a);
      const sweep = s.t * (1.4 + s.think * 2.2);
      const proj = [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const jit = s.think * 0.05 * Math.sin(s.t * 9 + p.phase);
        const rad = (p.energy ? p.er : 1) * (1 + Math.sin(s.t * 1.3 + p.phase) * 0.03 + jit);
        let X = p.x * rad, Y = p.y * rad, Z = p.z * rad;
        let xr = X * ca - Z * sa, zr = X * sa + Z * ca, yr = Y;
        const yr2 = yr * ct - zr * st, zr2 = yr * st + zr * ct;
        yr = yr2; zr = zr2;
        const persp = focal / (focal + zr * breathR);
        proj.push({ sx: cx + xr * breathR * persp, sy: cy + yr * breathR * persp, depth: (zr + 1) / 2, persp, p, ang: Math.atan2(zr, xr) });
      }
      proj.sort((m, n) => m.depth - n.depth);

      ctx.globalCompositeOperation = 'lighter';
      for (const q of proj) {
        const { p } = q;
        const front = q.depth;
        const sw = 0.5 + 0.5 * Math.cos(q.ang - sweep);
        const swBoost = (0.25 + s.think * 0.55) * Math.pow(sw, 3);
        if (p.energy) {
          const fl = 0.35 + 0.65 * Math.abs(Math.sin(s.t * 2.2 + p.flick));
          const al = (0.08 + 0.38 * front) * fl * (0.6 + energ);
          const r = (0.8 + front * 1.7) * q.persp;
          ctx.fillStyle = rgba(s.curEn, al);
          ctx.beginPath(); ctx.arc(q.sx, q.sy, r, 0, 6.2832); ctx.fill();
        } else {
          const base = mix(TINTS[p.tint], s.curMid, s.moodBias * 0.5);
          const col = mix(base, WARM, front * 0.42 + swBoost * 0.4);
          const al = (0.12 + front * 0.74) * (0.55 + 0.45 * energ) + swBoost * 0.25;
          const r = (0.5 + front * 1.3) * q.persp;
          ctx.fillStyle = rgba(col, Math.min(1, al));
          ctx.beginPath(); ctx.arc(q.sx, q.sy, r, 0, 6.2832); ctx.fill();
        }
      }

      const corePulse = 1 + s.breath * 0.08 + s.think * 0.10 * Math.sin(s.t * 6.5);
      const coreR = breathR * (0.52 * corePulse);
      const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      const cAlpha = 0.6 + 0.25 * energ + 0.15 * s.think + 0.3 * s.flash;
      cg.addColorStop(0, rgba(mix(WARM, [255, 253, 250], 0.5), cAlpha));
      cg.addColorStop(0.34, rgba(s.curCore, cAlpha * 0.78));
      cg.addColorStop(0.68, rgba(s.curMid, cAlpha * 0.32));
      cg.addColorStop(1, rgba(s.curMid, 0));
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(cx, cy, coreR, 0, 6.2832); ctx.fill();

      const hot = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 0.34);
      hot.addColorStop(0, rgba([255, 253, 248], 0.5 + 0.3 * s.think));
      hot.addColorStop(1, rgba(s.curCore, 0));
      ctx.fillStyle = hot;
      ctx.beginPath(); ctx.arc(cx, cy, coreR * 0.34, 0, 6.2832); ctx.fill();

      if (bolts.length) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const projAt = (d, radius) => {
          const X = d.x * radius, Y = d.y * radius, Z = d.z * radius;
          const xr = X * ca - Z * sa, zr0 = X * sa + Z * ca;
          const yr = Y * ct - zr0 * st, zr = Y * st + zr0 * ct;
          const persp = focal / (focal + zr * breathR);
          return { x: cx + xr * breathR * persp, y: cy + yr * breathR * persp, depth: (zr + 1) / 2, persp };
        };
        for (let bi = bolts.length - 1; bi >= 0; bi--) {
          const bl = bolts[bi];
          const age = s.t - bl.born;
          const k = age / bl.life;
          if (k >= 1) { bolts.splice(bi, 1); continue; }
          const fade = 1 - k;
          const flick = 0.5 + 0.5 * Math.sin(s.t * 70 + bl.dir.x * 31 + bl.dir.y * 17);
          const a0 = projAt(bl.dir, bl.root);
          const a1 = projAt(bl.dir, bl.reach);
          const depth = a1.depth;
          const alpha = fade * (0.4 + 0.6 * flick) * (0.3 + 0.7 * depth);
          if (alpha < 0.01) continue;
          const dx = a1.x - a0.x, dy = a1.y - a0.y;
          const len = Math.hypot(dx, dy) || 1;
          const px = -dy / len, py = dx / len;
          const w = breathR * 0.16 * a1.persp;
          const path = [];
          for (let j = 0; j <= bl.segs; j++) {
            const tt = j / bl.segs;
            const bx = a0.x + dx * tt, by = a0.y + dy * tt;
            const edge = (j === 0 || j === bl.segs) ? 0 : 1;
            const jit = edge * bl.offs[j - 1] * w * (0.55 + 0.45 * Math.sin(s.t * 26 + j * 1.7));
            path.push([bx + px * jit, by + py * jit]);
          }
          const stroke = (col, lw, al) => {
            ctx.strokeStyle = rgba(col, al);
            ctx.lineWidth = lw;
            ctx.beginPath();
            path.forEach((pt, idx) => idx ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]));
            ctx.stroke();
          };
          stroke(s.curMid, 3.2 * q_scale, alpha * 0.5);
          stroke(mix(s.curCore, WARM, 0.5), 1.6 * q_scale, alpha * 0.85);
          stroke([255, 253, 248], 0.85 * q_scale, alpha);
          const e = path[path.length - 1];
          ctx.fillStyle = rgba([255, 252, 246], alpha * 0.9);
          ctx.beginPath(); ctx.arc(e[0], e[1], 1.6 * q_scale, 0, 6.2832); ctx.fill();
          ctx.fillStyle = rgba(mix(s.curMid, WARM, 0.6), alpha * 0.7);
          ctx.beginPath(); ctx.arc(a0.x, a0.y, 1.3 * q_scale, 0, 6.2832); ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    const tick = () => {
      if (!running) return;
      if (!paused) render();
      raf = requestAnimationFrame(tick);
    };
    tick();
    // occasional ambient crackle
    setInterval(() => { if (running && !paused && Math.random() < 0.5) spawnBolts(); }, 4200);
    return api;
  }

  window.createSageOrb = createSageOrb;
})();
