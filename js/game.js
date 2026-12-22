/**
 * game.js
 * Core game loop, state machine, collision orchestration, HUD updates,
 * UI screen management, and high-score persistence for Pixel Quest.
 */
(function () {
  window.PixelQuest = window.PixelQuest || {};

  const C = window.PixelQuest.Constants;
  const STATES = C.STATES;
  const E = window.PixelQuest.Entities;
  const audio = window.PixelQuest.audio;

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new window.PixelQuest.Renderer(this.canvas);
      this.input = new window.PixelQuest.InputManager();

      // Persistent high score
      this.highScore = this._loadHighScore();

      // Core state
      this.state = STATES.MENU;
      this.previousState = STATES.MENU;
      this.levelIndex = 0;
      this.score = 0;
      this.lives = C.PLAYER.MAX_LIVES;
      this.coinsCollected = 0;
      this.totalCoins = 0;
      this.checkpointReached = false;
      this.levelTime = 0;

      // World objects
      this.level = null;
      this.player = null;
      this.coins = [];
      this.enemies = [];
      this.movingPlatforms = [];
      this.springs = [];
      this.particles = [];
      this.floatingTexts = [];

      // Camera & juice effects
      this.cameraX = 0;
      this.time = 0;
      this.lastFrameTime = 0;
      this.accumulator = 0;
      this.shakeTimer = 0;
      this.shakeMagnitude = 0;
      this.hurtFlash = 0;
      this.rafId = null;

      // Cache DOM elements
      this._cacheUI();
      this._bindUI();
      this._bindShortcuts();

      // Load Level 1 as a live animated backdrop on the Main Menu
      this.loadLevel(0, true);
      this._updateMuteUI();
      this._syncOverlays();
      this._updateHUD();

      // Start the animation loop
      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame((now) => this._loop(now));
    }

    _cacheUI() {
      this.ui = {
        hud: document.getElementById('hud'),
        hudHearts: document.getElementById('hud-hearts'),
        hudScore: document.getElementById('hud-score'),
        hudCoins: document.getElementById('hud-coins'),
        hudLevel: document.getElementById('hud-level'),
        hudMuteBtn: document.getElementById('btn-mute'),
        hudPauseBtn: document.getElementById('btn-pause'),
        touchControls: document.getElementById('touch-controls'),

        menuOverlay: document.getElementById('overlay-menu'),
        menuHighScore: document.getElementById('menu-high-score'),
        instructionsOverlay: document.getElementById('overlay-instructions'),
        pauseOverlay: document.getElementById('overlay-pause'),
        pauseStats: document.getElementById('pause-stats'),
        levelCompleteOverlay: document.getElementById('overlay-level-complete'),
        lcTitle: document.getElementById('lc-title'),
        lcStats: document.getElementById('lc-stats'),
        gameCompleteOverlay: document.getElementById('overlay-game-complete'),
        gcStats: document.getElementById('gc-stats'),
        gameOverOverlay: document.getElementById('overlay-game-over'),
        goStats: document.getElementById('go-stats')
      };
    }

    _bindUI() {
      // Unlock Web Audio on any user click
      document.addEventListener('pointerdown', () => audio.unlock(), { once: true });

      // Main Menu
      document.getElementById('btn-play').addEventListener('click', () => {
        audio.play('uiClick');
        this.startNewGame(0);
      });

      document.getElementById('btn-instructions').addEventListener('click', () => {
        audio.play('uiClick');
        this.previousState = this.state;
        this.state = STATES.INSTRUCTIONS;
        this._syncOverlays();
      });

      // Level select pills on main menu (great for playing or manual test demos)
      document.querySelectorAll('[data-start-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-start-level'));
          if (!Number.isNaN(idx) && idx >= 0 && idx < window.PixelQuest.Levels.length) {
            audio.play('uiClick');
            this.startNewGame(idx);
          }
        });
      });

      // Instructions Back
      document.getElementById('btn-instructions-back').addEventListener('click', () => {
        audio.play('uiClick');
        this.state = this.previousState || STATES.MENU;
        this._syncOverlays();
      });

      // HUD buttons
      this.ui.hudPauseBtn.addEventListener('click', () => {
        this.togglePause();
      });

      this.ui.hudMuteBtn.addEventListener('click', () => {
        audio.toggleMute();
        this._updateMuteUI();
      });

      // Pause overlay
      document.getElementById('btn-resume').addEventListener('click', () => {
        this.togglePause();
      });
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        audio.play('uiClick');
        this.restartCurrentLevel();
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        audio.play('uiClick');
        this.returnToMenu();
      });

      // Level Complete overlay
      document.getElementById('btn-next-level').addEventListener('click', () => {
        audio.play('uiClick');
        this.nextLevel();
      });
      document.getElementById('btn-lc-restart').addEventListener('click', () => {
        audio.play('uiClick');
        this.restartCurrentLevel();
      });
      document.getElementById('btn-lc-menu').addEventListener('click', () => {
        audio.play('uiClick');
        this.returnToMenu();
      });

      // Game Complete (Victory!) overlay
      document.getElementById('btn-play-again').addEventListener('click', () => {
        audio.play('uiClick');
        this.startNewGame(0);
      });
      document.getElementById('btn-gc-menu').addEventListener('click', () => {
        audio.play('uiClick');
        this.returnToMenu();
      });

      // Game Over overlay
      document.getElementById('btn-gameover-restart').addEventListener('click', () => {
        audio.play('uiClick');
        this.restartAfterGameOver();
      });
      document.getElementById('btn-gameover-menu').addEventListener('click', () => {
        audio.play('uiClick');
        this.returnToMenu();
      });

      // Mobile touch controls
      this.input.bindTouchButton(document.getElementById('touch-left'), 'left');
      this.input.bindTouchButton(document.getElementById('touch-right'), 'right');
      this.input.bindTouchButton(document.getElementById('touch-jump'), 'jump');
    }

    _bindShortcuts() {
      this.input.onFirstGesture = () => audio.unlock();

      this.input.onPauseToggle = () => {
        if (this.state === STATES.INSTRUCTIONS) {
          audio.play('uiClick');
          this.state = this.previousState || STATES.MENU;
          this._syncOverlays();
          return;
        }
        if (this.state === STATES.PLAYING || this.state === STATES.PAUSED) {
          this.togglePause();
        }
      };

      this.input.onRestartKey = () => {
        if (
          this.state === STATES.PLAYING ||
          this.state === STATES.PAUSED ||
          this.state === STATES.LEVEL_COMPLETE
        ) {
          audio.play('uiClick');
          this.restartCurrentLevel();
        } else if (this.state === STATES.GAME_OVER) {
          audio.play('uiClick');
          this.restartAfterGameOver();
        } else if (this.state === STATES.GAME_COMPLETE) {
          audio.play('uiClick');
          this.startNewGame(0);
        }
      };

      this.input.onMuteKey = () => {
        audio.toggleMute();
        this._updateMuteUI();
      };

      // Auto-pause when tab becomes hidden so player never dies unexpectedly
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.state === STATES.PLAYING) {
          this.state = STATES.PAUSED;
          this._syncOverlays();
        }
      });
    }

    // ---- State Transitions ----

    startNewGame(startIndex = 0) {
      this.score = 0;
      this.levelStartScore = 0;
      this.lives = C.PLAYER.MAX_LIVES;
      this.loadLevel(startIndex, false);
      this.input.clearAll();
      this.state = STATES.PLAYING;
      this._syncOverlays();
      this._updateHUD();
    }

    loadLevel(index, keepMenu = false) {
      const clamped = Math.max(0, Math.min(window.PixelQuest.Levels.length - 1, index));
      this.levelIndex = clamped;
      this.level = window.PixelQuest.Levels[clamped]();

      this.coins = this.level.coins.map((c, i) => new E.Coin(c, i));
      this.totalCoins = this.coins.length;
      this.coinsCollected = 0;
      this.enemies = this.level.enemies.map((e) => new E.Enemy(e));
      this.movingPlatforms = this.level.movingPlatforms.map((m) => new E.MovingPlatform(m));
      this.springs = this.level.springs.map((s) => new E.Spring(s));
      this.particles = [];
      this.floatingTexts = [];
      this.checkpointReached = false;
      this.levelTime = 0;
      this.shakeTimer = 0;
      this.hurtFlash = 0;

      if (!this.player) {
        this.player = new window.PixelQuest.Player(this.level.spawn.x, this.level.spawn.y);
      } else {
        this.player.reset(this.level.spawn.x, this.level.spawn.y);
      }

      this.cameraX = 0;
      if (!keepMenu) {
        this._updateHUD();
      }
    }

    togglePause() {
      if (this.state === STATES.PLAYING) {
        audio.play('pause');
        this.input.clearAll();
        this.state = STATES.PAUSED;
      } else if (this.state === STATES.PAUSED) {
        audio.play('pause');
        this.input.clearAll();
        this.state = STATES.PLAYING;
        this.lastFrameTime = performance.now();
      }
      this._syncOverlays();
    }

    restartCurrentLevel() {
      this.lives = Math.max(1, this.lives);
      // Reset score delta? Keeping current lives & reloading level cleanly:
      if (this.state === STATES.GAME_OVER) {
        this.lives = C.PLAYER.MAX_LIVES;
        this.score = 0;
      }
      // Subtract level coins if restarting mid-level? Simple & fair: keep score at level start snapshot
      this.loadLevel(this.levelIndex, false);
      this.score = this.levelStartScore != null ? this.levelStartScore : 0;
      this.input.clearAll();
      this.state = STATES.PLAYING;
      this._syncOverlays();
      this._updateHUD();
    }

    restartAfterGameOver() {
      this.lives = C.PLAYER.MAX_LIVES;
      this.score = 0;
      this.levelStartScore = 0;
      this.loadLevel(0, false);
      this.input.clearAll();
      this.state = STATES.PLAYING;
      this._syncOverlays();
      this._updateHUD();
    }

    nextLevel() {
      if (this.levelIndex + 1 < window.PixelQuest.Levels.length) {
        this.loadLevel(this.levelIndex + 1, false);
        this.levelStartScore = this.score;
        this.input.clearAll();
        this.state = STATES.PLAYING;
        this._syncOverlays();
        this._updateHUD();
      } else {
        this.state = STATES.GAME_COMPLETE;
        this._syncOverlays();
      }
    }

    returnToMenu() {
      this.input.clearAll();
      this.loadLevel(0, true);
      this.state = STATES.MENU;
      this._syncOverlays();
    }

    // ---- Main Fixed-Timestep Loop ----

    _loop(now) {
      try {
        const rawDt = (now - this.lastFrameTime) / 1000;
        this.lastFrameTime = now;
        const dt = Math.min(C.MAX_DT, Math.max(0, rawDt));

        this.time += dt;

        if (this.state === STATES.PLAYING) {
          this.accumulator += dt;
          while (this.accumulator >= C.FIXED_STEP) {
            this._updatePlaying(C.FIXED_STEP);
            this.accumulator -= C.FIXED_STEP;
          }
        } else if (this.state === STATES.MENU || this.state === STATES.INSTRUCTIONS) {
          // Keep the menu background lively!
          this.coins.forEach((c) => c.update(dt, this.time));
          this.enemies.forEach((e) => e.update(dt));
          this.movingPlatforms.forEach((mp) => mp.update(dt));
        } else if (
          this.state === STATES.LEVEL_COMPLETE ||
          this.state === STATES.GAME_COMPLETE
        ) {
          // Keep celebration confetti falling nicely
          this._updateParticles(dt);
          this._updateFloatingTexts(dt);
        }

        // Decay screen juice timers
        if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.8);

        // Render frame
        this.renderer.render({
          level: this.level,
          player: this.player,
          coins: this.coins,
          enemies: this.enemies,
          movingPlatforms: this.movingPlatforms,
          springs: this.springs,
          particles: this.particles,
          floatingTexts: this.floatingTexts,
          cameraX: this.cameraX,
          time: this.time,
          shakeTimer: this.shakeTimer,
          shakeMagnitude: this.shakeMagnitude,
          hurtFlash: this.hurtFlash,
          checkpointReached: this.checkpointReached
        });
      } catch (err) {
        console.error('Pixel Quest frame error:', err);
      }

      this.rafId = requestAnimationFrame((t) => this._loop(t));
    }

    _updatePlaying(dt) {
      this.levelTime += dt;

      // Update moving world elements first so player can ride them accurately
      this.movingPlatforms.forEach((mp) => mp.update(dt));
      this.springs.forEach((sp) => sp.update(dt));
      this.coins.forEach((c) => c.update(dt, this.time));
      this.enemies.forEach((e) => e.update(dt));

      // Update player physics & solid collisions
      this.player.update(
        dt,
        this.input,
        this.level,
        this.movingPlatforms,
        (jx, jy) => {
          audio.play('jump');
          this._spawnDust(jx, jy, 5);
        }
      );

      // Update particles & score popups
      this._updateParticles(dt);
      this._updateFloatingTexts(dt);

      // Check interactions
      this._checkCoins();
      this._checkSprings();
      this._checkCheckpoint();
      this._checkEnemies();
      this._checkSpikes();
      this._checkPitFall();
      this._checkGoal();

      // Smooth horizontal camera follow clamped inside level width
      const targetCamX = this.player.x - C.CANVAS_WIDTH * 0.36;
      const maxCamX = Math.max(0, this.level.width - C.CANVAS_WIDTH);
      const clampedTarget = Math.max(0, Math.min(maxCamX, targetCamX));
      this.cameraX += (clampedTarget - this.cameraX) * Math.min(1, dt * 8.5);
    }

    _checkCoins() {
      const pBox = {
        x: this.player.x,
        y: this.player.y,
        w: this.player.w,
        h: this.player.h
      };

      for (let i = 0; i < this.coins.length; i++) {
        const coin = this.coins[i];
        if (coin.collected) continue;
        if (E.aabbOverlap(pBox, coin.getPickupBox())) {
          coin.collected = true;
          this.coinsCollected += 1;
          this._addScore(C.SCORE.COIN);
          audio.play('coin');
          this._spawnBurst(coin.x + 10, coin.y + 10, '#ffe169', 7);
          this.floatingTexts.push(new E.FloatingText(coin.x + 10, coin.y - 4, `+${C.SCORE.COIN}`));
          this._updateHUD();
        }
      }
    }

    _checkSprings() {
      const p = this.player;
      if (p.vy < 0) return;

      const feet = {
        x: p.x + 2,
        y: p.y + p.h - 8,
        w: p.w - 4,
        h: 12
      };

      for (let i = 0; i < this.springs.length; i++) {
        const sp = this.springs[i];
        if (E.aabbOverlap(feet, sp)) {
          sp.trigger();
          p.bounce(C.PLAYER.SPRING_FORCE);
          audio.play('spring');
          this._spawnBurst(sp.x + 16, sp.y, '#ff8fab', 8);
          break;
        }
      }
    }

    _checkCheckpoint() {
      const cp = this.level.checkpoint;
      if (!cp || this.checkpointReached) return;
      const box = { x: cp.x - 10, y: cp.y - 54, w: 28, h: 54 };
      if (E.aabbOverlap(this.player, box)) {
        this.checkpointReached = true;
        this._addScore(C.SCORE.CHECKPOINT);
        audio.play('checkpoint');
        this._spawnBurst(cp.x + 6, cp.y - 40, '#7ef09e', 14);
        this.floatingTexts.push(new E.FloatingText(cp.x + 8, cp.y - 58, 'CHECKPOINT!', '#7ef09e'));
        this._updateHUD();
      }
    }

    _checkEnemies() {
      const p = this.player;
      const pHurt = p.getHurtbox();

      for (let i = 0; i < this.enemies.length; i++) {
        const en = this.enemies[i];
        if (!en.alive) continue;
        const eBox = en.getHitbox();
        if (!E.aabbOverlap(pHurt, eBox)) continue;

        // Check if player landed cleanly from above on a stompable enemy
        const isStomp =
          en.stompable &&
          p.vy > 0 &&
          p.y + p.h - p.vy * C.FIXED_STEP <= eBox.y + eBox.h * 0.65;

        if (isStomp) {
          en.stomp();
          p.bounce(C.PLAYER.STOMP_BOUNCE);
          this._addScore(en.points);
          audio.play('stomp');
          this._shake(0.14, 4);
          this._spawnBurst(en.x + en.w / 2, en.y + en.h / 2, en.type === 'bat' ? '#cfa1ff' : '#7ef09e', 10);
          this.floatingTexts.push(
            new E.FloatingText(en.x + en.w / 2, en.y - 6, `+${en.points}`, '#9bf6ff')
          );
          this._updateHUD();
        } else if (p.invulnTimer <= 0) {
          this._damagePlayer(false, en.x + en.w / 2);
          break;
        }
      }
    }

    _checkSpikes() {
      if (this.player.invulnTimer > 0) return;
      const pHurt = this.player.getHurtbox();
      for (let i = 0; i < this.level.spikes.length; i++) {
        if (E.aabbOverlap(pHurt, this.level.spikes[i])) {
          this._damagePlayer(false, this.level.spikes[i].x + this.level.spikes[i].w / 2);
          return;
        }
      }
    }

    _checkPitFall() {
      if (this.player.y > this.level.height + 52) {
        this._damagePlayer(true, this.player.x);
      }
    }

    _damagePlayer(fromPit, hazardCenterX) {
      this.lives = Math.max(0, this.lives - 1);
      audio.play('hurt');
      this._shake(0.24, 7);
      this.hurtFlash = 1;
      this._spawnBurst(
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h / 2,
        '#ff4d6d',
        12
      );
      this._updateHUD();

      if (this.lives <= 0) {
        this._saveHighScore();
        audio.play('gameOver');
        this.input.clearAll();
        this.state = STATES.GAME_OVER;
        this._syncOverlays();
        return;
      }

      if (fromPit) {
        // Respawn at mid-level checkpoint (if active) or level start
        const respawnX =
          this.checkpointReached && this.level.checkpoint
            ? this.level.checkpoint.x
            : this.level.spawn.x;
        const respawnY =
          this.checkpointReached && this.level.checkpoint
            ? this.level.checkpoint.y - this.player.h - 2
            : this.level.spawn.y;
        this.player.reset(respawnX, respawnY);
        this.player.grantInvulnerability(C.PLAYER.INVULN_DURATION);
        this.cameraX = Math.max(
          0,
          Math.min(this.level.width - C.CANVAS_WIDTH, respawnX - C.CANVAS_WIDTH * 0.36)
        );
      } else {
        // Knockback bounce + brief invulnerability frames
        const dir = this.player.x + this.player.w / 2 >= hazardCenterX ? 1 : -1;
        this.player.vx = dir * 190;
        this.player.vy = -310;
        this.player.grounded = false;
        this.player.grantInvulnerability(C.PLAYER.INVULN_DURATION);
      }
    }

    _checkGoal() {
      const g = this.level.goal;
      const goalBox = { x: g.x - 10, y: g.y - 90, w: 38, h: 90 };
      if (!E.aabbOverlap(this.player, goalBox)) return;

      this.input.clearAll();
      this._addScore(C.SCORE.LEVEL_CLEAR);

      const isFinalLevel = this.levelIndex === window.PixelQuest.Levels.length - 1;
      if (isFinalLevel) {
        this._addScore(this.lives * C.SCORE.LIFE_BONUS);
        audio.play('gameComplete');
        this.state = STATES.GAME_COMPLETE;
      } else {
        audio.play('levelComplete');
        this.state = STATES.LEVEL_COMPLETE;
      }

      this._saveHighScore();
      this._spawnConfetti(g.x + 8, g.y - 68, 42);
      this._updateHUD();
      this._syncOverlays();
    }

    // ---- Effects Helpers ----

    _addScore(pts) {
      this.score += pts;
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }
    }

    _shake(duration, magnitude) {
      this.shakeTimer = duration;
      this.shakeMagnitude = magnitude;
    }

    _spawnDust(x, y, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push(
          new E.Particle(
            x + (Math.random() - 0.5) * 14,
            y - 2,
            (Math.random() - 0.5) * 65,
            -25 - Math.random() * 45,
            '#e8f5e9',
            4,
            0.28 + Math.random() * 0.14,
            180
          )
        );
      }
    }

    _spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const speed = 70 + Math.random() * 110;
        this.particles.push(
          new E.Particle(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 40,
            color,
            4,
            0.35 + Math.random() * 0.2,
            340
          )
        );
      }
    }

    _spawnConfetti(x, y, count) {
      const colors = ['#ffe169', '#ff4d6d', '#4cc9f0', '#7ef09e', '#ffffff', '#ff9f43'];
      for (let i = 0; i < count; i++) {
        this.particles.push(
          new E.Particle(
            x + (Math.random() - 0.5) * 50,
            y + (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 240,
            -120 - Math.random() * 200,
            colors[i % colors.length],
            5,
            1.4 + Math.random() * 0.9,
            260
          )
        );
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        this.particles[i].update(dt);
        if (this.particles[i].life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }

    _updateFloatingTexts(dt) {
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        this.floatingTexts[i].update(dt);
        if (this.floatingTexts[i].life <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }
    }

    // ---- HUD & Overlays ----

    _updateHUD() {
      // Hearts
      let heartsHTML = '';
      for (let i = 0; i < C.PLAYER.MAX_LIVES; i++) {
        const src = i < this.lives ? 'assets/heart-icon.svg' : 'assets/heart-empty.svg';
        heartsHTML += `<img class="hud-heart ${i < this.lives ? '' : 'lost'}" src="${src}" alt="Life ${i + 1}" />`;
      }
      this.ui.hudHearts.innerHTML = heartsHTML;
      this.ui.hudScore.textContent = String(this.score).padStart(6, '0');
      this.ui.hudCoins.textContent = `${this.coinsCollected}/${this.totalCoins}`;
      this.ui.hudLevel.textContent = `L${this.level.id}/3 · ${this.level.name}`;
    }

    _updateMuteUI() {
      const muted = audio.isMuted();
      this.ui.hudMuteBtn.textContent = muted ? '🔇' : '🔊';
      this.ui.hudMuteBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
      this.ui.hudMuteBtn.title = muted ? 'Unmute Sound (M)' : 'Mute Sound (M)';
    }

    _syncOverlays() {
      const show = (el, visible) => {
        el.classList.toggle('hidden', !visible);
      };

      const inGameplay = this.state === STATES.PLAYING;
      const showHud = this.state !== STATES.MENU && this.state !== STATES.INSTRUCTIONS;

      show(this.ui.hud, showHud);
      show(this.ui.touchControls, inGameplay);
      show(this.ui.menuOverlay, this.state === STATES.MENU);
      show(this.ui.instructionsOverlay, this.state === STATES.INSTRUCTIONS);
      show(this.ui.pauseOverlay, this.state === STATES.PAUSED);
      show(this.ui.levelCompleteOverlay, this.state === STATES.LEVEL_COMPLETE);
      show(this.ui.gameCompleteOverlay, this.state === STATES.GAME_COMPLETE);
      show(this.ui.gameOverOverlay, this.state === STATES.GAME_OVER);

      this.ui.menuHighScore.textContent = `BEST: ${String(this.highScore).padStart(6, '0')}`;

      if (this.state === STATES.PAUSED) {
        this.ui.pauseStats.innerHTML = `
          <div><span>LEVEL</span><strong>${this.level.id} - ${this.level.name}</strong></div>
          <div><span>SCORE</span><strong>${String(this.score).padStart(6, '0')}</strong></div>
          <div><span>COINS</span><strong>${this.coinsCollected} / ${this.totalCoins}</strong></div>
          <div><span>LIVES</span><strong>${this.lives} / ${C.PLAYER.MAX_LIVES}</strong></div>
        `;
      } else if (this.state === STATES.LEVEL_COMPLETE) {
        this.ui.lcTitle.textContent = `LEVEL ${this.level.id} CLEAR!`;
        this.ui.lcStats.innerHTML = `
          <div><span>AREA</span><strong>${this.level.name}</strong></div>
          <div><span>COINS</span><strong>${this.coinsCollected} / ${this.totalCoins}</strong></div>
          <div><span>CLEAR BONUS</span><strong>+${C.SCORE.LEVEL_CLEAR}</strong></div>
          <div><span>TOTAL SCORE</span><strong>${String(this.score).padStart(6, '0')}</strong></div>
        `;
      } else if (this.state === STATES.GAME_COMPLETE) {
        this.ui.gcStats.innerHTML = `
          <div><span>FINAL SCORE</span><strong>${String(this.score).padStart(6, '0')}</strong></div>
          <div><span>LIFE BONUS</span><strong>+${this.lives * C.SCORE.LIFE_BONUS}</strong></div>
          <div><span>LIVES LEFT</span><strong>${this.lives} / ${C.PLAYER.MAX_LIVES}</strong></div>
          <div><span>BEST SCORE</span><strong>${String(this.highScore).padStart(6, '0')}</strong></div>
        `;
      } else if (this.state === STATES.GAME_OVER) {
        this.ui.goStats.innerHTML = `
          <div><span>REACHED</span><strong>L${this.level.id} · ${this.level.name}</strong></div>
          <div><span>COINS</span><strong>${this.coinsCollected} / ${this.totalCoins}</strong></div>
          <div><span>SCORE</span><strong>${String(this.score).padStart(6, '0')}</strong></div>
          <div><span>BEST SCORE</span><strong>${String(this.highScore).padStart(6, '0')}</strong></div>
        `;
      }
    }

    _loadHighScore() {
      try {
        const val = parseInt(localStorage.getItem(C.STORAGE_KEY) || '0', 10);
        return Number.isFinite(val) && val > 0 ? val : 0;
      } catch (_) {
        return 0;
      }
    }

    _saveHighScore() {
      try {
        if (this.score > this._loadHighScore()) {
          localStorage.setItem(C.STORAGE_KEY, String(this.score));
        }
      } catch (_) {}
    }
  }

  // Wait for DOM ready and launch Pixel Quest safely
  window.addEventListener('DOMContentLoaded', () => {
    try {
      // Track score at start of each level so Restart resets cleanly
      const game = new Game();
      game.levelStartScore = 0;

      // Wrap nextLevel / startNewGame snapshots (already handled inside class cleanly)
      window.PixelQuest.instance = game;
    } catch (err) {
      console.error('Failed to initialize Pixel Quest:', err);
    }
  });
})();
