/**
 * The child's robot in 3D for the classroom shelf (art/blender/homework/workshop_robot.py). A part still to
 * win is a pale paper template, as on the workshop's screens. Null until the model is in: the shelf
 * then uses its own simple shapes.
 */
import * as THREE from 'three';
import { loadSome, cloneModel } from '../../core/models';
import { robotFaceCanvas } from './robotArt';

export const loadRobot3d = (): Promise<void> => loadSome('homework', ['workshop_robot'], 60_000);

/** The model is made 1.9 high, so that its small parts are easy to work on. */
const SIZE = 0.72;
/** Which part each node belongs to. */
const PART_OF: Record<string, string> = {
  trunk: 'body', head: 'head', arm_l: 'arms', arm_r: 'arms', leg_l: 'legs', leg_r: 'legs', wheel_l: 'wheels', wheel_r: 'wheels',
  antenna: 'antenna', ball: 'antenna', jetpack: 'jetpack', flame: 'jetpack', heart: 'heart',
};
/** As wide as the screen, and as tall for its width as a face picture. */
const SCREEN = 0.56;

/** One for each face, kept: the shelf is built again after every round. */
const faces = new Map<number, THREE.Material>();
async function faceMaterial(face: number): Promise<THREE.Material | null> {
  const have = faces.get(face);
  if (have) return have;
  const c = await robotFaceCanvas(face);
  if (!c) return null;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  faces.set(face, m);
  return m;
}

export function robot3d(parts: Set<string>, face: number, paper: THREE.Material): THREE.Group | null {
  const model = cloneModel('homework', 'workshop_robot', { lod: false });
  if (!model) return null;
  const g = new THREE.Group();
  model.scale.setScalar(SIZE);
  g.add(model);
  model.traverse((o) => {
    let n: THREE.Object3D | null = o;
    while (n && !PART_OF[n.name]) n = n.parent;
    const part = n && PART_OF[n.name];
    if (o instanceof THREE.Mesh && part && !parts.has(part)) { o.material = paper; o.castShadow = false; }
    // In the room its wheels point the way it rolls
    if (o.name === 'wheel_l' || o.name === 'wheel_r') o.rotation.set(0, Math.PI / 2, 0, 'YZX');
  });
  const screen = model.getObjectByName('face');
  if (screen && parts.has('head')) void faceMaterial(face).then((m) => {
    if (!m) return;
    const eyes = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN, SCREEN * 9 / 16), m);
    eyes.position.z = 0.006;
    screen.add(eyes);
  });
  return g;
}

/**
 * Its own small movements on top of where it goes. `t` is seconds. `how`: standing still, rolling along,
 * or dancing. Does nothing to the simple shapes.
 */
export function poseRobot(root: THREE.Object3D, how: 'still' | 'roll' | 'dance', t: number): void {
  const turn = (name: string, z: number) => { const o = root.getObjectByName(name); if (o) o.rotation.z = z; };
  if (!root.getObjectByName('trunk')) return;
  const beat = Math.sin(t * 9);
  if (how === 'roll') { for (const w of ['wheel_l', 'wheel_r']) turn(w, -t * 12); }
  const up = how === 'dance' ? 1 : how === 'roll' ? 0.25 : 0;
  turn('arm_l', up * (0.95 + 0.5 * beat));
  turn('arm_r', -up * (0.95 - 0.5 * beat));
  turn('head', up * 0.1 * beat);
  turn('antenna', up * 0.35 * Math.sin(t * 9 - 0.8));
}
