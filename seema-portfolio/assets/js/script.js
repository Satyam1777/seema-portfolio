'use strict';

/*-----------------------------------*\
  script.js — Seema Jha Portfolio
  Comprehensive animations & interactions
\*-----------------------------------*/


/*-----------------------------------*\
  #PRELOADER
\*-----------------------------------*/

(function initPreloader() {
  const preloader = document.getElementById('preloader');
  const fill = document.getElementById('preloader-fill');

  if (!preloader || !fill) return;

  let progress = 0;
  const total = 100;
  const speed = 18; // ms per tick

  function incrementProgress() {
    // Accelerate near end
    const increment = progress < 70
      ? Math.random() * 4 + 1
      : progress < 90
        ? Math.random() * 2 + 0.5
        : Math.random() * 0.8 + 0.2;

    progress = Math.min(progress + increment, total);
    fill.style.width = progress + '%';

    if (progress < total) {
      setTimeout(incrementProgress, speed);
    } else {
      setTimeout(finishPreloader, 400);
    }
  }

  function finishPreloader() {
    document.body.classList.add('loaded');
    setTimeout(() => {
      preloader.style.display = 'none';
      initScrollReveal();
      initSkillBars();
      initCountUp();
    }, 700);
  }

  // Start after short delay
  setTimeout(incrementProgress, 200);
})();


/*-----------------------------------*\
  #CUSTOM CURSOR — Canvas Comet Trail
  Zero-lag dot + GPU-accelerated trail
\*-----------------------------------*/

(function initCursor() {
  const canvas = document.getElementById('cursor-canvas');
  const dot = document.getElementById('cursor-dot');
  if (!canvas || !dot) return;

  const ctx = canvas.getContext('2d');
  let W = canvas.width = window.innerWidth;
  let H = canvas.height = window.innerHeight;

  // Resize handler
  window.addEventListener('resize', () => {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  });

  // Mouse state
  let mx = -200, my = -200;
  let isHovering = false;
  let isClicking = false;

  // Trail particles
  const TRAIL_LENGTH = 28;
  const trail = [];

  // Colour palette for trail gradient
  const palette = [
    { r: 0,   g: 212, b: 170 },  // #00d4aa teal
    { r: 0,   g: 180, b: 216 },  // #00b4d8 sky
    { r: 168, g: 85,  b: 247 },  // #a855f7 violet
    { r: 245, g: 158, b: 11  },  // #f59e0b amber
  ];
  let palIdx = 0;
  let palT = 0;  // 0→1 interpolation between palette[palIdx] and palette[palIdx+1]

  function lerpColour(a, b, t) {
    return {
      r: a.r + (b.r - a.r) * t,
      g: a.g + (b.g - a.g) * t,
      b: a.b + (b.b - a.b) * t,
    };
  }

  function nextPaletteColour(speed) {
    palT += speed;
    if (palT >= 1) {
      palT -= 1;
      palIdx = (palIdx + 1) % palette.length;
    }
    const c = lerpColour(palette[palIdx], palette[(palIdx + 1) % palette.length], palT);
    return `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)}`;
  }

  // Track mouse — use clientX/Y directly for zero lag
  document.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;

    // Update dot position via transform (GPU-composited, no reflow)
    dot.style.left = mx + 'px';
    dot.style.top  = my + 'px';
  }, { passive: true });

  document.addEventListener('mousedown', () => {
    isClicking = true;
    dot.classList.add('is-clicking');
    burstRipple(mx, my);
  });

  document.addEventListener('mouseup', () => {
    isClicking = false;
    dot.classList.remove('is-clicking');
  });

  // Hover detection
  function setupHoverables() {
    const sel = 'a, button, [data-tilt], .project-card, .contact-card, .service-item, ' +
                '.achievement-card, .skill-item-card, .social-link, .soft-skill-pill, .marquee-item, input, textarea';
    document.querySelectorAll(sel).forEach(el => {
      el.addEventListener('mouseenter', () => { isHovering = true;  dot.classList.add('is-hovering'); });
      el.addEventListener('mouseleave', () => { isHovering = false; dot.classList.remove('is-hovering'); });
    });
  }
  setupHoverables();
  // Re-run after nav changes to pick up newly visible elements
  document.querySelectorAll('[data-nav-link]').forEach(link => {
    link.addEventListener('click', () => setTimeout(setupHoverables, 200));
  });

  // Cursor hide / show
  document.addEventListener('mouseleave', () => { dot.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { dot.style.opacity = '1'; });

  // ---- Ripple burst on click ----
  const ripples = [];
  function burstRipple(x, y) {
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 / 6) * i + Math.random() * 0.4;
      const speed = Math.random() * 3 + 2;
      ripples.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.04 + Math.random() * 0.03,
        size: Math.random() * 4 + 2,
        col: nextPaletteColour(0),
      });
    }
  }

  // ---- Main RAF loop ----
  function render() {
    ctx.clearRect(0, 0, W, H);

    // --- Add new trail point ---
    const col = nextPaletteColour(0.005);
    trail.push({ x: mx, y: my, age: 0, col });
    if (trail.length > TRAIL_LENGTH) trail.shift();

    // --- Draw trail as tapered glowing bezier ---
    if (trail.length > 2) {
      for (let i = 1; i < trail.length; i++) {
        const t  = i / trail.length;          // 0 (tail) → 1 (head)
        const p  = trail[i];
        const pp = trail[i - 1];

        const radius = t * (isHovering ? 7 : 5);   // tapers from 0 at tail → max at head
        const alpha  = t * 0.85;

        // Glow pass (wide, soft)
        ctx.beginPath();
        ctx.moveTo(pp.x, pp.y);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.col + `,${alpha * 0.3})`;
        ctx.lineWidth   = radius * 3.5;
        ctx.lineCap     = 'round';
        ctx.shadowBlur  = 0;
        ctx.stroke();

        // Core pass (bright, thin)
        ctx.beginPath();
        ctx.moveTo(pp.x, pp.y);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.col + `,${alpha})`;
        ctx.lineWidth   = radius;
        ctx.lineCap     = 'round';
        ctx.stroke();
      }
    }

    // --- Sparkle dots along trail ---
    trail.forEach((p, i) => {
      if (Math.random() > 0.55) return;
      const t = i / trail.length;
      const sz = Math.random() * 2.5 * t + 0.5;
      ctx.beginPath();
      ctx.arc(
        p.x + (Math.random() - 0.5) * 12 * t,
        p.y + (Math.random() - 0.5) * 12 * t,
        sz, 0, Math.PI * 2
      );
      ctx.fillStyle = p.col + `,${t * 0.7})`;
      ctx.fill();
    });

    // --- Head glow at cursor position ---
    const headGlow = ctx.createRadialGradient(mx, my, 0, mx, my, isHovering ? 28 : 18);
    headGlow.addColorStop(0, `rgba(255,255,255,0.6)`);
    headGlow.addColorStop(0.3, palette[palIdx].r + ',' + palette[palIdx].g + ',' + palette[palIdx].b === '0,212,170'
      ? 'rgba(0,212,170,0.25)' : 'rgba(0,180,216,0.2)');
    headGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(mx, my, isHovering ? 28 : 18, 0, Math.PI * 2);
    ctx.fillStyle = headGlow;
    ctx.fill();

    // --- Ripple particles ---
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.x += r.vx;
      r.y += r.vy;
      r.vx *= 0.92;
      r.vy *= 0.92;
      r.life -= r.decay;

      if (r.life <= 0) { ripples.splice(i, 1); continue; }

      ctx.beginPath();
      ctx.arc(r.x, r.y, r.size * r.life, 0, Math.PI * 2);
      ctx.fillStyle = r.col + `,${r.life * 0.9})`;
      ctx.fill();

      // tiny glow
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.size * r.life * 2, 0, Math.PI * 2);
      ctx.fillStyle = r.col + `,${r.life * 0.2})`;
      ctx.fill();
    }

    requestAnimationFrame(render);
  }

  render();
})();


