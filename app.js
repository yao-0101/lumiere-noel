/* ============================================================
   微光圣诞夜 · Lumière Noël
   Interaction layer
============================================================ */
(function () {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  root.classList.add('js');

  const $ = (selector, context) => (context || doc).querySelector(selector);
  const $$ = (selector, context) => Array.from((context || doc).querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const rand = (min, max) => min + Math.random() * (max - min);

  /* ------------------------------------------------------------
     Local memory: keeps wishes & card draft across refreshes.
     Stored in localStorage only — nothing ever leaves the device.
  ------------------------------------------------------------ */
  const STORAGE_KEY = 'lumiere-noel:v1';
  const storage = {
    read() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const data = raw ? JSON.parse(raw) : null;
        return data && typeof data === 'object' ? data : {};
      } catch (error) {
        return {};
      }
    },
    write(patch) {
      try {
        const next = Object.assign({}, storage.read(), patch);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (error) {
        /* 无痕模式或存储配额不足时静默降级，不影响任何互动 */
      }
    }
  };

  function seededRandom(seed) {
    let value = seed >>> 0;
    return function () {
      value += 0x6D2B79F5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------
     Toast
  ------------------------------------------------------------ */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function showToast(message, duration = 2600) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), duration);
  }

  /* ------------------------------------------------------------
     Audio: shared context + tiny bell chimes
  ------------------------------------------------------------ */
  let audioCtx = null;

  function getAudioContext() {
    if (audioCtx) return audioCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      audioCtx = new AC();
    } catch (error) {
      audioCtx = null;
    }
    return audioCtx;
  }

  function playChime(kind) {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime + 0.03;
    let notes = [659.25, 880, 1174.66];
    let duration = 1.05;
    let level = 0.04;
    let type = 'sine';
    let spacing = 0.075;

    if (kind === 'complete') {
      notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      duration = 1.35;
      level = 0.045;
      spacing = 0.105;
    } else if (kind === 'shake') {
      notes = [493.88, 659.25];
      duration = 0.6;
      level = 0.034;
      spacing = 0.07;
    } else if (kind === 'stamp') {
      notes = [146.83, 220];
      duration = 0.36;
      level = 0.075;
      type = 'triangle';
      spacing = 0.02;
    }

    notes.forEach((frequency, index) => {
      const start = now + index * spacing;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.2);
    });
  }

  /* ------------------------------------------------------------
     Header, scroll progress, active navigation
  ------------------------------------------------------------ */
  const header = $('#siteHeader');
  const progressBar = $('#scrollProgress');

  function updateScrollUI() {
    const scrollTop = window.scrollY || window.pageYOffset || 0;
    const scrollMax = Math.max(1, root.scrollHeight - window.innerHeight);
    if (progressBar) progressBar.style.transform = `scaleX(${clamp(scrollTop / scrollMax, 0, 1)})`;
    if (header) header.classList.toggle('is-scrolled', scrollTop > 22);
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });
  updateScrollUI();

  const navLinks = $$('.nav-link[data-nav]');
  const navSections = ['tree', 'card', 'fireside', 'about']
    .map((id) => doc.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && navLinks.length) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.dataset.nav === entry.target.id;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-38% 0px -52% 0px', threshold: 0 });
    navSections.forEach((section) => navObserver.observe(section));
  }

  /* ------------------------------------------------------------
     Mobile menu
  ------------------------------------------------------------ */
  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  const menuClose = $('#menuClose');
  let menuOpen = false;
  let menuLastFocus = null;
  let menuHideTimer = 0;

  if (menuBtn && mobileMenu && menuClose) {
    mobileMenu.hidden = true;
    mobileMenu.setAttribute('aria-hidden', 'true');
    mobileMenu.setAttribute('inert', '');

    const openMenu = () => {
      window.clearTimeout(menuHideTimer);
      menuLastFocus = doc.activeElement;
      menuOpen = true;
      mobileMenu.hidden = false;
      mobileMenu.removeAttribute('inert');
      mobileMenu.setAttribute('aria-hidden', 'false');
      menuBtn.setAttribute('aria-expanded', 'true');
      doc.body.classList.add('menu-open');
      window.requestAnimationFrame(() => mobileMenu.classList.add('is-open'));
      window.setTimeout(() => {
        const firstLink = $('.mobile-link', mobileMenu);
        if (firstLink) firstLink.focus({ preventScroll: true });
      }, 90);
    };

    const closeMenu = (returnFocus = true) => {
      if (!menuOpen) return;
      menuOpen = false;
      mobileMenu.classList.remove('is-open');
      mobileMenu.setAttribute('aria-hidden', 'true');
      mobileMenu.setAttribute('inert', '');
      menuBtn.setAttribute('aria-expanded', 'false');
      doc.body.classList.remove('menu-open');
      menuHideTimer = window.setTimeout(() => {
        if (!menuOpen) mobileMenu.hidden = true;
      }, 380);
      if (returnFocus && menuBtn) menuBtn.focus({ preventScroll: true });
    };

    menuBtn.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
    menuClose.addEventListener('click', () => closeMenu());

    $$('.mobile-link, .mobile-menu-foot a', mobileMenu).forEach((link) => {
      link.addEventListener('click', () => closeMenu(false));
    });

    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuOpen) closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 980 && menuOpen) closeMenu(false);
    });

    // Simple focus trap while the menu is open
    mobileMenu.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab' || !menuOpen) return;
      const focusable = $$('a[href], button:not([disabled])', mobileMenu);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* ------------------------------------------------------------
     Reveal on scroll
  ------------------------------------------------------------ */
  const revealEls = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------
     Hero snow canvas + pointer glow
  ------------------------------------------------------------ */
  const hero = $('#hero');
  const heroGlow = $('#heroGlow');
  const snowCanvas = $('#snowCanvas');
  const snowCtx = snowCanvas ? snowCanvas.getContext('2d') : null;
  let snowFlakes = [];
  let snowWidth = 0;
  let snowHeight = 0;
  let snowTick = 0;
  let snowRunning = false;
  let snowRaf = 0;
  let snowInView = true;

  function buildSnowflakes() {
    if (!snowCtx) return;
    if (reduceMotion) {
      snowFlakes = [];
      return;
    }
    const count = Math.round(clamp(snowWidth / 15, 40, 96));
    snowFlakes = Array.from({ length: count }, (_, index) => ({
      x: Math.random() * snowWidth,
      y: Math.random() * snowHeight,
      r: rand(0.8, 2.5),
      vy: rand(0.26, 0.72) * (index % 6 === 0 ? 1.55 : 1),
      drift: rand(-0.22, 0.22),
      sway: rand(0.2, 0.65),
      phase: Math.random() * Math.PI * 2,
      alpha: rand(0.26, 0.74)
    }));
  }

  function drawSnow(staticFrame) {
    if (!snowCtx) return;
    snowCtx.clearRect(0, 0, snowWidth, snowHeight);
    for (let i = 0; i < snowFlakes.length; i += 1) {
      const flake = snowFlakes[i];
      if (!staticFrame) {
        flake.y += flake.vy;
        flake.x += flake.drift + Math.sin(snowTick + flake.phase) * flake.sway * 0.16;
        if (flake.y > snowHeight + 6) {
          flake.y = -6;
          flake.x = Math.random() * snowWidth;
        }
        if (flake.x < -8) flake.x = snowWidth + 8;
        if (flake.x > snowWidth + 8) flake.x = -8;
      }
      snowCtx.beginPath();
      snowCtx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      snowCtx.fillStyle = `rgba(255,248,234,${flake.alpha})`;
      snowCtx.fill();
    }
  }

  function snowLoop() {
    if (!snowRunning) return;
    snowTick += 0.016;
    drawSnow(false);
    snowRaf = window.requestAnimationFrame(snowLoop);
  }

  function startSnow() {
    if (reduceMotion || snowRunning || !snowInView || !snowCtx) return;
    snowRunning = true;
    snowRaf = window.requestAnimationFrame(snowLoop);
  }

  function stopSnow() {
    snowRunning = false;
    window.cancelAnimationFrame(snowRaf);
  }

  function resizeSnow() {
    if (!hero || !snowCanvas || !snowCtx) return;
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snowWidth = rect.width;
    snowHeight = rect.height;
    snowCanvas.width = Math.round(snowWidth * dpr);
    snowCanvas.height = Math.round(snowHeight * dpr);
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSnowflakes();
    drawSnow(true);
    if (!reduceMotion) startSnow();
  }

  if (hero && snowCanvas && snowCtx) {
    resizeSnow();
    let snowResizeTimer = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(snowResizeTimer);
      snowResizeTimer = window.setTimeout(resizeSnow, 160);
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      const snowObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          snowInView = entry.isIntersecting;
          if (snowInView) startSnow();
          else stopSnow();
        });
      }, { threshold: 0.01 });
      snowObserver.observe(hero);
    }

    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) stopSnow();
      else if (snowInView) startSnow();
    });

    hero.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const rect = hero.getBoundingClientRect();
      const x = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
      const y = clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100);
      if (heroGlow) {
        hero.style.setProperty('--mx', `${x.toFixed(1)}%`);
        hero.style.setProperty('--my', `${y.toFixed(1)}%`);
      }
      // 让水晶球跟着指针轻轻偏转，产生一点实体的纵深
      if (!reduceMotion && globeStage) {
        hero.style.setProperty('--tilt-x', ((x - 50) / 50).toFixed(3));
        hero.style.setProperty('--tilt-y', ((y - 50) / 50).toFixed(3));
      }
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--tilt-x', '0');
      hero.style.setProperty('--tilt-y', '0');
    });
  }

  /* ------------------------------------------------------------
     Snow globe
  ------------------------------------------------------------ */
  const globe = $('#globe');
  const globeStage = $('#globeStage');
  const globeSnow = $('#globeSnow');
  const globeStars = $('#globeStars');
  const globeCaption = $('#globeCaption');
  const globeCaptionWrap = $('#globeCaptionWrap');
  const heroShakeBtn = $('#heroShakeBtn');
  let globeBusy = false;

  function buildGlobeDecor() {
    if (!globeSnow || !globeStars) return;
    const random = seededRandom(20261225);

    for (let i = 0; i < 24; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 0.44;
      const x = (0.5 + Math.cos(angle) * radius) * 100;
      const y = (0.5 + Math.sin(angle) * radius) * 100;
      if (y > 68) continue;
      const star = doc.createElement('span');
      star.className = 'g-star';
      star.style.cssText = `--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--s:${(1.2 + random() * 2).toFixed(1)}px;--dur:${(2.2 + random() * 3).toFixed(1)}s;--delay:${(-random() * 4).toFixed(1)}s`;
      globeStars.appendChild(star);
    }

    for (let i = 0; i < 32; i += 1) {
      const flake = doc.createElement('span');
      flake.className = 'gflake';
      const duration = rand(8, 15);
      flake.style.cssText = `--x:${rand(8, 92).toFixed(1)}%;--y:${rand(-25, 72).toFixed(1)}%;--s:${rand(2, 4.8).toFixed(1)}px;--dur:${duration.toFixed(1)}s;--delay:${(-rand(0, duration)).toFixed(1)}s;--dx:${rand(-20, 20).toFixed(0)}px`;
      globeSnow.appendChild(flake);
    }
  }

  function spawnGlobeSparks() {
    if (reduceMotion || !globeStage || !globe) return;
    const colors = ['#FFE3A1', '#F3C56C', '#FF9C7D', '#FFF7E6', '#E86355', '#F3D08B'];
    const centerX = globeStage.clientWidth / 2;
    const centerY = globe.offsetTop + globe.offsetHeight * 0.46;
    for (let i = 0; i < 20; i += 1) {
      const angle = -Math.PI * rand(0.08, 0.94);
      const distance = rand(120, 235);
      const spark = doc.createElement('i');
      spark.className = 'globe-spark';
      const size = rand(5, 10);
      spark.style.cssText = `--x:${(centerX + Math.cos(angle) * 40).toFixed(1)}px;--y:${(centerY + Math.sin(angle) * 30).toFixed(1)}px;--s:${size.toFixed(1)}px;--c:${colors[i % colors.length]};--dx:${(Math.cos(angle) * distance).toFixed(0)}px;--dy:${(Math.sin(angle) * distance + 10).toFixed(0)}px`;
      globeStage.appendChild(spark);
      window.setTimeout(() => spark.remove(), 1200);
    }
  }

  function triggerGlobe() {
    if (!globe || globeBusy) return;
    globeBusy = true;
    const willLight = !globe.classList.contains('is-lit');

    globe.classList.remove('is-shaking');
    // Force a reflow so the wobble can replay
    void globe.offsetWidth;
    globe.classList.add('is-shaking');

    if (willLight) {
      globe.classList.add('is-lit');
      globe.setAttribute('aria-pressed', 'true');
      globe.setAttribute('aria-label', '圣诞树已点亮，再点一次可以重新摇一摇水晶球');
      if (globeCaptionWrap) globeCaptionWrap.classList.add('is-lit');
      if (globeCaption) globeCaption.textContent = '圣诞快乐 · 今晚的星星为你亮着';
      playChime('lit');
      spawnGlobeSparks();
    } else {
      if (globeCaptionWrap) globeCaptionWrap.classList.remove('is-lit');
      if (globeCaption) globeCaption.textContent = '再摇一摇，把好运晃出来';
      playChime('shake');
      window.setTimeout(() => {
        if (!globe) return;
        globe.classList.remove('is-lit');
        globe.setAttribute('aria-pressed', 'false');
        globe.setAttribute('aria-label', '摇一摇水晶球，点亮里面的圣诞树');
        if (globeCaptionWrap) globeCaptionWrap.classList.remove('is-lit');
        if (globeCaption) globeCaption.textContent = '轻点水晶球，点亮今晚第一束光';
      }, 560);
    }

    window.setTimeout(() => {
      if (!globe) return;
      globe.classList.remove('is-shaking');
      globeBusy = false;
    }, 820);
  }

  if (globe) {
    buildGlobeDecor();
    globe.addEventListener('click', triggerGlobe);
    if (heroShakeBtn) {
      heroShakeBtn.addEventListener('click', () => {
        if (window.innerWidth < 760) globe.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        triggerGlobe();
      });
    }
  }

  /* ------------------------------------------------------------
     Wish tree
  ------------------------------------------------------------ */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const treeStage = $('#treeStage');
  const wishOrnaments = $('#wishOrnaments');
  const wishChips = $$('.wish-chip');
  const wishCount = $('#wishCount');
  const wishBar = $('#wishBar');
  const wishProgress = $('#wishProgress');
  const wishStatus = $('#wishStatus');
  const wishAll = $('#wishAll');
  const wishReset = $('#wishReset');
  const treeSnow = $('#treeSnow');
  const WISHES = {
    peace: { label: '平安', x: 179, y: 207, r: 13.5, color: '#D85043' },
    reunion: { label: '团圆', x: 264, y: 242, r: 12.5, color: '#EDBD62' },
    loved: { label: '被爱', x: 156, y: 308, r: 12, color: '#F6E2C2' },
    courage: { label: '勇气', x: 283, y: 348, r: 14, color: '#C94036' },
    luck: { label: '好运', x: 208, y: 390, r: 12.5, color: '#E9A843' }
  };
  const wishState = new Set();
  const ornamentMap = new Map();
  let fillTimers = [];

  function svgEl(tag, attributes) {
    const el = doc.createElementNS(SVG_NS, tag);
    Object.keys(attributes || {}).forEach((key) => el.setAttribute(key, attributes[key]));
    return el;
  }

  function buildOrnament(id) {
    const wish = WISHES[id];
    const group = svgEl('g', { transform: `translate(${wish.x} ${wish.y})` });
    group.dataset.wish = id;
    const inner = svgEl('g', { class: 'wish-orn' });
    const r = wish.r;

    inner.appendChild(svgEl('line', {
      x1: 0, y1: -(r + 21), x2: 0, y2: -r - 3,
      stroke: '#F8D68C', 'stroke-width': '1.6', 'stroke-linecap': 'round', opacity: '.62'
    }));
    inner.appendChild(svgEl('rect', {
      x: -3.5, y: -r - 6, width: 7, height: 6, rx: 2, fill: '#F0C672'
    }));
    inner.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: r, fill: wish.color,
      stroke: 'rgba(255,255,255,.35)', 'stroke-width': '1.2'
    }));
    inner.appendChild(svgEl('circle', {
      cx: -r * 0.32, cy: -r * 0.34, r: r * 0.24, fill: '#FFFFFF', opacity: '.38'
    }));
    inner.appendChild(svgEl('circle', {
      cx: r * 0.28, cy: r * 0.32, r: r * 0.5, fill: 'none',
      stroke: 'rgba(0,0,0,.12)', 'stroke-width': '1.4'
    }));

    group.appendChild(inner);
    group.addEventListener('animationend', () => {
      if (inner.parentNode) inner.classList.remove('wish-orn');
    }, { once: true });

    return group;
  }

  function buildTreeSnow() {
    if (!treeSnow) return;
    const random = seededRandom(1225);
    for (let i = 0; i < 24; i += 1) {
      const flake = doc.createElement('span');
      flake.className = 'tflake';
      const duration = rand(11, 20);
      flake.style.cssText = `--x:${(8 + random() * 84).toFixed(1)}%;--y:${(-20 + random() * 80).toFixed(1)}%;--s:${(1.4 + random() * 2.6).toFixed(1)}px;--dur:${duration.toFixed(1)}s;--delay:${(-random() * duration).toFixed(1)}s;--dx:${(random() * 40 - 20).toFixed(0)}px`;
      treeSnow.appendChild(flake);
    }
  }

  function describeWishStatus(count) {
    if (count === 0) return '每挂上一个愿望，树就会亮一点。';
    if (count >= 5) return '愿望已满树。圣诞快乐，愿你被温柔的微光围绕。';
    return `已挂上 ${count} 个愿望，再选 ${5 - count} 个，树梢的星星就会亮起来。`;
  }

  function syncWishUI() {
    const count = wishState.size;
    const complete = count === 5;
    if (wishCount) wishCount.textContent = String(count);
    if (wishBar) wishBar.style.width = `${(count / 5) * 100}%`;
    if (wishProgress) wishProgress.setAttribute('aria-valuenow', String(count));
    if (treeStage) {
      treeStage.style.setProperty('--lit', (count / 5).toFixed(2));
      treeStage.classList.toggle('is-complete', complete);
    }
    wishChips.forEach((chip) => chip.setAttribute('aria-pressed', String(wishState.has(chip.dataset.wish))));
    if (wishStatus) wishStatus.textContent = describeWishStatus(count);
    if (wishAll) wishAll.hidden = complete;
    if (wishReset) wishReset.hidden = count === 0;
  }

  function celebrateTree() {
    playChime('complete');
    if (reduceMotion || !treeStage) return;
    const colors = ['#F3D28F', '#E8695A', '#FFF6E4', '#E8B75D', '#79BFA0', '#D95343'];
    for (let i = 0; i < 28; i += 1) {
      const bit = doc.createElement('i');
      bit.className = 'confetti-bit';
      bit.style.cssText = `--x:${rand(8, 92).toFixed(1)}%;--y:${rand(20, 36).toFixed(1)}%;--w:${rand(4, 8).toFixed(1)}px;--h:${rand(7, 13).toFixed(1)}px;--c:${colors[i % colors.length]};--dx:${rand(-90, 90).toFixed(0)}px;--dy:${rand(150, 350).toFixed(0)}px;--rot:${rand(-300, 300).toFixed(0)}deg;--dur:${rand(1.9, 2.9).toFixed(2)}s;--delay:${rand(0, 0.3).toFixed(2)}s;--r:${i % 3 === 0 ? '50%' : '2px'}`;
      treeStage.appendChild(bit);
      window.setTimeout(() => bit.remove(), 3400);
    }
  }

  function persistWishes() {
    storage.write({ wishes: Array.from(wishState) });
  }

  function addWish(id, options) {
    if (wishState.has(id) || !WISHES[id] || !wishOrnaments) return;
    const silent = Boolean(options && options.silent);
    const wasComplete = wishState.size === 5;
    wishState.add(id);
    const ornament = buildOrnament(id);
    wishOrnaments.appendChild(ornament);
    ornamentMap.set(id, ornament);
    syncWishUI();
    if (silent) return;
    persistWishes();
    if (!wasComplete && wishState.size === 5) celebrateTree();
  }

  function removeWish(id) {
    if (!wishState.has(id)) return;
    wishState.delete(id);
    const ornament = ornamentMap.get(id);
    if (ornament) ornament.remove();
    ornamentMap.delete(id);
    syncWishUI();
    persistWishes();
  }

  function resetWishes() {
    fillTimers.forEach((timer) => window.clearTimeout(timer));
    fillTimers = [];
    wishState.clear();
    if (wishOrnaments) wishOrnaments.textContent = '';
    ornamentMap.clear();
    syncWishUI();
    persistWishes();
  }

  if (treeStage && wishOrnaments) {
    buildTreeSnow();
    wishChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const id = chip.dataset.wish;
        if (wishState.has(id)) removeWish(id);
        else addWish(id);
      });
    });

    if (wishAll) {
      wishAll.addEventListener('click', () => {
        fillTimers.forEach((timer) => window.clearTimeout(timer));
        fillTimers = [];
        const missing = Object.keys(WISHES).filter((id) => !wishState.has(id));
        missing.forEach((id, index) => {
          const timer = window.setTimeout(() => addWish(id), reduceMotion ? 0 : index * 150);
          fillTimers.push(timer);
        });
      });
    }

    if (wishReset) wishReset.addEventListener('click', resetWishes);

    // 回访时把上次挂在树上的愿望接回来（不重放音效与彩纸）
    const savedWishes = storage.read().wishes;
    const restorable = Array.isArray(savedWishes)
      ? savedWishes.filter((id) => WISHES[id] && !wishState.has(id))
      : [];
    restorable.forEach((id) => addWish(id, { silent: true }));
    if (restorable.length) showToast('已把上次的愿望接回树上了。', 2400);

    syncWishUI();
  }

  /* ------------------------------------------------------------
     Greeting card maker
  ------------------------------------------------------------ */
  const cardForm = $('#cardForm');
  const greetingCard = $('#greetingCard');
  const toInput = $('#toInput');
  const fromInput = $('#fromInput');
  const messageInput = $('#messageInput');
  const msgCount = $('#msgCount');
  const cardTo = $('#cardTo');
  const cardFrom = $('#cardFrom');
  const cardMessage = $('#cardMessage');
  const themeOptions = $$('.theme-option');
  const sealBtn = $('#sealBtn');
  const sealBtnLabel = $('#sealBtnLabel');
  const saveCardBtn = $('#saveCardBtn');
  const saveCardLabel = $('#saveCardLabel');
  const presetBtn = $('#presetBtn');

  const BLESSING_PRESETS = [
    '愿今年的圣诞，有人与你立黄昏，有人问你粥可温。',
    '平安夜吃一颗苹果，往后的日子都平平安安、亮亮堂堂。',
    '愿你想念的人，正好也在想念你。圣诞快乐。',
    '把这一年的辛苦都留在雪里，明年只带着光往前走。',
    '愿你有热汤、有暖灯、有好梦，还有一个愿意陪你过冬的人。'
  ];

  const CARD_THEMES = {
    pine: {
      name: '松林夜',
      bg: ['#134436', '#08251E'],
      ink: '#FBF4E4', muted: 'rgba(251,244,228,.68)', accent: '#F0C672',
      line: 'rgba(240,198,114,.42)', seal: '#C74636', sealInk: '#FFF4E0',
      halo: 'rgba(243,201,111,.16)', moon: '#F3C96F', star: '#F3C96F',
      tree: '#1E5E49', tree2: '#2A755C', snow: '#F6ECDA'
    },
    snow: {
      name: '初雪白',
      bg: ['#FCF7EC', '#EFE2CB'],
      ink: '#163A30', muted: 'rgba(22,58,48,.62)', accent: '#B5382B',
      line: 'rgba(181,56,43,.34)', seal: '#B5382B', sealInk: '#FFF4E0',
      halo: 'rgba(239,195,106,.26)', moon: '#E9B85A', star: '#C5483A',
      tree: '#1F5B46', tree2: '#3A8066', snow: '#FFFFFF'
    },
    berry: {
      name: '烛光红',
      bg: ['#7C2229', '#47121A'],
      ink: '#FFF4E0', muted: 'rgba(255,244,224,.72)', accent: '#F4D18D',
      line: 'rgba(244,209,141,.42)', seal: '#F0C672', sealInk: '#5D1A20',
      halo: 'rgba(255,230,180,.14)', moon: '#F4D18D', star: '#F4D18D',
      tree: '#8F3238', tree2: '#A9464A', snow: '#F8E8D2'
    }
  };

  let activeTheme = 'pine';
  let isSealed = false;
  let isExporting = false;

  function getCardContent() {
    return {
      to: (toInput && toInput.value.trim()) || '想念的人',
      from: (fromInput && fromInput.value.trim()) || '你的名字',
      message: messageInput ? messageInput.value.trim() : ''
    };
  }

  function persistCard() {
    storage.write({
      card: {
        to: toInput ? toInput.value : '',
        from: fromInput ? fromInput.value : '',
        message: messageInput ? messageInput.value : '',
        theme: activeTheme
      }
    });
  }

  function updateCardLive() {
    if (!greetingCard) return;
    const content = getCardContent();
    const rawMessage = messageInput ? messageInput.value : '';
    if (cardTo) cardTo.textContent = content.to;
    if (cardFrom) cardFrom.textContent = content.from;
    if (cardMessage) {
      cardMessage.textContent = content.message || '在这里写下你的圣诞祝福…';
      cardMessage.classList.toggle('is-empty', !content.message);
      cardMessage.classList.toggle('is-long', content.message.length > 34 && content.message.length <= 48);
      cardMessage.classList.toggle('is-xlong', content.message.length > 48);
    }
    if (msgCount) msgCount.textContent = `${rawMessage.length} / 64`;
    if (messageInput) messageInput.removeAttribute('aria-invalid');
  }

  function unsealCard() {
    if (!greetingCard || !isSealed) return;
    isSealed = false;
    greetingCard.classList.remove('is-sealed');
    if (sealBtn) {
      sealBtn.classList.remove('is-sealed');
      sealBtn.setAttribute('aria-pressed', 'false');
    }
    if (sealBtnLabel) sealBtnLabel.textContent = '盖上火漆印';
  }

  function setTheme(theme) {
    if (!CARD_THEMES[theme] || !greetingCard) return;
    activeTheme = theme;
    greetingCard.classList.remove('theme-pine', 'theme-snow', 'theme-berry');
    greetingCard.classList.add(`theme-${theme}`);
    themeOptions.forEach((option) => {
      const active = option.dataset.theme === theme;
      option.classList.toggle('is-active', active);
      option.setAttribute('aria-pressed', String(active));
    });
    persistCard();
    unsealCard();
  }

  if (greetingCard) {
    // 回访时恢复上次没寄出的草稿（收件人、署名、祝福语与底色）
    const savedCard = storage.read().card;
    if (savedCard && typeof savedCard === 'object') {
      if (toInput && typeof savedCard.to === 'string') toInput.value = savedCard.to.slice(0, 12);
      if (fromInput && typeof savedCard.from === 'string') fromInput.value = savedCard.from.slice(0, 12);
      if (messageInput && typeof savedCard.message === 'string') messageInput.value = savedCard.message.slice(0, 64);
      if (CARD_THEMES[savedCard.theme]) setTheme(savedCard.theme);
    }

    updateCardLive();

    [toInput, fromInput, messageInput].forEach((input) => {
      if (!input) return;
      input.addEventListener('input', () => {
        updateCardLive();
        unsealCard();
        persistCard();
      });
    });

    themeOptions.forEach((option) => {
      option.addEventListener('click', () => setTheme(option.dataset.theme));
    });

    if (presetBtn && messageInput) {
      presetBtn.addEventListener('click', () => {
        const current = messageInput.value.trim();
        const index = BLESSING_PRESETS.indexOf(current);
        messageInput.value = BLESSING_PRESETS[(index + 1) % BLESSING_PRESETS.length];
        messageInput.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }

    if (sealBtn) {
      sealBtn.addEventListener('click', () => {
        const content = getCardContent();
        if (!content.message) {
          if (messageInput) {
            messageInput.focus();
            messageInput.setAttribute('aria-invalid', 'true');
          }
          showToast('先写一句祝福吧，哪怕只有四个字。');
          return;
        }
        if (isSealed) {
          unsealCard();
          return;
        }
        isSealed = true;
        greetingCard.classList.remove('is-sealed');
        void greetingCard.offsetWidth;
        greetingCard.classList.add('is-sealed');
        sealBtn.classList.add('is-sealed');
        sealBtn.setAttribute('aria-pressed', 'true');
        if (sealBtnLabel) sealBtnLabel.textContent = '火漆印已盖好';
        playChime('stamp');
        showToast('火漆印已盖好，这份心意封存完成。');
      });
    }

    if (cardForm) {
      cardForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const content = getCardContent();
        if (!content.message) {
          if (messageInput) {
            messageInput.focus();
            messageInput.setAttribute('aria-invalid', 'true');
          }
          showToast('先写一句祝福吧，哪怕只有四个字。');
          return;
        }
        await exportCardImage(content);
      });
    }
  }

  async function ensureCanvasFonts() {
    if (!doc.fonts || !doc.fonts.load) return;
    try {
      await Promise.all([
        doc.fonts.load('700 62px "Noto Serif SC"', '愿圣诞快乐被爱'),
        doc.fonts.load('600 34px "Noto Serif SC"', '亲爱的想念的人'),
        doc.fonts.load('500 34px "Noto Serif SC"', '你的名字'),
        doc.fonts.load('600 22px "Outfit"', 'MERRY CHRISTMAS'),
        doc.fonts.ready
      ]);
    } catch (error) {
      // Fallback fonts still render correctly on the canvas
    }
  }

  function setLetterSpacing(ctx, value) {
    if ('letterSpacing' in ctx) ctx.letterSpacing = value;
  }

  function drawFourPointStar(ctx, cx, cy, radius, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.quadraticCurveTo(radius * 0.16, -radius * 0.16, radius, 0);
    ctx.quadraticCurveTo(radius * 0.16, radius * 0.16, 0, radius);
    ctx.quadraticCurveTo(-radius * 0.16, radius * 0.16, -radius, 0);
    ctx.quadraticCurveTo(-radius * 0.16, -radius * 0.16, 0, -radius);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawFivePointStar(ctx, cx, cy, outer, inner, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawExportPine(ctx, cx, top, width, height, layers, color, snowColor) {
    for (let i = 0; i < layers; i += 1) {
      const y0 = top + (height * 0.58 * i) / layers;
      const y1 = Math.min(top + height, top + (height * (i + 1.22)) / layers);
      const half = width * 0.5 * (0.62 + (0.38 * (i + 1)) / layers);
      const tierHeight = y1 - y0;

      ctx.beginPath();
      ctx.moveTo(cx, y0);
      ctx.lineTo(cx + half, y1);
      ctx.lineTo(cx - half, y1);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // snow cap
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(cx, y0);
      ctx.lineTo(cx + half * 0.25, y0 + tierHeight * 0.28);
      ctx.quadraticCurveTo(cx + half * 0.07, y0 + tierHeight * 0.34, cx, y0 + tierHeight * 0.24);
      ctx.quadraticCurveTo(cx - half * 0.07, y0 + tierHeight * 0.34, cx - half * 0.25, y0 + tierHeight * 0.28);
      ctx.closePath();
      ctx.fillStyle = snowColor;
      ctx.fill();
      ctx.restore();
    }
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const paragraphs = String(text).split(/\r?\n/);
    const noLineStart = '，。！？、；：）》」』…,.!?;:)';
    const lines = [];
    paragraphs.forEach((paragraph) => {
      if (!paragraph.length) {
        lines.push('');
        return;
      }
      let line = '';
      Array.from(paragraph).forEach((char) => {
        const test = line + char;
        if (line && ctx.measureText(test).width > maxWidth && noLineStart.indexOf(char) === -1) {
          lines.push(line);
          line = char;
        } else {
          line = test;
        }
      });
      if (line) lines.push(line);
    });
    return lines;
  }

  function buildCardCanvas(content, themeKey) {
    const canvas = doc.createElement('canvas');
    const W = 1200;
    const H = 900;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const theme = CARD_THEMES[themeKey] || CARD_THEMES.pine;

    // Background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, theme.bg[0]);
    bg.addColorStop(1, theme.bg[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft paper grain
    const random = seededRandom(2512);
    for (let i = 0; i < 90; i += 1) {
      ctx.beginPath();
      const gx = random() * W;
      const gy = random() * H;
      ctx.arc(gx, gy, random() * 1.4 + 0.4, 0, Math.PI * 2);
      ctx.fillStyle = theme.ink === '#163A30' ? 'rgba(90,64,36,.06)' : 'rgba(255,255,255,.055)';
      ctx.fill();
    }

    // Halo
    const halo = ctx.createRadialGradient(1040, 500, 20, 1040, 500, 260);
    halo.addColorStop(0, theme.halo);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(720, 180, 480, 640);

    // Scattered stars
    drawFourPointStar(ctx, 900, 190, 12, theme.star);
    drawFourPointStar(ctx, 1160, 500, 9, theme.star);
    drawFourPointStar(ctx, 758, 420, 7, theme.star);
    ctx.save();
    ctx.fillStyle = theme.star;
    ctx.globalAlpha = 0.65;
    [[830, 270, 2.6], [1120, 200, 2.2], [972, 330, 2], [1170, 620, 2.4], [780, 540, 2]].forEach((dot) => {
      ctx.beginPath();
      ctx.arc(dot[0], dot[1], dot[2], 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Crescent moon
    ctx.save();
    ctx.translate(1100, 300);
    ctx.scale(1.02, 1.02);
    ctx.fillStyle = theme.moon;
    ctx.fill(new Path2D('M-12 -50 A52 52 0 1 0 21 47 A43 43 0 1 1 -12 -50 Z'));
    ctx.restore();

    // Trees
    drawExportPine(ctx, 888, 545, 200, 250, 3, theme.tree2, theme.snow);
    drawExportPine(ctx, 1042, 388, 360, 392, 4, theme.tree, theme.snow);
    drawFourPointStar(ctx, 1042, 384, 15, theme.star);

    // Tree ornaments
    [[995, 520, 8, theme.accent], [1082, 592, 9, theme.seal], [1004, 640, 7, theme.snow], [1100, 690, 8, theme.accent], [962, 708, 7, theme.accent], [888, 670, 6, theme.seal]].forEach((o) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(o[0], o[1], o[2], 0, Math.PI * 2);
      ctx.fillStyle = o[3];
      ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(o[0] - o[2] * 0.3, o[1] - o[2] * 0.3, o[2] * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
    });

    // Snow drift foreground
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(760, 900);
    ctx.lineTo(760, 808);
    ctx.bezierCurveTo(848, 754, 934, 824, 1028, 794);
    ctx.bezierCurveTo(1108, 770, 1158, 804, 1220, 778);
    ctx.lineTo(1220, 900);
    ctx.closePath();
    ctx.globalAlpha = 0.93;
    ctx.fillStyle = theme.snow;
    ctx.fill();
    ctx.restore();

    // Frame
    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 44, W - 88, H - 88);
    ctx.lineWidth = 1;
    ctx.strokeRect(61, 61, W - 122, H - 122);

    // Overline
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accent;
    ctx.font = '600 22px "Outfit", "Avenir Next", sans-serif';
    setLetterSpacing(ctx, '3.5px');
    ctx.fillText('MERRY CHRISTMAS · 2026', 96, 128);

    ctx.fillStyle = theme.muted;
    ctx.font = '500 17px "Outfit", "Avenir Next", sans-serif';
    ctx.textAlign = 'right';
    setLetterSpacing(ctx, '2px');
    ctx.fillText('DEC 25', 1104, 128);
    setLetterSpacing(ctx, '0px');

    // To
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accent;
    ctx.font = '600 32px "Noto Serif SC", "Songti SC", "SimSun", serif';
    setLetterSpacing(ctx, '0.5px');
    ctx.fillText(`亲爱的 ${content.to.replace(/\s+/g, ' ')}：`, 96, 220);

    // Message
    const message = content.message.replace(/\r/g, '');
    const length = Array.from(message.replace(/\n/g, '')).length;
    const fontSize = length <= 24 ? 62 : length <= 40 ? 54 : 46;
    const lineHeight = Math.round(fontSize * 1.6);
    ctx.fillStyle = theme.ink;
    ctx.font = `700 ${fontSize}px "Noto Serif SC", "Songti SC", "SimSun", serif`;
    setLetterSpacing(ctx, '0.5px');
    const lines = wrapCanvasText(ctx, message, 710);
    let baseline = 310;
    lines.forEach((line) => {
      ctx.fillText(line, 96, baseline);
      baseline += lineHeight;
    });

    // Signature
    setLetterSpacing(ctx, '0px');
    ctx.fillStyle = theme.muted;
    ctx.font = '500 32px "Noto Serif SC", "Songti SC", "SimSun", serif';
    ctx.fillText(`—— ${content.from.replace(/\s+/g, ' ')}`, 96, 808);

    // Footer mark
    ctx.fillStyle = theme.muted;
    ctx.globalAlpha = 0.62;
    ctx.font = '500 15px "Outfit", "Noto Sans SC", sans-serif';
    setLetterSpacing(ctx, '2.5px');
    ctx.fillText('LUMIÈRE NOËL · 微光圣诞', 96, 846);
    ctx.globalAlpha = 1;
    setLetterSpacing(ctx, '0px');

    // Wax seal
    ctx.save();
    ctx.translate(1050, 758);
    ctx.beginPath();
    const points = 30;
    for (let i = 0; i < points; i += 1) {
      const angle = (i / points) * Math.PI * 2;
      const radius = 61 + (i % 2 === 0 ? 3.2 : -2.4) + Math.sin(i * 2.1) * 1.4;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = theme.seal;
    ctx.shadowColor = 'rgba(0,0,0,.32)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 9;
    ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.strokeStyle = theme.sealInk;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 47, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    drawFivePointStar(ctx, 0, -8, 21, 9.2, theme.sealInk);
    ctx.fillStyle = theme.sealInk;
    ctx.textAlign = 'center';
    ctx.font = '600 9.5px "Outfit", "Avenir Next", sans-serif';
    setLetterSpacing(ctx, '2.2px');
    ctx.fillText('WITH LOVE', 2, 30);
    setLetterSpacing(ctx, '0px');
    ctx.restore();

    return canvas;
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Empty image'))), 'image/png');
      } else {
        try {
          const dataUrl = canvas.toDataURL('image/png');
          const parts = dataUrl.split(',');
          const byteString = window.atob(parts[1]);
          const array = new Uint8Array(byteString.length);
          for (let i = 0; i < byteString.length; i += 1) array[i] = byteString.charCodeAt(i);
          resolve(new Blob([array], { type: 'image/png' }));
        } catch (error) {
          reject(error);
        }
      }
    });
  }

  async function exportCardImage(content) {
    if (isExporting) return;
    isExporting = true;
    if (saveCardBtn) saveCardBtn.disabled = true;
    if (saveCardLabel) saveCardLabel.textContent = '正在保存…';
    try {
      await ensureCanvasFonts();
      const canvas = buildCardCanvas(content, activeTheme);
      const blob = await canvasToBlob(canvas);
      const url = URL.createObjectURL(blob);
      const safeName = content.to.replace(/[\\/:*?"<>|]/g, '').slice(0, 10) || '你';
      const link = doc.createElement('a');
      link.href = url;
      link.download = `微光圣诞贺卡-${CARD_THEMES[activeTheme].name}-给${safeName}.png`;
      link.rel = 'noopener';
      doc.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast('贺卡已保存，愿它抵达你想念的人。', 3200);
    } catch (error) {
      showToast('保存时遇到一点问题，可以再试一次，或直接截图收藏这张贺卡。', 3600);
    } finally {
      isExporting = false;
      if (saveCardBtn) saveCardBtn.disabled = false;
      if (saveCardLabel) saveCardLabel.textContent = '保存这张贺卡';
    }
  }

  /* ------------------------------------------------------------
     Fireside radio (Web Audio ambience)
  ------------------------------------------------------------ */
  const soundConsole = $('#soundConsole');
  const playBtn = $('#playBtn');
  const consoleTitle = $('#consoleTitle');
  const layerBtns = $$('.layer[data-layer]');
  const volumeSlider = $('#volumeSlider');
  const volumeText = $('#volumeText');
  const waveform = $('#waveform');
  const hearth = $('#hearth');

  const ambience = {
    built: false,
    master: null,
    gains: { fire: null, wind: null, music: null },
    noise: null,
    crackleTimer: 0,
    musicTimer: 0,
    melodyIndex: 0,
    nextNoteTime: 0
  };

  const audioLayers = { fire: true, wind: true, music: true };
  let isPlaying = false;
  let currentVolume = 55;

  // "Silent Night" melody, phrased for a slow music box
  const MUSIC_BOX_MELODY = [
    [392.00, 1.5], [440.00, 0.5], [392.00, 1.0], [329.63, 2.0],
    [392.00, 1.5], [440.00, 0.5], [392.00, 1.0], [329.63, 2.0],
    [587.33, 1.5], [587.33, 0.5], [493.88, 1.0], [523.25, 2.0],
    [523.25, 1.5], [392.00, 0.5], [440.00, 1.0], [392.00, 1.5], [329.63, 1.5],
    [392.00, 1.5], [440.00, 0.5], [392.00, 1.0], [329.63, 2.0],
    [587.33, 1.5], [587.33, 0.5], [493.88, 1.0], [523.25, 2.0],
    [523.25, 1.5], [392.00, 0.5], [440.00, 1.0], [392.00, 1.5], [329.63, 1.5],
    [587.33, 1.5], [587.33, 0.5], [493.88, 1.0], [523.25, 2.0],
    [523.25, 1.5], [392.00, 0.5], [440.00, 1.0], [392.00, 1.5], [329.63, 1.5],
    [261.63, 1.0], [293.66, 1.0], [329.63, 1.5], [392.00, 0.5], [329.63, 2.0]
  ];
  const MUSIC_BOX_BEAT = 0.34;

  function buildWaveform() {
    if (!waveform) return;
    for (let i = 0; i < 24; i += 1) {
      const bar = doc.createElement('span');
      const height = clamp(24 + Math.abs(Math.sin(i * 0.82 + 0.9)) * 56 + (i % 4) * 3, 18, 96);
      const duration = (0.62 + (i % 5) * 0.11).toFixed(2);
      const delay = (-(i * 0.073)).toFixed(2);
      bar.style.cssText = `--h:${height.toFixed(0)};--dur:${duration}s;--delay:${delay}s`;
      waveform.appendChild(bar);
    }
  }

  function buildAmbience() {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ambience.built) return true;

    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    ambience.master = master;

    // Shared 3s brown-ish noise buffer
    const bufferLength = Math.floor(ctx.sampleRate * 3);
    const noise = ctx.createBuffer(1, bufferLength, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferLength; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = clamp(last * 3.4 + white * 0.12, -1, 1);
    }
    ambience.noise = noise;

    // Fire: low rumble + random crackles
    const fireGain = ctx.createGain();
    fireGain.gain.value = 0.0001;
    fireGain.connect(master);
    ambience.gains.fire = fireGain;

    const fireSource = ctx.createBufferSource();
    fireSource.buffer = noise;
    fireSource.loop = true;
    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 520;
    fireFilter.Q.value = 0.6;
    const fireLevel = ctx.createGain();
    fireLevel.gain.value = 0.55;
    fireSource.connect(fireFilter);
    fireFilter.connect(fireLevel);
    fireLevel.connect(fireGain);
    fireSource.start();

    // Wind: moving band-passed noise with two slow LFOs
    const windGain = ctx.createGain();
    windGain.gain.value = 0.0001;
    windGain.connect(master);
    ambience.gains.wind = windGain;

    const windSource = ctx.createBufferSource();
    windSource.buffer = noise;
    windSource.loop = true;
    windSource.playbackRate.value = 0.72;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 360;
    windFilter.Q.value = 0.8;
    const windLevel = ctx.createGain();
    windLevel.gain.value = 0.4;
    windSource.connect(windFilter);
    windFilter.connect(windLevel);
    windLevel.connect(windGain);
    windSource.start();

    const lfoPitch = ctx.createOscillator();
    lfoPitch.type = 'sine';
    lfoPitch.frequency.value = 0.09;
    const lfoPitchGain = ctx.createGain();
    lfoPitchGain.gain.value = 165;
    lfoPitch.connect(lfoPitchGain);
    lfoPitchGain.connect(windFilter.frequency);
    lfoPitch.start();

    const lfoAmp = ctx.createOscillator();
    lfoAmp.type = 'sine';
    lfoAmp.frequency.value = 0.14;
    const lfoAmpGain = ctx.createGain();
    lfoAmpGain.gain.value = 0.14;
    lfoAmp.connect(lfoAmpGain);
    lfoAmpGain.connect(windLevel.gain);
    lfoAmp.start();

    // Music box bus
    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.0001;
    musicGain.connect(master);
    ambience.gains.music = musicGain;

    ambience.built = true;
    return true;
  }

  function applyAmbienceMix() {
    if (!ambience.built || !audioCtx) return;
    const now = audioCtx.currentTime;
    const masterTarget = isPlaying ? Math.max(0.0001, currentVolume / 100 * 0.85) : 0.0001;
    ambience.master.gain.cancelScheduledValues(now);
    ambience.master.gain.setTargetAtTime(masterTarget, now, 0.08);

    const layerTarget = (key) => {
      if (!isPlaying || !audioLayers[key]) return 0.0001;
      if (key === 'fire') return 0.92;
      if (key === 'wind') return 0.78;
      return 1.15;
    };
    Object.keys(ambience.gains).forEach((key) => {
      const gain = ambience.gains[key];
      if (!gain) return;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(layerTarget(key), now, 0.1);
    });
  }

  function crackleBurst(delay) {
    if (!ambience.built || !audioCtx || !isPlaying || !audioLayers.fire) return;
    const ctx = audioCtx;
    const start = ctx.currentTime + (delay || 0.015);
    const duration = rand(0.012, 0.08);
    const source = ctx.createBufferSource();
    source.buffer = ambience.noise;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = rand(850, 3400);
    bandpass.Q.value = rand(1.4, 4.2);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(rand(0.14, 0.34), start + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ambience.gains.fire);
    const offset = rand(0.05, 2.75);
    source.start(start, offset, duration + 0.04);
    source.stop(start + duration + 0.06);
  }

  function crackleTick() {
    if (!ambience.built || !audioCtx || !isPlaying || !audioLayers.fire) return;
    if (Math.random() < 0.82) {
      crackleBurst(0.01);
      if (Math.random() < 0.24) crackleBurst(0.07);
    }
  }

  function playMusicBoxNote(frequency, start, beats) {
    if (!audioCtx || !ambience.built || !audioLayers.music) return;
    const ctx = audioCtx;
    const ring = Math.max(1.0, beats * MUSIC_BOX_BEAT * 1.9);
    const fundamental = ctx.createOscillator();
    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(frequency, start);
    const shimmer = ctx.createOscillator();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(frequency * 2, start);

    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.0001, start);
    noteGain.gain.exponentialRampToValueAtTime(0.17, start + 0.012);
    noteGain.gain.exponentialRampToValueAtTime(0.055, start + Math.min(0.35, ring * 0.35));
    noteGain.gain.exponentialRampToValueAtTime(0.0001, start + ring);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.0001, start);
    overtoneGain.gain.exponentialRampToValueAtTime(0.035, start + 0.008);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.5, ring * 0.5));

    fundamental.connect(noteGain);
    shimmer.connect(overtoneGain);
    overtoneGain.connect(noteGain);
    noteGain.connect(ambience.gains.music);

    fundamental.start(start);
    shimmer.start(start);
    fundamental.stop(start + ring + 0.06);
    shimmer.stop(start + ring + 0.06);
  }

  function scheduleMusic() {
    if (!ambience.built || !audioCtx || !isPlaying || !audioLayers.music) return;
    const ctx = audioCtx;
    if (ambience.nextNoteTime < ctx.currentTime) ambience.nextNoteTime = ctx.currentTime + 0.08;
    while (ambience.nextNoteTime < ctx.currentTime + 0.5) {
      const note = MUSIC_BOX_MELODY[ambience.melodyIndex % MUSIC_BOX_MELODY.length];
      playMusicBoxNote(note[0], ambience.nextNoteTime, note[1]);
      ambience.nextNoteTime += note[1] * MUSIC_BOX_BEAT;
      ambience.melodyIndex = (ambience.melodyIndex + 1) % MUSIC_BOX_MELODY.length;
    }
  }

  function startAmbienceTimers() {
    if (!ambience.crackleTimer) ambience.crackleTimer = window.setInterval(crackleTick, 150);
    if (!ambience.musicTimer) ambience.musicTimer = window.setInterval(scheduleMusic, 95);
  }

  function describeLayers() {
    const names = [];
    if (audioLayers.fire) names.push('炉火');
    if (audioLayers.wind) names.push('风雪');
    if (audioLayers.music) names.push('八音盒');
    if (!names.length) return '一片安静的雪夜';
    if (names.length === 3) return '炉火、风雪与八音盒';
    return names.join('、');
  }

  function updateAudioUI() {
    if (soundConsole) soundConsole.classList.toggle('is-playing', isPlaying);
    if (hearth) hearth.classList.toggle('is-playing', isPlaying);
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(isPlaying));
      playBtn.setAttribute('aria-label', isPlaying ? '暂停壁炉的声音' : '播放壁炉的声音');
    }
    if (consoleTitle) consoleTitle.textContent = describeLayers();
    layerBtns.forEach((button) => {
      const key = button.dataset.layer;
      button.setAttribute('aria-pressed', String(Boolean(audioLayers[key])));
    });
  }

  async function toggleAmbience() {
    const ctx = getAudioContext();
    if (!ctx) {
      showToast('这个浏览器暂时不支持环境音，不过炉火还是会继续跳动。');
      return;
    }
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (error) { /* ignore */ }
    }
    if (!buildAmbience()) {
      showToast('这个浏览器暂时不支持环境音，不过炉火还是会继续跳动。');
      return;
    }

    if (!isPlaying) {
      if (!audioLayers.fire && !audioLayers.wind && !audioLayers.music) {
        showToast('至少留一种声音陪着今晚吧。');
        return;
      }
      isPlaying = true;
      ambience.nextNoteTime = 0;
      startAmbienceTimers();
      applyAmbienceMix();
    } else {
      isPlaying = false;
      applyAmbienceMix();
    }
    updateAudioUI();
  }

  function updateVolumeUI() {
    const value = Math.round(currentVolume);
    if (volumeText) volumeText.textContent = `${value}%`;
    if (volumeSlider) {
      volumeSlider.style.setProperty('--fill', `${value}%`);
      volumeSlider.setAttribute('aria-valuetext', `音量 ${value}%`);
    }
  }

  if (soundConsole && playBtn) {
    buildWaveform();
    updateAudioUI();
    updateVolumeUI();

    playBtn.addEventListener('click', toggleAmbience);

    layerBtns.forEach((button) => {
      button.addEventListener('click', () => {
        const key = button.dataset.layer;
        if (!(key in audioLayers)) return;
        audioLayers[key] = !audioLayers[key];

        if (!audioLayers.fire && !audioLayers.wind && !audioLayers.music) {
          if (isPlaying) {
            isPlaying = false;
            if (audioCtx && ambience.built) applyAmbienceMix();
          }
          showToast('声音都关掉了，先让今晚安静一会儿。');
        } else if (isPlaying) {
          applyAmbienceMix();
        }
        updateAudioUI();
      });
    });

    if (volumeSlider) {
      currentVolume = Number(volumeSlider.value) || 55;
      volumeSlider.addEventListener('input', () => {
        currentVolume = clamp(Number(volumeSlider.value) || 0, 0, 100);
        updateVolumeUI();
        if (ambience.built) applyAmbienceMix();
      });
    }

    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden && isPlaying) {
        isPlaying = false;
        if (audioCtx && ambience.built) applyAmbienceMix();
        updateAudioUI();
      }
    });
  }

  /* ------------------------------------------------------------
     Footer share
  ------------------------------------------------------------ */
  const shareBtn = $('#shareBtn');
  const shareLabel = $('#shareLabel');
  const coarsePointer = window.matchMedia('(pointer: coarse)');
  if (shareBtn) {
    // 触屏设备优先唤起居中的系统分享面板；桌面端保持一键复制链接
    if (shareLabel && coarsePointer.matches) shareLabel.textContent = '分享这束微光';
    shareBtn.addEventListener('click', async () => {
      const shareUrl = window.location.href;
      if (coarsePointer.matches && typeof navigator.share === 'function') {
        try {
          await navigator.share({ title: doc.title, text: '把今晚，点亮成圣诞。', url: shareUrl });
          showToast('谢谢你把这一束微光分享出去。');
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(shareUrl);
        } else {
          const helper = doc.createElement('textarea');
          helper.value = shareUrl;
          helper.setAttribute('readonly', '');
          helper.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          doc.body.appendChild(helper);
          helper.select();
          const ok = doc.execCommand('copy');
          helper.remove();
          if (!ok) throw new Error('copy failed');
        }
        showToast('链接已复制，去分享这束微光吧。');
      } catch (error) {
        showToast('复制没有成功，可以手动复制浏览器地址栏里的链接。');
      }
    });
  }

  /* ------------------------------------------------------------
     Small nicety: keep first paint of inputs in sync
  ------------------------------------------------------------ */
  const initialMessage = messageInput ? messageInput.value : '';
  if (msgCount) msgCount.textContent = `${initialMessage.length} / 64`;
})();
