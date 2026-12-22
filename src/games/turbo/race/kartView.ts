/**
 * Moves a Turbo Town vehicle model to match its Kart: position, heading, a
 * little body roll and pitch, wheels that spin and steer, an arcade swing
 * when drifting, drift sparks (blue, orange, purple), boost flames and dust
 * off the road. Plus the chase camera.
 */
import * as THREE from 'three';
import { bakeWhenSettled, type Baker } from '../../../core/bake';
import type { Kart } from './kart';

const SPARK = ['#FFFFFF', '#7DD3FC', '#F5A524', '#8B5CF6'];

let _dot: THREE.CanvasTexture | null = null;
function dotTex(): THREE.CanvasTexture {
  if (_dot) return _dot;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  _dot = new THREE.CanvasTexture(c);
  return _dot;
}

interface Bit { s: THREE.Sprite; life: number; max: number; vx: number; vy: number; vz: number; grow: number }

/** A small pool of glowing sprites for sparks and dust. */
export class Particles {
  readonly group = new THREE.Group();
  private bits: Bit[] = [];
  private next = 0;
  constructor(n = 90) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: dotTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const s = new THREE.Sprite(m); s.visible = false;
      this.group.add(s);
      this.bits.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 0 });
    }
  }
  emit(x: number, y: number, z: number, colour: string, o: { size?: number; life?: number; vx?: number; vy?: number; vz?: number; additive?: boolean; grow?: number } = {}) {
    const b = this.bits[this.next]; this.next = (this.next + 1) % this.bits.length;
    b.s.position.set(x, y, z); b.s.visible = true;
    const m = b.s.material as THREE.SpriteMaterial;
    m.color.set(colour);
    const add = o.additive ?? true;
    if ((m.blending === THREE.AdditiveBlending) !== add) { m.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending; m.needsUpdate = true; }
    b.s.scale.setScalar(o.size ?? 0.3);
    b.life = b.max = o.life ?? 0.35;
    b.vx = o.vx ?? 0; b.vy = o.vy ?? 0; b.vz = o.vz ?? 0; b.grow = o.grow ?? 0;
  }
  update(dt: number) {
    for (const b of this.bits) {
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.life <= 0) { b.s.visible = false; continue; }
      b.s.position.x += b.vx * dt; b.s.position.y += b.vy * dt; b.s.position.z += b.vz * dt;
      b.vy -= 3 * dt;
      if (b.grow) b.s.scale.multiplyScalar(1 + b.grow * dt);
      (b.s.material as THREE.SpriteMaterial).opacity = Math.min(1, (b.life / b.max) * 1.6);
    }
  }
}

export const WAVE_S = 0.65;
/** Where the shoulder sits (core/avatar3d.ts). */
const ARM = { x: 0.4, y: 0.86, z: 0.04 };
export class KartView {
  /** Holds the model; turned and tilted as a whole. */
  readonly root = new THREE.Group();
  private wheels: { g: THREE.Group; r: number; front: boolean; x: number; z: number }[] = [];
  private flames: THREE.Mesh[] = [];
  /** Length and height of the model, for the camera. */
  readonly size: THREE.Vector3;
  private swing = 0;
  /** The driver's moving parts, if this driver waves. */
  private driver: { turns: THREE.Object3D[]; arm: THREE.Object3D } | null = null;
  private waveT = 0;
  private roll = 0;
  private pitch = 0;
  private sparkT = 0;
  /** Merges the car's still parts once it has settled, so each car is a few draws, not dozens (see core/bake.ts). */
  private baker: Baker;