/*-----------------------------------*\
  #SCROLL PROGRESS BAR
\*-----------------------------------*/

(function initScrollProgress() {
  const progressBar = document.getElementById('scroll-progress');
  if (!progressBar) return;

  function updateProgress() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    progressBar.style.width = Math.min(100, pct) + '%';
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();
})();


/*-----------------------------------*\
  #PARTICLES BACKGROUND
\*-----------------------------------*/


/*-----------------------------------*\
  #ANIMATED BACKGROUND
  Floating constellation of dots +
  connecting lines + slow colour nebula
\*-----------------------------------*/

(function initBackground() {
  // Create canvas
  const canvas = document.createElement('canvas');
  canvas.id = 'bg-canvas';
  document.body.insertBefore(canvas, document.body.firstChild);

  const ctx = canvas.getContext('2d');
  let W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // ── Nebula blobs ──────────────────────────────────────────────
  const blobs = [
    { x: 0.15, y: 0.20, r: 0.38, h: 165, speed: 0.00018 },
    { x: 0.82, y: 0.65, r: 0.32, h: 270, speed: 0.00014 },
    { x: 0.50, y: 0.85, r: 0.28, h: 190, speed: 0.00022 },
    { x: 0.70, y: 0.12, r: 0.22, h:  40, speed: 0.00016 },
  ];
  let tick = 0;

  // ── Star / node particles ─────────────────────────────────────
  const NODE_COUNT = 80;
  const nodes = [];

  for (let i = 0; i < NODE_COUNT; i++) {
    nodes.push({
      x:   Math.random() * 1,
      y:   Math.random() * 1,
      vx:  (Math.random() - 0.5) * 0.00012,
      vy:  (Math.random() - 0.5) * 0.00010,
      r:   Math.random() * 1.6 + 0.4,
      a:   Math.random() * 0.7 + 0.2,
      // twinkle
      twinkleSpeed: Math.random() * 0.02 + 0.005,
      twinklePhase: Math.random() * Math.PI * 2,
    });
  }

  const CONNECT_DIST = 0.18; // fraction of screen width

  // ── Mouse influence ───────────────────────────────────────────
  let mx = 0.5, my = 0.5;
  document.addEventListener('mousemove', function(e) {
    mx = e.clientX / window.innerWidth;
    my = e.clientY / window.innerHeight;
  }, { passive: true });

  // ── Shooting stars ────────────────────────────────────────────
  const shootingStars = [];
  function spawnShootingStar() {
    shootingStars.push({
      x:  Math.random() * 0.7,
      y:  Math.random() * 0.4,
      len: Math.random() * 0.12 + 0.06,
      speed: Math.random() * 0.003 + 0.002,
      life: 1,
      decay: Math.random() * 0.012 + 0.008,
      angle: Math.PI / 5 + (Math.random() - 0.5) * 0.3,
    });
  }
  setInterval(spawnShootingStar, 3200);

  // ── Main render loop ──────────────────────────────────────────
  function render() {
    tick++;
    ctx.clearRect(0, 0, W, H);

    // ── Nebula blobs (very subtle colour clouds) ──────────────
    blobs.forEach(function(b) {
      const bx = (b.x + Math.sin(tick * b.speed) * 0.06) * W;
      const by = (b.y + Math.cos(tick * b.speed * 1.3) * 0.05) * H;
      const br = b.r * Math.min(W, H);

      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      grad.addColorStop(0,   'hsla(' + b.h + ',70%,55%,0.045)');
      grad.addColorStop(0.5, 'hsla(' + b.h + ',60%,45%,0.020)');
      grad.addColorStop(1,   'hsla(' + b.h + ',50%,40%,0)');

      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    });

    // ── Connection lines between nearby nodes ─────────────────
    const distPx = CONNECT_DIST * W;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const ni = nodes[i], nj = nodes[j];
        const dx = (ni.x - nj.x) * W;
        const dy = (ni.y - nj.y) * H;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d > distPx) continue;

        const alpha = (1 - d / distPx) * 0.18;
        ctx.beginPath();
        ctx.moveTo(ni.x * W, ni.y * H);
        ctx.lineTo(nj.x * W, nj.y * H);
        ctx.strokeStyle = 'rgba(0,212,170,' + alpha + ')';
        ctx.lineWidth   = 0.8;
        ctx.stroke();
      }
    }

    // ── Mouse attractor — nearby nodes glow ──────────────────
    const mxPx = mx * W, myPx = my * H;
    const ATTRACT_DIST = 140;

    nodes.forEach(function(n) {
      const dx = n.x * W - mxPx;
      const dy = n.y * H - myPx;
      const d  = Math.sqrt(dx * dx + dy * dy);

      // Gentle pull toward mouse
      if (d < ATTRACT_DIST) {
        const force = (1 - d / ATTRACT_DIST) * 0.000018;
        n.vx -= dx * force;
        n.vy -= dy * force;
      }

      // Move
      n.x += n.vx;
      n.y += n.vy;

      // Soft boundary bounce
      if (n.x < 0) { n.x = 0; n.vx *= -1; }
      if (n.x > 1) { n.x = 1; n.vx *= -1; }
      if (n.y < 0) { n.y = 0; n.vy *= -1; }
      if (n.y > 1) { n.y = 1; n.vy *= -1; }

      // Speed cap
      const spd = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
      if (spd > 0.00025) { n.vx *= 0.00025 / spd; n.vy *= 0.00025 / spd; }

      // Twinkle
      const twinkle = 0.5 + 0.5 * Math.sin(tick * n.twinkleSpeed + n.twinklePhase);
      const nearMouse = d < ATTRACT_DIST ? (1 - d / ATTRACT_DIST) : 0;
      const alpha = (n.a * (0.5 + 0.5 * twinkle)) + nearMouse * 0.6;
      const radius = n.r + nearMouse * 2.5;
      const hue  = 160 + nearMouse * 100;

      // Glow ring
      const glow = ctx.createRadialGradient(
        n.x * W, n.y * H, 0,
        n.x * W, n.y * H, radius * 6
      );
      glow.addColorStop(0, 'hsla(' + hue + ',80%,60%,' + alpha * 0.5 + ')');
      glow.addColorStop(1, 'transparent');
      ctx.beginPath();
      ctx.arc(n.x * W, n.y * H, radius * 6, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Core dot
      ctx.beginPath();
      ctx.arc(n.x * W, n.y * H, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'hsla(' + hue + ',90%,70%,' + alpha + ')';
      ctx.fill();
    });

    // ── Shooting stars ────────────────────────────────────────
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      s.x    += Math.cos(s.angle) * s.speed;
      s.y    += Math.sin(s.angle) * s.speed;
      s.life -= s.decay;
      if (s.life <= 0) { shootingStars.splice(i, 1); continue; }

      const x1 = s.x * W;
      const y1 = s.y * H;
      const x2 = x1 - Math.cos(s.angle) * s.len * W * s.life;
      const y2 = y1 - Math.sin(s.angle) * s.len * W * s.life;

      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, 'rgba(255,255,255,' + s.life * 0.9 + ')');
      grad.addColorStop(0.3, 'rgba(0,212,170,' + s.life * 0.5 + ')');
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = grad;
      ctx.lineWidth   = 2 * s.life;
      ctx.lineCap     = 'round';
      ctx.stroke();

      // Head sparkle
      ctx.beginPath();
      ctx.arc(x1, y1, 2.5 * s.life, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,' + s.life + ')';
      ctx.fill();
    }

    // ── Scan-line grid (very faint) ───────────────────────────
    if (tick % 3 === 0) {  // draw every 3 frames for perf
      ctx.save();
      ctx.strokeStyle = 'rgba(0,212,170,0.018)';
      ctx.lineWidth   = 0.5;
      const gridSize  = 80;
      for (let x = 0; x < W; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      ctx.restore();
    }

    requestAnimationFrame(render);
  }

  render();
})();

