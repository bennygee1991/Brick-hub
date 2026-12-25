/**
 * Comet Couriers cast and props, from the concept sketches: Nova the ship
 * computer, Gran Galaxy in her rocket chair, Captain Glint and the Space
 * Magpies, Zip and Zap, owls, a penguin, a whale, parcels and the space bus.
 * Each is a Blender toy when its file is in (art.ts), or this code-built one.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { joint, toy } from './art';
import type { ParcelKind } from './jobs';

export function eyes(parent: THREE.Object3D, y: number, z: number, gap: number, r: number) {
  for (const s of [-1, 1]) {
    put(parent, sphere(r, 14, 10), mat('#FFFFFF', 0.3), gap * s, y, z, false);
    put(parent, sphere(r * 0.55, 10, 8), mat('#23324A', 0.2), gap * s, y, z + r * 0.62, false);
    put(parent, sphere(r * 0.18, 6, 5), mat('#FFFFFF', 0.2), gap * s - r * 0.18, y + r * 0.2, z + r * 0.9, false);
  }
}

/** Nova: a glowing teal orb with a little screen face. */
export function nova(): THREE.Group {
  const made = toy('nova');
  if (made) return made;
  const g = new THREE.Group();
  put(g, sphere(0.6, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#2EC4B6', roughness: 0.2, clearcoat: 1, emissive: '#2EC4B6', emissiveIntensity: 0.35 }), 0, 0, 0);
  const screen = put(g, sphere(0.42, 24, 16), mat('#1C1A4A', 0.2), 0, -0.02, 0.24, false);
  screen.scale.set(1, 0.66, 0.5);
  for (const s of [-1, 1]) {
    const arc = put(g, new THREE.TorusGeometry(0.08, 0.025, 6, 12, Math.PI), mat('#2EC4B6', 0.3, '#2EC4B6'), 0.13 * s, 0.0, 0.47, false);
    void arc;
  }
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 14), new THREE.MeshBasicMaterial({ color: '#2EC4B6', transparent: true, opacity: 0.15, depthWrite: false }));
  g.add(halo);
  return g;
}

/** Gran Galaxy: a 300-year-old tortoise in a rocket chair. */
export function granGalaxy(): THREE.Group {
  const made = toy('gran_galaxy');
  if (made) { made.userData.head = joint(made, 'head'); return made; }
  const g = new THREE.Group();
  // Rocket chair
  put(g, rbox(1.8, 0.35, 1.3, 0.15), mat('#F5A524', 0.35), 0, 0.3, 0);
  put(g, rbox(1.8, 1.2, 0.25, 0.12), mat('#F5A524', 0.35), 0, 0.9, -0.55);
  for (const s of [-1, 1]) { const j = put(g, cyl(0.16, 0.22, 0.5, 14), mat('#CBD5E1', 0.2), 0.6 * s, 0.1, -0.5); j.rotation.x = Math.PI / 2; put(g, cone(0.14, 0.4, 10), mat('#F5A524', 0.3, '#F5A524'), 0.6 * s, 0.1, -0.95).rotation.x = -Math.PI / 2; }
  // Shell with plates
  const shell = put(g, sphere(0.8, 24, 16), mat('#5DB143', 0.5), 0, 0.95, -0.05);
  shell.scale.set(1, 0.75, 0.9);
  for (const [x, y, z] of [[0, 1.45, 0.1], [-0.42, 1.2, 0.3], [0.42, 1.2, 0.3], [0, 1.1, 0.6]]) put(g, sphere(0.2, 10, 8), mat('#5DB143', 0.6), x, y, z, false).scale.set(1, 0.5, 1);
  // Head and headband
  const head = new THREE.Group();
  head.position.set(0, 1.15, 0.85);
  g.add(head);
  put(head, sphere(0.42, 22, 16), mat('#86CC63', 0.5), 0, 0, 0);
  eyes(head, 0.08, 0.3, 0.16, 0.1);
  put(head, new THREE.TorusGeometry(0.4, 0.07, 8, 24), mat('#E5484D', 0.4), 0, 0.22, 0).rotation.x = Math.PI / 2 - 0.2;
  put(head, new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI), mat('#23324A'), 0, -0.14, 0.38, false).rotation.z = Math.PI;
  for (const s of [-1, 1]) put(g, sphere(0.17, 10, 8), mat('#86CC63', 0.5), 0.75 * s, 0.75, 0.45);
  g.userData.head = head;
  return g;
}

