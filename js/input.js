/**
 * input.js
 * Unified Keyboard + Mobile Touch/Pointer input manager.
 * Prevents stuck keys on window blur/tab switch and blocks page scrolling on game keys.
 */
(function () {
  window.PixelQuest = window.PixelQuest || {};

  class InputManager {
    constructor() {
      this.keys = new Set();
      this.touch = {
        left: false,
        right: false,
        jump: false
      };
      this.jumpPressedQueued = false;
      this.onPauseToggle = null;
      this.onRestartKey = null;
      this.onMuteKey = null;
      this.onFirstGesture = null;
      this._gestureFired = false;

      this._bindKeyboard();
      this._bindFocusSafety();
    }

    _fireFirstGesture() {
      if (!this._gestureFired && this.onFirstGesture) {
        this._gestureFired = true;
        this.onFirstGesture();
      }
    }

    _bindKeyboard() {
      const BLOCKED_CODES = new Set([
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Space'
      ]);

      window.addEventListener('keydown', (e) => {
        if (BLOCKED_CODES.has(e.code)) {
          e.preventDefault();
        }
        this._fireFirstGesture();

        const wasHeld = this.keys.has(e.code);
        this.keys.add(e.code);

        // Trigger jump buffer on fresh key press only (no key repeat)
        if (
          !wasHeld &&
          (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')
        ) {
          this.jumpPressedQueued = true;
        }

        // Global shortcut keys (ignore auto-repeat)
        if (!e.repeat) {
          if (e.code === 'KeyP' || e.code === 'Escape') {
            if (this.onPauseToggle) this.onPauseToggle();
          } else if (e.code === 'KeyR') {
            if (this.onRestartKey) this.onRestartKey();
          } else if (e.code === 'KeyM') {
            if (this.onMuteKey) this.onMuteKey();
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });
    }

    /** Clears all active keys/touches so the hero never gets stuck moving when tab loses focus. */
    _bindFocusSafety() {
      window.addEventListener('blur', () => this.clearAll());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.clearAll();
        }
      });
    }

    /** Wires up on-screen mobile touch control buttons using Pointer events (supports multi-touch). */
    bindTouchButton(element, action) {
      if (!element) return;

      const press = (e) => {
        e.preventDefault();
        this._fireFirstGesture();
        element.classList.add('active');
        if (action === 'jump' && !this.touch.jump) {
          this.jumpPressedQueued = true;
        }
        this.touch[action] = true;
        try {
          if (element.setPointerCapture && e.pointerId != null) {
            element.setPointerCapture(e.pointerId);
          }
        } catch (_) {}
      };

      const release = (e) => {
        e.preventDefault();
        element.classList.remove('active');
        this.touch[action] = false;
      };

      element.addEventListener('pointerdown', press, { passive: false });
      element.addEventListener('pointerup', release, { passive: false });
      element.addEventListener('pointercancel', release, { passive: false });
      element.addEventListener('lostpointercapture', release, { passive: false });
      element.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    clearAll() {
      this.keys.clear();
      this.touch.left = false;
      this.touch.right = false;
      this.touch.jump = false;
      this.jumpPressedQueued = false;
      document.querySelectorAll('.touch-btn.active').forEach((btn) => {
        btn.classList.remove('active');
      });
    }

    isLeft() {
      return this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touch.left;
    }

    isRight() {
      return this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touch.right;
    }

    isJumpHeld() {
      return (
        this.keys.has('Space') ||
        this.keys.has('ArrowUp') ||
        this.keys.has('KeyW') ||
        this.touch.jump
      );
    }

    consumeJumpPressed() {
      if (this.jumpPressedQueued) {
        this.jumpPressedQueued = false;
        return true;
      }
      return false;
    }
  }

  window.PixelQuest.InputManager = InputManager;
})();
