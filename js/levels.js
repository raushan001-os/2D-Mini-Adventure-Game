/**
 * levels.js
 * Three handcrafted, progressively challenging levels with distinct pixel-art biomes:
 *   Level 1: Emerald Meadow   (Sunny, beginner-friendly)
 *   Level 2: Sunset Canyon    (Amber dusk, verticality, springs, bats, moving platforms)
 *   Level 3: Twilight Castle  (Starry night, spiky beetles, gauntlets, triumphant finale)
 *
 * Physics reference (from constants.js):
 *   Tile size: 32px
 *   Normal jump height: ~89px (2.77 tiles) -> keep steps <= 2 tiles (64px)
 *   Normal jump range:  ~161px (5.0 tiles) -> keep gaps <= 3-4 tiles (96-128px)
 *   Spring jump height: ~158px (4.9 tiles) -> safe up to 4 tiles (128px)
 */
(function () {
  window.PixelQuest = window.PixelQuest || {};
  const T = 32;

  /** Adds a solid ground block from tile col x1..x2 (inclusive) starting at topRow down to bottomRow. */
  function ground(blocks, x1, x2, topRow, bottomRow = 14) {
    blocks.push({
      x: x1 * T,
      y: topRow * T,
      w: (x2 - x1 + 1) * T,
      h: (bottomRow - topRow + 1) * T,
      kind: 'terrain'
    });
  }

  /** Adds a floating wooden/stone bridge platform at tile coordinates. */
  function platform(blocks, x1, x2, row) {
    blocks.push({
      x: x1 * T,
      y: row * T,
      w: (x2 - x1 + 1) * T,
      h: 16,
      kind: 'platform'
    });
  }

  /** Adds a row of coin pickups centered in each tile column. */
  function coinsLine(coins, x1, x2, row, yOffset = 0) {
    for (let x = x1; x <= x2; x++) {
      coins.push({ x: x * T + 6, y: row * T + 6 + yOffset });
    }
  }

  /** Adds a gentle parabolic arc of coins over a gap or obstacle. */
  function coinsArc(coins, startCol, endCol, baseRow, peakOffsetTiles = 1.6) {
    const count = 3;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const col = startCol + (endCol - startCol) * t;
      const arch = 4 * t * (1 - t) * peakOffsetTiles * T;
      coins.push({ x: col * T + 6, y: baseRow * T + 6 - arch });
    }
  }

  /** Adds a patch of upward-facing spikes sitting flush on top of surfaceRow. */
  function spikes(list, x1, x2, surfaceRow) {
    for (let x = x1; x <= x2; x++) {
      list.push({ x: x * T + 2, y: surfaceRow * T - 14, w: T - 4, h: 14 });
    }
  }

  /** Places a decorative tree/bush/flower/torch resting on surfaceRow. */
  function prop(props, type, col, surfaceRow) {
    props.push({ type, x: col * T, y: surfaceRow * T });
  }

  /**
   * LEVEL 1 — EMERALD MEADOW (74 tiles = 2368px wide)
   */
  function buildLevel1() {
    const solids = [];
    const coins = [];
    const hazardSpikes = [];
    const enemies = [];
    const movingPlatforms = [];
    const springs = [];
    const props = [];

    // Ground layout (row 12 is primary grass surface)
    ground(solids, 0, 17, 12);       // Opening meadow
    ground(solids, 20, 32, 12);      // Gap 1: 2 tiles (cols 18-19)
    ground(solids, 35, 42, 11);      // Elevated terrace (+1 tile step, gap 2 tiles)
    ground(solids, 45, 58, 12);      // Slime valley (gap 2 tiles)
    ground(solids, 62, 73, 12);      // Goal meadow (ferry crosses cols 59-61)

    // Floating platforms for fun verticality & extra coins
    platform(solids, 9, 12, 9);
    platform(solids, 24, 28, 9);
    platform(solids, 49, 53, 9);
    platform(solids, 64, 66, 9);

    // Easy horizontal ferry platform across the final small gap
    movingPlatforms.push({
      x: 59 * T,
      y: 11 * T + 12,
      w: 64,
      h: 16,
      axis: 'x',
      min: 58.6 * T,
      max: 60.4 * T,
      speed: 58
    });

    // Bounce spring mushroom near the terrace for bonus height
    springs.push({ x: 31 * T, y: 12 * T - 20 });

    // Coins (16 total — clear sightlines guiding the player!)
    coinsLine(coins, 6, 8, 11);
    coinsLine(coins, 10, 11, 8);
    coinsArc(coins, 17.5, 20.5, 11, 1.8);
    coinsLine(coins, 25, 27, 8);
    coinsLine(coins, 37, 40, 10);
    coinsLine(coins, 50, 52, 8);
    coinsArc(coins, 58.5, 62, 10, 1.4);

    // Gentle hazard placement
    spikes(hazardSpikes, 15, 15, 12);

    // Enemies: 2 green slimes with clear patrol limits
    enemies.push({
      type: 'slimeGreen',
      x: 22 * T,
      y: 12 * T - 20,
      minX: 20.5 * T,
      maxX: 29.5 * T,
      speed: 55
    });
    enemies.push({
      type: 'slimeGreen',
      x: 51 * T,
      y: 12 * T - 20,
      minX: 46 * T,
      maxX: 57 * T,
      speed: 65
    });

    // Environmental props (trees, bushes, flowers)
    prop(props, 'tree', 1, 12);
    prop(props, 'bush', 5, 12);
    prop(props, 'flower', 13, 12);
    prop(props, 'tree', 22, 12);
    prop(props, 'bush', 28, 12);
    prop(props, 'flower', 36, 11);
    prop(props, 'tree', 40, 11);
    prop(props, 'bush', 47, 12);
    prop(props, 'tree', 55, 12);
    prop(props, 'bush', 63, 12);
    prop(props, 'tree', 69, 12);
    prop(props, 'flower', 66, 12);

    return {
      id: 1,
      name: 'Emerald Meadow',
      biome: 'meadow',
      width: 74 * T,
      height: 14 * T,
      spawn: { x: 2 * T, y: 12 * T - 32 },
      checkpoint: null,
      goal: { x: 70 * T + 8, y: 12 * T },
      solids,
      coins,
      spikes: hazardSpikes,
      enemies,
      movingPlatforms,
      springs,
      props
    };
  }

  /**
   * LEVEL 2 — SUNSET CANYON (88 tiles = 2816px wide)
   */
  function buildLevel2() {
    const solids = [];
    const coins = [];
    const hazardSpikes = [];
    const enemies = [];
    const movingPlatforms = [];
    const springs = [];
    const props = [];

    // Ground segments with varied elevation
    ground(solids, 0, 12, 12);       // Start ledge
    ground(solids, 15, 25, 11);      // Canyon step 1
    ground(solids, 28, 37, 12);      // Lower basin (spring lifts out!)
    ground(solids, 41, 52, 10);      // Mid checkpoint plateau
    ground(solids, 56, 65, 11);      // Bat gorge landing
    ground(solids, 72, 87, 12);      // Goal mesa (vertical + horizontal gap bridged by moving platforms)

    // Floating platforms
    platform(solids, 7, 10, 9);
    platform(solids, 18, 22, 8);
    platform(solids, 32, 35, 9);
    platform(solids, 45, 49, 7);
    platform(solids, 59, 62, 8);
    platform(solids, 76, 80, 9);

    // Moving platforms
    movingPlatforms.push({
      x: 53 * T,
      y: 10 * T,
      w: 64,
      h: 16,
      axis: 'y',
      min: 8.2 * T,
      max: 11.4 * T,
      speed: 62
    });
    movingPlatforms.push({
      x: 67 * T,
      y: 11 * T,
      w: 64,
      h: 16,
      axis: 'x',
      min: 66 * T,
      max: 70 * T,
      speed: 80
    });

    // Bounce spring to reach elevated checkpoint plateau smoothly
    springs.push({ x: 36 * T, y: 12 * T - 20 });
    springs.push({ x: 75 * T, y: 12 * T - 20 });

    // Coins (20 total)
    coinsLine(coins, 7, 9, 8);
    coinsArc(coins, 12.2, 15.2, 11, 1.5);
    coinsLine(coins, 19, 21, 7);
    coinsLine(coins, 33, 34, 8);
    coinsLine(coins, 46, 48, 6);
    coinsLine(coins, 59, 61, 7);
    coinsArc(coins, 66, 71, 10, 1.5);
    coinsLine(coins, 77, 79, 8);

    // Spike hazards (clearly visible, easily cleared)
    spikes(hazardSpikes, 17, 18, 11);
    spikes(hazardSpikes, 30, 31, 12);
    spikes(hazardSpikes, 63, 64, 11);
    spikes(hazardSpikes, 78, 79, 12);

    // Enemies: purple slimes + swooping dusk bats
    enemies.push({
      type: 'slimePurple',
      x: 21 * T,
      y: 11 * T - 20,
      minX: 19 * T,
      maxX: 24.5 * T,
      speed: 75
    });
    enemies.push({
      type: 'slimePurple',
      x: 49 * T,
      y: 10 * T - 20,
      minX: 44 * T,
      maxX: 51.5 * T,
      speed: 82
    });
    enemies.push({
      type: 'bat',
      x: 31 * T,
      y: 6.8 * T,
      minX: 27.5 * T,
      maxX: 37.5 * T,
      speed: 88,
      amp: 20
    });
    enemies.push({
      type: 'bat',
      x: 61 * T,
      y: 6.5 * T,
      minX: 57 * T,
      maxX: 65 * T,
      speed: 98,
      amp: 24
    });
    enemies.push({
      type: 'slimeGreen',
      x: 81 * T,
      y: 12 * T - 20,
      minX: 79.8 * T,
      maxX: 83.2 * T,
      speed: 70
    });

    // Props
    prop(props, 'tree', 1, 12);
    prop(props, 'bush', 5, 12);
    prop(props, 'tree', 23, 11);
    prop(props, 'bush', 29, 12);
    prop(props, 'tree', 42, 10);
    prop(props, 'bush', 50, 10);
    prop(props, 'tree', 57, 11);
    prop(props, 'bush', 73, 12);
    prop(props, 'tree', 84, 12);

    return {
      id: 2,
      name: 'Sunset Canyon',
      biome: 'canyon',
      width: 88 * T,
      height: 14 * T,
      spawn: { x: 2 * T, y: 12 * T - 32 },
      checkpoint: { x: 43 * T, y: 10 * T },
      goal: { x: 85 * T, y: 12 * T },
      solids,
      coins,
      spikes: hazardSpikes,
      enemies,
      movingPlatforms,
      springs,
      props
    };
  }

  /**
   * LEVEL 3 — TWILIGHT CASTLE (102 tiles = 3264px wide)
   */
  function buildLevel3() {
    const solids = [];
    const coins = [];
    const hazardSpikes = [];
    const enemies = [];
    const movingPlatforms = [];
    const springs = [];
    const props = [];

    // Castle battlements & courtyards
    ground(solids, 0, 11, 12);       // Outer gate
    ground(solids, 15, 25, 11);      // First battlement
    ground(solids, 29, 39, 10);      // Upper keep bridge
    ground(solids, 44, 54, 12);      // Checkpoint courtyard
    ground(solids, 60, 71, 11);      // Beetle rampart
    ground(solids, 78, 86, 10);      // Final bastion
    ground(solids, 90, 101, 12);     // Crown terrace

    // Floating castle platforms
    platform(solids, 7, 10, 9);
    platform(solids, 18, 22, 8);
    platform(solids, 32, 36, 7);
    platform(solids, 48, 52, 9);
    platform(solids, 63, 68, 8);
    platform(solids, 80, 84, 7);
    platform(solids, 93, 96, 9);

    // Moving platforms across deep castle moats
    movingPlatforms.push({
      x: 12 * T,
      y: 11.2 * T,
      w: 64,
      h: 16,
      axis: 'x',
      min: 11.4 * T,
      max: 13.4 * T,
      speed: 75
    });
    movingPlatforms.push({
      x: 41 * T,
      y: 10.5 * T,
      w: 64,
      h: 16,
      axis: 'y',
      min: 8.6 * T,
      max: 11.8 * T,
      speed: 78
    });
    movingPlatforms.push({
      x: 56 * T,
      y: 11 * T,
      w: 64,
      h: 16,
      axis: 'x',
      min: 54.6 * T,
      max: 58.2 * T,
      speed: 92
    });
    movingPlatforms.push({
      x: 73 * T,
      y: 10.4 * T,
      w: 64,
      h: 16,
      axis: 'y',
      min: 8.4 * T,
      max: 11.4 * T,
      speed: 86
    });

    // Springs for exciting aerial shortcuts
    springs.push({ x: 25 * T, y: 11 * T - 20 });
    springs.push({ x: 53 * T, y: 12 * T - 20 });

    // Coins (24 total)
    coinsLine(coins, 7, 9, 8);
    coinsLine(coins, 19, 21, 7);
    coinsLine(coins, 33, 35, 6);
    coinsArc(coins, 40, 44, 9, 1.4);
    coinsLine(coins, 49, 51, 8);
    coinsLine(coins, 64, 67, 7);
    coinsLine(coins, 81, 83, 6);
    coinsArc(coins, 86.5, 90.5, 10, 1.6);
    coinsLine(coins, 94, 95, 8);

    // Spike gauntlets (fair spacing)
    spikes(hazardSpikes, 16, 17, 11);
    spikes(hazardSpikes, 30, 31, 10);
    spikes(hazardSpikes, 47, 48, 12);
    spikes(hazardSpikes, 61, 61, 11);
    spikes(hazardSpikes, 69, 70, 11);
    spikes(hazardSpikes, 83, 84, 10);

    // Enemies: mix of armored spiky beetles (un-stompable!), purple slimes, and fast bats
    enemies.push({
      type: 'beetle',
      x: 20 * T,
      y: 11 * T - 20,
      minX: 18.2 * T,
      maxX: 24 * T,
      speed: 78
    });
    enemies.push({
      type: 'bat',
      x: 34 * T,
      y: 5.8 * T,
      minX: 29.5 * T,
      maxX: 39 * T,
      speed: 108,
      amp: 24
    });
    enemies.push({
      type: 'slimePurple',
      x: 50 * T,
      y: 12 * T - 20,
      minX: 49 * T,
      maxX: 52.5 * T,
      speed: 88
    });
    enemies.push({
      type: 'beetle',
      x: 65 * T,
      y: 11 * T - 20,
      minX: 62.2 * T,
      maxX: 68.2 * T,
      speed: 96
    });
    enemies.push({
      type: 'bat',
      x: 75 * T,
      y: 6.2 * T,
      minX: 71.5 * T,
      maxX: 80.5 * T,
      speed: 112,
      amp: 26
    });
    enemies.push({
      type: 'slimePurple',
      x: 92 * T,
      y: 12 * T - 20,
      minX: 90.5 * T,
      maxX: 95.8 * T,
      speed: 90
    });

    // Atmospheric castle props (torches & dark pines)
    prop(props, 'torch', 1, 12);
    prop(props, 'tree', 4, 12);
    prop(props, 'torch', 15, 11);
    prop(props, 'torch', 24, 11);
    prop(props, 'tree', 36, 10);
    prop(props, 'torch', 45, 12);
    prop(props, 'torch', 53, 12);
    prop(props, 'tree', 64, 11);
    prop(props, 'torch', 78, 10);
    prop(props, 'torch', 91, 12);
    prop(props, 'torch', 98, 12);
    prop(props, 'tree', 99, 12);

    return {
      id: 3,
      name: 'Twilight Castle',
      biome: 'castle',
      width: 102 * T,
      height: 14 * T,
      spawn: { x: 2 * T, y: 12 * T - 32 },
      checkpoint: { x: 45.5 * T, y: 12 * T },
      goal: { x: 98.5 * T, y: 12 * T },
      solids,
      coins,
      spikes: hazardSpikes,
      enemies,
      movingPlatforms,
      springs,
      props
    };
  }

  window.PixelQuest.Levels = [buildLevel1, buildLevel2, buildLevel3];
})();
