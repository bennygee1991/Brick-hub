/** Where the camera wants to be, in house coordinates, and how it gets there (no jumps). */
import * as THREE from 'three';
import { RX } from './catalog';
import { OUT, SPACES, spaceY, STOREY, type SpaceId } from './layout';

export type Zoom = 'whole' | 'walk' | 'close';
/** Two fingers moving apart come closer, and together step back: one zoom for each pinch. */
export const ZOOMS: Zoom[] = ['whole', 'walk', 'close'];
export const pinched = (from: Zoom, ratio: number): Zoom | null => { const i = ZOOMS.indexOf(from) + (ratio > 1.25 ? 1 : ratio < 0.8 ? -1 : 0); return ZOOMS[i] && ZOOMS[i] !== from ? ZOOMS[i] : null; };
export interface View { pos: THREE.Vector3; look: THREE.Vector3 }
const DOWN = (20 * Math.PI) / 180;

/** Decorating: the cut-away view from the front right that each room has always had. */
export function decorView(at: SpaceId, aspect: number): View {
  const s = SPACES[at], y = spaceY(s), k = Math.max(1, 1.45 / aspect);
  return { pos: new THREE.Vector3(s.x + 4.2 * k, y + 6.4 * k, 10.2 * k), look: new THREE.Vector3(s.x + 0.3, y + 0.9 - (k - 1) * 0.8, 0) };
}

/** Walking: front on and a little from above, with the space they are in and some of what is next door. */
export function walkView(who: THREE.Vector3, aspect: number, zoom: Zoom): View {
  if (zoom === 'whole') {
    // Everything, garden and roof as well, below the buttons at the top
    const left = -OUT - RX - 1.6, right = SPACES.garden.x + RX + 0.8, tall = STOREY * 3 + (aspect > 1.7 ? 6.6 : 6.4);
    const half = Math.tan((18 * Math.PI) / 180), d = Math.max(tall / 2 / half, (right - left) / 2 / half / aspect) * 1.02;
    const mid = new THREE.Vector3((left + right) / 2, STOREY * 1.5 + (aspect > 1.7 ? 2.1 : 2), 0), a = 0.12;
    return { pos: new THREE.Vector3(mid.x, mid.y + Math.sin(a) * d, 3 + Math.cos(a) * d), look: mid };
  }
  const k = Math.max(1, 1.55 / aspect), d = (zoom === 'close' ? 7 : 11.6) * (1 + (k - 1) * 0.6);
  const x = Math.max(-OUT - 1.6, Math.min(SPACES.garden.x + 1.4, who.x)), look = new THREE.Vector3(x, who.y + (zoom === 'close' ? 1.05 : 2.35), 0.4);
  return { pos: new THREE.Vector3(x, look.y + Math.sin(DOWN) * d, look.z + Math.cos(DOWN) * d), look };
}

/** Follows without ever overshooting: gets most of the way in about 0.4 seconds. */
export class Follow {
  private pos = new THREE.Vector3(); private look = new THREE.Vector3();
  private vp = new THREE.Vector3(); private vl = new THREE.Vector3();
  /** Still on the way somewhere. */
  moving = false;
  snap(v: View): void { this.pos.copy(v.pos); this.look.copy(v.look); this.vp.set(0, 0, 0); this.vl.set(0, 0, 0); this.moving = false; }
  update(v: View, dt: number, secs = 0.4): void {
    const w = 2.9 / secs;
    for (const [at, to, vel] of [[this.pos, v.pos, this.vp], [this.look, v.look, this.vl]] as const) {
      // Critically damped, in the form that stays steady however long the frame was
      const e = Math.exp(-w * dt), gap = at.clone().sub(to), t = vel.clone().addScaledVector(gap, w).multiplyScalar(dt);
      vel.addScaledVector(t, -w).multiplyScalar(e);
      at.copy(to).add(gap.add(t).multiplyScalar(e));
    }
    this.moving = this.pos.distanceTo(v.pos) > 0.02 || this.vp.length() > 0.05;
  }
  apply(cam: THREE.PerspectiveCamera, off: THREE.Vector3): void { cam.position.copy(this.pos).add(off); cam.lookAt(this.look.clone().add(off)); }
}
