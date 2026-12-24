/** Tumbledown Tower: glows, flames, smiles and hats, shared by the Blender toys (art.ts) and their code-made stand-ins (models.ts). */
import * as THREE from 'three';
import { cone, cyl, mat, put, sphere } from '../../hub/toy';
import type { HatId } from './rules';

export const PAL = { flame: '#F5A524', gold: '#FFD84D', moon: '#3BA7E8', plum: '#2F3B52', cream: '#FFF8EC' };

let glowTex: THREE.Texture | null = null;
/** The one soft white glow picture that every glow is tinted from. */
function glowPicture(): THREE.Texture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.userData.shared = true;
  return glowTex;
}

/** A soft additive glow sprite. */
export function glowSprite(colour: string, size: number, opacity = 0.7): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

export function flameMesh(colourOut: string, colourIn: string): THREE.Group {
  const g = new THREE.Group();
  const prof = (k: number) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.max(0.001, Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.32 * k * (1 - t * 0.35)), t * 0.95 * k)); }
    return new THREE.LatheGeometry(pts, 18);
  };
  const outer = new THREE.Mesh(prof(1), new THREE.MeshStandardMaterial({ color: colourOut, emissive: colourOut, emissiveIntensity: 1.3, roughness: 0.4 }));
  const inner = new THREE.Mesh(prof(0.6), new THREE.MeshStandardMaterial({ color: colourIn, emissive: colourIn, emissiveIntensity: 1.6, roughness: 0.4 }));
  inner.position.set(0, 0.02, 0.1);
  g.add(outer, inner);
  return g;
}

export function smile(parent: THREE.Object3D, y: number, z: number, w: number, frown = false) {
  const m = put(parent, new THREE.TorusGeometry(w, w * 0.18, 6, 16, Math.PI), mat('#23324A', 0.3), 0, y, z, false);
  m.rotation.z = frown ? 0 : Math.PI;
  return m;
}

export function hat(h: HatId): THREE.Group {
  const g = new THREE.Group();
  // Hats sit at the back so the flame still shows
  g.position.z = -0.12;
  switch (h) {
    case 'party': {
      const c = put(g, cone(0.22, 0.5, 18), mat('#2EC4B6', 0.4), 0.2, 0.25, 0); c.rotation.z = -0.4;
      put(g, sphere(0.07, 10, 8), mat('#FFD84D', 0.3), 0.32, 0.5, 0);
      break;
    }
    case 'bow':
      for (const s of [-1, 1]) { const b = put(g, sphere(0.15, 12, 8), mat('#F2729B', 0.4), s * 0.16, 0.05, 0.05); b.scale.set(1.2, 0.8, 0.5); }
      put(g, sphere(0.07, 10, 8), mat('#F2729B', 0.4), 0, 0.05, 0.08);
      g.position.set(0.22, 0, 0.18);
      break;
    case 'flower':
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(g, sphere(0.08, 10, 8), mat('#FFFFFF', 0.4), Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0); }
      put(g, sphere(0.07, 10, 8), mat('#FFD84D', 0.4), 0, 0, 0.04);
      g.position.set(-0.28, 0, 0.2); g.rotation.y = -0.4;
      break;
    case 'wizard': {
      put(g, cyl(0.38, 0.38, 0.05, 24), mat('#5B3FA8', 0.5), 0, 0, 0);
      const c = put(g, cone(0.26, 0.7, 20), mat('#5B3FA8', 0.5), 0.08, 0.36, 0); c.rotation.z = -0.25;
      put(g, sphere(0.05, 8, 6), mat('#FFF1A8', 0.3, '#F5A524'), 0.06, 0.3, 0.2);
      break;
    }
    case 'crown': {
      const gold = new THREE.MeshStandardMaterial({ color: '#FFD84D', metalness: 0.8, roughness: 0.2 });
      put(g, cyl(0.3, 0.3, 0.16, 20, ), gold, 0, 0.05, 0);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(g, cone(0.07, 0.16, 6), gold, Math.cos(a) * 0.28, 0.2, Math.sin(a) * 0.28); }
      put(g, sphere(0.05, 8, 6), mat('#E5484D', 0.2), 0, 0.06, 0.3);
      break;
    }
  }
  return g;
}
