/**
 * entities.js
 * Interactive world entities: coins, enemies (slime, bat, spiky beetle),
 * moving platforms, spring mushrooms, checkpoints, particles, and floating score popups.
 */
(function () {
  window.PixelQuest = window.PixelQuest || {};

  /** Axis-Aligned Bounding Box overlap test. */
  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  /** Moving platform that oscillates horizontally or vertically and carries the player. */
  class MovingPlatform {
    constructor(def) {
      this.x = def.x;
      this.y = def.y;
      this.w = def.w;
      this.h = def.h;
      this.axis = def.axis; // 'x' or 'y'
      this.min = def.min;
      this.max = def.max;
      this.speed = def.speed || 65;
      this.dir = 1;
      this.dx = 0;
      this.dy = 0;
    }

    update(dt) {
      const prevX = this.x;
      const prevY = this.y;

      if (this.axis === 'x') {
        this.x += this.speed * this.dir * dt;
        if (this.x <= this.min) {
          this.x = this.min;
          this.dir = 1;
        } else if (this.x >= this.max) {
          this.x = this.max;
          this.dir = -1;
        }
      } else {
        this.y += this.speed * this.dir * dt;
        if (this.y <= this.min) {
          this.y = this.min;
          this.dir = 1;
        } else if (this.y >= this.max) {
          this.y = this.max;
          this.dir = -1;
        }
      }

      this.dx = this.x - prevX;
      this.dy = this.y - prevY;
    }
  }

  /** Collectible spinning coin with gentle vertical bobbing. */
  class Coin {
    constructor(def, index = 0) {
      this.x = def.x;
      this.baseY = def.y;
      this.y = def.y;
      this.w = 20;
      this.h = 20;
      this.collected = false;
      this.phase = index * 0.55;
      this.frame = 0;
    }

    update(dt, time) {
      if (this.collected) return;
      this.y = this.baseY + Math.sin(time * 4 + this.phase) * 3.5;
      this.frame = Math.floor((time * 7 + this.phase) % 4);
    }

    /** Slightly generous pickup box makes collecting coins feel great. */
    getPickupBox() {
      return {
        x: this.x - 4,
        y: this.y - 4,
        w: this.w + 8,
        h: this.h + 8
      };
    }
  }

  /** Bouncing mushroom spring pad. */
  class Spring {
    constructor(def) {
      this.x = def.x;
      this.y = def.y;
      this.w = 32;
      this.h = 20;
      this.compressTimer = 0;
    }

    trigger() {
      this.compressTimer = 0.22;
    }

    update(dt) {
      if (this.compressTimer > 0) {
        this.compressTimer = Math.max(0, this.compressTimer - dt);
      }
    }
  }

  /** Patrolling or flying enemy. */
  class Enemy {
    constructor(def) {
      this.type = def.type; // 'slimeGreen' | 'slimePurple' | 'bat' | 'beetle'
      this.x = def.x;
      this.baseY = def.y;
      this.y = def.y;
      this.minX = def.minX;
      this.maxX = def.maxX;
      this.speed = def.speed || 65;
      this.dir = 1;
      this.amp = def.amp || 18;
      this.alive = true;
      this.deathTimer = 0;
      this.animTimer = Math.random() * 10;

      // Hitboxes sized cleanly inside sprites for fair collisions
      if (this.type === 'bat') {
        this.w = 28;
        this.h = 18;
        this.stompable = true;
        this.points = window.PixelQuest.Constants.SCORE.STOMP_BAT;
      } else if (this.type === 'beetle') {
        this.w = 30;
        this.h = 20;
        this.stompable = false; // Spiky shell hurts even from above!
        this.points = 0;
      } else {
        this.w = 26;
        this.h = 18;
        this.stompable = true;
        this.points = window.PixelQuest.Constants.SCORE.STOMP_SLIME;
      }
    }

    update(dt) {
      if (!this.alive) {
        this.deathTimer = Math.max(0, this.deathTimer - dt);
        return;
      }
      this.animTimer += dt;
      this.x += this.speed * this.dir * dt;
      if (this.x <= this.minX) {
        this.x = this.minX;
        this.dir = 1;
      } else if (this.x + this.w >= this.maxX) {
        this.x = this.maxX - this.w;
        this.dir = -1;
      }

      if (this.type === 'bat') {
        this.y = this.baseY + Math.sin(this.animTimer * 4.2) * this.amp;
      }
    }

    stomp() {
      this.alive = false;
      this.deathTimer = 0.25;
    }

    getHitbox() {
      return {
        x: this.x + 2,
        y: this.y + 2,
        w: this.w - 4,
        h: this.h - 2
      };
    }
  }

  /** Lightweight pixel particle for coins, stomps, dust, and confetti. */
  class Particle {
    constructor(x, y, vx, vy, color, size = 4, life = 0.45, gravity = 420) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.color = color;
      this.size = size;
      this.life = life;
      this.maxLife = life;
      this.gravity = gravity;
    }

    update(dt) {
      this.vy += this.gravity * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.life -= dt;
    }
  }

  /** Floating retro score popup (e.g., "+100", "+200", "CHECKPOINT!"). */
  class FloatingText {
    constructor(x, y, text, color = '#ffe169') {
      this.x = x;
      this.y = y;
      this.text = text;
      this.color = color;
      this.life = 0.8;
      this.maxLife = 0.8;
    }

    update(dt) {
      this.y -= 42 * dt;
      this.life -= dt;
    }
  }

  window.PixelQuest.Entities = {
    aabbOverlap,
    MovingPlatform,
    Coin,
    Spring,
    Enemy,
    Particle,
    FloatingText
  };
})();