/** A Space Magpie (Captain Glint wears a gold captain's hat). */
export function magpie(captain = false): THREE.Group {
  const made = toy(captain ? 'captain_glint' : 'magpie');
  if (made) {
    const l = joint(made, 'wing_l'), r = joint(made, 'wing_r'), tail = joint(made, 'tail');
    made.userData.flap = (t: number) => { l.rotation.z = Math.sin(t * 12) * 0.6; r.rotation.z = -l.rotation.z; tail.rotation.x = Math.sin(t * 12 - 1) * 0.12; };
    return made;
  }
  const g = new THREE.Group();
  const black = mat('#23324A', 0.35), white = mat('#FFFFFF', 0.4), blue = new THREE.MeshPhysicalMaterial({ color: '#3B5BDB', roughness: 0.25, clearcoat: 1 });
  const body = put(g, sphere(0.55, 20, 14), black, 0, 0, 0); body.scale.set(0.9, 0.85, 1.25);
  put(g, sphere(0.44, 18, 12), white, 0, -0.12, 0.12, false).scale.set(0.85, 0.7, 1.05);
  const head = new THREE.Group(); head.position.set(0, 0.45, 0.55); g.add(head);
  put(head, sphere(0.36, 18, 14), black, 0, 0, 0);
  eyes(head, 0.06, 0.24, 0.14, 0.09);
  put(head, cone(0.11, 0.38, 10), mat('#F5A524', 0.3), 0, -0.06, 0.45).rotation.x = Math.PI / 2;
  if (captain) {
    put(head, cyl(0.24, 0.3, 0.18, 18), mat('#2F3B52', 0.4), 0, 0.32, 0);
    put(head, cyl(0.38, 0.38, 0.04, 18), mat('#2F3B52', 0.4), 0, 0.24, 0.06);
    put(head, sphere(0.07, 8, 6), mat('#FFD84D', 0.2, '#F5A524'), 0, 0.33, 0.25, false);
  }
  const wings: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(0.42 * s, 0.12, 0); g.add(piv);
    const w = put(piv, rbox(0.9, 0.08, 0.6, 0.04), blue, 0.45 * s, 0, 0); void w;
    put(piv, rbox(0.4, 0.09, 0.4, 0.04), white, 0.25 * s, 0.01, 0.05, false);
    wings.push(piv);
  }
  const tail = put(g, rbox(0.3, 0.06, 0.9, 0.03), blue, 0, 0.12, -0.9); tail.rotation.x = -0.35;
  g.userData.flap = (t: number) => { wings.forEach((w, i) => (w.rotation.z = Math.sin(t * 12) * 0.6 * (i ? -1 : 1))); };
  return g;
}

/** Zip or Zap: round lilac one-eyed aliens with gold antennae, in a saucer. */
export function alienRacer(which: 'zip' | 'zap'): THREE.Group {
  const g = toy(`alien_${which}`) ?? new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false }));
  if (g.children.length) { dome.position.y = 0.33; dome.scale.set(1.02, 1.35, 1.02); g.add(dome); return g; }
  const lilac = new THREE.MeshPhysicalMaterial({ color: which === 'zip' ? '#C9A7FF' : '#8B5CF6', roughness: 0.3, clearcoat: 1 });
  // Saucer
  const saucer = put(g, sphere(1.6, 28, 12), new THREE.MeshPhysicalMaterial({ color: which === 'zip' ? '#2EC4B6' : '#F5A524', roughness: 0.25, metalness: 0.3, clearcoat: 1 }), 0, 0, 0);
  saucer.scale.set(1, 0.28, 1);
  put(g, new THREE.TorusGeometry(1.6, 0.1, 8, 32), mat('#CBD5E1', 0.2), 0, 0, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(g, sphere(0.1, 8, 6), mat('#FFF1A8', 0.2, '#FFF1A8'), Math.cos(a) * 1.35, -0.2, Math.sin(a) * 1.35, false); }
  // The alien
  const al = new THREE.Group(); al.position.y = 0.55; g.add(al);
  put(al, sphere(0.6, 22, 16), lilac, 0, 0, 0);
  put(al, sphere(0.24, 16, 12), mat('#FFFFFF', 0.3), 0, 0.08, 0.48, false).scale.set(1, 1.15, 0.6);
  put(al, sphere(0.13, 12, 8), mat('#23324A', 0.2), 0, 0.08, 0.6, false);
  put(al, new THREE.TorusGeometry(0.14, 0.035, 6, 12, Math.PI), mat('#23324A'), 0, -0.22, 0.52, false).rotation.z = Math.PI;
  for (const s of [-1, 1]) { put(al, cyl(0.025, 0.025, 0.5, 6), lilac, 0.22 * s, 0.7, 0); put(al, sphere(0.1, 10, 8), mat('#F5A524', 0.3, '#A86B3C'), 0.22 * s, 0.97, 0, false); }
  dome.position.y = 0.2;
  g.add(dome);
  return g;
}

