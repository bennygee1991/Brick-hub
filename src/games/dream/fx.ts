/** Little pictures that float up in Dream House: hearts, bubbles, notes. A fixed handful, used again and again. */
import * as THREE from 'three';
import { bits } from '../../core/calm';
import { PAL } from '../../core/palette';
import { cutFrame } from '../../core/spriteImage';
import { loadAtlas } from '../../core/sprites';

export type Bit = 'heart' | 'star' | 'bubble' | 'note' | 'puff' | 'drop' | 'zed';
const MOST = 36;

const DRAW: Record<Bit, (g: CanvasRenderingContext2D) => void> = {
  heart: (g) => { g.fillStyle = PAL.pink; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(-8, 28, 14, 0, 32, 20); g.bezierCurveTo(50, 0, 72, 28, 32, 56); g.fill(); },
  star: (g) => { g.fillStyle = PAL.yellow; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 13 : 28, a = (i / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(32 + Math.cos(a) * r, 34 + Math.sin(a) * r); } g.fill(); },
  bubble: (g) => { g.fillStyle = PAL.glass; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.fillStyle = PAL.white; g.beginPath(); g.arc(24, 23, 8, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.white; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.stroke(); },
  note: (g) => { g.fillStyle = g.strokeStyle = PAL.purple; g.lineWidth = 7; g.beginPath(); g.ellipse(24, 48, 12, 9, -0.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(33, 47); g.lineTo(33, 12); g.quadraticCurveTo(50, 14, 48, 30); g.stroke(); },
  puff: (g) => { g.fillStyle = PAL.white; for (const [x, y, r] of [[24, 38, 16], [40, 36, 18], [31, 24, 16]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } },
  drop: (g) => { g.fillStyle = PAL.sky; g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(56, 38, 32, 58); g.quadraticCurveTo(8, 38, 32, 6); g.fill(); },
  zed: (g) => { g.strokeStyle = PAL.purple; g.lineWidth = 9; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(16, 14); g.lineTo(48, 14); g.lineTo(16, 50); g.lineTo(48, 50); g.stroke(); },
};

/** Puts the picture made in Blender over the drawing, when it comes. */
async function picture(k: Bit, c: HTMLCanvasElement, g: CanvasRenderingContext2D, t: THREE.Texture): Promise<void> {
  const atlas = await loadAtlas('dream', 'bits'), p = atlas && cutFrame('dream/bits', atlas, `fx_${k}`);
  if (!p) return;
  const img = new Image();
  img.src = p.href;
  try { await img.decode(); } catch { return; }
  // The picture is trimmed, so it goes back where it was in its square
  const s = 64 / 128;
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(img, 32 - p.ox * s, 32 - p.oy * s, p.w * s, p.h * s);
  t.needsUpdate = true;
}

interface One { s: THREE.Sprite; t: number; life: number; v: THREE.Vector3; size: number }

export class Fx {
  readonly group = new THREE.Group();
  private mats = new Map<Bit, THREE.SpriteMaterial>();
  private live: One[] = [];
  private spare: THREE.Sprite[] = [];

  private mat(k: Bit): THREE.SpriteMaterial {
    let m = this.mats.get(k);
    if (!m) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      if (g) DRAW[k](g);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false });
      this.mats.set(k, m);
      if (g) void picture(k, c, g, t);
    }
    return m;
  }

  /** Some of these float up from here. */
  puff(k: Bit, at: THREE.Vector3, n = 1, o: { spread?: number; size?: number; up?: number; life?: number } = {}): void {
    for (let i = 0; i < bits(n) && this.live.length < MOST; i++) {
      const s = this.spare.pop() ?? new THREE.Sprite();
      s.material = this.mat(k);
      const w = o.spread ?? 0.25;
      s.position.set(at.x + (Math.random() - 0.5) * w * 2, at.y + Math.random() * w * 0.5, at.z + (Math.random() - 0.5) * w);
      s.scale.setScalar(0.01);
      this.group.add(s);
      this.live.push({ s, t: 0, life: (o.life ?? 1.2) * (0.8 + Math.random() * 0.4), v: new THREE.Vector3((Math.random() - 0.5) * 0.4, (o.up ?? 0.7) * (0.8 + Math.random() * 0.4), 0), size: (o.size ?? 0.26) * (0.8 + Math.random() * 0.4) });
    }
  }

  update(dt: number): void {
    this.live = this.live.filter((p) => {
      p.t += dt;
      const k = p.t / p.life;
      if (k >= 1) { p.s.removeFromParent(); this.spare.push(p.s); return false; }
      p.s.position.addScaledVector(p.v, dt);
      // In quickly, then smaller and gone
      p.s.scale.setScalar(p.size * Math.min(1, k * 6) * (k > 0.7 ? (1 - k) / 0.3 : 1));
      return true;
    });
  }
  /** The house has moved round under them. */
  shift(x: number, y: number): void { for (const o of this.live) { o.s.position.x += x; o.s.position.y += y; } }
  get busy(): boolean { return this.live.length > 0; }
  clear(): void { for (const p of this.live) { p.s.removeFromParent(); this.spare.push(p.s); } this.live = []; }
  dispose(): void { this.clear(); for (const m of this.mats.values()) { m.map?.dispose(); m.dispose(); } this.mats.clear(); }
}
