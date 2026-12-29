/* ==========================================================================
   KINETIC MONOCHORD — PHASE 1
   Single-screen 2D HTML5 Canvas acoustic resonance game.
   Consistent logical resolution: 1280 x 720 (16:9), DPR-scaled crispness.
   ========================================================================== */

(() => {
  "use strict";

  // ------------------------------------------------------------------------
  // 1. LOGICAL CONFIGURATION & CONSTANTS
  // ------------------------------------------------------------------------
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const STRING_CONFIG = {
    xLeft: 124,          // Fixed Nut position
    xRight: 1156,        // Fixed End Bridge position
    y: 416,              // String baseline Y
    length: 1032,        // Total open sounding length (px)
    baseFreq: 220.0,     // A3 fundamental frequency (Hz)
    minRatio: 0.24,      // Shortest bridge stop (~A5)
    maxRatio: 1.0,       // Open string (A3)
    modes: 7,            // Standing wave harmonic modes
  };

  // Pure Just Intonation harmonic intervals mapped to string length ratios
  // Length ratio L/L0 produces pitch ratio f/f0 = L0/L.
  const HARMONICS = [
    { id: "1:1",  ratio: 1 / 1,  label: "1:1",  note: "A3",  interval: "Unison",        tier: 1 },
    { id: "8:9",  ratio: 8 / 9,  label: "8:9",  note: "B3",  interval: "Major 2nd",     tier: 2 },
    { id: "5:6",  ratio: 5 / 6,  label: "5:6",  note: "C4",  interval: "Minor 3rd",     tier: 2 },
    { id: "4:5",  ratio: 4 / 5,  label: "4:5",  note: "C#4", interval: "Major 3rd",     tier: 2 },
    { id: "3:4",  ratio: 3 / 4,  label: "3:4",  note: "D4",  interval: "Perfect 4th",   tier: 1 },
    { id: "2:3",  ratio: 2 / 3,  label: "2:3",  note: "E4",  interval: "Perfect 5th",   tier: 1 },
    { id: "3:5",  ratio: 3 / 5,  label: "3:5",  note: "F#4", interval: "Major 6th",     tier: 2 },
    { id: "8:15", ratio: 8 / 15, label: "8:15", note: "G#4", interval: "Major 7th",     tier: 3 },
    { id: "1:2",  ratio: 1 / 2,  label: "1:2",  note: "A4",  interval: "Octave",        tier: 1 },
    { id: "2:5",  ratio: 2 / 5,  label: "2:5",  note: "C#5", interval: "Major 10th",    tier: 3 },
    { id: "3:8",  ratio: 3 / 8,  label: "3:8",  note: "D5",  interval: "Perfect 11th",  tier: 3 },
    { id: "1:3",  ratio: 1 / 3,  label: "1:3",  note: "E5",  interval: "Twelfth",       tier: 2 },
    { id: "1:4",  ratio: 1 / 4,  label: "1:4",  note: "A5",  interval: "Double Octave", tier: 3 },
  ];

  // Number-key quick-focus shortcuts in harmonic order
  const QUICK_RATIOS = [1 / 1, 8 / 9, 5 / 6, 4 / 5, 3 / 4, 2 / 3, 3 / 5, 1 / 2, 1 / 3];

  const PALETTE = {
    bgDeep: "#0e1116",
    bgBoard: "#171b22",
    bgBoardLight: "#1f2530",
    brassDark: "#7b5825",
    brassMid: "#c9974c",
    brassLight: "#f4d38c",
    ivory: "#f4eee2",
    ivoryMuted: "#a8a296",
    ivoryDim: "#68665f",
    teal: "#3be8d0",
    tealSoft: "rgba(59, 232, 208, 0.28)",
    amber: "#ffaa4c",
    amberSoft: "rgba(255, 170, 76, 0.28)",
    crimson: "#ff6666",
    crimsonSoft: "rgba(255, 102, 102, 0.28)",
    gridLine: "rgba(217, 167, 90, 0.06)",
    stringIdle: "#d8ceb8",
    stringMuted: "#474a50",
  };

  const STATE = {
    MAIN_MENU: "MAIN_MENU",
    LEVEL_SELECT: "LEVEL_SELECT",
    GAMEPLAY: "GAMEPLAY",
    FREEPLAY: "FREEPLAY",
    PAUSE: "PAUSE",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
  };

  // Six progressively challenging acoustic levels for Level Selection
  const LEVELS = [
    { id: 1, numeral: "I",   name: "First Pulse",       ratios: ["1:2"],                                                                      targetHits: 1,  duration: 24.0, perfectTol: 18, goodTol: 42, desc: "Learn Bridge Alignment (1:2)", tutorial: true },
    { id: 2, numeral: "II",  name: "Split Lanes",       ratios: ["2:3", "3:4", "1:2"],                                                      targetHits: 3,  duration: 16.0, perfectTol: 15, goodTol: 34, desc: "Two bridges • Two exact ratios", dualLane: true },
    { id: 3, numeral: "III", name: "Mirror Coupling",   ratios: ["1:1", "1:2", "2:3", "3:4", "4:5", "5:6"],                                 targetHits: 6,  duration: 7.5, perfectTol: 13, goodTol: 29, desc: "Switches & 45° Mirrors", requireMirrors: 1 },
    { id: 4, numeral: "IV",  name: "Harmonic Sixths",   ratios: ["1:2", "2:3", "3:4", "4:5", "5:6", "3:5", "8:9"],                          targetHits: 7,  duration: 6.4, perfectTol: 12, goodTol: 25, desc: "Tighter wind • 2 Mirrors", requireMirrors: 2 },
    { id: 5, numeral: "V",   name: "Overtones",         ratios: ["1:2", "2:3", "3:4", "4:5", "3:5", "1:3", "2:5"],                          targetHits: 8,  duration: 5.5, perfectTol: 11, goodTol: 23, desc: "Gusts & 3 Mirrors", requireMirrors: 3 },
    { id: 6, numeral: "VI",  name: "Grand Monochord",   ratios: ["1:1", "8:9", "5:6", "4:5", "3:4", "2:3", "3:5", "8:15", "1:2", "2:5", "3:8", "1:3", "1:4"], targetHits: 10, duration: 4.8, perfectTol: 9,  goodTol: 20, desc: "Full Coupled Spectrum", requireMirrors: 3 },
  ];

  const STORAGE_KEY_BEST = "kinetic_monochord_best_v1";
  const STORAGE_KEY_PROGRESS = "kinetic_monochord_progress_v1";

  // ------------------------------------------------------------------------
  // 2. UTILITY FUNCTIONS
  // ------------------------------------------------------------------------
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function ratioToX(ratio) {
    return STRING_CONFIG.xLeft + ratio * STRING_CONFIG.length;
  }

  function xToRatio(x) {
    return clamp((x - STRING_CONFIG.xLeft) / STRING_CONFIG.length, STRING_CONFIG.minRatio, STRING_CONFIG.maxRatio);
  }

  function ratioToFreq(ratio) {
    return STRING_CONFIG.baseFreq / clamp(ratio, 0.1, 1.5);
  }

  function centsBetween(freqA, freqB) {
    return 1200 * Math.log2(freqA / freqB);
  }

  function findNearestHarmonic(ratio) {
    let best = HARMONICS[0];
    let bestAbsCents = Infinity;
    const f = ratioToFreq(ratio);
    for (let i = 0; i < HARMONICS.length; i++) {
      const h = HARMONICS[i];
      const absC = Math.abs(centsBetween(f, ratioToFreq(h.ratio)));
      if (absC < bestAbsCents) {
        bestAbsCents = absC;
        best = h;
      }
    }
    return {
      harmonic: best,
      cents: centsBetween(f, ratioToFreq(best.ratio)),
      absCents: bestAbsCents,
    };
  }

  function formatSignedCents(cents) {
    const r = Math.round(cents);
    if (r === 0) return "0¢";
    return (r > 0 ? "+" : "") + r + "¢";
  }

  /**
   * Computes exact string division metrics for the movable bridge relative to
   * total string length and the current target harmonic ratio.
   */
  function calculateStringDivision(bridgeRatio, targetHarmonic, perfectTol = 12, goodTol = 28) {
    const lengthRatio = clamp(bridgeRatio, STRING_CONFIG.minRatio, STRING_CONFIG.maxRatio);
    const activeLengthPx = lengthRatio * STRING_CONFIG.length;
    const pitchRatio = 1 / lengthRatio;
    const frequencyHz = STRING_CONFIG.baseFreq * pitchRatio;
    const targetRatio = targetHarmonic ? targetHarmonic.ratio : 1;
    const targetFreq = STRING_CONFIG.baseFreq / targetRatio;
    const centsError = centsBetween(frequencyHz, targetFreq);
    const absCents = Math.abs(centsError);
    const deltaRatio = lengthRatio - targetRatio;
    const deltaPx = deltaRatio * STRING_CONFIG.length;
    const isExactMatch = absCents <= perfectTol;
    const isCloseMatch = absCents <= goodTol;
    return {
      lengthRatio,
      activeLengthPx,
      pitchRatio,
      frequencyHz,
      targetRatio,
      deltaRatio,
      deltaPx,
      centsError,
      absCents,
      isExactMatch,
      isCloseMatch,
    };
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  // ------------------------------------------------------------------------
  // 3. WEB AUDIO SYNTHESIS ENGINE
  // ------------------------------------------------------------------------
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.delay = null;
      this.delayGain = null;
      this.muted = false;
      this.lastTickTime = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.42;

        // Subtle warm chamber delay for acoustic body
        this.delay = this.ctx.createDelay(0.6);
        this.delay.delayTime.value = 0.19;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.24;
        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 1800;

        this.delayGain = this.ctx.createGain();
        this.delayGain.gain.value = 0.22;

        this.master.connect(this.ctx.destination);
        this.master.connect(this.delay);
        this.delay.connect(lp);
        lp.connect(feedback);
        feedback.connect(this.delay);
        lp.connect(this.delayGain);
        this.delayGain.connect(this.ctx.destination);
      }

      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.03);
      }
      return this.muted;
    }

    pluck(freq, pluckPos = 0.35, gainScale = 1.0, quality = "neutral") {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const bodyGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";

      const isMiss = quality === "miss";
      const startCutoff = isMiss ? freq * 2.2 : Math.min(9500, freq * 12);
      const endCutoff = Math.max(260, freq * 1.4);
      const duration = isMiss ? 0.45 : quality === "perfect" ? 2.5 : 1.75;

      filter.frequency.setValueAtTime(startCutoff, now);
      filter.frequency.exponentialRampToValueAtTime(endCutoff, now + duration * 0.72);
      filter.Q.value = isMiss ? 1.0 : 2.1;

      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(0.55 * gainScale, now + 0.008);
      bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      filter.connect(bodyGain);
      bodyGain.connect(this.master);

      // Additive harmonic partials shaped by sin(n * pi * pluckPos)
      const partials = isMiss ? 3 : 6;
      for (let n = 1; n <= partials; n++) {
        const osc = this.ctx.createOscillator();
        const partialGain = this.ctx.createGain();
        const modeAmp = Math.abs(Math.sin(n * Math.PI * clamp(pluckPos, 0.08, 0.92)));
        const amp = (1 / Math.pow(n, 1.32)) * (0.28 + 0.72 * modeAmp);

        osc.type = n === 1 ? "triangle" : "sine";
        // Subtle inharmonicity / dissonance when missed
        const detune = isMiss ? (n % 2 === 0 ? 48 : -34) : (n * n * 0.35);
        osc.frequency.setValueAtTime(freq * n, now);
        osc.detune.setValueAtTime(detune, now);

        const partialDecay = duration / (1 + (n - 1) * 0.58);
        partialGain.gain.setValueAtTime(0.0001, now);
        partialGain.gain.linearRampToValueAtTime(amp * 0.48, now + 0.005);
        partialGain.gain.exponentialRampToValueAtTime(0.0001, now + partialDecay);

        osc.connect(partialGain);
        partialGain.connect(filter);
        osc.start(now);
        osc.stop(now + partialDecay + 0.05);
      }

      // Short wooden pluck transient
      const noiseLen = Math.floor(this.ctx.sampleRate * 0.025);
      const buf = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (noiseLen * 0.25));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const nFilter = this.ctx.createBiquadFilter();
      nFilter.type = "bandpass";
      nFilter.frequency.value = Math.min(4000, freq * 4.5);
      nFilter.Q.value = 1.8;
      const nGain = this.ctx.createGain();
      nGain.gain.value = 0.22 * gainScale;
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(this.master);
      noise.start(now);

      // Sympathetic fifth chime on PERFECT resonance
      if (quality === "perfect") {
        this.chime(freq * 1.5, 0.04, 0.12, 1.3);
        this.chime(freq * 2.0, 0.09, 0.09, 1.6);
      } else if (quality === "good") {
        this.chime(freq * 2.0, 0.05, 0.06, 0.9);
      }
    }

    chime(freq, delaySec, vol, dur) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    tickBridge() {
      if (!this.ctx || this.muted || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      if (now - this.lastTickTime < 0.055) return;
      this.lastTickTime = now;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.025);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    uiClick() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.045);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  }

  // ------------------------------------------------------------------------
  // 4. STANDING WAVE & VISUAL EFFECTS
  // ------------------------------------------------------------------------
  class MonochordString {
    constructor() {
      this.modes = [];
      for (let n = 1; n <= STRING_CONFIG.modes; n++) {
        this.modes.push({
          n,
          amp: 0,
          phase: 0,
          omega: 0,
          decay: 1.4,
        });
      }
      this.glow = 0;
      this.glowColor = PALETTE.brassLight;
      this.shakeTime = 0;
    }

    excite(strength, pluckPos = 0.35, color = PALETTE.brassLight, dissonant = false) {
      const p = clamp(pluckPos, 0.08, 0.92);
      for (let i = 0; i < this.modes.length; i++) {
        const m = this.modes[i];
        const shape = Math.sin(m.n * Math.PI * p);
        const targetAmp = strength * (44 / Math.pow(m.n, 1.38)) * (0.28 + 0.72 * Math.abs(shape));
        m.amp = Math.max(m.amp * 0.35, targetAmp);
        m.phase = shape >= 0 ? 0 : Math.PI;
        // Visualized standing-wave angular frequency scales with pitch ratio (bridge position)
        const pitchScale = clamp(1 / clamp(this.lastRatio || 0.66, 0.25, 1.0), 1.0, 2.2);
        m.omega = dissonant ? (24 + m.n * 18.5) : (20 + m.n * 15.0) * (0.72 + 0.36 * pitchScale);
        m.decay = dissonant ? 3.2 + m.n * 0.85 : 1.05 + m.n * 0.42;
      }
      this.glow = Math.min(1.0, this.glow + strength * 0.9);
      this.glowColor = color;
      if (dissonant) {
        this.shakeTime = 0.28;
      }
    }

    ambientShimmer(dt, time) {
      const m1 = this.modes[0];
      const m2 = this.modes[1];
      m1.amp = Math.max(m1.amp, 2.6 + Math.sin(time * 0.9) * 1.1);
      m1.omega = 9;
      m1.decay = 0.1;
      m2.amp = Math.max(m2.amp, 1.2 + Math.cos(time * 1.3) * 0.5);
      m2.omega = 15;
      m2.decay = 0.1;
      this.glow = Math.max(0.18, this.glow - dt * 0.4);
      this.glowColor = PALETTE.brassLight;
    }

    sympatheticHum(dt, proximity, ratio) {
      // Gently excites the string as the bridge approaches the target ratio
      this.lastRatio = ratio;
      const p = clamp(proximity, 0, 1);
      if (p <= 0.05) return;
      const targetAmp = p * 9.5;
      const m1 = this.modes[0];
      const m2 = this.modes[1];
      m1.amp = Math.max(m1.amp, lerp(m1.amp, targetAmp, Math.min(1, dt * 8)));
      m1.omega = 18 * (0.8 + 0.35 / clamp(ratio, 0.3, 1.0));
      m1.decay = 0.25;
      m2.amp = Math.max(m2.amp, lerp(m2.amp, targetAmp * 0.42, Math.min(1, dt * 8)));
      m2.omega = 30 * (0.8 + 0.35 / clamp(ratio, 0.3, 1.0));
      m2.decay = 0.35;
      this.glow = Math.max(this.glow, p * 0.58);
      if (p > 0.72) {
        this.glowColor = PALETTE.brassLight;
      } else {
        this.glowColor = PALETTE.teal;
      }
    }

    update(dt) {
      for (let i = 0; i < this.modes.length; i++) {
        const m = this.modes[i];
        m.phase += m.omega * dt;
        m.amp *= Math.exp(-m.decay * dt);
        if (m.amp < 0.04) m.amp = 0;
      }
      this.glow = Math.max(0, this.glow - dt * 0.95);
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    displacementAt(u) {
      let y = 0;
      for (let i = 0; i < this.modes.length; i++) {
        const m = this.modes[i];
        if (m.amp <= 0.04) continue;
        y += m.amp * Math.sin(m.n * Math.PI * u) * Math.sin(m.phase);
      }
      return y;
    }

    energy() {
      let sum = 0;
      for (let i = 0; i < this.modes.length; i++) {
        sum += this.modes[i].amp;
      }
      return clamp(sum / 46, 0, 1);
    }
  }

  // ------------------------------------------------------------------------
  // 5. CORE RENDERING ENGINE, BACKGROUND & GAME LOOP
  // ------------------------------------------------------------------------

  /**
   * GameLoop — dedicated requestAnimationFrame() scheduler with delta-time
   * clamping, visibility recovery, and smoothed FPS / frame-time telemetry.
   */
  class GameLoop {
    constructor(onUpdate, onRender, options = {}) {
      this.onUpdate = onUpdate;
      this.onRender = onRender;
      this.maxDt = options.maxDt || 0.05;
      this.minDt = options.minDt || 0.0001;

      this.running = false;
      this.rafId = 0;
      this.lastTimestamp = 0;
      this.elapsed = 0;
      this.frameCount = 0;
      this.dt = 1 / 60;
      this.rawDtMs = 16.67;
      this.fps = 60;

      this._boundTick = (ts) => this._tick(ts);
      this._boundVisibility = () => {
        if (!document.hidden && this.running) {
          this.resetClock();
        }
      };
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTimestamp = performance.now();
      document.addEventListener("visibilitychange", this._boundVisibility);
      this.rafId = requestAnimationFrame(this._boundTick);
    }

    stop() {
      if (!this.running) return;
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      document.removeEventListener("visibilitychange", this._boundVisibility);
    }

    resetClock() {
      this.lastTimestamp = performance.now();
    }

    _tick(timestamp) {
      if (!this.running) return;

      const rawDt = Math.max(0, (timestamp - this.lastTimestamp) / 1000);
      this.lastTimestamp = timestamp;

      const dt = clamp(rawDt, this.minDt, this.maxDt);
      this.dt = dt;
      this.rawDtMs = rawDt * 1000;
      this.elapsed += dt;
      this.frameCount++;

      // Exponential moving average for smooth, readable FPS readout
      if (rawDt > 0.0005 && rawDt < 0.5) {
        const instantFps = 1 / rawDt;
        this.fps = lerp(this.fps, instantFps, 0.08);
      }

      this.onUpdate(dt, this.elapsed);
      this.onRender();

      this.rafId = requestAnimationFrame(this._boundTick);
    }

    getStats() {
      return {
        fps: Math.round(this.fps),
        dtMs: this.dt * 1000,
        elapsed: this.elapsed,
        frameCount: this.frameCount,
      };
    }
  }

  /**
   * BackgroundRenderer — caches the high-detail procedural monochord soundboard
   * onto an offscreen canvas and animates lightweight atmospheric layers each frame.
   */
  class BackgroundRenderer {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.cache = this._buildSoundboardCache();
      this.motes = this._createAmbientMotes(28);
      this.windStreams = this._createWindStreams(8);
      this.gears = [
        // Left tower interlocking gear train
        { x: 102, y: 342, r: 34, teeth: 12, speed: 0.42, phase: 0,    color: "rgba(201, 151, 76, 0.34)" },
        { x: 152, y: 374, r: 22, teeth: 8,  speed: -0.63, phase: 0.35, color: "rgba(123, 88, 37, 0.42)" },
        // Right tower interlocking gear train
        { x: 1178, y: 342, r: 34, teeth: 12, speed: -0.42, phase: 0.2, color: "rgba(201, 151, 76, 0.34)" },
        { x: 1128, y: 374, r: 22, teeth: 8,  speed: 0.63,  phase: 0.5, color: "rgba(123, 88, 37, 0.42)" },
        // Center slow escapement gear behind rosette
        { x: width / 2, y: STRING_CONFIG.y, r: 96, teeth: 24, speed: 0.14, phase: 0, color: "rgba(217, 167, 90, 0.10)" },
      ];
      this.turbines = [
        // Distant ridge silhouette windmills
        { x: 268, y: 248, r: 42, blades: 4, speed: 0.55, phase: 0.4,  distant: true },
        { x: 1012, y: 236, r: 48, blades: 4, speed: -0.48, phase: 1.1, distant: true },
        // Hero brass & canvas-sail turbines flanking the monochord towers
        { x: 74,   y: 196, r: 58, blades: 6, speed: 0.92, phase: 0.1,  distant: false },
        { x: 1206, y: 196, r: 58, blades: 6, speed: -0.88, phase: 0.7, distant: false },
      ];
      this.windPhase = 0;
      this.windSpeed = 1.0;
      this.windDirection = 1;    // -1 = West, +1 = East
      this.windStrength = 0.85;  // 0.18..1.8
      this.gustIntensity = 0;    // 0..1 active gust burst
      this.gustTimer = 3.5;      // Seconds until next gust
      this.lullCountdown = 14.0; // Seconds until next wind lull
      this.lullDuration = 0;     // Remaining lull seconds
      this.lullActive = false;
      this.energy = 0;
      this.time = 0;
      this.pointerX = width / 2;
      this.pointerY = height / 2;
    }

    _createWindStreams(count) {
      const streams = [];
      for (let i = 0; i < count; i++) {
        streams.push({
          x: Math.random() * this.width,
          y: 92 + (i / count) * 510 + (Math.random() - 0.5) * 32,
          len: 120 + Math.random() * 190,
          speed: 52 + Math.random() * 68,
          amp: 6 + Math.random() * 10,
          freq: 0.012 + Math.random() * 0.008,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.05 + Math.random() * 0.08,
        });
      }
      return streams;
    }

    _createAmbientMotes(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 14,
          vy: -6 - Math.random() * 12,
          r: 0.9 + Math.random() * 2.1,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.08 + Math.random() * 0.2,
          tint: i % 3 === 0 ? PALETTE.teal : PALETTE.brassLight,
        });
      }
      return list;
    }

    _buildSoundboardCache() {
      const off = document.createElement("canvas");
      off.width = this.width;
      off.height = this.height;
      const c = off.getContext("2d");

      // Rich radial slate-ebony soundboard backdrop
      const bg = c.createRadialGradient(
        this.width * 0.5, this.height * 0.46, 60,
        this.width * 0.5, this.height * 0.5, 860
      );
      bg.addColorStop(0, "#20252f");
      bg.addColorStop(0.55, "#151920");
      bg.addColorStop(1, "#0b0d11");
      c.fillStyle = bg;
      c.fillRect(0, 0, this.width, this.height);

      // Subtle architectural brushed wood/metal horizontal grain lines
      c.save();
      for (let y = 0; y < this.height; y += 3) {
        const wave = Math.sin(y * 0.045) * 0.5 + 0.5;
        const alpha = 0.012 + wave * 0.015;
        c.fillStyle = y % 6 === 0 ? `rgba(255,244,218,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
        c.fillRect(0, y, this.width, 1);
      }
      c.restore();

      // Engraved acoustic coordinate grid
      c.strokeStyle = PALETTE.gridLine;
      c.lineWidth = 1;
      for (let x = 64; x < this.width; x += 64) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, this.height);
        c.stroke();
      }
      for (let y = 64; y < this.height; y += 64) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(this.width, y);
        c.stroke();
      }

      // Recessed acoustic rosette ring centered behind the string
      const cx = this.width / 2;
      const cy = STRING_CONFIG.y;

      // Distant misty mountain/highland ridge silhouettes for atmospheric depth
      c.save();
      c.beginPath();
      c.moveTo(0, 320);
      c.lineTo(140, 272);
      c.lineTo(310, 294);
      c.lineTo(480, 248);
      c.lineTo(660, 286);
      c.lineTo(840, 242);
      c.lineTo(1030, 278);
      c.lineTo(1180, 258);
      c.lineTo(this.width, 296);
      c.lineTo(this.width, this.height);
      c.lineTo(0, this.height);
      c.closePath();
      c.fillStyle = "rgba(18, 23, 31, 0.52)";
      c.fill();

      // Secondary lower ridge line
      c.beginPath();
      c.moveTo(0, 344);
      c.lineTo(220, 312);
      c.lineTo(410, 336);
      c.lineTo(640, 304);
      c.lineTo(870, 334);
      c.lineTo(1110, 310);
      c.lineTo(this.width, 332);
      c.lineTo(this.width, this.height);
      c.lineTo(0, this.height);
      c.closePath();
      c.fillStyle = "rgba(12, 16, 22, 0.62)";
      c.fill();
      c.restore();

      // Distant windmill masts anchored on the ridges
      c.save();
      c.strokeStyle = "rgba(123, 108, 86, 0.25)";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(268, 248);
      c.lineTo(268, 324);
      c.moveTo(1012, 236);
      c.lineTo(1012, 320);
      c.stroke();
      c.restore();

      // Lower mechanical cantilevered platforms & cross-braced truss girder
      c.save();
      const trussY = 570;
      const trussH = 52;
      c.fillStyle = "rgba(14, 17, 22, 0.88)";
      c.fillRect(108, trussY, this.width - 216, trussH);
      c.strokeStyle = "rgba(217, 167, 90, 0.24)";
      c.lineWidth = 1.4;
      c.strokeRect(108, trussY, this.width - 216, trussH);
      // Diagonal truss cross-bracing
      c.beginPath();
      for (let x = 108; x < this.width - 216; x += 64) {
        c.moveTo(x, trussY);
        c.lineTo(x + 64, trussY + trussH);
        c.moveTo(x + 64, trussY);
        c.lineTo(x, trussY + trussH);
      }
      c.strokeStyle = "rgba(217, 167, 90, 0.14)";
      c.lineWidth = 1;
      c.stroke();

      // Left & right flanking steel-and-brass turbine support towers & catwalks
      const towers = [74, 1206];
      for (const tx of towers) {
        // Tapered lattice tower leg
        c.beginPath();
        c.moveTo(tx - 10, 196);
        c.lineTo(tx - 26, this.height - 44);
        c.moveTo(tx + 10, 196);
        c.lineTo(tx + 26, this.height - 44);
        c.strokeStyle = "rgba(201, 151, 76, 0.36)";
        c.lineWidth = 2.2;
        c.stroke();

        // Horizontal tower rungs
        c.beginPath();
        for (let ry = 236; ry < this.height - 48; ry += 34) {
          const spread = 10 + ((ry - 196) / 480) * 16;
          c.moveTo(tx - spread, ry);
          c.lineTo(tx + spread, ry);
        }
        c.strokeStyle = "rgba(201, 151, 76, 0.22)";
        c.lineWidth = 1.1;
        c.stroke();

        // Cantilevered mechanical platform shelf
        const platW = 132;
        const px = tx < this.width / 2 ? 0 : this.width - platW;
        drawRoundedRect(c, px, 560, platW, 18, 3);
        c.fillStyle = "rgba(32, 30, 26, 0.92)";
        c.fill();
        c.strokeStyle = "rgba(217, 167, 90, 0.36)";
        c.lineWidth = 1.2;
        c.stroke();
      }

      // Tension guy-wires anchoring the monochord nut & pin posts to the outer platforms
      c.beginPath();
      c.moveTo(STRING_CONFIG.xLeft, 306);
      c.lineTo(36, 560);
      c.moveTo(STRING_CONFIG.xRight, 306);
      c.lineTo(this.width - 36, 560);
      c.strokeStyle = "rgba(244, 211, 140, 0.16)";
      c.lineWidth = 1;
      c.stroke();

      // Arched string-support pylons rising gently from left & right ends of the deck
      c.strokeStyle = "rgba(217, 167, 90, 0.26)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(STRING_CONFIG.xLeft, 306);
      c.quadraticCurveTo(STRING_CONFIG.xLeft + 18, 250, STRING_CONFIG.xLeft, 216);
      c.moveTo(STRING_CONFIG.xRight, 306);
      c.quadraticCurveTo(STRING_CONFIG.xRight - 18, 250, STRING_CONFIG.xRight, 216);
      c.stroke();
      // Small guide pulley rings at top of each pylon
      for (const px of [STRING_CONFIG.xLeft, STRING_CONFIG.xRight]) {
        c.beginPath();
        c.arc(px, 214, 7, 0, Math.PI * 2);
        c.fillStyle = "#161a22";
        c.fill();
        c.strokeStyle = "rgba(244, 211, 140, 0.45)";
        c.lineWidth = 1.5;
        c.stroke();
      }
      c.restore();

      c.save();
      c.translate(cx, cy);
      for (let r = 92; r <= 232; r += 28) {
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.strokeStyle = r === 148 ? "rgba(217, 167, 90, 0.14)" : "rgba(217, 167, 90, 0.055)";
        c.lineWidth = r === 148 ? 1.5 : 1;
        c.stroke();
      }
      // Subtle radial degree ticks on rosette
      for (let a = 0; a < 36; a++) {
        const ang = (a / 36) * Math.PI * 2;
        const inner = a % 3 === 0 ? 136 : 142;
        c.beginPath();
        c.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        c.lineTo(Math.cos(ang) * 154, Math.sin(ang) * 154);
        c.strokeStyle = a % 3 === 0 ? "rgba(244, 211, 140, 0.14)" : "rgba(244, 211, 140, 0.06)";
        c.lineWidth = 1;
        c.stroke();
      }
      c.restore();

      // Instrument wooden/brass body deck frame
      const deckX = 68;
      const deckY = 306;
      const deckW = this.width - 136;
      const deckH = 264;
      const deckGrad = c.createLinearGradient(0, deckY, 0, deckY + deckH);
      deckGrad.addColorStop(0, "rgba(42, 34, 25, 0.72)");
      deckGrad.addColorStop(0.5, "rgba(24, 27, 34, 0.88)");
      deckGrad.addColorStop(1, "rgba(18, 20, 25, 0.92)");
      drawRoundedRect(c, deckX, deckY, deckW, deckH, 16);
      c.fillStyle = deckGrad;
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = "rgba(217, 167, 90, 0.28)";
      c.stroke();

      // Inner bevel rule
      drawRoundedRect(c, deckX + 8, deckY + 8, deckW - 16, deckH - 16, 11);
      c.lineWidth = 1;
      c.strokeStyle = "rgba(255, 255, 255, 0.05)";
      c.stroke();

      // Subtle corner rivets on instrument deck
      const rivets = [
        [deckX + 20, deckY + 20],
        [deckX + deckW - 20, deckY + 20],
        [deckX + 20, deckY + deckH - 20],
        [deckX + deckW - 20, deckY + deckH - 20],
      ];
      for (const [rx, ry] of rivets) {
        c.beginPath();
        c.arc(rx, ry, 3.6, 0, Math.PI * 2);
        c.fillStyle = PALETTE.brassDark;
        c.fill();
        c.beginPath();
        c.arc(rx - 1, ry - 1, 1.3, 0, Math.PI * 2);
        c.fillStyle = PALETTE.brassLight;
        c.fill();
      }

      // Ruler track groove beneath the string
      const trackY = 478;
      drawRoundedRect(c, STRING_CONFIG.xLeft - 8, trackY, STRING_CONFIG.length + 16, 56, 8);
      c.fillStyle = "rgba(8, 10, 14, 0.65)";
      c.fill();
      c.lineWidth = 1;
      c.strokeStyle = "rgba(217, 167, 90, 0.2)";
      c.stroke();

      // Fine linear centimeter-style graduations along the monochord scale
      for (let i = 0; i <= 100; i++) {
        const u = i / 100;
        const x = STRING_CONFIG.xLeft + u * STRING_CONFIG.length;
        const major = i % 10 === 0;
        const mid = i % 5 === 0;
        c.beginPath();
        c.moveTo(x, trackY + 2);
        c.lineTo(x, trackY + (major ? 14 : mid ? 9 : 6));
        c.strokeStyle = major ? "rgba(244, 211, 140, 0.42)" : "rgba(244, 238, 226, 0.14)";
        c.lineWidth = major ? 1.2 : 1;
        c.stroke();
      }

      // Subtle vignette along outer edges
      const vig = c.createRadialGradient(
        this.width / 2, this.height / 2, 340,
        this.width / 2, this.height / 2, 760
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.48)");
      c.fillStyle = vig;
      c.fillRect(0, 0, this.width, this.height);

      return off;
    }

    update(dt, time, energy, pointerX, pointerY) {
      this.time = time;
      this.energy = energy;
      this.pointerX = lerp(this.pointerX, pointerX, Math.min(1, dt * 6));
      this.pointerY = lerp(this.pointerY, pointerY, Math.min(1, dt * 6));

      // Dynamic wind simulation: changing strength, smooth direction shifts, and periodic gusts
      this.windPhase += dt * 0.42;
      this.windDirection = Math.sin(this.windPhase * 0.28) >= 0 ? 1 : -1;
      const baseStrength = 0.65 + (Math.sin(this.windPhase) * 0.5 + 0.5) * 0.55;

      this.gustTimer -= dt;
      if (this.gustTimer <= 0) {
        this.gustIntensity = 0.75 + Math.random() * 0.25;
        this.gustTimer = 4.5 + Math.random() * 5.0;
      }
      this.gustIntensity = Math.max(0, this.gustIntensity - dt * 0.55);

      // Wind lull countdown & calm period management
      if (this.lullActive) {
        this.lullDuration -= dt;
        if (this.lullDuration <= 0) {
          this.lullActive = false;
          this.lullDuration = 0;
          this.lullCountdown = 15.0 + Math.random() * 6.0;
        }
      } else {
        this.lullCountdown -= dt;
        if (this.lullCountdown <= 0) {
          this.lullActive = true;
          this.lullDuration = 5.5;
          this.gustIntensity = 0;
        }
      }

      this.windStrength = this.lullActive ? 0.18 : (baseStrength + this.gustIntensity * 0.75);
      this.windSpeed = this.windDirection * this.windStrength * (1 + energy * 0.45);

      // Advance decorative gears & wind turbines (direction & speed driven by wind)
      for (let i = 0; i < this.gears.length; i++) {
        this.gears[i].phase += this.gears[i].speed * this.windSpeed * dt;
      }
      for (let i = 0; i < this.turbines.length; i++) {
        this.turbines[i].phase += this.turbines[i].speed * this.windSpeed * dt;
      }

      // Advance flowing wind stream ribbons in the active wind direction
      for (let i = 0; i < this.windStreams.length; i++) {
        const ws = this.windStreams[i];
        ws.x += ws.speed * this.windSpeed * dt * (1 + this.gustIntensity * 0.9);
        if (this.windDirection > 0 && ws.x - ws.len > this.width) {
          ws.x = -ws.len * 0.4;
        } else if (this.windDirection < 0 && ws.x + ws.len < 0) {
          ws.x = this.width + ws.len * 0.4;
        }
      }

      const speedBoost = 1 + energy * 1.4;
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        m.x += (m.vx + 22 * this.windSpeed) * dt * speedBoost + Math.sin(time * 0.7 + m.phase) * 4 * dt;
        m.y += m.vy * dt * speedBoost;

        if (m.y < -12) {
          m.y = this.height + 12;
          m.x = Math.random() * this.width;
        }
        if (m.x < -12) m.x = this.width + 12;
        if (m.x > this.width + 12) m.x = -12;
      }
    }

    _drawGear(ctx, g) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.phase);
      const outer = g.r + 6;
      const inner = g.r - 2;
      const step = (Math.PI * 2) / g.teeth;

      ctx.beginPath();
      for (let i = 0; i < g.teeth; i++) {
        const a0 = i * step;
        const a1 = a0 + step * 0.22;
        const a2 = a0 + step * 0.48;
        const a3 = a0 + step * 0.72;
        if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
        else ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
        ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
        ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
        ctx.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
      }
      ctx.closePath();
      ctx.fillStyle = g.color;
      ctx.fill();
      ctx.strokeStyle = "rgba(244, 211, 140, 0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Inner spoked ring & axle hub
      ctx.beginPath();
      ctx.arc(0, 0, g.r * 0.52, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(244, 211, 140, 0.2)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, g.r * 0.16), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(18, 20, 26, 0.9)";
      ctx.fill();
      ctx.strokeStyle = "rgba(244, 211, 140, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    _drawTurbine(ctx, t) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.phase);
      const step = (Math.PI * 2) / t.blades;

      for (let i = 0; i < t.blades; i++) {
        ctx.save();
        ctx.rotate(i * step);
        if (t.distant) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(t.r, 0);
          ctx.strokeStyle = "rgba(201, 178, 140, 0.22)";
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.fillStyle = "rgba(217, 196, 160, 0.08)";
          ctx.fillRect(t.r * 0.24, -4, t.r * 0.72, 8);
        } else {
          // Brass spar
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(t.r, 0);
          ctx.strokeStyle = "rgba(217, 167, 90, 0.6)";
          ctx.lineWidth = 2.2;
          ctx.stroke();

          // Canvas sail vane
          ctx.beginPath();
          ctx.moveTo(t.r * 0.22, -2);
          ctx.lineTo(t.r * 0.94, -12);
          ctx.lineTo(t.r * 0.94, 4);
          ctx.lineTo(t.r * 0.22, 2);
          ctx.closePath();
          ctx.fillStyle = "rgba(244, 232, 206, 0.14)";
          ctx.fill();
          ctx.strokeStyle = "rgba(244, 211, 140, 0.34)";
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Central hub cap
      ctx.beginPath();
      ctx.arc(0, 0, t.distant ? 4 : 7.5, 0, Math.PI * 2);
      ctx.fillStyle = t.distant ? "rgba(180, 160, 128, 0.3)" : PALETTE.brassDark;
      ctx.fill();
      if (!t.distant) {
        ctx.strokeStyle = PALETTE.brassLight;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    render(ctx) {
      // 1. Static cached procedural soundboard & kinetic structure
      ctx.drawImage(this.cache, 0, 0);

      // 2. Distant & hero rotating wind turbines
      for (let i = 0; i < this.turbines.length; i++) {
        this._drawTurbine(ctx, this.turbines[i]);
      }

      // 3. Interlocking decorative brass gears
      for (let i = 0; i < this.gears.length; i++) {
        this._drawGear(ctx, this.gears[i]);
      }

      // 4. Flowing atmospheric wind stream ribbons
      ctx.save();
      ctx.lineWidth = 1.1;
      for (let i = 0; i < this.windStreams.length; i++) {
        const ws = this.windStreams[i];
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const px = ws.x - ws.len * (s / 12);
          const py = ws.y + Math.sin(px * ws.freq + ws.phase) * ws.amp;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = i % 2 === 0 ? PALETTE.ivoryMuted : PALETTE.teal;
        ctx.globalAlpha = ws.alpha * (0.8 + this.energy * 0.65);
        ctx.stroke();
      }
      ctx.restore();

      // 5. Dynamic rosette resonance glow synced to string energy & time
      const breathe = 0.5 + 0.5 * Math.sin(this.time * 1.15);
      const glowRadius = 210 + breathe * 44 + this.energy * 110;
      const glowAlpha = 0.055 + breathe * 0.025 + this.energy * 0.14;
      const rosetteGlow = ctx.createRadialGradient(
        this.width / 2, STRING_CONFIG.y, 24,
        this.width / 2, STRING_CONFIG.y, glowRadius
      );
      rosetteGlow.addColorStop(0, `rgba(244, 211, 140, ${glowAlpha})`);
      rosetteGlow.addColorStop(0.5, `rgba(59, 232, 208, ${glowAlpha * 0.35})`);
      rosetteGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = rosetteGlow;
      ctx.fillRect(0, 0, this.width, this.height);

      // 6. Subtle moving pointer key-light over the chamber
      const keyLight = ctx.createRadialGradient(
        this.pointerX, this.pointerY, 12,
        this.pointerX, this.pointerY, 240
      );
      keyLight.addColorStop(0, "rgba(244, 211, 140, 0.045)");
      keyLight.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = keyLight;
      ctx.fillRect(0, 0, this.width, this.height);

      // 7. Drifting acoustic dust motes riding the breeze
      ctx.save();
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const flicker = 0.65 + 0.35 * Math.sin(this.time * 1.8 + m.phase);
        ctx.globalAlpha = m.alpha * flicker * (1 + this.energy * 0.75);
        ctx.fillStyle = m.tint;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * CanvasRenderer — manages responsive canvas sizing, DPR-aware backing store
   * scaling, logical-to-display coordinate conversion, frame clear/transform,
   * and optional real-time engine telemetry overlay (toggle with F3 or `).
   */
  class CanvasRenderer {
    constructor(canvas, logicalWidth, logicalHeight) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;
      this.dpr = 1;
      this.cssWidth = logicalWidth;
      this.cssHeight = logicalHeight;
      this.scaleX = 1;
      this.scaleY = 1;
      this.resizeObserver = null;
      this.dprMediaQuery = null;

      this._boundResize = () => this.resize();
      this._attachObservers();
      this.resize();
    }

    _attachObservers() {
      window.addEventListener("resize", this._boundResize);

      if (typeof ResizeObserver === "function" && this.canvas.parentElement) {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(this.canvas.parentElement);
      }

      this._watchDprChange();
    }

    _watchDprChange() {
      if (typeof window.matchMedia !== "function") return;
      if (this.dprMediaQuery && this.dprMediaQuery.removeEventListener) {
        this.dprMediaQuery.removeEventListener("change", this._onDprChange);
      }
      const dpr = window.devicePixelRatio || 1;
      this.dprMediaQuery = window.matchMedia(`(resolution: ${dpr}dppx)`);
      this._onDprChange = () => {
        this.resize();
        this._watchDprChange();
      };
      if (this.dprMediaQuery.addEventListener) {
        this.dprMediaQuery.addEventListener("change", this._onDprChange);
      }
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.cssWidth = Math.max(1, Math.round(rect.width || this.logicalWidth));
      this.cssHeight = Math.max(1, Math.round(rect.height || this.logicalHeight));

      // Clamp DPR to [1, 2] for sharp rendering without excessive GPU fill cost
      const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
      const targetW = Math.round(this.logicalWidth * dpr);
      const targetH = Math.round(this.logicalHeight * dpr);

      if (this.canvas.width !== targetW || this.canvas.height !== targetH || this.dpr !== dpr) {
        this.dpr = dpr;
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }

      this.scaleX = this.cssWidth / this.logicalWidth;
      this.scaleY = this.cssHeight / this.logicalHeight;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    clientToLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return { x: this.logicalWidth / 2, y: this.logicalHeight / 2 };
      }
      return {
        x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
        y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
      };
    }

    beginFrame() {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);
      return ctx;
    }

    renderTelemetry(ctx, loopStats) {
      const lines = [
        `FPS ${loopStats.fps}  •  dt ${loopStats.dtMs.toFixed(1)} ms`,
        `LOGICAL ${this.logicalWidth}×${this.logicalHeight}  •  DPR ${this.dpr.toFixed(2)}`,
        `VIEW ${this.cssWidth}×${this.cssHeight}  •  SCALE ${this.scaleX.toFixed(2)}×`,
      ];
      const boxW = 248;
      const boxH = 58;
      const x = 16;
      const y = 78;

      ctx.save();
      drawRoundedRect(ctx, x, y, boxW, boxH, 7);
      ctx.fillStyle = "rgba(9, 12, 17, 0.84)";
      ctx.fill();
      ctx.strokeStyle = "rgba(59, 232, 208, 0.42)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "11px ui-monospace, Consolas, monospace";
      for (let i = 0; i < lines.length; i++) {
        ctx.fillStyle = i === 0 ? PALETTE.teal : PALETTE.ivoryMuted;
        ctx.fillText(lines[i], x + 10, y + 13 + i * 16);
      }
      ctx.restore();
    }

    getMetrics() {
      return {
        logicalWidth: this.logicalWidth,
        logicalHeight: this.logicalHeight,
        backingWidth: this.canvas.width,
        backingHeight: this.canvas.height,
        cssWidth: this.cssWidth,
        cssHeight: this.cssHeight,
        scaleX: this.scaleX,
        scaleY: this.scaleY,
        dpr: this.dpr,
      };
    }

    destroy() {
      window.removeEventListener("resize", this._boundResize);
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
      }
      if (this.dprMediaQuery && this.dprMediaQuery.removeEventListener) {
        this.dprMediaQuery.removeEventListener("change", this._onDprChange);
      }
    }
  }

  /**
   * TransitionManager — smooth ease-in-out fade curtain between game states.
   * Swaps the underlying state at peak opacity to prevent flicker or input bleed.
   */
  class TransitionManager {
    constructor() {
      this.active = false;
      this.phase = "idle"; // "idle" | "out" | "in"
      this.progress = 0;
      this.durationOut = 0.24;
      this.durationIn = 0.28;
      this.color = "#090c12";
      this.accent = PALETTE.brassLight;
      this.onSwap = null;
    }

    start(onSwap, options = {}) {
      if (this.active) return;
      this.active = true;
      this.phase = "out";
      this.progress = 0;
      this.durationOut = options.durationOut || 0.22;
      this.durationIn = options.durationIn || 0.26;
      this.color = options.color || "#090c12";
      this.accent = options.accent || PALETTE.brassLight;
      this.onSwap = onSwap;
    }

    update(dt) {
      if (!this.active) return;
      if (this.phase === "out") {
        this.progress += dt / this.durationOut;
        if (this.progress >= 1) {
          this.progress = 1;
          if (typeof this.onSwap === "function") {
            this.onSwap();
          }
          this.onSwap = null;
          this.phase = "in";
          this.progress = 0;
        }
      } else if (this.phase === "in") {
        this.progress += dt / this.durationIn;
        if (this.progress >= 1) {
          this.progress = 0;
          this.phase = "idle";
          this.active = false;
        }
      }
    }

    getAlpha() {
      if (!this.active) return 0;
      if (this.phase === "out") return easeInOutCubic(clamp(this.progress, 0, 1));
      if (this.phase === "in") return 1 - easeInOutCubic(clamp(this.progress, 0, 1));
      return 0;
    }

    render(ctx, width, height) {
      if (!this.active) return;
      const alpha = this.getAlpha();
      if (alpha <= 0.002) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.color;
      ctx.fillRect(0, 0, width, height);

      // Subtle horizontal harmonic sweep line during transition peak
      const sweepAlpha = Math.sin(alpha * Math.PI) * 0.45;
      if (sweepAlpha > 0.01) {
        ctx.globalAlpha = sweepAlpha;
        ctx.strokeStyle = this.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, STRING_CONFIG.y);
        ctx.lineTo(width, STRING_CONFIG.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * Solid & one-way mechanical platforms aligned to the kinetic sculpture.
   */
  const PLATFORMS = [
    { x: 0,    y: 676, w: 1280, h: 44, kind: "ground" },   // Main ground catwalk (above HUD bar)
    { x: 108,  y: 570, w: 1064, h: 16, kind: "truss" },    // Lower cantilevered truss deck
    { x: 0,    y: 560, w: 132,  h: 18, kind: "catwalk" },  // Left turbine catwalk
    { x: 1148, y: 560, w: 132,  h: 18, kind: "catwalk" },  // Right turbine catwalk
    { x: 24,   y: 468, w: 112,  h: 14, kind: "step" },     // Left mid-tower step
    { x: 1144, y: 468, w: 112,  h: 14, kind: "step" },     // Right mid-tower step
    { x: 68,   y: 306, w: 1144, h: 16, kind: "deck" },     // Upper monochord soundboard deck
  ];

  /**
   * PlayerCharacter — playable 2D brass-and-ivory wind-up automaton with
   * walking, jumping, gravity, coyote time, jump buffering, swept platform
   * collision, and responsive keyboard + mouse target movement.
   */
  class PlayerCharacter {
    constructor(x, y) {
      this.w = 26;
      this.h = 42;
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;

      // Physics tuning
      this.gravity = 1480;
      this.maxFallSpeed = 920;
      this.moveSpeed = 310;
      this.groundAccel = 2600;
      this.airAccel = 1650;
      this.groundFriction = 2200;
      this.jumpVelocity = -590;

      // Ground detection & feel helpers
      this.grounded = false;
      this.coyoteTimer = 0;
      this.coyoteDuration = 0.11;
      this.jumpBufferTimer = 0;
      this.jumpBufferDuration = 0.12;
      this.dropThroughTimer = 0;

      // Mouse movement target (optional click-to-move)
      this.targetX = null;

      // Animation state
      this.facing = 1;
      this.walkCycle = 0;
      this.scaleX = 1;
      this.scaleY = 1;
      this.scarfPoints = [
        { x: x, y: y - 28 },
        { x: x - 10, y: y - 26 },
        { x: x - 20, y: y - 22 },
      ];
    }

    reset(x = 240, y = 570) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.targetX = null;
      this.scaleX = 1;
      this.scaleY = 1;
    }

    requestJump() {
      this.jumpBufferTimer = this.jumpBufferDuration;
    }

    setMouseTarget(x, y) {
      this.targetX = clamp(x, 20, LOGICAL_WIDTH - 20);
      // Clicking notably above the character triggers a responsive jump toward it
      if (y < this.y - this.h - 24) {
        this.requestJump();
      }
    }

    clearMouseTarget() {
      this.targetX = null;
    }

    update(dt, inputDir, wantDrop, platforms, onLand) {
      // Timers
      this.coyoteTimer = this.grounded ? this.coyoteDuration : Math.max(0, this.coyoteTimer - dt);
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);

      // Keyboard overrides mouse walk target immediately
      let moveDir = inputDir;
      if (moveDir !== 0) {
        this.targetX = null;
      } else if (this.targetX !== null) {
        const dx = this.targetX - this.x;
        if (Math.abs(dx) > 10) {
          moveDir = dx > 0 ? 1 : -1;
        } else {
          this.targetX = null;
        }
      }

      if (moveDir !== 0) {
        this.facing = moveDir;
      }

      // Drop down through one-way elevated platforms with Down/S
      if (wantDrop && this.grounded && this.y < 670) {
        this.dropThroughTimer = 0.22;
        this.grounded = false;
        this.y += 4;
      }

      // Horizontal acceleration & friction
      const accel = this.grounded ? this.groundAccel : this.airAccel;
      if (moveDir !== 0) {
        this.vx = clamp(this.vx + moveDir * accel * dt, -this.moveSpeed, this.moveSpeed);
      } else if (this.grounded) {
        const decel = this.groundFriction * dt;
        if (Math.abs(this.vx) <= decel) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * decel;
      } else {
        this.vx *= Math.pow(0.45, dt);
      }

      // Jump execution with coyote time & jump buffer
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = this.jumpVelocity;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.scaleX = 0.8;
        this.scaleY = 1.24;
      }

      // Gravity
      const prevY = this.y;
      const wasGrounded = this.grounded;
      this.vy = Math.min(this.maxFallSpeed, this.vy + this.gravity * dt);

      // Integrate position
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // World horizontal bounds
      const halfW = this.w / 2;
      if (this.x < halfW + 4) {
        this.x = halfW + 4;
        this.vx = 0;
      } else if (this.x > LOGICAL_WIDTH - halfW - 4) {
        this.x = LOGICAL_WIDTH - halfW - 4;
        this.vx = 0;
      }

      // Swept vertical platform collision (top-surface landing)
      this.grounded = false;
      if (this.vy >= 0) {
        for (let i = 0; i < platforms.length; i++) {
          const p = platforms[i];
          if (p.kind !== "ground" && this.dropThroughTimer > 0) continue;

          const withinX = this.x + halfW - 2 >= p.x && this.x - halfW + 2 <= p.x + p.w;
          const crossedTop = prevY <= p.y + 10 && this.y >= p.y;

          if (withinX && crossedTop) {
            this.y = p.y;
            const impactVy = this.vy;
            this.vy = 0;
            this.grounded = true;
            if (!wasGrounded && impactVy > 160) {
              this.scaleX = 1.22;
              this.scaleY = 0.78;
              if (typeof onLand === "function") {
                onLand(this.x, this.y, impactVy);
              }
            }
            break;
          }
        }
      }

      // Smooth squash-and-stretch recovery
      this.scaleX = lerp(this.scaleX, 1, Math.min(1, dt * 14));
      this.scaleY = lerp(this.scaleY, 1, Math.min(1, dt * 14));

      // Walk cycle animation
      if (this.grounded && Math.abs(this.vx) > 12) {
        this.walkCycle += dt * (Math.abs(this.vx) * 0.045);
      } else if (this.grounded) {
        this.walkCycle = lerp(this.walkCycle, 0, Math.min(1, dt * 10));
      }

      // Trailing wind-reactive scarf chain
      const anchorX = this.x - this.facing * 5;
      const anchorY = this.y - this.h * 0.68;
      this.scarfPoints[0].x = anchorX;
      this.scarfPoints[0].y = anchorY;
      for (let i = 1; i < this.scarfPoints.length; i++) {
        const prev = this.scarfPoints[i - 1];
        const curr = this.scarfPoints[i];
        const targetX = prev.x - this.facing * 10 - this.vx * 0.015;
        const targetY = prev.y + 3 + Math.sin(performance.now() * 0.008 + i) * 2.4;
        curr.x = lerp(curr.x, targetX, Math.min(1, dt * 18));
        curr.y = lerp(curr.y, targetY, Math.min(1, dt * 18));
      }
    }

    render(ctx) {
      ctx.save();

      // Optional subtle mouse target marker on ground
      if (this.targetX !== null) {
        ctx.save();
        ctx.strokeStyle = "rgba(59, 232, 208, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(this.targetX, this.y, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Trailing teal resonance scarf
      ctx.beginPath();
      ctx.moveTo(this.scarfPoints[0].x, this.scarfPoints[0].y);
      ctx.quadraticCurveTo(
        this.scarfPoints[1].x, this.scarfPoints[1].y,
        this.scarfPoints[2].x, this.scarfPoints[2].y
      );
      ctx.strokeStyle = PALETTE.teal;
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.stroke();

      // Contact shadow beneath feet
      if (this.grounded) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 14, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Apply squash-and-stretch pivoted at feet
      ctx.translate(this.x, this.y);
      ctx.scale(this.scaleX, this.scaleY);

      // Animated legs
      const swing = this.grounded ? Math.sin(this.walkCycle) * 7 : 4;
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-4 + swing, -2);
      ctx.moveTo(4, -14);
      ctx.lineTo(4 - swing, -2);
      ctx.stroke();

      // Torso chassis (antique brass & ivory)
      drawRoundedRect(ctx, -10, -30, 20, 19, 6);
      const bodyGrad = ctx.createLinearGradient(-10, -30, 10, -11);
      bodyGrad.addColorStop(0, PALETTE.brassLight);
      bodyGrad.addColorStop(0.55, PALETTE.brassMid);
      bodyGrad.addColorStop(1, PALETTE.brassDark);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.strokeStyle = "#fff1cf";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Chest resonance core dot
      ctx.beginPath();
      ctx.arc(0, -21, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.teal;
      ctx.fill();

      // Head dome
      ctx.beginPath();
      ctx.arc(0, -36, 9, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.ivory;
      ctx.fill();
      ctx.strokeStyle = PALETTE.brassMid;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Expressive glowing teal visor eye facing movement direction
      ctx.fillStyle = "#101820";
      drawRoundedRect(ctx, this.facing > 0 ? 0 : -8, -39, 8, 5.5, 2.5);
      ctx.fill();
      ctx.fillStyle = PALETTE.teal;
      ctx.beginPath();
      ctx.arc(this.facing > 0 ? 5.2 : -5.2, -36.2, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * MovableBridge — a mechanical brass bridge carriage that travels along a
   * designated horizontal track with strict boundary clamping and end-stop feedback.
   */
  class MovableBridge {
    constructor(opts) {
      this.id = opts.id || "bridge";
      this.label = opts.label || "BRIDGE";
      this.trackY = opts.trackY;
      this.minRatio = opts.minRatio;
      this.maxRatio = opts.maxRatio;
      this.ratio = clamp(opts.initialRatio || 0.5, this.minRatio, this.maxRatio);
      this.targetRatio = this.ratio;
      this.dragging = false;
      this.bumperHit = 0; // Brief visual flash when hitting track end-stop
      this.accent = opts.accent || PALETTE.brassLight;
    }

    setTargetRatio(r) {
      const clamped = clamp(r, this.minRatio, this.maxRatio);
      if (clamped !== r) {
        this.bumperHit = 1.0;
      }
      this.targetRatio = clamped;
    }

    nudge(deltaRatio) {
      this.setTargetRatio(this.targetRatio + deltaRatio);
    }

    update(dt) {
      this.ratio = lerp(this.ratio, this.targetRatio, Math.min(1, dt * 22));
      this.ratio = clamp(this.ratio, this.minRatio, this.maxRatio);
      this.bumperHit = Math.max(0, this.bumperHit - dt * 3.5);
    }

    getX() {
      return ratioToX(this.ratio);
    }

    drawTrackBumpers(ctx) {
      const leftX = ratioToX(this.minRatio);
      const rightX = ratioToX(this.maxRatio);
      const hitGlow = this.bumperHit > 0.05;
      ctx.save();
      for (const bx of [leftX, rightX]) {
        drawRoundedRect(ctx, bx - 4, this.trackY - 12, 8, 24, 2);
        ctx.fillStyle = hitGlow ? PALETTE.amber : PALETTE.brassDark;
        ctx.fill();
        ctx.strokeStyle = hitGlow ? PALETTE.brassLight : "rgba(244, 211, 140, 0.45)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * MirrorPanel — interactive reflective glass mirror paired with a toggle switch.
   * Each toggle rotates the panel exactly 45 degrees (PI/4 rad) with smooth animation.
   */
  class MirrorPanel {
    constructor(opts) {
      this.id = opts.id;
      this.label = opts.label;
      this.x = opts.x;
      this.y = opts.y;
      this.switchX = opts.switchX;
      this.switchY = opts.switchY;
      this.step = 0;            // Integer rotation step (0..7 => 0°..315°)
      this.angleDeg = 0;        // Exact tracked angle in degrees
      this.targetAngleRad = 0;  // Target angle in radians
      this.displayAngleRad = 0; // Smoothly animated angle in radians
      this.switchOn = false;
      this.glint = 0;
    }

    toggle() {
      this.switchOn = !this.switchOn;
      this.step = (this.step + 1) % 8;
      this.angleDeg = this.step * 45;
      this.targetAngleRad += Math.PI / 4; // Rotate exactly +45°
      this.glint = 1.0;
    }

    update(dt) {
      this.displayAngleRad = lerp(this.displayAngleRad, this.targetAngleRad, Math.min(1, dt * 11));
      this.glint = Math.max(0, this.glint - dt * 2.2);
    }

    hitTestSwitch(px, py) {
      return Math.abs(px - this.switchX) <= 34 && Math.abs(py - this.switchY) <= 16;
    }

    render(ctx) {
      // 1. Subtle connector conduit from switch to mirror pivot
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(this.switchX, this.switchY - 12);
      ctx.lineTo(this.x, this.y + 18);
      ctx.strokeStyle = this.switchOn ? "rgba(59, 232, 208, 0.38)" : "rgba(217, 167, 90, 0.22)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Rotating mirror panel frame & reflective glass
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.displayAngleRad);

      // Brass backing plate
      drawRoundedRect(ctx, -32, -7, 64, 14, 4);
      ctx.fillStyle = PALETTE.brassDark;
      ctx.fill();
      ctx.strokeStyle = this.glint > 0.1 ? PALETTE.teal : PALETTE.brassLight;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Reflective silver-teal mirror glass strip
      drawRoundedRect(ctx, -28, -4, 56, 5, 2);
      const glassAlpha = 0.55 + this.glint * 0.4;
      ctx.fillStyle = `rgba(175, 240, 238, ${glassAlpha})`;
      ctx.fill();

      // Center brass pivot pin
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fill();
      ctx.strokeStyle = "#141820";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // 3. Paired toggle switch pill + exact degree readout
      drawRoundedRect(ctx, this.switchX - 30, this.switchY - 12, 60, 24, 12);
      ctx.fillStyle = this.switchOn ? "rgba(59, 232, 208, 0.18)" : "rgba(18, 22, 30, 0.9)";
      ctx.fill();
      ctx.strokeStyle = this.switchOn ? PALETTE.teal : "rgba(217, 167, 90, 0.42)";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Switch toggle knob
      const knobX = this.switchOn ? this.switchX + 14 : this.switchX - 14;
      ctx.beginPath();
      ctx.arc(knobX, this.switchY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = this.switchOn ? PALETTE.teal : PALETTE.brassLight;
      ctx.fill();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 9px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.ivoryMuted;
      ctx.fillText(`${this.label} ${this.angleDeg}°`, this.switchX, this.switchY - 21);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------------
  // 6. MAIN GAME CLASS
  // ------------------------------------------------------------------------
  class KineticMonochordGame {
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new CanvasRenderer(canvas, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      this.ctx = this.renderer.ctx;
      this.background = new BackgroundRenderer(LOGICAL_WIDTH, LOGICAL_HEIGHT);
      this.transition = new TransitionManager();

      this.audio = new AudioEngine();
      this.string = new MonochordString();
      this.player = new PlayerCharacter(240, 570);

      this.state = STATE.MAIN_MENU;
      this.prevPlayState = STATE.GAMEPLAY;
      this.time = 0;
      this.showTelemetry = false;

      // Bridge & pointer state
      this.bridgeRatio = 2 / 3;
      this.targetBridgeRatio = 2 / 3;
      this.bridgeDragging = false;
      this.pointerX = LOGICAL_WIDTH / 2;
      this.pointerY = LOGICAL_HEIGHT / 2;
      this.hoveredButtonId = null;
      this.lastNearestId = null;

      // Keyboard input state
      this.keys = Object.create(null);

      // Level & progression stats
      this.currentLevelIndex = 0;
      this.progress = this.loadProgress();
      this.score = 0;
      this.bestScore = this.loadBestScore();
      this.combo = 0;
      this.maxCombo = 0;
      this.wave = 1;
      this.integrity = 5;
      this.maxIntegrity = 5;
      this.hits = 0;
      this.perfects = 0;
      this.attempts = 0;
      this.levelHits = 0;
      this.lastStarsEarned = 0;

      // Current harmonic challenge (plus secondary ratio for dual-lane Level 2)
      this.targetHarmonic = HARMONICS[5]; // 2:3 Perfect 5th
      this.secondaryTargetHarmonic = HARMONICS[8]; // 1:2 Octave
      this.targetTimer = 0;
      this.targetDuration = 7.5;
      this.targetQueue = [];
      this.chainTotal = 1;
      this.chainIndex = 0;
      this.nextTargetDelay = 0;
      this.screenShake = 0;
      this.flashAlpha = 0;
      this.flashColor = PALETTE.teal;

      // Momentum-crank flywheel & mechanical activation state
      this.crankAngle = 0;
      this.crankVelocity = 0.85; // Gentle wind-driven idle rotation (rad/s)
      this.crankActivated = false;
      this.isStalled = false;
      this.playerMomentum = 0;

      // Designated mechanical tracks & movable bridges
      this.secondaryBridge = new MovableBridge({
        id: "overtone",
        label: "NODE STOP",
        trackY: 368,
        minRatio: 0.16,
        maxRatio: 0.96,
        initialRatio: 0.5,
        accent: PALETTE.teal,
      });

      // Interactive mirror panels paired with switches placed throughout the environment
      this.mirrors = [
        new MirrorPanel({ id: "M1", label: "M1 [Z]", x: 280, y: 204, switchX: 280, switchY: 280 }),
        new MirrorPanel({ id: "M2", label: "M2 [X]", x: 1000, y: 204, switchX: 1000, switchY: 280 }),
        new MirrorPanel({ id: "M3", label: "M3 [C]", x: 640, y: 212, switchX: 640, switchY: 556 }),
      ];

      // Effects
      this.particles = [];
      this.ripples = [];
      this.floaters = [];
      this.resonators = this.createResonators();

      // Interactive UI hit regions (populated each render)
      this.buttons = [];

      // Dedicated requestAnimationFrame() loop with clamped delta-time
      this.loop = new GameLoop(
        (dt, elapsed) => this.update(dt, elapsed),
        () => this.render(),
        { maxDt: 0.05 }
      );

      // Bind listeners & launch engine
      this.bindEvents();
      this.loop.start();
    }

    loadProgress() {
      const fallback = { unlocked: 1, stars: {} };
      try {
        const raw = localStorage.getItem(STORAGE_KEY_PROGRESS);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return {
          unlocked: clamp(parseInt(parsed.unlocked, 10) || 1, 1, LEVELS.length),
          stars: parsed.stars && typeof parsed.stars === "object" ? parsed.stars : {},
        };
      } catch {
        return fallback;
      }
    }

    saveProgress() {
      try {
        localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(this.progress));
      } catch {
        // Ignore storage errors (private mode, etc.)
      }
    }

    getCurrentLevel() {
      return LEVELS[clamp(this.currentLevelIndex, 0, LEVELS.length - 1)];
    }

    transitionTo(onSwap, options = {}) {
      if (this.transition.active) return;
      this.bridgeDragging = false;
      this.hoveredButtonId = null;
      this.transition.start(onSwap, options);
    }

    loadBestScore() {
      try {
        const val = parseInt(localStorage.getItem(STORAGE_KEY_BEST), 10);
        return Number.isFinite(val) && val > 0 ? val : 0;
      } catch {
        return 0;
      }
    }

    saveBestScore(val) {
      try {
        localStorage.setItem(STORAGE_KEY_BEST, String(val));
      } catch {
        // Ignore storage errors (private mode, etc.)
      }
    }

    createResonators() {
      // Decorative & reactive chamber tuning orbs orbiting subtly above the soundboard
      const orbs = [];
      for (let i = 0; i < 11; i++) {
        orbs.push({
          x: STRING_CONFIG.xLeft + 52 + i * ((STRING_CONFIG.length - 104) / 10),
          baseY: 222 + Math.sin(i * 0.9) * 34,
          radius: 7 + (i % 3) * 3,
          pulse: 0,
          phase: i * 0.72,
          color: i % 2 === 0 ? PALETTE.brassLight : PALETTE.teal,
        });
      }
      return orbs;
    }

    // ----------------------------------------------------------------------
    // 7. INPUT HANDLING & DELEGATED SCALING
    // ----------------------------------------------------------------------
    resizeCanvas() {
      this.renderer.resize();
    }

    clientToLogical(clientX, clientY) {
      return this.renderer.clientToLogical(clientX, clientY);
    }

    bindEvents() {
      this.canvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.canvas.focus({ preventScroll: true });
        this.audio.unlock();
        const pt = this.clientToLogical(e.clientX, e.clientY);
        this.pointerX = pt.x;
        this.pointerY = pt.y;
        this.handlePointerDown(pt.x, pt.y);
      });

      window.addEventListener("pointermove", (e) => {
        const pt = this.clientToLogical(e.clientX, e.clientY);
        this.pointerX = pt.x;
        this.pointerY = pt.y;
        this.handlePointerMove(pt.x, pt.y);
      });

      window.addEventListener("pointerup", () => {
        this.bridgeDragging = false;
        this.secondaryBridge.dragging = false;
      });

      window.addEventListener("keydown", (e) => {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", " "].includes(e.key) || e.code === "Space") {
          e.preventDefault();
        }
        this.audio.unlock();

        if (!e.repeat) {
          this.handleKeyPress(e);
        }
        this.keys[e.code] = true;
      });

      window.addEventListener("keyup", (e) => {
        this.keys[e.code] = false;
      });
    }

    handlePointerDown(x, y) {
      if (this.transition.active) return;

      // Check canvas UI buttons first
      for (let i = 0; i < this.buttons.length; i++) {
        const btn = this.buttons[i];
        if (pointInRect(x, y, btn)) {
          this.audio.uiClick();
          btn.onClick();
          return;
        }
      }

      if (this.state !== STATE.GAMEPLAY && this.state !== STATE.FREEPLAY) {
        return;
      }

      // Check interactive mirror toggle switches (each rotates its mirror exactly 45°)
      for (let i = 0; i < this.mirrors.length; i++) {
        const m = this.mirrors[i];
        if (m.hitTestSwitch(x, y)) {
          m.toggle();
          this.audio.uiClick();
          this.spawnParticles(m.x, m.y, PALETTE.teal, 10, 0.7);
          this.addFloater(m.x, m.y - 34, `${m.id} → ${m.angleDeg}°`, PALETTE.teal, 13);
          return;
        }
      }

      // Check if grabbing the secondary upper track bridge (Q/E or mouse drag)
      const sbx = this.secondaryBridge.getX();
      if (Math.abs(x - sbx) <= 22 && y >= 348 && y <= 388) {
        this.secondaryBridge.dragging = true;
        return;
      }

      // Clicking along the upper mechanical track repositions the secondary bridge
      if (y >= 354 && y <= 382 && x >= ratioToX(this.secondaryBridge.minRatio) && x <= ratioToX(this.secondaryBridge.maxRatio)) {
        this.secondaryBridge.dragging = true;
        this.secondaryBridge.setTargetRatio(xToRatio(x));
        return;
      }

      // Check if grabbing the brass bridge handle directly
      const bx = ratioToX(this.bridgeRatio);
      if (Math.abs(x - bx) <= 24 && y >= 388 && y <= 488) {
        this.bridgeDragging = true;
        return;
      }

      // Check if clicking in the bridge rail / ruler zone (y >= 464) -> jump & drag bridge
      const inRulerZone = y >= 464 && y <= 558;
      if (inRulerZone) {
        this.bridgeDragging = true;
        this.setTargetBridgeRatio(xToRatio(x));
        return;
      }

      // Check if clicking directly on the string body or soundboard
      const nearString = y >= 312 && y <= 464;
      if (nearString) {
        // Clicking to the right of the bridge repositions the bridge smoothly and grabs it
        if (x > bx + 18) {
          this.setTargetBridgeRatio(xToRatio(x));
          this.bridgeDragging = true;
        } else {
          // Clicking along the active vibrating segment plucks at that exact acoustic position
          const activeLen = Math.max(40, bx - STRING_CONFIG.xLeft);
          const pluckPos = clamp((x - STRING_CONFIG.xLeft) / activeLen, 0.1, 0.9);
          this.pluck(pluckPos);
        }
        return;
      }

      // Clicking elsewhere moves the playable 2D character (and jumps if clicked above)
      if (y > 68 && y < LOGICAL_HEIGHT - 44) {
        this.player.setMouseTarget(x, y);
      }
    }

    handlePointerMove(x, y) {
      this.hoveredButtonId = null;
      for (let i = 0; i < this.buttons.length; i++) {
        const btn = this.buttons[i];
        if (pointInRect(x, y, btn)) {
          this.hoveredButtonId = btn.id;
          break;
        }
      }

      if (this.state === STATE.GAMEPLAY || this.state === STATE.FREEPLAY) {
        if (this.bridgeDragging) {
          this.setTargetBridgeRatio(xToRatio(x));
        }
        if (this.secondaryBridge.dragging) {
          this.secondaryBridge.setTargetRatio(xToRatio(x));
        }
      }

      this.canvas.style.cursor = this.hoveredButtonId ? "pointer" :
        (this.state === STATE.GAMEPLAY || this.state === STATE.FREEPLAY) ? (this.bridgeDragging ? "grabbing" : "crosshair") : "default";
    }

    handleKeyPress(e) {
      if (this.transition.active) return;
      const code = e.code;

      if (code === "F3" || code === "Backquote") {
        e.preventDefault();
        this.showTelemetry = !this.showTelemetry;
        return;
      }

      if (code === "KeyM") {
        this.audio.toggleMute();
        return;
      }

      if (code === "Escape" || code === "KeyP") {
        if (this.state === STATE.GAMEPLAY || this.state === STATE.FREEPLAY) {
          this.audio.uiClick();
          this.transitionTo(() => {
            this.state = STATE.PAUSE;
          }, { durationOut: 0.14, durationIn: 0.18, accent: PALETTE.brassLight });
        } else if (this.state === STATE.PAUSE) {
          this.audio.uiClick();
          this.transitionTo(() => {
            this.state = this.prevPlayState || STATE.GAMEPLAY;
          }, { durationOut: 0.12, durationIn: 0.16, accent: PALETTE.teal });
        } else if (this.state === STATE.LEVEL_SELECT && code === "Escape") {
          this.returnToTitle();
        }
        return;
      }

      if (code === "KeyR" && (this.state === STATE.GAMEPLAY || this.state === STATE.GAME_OVER || this.state === STATE.PAUSE || this.state === STATE.LEVEL_COMPLETE)) {
        this.startPlayMode(this.currentLevelIndex);
        return;
      }

      if (this.state === STATE.MAIN_MENU) {
        if (code === "Space" || code === "Enter") {
          this.openLevelSelect();
        }
        return;
      }

      if (this.state === STATE.GAME_OVER) {
        if (code === "Space" || code === "Enter") {
          this.startPlayMode(this.currentLevelIndex);
        }
        return;
      }

      if (this.state === STATE.LEVEL_COMPLETE) {
        if (code === "Space" || code === "Enter") {
          if (this.currentLevelIndex < LEVELS.length - 1) {
            this.startPlayMode(this.currentLevelIndex + 1);
          } else {
            this.openLevelSelect();
          }
        }
        return;
      }

      if (this.state !== STATE.GAMEPLAY && this.state !== STATE.FREEPLAY) {
        return;
      }

      // Mirror switch hotkeys (Z / X / C rotate M1 / M2 / M3 by exactly 45°)
      if (code === "KeyZ" && this.mirrors[0]) {
        this.mirrors[0].toggle();
        this.audio.uiClick();
        this.spawnParticles(this.mirrors[0].x, this.mirrors[0].y, PALETTE.teal, 10, 0.7);
        this.addFloater(this.mirrors[0].x, this.mirrors[0].y - 34, `M1 → ${this.mirrors[0].angleDeg}°`, PALETTE.teal, 13);
        return;
      }
      if (code === "KeyX" && this.mirrors[1]) {
        this.mirrors[1].toggle();
        this.audio.uiClick();
        this.spawnParticles(this.mirrors[1].x, this.mirrors[1].y, PALETTE.teal, 10, 0.7);
        this.addFloater(this.mirrors[1].x, this.mirrors[1].y - 34, `M2 → ${this.mirrors[1].angleDeg}°`, PALETTE.teal, 13);
        return;
      }
      if (code === "KeyC" && this.mirrors[2]) {
        this.mirrors[2].toggle();
        this.audio.uiClick();
        this.spawnParticles(this.mirrors[2].x, this.mirrors[2].y, PALETTE.teal, 10, 0.7);
        this.addFloater(this.mirrors[2].x, this.mirrors[2].y - 34, `M3 → ${this.mirrors[2].angleDeg}°`, PALETTE.teal, 13);
        return;
      }

      // Jump & pluck keys
      if (code === "Space" || code === "Enter" || code === "ArrowUp" || code === "KeyW") {
        this.player.requestJump();
        this.pluck(0.35);
        return;
      }

      // Number keys 1..9 jump bridge directly to classic harmonic ratios
      if (code.startsWith("Digit")) {
        const idx = parseInt(code.slice(5), 10) - 1;
        if (idx >= 0 && idx < QUICK_RATIOS.length) {
          this.setTargetBridgeRatio(QUICK_RATIOS[idx]);
          this.audio.tickBridge();
        }
      }
    }

    setTargetBridgeRatio(r) {
      this.targetBridgeRatio = clamp(r, STRING_CONFIG.minRatio, STRING_CONFIG.maxRatio);
    }

    // ----------------------------------------------------------------------
    // 8. GAME STATE TRANSITIONS
    // ----------------------------------------------------------------------
    openLevelSelect() {
      this.audio.uiClick();
      this.transitionTo(() => {
        this.state = STATE.LEVEL_SELECT;
      }, { durationOut: 0.2, durationIn: 0.24, accent: PALETTE.brassLight });
    }

    startPlayMode(levelIndex = this.currentLevelIndex) {
      this.audio.uiClick();
      const idx = clamp(levelIndex, 0, LEVELS.length - 1);
      this.transitionTo(() => {
        this.currentLevelIndex = idx;
        this.prevPlayState = STATE.GAMEPLAY;
        this.state = STATE.GAMEPLAY;
        this.wave = idx + 1;
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.integrity = this.maxIntegrity;
        this.hits = 0;
        this.perfects = 0;
        this.attempts = 0;
        this.levelHits = 0;
        this.lastStarsEarned = 0;
        this.particles.length = 0;
        this.ripples.length = 0;
        this.floaters.length = 0;
        this.targetBridgeRatio = 1.0;
        this.bridgeRatio = 1.0;
        this.nextTargetDelay = 0.25;
        this.targetQueue = [];
        this.pickNextTarget(true);
      }, { durationOut: 0.22, durationIn: 0.28, accent: PALETTE.teal });
    }

    startFreePlay() {
      this.audio.uiClick();
      this.transitionTo(() => {
        this.prevPlayState = STATE.FREEPLAY;
        this.state = STATE.FREEPLAY;
        this.particles.length = 0;
        this.ripples.length = 0;
        this.floaters.length = 0;
        this.targetBridgeRatio = 2 / 3;
        this.bridgeRatio = 2 / 3;
        this.string.excite(0.5, 0.35, PALETTE.teal, false);
        this.audio.pluck(ratioToFreq(2 / 3), 0.35, 0.65, "good");
      }, { durationOut: 0.22, durationIn: 0.26, accent: PALETTE.teal });
    }

    returnToTitle() {
      this.audio.uiClick();
      this.transitionTo(() => {
        this.state = STATE.MAIN_MENU;
        this.bridgeDragging = false;
        this.particles.length = 0;
        this.ripples.length = 0;
        this.floaters.length = 0;
      }, { durationOut: 0.2, durationIn: 0.26, accent: PALETTE.brassLight });
    }

    completeCurrentLevel() {
      const level = this.getCurrentLevel();
      const acc = this.attempts > 0 ? this.hits / this.attempts : 1;
      const stars = acc >= 0.9 && this.integrity >= 4 ? 3 : acc >= 0.7 && this.integrity >= 2 ? 2 : 1;
      this.lastStarsEarned = stars;

      const prevStars = this.progress.stars[level.id] || 0;
      if (stars > prevStars) {
        this.progress.stars[level.id] = stars;
      }
      if (level.id >= this.progress.unlocked && level.id < LEVELS.length) {
        this.progress.unlocked = level.id + 1;
      }
      this.saveProgress();

      this.audio.chime(440, 0.05, 0.14, 1.2);
      this.audio.chime(554.37, 0.14, 0.14, 1.3);
      this.audio.chime(659.25, 0.24, 0.16, 1.6);

      this.transitionTo(() => {
        this.state = STATE.LEVEL_COMPLETE;
      }, { durationOut: 0.28, durationIn: 0.32, accent: PALETTE.teal });
    }

    pickNextTarget(avoidSame = true) {
      const level = this.getCurrentLevel();
      const pool = HARMONICS.filter((h) => level.ratios.includes(h.id));
      const candidates = pool.length > 0 ? pool : HARMONICS.slice(0, 4);
      let choice = candidates[Math.floor(Math.random() * candidates.length)];
      if (avoidSame && candidates.length > 1 && choice.id === this.targetHarmonic.id) {
        choice = candidates[(candidates.indexOf(choice) + 1 + Math.floor(Math.random() * (candidates.length - 1))) % candidates.length];
      }
      this.targetHarmonic = choice;
      if (level.dualLane) {
        const others = candidates.filter((h) => h.id !== choice.id);
        this.secondaryTargetHarmonic = others.length > 0
          ? others[Math.floor(Math.random() * others.length)]
          : HARMONICS[8];
      }
      this.targetDuration = level.duration;
      this.targetTimer = this.targetDuration;
    }

    // ----------------------------------------------------------------------
    // 9. PLUCK & RESONANCE EVALUATION
    // ----------------------------------------------------------------------
    pluck(pluckPos = 0.35) {
      const freq = ratioToFreq(this.bridgeRatio);
      const bx = ratioToX(this.bridgeRatio);
      const pluckX = STRING_CONFIG.xLeft + pluckPos * (bx - STRING_CONFIG.xLeft);

      if (this.state === STATE.FREEPLAY) {
        const nearest = findNearestHarmonic(this.bridgeRatio);
        const onRatio = nearest.absCents <= 10;
        const color = onRatio ? PALETTE.teal : PALETTE.brassLight;
        this.string.excite(0.95, pluckPos, color, false);
        this.crankVelocity = Math.min(12.0, this.crankVelocity + (onRatio ? 5.2 : 3.0));
        this.audio.pluck(freq, pluckPos, 0.9, onRatio ? "good" : "neutral");
        this.spawnRipple(pluckX, STRING_CONFIG.y, color, onRatio ? 140 : 95);
        this.spawnParticles(pluckX, STRING_CONFIG.y, color, onRatio ? 18 : 10, 1.0);
        this.pulseResonators(bx, onRatio ? 0.9 : 0.45);
        if (onRatio) {
          this.addFloater(bx, STRING_CONFIG.y - 68, `${nearest.harmonic.label}  ${nearest.harmonic.interval}`, PALETTE.teal, 16);
        }
        return;
      }

      if (this.state !== STATE.GAMEPLAY || this.nextTargetDelay > 0) return;

      const level = this.getCurrentLevel();
      const targetFreq = ratioToFreq(this.targetHarmonic.ratio);
      const centsErr = Math.abs(centsBetween(freq, targetFreq));
      const perfectTol = level.perfectTol;
      const goodTol = level.goodTol;

      // In dual-lane Stage II, check the secondary upper bridge against its own target ratio
      let dualAligned = true;
      let secCentsErr = 0;
      if (level.dualLane) {
        const secFreq = ratioToFreq(this.secondaryBridge.ratio);
        secCentsErr = Math.abs(centsBetween(secFreq, ratioToFreq(this.secondaryTargetHarmonic.ratio)));
        dualAligned = secCentsErr <= goodTol;
      }

      this.attempts++;

      if (centsErr <= perfectTol && (!level.dualLane || secCentsErr <= perfectTol)) {
        // PERFECT RESONANCE
        this.hits++;
        this.perfects++;
        this.combo++;
        this.levelHits++;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        const mult = Math.min(8, 1 + Math.floor(this.combo / 3));
        const timeBonus = Math.round((this.targetTimer / this.targetDuration) * 120);
        const kineticBonus = this.crankActivated ? 1.2 : 1.0;
        const mirrorBonus = this.mirrors.every((m) => m.switchOn) ? 1.15 : 1.0;
        const gained = Math.round((300 + timeBonus) * mult * kineticBonus * mirrorBonus);
        this.score += gained;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          this.saveBestScore(this.bestScore);
        }

        this.string.excite(1.15, pluckPos, PALETTE.brassLight, false);
        this.crankVelocity = Math.min(14.0, this.crankVelocity + 6.5);
        this.audio.pluck(freq, pluckPos, 1.0, "perfect");
        this.spawnRipple(pluckX, STRING_CONFIG.y, PALETTE.brassLight, 230);
        this.spawnRipple(bx, STRING_CONFIG.y, PALETTE.teal, 175);
        this.spawnRipple((STRING_CONFIG.xLeft + bx) / 2, STRING_CONFIG.y, PALETTE.brassLight, 280);
        this.spawnParticles(bx, STRING_CONFIG.y, PALETTE.brassLight, 28, 1.35);
        this.spawnParticles(pluckX, STRING_CONFIG.y, PALETTE.teal, 14, 1.0);
        this.spawnParticles((STRING_CONFIG.xLeft + bx) / 2, STRING_CONFIG.y, PALETTE.brassLight, 16, 1.15);
        this.pulseResonators(bx, 1.0);
        this.flashAlpha = 0.24;
        this.flashColor = PALETTE.brassLight;
        this.addFloater(bx, STRING_CONFIG.y - 78, `HARMONIC LOCK  +${gained}`, PALETTE.brassLight, 22);
        this.advanceAfterHit();
      } else if (centsErr <= goodTol && dualAligned) {
        // GOOD HARMONIC MATCH
        this.hits++;
        this.combo++;
        this.levelHits++;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        const mult = Math.min(8, 1 + Math.floor(this.combo / 3));
        const timeBonus = Math.round((this.targetTimer / this.targetDuration) * 70);
        const kineticBonus = this.crankActivated ? 1.2 : 1.0;
        const gained = Math.round((150 + timeBonus) * mult * kineticBonus);
        this.score += gained;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          this.saveBestScore(this.bestScore);
        }

        this.string.excite(0.9, pluckPos, PALETTE.teal, false);
        this.crankVelocity = Math.min(12.0, this.crankVelocity + 4.2);
        this.audio.pluck(freq, pluckPos, 0.88, "good");
        this.spawnRipple(pluckX, STRING_CONFIG.y, PALETTE.teal, 165);
        this.spawnParticles(bx, STRING_CONFIG.y, PALETTE.teal, 16, 1.0);
        this.pulseResonators(bx, 0.72);
        this.flashAlpha = 0.14;
        this.flashColor = PALETTE.teal;
        this.addFloater(bx, STRING_CONFIG.y - 74, `RESONANT  +${gained}`, PALETTE.teal, 19);
        this.advanceAfterHit();
      } else {
        // DISSONANT MISS
        this.registerMiss("DISSONANT", pluckX, pluckPos, freq);
      }
    }

    advanceAfterHit() {
      const level = this.getCurrentLevel();
      if (this.levelHits >= level.targetHits) {
        this.completeCurrentLevel();
        return;
      }
      this.nextTargetDelay = 0.48;
    }

    registerMiss(label, pluckX, pluckPos = 0.35, freq = ratioToFreq(this.bridgeRatio)) {
      this.combo = 0;
      this.integrity = Math.max(0, this.integrity - 1);
      this.screenShake = 11;
      this.flashAlpha = 0.24;
      this.flashColor = PALETTE.crimson;

      this.string.excite(0.75, pluckPos, PALETTE.crimson, true);
      this.audio.pluck(freq, pluckPos, 0.72, "miss");
      this.spawnRipple(pluckX, STRING_CONFIG.y, PALETTE.crimson, 130);
      this.spawnParticles(pluckX, STRING_CONFIG.y, PALETTE.crimson, 16, 0.9);
      this.addFloater(ratioToX(this.bridgeRatio), STRING_CONFIG.y - 74, label, PALETTE.crimson, 19);

      if (this.integrity <= 0) {
        this.bridgeDragging = false;
        this.transitionTo(() => {
          this.state = STATE.GAME_OVER;
        }, { durationOut: 0.28, durationIn: 0.32, accent: PALETTE.crimson });
      } else {
        this.nextTargetDelay = 0.65;
      }
    }

    spawnParticles(x, y, color, count, speedScale = 1) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = (60 + Math.random() * 210) * speedScale;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 30,
          life: 0.45 + Math.random() * 0.55,
          maxLife: 1.0,
          size: 1.6 + Math.random() * 3.0,
          color,
        });
        this.particles[this.particles.length - 1].maxLife = this.particles[this.particles.length - 1].life;
      }
    }

    spawnRipple(x, y, color, maxRadius) {
      this.ripples.push({
        x,
        y,
        r: 12,
        maxRadius,
        color,
        alpha: 0.85,
      });
    }

    addFloater(x, y, text, color, size = 18) {
      this.floaters.push({
        x: clamp(x, 140, LOGICAL_WIDTH - 140),
        y,
        vy: -42,
        life: 1.15,
        maxLife: 1.15,
        text,
        color,
        size,
      });
    }

    pulseResonators(originX, strength) {
      for (let i = 0; i < this.resonators.length; i++) {
        const orb = this.resonators[i];
        const dist = Math.abs(orb.x - originX);
        const falloff = clamp(1 - dist / 640, 0.2, 1.0);
        orb.pulse = Math.max(orb.pulse, strength * falloff);
      }
    }

    // ----------------------------------------------------------------------
    // 10. DELTA-TIME UPDATE
    // ----------------------------------------------------------------------
    update(dt, elapsed) {
      this.time = elapsed;
      this.transition.update(dt);

      // Ambient string shimmer on menu & level select screens
      if (this.state === STATE.MAIN_MENU || this.state === STATE.LEVEL_SELECT) {
        this.string.ambientShimmer(dt, this.time);
        this.targetBridgeRatio = 0.6667 + Math.sin(this.time * 0.42) * 0.14;
        this.bridgeRatio = lerp(this.bridgeRatio, this.targetBridgeRatio, Math.min(1, dt * 3.2));
      }

      // Smooth keyboard bridge control during active play
      if (this.state === STATE.GAMEPLAY || this.state === STATE.FREEPLAY) {
        const fine = this.keys.ShiftLeft || this.keys.ShiftRight;
        const speed = fine ? 0.14 : 0.46;
        if (this.keys.ArrowLeft || this.keys.KeyA) {
          this.setTargetBridgeRatio(this.targetBridgeRatio - speed * dt);
        }
        if (this.keys.ArrowRight || this.keys.KeyD) {
          this.setTargetBridgeRatio(this.targetBridgeRatio + speed * dt);
        }
        if (this.keys.KeyQ) {
          this.secondaryBridge.nudge(-speed * 0.9 * dt);
        }
        if (this.keys.KeyE) {
          this.secondaryBridge.nudge(speed * 0.9 * dt);
        }
        this.secondaryBridge.update(dt);

        this.bridgeRatio = lerp(this.bridgeRatio, this.targetBridgeRatio, Math.min(1, dt * 22));

        // Subtle tactile click when gliding across a true harmonic ratio
        const nearest = findNearestHarmonic(this.bridgeRatio);
        if (nearest.absCents <= 4) {
          if (this.lastNearestId !== nearest.harmonic.id) {
            this.lastNearestId = nearest.harmonic.id;
            this.audio.tickBridge();
          }
        } else {
          this.lastNearestId = null;
        }
      }

      // Wave target timer (slows by 30% when momentum-crank is activated!)
      if (this.state === STATE.GAMEPLAY && !this.transition.active) {
        if (this.nextTargetDelay > 0) {
          this.nextTargetDelay -= dt;
          if (this.nextTargetDelay <= 0) {
            this.nextTargetDelay = 0;
            this.pickNextTarget(true);
          }
        } else {
          const timeScale = this.crankActivated ? 0.70 : 1.0;
          this.targetTimer -= dt * timeScale;
          if (this.targetTimer <= 0) {
            this.targetTimer = 0;
            this.attempts++;
            this.registerMiss("TIME OUT", ratioToX(this.targetHarmonic.ratio), 0.35, ratioToFreq(this.bridgeRatio));
          }
        }
      }

      // Update playable 2D character (walking, jumping, gravity & platform collision)
      if (this.state === STATE.GAMEPLAY || this.state === STATE.FREEPLAY) {
        const moveLeft = (this.keys.ArrowLeft || this.keys.KeyA) ? 1 : 0;
        const moveRight = (this.keys.ArrowRight || this.keys.KeyD) ? 1 : 0;
        const inputDir = moveRight - moveLeft;
        const wantDrop = Boolean(this.keys.ArrowDown || this.keys.KeyS);

        this.player.update(dt, inputDir, wantDrop, PLATFORMS, (lx, ly, impactVy) => {
          this.spawnParticles(lx, ly, PALETTE.brassLight, impactVy > 420 ? 8 : 4, 0.45);
          // Landing hard transfers kinetic impulse into the momentum crank
          this.crankVelocity = Math.min(14.0, this.crankVelocity + (impactVy / 520) * 1.6);
          if (Math.abs(ly - 306) < 4) {
            this.string.excite(0.28, 0.5, PALETTE.teal, false);
          }
        });

        // Accumulate kinetic momentum from player movement & proximity to the crank
        const speedNorm = clamp(Math.abs(this.player.vx) / this.player.moveSpeed, 0, 1);
        const nearCrank = this.player.x > STRING_CONFIG.xRight - 36 && this.player.y < 580;
        this.playerMomentum = lerp(this.playerMomentum, speedNorm, Math.min(1, dt * 6));
        if (speedNorm > 0.15) {
          this.crankVelocity = Math.min(14.0, this.crankVelocity + speedNorm * (nearCrank ? 5.2 : 1.8) * dt);
        }
        if (nearCrank && !this.player.grounded && this.player.vy < 0) {
          this.crankVelocity = Math.min(14.0, this.crankVelocity + 4.5 * dt);
        }
      } else if (this.state === STATE.MAIN_MENU || this.state === STATE.LEVEL_SELECT) {
        this.player.update(dt, 0, false, PLATFORMS, null);
      }

      // Sympathetic string resonance & intensity modulated by bridge position
      if (this.state === STATE.GAMEPLAY && this.nextTargetDelay <= 0) {
        const lvl = this.getCurrentLevel();
        const div = calculateStringDivision(this.bridgeRatio, this.targetHarmonic, lvl.perfectTol, lvl.goodTol);
        const proximity = clamp(1 - div.absCents / 90, 0, 1);
        this.string.lastRatio = this.bridgeRatio;
        this.string.sympatheticHum(dt, proximity, this.bridgeRatio);
      } else {
        this.string.lastRatio = this.bridgeRatio;
      }

      // Update interactive mirror panel animations
      for (let i = 0; i < this.mirrors.length; i++) {
        this.mirrors[i].update(dt);
      }

      // Update string physics & momentum-crank flywheel inertia (influenced by wind gusts)
      if (this.state !== STATE.PAUSE) {
        this.string.update(dt);
        this.crankAngle += this.crankVelocity * dt;
        const absWind = Math.abs(this.background.windSpeed);
        const idleSpeed = 0.65 + absWind * 0.35;
        this.crankVelocity = lerp(this.crankVelocity, idleSpeed, Math.min(1, dt * 0.95));

        // Keep Stage I calm: no wind lulls or stall interruptions during onboarding
        const curLvl = this.getCurrentLevel();
        const inTutorial = this.state === STATE.GAMEPLAY && curLvl.tutorial;
        if (!inTutorial && this.background.gustIntensity > 0.35) {
          this.crankVelocity = Math.min(14.0, this.crankVelocity + this.background.gustIntensity * 1.4 * dt);
          if (this.state === STATE.GAMEPLAY && !this.bridgeDragging && this.nextTargetDelay <= 0) {
            // Higher levels experience slightly stronger gust drift on idle bridges
            const driftScale = 0.008 + curLvl.id * 0.0022;
            this.setTargetBridgeRatio(this.targetBridgeRatio + this.background.windDirection * this.background.gustIntensity * driftScale * dt);
          }
        }
        // Tighten wind lull countdown on higher stages while keeping readable warnings
        if (!inTutorial && !this.background.lullActive && curLvl.id >= 3) {
          this.background.lullCountdown = Math.min(this.background.lullCountdown, Math.max(8.0, 17.0 - curLvl.id * 1.6));
        }
      // Simple, gentle wind cycle for Level 1 (no harsh stalls during onboarding)
        if (inTutorial) {
          this.background.lullActive = false;
          this.background.lullCountdown = 18;
          this.background.gustIntensity = Math.min(this.background.gustIntensity, 0.35);
          this.isStalled = false;
        }
        // Stall condition during wind lull & recovery via controlled player movement
        const wasStalled = this.isStalled;
        if (this.state === STATE.GAMEPLAY && this.background.lullActive && this.crankVelocity < 1.05) {
          this.isStalled = true;
        } else if (this.isStalled && this.crankVelocity >= 2.2) {
          this.isStalled = false;
          this.spawnParticles(STRING_CONFIG.xRight + 48, STRING_CONFIG.y, PALETTE.teal, 16, 1.0);
          this.addFloater(LOGICAL_WIDTH / 2, 232, "MOMENTUM RECOVERED", PALETTE.teal, 18);
        } else if (!this.background.lullActive && this.isStalled && this.crankVelocity >= 1.5) {
          this.isStalled = false;
        }
        if (this.isStalled && !wasStalled) {
          this.addFloater(LOGICAL_WIDTH / 2, 232, "WIND LULL — MOVE TO RECOVER!", PALETTE.amber, 18);
        }
        this.crankActivated = this.crankVelocity >= 4.2 && !this.isStalled;
      }

      // Screen shake & flash decay
      this.screenShake = Math.max(0, this.screenShake - dt * 36);
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.85);

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.25, dt);
        p.vy *= Math.pow(0.35, dt);
        p.vy += 45 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      // Update expanding ripples
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.r += (r.maxRadius - r.r) * Math.min(1, dt * 4.8) + 28 * dt;
        r.alpha = clamp(1 - r.r / r.maxRadius, 0, 1);
        if (r.r >= r.maxRadius) {
          this.ripples.splice(i, 1);
        }
      }

      // Update floating feedback labels
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.y += f.vy * dt;
        f.vy *= Math.pow(0.5, dt);
        f.life -= dt;
        if (f.life <= 0) {
          this.floaters.splice(i, 1);
        }
      }

      // Update dynamic background atmosphere
      this.background.update(
        this.state === STATE.PAUSE ? dt * 0.25 : dt,
        this.time,
        this.string.energy(),
        this.pointerX,
        this.pointerY
      );

      // Update resonators
      for (let i = 0; i < this.resonators.length; i++) {
        const orb = this.resonators[i];
        orb.pulse = Math.max(0, orb.pulse - dt * 1.6);
      }
    }

    // ----------------------------------------------------------------------
    // 11. LAYERED RENDERING PIPELINE
    // ----------------------------------------------------------------------
    render() {
      const ctx = this.renderer.beginFrame();
      this.buttons = [];

      ctx.save();

      // Subtle screen shake on dissonant miss
      if (this.screenShake > 0.2) {
        const sx = (Math.random() - 0.5) * this.screenShake;
        const sy = (Math.random() - 0.5) * this.screenShake * 0.65;
        ctx.translate(sx, sy);
      }

      // Layer 1: Cached soundboard + animated acoustic background
      this.background.render(ctx);

      // Layer 2: Reactive harmonic chamber resonators, mirror panels & converged beam
      this.drawResonators(ctx);
      const isTutorial = this.state === STATE.GAMEPLAY && this.getCurrentLevel().tutorial;
      if ((this.state === STATE.GAMEPLAY || this.state === STATE.FREEPLAY) && !isTutorial) {
        const alignedCount = this.mirrors.filter((m) => m.step % 2 === 1).length;
        // Draw subtle reflected harmonic beams from toggled mirrors toward the rosette center
        ctx.save();
        for (let i = 0; i < this.mirrors.length; i++) {
          const m = this.mirrors[i];
          if (!m.switchOn) continue;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(LOGICAL_WIDTH / 2, STRING_CONFIG.y);
          ctx.strokeStyle = alignedCount === 3 ? PALETTE.brassLight : PALETTE.teal;
          ctx.globalAlpha = alignedCount === 3 ? 0.24 : 0.11;
          ctx.lineWidth = alignedCount === 3 ? 2.4 : 1.3;
          ctx.stroke();
        }
        ctx.restore();

        for (let i = 0; i < this.mirrors.length; i++) {
          this.mirrors[i].render(ctx);
        }
      }

      // Layer 3: Expanding acoustic ripple rings
      this.drawRipples(ctx);

      // Layer 4: Harmonic ruler ticks & target markers
      this.drawHarmonicRuler(ctx);

      // Layer 5: Active target kinetic indicator ring above the string
      if (this.state === STATE.GAMEPLAY && this.nextTargetDelay <= 0) {
        this.drawTargetIndicator(ctx);
      }

      // Layer 6: Monochord Nut, Fixed Bridge, String & Movable Bridge
      this.drawStringAndHardware(ctx);

      // Layer 6.5: Playable 2D kinetic automaton character + mid-tower step platforms
      ctx.save();
      for (let i = 0; i < PLATFORMS.length; i++) {
        const p = PLATFORMS[i];
        if (p.kind !== "step") continue;
        drawRoundedRect(ctx, p.x, p.y, p.w, p.h, 3);
        ctx.fillStyle = "rgba(38, 34, 28, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "rgba(217, 167, 90, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
      this.player.render(ctx);

      // Layer 7: Sparks & particles
      this.drawParticles(ctx);

      // Layer 8: Floating score/feedback labels
      this.drawFloaters(ctx);

      // Layer 9: Screen resonance flash
      if (this.flashAlpha > 0.005) {
        ctx.fillStyle = this.flashColor;
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      // Layer 10: Crisp HUD & state overlays (never shaken)
      this.drawHUD(ctx);

      if (this.state === STATE.MAIN_MENU) {
        this.drawTitleOverlay(ctx);
      } else if (this.state === STATE.LEVEL_SELECT) {
        this.drawLevelSelectOverlay(ctx);
      } else if (this.state === STATE.PAUSE) {
        this.drawPauseOverlay(ctx);
      } else if (this.state === STATE.LEVEL_COMPLETE) {
        this.drawLevelCompleteOverlay(ctx);
      } else if (this.state === STATE.GAME_OVER) {
        this.drawGameOverOverlay(ctx);
      }

      if (this.showTelemetry) {
        this.renderer.renderTelemetry(ctx, this.loop.getStats());
      }

      // Layer 11: Smooth state transition curtain
      this.transition.render(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    drawResonators(ctx) {
      const energy = this.string.energy();
      ctx.save();
      // Subtle harmonic connecting filament
      ctx.beginPath();
      for (let i = 0; i < this.resonators.length; i++) {
        const o = this.resonators[i];
        const y = o.baseY + Math.sin(this.time * 1.4 + o.phase) * (6 + energy * 14);
        if (i === 0) ctx.moveTo(o.x, y);
        else ctx.lineTo(o.x, y);
      }
      ctx.strokeStyle = `rgba(217, 167, 90, ${0.08 + energy * 0.22})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let i = 0; i < this.resonators.length; i++) {
        const o = this.resonators[i];
        const y = o.baseY + Math.sin(this.time * 1.4 + o.phase) * (6 + energy * 14);
        const r = o.radius + o.pulse * 8 + energy * 3.5;

        const g = ctx.createRadialGradient(o.x, y, 1, o.x, y, r * 2.6);
        g.addColorStop(0, o.pulse > 0.2 ? "rgba(244, 211, 140, 0.55)" : "rgba(59, 232, 208, 0.22)");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, y, r * 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(o.x, y, r * 0.48, 0, Math.PI * 2);
        ctx.fillStyle = o.pulse > 0.25 ? PALETTE.brassLight : o.color;
        ctx.globalAlpha = 0.28 + o.pulse * 0.65 + energy * 0.2;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    drawRipples(ctx) {
      ctx.save();
      for (let i = 0; i < this.ripples.length; i++) {
        const rp = this.ripples[i];
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = rp.alpha * 0.55;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    drawHarmonicRuler(ctx) {
      const trackY = 478;
      const trackCenterY = trackY + 28;
      const level = this.getCurrentLevel();
      const maxVisibleTier = this.state === STATE.FREEPLAY ? 3 :
        this.state === STATE.GAMEPLAY ? 3 : 2;

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < HARMONICS.length; i++) {
        const h = HARMONICS[i];
        if (h.ratio < STRING_CONFIG.minRatio || h.ratio > STRING_CONFIG.maxRatio) continue;
        const x = ratioToX(h.ratio);
        const isTarget = this.state === STATE.GAMEPLAY && this.nextTargetDelay <= 0 && this.targetHarmonic.id === h.id;
        const isMinor = this.state === STATE.GAMEPLAY ? !level.ratios.includes(h.id) : h.tier > maxVisibleTier;

        // Vertical guide line subtly across soundboard
        ctx.beginPath();
        ctx.moveTo(x, STRING_CONFIG.y - 36);
        ctx.lineTo(x, trackY);
        ctx.strokeStyle = isTarget ? "rgba(59, 232, 208, 0.45)" :
          isMinor ? "rgba(255,255,255,0.03)" : "rgba(217, 167, 90, 0.14)";
        ctx.lineWidth = isTarget ? 2 : 1;
        ctx.stroke();

        // Ruler notch marker
        ctx.beginPath();
        ctx.moveTo(x, trackY + 2);
        ctx.lineTo(x, trackY + (isTarget ? 26 : 16));
        ctx.strokeStyle = isTarget ? PALETTE.teal : isMinor ? "rgba(255,255,255,0.12)" : PALETTE.brassMid;
        ctx.lineWidth = isTarget ? 2.5 : 1.4;
        ctx.stroke();

        // Ratio label
        if (!isMinor || isTarget) {
          ctx.font = isTarget ? "bold 14px ui-monospace, Consolas, monospace" : "12px ui-monospace, Consolas, monospace";
          ctx.fillStyle = isTarget ? PALETTE.teal : PALETTE.ivoryMuted;
          ctx.fillText(h.label, x, trackCenterY + 5);

          ctx.font = "10px 'Segoe UI', system-ui, sans-serif";
          ctx.fillStyle = isTarget ? PALETTE.ivory : PALETTE.ivoryDim;
          ctx.fillText(h.note, x, trackCenterY + 19);
        }
      }

      // Highlighted target zone band on the ruler matching exact musical cents tolerance
      if (this.state === STATE.GAMEPLAY && this.nextTargetDelay <= 0) {
        const targetRatio = this.targetHarmonic.ratio;
        const goodTol = level.goodTol;
        const perfectTol = level.perfectTol;

        const gLeft = ratioToX(clamp(targetRatio * Math.pow(2, -goodTol / 1200), STRING_CONFIG.minRatio, STRING_CONFIG.maxRatio));
        const gRight = ratioToX(clamp(targetRatio * Math.pow(2, goodTol / 1200), STRING_CONFIG.minRatio, STRING_CONFIG.maxRatio));
        drawRoundedRect(ctx, gLeft, trackY + 2, Math.max(8, gRight - gLeft), 52, 6);
        ctx.fillStyle = "rgba(59, 232, 208, 0.14)";
        ctx.fill();
        ctx.strokeStyle = "rgba(59, 232, 208, 0.58)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        const pLeft = ratioToX(clamp(targetRatio * Math.pow(2, -perfectTol / 1200), STRING_CONFIG.minRatio, STRING_CONFIG.maxRatio));
        const pRight = ratioToX(clamp(targetRatio * Math.pow(2, perfectTol / 1200), STRING_CONFIG.minRatio, STRING_CONFIG.maxRatio));
        drawRoundedRect(ctx, pLeft, trackY + 2, Math.max(4, pRight - pLeft), 52, 4);
        ctx.fillStyle = "rgba(244, 211, 140, 0.16)";
        ctx.fill();
      }

      ctx.restore();
    }

    drawTargetIndicator(ctx) {
      const tx = ratioToX(this.targetHarmonic.ratio);
      const ty = STRING_CONFIG.y;
      const frac = clamp(this.targetTimer / this.targetDuration, 0, 1);
      const bx = ratioToX(this.bridgeRatio);
      const cents = Math.abs(centsBetween(ratioToFreq(this.bridgeRatio), ratioToFreq(this.targetHarmonic.ratio)));
      const aligned = cents <= Math.max(9, 15 - (this.wave - 1) * 0.8);
      const close = cents <= Math.max(22, 34 - (this.wave - 1) * 1.6);
      const color = aligned ? PALETTE.brassLight : close ? PALETTE.teal : frac < 0.28 ? PALETTE.crimson : PALETTE.teal;

      ctx.save();

      // Contracting kinetic beat ring centered on the target bridge stop
      const ringRadius = 18 + frac * 54;
      ctx.beginPath();
      ctx.arc(tx, ty, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.26 + (1 - frac) * 0.5;
      ctx.lineWidth = aligned ? 2.6 : 1.8;
      ctx.stroke();

      // Timer arc directly around the target beacon
      const beaconY = 330;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(tx, beaconY, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(tx, beaconY, 16, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(12, 16, 22, 0.86)";
      ctx.fill();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = color;
      ctx.fillText(this.targetHarmonic.label, tx, beaconY);

      // Subtle guide chevron showing direction to move bridge when off target
      if (Math.abs(bx - tx) > 22) {
        const dir = tx > bx ? 1 : -1;
        const midX = bx + dir * 28;
        ctx.beginPath();
        ctx.moveTo(midX, ty - 42);
        ctx.lineTo(midX + dir * 9, ty - 36);
        ctx.lineTo(midX, ty - 30);
        ctx.strokeStyle = "rgba(59, 232, 208, 0.72)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Target readout badge centered cleanly above deck
      const badgeW = 296;
      const badgeH = 54;
      const badgeX = LOGICAL_WIDTH / 2 - badgeW / 2;
      const badgeY = 92;
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);
      ctx.fillStyle = "rgba(14, 18, 25, 0.88)";
      ctx.fill();
      ctx.strokeStyle = aligned ? "rgba(244, 211, 140, 0.75)" : "rgba(59, 232, 208, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = "11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.ivoryMuted;
      ctx.fillText("TARGET HARMONIC", LOGICAL_WIDTH / 2, badgeY + 17);

      ctx.font = "bold 18px ui-monospace, Consolas, monospace";
      ctx.fillStyle = aligned ? PALETTE.brassLight : PALETTE.ivory;
      const targetHz = Math.round(ratioToFreq(this.targetHarmonic.ratio));
      ctx.fillText(`${this.targetHarmonic.label}  •  ${this.targetHarmonic.note}  (${targetHz} Hz)`, LOGICAL_WIDTH / 2, badgeY + 37);

      // Real-time string division calculation strip & exact-match feedback
      const lvl = this.getCurrentLevel();
      const div = calculateStringDivision(this.bridgeRatio, this.targetHarmonic, lvl.perfectTol, lvl.goodTol);
      const pillW = 368;
      const pillH = 24;
      const pillX = LOGICAL_WIDTH / 2 - pillW / 2;
      const pillY = badgeY + badgeH + 8;
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 12);
      ctx.fillStyle = div.isExactMatch ? "rgba(244, 211, 140, 0.16)" :
        div.isCloseMatch ? "rgba(59, 232, 208, 0.12)" : "rgba(12, 16, 22, 0.84)";
      ctx.fill();
      ctx.strokeStyle = div.isExactMatch ? PALETTE.brassLight :
        div.isCloseMatch ? PALETTE.teal : "rgba(217, 167, 90, 0.28)";
      ctx.lineWidth = div.isExactMatch ? 1.5 : 1;
      ctx.stroke();

      const statusText = div.isExactMatch ? "EXACT MATCH" : div.isCloseMatch ? "CLOSE" : "ALIGNING";
      const statusColor = div.isExactMatch ? PALETTE.brassLight : div.isCloseMatch ? PALETTE.teal : PALETTE.ivoryMuted;
      ctx.font = "bold 11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = statusColor;
      ctx.fillText(
        `L/L₀ ${div.lengthRatio.toFixed(3)}  •  ${formatSignedCents(div.centsError)}  •  ${statusText}`,
        LOGICAL_WIDTH / 2,
        pillY + 12.5
      );

      // Clean, step-by-step beginner guidance for Level 1 (Objective & Progression)
      if (lvl.requireMirrors) {
        const activeMirrors = this.mirrors.filter((m) => m.switchOn).length;
        const ok = activeMirrors >= lvl.requireMirrors;
        const hintW = 540;
        const hintH = 24;
        const hintX = LOGICAL_WIDTH / 2 - hintW / 2;
        const hintY = pillY + 30;
        drawRoundedRect(ctx, hintX, hintY, hintW, hintH, 12);
        ctx.fillStyle = ok ? "rgba(244, 211, 140, 0.14)" : "rgba(10, 14, 20, 0.84)";
        ctx.fill();
        ctx.strokeStyle = ok ? PALETTE.brassLight : "rgba(59, 232, 208, 0.38)";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.font = "bold 11px ui-monospace, Consolas, monospace";
        ctx.fillStyle = ok ? PALETTE.brassLight : PALETTE.teal;
        ctx.fillText(
          `MIRROR COUPLING [Z/X/C]: ${activeMirrors}/${lvl.requireMirrors} ACTIVE  •  45° ROTATION`,
          LOGICAL_WIDTH / 2,
          hintY + 12.5
        );
      } else if (lvl.dualLane) {
        const secDiv = calculateStringDivision(this.secondaryBridge.ratio, this.secondaryTargetHarmonic, lvl.perfectTol, lvl.goodTol);
        const hintW = 584;
        const hintH = 26;
        const hintX = LOGICAL_WIDTH / 2 - hintW / 2;
        const hintY = pillY + 30;
        const bothOk = div.isCloseMatch && secDiv.isCloseMatch;
        drawRoundedRect(ctx, hintX, hintY, hintW, hintH, 13);
        ctx.fillStyle = bothOk ? "rgba(244, 211, 140, 0.16)" : "rgba(10, 14, 20, 0.84)";
        ctx.fill();
        ctx.strokeStyle = bothOk ? PALETTE.brassLight : "rgba(59, 232, 208, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = "bold 11px ui-monospace, Consolas, monospace";
        ctx.fillStyle = bothOk ? PALETTE.brassLight : PALETTE.teal;
        ctx.fillText(
          `DUAL LANE  •  TOP [Q/E]: ${this.secondaryTargetHarmonic.label} (${secDiv.isExactMatch ? "LOCKED" : formatSignedCents(secDiv.centsError)})  •  BOT [A/D]: ${this.targetHarmonic.label} (${div.isExactMatch ? "LOCKED" : formatSignedCents(div.centsError)})`,
          LOGICAL_WIDTH / 2,
          hintY + 13.5
        );
      } else if (lvl.tutorial) {
        const stepMsg = div.isExactMatch
          ? "STEP 2/2: Exact 1:2 match! Press SPACE or click the string to pluck & complete Level 1"
          : div.isCloseMatch
            ? "Almost there! Fine-tune with A/D (hold Shift) until the halo turns gold"
            : `STEP 1/2: Slide the brass bridge to 1:2 (center) • ${this.targetTimer.toFixed(0)}s remaining`;
        const hintW = 548;
        const hintH = 26;
        const hintX = LOGICAL_WIDTH / 2 - hintW / 2;
        const hintY = pillY + 30;
        drawRoundedRect(ctx, hintX, hintY, hintW, hintH, 13);
        ctx.fillStyle = div.isExactMatch ? "rgba(244, 211, 140, 0.16)" : "rgba(10, 14, 20, 0.84)";
        ctx.fill();
        ctx.strokeStyle = div.isExactMatch ? PALETTE.brassLight : "rgba(59, 232, 208, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = "bold 12px 'Segoe UI', system-ui, sans-serif";
        ctx.fillStyle = div.isExactMatch ? PALETTE.brassLight : PALETTE.teal;
        ctx.fillText(stepMsg, LOGICAL_WIDTH / 2, hintY + 13.5);
      }

      ctx.restore();
    }

    drawStringAndHardware(ctx) {
      const xL = STRING_CONFIG.xLeft;
      const xR = STRING_CONFIG.xRight;
      const y = STRING_CONFIG.y;
      const bx = ratioToX(this.bridgeRatio);

      // 1. Muted right-hand string segment (Bridge -> Fixed End)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bx, y);
      ctx.lineTo(xR, y);
      ctx.strokeStyle = PALETTE.stringMuted;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // 2. Soft harmonic ghost envelope behind the vibrating string
      const activeLen = bx - xL;
      const steps = 110;
      const envEnergy = this.string.energy();
      if (envEnergy > 0.015) {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const px = xL + u * activeLen;
          const amp = envEnergy * 24 * Math.sin(Math.PI * u);
          if (i === 0) ctx.moveTo(px, y - amp);
          else ctx.lineTo(px, y - amp);
        }
        for (let i = steps; i >= 0; i--) {
          const u = i / steps;
          const px = xL + u * activeLen;
          const amp = envEnergy * 24 * Math.sin(Math.PI * u);
          ctx.lineTo(px, y + amp);
        }
        ctx.closePath();
        ctx.fillStyle = this.string.glowColor;
        ctx.globalAlpha = 0.09 * envEnergy;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // 3. Standing wave shadow on soundboard
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = xL + u * activeLen;
        const py = y + 26 + this.string.displacementAt(u) * 0.45;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.lineWidth = 5;
      ctx.stroke();

      // 4. Active vibrating string (glow pass + crisp wound-core pass)
      if (this.string.glow > 0.02) {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const px = xL + u * activeLen;
          const py = y + this.string.displacementAt(u);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = this.string.glowColor;
        ctx.globalAlpha = clamp(this.string.glow * 0.55, 0, 0.65);
        ctx.lineWidth = 8.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = xL + u * activeLen;
        const py = y + this.string.displacementAt(u);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = this.string.glow > 0.25 ? this.string.glowColor : PALETTE.stringIdle;
      ctx.lineWidth = 3.0;
      ctx.stroke();

      // 5. Left fixed Nut & Right fixed Bridge tuning block
      this.drawFixedPost(ctx, xL, y, "NUT");
      this.drawFixedPost(ctx, xR, y, "PIN");

      // 5.5 Momentum-crank flywheel, crank arm & connecting rod (right mechanism)
      this.drawMomentumCrank(ctx, xR + 48, y, xR, y);

      // 5.6 Clearly visible harmonic division diamond nodes along the string axis
      for (let i = 0; i < HARMONICS.length; i++) {
        const h = HARMONICS[i];
        if (h.ratio < STRING_CONFIG.minRatio || h.ratio > STRING_CONFIG.maxRatio) continue;
        if (h.tier > 2) continue;
        const dx = ratioToX(h.ratio);
        ctx.save();
        ctx.translate(dx, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "rgba(244, 211, 140, 0.42)";
        ctx.fillRect(-2.4, -2.4, 4.8, 4.8);
        ctx.restore();
      }

      // 5.7 Upper secondary mechanical track & movable node-stop bridge (hidden in Stage I tutorial)
      const hideSecondary = this.state === STATE.GAMEPLAY && this.getCurrentLevel().tutorial;
      if (!hideSecondary) {
        const sLeft = ratioToX(this.secondaryBridge.minRatio);
        const sRight = ratioToX(this.secondaryBridge.maxRatio);
        const sY = this.secondaryBridge.trackY;
        const isDual = this.state === STATE.GAMEPLAY && this.getCurrentLevel().dualLane;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sLeft, sY);
        ctx.lineTo(sRight, sY);
        ctx.strokeStyle = isDual ? "rgba(59, 232, 208, 0.45)" : "rgba(59, 232, 208, 0.22)";
        ctx.lineWidth = isDual ? 4 : 3;
        ctx.stroke();
        this.secondaryBridge.drawTrackBumpers(ctx);

        // Draw secondary target marker along the upper split lane in Level 2
        if (isDual && this.nextTargetDelay <= 0) {
          const stx = ratioToX(this.secondaryTargetHarmonic.ratio);
          ctx.beginPath();
          ctx.arc(stx, sY, 13, 0, Math.PI * 2);
          ctx.strokeStyle = PALETTE.teal;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.font = "bold 10px ui-monospace, Consolas, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = PALETTE.teal;
          ctx.fillText(this.secondaryTargetHarmonic.label, stx, sY - 22);
        }

        const sbx = this.secondaryBridge.getX();
        drawRoundedRect(ctx, sbx - 11, sY - 9, 22, 18, 4);
        ctx.fillStyle = "rgba(22, 32, 38, 0.92)";
        ctx.fill();
        ctx.strokeStyle = this.secondaryBridge.dragging ? PALETTE.brassLight : PALETTE.teal;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sbx, sY + 9);
        ctx.lineTo(sbx, y - 4);
        ctx.strokeStyle = "rgba(59, 232, 208, 0.35)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // 6. Active sounding length bracket above the string
      ctx.strokeStyle = "rgba(244, 211, 140, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xL, y - 58);
      ctx.lineTo(xL, y - 66);
      ctx.lineTo(bx, y - 66);
      ctx.lineTo(bx, y - 58);
      ctx.stroke();

      // 7. Movable Brass Bridge (fret slider)
      const bridgeAligned = this.state === STATE.GAMEPLAY && this.nextTargetDelay <= 0 &&
        Math.abs(centsBetween(ratioToFreq(this.bridgeRatio), ratioToFreq(this.targetHarmonic.ratio))) <=
        this.getCurrentLevel().perfectTol;

      const bridgeColor = bridgeAligned ? PALETTE.teal : PALETTE.brassLight;
      const bGrad = ctx.createLinearGradient(bx - 12, y - 34, bx + 12, y + 64);
      bGrad.addColorStop(0, PALETTE.brassLight);
      bGrad.addColorStop(0.5, PALETTE.brassMid);
      bGrad.addColorStop(1, PALETTE.brassDark);

      // Bridge shadow
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      drawRoundedRect(ctx, bx - 9, y - 24, 22, 92, 6);
      ctx.fill();

      // Bridge apex triangle contacting the string
      ctx.beginPath();
      ctx.moveTo(bx, y - 3);
      ctx.lineTo(bx - 12, y + 28);
      ctx.lineTo(bx + 12, y + 28);
      ctx.closePath();
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.strokeStyle = bridgeColor;
      ctx.lineWidth = bridgeAligned ? 2.0 : 1.2;
      ctx.stroke();

      // Bridge sled riding along the calibrated ruler track
      drawRoundedRect(ctx, bx - 15, y + 28, 30, 36, 6);
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.strokeStyle = bridgeColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Center precision hairline indicator
      ctx.beginPath();
      ctx.moveTo(bx, y - 26);
      ctx.lineTo(bx, y + 62);
      ctx.strokeStyle = bridgeColor;
      ctx.globalAlpha = bridgeAligned ? 0.95 : 0.6;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Live diamond reticle at contact point with exact-match halo
      if (bridgeAligned) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, y, 16 + Math.sin(this.time * 8) * 3, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(244, 211, 140, 0.75)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(bx, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = bridgeAligned ? PALETTE.teal : PALETTE.ivory;
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();

      // Small pitch readout pill beneath the bridge sled
      const freq = ratioToFreq(this.bridgeRatio);
      const nearest = findNearestHarmonic(this.bridgeRatio);
      const pillW = 86;
      drawRoundedRect(ctx, bx - pillW / 2, y + 126, pillW, 24, 12);
      ctx.fillStyle = "rgba(12, 16, 22, 0.9)";
      ctx.fill();
      ctx.strokeStyle = nearest.absCents <= 8 ? PALETTE.teal : "rgba(217, 167, 90, 0.45)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.font = "bold 11px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = nearest.absCents <= 8 ? PALETTE.teal : PALETTE.brassLight;
      ctx.fillText(`${freq.toFixed(1)} Hz`, bx, y + 138);

      ctx.restore();
    }

    drawMomentumCrank(ctx, cx, cy, pinX, pinY) {
      const r = 34;
      const crankR = 20;
      const handleX = cx + Math.cos(this.crankAngle) * crankR;
      const handleY = cy + Math.sin(this.crankAngle) * crankR;
      const momentumFrac = clamp((this.crankVelocity - 0.6) / 10.5, 0, 1);

      ctx.save();

      // Stored momentum gauge arc around the flywheel
      ctx.beginPath();
      ctx.arc(cx, cy, r + 9, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 3;
      ctx.stroke();

      if (momentumFrac > 0.02) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 9, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * momentumFrac);
        ctx.strokeStyle = momentumFrac > 0.6 ? PALETTE.brassLight : PALETTE.teal;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Rotating brass inertia flywheel
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.crankAngle);

      // Outer heavy rim
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.brassMid;
      ctx.lineWidth = 6.5;
      ctx.stroke();
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 4 machined flywheel spokes
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
      }
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Brass counterweight dot on rim
      ctx.beginPath();
      ctx.arc(r - 4, 0, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fill();
      ctx.restore();

      // Connecting rod linking flywheel crank pin to the fixed bridge tension block
      ctx.beginPath();
      ctx.moveTo(pinX + 6, pinY);
      ctx.lineTo(handleX, handleY);
      ctx.strokeStyle = PALETTE.ivoryMuted;
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.stroke();

      // Center axle cap
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.brassDark;
      ctx.fill();
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Crank handle pivot pin
      ctx.beginPath();
      ctx.arc(handleX, handleY, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = momentumFrac > 0.35 ? PALETTE.teal : PALETTE.brassLight;
      ctx.fill();
      ctx.strokeStyle = "#141820";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.font = "bold 9px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = this.crankActivated ? PALETTE.teal : PALETTE.ivoryDim;
      ctx.fillText(this.crankActivated ? "ACTIVE" : "CRANK", cx, cy + r + 20);

      ctx.restore();
    }

    drawFixedPost(ctx, x, y, label) {
      const grad = ctx.createLinearGradient(x - 14, y - 34, x + 14, y + 34);
      grad.addColorStop(0, PALETTE.brassLight);
      grad.addColorStop(0.45, PALETTE.brassMid);
      grad.addColorStop(1, PALETTE.brassDark);

      drawRoundedRect(ctx, x - 11, y - 34, 22, 68, 5);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Winding peg dot
      ctx.beginPath();
      ctx.arc(x, y, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = "#141820";
      ctx.fill();
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.font = "bold 9px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = PALETTE.ivoryDim;
      ctx.fillText(label, x, y + 48);
    }

    drawParticles(ctx) {
      ctx.save();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const a = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawFloaters(ctx) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < this.floaters.length; i++) {
        const f = this.floaters[i];
        const a = clamp(f.life / f.maxLife, 0, 1);
        ctx.globalAlpha = a;
        ctx.font = `bold ${f.size}px ui-monospace, Consolas, monospace`;
        ctx.fillStyle = "rgba(0,0,0,0.65)";
        ctx.fillText(f.text, f.x + 1, f.y + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.restore();
    }

    // ----------------------------------------------------------------------
    // 12. HUD & OVERLAYS
    // ----------------------------------------------------------------------
    drawHUD(ctx) {
      ctx.save();

      // Top instrument bar
      ctx.fillStyle = "rgba(10, 13, 18, 0.72)";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, 68);
      ctx.strokeStyle = "rgba(217, 167, 90, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 68);
      ctx.lineTo(LOGICAL_WIDTH, 68);
      ctx.stroke();

      // Left title mark
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "bold 17px Georgia, 'Palatino Linotype', serif";
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillText("KINETIC MONOCHORD", 28, 28);
      ctx.font = "11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.ivoryDim;
      ctx.fillText("PHASE 1  •  1280×720  •  A3 = 220 Hz", 28, 49);

      if (this.state === STATE.GAMEPLAY || this.state === STATE.PAUSE || this.state === STATE.FREEPLAY) {
        const nearest = findNearestHarmonic(this.bridgeRatio);
        const freq = ratioToFreq(this.bridgeRatio);
        const level = this.getCurrentLevel();

        // Center live tuner strip
        ctx.textAlign = "center";
        if (this.state === STATE.FREEPLAY) {
          ctx.font = "11px ui-monospace, Consolas, monospace";
          ctx.fillStyle = PALETTE.teal;
          ctx.fillText("FREE-PLAY ACOUSTIC LAB", LOGICAL_WIDTH / 2, 22);
          ctx.font = "bold 15px ui-monospace, Consolas, monospace";
          ctx.fillStyle = PALETTE.ivory;
          ctx.fillText(
            `${nearest.harmonic.label} (${nearest.harmonic.interval})  •  ${nearest.harmonic.note}  •  ${freq.toFixed(1)} Hz  ${formatSignedCents(nearest.cents)}`,
            LOGICAL_WIDTH / 2, 46
          );
        } else {
          // Playing stats centered
          this.drawHudStat(ctx, 415, "SCORE", this.score.toLocaleString(), PALETTE.brassLight);
          this.drawHudStat(ctx, 545, `LEVEL ${level.numeral}`, `${this.levelHits}/${level.targetHits}`, PALETTE.teal);
          const mult = Math.min(8, 1 + Math.floor(this.combo / 3));
          this.drawHudStat(ctx, 680, "COMBO", this.combo > 0 ? `${this.combo}  (×${mult})` : "—", this.combo >= 3 ? PALETTE.teal : PALETTE.ivory);
          const acc = this.attempts > 0 ? Math.round((this.hits / this.attempts) * 100) : 100;
          this.drawHudStat(ctx, 815, "ACCURACY", `${acc}%`, PALETTE.ivory);

          // Integrity pips (right-center)
          const pipStartX = 918;
          ctx.font = "10px ui-monospace, Consolas, monospace";
          ctx.fillStyle = PALETTE.ivoryDim;
          ctx.textAlign = "center";
          ctx.fillText("RESONANCE", pipStartX + 48, 21);
          for (let i = 0; i < this.maxIntegrity; i++) {
            const px = pipStartX + i * 24;
            const py = 44;
            ctx.beginPath();
            ctx.arc(px, py, 7, 0, Math.PI * 2);
            if (i < this.integrity) {
              ctx.fillStyle = this.integrity === 1 ? PALETTE.crimson : PALETTE.teal;
              ctx.fill();
            } else {
              ctx.strokeStyle = "rgba(255,255,255,0.22)";
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          }
        }
      }

      // Right-hand compact utility buttons (Mute, Pause/Menu)
      this.drawCanvasButton(ctx, {
        id: "mute",
        x: LOGICAL_WIDTH - 166,
        y: 17,
        w: 72,
        h: 34,
        label: this.audio.muted ? "MUTE" : "SFX ON",
        variant: this.audio.muted ? "muted" : "ghost",
        onClick: () => this.audio.toggleMute(),
      });

      if (this.state === STATE.GAMEPLAY || this.state === STATE.FREEPLAY) {
        this.drawCanvasButton(ctx, {
          id: "pause",
          x: LOGICAL_WIDTH - 86,
          y: 17,
          w: 62,
          h: 34,
          label: "PAUSE",
          variant: "ghost",
          onClick: () => {
            this.transitionTo(() => {
              this.state = STATE.PAUSE;
            }, { durationOut: 0.14, durationIn: 0.18, accent: PALETTE.brassLight });
          },
        });
      }

      // Left-hand wind indicator badge (live direction, strength & gust state)
      if (this.state === STATE.GAMEPLAY || this.state === STATE.FREEPLAY) {
        const wx = 18;
        const wy = this.showTelemetry ? 148 : 80;
        const ww = 166;
        const wh = 40;
        const isGust = this.background.gustIntensity > 0.3;
        drawRoundedRect(ctx, wx, wy, ww, wh, 8);
        ctx.fillStyle = isGust ? "rgba(59, 232, 208, 0.14)" : "rgba(10, 14, 20, 0.78)";
        ctx.fill();
        ctx.strokeStyle = isGust ? PALETTE.teal : "rgba(217, 167, 90, 0.32)";
        ctx.lineWidth = isGust ? 1.4 : 1;
        ctx.stroke();

        const arrow = this.background.windDirection >= 0 ? "►" : "◄";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.font = "bold 10px ui-monospace, Consolas, monospace";
        const isLull = this.background.lullActive;
        const isWarn = !isLull && this.background.lullCountdown <= 4.0;
        let windLabel = `WIND ${arrow}`;
        let windColor = PALETTE.ivoryMuted;
        if (this.isStalled) {
          windLabel = "STALLED • MOVE!";
          windColor = PALETTE.crimson;
        } else if (isLull) {
          windLabel = `LULL ${this.background.lullDuration.toFixed(1)}s`;
          windColor = PALETTE.amber;
        } else if (isWarn) {
          windLabel = `LULL IN ${Math.ceil(this.background.lullCountdown)}s`;
          windColor = PALETTE.amber;
        } else if (isGust) {
          windLabel = `WIND ${arrow}  GUST!`;
          windColor = PALETTE.teal;
        }
        ctx.fillStyle = windColor;
        ctx.fillText(windLabel, wx + 10, wy + 13);

        // Strength bar
        const barW = ww - 20;
        const fillW = barW * clamp(this.background.windStrength / 1.85, 0.08, 1);
        drawRoundedRect(ctx, wx + 10, wy + 24, barW, 7, 3);
        ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
        ctx.fill();
        drawRoundedRect(ctx, wx + 10, wy + 24, fillW, 7, 3);
        ctx.fillStyle = isGust ? PALETTE.teal : PALETTE.brassLight;
        ctx.fill();
      }

      // Bottom subtle control guide bar
      ctx.fillStyle = "rgba(10, 13, 18, 0.72)";
      ctx.fillRect(0, LOGICAL_HEIGHT - 44, LOGICAL_WIDTH, 44);
      ctx.strokeStyle = "rgba(217, 167, 90, 0.16)";
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_HEIGHT - 44);
      ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT - 44);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "12px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.ivoryMuted;
      ctx.fillText(
        "DRAG BRIDGE / A·D (SHIFT FINE) / 1–9 RATIOS   •   CLICK STRING / SPACE TO PLUCK   •   M MUTE   •   P PAUSE",
        LOGICAL_WIDTH / 2,
        LOGICAL_HEIGHT - 22
      );

      ctx.restore();
    }

    drawHudStat(ctx, cx, label, value, color) {
      ctx.textAlign = "center";
      ctx.font = "10px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.ivoryDim;
      ctx.fillText(label, cx, 21);
      ctx.font = "bold 17px ui-monospace, Consolas, monospace";
      ctx.fillStyle = color;
      ctx.fillText(value, cx, 45);
    }

    drawCanvasButton(ctx, opts) {
      const hovered = this.hoveredButtonId === opts.id;
      this.buttons.push(opts);

      drawRoundedRect(ctx, opts.x, opts.y, opts.w, opts.h, 8);
      if (opts.variant === "primary") {
        const g = ctx.createLinearGradient(opts.x, opts.y, opts.x, opts.y + opts.h);
        g.addColorStop(0, hovered ? "#fae0a4" : PALETTE.brassLight);
        g.addColorStop(1, hovered ? "#d9a75a" : PALETTE.brassMid);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "#fff1cf";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = "#16120a";
      } else if (opts.variant === "secondary") {
        ctx.fillStyle = hovered ? "rgba(59, 232, 208, 0.2)" : "rgba(59, 232, 208, 0.08)";
        ctx.fill();
        ctx.strokeStyle = hovered ? PALETTE.teal : "rgba(59, 232, 208, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = PALETTE.teal;
      } else if (opts.variant === "muted") {
        ctx.fillStyle = hovered ? "rgba(255, 102, 102, 0.2)" : "rgba(255, 102, 102, 0.08)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 102, 102, 0.5)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = PALETTE.crimson;
      } else {
        ctx.fillStyle = hovered ? "rgba(244, 211, 140, 0.16)" : "rgba(255, 255, 255, 0.04)";
        ctx.fill();
        ctx.strokeStyle = hovered ? "rgba(244, 211, 140, 0.65)" : "rgba(217, 167, 90, 0.3)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = PALETTE.ivory;
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = opts.font || "bold 12px ui-monospace, Consolas, monospace";
      ctx.fillText(opts.label, opts.x + opts.w / 2, opts.y + opts.h / 2 + 0.5);
    }

    drawTitleOverlay(ctx) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 11, 16, 0.42)";
      ctx.fillRect(0, 68, LOGICAL_WIDTH, LOGICAL_HEIGHT - 112);

      // Elegant floating central panel above the live shimmering string
      const pw = 620;
      const ph = 204;
      const px = (LOGICAL_WIDTH - pw) / 2;
      const py = 92;
      drawRoundedRect(ctx, px, py, pw, ph, 14);
      ctx.fillStyle = "rgba(13, 17, 24, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(217, 167, 90, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "12px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.teal;
      ctx.fillText("PHASE 1  •  ACOUSTIC RESONANCE INSTRUMENT", LOGICAL_WIDTH / 2, py + 30);

      ctx.font = "bold 44px Georgia, 'Palatino Linotype', serif";
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillText("KINETIC MONOCHORD", LOGICAL_WIDTH / 2, py + 76);

      ctx.font = "15px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = PALETTE.ivoryMuted;
      ctx.fillText("Slide the brass bridge to harmonic ratios. Pluck the string before the pulse closes.", LOGICAL_WIDTH / 2, py + 116);

      this.drawCanvasButton(ctx, {
        id: "play",
        x: LOGICAL_WIDTH / 2 - 246,
        y: py + 142,
        w: 156,
        h: 44,
        label: "PLAY",
        variant: "primary",
        font: "bold 14px ui-monospace, Consolas, monospace",
        onClick: () => this.startPlayMode(0),
      });

      this.drawCanvasButton(ctx, {
        id: "levels",
        x: LOGICAL_WIDTH / 2 - 78,
        y: py + 142,
        w: 156,
        h: 44,
        label: "LEVELS",
        variant: "secondary",
        font: "bold 14px ui-monospace, Consolas, monospace",
        onClick: () => this.openLevelSelect(),
      });

      this.drawCanvasButton(ctx, {
        id: "freeplay",
        x: LOGICAL_WIDTH / 2 + 90,
        y: py + 142,
        w: 156,
        h: 44,
        label: "FREE PLAY",
        variant: "ghost",
        font: "bold 13px ui-monospace, Consolas, monospace",
        onClick: () => this.startFreePlay(),
      });

      if (this.bestScore > 0) {
        ctx.font = "12px ui-monospace, Consolas, monospace";
        ctx.fillStyle = PALETTE.brassMid;
        ctx.fillText(`BEST SCORE: ${this.bestScore.toLocaleString()}`, LOGICAL_WIDTH / 2, py + ph + 18);
      }

      ctx.restore();
    }

    drawLevelSelectOverlay(ctx) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 11, 16, 0.72)";
      ctx.fillRect(0, 68, LOGICAL_WIDTH, LOGICAL_HEIGHT - 112);

      const pw = 860;
      const ph = 468;
      const px = (LOGICAL_WIDTH - pw) / 2;
      const py = 112;
      drawRoundedRect(ctx, px, py, pw, ph, 14);
      ctx.fillStyle = "rgba(13, 17, 24, 0.94)";
      ctx.fill();
      ctx.strokeStyle = "rgba(217, 167, 90, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.teal;
      ctx.fillText("SELECT ACOUSTIC STAGE", LOGICAL_WIDTH / 2, py + 32);

      ctx.font = "bold 30px Georgia, 'Palatino Linotype', serif";
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillText("LEVEL SELECTION", LOGICAL_WIDTH / 2, py + 66);

      // 3 x 2 grid of level cards
      const cardW = 246;
      const cardH = 128;
      const gapX = 24;
      const gapY = 22;
      const startX = px + (pw - (cardW * 3 + gapX * 2)) / 2;
      const startY = py + 104;

      for (let i = 0; i < LEVELS.length; i++) {
        const lvl = LEVELS[i];
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cx = startX + col * (cardW + gapX);
        const cy = startY + row * (cardH + gapY);
        const unlocked = lvl.id <= this.progress.unlocked;
        const stars = this.progress.stars[lvl.id] || 0;
        const btnId = `level_${lvl.id}`;
        const hovered = unlocked && this.hoveredButtonId === btnId;

        if (unlocked) {
          this.buttons.push({
            id: btnId,
            x: cx,
            y: cy,
            w: cardW,
            h: cardH,
            onClick: () => this.startPlayMode(i),
          });
        }

        drawRoundedRect(ctx, cx, cy, cardW, cardH, 10);
        ctx.fillStyle = unlocked
          ? (hovered ? "rgba(59, 232, 208, 0.14)" : "rgba(24, 30, 40, 0.92)")
          : "rgba(15, 18, 24, 0.65)";
        ctx.fill();
        ctx.strokeStyle = unlocked
          ? (hovered ? PALETTE.teal : "rgba(217, 167, 90, 0.4)")
          : "rgba(255, 255, 255, 0.08)";
        ctx.lineWidth = hovered ? 1.8 : 1.2;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.font = "bold 12px ui-monospace, Consolas, monospace";
        ctx.fillStyle = unlocked ? PALETTE.teal : PALETTE.ivoryDim;
        ctx.fillText(`STAGE ${lvl.numeral}`, cx + 16, cy + 24);

        // Star rating top-right
        ctx.textAlign = "right";
        ctx.font = "14px ui-monospace, Consolas, monospace";
        if (unlocked) {
          const starStr = "★".repeat(stars) + "☆".repeat(3 - stars);
          ctx.fillStyle = stars > 0 ? PALETTE.brassLight : PALETTE.ivoryDim;
          ctx.fillText(starStr, cx + cardW - 16, cy + 24);
        } else {
          ctx.fillStyle = PALETTE.ivoryDim;
          ctx.font = "11px ui-monospace, Consolas, monospace";
          ctx.fillText("LOCKED", cx + cardW - 16, cy + 24);
        }

        ctx.textAlign = "left";
        ctx.font = "bold 18px Georgia, 'Palatino Linotype', serif";
        ctx.fillStyle = unlocked ? PALETTE.ivory : PALETTE.ivoryDim;
        ctx.fillText(lvl.name, cx + 16, cy + 58);

        ctx.font = "12px 'Segoe UI', system-ui, sans-serif";
        ctx.fillStyle = unlocked ? PALETTE.ivoryMuted : "rgba(168,162,150,0.45)";
        ctx.fillText(lvl.desc, cx + 16, cy + 84);

        ctx.font = "11px ui-monospace, Consolas, monospace";
        ctx.fillStyle = unlocked ? PALETTE.brassMid : PALETTE.ivoryDim;
        ctx.fillText(`TARGET: ${lvl.targetHits}  •  ${lvl.duration.toFixed(1)}s`, cx + 16, cy + 108);
      }

      this.drawCanvasButton(ctx, {
        id: "backToMenu",
        x: LOGICAL_WIDTH / 2 - 90,
        y: py + ph - 58,
        w: 180,
        h: 38,
        label: "MAIN MENU",
        variant: "ghost",
        onClick: () => this.returnToTitle(),
      });

      ctx.restore();
    }

    drawLevelCompleteOverlay(ctx) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 11, 16, 0.7)";
      ctx.fillRect(0, 68, LOGICAL_WIDTH, LOGICAL_HEIGHT - 112);

      const level = this.getCurrentLevel();
      const pw = 520;
      const ph = 336;
      const px = (LOGICAL_WIDTH - pw) / 2;
      const py = (LOGICAL_HEIGHT - ph) / 2;
      drawRoundedRect(ctx, px, py, pw, ph, 14);
      ctx.fillStyle = "rgba(14, 19, 27, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "rgba(59, 232, 208, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.teal;
      ctx.fillText(`STAGE ${level.numeral}  •  ${level.name.toUpperCase()}`, LOGICAL_WIDTH / 2, py + 32);

      ctx.font = "bold 32px Georgia, 'Palatino Linotype', serif";
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillText("LEVEL COMPLETED", LOGICAL_WIDTH / 2, py + 68);

      // Earned star display
      const starStr = "★".repeat(this.lastStarsEarned) + "☆".repeat(3 - this.lastStarsEarned);
      ctx.font = "34px Georgia, serif";
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillText(starStr, LOGICAL_WIDTH / 2, py + 112);

      const acc = this.attempts > 0 ? Math.round((this.hits / this.attempts) * 100) : 100;
      const stats = [
        ["SCORE", this.score.toLocaleString(), PALETTE.brassLight],
        ["ACCURACY", `${acc}%`, PALETTE.teal],
        ["PERFECTS", String(this.perfects), PALETTE.ivory],
        ["MAX COMBO", String(this.maxCombo), PALETTE.ivory],
      ];

      for (let i = 0; i < stats.length; i++) {
        const sx = px + 84 + i * 117;
        const sy = py + 178;
        ctx.font = "10px ui-monospace, Consolas, monospace";
        ctx.fillStyle = PALETTE.ivoryDim;
        ctx.fillText(stats[i][0], sx, sy - 10);
        ctx.font = "bold 20px ui-monospace, Consolas, monospace";
        ctx.fillStyle = stats[i][2];
        ctx.fillText(stats[i][1], sx, sy + 12);
      }

      const hasNext = this.currentLevelIndex < LEVELS.length - 1;
      this.drawCanvasButton(ctx, {
        id: "nextLevel",
        x: px + 40,
        y: py + 242,
        w: 210,
        h: 44,
        label: hasNext ? "NEXT LEVEL" : "LEVEL SELECT",
        variant: "primary",
        font: "bold 14px ui-monospace, Consolas, monospace",
        onClick: () => (hasNext ? this.startPlayMode(this.currentLevelIndex + 1) : this.openLevelSelect()),
      });

      this.drawCanvasButton(ctx, {
        id: "replayLevel",
        x: px + 270,
        y: py + 242,
        w: 210,
        h: 44,
        label: "REPLAY STAGE",
        variant: "secondary",
        font: "bold 14px ui-monospace, Consolas, monospace",
        onClick: () => this.startPlayMode(this.currentLevelIndex),
      });

      this.drawCanvasButton(ctx, {
        id: "lcLevels",
        x: LOGICAL_WIDTH / 2 - 92,
        y: py + 294,
        w: 184,
        h: 30,
        label: "ALL LEVELS",
        variant: "ghost",
        font: "bold 11px ui-monospace, Consolas, monospace",
        onClick: () => this.openLevelSelect(),
      });

      ctx.restore();
    }

    drawPauseOverlay(ctx) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 11, 16, 0.62)";
      ctx.fillRect(0, 68, LOGICAL_WIDTH, LOGICAL_HEIGHT - 112);

      const pw = 380;
      const ph = 296;
      const px = (LOGICAL_WIDTH - pw) / 2;
      const py = (LOGICAL_HEIGHT - ph) / 2;
      drawRoundedRect(ctx, px, py, pw, ph, 14);
      ctx.fillStyle = "rgba(15, 19, 27, 0.94)";
      ctx.fill();
      ctx.strokeStyle = "rgba(217, 167, 90, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 28px Georgia, 'Palatino Linotype', serif";
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillText("PAUSED", LOGICAL_WIDTH / 2, py + 48);

      this.drawCanvasButton(ctx, {
        id: "resume",
        x: px + 50,
        y: py + 90,
        w: pw - 100,
        h: 40,
        label: "RESUME",
        variant: "primary",
        onClick: () => {
          this.transitionTo(() => {
            this.state = this.prevPlayState || STATE.GAMEPLAY;
          }, { durationOut: 0.12, durationIn: 0.16, accent: PALETTE.teal });
        },
      });

      this.drawCanvasButton(ctx, {
        id: "restart",
        x: px + 50,
        y: py + 140,
        w: pw - 100,
        h: 40,
        label: "RESTART STAGE",
        variant: "secondary",
        onClick: () => this.startPlayMode(this.currentLevelIndex),
      });

      this.drawCanvasButton(ctx, {
        id: "pauseLevels",
        x: px + 50,
        y: py + 190,
        w: pw - 100,
        h: 38,
        label: "LEVEL SELECT",
        variant: "ghost",
        onClick: () => this.openLevelSelect(),
      });

      this.drawCanvasButton(ctx, {
        id: "menu",
        x: px + 50,
        y: py + 238,
        w: pw - 100,
        h: 38,
        label: "MAIN MENU",
        variant: "ghost",
        onClick: () => this.returnToTitle(),
      });

      ctx.restore();
    }

    drawGameOverOverlay(ctx) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 11, 16, 0.68)";
      ctx.fillRect(0, 68, LOGICAL_WIDTH, LOGICAL_HEIGHT - 112);

      const pw = 500;
      const ph = 316;
      const px = (LOGICAL_WIDTH - pw) / 2;
      const py = (LOGICAL_HEIGHT - ph) / 2;
      drawRoundedRect(ctx, px, py, pw, ph, 14);
      ctx.fillStyle = "rgba(15, 19, 27, 0.95)";
      ctx.fill();
      ctx.strokeStyle = "rgba(217, 167, 90, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = PALETTE.crimson;
      ctx.fillText("STRING RESONANCE LOST", LOGICAL_WIDTH / 2, py + 34);

      ctx.font = "bold 32px Georgia, 'Palatino Linotype', serif";
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillText("SESSION COMPLETE", LOGICAL_WIDTH / 2, py + 68);

      const acc = this.attempts > 0 ? Math.round((this.hits / this.attempts) * 100) : 0;
      const stats = [
        ["FINAL SCORE", this.score.toLocaleString(), PALETTE.brassLight],
        ["BEST SCORE", this.bestScore.toLocaleString(), PALETTE.teal],
        ["WAVE REACHED", String(this.wave), PALETTE.ivory],
        ["MAX COMBO", `${this.maxCombo}`, PALETTE.ivory],
        ["PERFECT HITS", String(this.perfects), PALETTE.brassLight],
        ["ACCURACY", `${acc}%`, PALETTE.ivory],
      ];

      for (let i = 0; i < stats.length; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const sx = px + 88 + col * 162;
        const sy = py + 124 + row * 60;
        ctx.font = "10px ui-monospace, Consolas, monospace";
        ctx.fillStyle = PALETTE.ivoryDim;
        ctx.fillText(stats[i][0], sx, sy - 10);
        ctx.font = "bold 20px ui-monospace, Consolas, monospace";
        ctx.fillStyle = stats[i][2];
        ctx.fillText(stats[i][1], sx, sy + 12);
      }

      this.drawCanvasButton(ctx, {
        id: "playAgain",
        x: px + 36,
        y: py + 242,
        w: 136,
        h: 44,
        label: "RETRY",
        variant: "primary",
        font: "bold 13px ui-monospace, Consolas, monospace",
        onClick: () => this.startPlayMode(this.currentLevelIndex),
      });

      this.drawCanvasButton(ctx, {
        id: "goLevels",
        x: px + 182,
        y: py + 242,
        w: 136,
        h: 44,
        label: "LEVELS",
        variant: "secondary",
        font: "bold 13px ui-monospace, Consolas, monospace",
        onClick: () => this.openLevelSelect(),
      });

      this.drawCanvasButton(ctx, {
        id: "goTitle",
        x: px + 328,
        y: py + 242,
        w: 136,
        h: 44,
        label: "MAIN MENU",
        variant: "ghost",
        font: "bold 13px ui-monospace, Consolas, monospace",
        onClick: () => this.returnToTitle(),
      });

      ctx.restore();
    }
  }

  // ------------------------------------------------------------------------
  // 13. BOOTSTRAP
  // ------------------------------------------------------------------------
  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) return;
    window.kineticMonochord = new KineticMonochordGame(canvas);
  });
})();
