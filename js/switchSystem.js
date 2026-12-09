/**
 * Wave-Splitter Switch System
 * Handles orientation cycling, proximity detection, visual rotation, and EMP lock states.
 */
(function (global) {
  const TWO_PI = Math.PI * 2;
  const THREE_PI = Math.PI * 3;

  function lerpAngle(current, target, t) {
    const diff = ((((target - current) % TWO_PI) + THREE_PI) % TWO_PI) - Math.PI;
    return current + diff * t;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  class SwitchSystem {
    constructor(switchConfigs) {
      this.switches = switchConfigs.map((cfg) => {
        const count = cfg.orientations.length || 1;
        const rawIdx = Number.isFinite(cfg.initialOrientation) ? cfg.initialOrientation : 0;
        const initIdx = ((rawIdx % count) + count) % count;
        return {
          id: cfg.id,
          x: cfg.x,
          y: cfg.y,
          orientations: cfg.orientations,
          orientationIndex: initIdx,
          visualAngle: cfg.orientations[initIdx].angle,
          lockedTimer: 0,
          lockMaxDuration: 0,
          pulseFlash: 0
        };
      });
      this.interactRadius = 58;
      this.interactCooldown = 0;
      this.lastUsedSwitchId = null;
      this.totalInteractions = 0;
    }

    getNearestSwitch(x, y) {
      let nearest = null;
      let minDist = this.interactRadius;
      for (const sw of this.switches) {
        const d = Math.hypot(x - sw.x, y - sw.y);
        if (d <= minDist) {
          minDist = d;
          nearest = sw;
        }
      }
      return nearest;
    }

    getActiveOrientation(sw) {
      return sw.orientations[sw.orientationIndex];
    }

    getNextOrientation(sw) {
      return sw.orientations[(sw.orientationIndex + 1) % sw.orientations.length];
    }

    getSwitchSummary() {
      return this.switches.map((sw) => ({
        id: sw.id,
        label: this.getActiveOrientation(sw).label,
        locked: sw.lockedTimer > 0,
        lockedTimer: sw.lockedTimer
      }));
    }

    getById(id) {
      return this.switches.find((s) => s.id === id) || null;
    }

    interactNear(x, y) {
      if (this.interactCooldown > 0) return { ok: false, reason: "cooldown" };
      const sw = this.getNearestSwitch(x, y);
      if (!sw) return { ok: false, reason: "none" };
      if (sw.lockedTimer > 0) {
        return { ok: false, reason: "locked", switchObj: sw };
      }
      sw.orientationIndex = (sw.orientationIndex + 1) % sw.orientations.length;
      sw.pulseFlash = 1;
      this.interactCooldown = 0.1;
      this.lastUsedSwitchId = sw.id;
      this.totalInteractions++;
      return { ok: true, switchObj: sw, orientation: this.getActiveOrientation(sw) };
    }

    lockMostRecentSwitch(duration) {
      if (!this.lastUsedSwitchId) return null;
      const sw = this.getById(this.lastUsedSwitchId);
      if (!sw) return null;
      sw.lockedTimer = duration;
      sw.lockMaxDuration = duration;
      return sw;
    }

    update(dt) {
      if (this.interactCooldown > 0) {
        this.interactCooldown = Math.max(0, this.interactCooldown - dt);
      }
      const unlocked = [];
      for (const sw of this.switches) {
        const targetAngle = this.getActiveOrientation(sw).angle;
        sw.visualAngle = lerpAngle(sw.visualAngle, targetAngle, Math.min(1, dt * 14));
        if (sw.pulseFlash > 0) {
          sw.pulseFlash = Math.max(0, sw.pulseFlash - dt * 3);
        }
        if (sw.lockedTimer > 0) {
          sw.lockedTimer = Math.max(0, sw.lockedTimer - dt);
          if (sw.lockedTimer === 0) {
            sw.lockMaxDuration = 0;
            unlocked.push(sw);
          }
        }
      }
      return unlocked;
    }

    render(ctx, time, player, hasEMP = false) {
      const nearest = player ? this.getNearestSwitch(player.x, player.y) : null;

      for (const sw of this.switches) {
        const activeOpt = this.getActiveOrientation(sw);
        const isLocked = sw.lockedTimer > 0;
        const isNear = nearest && nearest.id === sw.id;
        const isSporeTarget = activeOpt.targetType === "spore";
        const isEmpTarget = hasEMP && !isLocked && sw.id === this.lastUsedSwitchId;

        ctx.save();
        ctx.translate(sw.x, sw.y);

        // Subtle proximity interaction ring & next-orientation preview tick
        if (isNear && !isLocked) {
          ctx.save();
          ctx.strokeStyle = "rgba(16, 255, 176, 0.24)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, this.interactRadius * 0.68, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          const nextOpt = this.getNextOrientation(sw);
          ctx.rotate(nextOpt.angle);
          ctx.fillStyle = "rgba(16, 255, 176, 0.45)";
          ctx.beginPath();
          ctx.moveTo(27, 0);
          ctx.lineTo(21, -3.5);
          ctx.lineTo(21, 3.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Glow ring
        const baseColor = isLocked ? "#c084fc" : (isSporeTarget ? "#f472b6" : "#00e5ff");
        const halo = ctx.createRadialGradient(0, 0, 5, 0, 0, 34);
        halo.addColorStop(0, isLocked ? "rgba(192, 132, 252, 0.5)" : "rgba(0, 229, 255, 0.35)");
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();

        // Rotation pulse flash ring
        if (sw.pulseFlash > 0) {
          ctx.save();
          ctx.globalAlpha = sw.pulseFlash * 0.85;
          ctx.strokeStyle = "#80ffea";
          ctx.lineWidth = 2.5 * sw.pulseFlash;
          ctx.beginPath();
          ctx.arc(0, 0, 22 + (1 - sw.pulseFlash) * 20, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Subtle EMP target ring on most recently rotated switch
        if (isEmpTarget) {
          ctx.save();
          ctx.strokeStyle = `rgba(216, 180, 254, ${0.28 + 0.18 * Math.sin(time * 4)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Hexagonal pedestal
        ctx.fillStyle = isLocked ? "#22103a" : "#0a2a3c";
        ctx.strokeStyle = isNear ? "#10ffb0" : baseColor;
        ctx.lineWidth = isNear ? 2.8 : 2;
        ctx.shadowBlur = isNear ? 16 : 8;
        ctx.shadowColor = isNear ? "#10ffb0" : baseColor;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const px = Math.cos(a) * 20;
          const py = Math.sin(a) * 20;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rotating Splitter Arrow / Prism Vane
        ctx.save();
        ctx.rotate(sw.visualAngle);
        ctx.shadowBlur = 12;
        ctx.shadowColor = baseColor;
        ctx.fillStyle = isLocked ? "#d8b4fe" : "#80ffea";
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-7, -7);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-7, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Orientation dots below pedestal
        ctx.shadowBlur = 0;
        const count = sw.orientations.length;
        for (let i = 0; i < count; i++) {
          const dx = (i - (count - 1) / 2) * 8;
          ctx.fillStyle = i === sw.orientationIndex ? "#10ffb0" : "rgba(148, 210, 228, 0.3)";
          ctx.beginPath();
          ctx.arc(dx, 26, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }

        // EMP Lock Indicator & Countdown Arc
        if (isLocked) {
          const frac = sw.lockMaxDuration > 0 ? sw.lockedTimer / sw.lockMaxDuration : 0;
          ctx.strokeStyle = "#e879f9";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
          ctx.stroke();

          ctx.fillStyle = "rgba(35, 11, 61, 0.9)";
          ctx.strokeStyle = "#f0abfc";
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, -29, -46, 58, 18, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#fae8ff";
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillText(`🔒 ${sw.lockedTimer.toFixed(1)}s`, 0, -33.5);
        } else if (isNear) {
          const bob = Math.sin(time * 6) * 2;
          ctx.fillStyle = "rgba(5, 22, 34, 0.92)";
          ctx.strokeStyle = "#10ffb0";
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, -40, -49 + bob, 80, 19, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#caffeb";
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillText("[E] ROTATE", 0, -36 + bob);
        }

        // Switch ID & active state label
        ctx.fillStyle = "#e6fbff";
        ctx.font = "bold 10.5px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${sw.id}: ${activeOpt.label}`, 0, 40);

        ctx.restore();
      }
    }
  }

  global.SwitchSystem = SwitchSystem;
})(window);
