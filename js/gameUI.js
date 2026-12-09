/**
 * Game UI Controller & Animated Fungal Menu Backdrop
 */
(function (global) {
  class GameUI {
    constructor(handlers) {
      this.handlers = handlers;
      this.screens = {
        MENU: document.getElementById("screen-menu"),
        HOW_TO_PLAY: document.getElementById("screen-how-to-play"),
        CONTROLS: document.getElementById("screen-controls"),
        PAUSED: document.getElementById("screen-pause"),
        LEVEL_COMPLETE: document.getElementById("screen-level-complete"),
        VICTORY: document.getElementById("screen-victory"),
        GAME_OVER: document.getElementById("screen-gameover")
      };

      this.hud = document.getElementById("hud");
      this.hudLevelName = document.getElementById("hud-level-name");
      this.hudObjective = document.getElementById("hud-objective");
      this.hudEnergyBar = document.getElementById("hud-energy-bar");
      this.hudEnergyText = document.getElementById("hud-energy-text");
      this.hudProgressBar = document.getElementById("hud-progress-bar");
      this.hudProgressText = document.getElementById("hud-progress-text");
      this.hudNodesText = document.getElementById("hud-nodes-text");
      this.hudSwitches = document.getElementById("hud-switches");
      this.hudEmpPanel = document.getElementById("hud-emp-panel");
      this.hudEmpBar = document.getElementById("hud-emp-bar");
      this.hudEmpText = document.getElementById("hud-emp-text");
      this.hudBanner = document.getElementById("hud-banner");
      this.bannerTimer = 0;
      this.currentScreen = "MENU";
      this._hudCache = {
        levelName: "",
        objective: "",
        objectiveReady: null,
        energyPct: "",
        energyLow: null,
        energyText: "",
        progressPct: "",
        progressText: "",
        nodesText: "",
        switchesSignature: "",
        empVisible: null,
        empPct: "",
        empImminent: null,
        empText: ""
      };
      this._switchPillMap = new Map();

      this.soundBtns = [
        document.getElementById("btn-sound-toggle"),
        document.getElementById("btn-pause-sound"),
        document.getElementById("hud-sound-btn")
      ];

      this._bindButtons();
      this._initMenuBackdrop();
    }

    _bindButtons() {
      const bindings = [
        ["btn-play", () => this.handlers.onPlay()],
        ["btn-how-to-play", () => this.handlers.onOpenScreen("HOW_TO_PLAY")],
        ["btn-controls", () => this.handlers.onOpenScreen("CONTROLS")],
        ["btn-how-back", () => this.handlers.onOpenScreen("MENU")],
        ["btn-controls-back", () => this.handlers.onOpenScreen("MENU")],
        ["hud-pause-btn", () => this.handlers.onPauseToggle()],
        ["btn-resume", () => this.handlers.onPauseToggle()],
        ["btn-pause-restart", () => this.handlers.onRestartLevel()],
        ["btn-pause-menu", () => this.handlers.onMainMenu()],
        ["btn-continue-level2", () => this.handlers.onNextLevel()],
        ["btn-play-again", () => this.handlers.onPlay()],
        ["btn-victory-menu", () => this.handlers.onMainMenu()],
        ["btn-retry-level", () => this.handlers.onRestartLevel()],
        ["btn-gameover-menu", () => this.handlers.onMainMenu()]
      ];

      for (const [id, fn] of bindings) {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", fn);
      }

      this.soundBtns.forEach((btn) => {
        if (btn) btn.addEventListener("click", () => this.handlers.onToggleSound());
      });

      this._bindTouchControls();
    }

    _bindTouchControls() {
      const dirMap = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 }
      };
      const activeDirs = new Set();
      const emitVector = () => {
        if (!this.handlers.onTouchMove) return;
        let x = 0;
        let y = 0;
        for (const d of activeDirs) {
          x += dirMap[d].x;
          y += dirMap[d].y;
        }
        this.handlers.onTouchMove(x, y);
      };

      document.querySelectorAll(".touch-btn[data-dir]").forEach((btn) => {
        const dir = btn.dataset.dir;
        const press = (e) => {
          e.preventDefault();
          activeDirs.add(dir);
          btn.classList.add("active");
          emitVector();
        };
        const release = (e) => {
          if (e) e.preventDefault();
          activeDirs.delete(dir);
          btn.classList.remove("active");
          emitVector();
        };
        btn.addEventListener("pointerdown", press);
        btn.addEventListener("pointerup", release);
        btn.addEventListener("pointercancel", release);
        btn.addEventListener("pointerleave", release);
      });

      const rotateBtn = document.getElementById("touch-rotate-btn");
      if (rotateBtn) {
        rotateBtn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          if (this.handlers.onRotateSwitch) this.handlers.onRotateSwitch();
        });
      }

      const scanBtn = document.getElementById("touch-scan-btn");
      if (scanBtn) {
        scanBtn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          if (this.handlers.onActivateInterferometer) this.handlers.onActivateInterferometer();
        });
      }
    }

    updateSoundButtons(enabled) {
      const text = enabled ? "SOUND: ON" : "SOUND: OFF";
      const icon = enabled ? "🔊" : "🔇";
      if (this.soundBtns[0]) {
        this.soundBtns[0].textContent = text;
        this.soundBtns[0].setAttribute("aria-pressed", String(enabled));
      }
      if (this.soundBtns[1]) {
        this.soundBtns[1].textContent = text;
        this.soundBtns[1].setAttribute("aria-pressed", String(enabled));
      }
      if (this.soundBtns[2]) {
        this.soundBtns[2].textContent = icon;
        this.soundBtns[2].setAttribute("aria-pressed", String(enabled));
      }
    }

    resetHUDCache() {
      this._hudCache.levelName = "";
      this._hudCache.objective = "";
      this._hudCache.objectiveReady = null;
      this._hudCache.energyPct = "";
      this._hudCache.energyLow = null;
      this._hudCache.energyText = "";
      this._hudCache.progressPct = "";
      this._hudCache.nodesText = "";
      this._hudCache.switchesSignature = "";
      this._hudCache.empVisible = null;
      this._hudCache.empPct = "";
      this._hudCache.empImminent = null;
      this._hudCache.empText = "";
      this._switchPillMap.clear();
      if (this.hudSwitches) this.hudSwitches.innerHTML = "";
    }

    showScreen(state) {
      this.currentScreen = state;
      for (const key of Object.keys(this.screens)) {
        const el = this.screens[key];
        if (!el) continue;
        const isActive = key === state;
        el.classList.toggle("active", isActive);
        el.setAttribute("aria-hidden", String(!isActive));
      }

      const showHud = state === "PLAYING" || state === "PAUSED";
      this.hud.classList.toggle("hidden", !showHud);

      const bgCanvas = document.getElementById("menu-bg-canvas");
      if (bgCanvas) {
        bgCanvas.style.opacity = state === "PLAYING" || state === "PAUSED" ? "0.2" : "1";
      }

      // Prevent SPACE/ENTER from re-triggering focused HUD buttons during active play
      if (state === "PLAYING") {
        if (document.activeElement && typeof document.activeElement.blur === "function") {
          document.activeElement.blur();
        }
      } else if (this.screens[state]) {
        const primaryBtn = this.screens[state].querySelector("button");
        if (primaryBtn) primaryBtn.focus({ preventScroll: true });
      }
    }

    showBanner(message, type = "info", duration = 2.8) {
      if (!this.hudBanner) return;
      this.hudBanner.textContent = message;
      this.hudBanner.className = `hud-banner ${type}`;
      this.bannerTimer = duration;
    }

    clearBanner() {
      this.bannerTimer = 0;
      if (this.hudBanner) {
        this.hudBanner.classList.add("hidden");
      }
    }

    updateBanner(dt) {
      if (this.bannerTimer > 0) {
        this.bannerTimer = Math.max(0, this.bannerTimer - dt);
        if (this.bannerTimer === 0) {
          this.hudBanner.classList.add("hidden");
        }
      }
    }

    updateHUD({ level, player, switchSystem, waveSystem, empCountdown }) {
      const c = this._hudCache;
      if (c.levelName !== level.name) {
        c.levelName = level.name;
        this.hudLevelName.textContent = level.name;
      }

      const stats = waveSystem.getStats(level);
      let nextObjective = level.subtitle;
      let isReady = false;
      if (level.exitOpen) {
        nextObjective = "Network harmonized! Enter the Exit Portal.";
        isReady = true;
      } else if (stats.alignedCount === stats.total) {
        nextObjective = "All nodes aligned! Press SPACE to activate Interferometer.";
        isReady = true;
      }
      if (c.objective !== nextObjective) {
        c.objective = nextObjective;
        this.hudObjective.textContent = nextObjective;
      }
      if (c.objectiveReady !== isReady) {
        c.objectiveReady = isReady;
        this.hudObjective.classList.toggle("ready", isReady);
      }

      const energyPctNum = Math.max(0, Math.min(100, (player.energy / player.maxEnergy) * 100));
      const energyPct = `${energyPctNum.toFixed(1)}%`;
      const energyLow = energyPctNum <= 35;
      const energyText = `${Math.ceil(player.energy)} / ${player.maxEnergy}`;
      if (c.energyPct !== energyPct) {
        c.energyPct = energyPct;
        this.hudEnergyBar.style.width = energyPct;
      }
      if (c.energyLow !== energyLow) {
        c.energyLow = energyLow;
        this.hudEnergyBar.classList.toggle("low", energyLow);
      }
      if (c.energyText !== energyText) {
        c.energyText = energyText;
        this.hudEnergyText.textContent = energyText;
      }

      const progressPct = `${stats.percent}%`;
      const nodesText = `${stats.stabilizedCount} / ${stats.total}`;
      if (c.progressPct !== progressPct) {
        c.progressPct = progressPct;
        this.hudProgressBar.style.width = progressPct;
        this.hudProgressText.textContent = progressPct;
      }
      if (c.nodesText !== nodesText) {
        c.nodesText = nodesText;
        this.hudNodesText.textContent = nodesText;
      }

      // Switch status pills (rebuild/update only when switch state changes)
      let swSig = "";
      for (const sw of switchSystem.switches) {
        const opt = switchSystem.getActiveOrientation(sw);
        const lockTenths = sw.lockedTimer > 0 ? sw.lockedTimer.toFixed(1) : "0";
        swSig += `${sw.id}:${opt.label}:${opt.targetType}:${lockTenths}|`;
      }
      if (c.switchesSignature !== swSig) {
        c.switchesSignature = swSig;
        if (this._switchPillMap.size !== switchSystem.switches.length) {
          this.hudSwitches.innerHTML = "";
          this._switchPillMap.clear();
          for (const sw of switchSystem.switches) {
            const pill = document.createElement("div");
            pill.className = "switch-pill";
            const dot = document.createElement("span");
            dot.className = "sw-dot";
            const label = document.createElement("span");
            pill.appendChild(dot);
            pill.appendChild(label);
            this.hudSwitches.appendChild(pill);
            this._switchPillMap.set(sw.id, { pill, label });
          }
        }
        for (const sw of switchSystem.switches) {
          const entry = this._switchPillMap.get(sw.id);
          if (!entry) continue;
          const opt = switchSystem.getActiveOrientation(sw);
          const locked = sw.lockedTimer > 0;
          entry.pill.classList.toggle("locked", locked);
          entry.pill.classList.toggle("hazard", !locked && opt.targetType === "spore");
          entry.label.textContent = locked
            ? `${sw.id}: 🔒 ${sw.lockedTimer.toFixed(1)}s`
            : `${sw.id}: ${opt.label}`;
        }
      }

      // EMP HUD in Level 2
      const hasEMP = Boolean(level.config.hasEMP);
      if (c.empVisible !== hasEMP) {
        c.empVisible = hasEMP;
        this.hudEmpPanel.classList.toggle("hidden", !hasEMP);
      }
      if (hasEMP) {
        const frac = Math.max(0, Math.min(1, empCountdown / level.config.empInterval));
        const empPct = `${(frac * 100).toFixed(1)}%`;
        const imminent = empCountdown <= 3.0;
        const recent = switchSystem.lastUsedSwitchId ? ` → ${switchSystem.lastUsedSwitchId}` : "";
        const empText = `${empCountdown.toFixed(1)}s${recent}`;
        if (c.empPct !== empPct) {
          c.empPct = empPct;
          this.hudEmpBar.style.width = empPct;
        }
        if (c.empImminent !== imminent) {
          c.empImminent = imminent;
          this.hudEmpPanel.classList.toggle("imminent", imminent);
        }
        if (c.empText !== empText) {
          c.empText = empText;
          this.hudEmpText.textContent = empText;
        }
      }
    }

    _computeHarmonicGrade(energy, ripples) {
      if (energy >= 95 && ripples === 0) return "S — PURE HARMONIC";
      if (energy >= 75 && ripples <= 1) return "A — RESONANT";
      if (energy >= 45) return "B — STABILIZED";
      return "C — SURVIVED";
    }

    showLevel1Complete(stats) {
      const container = document.getElementById("level1-stats");
      container.innerHTML = this._renderStatsHTML([
        { label: "TIME ELAPSED", value: `${stats.time.toFixed(1)}s` },
        { label: "BIO-ENERGY LEFT", value: `${Math.ceil(stats.energy)} / 100` },
        { label: "SWITCH ROTATIONS", value: `${stats.interactions}` },
        { label: "DESTRUCTIVE RIPPLES", value: `${stats.ripples}` },
        { label: "HARMONIC RATING", value: this._computeHarmonicGrade(stats.energy, stats.ripples), highlight: true }
      ]);
      this.showScreen("LEVEL_COMPLETE");
    }

    showFinalVictory(stats) {
      const container = document.getElementById("final-stats");
      container.innerHTML = this._renderStatsHTML([
        { label: "SECTORS RESTORED", value: "2 / 2 (100%)" },
        { label: "TOTAL TIME", value: `${stats.totalTime.toFixed(1)}s` },
        { label: "FINAL BIO-ENERGY", value: `${Math.ceil(stats.finalEnergy)} / 100` },
        { label: "TOTAL SWITCH MOVES", value: `${stats.totalInteractions}` },
        { label: "DESTRUCTIVE RIPPLES", value: `${stats.totalRipples}` },
        { label: "EMP PULSES SURVIVED", value: `${stats.empPulses}` },
        { label: "CAMPAIGN RATING", value: this._computeHarmonicGrade(stats.finalEnergy, stats.totalRipples), highlight: true }
      ]);
      this.showScreen("VICTORY");
    }

    showGameOver(reasonText) {
      const reasonEl = document.getElementById("gameover-reason");
      if (reasonEl && reasonText) reasonEl.textContent = reasonText;
      this.showScreen("GAME_OVER");
    }

    _renderStatsHTML(items) {
      return items
        .map(
          (item) =>
            `<div class="stat-box${item.highlight ? " highlight" : ""}"><div class="stat-label">${item.label}</div><div class="stat-value">${item.value}</div></div>`
        )
        .join("");
    }

    _initMenuBackdrop() {
      const canvas = document.getElementById("menu-bg-canvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");

      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener("resize", resize);

      const spores = Array.from({ length: 55 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1.4 + Math.random() * 2.8,
        vy: -12 - Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() < 0.5 ? "#00e5ff" : (Math.random() < 0.5 ? "#10ffb0" : "#b366ff")
      }));

      let last = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (!document.hidden && this.currentScreen !== "PLAYING") {
          const t = now / 1000;
          const w = canvas.width;
          const h = canvas.height;

          ctx.clearRect(0, 0, w, h);

        // Glowing background hyphae tendrils
        ctx.save();
        for (let i = 0; i < 6; i++) {
          ctx.strokeStyle = i % 2 === 0 ? "rgba(0, 229, 255, 0.14)" : "rgba(16, 255, 176, 0.11)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          const baseY = (h / 7) * (i + 1);
          for (let x = 0; x <= w; x += 28) {
            const y = baseY + Math.sin(x * 0.006 + t * 0.8 + i) * 34;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Floating bioluminescent spores
        ctx.save();
        for (const s of spores) {
          s.phase += dt * 1.5;
          s.y += s.vy * dt;
          s.x += Math.sin(s.phase) * 14 * dt;
          if (s.y < -12) {
            s.y = h + 12;
            s.x = Math.random() * w;
          }
          ctx.globalAlpha = 0.35 + 0.35 * Math.sin(s.phase * 1.3);
          ctx.fillStyle = s.color;
          ctx.shadowBlur = 10;
          ctx.shadowColor = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        }

        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  global.GameUI = GameUI;
})(window);
