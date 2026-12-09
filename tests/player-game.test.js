const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadGameModules() {
  const windowObj = {
    Math,
    matchMedia: () => ({ matches: false })
  };
  const context = vm.createContext({
    window: windowObj,
    Math,
    console,
    setTimeout,
    clearTimeout
  });
  context.global = context;

  for (const file of ["js/level.js", "js/player.js"]) {
    const code = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    vm.runInContext(code, context, { filename: file });
  }
  return windowObj;
}

test("Level configurations validate and start/exit positions are walkable", () => {
  const g = loadGameModules();
  assert.deepEqual(Array.from(g.getLevelIds()), [1, 2]);

  for (const id of g.getLevelIds()) {
    const level = new g.Level(id);
    const meta = level.getMetadata();
    assert.equal(meta.id, id);
    assert.ok(level.isPointWalkable(level.config.start.x, level.config.start.y, 14));
    assert.ok(level.isPointWalkable(level.config.exit.x, level.config.exit.y, 14));
  }
});

test("Level.constrainPoint keeps out-of-bounds coordinates inside walkable limits", () => {
  const g = loadGameModules();
  const level = new g.Level(1);
  const res = level.constrainPoint(50, 50, 14);
  assert.equal(res.collided, true);
  assert.ok(res.x >= 14 && res.x <= level.worldWidth - 14);
  assert.ok(res.y >= 14 && res.y <= level.worldHeight - 14);
});

test("Player diagonal movement stays normalized and collides smoothly", () => {
  const g = loadGameModules();
  const level = new g.Level(1);
  const player = new g.Player(level.config.start.x, level.config.start.y);

  const keys = { KeyD: true, KeyS: true };
  for (let i = 0; i < 20; i++) {
    player.update(0.016, keys, level, true);
  }
  const spd = Math.hypot(player.vx, player.vy);
  assert.ok(spd <= player.speed + 0.01, `Expected speed <= ${player.speed}, got ${spd}`);
  assert.ok(level.isPointWalkable(player.x, player.y, player.radius));
});

test("Player safe-point recovery and invulnerability window behave correctly", () => {
  const g = loadGameModules();
  const level = new g.Level(1);
  const player = new g.Player(level.config.start.x, level.config.start.y);

  // Move right along corridor while safe
  for (let i = 0; i < 25; i++) {
    player.update(0.02, { KeyD: true }, level, true);
  }
  const recordedSafeX = player.safeX;
  assert.ok(recordedSafeX > level.config.start.x);

  // Move into unsafe area and take spore damage with safe reset
  player.update(0.02, { KeyD: true }, level, false);
  const hit1 = player.takeDamage(20, true);
  assert.equal(hit1, true);
  assert.equal(player.energy, 80);
  assert.equal(player.x, recordedSafeX);
  assert.equal(player.vx, 0);
  assert.equal(player.vy, 0);

  // Immediate second hit should be blocked by invulnerability window
  const hit2 = player.takeDamage(20, true);
  assert.equal(hit2, false);
  assert.equal(player.energy, 80);
});

test("Level 2 EMP floor zones cycle through dormant, charging, and active states", () => {
  const g = loadGameModules();
  const level2 = new g.Level(2);
  const statesSeen = new Set();

  for (let t = 0; t < 6; t += 0.3) {
    const zones = level2.getActiveEMPZones(t);
    assert.equal(zones.length, 3);
    statesSeen.add(zones[0].state);
  }
  assert.ok(statesSeen.has("dormant"));
  assert.ok(statesSeen.has("charging"));
  assert.ok(statesSeen.has("active"));
});