(function initParticles() {
  const container = document.getElementById('particles-container');
  if (!container) return;

  const PARTICLE_COUNT = 30;
  const colors = [
    'hsla(165, 90%, 48%, 0.6)',
    'hsla(190, 85%, 55%, 0.5)',
    'hsla(270, 70%, 65%, 0.4)',
    'hsla(40, 100%, 65%, 0.3)',
  ];

  function createParticle() {
    const el = document.createElement('div');
    el.className = 'particle';

    const size = Math.random() * 4 + 1;
    const color = colors[Math.floor(Math.random() * colors.length)];
    const left = Math.random() * 100;
    const duration = Math.random() * 15 + 8;
    const delay = Math.random() * 10;

    el.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      background: ${color};
      left: ${left}%;
      bottom: -10px;
      animation-duration: ${duration}s;
      animation-delay: ${delay}s;
      box-shadow: 0 0 ${size * 3}px ${color};
    `;

    container.appendChild(el);

    // Remove and recreate after animation
    setTimeout(() => {
      el.remove();
      createParticle();
    }, (duration + delay) * 1000);
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    createParticle();
  }
})();


/*-----------------------------------*\
  #SIDEBAR TOGGLE
\*-----------------------------------*/

const sidebar = document.querySelector('[data-sidebar]');
const sidebarBtn = document.querySelector('[data-sidebar-btn]');

if (sidebar && sidebarBtn) {
  sidebarBtn.addEventListener('click', function() {
    sidebar.classList.toggle('active');

    const isActive = sidebar.classList.contains('active');
    const btnSpan = sidebarBtn.querySelector('span');
    if (btnSpan) {
      btnSpan.textContent = isActive ? 'Hide Contacts' : 'Show Contacts';
    }
  });
}


/*-----------------------------------*\
  #NAVIGATION
\*-----------------------------------*/

const navigationLinks = document.querySelectorAll('[data-nav-link]');
const pages = document.querySelectorAll('[data-page]');

/*-----------------------------------*\
  #SMOOTH SECTION TRANSITION
  No scroll-to-top. Cross-slides between
  sections with opacity + translateX.
\*-----------------------------------*/

let isTransitioning = false;

function switchPage(target) {
  if (isTransitioning) return;

  const currentPage = document.querySelector('[data-page].active');
  const nextPage    = document.querySelector('[data-page="' + target + '"]');

  if (!nextPage || nextPage === currentPage) return;

  isTransitioning = true;

  // Snap navbar-links immediately
  navigationLinks.forEach(function(l) {
    l.classList.toggle('active', l.innerHTML.toLowerCase().trim() === target);
  });

  if (!currentPage) {
    // First load — no outgoing page
    nextPage.classList.add('active');
    isTransitioning = false;
    afterPageSwitch(target);
    return;
  }

  // Outgoing: fade + slide left
  currentPage.classList.add('leaving');
  currentPage.classList.remove('active');

  // Small RAF delay so browser can paint the leaving state
  requestAnimationFrame(function() {
    requestAnimationFrame(function() {
      // Incoming: slide in from right
      nextPage.classList.add('active');

      // After transition ends, clean up leaving page
      const DURATION = 400; // matches CSS 0.38s + buffer
      setTimeout(function() {
        currentPage.classList.remove('leaving');
        currentPage.style.display = 'none';
        // Reset so next activation works
        setTimeout(function() {
          currentPage.style.display = '';
        }, 20);
        isTransitioning = false;
        afterPageSwitch(target);
      }, DURATION);
    });
  });
}

function afterPageSwitch(target) {
  if (target === 'skills') setTimeout(initSkillBars, 300);

  // Stagger items in new page
  const page = document.querySelector('[data-page="' + target + '"]');
  if (!page) return;

  const reveals = page.querySelectorAll('[data-reveal]');
  reveals.forEach(function(el, i) {
    setTimeout(function() { el.classList.add('revealed'); }, i * 80 + 60);
  });

  const items = page.querySelectorAll(
    '.timeline-item, .project-item.active, .skills-category, ' +
    '.achievement-card, .contact-card, .service-item'
  );
  items.forEach(function(item, i) {
    item.style.opacity = '0';
    item.style.transform = 'translateY(18px)';
    setTimeout(function() {
      item.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      item.style.opacity    = '1';
      item.style.transform  = 'translateY(0)';
    }, i * 70 + 80);
  });

  if (target === 'about') {
    setTimeout(initCountUp, 200);
  }
}

navigationLinks.forEach(function(link) {
  link.addEventListener('click', function() {
    const target = this.innerHTML.toLowerCase().trim();
    switchPage(target);
  });
});

// Page trigger buttons (CTA buttons — "Let's Connect", "View Projects")
const pageTriggers = document.querySelectorAll('[data-page-trigger]');
pageTriggers.forEach(function(trigger) {
  trigger.addEventListener('click', function(e) {
    e.preventDefault();
    switchPage(this.dataset.pageTrigger);
  });
});


/*-----------------------------------*\
  #TYPEWRITER EFFECT
\*-----------------------------------*/

(function initTypewriter() {
  const el = document.getElementById('typewriter');
  if (!el) return;

  const words = [
    'software',
    'full-stack apps',
    'AI solutions',
    'REST APIs',
    'web platforms',
    'Django systems',
  ];

  let wordIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  let pauseDelay = 0;

  function type() {
    const currentWord = words[wordIndex];

    if (isDeleting) {
      charIndex--;
    } else {
      charIndex++;
    }

    el.textContent = currentWord.substring(0, charIndex);

    let typeSpeed = isDeleting ? 60 : 100;

    if (!isDeleting && charIndex === currentWord.length) {
      isDeleting = true;
      typeSpeed = 1800; // pause at end
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      typeSpeed = 300; // pause before next word
    }

    setTimeout(type, typeSpeed + pauseDelay);
  }

  // Start after preloader
  setTimeout(type, 2000);
})();


/*-----------------------------------*\
  #COUNT UP ANIMATION
\*-----------------------------------*/

function initCountUp() {
  const counters = document.querySelectorAll('.count-up');

  counters.forEach(function(counter) {
    const target = parseFloat(counter.dataset.target);
    const isDecimal = target % 1 !== 0;
    const duration = 1800;
    const steps = 60;
    const stepTime = duration / steps;
    let current = 0;
    let step = 0;

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function update() {
      step++;
      const progress = easeOutCubic(step / steps);
      current = target * progress;

      counter.textContent = isDecimal
        ? current.toFixed(2)
        : Math.round(current);

      if (step < steps) {
        setTimeout(update, stepTime);
      } else {
        counter.textContent = isDecimal ? target.toFixed(2) : target;
      }
    }

    update();
  });
}


/*-----------------------------------*\
  #SKILL BARS ANIMATION
\*-----------------------------------*/

function initSkillBars() {
  const bars = document.querySelectorAll('.skill-bar-fill');
  bars.forEach(function(bar) {
    const width = bar.dataset.width;
    if (width) {
      setTimeout(() => {
        bar.style.width = width + '%';
      }, 100);
    }
  });
}


/*-----------------------------------*\
  #SCROLL REVEAL
\*-----------------------------------*/

function initScrollReveal() {
  const revealElements = document.querySelectorAll('[data-reveal]');

  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });

  revealElements.forEach(function(el) {
    observer.observe(el);
  });
}

// Also reveal on page change
function revealOnPage(pageName) {
  const page = document.querySelector(`[data-page="${pageName}"]`);
  if (!page) return;

  const elements = page.querySelectorAll('[data-reveal]');
  elements.forEach(function(el, i) {
    setTimeout(function() {
      el.classList.add('revealed');
    }, i * 100);
  });
}


/*-----------------------------------*\
  #TILT EFFECT
\*-----------------------------------*/

(function initTilt() {
  const tiltElements = document.querySelectorAll('[data-tilt]');

  tiltElements.forEach(function(el) {
    el.addEventListener('mousemove', function(e) {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const tiltX = ((y - centerY) / centerY) * -6;
      const tiltY = ((x - centerX) / centerX) * 6;

      el.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateZ(5px)`;
    });

    el.addEventListener('mouseleave', function() {
      el.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateZ(0)';
      el.style.transition = 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
    });

    el.addEventListener('mouseenter', function() {
      el.style.transition = 'none';
    });
  });
})();


