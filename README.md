# Pixel Quest — 2D Mini Adventure Game

A complete, playable **2D pixel-art platformer adventure game** built purely with **HTML5 Canvas, CSS3, and Vanilla JavaScript** — zero frameworks, zero build step, works offline and directly in the browser.

Guide the hero through **three handcrafted realms**, collect spinning gold coins, bounce off mushroom springs, ride moving platforms, stomp slimes and bats, dodge spikes and armored spiky beetles, and reach the finish flag!

---

## Game Features

- **Smooth 2D Platforming Physics** — Responsive acceleration/deceleration, fixed-timestep loop (`60 Hz`), **coyote time**, **jump buffering**, **variable jump height**, and axis-separated AABB collision detection.
- **Three Playable Levels with Increasing Difficulty**:
  1. **Level 1 · Emerald Meadow** — Bright sunny meadow with trees, flowers, gentle green slimes, a bounce mushroom, a ferry platform, and clear coin arcs.
  2. **Level 2 · Sunset Canyon** — Warm dusk mesas, vertical & horizontal moving platforms, purple slimes, swooping bats, spike pits, and a mid-level checkpoint flag.
  3. **Level 3 · Twilight Castle** — Starry twilight sky with castle spires, flickering torches, moving platforms over moats, armored **spiky beetles** (cannot be stomped!), fast bats, and the golden crown victory banner.
- **Enemies, Hazards & Interactions**:
  - Collectible animated coins (`+100` pts) with sparkle particles and floating score popups.
  - Stompable **Green/Purple Slimes** (`+200` pts) and **Bats** (`+250` pts).
  - Non-stompable **Spiky Beetles** and metallic spike traps.
  - Rideable horizontal and vertical **moving platforms**.
  - **Spring mushroom pads** for high aerial boosts.
  - **Mid-level checkpoint flags** in Levels 2 and 3.
- **Health / Lives & Scoring System**:
  - 3 lives (pixel hearts) with brief invulnerability blink and knockback on hit.
  - Persistent local **High Score** stored via `localStorage` (with safe fallback).
- **Complete UI Flow**:
  - Animated live-canvas **Main Menu** with `Play`, `Instructions`, and direct **Level Select** pills (`1 · Meadow`, `2 · Canyon`, `3 · Castle`).
  - **Pause / Resume**, **Restart Level**, **Level Complete** (`Next Level` / `Replay`), **Victory (Game Complete)**, and **Game Over** overlays.
- **Synthesized 8-Bit Sound Effects** — Web Audio API retro SFX for jumping, coins, stomps, springs, damage, checkpoints, pause, level clear, victory, and game over — with a persistent Mute toggle.
- **Desktop & Mobile Friendly** — Scales cleanly to fit any 16:9 viewport with crisp nearest-neighbor pixel rendering, plus responsive multi-touch on-screen controls (`◀`, `▶`, `JUMP`) on mobile/narrow screens.
- **Edge-Case & Testing Safety**:
  - Strict horizontal and upper world boundary clamping.
  - Automatic key release and auto-pause on browser tab switch / window blur.
  - Arrow keys and Spacebar prevent accidental page scrolling.

---

## Technologies Used

- **HTML5** (Semantic markup + `<canvas>` API)
- **CSS3** (Responsive layout, pixel-art UI styling, nearest-neighbor rendering)
- **Vanilla JavaScript (ES6)** — Modular IIFE scripts on `window.PixelQuest` (compatible with both `http://` and `file://` with zero CORS issues)
- **Web Audio API** — Real-time 8-bit sound effect synthesis
- **SVG** — Crisp pixel-art UI icons (`hero-preview.svg`, `coin-icon.svg`, `heart-icon.svg`, `heart-empty.svg`)

---

## Project Structure

```text
mini-adventure-game/
├── index.html              # Game shell, canvas, HUD, overlays, mobile controls
├── css/
│   └── style.css           # Retro pixel-art theme and responsive layout
├── js/
│   ├── constants.js        # Logical resolution, physics tuning, scores, state enums
│   ├── audio.js            # Web Audio API retro sound effects & mute toggle
│   ├── sprites.js          # Procedural pixel-art sprite & biome tile generator
│   ├── levels.js           # 3 handcrafted playable levels with biome definitions
│   ├── entities.js         # Coins, enemies, moving platforms, springs, particles
│   ├── player.js           # Player physics, animations & solid collision resolution
│   ├── input.js            # Keyboard & multi-touch input handler + blur safety
│   ├── renderer.js         # Parallax backgrounds, props, tiles, entities & effects
│   └── game.js             # Main loop, state machine, HUD & localStorage high score
├── assets/
│   ├── hero-preview.svg    # Hero pixel icon / favicon
│   ├── coin-icon.svg       # HUD coin icon
│   ├── heart-icon.svg      # HUD full heart icon
│   ├── heart-empty.svg     # HUD empty heart icon
│   └── sprites-info.md     # Asset notes
├── README.md               # Project documentation
└── TEST-CASES.md           # 22 manual QA test cases
```

---

## How to Run the Game

### Option 1: Open Directly in Browser
1. Navigate to the `mini-adventure-game` folder.
2. Double-click `index.html` to open it in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Run with a Local HTTP Server
From inside `mini-adventure-game`:

```bash
# Using Python 3
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

---

## Game Controls

| Action | Desktop Keys | Mobile / Touch |
| --- | --- | --- |
| Move Left | `ArrowLeft` or `A` | `◀` Button |
| Move Right | `ArrowRight` or `D` | `▶` Button |
| Jump | `Space` (also `ArrowUp` / `W`) | `JUMP` Button |
| Pause / Resume | `P` or `Escape` | HUD `⏸` Button |
| Restart Level | `R` | Pause / Complete / Game Over `Restart` Button |
| Mute / Unmute SFX | `M` | HUD `🔊` / `🔇` Button |

> **Tip:** Tap `Space` briefly for a low hop, or hold `Space` for a full jump!

---

## Known Issues

- **Offline / Font Fallback:** The pixel font stack specifies `"Press Start 2P"` first and automatically falls back to `"Courier New" / Consolas` monospace when unavailable locally. All layouts remain aligned and legible in fallback mode.
- **Audio Autoplay Policy:** Most browsers block sound until the user's first click or keypress; sound effects activate automatically on the first interaction (`Play` click or keypress).
- **No Mid-Session Save:** Progress resets to Level 1 on full page refresh (though **Best Score** and **Mute preference** are persisted in `localStorage`, and direct **Level Select** pills let you jump to Level 1, 2, or 3 anytime).
- **Landscape Mobile Experience:** On very small phones, rotating to landscape gives the largest playable canvas alongside the touch buttons.

---

## Manual Testing

See [TEST-CASES.md](./TEST-CASES.md) for **22 detailed manual test cases** covering controls, physics, collisions, scoring, level progression, pause/resume, restart, game over, boundaries, and responsiveness.
