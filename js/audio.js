/**
 * audio.js
 * Lightweight Web Audio API retro 8-bit sound synthesizer.
 * Zero external files needed; safely degrades if audio is blocked or unsupported.
 */
(function () {
  window.PixelQuest = window.PixelQuest || {};

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.unlocked = false;

      // Load persisted mute preference if available
      try {
        const saved = localStorage.getItem('pixel_quest_muted');
        if (saved === 'true') this.muted = true;
      } catch (_) {
        // Ignore storage errors in restricted environments
      }
    }

    /**
     * Lazily initialize and unlock AudioContext on the first user gesture.
     */
    unlock() {
      if (this.unlocked && this.ctx && this.ctx.state === 'running') return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.ctx) {
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        this.unlocked = true;
      } catch (_) {
        // Audio unavailable — fail silently so gameplay never breaks
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem('pixel_quest_muted', String(this.muted));
      } catch (_) {}
      if (!this.muted) {
        this.unlock();
        this.play('uiClick');
      }
      return this.muted;
    }

    isMuted() {
      return this.muted;
    }

    /**
     * Helper to schedule a simple oscillator tone with an exponential gain decay.
     */
    _tone(type, startFreq, endFreq, duration, volume, delay = 0) {
      if (this.muted || !this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(40, startFreq), now);
        if (endFreq !== startFreq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (_) {
        // Prevent any audio edge case from throwing during gameplay
      }
    }

    play(name) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      switch (name) {
        case 'jump':
          this._tone('square', 230, 540, 0.13, 0.09);
          break;

        case 'coin':
          this._tone('square', 988, 988, 0.07, 0.08, 0);      // B5
          this._tone('square', 1319, 1319, 0.18, 0.09, 0.065); // E6
          break;

        case 'stomp':
          this._tone('triangle', 260, 85, 0.11, 0.16, 0);
          this._tone('square', 380, 520, 0.07, 0.06, 0.03);
          break;

        case 'spring':
          this._tone('square', 180, 620, 0.22, 0.09, 0);
          this._tone('triangle', 320, 880, 0.18, 0.1, 0.05);
          break;

        case 'hurt':
          this._tone('sawtooth', 240, 72, 0.24, 0.13, 0);
          this._tone('square', 160, 60, 0.2, 0.08, 0.05);
          break;

        case 'checkpoint':
          this._tone('triangle', 523, 523, 0.09, 0.11, 0);    // C5
          this._tone('triangle', 659, 659, 0.09, 0.11, 0.08); // E5
          this._tone('triangle', 784, 784, 0.18, 0.12, 0.16); // G5
          break;

        case 'levelComplete': {
          const notes = [523, 659, 784, 1047]; // C5 E5 G5 C6
          notes.forEach((n, i) => {
            this._tone('square', n, n, i === notes.length - 1 ? 0.34 : 0.11, 0.08, i * 0.1);
          });
          break;
        }

        case 'gameComplete': {
          const melody = [
            [523, 0.0, 0.11],
            [659, 0.1, 0.11],
            [784, 0.2, 0.11],
            [1047, 0.3, 0.18],
            [784, 0.48, 0.11],
            [1047, 0.59, 0.42]
          ];
          melody.forEach(([f, d, dur]) => {
            this._tone('square', f, f, dur, 0.085, d);
            this._tone('triangle', f / 2, f / 2, dur, 0.08, d);
          });
          break;
        }

        case 'gameOver':
          this._tone('sawtooth', 392, 370, 0.18, 0.09, 0);     // G4
          this._tone('sawtooth', 330, 311, 0.18, 0.09, 0.19);  // E4
          this._tone('sawtooth', 262, 196, 0.42, 0.1, 0.38);   // C4 -> G3
          break;

        case 'pause':
          this._tone('square', 440, 440, 0.055, 0.06, 0);
          this._tone('square', 330, 330, 0.07, 0.06, 0.06);
          break;

        case 'uiClick':
          this._tone('square', 660, 880, 0.045, 0.05, 0);
          break;

        default:
          break;
      }
    }
  }

  window.PixelQuest.audio = new SoundManager();
})();