/*-----------------------------------*\
  #PORTFOLIO FILTER
\*-----------------------------------*/

const filterItems = document.querySelectorAll('[data-filter-item]');
const filterBtns = document.querySelectorAll('[data-filter-btn]');

function filterFunc(selectedValue) {
  filterItems.forEach(function(item) {
    const category = item.dataset.category.toLowerCase();
    const val = selectedValue.toLowerCase();

    if (val === 'all' || category === val) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

// Filter buttons (large screen)
let lastClickedFilterBtn = filterBtns[0];

filterBtns.forEach(function(btn) {
  btn.addEventListener('click', function() {
    const selectedValue = this.innerText.toLowerCase();
    filterFunc(selectedValue);

    if (lastClickedFilterBtn) {
      lastClickedFilterBtn.classList.remove('active');
    }
    this.classList.add('active');
    lastClickedFilterBtn = this;

    // Update select dropdown value
    const selectValue = document.querySelector('[data-selecct-value]');
    if (selectValue) {
      selectValue.textContent = this.innerText;
    }
  });
});

// Custom select dropdown (mobile)
const filterSelect = document.querySelector('[data-select]');
const selectItems = document.querySelectorAll('[data-select-item]');
const selectValue = document.querySelector('[data-selecct-value]');

if (filterSelect) {
  filterSelect.addEventListener('click', function() {
    this.classList.toggle('active');
  });
}

selectItems.forEach(function(item) {
  item.addEventListener('click', function() {
    const value = this.innerText;
    if (selectValue) selectValue.textContent = value;
    if (filterSelect) filterSelect.classList.remove('active');
    filterFunc(value);
  });
});

// Close select on outside click
document.addEventListener('click', function(e) {
  if (filterSelect && !filterSelect.contains(e.target)) {
    filterSelect.classList.remove('active');
  }
});


/*-----------------------------------*\
  #CONTACT FORM
\*-----------------------------------*/

const form = document.querySelector('[data-form]');
const formInputs = document.querySelectorAll('[data-form-input]');
const formBtn = document.querySelector('[data-form-btn]');

if (form && formBtn) {
  formInputs.forEach(function(input) {
    input.addEventListener('input', function() {
      if (form.checkValidity()) {
        formBtn.removeAttribute('disabled');
      } else {
        formBtn.setAttribute('disabled', '');
      }
    });

    // Input animation
    input.addEventListener('focus', function() {
      this.parentElement.classList.add('focused');
    });

    input.addEventListener('blur', function() {
      if (!this.value) {
        this.parentElement.classList.remove('focused');
      }
    });
  });

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    handleFormSubmit();
  });
}

/*-----------------------------------*\
  #EMAILJS CONTACT FORM
  Sends to: seemavnsjha@gmail.com
          + pathaksatyam633@gmail.com
\*-----------------------------------*/

// EmailJS config - uses a free public relay via FormSubmit as fallback
const FORM_RECIPIENTS = [
  'seemavnsjha@gmail.com',
  'pathaksatyam633@gmail.com'
];

function handleFormSubmit() {
  const contactForm = document.getElementById('contact-form');
  if (!contactForm) return;

  const btnLabel = contactForm.querySelector('.btn-label');
  const statusEl = document.getElementById('form-status');
  const submitBtn = contactForm.querySelector('[data-form-btn]');

  const fromName    = contactForm.querySelector('[name="from_name"]')?.value?.trim() || '';
  const replyTo     = contactForm.querySelector('[name="reply_to"]')?.value?.trim() || '';
  const subject     = contactForm.querySelector('[name="subject"]')?.value?.trim() || 'Portfolio Contact';
  const messageText = contactForm.querySelector('[name="message"]')?.value?.trim() || '';

  if (!fromName || !replyTo || !messageText) {
    showStatus('Please fill in all required fields.', 'error');
    return;
  }

  // Set loading state
  if (btnLabel) btnLabel.textContent = 'Sending…';
  if (submitBtn) submitBtn.setAttribute('disabled', '');

  showStatus('📨 Sending your message…', 'sending');

  // Build mailto body as fallback data
  const body = encodeURIComponent(
    'From: ' + fromName + ' <' + replyTo + '>\n' +
    'Subject: ' + subject + '\n\n' +
    messageText + '\n\n---\nSent from Seema Jha Portfolio'
  );

  // Use FormSubmit.co - a free no-backend email service
  // It POSTs form data and forwards to the listed email
  const formData = new FormData();
  formData.append('_to', FORM_RECIPIENTS.join(','));
  formData.append('_subject', '[Portfolio] ' + (subject || 'New Message') + ' from ' + fromName);
  formData.append('name', fromName);
  formData.append('email', replyTo);
  formData.append('message', messageText);
  formData.append('_captcha', 'false');
  formData.append('_template', 'table');
  formData.append('_next', 'false');
  formData.append('_autoresponse', 'Thank you ' + fromName + '! Seema will get back to you soon.');

  fetch('https://formsubmit.co/ajax/' + FORM_RECIPIENTS[0], {
    method: 'POST',
    body: formData,
    headers: { 'Accept': 'application/json' }
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (data.success === 'true' || data.success === true) {
      showStatus('✅ Message sent! Seema will reply to you soon.', 'success');
      if (btnLabel) btnLabel.textContent = 'Sent ✓';
      if (contactForm) contactForm.reset();
      disableSubmitBtn();

      setTimeout(function() {
        if (btnLabel) btnLabel.textContent = 'Send Message';
        hideStatus();
      }, 5000);
    } else {
      throw new Error('FormSubmit returned failure');
    }
  })
  .catch(function(err) {
    console.warn('FormSubmit error, opening mailto fallback:', err);
    // Fallback: open mailto links for both recipients
    FORM_RECIPIENTS.forEach(function(email, i) {
      setTimeout(function() {
        window.open(
          'mailto:' + email +
          '?subject=' + encodeURIComponent('[Portfolio] ' + subject + ' from ' + fromName) +
          '&body=' + body,
          '_blank'
        );
      }, i * 800);
    });

    showStatus('📬 Opening your email client as backup. Please send to both addresses.', 'error');
    if (btnLabel) btnLabel.textContent = 'Send Message';
    if (submitBtn) submitBtn.removeAttribute('disabled');
  });
}

function showStatus(msg, type) {
  const el = document.getElementById('form-status');
  if (!el) return;
  el.textContent = msg;
  el.className = 'form-status show ' + type;
}

function hideStatus() {
  const el = document.getElementById('form-status');
  if (el) el.className = 'form-status';
}

function disableSubmitBtn() {
  const btn = document.querySelector('[data-form-btn]');
  if (btn) btn.setAttribute('disabled', '');
}


/*-----------------------------------*\
  #MARQUEE PAUSE ON HOVER
\*-----------------------------------*/

(function initMarquee() {
  const track = document.getElementById('marquee-track');
  if (!track) return;

  track.addEventListener('mouseenter', function() {
    this.style.animationPlayState = 'paused';
  });

  track.addEventListener('mouseleave', function() {
    this.style.animationPlayState = 'running';
  });
})();


/*-----------------------------------*\
  #FLOATING GLITTER ON CLICK
\*-----------------------------------*/

(function initClickGlitter() {
  document.addEventListener('click', function(e) {
    const count = 8;
    const colors = ['#00d4aa', '#00b4d8', '#a855f7', '#f59e0b'];

    for (let i = 0; i < count; i++) {
      createGlitter(e.clientX, e.clientY, colors[Math.floor(Math.random() * colors.length)]);
    }
  });

  function createGlitter(x, y, color) {
    const el = document.createElement('div');
    el.style.cssText = `
      position: fixed;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: ${color};
      left: ${x}px;
      top: ${y}px;
      pointer-events: none;
      z-index: 9999;
      box-shadow: 0 0 6px ${color};
      transform: translate(-50%, -50%);
    `;

    document.body.appendChild(el);

    const angle = Math.random() * 360;
    const distance = Math.random() * 80 + 30;
    const rad = angle * Math.PI / 180;
    const tx = Math.cos(rad) * distance;
    const ty = Math.sin(rad) * distance;

    el.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
    ], {
      duration: 600 + Math.random() * 400,
      easing: 'cubic-bezier(0, 0, 0.2, 1)',
      fill: 'forwards'
    }).onfinish = () => el.remove();
  }
})();


