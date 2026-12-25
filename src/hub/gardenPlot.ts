/**
 * A child's garden in Brick Town: a little fenced plot by their house with a
 * gate, rows of soil, and their real plants growing in it (the same seeds as
 * the garden room, at the same stage). Walking through the gate opens the
 * garden. Only its owner can plant and water; the other child can visit.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox } from './toy';
import type { BuildingModel } from './buildings3d';
import type { MyGarden } from '../homework/museum/growGarden';
import { buildPlant, disposePlant, type PlantModel } from '../homework/museum/plants3d';

const W = 3.2, D = 4.4;

/** Where planter `i` sits in the plot: three rows of two (or of four, once the garden is bigger). */
function spotPos(i: number, size: number): { x: number; z: number } {
  const cols = size > 6 ? 4 : 2;
  const col = i % cols, row = Math.floor(i / cols);
  const step = (W - 0.8) / cols;
  return { x: -W / 2 + 0.4 + step * (col + 0.5), z: -1.35 + row * 1.15 };
}

export interface GardenPlot extends BuildingModel {
  /** Little statues of the trophies the child has finished in the Homework Hub, behind the beds. */
  statues(made: THREE.Object3D[]): void;
  /** Rebuild the plants that have grown (call every few seconds). */
  refresh(): void;
}

export function gardenPlot(colour: string, garden: () => MyGarden | null): GardenPlot {
  const group = new THREE.Group();
  const white = mat('#FFFFFF', 0.5);
  // Lawn, soil rows with wooden edges
  put(group, rbox(W, 0.12, D, 0.05, 1), mat('#86C75A', 0.9), 0, 0.06, 0);
  for (const z of [-1.35, -0.2, 0.95]) {
    put(group, rbox(W - 0.6, 0.26, 0.85, 0.06, 1), mat('#B98552', 0.7), 0, 0.2, z);
    put(group, rbox(W - 0.75, 0.08, 0.7, 0.03, 1), mat('#6B4A2E', 0.95), 0, 0.31, z, false);
  }
  // Picket fence round three sides, and the front either side of the gate
  const picket = (x: number, z: number) => {
    put(group, rbox(0.12, 0.7, 0.06, 0.02, 1), white, x, 0.4, z);
    put(group, cone(0.09, 0.12, 4), white, x, 0.81, z).rotation.y = Math.PI / 4;
  };
  for (let x = -W / 2; x <= W / 2 + 0.01; x += 0.38) picket(x, -D / 2);
  for (let z = -D / 2 + 0.38; z <= D / 2 + 0.01; z += 0.38) { picket(-W / 2, z); picket(W / 2, z); }
  for (let x = -W / 2 + 0.38; x < -0.6; x += 0.38) { picket(x, D / 2); picket(-x, D / 2); }
  for (const y of [0.25, 0.55]) {
    put(group, rbox(W, 0.07, 0.04, 0.02, 1), white, 0, y, -D / 2);
    for (const s of [-1, 1]) put(group, rbox(0.04, 0.07, D, 0.02, 1), white, s * W / 2, y, 0);
    for (const s of [-1, 1]) put(group, rbox(W / 2 - 0.6, 0.07, 0.04, 0.02, 1), white, s * (W / 4 + 0.3), y, D / 2);
  }
  // The gate (it swings open like a door), in the owner's colour
  const gate = new THREE.Group();
  gate.position.set(-0.6, 0, D / 2);
  for (let k = 0; k < 4; k++) put(gate, rbox(0.12, 0.8, 0.06, 0.02, 1), mat(colour, 0.45), 0.15 + k * 0.3, 0.45, 0);
  for (const y of [0.25, 0.6]) put(gate, rbox(1.15, 0.08, 0.05, 0.02, 1), mat(colour, 0.45), 0.6, y, 0);
  group.add(gate);
  for (const s of [-1, 1]) {
    put(group, cyl(0.07, 0.07, 1.0, 8), white, s * 0.62, 0.5, D / 2);
    put(group, cone(0.1, 0.16, 8), mat(colour, 0.4), s * 0.62, 1.08, D / 2);
  }
  // A watering can by the gate
  put(group, cyl(0.16, 0.18, 0.3, 14), mat('#3BA7E8', 0.35), 1.05, 0.27, 1.85);
  put(group, cyl(0.03, 0.04, 0.4, 8), mat('#3BA7E8', 0.35), 1.27, 0.36, 1.85).rotation.z = -0.9;

  // The plants
  const holder = new THREE.Group();
  holder.userData.live = true; // the plants change: never merged into the scenery (the fence is)
  group.add(holder);
  const shown: (PlantModel | null)[] = [];
  function refresh() {
    const g = garden();
    const now = Date.now();
    const size = g ? g.size : 0;
    for (let i = 0; i < Math.max(size, shown.length); i++) {
      const s = g?.spots[i] ?? null;
      const old = shown[i] ?? null;
      if (!s) { if (old) { holder.remove(old.group); disposePlant(old); shown[i] = null; } continue; }
      const next = buildPlant(s, i, now);
      if (old && old.key === next.key) { disposePlant(next); continue; }
      if (old) { holder.remove(old.group); disposePlant(old); }
      const p = spotPos(i, size);
      next.group.position.set(p.x, 0.34, p.z);
      next.group.scale.setScalar(size > 6 ? 0.55 : 0.8);
      next.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
      holder.add(next.group);
      shown[i] = next;
    }
  }
  const plinths = new THREE.Group();
  plinths.userData.live = true;
  group.add(plinths);
  function statues(made: THREE.Object3D[]) {
    plinths.clear();
    made.forEach((o, i) => {
      const x = (i - (made.length - 1) / 2) * 1.12;
      put(plinths, rbox(0.86, 0.75, 0.7, 0.05, 1), white, x, 0.37, -D / 2 - 0.5);
      put(plinths, rbox(0.94, 0.1, 0.78, 0.03, 1), mat(colour, 0.5), x, 0.78, -D / 2 - 0.5);
      o.position.set(x, 0.83, -D / 2 - 0.5);
      plinths.add(o);
    });
  }
  refresh();
  return { group, door: gate, windows: [], half: [W / 2, D / 2], refresh, statues };
}
