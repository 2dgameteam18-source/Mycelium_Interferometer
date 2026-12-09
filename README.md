# MYCELIUM INTERFEROMETER

A 2D top-down bioluminescent action-puzzle game built with pure HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, and Web Audio API.

## Story & Objective

Deep inside an underground fungal grove, destructive wave interference threatens to collapse the glowing hyphae network. Playing as a small bioluminescent explorer, you must navigate the subterranean pathways, rotate crystalline wave-splitter switches, synchronize opposing waves into **180° anti-phase opposition**, activate the interferometer, avoid dormant spore dead-ends, manage periodic EMP pulses, and escape through the exit portal.

## Levels

1. **Level 1 — The Awakening Network**: Tutorial fungal chamber with 2 wave-splitter switches (`S1`, `S2`), 2 energy sources, 1 interference point (`INT-1`), and 1 dormant spore dead-end.
2. **Level 2 — The EMP Collapse**: Expanded subterranean cavern with 4 wave-splitter switches (`S1`–`S4`), 3 energy sources, 3 interference cancellation points (`INT-1`–`INT-3`), 3 dormant spore dead-ends, periodic EMP pulses that lock the most recently used switch, and timed EMP pulse floor zones.

## Controls

| Key | Action |
|---|---|
| `W` / `Arrow Up` | Move Up |
| `S` / `Arrow Down` | Move Down |
| `A` / `Arrow Left` | Move Left |
| `D` / `Arrow Right` | Move Right |
| `E` | Rotate nearby Wave-Splitter Switch |
| `SPACE` | Activate Interferometer |
| `ESC` | Pause / Resume Game |

## Project Structure

```text
mycelium-interferometer/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── player.js
│   ├── level.js
│   ├── waveSystem.js
│   ├── switchSystem.js
│   ├── effects.js
│   └── gameUI.js
└── README.md
```

## Running the Game

Open `index.html` directly in any modern desktop browser (Chrome, Edge, Firefox), or serve the folder with any static HTTP server.