/*-----------------------------------*\
  #STAGGERED REVEAL ON NAV CHANGE
\*-----------------------------------*/

/* stagger now handled in afterPageSwitch() */


/*-----------------------------------*\
  #HERO SECTION ANIMATED ENTRANCE
\*-----------------------------------*/

(function initHeroEntrance() {
  window.addEventListener('load', function() {
    setTimeout(function() {
      const greeting = document.querySelector('.hero-greeting');
      const headline = document.querySelector('.hero-headline');
      const description = document.querySelector('.hero-description');
      const ctaGroup = document.querySelector('.hero-cta-group');
      const stats = document.querySelectorAll('.stat-card');

      const animateEl = (el, delay) => {
        if (!el) return;
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        setTimeout(() => {
          el.style.transition = 'opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1), transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)';
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';
        }, delay);
      };

      animateEl(greeting, 300);
      animateEl(headline, 500);
      animateEl(description, 700);
      animateEl(ctaGroup, 900);
      stats.forEach((stat, i) => animateEl(stat, 1100 + i * 100));

    }, 500);
  });
})();


/*-----------------------------------*\
  #SERVICE ITEMS HOVER SOUND EFFECT (Visual)
\*-----------------------------------*/

(function initServiceHoverEffects() {
  const serviceItems = document.querySelectorAll('.service-item');

  serviceItems.forEach(function(item) {
    item.addEventListener('mouseenter', function() {
      const icon = this.querySelector('.service-icon-inner');
      if (icon) {
        icon.style.transform = 'rotate(-8deg) scale(1.15)';
      }
    });

    item.addEventListener('mouseleave', function() {
      const icon = this.querySelector('.service-icon-inner');
      if (icon) {
        icon.style.transform = '';
      }
    });
  });
})();


