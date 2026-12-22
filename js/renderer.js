/**
 * renderer.js
 * Renders the pixel-art world onto the Canvas API with crisp nearest-neighbor scaling:
 *   - Multi-layer parallax backgrounds (sky gradient, sun/moon, stars, clouds, hills/spires)
 *   - Biome-themed terrain tiles, floating bridges, moving platforms
 *   - Environmental props (trees, bushes, flowers, animated flickering torches)
 *   - Entities (coins, springs, spikes, checkpoint, checkered finish flag / golden banner)
 *   - Animated hero with facing flip, squash & stretch, and invulnerability blink
 *   - Particles, floating score text, and subtle screen shake
 */
(function () {
  window.PixelQuest = window.PixelQuest || {};
  const C = window.PixelQuest.Constants;
  const T = C.TILE_SIZE;

  const BIOME_SKY = {
    meadow: {
      top: '#48a8f0',
      mid: '#87d0ff',
      bottom: '#d9f4ff',
      hillFar: '#59a66b',
      hillNear: '#3c8c4f',
      cloud: '#ffffff',
      cloudShade: '#d6ecff'
    },
    canyon: {
      top: '#52346e',
      mid: '#d46a4e',
      bottom: '#f9c270',
      hillFar: '#8f4742',
      hillNear: '#69302e',
      cloud: '#ffe0b3',
      cloudShade: '#e8a27b'
    },
    castle: {
      top: '#0f162b',
      mid: '#1f2b4d',
      bottom: '#3a4673',
      hillFar: '#242c47',
      hillNear: '#191f36',
      cloud: '#4a5580',
      cloudShade: '#313959'
    }
  };

  // Pre-generated deterministic star positions for the twilight castle sky
  const STARS = Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 197) % 800),
    y: ((i * 89) % 210) + 10,
    size: i % 5 === 0 ? 3 : 2,
    phase: i * 1.1
  }));

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.sprites = window.PixelQuest.sprites;
    }

    render(state) {
      const ctx = this.ctx;
      const W = C.CANVAS_WIDTH;
      const H = C.CANVAS_HEIGHT;
      const level = state.level;
      const biome = level.biome;
      const camX = Math.round(state.cameraX);
      const time = state.time;

      ctx.imageSmoothingEnabled = false;

      // Apply subtle screen shake on damage / stomp
      ctx.save();
      if (state.shakeTimer > 0) {
        const mag = state.shakeMagnitude * (state.shakeTimer / 0.25);
        ctx.translate(
          Math.round((Math.random() - 0.5) * 2 * mag),
          Math.round((Math.random() - 0.5) * 2 * mag)
        );
      }

      // 1. Sky & celestial bodies
      this._drawSky(ctx, W, H, biome, time, camX);

      // 2. Parallax clouds & distant hills/mountains
      this._drawClouds(ctx, W, biome, time, camX);
      this._drawParallaxHills(ctx, W, H, biome, camX);

      // 3. World-space rendering
      ctx.save();
      ctx.translate(-camX, 0);

      this._drawProps(ctx, level, time, camX, W);
      this._drawSolids(ctx, level, camX, W);
      this._drawMovingPlatforms(ctx, state.movingPlatforms, biome);
      this._drawSpikes(ctx, level.spikes, camX, W);
      this._drawSprings(ctx, state.springs);
      this._drawCheckpoint(ctx, level.checkpoint, state.checkpointReached, time);
      this._drawGoal(ctx, level.goal, biome, time);
      this._drawCoins(ctx, state.coins, camX, W);
      this._drawEnemies(ctx, state.enemies, camX, W);
      this._drawPlayer(ctx, state.player, time);
      this._drawParticles(ctx, state.particles);
      this._drawFloatingTexts(ctx, state.floatingTexts);

      ctx.restore();

      // 4. Subtle brief red tint flash when taking damage
      if (state.hurtFlash > 0) {
        ctx.fillStyle = `rgba(255, 65, 85, ${state.hurtFlash * 0.28})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }

    _drawSky(ctx, W, H, biome, time, camX) {
      const sky = BIOME_SKY[biome] || BIOME_SKY.meadow;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, sky.top);
      grad.addColorStop(0.58, sky.mid);
      grad.addColorStop(1, sky.bottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      if (biome === 'meadow') {
        // Warm pixel sun
        const sx = 660 - camX * 0.02;
        const sy = 76;
        ctx.fillStyle = 'rgba(255, 240, 150, 0.24)';
        ctx.fillRect(sx - 34, sy - 34, 68, 68);
        ctx.fillStyle = '#ffe97d';
        ctx.fillRect(sx - 22, sy - 22, 44, 44);
        ctx.fillStyle = '#fff9c4';
        ctx.fillRect(sx - 16, sy - 16, 26, 26);
      } else if (biome === 'canyon') {
        // Big glowing sunset disc
        const sx = 420 - camX * 0.02;
        const sy = 210;
        ctx.fillStyle = 'rgba(255, 200, 110, 0.22)';
        ctx.fillRect(sx - 56, sy - 56, 112, 112);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(sx - 36, sy - 36, 72, 72);
        ctx.fillStyle = '#ff9f43';
        ctx.fillRect(sx - 36, sy + 8, 72, 28);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(sx - 24, sy - 28, 48, 22);
      } else {
        // Twinkling stars + crescent moon
        STARS.forEach((star) => {
          const alpha = 0.45 + 0.5 * Math.sin(time * 2.5 + star.phase);
          ctx.fillStyle = `rgba(255, 248, 214, ${alpha.toFixed(2)})`;
          ctx.fillRect(star.x, star.y, star.size, star.size);
        });
        const mx = Math.round(650 - camX * 0.015);
        const my = 72;
        ctx.fillStyle = 'rgba(214, 226, 255, 0.12)';
        ctx.fillRect(mx - 28, my - 28, 56, 56);
        ctx.fillStyle = 'rgba(214, 226, 255, 0.16)';
        ctx.fillRect(mx - 22, my - 22, 44, 44);
        // Clean pixel-art crescent moon (no background-color cutout box)
        ctx.fillStyle = '#f2f0d5';
        ctx.fillRect(mx - 12, my - 18, 16, 4);
        ctx.fillRect(mx - 16, my - 14, 14, 4);
        ctx.fillRect(mx - 18, my - 10, 12, 16);
        ctx.fillRect(mx - 16, my + 6, 20, 4);
        ctx.fillRect(mx - 12, my + 10, 22, 4);
        ctx.fillRect(mx + 4, my + 2, 10, 4);
        ctx.fillRect(mx + 8, my + 6, 8, 4);
        ctx.fillStyle = '#fffce6';
        ctx.fillRect(mx - 14, my - 12, 4, 14);
        ctx.fillRect(mx - 10, my - 16, 8, 4);
      }
    }

    _drawClouds(ctx, W, biome, time, camX) {
      const sky = BIOME_SKY[biome] || BIOME_SKY.meadow;
      const cloudDefs = [
        { x: 60, y: 54, w: 92, h: 24, speed: 9 },
        { x: 290, y: 88, w: 72, h: 20, speed: 6 },
        { x: 520, y: 46, w: 108, h: 26, speed: 11 },
        { x: 760, y: 110, w: 80, h: 20, speed: 7 }
      ];

      cloudDefs.forEach((c) => {
        const span = W + 220;
        const px = ((c.x + time * c.speed - camX * 0.12) % span + span) % span - 110;
        ctx.fillStyle = sky.cloudShade;
        ctx.fillRect(Math.round(px), c.y + 8, c.w, c.h - 4);
        ctx.fillStyle = sky.cloud;
        ctx.fillRect(Math.round(px), c.y + 4, c.w, c.h - 8);
        ctx.fillRect(Math.round(px + 14), c.y - 6, c.w - 30, 14);
        ctx.fillRect(Math.round(px + 28), c.y - 12, c.w - 58, 8);
      });
    }

    _drawParallaxHills(ctx, W, H, biome, camX) {
      const sky = BIOME_SKY[biome] || BIOME_SKY.meadow;

      // Far ridge
      ctx.fillStyle = sky.hillFar;
      const farStep = 160;
      const farOffset = -((camX * 0.16) % farStep);
      for (let x = farOffset - farStep; x < W + farStep; x += farStep) {
        const rx = Math.round(x);
        if (biome === 'castle') {
          // Distant castle spires & battlements
          ctx.fillRect(rx, 290, 160, H - 290);
          ctx.fillRect(rx + 24, 240, 32, 50);
          ctx.fillRect(rx + 20, 232, 40, 10);
          ctx.fillRect(rx + 104, 256, 26, 34);
          ctx.fillRect(rx + 100, 248, 34, 10);
          // Warm tiny distant tower windows
          ctx.fillStyle = '#ffbe55';
          ctx.fillRect(rx + 36, 258, 6, 10);
          ctx.fillRect(rx + 114, 270, 6, 8);
          ctx.fillStyle = sky.hillFar;
        } else if (biome === 'canyon') {
          // Stepped flat-top canyon mesas
          ctx.fillRect(rx + 12, 296, 136, H - 296);
          ctx.fillRect(rx + 28, 260, 104, 40);
          ctx.fillRect(rx + 46, 238, 68, 26);
        } else {
          // Rolling green pixel hills
          ctx.fillRect(rx, 316, 160, H - 316);
          ctx.fillRect(rx + 16, 292, 128, 30);
          ctx.fillRect(rx + 40, 274, 80, 22);
        }
      }

      // Near ridge
      ctx.fillStyle = sky.hillNear;
      const nearStep = 200;
      const nearOffset = -((camX * 0.3) % nearStep);
      for (let x = nearOffset - nearStep; x < W + nearStep; x += nearStep) {
        const rx = Math.round(x);
        ctx.fillRect(rx, 348, 200, H - 348);
        ctx.fillRect(rx + 24, 328, 152, 24);
        ctx.fillRect(rx + 56, 312, 88, 20);
      }
    }

    _drawProps(ctx, level, time, camX, W) {
      const propSet = this.sprites.props[level.biome] || this.sprites.props.meadow;
      level.props.forEach((p) => {
        if (p.x + 80 < camX || p.x - 20 > camX + W) return;

        if (p.type === 'tree') {
          ctx.drawImage(propSet.tree, p.x - 16, p.y - 84);
        } else if (p.type === 'bush') {
          ctx.drawImage(propSet.bush, p.x - 8, p.y - 22);
        } else if (p.type === 'flower') {
          // Cute swaying pixel wildflowers
          const sway = Math.round(Math.sin(time * 3 + p.x) * 1);
          ctx.fillStyle = '#2d8a37';
          ctx.fillRect(p.x + 8, p.y - 10, 2, 10);
          ctx.fillRect(p.x + 20, p.y - 8, 2, 8);
          ctx.fillStyle = '#ff6b9d';
          ctx.fillRect(p.x + 6 + sway, p.y - 14, 6, 6);
          ctx.fillStyle = '#ffe169';
          ctx.fillRect(p.x + 8 + sway, p.y - 12, 2, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(p.x + 18, p.y - 12, 6, 6);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(p.x + 20, p.y - 10, 2, 2);
        } else if (p.type === 'torch') {
          // Flickering castle wall torch with warm stepped pixel glow
          const flick = Math.sin(time * 14 + p.x) > 0 ? 0 : 2;
          ctx.fillStyle = 'rgba(255, 175, 64, 0.10)';
          ctx.fillRect(p.x - 12, p.y - 58, 44, 44);
          ctx.fillStyle = 'rgba(255, 195, 90, 0.14)';
          ctx.fillRect(p.x - 4, p.y - 50, 28, 28);
          ctx.fillStyle = '#5c4033';
          ctx.fillRect(p.x + 8, p.y - 30, 4, 30);
          ctx.fillStyle = '#ff6b35';
          ctx.fillRect(p.x + 5, p.y - 40 + flick, 10, 12 - flick);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(p.x + 7, p.y - 36 + flick, 6, 6);
          ctx.fillStyle = '#fff9c4';
          ctx.fillRect(p.x + 8, p.y - 34 + flick, 4, 4);
        }
      });
    }

    _drawSolids(ctx, level, camX, W) {
      const tileSet = this.sprites.tiles[level.biome] || this.sprites.tiles.meadow;

      for (let i = 0; i < level.solids.length; i++) {
        const s = level.solids[i];
        if (s.x + s.w < camX || s.x > camX + W) continue;

        if (s.kind === 'platform') {
          for (let px = s.x; px < s.x + s.w; px += T) {
            ctx.drawImage(tileSet.platform, px, s.y);
          }
          continue;
        }

        // Solid terrain block
        for (let py = s.y; py < s.y + s.h; py += T) {
          const isTop = py === s.y;
          const tile = isTop ? tileSet.top : tileSet.fill;
          for (let px = s.x; px < s.x + s.w; px += T) {
            ctx.drawImage(tile, px, py);
          }
        }
      }
    }

    _drawMovingPlatforms(ctx, platforms, biome) {
      const tileSet = this.sprites.tiles[biome] || this.sprites.tiles.meadow;
      platforms.forEach((mp) => {
        // Subtle glow track indicator behind moving platform
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        if (mp.axis === 'x') {
          ctx.fillRect(mp.min + mp.w / 2 - 4, mp.y + 6, mp.max - mp.min + 8, 3);
        } else {
          ctx.fillRect(mp.x + mp.w / 2 - 1, mp.min + 8, 3, mp.max - mp.min);
        }

        const rx = Math.round(mp.x);
        const ry = Math.round(mp.y);
        for (let px = 0; px < mp.w; px += T) {
          ctx.drawImage(tileSet.platform, rx + px, ry);
        }
        // Bright gold trim ends so players spot moving platforms instantly
        ctx.fillStyle = '#ffe169';
        ctx.fillRect(rx, ry, 4, 4);
        ctx.fillRect(rx + mp.w - 4, ry, 4, 4);
      });
    }

    _drawSpikes(ctx, spikes, camX, W) {
      spikes.forEach((sp) => {
        if (sp.x + sp.w < camX || sp.x > camX + W) return;
        const count = 3;
        const sw = sp.w / count;
        for (let i = 0; i < count; i++) {
          const bx = sp.x + i * sw;
          const by = sp.y + sp.h;
          ctx.fillStyle = '#4a5568';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + sw / 2, sp.y);
          ctx.lineTo(bx + sw, by);
          ctx.closePath();
          ctx.fill();

          // Bright metallic edge + warning tip
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(bx + 2, by);
          ctx.lineTo(bx + sw / 2, sp.y + 2);
          ctx.lineTo(bx + sw / 2, by);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#ff4d6d';
          ctx.fillRect(Math.round(bx + sw / 2 - 1), sp.y, 2, 3);
        }
      });
    }

    _drawSprings(ctx, springs) {
      springs.forEach((sp) => {
        const img =
          sp.compressTimer > 0
            ? this.sprites.spring.compressed
            : this.sprites.spring.idle;
        ctx.drawImage(img, Math.round(sp.x), Math.round(sp.y));
      });
    }

    _drawCheckpoint(ctx, cp, reached, time) {
      if (!cp) return;
      const x = Math.round(cp.x);
      const y = Math.round(cp.y);

      // Pole
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(x, y - 48, 4, 48);
      ctx.fillStyle = '#a0aec0';
      ctx.fillRect(x + 1, y - 48, 2, 48);

      // Flag pennant
      const wave = Math.round(Math.sin(time * 6) * 2);
      ctx.fillStyle = reached ? '#39b56a' : '#718096';
      ctx.fillRect(x + 4, y - 46, 20, 14);
      ctx.fillRect(x + 22, y - 44 + wave, 6, 10);
      if (reached) {
        ctx.fillStyle = '#fff9c4';
        ctx.fillRect(x + 9, y - 42, 4, 6);
        ctx.fillRect(x + 13, y - 40, 4, 4);
      }
      // Cap orb
      ctx.fillStyle = reached ? '#ffe169' : '#cbd5e1';
      ctx.fillRect(x - 1, y - 52, 6, 6);
    }

    _drawGoal(ctx, goal, biome, time) {
      const x = Math.round(goal.x);
      const y = Math.round(goal.y);

      // Soft pulsing beacon behind finish flag
      const pulse = 0.14 + 0.08 * Math.sin(time * 4);
      ctx.fillStyle = `rgba(255, 225, 105, ${pulse.toFixed(2)})`;
      ctx.fillRect(x - 14, y - 96, 48, 96);

      // Wooden/gold base pedestal
      ctx.fillStyle = '#5a3522';
      ctx.fillRect(x - 10, y - 8, 26, 8);
      ctx.fillStyle = '#f7c948';
      ctx.fillRect(x - 8, y - 10, 22, 4);

      // Flagpole
      ctx.fillStyle = '#3d465c';
      ctx.fillRect(x, y - 86, 6, 78);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + 1, y - 86, 3, 78);

      // Golden finial crown/star at top
      ctx.fillStyle = '#ffe169';
      ctx.fillRect(x - 3, y - 94, 12, 10);
      ctx.fillStyle = '#fff9c4';
      ctx.fillRect(x - 1, y - 92, 6, 6);

      // Animated checkered finish flag (or royal gold banner on Level 3)
      const wave = Math.round(Math.sin(time * 6.5) * 2);
      const fx = x + 6;
      const fy = y - 82;
      if (biome === 'castle') {
        ctx.fillStyle = '#e03e2d';
        ctx.fillRect(fx, fy, 32, 22);
        ctx.fillStyle = '#ffe169';
        ctx.fillRect(fx + 2, fy + 2, 28, 18);
        ctx.fillStyle = '#e03e2d';
        ctx.fillRect(fx + 5, fy + 5, 22, 12);
        // Little crown emblem
        ctx.fillStyle = '#fff099';
        ctx.fillRect(fx + 10, fy + 9, 12, 5);
        ctx.fillRect(fx + 10, fy + 6, 2, 3);
        ctx.fillRect(fx + 15, fy + 5, 2, 4);
        ctx.fillRect(fx + 20, fy + 6, 2, 3);
      } else {
        for (let r = 0; r < 3; r++) {
          for (let col = 0; col < 4; col++) {
            ctx.fillStyle = (r + col) % 2 === 0 ? '#ffffff' : '#1a1e2e';
            ctx.fillRect(
              fx + col * 8,
              fy + r * 7 + (col > 1 ? wave : 0),
              8,
              7
            );
          }
        }
        ctx.fillStyle = '#ffe169';
        ctx.fillRect(fx, fy - 2, 32, 2);
      }
    }

    _drawCoins(ctx, coins, camX, W) {
      coins.forEach((coin) => {
        if (coin.collected) return;
        if (coin.x + coin.w < camX || coin.x > camX + W) return;
        const img = this.sprites.coin[coin.frame];
        ctx.drawImage(img, Math.round(coin.x), Math.round(coin.y));
      });
    }

    _drawEnemies(ctx, enemies, camX, W) {
      enemies.forEach((en) => {
        if (en.x + 40 < camX || en.x - 10 > camX + W) return;
        if (!en.alive && en.deathTimer <= 0) return;

        const frames = this.sprites[en.type];
        const frameIdx = Math.floor(en.animTimer * 6) % frames.length;
        const img = frames[frameIdx];

        ctx.save();
        const cx = Math.round(en.x + en.w / 2);
        const by = Math.round(en.y + en.h);
        ctx.translate(cx, by);

        // Squish animation when stomped
        if (!en.alive) {
          ctx.scale(1.3, 0.3);
          ctx.globalAlpha = en.deathTimer / 0.25;
        } else if (en.dir < 0) {
          ctx.scale(-1, 1);
        }

        ctx.drawImage(img, -img.width / 2, -img.height);
        ctx.restore();
      });
    }

    _drawPlayer(ctx, player, time) {
      // Invulnerability blink after damage
      if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
        return;
      }

      let img;
      switch (player.animState) {
        case 'run':
          img = this.sprites.hero.run[Math.floor(player.animTimer * 10) % 2];
          break;
        case 'jump':
          img = this.sprites.hero.jump;
          break;
        case 'fall':
          img = this.sprites.hero.fall;
          break;
        default:
          img = this.sprites.hero.idle;
          break;
      }

      ctx.save();
      const footX = Math.round(player.x + player.w / 2);
      const footY = Math.round(player.y + player.h);

      // Soft contact shadow directly underneath grounded hero
      if (player.grounded) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(footX - 10, footY - 2, 20, 4);
      }

      ctx.translate(footX, footY);
      ctx.scale(player.facing * player.squashX, player.squashY);

      // Gentle breathing bob while idle
      const idleBob = player.animState === 'idle' ? Math.round(Math.sin(time * 4) * 1) : 0;
      ctx.drawImage(img, -16, -32 + idleBob);
      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      });
      ctx.globalAlpha = 1;
    }

    _drawFloatingTexts(ctx, texts) {
      ctx.save();
      ctx.font = 'bold 12px "Press Start 2P", "Consolas", monospace';
      ctx.textAlign = 'center';
      texts.forEach((ft) => {
        const alpha = Math.max(0, ft.life / ft.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#141824';
        ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      });
      ctx.restore();
    }
  }

  window.PixelQuest.Renderer = Renderer;
})();
