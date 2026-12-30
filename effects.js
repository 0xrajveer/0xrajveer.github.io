(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = matchMedia('(pointer: coarse)').matches;

  // Footer year
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Terminal typewriter (index.html)
  const out = document.getElementById('typed');
  if (out) {
    const text =
      '$ whoami\nrajveer\n\n$ cat skills.txt\nPython, Java, Arduino, Linux\n\n$ cat goal.txt\nComputer science, robotics, ethical hacking\n\n$ ';
    let i = 0;
    const type = () => {
      out.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(type, 40);
    };
    if (still) out.textContent = text;
    else type();
  }

  // Hero name scramble (index.html)
  const heroName = document.getElementById('heroName');
  if (heroName) {
    const finalName = heroName.dataset.text || heroName.textContent;
    const scrambleChars = '01<>/_#@$*';
    let scrambleTimer = null;
    const runScramble = () => {
      if (still) return;
      clearInterval(scrambleTimer);
      heroName.style.width = `${heroName.getBoundingClientRect().width}px`;
      let frame = 0;
      scrambleTimer = setInterval(() => {
        heroName.textContent = finalName
          .split('')
          .map((ch, idx) =>
            ch === ' ' ? ' ' : idx < frame / 2 ? ch : scrambleChars[(Math.random() * scrambleChars.length) | 0]
          )
          .join('');
        frame++;
        if (frame > finalName.length * 2 + 2) {
          heroName.textContent = finalName;
          heroName.style.width = '';
          clearInterval(scrambleTimer);
        }
      }, 36);
    };
    heroName.addEventListener('pointerenter', runScramble);
    heroName.addEventListener('click', runScramble);
    setTimeout(runScramble, 350);
  }

  // Scroll reveal
  const reveals = document.querySelectorAll('.reveal');
  if (still || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.1, rootMargin: '0px 0px -20px 0px' }
    );
    reveals.forEach((el, idx) => {
      el.style.transitionDelay = el.classList.contains('card') ? `${(idx % 4) * 55}ms` : '0ms';
      io.observe(el);
    });
  }

  // Card spotlight + 3D tilt + magnetic buttons (desktop)
  if (!still && !isTouch) {
    document.querySelectorAll('.card').forEach((card) => {
      card.addEventListener(
        'pointermove',
        (e) => {
          const r = card.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          card.style.setProperty('--mx', `${x}px`);
          card.style.setProperty('--my', `${y}px`);
          if (card.classList.contains('tilt-card')) {
            const rx = (y / r.height - 0.5) * -7;
            const ry = (x / r.width - 0.5) * 7;
            card.style.transform = `translateY(-4px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
          }
        },
        { passive: true }
      );
      card.addEventListener('pointerleave', () => {
        if (card.classList.contains('tilt-card')) card.style.transform = '';
      });
    });

    document.querySelectorAll('.btn.magnetic').forEach((btn) => {
      btn.addEventListener(
        'pointermove',
        (e) => {
          const r = btn.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          btn.style.setProperty('--bx', `${(x / r.width) * 100}%`);
          btn.style.setProperty('--by', `${(y / r.height) * 100}%`);
          const dx = (x - r.width / 2) * 0.18;
          const dy = (y - r.height / 2) * 0.22;
          btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        },
        { passive: true }
      );
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // Canvases & scroll HUD
  const ambCanvas = document.getElementById('ambient');
  const canvas = document.getElementById('trail');
  if (!ambCanvas || !canvas) return;

  const ambCtx = ambCanvas.getContext('2d');
  const ctx = canvas.getContext('2d');
  const scrollBar = document.getElementById('scrollBar');
  const scrollPercent = document.getElementById('scrollPercent');
  const siteHeader = document.getElementById('siteHeader') || document.querySelector('header');

  const nodeCount = isTouch ? 18 : 30;
  let nodes = [];
  let pointerActive = false;
  let ringAlpha = 0;
  let movePulse = 0;
  let hoverBoost = 0;
  let targetX = innerWidth / 2;
  let targetY = innerHeight / 2;
  let ringX = targetX;
  let ringY = targetY;
  let ringRadius = 22;
  let ripples = [];
  let viewW = innerWidth;
  let viewH = innerHeight;

  function sizeCanvases() {
    viewW = document.documentElement.clientWidth || innerWidth;
    viewH = window.innerHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [ambCanvas, canvas]) {
      c.style.width = `${viewW}px`;
      c.style.height = `${viewH}px`;
      c.width = Math.round(viewW * dpr);
      c.height = Math.round(viewH * dpr);
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (!nodes.length) {
      nodes = Array.from({ length: nodeCount }, () => ({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 1.2 + Math.random() * 1.4,
      }));
    }
  }
  addEventListener('resize', sizeCanvases);
  sizeCanvases();

  let scrollHideTimer = null;
  addEventListener(
    'scroll',
    () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - viewH);
      const pct = Math.min(100, Math.max(0, (scrollY / maxScroll) * 100));
      if (scrollBar) scrollBar.style.width = `${pct.toFixed(2)}%`;
      if (siteHeader) siteHeader.classList.toggle('scrolled', scrollY > 18);
      if (scrollPercent) {
        scrollPercent.textContent = `${String(Math.round(pct)).padStart(2, '0')}%`;
        scrollPercent.classList.toggle('show', scrollY > 60);
        clearTimeout(scrollHideTimer);
        scrollHideTimer = setTimeout(() => scrollPercent.classList.remove('show'), 1400);
      }
      if (!still) document.body.style.backgroundPosition = `0px ${-scrollY * 0.16}px`;
    },
    { passive: true }
  );

  addEventListener(
    'pointermove',
    (e) => {
      if (still) return;
      const dist = Math.hypot(e.clientX - targetX, e.clientY - targetY);
      targetX = e.clientX;
      targetY = e.clientY;
      pointerActive = e.pointerType === 'mouse' || !isTouch;
      movePulse = Math.min(1, movePulse + dist / 45);
      hoverBoost = e.target && e.target.closest('a,button') ? 1 : 0;
    },
    { passive: true }
  );
  addEventListener('pointerleave', () => {
    pointerActive = false;
  });

  function addRipple(clientX, clientY) {
    if (still) return;
    ripples.push({
      x: clientX,
      y: clientY,
      r: 3,
      maxR: isTouch ? 30 : 40,
      alpha: 0.95,
      speed: isTouch ? 1.8 : 2.2,
    });
    if (ripples.length > 10) ripples.shift();
  }

  let lastRippleTs = 0;
  let lastRippleX = -999;
  let lastRippleY = -999;
  function guardedRipple(x, y) {
    const now = performance.now();
    if (now - lastRippleTs < 70 && Math.hypot(x - lastRippleX, y - lastRippleY) < 12) return;
    lastRippleTs = now;
    lastRippleX = x;
    lastRippleY = y;
    addRipple(x, y);
  }

  document.addEventListener('pointerdown', (e) => guardedRipple(e.clientX, e.clientY), {
    passive: true,
    capture: true,
  });
  document.addEventListener(
    'click',
    (e) => {
      if (e.detail === 0 && (e.clientX || e.clientY)) guardedRipple(e.clientX, e.clientY);
    },
    { passive: true, capture: true }
  );

  let lastFrame = 0;
  function draw(now) {
    if (document.hidden) {
      requestAnimationFrame(draw);
      return;
    }
    if (now - lastFrame < 14) {
      requestAnimationFrame(draw);
      return;
    }
    lastFrame = now;

    ambCtx.clearRect(0, 0, viewW, viewH);
    if (!still) {
      const linkDist = isTouch ? 92 : 120;
      ambCtx.lineWidth = 0.7;
      for (let a = 0; a < nodes.length; a++) {
        const p = nodes[a];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = viewW;
        if (p.x > viewW) p.x = 0;
        if (p.y < 0) p.y = viewH;
        if (p.y > viewH) p.y = 0;

        if (!isTouch && pointerActive) {
          const mdx = p.x - targetX;
          const mdy = p.y - targetY;
          const md2 = mdx * mdx + mdy * mdy;
          if (md2 < 140 * 140) {
            ambCtx.strokeStyle = `rgba(61,255,154,${((1 - Math.sqrt(md2) / 140) * 0.24).toFixed(3)})`;
            ambCtx.beginPath();
            ambCtx.moveTo(p.x, p.y);
            ambCtx.lineTo(targetX, targetY);
            ambCtx.stroke();
          }
        }

        ambCtx.fillStyle = 'rgba(61,255,154,0.34)';
        ambCtx.beginPath();
        ambCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ambCtx.fill();

        for (let b = a + 1; b < nodes.length; b++) {
          const q = nodes[b];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkDist * linkDist) {
            ambCtx.strokeStyle = `rgba(61,255,154,${((1 - Math.sqrt(d2) / linkDist) * 0.14).toFixed(3)})`;
            ambCtx.beginPath();
            ambCtx.moveTo(p.x, p.y);
            ambCtx.lineTo(q.x, q.y);
            ambCtx.stroke();
          }
        }
      }
    }

    ctx.clearRect(0, 0, viewW, viewH);
    if (!still && !isTouch) {
      ringX += (targetX - ringX) * 0.13;
      ringY += (targetY - ringY) * 0.13;
      ringAlpha += ((pointerActive ? 1 : 0) - ringAlpha) * 0.12;
      movePulse *= 0.9;
      ringRadius += (Math.max(10, (hoverBoost ? 34 : 24) - movePulse * 13) - ringRadius) * 0.2;
      if (ringAlpha > 0.02) {
        ctx.save();
        ctx.shadowColor = 'rgba(61,255,154,0.85)';
        ctx.shadowBlur = 14 + (1 - movePulse) * 10;
        ctx.strokeStyle = `rgba(61,255,154,${0.72 * ringAlpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ringX, ringY, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 8;
        ctx.fillStyle = `rgba(61,255,154,${0.32 * ringAlpha})`;
        ctx.beginPath();
        ctx.arc(ringX, ringY, Math.max(3, ringRadius * 0.22), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (!still && ripples.length) {
      ctx.save();
      for (const rp of ripples) {
        ctx.strokeStyle = `rgba(61,255,154,${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        if (rp.r > 8 && rp.r < rp.maxR * 0.85) {
          ctx.strokeStyle = `rgba(186,255,220,${(rp.alpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r * 0.55, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (rp.r < rp.maxR * 0.45) {
          ctx.fillStyle = `rgba(186,255,220,${(rp.alpha * 0.65).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        rp.r += rp.speed;
        rp.alpha -= 0.04;
      }
      ctx.restore();
      ripples = ripples.filter((rp) => rp.alpha > 0.03 && rp.r <= rp.maxR);
    }

    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();