/*-----------------------------------*\
  #ACHIEVEMENT CARD HOVER
\*-----------------------------------*/

(function initAchievementHover() {
  const cards = document.querySelectorAll('.achievement-card');

  cards.forEach(function(card) {
    card.addEventListener('mouseenter', function() {
      const icon = this.querySelector('.achievement-icon');
      if (icon) {
        icon.style.transform = 'scale(1.1) rotate(5deg)';
        icon.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
      }
    });

    card.addEventListener('mouseleave', function() {
      const icon = this.querySelector('.achievement-icon');
      if (icon) {
        icon.style.transform = 'scale(1) rotate(0deg)';
      }
    });
  });
})();


/*-----------------------------------*\
  #SMOOTH SCROLL REVEAL (IntersectionObserver)
\*-----------------------------------*/

(function initSmoothReveal() {
  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: '0px 0px -30px 0px',
  });

  document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));

  // Observe dynamically added elements when pages change
  const pageObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      mutation.addedNodes.forEach(function(node) {
        if (node.nodeType === 1) {
          node.querySelectorAll && node.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
        }
      });
    });
  });

  document.querySelectorAll('[data-page]').forEach(page => {
    pageObserver.observe(page, { childList: true, subtree: true });
  });
})();


/*-----------------------------------*\
  #PROJECT CARD HOVER DEPTH
\*-----------------------------------*/

(function initProjectCardDepth() {
  const cards = document.querySelectorAll('.project-card');

  cards.forEach(function(card) {
    card.addEventListener('mousemove', function(e) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Update glow position
      const glow = card.querySelector('.project-glow-effect');
      if (glow) {
        glow.style.background = `radial-gradient(ellipse at ${x}px ${y}px, hsla(165, 90%, 48%, 0.12), transparent 60%)`;
      }
    });
  });
})();


/*-----------------------------------*\
  #NAVBAR ACTIVE INDICATOR ANIMATION
\*-----------------------------------*/

(function initNavbarIndicator() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  const links = navbar.querySelectorAll('.navbar-link');
  let indicator = navbar.querySelector('.navbar-indicator');

  // Remove old indicator if JS is creating a new approach
  if (indicator) indicator.remove();
})();


/*-----------------------------------*\
  #SIDEBAR SOCIAL LINK RIPPLE
\*-----------------------------------*/

(function initSocialRipple() {
  const socialLinks = document.querySelectorAll('.social-link');

  socialLinks.forEach(function(link) {
    link.addEventListener('click', function(e) {
      const ripple = document.createElement('div');
      ripple.style.cssText = `
        position: absolute;
        border-radius: 50%;
        background: hsla(165, 90%, 48%, 0.3);
        width: 0px;
        height: 0px;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        pointer-events: none;
      `;

      this.style.position = 'relative';
      this.style.overflow = 'hidden';
      this.appendChild(ripple);

      ripple.animate([
        { width: '0px', height: '0px', opacity: 1 },
        { width: '60px', height: '60px', opacity: 0 }
      ], {
        duration: 500,
        easing: 'ease-out',
        fill: 'forwards'
      }).onfinish = () => ripple.remove();
    });
  });
})();


/*-----------------------------------*\
  #SKILL CATEGORY ENTRANCE ANIMATION
\*-----------------------------------*/

(function initSkillPageAnimation() {
  // Watch for skills page becoming active
  const skillsPage = document.querySelector('[data-page="skills"]');
  if (!skillsPage) return;

  const skillObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.target.classList.contains('active')) {
        animateSkillCategories();
        setTimeout(initSkillBars, 300);
      }
    });
  });

  skillObserver.observe(skillsPage, { attributes: true, attributeFilter: ['class'] });

  function animateSkillCategories() {
    const categories = skillsPage.querySelectorAll('.skills-category');
    categories.forEach(function(cat, i) {
      cat.style.opacity = '0';
      cat.style.transform = 'translateY(30px)';

      setTimeout(function() {
        cat.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        cat.style.opacity = '1';
        cat.style.transform = 'translateY(0)';
      }, i * 100 + 100);
    });
  }
})();


/*-----------------------------------*\
  #CONTACT CARD STAGGER
\*-----------------------------------*/

