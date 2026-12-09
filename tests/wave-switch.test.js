const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadWaveModules() {
  const windowObj = {
    Math,
    matchMedia: () => ({ matches: false })
  };
  const context = vm.createContext({
    window: windowObj,
    Math,
    console,
    Set,
    WeakMap,
    Map,
    Object
  });
  context.global = context;

  for (const file of ["js/level.js", "js/switchSystem.js", "js/waveSystem.js"]) {
    const code = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    vm.runInContext(code, context, { filename: file });
  }
  return windowObj;
}

test("WaveMath normalizes phases and identifies 180-degree anti-phase pairs", () => {
  const g = loadWaveModules();
  assert.equal(g.WaveMath.normalizePhase(-90), 270);
  assert.equal(g.WaveMath.normalizePhase(450), 90);
  assert.equal(g.WaveMath.getPhaseDifference(0, 180), 180);
  assert.equal(g.WaveMath.getPhaseDifference(90, 270), 180);
  assert.equal(g.WaveMath.getPhaseDifference(270, 0), 90);
  assert.equal(g.WaveMath.isAntiPhase(0, 180), true);
  assert.equal(g.WaveMath.isAntiPhase(90, 270), true);
  assert.equal(g.WaveMath.isAntiPhase(90, 90), false);
});

test("SwitchSystem cycles orientations, debounces, locks on EMP, and unlocks on timer", () => {
  const g = loadWaveModules();
  const level = new g.Level(1);
  const swSys = new g.SwitchSystem(level.config.switches);
  const s1 = swSys.getById("S1");

  const first = swSys.interactNear(s1.x, s1.y);
  assert.equal(first.ok, true);
  assert.equal(swSys.lastUsedSwitchId, "S1");
  assert.equal(s1.orientationIndex, 1);

  // Immediate call within debounce window is ignored
  const debounced = swSys.interactNear(s1.x, s1.y);
  assert.equal(debounced.ok, false);
  assert.equal(debounced.reason, "cooldown");

  // Advance cooldown and lock via EMP
  swSys.update(0.2);
  const locked = swSys.lockMostRecentSwitch(5.0);
  assert.equal(locked.id, "S1");

  const blocked = swSys.interactNear(s1.x, s1.y);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "locked");

  // Unlock after timer elapses
  const unlocked = swSys.update(5.1);
  assert.equal(unlocked.length, 1);
  assert.equal(unlocked[0].id, "S1");
});

test("Level 1 wave propagation solves INT-1 when S1 and S2 are aligned to 180° opposition", () => {
  const g = loadWaveModules();
  const level = new g.Level(1);
  const swSys = new g.SwitchSystem(level.config.switches);
  const waveSys = new g.WaveSystem();

  // Initial state should fail activation and energize SPORE-1
  const initialRes = waveSys.activateInterferometer(level, swSys);
  assert.equal(initialRes.success, false);
  assert.equal(waveSys.energizedSpores.has("SPORE-1"), true);
  assert.equal(level.exitOpen, false);

  // Rotate S1 -> index 1 (DIRECT +0°), S2 -> index 1 (INVERT +180°)
  swSys.getById("S1").orientationIndex = 1;
  swSys.getById("S2").orientationIndex = 1;

  const solved = waveSys.activateInterferometer(level, swSys);
  assert.equal(solved.success, true);
  assert.equal(level.exitOpen, true);
  assert.equal(waveSys.getStats(level).percent, 100);
});

test("Level 2 wave propagation harmonizes INT-1, INT-2, and INT-3 and opens exit portal", () => {
  const g = loadWaveModules();
  const level = new g.Level(2);
  const swSys = new g.SwitchSystem(level.config.switches);
  const waveSys = new g.WaveSystem();

  // S1 -> RELAY +0° (index 1) -> S4 -> INVERT +180° (index 2) balances INT-1 (0° vs 180°)
  // S2 (90° in) -> INVERT +180° (index 3) -> 270° balances INT-2 (90° vs 270°)
  // S3 (180° in) -> INVERT +180° (index 2) -> 0° balances INT-3 (180° vs 0°)
  swSys.getById("S1").orientationIndex = 1;
  swSys.getById("S4").orientationIndex = 2;
  swSys.getById("S2").orientationIndex = 3;
  swSys.getById("S3").orientationIndex = 2;

  const res = waveSys.activateInterferometer(level, swSys);
  assert.equal(res.success, true);
  assert.equal(level.exitOpen, true);
  assert.equal(waveSys.getNodeSummary("INT-1").phaseDelta, 180);
  assert.equal(waveSys.getNodeSummary("INT-2").phaseDelta, 180);
  assert.equal(waveSys.getNodeSummary("INT-3").phaseDelta, 180);
  assert.equal(waveSys.getStats(level).stabilizedCount, 3);
});
