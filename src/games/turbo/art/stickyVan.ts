/** The Sticky Paws' purple van with a doughnut on its roof (no face: it's a van), Chief Hattie's police car, and doughnuts. All face +z. */
import * as THREE from 'three';
import { cyl, mat, put, rbox, sphere } from '../../../hub/toy';
import { character } from './characters';
import { parts, toy } from './toys';

const M = (c: string, r = 0.45) => mat(c, r);
const SPRINKLE = ['#E5484D', '#FFD84D', '#7DD3FC', '#7BC74D', '#FFFFFF'];

/** A pink-iced doughnut lying flat; `r` is the ring's radius. */
export function doughnut(r: number): THREE.Group {
  const g = new THREE.Group();
  // (the Blender one is 0.1 round, and a little plumper)
  const made = toy('prop_doughnut');
  if (made) { made.position.y = -0.05; const k = new THREE.Group(); k.add(made); k.scale.setScalar(r * 9); g.add(k); return g; }
  put(g, new THREE.TorusGeometry(r, r * 0.48, 12, 28), M('#D9A066', 0.6)).rotation.x = Math.PI / 2;
  put(g, new THREE.TorusGeometry(r, r * 0.45, 12, 28), M('#F2729B', 0.25), 0, r * 0.11, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 14; i++) { const a = i * 2.4, k = r * (0.82 + (i % 3) * 0.17); const s = put(g, rbox(r * 0.2, r * 0.07, r * 0.07, r * 0.03, 1), M(SPRINKLE[i % 5]), Math.cos(a) * k, r * 0.55, Math.sin(a) * k, false); s.rotation.y = a * 1.7; }
  return g;
}

function wheels(g: THREE.Object3D, x: number, zs: number[], r: number, hub: string) {
  for (const z of zs) for (const s of [-1, 1]) { put(g, cyl(r, r, 0.4, 20), M('#23324A', 0.8), x * s, r, z).rotation.z = Math.PI / 2; put(g, cyl(r * 0.55, r * 0.55, 0.44, 16), M(hub, 0.3), x * s, r, z).rotation.z = Math.PI / 2; }
}

export function stickyVan(): THREE.Group {
  const made = toy('car_doughnutvan');
  if (made) { made.scale.setScalar(1.3); return new THREE.Group().add(made); }
  const g = new THREE.Group(), body = M('#8B5CF6', 0.35), glass = M('#7DD3FC', 0.1);
  put(g, rbox(2.3, 1.9, 3.1, 0.35), body, 0, 1.45, -0.55);
  put(g, rbox(2.2, 1.0, 1.5, 0.3), body, 0, 1.0, 1.45);
  put(g, rbox(2.36, 0.22, 4.4, 0.1), M('#FFFFFF'), 0, 0.72, 0.05);
  put(g, rbox(1.9, 0.75, 0.2, 0.15), glass, 0, 1.92, 1.0).rotation.x = -0.18;
  for (const s of [-1, 1]) {
    put(g, rbox(0.12, 0.6, 0.9, 0.1), glass, 1.13 * s, 1.85, 0.35);
    put(g, cyl(0.17, 0.17, 0.1, 14), M('#FFF1A8', 0.2), 0.75 * s, 1.08, 2.2).rotation.x = Math.PI / 2;
    // A paw print on each side, sticky with jam
    const paw = new THREE.Group(); paw.position.set(1.17 * s, 1.4, -1.0); paw.rotation.y = (Math.PI / 2) * s; g.add(paw);
    put(paw, sphere(0.34, 14, 10), M('#F2729B', 0.25), 0, -0.1, 0).scale.set(1.15, 0.9, 0.2);
    for (let i = 0; i < 4; i++) put(paw, sphere(0.14, 10, 8), M('#F2729B', 0.25), -0.36 + i * 0.24, 0.3 + (i === 1 || i === 2 ? 0.12 : 0), 0).scale.z = 0.4;
  }
  put(g, rbox(2.0, 0.26, 0.3, 0.12), M('#FFFFFF'), 0, 0.6, 2.2);
  put(g, rbox(2.0, 0.26, 0.3, 0.12), M('#FFFFFF'), 0, 0.6, -2.1);
  wheels(g, 1.05, [1.3, -1.35], 0.48, '#FFD84D');
  const d = doughnut(0.85); d.position.set(0, 2.72, -0.6); g.add(d);
  return g;
}