(function initContactAnimation() {
  const contactPage = document.querySelector('[data-page="contact"]');
  if (!contactPage) return;

  const contactObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.target.classList.contains('active')) {
        animateContactCards();
      }
    });
  });

  contactObserver.observe(contactPage, { attributes: true, attributeFilter: ['class'] });

  function animateContactCards() {
    const cards = contactPage.querySelectorAll('.contact-card');
    cards.forEach(function(card, i) {
      card.style.opacity = '0';
      card.style.transform = 'translateX(-20px)';

      setTimeout(function() {
        card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        card.style.opacity = '1';
        card.style.transform = 'translateX(0)';
      }, i * 80 + 200);
    });
  }
})();


/*-----------------------------------*\
  #RESUME PAGE ANIMATION
\*-----------------------------------*/

(function initResumeAnimation() {
  const resumePage = document.querySelector('[data-page="resume"]');
  if (!resumePage) return;

  const resumeObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.target.classList.contains('active')) {
        animateTimeline();
      }
    });
  });

  resumeObserver.observe(resumePage, { attributes: true, attributeFilter: ['class'] });

  function animateTimeline() {
    const items = resumePage.querySelectorAll('.timeline-item');
    items.forEach(function(item, i) {
      item.style.opacity = '0';
      item.style.transform = 'translateX(-30px)';

      setTimeout(function() {
        item.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        item.style.opacity = '1';
        item.style.transform = 'translateX(0)';
      }, i * 120 + 150);
    });

    const softPills = resumePage.querySelectorAll('.soft-skill-pill');
    softPills.forEach(function(pill, i) {
      pill.style.opacity = '0';
      pill.style.transform = 'scale(0.8)';

      setTimeout(function() {
        pill.style.transition = 'opacity 0.3s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
        pill.style.opacity = '1';
        pill.style.transform = 'scale(1)';
      }, i * 60 + 500);
    });
  }
})();


/*-----------------------------------*\
  #ABOUT PAGE ENTER ANIMATION
\*-----------------------------------*/

(function initAboutPageAnimation() {
  const aboutPage = document.querySelector('[data-page="about"]');
  if (!aboutPage) return;

  const aboutObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.target.classList.contains('active')) {
        animateAboutCards();
        initCountUp();
      }
    });
  });

  aboutObserver.observe(aboutPage, { attributes: true, attributeFilter: ['class'] });

  function animateAboutCards() {
    const cards = aboutPage.querySelectorAll('.achievement-card, .stat-card');
    cards.forEach(function(card, i) {
      card.style.opacity = '0';
      card.style.transform = 'translateY(20px)';

      setTimeout(function() {
        card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        card.style.opacity = '1';
        card.style.transform = 'translateY(0)';
      }, i * 100 + 200);
    });
  }
})();


/*-----------------------------------*\
  #TECH TAG HOVER BOUNCE
\*-----------------------------------*/

(function initTechTagAnimation() {
  document.querySelectorAll('.tech-tag').forEach(function(tag) {
    tag.addEventListener('mouseenter', function() {
      this.style.transform = 'translateY(-3px) scale(1.05)';
      this.style.transition = 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)';
    });

    tag.addEventListener('mouseleave', function() {
      this.style.transform = 'translateY(0) scale(1)';
    });
  });
})();


/*-----------------------------------*\
  #AVATAR INTERACTIVE HOVER
\*-----------------------------------*/

(function initAvatarHover() {
  const avatar = document.querySelector('.avatar-placeholder');
  if (!avatar) return;

  avatar.addEventListener('mouseenter', function() {
    const rings = this.querySelectorAll('.avatar-ring');
    rings.forEach(function(ring, i) {
      ring.style.animationDuration = (1.2 - i * 0.2) + 's';
    });
  });

  avatar.addEventListener('mouseleave', function() {
    const rings = this.querySelectorAll('.avatar-ring');
    rings.forEach(function(ring, i) {
      ring.style.animationDuration = '2s';
    });
  });
})();


/*-----------------------------------*\
  #SECTION HEADING UNDERLINE ANIMATION
\*-----------------------------------*/

(function initSectionHeadingAnimation() {
  const articleTitles = document.querySelectorAll('.h2.article-title');

  articleTitles.forEach(function(title) {
    const observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('title-animated');
        }
      });
    }, { threshold: 0.5 });

    observer.observe(title);
  });
})();


/*-----------------------------------*\
  #KEYBOARD NAVIGATION
\*-----------------------------------*/

(function initKeyboardNav() {
  document.addEventListener('keydown', function(e) {
    const activeNavLink = document.querySelector('.navbar-link.active');
    const navLinks = Array.from(document.querySelectorAll('.navbar-link'));
    if (!activeNavLink) return;

    const currentIndex = navLinks.indexOf(activeNavLink);

    let targetIndex = -1;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      targetIndex = (currentIndex + 1) % navLinks.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      targetIndex = (currentIndex - 1 + navLinks.length) % navLinks.length;
    }

    if (targetIndex !== -1) {
      navLinks[targetIndex].click();
      navLinks[targetIndex].focus();
    }
  });
})();


/*-----------------------------------*\
  #DYNAMIC GRADIENT BACKGROUND MOVEMENT
\*-----------------------------------*/

(function initDynamicBackground() {
  let mouseX = 50;
  let mouseY = 50;
  let targetX = 50;
  let targetY = 50;

  document.addEventListener('mousemove', function(e) {
    targetX = (e.clientX / window.innerWidth) * 100;
    targetY = (e.clientY / window.innerHeight) * 100;
  });

  function animateBg() {
    const ease = 0.04;
    mouseX += (targetX - mouseX) * ease;
    mouseY += (targetY - mouseY) * ease;

    document.body.style.setProperty('--mouse-x', mouseX + '%');
    document.body.style.setProperty('--mouse-y', mouseY + '%');

    requestAnimationFrame(animateBg);
  }

  animateBg();
})();


/*-----------------------------------*\
  #AVATAR STATUS DOT BLINKING
\*-----------------------------------*/

(function initStatusDotEnhancement() {
  const statusDot = document.querySelector('.status-dot');
  if (!statusDot) return;

  // Random blink pattern
  function randomBlink() {
    statusDot.style.opacity = '0.2';
    setTimeout(function() {
      statusDot.style.opacity = '1';
      setTimeout(randomBlink, Math.random() * 3000 + 2000);
    }, 200);
  }

  setTimeout(randomBlink, 3000);
})();


