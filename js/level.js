/**
 * Level Configurations & Environment Renderer
 * Defines Level 1 ("The Awakening Network") and Level 2 ("The EMP Collapse"),
 * walkable hyphae collision math, hazards, and atmospheric underground rendering.
 */
(function (global) {
  const LEVEL_CONFIGS = {
    1: {
      id: 1,
      name: "LEVEL 1: THE AWAKENING NETWORK",
      subtitle: "Configure switches S1 & S2 to cancel interference at INT-1, then press SPACE.",
      worldWidth: 1100,
      worldHeight: 680,
      start: { x: 140, y: 350 },
      exit: { x: 960, y: 350, radius: 34 },
      hasEMP: false,
      empInterval: 0,
      empLockDuration: 0,
      chambers: [
        { id: "START", x: 140, y: 350, r: 58, label: "ENTRY" },
        { id: "S1_HUB", x: 330, y: 350, r: 62 },
        { id: "SPORE_1_CHAMBER", x: 330, y: 565, r: 56 },
        { id: "INT_1_CHAMBER", x: 550, y: 350, r: 68 },
        { id: "S2_HUB", x: 770, y: 350, r: 62 },
        { id: "EXIT_CHAMBER", x: 960, y: 350, r: 62 }
      ],
      corridors: [
        { ax: 140, ay: 350, bx: 330, by: 350, halfWidth: 34 },
        { ax: 330, ay: 350, bx: 330, by: 565, halfWidth: 30 },
        { ax: 330, ay: 350, bx: 550, by: 350, halfWidth: 34 },
        { ax: 550, ay: 350, bx: 770, by: 350, halfWidth: 34 },
        { ax: 770, ay: 350, bx: 960, by: 350, halfWidth: 34 }
      ],
      sources: [
        {
          id: "SRC-1",
          x: 175,
          y: 135,
          phase: 0,
          targetSwitch: "S1",
          path: [{ x: 175, y: 135 }, { x: 255, y: 225 }, { x: 330, y: 350 }]
        },
        {
          id: "SRC-2",
          x: 770,
          y: 120,
          phase: 0,
          targetSwitch: "S2",
          path: [{ x: 770, y: 120 }, { x: 770, y: 235 }, { x: 770, y: 350 }]
        }
      ],
      switches: [
        {
          id: "S1",
          x: 330,
          y: 350,
          initialOrientation: 0,
          orientations: [
            {
              label: "SPORE VENT",
              phaseShift: 0,
              angle: Math.PI / 2,
              targetType: "spore",
              targetId: "SPORE-1",
              path: [{ x: 330, y: 350 }, { x: 330, y: 460 }, { x: 330, y: 570 }]
            },
            {
              label: "DIRECT +0°",
              phaseShift: 0,
              angle: 0,
              targetType: "interference",
              targetId: "INT-1",
              slot: "west",
              path: [{ x: 330, y: 350 }, { x: 550, y: 350 }]
            },
            {
              label: "COIL +90°",
              phaseShift: 90,
              angle: -Math.PI / 4,
              targetType: "interference",
              targetId: "INT-1",
              slot: "west",
              path: [{ x: 330, y: 350 }, { x: 440, y: 220 }, { x: 550, y: 350 }]
            }
          ]
        },
        {
          id: "S2",
          x: 770,
          y: 350,
          initialOrientation: 2,
          orientations: [
            {
              label: "BYPASS",
              phaseShift: 0,
              angle: -Math.PI / 4,
              targetType: "dissipator",
              targetId: "BYPASS-1",
              path: [{ x: 770, y: 350 }, { x: 890, y: 215 }]
            },
            {
              label: "INVERT +180°",
              phaseShift: 180,
              angle: (3 * Math.PI) / 4,
              targetType: "interference",
              targetId: "INT-1",
              slot: "east",
              path: [{ x: 770, y: 350 }, { x: 660, y: 485 }, { x: 550, y: 350 }]
            },
            {
              label: "DIRECT +90°",
              phaseShift: 90,
              angle: Math.PI,
              targetType: "interference",
              targetId: "INT-1",
              slot: "east",
              path: [{ x: 770, y: 350 }, { x: 550, y: 350 }]
            }
          ]
        }
      ],
      interferencePoints: [
        { id: "INT-1", x: 550, y: 350, radius: 30, fixedInput: null }
      ],
      sporeZones: [
        { id: "SPORE-1", x: 330, y: 575, radius: 40, label: "DORMANT SPORES" }
      ],
      dissipators: [
        { id: "BYPASS-1", x: 890, y: 215, label: "VENT" }
      ],
      empZones: [],
      mushrooms: [
        { x: 90, y: 220, size: 1.1, hue: "cyan" },
        { x: 245, y: 470, size: 0.9, hue: "emerald" },
        { x: 470, y: 150, size: 1.25, hue: "cyan" },
        { x: 635, y: 540, size: 1.0, hue: "violet" },
        { x: 960, y: 170, size: 1.15, hue: "emerald" },
        { x: 990, y: 520, size: 0.95, hue: "cyan" },
        { x: 135, y: 530, size: 1.0, hue: "violet" }
      ]
    },

    2: {
      id: 2,
      name: "LEVEL 2: THE EMP COLLAPSE",
      subtitle: "Stabilize INT-1, INT-2 & INT-3 across the cavern while managing EMP locks.",
      worldWidth: 1560,
      worldHeight: 980,
      start: { x: 160, y: 490 },
      exit: { x: 1380, y: 620, radius: 36 },
      hasEMP: true,
      empInterval: 14.0,
      empLockDuration: 7.0,
      chambers: [
        { id: "START", x: 160, y: 490, r: 58, label: "ENTRY" },
        { id: "S1_HUB", x: 320, y: 260, r: 62 },
        { id: "SPORE_1_CHAMBER", x: 140, y: 270, r: 54 },
        { id: "S4_HUB", x: 560, y: 360, r: 62 },
        { id: "INT_1_CHAMBER", x: 560, y: 165, r: 64 },
        { id: "S2_HUB", x: 430, y: 720, r: 62 },
        { id: "SPORE_2_CHAMBER", x: 295, y: 870, r: 54 },
        { id: "INT_2_CHAMBER", x: 780, y: 760, r: 64 },
        { id: "S3_HUB", x: 1050, y: 230, r: 62 },
        { id: "SPORE_3_CHAMBER", x: 1275, y: 315, r: 54 },
        { id: "INT_3_CHAMBER", x: 1100, y: 480, r: 66 },
        { id: "EXIT_CHAMBER", x: 1380, y: 620, r: 64 }
      ],
      corridors: [
        { ax: 160, ay: 490, bx: 320, by: 260, halfWidth: 34 },
        { ax: 320, ay: 260, bx: 140, by: 270, halfWidth: 30 },
        { ax: 320, ay: 260, bx: 560, by: 360, halfWidth: 34 },
        { ax: 560, ay: 360, bx: 560, by: 165, halfWidth: 34 },
        { ax: 560, ay: 165, bx: 1050, by: 230, halfWidth: 34 },
        { ax: 160, ay: 490, bx: 430, by: 720, halfWidth: 34 },
        { ax: 560, ay: 360, bx: 430, by: 720, halfWidth: 34 },
        { ax: 430, ay: 720, bx: 295, by: 870, halfWidth: 30 },
        { ax: 430, ay: 720, bx: 780, by: 760, halfWidth: 34 },
        { ax: 560, ay: 360, bx: 1100, by: 480, halfWidth: 34 },
        { ax: 1050, ay: 230, bx: 1275, by: 315, halfWidth: 30 },
        { ax: 1050, ay: 230, bx: 1100, by: 480, halfWidth: 34 },
        { ax: 780, ay: 760, bx: 1100, by: 480, halfWidth: 34 },
        { ax: 1100, ay: 480, bx: 1380, by: 620, halfWidth: 34 },
        { ax: 780, ay: 760, bx: 1380, by: 620, halfWidth: 32 }
      ],
      sources: [
        {
          id: "SRC-1",
          x: 195,
          y: 115,
          phase: 0,
          targetSwitch: "S1",
          path: [{ x: 195, y: 115 }, { x: 260, y: 185 }, { x: 320, y: 260 }],
          fixedBranches: [
            {
              targetId: "INT-1",
              slot: "north",
              phase: 0,
              path: [{ x: 195, y: 115 }, { x: 390, y: 85 }, { x: 560, y: 165 }]
            }
          ]
        },
        {
          id: "SRC-2",
          x: 155,
          y: 785,
          phase: 90,
          targetSwitch: "S2",
          path: [{ x: 155, y: 785 }, { x: 295, y: 745 }, { x: 430, y: 720 }],
          fixedBranches: [
            {
              targetId: "INT-2",
              slot: "west",
              phase: 90,
              path: [{ x: 155, y: 785 }, { x: 180, y: 920 }, { x: 540, y: 925 }, { x: 780, y: 760 }]
            }
          ]
        },
        {
          id: "SRC-3",
          x: 1385,
          y: 120,
          phase: 180,
          targetSwitch: "S3",
          path: [{ x: 1385, y: 120 }, { x: 1215, y: 160 }, { x: 1050, y: 230 }],
          fixedBranches: [
            {
              targetId: "INT-3",
              slot: "east",
              phase: 180,
              path: [{ x: 1385, y: 120 }, { x: 1410, y: 390 }, { x: 1100, y: 480 }]
            }
          ]
        }
      ],
      switches: [
        {
          id: "S1",
          x: 320,
          y: 260,
          initialOrientation: 0,
          orientations: [
            {
              label: "SPORE VENT",
              phaseShift: 0,
              angle: Math.PI,
              targetType: "spore",
              targetId: "SPORE-1",
              path: [{ x: 320, y: 260 }, { x: 230, y: 265 }, { x: 140, y: 270 }]
            },
            {
              label: "RELAY +0°",
              phaseShift: 0,
              angle: 0.39,
              targetType: "switch",
              targetId: "S4",
              path: [{ x: 320, y: 260 }, { x: 560, y: 360 }]
            },
            {
              label: "COIL +90°",
              phaseShift: 90,
              angle: 1.05,
              targetType: "switch",
              targetId: "S4",
              path: [{ x: 320, y: 260 }, { x: 405, y: 390 }, { x: 560, y: 360 }]
            }
          ]
        },
        {
          id: "S4",
          x: 560,
          y: 360,
          initialOrientation: 0,
          orientations: [
            {
              label: "BYPASS",
              phaseShift: 0,
              angle: Math.PI * 0.75,
              targetType: "dissipator",
              targetId: "BYPASS-4",
              path: [{ x: 560, y: 360 }, { x: 430, y: 490 }]
            },
            {
              label: "DIRECT +0°",
              phaseShift: 0,
              angle: -Math.PI / 2,
              targetType: "interference",
              targetId: "INT-1",
              slot: "south",
              path: [{ x: 560, y: 360 }, { x: 560, y: 165 }]
            },
            {
              label: "INVERT +180°",
              phaseShift: 180,
              angle: -0.78,
              targetType: "interference",
              targetId: "INT-1",
              slot: "south",
              path: [{ x: 560, y: 360 }, { x: 665, y: 262 }, { x: 560, y: 165 }]
            },
            {
              label: "TWIST +270°",
              phaseShift: 270,
              angle: -2.35,
              targetType: "interference",
              targetId: "INT-1",
              slot: "south",
              path: [{ x: 560, y: 360 }, { x: 455, y: 262 }, { x: 560, y: 165 }]
            }
          ]
        },
        {
          id: "S2",
          x: 430,
          y: 720,
          initialOrientation: 1,
          orientations: [
            {
              label: "SPORE VENT",
              phaseShift: 0,
              angle: 2.35,
              targetType: "spore",
              targetId: "SPORE-2",
              path: [{ x: 430, y: 720 }, { x: 362, y: 795 }, { x: 295, y: 870 }]
            },
            {
              label: "DIRECT +0°",
              phaseShift: 0,
              angle: 0.11,
              targetType: "interference",
              targetId: "INT-2",
              slot: "east",
              path: [{ x: 430, y: 720 }, { x: 780, y: 760 }]
            },
            {
              label: "COIL +90°",
              phaseShift: 90,
              angle: -0.45,
              targetType: "interference",
              targetId: "INT-2",
              slot: "east",
              path: [{ x: 430, y: 720 }, { x: 615, y: 635 }, { x: 780, y: 760 }]
            },
            {
              label: "INVERT +180°",
              phaseShift: 180,
              angle: 0.68,
              targetType: "interference",
              targetId: "INT-2",
              slot: "east",
              path: [{ x: 430, y: 720 }, { x: 605, y: 845 }, { x: 780, y: 760 }]
            }
          ]
        },
        {
          id: "S3",
          x: 1050,
          y: 230,
          initialOrientation: 1,
          orientations: [
            {
              label: "SPORE VENT",
              phaseShift: 0,
              angle: 0.36,
              targetType: "spore",
              targetId: "SPORE-3",
              path: [{ x: 1050, y: 230 }, { x: 1162, y: 272 }, { x: 1275, y: 315 }]
            },
            {
              label: "COIL +90°",
              phaseShift: 90,
              angle: 2.15,
              targetType: "interference",
              targetId: "INT-3",
              slot: "west",
              path: [{ x: 1050, y: 230 }, { x: 960, y: 365 }, { x: 1100, y: 480 }]
            },
            {
              label: "INVERT +180°",
              phaseShift: 180,
              angle: 0.96,
              targetType: "interference",
              targetId: "INT-3",
              slot: "west",
              path: [{ x: 1050, y: 230 }, { x: 1175, y: 345 }, { x: 1100, y: 480 }]
            },
            {
              label: "TWIST +270°",
              phaseShift: 270,
              angle: 1.38,
              targetType: "interference",
              targetId: "INT-3",
              slot: "west",
              path: [{ x: 1050, y: 230 }, { x: 1100, y: 480 }]
            }
          ]
        }
      ],
      interferencePoints: [
        { id: "INT-1", x: 560, y: 165, radius: 30 },
        { id: "INT-2", x: 780, y: 760, radius: 30 },
        { id: "INT-3", x: 1100, y: 480, radius: 32 }
      ],
      sporeZones: [
        { id: "SPORE-1", x: 135, y: 270, radius: 38, label: "DORMANT SPORES" },
        { id: "SPORE-2", x: 290, y: 875, radius: 38, label: "DORMANT SPORES" },
        { id: "SPORE-3", x: 1280, y: 315, radius: 38, label: "DORMANT SPORES" }
      ],
      dissipators: [
        { id: "BYPASS-4", x: 430, y: 490, label: "VENT" }
      ],
      empZones: [
        { id: "EMP-Z1", x: 495, y: 540, radius: 38, cycle: 5.4, phaseOffset: 0.0 },
        { id: "EMP-Z2", x: 805, y: 198, radius: 38, cycle: 5.4, phaseOffset: 1.8 },
        { id: "EMP-Z3", x: 940, y: 620, radius: 38, cycle: 5.4, phaseOffset: 3.4 }
      ],
      mushrooms: [
        { x: 95, y: 615, size: 1.2, hue: "cyan" },
        { x: 350, y: 115, size: 1.0, hue: "emerald" },
        { x: 690, y: 95, size: 1.2, hue: "violet" },
        { x: 720, y: 540, size: 1.1, hue: "cyan" },
        { x: 920, y: 865, size: 1.25, hue: "emerald" },
        { x: 1270, y: 810, size: 1.1, hue: "cyan" },
        { x: 1470, y: 440, size: 1.0, hue: "violet" },
        { x: 895, y: 345, size: 0.95, hue: "cyan" },
        { x: 215, y: 390, size: 0.9, hue: "emerald" }
      ]
    }
  };

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return { x: ax, y: ay, distSq: (px - ax) ** 2 + (py - ay) ** 2 };
    let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const distSq = (px - cx) ** 2 + (py - cy) ** 2;
    return { x: cx, y: cy, distSq };
  }

  function validateLevelConfig(cfg) {
    if (!cfg || !cfg.start || !cfg.exit) {
      throw new Error(`Invalid level config: missing start/exit for level ${cfg && cfg.id}`);
    }
    if (!Array.isArray(cfg.chambers) || !Array.isArray(cfg.corridors) || !Array.isArray(cfg.switches)) {
      throw new Error(`Invalid level config arrays for level ${cfg.id}`);
    }
    return cfg;
  }

  function getLevelIds() {
    return Object.keys(LEVEL_CONFIGS).map(Number).sort((a, b) => a - b);
  }

  function getLevelConfig(levelNumber) {
    const cfg = LEVEL_CONFIGS[levelNumber] || LEVEL_CONFIGS[1];
    return validateLevelConfig(cfg);
  }

  class Level {
    constructor(levelNumber) {
      this.config = getLevelConfig(levelNumber);
      this.id = this.config.id;
      this.name = this.config.name;
      this.subtitle = this.config.subtitle;
      this.worldWidth = this.config.worldWidth;
      this.worldHeight = this.config.worldHeight;
      this.exitOpen = false;
      this.exitAnim = 0;
      this.roots = this._generateRoots();
      this._bgCache = { normal: null, illuminated: null };
    }

    getChamberById(id) {
      return this.config.chambers.find((c) => c.id === id) || null;
    }

    getMetadata() {
      return {
        id: this.id,
        name: this.name,
        hasEMP: Boolean(this.config.hasEMP),
        switchCount: this.config.switches.length,
        interferenceCount: this.config.interferencePoints.length,
        sporeZoneCount: this.config.sporeZones.length
      };
    }

    _generateRoots() {
      const roots = [];
      const seedCount = this.id === 1 ? 26 : 44;
      for (let i = 0; i < seedCount; i++) {
        const x1 = ((i * 197) % (this.worldWidth - 80)) + 40;
        const y1 = ((i * 313) % (this.worldHeight - 80)) + 40;
        const angle = (i * 1.7) % (Math.PI * 2);
        const len = 70 + (i % 5) * 28;
        roots.push({
          x1,
          y1,
          cx: x1 + Math.cos(angle + 0.5) * len * 0.55,
          cy: y1 + Math.sin(angle + 0.5) * len * 0.55,
          x2: x1 + Math.cos(angle) * len,
          y2: y1 + Math.sin(angle) * len,
          width: 1.5 + (i % 3) * 0.9
        });
      }
      return roots;
    }

    isPointWalkable(x, y, margin = 12) {
      for (const c of this.config.chambers) {
        const r = Math.max(4, c.r - margin);
        const dx = x - c.x;
        const dy = y - c.y;
        if (dx * dx + dy * dy <= r * r) return true;
      }
      for (const seg of this.config.corridors) {
        const hw = Math.max(4, seg.halfWidth - margin);
        const cp = closestPointOnSegment(x, y, seg.ax, seg.ay, seg.bx, seg.by);
        if (cp.distSq <= hw * hw) return true;
      }
      return false;
    }

    /**
     * Resolves player position smoothly against the union of walkable chambers and corridors.
     */
    constrainPoint(x, y, margin = 14) {
      if (this.isPointWalkable(x, y, margin)) {
        return { x, y, collided: false };
      }
      let bestX = x;
      let bestY = y;
      let bestDistSq = Infinity;

      for (const c of this.config.chambers) {
        const r = Math.max(4, c.r - margin);
        const dx = x - c.x;
        const dy = y - c.y;
        const d = Math.hypot(dx, dy);
        const nx = d > 1e-6 ? dx / d : 1;
        const ny = d > 1e-6 ? dy / d : 0;
        const px = c.x + nx * r;
        const py = c.y + ny * r;
        const dSq = (x - px) ** 2 + (y - py) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestX = px;
          bestY = py;
        }
      }

      for (const seg of this.config.corridors) {
        const hw = Math.max(4, seg.halfWidth - margin);
        const cp = closestPointOnSegment(x, y, seg.ax, seg.ay, seg.bx, seg.by);
        const dx = x - cp.x;
        const dy = y - cp.y;
        const d = Math.hypot(dx, dy);
        const nx = d > 1e-6 ? dx / d : 0;
        const ny = d > 1e-6 ? dy / d : 1;
        const px = cp.x + nx * hw;
        const py = cp.y + ny * hw;
        const dSq = (x - px) ** 2 + (y - py) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestX = px;
          bestY = py;
        }
      }

      bestX = Math.max(margin, Math.min(this.worldWidth - margin, bestX));
      bestY = Math.max(margin, Math.min(this.worldHeight - margin, bestY));
      return { x: bestX, y: bestY, collided: true };
    }

    getActiveEMPZones(time) {
      return this.config.empZones.map((zone) => {
        const t = (time + zone.phaseOffset) % zone.cycle;
        const activeStart = zone.cycle - 1.8;
        const warnStart = activeStart - 1.2;
        const state = t >= activeStart ? "active" : (t >= warnStart ? "charging" : "dormant");
        const progress = state === "active"
          ? (t - activeStart) / 1.8
          : (state === "charging" ? (t - warnStart) / 1.2 : t / warnStart);
        return { ...zone, state, progress };
      });
    }

    update(dt) {
      if (this.exitOpen) {
        this.exitAnim = Math.min(1, this.exitAnim + dt * 1.6);
      } else {
        this.exitAnim = Math.max(0, this.exitAnim - dt * 2.4);
      }
    }

    _getStaticTerrainCanvas(networkIlluminated) {
      if (typeof document === "undefined") return null;
      const key = networkIlluminated ? "illuminated" : "normal";
      if (this._bgCache[key]) return this._bgCache[key];

      const offscreen = document.createElement("canvas");
      offscreen.width = this.worldWidth;
      offscreen.height = this.worldHeight;
      const octx = offscreen.getContext("2d");
      if (!octx) return null;

      this._drawStaticTerrain(octx, networkIlluminated);
      this._bgCache[key] = offscreen;
      return offscreen;
    }

    _drawStaticTerrain(ctx, networkIlluminated) {
      // Deep cavern radial backdrop
      const grad = ctx.createRadialGradient(
        this.worldWidth * 0.5,
        this.worldHeight * 0.45,
        80,
        this.worldWidth * 0.5,
        this.worldHeight * 0.5,
        Math.max(this.worldWidth, this.worldHeight) * 0.75
      );
      grad.addColorStop(0, networkIlluminated ? "#082735" : "#071824");
      grad.addColorStop(0.65, "#040d16");
      grad.addColorStop(1, "#02060b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.worldWidth, this.worldHeight);

      // Static root stems
      ctx.save();
      ctx.strokeStyle = networkIlluminated ? "rgba(16, 200, 148, 0.34)" : "rgba(18, 56, 72, 0.45)";
      for (const root of this.roots) {
        ctx.lineWidth = root.width;
        ctx.beginPath();
        ctx.moveTo(root.x1, root.y1);
        ctx.quadraticCurveTo(root.cx, root.cy, root.x2, root.y2);
        ctx.stroke();
      }
      ctx.restore();

      // Walkable fungal outer aura + floor + inner edge
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (const seg of this.config.corridors) {
        ctx.strokeStyle = networkIlluminated ? "rgba(16, 255, 176, 0.28)" : "rgba(0, 200, 255, 0.22)";
        ctx.lineWidth = seg.halfWidth * 2 + 12;
        ctx.beginPath();
        ctx.moveTo(seg.ax, seg.ay);
        ctx.lineTo(seg.bx, seg.by);
        ctx.stroke();
      }
      for (const c of this.config.chambers) {
        ctx.fillStyle = networkIlluminated ? "rgba(16, 255, 176, 0.26)" : "rgba(0, 200, 255, 0.2)";
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r + 6, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const seg of this.config.corridors) {
        ctx.strokeStyle = "#0a2232";
        ctx.lineWidth = seg.halfWidth * 2;
        ctx.beginPath();
        ctx.moveTo(seg.ax, seg.ay);
        ctx.lineTo(seg.bx, seg.by);
        ctx.stroke();
      }
      for (const c of this.config.chambers) {
        ctx.fillStyle = "#0b2435";
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const seg of this.config.corridors) {
        ctx.strokeStyle = networkIlluminated ? "rgba(16, 255, 176, 0.35)" : "rgba(0, 229, 255, 0.26)";
        ctx.lineWidth = 2;
        const dx = seg.bx - seg.ax;
        const dy = seg.by - seg.ay;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * (seg.halfWidth - 4);
        const ny = (dx / len) * (seg.halfWidth - 4);
        ctx.beginPath();
        ctx.moveTo(seg.ax + nx, seg.ay + ny);
        ctx.lineTo(seg.bx + nx, seg.by + ny);
        ctx.moveTo(seg.ax - nx, seg.ay - ny);
        ctx.lineTo(seg.bx - nx, seg.by - ny);
        ctx.stroke();
      }

      for (const c of this.config.chambers) {
        ctx.strokeStyle = networkIlluminated ? "rgba(16, 255, 176, 0.22)" : "rgba(0, 229, 255, 0.16)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r - 6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = networkIlluminated ? "rgba(16, 255, 176, 0.1)" : "rgba(0, 229, 255, 0.08)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r * 0.55, 0, Math.PI * 2);
        ctx.stroke();

        if (c.label) {
          ctx.fillStyle = networkIlluminated ? "rgba(16, 255, 176, 0.36)" : "rgba(128, 212, 232, 0.28)";
          ctx.font = "bold 9px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillText(c.label, c.x, c.y + c.r - 14);
        }
      }
      ctx.restore();
    }

    renderBackground(ctx, time, networkIlluminated) {
      const cached = this._getStaticTerrainCanvas(networkIlluminated);
      if (cached) {
        ctx.drawImage(cached, 0, 0);
      } else {
        this._drawStaticTerrain(ctx, networkIlluminated);
      }

      // Dynamic bioluminescent root tip pulses
      ctx.save();
      for (let i = 0; i < this.roots.length; i++) {
        const root = this.roots[i];
        const nodePulse = 0.25 + 0.2 * Math.sin(time * 2.1 + i * 0.9);
        ctx.fillStyle = networkIlluminated
          ? `rgba(16, 255, 176, ${nodePulse + 0.22})`
          : `rgba(0, 200, 255, ${nodePulse})`;
        ctx.beginPath();
        ctx.arc(root.x2, root.y2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Bioluminescent mushrooms
      this._renderMushrooms(ctx, time);

      // Dissipator vents
      for (let i = 0; i < this.config.dissipators.length; i++) {
        const d = this.config.dissipators[i];
        const ventPulse = 0.5 + 0.5 * Math.sin(time * 3 + i);
        ctx.save();
        ctx.strokeStyle = `rgba(100, 175, 200, ${0.2 + ventPulse * 0.25})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 19 + ventPulse * 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "rgba(100, 175, 200, 0.55)";
        ctx.fillStyle = "rgba(10, 34, 48, 0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#77b8cc";
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(d.label, d.x, d.y + 3);
        ctx.restore();
      }
    }

    _renderMushrooms(ctx, time) {
      const palette = {
        cyan: { cap: "#00d8ff", glow: "rgba(0, 216, 255, 0.35)", spot: "#b8f7ff" },
        emerald: { cap: "#10ffb0", glow: "rgba(16, 255, 176, 0.32)", spot: "#cbffed" },
        violet: { cap: "#a855f7", glow: "rgba(168, 85, 247, 0.32)", spot: "#ead2ff" }
      };

      for (let i = 0; i < this.config.mushrooms.length; i++) {
        const m = this.config.mushrooms[i];
        const pal = palette[m.hue] || palette.cyan;
        const pulse = 0.82 + 0.18 * Math.sin(time * 2.2 + i * 1.3);
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.scale(m.size, m.size);

        // Ambient glow halo
        const halo = ctx.createRadialGradient(0, -6, 2, 0, -6, 36 * pulse);
        halo.addColorStop(0, pal.glow);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, -6, 36 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Main mushroom stem
        ctx.fillStyle = "rgba(180, 235, 245, 0.55)";
        ctx.beginPath();
        ctx.roundRect(-3.5, -6, 7, 16, 3);
        ctx.fill();

        // Cap
        ctx.fillStyle = pal.cap;
        ctx.shadowBlur = 12;
        ctx.shadowColor = pal.cap;
        ctx.beginPath();
        ctx.ellipse(0, -8, 15, 9, 0, Math.PI, 0, false);
        ctx.quadraticCurveTo(15, -3, 0, -4);
        ctx.quadraticCurveTo(-15, -3, -15, -8);
        ctx.fill();

        // Spots
        ctx.shadowBlur = 0;
        ctx.fillStyle = pal.spot;
        ctx.beginPath();
        ctx.arc(-6, -10, 2, 0, Math.PI * 2);
        ctx.arc(4, -12, 1.8, 0, Math.PI * 2);
        ctx.arc(8, -8, 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Small sibling mushroom
        ctx.fillStyle = "rgba(180, 235, 245, 0.45)";
        ctx.fillRect(12, 1, 3.5, 9);
        ctx.fillStyle = pal.cap;
        ctx.beginPath();
        ctx.arc(13.8, 1, 6.5, Math.PI, 0);
        ctx.fill();

        ctx.restore();
      }
    }

    renderHazardsAndNodes(ctx, time, waveState) {
      // 1. Dormant Spore Dead-Ends
      for (const sp of this.config.sporeZones) {
        const energized = waveState && waveState.energizedSpores.has(sp.id);
        const pulse = 1 + (energized ? 0.14 : 0.07) * Math.sin(time * (energized ? 6 : 3));
        const r = sp.radius * pulse;

        ctx.save();
        const grad = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, r + 14);
        grad.addColorStop(0, energized ? "rgba(186, 85, 255, 0.85)" : "rgba(147, 51, 234, 0.65)");
        grad.addColorStop(0.55, energized ? "rgba(16, 255, 136, 0.48)" : "rgba(34, 197, 94, 0.34)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r + 14, 0, Math.PI * 2);
        ctx.fill();

        // Hazard boundary ring
        ctx.strokeStyle = energized ? "rgba(255, 90, 160, 0.9)" : "rgba(192, 132, 252, 0.65)";
        ctx.lineWidth = energized ? 2.5 : 1.8;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius, time * 0.7, time * 0.7 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Orbiting spore globes
        for (let k = 0; k < 5; k++) {
          const ang = time * (1.2 + k * 0.15) + (k * Math.PI * 2) / 5;
          const dist = sp.radius * (0.35 + (k % 2) * 0.25);
          ctx.fillStyle = k % 2 === 0 ? "#c084fc" : "#4ade80";
          ctx.beginPath();
          ctx.arc(sp.x + Math.cos(ang) * dist, sp.y + Math.sin(ang) * dist, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = "#f5d0fe";
        ctx.font = "bold 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("☠ SPORE HAZARD", sp.x, sp.y + sp.radius + 14);
        ctx.restore();
      }

      // 2. EMP Pulse Zones (Level 2)
      const empZones = this.getActiveEMPZones(time);
      for (const ez of empZones) {
        ctx.save();
        const isActive = ez.state === "active";
        const isCharging = ez.state === "charging";
        const color = isActive ? "#e879f9" : (isCharging ? "#a855f7" : "#6366f1");

        const grad = ctx.createRadialGradient(ez.x, ez.y, 4, ez.x, ez.y, ez.radius + 8);
        grad.addColorStop(0, isActive ? "rgba(232, 121, 249, 0.55)" : "rgba(139, 92, 246, 0.2)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ez.x, ez.y, ez.radius + 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = color;
        ctx.lineWidth = isActive ? 3 : 1.6;
        ctx.beginPath();
        ctx.arc(ez.x, ez.y, ez.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Charging / active ring
        if (isCharging || isActive) {
          ctx.strokeStyle = isActive ? "#ff77e9" : "#c084fc";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ez.x, ez.y, ez.radius * (isActive ? 0.65 + 0.35 * Math.sin(time * 24) : ez.progress), 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = isActive ? "#ffd6fa" : "#cbb2ff";
        ctx.font = "bold 9.5px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(isActive ? "⚡ EMP ACTIVE" : (isCharging ? "⚡ CHARGING" : "⚡ EMP ZONE"), ez.x, ez.y + ez.radius + 13);
        ctx.restore();
      }

      // 3. Wave Sources
      for (const src of this.config.sources) {
        ctx.save();
        const pulse = 1 + 0.1 * Math.sin(time * 4);
        const grad = ctx.createRadialGradient(src.x, src.y, 3, src.x, src.y, 30 * pulse);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.35, "#00e5ff");
        grad.addColorStop(1, "rgba(0, 229, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(src.x, src.y, 30 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#08293b";
        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(src.x, src.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#d9fbff";
        ctx.font = "bold 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${src.id}`, src.x, src.y - 22);
        ctx.fillStyle = "#80ffea";
        ctx.fillText(`${src.phase}°`, src.x, src.y + 3.5);
        ctx.restore();
      }

      // 4. Interference Cancellation Points
      for (const node of this.config.interferencePoints) {
        const info = waveState ? waveState.interferenceStatus[node.id] : null;
        const stabilized = info && info.stabilized;
        const aligned = info && info.aligned;
        const clashing = info && info.clashing;

        ctx.save();
        let ringColor = "#00b4d8";
        if (stabilized) ringColor = "#10ffb0";
        else if (aligned) ringColor = "#38f8d4";
        else if (clashing) ringColor = "#ff3e6c";

        const pulse = 1 + 0.08 * Math.sin(time * (clashing ? 11 : 3.5));
        const halo = ctx.createRadialGradient(node.x, node.y, 4, node.x, node.y, node.radius * 1.45 * pulse);
        halo.addColorStop(0, stabilized ? "rgba(16, 255, 176, 0.55)" : (clashing ? "rgba(255, 62, 108, 0.48)" : "rgba(0, 212, 255, 0.32)"));
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius * 1.45 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 3;
        ctx.shadowBlur = 14;
        ctx.shadowColor = ringColor;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Inner rotating interferometer ring
        ctx.shadowBlur = 0;
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius - 8, time * (stabilized ? 1.2 : -2.2), time * (stabilized ? 1.2 : -2.2) + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Dual-phase interference arc preview when 2 waves arrive
        if (info && info.phases.length >= 2) {
          const arcR = node.radius + 7;
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = aligned ? "rgba(16, 255, 176, 0.78)" : "rgba(255, 62, 108, 0.78)";
          const spin = time * (aligned ? 1.4 : -3.2);
          ctx.beginPath();
          ctx.arc(node.x, node.y, arcR, spin, spin + Math.PI * 0.45);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(node.x, node.y, arcR, spin + Math.PI, spin + Math.PI * 1.45);
          ctx.stroke();
        }

        // Status label & incoming phases
        ctx.fillStyle = "#e6fbff";
        ctx.font = "bold 11px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(node.id, node.x, node.y - node.radius - 12);

        if (info && info.phases.length > 0) {
          const phaseText = info.phases.map((p) => `${p}°`).join(" vs ");
          ctx.fillStyle = aligned ? "#80ffdb" : (clashing ? "#ff9bb5" : "#bae6fd");
          ctx.font = "bold 10px Consolas, monospace";
          ctx.fillText(phaseText, node.x, node.y + 4);
        } else {
          ctx.fillStyle = "#7fb3c8";
          ctx.font = "10px Consolas, monospace";
          ctx.fillText("NO WAVE", node.x, node.y + 4);
        }

        const statusSub = stabilized
          ? "✓ STABILIZED"
          : (aligned
            ? "SYNCED (PRESS SPACE)"
            : (clashing ? `✕ CLASH (Δ${info.phaseDelta}°)` : "AWAITING 2 WAVES"));
        ctx.fillStyle = stabilized ? "#10ffb0" : (aligned ? "#7affdc" : (clashing ? "#ff7a99" : "#90c2d4"));
        ctx.font = "bold 9.5px Segoe UI, sans-serif";
        ctx.fillText(statusSub, node.x, node.y + node.radius + 15);
        ctx.restore();
      }

      // 5. Exit Portal (smoothly animated via this.exitAnim)
      const ex = this.config.exit;
      ctx.save();
      const open = this.exitOpen;
      const anim = this.exitAnim;
      const r = ex.radius + anim * 2;
      const portalColor = open ? "#10ffb0" : "#4e6d7d";

      if (anim > 0.02) {
        const swirlRadius = r + 24 * anim;
        const swirl = ctx.createRadialGradient(ex.x, ex.y, 4, ex.x, ex.y, swirlRadius);
        swirl.addColorStop(0, `rgba(255, 255, 255, ${0.95 * anim})`);
        swirl.addColorStop(0.35, `rgba(16, 255, 176, ${0.72 * anim})`);
        swirl.addColorStop(0.7, `rgba(0, 212, 255, ${0.35 * anim})`);
        swirl.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = swirl;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, swirlRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = portalColor;
      ctx.lineWidth = 2 + anim * 1.5;
      ctx.shadowBlur = 18 * anim;
      ctx.shadowColor = "#10ffb0";
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating portal blades accelerated by exitAnim
      for (let i = 0; i < 4; i++) {
        const a = (anim > 0.01 ? time * (0.6 + 1.9 * anim) : 0.4) + (i * Math.PI) / 2;
        ctx.strokeStyle = anim > 0.4 ? "#a7ffea" : "#405b69";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, r * (0.55 + 0.1 * anim), a, a + 0.8);
        ctx.stroke();
      }

      ctx.shadowBlur = 0;
      ctx.fillStyle = open ? "#caffeb" : "#89aab8";
      ctx.font = "bold 10.5px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(open ? "EXIT OPEN" : "EXIT LOCKED", ex.x, ex.y + r + 16);
      ctx.restore();
    }
  }

  global.LEVEL_CONFIGS = LEVEL_CONFIGS;
  global.getLevelIds = getLevelIds;
  global.getLevelConfig = getLevelConfig;
  global.Level = Level;
})(window);