/** Hattie's police car. Its two roof lights are separate, so they can take turns to glow. `seat` is where a Blender Hattie sits (the code-made one is in the car already). */
export function patrolCar(): { group: THREE.Group; lights: [THREE.Mesh, THREE.Mesh]; seat?: { y: number; z: number; glass: THREE.Mesh[] } } {
  const made = toy('car_police', { skip: ['light_L', 'light_R'] }), K = 1.25;
  if (made) {
    made.scale.setScalar(K);
    // See-through, so Hattie shows
    const glass = (made.children as THREE.Mesh[]).filter((m) => (m.material as THREE.Material).name === 'glass').map((m) => {
      const c = m.clone(), mat = c.material = (m.material as THREE.MeshStandardMaterial).clone();
      mat.transparent = true; mat.opacity = 0.3; mat.depthWrite = false; c.castShadow = false; c.scale.setScalar(K);
      m.removeFromParent();
      return c;
    });
    const lamp = (node: string, x: number, c: string) => {
      const p = parts('car_police', { node })![0], m = new THREE.Mesh(p.geo, (p.mat as THREE.MeshStandardMaterial).clone());
      const mat = m.material as THREE.MeshStandardMaterial; mat.emissive.set(c); mat.emissiveIntensity = 0.3;
      m.position.set(x * K, 1.77 * K, -0.26 * K); m.scale.setScalar(K);
      return m;
    };
    return { group: new THREE.Group().add(made), lights: [lamp('light_L', 0.27, '#3BA7E8'), lamp('light_R', -0.27, '#E5484D')], seat: { y: 0.52, z: -0.42, glass } };
  }
  const g = new THREE.Group(), blue = M('#3BA7E8', 0.35), white = M('#FFFFFF', 0.35);
  put(g, rbox(1.7, 0.7, 3.2, 0.3), white, 0, 0.72, 0);
  put(g, rbox(1.76, 0.24, 3.26, 0.1), blue, 0, 0.72, 0);
  put(g, rbox(1.5, 0.12, 1.0, 0.05), blue, 0, 1.08, 1.0);
  put(g, rbox(1.35, 0.42, 0.1, 0.05), M('#BFE6FF', 0.1), 0, 1.3, 0.52).rotation.x = -0.3;
  put(g, rbox(1.2, 0.6, 0.3, 0.12), M('#2F3B52'), 0, 1.25, -0.75);
  for (const s of [-1, 1]) { put(g, cyl(0.07, 0.07, 1.5, 8), white, 0.7 * s, 1.75, -1.05); put(g, sphere(0.2, 5, 4), M('#FFD84D', 0.3), 0.88 * s, 0.85, 0).scale.x = 0.3; put(g, cyl(0.14, 0.14, 0.1, 12), M('#FFF1A8', 0.2), 0.55 * s, 0.82, 1.6).rotation.x = Math.PI / 2; }
  put(g, rbox(1.6, 0.12, 0.3, 0.05), white, 0, 2.5, -1.05);
  wheels(g, 0.82, [1.0, -1.0], 0.4, '#FFFFFF');
  const h = character('hattie'); h.scale.setScalar(0.62); h.position.set(0, 0.62, -0.3); g.add(h);
  const lamp = (x: number, c: string) => new THREE.Mesh(sphere(0.22, 14, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, roughness: 0.2 })).translateX(x).translateY(2.62).translateZ(-1.05);
  return { group: g, lights: [lamp(-0.45, '#3BA7E8'), lamp(0.45, '#7DD3FC')] };
}

/** The Turbo Cup: tall, golden, with two handles. */
export function turboCup(): THREE.Group {
  const made = toy('prop_turbocup');
  if (made) { made.scale.setScalar(2.2); return new THREE.Group().add(made); }
  const g = new THREE.Group(), gold = M('#FFD84D', 0.2);
  put(g, cyl(0.7, 0.85, 0.35, 28), M('#8B5CF6'), 0, 0.18, 0); put(g, cyl(0.5, 0.6, 0.2, 28), gold, 0, 0.45, 0); put(g, cyl(0.14, 0.2, 0.7, 16), gold, 0, 0.85, 0);
  put(g, cyl(0.95, 0.35, 1.3, 32), gold, 0, 1.8, 0); put(g, new THREE.TorusGeometry(0.95, 0.09, 10, 36), gold, 0, 2.45, 0).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) put(g, new THREE.TorusGeometry(0.42, 0.09, 10, 24), gold, 1.0 * s, 1.95, 0);
  put(g, sphere(0.28, 5, 4), M('#FFFFFF', 0.3), 0, 1.9, 0.72).scale.z = 0.4;
  return g;
}
