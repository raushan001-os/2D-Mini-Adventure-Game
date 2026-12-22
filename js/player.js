/**
 * player.js
 * Player character physics, animation state machine, coyote time, jump buffering,
 * variable jump height, and reliable axis-separated collision resolution.
 */
(function () {
  window.PixelQuest = window.PixelQuest || {};
  const C = window.PixelQuest.Constants;

  class Player {
    constructor(x, y) {
      this.w = C.PLAYER.WIDTH;
      this.h = C.PLAYER.HEIGHT;
      this.reset(x, y);
    }

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1; // 1 = right, -1 = left
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.invulnTimer = 0;
      this.animTimer = 0;
      this.animState = 'idle'; // 'idle' | 'run' | 'jump' | 'fall'
      this.standingPlatform = null;
      this.squashX = 1;
      this.squashY = 1;
    }

    /**
     * Updates velocity, handles buffered jumping, resolves collisions against
     * solids + moving platforms, and strictly clamps player inside level bounds.
     */
    update(dt, input, level, movingPlatforms, onJump) {
      const P = C.PLAYER;
      const wasGrounded = this.grounded;

      // Update timers
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

      // Carry player along with the moving platform they stood on last frame
      if (this.standingPlatform) {
        this.x += this.standingPlatform.dx;
        this.y += this.standingPlatform.dy;
      }

      // Queue jump input for snappy jump buffering
      if (input.consumeJumpPressed()) {
        this.jumpBufferTimer = P.JUMP_BUFFER_TIME;
      }

      // Horizontal movement with smooth acceleration & deceleration
      const moveDir = (input.isRight() ? 1 : 0) - (input.isLeft() ? 1 : 0);
      const accel = this.grounded ? P.GROUND_ACCEL : P.AIR_ACCEL;
      const friction = this.grounded ? P.GROUND_FRICTION : P.AIR_FRICTION;

      if (moveDir !== 0) {
        this.vx += moveDir * accel * dt;
        this.facing = moveDir;
        if (Math.abs(this.vx) > P.MOVE_SPEED) {
          this.vx = moveDir * P.MOVE_SPEED;
        }
      } else {
        if (Math.abs(this.vx) <= friction * dt) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * friction * dt;
        }
      }

      // Execute jump if buffered and within grounded/coyote grace window
      if (this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0)) {
        this.vy = P.JUMP_FORCE;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.standingPlatform = null;
        this.squashX = 0.8;
        this.squashY = 1.22;
        if (onJump) onJump(this.x + this.w / 2, this.y + this.h);
      }

      // Variable jump height: release jump early for smaller precision hops
      if (this.vy < -120 && !input.isJumpHeld()) {
        this.vy *= Math.pow(P.JUMP_CUT_MULTIPLIER, dt * 10);
      }

      // Apply gravity (clamped to terminal velocity)
      this.vy = Math.min(P.MAX_FALL_SPEED, this.vy + P.GRAVITY * dt);

      // --- X-Axis movement & solid terrain collision ---
      this.x += this.vx * dt;
      for (let i = 0; i < level.solids.length; i++) {
        const s = level.solids[i];
        if (s.kind === 'platform') continue; // Bridge platforms are one-way from above
        if (this._overlaps(s)) {
          if (this.vx > 0) {
            this.x = s.x - this.w;
            this.vx = 0;
          } else if (this.vx < 0) {
            this.x = s.x + s.w;
            this.vx = 0;
          }
        }
      }

      // Clamp strictly inside horizontal level boundaries
      if (this.x < 0) {
        this.x = 0;
        this.vx = 0;
      } else if (this.x + this.w > level.width) {
        this.x = level.width - this.w;
        this.vx = 0;
      }

      // --- Y-Axis movement & collisions ---
      const prevBottom = this.y + this.h;
      this.y += this.vy * dt;
      this.grounded = false;
      this.standingPlatform = null;

      // Solid terrain blocks
      for (let i = 0; i < level.solids.length; i++) {
        const s = level.solids[i];
        if (s.kind === 'platform') {
          // One-way platform: only collide when descending onto the top surface
          if (
            this.vy >= 0 &&
            prevBottom <= s.y + 8 &&
            this.x + this.w > s.x + 2 &&
            this.x < s.x + s.w - 2 &&
            this.y + this.h >= s.y &&
            this.y + this.h <= s.y + s.h + 10
          ) {
            this.y = s.y - this.h;
            this.vy = 0;
            this.grounded = true;
          }
          continue;
        }

        if (this._overlaps(s)) {
          if (this.vy >= 0) {
            this.y = s.y - this.h;
            this.vy = 0;
            this.grounded = true;
          } else if (this.vy < 0) {
            this.y = s.y + s.h;
            this.vy = 0;
          }
        }
      }

      // Moving platforms (one-way rideable from above)
      for (let i = 0; i < movingPlatforms.length; i++) {
        const mp = movingPlatforms[i];
        if (
          this.vy >= 0 &&
          prevBottom <= mp.y + 10 + Math.max(0, -mp.dy) &&
          this.x + this.w > mp.x + 2 &&
          this.x < mp.x + mp.w - 2 &&
          this.y + this.h >= mp.y &&
          this.y + this.h <= mp.y + mp.h + 12
        ) {
          this.y = mp.y - this.h;
          this.vy = 0;
          this.grounded = true;
          this.standingPlatform = mp;
        }
      }

      // Soft upper ceiling boundary
      if (this.y < P.CEILING_Y) {
        this.y = P.CEILING_Y;
        if (this.vy < 0) this.vy = 0;
      }

      // Landing squash effect
      if (!wasGrounded && this.grounded) {
        this.squashX = 1.18;
        this.squashY = 0.84;
      }

      // Refresh coyote time when walking off a ledge without jumping
      if (wasGrounded && !this.grounded && this.vy >= 0) {
        this.coyoteTimer = P.COYOTE_TIME;
      }

      // Smoothly relax squash & stretch back to (1, 1)
      this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
      this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

      // Update animation state
      this.animTimer += dt;
      if (!this.grounded) {
        this.animState = this.vy < 0 ? 'jump' : 'fall';
      } else if (Math.abs(this.vx) > 15) {
        this.animState = 'run';
      } else {
        this.animState = 'idle';
      }
    }

    _overlaps(rect) {
      return (
        this.x < rect.x + rect.w &&
        this.x + this.w > rect.x &&
        this.y < rect.y + rect.h &&
        this.y + this.h > rect.y
      );
    }

    /** Returns hitbox slightly inset for fair enemy/spike detection. */
    getHurtbox() {
      return {
        x: this.x + 2,
        y: this.y + 2,
        w: this.w - 4,
        h: this.h - 2
      };
    }

    bounce(force) {
      this.vy = force;
      this.grounded = false;
      this.standingPlatform = null;
      this.squashX = 0.78;
      this.squashY = 1.24;
    }

    grantInvulnerability(duration = C.PLAYER.INVULN_DURATION) {
      this.invulnTimer = duration;
    }
  }

  window.PixelQuest.Player = Player;
})();
