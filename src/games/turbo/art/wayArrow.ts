/** The big toy arrow that shows a Little Driver which way to go in town. */
import * as THREE from 'three';
import { TT } from './kit';

export function wayArrow(): THREE.Group {
  const shape = (g: number) => {
    const s = new THREE.Shape();
    // Pointing up the page, which becomes "ahead"
    s.moveTo(0, 1.7 + g * 1.4); s.lineTo(1.45 + g * 1.5, 0.1 - g * 0.6); s.lineTo(0.6 + g, 0.1 - g * 0.6); s.lineTo(0.6 + g, -1.5 - g);
    s.lineTo(-0.6 - g, -1.5 - g); s.lineTo(-0.6 - g, 0.1 - g * 0.6); s.lineTo(-1.45 - g * 1.5, 0.1 - g * 0.6); s.closePath();
    return s;
  };
  const body = (g: number, depth: number, colour: string) => new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape(g), { depth, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }),
    new THREE.MeshStandardMaterial({ color: colour, roughness: 0.35, emissive: colour, emissiveIntensity: 0.25 }));
  const lean = new THREE.Group(), out = new THREE.Group();
  const front = body(0, 0.34, TT.orange); front.position.z = -0.05;
  lean.add(body(0.16, 0.2, '#FFFFFF'), front);
  // Lie it along +z, tipped up towards the camera behind the car
  lean.rotation.x = Math.PI / 2 - 0.55;
  out.add(lean);
  return out;
}
