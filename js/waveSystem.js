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

  const pathMetricsCache = new WeakMap();

  function normalizePhase(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function getPhaseDifference(phaseA, phaseB) {
    const diff = Math.abs(normalizePhase(phaseA) - normalizePhase(phaseB));
    return diff > 180 ? 360 - diff : diff;
  }

  function isAntiPhase(phaseA, phaseB) {
    return getPhaseDifference(phaseA, phaseB) === 180;
  }

  function getPolylineMetrics(pts) {
    if (!pts || pts.length === 0) return { segments: [], totalLength: 0, last: { x: 0, y: 0 } };
    const cached = pathMetricsCache.get(pts);
    if (cached) return cached;

    const segments = [];
    let totalLength = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i].x;
      const ay = pts[i].y;
      const bx = pts[i + 1].x;
      const by = pts[i + 1].y;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      if (len === 0) continue;
      segments.push({
        ax,
        ay,
        dx,
        dy,
        len,
        startDist: totalLength,
        endDist: totalLength + len,
        nx: -dy / len,
        ny: dx / len
      });
      totalLength += len;
    }

    const metrics = {
      segments,
      totalLength,
      last: pts[pts.length - 1]
    };
    pathMetricsCache.set(pts, metrics);
    return metrics;
  }

  function samplePolyline(metrics, dist) {
    const { segments, last } = metrics;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (dist <= seg.endDist || i === segments.length - 1) {
        const t = Math.max(0, Math.min(1, (dist - seg.startDist) / seg.len));
        return {
          x: seg.ax + seg.dx * t,
          y: seg.ay + seg.dy * t,
          nx: seg.nx,
          ny: seg.ny
        };
      }
    }
    return { x: last.x, y: last.y, nx: 0, ny: 1 };
  }

  class WaveSystem {
    constructor() {
      this.activeBranches = [];
      this.energizedSpores = new Set();
      this.energizedDissipators = new Set();
      this.interferenceStatus = {};
      this.stabilizedLocked = false;
    }

    reset() {
      this.activeBranches = [];
      this.energizedSpores = new Set();
      this.energizedDissipators = new Set();
      this.interferenceStatus = {};
      this.stabilizedLocked = false;
    }

    propagate(level, switchSystem) {
      this.activeBranches = [];
      this.energizedSpores = new Set();
      this.energizedDissipators = new Set();
      this.interferenceStatus = {};

      for (const node of level.config.interferencePoints) {
        this.interferenceStatus[node.id] = {
          node,
          phases: [],
          inputs: [],
          phaseDelta: null,
          aligned: false,
          clashing: false,
          stabilized: false
        };
      }

      const queue = [];
      const visitedSwitches = new Set();

      for (const src of level.config.sources) {
        const srcPhase = normalizePhase(src.phase);
        this.activeBranches.push({
          path: src.path,
          phase: srcPhase,
          targetType: "switch",
          targetId: src.targetSwitch,
          sourceId: src.id
        });

        if (src.fixedBranches) {
          for (const fb of src.fixedBranches) {
            const fbPhase = normalizePhase(fb.phase);
            this.activeBranches.push({
              path: fb.path,
              phase: fbPhase,
              targetType: "interference",
              targetId: fb.targetId,
              sourceId: src.id
            });
            if (this.interferenceStatus[fb.targetId]) {
              this.interferenceStatus[fb.targetId].phases.push(fbPhase);
              this.interferenceStatus[fb.targetId].inputs.push({
                sourceId: src.id,
                phase: fbPhase,
                slot: fb.slot || "fixed"
              });
            }
          }
        }

        if (src.targetSwitch) {
          queue.push({ switchId: src.targetSwitch, incomingPhase: srcPhase });
        }
      }

      while (queue.length > 0) {
        const { switchId, incomingPhase } = queue.shift();
        if (visitedSwitches.has(switchId)) continue;
        visitedSwitches.add(switchId);

        const sw = switchSystem.getById(switchId);
        if (!sw) continue;
        const opt = switchSystem.getActiveOrientation(sw);
        const outPhase = normalizePhase(incomingPhase + opt.phaseShift);

        this.activeBranches.push({
          path: opt.path,
          phase: outPhase,
          targetType: opt.targetType,
          targetId: opt.targetId,
          sourceId: sw.id
        });

        if (opt.targetType === "interference" && this.interferenceStatus[opt.targetId]) {
          this.interferenceStatus[opt.targetId].phases.push(outPhase);
          this.interferenceStatus[opt.targetId].inputs.push({
            sourceId: sw.id,
            phase: outPhase,
            slot: opt.slot || "switch"
          });
        } else if (opt.targetType === "spore") {
          this.energizedSpores.add(opt.targetId);
        } else if (opt.targetType === "dissipator") {
          this.energizedDissipators.add(opt.targetId);
        } else if (opt.targetType === "switch") {
          queue.push({ switchId: opt.targetId, incomingPhase: outPhase });
        }
      }

      const statusIds = Object.keys(this.interferenceStatus);
      let allAligned = statusIds.length > 0;
      for (const id of statusIds) {
        const info = this.interferenceStatus[id];
        if (info.phases.length >= 2) {
          info.phaseDelta = getPhaseDifference(info.phases[0], info.phases[1]);
          if (info.phases.length === 2 && isAntiPhase(info.phases[0], info.phases[1])) {
            info.aligned = true;
            info.clashing = false;
          } else {
            info.aligned = false;
            info.clashing = true;
            allAligned = false;
          }
        } else {
          info.phaseDelta = null;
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
        energizedSpores: this.energizedSpores,
        energizedDissipators: this.energizedDissipators
      };
    }

    getNodeSummary(nodeId) {
      const info = this.interferenceStatus[nodeId];
      if (!info) return null;
      return {
        id: nodeId,
        phases: info.phases.slice(),
        inputs: info.inputs.slice(),
        phaseDelta: info.phaseDelta,
        aligned: info.aligned,
        clashing: info.clashing,
        stabilized: info.stabilized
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
        const metrics = getPolylineMetrics(pts);
        const totalLen = metrics.totalLength;
        if (totalLen <= 0) continue;
        const step = 6;
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let d = 0; d <= totalLen; d += step) {
          const s = samplePolyline(metrics, d);
          const env = Math.sin((d / totalLen) * Math.PI); // taper neatly at endpoints
          // Anchor spatial phase to branch end so anti-phase waves arrive in visual opposition
          const offset = Math.sin((d - totalLen) * 0.11 - time * 7.5 + (branch.phase * Math.PI) / 180) * 5.5 * env;
          const wx = s.x + s.nx * offset;
          const wy = s.y + s.ny * offset;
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
          const s = samplePolyline(metrics, d);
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
  global.WaveMath = { normalizePhase, getPhaseDifference, isAntiPhase };
})(window);
