/**
 * One input layer for touch, keyboard and gamepad. Games read actions, not
 * keys: `input.move` (stick, -1..1, y up), `input.held('a')`,
 * `input.pressed('a')` (true for the one frame it went down).
 * Call `input.update()` once per frame before reading.
 */

/** go and brake are the driving pedals (on-screen pedals, gamepad triggers). */
export type Button = 'a' | 'b' | 'c' | 'pause' | 'go' | 'brake';
export type Device = 'touch' | 'keyboard' | 'gamepad';

const KEYS: Record<string, Button> = {
  Space: 'a', KeyJ: 'a', Enter: 'a',
  KeyK: 'b', ShiftLeft: 'b', ShiftRight: 'b', KeyX: 'b',
  KeyL: 'c', KeyC: 'c',
  Escape: 'pause', KeyP: 'pause',
};
const MOVE_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1],
};
/** Standard gamepad mapping: A, B/X, Y, Start. */
const PAD: Record<Button, number[]> = { a: [0], b: [1, 2], c: [3], pause: [9], go: [7], brake: [6] };
const DEADZONE = 0.18;

class Input {
  move = { x: 0, y: 0 };
  device: Device = 'ontouchstart' in globalThis ? 'touch' : 'keyboard';

  private keysDown = new Set<string>();
  private touchButtons = new Set<Button>();
  private touchStick = { x: 0, y: 0 };
  private held_ = new Set<Button>();
  /** Presses that started since the last update, so a quick tap is never missed. */
  private latched = new Set<Button>();
  private prev = new Set<Button>();
  private deviceListeners = new Set<(d: Device) => void>();
  private attached = false;

  attach(target: Window = window): void {
    if (this.attached) return;
    this.attached = true;
    target.addEventListener('keydown', (e) => {
      if (e.code in KEYS || e.code in MOVE_KEYS) {
        // Let Enter and Space press a button that has keyboard focus (Tab); otherwise keep the page still
        const t = e.target as HTMLElement | null;
        const pressesButton = (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter')
          && !!t?.matches?.('button, a[href], [role="button"], [role="tab"]') && t.matches(':focus-visible');
        if (!(t instanceof HTMLInputElement) && !pressesButton) e.preventDefault();
      }
      this.keysDown.add(e.code);
      const b = KEYS[e.code];
      if (b && !e.repeat) this.latched.add(b);
      this.setDevice('keyboard');
    });
    target.addEventListener('keyup', (e) => this.keysDown.delete(e.code));
    target.addEventListener('blur', () => { this.keysDown.clear(); this.touchButtons.clear(); });
    target.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.setDevice('touch'); }, { capture: true });
    target.addEventListener('gamepadconnected', () => this.setDevice('gamepad'));
  }

  onDeviceChange(l: (d: Device) => void): () => void {
    this.deviceListeners.add(l);
    return () => this.deviceListeners.delete(l);
  }

  private setDevice(d: Device) {
    if (d === this.device) return;
    this.device = d;
    this.deviceListeners.forEach((l) => l(d));
  }

  /** Used by the on-screen controls. */
  setTouchStick(x: number, y: number) { this.touchStick.x = x; this.touchStick.y = y; }
  setTouchButton(b: Button, down: boolean) {
    if (down) { this.touchButtons.add(b); this.latched.add(b); } else this.touchButtons.delete(b);
  }

  update(): void {
    this.prev = new Set(this.held_);
    this.held_.clear();

    let x = 0, y = 0;
    for (const code of this.keysDown) {
      const m = MOVE_KEYS[code];
      if (m) { x += m[0]; y += m[1]; }
      const b = KEYS[code];
      if (b) this.held_.add(b);
    }
    x += this.touchStick.x; y += this.touchStick.y;
    for (const b of this.touchButtons) this.held_.add(b);
    for (const b of this.latched) this.held_.add(b);
    this.latched.clear();

    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
      const mag = Math.hypot(ax, ay);
      const used = mag > DEADZONE;
      // Rescale past the dead zone so the stick starts gently instead of jumping
      if (used) { const k = Math.min(1, (mag - DEADZONE) / (1 - DEADZONE)) / mag; x += ax * k; y -= ay * k; }
      // D-pad
      if (pad.buttons[14]?.pressed) x -= 1;
      if (pad.buttons[15]?.pressed) x += 1;
      if (pad.buttons[12]?.pressed) y += 1;
      if (pad.buttons[13]?.pressed) y -= 1;
      let any = used;
      for (const [b, idx] of Object.entries(PAD) as [Button, number[]][]) {
        if (idx.some((i) => pad.buttons[i]?.pressed)) { this.held_.add(b); any = true; }
      }
      if (any) this.setDevice('gamepad');
    }

    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    this.move.x = x; this.move.y = y;
  }

  held(b: Button): boolean { return this.held_.has(b); }
  pressed(b: Button): boolean { return this.held_.has(b) && !this.prev.has(b); }
  released(b: Button): boolean { return !this.held_.has(b) && this.prev.has(b); }

  /** Forget everything, e.g. when a game stops. */
  reset(): void {
    this.keysDown.clear(); this.touchButtons.clear();
    this.touchStick.x = this.touchStick.y = 0;
    this.held_.clear(); this.prev.clear(); this.latched.clear();
    this.move.x = this.move.y = 0;
  }
}

export const input = new Input();
