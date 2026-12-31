(() => {
  'use strict';

  // =========================================================================
  // CONSTANTS, THEMES & WORLD HUBS
  // =========================================================================
  const TARGET_YEAR = 2027;
  const PREV_YEAR = 2026;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 55;
  const MAX_PARTICLES = 2100;
  const MAX_ROCKETS = 34;
  const MAX_CONFETTI = 160;
  const DRONE_COUNT = 190;
  const STORAGE_KEY = 'ny2027_capsule_v1';
  const FORMATIONS_CYCLE = ['2027', 'globe', 'star', 'heart', 'infinity'];

  const WORLD_CITIES = [
    { id: 'kiritimati', city: 'Kiritimati', country: 'Kiribati · UTC+14', tz: 'Pacific/Kiritimati' },
    { id: 'auckland', city: 'Auckland', country: 'New Zealand', tz: 'Pacific/Auckland' },
    { id: 'tokyo', city: 'Tokyo', country: 'Japan', tz: 'Asia/Tokyo' },
    { id: 'delhi', city: 'New Delhi', country: 'India', tz: 'Asia/Kolkata' },
    { id: 'paris', city: 'Paris', country: 'France', tz: 'Europe/Paris' },
    { id: 'london', city: 'London', country: 'United Kingdom', tz: 'Europe/London' },
    { id: 'nyc', city: 'New York', country: 'United States', tz: 'America/New_York' },
    { id: 'la', city: 'Los Angeles', country: 'United States', tz: 'America/Los_Angeles' }
  ];

  const THEMES = {
    gold: {
      aurora: ['rgba(240, 207, 133, 0.08)', 'rgba(84, 146, 232, 0.08)', 'rgba(66, 208, 170, 0.06)'],
      drone: '#fae4a8',
      droneGlow: 'rgba(240, 207, 133, 0.55)',
      skyTop: '#03050c',
      skyBot: '#0e1730',
      waterTop: '#060a16',
      waterBot: '#020409',
      windowColors: ['rgba(255,220,150,0.62)', 'rgba(255,240,205,0.45)', 'rgba(176,208,255,0.34)'],
      palettes: [
        ['#fff8df', '#f6d583', '#d6a13c', '#9e6b1a'],
        ['#f4fbff', '#bcdbff', '#7bb3ff', '#4b7de8'],
        ['#fff0e6', '#ffc098', '#ff8662', '#d95346'],
        ['#ecfff7', '#a6f4d4', '#4ddca5', '#1fa97c'],
        ['#fff2f8', '#ffc2de', '#ff8ab8', '#f5d78d']
      ],
      cardAccent: '#f2d389',
      cardBg1: '#050814',
      cardBg2: '#131b34'
    },
    aurora: {
      aurora: ['rgba(74, 240, 212, 0.14)', 'rgba(64, 152, 255, 0.12)', 'rgba(138, 114, 255, 0.09)'],
      drone: '#a9fff2',
      droneGlow: 'rgba(108, 232, 214, 0.6)',
      skyTop: '#020710',
      skyBot: '#071d2f',
      waterTop: '#030e19',
      waterBot: '#010408',
      windowColors: ['rgba(165,248,255,0.52)', 'rgba(220,248,255,0.36)', 'rgba(126,204,255,0.4)'],
      palettes: [
        ['#effffc', '#9cf9ea', '#43d5e3', '#2382b8'],
        ['#eef5ff', '#b2d5ff', '#6da7ff', '#4668e6'],
        ['#f5efff', '#c9b4ff', '#8e78ff', '#5746c7'],
        ['#fffdf2', '#d2ffec', '#6beab6', '#1eb388']
      ],
      cardAccent: '#7ef2e2',
      cardBg1: '#020912',
      cardBg2: '#092439'
    },
    tokyo: {
      aurora: ['rgba(255, 110, 186, 0.12)', 'rgba(84, 226, 255, 0.12)', 'rgba(168, 96, 255, 0.11)'],
      drone: '#ff9ed0',
      droneGlow: 'rgba(255, 122, 184, 0.62)',
      skyTop: '#060310',
      skyBot: '#1b0b32',
      waterTop: '#0a0418',
      waterBot: '#030109',
      windowColors: ['rgba(255,148,205,0.52)', 'rgba(130,236,255,0.48)', 'rgba(255,220,164,0.4)'],
      palettes: [
        ['#fff2fa', '#ff92c7', '#ff4f9a', '#a148ff'],
        ['#ebfcff', '#8fefff', '#38d2ff', '#4674ff'],
        ['#f6edff', '#cb9eff', '#9d5cff', '#ff70c0'],
        ['#fff9dd', '#ffe082', '#ff8f70', '#ff4f9a']
      ],
      cardAccent: '#ff90c6',
      cardBg1: '#090418',
      cardBg2: '#230d40'
    },
    rose: {
      aurora: ['rgba(244, 178, 200, 0.12)', 'rgba(246, 208, 162, 0.09)', 'rgba(198, 116, 174, 0.08)'],
      drone: '#ffd6e2',
      droneGlow: 'rgba(243, 179, 196, 0.6)',
      skyTop: '#09040b',
      skyBot: '#211022',
      waterTop: '#0e0611',
      waterBot: '#040206',
      windowColors: ['rgba(255,212,226,0.52)', 'rgba(255,226,184,0.48)', 'rgba(232,162,196,0.38)'],
      palettes: [
        ['#fff5f8', '#ffc8d7', '#f08aa8', '#bf577a'],
        ['#fff8ea', '#ffe0b3', '#f5b878', '#d9815c'],
        ['#fcf0ff', '#e4bbf0', '#c07ed4', '#8b51a3'],
        ['#ffffff', '#ffe5ee', '#f6c2a2', '#e88aa9']
      ],
      cardAccent: '#f8c3d2',
      cardBg1: '#0d0510',
      cardBg2: '#291229'
    }
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const dom = {
    html: document.documentElement,
    canvas: document.getElementById('sky-canvas'),
    flashLayer: document.getElementById('flash-layer'),
    shockwaveRing: document.getElementById('shockwave-ring'),
    cursorAura: document.getElementById('cursor-aura'),
    heroTilt: document.getElementById('hero-tilt'),
    modePill: document.getElementById('mode-pill'),
    modePillText: document.getElementById('mode-pill-text'),
    droneBtn: document.getElementById('drone-btn'),
    soundBtn: document.getElementById('sound-btn'),
    studioToggleBtn: document.getElementById('studio-toggle-btn'),
    studioCloseBtn: document.getElementById('studio-close-btn'),
    studioDrawer: document.getElementById('studio-drawer'),
    studioBarrageBtn: document.getElementById('studio-barrage-btn'),
    studioCardBtn: document.getElementById('studio-card-btn'),
    barrageBtn: document.getElementById('barrage-btn'),
    fullscreenBtn: document.getElementById('fullscreen-btn'),
    eyebrowText: document.getElementById('eyebrow-text'),
    heroSerif: document.getElementById('hero-serif'),
    heroSubtitle: document.getElementById('hero-subtitle'),
    clockGrid: document.getElementById('clock-grid'),
    days: document.getElementById('days'),
    hours: document.getElementById('hours'),
    minutes: document.getElementById('minutes'),
    seconds: document.getElementById('seconds'),
    ringDays: document.getElementById('ring-days'),
    ringHours: document.getElementById('ring-hours'),
    ringMinutes: document.getElementById('ring-minutes'),
    ringSeconds: document.getElementById('ring-seconds'),
    precisionTicker: document.getElementById('precision-ticker'),
    tickerReadout: document.getElementById('ticker-readout'),
    celebrationPanel: document.getElementById('celebration-panel'),
    elapsedReadout: document.getElementById('elapsed-readout'),
    progressLabel: document.getElementById('progress-label'),
    progressPct: document.getElementById('progress-pct'),
    progressTrack: document.getElementById('progress-track'),
    progressBar: document.getElementById('progress-bar'),
    tzActiveReadout: document.getElementById('tz-active-readout'),
    dayOfYearReadout: document.getElementById('day-of-year-readout'),
    preview10sBtn: document.getElementById('preview-10s-btn'),
    celebrateBtn: document.getElementById('celebrate-btn'),
    resetBtn: document.getElementById('reset-btn'),
    finalOverlay: document.getElementById('final-overlay'),
    finalDigit: document.getElementById('final-digit'),
    statLocalClock: document.getElementById('stat-local-clock'),
    statLocalDate: document.getElementById('stat-local-date'),
    statSecondsLabel: document.getElementById('stat-seconds-label'),
    statSecondsLeft: document.getElementById('stat-seconds-left'),
    statSecondsSub: document.getElementById('stat-seconds-sub'),
    statCitiesDone: document.getElementById('stat-cities-done'),
    statCitiesSub: document.getElementById('stat-cities-sub'),
    statSkyInfo: document.getElementById('stat-sky-info'),
    statTzTarget: document.getElementById('stat-tz-target'),
    waveSweepFill: document.getElementById('wave-sweep-fill'),
    waveCursor: document.getElementById('wave-cursor'),
    wavePins: document.getElementById('wave-pins'),
    waveProgressLabel: document.getElementById('wave-progress-label'),
    worldGrid: document.getElementById('world-grid'),
    useLocalBtn: document.getElementById('use-local-btn'),
    cardPreviewCanvas: document.getElementById('card-preview-canvas'),
    cardNameInput: document.getElementById('card-name-input'),
    cardNoteInput: document.getElementById('card-note-input'),
    downloadCardBtn: document.getElementById('download-card-btn'),
    capsuleForm: document.getElementById('capsule-form'),
    capsuleInput: document.getElementById('capsule-input'),
    capsuleList: document.getElementById('capsule-list'),
    capsuleCount: document.getElementById('capsule-count'),
    toastStack: document.getElementById('toast-stack'),
    footerDate: document.getElementById('footer-date')
  };

  [dom.ringDays, dom.ringHours, dom.ringMinutes, dom.ringSeconds].forEach((circle) => {
    circle.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    circle.style.strokeDashoffset = `${RING_CIRCUMFERENCE}`;
  });

  // =========================================================================
  // TIMEZONE MATH (Exact Jan 1 Midnight in any IANA zone)
  // =========================================================================
  function getLocalTimeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }

  function getZoneParts(utcMs, timeZone) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(new Date(utcMs));
    const map = {};
    for (const p of parts) if (p.type !== 'literal') map[p.type] = Number(p.value);
    return {
      year: map.year,
      month: map.month,
      day: map.day,
      hour: map.hour === 24 ? 0 : map.hour,
      minute: map.minute,
      second: map.second
    };
  }

  function getZoneOffsetMs(utcMs, timeZone) {
    const p = getZoneParts(utcMs, timeZone);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(utcMs / 1000) * 1000;
  }

  function getTargetUtcMs(year, timeZone) {
    const naive = Date.UTC(year, 0, 1, 0, 0, 0);
    const candidate = naive - getZoneOffsetMs(naive, timeZone);
    return naive - getZoneOffsetMs(candidate, timeZone);
  }

  function getShortTzLabel(utcMs, timeZone) {
    try {
      const p = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' })
        .formatToParts(new Date(utcMs))
        .find((x) => x.type === 'timeZoneName');
      return p ? p.value : timeZone;
    } catch {
      return timeZone;
    }
  }

  const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
  const pad3 = (n) => String(Math.max(0, Math.floor(n))).padStart(3, '0');

  function formatCompactDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (d > 0) return `${d}d ${pad2(h)}h ${pad2(m)}m`;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }

  function friendlyZoneName(tz) {
    const found = WORLD_CITIES.find((c) => c.tz === tz);
    if (found) return found.city;
    const parts = tz.split('/');
    return parts[parts.length - 1].replace(/_/g, ' ');
  }

  // =========================================================================
  // STATE
  // =========================================================================
  const localTz = getLocalTimeZone();

  const state = {
    theme: 'gold',
    shellMode: 'auto',
    intensity: 'festival', // 'ambient' | 'festival' | 'finale'
    droneFormation: prefersReducedMotion ? 'off' : '2027',
    droneCycleTimer: null,
    activeTz: localTz,
    isLocalSelected: true,
    targetUtcMs: getTargetUtcMs(TARGET_YEAR, localTz),
    yearStartUtcMs: getTargetUtcMs(PREV_YEAR, localTz),
    yearEnd2027UtcMs: getTargetUtcMs(TARGET_YEAR + 1, localTz),
    simMode: 'live', // 'live' | 'preview10' | 'celebrate'
    simAnchorPerfMs: 0,
    simStartUtcMs: 0,
    hasCelebrated: false,
    shellsLaunched: 0,
    lastDisplayed: { d: -1, h: -1, m: -1, s: -1 },
    lastFinalDigit: -1,
    lastWorldRenderSec: -1,
    finaleInterval: null,
    soundEnabled: false,
    knownArrivedCities: new Set()
  };

  function getNowUtcMs() {
    if (state.simMode === 'live') return Date.now();
    return state.simStartUtcMs + (performance.now() - state.simAnchorPerfMs);
  }

  function activeTheme() {
    return THEMES[state.theme] || THEMES.gold;
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    dom.toastStack.appendChild(el);
    while (dom.toastStack.children.length > 3) {
      dom.toastStack.removeChild(dom.toastStack.firstChild);
    }
    setTimeout(() => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function triggerShockwave() {
    if (prefersReducedMotion) return;
    dom.shockwaveRing.classList.remove('is-pulsing');
    void dom.shockwaveRing.offsetWidth;
    dom.shockwaveRing.classList.add('is-pulsing');
  }

  function triggerFlash(durationMs = 140) {
    dom.flashLayer.classList.add('is-flashing');
    setTimeout(() => dom.flashLayer.classList.remove('is-flashing'), durationMs);
  }

  function setTheme(name) {
    if (!THEMES[name]) return;
    state.theme = name;
    dom.html.setAttribute('data-theme', name);
    document.querySelectorAll('[data-theme-pick]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-theme-pick') === name);
    });
    buildSkyline();
    renderGreetingCard(dom.cardPreviewCanvas, 800, 450);
  }

  function setDroneFormation(formation, silent = false) {
    state.droneFormation = formation;
    const isOn = formation !== 'off';
    dom.droneBtn.setAttribute('aria-pressed', String(isOn));
    document.querySelectorAll('[data-formation]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-formation') === formation);
    });
    assignDroneTargets(formation);
    if (!silent) {
      showToast(isOn ? `Drones → ${formation.toUpperCase()}` : 'Drones standing down');
    }
  }

  // =========================================================================
  // WEB AUDIO SYNTHESIZER
  // =========================================================================
  const audio = {
    ctx: null,
    noiseBuffer: null,

    ensureContext() {
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        const sr = this.ctx.sampleRate;
        const len = Math.floor(sr * 1.4);
        const buf = this.ctx.createBuffer(1, len, sr);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;
      } catch {
        return null;
      }
      return this.ctx;
    },

    unlock() {
      const c = this.ensureContext();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },

    playLaunch() {
      if (!state.soundEnabled) return;
      const c = this.ensureContext();
      if (!c || !this.noiseBuffer || c.state !== 'running') return;
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(480, now);
      bp.frequency.exponentialRampToValueAtTime(1750, now + 0.34);
      bp.Q.value = 3.4;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.025, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      src.connect(bp).connect(g).connect(c.destination);
      src.start(now);
      src.stop(now + 0.42);
    },

    playBurst(strength = 1) {
      if (!state.soundEnabled) return;
      const c = this.ensureContext();
      if (!c || !this.noiseBuffer || c.state !== 'running') return;
      const now = c.currentTime;

      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(112 + Math.random() * 28, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.45);
      const sg = c.createGain();
      sg.gain.setValueAtTime(0.13 * strength, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      osc.connect(sg).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.52);

      const src = c.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2100 * Math.min(1.35, strength), now);
      lp.frequency.exponentialRampToValueAtTime(180, now + 0.72);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.1 * strength, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
      src.connect(lp).connect(ng).connect(c.destination);
      src.start(now);
      src.stop(now + 0.78);
    },

    playTick(finalThree = false) {
      if (!state.soundEnabled) return;
      const c = this.ensureContext();
      if (!c || c.state !== 'running') return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(finalThree ? 1046.5 : 698.46, now);
      osc.frequency.exponentialRampToValueAtTime(finalThree ? 440 : 300, now + 0.08);
      const g = c.createGain();
      g.gain.setValueAtTime(finalThree ? 0.14 : 0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(g).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    },

    playMidnightChime() {
      if (!state.soundEnabled) return;
      const c = this.ensureContext();
      if (!c || c.state !== 'running') return;
      const now = c.currentTime;
      const freqs = [261.63, 392.0, 493.88, 587.33, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const start = now + idx * 0.085;
        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, start);
        const harm = c.createOscillator();
        harm.type = 'triangle';
        harm.frequency.setValueAtTime(f * 2, start);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.068, start + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 3.0);
        const hg = c.createGain();
        hg.gain.setValueAtTime(0.015, start);
        hg.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);
        osc.connect(g).connect(c.destination);
        harm.connect(hg).connect(c.destination);
        osc.start(start);
        harm.start(start);
        osc.stop(start + 3.1);
        harm.stop(start + 1.6);
      });
    }
  };

  // =========================================================================
  // CANVAS HARBOR SCENE: SKY LAYER + REFLECTIONS + DRONES + FIREWORKS
  // =========================================================================
  const ctx = dom.canvas.getContext('2d', { alpha: true });
  const fxCanvas = document.createElement('canvas');
  const fxCtx = fxCanvas.getContext('2d', { alpha: true });
  const skylineCanvas = document.createElement('canvas');
  const skylineCtx = skylineCanvas.getContext('2d', { alpha: true });

  let width = 0;
  let height = 0;
  let horizonY = 0;
  let dpr = 1;

  const stars = [];
  const shootingStars = [];
  const rockets = [];
  const particles = [];
  const smokePuffs = [];
  const confetti = [];
  const skyFlashes = [];
  const beacons = [];
  const drones = [];
  let globeUnitPoints = [];
  let formationCache = {};

  let nextAutoLaunchMs = 700;
  let nextShootingStarMs = 4200;
  let lastFrameMs = performance.now();
  let isDraggingSky = false;
  let lastDragLaunchMs = 0;

  function seededRand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    horizonY = Math.round(height * 0.84);

    dom.canvas.width = Math.floor(width * dpr);
    dom.canvas.height = Math.floor(height * dpr);
    dom.canvas.style.width = `${width}px`;
    dom.canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Lower-res offscreen FX buffer for blazing-fast harbor water reflection pass
    fxCanvas.width = Math.max(1, Math.floor(width));
    fxCanvas.height = Math.max(1, Math.floor(horizonY));

    skylineCanvas.width = Math.max(1, Math.floor(width));
    skylineCanvas.height = Math.max(1, Math.floor(height - horizonY + 130));

    buildStars();
    buildSkyline();
    buildFormations();
    initOrUpdateDrones();
  }

  function buildStars() {
    stars.length = 0;
    const count = Math.min(180, Math.max(70, Math.floor((width * horizonY) / 7200)));
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * horizonY * 0.94,
        r: Math.random() * 1.45 + 0.25,
        alpha: Math.random() * 0.65 + 0.16,
        twinkleSpeed: Math.random() * 1.9 + 0.5,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random() < 0.3
      });
    }
  }

  function buildSkyline() {
    const sCtx = skylineCtx;
    const sw = skylineCanvas.width;
    const sh = skylineCanvas.height;
    const baseY = sh - (height - horizonY);
    sCtx.clearRect(0, 0, sw, sh);
    beacons.length = 0;

    const theme = activeTheme();
    const rand = seededRand(2027);

    // Distant silhouette layer
    sCtx.fillStyle = 'rgba(10, 14, 28, 0.72)';
    let x = -12;
    while (x < sw + 30) {
      const bw = 28 + rand() * 62;
      const bh = 22 + rand() * Math.min(92, height * 0.11);
      sCtx.fillRect(x, baseY - bh, bw, bh + 4);
      x += bw - 4;
    }

    // Subtle harbor mist between layers
    const mist = sCtx.createLinearGradient(0, baseY - 46, 0, baseY);
    mist.addColorStop(0, 'rgba(0,0,0,0)');
    mist.addColorStop(1, theme.aurora[0]);
    sCtx.fillStyle = mist;
    sCtx.fillRect(0, baseY - 46, sw, 46);

    // Foreground iconic city skyline with spires & lit windows
    x = -16;
    while (x < sw + 24) {
      const bw = 24 + rand() * 54;
      const tallChance = rand();
      const bh = tallChance > 0.86
        ? Math.min(118, height * 0.145) + rand() * 18
        : 18 + rand() * Math.min(72, height * 0.088);

      sCtx.fillStyle = '#04060d';
      sCtx.fillRect(x, baseY - bh, bw, bh + 6);

      // Stepped crown or spire
      if (tallChance > 0.82 && bw > 26) {
        sCtx.fillRect(x + bw * 0.2, baseY - bh - 12, bw * 0.6, 13);
        const spireX = x + bw * 0.5;
        const spireTop = baseY - bh - 28 - rand() * 14;
        sCtx.fillRect(spireX - 1, spireTop, 2, baseY - bh - 12 - spireTop);
        beacons.push({
          x: spireX,
          y: horizonY - (baseY - spireTop),
          phase: rand() * Math.PI * 2
        });
      } else if (tallChance > 0.62 && bw > 32) {
        sCtx.fillRect(x + bw * 0.16, baseY - bh - 6, bw * 0.68, 7);
      }

      // Crisp micro window grid
      const cols = Math.floor((bw - 8) / 7);
      const rows = Math.floor((bh - 10) / 8);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rand() < 0.34) {
            const wx = x + 5 + c * 7;
            const wy = baseY - bh + 7 + r * 8;
            sCtx.fillStyle = theme.windowColors[Math.floor(rand() * theme.windowColors.length)];
            sCtx.fillRect(wx, wy, 2.5, 3);
          }
        }
      }
      x += bw - 2;
    }

    // Crisp illuminated waterfront promenade hairline
    const edgeGrad = sCtx.createLinearGradient(0, baseY - 1, 0, baseY + 2);
    edgeGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
    edgeGrad.addColorStop(1, 'rgba(255,255,255,0.02)');
    sCtx.fillStyle = edgeGrad;
    sCtx.fillRect(0, baseY - 1, sw, 2);
  }

  // =========================================================================
  // AUTONOMOUS SKY DRONE SHOW FORMATIONS
  // =========================================================================
  function sampleTextPoints(text, count) {
    const off = document.createElement('canvas');
    off.width = 520;
    off.height = 170;
    const oCtx = off.getContext('2d');
    oCtx.clearRect(0, 0, off.width, off.height);
    oCtx.fillStyle = '#fff';
    oCtx.font = '700 132px "Space Grotesk", -apple-system, sans-serif';
    oCtx.textAlign = 'center';
    oCtx.textBaseline = 'middle';
    oCtx.fillText(text, off.width / 2, off.height / 2 + 6);
    const data = oCtx.getImageData(0, 0, off.width, off.height).data;
    const hits = [];
    for (let y = 0; y < off.height; y += 5) {
      for (let x = 0; x < off.width; x += 5) {
        if (data[(y * off.width + x) * 4 + 3] > 140) {
          hits.push({
            nx: (x - off.width / 2) / (off.width / 2),
            ny: (y - off.height / 2) / (off.height / 2)
          });
        }
      }
    }
    return downsamplePoints(hits, count);
  }

  function downsamplePoints(arr, target) {
    if (arr.length === 0) return [];
    const out = [];
    const step = arr.length / target;
    for (let i = 0; i < target; i++) {
      out.push(arr[Math.min(arr.length - 1, Math.floor(i * step))]);
    }
    return out;
  }

  function buildFormations() {
    // Upper sky band so drones frame the monumental 2027 title cleanly
    const starPts = [];
    const spikes = 5;
    for (let i = 0; i < DRONE_COUNT; i++) {
      const u = i / DRONE_COUNT;
      const seg = u * spikes * 2;
      const idx = Math.floor(seg);
      const t = seg - idx;
      const r1 = idx % 2 === 0 ? 1 : 0.42;
      const r2 = (idx + 1) % 2 === 0 ? 1 : 0.42;
      const a1 = (idx * Math.PI) / spikes - Math.PI / 2;
      const a2 = ((idx + 1) * Math.PI) / spikes - Math.PI / 2;
      starPts.push({
        nx: (Math.cos(a1) * r1 * (1 - t) + Math.cos(a2) * r2 * t) * 0.48,
        ny: (Math.sin(a1) * r1 * (1 - t) + Math.sin(a2) * r2 * t) * 0.95
      });
    }

    const heartPts = [];
    for (let i = 0; i < DRONE_COUNT; i++) {
      const t = (i / DRONE_COUNT) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      heartPts.push({ nx: hx / 34, ny: hy / 17 });
    }

    const infPts = [];
    for (let i = 0; i < DRONE_COUNT; i++) {
      const t = (i / DRONE_COUNT) * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      infPts.push({
        nx: (Math.cos(t) / denom) * 0.85,
        ny: ((Math.sin(t) * Math.cos(t)) / denom) * 1.45
      });
    }

    // Fibonacci sphere for rotating 3D globe
    globeUnitPoints = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < DRONE_COUNT; i++) {
      const y = 1 - (i / (DRONE_COUNT - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      globeUnitPoints.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
    }

    formationCache = {
      '2027': sampleTextPoints('2027', DRONE_COUNT),
      star: starPts,
      heart: heartPts,
      infinity: infPts
    };
  }

  function formationBox() {
    const isNarrow = width < 680;
    const cx = isNarrow ? width * 0.5 : width * 0.5;
    const cy = isNarrow ? height * 0.14 : Math.max(88, height * 0.135);
    const halfW = isNarrow ? Math.min(130, width * 0.36) : Math.min(200, width * 0.19);
    const halfH = isNarrow ? 34 : Math.min(54, height * 0.068);
    return { cx, cy, halfW, halfH };
  }

  function initOrUpdateDrones() {
    if (drones.length === 0) {
      for (let i = 0; i < DRONE_COUNT; i++) {
        const startX = width * (0.1 + Math.random() * 0.8);
        const startY = horizonY + 12;
        drones.push({
          x: startX,
          y: startY,
          vx: 0,
          vy: 0,
          tx: startX,
          ty: startY,
          depth: 1,
          phase: Math.random() * Math.PI * 2,
          size: 1.55 + Math.random() * 0.9
        });
      }
    }
    assignDroneTargets(state.droneFormation);
  }

  function assignDroneTargets(formation) {
    if (formation === 'off') {
      for (let i = 0; i < drones.length; i++) {
        drones[i].tx = width * (0.1 + (i / drones.length) * 0.8);
        drones[i].ty = horizonY + 26;
        drones[i].depth = 0.2;
      }
      return;
    }
    if (formation === 'globe') return; // Updated live each frame for smooth 3D spin
    const pts = formationCache[formation] || formationCache['2027'];
    const { cx, cy, halfW, halfH } = formationBox();
    for (let i = 0; i < drones.length; i++) {
      const p = pts[i % pts.length];
      drones[i].tx = cx + p.nx * halfW;
      drones[i].ty = cy + p.ny * halfH;
      drones[i].depth = 1;
    }
  }

  function updateAndDrawDrones(targetCtx, dt, tSec) {
    const isGlobe = state.droneFormation === 'globe';
    const isOff = state.droneFormation === 'off';
    const theme = activeTheme();
    const { cx, cy, halfH } = formationBox();
    const globeR = halfH * 1.18;

    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      if (isGlobe) {
        const u = globeUnitPoints[i];
        const yaw = tSec * 0.68;
        const rx = u.x * Math.cos(yaw) + u.z * Math.sin(yaw);
        const rz = -u.x * Math.sin(yaw) + u.z * Math.cos(yaw);
        const tilt = 0.28;
        const ry = u.y * Math.cos(tilt) - rz * Math.sin(tilt);
        const zz = u.y * Math.sin(tilt) + rz * Math.cos(tilt);
        d.tx = cx + rx * globeR;
        d.ty = cy + ry * globeR;
        d.depth = 0.35 + ((zz + 1) * 0.5) * 0.85;
      }

      const hoverX = isOff ? 0 : Math.sin(tSec * 1.3 + d.phase) * 2.2;
      const hoverY = isOff ? 0 : Math.cos(tSec * 1.7 + d.phase * 1.2) * 2.2;
      const springK = isOff ? 22 : 42;
      const damping = Math.pow(0.025, dt);

      d.vx += (d.tx + hoverX - d.x) * springK * dt;
      d.vy += (d.ty + hoverY - d.y) * springK * dt;
      d.vx *= damping;
      d.vy *= damping;
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      if (d.y > horizonY + 8) continue;

      const shimmer = 0.72 + 0.28 * Math.sin(tSec * 3.1 + d.phase);
      const alpha = Math.min(1, d.depth * shimmer * (isOff ? 0.35 : 0.88));
      const rad = d.size * (0.72 + 0.32 * d.depth);

      // Soft halo
      targetCtx.globalAlpha = alpha * 0.32;
      targetCtx.fillStyle = theme.droneGlow;
      targetCtx.beginPath();
      targetCtx.arc(d.x, d.y, rad * 2.8, 0, Math.PI * 2);
      targetCtx.fill();

      // Crisp LED core
      targetCtx.globalAlpha = alpha;
      targetCtx.fillStyle = theme.drone;
      targetCtx.beginPath();
      targetCtx.arc(d.x, d.y, rad, 0, Math.PI * 2);
      targetCtx.fill();
    }
    targetCtx.restore();
  }

  // =========================================================================
  // FIREWORK ROCKETS, 7 SHELL TYPES, SMOKE & CONFETTI
  // =========================================================================
  function spawnShootingStar() {
    if (prefersReducedMotion || shootingStars.length > 2) return;
    const angle = Math.PI * (0.15 + Math.random() * 0.14);
    const speed = 360 + Math.random() * 240;
    shootingStars.push({
      x: Math.random() * width * 0.78 + width * 0.08,
      y: Math.random() * horizonY * 0.34,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 0.7 + Math.random() * 0.45,
      len: 75 + Math.random() * 75
    });
  }

  function launchRocket(targetX, targetY, options = {}) {
    if (rockets.length >= MAX_ROCKETS) return;
    const theme = activeTheme();
    const tx = targetX !== undefined ? targetX : width * (0.12 + Math.random() * 0.76);
    const ty = targetY !== undefined ? targetY : horizonY * (0.16 + Math.random() * 0.42);
    const sx = options.startX !== undefined
      ? options.startX
      : Math.max(40, Math.min(width - 40, tx + (Math.random() - 0.5) * 95));
    const sy = horizonY + 4;
    const flightTime = options.fast ? 0.48 + Math.random() * 0.18 : 0.68 + Math.random() * 0.28;
    const gravity = 285;
    const vx = (tx - sx) / flightTime;
    const vy = (ty - sy - 0.5 * gravity * flightTime * flightTime) / flightTime;

    const palette = options.palette || theme.palettes[Math.floor(Math.random() * theme.palettes.length)];
    const autoTypes = ['chrysanthemum', 'willow', 'brocade', 'ring', 'heart', 'crossette', 'peony'];
    const shellType = options.shellType || (state.shellMode !== 'auto'
      ? state.shellMode
      : autoTypes[Math.floor(Math.random() * autoTypes.length)]);

    rockets.push({
      x: sx, y: sy, prevX: sx, prevY: sy,
      vx, vy, gravity,
      age: 0,
      flightTime,
      palette,
      shellType,
      size: options.size || (0.88 + Math.random() * 0.42),
      trailTimer: 0
    });

    state.shellsLaunched++;
    if (!options.silent) audio.playLaunch();
  }

  function addParticle(p) {
    if (particles.length >= MAX_PARTICLES) return;
    particles.push(p);
  }

  function detonateRocket(r) {
    const { x, y, palette, shellType, size } = r;
    skyFlashes.push({ x, y, r: 165 * size, color: palette[1], alpha: 0.26 * size });
    smokePuffs.push({ x, y, r: 22 * size, maxR: 72 * size, color: palette[1], alpha: 0.11, life: 0, maxLife: 1.5 });
    audio.playBurst(Math.min(1.25, size));

    if (shellType === 'heart') {
      const count = 82;
      const scale = 11.2 * size;
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3) * scale;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
        addParticle({
          x, y, prevX: x, prevY: y,
          vx: hx, vy: hy,
          drag: 0.945,
          gravity: 48,
          life: 0, maxLife: 1.35 + Math.random() * 0.35,
          size: 2.25 * size,
          color: palette[i % palette.length],
          glitter: i % 3 === 0
        });
      }
      return;
    }

    if (shellType === 'ring') {
      const count = Math.floor(68 * size);
      const tilt = (Math.random() - 0.5) * 0.7;
      const squash = 0.38 + Math.random() * 0.35;
      const speed = (175 + Math.random() * 75) * size;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        const rx = Math.cos(a) * speed;
        const ry = Math.sin(a) * speed * squash;
        addParticle({
          x, y, prevX: x, prevY: y,
          vx: rx * Math.cos(tilt) - ry * Math.sin(tilt),
          vy: rx * Math.sin(tilt) + ry * Math.cos(tilt),
          drag: 0.958, gravity: 78,
          life: 0, maxLife: 1.2 + Math.random() * 0.35,
          size: 2.15 * size,
          color: palette[i % palette.length],
          glitter: i % 3 === 0
        });
      }
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = Math.random() * 68 * size;
        addParticle({
          x, y, prevX: x, prevY: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          drag: 0.94, gravity: 56,
          life: 0, maxLife: 0.8 + Math.random() * 0.25,
          size: 1.9, color: '#fff9ea', glitter: true
        });
      }
      return;
    }

    if (shellType === 'crossette') {
      const arms = 14;
      for (let i = 0; i < arms; i++) {
        const a = (Math.PI * 2 * i) / arms + (Math.random() - 0.5) * 0.1;
        const sp = (155 + Math.random() * 45) * size;
        addParticle({
          x, y, prevX: x, prevY: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          drag: 0.96, gravity: 75,
          life: 0, maxLife: 0.56 + Math.random() * 0.12,
          size: 2.8 * size,
          color: palette[0],
          glitter: false,
          split: true,
          splitPalette: palette
        });
      }
      return;
    }

    if (shellType === 'willow') {
      const goldSet = ['#fff9e2', '#f8dc94', '#e5b34f', '#b88227'];
      const count = Math.floor(88 * size);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (42 + Math.random() * 205) * size;
        addParticle({
          x, y, prevX: x, prevY: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 26,
          drag: 0.942, gravity: 132,
          life: 0, maxLife: 1.75 + Math.random() * 0.72,
          size: 1.75 + Math.random() * 1.1,
          color: goldSet[Math.floor(Math.random() * goldSet.length)],
          glitter: Math.random() < 0.62
        });
      }
      return;
    }

    // Chrysanthemum / Brocade / Peony
    const isBrocade = shellType === 'brocade';
    const isPeony = shellType === 'peony';
    const count = Math.floor((isBrocade ? 98 : 80) * size);
    const baseSpeed = (isPeony ? 170 : 202) * size;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const sp = baseSpeed * (isBrocade ? 0.45 + Math.random() * 0.6 : 0.7 + Math.random() * 0.36);
      addParticle({
        x, y, prevX: x, prevY: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        drag: isBrocade ? 0.947 : 0.957,
        gravity: isBrocade ? 114 : 92,
        life: 0, maxLife: (isBrocade ? 1.55 : 1.2) + Math.random() * 0.55,
        size: (isPeony ? 2.45 : 1.9) * (0.75 + Math.random() * 0.45) * size,
        color: palette[Math.floor(Math.random() * palette.length)],
        glitter: isBrocade || (isPeony && i % 4 === 0)
      });
    }
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (26 + Math.random() * 82) * size;
      addParticle({
        x, y, prevX: x, prevY: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        drag: 0.94, gravity: 70,
        life: 0, maxLife: 0.68 + Math.random() * 0.35,
        size: 1.6, color: '#fff9e6', glitter: true
      });
    }
  }

  function launchVFanFinale() {
    // Choreographed mirrored sweep + golden willow curtain + heart crescendo
    const pairs = 4;
    for (let i = 0; i < pairs; i++) {
      setTimeout(() => {
        if (document.hidden) return;
        const offset = 0.08 + i * 0.095;
        launchRocket(width * (0.5 - offset), horizonY * (0.28 - i * 0.025), {
          fast: true,
          startX: width * 0.46,
          size: 1.05 + i * 0.08,
          shellType: i === 2 ? 'crossette' : 'chrysanthemum'
        });
        launchRocket(width * (0.5 + offset), horizonY * (0.28 - i * 0.025), {
          fast: true,
          startX: width * 0.54,
          size: 1.05 + i * 0.08,
          shellType: i === 2 ? 'crossette' : 'chrysanthemum'
        });
      }, i * 240);
    }

    setTimeout(() => {
      if (document.hidden) return;
      launchRocket(width * 0.28, horizonY * 0.22, { fast: true, shellType: 'willow', size: 1.25 });
      launchRocket(width * 0.72, horizonY * 0.22, { fast: true, shellType: 'willow', size: 1.25 });
    }, 1050);

    setTimeout(() => {
      if (document.hidden) return;
      launchRocket(width * 0.5, horizonY * 0.24, { fast: true, shellType: 'heart', size: 1.32 });
      triggerShockwave();
      triggerFlash(120);
    }, 1480);
  }

  function spawnConfettiBurst(amount = 110) {
    const colors = ['#fae3aa', '#e6b85c', '#fff7e0', '#b7d4ff', '#ffd1c1', '#9df4ce', '#ff9ed0'];
    for (let i = 0; i < amount; i++) {
      if (confetti.length >= MAX_CONFETTI) break;
      confetti.push({
        x: Math.random() * width,
        y: -20 - Math.random() * height * 0.35,
        vx: (Math.random() - 0.5) * 90,
        vy: 68 + Math.random() * 112,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 6,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 1.4 + Math.random() * 2.1,
        color: colors[i % colors.length],
        alpha: 0.72 + Math.random() * 0.25,
        life: 0,
        maxLife: 7.5 + Math.random() * 4
      });
    }
  }

  function drawAurora(targetCtx, tSec) {
    const theme = activeTheme();
    const boost = state.hasCelebrated ? 1.55 : 1;
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      targetCtx.fillStyle = theme.aurora[band];
      targetCtx.globalAlpha = boost;
      targetCtx.beginPath();
      const baseY = horizonY * (0.24 + band * 0.14);
      targetCtx.moveTo(0, horizonY);
      for (let x = 0; x <= width + 60; x += 60) {
        const wave = Math.sin(x * 0.0028 + tSec * (0.22 + band * 0.07) + band * 2.1) * 44
                   + Math.cos(x * 0.0055 - tSec * 0.18 + band) * 18;
        targetCtx.lineTo(x, baseY + wave);
      }
      targetCtx.lineTo(width, horizonY);
      targetCtx.closePath();
      targetCtx.fill();
    }
    targetCtx.restore();
  }

  function autoLaunchIntervalMs() {
    if (state.hasCelebrated) return 520 + Math.random() * 420;
    if (state.intensity === 'finale') return 360 + Math.random() * 320;
    if (state.intensity === 'ambient') return 3400 + Math.random() * 2400;
    return 1550 + Math.random() * 1450;
  }

  function stepSky(nowMs) {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    const tSec = nowMs * 0.001;

    if (!document.hidden) {
      const theme = activeTheme();

      // 1. Background sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, theme.skyTop);
      skyGrad.addColorStop(1, theme.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY);

      // 2. Flowing Aurora Ribbons
      drawAurora(ctx, tSec);

      // 3. Stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = s.alpha * (0.55 + 0.45 * Math.sin(tSec * s.twinkleSpeed + s.phase));
        ctx.fillStyle = s.warm ? `rgba(255,232,184,${a})` : `rgba(218,232,255,${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Shooting Stars
      if (nowMs >= nextShootingStarMs) {
        spawnShootingStar();
        nextShootingStarMs = nowMs + 6000 + Math.random() * 7200;
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        ss.life += dt;
        ss.x += ss.vx * dt;
        ss.y += ss.vy * dt;
        if (ss.life >= ss.maxLife) {
          shootingStars.splice(i, 1);
          continue;
        }
        const alpha = Math.sin((ss.life / ss.maxLife) * Math.PI) * 0.68;
        const n = Math.hypot(ss.vx, ss.vy) || 1;
        const tx = ss.x - (ss.vx / n) * ss.len;
        const ty = ss.y - (ss.vy / n) * ss.len;
        const grad = ctx.createLinearGradient(ss.x, ss.y, tx, ty);
        grad.addColorStop(0, `rgba(255,248,225,${alpha})`);
        grad.addColorStop(1, 'rgba(255,248,225,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

      // 5. Render dynamic FX (flashes, smoke, drones, rockets, sparks) to offscreen buffer
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

      // Smoke puffs
      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const sm = smokePuffs[i];
        sm.life += dt;
        if (sm.life >= sm.maxLife) {
          smokePuffs.splice(i, 1);
          continue;
        }
        const p = sm.life / sm.maxLife;
        const r = sm.r + (sm.maxR - sm.r) * p;
        const a = sm.alpha * (1 - p);
        const grad = fxCtx.createRadialGradient(sm.x, sm.y, 0, sm.x, sm.y, r);
        grad.addColorStop(0, sm.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        fxCtx.save();
        fxCtx.globalAlpha = a;
        fxCtx.fillStyle = grad;
        fxCtx.beginPath();
        fxCtx.arc(sm.x, sm.y, r, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      // Sky flashes
      fxCtx.save();
      fxCtx.globalCompositeOperation = 'lighter';
      for (let i = skyFlashes.length - 1; i >= 0; i--) {
        const f = skyFlashes[i];
        f.alpha -= dt * 0.65;
        if (f.alpha <= 0.005) {
          skyFlashes.splice(i, 1);
          continue;
        }
        const grad = fxCtx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        grad.addColorStop(0, f.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        fxCtx.globalAlpha = f.alpha;
        fxCtx.fillStyle = grad;
        fxCtx.beginPath();
        fxCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();

      // Autonomous Drone Light Show
      updateAndDrawDrones(fxCtx, dt, tSec);

      // Schedule auto shells
      if (!prefersReducedMotion && nowMs >= nextAutoLaunchMs) {
        launchRocket(undefined, undefined, { size: state.hasCelebrated ? 1.0 + Math.random() * 0.34 : 0.88 + Math.random() * 0.28 });
        nextAutoLaunchMs = nowMs + autoLaunchIntervalMs();
      }

      // Rockets & Particles
      fxCtx.save();
      fxCtx.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.prevX = r.x;
        r.prevY = r.y;
        r.age += dt;
        r.vy += r.gravity * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;

        r.trailTimer += dt;
        if (r.trailTimer >= 0.022 && particles.length < MAX_PARTICLES) {
          r.trailTimer = 0;
          particles.push({
            x: r.x, y: r.y, prevX: r.prevX, prevY: r.prevY,
            vx: (Math.random() - 0.5) * 18, vy: 28 + Math.random() * 20,
            drag: 0.92, gravity: 65,
            life: 0, maxLife: 0.28 + Math.random() * 0.14,
            size: 1.55, color: r.palette[1], glitter: false
          });
        }

        fxCtx.strokeStyle = r.palette[0];
        fxCtx.lineWidth = 2.3;
        fxCtx.beginPath();
        fxCtx.moveTo(r.prevX, r.prevY);
        fxCtx.lineTo(r.x, r.y);
        fxCtx.stroke();

        if (r.age >= r.flightTime) {
          detonateRocket(r);
          rockets.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          if (p.split) {
            const pal = p.splitPalette;
            for (let k = 0; k < 4; k++) {
              const a = (Math.PI * 0.5 * k) + Math.random() * 0.25;
              const sp = 75 + Math.random() * 35;
              addParticle({
                x: p.x, y: p.y, prevX: p.x, prevY: p.y,
                vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                drag: 0.94, gravity: 95,
                life: 0, maxLife: 0.72 + Math.random() * 0.25,
                size: 1.75, color: pal[k % pal.length], glitter: true
              });
            }
          }
          particles.splice(i, 1);
          continue;
        }
        p.prevX = p.x;
        p.prevY = p.y;
        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const lifeRatio = 1 - p.life / p.maxLife;
        const flicker = p.glitter ? (Math.sin(nowMs * 0.055 + i * 1.9) > 0.12 ? 1 : 0.2) : 1;
        fxCtx.globalAlpha = Math.max(0, Math.min(1, Math.pow(lifeRatio, 1.45) * flicker));
        fxCtx.strokeStyle = p.color;
        fxCtx.lineWidth = p.size * (0.45 + 0.55 * lifeRatio);
        fxCtx.lineCap = 'round';
        fxCtx.beginPath();
        fxCtx.moveTo(p.prevX, p.prevY);
        fxCtx.lineTo(p.x, p.y);
        fxCtx.stroke();
      }
      fxCtx.restore();

      // Composite FX onto main sky
      ctx.drawImage(fxCanvas, 0, 0, width, horizonY);

      // 6. Harbor Water Base & Live Shimmering Reflections of fxCanvas!
      const waterH = height - horizonY;
      const wGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      wGrad.addColorStop(0, theme.waterTop);
      wGrad.addColorStop(1, theme.waterBot);
      ctx.fillStyle = wGrad;
      ctx.fillRect(0, horizonY, width, waterH);

      const strips = 24;
      const stripH = Math.ceil(waterH / strips);
      if (waterH > 2 && fxCanvas.width > 0 && fxCanvas.height > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let s = 0; s < strips; s++) {
          const ratio = s / strips; // 0 near horizon, 1 at bottom
          const sy = Math.max(0, horizonY - Math.floor((ratio + 0.04) * horizonY * 0.72));
          const sh = Math.max(2, Math.min(fxCanvas.height - sy, Math.floor((horizonY * 0.72) / strips)));
          if (sh <= 0) continue;
          const dy = horizonY + s * stripH;
          const wobble = Math.sin(tSec * 2.2 + s * 0.65) * (2.5 + ratio * 11);
          ctx.globalAlpha = (1 - ratio * 0.85) * 0.42;
          ctx.drawImage(fxCanvas, 0, sy, width, sh, wobble, dy, width, stripH + 1);
        }
        ctx.restore();
      }

      // Subtle horizon shimmer line
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let i = 0; i < 18; i++) {
        const rx = (i * 113 + tSec * 14 * (i % 2 === 0 ? 1 : -1) + width * 2) % width;
        const ry = horizonY + 8 + ((i * 29) % Math.max(20, waterH - 16));
        const rw = 24 + (i % 4) * 18;
        ctx.fillRect(rx, ry, rw, 1);
      }

      // 7. Skyline Silhouette & Aviation Beacons
      ctx.drawImage(skylineCanvas, 0, height - skylineCanvas.height);
      for (let i = 0; i < beacons.length; i++) {
        const b = beacons[i];
        const blink = 0.5 + 0.5 * Math.sin(tSec * 3.1 + b.phase);
        if (blink > 0.35) {
          ctx.fillStyle = `rgba(255, 86, 98, ${blink})`;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 8. Celebration Confetti Ribbons
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.life += dt;
        c.x += (c.vx + Math.sin(c.life * c.swaySpeed + c.swayPhase) * 32) * dt;
        c.y += c.vy * dt;
        c.rot += c.rotSpeed * dt;
        if (c.y > height + 30 || c.life >= c.maxLife) {
          confetti.splice(i, 1);
          continue;
        }
        const fade = c.life > c.maxLife - 1.5 ? (c.maxLife - c.life) / 1.5 : 1;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.globalAlpha = c.alpha * fade;
        ctx.fillStyle = c.color;
        const flip = Math.cos(c.life * 4.5 + c.swayPhase);
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5 * flip, c.w, c.h * Math.max(0.25, Math.abs(flip)));
        ctx.restore();
      }
    }

    updateCountdownFrame();
    requestAnimationFrame(stepSky);
  }

  // =========================================================================
  // COUNTDOWN, CELEBRATION & WORLD WAVE
  // =========================================================================
  function setRing(el, frac) {
    el.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, frac)))}`;
  }

  function animateDigit(el, valueStr, key) {
    if (state.lastDisplayed[key] !== valueStr) {
      el.textContent = valueStr;
      state.lastDisplayed[key] = valueStr;
      if (!prefersReducedMotion) {
        el.classList.remove('is-ticking');
        void el.offsetWidth;
        el.classList.add('is-ticking');
      }
    }
  }

  function updateModePill() {
    dom.modePill.classList.toggle('is-simulating', state.simMode !== 'live');
    dom.modePill.classList.toggle('is-celebrating', state.hasCelebrated);
    if (state.simMode === 'preview10') dom.modePillText.textContent = 'PREVIEW · FINAL 10 SECONDS';
    else if (state.simMode === 'celebrate') dom.modePillText.textContent = 'PREVIEW · MIDNIGHT FINALE';
    else if (state.hasCelebrated) dom.modePillText.textContent = `LIVE · WELCOME TO ${TARGET_YEAR}`;
    else dom.modePillText.textContent = `LIVE · ${friendlyZoneName(state.activeTz).toUpperCase()}`;
  }

  function triggerMidnightCelebration() {
    if (state.hasCelebrated) return;
    state.hasCelebrated = true;

    document.body.classList.remove('is-final-minute');
    document.body.classList.add('is-celebrating');
    dom.finalOverlay.hidden = true;
    dom.clockGrid.hidden = true;
    dom.precisionTicker.hidden = true;
    dom.celebrationPanel.hidden = false;
    dom.eyebrowText.textContent = 'Happy New Year';
    dom.heroSerif.textContent = 'Welcome to';
    dom.heroSubtitle.textContent =
      state.simMode !== 'live'
        ? 'Simulation complete — this exact choreography fires automatically at midnight.'
        : 'Midnight has arrived. Click or drag across the sky to keep launching shells.';

    dom.progressLabel.textContent = `${PREV_YEAR} Complete`;
    dom.progressBar.style.width = '100%';
    dom.progressPct.textContent = '100.00000%';
    dom.progressTrack.setAttribute('aria-valuenow', '100');

    dom.resetBtn.hidden = state.simMode === 'live';
    dom.celebrateBtn.querySelector('span').textContent = 'Replay Finale';
    updateModePill();

    triggerFlash(170);
    triggerShockwave();
    audio.playMidnightChime();
    spawnConfettiBurst(130);
    launchVFanFinale();

    if (state.droneFormation !== 'off') {
      setDroneFormation('2027', true);
      if (state.droneCycleTimer) clearInterval(state.droneCycleTimer);
      let idx = 0;
      state.droneCycleTimer = setInterval(() => {
        if (!state.hasCelebrated || state.droneFormation === 'off' || document.hidden) return;
        idx = (idx + 1) % FORMATIONS_CYCLE.length;
        setDroneFormation(FORMATIONS_CYCLE[idx], true);
      }, 9000);
    }

    if (state.finaleInterval) clearInterval(state.finaleInterval);
    state.finaleInterval = setInterval(() => {
      if (state.hasCelebrated && !document.hidden && !prefersReducedMotion && confetti.length < 45) {
        spawnConfettiBurst(40);
      }
    }, 3600);
  }

  function resetToLive() {
    state.simMode = 'live';
    state.hasCelebrated = false;
    state.lastFinalDigit = -1;
    state.lastDisplayed = { d: -1, h: -1, m: -1, s: -1 };
    if (state.finaleInterval) { clearInterval(state.finaleInterval); state.finaleInterval = null; }
    if (state.droneCycleTimer) { clearInterval(state.droneCycleTimer); state.droneCycleTimer = null; }

    document.body.classList.remove('is-final-minute', 'is-celebrating');
    dom.finalOverlay.hidden = true;
    dom.celebrationPanel.hidden = true;
    dom.clockGrid.hidden = false;
    dom.precisionTicker.hidden = false;
    dom.resetBtn.hidden = true;
    dom.eyebrowText.textContent = 'New Year’s Eve · Harbor Edition';
    dom.heroSerif.textContent = 'Counting down to';
    dom.heroSubtitle.textContent = 'Click or drag anywhere across the sky to launch shells — reflections ripple live across the harbor below.';
    dom.celebrateBtn.querySelector('span').textContent = 'Trigger Midnight';
    updateModePill();
    updateCountdownFrame();
  }

  function selectTimezone(tz, isLocal = false) {
    state.activeTz = tz;
    state.isLocalSelected = isLocal;
    state.targetUtcMs = getTargetUtcMs(TARGET_YEAR, tz);
    state.yearStartUtcMs = getTargetUtcMs(PREV_YEAR, tz);
    state.yearEnd2027UtcMs = getTargetUtcMs(TARGET_YEAR + 1, tz);
    resetToLive();
    updateWorldCards(Date.now());
    showToast(`Focused → ${friendlyZoneName(tz)}`);
  }

  function updateCountdownFrame() {
    const nowUtcMs = getNowUtcMs();
    const realNowMs = Date.now();
    const remainingMs = state.targetUtcMs - nowUtcMs;
    const shortTz = getShortTzLabel(realNowMs, state.activeTz);
    dom.tzActiveReadout.textContent = state.isLocalSelected
      ? `${friendlyZoneName(state.activeTz)} (${shortTz} · Local)`
      : `${friendlyZoneName(state.activeTz)} (${shortTz})`;

    if (remainingMs <= 0) {
      if (!state.hasCelebrated) triggerMidnightCelebration();
      const elapsedMs = Math.max(0, nowUtcMs - state.targetUtcMs);
      const totalSec = Math.floor(elapsedMs / 1000);
      dom.elapsedReadout.textContent = `${pad2(totalSec / 86400)}d ${pad2((totalSec % 86400) / 3600)}h ${pad2((totalSec % 3600) / 60)}m ${pad2(totalSec % 60)}s`;

      if (state.simMode === 'live' && nowUtcMs > state.targetUtcMs) {
        const y27Pct = Math.min(100, Math.max(0, ((nowUtcMs - state.targetUtcMs) / (state.yearEnd2027UtcMs - state.targetUtcMs)) * 100));
        dom.progressLabel.textContent = `${TARGET_YEAR} Progress`;
        dom.progressPct.textContent = `${y27Pct.toFixed(5)}%`;
        dom.progressBar.style.width = `${y27Pct}%`;
        dom.progressTrack.setAttribute('aria-valuenow', y27Pct.toFixed(2));
        const totalDays27 = Math.round((state.yearEnd2027UtcMs - state.targetUtcMs) / 86400000);
        dom.dayOfYearReadout.textContent = `Day ${Math.min(totalDays27, Math.floor(elapsedMs / 86400000) + 1)} of ${totalDays27}`;
      } else {
        dom.dayOfYearReadout.textContent = `Midnight · Jan 1, ${TARGET_YEAR}`;
      }
      dom.statSecondsLabel.textContent = `Seconds in ${TARGET_YEAR}`;
      dom.statSecondsLeft.textContent = totalSec.toLocaleString('en-US');
      dom.statSecondsSub.textContent = 'Since midnight';
    } else {
      const totalSec = Math.floor(remainingMs / 1000);
      const msPart = remainingMs % 1000;
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;

      animateDigit(dom.days, pad2(days), 'd');
      animateDigit(dom.hours, pad2(hours), 'h');
      animateDigit(dom.minutes, pad2(minutes), 'm');
      animateDigit(dom.seconds, pad2(seconds), 's');
      dom.tickerReadout.textContent = days > 0
        ? `T−${days}d ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}.${pad3(msPart)}`
        : `T−${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}.${pad3(msPart)}`;

      setRing(dom.ringDays, Math.min(1, days / 365));
      setRing(dom.ringHours, (hours + minutes / 60) / 24);
      setRing(dom.ringMinutes, (minutes + seconds / 60) / 60);
      setRing(dom.ringSeconds, (seconds + msPart / 1000) / 60);

      const totalYearMs = state.targetUtcMs - state.yearStartUtcMs;
      const elapsedYearMs = Math.max(0, Math.min(totalYearMs, nowUtcMs - state.yearStartUtcMs));
      const pct = (elapsedYearMs / totalYearMs) * 100;
      dom.progressLabel.textContent = `${PREV_YEAR} Completion`;
      dom.progressPct.textContent = `${pct.toFixed(5)}%`;
      dom.progressBar.style.width = `${pct}%`;
      dom.progressTrack.setAttribute('aria-valuenow', pct.toFixed(2));
      const totalDays26 = Math.round(totalYearMs / 86400000);
      dom.dayOfYearReadout.textContent = `Day ${Math.min(totalDays26, Math.floor(elapsedYearMs / 86400000) + 1)} of ${totalDays26}`;

      document.body.classList.toggle('is-final-minute', remainingMs <= 60000);
      if (remainingMs <= 10000) {
        const displayDigit = Math.max(1, Math.ceil(remainingMs / 1000));
        dom.finalOverlay.hidden = false;
        if (displayDigit !== state.lastFinalDigit) {
          state.lastFinalDigit = displayDigit;
          dom.finalDigit.textContent = String(displayDigit);
          if (!prefersReducedMotion) {
            dom.finalDigit.classList.remove('is-pop');
            void dom.finalDigit.offsetWidth;
            dom.finalDigit.classList.add('is-pop');
          }
          triggerShockwave();
          audio.playTick(displayDigit <= 3);
        }
      } else {
        dom.finalOverlay.hidden = true;
        state.lastFinalDigit = -1;
      }

      dom.statSecondsLabel.textContent = `Seconds to ${TARGET_YEAR}`;
      dom.statSecondsLeft.textContent = totalSec.toLocaleString('en-US');
      dom.statSecondsSub.textContent = `${friendlyZoneName(state.activeTz)} countdown`;
    }

    const realSec = Math.floor(realNowMs / 1000);
    if (realSec !== state.lastWorldRenderSec) {
      state.lastWorldRenderSec = realSec;
      updateTelemetryAndFooter(realNowMs);
      updateWorldCards(realNowMs);
    }
  }

  function updateTelemetryAndFooter(realNowMs) {
    const nowDate = new Date(realNowMs);
    dom.statLocalClock.textContent = nowDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    dom.statLocalDate.textContent = nowDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    dom.statSkyInfo.textContent = `${state.shellsLaunched} Shells · ${state.droneFormation.toUpperCase()}`;
    try {
      const targetLocalStr = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(state.targetUtcMs));
      dom.statTzTarget.textContent = `Midnight is ${targetLocalStr} your time`;
    } catch {
      dom.statTzTarget.textContent = `Jan 1, ${TARGET_YEAR} · 00:00`;
    }
    dom.footerDate.textContent = nowDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  // Global Midnight Wave
  const worldCardRefs = new Map();
  const waveStartUtc = getTargetUtcMs(TARGET_YEAR, WORLD_CITIES[0].tz);
  const waveEndUtc = getTargetUtcMs(TARGET_YEAR, WORLD_CITIES[WORLD_CITIES.length - 1].tz);
  const waveSpanUtc = waveEndUtc - waveStartUtc;

  function buildWorldGrid() {
    dom.worldGrid.textContent = '';
    dom.wavePins.textContent = '';
    const nowMs = Date.now();
    for (const item of WORLD_CITIES) {
      const targetUtcMs = getTargetUtcMs(TARGET_YEAR, item.tz);
      if (targetUtcMs <= nowMs) state.knownArrivedCities.add(item.id);

      const pinPct = ((targetUtcMs - waveStartUtc) / waveSpanUtc) * 100;
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'wave-pin';
      pin.style.left = `${pinPct}%`;
      pin.textContent = item.city.split(' ')[0];
      pin.addEventListener('click', () => selectTimezone(item.tz, item.tz === localTz));
      dom.wavePins.appendChild(pin);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'world-card';
      const top = document.createElement('div');
      top.className = 'world-top';
      const cityEl = document.createElement('span');
      cityEl.className = 'world-city';
      cityEl.textContent = item.city;
      const badgeEl = document.createElement('span');
      badgeEl.className = 'world-badge';
      badgeEl.textContent = '2026';
      top.append(cityEl, badgeEl);
      const countryEl = document.createElement('span');
      countryEl.className = 'world-country';
      countryEl.textContent = item.country;
      const cdEl = document.createElement('span');
      cdEl.className = 'world-countdown';
      cdEl.textContent = '--:--:--';
      const localEl = document.createElement('span');
      localEl.className = 'world-local';
      localEl.textContent = 'Local --:--';
      btn.append(top, countryEl, cdEl, localEl);
      btn.addEventListener('click', () => selectTimezone(item.tz, item.tz === localTz));
      dom.worldGrid.appendChild(btn);

      worldCardRefs.set(item.tz, { item, btn, pin, badgeEl, cdEl, localEl, targetUtcMs });
    }
  }

  function updateWorldCards(realNowMs) {
    let arrivedCount = 0;
    for (const [tz, ref] of worldCardRefs.entries()) {
      const diff = ref.targetUtcMs - realNowMs;
      const arrived = diff <= 0;
      if (arrived) {
        arrivedCount++;
        if (!state.knownArrivedCities.has(ref.item.id)) {
          state.knownArrivedCities.add(ref.item.id);
          showToast(`${ref.item.city} just entered ${TARGET_YEAR}`);
          launchVFanFinale();
        }
      }
      const isSelected = state.activeTz === tz;
      ref.btn.classList.toggle('is-arrived', arrived);
      ref.btn.classList.toggle('is-selected', isSelected);
      ref.pin.classList.toggle('is-arrived', arrived);
      ref.pin.classList.toggle('is-selected', isSelected);
      ref.badgeEl.textContent = arrived ? 'IN 2027' : '2026';
      ref.cdEl.textContent = arrived ? `Live +${formatCompactDuration(-diff)}` : `T−${formatCompactDuration(diff)}`;
      try {
        const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(realNowMs));
        ref.localEl.textContent = `Local ${localTime} · ${getShortTzLabel(realNowMs, tz)}`;
      } catch {
        ref.localEl.textContent = tz;
      }
    }

    const sweepPct = Math.max(0, Math.min(100, ((realNowMs - waveStartUtc) / waveSpanUtc) * 100));
    dom.waveSweepFill.style.width = `${sweepPct}%`;
    dom.waveCursor.style.left = `${sweepPct}%`;
    dom.waveProgressLabel.textContent = sweepPct >= 100
      ? '100% — Every tracked zone is in 2027'
      : sweepPct <= 0
        ? '0% — Kiritimati celebrates first'
        : `${sweepPct.toFixed(1)}% of midnight sweep complete`;

    dom.statCitiesDone.textContent = `${arrivedCount} / ${WORLD_CITIES.length}`;
    dom.statCitiesSub.textContent = arrivedCount === WORLD_CITIES.length
      ? 'Every hub is in 2027'
      : `${WORLD_CITIES.length - arrivedCount} still counting down`;
    dom.useLocalBtn.classList.toggle('is-active', state.isLocalSelected);
  }

  // =========================================================================
  // HD PNG GREETING CARD STUDIO
  // =========================================================================
  function renderGreetingCard(canvas, cw, ch) {
    const c = canvas.getContext('2d');
    const theme = activeTheme();
    const scale = cw / 800;
    const name = (dom.cardNameInput.value || '').trim();
    const note = (dom.cardNoteInput.value || '').trim() || 'Wishing you bold beginnings, clarity, and unforgettable nights.';

    // Deep gradient backdrop
    const bg = c.createLinearGradient(0, 0, cw, ch);
    bg.addColorStop(0, theme.cardBg1);
    bg.addColorStop(0.55, theme.cardBg2);
    bg.addColorStop(1, theme.cardBg1);
    c.fillStyle = bg;
    c.fillRect(0, 0, cw, ch);

    // Subtle radial bloom
    const glow = c.createRadialGradient(cw * 0.5, ch * 0.44, 0, cw * 0.5, ch * 0.44, cw * 0.52);
    glow.addColorStop(0, theme.aurora[0]);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, cw, ch);

    // Seeded stars & stylized firework bursts
    const rand = seededRand(777);
    for (let i = 0; i < 65; i++) {
      c.fillStyle = `rgba(255,248,230,${0.25 + rand() * 0.65})`;
      c.beginPath();
      c.arc(rand() * cw, rand() * ch * 0.78, (0.8 + rand() * 1.4) * scale, 0, Math.PI * 2);
      c.fill();
    }

    const bursts = [
      { bx: cw * 0.16, by: ch * 0.25, br: 68 * scale, pal: theme.palettes[0] },
      { bx: cw * 0.84, by: ch * 0.23, br: 76 * scale, pal: theme.palettes[1] },
      { bx: cw * 0.75, by: ch * 0.46, br: 42 * scale, pal: theme.palettes[2] }
    ];
    for (const b of bursts) {
      const rays = 28;
      for (let i = 0; i < rays; i++) {
        const a = (Math.PI * 2 * i) / rays;
        const inner = b.br * 0.18;
        const outer = b.br * (0.72 + (i % 3) * 0.16);
        const g = c.createLinearGradient(
          b.bx + Math.cos(a) * inner, b.by + Math.sin(a) * inner,
          b.bx + Math.cos(a) * outer, b.by + Math.sin(a) * outer
        );
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(1, b.pal[i % b.pal.length]);
        c.strokeStyle = g;
        c.lineWidth = 1.6 * scale;
        c.beginPath();
        c.moveTo(b.bx + Math.cos(a) * inner, b.by + Math.sin(a) * inner);
        c.lineTo(b.bx + Math.cos(a) * outer, b.by + Math.sin(a) * outer);
        c.stroke();
      }
    }

    // Refined frame border
    c.strokeStyle = theme.cardAccent;
    c.globalAlpha = 0.35;
    c.lineWidth = 1.5 * scale;
    c.strokeRect(24 * scale, 24 * scale, cw - 48 * scale, ch - 48 * scale);
    c.globalAlpha = 1;

    // Typography
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = theme.cardAccent;
    c.font = `500 ${13 * scale}px "JetBrains Mono", monospace`;
    c.fillText('MMXXVI  →  MMXXVII', cw / 2, ch * 0.22);

    c.fillStyle = '#f5f7fc';
    c.font = `italic 400 ${36 * scale}px "Instrument Serif", Georgia, serif`;
    c.fillText('Happy New Year', cw / 2, ch * 0.32);

    const yg = c.createLinearGradient(0, ch * 0.38, 0, ch * 0.64);
    yg.addColorStop(0, '#fffdf5');
    yg.addColorStop(0.55, theme.cardAccent);
    yg.addColorStop(1, '#8c6930');
    c.fillStyle = yg;
    c.font = `700 ${132 * scale}px "Space Grotesk", sans-serif`;
    c.fillText('2027', cw / 2, ch * 0.51);

    c.fillStyle = 'rgba(226,232,244,0.88)';
    c.font = `400 ${17 * scale}px "Space Grotesk", sans-serif`;
    c.fillText(note, cw / 2, ch * 0.72, cw - 110 * scale);

    c.fillStyle = theme.cardAccent;
    c.font = `500 ${13 * scale}px "JetBrains Mono", monospace`;
    c.fillText(name ? `— ${name.toUpperCase()}` : '— WITH WARMEST WISHES', cw / 2, ch * 0.82);
  }

  function downloadGreetingCard() {
    const out = document.createElement('canvas');
    out.width = 1600;
    out.height = 900;
    renderGreetingCard(out, 1600, 900);
    const link = document.createElement('a');
    link.download = 'happy-new-year-2027.png';
    link.href = out.toDataURL('image/png');
    link.click();
    showToast('Downloaded HD 2027 card (PNG)');
  }

  // =========================================================================
  // TIME CAPSULE (localStorage, XSS-safe)
  // =========================================================================
  function loadCapsule() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x.text === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveCapsule(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch { /* ignore */ }
  }

  let capsuleItems = loadCapsule();

  function renderCapsule() {
    dom.capsuleList.textContent = '';
    dom.capsuleCount.textContent = `${capsuleItems.length} saved`;
    if (capsuleItems.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'capsule-empty';
      empty.textContent = 'Your 2027 capsule is empty — add a goal above or tap a quick prompt.';
      dom.capsuleList.appendChild(empty);
      return;
    }
    for (const item of capsuleItems) {
      const li = document.createElement('li');
      li.className = `capsule-item${item.done ? ' is-done' : ''}`;
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'capsule-check';
      checkBtn.setAttribute('aria-label', item.done ? 'Mark incomplete' : 'Mark complete');
      checkBtn.setAttribute('aria-pressed', String(Boolean(item.done)));
      if (item.done) {
        checkBtn.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      }
      checkBtn.addEventListener('click', () => {
        item.done = !item.done;
        saveCapsule(capsuleItems);
        renderCapsule();
      });

      const textSpan = document.createElement('span');
      textSpan.className = 'capsule-text';
      textSpan.textContent = item.text;

      const stampSpan = document.createElement('span');
      stampSpan.className = 'capsule-stamp';
      stampSpan.textContent = item.date || 'Dec 2026';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'capsule-delete';
      delBtn.setAttribute('aria-label', 'Delete note');
      delBtn.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
      delBtn.addEventListener('click', () => {
        capsuleItems = capsuleItems.filter((x) => x.id !== item.id);
        saveCapsule(capsuleItems);
        renderCapsule();
      });

      li.append(checkBtn, textSpan, stampSpan, delBtn);
      dom.capsuleList.appendChild(li);
    }
  }

  function addCapsuleNote(text) {
    const clean = text.trim();
    if (!clean) return;
    capsuleItems.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: clean.slice(0, 140),
      done: false,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    });
    saveCapsule(capsuleItems);
    renderCapsule();
    showToast('Saved to 2027 time capsule');
  }

  // =========================================================================
  // INTERACTIONS: 3D TILT, SPOTLIGHT, SKY DRAG, STUDIO & SHORTCUTS
  // =========================================================================
  if (isFinePointer && !prefersReducedMotion) {
    window.addEventListener('pointermove', (e) => {
      dom.cursorAura.style.opacity = '1';
      dom.cursorAura.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;

      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      dom.heroTilt.style.transform = `rotateY(${(nx * 3.2).toFixed(2)}deg) rotateX(${(-ny * 2.6).toFixed(2)}deg)`;
    });

    document.querySelectorAll('.clock-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
        card.style.setProperty('--my', `${((e.clientY - rect.top) / rect.height) * 100}%`);
      });
    });
  }

  dom.canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    isDraggingSky = true;
    lastDragLaunchMs = performance.now();
    launchRocket(e.clientX, Math.max(48, Math.min(e.clientY, horizonY * 0.8)), { fast: true, size: 1.0 + Math.random() * 0.34 });
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDraggingSky) return;
    const now = performance.now();
    if (now - lastDragLaunchMs > 170) {
      lastDragLaunchMs = now;
      launchRocket(e.clientX, Math.max(48, Math.min(e.clientY, horizonY * 0.8)), { fast: true, size: 0.85 + Math.random() * 0.25 });
    }
  });

  window.addEventListener('pointerup', () => { isDraggingSky = false; });

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    dom.soundBtn.setAttribute('aria-pressed', String(state.soundEnabled));
    if (state.soundEnabled) {
      audio.unlock();
      audio.playTick(false);
      showToast('Synthesized audio enabled');
    } else {
      showToast('Audio muted');
    }
  }

  function toggleStudio(force) {
    const open = force !== undefined ? force : dom.studioDrawer.hidden;
    dom.studioDrawer.hidden = !open;
    dom.studioToggleBtn.setAttribute('aria-expanded', String(open));
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  dom.soundBtn.addEventListener('click', toggleSound);
  dom.droneBtn.addEventListener('click', () => {
    if (state.droneFormation === 'off') setDroneFormation('2027');
    else {
      const nextIdx = (FORMATIONS_CYCLE.indexOf(state.droneFormation) + 1) % (FORMATIONS_CYCLE.length + 1);
      setDroneFormation(nextIdx === FORMATIONS_CYCLE.length ? 'off' : FORMATIONS_CYCLE[nextIdx]);
    }
  });
  dom.studioToggleBtn.addEventListener('click', () => toggleStudio());
  dom.studioCloseBtn.addEventListener('click', () => toggleStudio(false));
  dom.barrageBtn.addEventListener('click', () => { audio.unlock(); launchVFanFinale(); showToast('V-Fan finale launched'); });
  dom.studioBarrageBtn.addEventListener('click', () => { audio.unlock(); launchVFanFinale(); });
  dom.studioCardBtn.addEventListener('click', () => { toggleStudio(false); dom.cardPreviewCanvas.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  dom.fullscreenBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => dom.fullscreenBtn.classList.toggle('is-fullscreen', Boolean(document.fullscreenElement)));

  document.querySelectorAll('[data-theme-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTheme(btn.getAttribute('data-theme-pick'));
      showToast(`Theme → ${btn.getAttribute('data-theme-pick').toUpperCase()}`);
    });
  });

  document.querySelectorAll('[data-formation]').forEach((btn) => {
    btn.addEventListener('click', () => setDroneFormation(btn.getAttribute('data-formation')));
  });

  document.querySelectorAll('[data-shell]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.shellMode = btn.getAttribute('data-shell');
      document.querySelectorAll('[data-shell]').forEach((b) => b.classList.toggle('is-active', b === btn));
      showToast(`Shell → ${state.shellMode.toUpperCase()}`);
    });
  });

  document.querySelectorAll('[data-intensity]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.intensity = btn.getAttribute('data-intensity');
      document.querySelectorAll('[data-intensity]').forEach((b) => b.classList.toggle('is-active', b === btn));
      nextAutoLaunchMs = performance.now() + 200;
      showToast(`Intensity → ${state.intensity.toUpperCase()}`);
    });
  });

  dom.preview10sBtn.addEventListener('click', () => {
    audio.unlock();
    resetToLive();
    state.simMode = 'preview10';
    state.simAnchorPerfMs = performance.now();
    state.simStartUtcMs = state.targetUtcMs - 10150;
    dom.resetBtn.hidden = false;
    updateModePill();
    updateCountdownFrame();
    showToast('Previewing final 10 seconds');
  });

  dom.celebrateBtn.addEventListener('click', () => {
    audio.unlock();
    if (state.hasCelebrated) {
      triggerFlash(150);
      triggerShockwave();
      audio.playMidnightChime();
      spawnConfettiBurst(110);
      launchVFanFinale();
    } else {
      state.simMode = 'celebrate';
      state.simAnchorPerfMs = performance.now();
      state.simStartUtcMs = state.targetUtcMs;
      state.hasCelebrated = false;
      dom.resetBtn.hidden = false;
      dom.finalOverlay.hidden = true;
      triggerMidnightCelebration();
    }
  });

  dom.resetBtn.addEventListener('click', resetToLive);
  dom.useLocalBtn.addEventListener('click', () => selectTimezone(localTz, true));

  dom.cardNameInput.addEventListener('input', () => renderGreetingCard(dom.cardPreviewCanvas, 800, 450));
  dom.cardNoteInput.addEventListener('input', () => renderGreetingCard(dom.cardPreviewCanvas, 800, 450));
  dom.downloadCardBtn.addEventListener('click', downloadGreetingCard);

  dom.capsuleForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addCapsuleNote(dom.capsuleInput.value);
    dom.capsuleInput.value = '';
  });

  document.querySelectorAll('.prompt-chip').forEach((chip) => {
    chip.addEventListener('click', () => addCapsuleNote(chip.getAttribute('data-prompt') || ''));
  });

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space') {
      e.preventDefault();
      audio.unlock();
      launchRocket(width * (0.16 + Math.random() * 0.68), horizonY * (0.18 + Math.random() * 0.34), { fast: true, size: 1.1 });
    } else if (e.key === 'b' || e.key === 'B') {
      audio.unlock();
      launchVFanFinale();
    } else if (e.key === 'd' || e.key === 'D') {
      dom.droneBtn.click();
    } else if (e.key === 's' || e.key === 'S') {
      toggleStudio();
    } else if (e.key === 'm' || e.key === 'M') {
      toggleSound();
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    } else if (e.key === 'r' || e.key === 'R') {
      resetToLive();
    }
  });

  window.addEventListener('resize', resizeCanvas);

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  resizeCanvas();
  buildWorldGrid();
  renderCapsule();
  renderGreetingCard(dom.cardPreviewCanvas, 800, 450);
  updateModePill();
  updateCountdownFrame();
  updateWorldCards(Date.now());

  if (!prefersReducedMotion) {
    setTimeout(() => launchRocket(width * 0.24, horizonY * 0.3, { silent: true, shellType: 'willow', size: 1.05 }), 260);
    setTimeout(() => launchRocket(width * 0.76, horizonY * 0.26, { silent: true, shellType: 'ring', size: 1.05 }), 640);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      buildFormations();
      assignDroneTargets(state.droneFormation);
      renderGreetingCard(dom.cardPreviewCanvas, 800, 450);
    }).catch(() => {});
  }

  requestAnimationFrame(stepSky);
})();