export function owl(colour = '#A86B3C'): THREE.Group {
  const made = toy('owl', { accent: colour });
  if (made) return made;
  const g = new THREE.Group();
  const b = put(g, sphere(0.5, 18, 14), mat(colour, 0.6), 0, 0.5, 0); b.scale.set(1, 1.15, 0.9);
  put(g, sphere(0.36, 16, 12), mat('#D9C9A8', 0.6), 0, 0.4, 0.2, false).scale.set(1, 1.1, 0.6);
  eyes(g, 0.85, 0.32, 0.17, 0.13);
  put(g, cone(0.06, 0.14, 8), mat('#F5A524'), 0, 0.72, 0.44, false).rotation.x = Math.PI;
  for (const s of [-1, 1]) put(g, cone(0.1, 0.25, 8), mat(colour, 0.6), 0.25 * s, 1.1, 0, false).rotation.z = -0.4 * s;
  return g;
}

export function penguin(): THREE.Group {
  const made = toy('penguin');
  if (made) return made;
  const g = new THREE.Group();
  const b = put(g, sphere(0.45, 18, 14), mat('#2F3B52', 0.4), 0, 0.5, 0); b.scale.set(1, 1.25, 0.95);
  put(g, sphere(0.36, 16, 12), mat('#FFFFFF', 0.4), 0, 0.45, 0.15, false).scale.set(0.95, 1.2, 0.7);
  eyes(g, 0.78, 0.33, 0.13, 0.08);
  put(g, cone(0.07, 0.18, 8), mat('#F5A524'), 0, 0.68, 0.45, false).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) put(g, sphere(0.1, 8, 6), mat('#F5A524'), 0.15 * s, 0.03, 0.12, false).scale.set(1, 0.4, 1.6);
  return g;
}

export function whale(): THREE.Group {
  const made = toy('whale');
  if (made) { made.userData.tail = joint(made, 'tail'); made.userData.tailRest = 0; return made; }
  const g = new THREE.Group();
  const blue = mat('#3BA7E8', 0.4);
  const b = put(g, sphere(1.6, 24, 16), blue, 0, 0, 0); b.scale.set(1, 0.8, 1.6);
  put(g, sphere(1.3, 20, 12), mat('#BFE6FF', 0.5), 0, -0.45, 0.3, false).scale.set(0.95, 0.55, 1.5);
  eyes(g, 0.25, 1.85, 0.9, 0.18);
  const tail = put(g, rbox(2.2, 0.15, 0.8, 0.07), blue, 0, 0.3, -2.6); tail.rotation.x = -0.4;
  g.userData.tail = tail;
  g.userData.tailRest = -0.4;
  return g;
}

// ---------------------------------------------------------------- parcels

