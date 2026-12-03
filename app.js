(() => {
  'use strict';

  /**
   * Configuration:
   * - Default mode uses the 5 studio keyframes (`assets/stage-1.jpg` .. `stage-5.jpg`)
   *   with smooth cross-dissolve, Ken Burns depth motion, and procedural amber particles.
   * - To upgrade to a full 120-180 frame AI video sequence (from Higgsfield + ffmpeg),
   *   drop `frame_0001.webp` ... into `frames/` and set `useFrameSequence: true`.
   */
  const CONFIG = {
    useFrameSequence: false,
    frameCount: 150,
    framePath: (i) => `frames/frame_${String(i + 1).padStart(4, '0')}.webp`,
    keyframePaths: [
      'assets/stage-1.jpg',
      'assets/stage-2.jpg',
      'assets/stage-3.jpg',
      'assets/stage-4.jpg',
      'assets/stage-5.jpg',
    ],
    lerpFactor: 0.08,
    maxDpr: 2,
    stageWindows: [
      [0.00, 0.20],
      [0.20, 0.40],
      [0.40, 0.60],
      [0.60, 0.80],
      [0.80, 1.00],
    ],
  };

  const canvas = document.getElementById('hero-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const scrollTrack = document.getElementById('scroll-track');
  const stageBar = document.getElementById('stage-bar');
  const stageProgressFill = document.getElementById('stage-progress-fill');
  const stageTabs = Array.from(document.querySelectorAll('.stage-tab'));
  const stageCopies = Array.from(document.querySelectorAll('.stage-copy'));
  const scrollCue = document.getElementById('scroll-cue');
  const loader = document.getElementById('loader');
  const loaderFill = document.getElementById('loader-fill');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let targetProgress = 0;
  let currentProgress = 0;
  let lastDrawnKey = '';
  let viewportW = 0;
  let viewportH = 0;

  // Image caches
  const keyframes = new Array(CONFIG.keyframePaths.length);
  const sequenceFrames = new Array(CONFIG.frameCount);

  // Subtle ambient dust particles for volumetric studio depth
  const particles = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    r: 0.8 + (i % 3) * 0.65,
    speed: 0.15 + (i % 5) * 0.08,
    alpha: 0.12 + (i % 4) * 0.07,
  }));

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);
    viewportW = window.innerWidth;
    viewportH = window.innerHeight;
    canvas.width = Math.round(viewportW * dpr);
    canvas.height = Math.round(viewportH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastDrawnKey = '';
  }

  /**
   * Draw an image with object-fit: cover math + optional zoom & pan
   */
  function drawCoverImage(img, alpha = 1, scaleBoost = 1, offsetY = 0) {
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const baseScale = Math.max(viewportW / iw, viewportH / ih) * scaleBoost;
    const drawW = iw * baseScale;
    const drawH = ih * baseScale;
    const dx = (viewportW - drawW) * 0.5;
    const dy = (viewportH - drawH) * 0.5 + offsetY;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();
  }

  /**
   * Procedural acoustic rings & studio dust layered gently over the keyframes
   */
  function drawAtmosphericEffects(p) {
    if (prefersReducedMotion) return;

    // Acoustic wave rings peak during Stage 3 (Earbuds Release: 0.40 - 0.65)
    const waveIntensity = Math.max(0, 1 - Math.abs(p - 0.5) / 0.22);
    if (waveIntensity > 0.02) {
      const cx = viewportW * 0.5;
      const cy = viewportH * 0.42;
      const maxR = Math.min(viewportW, viewportH) * 0.42;

      ctx.save();
      for (let i = 0; i < 3; i++) {
        const phase = ((p * 6 + i * 0.33) % 1);
        const radius = 50 + phase * maxR;
        const alpha = (1 - phase) * 0.22 * waveIntensity;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(229, 169, 60, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Floating warm-amber micro-particles
    ctx.save();
    for (const pt of particles) {
      const px = pt.x * viewportW + Math.sin(p * 12 + pt.y * 10) * 14;
      const py = ((pt.y - p * pt.speed + 1) % 1) * viewportH;
      ctx.beginPath();
      ctx.arc(px, py, pt.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(229, 169, 60, ${pt.alpha})`;
      ctx.fill();
    }
    ctx.restore();
  }

  function renderKeyframeMode(p) {
    const count = keyframes.length;
    const scaled = p * (count - 1);
    const idxA = Math.min(count - 1, Math.floor(scaled));
    const idxB = Math.min(count - 1, idxA + 1);
    const blend = scaled - idxA;

    // Smoothstep easing for cross-dissolve
    const smoothBlend = blend * blend * (3 - 2 * blend);

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, viewportW, viewportH);

    // Subtle zoom + parallax motion across transitions
    const scaleA = 1.0 + blend * 0.06;
    const scaleB = 1.05 - blend * 0.05;
    const shiftA = -blend * 14;
    const shiftB = (1 - blend) * 14;

    if (keyframes[idxA]) {
      drawCoverImage(keyframes[idxA], 1 - smoothBlend, scaleA, shiftA);
    }
    if (idxB !== idxA && keyframes[idxB] && smoothBlend > 0.001) {
      drawCoverImage(keyframes[idxB], smoothBlend, scaleB, shiftB);
    }

    drawAtmosphericEffects(p);
  }

  function renderSequenceMode(p) {
    const idx = Math.round(p * (CONFIG.frameCount - 1));
    const key = `seq-${idx}`;
    if (key === lastDrawnKey) return;

    const img = sequenceFrames[idx];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, viewportW, viewportH);
      drawCoverImage(img, 1, 1, 0);
      lastDrawnKey = key;
    }
  }

  function updateOverlays(p) {
    // Update stage progress bar width
    if (stageProgressFill) {
      stageProgressFill.style.width = `${(p * 100).toFixed(2)}%`;
    }

    // Determine active stage tab
    let activeStage = 0;
    CONFIG.stageWindows.forEach(([start, end], i) => {
      if (p >= start && (p < end || (i === CONFIG.stageWindows.length - 1 && p <= 1))) {
        activeStage = i;
      }
    });

    stageTabs.forEach((tab, i) => {
      tab.classList.toggle('is-active', i === activeStage);
    });

    // Update each stage copy's opacity & subtle vertical parallax
    stageCopies.forEach((el, i) => {
      const [start, end] = CONFIG.stageWindows[i];
      const span = end - start;
      const local = (p - start) / span; // 0..1 inside stage

      let opacity = 0;
      let translateY = 18;

      if (local >= -0.08 && local <= 1.08) {
        if (local < 0.22) {
          const t = clamp01((local + 0.08) / 0.30);
          opacity = t;
          translateY = (1 - t) * 22;
        } else if (local > 0.78 && i < CONFIG.stageWindows.length - 1) {
          const t = clamp01((1.08 - local) / 0.30);
          opacity = t;
          translateY = -(1 - t) * 18;
        } else {
          opacity = 1;
          translateY = 0;
        }
      }

      el.style.opacity = opacity.toFixed(3);
      if (i === 4) {
        el.style.transform = `translate(-50%, ${translateY.toFixed(1)}px)`;
      } else {
        el.style.transform = `translateY(${translateY.toFixed(1)}px)`;
      }
      el.style.pointerEvents = opacity > 0.45 && i === 4 ? 'auto' : 'none';
    });

    // Fade scroll cue after initial scroll
    if (scrollCue) {
      scrollCue.style.opacity = p < 0.05 ? '1' : '0';
    }
  }

  function computeScrollProgress() {
    const rect = scrollTrack.getBoundingClientRect();
    const scrollable = rect.height - window.innerHeight;
    if (scrollable <= 0) return 0;

    // Hide sticky stage bar cleanly once user scrolls past the sticky hero
    if (stageBar) {
      const pastHero = rect.bottom <= window.innerHeight + 24;
      stageBar.classList.toggle('is-hidden', pastHero);
    }

    return clamp01(-rect.top / scrollable);
  }

  function tick() {
    targetProgress = computeScrollProgress();

    if (prefersReducedMotion) {
      currentProgress = targetProgress;
    } else {
      currentProgress += (targetProgress - currentProgress) * CONFIG.lerpFactor;
      if (Math.abs(targetProgress - currentProgress) < 0.0002) {
        currentProgress = targetProgress;
      }
    }

    if (CONFIG.useFrameSequence) {
      renderSequenceMode(currentProgress);
    } else {
      renderKeyframeMode(currentProgress);
    }

    updateOverlays(currentProgress);
    requestAnimationFrame(tick);
  }

  /**
   * Progressive preloading:
   * - Load frame 0 first and draw immediately to eliminate blank screens
   * - Then preload remaining frames
   */
  function preloadKeyframes() {
    let loaded = 0;
    const total = CONFIG.keyframePaths.length;

    const finishOne = () => {
      loaded += 1;
      if (loaderFill) {
        loaderFill.style.width = `${Math.round((loaded / total) * 100)}%`;
      }
      if (loaded === 1) {
        renderKeyframeMode(0);
      }
      if (loaded >= total && loader) {
        setTimeout(() => loader.classList.add('is-hidden'), 220);
      }
    };

    CONFIG.keyframePaths.forEach((src, i) => {
      const img = new Image();
      img.onload = finishOne;
      img.onerror = finishOne;
      img.src = src;
      keyframes[i] = img;
    });
  }

  function preloadSequenceFrames() {
    let loaded = 0;
    const loadFrame = (i) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          loaded += 1;
          if (loaderFill) {
            loaderFill.style.width = `${Math.round((loaded / CONFIG.frameCount) * 100)}%`;
          }
          resolve();
        };
        img.onerror = resolve;
        img.src = CONFIG.framePath(i);
        sequenceFrames[i] = img;
      });

    // 1. Frame 0 first
    loadFrame(0).then(() => {
      renderSequenceMode(0);
      if (loader) setTimeout(() => loader.classList.add('is-hidden'), 200);

      // 2. Every 10th keyframe
      const keyIndices = [];
      const restIndices = [];
      for (let i = 1; i < CONFIG.frameCount; i++) {
        if (i % 10 === 0) keyIndices.push(i);
        else restIndices.push(i);
      }
      Promise.all(keyIndices.map(loadFrame)).then(() => {
        // 3. Remaining frames
        restIndices.forEach(loadFrame);
      });
    });
  }

  // Stage tab click -> smooth scroll to that stage
  stageTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.dataset.gotoStage);
      const [start, end] = CONFIG.stageWindows[idx];
      const mid = idx === 0 ? 0.01 : idx === 4 ? 0.96 : (start + end) * 0.5;
      const trackTop = scrollTrack.offsetTop;
      const scrollable = scrollTrack.offsetHeight - window.innerHeight;
      window.scrollTo({
        top: trackTop + scrollable * mid,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  });

  // Order Modal Interactions
  const modal = document.getElementById('order-modal');
  const modalClose = document.getElementById('modal-close');
  const modalDone = document.getElementById('modal-done');
  const orderForm = document.getElementById('order-form');
  const orderFormWrap = document.getElementById('order-form-wrap');
  const orderSuccess = document.getElementById('order-success');

  const openModal = () => {
    orderFormWrap.style.display = 'block';
    orderSuccess.classList.remove('is-visible');
    modal.classList.add('is-open');
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
  };

  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalDone) modalDone.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (orderForm) {
    orderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      orderFormWrap.style.display = 'none';
      orderSuccess.classList.add('is-visible');
      orderForm.reset();
    });
  }

  // Initialize
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  if (CONFIG.useFrameSequence) {
    preloadSequenceFrames();
  } else {
    preloadKeyframes();
  }

  requestAnimationFrame(tick);
})();