/*-----------------------------------*\
  #COPY EMAIL ON CLICK
\*-----------------------------------*/

(function initEmailCopy() {
  const emailLink = document.querySelector('a[href="mailto:seemavnsjha@gmail.com"]');
  const allEmailLinks = document.querySelectorAll('a[href^="mailto:"]');

  allEmailLinks.forEach(function(link) {
    link.addEventListener('click', function(e) {
      // Only intercept if not the mailto: scheme
      // (let normal mailto: behavior work, just show a copy notification)
      const email = 'seemavnsjha@gmail.com';

      if (navigator.clipboard) {
        navigator.clipboard.writeText(email).then(function() {
          showToast('Email copied to clipboard!');
        }).catch(function() {
          // silently fail - mailto will open
        });
      }
    });
  });
})();


/*-----------------------------------*\
  #TOAST NOTIFICATION
\*-----------------------------------*/

function showToast(message, type = 'success') {
  // Remove existing toast
  const existing = document.querySelector('.toast-notification');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.textContent = message;

  const colors = {
    success: { bg: 'hsla(165, 90%, 48%, 0.15)', border: 'hsla(165, 90%, 48%, 0.4)', color: 'hsl(165, 90%, 48%)' },
    error: { bg: 'hsla(0, 75%, 60%, 0.15)', border: 'hsla(0, 75%, 60%, 0.4)', color: 'hsl(0, 75%, 60%)' },
    info: { bg: 'hsla(190, 85%, 55%, 0.15)', border: 'hsla(190, 85%, 55%, 0.4)', color: 'hsl(190, 85%, 55%)' },
  };

  const c = colors[type] || colors.success;

  toast.style.cssText = `
    position: fixed;
    bottom: 90px;
    right: 20px;
    padding: 12px 20px;
    background: ${c.bg};
    border: 1px solid ${c.border};
    color: ${c.color};
    border-radius: 10px;
    font-family: 'Space Mono', monospace;
    font-size: 13px;
    z-index: 9000;
    backdrop-filter: blur(10px);
    box-shadow: 0 8px 30px rgba(0,0,0,0.3);
    transform: translateY(20px);
    opacity: 0;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  `;

  document.body.appendChild(toast);

  // Animate in
  requestAnimationFrame(function() {
    requestAnimationFrame(function() {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    });
  });

  // Animate out
  setTimeout(function() {
    toast.style.transform = 'translateY(20px)';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}


/*-----------------------------------*\
  #MARQUEE SPEED ON HOVER
\*-----------------------------------*/

(function initMarqueeInteraction() {
  const track = document.querySelector('.marquee-track');
  if (!track) return;

  const marqueeItems = track.querySelectorAll('.marquee-item');

  marqueeItems.forEach(function(item) {
    item.addEventListener('mouseenter', function() {
      track.style.animationPlayState = 'paused';
    });

    item.addEventListener('mouseleave', function() {
      track.style.animationPlayState = 'running';
    });
  });
})();


/*-----------------------------------*\
  #WINDOW RESIZE HANDLER
\*-----------------------------------*/

let resizeTimeout;
window.addEventListener('resize', function() {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(function() {
    // Re-init tilt on resize
    document.querySelectorAll('[data-tilt]').forEach(function(el) {
      el.style.transform = 'perspective(1000px) rotateX(0) rotateY(0)';
    });
  }, 300);
});


/*-----------------------------------*\
  #PAGE VISIBILITY API
\*-----------------------------------*/

(function initVisibilityChange() {
  document.addEventListener('visibilitychange', function() {
    const marqueeTrack = document.querySelector('.marquee-track');

    if (document.hidden) {
      // Pause animations when tab is hidden
      if (marqueeTrack) marqueeTrack.style.animationPlayState = 'paused';
    } else {
      // Resume when tab is visible
      if (marqueeTrack) marqueeTrack.style.animationPlayState = 'running';
    }
  });
})();


/*-----------------------------------*\
  #GLOBAL INIT — DOM READY
\*-----------------------------------*/

document.addEventListener('DOMContentLoaded', function() {
  // Initialize scroll reveal immediately for visible elements
  setTimeout(initScrollReveal, 100);

  // Initialize skill bars if on skills page initially
  const skillsPage = document.querySelector('[data-page="skills"].active');
  if (skillsPage) {
    setTimeout(initSkillBars, 500);
  }

  // Hero entrance animations
  const aboutPage = document.querySelector('[data-page="about"].active');
  if (aboutPage) {
    // Animate service items
    const serviceItems = aboutPage.querySelectorAll('.service-item');
    serviceItems.forEach(function(item, i) {
      item.style.opacity = '0';
      item.style.transform = 'translateY(30px)';

      setTimeout(function() {
        item.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        item.style.opacity = '1';
        item.style.transform = 'translateY(0)';
      }, i * 100 + 2500);
    });
  }

  // Add loading animation to icons
  document.querySelectorAll('.service-icon-inner').forEach(function(icon, i) {
    icon.style.opacity = '0';
    icon.style.transform = 'scale(0)';
    setTimeout(function() {
      icon.style.transition = 'opacity 0.4s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
      icon.style.opacity = '1';
      icon.style.transform = 'scale(1)';
    }, i * 80 + 2600);
  });

  console.log('%c✦ Seema Jha Portfolio Loaded ✦', 'color: #00d4aa; font-family: monospace; font-size: 16px; font-weight: bold;');
  console.log('%cFull-Stack Developer | AI Enthusiast | B.Tech CSE (AI)', 'color: #00b4d8; font-family: monospace; font-size: 12px;');
  console.log('%cCGPA: 9.22/10 | UIET, CSJM University, Kanpur', 'color: #a855f7; font-family: monospace; font-size: 12px;');
});


/*-----------------------------------*\
  #PREVENT DEFAULT FORM SUBMISSION
\*-----------------------------------*/

window.addEventListener('beforeunload', function() {
  // Save any state if needed
});


/*-----------------------------------*\
  #PERFORMANCE MONITORING (Debug)
\*-----------------------------------*/

if (typeof PerformanceObserver !== 'undefined') {
  try {
    const observer = new PerformanceObserver(function(list) {
      list.getEntries().forEach(function(entry) {
        if (entry.duration > 100) {
          // Long task detected
          console.debug('Long task:', entry.duration.toFixed(2) + 'ms');
        }
      });
    });

    observer.observe({ entryTypes: ['longtask'] });
  } catch (e) {
    // PerformanceObserver not supported for longtask
  }
}