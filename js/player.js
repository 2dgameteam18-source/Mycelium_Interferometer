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
      this.accelRate = 18;
      this.decelRate = 22;
      this.maxEnergy = 100;
      this.energy = 100;
      this.vx = 0;
      this.vy = 0;
      this.facingAngle = 0;
      this.targetFacingAngle = 0;
      this.walkCycle = 0;
      this.speedRatio = 0;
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
      this.facingAngle = 0;
      this.targetFacingAngle = 0;
      this.speedRatio = 0;
      this.invulnTimer = 0;
      this.safeRecordTimer = 0;
    }

    /**
     * Advance movement, collision, animations, and safe checkpoint state.
     */
    update(dt, keys, level, isSafePosition, virtualInput = null) {
      const input = this._getInputVector(keys, virtualInput);
      this._applyVelocity(dt, input);
      this._updateAnimationState(dt, input);
      this._moveWithCollision(dt, level);
      this._updateTimersAndSafePoint(dt, level, isSafePosition);
    }

    _getInputVector(keys, virtualInput) {
      let ix = virtualInput ? virtualInput.x : 0;
      let iy = virtualInput ? virtualInput.y : 0;
      if (keys["KeyW"] || keys["ArrowUp"]) iy -= 1;
      if (keys["KeyS"] || keys["ArrowDown"]) iy += 1;
      if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1;
      if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;

      const mag = Math.hypot(ix, iy);
      if (mag <= 1e-4) return { x: 0, y: 0, active: false };
      if (mag > 1 || (Math.abs(ix) > 0 && Math.abs(iy) > 0)) {
        ix /= mag;
        iy /= mag;
      }
      return { x: ix, y: iy, active: true };
    }

    _applyVelocity(dt, input) {
      const targetVx = input.x * this.speed;
      const targetVy = input.y * this.speed;
      const blend = Math.min(1, dt * (input.active ? this.accelRate : this.decelRate));
      this.vx += (targetVx - this.vx) * blend;
      this.vy += (targetVy - this.vy) * blend;

      if (!input.active && Math.abs(this.vx) < 0.5) this.vx = 0;
      if (!input.active && Math.abs(this.vy) < 0.5) this.vy = 0;
    }

    _updateAnimationState(dt, input) {
      if (input.active) {
        this.targetFacingAngle = Math.atan2(input.y, input.x);
      }
      const TWO_PI = Math.PI * 2;
      const angleDiff = ((((this.targetFacingAngle - this.facingAngle) % TWO_PI) + Math.PI * 3) % TWO_PI) - Math.PI;
      this.facingAngle += angleDiff * Math.min(1, dt * 16);

      this.speedRatio = Math.min(1, Math.hypot(this.vx, this.vy) / this.speed);
      if (this.speedRatio > 0.05) {
        this.walkCycle += dt * (4 + 7 * this.speedRatio);
      }
    }

    _moveWithCollision(dt, level) {
      const targetX = this.x + this.vx * dt;
      const targetY = this.y + this.vy * dt;

      if (level.isPointWalkable(targetX, targetY, this.radius)) {
        this.x = targetX;
        this.y = targetY;
        return;
      }

      let moved = false;
      if (Math.abs(this.vx) > 0.01 && level.isPointWalkable(targetX, this.y, this.radius)) {
        this.x = targetX;
        moved = true;
      }
      if (Math.abs(this.vy) > 0.01 && level.isPointWalkable(this.x, targetY, this.radius)) {
        this.y = targetY;
        moved = true;
      }
      if (!moved) {
        const constrained = level.constrainPoint(targetX, targetY, this.radius);
        const dx = constrained.x - this.x;
        const dy = constrained.y - this.y;
        this.x = constrained.x;
        this.y = constrained.y;
        if (Math.abs(dx) < 0.01) this.vx = 0;
        if (Math.abs(dy) < 0.01) this.vy = 0;
      }
    }

    _updateTimersAndSafePoint(dt, level, isSafePosition) {
      if (this.invulnTimer > 0) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      }

      if (isSafePosition && this.invulnTimer <= 0 && level.isPointWalkable(this.x, this.y, this.radius + 2)) {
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
        this.vx = 0;
        this.vy = 0;
        this.safeRecordTimer = 0;
      }
      return true;
    }

    render(ctx, time) {
      const idleBreath = Math.sin(time * 2.6) * 0.9;
      const bob = Math.sin(this.walkCycle) * (1.8 * this.speedRatio) + idleBreath * (1 - this.speedRatio * 0.5);
      const blinkSkip = this.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0;

      ctx.save();
      ctx.translate(this.x, this.y);
      this._renderAura(ctx, time);

      if (blinkSkip) {
        ctx.globalAlpha = 0.4;
      }

      ctx.rotate(this.facingAngle);
      this._renderTendrils(ctx, time);
      this._renderBody(ctx, time, bob);
      ctx.restore();
    }

    _renderAura(ctx, time) {
      const auraRadius = 46 + Math.sin(time * 3.1) * 2.5 + this.speedRatio * 4;
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
      aura.addColorStop(0, "rgba(16, 255, 176, 0.36)");
      aura.addColorStop(0.5, "rgba(0, 229, 255, 0.16)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    _renderTendrils(ctx, time) {
      const tendrilSpeed = 6 + this.speedRatio * 6;
      const tendrilAmp = 2 + this.speedRatio * 2.5;
      const tendrilReach = 19 + this.speedRatio * 5;
      for (let t = -1; t <= 1; t += 2) {
        const wave = Math.sin(time * tendrilSpeed + t) * tendrilAmp;
        ctx.strokeStyle = "rgba(0, 229, 255, 0.72)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-8, t * 5);
        ctx.quadraticCurveTo(-15, t * 7 + wave, -tendrilReach, t * 4 - wave);
        ctx.stroke();
      }
    }

    _renderBody(ctx, time, bob) {
      ctx.fillStyle = "#083344";
      ctx.strokeStyle = "#10ffb0";
      ctx.lineWidth = 2.4;
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#00e5ff";
      ctx.beginPath();
      ctx.ellipse(0, bob * 0.4, 13, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const corePulse = 5.2 + Math.sin(time * 4.2) * 0.45 + this.speedRatio * 0.4;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#80ffea";
      ctx.fillStyle = "#9efff0";
      ctx.beginPath();
      ctx.arc(2, bob * 0.4, corePulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(8, -3.5, 2, 0, Math.PI * 2);
      ctx.arc(8, 3.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  global.Player = Player;
})(window);