  constructor(public model: THREE.Group, public dustColour = '#D9C9A8') {
    this.root.add(model);
    // The wheels spin and steer: each wheel's parts are merged onto the wheel, so they turn together
    for (const g of (model.userData.wheels ?? []) as THREE.Group[]) g.userData.anchor = true;
    this.baker = bakeWhenSettled(model, { lighten: false });
    model.traverse((o) => { if (o.userData.waves) this.driver = o.userData.waves; });
    const box = new THREE.Box3().setFromObject(model);
    this.size = box.getSize(new THREE.Vector3());
    const ws = (model.userData.wheels ?? []) as THREE.Group[];
    for (const g of ws) {
      const b = new THREE.Box3().setFromObject(g);
      g.rotation.order = 'YXZ';
      this.wheels.push({ g, r: Math.max(0.1, (b.max.y - b.min.y) / 2), front: g.position.z > 0, x: g.position.x, z: g.position.z });
    }
    // Boost flames out of the back: two soft cones
    // Each flame is an orange outer cone round a pale hot core
    const back = box.min.z;
    const outerGeo = new THREE.ConeGeometry(0.26, 1.7, 14, 1, true).translate(0, -0.85, 0);
    const coreGeo = new THREE.ConeGeometry(0.13, 1.0, 12, 1, true).translate(0, -0.5, 0);
    for (const sx of [-0.2, 0.2]) {
      const f = new THREE.Mesh(outerGeo, new THREE.MeshBasicMaterial({ color: '#F5A524', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      f.add(new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: '#FFF4DC', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
      f.rotation.x = Math.PI / 2; // the cone tip (local -y) points out of the back
      f.position.set(sx * this.size.x, 0.3 + this.size.y * 0.1, back + 0.05);
      f.visible = false;
      model.add(f); this.flames.push(f);
    }
  }

  /** Call each frame while the car is on screen. */
  bake(dt: number, camera: THREE.Camera) { this.baker.update(dt, camera); }

  /** The driver looks round and waves, for a little over half a second. */
  wave() { if (this.driver) this.waveT = WAVE_S; }
  private pose(dt: number) {
    if (!this.driver || this.waveT <= 0) return;
    this.waveT = Math.max(0, this.waveT - dt);
    const p = 1 - this.waveT / WAVE_S, up = Math.sin(Math.PI * p);
    for (const o of this.driver.turns) o.rotation.y = up * 0.7;
    this.driver.arm.rotation.z = up * 2.5 + (up > 0.5 ? Math.sin(p * 25) * 0.3 : 0);
    // Lifted up and out, clear of the bodywork
    this.driver.arm.position.set(ARM.x + up * 0.3, ARM.y + up * 0.5, ARM.z);
    this.driver.arm.scale.setScalar(1 + up * 0.7);
  }

  sync(k: Kart, dt: number, t: number, fx?: Particles) {
    this.root.position.set(k.x, k.y, k.z);
    this.pose(dt);
    // Drifting: swing the tail out a bit more than the physics, for the arcade look
    const wantSwing = k.drifting ? k.driftDir * -0.32 : 0;
    this.swing += (wantSwing - this.swing) * Math.min(1, dt * 7);
    this.root.rotation.order = 'YXZ';
    this.root.rotation.y = k.h + this.swing;
    // Body roll out of the bend, pitch with the slope and when braking or pulling away
    const wantRoll = THREE.MathUtils.clamp(-k.steer * k.vf * 0.004, -0.08, 0.08) * (k.drifting ? 1.6 : 1);
    this.roll += (wantRoll - this.roll) * Math.min(1, dt * 6);
    const slope = k.spot ? Math.atan(k.spot.slope) : 0;
    this.pitch += (-slope - this.pitch) * Math.min(1, dt * 8);
    this.root.rotation.z = this.roll;
    this.root.rotation.x = this.pitch;
    // Wheels
    for (const w of this.wheels) {
      w.g.rotation.x += (k.vf / w.r) * dt;
      if (w.front) w.g.rotation.y = (k.drifting ? k.driftDir * 0.25 : k.steer * -0.45);
    }
    // Boost flames
    const on = k.boosting;
    this.flames.forEach((f, i) => {
      f.visible = on;
      if (!on) return;
      const flick = 0.8 + 0.35 * Math.sin(t * 40 + i * 2);
      const s = 0.8 + Math.min(0.6, k.boostT * 0.4);
      f.scale.set(s, (0.9 + Math.min(1, k.boostT)) * flick, s);
      (f.material as THREE.MeshBasicMaterial).color.set(k.events.driftLevel === 3 ? '#8B5CF6' : '#F5A524');
    });
    if (!fx) return;
    // Sparks from the back wheels while drifting, dust off the road
    this.sparkT -= dt;
    if (this.sparkT > 0) return;
    this.sparkT = 1 / 40;
    const sh = Math.sin(k.h), ch = Math.cos(k.h);
    const rear = this.wheels.filter((w) => !w.front);
    if (k.drifting) {
      const col = SPARK[k.sparkLevel];
      for (const w of rear) {
        const wx = k.x + ch * w.x + sh * w.z, wz = k.z - sh * w.x + ch * w.z;
        fx.emit(wx, k.y + 0.12, wz, col, { size: 0.28 + 0.1 * k.sparkLevel, life: 0.3, vx: (Math.random() - 0.5) * 3 - sh * 2, vy: 1.5 + Math.random() * 2, vz: (Math.random() - 0.5) * 3 - ch * 2 });
      }
    }
    if (k.surface === 'runoff' && k.speed > 4) {
      for (const w of rear) {
        const wx = k.x + ch * w.x + sh * w.z, wz = k.z - sh * w.x + ch * w.z;
        fx.emit(wx, k.y + 0.3, wz, this.dustColour, { size: 0.7, life: 0.7, vy: 0.8, grow: 1.4, additive: false });
      }
    }
  }
}

/** The camera behind the car: swings round smoothly, pulls back a little when fast or boosting. */
export class ChaseCam {
  pos = new THREE.Vector3();
  look = new THREE.Vector3();
  private camH = 0;
  private dist: number;
  private height: number;
  constructor(public cam: THREE.PerspectiveCamera, size: THREE.Vector3) {
    this.dist = 4.6 + size.z * 1.05;
    this.height = 1.7 + size.y * 0.75;
  }
  setSize(size: THREE.Vector3) { this.dist = 4.6 + size.z * 1.05; this.height = 1.7 + size.y * 0.75; }
  snap(k: Kart) { this.camH = k.h; this.update(k, 1, true); }
  update(k: Kart, dt: number, snap = false) {
    let dh = k.h - this.camH;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.camH += snap ? dh : dh * Math.min(1, dt * (2.4 + Math.min(2.5, k.speed * 0.08)));
    const back = this.dist + Math.min(2, k.speed * 0.05) + (k.boosting ? 1.2 : 0);
    const want = new THREE.Vector3(k.x - Math.sin(this.camH) * back, k.y + this.height + k.speed * 0.02, k.z - Math.cos(this.camH) * back);
    const look = new THREE.Vector3(k.x + Math.sin(this.camH) * 4, k.y + 1.0, k.z + Math.cos(this.camH) * 4);
    this.pos.lerp(want, snap ? 1 : Math.min(1, dt * 8));
    this.look.lerp(look, snap ? 1 : Math.min(1, dt * 12));
    if (this.pos.y < k.y + 1.2) this.pos.y = k.y + 1.2;
    this.cam.position.copy(this.pos);
    this.cam.lookAt(this.look);
    const fov = 60 + (k.boosting ? 9 : 0) + Math.min(6, k.speed * 0.15);
    if (Math.abs(this.cam.fov - fov) > 0.1) { this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * 4); this.cam.updateProjectionMatrix(); }
  }
}
