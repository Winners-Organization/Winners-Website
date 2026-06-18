/* ============================================================
   WINNERS — site interactions
   ============================================================ */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    // ---- Sage orb (hero + sage section) ----
    if (window.createSageOrb) {
      const ho = document.getElementById('hero-orb');
      if (ho) createSageOrb({ canvas: ho, size: Math.min(360, window.innerWidth * 0.8), count: 560, intensity: 84 });
      const so = document.getElementById('sage-orb');
      if (so) {
        const sageApi = createSageOrb({ canvas: so, size: Math.min(380, window.innerWidth * 0.82), count: 520, intensity: 90, mood: 'bullish' });
        let bull = true;
        setInterval(() => { bull = !bull; sageApi.set({ mood: bull ? 'bullish' : 'bearish' }); }, 3800);
      }
    }

    // ---- deep-space dust field behind the Sage section only ----
    (function () {
      const sc = document.getElementById('sage-stars');
      if (!sc) return;
      const host = sc.parentElement, ctx = sc.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let w = 0, h = 0, stars = [];
      function build() {
        const n = Math.max(40, Math.round(w * h / 6500));
        stars = [];
        for (let i = 0; i < n; i++) stars.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + 0.3, vx: (Math.random() - 0.5) * 0.07, vy: (Math.random() - 0.5) * 0.07, tw: Math.random() * 6.28, ts: 0.3 + Math.random() * 1.1, a: 0.18 + Math.random() * 0.55 });
      }
      function size() { const r = host.getBoundingClientRect(); w = r.width; h = r.height; sc.width = w * dpr; sc.height = h * dpr; sc.style.width = w + 'px'; sc.style.height = h + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); build(); }
      let t = 0;
      function loop() {
        t += 0.016; ctx.clearRect(0, 0, w, h);
        for (const s of stars) {
          s.x += s.vx; s.y += s.vy;
          if (s.x < 0) s.x += w; else if (s.x > w) s.x -= w;
          if (s.y < 0) s.y += h; else if (s.y > h) s.y -= h;
          const tw = 0.5 + 0.5 * Math.sin(t * s.ts + s.tw);
          ctx.globalAlpha = s.a * tw; ctx.fillStyle = '#cdd6e6';
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
        }
        ctx.globalAlpha = 1; requestAnimationFrame(loop);
      }
      size(); window.addEventListener('resize', size); loop();
    })();

    // ---- nav scrolled state ----
    const nav = document.getElementById('nav');
    const onScroll = () => { nav.classList.toggle('scrolled', window.scrollY > 40); };
    onScroll();

    // ---- reveal on scroll ----
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

    // ---- scrollspy ----
    const links = [...document.querySelectorAll('.nav .links a')];
    const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const id = '#' + e.target.id;
          links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === id));
        }
      });
    }, { threshold: 0, rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));

    // ---- parallax on hero + media backgrounds ----
    const para = [...document.querySelectorAll('[data-parallax]')];
    let ticking = false;
    function applyParallax() {
      const vh = window.innerHeight;
      para.forEach((el) => {
        const host = el.closest('section') || el.parentElement;
        const r = host.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const center = r.top + r.height / 2;
        const off = (center - vh / 2) / vh;          // -1..1 across viewport
        const speed = parseFloat(el.getAttribute('data-parallax')) || 0.12;
        el.style.transform = 'translate3d(0,' + (off * speed * vh).toFixed(1) + 'px,0)';
      });
      ticking = false;
    }
    function requestPara() { if (!ticking) { ticking = true; requestAnimationFrame(applyParallax); } }

    window.addEventListener('scroll', () => { onScroll(); requestPara(); }, { passive: true });
    window.addEventListener('resize', applyParallax);
    applyParallax();

    // ---- interactive Burj: cursor light + parallax tilt + slow drift ----
    (function () {
      const philo = document.getElementById('discipline');
      if (!philo) return;
      const img = philo.querySelector('.bg img');
      const light = philo.querySelector('.philo-light');
      let tx = 0, ty = 0, cx = 0, cy = 0, inView = false;
      philo.addEventListener('pointermove', (e) => {
        const r = philo.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        tx = (nx - 0.5) * -26; ty = (ny - 0.5) * -18;
        if (light) { light.style.setProperty('--mx', (nx * 100).toFixed(1) + '%'); light.style.setProperty('--my', (ny * 100).toFixed(1) + '%'); }
      });
      const pio = new IntersectionObserver((es) => es.forEach((e) => { inView = e.isIntersecting; }), { threshold: 0.05 });
      pio.observe(philo);
      let t = 0;
      (function drift() {
        if (inView && img) {
          t += 0.005;
          cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
          const dx = Math.sin(t) * 8, dy = Math.cos(t * 0.8) * 6;
          const sc = 1.08 + Math.sin(t * 0.5) * 0.015;
          img.style.transform = 'scale(' + sc.toFixed(3) + ') translate3d(' + (cx + dx).toFixed(1) + 'px,' + (cy + dy).toFixed(1) + 'px,0)';
        }
        requestAnimationFrame(drift);
      })();
    })();
  });
})();
