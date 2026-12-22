/**
 * constants.js
 * Central configuration, physics constants, scoring values, and game state enums.
 * Attached to window.PixelQuest so the game works cleanly over both HTTP and file://.
 */
window.PixelQuest = window.PixelQuest || {};

window.PixelQuest.Constants = {
  // Logical canvas resolution (16:9 widescreen, scaled crisply by CSS)
  CANVAS_WIDTH: 800,
  CANVAS_HEIGHT: 450,

  // Tile grid size in logical pixels
  TILE_SIZE: 32,

  // Fixed timestep / delta clamp to prevent tunneling on slow frames or tab switches
  MAX_DT: 0.05,
  FIXED_STEP: 1 / 60,

  // Player physics & dimensions (hitbox slightly smaller than sprite for fair feel)
  PLAYER: {
    WIDTH: 22,
    HEIGHT: 30,
    SPRITE_WIDTH: 32,
    SPRITE_HEIGHT: 32,
    MOVE_SPEED: 225,        // Max horizontal speed (px/s)
    GROUND_ACCEL: 1900,     // Horizontal acceleration on ground
    GROUND_FRICTION: 1700,  // Horizontal deceleration on ground
    AIR_ACCEL: 1300,        // Horizontal acceleration in air
    AIR_FRICTION: 380,      // Gentle drag in air
    JUMP_FORCE: -495,       // Initial jump velocity (px/s)
    SPRING_FORCE: -660,     // Spring mushroom bounce velocity
    STOMP_BOUNCE: -340,     // Upward bounce after stomping an enemy
    GRAVITY: 1380,          // Downward gravity acceleration (px/s^2)
    MAX_FALL_SPEED: 680,    // Terminal velocity
    COYOTE_TIME: 0.11,      // Grace period after walking off a ledge (s)
    JUMP_BUFFER_TIME: 0.12, // Grace period pressing jump before landing (s)
    JUMP_CUT_MULTIPLIER: 0.5, // Variable jump height when releasing jump early
    INVULN_DURATION: 1.5,   // Invulnerability window after taking damage (s)
    MAX_LIVES: 3,
    CEILING_Y: -64          // Soft upper boundary so player cannot escape above screen
  },

  // Score rewards
  SCORE: {
    COIN: 100,
    STOMP_SLIME: 200,
    STOMP_BAT: 250,
    CHECKPOINT: 150,
    LEVEL_CLEAR: 500,
    LIFE_BONUS: 100
  },

  // Explicit game state machine values
  STATES: {
    MENU: 'menu',
    INSTRUCTIONS: 'instructions',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVEL_COMPLETE: 'level_complete',
    GAME_COMPLETE: 'game_complete',
    GAME_OVER: 'game_over'
  },

  // Storage key for persistent high score
  STORAGE_KEY: 'pixel_quest_high_score_v1'
};
