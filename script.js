/* =====================================================================
   Happy 18th Birthday, Sandhiya — script
   Sections: asset preloading, ambient particles, the surprise reveal,
   music controls, the four interactive surprises, confetti, and a
   small scroll-reveal observer.
===================================================================== */
(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  /* ---------------------------------------------------------------- */
  /* Element references                                                 */
  /* ---------------------------------------------------------------- */
  const loadingScreen   = document.getElementById('loading-screen');
  const welcomeScreen   = document.getElementById('welcome-screen');
  const mainExperience  = document.getElementById('main-experience');

  const progressFill    = document.getElementById('progress-fill');
  const progressPercent = document.getElementById('progress-percent');
  const loadingError    = document.getElementById('loading-error');
  const retryBtn        = document.getElementById('retry-btn');

  const openBtn         = document.getElementById('open-surprise-btn');
  const welcomeDecor    = document.getElementById('welcome-decor');
  const loadingParticles = document.getElementById('loading-particles');
  const heroDecor       = document.getElementById('hero-decor');
  const finalDecor      = document.getElementById('final-decor');

  const musicEl         = document.getElementById('bday-music');
  const musicToggle     = document.getElementById('music-toggle');

  const heartsField     = document.getElementById('hearts-field');
  const wishBtn         = document.getElementById('wish-btn');
  const wishReveal      = document.getElementById('wish-reveal');
  const giftBox         = document.getElementById('gift-box');
  const giftReveal      = document.getElementById('gift-reveal');
  const celebrateBtn    = document.getElementById('celebrate-btn');

  const confettiCanvas  = document.getElementById('confetti-canvas');
  const ctx             = confettiCanvas.getContext('2d');

  const ASSETS = {
    image: 'assets/sandhiya.jpg',
    audio: 'assets/music.mp3'
  };

  let musicAvailable = true;
  let confettiPieces = [];
  let confettiRAF = null;

  /* ---------------------------------------------------------------- */
  /* Ambient particles (loading screen, welcome screen, hero, final)   */
  /* ---------------------------------------------------------------- */
  function spawnAmbientParticles(container, count) {
    if (!container) return;
    const symbols = ['\u2764', '\u2606', '\u2727', '\u2728'];
    const total = prefersReducedMotion ? Math.min(6, count) : count;

    for (let i = 0; i < total; i++) {
      const span = document.createElement('span');
      const isStar = Math.random() > 0.55;
      span.className = 'particle' + (isStar ? ' is-star' : '');
      span.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      span.style.setProperty('--size', (10 + Math.random() * 14) + 'px');
      span.style.setProperty('--dur', (7 + Math.random() * 8) + 's');
      span.style.setProperty('--delay', (Math.random() * 8) + 's');
      span.style.setProperty('--drift', (Math.random() * 60 - 30) + 'px');
      span.style.left = Math.random() * 100 + '%';
      container.appendChild(span);
    }
  }

  spawnAmbientParticles(loadingParticles, 22);
  spawnAmbientParticles(heroDecor, 14);
  spawnAmbientParticles(finalDecor, 12);

  /* ---------------------------------------------------------------- */
  /* Asset preloading                                                   */
  /* ---------------------------------------------------------------- */
  const progress = { image: 0, audio: 0 };

  function updateProgressUI() {
    const pct = Math.round(((progress.image + progress.audio) / 2) * 100);
    progressFill.style.width = pct + '%';
    progressPercent.textContent = pct + '%';
  }

  function setProgress(key, value) {
    progress[key] = value;
    updateProgressUI();
  }

  function loadImageAsset(src) {
    return new Promise((resolve) => {
      const img = new Image();
      let settled = false;

      img.addEventListener('load', () => {
        if (settled) return;
        settled = true;
        setProgress('image', 1);
        resolve({ ok: true });
      });

      img.addEventListener('error', () => {
        if (settled) return;
        settled = true;
        setProgress('image', 1);
        resolve({ ok: false });
      });

      img.src = src;

      // Cached images can report complete immediately.
      if (img.complete && img.naturalWidth > 0) {
        settled = true;
        setProgress('image', 1);
        resolve({ ok: true });
      }
    });
  }

  function loadAudioAsset(audio, src) {
    return new Promise((resolve) => {
      let settled = false;

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(fallbackTimer);
        setProgress('audio', 1);
        resolve({ ok });
      };

      audio.addEventListener('canplaythrough', () => finish(true), { once: true });
      audio.addEventListener('loadeddata', () => finish(true), { once: true });
      audio.addEventListener('error', () => finish(false), { once: true });
      audio.addEventListener('progress', () => {
        if (!settled) setProgress('audio', 0.6);
      });

      // Some mobile browsers refuse to buffer audio before a user gesture
      // exists on the page. Don't let that hang the loading screen forever —
      // playback is still attempted later, on the surprise-button click,
      // which is itself a genuine user gesture.
      const fallbackTimer = setTimeout(() => finish(true), 6000);

      // Preload the real <audio> element (not a throwaway copy) so that
      // musicEl.play() on the surprise button is instant rather than
      // re-fetching the file from scratch.
      audio.preload = 'auto';
      audio.src = src;
      audio.load();
    });
  }

  function resetProgress() {
    progress.image = 0;
    progress.audio = 0;
    updateProgressUI();
  }

  function showLoadingError() {
    loadingError.hidden = false;
  }

  function hideLoadingError() {
    loadingError.hidden = true;
  }

  async function loadAssets() {
    hideLoadingError();
    resetProgress();

    const [imageResult, audioResult] = await Promise.all([
      loadImageAsset(ASSETS.image),
      loadAudioAsset(musicEl, ASSETS.audio)
    ]);

    if (!imageResult.ok) {
      showLoadingError();
      return;
    }

    musicAvailable = audioResult.ok;
    if (!musicAvailable) {
      musicToggle.querySelector('.music-status').textContent = 'Music unavailable';
      musicToggle.disabled = true;
    }

    setTimeout(revealWelcomeScreen, 400);
  }

  retryBtn.addEventListener('click', loadAssets);

  /* ---------------------------------------------------------------- */
  /* Screen transitions                                                 */
  /* ---------------------------------------------------------------- */
  function revealWelcomeScreen() {
    loadingScreen.classList.add('is-leaving');
    setTimeout(() => {
      loadingScreen.hidden = true;
      welcomeScreen.hidden = false;
      spawnAmbientParticles(welcomeDecor, 16);
    }, 650);
  }

  function revealMainExperience() {
    welcomeScreen.classList.add('is-leaving');
    setTimeout(() => {
      welcomeScreen.hidden = true;
      mainExperience.hidden = false;
      musicToggle.hidden = false;
      initRevealObserver();
    }, 650);
  }

  /* ---------------------------------------------------------------- */
  /* Floating heart bursts (ambient particles + the hearts-field)      */
  /* ---------------------------------------------------------------- */
  function spawnHeartBurst(container, x, y, count) {
    for (let i = 0; i < count; i++) {
      const heart = document.createElement('span');
      heart.className = 'floating-heart';
      heart.textContent = Math.random() > 0.5 ? '\u2764' : '\uD83D\uDC97';
      heart.style.left = x + 'px';
      heart.style.top = y + 'px';
      heart.style.fontSize = (16 + Math.random() * 14) + 'px';
      heart.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px');
      container.appendChild(heart);
      heart.addEventListener('animationend', () => heart.remove());
    }
  }

  /* ---------------------------------------------------------------- */
  /* Opening the surprise                                               */
  /* ---------------------------------------------------------------- */
  openBtn.addEventListener('click', () => {
    const rect = openBtn.getBoundingClientRect();
    spawnHeartBurst(
      welcomeDecor,
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      prefersReducedMotion ? 3 : 12
    );

    if (musicAvailable) {
      musicEl
        .play()
        .then(() => setMusicState(true))
        .catch(() => setMusicState(false));
    }

    revealMainExperience();
  });

  /* ---------------------------------------------------------------- */
  /* Music toggle                                                       */
  /* ---------------------------------------------------------------- */
  function setMusicState(isPlaying) {
    musicToggle.setAttribute('aria-pressed', String(isPlaying));
    musicToggle.setAttribute('aria-label', isPlaying ? 'Pause music' : 'Play music');
    musicToggle.querySelector('.music-status').textContent = isPlaying ? 'Music on' : 'Music off';
  }

  musicToggle.addEventListener('click', () => {
    if (!musicAvailable) return;
    if (musicEl.paused) {
      musicEl
        .play()
        .then(() => setMusicState(true))
        .catch(() => setMusicState(false));
    } else {
      musicEl.pause();
      setMusicState(false);
    }
  });

  /* ---------------------------------------------------------------- */
  /* Surprise 1 — tap for hearts                                        */
  /* ---------------------------------------------------------------- */
  heartsField.addEventListener('click', (event) => {
    const rect = heartsField.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    spawnHeartBurst(heartsField, x, y, prefersReducedMotion ? 1 : 5);
  });

  heartsField.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const rect = heartsField.getBoundingClientRect();
      spawnHeartBurst(heartsField, rect.width / 2, rect.height / 2, 5);
    }
  });

  /* ---------------------------------------------------------------- */
  /* Surprise 2 — make a wish                                           */
  /* ---------------------------------------------------------------- */
  wishBtn.addEventListener(
    'click',
    () => {
      wishReveal.hidden = false;
      requestAnimationFrame(() => wishReveal.classList.add('is-visible'));
      wishBtn.disabled = true;
    },
    { once: true }
  );

  /* ---------------------------------------------------------------- */
  /* Surprise 3 — the gift box                                          */
  /* ---------------------------------------------------------------- */
  giftBox.addEventListener('click', () => {
    if (giftBox.classList.contains('is-open')) return;
    giftBox.classList.add('is-open');
    giftBox.setAttribute('aria-expanded', 'true');
    giftReveal.hidden = false;
    requestAnimationFrame(() => giftReveal.classList.add('is-visible'));
  });

  /* ---------------------------------------------------------------- */
  /* Surprise 4 — celebration confetti                                  */
  /* ---------------------------------------------------------------- */
  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function drawConfettiHeart(size) {
    const s = size / 2;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(s, -s * 0.6, s * 1.6, s * 0.5, 0, s * 1.5);
    ctx.bezierCurveTo(-s * 1.6, s * 0.5, -s, -s * 0.6, 0, s * 0.3);
    ctx.fill();
  }

  function launchConfetti() {
    const colors = ['#FF6FA5', '#E8458C', '#C9A6F0', '#FFD9EA', '#FFF6FA'];
    const count = prefersReducedMotion ? 24 : 110;
    const duration = prefersReducedMotion ? 1500 : 4200;

    confettiPieces = Array.from({ length: count }, () => ({
      x: Math.random() * confettiCanvas.width,
      y: -20 - Math.random() * confettiCanvas.height * 0.4,
      size: 5 + Math.random() * 6,
      speed: 2 + Math.random() * 3,
      drift: (Math.random() - 0.5) * 2,
      rotation: Math.random() * 360,
      spin: (Math.random() - 0.5) * 8,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: Math.random() > 0.7 ? 'heart' : 'rect'
    }));

    const startedAt = performance.now();

    function tick(now) {
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      const elapsed = now - startedAt;

      confettiPieces.forEach((p) => {
        p.y += p.speed;
        p.x += p.drift;
        p.rotation += p.spin;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;

        if (p.shape === 'heart') {
          drawConfettiHeart(p.size);
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        }
        ctx.restore();
      });

      if (elapsed < duration) {
        confettiRAF = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        confettiRAF = null;
      }
    }

    if (confettiRAF) cancelAnimationFrame(confettiRAF);
    confettiRAF = requestAnimationFrame(tick);
  }

  celebrateBtn.addEventListener('click', launchConfetti);

  /* ---------------------------------------------------------------- */
  /* Scroll reveal (photo + message)                                    */
  /* ---------------------------------------------------------------- */
  function initRevealObserver() {
    const targets = [
      document.querySelector('.photo-frame'),
      document.querySelector('.birthday-message')
    ].filter(Boolean);

    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /* ---------------------------------------------------------------- */
  /* Boot                                                                */
  /* ---------------------------------------------------------------- */
  loadAssets();
})();