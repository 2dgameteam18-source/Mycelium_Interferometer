/**
 * Wave Propagation & Interference Solver
 * Deterministic wave-routing simulation over the hyphae network with animated wave rendering.
 */
(function (global) {
  const PHASE_COLORS = {
    0: "#00e5ff",   // Cyan crest
    90: "#fbbf24",  // Amber quarter-phase
    180: "#c084fc", // Violet anti-phase
    270: "#34d399"  // Emerald three-quarter phase
  };

  function getPolylineLength(pts) {
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      total += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    }
    return total;
  }

  function samplePolyline(pts, dist) {
    let rem = dist;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i].x;
      const ay = pts[i].y;
      const bx = pts[i + 1].x;
      const by = pts[i + 1].y;
      const segLen = Math.hypot(bx - ax, by - ay);
      if (segLen === 0) continue;
      if (rem <= segLen || i === pts.length - 2) {
        const t = Math.max(0, Math.min(1, rem / segLen));
        return {
          x: ax + (bx - ax) * t,
          y: ay + (by - ay) * t,
          angle: Math.atan2(by - ay, bx - ax)
        };
      }
      rem -= segLen;
    }
    const last = pts[pts.length - 1];
    return { x: last.x, y: last.y, angle: 0 };
  }

  class WaveSystem {
    constructor() {
      this.activeBranches = [];
      this.energizedSpores = new Set();
      this.interferenceStatus = {};
      this.stabilizedLocked = false;
    }

    reset() {
      this.activeBranches = [];
      this.energizedSpores = new Set();
      this.interferenceStatus = {};
      this.stabilizedLocked = false;
    }

    propagate(level, switchSystem) {
      this.activeBranches = [];
      this.energizedSpores = new Set();
      this.interferenceStatus = {};

      for (const node of level.config.interferencePoints) {
        this.interferenceStatus[node.id] = {
          node,
          phases: [],
          aligned: false,
          clashing: false,
          stabilized: false
        };
      }

      const queue = [];
      const visitedSwitches = new Set();

      for (const src of level.config.sources) {
        this.activeBranches.push({
          path: src.path,
          phase: src.phase,
          targetType: "switch",
          targetId: src.targetSwitch
        });

        if (src.fixedBranches) {
          for (const fb of src.fixedBranches) {
            this.activeBranches.push({
              path: fb.path,
              phase: fb.phase,
              targetType: "interference",
              targetId: fb.targetId
            });
            if (this.interferenceStatus[fb.targetId]) {
              this.interferenceStatus[fb.targetId].phases.push(fb.phase);
            }
          }
        }

        if (src.targetSwitch) {
          queue.push({ switchId: src.targetSwitch, incomingPhase: src.phase });
        }
      }

      while (queue.length > 0) {
        const { switchId, incomingPhase } = queue.shift();
        if (visitedSwitches.has(switchId)) continue;
        visitedSwitches.add(switchId);

        const sw = switchSystem.getById(switchId);
        if (!sw) continue;
        const opt = switchSystem.getActiveOrientation(sw);
        const outPhase = ((incomingPhase + opt.phaseShift) % 360 + 360) % 360;

        this.activeBranches.push({
          path: opt.path,
          phase: outPhase,
          targetType: opt.targetType,
          targetId: opt.targetId
        });

        if (opt.targetType === "interference" && this.interferenceStatus[opt.targetId]) {
          this.interferenceStatus[opt.targetId].phases.push(outPhase);
        } else if (opt.targetType === "spore") {
          this.energizedSpores.add(opt.targetId);
        } else if (opt.targetType === "switch") {
          queue.push({ switchId: opt.targetId, incomingPhase: outPhase });
        }
      }

      let allAligned = true;
      for (const id of Object.keys(this.interferenceStatus)) {
        const info = this.interferenceStatus[id];
        if (info.phases.length >= 2) {
          const diff = Math.abs(info.phases[0] - info.phases[1]) % 360;
          if (diff === 180) {
            info.aligned = true;
            info.clashing = false;
          } else {
            info.aligned = false;
            info.clashing = true;
            allAligned = false;
          }
        } else {
          info.aligned = false;
          info.clashing = false;
          allAligned = false;
        }
      }

      if (!allAligned) {
        this.stabilizedLocked = false;
        level.exitOpen = false;
      }

      for (const id of Object.keys(this.interferenceStatus)) {
        this.interferenceStatus[id].stabilized = this.stabilizedLocked && this.interferenceStatus[id].aligned;
      }

      return {
        allAligned,
        interferenceStatus: this.interferenceStatus,
        energizedSpores: this.energizedSpores
      };
    }

    activateInterferometer(level, switchSystem) {
      const state = this.propagate(level, switchSystem);
      if (state.allAligned) {
        this.stabilizedLocked = true;
        level.exitOpen = true;
        for (const id of Object.keys(this.interferenceStatus)) {
          this.interferenceStatus[id].stabilized = true;
        }
        return { success: true, issues: [] };
      }

      const issues = [];
      for (const id of Object.keys(this.interferenceStatus)) {
        const info = this.interferenceStatus[id];
        if (!info.aligned) {
          issues.push({
            id,
            x: info.node.x,
            y: info.node.y,
            reason: info.phases.length < 2 ? "missing" : "mismatch",
            phases: info.phases.slice()
          });
        }
      }
      return { success: false, issues };
    }

    getStats(level) {
      const ids = Object.keys(this.interferenceStatus);
      const total = ids.length || level.config.interferencePoints.length;
      let alignedCount = 0;
      let stabilizedCount = 0;
      for (const id of ids) {
        if (this.interferenceStatus[id].aligned) alignedCount++;
        if (this.interferenceStatus[id].stabilized) stabilizedCount++;
      }

      let percent = 0;
      if (this.stabilizedLocked) {
        percent = 100;
      } else if (total > 0) {
        const cap = total === 1 ? 50 : 75;
        percent = Math.round((alignedCount / total) * cap);
      }

      return {
        total,
        alignedCount,
        stabilizedCount,
        percent
      };
    }

    _strokePolyline(ctx, pts) {
      if (!pts || pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }

    render(ctx, time, level) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // 1. Draw dormant / inactive hypha routes faintly so puzzle paths are readable
      for (const sw of level.config.switches) {
        for (const opt of sw.orientations) {
          ctx.strokeStyle = "rgba(0, 155, 185, 0.16)";
          ctx.lineWidth = 4;
          this._strokePolyline(ctx, opt.path);
        }
      }

      // 2. Draw active energized wave filaments + animated traveling sine wave + pulses
      for (const branch of this.activeBranches) {
        const pts = branch.path;
        if (!pts || pts.length < 2) continue;
        const baseColor = this.stabilizedLocked ? "#10ffb0" : (PHASE_COLORS[branch.phase] || "#00e5ff");

        // Outer glowing conduit
        ctx.strokeStyle = baseColor;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 9;
        this._strokePolyline(ctx, pts);

        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2.6;
        ctx.shadowBlur = 10;
        ctx.shadowColor = baseColor;
        this._strokePolyline(ctx, pts);
        ctx.shadowBlur = 0;

        // Animated traveling sine wave along path
        const totalLen = getPolylineLength(pts);
        const step = 6;
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let d = 0; d <= totalLen; d += step) {
          const s = samplePolyline(pts, d);
          const env = Math.sin((d / totalLen) * Math.PI); // taper neatly at endpoints
          const offset = Math.sin(d * 0.11 - time * 7.5 + (branch.phase * Math.PI) / 180) * 5.5 * env;
          const wx = s.x - Math.sin(s.angle) * offset;
          const wy = s.y + Math.cos(s.angle) * offset;
          if (d === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();

        // Traveling directional wave packets
        const spacing = 58;
        const offsetStart = (time * 95) % spacing;
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 10;
        ctx.shadowColor = baseColor;
        ctx.globalAlpha = 0.95;
        for (let d = offsetStart; d < totalLen; d += spacing) {
          const s = samplePolyline(pts, d);
          ctx.beginPath();
          ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }

      ctx.restore();
    }
  }

  global.WaveSystem = WaveSystem;
})(window);
