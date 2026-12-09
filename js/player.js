/**
 * Player Controller & Bioluminescent Explorer Renderer
 */
(function (global) {
  class Player {
    constructor(startX, startY) {
      this.x = startX;
      this.y = startY;
      this.safeX = startX;
      this.safeY = startY;
      this.radius = 14;
      this.speed = 235;
      this.maxEnergy = 100;
      this.energy = 100;
      this.vx = 0;
      this.vy = 0;
      this.facingAngle = 0;
      this.walkCycle = 0;
      this.invulnTimer = 0;
      this.safeRecordTimer = 0;
    }

    reset(startX, startY) {
      this.x = startX;
      this.y = startY;
      this.safeX = startX;
      this.safeY = startY;
      this.energy = this.maxEnergy;
      this.vx = 0;
      this.vy = 0;
      this.invulnTimer = 0;
      this.safeRecordTimer = 0;
    }

    update(dt, keys, level, isSafePosition) {
      let ix = 0;
      let iy = 0;
      if (keys["KeyW"] || keys["ArrowUp"]) iy -= 1;
      if (keys["KeyS"] || keys["ArrowDown"]) iy += 1;
      if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1;
      if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;

      if (ix !== 0 && iy !== 0) {
        const inv = 1 / Math.SQRT2;
        ix *= inv;
        iy *= inv;
      }

      this.vx = ix * this.speed;
      this.vy = iy * this.speed;

      if (ix !== 0 || iy !== 0) {
        this.facingAngle = Math.atan2(iy, ix);
        this.walkCycle += dt * 11;
      }

      const targetX = this.x + this.vx * dt;
      const targetY = this.y + this.vy * dt;

      if (level.isPointWalkable(targetX, targetY, this.radius)) {
        this.x = targetX;
        this.y = targetY;
      } else {
        // Axis-separated sliding before fallback constraint
        let moved = false;
        if (ix !== 0 && level.isPointWalkable(targetX, this.y, this.radius)) {
          this.x = targetX;
          moved = true;
        }
        if (iy !== 0 && level.isPointWalkable(this.x, targetY, this.radius)) {
          this.y = targetY;
          moved = true;
        }
        if (!moved) {
          const constrained = level.constrainPoint(targetX, targetY, this.radius);
          this.x = constrained.x;
          this.y = constrained.y;
        }
      }

      if (this.invulnTimer > 0) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      }

      if (isSafePosition && this.invulnTimer <= 0) {
        this.safeRecordTimer += dt;
        if (this.safeRecordTimer >= 0.25) {
          this.safeRecordTimer = 0;
          this.safeX = this.x;
          this.safeY = this.y;
        }
      } else {
        this.safeRecordTimer = 0;
      }
    }

    takeDamage(amount, resetToSafe = false) {
      if (this.invulnTimer > 0) return false;
      this.energy = Math.max(0, this.energy - amount);
      this.invulnTimer = 0.95;
      if (resetToSafe && this.energy > 0) {
        this.x = this.safeX;
        this.y = this.safeY;
      }
      return true;
    }

    render(ctx, time) {
      const bob = Math.sin(this.walkCycle) * 1.8;
      const blinkSkip = this.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0;

      ctx.save();
      ctx.translate(this.x, this.y);

      // Bioluminescent light aura
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
      aura.addColorStop(0, "rgba(16, 255, 176, 0.36)");
      aura.addColorStop(0.5, "rgba(0, 229, 255, 0.16)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();

      if (blinkSkip) {
        ctx.globalAlpha = 0.4;
      }

      ctx.rotate(this.facingAngle);

      // Trailing bioluminescent tendrils
      for (let t = -1; t <= 1; t += 2) {
        const wave = Math.sin(time * 8 + t) * 3;
        ctx.strokeStyle = "rgba(0, 229, 255, 0.72)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-8, t * 5);
        ctx.quadraticCurveTo(-15, t * 7 + wave, -21, t * 4 - wave);
        ctx.stroke();
      }

      // Explorer body (spore-sprite mantle)
      ctx.fillStyle = "#083344";
      ctx.strokeStyle = "#10ffb0";
      ctx.lineWidth = 2.4;
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#00e5ff";
      ctx.beginPath();
      ctx.ellipse(0, bob * 0.4, 13, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing inner core
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#80ffea";
      ctx.fillStyle = "#9efff0";
      ctx.beginPath();
      ctx.arc(2, bob * 0.4, 5.4, 0, Math.PI * 2);
      ctx.fill();

      // Visor / directional antennae eyes
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(8, -3.5, 2, 0, Math.PI * 2);
      ctx.arc(8, 3.5, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  global.Player = Player;
})(window);
