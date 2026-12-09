/**
 * AudioEngine & EffectsManager
 * Synthesizes Web Audio API atmospheric music & SFX and manages visual particles,
 * shockwave ripples, screen shake, and EMP / hazard screen overlays.
 */
(function (global) {
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.enabled = true;
      this.musicRunning = false;
      this.musicTimer = null;
      this.musicNodes = [];
      this.musicCleanupNodes = [];
      this.wasSuspendedByTab = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.55 : 0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.2;
      this.musicGain.connect(this.masterGain);
      this.hasStereoPanner = typeof this.ctx.createStereoPanner === "function";
    }

    handleVisibilityChange(hidden) {
      if (!this.ctx) return;
      if (hidden) {
        if (this.ctx.state === "running") {
          this.wasSuspendedByTab = true;
          this.ctx.suspend().catch(() => {});
        }
      } else if (this.wasSuspendedByTab && this.enabled) {
        this.wasSuspendedByTab = false;
        this.ctx.resume().catch(() => {});
      }
    }

    setMusicDucked(ducked) {
      if (!this.musicGain || !this.ctx) return;
      const target = ducked ? 0.08 : 0.2;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    }

    setEnabled(enabled) {
      this.enabled = enabled;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(enabled ? 0.55 : 0, this.ctx.currentTime, 0.05);
      }
      if (enabled) {
        this.init();
        if (!this.musicRunning) this.startMusic();
      } else {
        this.stopMusic();
      }
    }

    toggle() {
      this.setEnabled(!this.enabled);
      return this.enabled;
    }

    startMusic() {
      this.init();
      if (!this.ctx || !this.enabled || this.musicRunning) return;
      this.musicRunning = true;

      // Subtle bioluminescent underground drone + soft arpeggio shimmer
      const padFreqs = [110, 164.81, 220, 261.63]; // A2, E3, A3, C4
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 460;
      filter.Q.value = 1.6;
      filter.connect(this.musicGain);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.musicNodes.push(lfo);
      this.musicCleanupNodes.push(lfo, lfoGain, filter);

      padFreqs.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i % 2 === 0 ? "sine" : "triangle";
        osc.frequency.value = freq;
        g.gain.value = 0.12 / padFreqs.length;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.musicNodes.push(osc);
        this.musicCleanupNodes.push(osc, g);
      });

      const shimmerNotes = [440, 523.25, 659.25, 783.99, 659.25, 587.33];
      let step = 0;
      this.musicTimer = setInterval(() => {
        if (!this.ctx || !this.enabled || this.ctx.state !== "running") return;
        const note = shimmerNotes[step % shimmerNotes.length];
        step++;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(note, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.035, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 1.85);
      }, 1900);
    }

    stopMusic() {
      this.musicRunning = false;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.musicNodes.forEach((node) => {
        try { node.stop(); } catch (_) {}
      });
      this.musicCleanupNodes.forEach((node) => {
        try { node.disconnect(); } catch (_) {}
      });
      this.musicNodes = [];
      this.musicCleanupNodes = [];
    }

    _tone(freq, endFreq, duration, type = "sine", vol = 0.25, delay = 0, pan = 0) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx || this.ctx.state === "closed") return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);

      if (this.hasStereoPanner && pan !== 0) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
        gain.connect(panner);
        panner.connect(this.masterGain);
      } else {
        gain.connect(this.masterGain);
      }

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playSwitch() {
      this._tone(520, 880, 0.12, "triangle", 0.22);
      this._tone(980, 1240, 0.09, "sine", 0.14, 0.04);
    }

    playUnlock() {
      this._tone(660, 990, 0.14, "sine", 0.14);
    }

    playWaveMove() {
      this._tone(310, 460, 0.22, "sine", 0.11, 0.03);
    }

    playInterferometerScan() {
      this._tone(240, 760, 0.28, "sine", 0.22);
      this._tone(480, 960, 0.24, "triangle", 0.12, 0.04);
    }

    playInterferenceCancel() {
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => this._tone(n, n, 0.45, "sine", 0.16, idx * 0.055));
    }

    playDestructiveInterference() {
      this._tone(145, 62, 0.36, "sawtooth", 0.26);
      this._tone(154, 58, 0.36, "square", 0.16, 0.02);
    }

    playEMP() {
      this._tone(920, 95, 0.45, "sawtooth", 0.22);
      this._tone(1400, 210, 0.38, "triangle", 0.16, 0.04);
    }

    playDamage() {
      this._tone(180, 52, 0.28, "sawtooth", 0.28);
      this._tone(110, 48, 0.25, "triangle", 0.22);
    }

    playPortalUnlock() {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((n, i) => this._tone(n, n * 1.01, 0.38, "triangle", 0.16, i * 0.07));
    }

    playLevelComplete() {
      const notes = [392, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((n, i) => this._tone(n, n, 0.65, "sine", 0.2, i * 0.09));
    }
  }

  class EffectsManager {
    constructor() {
      this.ambientSpores = [];
      this.particles = [];
      this.rings = [];
      this.maxParticles = 260;
      this.maxRings = 32;
      this.shakeTime = 0;
      this.shakeDuration = 0.4;
      this.shakeIntensity = 0;
      this.empDistortionTime = 0;
      this.hazardFlashTime = 0;
      this.empOverlay = typeof document !== "undefined" ? document.getElementById("emp-distortion-overlay") : null;
      this.hazardOverlay = typeof document !== "undefined" ? document.getElementById("hazard-flash-overlay") : null;
      this.reducedMotion = Boolean(
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    }

    initAmbient(worldWidth, worldHeight, count = 75) {
      this.ambientSpores = [];
      for (let i = 0; i < count; i++) {
        this.ambientSpores.push({
          x: Math.random() * worldWidth,
          y: Math.random() * worldHeight,
          vx: (Math.random() - 0.5) * 16,
          vy: -6 - Math.random() * 14,
          r: 1.2 + Math.random() * 2.4,
          alpha: 0.2 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          color: Math.random() < 0.55 ? "#00e5ff" : (Math.random() < 0.6 ? "#10ffb0" : "#b366ff")
        });
      }
    }

    resetTransient() {
      this.particles = [];
      this.rings = [];
      this.shakeTime = 0;
      this.shakeDuration = 0.4;
      this.shakeIntensity = 0;
      this.empDistortionTime = 0;
      this.hazardFlashTime = 0;
      if (this.empOverlay) this.empOverlay.classList.remove("active");
      if (this.hazardOverlay) this.hazardOverlay.classList.remove("active");
    }

    spawnBurst(x, y, color = "#00e5ff", count = 18, speed = 130) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= this.maxParticles) {
          this.particles.shift();
        }
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = speed * (0.4 + Math.random() * 0.8);
        const life = 0.45 + Math.random() * 0.45;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          r: 2 + Math.random() * 3,
          life,
          maxLife: life,
          color
        });
      }
    }

    spawnRing(x, y, maxRadius = 110, color = "#00e5ff", duration = 0.65, lineWidth = 4) {
      if (this.rings.length >= this.maxRings) {
        this.rings.shift();
      }
      this.rings.push({
        x,
        y,
        radius: 8,
        maxRadius,
        color,
        life: duration,
        maxLife: duration,
        lineWidth
      });
    }

    triggerShake(intensity = 9, duration = 0.4) {
      if (this.reducedMotion) return;
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
      this.shakeDuration = Math.max(this.shakeDuration, duration);
    }

    triggerEMPDistortion(duration = 0.9) {
      this.empDistortionTime = Math.max(this.empDistortionTime, duration);
      if (this.empOverlay) this.empOverlay.classList.add("active");
    }

    triggerHazardFlash(duration = 0.35) {
      this.hazardFlashTime = Math.max(this.hazardFlashTime, duration);
      if (this.hazardOverlay) this.hazardOverlay.classList.add("active");
    }

    update(dt, worldWidth, worldHeight) {
      for (const s of this.ambientSpores) {
        s.phase += dt * 1.8;
        s.x += (s.vx + Math.sin(s.phase) * 8) * dt;
        s.y += s.vy * dt;
        if (s.y < -10) s.y = worldHeight + 10;
        if (s.x < -10) s.x = worldWidth + 10;
        if (s.x > worldWidth + 10) s.x = -10;
      }

      const drag = Math.pow(0.94, dt * 60);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= drag;
        p.vy *= drag;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.life -= dt;
        const t = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.radius = 8 + (ring.maxRadius - 8) * (1 - Math.pow(1 - t, 2.2));
        if (ring.life <= 0) this.rings.splice(i, 1);
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) {
          this.shakeIntensity = 0;
          this.shakeDuration = 0.4;
        }
      }

      if (this.empDistortionTime > 0) {
        this.empDistortionTime = Math.max(0, this.empDistortionTime - dt);
        if (this.empDistortionTime === 0 && this.empOverlay) {
          this.empOverlay.classList.remove("active");
        }
      }

      if (this.hazardFlashTime > 0) {
        this.hazardFlashTime = Math.max(0, this.hazardFlashTime - dt);
        if (this.hazardFlashTime === 0 && this.hazardOverlay) {
          this.hazardOverlay.classList.remove("active");
        }
      }
    }

    getShakeOffset() {
      if (this.shakeTime <= 0 || this.reducedMotion) return { x: 0, y: 0 };
      const denom = Math.max(0.05, this.shakeDuration);
      const mag = this.shakeIntensity * (this.shakeTime / denom);
      return {
        x: (Math.random() - 0.5) * 2 * mag,
        y: (Math.random() - 0.5) * 2 * mag
      };
    }

    renderAmbient(ctx, time) {
      ctx.save();
      for (const s of this.ambientSpores) {
        const pulse = 0.7 + 0.3 * Math.sin(time * 2 + s.phase);
        ctx.globalAlpha = s.alpha * pulse;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderForeground(ctx) {
      ctx.save();
      for (const ring of this.rings) {
        const alpha = Math.max(0, ring.life / ring.maxLife);
        ctx.globalAlpha = alpha * 0.88;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth * (0.4 + 0.6 * alpha);
        ctx.shadowBlur = 16;
        ctx.shadowColor = ring.color;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Secondary trailing echo ring for wave-ripple depth
        if (ring.radius > 16) {
          ctx.globalAlpha = alpha * 0.35;
          ctx.lineWidth = Math.max(1, ring.lineWidth * 0.45);
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, ring.radius * 0.82, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.shadowBlur = 10;
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        const radius = p.r * (0.45 + 0.55 * alpha);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (alpha > 0.65) {
          ctx.globalAlpha = (alpha - 0.65) * 2;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  global.AudioEngine = AudioEngine;
  global.EffectsManager = EffectsManager;
})(window);
