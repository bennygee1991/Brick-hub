/**
 * Puffs, dropped bolts and goo waves that are made once and used again and again, so a long
 * boss fight makes no rubbish for the tablet to clear up (which shows as little stutters).
 */
import * as THREE from 'three';
import { bits } from '../../core/calm';

const COUNT = 160;
const dummy = new THREE.Object3D();
const tint = new THREE.Color();

export type Puff = (at: THREE.Vector3, colour: string, n: number, spread: number, up: number, life?: number, size?: number) => void;

/** Soft round puffs: one shape drawn many times. When all are in use, the oldest is used again. */
export class PuffPool {
  readonly mesh: THREE.InstancedMesh;
  private bits = Array.from({ length: COUNT }, () => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), colour: new THREE.Color(), life: 0, max: 1, size: 0 }));
  private next = 0;
  /** How many are showing. */
  live = 0;

  constructor(private scene: THREE.Scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), COUNT);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.setColorAt(0, tint.set('#FFFFFF'));
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  puff: Puff = (at, colour, n, spread, up, life = 0.5, size = 1) => {
    tint.set(colour);
    for (let i = bits(n); i > 0; i--) {
      const b = this.bits[this.next];
      const a = Math.random() * Math.PI * 2;
      b.at.copy(at);
      b.v.set(Math.cos(a) * spread * (0.5 + Math.random()), up * (0.4 + Math.random() * 0.8), Math.sin(a) * spread * (0.5 + Math.random()));
      b.life = b.max = life;
      b.size = size * (0.7 + Math.random() * 0.6);
      b.colour.copy(tint);
      this.next = (this.next + 1) % COUNT;
    }
    this.mesh.visible = true;
  };

  update(dt: number): void {
    if (!this.mesh.visible) return;
    this.live = 0;
    for (let i = 0; i < COUNT; i++) {
      const b = this.bits[i];
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.life <= 0) continue;
      b.at.addScaledVector(b.v, dt);
      b.v.multiplyScalar(Math.max(0, 1 - dt * 3));
      b.size *= 1 + dt * 1.8;
      dummy.position.copy(b.at);
      // They swell as they go, then shrink away to nothing
      dummy.scale.setScalar(b.size * Math.sqrt(b.life / b.max));
      dummy.updateMatrix();
      this.mesh.setMatrixAt(this.live, dummy.matrix);
      this.mesh.setColorAt(this.live++, b.colour);
    }
    // Only the ones showing are drawn
    this.mesh.count = this.live;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.mesh.visible = this.live > 0;
  }

  dispose(): void { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

/** Things that come and go, kept for next time. When all are out, the oldest one out is taken back. */
export class Pool<T> {
  readonly out: T[] = [];
  private spare: T[] = [];
  private made = 0;
  constructor(private max: number, private make: () => T, private hide: (x: T) => void) {}
  take(): T {
    if (this.spare.length) { const x = this.spare.pop()!; this.out.push(x); return x; }
    if (this.made >= this.max) { const x = this.out.shift()!; this.out.push(x); return x; }
    this.made++;
    const x = this.make();
    this.out.push(x);
    return x;
  }
  give(i: number): void { const [x] = this.out.splice(i, 1); this.hide(x); this.spare.push(x); }
}

export interface Drop { m: THREE.Mesh; v: THREE.Vector3; settle: number }
/** Bolts that pop out of baddies: up to 24 lying about at once. */
export const boltDrops = (scene: THREE.Scene, geo: THREE.BufferGeometry, mat: THREE.Material): Pool<Drop> => new Pool<Drop>(24, () => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  scene.add(m);
  return { m, v: new THREE.Vector3(), settle: 0 };
}, (d) => { d.m.visible = false; });

export interface Wave { m: THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>; r: number; centre: THREE.Vector3; hitDone: boolean }
/** The boss's goo rings: up to 6. Each has its own material, as each fades by itself. */
export const gooWaves = (scene: THREE.Scene, colour: string): Pool<Wave> => {
  const geo = new THREE.TorusGeometry(1, 0.2, 10, 64);
  return new Pool<Wave>(6, () => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.1, transparent: true, opacity: 0.8 }));
    m.rotation.x = Math.PI / 2;
    scene.add(m);
    return { m, r: 0, centre: new THREE.Vector3(), hitDone: false };
  }, (w) => { w.m.visible = false; });
};