export function parcel(kind: ParcelKind): THREE.Group {
  const made = toy(`parcel_${kind}`);
  if (made) return made;
  const g = new THREE.Group();
  switch (kind) {
    case 'cake': {
      put(g, cyl(0.55, 0.55, 0.4, 24), mat('#F2729B', 0.5), 0, 0.2, 0);
      put(g, cyl(0.4, 0.4, 0.32, 24), mat('#FFFFFF', 0.5), 0, 0.56, 0);
      // A strawberry on top
      put(g, sphere(0.15, 14, 10), mat('#E5484D', 0.35), 0, 0.84, 0, false).scale.set(1, 1.15, 1);
      put(g, cyl(0.03, 0.13, 0.07, 6), mat('#5DB143', 0.5), 0, 1.0, 0, false);
      break;
    }
    case 'telescope': {
      const t = put(g, cyl(0.16, 0.24, 1.2, 16), mat('#F5A524', 0.3), 0, 0.75, 0); t.rotation.z = 0.7;
      for (const a of [0, 2.1, 4.2]) { const l = put(g, cyl(0.03, 0.03, 0.8, 6), mat('#2F3B52'), Math.cos(a) * 0.2, 0.35, Math.sin(a) * 0.2); l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
      break;
    }
    case 'penguin': g.add(penguin()); break;
    case 'honey': {
      // A round honey jar with a lid and a little label
      put(g, sphere(0.45, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#F5A524', roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.9 }), 0, 0.45, 0).scale.set(1, 1.05, 1);
      put(g, cyl(0.3, 0.3, 0.16, 18), mat('#E5484D', 0.5), 0, 0.92, 0);
      put(g, rbox(0.4, 0.22, 0.04, 0.02), mat('#FFFFFF', 0.5), 0, 0.45, 0.43, false);
      break;
    }
    case 'seedling': {
      // A flower pot with a big sea flower
      put(g, cyl(0.38, 0.28, 0.5, 18), mat('#D9774B', 0.7), 0, 0.25, 0);
      put(g, cyl(0.4, 0.4, 0.1, 18), mat('#D9774B', 0.7), 0, 0.5, 0);
      put(g, cyl(0.04, 0.04, 0.5, 6), mat('#5DB143', 0.6), 0, 0.8, 0, false);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(g, sphere(0.14, 10, 8), mat('#7DD3FC', 0.4), Math.cos(a) * 0.17, 1.08, Math.sin(a) * 0.17, false); }
      put(g, sphere(0.1, 10, 8), mat('#FFF1A8', 0.3), 0, 1.1, 0, false);
      break;
    }
    default: {
      // A courier box with packing tape and an address label; letters are flat and white
      const letter = kind === 'letter';
      put(g, rbox(letter ? 0.9 : 0.8, letter ? 0.15 : 0.8, letter ? 0.6 : 0.8, 0.08), mat(letter ? '#FFFFFF' : kind === 'acorns' ? '#FFD84D' : kind === 'spoon' ? '#CBD5E1' : '#D9A066', 0.5), 0, letter ? 0.1 : 0.4, 0);
      if (letter) put(g, new THREE.CircleGeometry(0.1, 12), mat('#E5484D', 0.4), 0, 0.18, 0.1, false).rotation.x = -Math.PI / 2;
      else {
        const tape = mat('#A86B3C', 0.6);
        put(g, rbox(0.82, 0.02, 0.18, 0.01), tape, 0, 0.81, 0, false);
        for (const z of [-1, 1]) put(g, rbox(0.82, 0.22, 0.02, 0.01), tape, 0, 0.7, 0.405 * z, false);
        put(g, rbox(0.34, 0.22, 0.02, 0.02), mat('#FFFFFF', 0.5), 0.12, 0.38, 0.41, false);
        put(g, rbox(0.2, 0.03, 0.01, 0.005), mat('#94A3B8', 0.5), 0.12, 0.42, 0.42, false);
        put(g, rbox(0.2, 0.03, 0.01, 0.005), mat('#94A3B8', 0.5), 0.12, 0.35, 0.42, false);
      }
    }
  }
  return g;
}

/** The space bus: a round yellow bus with portholes and passengers. */
export function spaceBus(): THREE.Group {
  const made = toy('space_bus');
  if (made) return made;
  const g = new THREE.Group();
  const yel = new THREE.MeshPhysicalMaterial({ color: '#FFD84D', roughness: 0.3, clearcoat: 1 });
  const b = put(g, sphere(1.6, 24, 16), yel, 0, 0, 0); b.scale.set(1, 0.85, 1.9);
  put(g, new THREE.TorusGeometry(1.62, 0.12, 8, 32), mat('#E5484D', 0.4), 0, 0, 0).scale.set(1, 1, 1.9);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const z = -1.1 + i * 1.1;
    put(g, cyl(0.3, 0.3, 0.1, 16), mat('#2F3B52', 0.3), 1.5 * s * Math.sqrt(1 - (z / 3.04) ** 2), 0.35, z, false).rotation.z = Math.PI / 2;
    put(g, cyl(0.24, 0.24, 0.12, 16), mat('#BFE6FF', 0.1), 1.52 * s * Math.sqrt(1 - (z / 3.04) ** 2), 0.35, z, false).rotation.z = Math.PI / 2;
  }
  put(g, sphere(0.3, 10, 8), mat('#CBD5E1', 0.2), 0, 0, 3.0, false);
  put(g, cyl(0.03, 0.03, 0.6, 6), mat('#2F3B52'), 0, 1.5, 0.8);
  put(g, sphere(0.12, 8, 6), mat('#E5484D', 0.3, '#E5484D'), 0, 1.8, 0.8, false);
  return g;
}
