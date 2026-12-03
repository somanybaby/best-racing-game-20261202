// input.js: keyboard and mouse driving controls.
// Arrows / WASD drive, Enter or click starts, R restarts, P pauses.
// On-screen mouse buttons mirror the keys for mouse-only players.

export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.startPressed = false;
    this.restartPressed = false;
    this.pausePressed = false;
    this.mouseSteer = 0; // -1..1 while the mouse button is held
    this.mouseHeld = false;
    this.buttons = []; // {x, y, w, h, key} filled by the renderer each frame

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    canvas.addEventListener('mousedown', (e) => this.onMouse(e, true));
    window.addEventListener('mouseup', () => {
      this.mouseHeld = false;
      this.mouseSteer = 0;
      this.clearButtons();
    });
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    canvas.addEventListener('touchstart', (e) => this.onTouch(e, true), { passive: false });
    canvas.addEventListener('touchend', (e) => this.onTouch(e, false), { passive: false });
  }

  onKey(e, down) {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    if (k === 'arrowleft' || k === 'a') this.left = down;
    else if (k === 'arrowright' || k === 'd') this.right = down;
    else if (k === 'arrowup' || k === 'w') this.up = down;
    else if (k === 'arrowdown' || k === 's') this.down = down;
    else if (down && (k === 'enter' || k === ' ')) this.startPressed = true;
    else if (down && k === 'r') this.restartPressed = true;
    else if (down && k === 'p') this.pausePressed = true;
  }

  canvasPoint(e) {
    const rect = e.target.getBoundingClientRect();
    const src = e.touches && e.touches[0] ? e.touches[0] : e;
    return {
      x: ((src.clientX - rect.left) / rect.width) * e.target.width,
      y: ((src.clientY - rect.top) / rect.height) * e.target.height,
    };
  }

  onMouse(e, down) {
    const p = this.canvasPoint(e);
    this.mouseHeld = down;
    this.mouseX = p.x;
    if (down) {
      this.startPressed = true;
      for (const b of this.buttons) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) this[b.key] = true;
      }
    }
  }

  onMove(e) {
    if (!this.mouseHeld) return;
    const p = this.canvasPoint(e);
    this.mouseX = p.x;
  }

  onTouch(e, down) {
    e.preventDefault();
    if (down) this.onMouse(e, true);
    else {
      this.mouseHeld = false;
      this.mouseSteer = 0;
      this.clearButtons();
    }
  }

  clearButtons() {
    for (const b of this.buttons) this[b.key] = false;
  }

  // Steering demand in -1..1: keys win, otherwise a held mouse steers toward its x.
  steer(canvasWidth) {
    let s = 0;
    if (this.left) s -= 1;
    if (this.right) s += 1;
    if (s === 0 && this.mouseHeld && this.mouseX !== undefined) {
      s = Math.max(-1, Math.min(1, (this.mouseX - canvasWidth / 2) / (canvasWidth / 4)));
    }
    return s;
  }

  consume() {
    const out = {
      start: this.startPressed,
      restart: this.restartPressed,
      pause: this.pausePressed,
    };
    this.startPressed = false;
    this.restartPressed = false;
    this.pausePressed = false;
    return out;
  }
}
