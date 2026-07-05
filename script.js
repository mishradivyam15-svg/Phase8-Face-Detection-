/* ══════════════════════════════════════════════════════
   Phase 8 — Face Detection Website
   JavaScript: live webcam face detection + UI
   ══════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  // ───────────────────────────────────────────────
  //  UI: Scroll Reveal
  // ───────────────────────────────────────────────
  const reveals = document.querySelectorAll('.reveal');

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const parent = entry.target.parentElement;
          const siblings = parent ? [...parent.querySelectorAll(':scope > .reveal')] : [];
          const index = siblings.indexOf(entry.target);
          const delay = index >= 0 ? index * 100 : 0;

          setTimeout(() => {
            entry.target.classList.add('visible');
          }, delay);

          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  reveals.forEach((el) => revealObserver.observe(el));

  // ───────────────────────────────────────────────
  //  UI: Navbar scroll effect
  // ───────────────────────────────────────────────
  const nav = document.getElementById('nav');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 60) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  }, { passive: true });

  // ───────────────────────────────────────────────
  //  UI: Mobile Menu
  // ───────────────────────────────────────────────
  const navToggle = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      navToggle.classList.toggle('active');
      mobileMenu.classList.toggle('open');
      document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
    });

    mobileMenu.querySelectorAll('.mobile-menu__link').forEach((link) => {
      link.addEventListener('click', () => {
        navToggle.classList.remove('active');
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  // ───────────────────────────────────────────────
  //  UI: Code Tabs
  // ───────────────────────────────────────────────
  const tabs = document.querySelectorAll('.code-tab');
  const panels = document.querySelectorAll('.code-panel');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      tabs.forEach((t) => t.classList.remove('active'));
      panels.forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      const panel = document.getElementById(`tab-${target}`);
      if (panel) panel.classList.add('active');
    });
  });

  // ───────────────────────────────────────────────
  //  UI: Smooth scroll
  // ───────────────────────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (targetId === '#') return;
      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        const top = targetEl.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

  // ───────────────────────────────────────────────
  //  UI: Active nav link
  // ───────────────────────────────────────────────
  const sections = document.querySelectorAll('section[id], header[id]');
  const navLinks = document.querySelectorAll('.nav__link');

  const linkObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('nav__link--active', link.getAttribute('href') === `#${id}`);
          });
        }
      });
    },
    { threshold: 0.3, rootMargin: '-80px 0px -50% 0px' }
  );

  sections.forEach((section) => linkObserver.observe(section));

  // ═══════════════════════════════════════════════
  //  LIVE DEMO: Face Detection Engine
  // ═══════════════════════════════════════════════

  const startBtn      = document.getElementById('start-btn');
  const stopBtn       = document.getElementById('stop-btn');
  const video         = document.getElementById('demo-video');
  const canvas        = document.getElementById('demo-canvas');
  const placeholder   = document.getElementById('demo-placeholder');
  const loadingEl     = document.getElementById('demo-loading');
  const progressEl    = document.getElementById('loading-progress');

  // Stat elements
  const statStatus = document.getElementById('stat-status');
  const statFaces  = document.getElementById('stat-faces');
  const statEyes   = document.getElementById('stat-eyes');
  const statMood   = document.getElementById('stat-mood');
  const statFps    = document.getElementById('stat-fps');

  // Emotion config: emoji, color, label
  const EMOTIONS = {
    happy:     { emoji: '😊', color: '#39ff14', label: 'Happy' },
    sad:       { emoji: '😢', color: '#5b9bd5', label: 'Sad' },
    angry:     { emoji: '😠', color: '#ff4444', label: 'Angry' },
    surprised: { emoji: '😲', color: '#ffaa00', label: 'Surprised' },
    fearful:   { emoji: '😨', color: '#c678dd', label: 'Fearful' },
    disgusted: { emoji: '🤢', color: '#98c379', label: 'Disgusted' },
    neutral:   { emoji: '😐', color: '#8899aa', label: 'Neutral' },
  };

  let stream       = null;
  let animationId  = null;
  let modelsLoaded = false;
  let lastTime     = 0;
  let frameCount   = 0;
  let fps          = 0;

  // ── Load face-api.js models ──
  async function loadModels() {
    const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/model/';

    loadingEl.classList.add('active');

    try {
      progressEl.textContent = 'Loading Tiny Face Detector…';
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);

      progressEl.textContent = 'Loading Face Landmarks…';
      await faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL);

      progressEl.textContent = 'Loading Face Expressions…';
      await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);

      modelsLoaded = true;
      progressEl.textContent = 'Models loaded ✓';

      // Small delay so user sees success
      await new Promise((r) => setTimeout(r, 400));
    } catch (err) {
      console.error('Model loading error:', err);
      progressEl.textContent = 'Error loading models! Check console.';
      await new Promise((r) => setTimeout(r, 2000));
    }

    loadingEl.classList.remove('active');
  }

  // ── Start camera ──
  async function startCamera() {
    if (!modelsLoaded) {
      await loadModels();
      if (!modelsLoaded) return;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false,
      });

      video.srcObject = stream;
      video.classList.add('active');
      placeholder.classList.add('hidden');

      startBtn.disabled = true;
      stopBtn.disabled = false;

      statStatus.textContent = 'ACTIVE';
      statStatus.style.color = 'var(--green)';

      // Wait for video metadata
      video.onloadedmetadata = () => {
        // Set canvas to match video resolution
        canvas.width  = video.videoWidth;
        canvas.height = video.videoHeight;
        detectLoop();
      };
    } catch (err) {
      console.error('Camera error:', err);
      statStatus.textContent = 'ERROR';
      statStatus.style.color = 'var(--pink)';

      if (err.name === 'NotAllowedError') {
        alert('Camera access denied. Please allow camera permissions and try again.');
      } else {
        alert('Could not access camera: ' + err.message);
      }
    }
  }

  // ── Stop camera ──
  function stopCamera() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }

    video.srcObject = null;
    video.classList.remove('active');
    placeholder.classList.remove('hidden');

    // Clear canvas
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    startBtn.disabled = false;
    stopBtn.disabled = true;

    statStatus.textContent = 'IDLE';
    statStatus.style.color = '';
    statFaces.textContent  = '0';
    statEyes.textContent   = '—';
    statMood.textContent   = '—';
    statMood.style.color   = '';
    statFps.textContent    = '0';
  }

  // ── Detection loop ──
  async function detectLoop() {
    if (!stream) return;

    const options = new faceapi.TinyFaceDetectorOptions({
      inputSize: 320,
      scoreThreshold: 0.45,
    });

    const detections = await faceapi
      .detectAllFaces(video, options)
      .withFaceLandmarks(true) // useTinyModel = true
      .withFaceExpressions();

    // FPS counter
    frameCount++;
    const now = performance.now();
    if (now - lastTime >= 1000) {
      fps = frameCount;
      frameCount = 0;
      lastTime = now;
      statFps.textContent = fps;
    }

    // Draw detections
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Mirror the canvas to match the mirrored video
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);

    const faceCount = detections.length;
    statFaces.textContent = faceCount;

    let eyesDetected = false;
    let dominantMood = null;

    detections.forEach((det) => {
      const box = det.detection.box;
      const x = box.x;
      const y = box.y;
      const w = box.width;
      const h = box.height;

      // ── Determine dominant expression first (affects box color) ──
      let emotion = null;
      const expressions = det.expressions;
      if (expressions) {
        let maxScore = 0;
        let maxKey   = 'neutral';
        for (const [key, score] of Object.entries(expressions)) {
          if (score > maxScore) {
            maxScore = score;
            maxKey   = key;
          }
        }
        if (maxScore > 0.4) {
          emotion = { key: maxKey, score: maxScore, ...EMOTIONS[maxKey] };
          dominantMood = emotion;
        }
      }

      const boxColor = emotion ? emotion.color : '#39ff14';

      // ── Draw face bounding box ──
      ctx.strokeStyle = boxColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      // Corner accents
      const cornerLen = 18;
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 4;

      // Top-left
      ctx.beginPath();
      ctx.moveTo(x, y + cornerLen); ctx.lineTo(x, y); ctx.lineTo(x + cornerLen, y);
      ctx.stroke();
      // Top-right
      ctx.beginPath();
      ctx.moveTo(x + w - cornerLen, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + cornerLen);
      ctx.stroke();
      // Bottom-left
      ctx.beginPath();
      ctx.moveTo(x, y + h - cornerLen); ctx.lineTo(x, y + h); ctx.lineTo(x + cornerLen, y + h);
      ctx.stroke();
      // Bottom-right
      ctx.beginPath();
      ctx.moveTo(x + w - cornerLen, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - cornerLen);
      ctx.stroke();

      // ── Eye Detection via landmarks ──
      const landmarks = det.landmarks;
      if (landmarks) {
        const leftEye = landmarks.getLeftEye();
        const rightEye = landmarks.getRightEye();

        if (leftEye.length > 0 && rightEye.length > 0) {
          eyesDetected = true;

          // Draw eye regions
          [leftEye, rightEye].forEach((eye) => {
            const xs = eye.map((p) => p.x);
            const ys = eye.map((p) => p.y);
            const ex = Math.min(...xs) - 4;
            const ey = Math.min(...ys) - 4;
            const ew = Math.max(...xs) - ex + 8;
            const eh = Math.max(...ys) - ey + 8;

            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 2;
            ctx.strokeRect(ex, ey, ew, eh);
          });

          // Label (un-mirror text so it reads left-to-right)
          ctx.save();
          ctx.translate(x + 4, y - 12);
          ctx.scale(-1, 1);
          ctx.font = 'bold 16px "JetBrains Mono", monospace';
          ctx.fillStyle = '#00f0ff';
          ctx.fillText('Eye Detected', 0, 0);
          ctx.restore();
        }
      }

      // ── Emotion Label on face ──
      if (emotion && emotion.key !== 'neutral') {
        const pct = Math.round(emotion.score * 100);
        const label = `${emotion.emoji} ${emotion.label} (${pct}%)`;

        ctx.save();
        ctx.translate(x + 4, y - 34);
        ctx.scale(-1, 1);
        ctx.font = 'bold 18px "JetBrains Mono", monospace';
        ctx.fillStyle = emotion.color;
        ctx.fillText(label, 0, 0);
        ctx.restore();

        // Colored glow outline
        ctx.strokeStyle = emotion.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
        ctx.setLineDash([]);
      }

      // Confidence label
      const score = Math.round(det.detection.score * 100);
      ctx.save();
      ctx.translate(x + w - 36, y + h + 18);
      ctx.scale(-1, 1);
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.fillStyle = boxColor;
      ctx.fillText(`${score}%`, 0, 0);
      ctx.restore();
    });

    ctx.restore();

    // Update stats
    statEyes.textContent = eyesDetected ? 'YES' : 'NO';
    statEyes.style.color = eyesDetected ? 'var(--cyan)' : 'var(--text-dim)';

    if (dominantMood) {
      statMood.textContent = `${dominantMood.emoji} ${dominantMood.label}`;
      statMood.style.color = dominantMood.color;
    } else {
      statMood.textContent = '—';
      statMood.style.color = 'var(--text-dim)';
    }

    animationId = requestAnimationFrame(detectLoop);
  }

  // ── Button handlers ──
  if (startBtn) startBtn.addEventListener('click', startCamera);
  if (stopBtn)  stopBtn.addEventListener('click', stopCamera);
});

// ── Copy Code (global) ──
function copyCode(type) {
  const codeEl = document.getElementById(`code-${type}`);
  if (!codeEl) return;

  navigator.clipboard.writeText(codeEl.innerText).then(() => {
    const activePanel = document.getElementById(`tab-${type}`);
    if (!activePanel) return;
    const btn = activePanel.querySelector('.code-block__copy');
    if (!btn) return;

    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#39ff14" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>';

    setTimeout(() => { btn.innerHTML = originalHTML; }, 2000);
  });
}
