/**
 * MYCELIUM INTERFEROMETER — Main Game Controller & Loop
 */
(function (global) {
  const PREVENT_DEFAULT_CODES = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space"
  ]);

  const GAME_STATES = Object.freeze({
    MENU: "MENU",
    HOW_TO_PLAY: "HOW_TO_PLAY",
    CONTROLS: "CONTROLS",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    VICTORY: "VICTORY",
    GAME_OVER: "GAME_OVER"
  });

  const GAME_BALANCE = Object.freeze({
    INTERFEROMETER_COOLDOWN: 0.45,
    DAMAGE_INTERFERENCE: 15,
    DAMAGE_SPORE: 20,
    DAMAGE_EMP_ZONE: 15,
    EMP_WARN_THRESHOLD: 3.0
  });

  class MyceliumGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.viewWidth = this.canvas.width;
      this.viewHeight = this.canvas.height;
      this._vignetteGrad = this._createVignetteGradient();

      this.audio = new global.AudioEngine();
      this.effects = new global.EffectsManager();
      this.waveSystem = new global.WaveSystem();

      this.state = "MENU"; // MENU, HOW_TO_PLAY, CONTROLS, PLAYING, PAUSED, LEVEL_COMPLETE, VICTORY, GAME_OVER
      this.currentLevelNumber = 1;
      this.level = null;
      this.player = null;
      this.switchSystem = null;
      this.waveState = null;

      this.keys = {};
      this.virtualInput = { x: 0, y: 0 };
      this.camera = { x: 0, y: 0 };
      this.visualTime = 0;
      this.simTime = 0;
      this.levelTime = 0;
      this.destructiveRipples = 0;
      this.empPulses = 0;
      this.empCountdown = 0;
      this.empWarningShown = false;
      this.interferometerCooldown = 0;

      this.campaignStats = {
        totalTime: 0,
        totalInteractions: 0,
        totalRipples: 0,
        empPulses: 0
      };

      this.ui = new global.GameUI({
        onPlay: () => this.startCampaign(),
        onPauseToggle: () => this.togglePause(),
        onRestartLevel: () => this.startLevel(this.currentLevelNumber),
        onMainMenu: () => this.goToMainMenu(),
        onNextLevel: () => this.startLevel(2),
        onToggleSound: () => this.toggleSound(),
        onOpenScreen: (screen) => this._setState(screen),
        onTouchMove: (x, y) => {
          this.virtualInput.x = x;
          this.virtualInput.y = y;
        },
        onRotateSwitch: () => {
          if (this.state === "PLAYING") this.handleSwitchInteract();
        },
        onActivateInterferometer: () => {
          if (this.state === "PLAYING") this.handleInterferometer();
        }
      });

      this.ui.updateSoundButtons(this.audio.enabled);
      this._setState(GAME_STATES.MENU);
      this._bindInputs();

      // Preload Level 1 backdrop behind menu
      this._setupLevel(1);

      this._lastFrame = performance.now();
      this._rafId = requestAnimationFrame((now) => this._loop(now));
    }

    _bindInputs() {
      this._onKeyDown = (e) => {
        if (PREVENT_DEFAULT_CODES.has(e.code)) {
          e.preventDefault();
        }
        this.keys[e.code] = true;
        if (e.repeat) return;
        this._handleKeyAction(e.code);
      };

      this._onKeyUp = (e) => {
        this.keys[e.code] = false;
      };

      this._onBlur = () => {
        this.keys = {};
        this.virtualInput.x = 0;
        this.virtualInput.y = 0;
      };

      this._onVisibilityChange = () => {
        if (document.hidden && this.state === GAME_STATES.PLAYING) {
          this.togglePause();
        }
        this.audio.handleVisibilityChange(document.hidden);
      };

      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      window.addEventListener("blur", this._onBlur);
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }

    _setState(nextState) {
      if (!GAME_STATES[nextState]) return;
      this.state = nextState;
      if (nextState !== GAME_STATES.PLAYING) {
        this.keys = {};
        this.virtualInput.x = 0;
        this.virtualInput.y = 0;
      }
      this.ui.showScreen(nextState);
    }

    _handleKeyAction(code) {
      if (code === "KeyM") {
        this.toggleSound();
        return;
      }

      if (code === "Escape" || code === "KeyP") {
        if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
          this.togglePause();
        } else if (
          code === "Escape" &&
          (this.state === GAME_STATES.HOW_TO_PLAY || this.state === GAME_STATES.CONTROLS)
        ) {
          this._setState(GAME_STATES.MENU);
        }
        return;
      }

      if (
        code === "KeyR" &&
        (this.state === GAME_STATES.PLAYING ||
          this.state === GAME_STATES.PAUSED ||
          this.state === GAME_STATES.GAME_OVER)
      ) {
        this.startLevel(this.currentLevelNumber);
        return;
      }

      if (code === "Enter" && document.activeElement === document.body) {
        if (this.state === GAME_STATES.LEVEL_COMPLETE) {
          this.startLevel(2);
          return;
        }
        if (this.state === GAME_STATES.GAME_OVER) {
          this.startLevel(this.currentLevelNumber);
          return;
        }
      }

      if (this.state !== GAME_STATES.PLAYING) return;

      if (code === "KeyE") {
        this.handleSwitchInteract();
      } else if (code === "Space") {
        this.handleInterferometer();
      }
    }

    destroy() {
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      window.removeEventListener("blur", this._onBlur);
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
      this.audio.stopMusic();
    }

    toggleSound() {
      const enabled = this.audio.toggle();
      this.ui.updateSoundButtons(enabled);
    }

    startCampaign() {
      this.audio.init();
      this.audio.startMusic();
      this.campaignStats = {
        totalTime: 0,
        totalInteractions: 0,
        totalRipples: 0,
        empPulses: 0
      };
      this.startLevel(1);
    }

    _setupLevel(levelNumber) {
      this.currentLevelNumber = levelNumber;
      this.level = new global.Level(levelNumber);
      this.player = new global.Player(this.level.config.start.x, this.level.config.start.y);
      this.switchSystem = new global.SwitchSystem(this.level.config.switches);
      this.waveSystem.reset();
      this.effects.resetTransient();
      this.effects.initAmbient(this.level.worldWidth, this.level.worldHeight, levelNumber === 1 ? 65 : 105);

      this.simTime = 0;
      this.levelTime = 0;
      this.destructiveRipples = 0;
      this.empPulses = 0;
      this.interferometerCooldown = 0;
      this.empCountdown = this.level.config.hasEMP ? this.level.config.empInterval : 0;
      this.empWarningShown = false;

      this.waveState = this.waveSystem.propagate(this.level, this.switchSystem);
      this._snapCamera();
    }

    startLevel(levelNumber) {
      this.audio.init();
      this.audio.startMusic();
      this.audio.setMusicDucked(false);
      this.keys = {};
      if (levelNumber === 1) {
        this.campaignStats = {
          totalTime: 0,
          totalInteractions: 0,
          totalRipples: 0,
          empPulses: 0
        };
      }
      this._lastFrame = performance.now();
      this.ui.clearBanner();
      this.ui.resetHUDCache();
      this._setupLevel(levelNumber);
      this._setState(GAME_STATES.PLAYING);
      this.ui.updateHUD({
        level: this.level,
        player: this.player,
        switchSystem: this.switchSystem,
        waveSystem: this.waveSystem,
        empCountdown: this.empCountdown
      });

      const msg = levelNumber === 1
        ? "SECTOR 1: Rotate S1 & S2 with [E], then press [SPACE] to harmonize INT-1!"
        : "SECTOR 2: Watch out for EMP pulses that lock your most recently used switch!";
      this.ui.showBanner(msg, levelNumber === 2 ? "emp" : "info", 4.0);
    }

    togglePause() {
      if (this.state === GAME_STATES.PLAYING) {
        this.audio.setMusicDucked(true);
        this._setState(GAME_STATES.PAUSED);
      } else if (this.state === GAME_STATES.PAUSED) {
        this._lastFrame = performance.now();
        this.audio.setMusicDucked(false);
        this._setState(GAME_STATES.PLAYING);
      }
    }

    goToMainMenu() {
      this.audio.setMusicDucked(true);
      this.effects.resetTransient();
      this.ui.clearBanner();
      this._setState(GAME_STATES.MENU);
    }

    handleSwitchInteract() {
      const res = this.switchSystem.interactNear(this.player.x, this.player.y);
      if (res.ok) {
        this.audio.playSwitch();
        this.audio.playWaveMove();
        this.effects.spawnBurst(res.switchObj.x, res.switchObj.y, "#00e5ff", 14, 120);
        this.effects.spawnRing(res.switchObj.x, res.switchObj.y, 64, "#00e5ff", 0.35, 2.5);
        this.waveState = this.waveSystem.propagate(this.level, this.switchSystem);

        const stats = this.waveSystem.getStats(this.level);
        if (stats.alignedCount === stats.total && !this.waveSystem.stabilizedLocked) {
          this.ui.showBanner("ALL WAVES ALIGNED! Press [SPACE] to activate Interferometer!", "success", 3.0);
        }
      } else if (res.reason === "locked") {
        this.audio.playEMP();
        this.effects.spawnRing(res.switchObj.x, res.switchObj.y, 58, "#e879f9", 0.35, 3);
        this.ui.showBanner(
          `⚡ ${res.switchObj.id} IS EMP-LOCKED (${res.switchObj.lockedTimer.toFixed(1)}s remaining)!`,
          "emp",
          2.2
        );
      }
    }

    handleInterferometer() {
      if (this.interferometerCooldown > 0) return;
      this.interferometerCooldown = GAME_BALANCE.INTERFEROMETER_COOLDOWN;

      this.audio.playInterferometerScan();
      this.effects.spawnRing(this.player.x, this.player.y, 180, "#00e5ff", 0.55, 3);

      const result = this.waveSystem.activateInterferometer(this.level, this.switchSystem);
      this.waveState = this.waveSystem.propagate(this.level, this.switchSystem);

      if (result.success) {
        this.audio.playInterferenceCancel();
        this.audio.playPortalUnlock();
        for (const node of this.level.config.interferencePoints) {
          this.effects.spawnRing(node.x, node.y, 125, "#10ffb0", 0.75, 4);
          this.effects.spawnBurst(node.x, node.y, "#10ffb0", 24, 160);
        }
        const ex = this.level.config.exit;
        this.effects.spawnRing(ex.x, ex.y, 130, "#10ffb0", 0.85, 4);
        this.ui.showBanner("✓ INTERFERENCE CANCELLED! EXIT PORTAL UNLOCKED!", "success", 3.6);
      } else {
        this.destructiveRipples++;
        this.audio.playDestructiveInterference();
        this.effects.triggerShake(11, 0.45);
        this.effects.triggerHazardFlash(0.35);

        for (const issue of result.issues) {
          this.effects.spawnRing(issue.x, issue.y, 135, "#ff3e6c", 0.65, 4.5);
          this.effects.spawnBurst(issue.x, issue.y, "#ff3e6c", 20, 150);
        }

        const first = result.issues[0];
        const detail = first.reason === "missing"
          ? `${first.id} MISSING OPPOSING WAVE`
          : `${first.id} PHASE CLASH (${first.phases.join("° vs ")}° — NEED 180° DIFF)`;

        const damaged = this.player.takeDamage(GAME_BALANCE.DAMAGE_INTERFERENCE, false);
        this.ui.showBanner(
          `⚠ DESTRUCTIVE INTERFERENCE: ${detail}!${damaged ? ` -${GAME_BALANCE.DAMAGE_INTERFERENCE} BIO-ENERGY` : ""}`,
          "warning",
          3.2
        );

        if (this.player.energy <= 0) {
          this._triggerGameOver("Destructive wave interference overwhelmed your bio-core.");
        }
      }
    }

    _triggerEMPPulse(sourceLabel = "PERIODIC EMP PULSE") {
      this.empPulses++;
      this.audio.playEMP();
      this.effects.triggerEMPDistortion(0.95);
      this.effects.triggerShake(6, 0.3);
      this.effects.spawnRing(this.player.x, this.player.y, 240, "#c084fc", 0.7, 3.5);

      const lockedSw = this.switchSystem.lockMostRecentSwitch(this.level.config.empLockDuration);
      if (lockedSw) {
        this.effects.spawnBurst(lockedSw.x, lockedSw.y, "#e879f9", 22, 140);
        this.effects.spawnRing(lockedSw.x, lockedSw.y, 95, "#e879f9", 0.65, 3.5);
        this.ui.showBanner(
          `⚡ ${sourceLabel}! ${lockedSw.id} LOCKED FOR ${this.level.config.empLockDuration.toFixed(0)}s!`,
          "emp",
          3.0
        );
      } else {
        this.ui.showBanner(`⚡ ${sourceLabel}! (No switch used yet)`, "emp", 2.4);
      }
    }

    _triggerGameOver(reason) {
      if (this.state === GAME_STATES.GAME_OVER) return;
      this.audio.setMusicDucked(true);
      this.effects.resetTransient();
      this.ui.clearBanner();
      this._setState(GAME_STATES.GAME_OVER);
      this.ui.showGameOver(reason);
    }

    _completeCurrentLevel() {
      if (this.state !== GAME_STATES.PLAYING) return;
      this.audio.playLevelComplete();

      this.campaignStats.totalTime += this.levelTime;
      this.campaignStats.totalInteractions += this.switchSystem.totalInteractions;
      this.campaignStats.totalRipples += this.destructiveRipples;
      this.campaignStats.empPulses += this.empPulses;

      if (this.currentLevelNumber === 1) {
        this._setState(GAME_STATES.LEVEL_COMPLETE);
        this.ui.showLevel1Complete({
          time: this.levelTime,
          energy: this.player.energy,
          interactions: this.switchSystem.totalInteractions,
          ripples: this.destructiveRipples
        });
      } else {
        this._setState(GAME_STATES.VICTORY);
        this.ui.showFinalVictory({
          totalTime: this.campaignStats.totalTime,
          finalEnergy: this.player.energy,
          totalInteractions: this.campaignStats.totalInteractions,
          totalRipples: this.campaignStats.totalRipples,
          empPulses: this.campaignStats.empPulses
        });
      }
    }

    _isPositionSafe(x, y, empZones) {
      for (const sp of this.level.config.sporeZones) {
        if (Math.hypot(x - sp.x, y - sp.y) <= sp.radius + this.player.radius + 10) {
          return false;
        }
      }
      for (const ez of empZones) {
        if (ez.state === "active" && Math.hypot(x - ez.x, y - ez.y) <= ez.radius + this.player.radius + 6) {
          return false;
        }
      }
      return true;
    }

    _snapCamera() {
      if (this.level.worldWidth <= this.viewWidth && this.level.worldHeight <= this.viewHeight) {
        this.camera.x = 0;
        this.camera.y = 0;
        return;
      }
      const targetX = Math.max(0, Math.min(this.level.worldWidth - this.viewWidth, this.player.x - this.viewWidth / 2));
      const targetY = Math.max(0, Math.min(this.level.worldHeight - this.viewHeight, this.player.y - this.viewHeight / 2));
      this.camera.x = targetX;
      this.camera.y = targetY;
    }

    _updateCamera(dt) {
      if (this.level.worldWidth <= this.viewWidth && this.level.worldHeight <= this.viewHeight) {
        this.camera.x = 0;
        this.camera.y = 0;
        return;
      }
      const targetX = Math.max(0, Math.min(this.level.worldWidth - this.viewWidth, this.player.x - this.viewWidth / 2));
      const targetY = Math.max(0, Math.min(this.level.worldHeight - this.viewHeight, this.player.y - this.viewHeight / 2));
      const smooth = Math.min(1, dt * 8);
      this.camera.x += (targetX - this.camera.x) * smooth;
      this.camera.y += (targetY - this.camera.y) * smooth;
    }

    _update(dt) {
      this.visualTime += dt;
      if (this.state !== "PAUSED") {
        this.effects.update(dt, this.level.worldWidth, this.level.worldHeight);
        this.ui.updateBanner(dt);
      }

      if (this.state !== "PLAYING") return;

      this.simTime += dt;
      this.levelTime += dt;
      if (this.interferometerCooldown > 0) {
        this.interferometerCooldown = Math.max(0, this.interferometerCooldown - dt);
      }

      this.level.update(dt);
      const empZones = this.level.getActiveEMPZones(this.simTime);
      const isSafe = this._isPositionSafe(this.player.x, this.player.y, empZones);

      this.player.update(dt, this.keys, this.level, isSafe, this.virtualInput);
      this._updateCamera(dt);

      // Switch update & auto-unlock notifications
      const unlocked = this.switchSystem.update(dt);
      if (unlocked.length > 0) {
        this.audio.playUnlock();
        this.ui.showBanner(`✓ ${unlocked.map((s) => s.id).join(", ")} UNLOCKED!`, "info", 2.0);
      }

      this._updateEMP(dt);
      if (this._updateHazards(empZones)) return;
      if (this._checkExitPortal()) return;

      this.ui.updateHUD({
        level: this.level,
        player: this.player,
        switchSystem: this.switchSystem,
        waveSystem: this.waveSystem,
        empCountdown: this.empCountdown
      });
    }

    _updateEMP(dt) {
      if (!this.level.config.hasEMP) return;
      this.empCountdown -= dt;
      if (!this.empWarningShown && this.empCountdown <= GAME_BALANCE.EMP_WARN_THRESHOLD && this.empCountdown > 0) {
        this.empWarningShown = true;
        const targetId = this.switchSystem.lastUsedSwitchId;
        const warnMsg = targetId
          ? `⚡ EMP SURGE IMMINENT (3s) — ${targetId} TARGETED!`
          : "⚡ EMP SURGE IMMINENT IN 3 SECONDS!";
        this.ui.showBanner(warnMsg, "emp", 2.2);
      }
      if (this.empCountdown <= 0) {
        this.empCountdown = this.level.config.empInterval;
        this.empWarningShown = false;
        this._triggerEMPPulse("PERIODIC EMP PULSE");
      }
    }

    _updateHazards(empZones) {
      for (const sp of this.level.config.sporeZones) {
        const d = Math.hypot(this.player.x - sp.x, this.player.y - sp.y);
        if (d <= sp.radius + this.player.radius * 0.4) {
          const hit = this.player.takeDamage(GAME_BALANCE.DAMAGE_SPORE, true);
          if (hit) {
            this.audio.playDamage();
            this.effects.triggerHazardFlash(0.4);
            this.effects.triggerShake(9, 0.35);
            this.effects.spawnBurst(sp.x, sp.y, "#c084fc", 24, 150);
            this.ui.showBanner(
              `☠ TOXIC SPORE ZONE! -${GAME_BALANCE.DAMAGE_SPORE} BIO-ENERGY (Returned to safe ground)`,
              "warning",
              2.7
            );
            if (this.player.energy <= 0) {
              this._triggerGameOver("Overcome by dormant fungal spores.");
              return true;
            }
          }
          break;
        }
      }

      for (const ez of empZones) {
        if (ez.state !== "active") continue;
        const d = Math.hypot(this.player.x - ez.x, this.player.y - ez.y);
        if (d <= ez.radius + this.player.radius * 0.35) {
          const hit = this.player.takeDamage(GAME_BALANCE.DAMAGE_EMP_ZONE, false);
          if (hit) {
            this.effects.triggerHazardFlash(0.28);
            this.ui.showBanner(`⚡ EMP SURGE ZONE HIT! -${GAME_BALANCE.DAMAGE_EMP_ZONE} BIO-ENERGY`, "emp", 2.5);
            this._triggerEMPPulse("EMP ZONE SURGE");
            if (this.player.energy <= 0) {
              this._triggerGameOver("Bio-core shorted out inside an EMP surge zone.");
              return true;
            }
          }
          break;
        }
      }
      return false;
    }

    _checkExitPortal() {
      if (!this.level.exitOpen) return false;
      const ex = this.level.config.exit;
      if (Math.hypot(this.player.x - ex.x, this.player.y - ex.y) <= ex.radius + this.player.radius * 0.45) {
        this._completeCurrentLevel();
        return true;
      }
      return false;
    }

    _createVignetteGradient() {
      const vig = this.ctx.createRadialGradient(
        this.viewWidth / 2,
        this.viewHeight / 2,
        this.viewHeight * 0.35,
        this.viewWidth / 2,
        this.viewHeight / 2,
        this.viewWidth * 0.72
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(1, 5, 10, 0.52)");
      return vig;
    }

    _render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.viewWidth, this.viewHeight);

      const shake = this.effects.getShakeOffset();
      ctx.save();
      ctx.translate(-this.camera.x + shake.x, -this.camera.y + shake.y);

      const illuminated = this.waveSystem.stabilizedLocked;
      const worldTime = this.state === "MENU" ? this.visualTime : this.simTime;
      this.level.renderBackground(ctx, worldTime, illuminated);
      this.effects.renderAmbient(ctx, this.visualTime);
      this.waveSystem.render(ctx, worldTime, this.level);
      this.level.renderHazardsAndNodes(ctx, worldTime, this.waveState);
      this.switchSystem.render(ctx, worldTime, this.player, this.level.config.hasEMP);
      this.player.render(ctx, worldTime);
      this.effects.renderForeground(ctx);

      ctx.restore();

      // Atmospheric subterranean vignette
      ctx.fillStyle = this._vignetteGrad;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      // Level 2 Cavern Minimap Radar
      if (this.level.id === 2 && (this.state === "PLAYING" || this.state === "PAUSED")) {
        this._renderMinimap(ctx);
      }
    }

    _renderMinimap(ctx) {
      const mapW = 188;
      const mapH = 118;
      const mx = this.viewWidth - mapW - 18;
      const my = this.viewHeight - mapH - 54;
      const sx = mapW / this.level.worldWidth;
      const sy = mapH / this.level.worldHeight;

      ctx.save();
      ctx.translate(mx, my);
      ctx.fillStyle = "rgba(4, 15, 25, 0.84)";
      ctx.strokeStyle = "rgba(0, 229, 255, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(0, 0, mapW, mapH, 10);
      ctx.fill();
      ctx.stroke();

      // Corridors
      ctx.strokeStyle = "rgba(0, 190, 220, 0.28)";
      ctx.lineWidth = 3.5;
      for (const seg of this.level.config.corridors) {
        ctx.beginPath();
        ctx.moveTo(seg.ax * sx, seg.ay * sy);
        ctx.lineTo(seg.bx * sx, seg.by * sy);
        ctx.stroke();
      }

      // Spore zones
      ctx.fillStyle = "#c084fc";
      for (const sp of this.level.config.sporeZones) {
        ctx.beginPath();
        ctx.arc(sp.x * sx, sp.y * sy, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active / charging EMP floor zones
      const empZones = this.level.getActiveEMPZones(this.simTime);
      for (const ez of empZones) {
        if (ez.state === "dormant") continue;
        ctx.strokeStyle = ez.state === "active" ? "#ff77e9" : "rgba(192, 132, 252, 0.7)";
        ctx.lineWidth = ez.state === "active" ? 1.8 : 1;
        ctx.beginPath();
        ctx.arc(ez.x * sx, ez.y * sy, 4.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Interference nodes
      for (const n of this.level.config.interferencePoints) {
        const st = this.waveState.interferenceStatus[n.id];
        ctx.fillStyle = st && st.stabilized ? "#10ffb0" : (st && st.aligned ? "#38bdf8" : "#ff4d79");
        ctx.beginPath();
        ctx.arc(n.x * sx, n.y * sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Switches
      for (const sw of this.switchSystem.switches) {
        ctx.fillStyle = sw.lockedTimer > 0 ? "#e879f9" : "#00e5ff";
        ctx.fillRect(sw.x * sx - 2.5, sw.y * sy - 2.5, 5, 5);
      }

      // Exit
      const ex = this.level.config.exit;
      ctx.strokeStyle = this.level.exitOpen ? "#10ffb0" : "#64748b";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ex.x * sx, ex.y * sy, 4.5, 0, Math.PI * 2);
      ctx.stroke();

      // Player dot
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(this.player.x * sx, this.player.y * sy, 3.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(154, 209, 222, 0.85)";
      ctx.font = "bold 8.5px Consolas, monospace";
      ctx.fillText("CAVERN RADAR", 8, 12);
      ctx.restore();
    }

    _loop(now) {
      const dt = Math.min(0.05, Math.max(0, (now - this._lastFrame) / 1000));
      this._lastFrame = now;

      if (!document.hidden) {
        this._update(dt);
        this._render();
      }

      this._rafId = requestAnimationFrame((t) => this._loop(t));
    }
  }

  global.GAME_STATES = GAME_STATES;
  global.GAME_BALANCE = GAME_BALANCE;
  global.MyceliumGame = MyceliumGame;

  window.addEventListener("DOMContentLoaded", () => {
    global.myceliumGame = new MyceliumGame();
  });
})(window);
