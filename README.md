# MYCELIUM INTERFEROMETER

A 2D top-down bioluminescent action-puzzle game built with pure HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, and the Web Audio API.

## Story & Objective

Deep inside an underground fungal grove, destructive wave interference threatens to collapse the glowing hyphae network. Playing as a bioluminescent explorer, you navigate subterranean pathways, rotate crystalline wave-splitter switches, synchronize opposing waves into **180° anti-phase opposition**, activate the interferometer, avoid dormant spore dead-ends, manage periodic EMP pulses, and escape through the exit portal.

## Gameplay Mechanics

- **Wave Propagation & Interference**: Energy waves travel from sources through rotatable wave-splitter switches (`+0°`, `+90°`, `+180°`, `+270°`) to Interference Nodes (`INT-*`). Two opposing waves arriving with an exact `180°` phase difference cancel destructive ripples; triggering the interferometer (`SPACE`) with mismatched or missing waves causes a damaging destructive ripple (`-15` Bio-Energy).
- **Dormant Spore Hazards**: Entering a toxic spore dead-end drains `20` Bio-Energy and returns the explorer to the last recorded safe ground position.
- **EMP Pulses & Surge Zones (Level 2)**: Periodic EMP pulses surge across the cavern every `14s`, warning `3s` in advance and temporarily locking the most recently rotated switch for `7s`. Timed EMP floor zones cycle through dormant, charging, and active states.
- **Harmonic Rating**: Completing sectors awards a Harmonic Rating (`S` through `C`) based on remaining Bio-Energy and destructive ripples triggered.

## Levels

1. **Level 1 — The Awakening Network**: Introductory chamber with 2 wave-splitter switches (`S1`, `S2`), 2 energy sources, 1 interference point (`INT-1`), and 1 dormant spore dead-end.
2. **Level 2 — The EMP Collapse**: Expanded subterranean cavern with 4 wave-splitter switches (`S1`–`S4`), 3 energy sources, 3 interference cancellation points (`INT-1`–`INT-3`), 3 dormant spore dead-ends, periodic EMP switch locks, timed EMP pulse floor zones, and a live Cavern Radar minimap.

## Controls

### Desktop Keyboard
| Key | Action |
|---|---|
| `W` / `Arrow Up` | Move Up |
| `S` / `Arrow Down` | Move Down |
| `A` / `Arrow Left` | Move Left |
| `D` / `Arrow Right` | Move Right |
| `E` | Rotate nearby Wave-Splitter Switch |
| `SPACE` | Activate Interferometer |
| `ESC` / `P` | Pause / Resume Game |
| `R` | Restart Current Level |
| `M` | Toggle Sound |
| `ENTER` | Continue / Retry on completion & game-over screens |

### Mobile / Touch
On touch and narrow viewports, an on-screen directional D-pad and `ROTATE` / `ACTIVATE` buttons appear automatically.

## Project Structure

```text
Mycelium Interferometer/
├── index.html               # Semantic HTML5 shell, HUD, and accessible modal overlays
├── css/
│   └── style.css            # Tokenized bioluminescent theme, HUD, modals, responsive & touch styles
├── js/
│   ├── main.js              # Game loop, state machine, camera, hazards, EMP, and minimap
│   ├── player.js            # Explorer movement physics, wall sliding, safe ground, and animations
│   ├── level.js             # Level definitions, walkable math, offscreen terrain cache, and rendering
│   ├── waveSystem.js        # Hyphae graph propagation, phase math, cached polyline wave rendering
│   ├── switchSystem.js      # Switch rotation, proximity detection, and EMP lock timers
│   ├── effects.js           # Web Audio synthesizer and particle/shockwave/shake manager
│   └── gameUI.js            # HUD diffing, screen transitions, focus management, and menu backdrop
├── tests/
│   ├── player-game.test.js  # Unit tests for level collision, player movement, and EMP zones
│   └── wave-switch.test.js  # Unit tests for switch locks, wave phase math, and level solutions
└── README.md
```

## Running the Game & Tests

### Play Locally
Open `index.html` directly in any modern browser (Chrome, Edge, Firefox), or serve the directory using a local static HTTP server.

### Run Automated Tests & Syntax Checks
Requires Node.js (v18+):

```bash
node --test tests/player-game.test.js tests/wave-switch.test.js
```

## Release Notes

- **v1.0.0**: Complete 2-sector campaign, deterministic 180° wave-interference solver, EMP lock & floor zone mechanics, Web Audio synthesizer, responsive touch controls, accessibility support, offscreen canvas & HUD optimizations, and automated Node.js test coverage.
