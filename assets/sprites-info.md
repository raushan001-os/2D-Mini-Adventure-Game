# Game Assets

This folder holds the vector pixel-art UI icons and documentation for all visual and audio assets used by **Pixel Quest**.

## Files
- `hero-preview.svg` — Pixel-art hero icon used as the browser favicon and instructions emblem.
- `coin-icon.svg` — Pixel-art gold coin icon displayed in the HUD and instructions modal.
- `heart-icon.svg` — Full life heart icon displayed in the HUD.
- `heart-empty.svg` — Empty heart icon shown for lost lives in the HUD.

## Procedural In-Game Assets
All animated sprites (hero idle/run/jump/fall/hurt frames, green & purple slimes, swooping bats, armored spiky beetles, spinning coins, bouncing spring mushrooms, flags, trees, bushes, flowers, torches, clouds, and terrain tiles for all three biomes) are generated procedurally on offscreen `<canvas>` surfaces inside `js/sprites.js` so that:
1. Everything renders razor-sharp with `imageSmoothingEnabled = false`.
2. Zero external PNG requests fail when running offline or via `file://`.
3. All sound effects are synthesized cleanly in real time using the Web Audio API in `js/audio.js`.
