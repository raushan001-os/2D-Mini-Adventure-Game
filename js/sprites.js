/**
 * sprites.js
 * Procedural pixel-art sprite and tile generator.
 * Converts compact character matrices into cached offscreen canvases for razor-sharp
 * pixel rendering at 60 FPS with zero external image loading failures.
 */
(function () {
  window.PixelQuest = window.PixelQuest || {};

  /**
   * Builds an offscreen canvas from a string matrix + palette map.
   * Each character maps to a hex color ('.' or ' ' is transparent).
   */
  function buildSprite(rows, palette, scale = 2) {
    const h = rows.length;
    const w = rows[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const color = palette[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return canvas;
  }

  // Hero palette (adventurer with bright red cap, blue tunic, golden belt buckle)
  const HERO_PALETTE = {
    R: '#e03e2d', // cap red
    r: '#b5281c', // cap shadow
    G: '#f7c948', // gold buckle / feather
    S: '#ffd1a9', // skin
    s: '#e3ac83', // skin shadow
    H: '#5c3621', // hair / boots dark
    E: '#1a1e2e', // eye
    B: '#2d7dd2', // tunic blue
    b: '#1f5aa0', // tunic shadow
    P: '#253659', // pants
    W: '#fff6e0'  // sparkle / scarf highlight
  };

  // 16x16 Hero frames (rendered at scale=2 => 32x32)
  const HERO_IDLE = [
    '....RRRRRR......',
    '...RRRRRRRRG....',
    '..rrrrRRRRRR....',
    '....HSSSSSSs....',
    '....HSSEsSEs....',
    '....HSSSSSSs....',
    '.....sSSSSs.....',
    '...BBBBBBBBBB...',
    '..SBbBBBBBBbBS..',
    '..SBbBBBBBBbBS..',
    '...HHHGGGGHHH...',
    '....PPPPPPPP....',
    '....PPP..PPP....',
    '....PPP..PPP....',
    '...HHHH..HHHH...',
    '...HHHH..HHHH...'
  ];

  const HERO_RUN_1 = [
    '....RRRRRR......',
    '...RRRRRRRRG....',
    '..rrrrRRRRRR....',
    '....HSSSSSSs....',
    '....HSSEsSEs....',
    '....HSSSSSSs....',
    '.....sSSSSs.....',
    '...BBBBBBBBBB...',
    '..SBbBBBBBBbBS..',
    '...bBBBBBBBBb...',
    '...HHHGGGGHHH...',
    '...PPPPPPPPPP...',
    '..PPP.....PPP...',
    '..HH.......PP...',
    '.HHHH......HHH..',
    '...........HHHH.'
  ];

  const HERO_RUN_2 = [
    '....RRRRRR......',
    '...RRRRRRRRG....',
    '..rrrrRRRRRR....',
    '....HSSSSSSs....',
    '....HSSEsSEs....',
    '....HSSSSSSs....',
    '.....sSSSSs.....',
    '...BBBBBBBBBB...',
    '...BbBBBBBBbB...',
    '..SBbBBBBBBbBS..',
    '...HHHGGGGHHH...',
    '....PPPPPPPP....',
    '...PPP...PPP....',
    '...PPP....HH....',
    '...HHHH..HHHH...',
    '................'
  ];

  const HERO_JUMP = [
    '....RRRRRR..G...',
    '...RRRRRRRRRR...',
    '..rrrrRRRRRR....',
    '....HSSSSSSs....',
    '....HSSEsSEs....',
    '....HSSSSSSs..S.',
    '...bBBBBBBBBbBS.',
    '..SBbBBBBBBbB...',
    '..S.bBBBBBBb....',
    '....HHGGGGHH....',
    '...PPPPPPPPPP...',
    '..PPP.....PPP...',
    '..HH......HHHH..',
    '.HHH............',
    '................',
    '................'
  ];

  const HERO_FALL = [
    '....RRRRRR......',
    '...RRRRRRRRG....',
    '..rrrrRRRRRR....',
    '..S.HSSSSSSs.S..',
    '..S.HSSEsSEs.S..',
    '...bHSSSSSSsb...',
    '....BBBBBBBB....',
    '....bBBBBBBb....',
    '....bBBBBBBb....',
    '....HHGGGGHH....',
    '....PPPPPPPP....',
    '...PPP...PPP....',
    '...PPP...PPP....',
    '...HH.....HH....',
    '..HHH.....HHH...',
    '................'
  ];

  // Slime frames (14x10 -> 28x20)
  const SLIME_GREEN_PAL = {
    O: '#163826',
    D: '#247a4c',
    M: '#39b56a',
    L: '#7ef09e',
    W: '#ffffff',
    E: '#141b29'
  };

  const SLIME_PURPLE_PAL = {
    O: '#261438',
    D: '#5d2d8e',
    M: '#8e4cd1',
    L: '#cfa1ff',
    W: '#ffffff',
    E: '#141b29'
  };

  const SLIME_1 = [
    '....OOOOOO....',
    '..OOMMMMMMOO..',
    '.OMLLMMMMMMMO.',
    '.OMLWMMMMMMMO.',
    'OMMMMMMMMMMMMO',
    'OMMMEEMMMMEEMO',
    'OMMMEEMMMMEEMO',
    'ODMMMMMMMMMMDO',
    'OODDDDDDDDDDOO',
    '.OOOOOOOOOOOO.'
  ];

  const SLIME_2 = [
    '..............',
    '...OOOOOOOO...',
    '.OOMMMMMMMMOO.',
    'OMLLMMMMMMMMMO',
    'OMLWMMMMMMMMMO',
    'OMMMEEMMMMEEMO',
    'OMMMEEMMMMEEMO',
    'ODMMMMMMMMMMDO',
    'OODDDDDDDDDDOO',
    '.OOOOOOOOOOOO.'
  ];

  // Bat frames (16x10 -> 32x20)
  const BAT_PAL = {
    O: '#191326',
    D: '#3e2c5c',
    M: '#684a94',
    L: '#9f7cc9',
    E: '#ff4d6d',
    W: '#fff4d6'
  };

  const BAT_UP = [
    'OO............OO',
    'ODOO........OODO',
    'ODMMOO.OO.OOMMDO',
    '.ODMMODMMDOMMDO.',
    '..ODMMEMMEMMDO..',
    '...ODMMWWMMDO...',
    '....ODMMMMDO....',
    '.....OODDOO.....',
    '................',
    '................'
  ];

  const BAT_DOWN = [
    '................',
    '......OOOO......',
    '.....OMMMMO.....',
    '....OMEMMEMO....',
    '..OODMMWWMMDOO..',
    '.ODMMDMDDMDMMDO.',
    'ODMMDO.OO.ODMMDO',
    'ODOO........OODO',
    'OO............OO',
    '................'
  ];

  // Spiky Beetle (cannot be stomped — glowing red spikes on shell!)
  const BEETLE_PAL = {
    O: '#1a121b',
    K: '#ff3b5c', // bright warning spike tip
    k: '#b81d38', // spike base
    D: '#2e2b3e',
    M: '#4e4866',
    L: '#7a7299',
    E: '#ffd166',
    F: '#261e2e'
  };

  const BEETLE_1 = [
    '....K...K...K...',
    '...kK..kK..kK...',
    '..OODDDDDDDDOO..',
    '.ODMMMLLLLMMMDO.',
    '.ODMMMMMMMMMMDO.',
    'ODMMMEEMMMMMMMDO',
    'ODMMMMMMMMMMMMDO',
    'OODDDDDDDDDDDDOO',
    '.OFF..OFF..OFF..',
    '..OO...OO...OO..'
  ];

  const BEETLE_2 = [
    '....K...K...K...',
    '...kK..kK..kK...',
    '..OODDDDDDDDOO..',
    '.ODMMMLLLLMMMDO.',
    '.ODMMMMMMMMMMDO.',
    'ODMMMEEMMMMMMMDO',
    'ODMMMMMMMMMMMMDO',
    'OODDDDDDDDDDDDOO',
    '..OFF..OFF..OFF.',
    '...OO...OO...OO.'
  ];

  // Coin spin frames (10x10 -> 20x20)
  const COIN_PAL = {
    O: '#6b3f00',
    G: '#f7b801',
    L: '#fff2a6',
    D: '#c97a00',
    M: '#ffe169'
  };

  const COIN_FRAMES = [
    [
      '...OOOO...',
      '.OOGGGGOO.',
      '.OGLLGGGO.',
      'OGLMGDMGGO',
      'OGLMGDMGGO',
      'OGLMGDMGGO',
      'OGLMGDMGGO',
      '.OGGGGDGO.',
      '.OODGGDOO.',
      '...OOOO...'
    ],
    [
      '....OO....',
      '..OGGGOO..',
      '..OGLGGO..',
      '.OGMDMGGO.',
      '.OGMDMGGO.',
      '.OGMDMGGO.',
      '.OGMDMGGO.',
      '..OGGDGO..',
      '..OODGOO..',
      '....OO....'
    ],
    [
      '....OO....',
      '...OGGO...',
      '...OLGO...',
      '...OGDO...',
      '...OGDO...',
      '...OGDO...',
      '...OGDO...',
      '...OGDO...',
      '...ODDO...',
      '....OO....'
    ],
    [
      '....OO....',
      '..OGGGOO..',
      '..OGGLGO..',
      '.OGGMDMGO.',
      '.OGGMDMGO.',
      '.OGGMDMGO.',
      '.OGGMDMGO.',
      '..OGGDGO..',
      '..OODGOO..',
      '....OO....'
    ]
  ];

  // Spring mushroom pad (16x10 -> 32x20)
  const SPRING_PAL = {
    O: '#2e161d',
    R: '#ef476f',
    r: '#c22950',
    W: '#fff7e6',
    T: '#e8d5b5',
    t: '#bfa682'
  };

  const SPRING_IDLE = [
    '..OOOOOOOOOOOO..',
    '.ORRRWWRRRWWRRO.',
    'ORRWWRRRRRWWRRRO',
    'ORRRRRRRRRRRRRRO',
    'OrrrrRRRRRRrrrrO',
    '.OOOOOOOOOOOOOO.',
    '....OOTTTTtO....',
    '....OOTTTTtO....',
    '....OOTTTTtO....',
    '...OOOOOOOOOO...'
  ];

  const SPRING_COMPRESSED = [
    '................',
    '................',
    '..OOOOOOOOOOOO..',
    '.ORRRWWRRRWWRRO.',
    'ORRWWRRRRRWWRRRO',
    'OrrrrRRRRRRrrrrO',
    '.OOOOOOOOOOOOOO.',
    '...OOTTTTTTtO...',
    '...OOTTTTTTtO...',
    '..OOOOOOOOOOOO..'
  ];

  /**
   * Generates a biome-specific 32x32 terrain tile canvas.
   */
  function createTerrainTile(biome, isTop) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const themes = {
      meadow: {
        topMain: '#47b849',
        topLight: '#7ce063',
        topDark: '#2c8a37',
        bodyMain: '#8c5a37',
        bodyDark: '#694025',
        bodyLight: '#ab744b',
        speck: '#4f2e18'
      },
      canyon: {
        topMain: '#e08b3e',
        topLight: '#f7b96b',
        topDark: '#b36222',
        bodyMain: '#9e4736',
        bodyDark: '#732e22',
        bodyLight: '#c26149',
        speck: '#521e16'
      },
      castle: {
        topMain: '#5b678a',
        topLight: '#8b98bd',
        topDark: '#3c4561',
        bodyMain: '#383d54',
        bodyDark: '#25293b',
        bodyLight: '#4e5573',
        speck: '#1a1d2b'
      }
    };

    const t = themes[biome] || themes.meadow;

    // Base body fill
    ctx.fillStyle = t.bodyMain;
    ctx.fillRect(0, 0, 32, 32);

    if (biome === 'castle') {
      // Crisp stone brick pattern
      ctx.fillStyle = t.bodyDark;
      ctx.fillRect(0, 15, 32, 2);
      ctx.fillRect(0, 30, 32, 2);
      ctx.fillRect(15, 0, 2, 16);
      ctx.fillRect(7, 16, 2, 16);
      ctx.fillRect(23, 16, 2, 16);
      ctx.fillStyle = t.bodyLight;
      ctx.fillRect(2, 2, 11, 2);
      ctx.fillRect(19, 2, 11, 2);
      ctx.fillRect(10, 18, 11, 2);
      ctx.fillRect(26, 18, 5, 2);
      ctx.fillRect(0, 18, 6, 2);
    } else {
      // Pixelated dirt/earth speckles & pebbles
      ctx.fillStyle = t.bodyDark;
      ctx.fillRect(0, 28, 32, 4);
      ctx.fillRect(4, 14, 6, 4);
      ctx.fillRect(20, 18, 8, 4);
      ctx.fillRect(12, 24, 6, 4);
      ctx.fillStyle = t.bodyLight;
      ctx.fillRect(2, 12, 4, 2);
      ctx.fillRect(14, 14, 4, 2);
      ctx.fillRect(24, 22, 4, 2);
      ctx.fillStyle = t.speck;
      ctx.fillRect(8, 22, 2, 2);
      ctx.fillRect(26, 12, 2, 2);
      ctx.fillRect(18, 26, 2, 2);
    }

    // Subtle side edge highlight/shadow for tactile tile depth
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(30, 0, 2, 32);

    // Top turf / cap layer for surface tiles
    if (isTop) {
      ctx.fillStyle = t.topDark;
      ctx.fillRect(0, 8, 32, 4);
      ctx.fillStyle = t.topMain;
      ctx.fillRect(0, 0, 32, 9);
      // Hanging tufts
      ctx.fillRect(2, 9, 4, 4);
      ctx.fillRect(12, 9, 6, 3);
      ctx.fillRect(24, 9, 4, 5);
      ctx.fillStyle = t.topLight;
      ctx.fillRect(0, 0, 32, 3);
      ctx.fillRect(4, 3, 4, 2);
      ctx.fillRect(18, 3, 6, 2);
    }

    return c;
  }

  /**
   * Generates a crisp one-way / floating bridge platform tile.
   */
  function createPlatformTile(biome) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 16;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const colors = {
      meadow: ['#b06c38', '#d48d54', '#70411e', '#47b849'],
      canyon: ['#c96f3a', '#eb9c5e', '#7d3a1c', '#f7b96b'],
      castle: ['#6b7799', '#99a6cc', '#373e54', '#ffae42']
    }[biome] || ['#b06c38', '#d48d54', '#70411e', '#47b849'];

    ctx.fillStyle = colors[2];
    ctx.fillRect(0, 0, 32, 16);
    ctx.fillStyle = colors[0];
    ctx.fillRect(0, 2, 32, 10);
    ctx.fillStyle = colors[1];
    ctx.fillRect(2, 2, 28, 3);
    // Plank seams
    ctx.fillStyle = colors[2];
    ctx.fillRect(15, 2, 2, 12);
    ctx.fillRect(0, 12, 32, 4);
    // Decorative top accent
    ctx.fillStyle = colors[3];
    ctx.fillRect(0, 0, 32, 2);
    // Rivets
    ctx.fillStyle = colors[2];
    ctx.fillRect(4, 6, 2, 2);
    ctx.fillRect(26, 6, 2, 2);

    return c;
  }

  /**
   * Generates a crisp pixel tree sprite tailored to the biome.
   */
  function createTreeSprite(biome) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 88;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Trunk
    ctx.fillStyle = biome === 'castle' ? '#2c2538' : '#6e4226';
    ctx.fillRect(24, 48, 16, 40);
    ctx.fillStyle = biome === 'castle' ? '#3f3552' : '#8f5834';
    ctx.fillRect(26, 48, 6, 40);

    if (biome === 'canyon') {
      // Desert/Canyon warm pine & bush silhouette
      ctx.fillStyle = '#3c7a49';
      ctx.fillRect(12, 36, 40, 20);
      ctx.fillRect(18, 22, 28, 18);
      ctx.fillRect(24, 10, 16, 16);
      ctx.fillStyle = '#5eb063';
      ctx.fillRect(14, 38, 18, 8);
      ctx.fillRect(20, 24, 14, 8);
      ctx.fillRect(26, 12, 8, 6);
    } else if (biome === 'castle') {
      // Tall twisted twilight pine
      ctx.fillStyle = '#1e2f40';
      ctx.fillRect(6, 44, 52, 14);
      ctx.fillRect(12, 30, 40, 16);
      ctx.fillRect(18, 16, 28, 16);
      ctx.fillRect(26, 4, 12, 14);
      ctx.fillStyle = '#314f6b';
      ctx.fillRect(10, 46, 22, 4);
      ctx.fillRect(16, 32, 18, 4);
      ctx.fillRect(22, 18, 12, 4);
    } else {
      // Lush rounded meadow oak tree
      ctx.fillStyle = '#247533';
      ctx.fillRect(8, 24, 48, 30);
      ctx.fillRect(14, 12, 36, 46);
      ctx.fillStyle = '#3ba845';
      ctx.fillRect(12, 18, 36, 28);
      ctx.fillRect(18, 8, 28, 16);
      ctx.fillStyle = '#73db65';
      ctx.fillRect(16, 14, 18, 10);
      ctx.fillRect(12, 26, 12, 8);
      // Little apples/berries
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(20, 32, 4, 4);
      ctx.fillRect(42, 26, 4, 4);
      ctx.fillRect(32, 16, 4, 4);
    }
    return c;
  }

  /**
   * Generates a small ground bush decoration.
   */
  function createBushSprite(biome) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 24;
    const ctx = c.getContext('2d');
    const cols = {
      meadow: ['#257a33', '#42bd4a', '#82e86b'],
      canyon: ['#406b39', '#61964f', '#99c46e'],
      castle: ['#202e3f', '#344c66', '#56799c']
    }[biome] || ['#257a33', '#42bd4a', '#82e86b'];

    ctx.fillStyle = cols[0];
    ctx.fillRect(2, 10, 44, 14);
    ctx.fillRect(10, 4, 28, 14);
    ctx.fillStyle = cols[1];
    ctx.fillRect(6, 10, 36, 10);
    ctx.fillRect(14, 6, 20, 10);
    ctx.fillStyle = cols[2];
    ctx.fillRect(16, 8, 10, 4);
    ctx.fillRect(8, 12, 8, 4);
    return c;
  }

  // Build and expose all cached sprites
  const sprites = {
    hero: {
      idle: buildSprite(HERO_IDLE, HERO_PALETTE, 2),
      run: [
        buildSprite(HERO_RUN_1, HERO_PALETTE, 2),
        buildSprite(HERO_RUN_2, HERO_PALETTE, 2)
      ],
      jump: buildSprite(HERO_JUMP, HERO_PALETTE, 2),
      fall: buildSprite(HERO_FALL, HERO_PALETTE, 2)
    },
    slimeGreen: [
      buildSprite(SLIME_1, SLIME_GREEN_PAL, 2),
      buildSprite(SLIME_2, SLIME_GREEN_PAL, 2)
    ],
    slimePurple: [
      buildSprite(SLIME_1, SLIME_PURPLE_PAL, 2),
      buildSprite(SLIME_2, SLIME_PURPLE_PAL, 2)
    ],
    bat: [
      buildSprite(BAT_UP, BAT_PAL, 2),
      buildSprite(BAT_DOWN, BAT_PAL, 2)
    ],
    beetle: [
      buildSprite(BEETLE_1, BEETLE_PAL, 2),
      buildSprite(BEETLE_2, BEETLE_PAL, 2)
    ],
    coin: COIN_FRAMES.map((frame) => buildSprite(frame, COIN_PAL, 2)),
    spring: {
      idle: buildSprite(SPRING_IDLE, SPRING_PAL, 2),
      compressed: buildSprite(SPRING_COMPRESSED, SPRING_PAL, 2)
    },
    tiles: {
      meadow: { top: createTerrainTile('meadow', true), fill: createTerrainTile('meadow', false), platform: createPlatformTile('meadow') },
      canyon: { top: createTerrainTile('canyon', true), fill: createTerrainTile('canyon', false), platform: createPlatformTile('canyon') },
      castle: { top: createTerrainTile('castle', true), fill: createTerrainTile('castle', false), platform: createPlatformTile('castle') }
    },
    props: {
      meadow: { tree: createTreeSprite('meadow'), bush: createBushSprite('meadow') },
      canyon: { tree: createTreeSprite('canyon'), bush: createBushSprite('canyon') },
      castle: { tree: createTreeSprite('castle'), bush: createBushSprite('castle') }
    }
  };

  window.PixelQuest.sprites = sprites;
})();
