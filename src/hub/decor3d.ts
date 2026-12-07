/** Shop decorations and town-unlock models for the village. */
import * as THREE from 'three';
import { baronGloop, robot, windmill } from '../games/platformer/models';
import { balloon, bunting, tree } from './props';
import { cone, cyl, mat, put, rbox, sphere } from './toy';

export interface Decor { obj: THREE.Object3D; anim?: (dt: number, t: number) => void }

const RAINBOW = ['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6'];

export function shopModel(id: string): Decor {
  const g = new THREE.Group();
  switch (id) {
    case 'tree': g.add(tree(1.2, '#58B43A')); break;
    case 'flowers': {
      put(g, cyl(1, 1.05, 0.3, 24), mat('#A86B3C', 0.8), 0, 0.15, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, r = i % 2 ? 0.6 : 0.3;
        put(g, cyl(0.02, 0.02, 0.4, 5), mat('#4E9A2A'), Math.cos(a) * r, 0.45, Math.sin(a) * r, false);
        put(g, sphere(0.13, 10, 8), mat(['#F2729B', '#FFD84D', '#FFFFFF', '#C9A7FF'][i % 4], 0.5), Math.cos(a) * r, 0.68, Math.sin(a) * r);
      }
      break;
    }
    case 'bench':
      put(g, rbox(1.8, 0.12, 0.6, 0.05), mat('#D9A066', 0.6), 0, 0.5, 0);
      put(g, rbox(1.8, 0.5, 0.1, 0.05), mat('#D9A066', 0.6), 0, 0.85, -0.28);
      for (const x of [-0.75, 0.75]) put(g, rbox(0.1, 0.5, 0.55, 0.03), mat('#2F3B52'), x, 0.25, 0);
      break;
    case 'balloons': {
      const arch: THREE.Mesh[] = [];
      for (let i = 0; i < 13; i++) {
        const a = (i / 12) * Math.PI;
        arch.push(put(g, sphere(0.34, 14, 10), mat(RAINBOW[i % 6], 0.2), Math.cos(a) * 1.6, 0.3 + Math.sin(a) * 2.2, 0));
      }
      return { obj: g, anim: (_dt, t) => arch.forEach((b, i) => (b.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.05))) };
    }
    case 'fountain': {
      put(g, new THREE.TorusGeometry(0.8, 0.16, 12, 32), mat('#E8E1D3', 0.5), 0, 0.2, 0).rotation.x = Math.PI / 2;
      put(g, cyl(0.8, 0.85, 0.15, 28), mat('#E8E1D3', 0.5), 0, 0.08, 0);
      const water = put(g, cyl(0.72, 0.72, 0.05, 28), new THREE.MeshStandardMaterial({ color: '#6EC6F5', roughness: 0.05 }), 0, 0.22, 0, false);
      put(g, cyl(0.1, 0.14, 0.7, 12), mat('#E8E1D3', 0.5), 0, 0.5, 0);
      const jet = put(g, sphere(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: '#BFE9FF', roughness: 0.05, transparent: true, opacity: 0.85 }), 0, 0.95, 0, false);
      return { obj: g, anim: (_dt, t) => { jet.scale.setScalar(1 + Math.sin(t * 7) * 0.2); water.rotation.y = t; } };
    }
    case 'snowman':
      put(g, sphere(0.6), mat('#FFFFFF', 0.6), 0, 0.55, 0);
      put(g, sphere(0.42), mat('#FFFFFF', 0.6), 0, 1.4, 0);
      put(g, sphere(0.3), mat('#FFFFFF', 0.6), 0, 2.0, 0);
      put(g, cone(0.07, 0.35, 10), mat('#F5A524'), 0, 2.0, 0.42).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) put(g, sphere(0.04, 8, 6), mat('#23324A'), 0.1 * s, 2.1, 0.27);
      put(g, cyl(0.25, 0.25, 0.3, 16), mat('#23324A'), 0, 2.38, 0);
      put(g, new THREE.TorusGeometry(0.33, 0.07, 8, 20), mat('#E5484D'), 0, 1.72, 0).rotation.x = Math.PI / 2;
      break;
    case 'rainbow':
      RAINBOW.forEach((c, i) => {
        const arc = put(g, new THREE.TorusGeometry(2.6 - i * 0.22, 0.12, 8, 40, Math.PI), mat(c, 0.4), 0, 0, 0);
        arc.position.y = 0.05;
      });
      for (const x of [-2.6, 2.6]) for (let k = 0; k < 3; k++) put(g, sphere(0.45, 14, 10), mat('#FFFFFF', 0.9), x + (k - 1) * 0.4, 0.25 + (k === 1 ? 0.2 : 0), 0);
      break;
    case 'carousel': {
      put(g, cyl(1.8, 1.9, 0.3, 32), mat('#FFF8EC', 0.5), 0, 0.15, 0);
      const spin = new THREE.Group();
      g.add(spin);
      put(spin, cyl(0.15, 0.15, 2.8, 12), mat('#FFD84D', 0.3), 0, 1.6, 0);
      const roof = put(spin, cone(2.1, 1.1, 16), mat('#F2729B', 0.4), 0, 3.4, 0);
      roof.castShadow = true;
      const horses: THREE.Object3D[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const hg = new THREE.Group();
        put(hg, cyl(0.04, 0.04, 2.7, 6), mat('#FFD84D', 0.3), 0, 1.6, 0);
        put(hg, rbox(0.7, 0.35, 0.25, 0.12), mat(RAINBOW[i], 0.35), 0, 1.0, 0);
        put(hg, rbox(0.22, 0.4, 0.22, 0.08), mat(RAINBOW[i], 0.35), 0.35, 1.3, 0);
        hg.position.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3);
        hg.rotation.y = -a;
        spin.add(hg);
        horses.push(hg);
      }
      return { obj: g, anim: (dt, t) => { spin.rotation.y += dt * 0.6; horses.forEach((h, i) => (h.position.y = Math.sin(t * 3 + i) * 0.15)); } };
    }
    case 'bigwheel': {
      for (const x of [-0.6, 0.6]) {
        const leg = put(g, rbox(0.15, 4, 0.15, 0.04), mat('#FFFFFF', 0.4), x, 2, 0.4);
        leg.rotation.x = 0.25;
        const leg2 = put(g, rbox(0.15, 4, 0.15, 0.04), mat('#FFFFFF', 0.4), x, 2, -0.4);
        leg2.rotation.x = -0.25;
      }
      const wheel = new THREE.Group();
      wheel.position.y = 3.8;
      put(wheel, new THREE.TorusGeometry(2.4, 0.08, 8, 48), mat('#3BA7E8', 0.3), 0, 0, 0);
      for (let i = 0; i < 8; i++) { const s = put(wheel, rbox(0.06, 4.8, 0.06, 0.02), mat('#FFFFFF', 0.4), 0, 0, 0, false); s.rotation.z = (i / 8) * Math.PI; }
      const cars: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; cars.push(put(wheel, rbox(0.55, 0.5, 0.5, 0.15), mat(RAINBOW[i % 6], 0.35), Math.cos(a) * 2.4, Math.sin(a) * 2.4 - 0.3, 0)); }
      g.add(wheel);
      return { obj: g, anim: (dt) => { wheel.rotation.z += dt * 0.25; cars.forEach((c) => (c.rotation.z = -wheel.rotation.z)); } };
    }
    case 'castle': {
      put(g, rbox(2.6, 1.8, 2, 0.15), mat('#E8E1D3', 0.7), 0, 0.9, 0);
      for (const x of [-1.3, 1.3]) for (const z of [-1, 1]) {
        put(g, cyl(0.42, 0.45, 2.6, 16), mat('#E8E1D3', 0.7), x, 1.3, z);
        put(g, cone(0.55, 0.9, 16), mat('#8B5CF6', 0.4), x, 3.05, z);
      }
      put(g, rbox(0.7, 1.1, 0.1, 0.3), mat('#A86B3C', 0.6), 0, 0.55, 1.02);
      put(g, cyl(0.02, 0.02, 0.8, 6), mat('#2F3B52'), 1.3, 3.8, 1);
      put(g, rbox(0.4, 0.25, 0.02, 0.02), mat('#F2729B', 0.5), 1.5, 4.0, 1);
      break;
    }
    default: put(g, rbox(0.8, 0.8, 0.8, 0.2), mat('#F2729B', 0.4), 0, 0.4, 0);
  }
  return { obj: g };
}

/** Things the games unlock in the village (see town/unlocks.ts). */
export function unlockModel(spawn: string): Decor | null {
  switch (spawn) {
    case 'balloon': { const b = balloon(); return { obj: b, anim: (_dt, t) => (b.children[0].position.y = 2.2 + Math.sin(t * 1.5) * 0.08) }; }
    case 'bunting': return { obj: bunting(6) };
    case 'tinkerbot_painter': return worker('#F2729B', 'paint');
    case 'tinkerbot_gardener': return worker('#7BC74D', 'water');
    case 'tinkerbot_baker': return worker('#FFD84D', 'bake');
    case 'windmill': { const w = windmill('#FFF8EC', '#3BA7E8'); w.group.scale.setScalar(1.3); return { obj: w.group, anim: (dt) => (w.rotor.rotation.z += dt * 0.8) }; }
    case 'workshop_clock': {
      const g = new THREE.Group();
      const face = put(g, cyl(0.8, 0.8, 0.12, 32), mat('#FFFFFF', 0.3), 0, 0, 0);
      face.rotation.x = Math.PI / 2;
      put(g, new THREE.TorusGeometry(0.8, 0.08, 8, 32), mat('#FFD84D', 0.25), 0, 0, 0.05);
      const hand = new THREE.Group(); hand.position.z = 0.1;
      put(hand, rbox(0.06, 0.6, 0.03, 0.01), mat('#23324A'), 0, 0.25, 0, false);
      g.add(hand);
      g.position.set(1.2, 4.8, 1.9);
      return { obj: g, anim: (_dt, t) => (hand.rotation.z = -t * 0.5) };
    }
    case 'bouncy_castle': {
      const g = new THREE.Group();
      put(g, rbox(3.4, 0.6, 3.4, 0.3), mat('#C4B5FD', 0.3), 0, 0.3, 0);
      for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) { put(g, cyl(0.35, 0.4, 2, 14), mat('#8B5CF6', 0.3), x, 1.2, z); put(g, sphere(0.42), mat('#FFD84D', 0.3), x, 2.3, z); }
      for (const [x, z, r] of [[0, -1.6, 0], [-1.6, 0, Math.PI / 2], [1.6, 0, Math.PI / 2]] as const) put(g, rbox(2.6, 1, 0.3, 0.15), mat('#A78BFA', 0.3), x, 1, z).rotation.y = r;
      const gl = baronGloop();
      gl.group.scale.setScalar(0.35);
      gl.group.position.set(0, 0.6, 0);
      g.add(gl.group);
      return { obj: g, anim: (_dt, t) => { gl.group.position.y = 0.6 + Math.abs(Math.sin(t * 3)) * 0.9; gl.crown.rotation.y = t; } };
    }
    default: return null;
  }
}

function worker(colour: string, job: 'paint' | 'water' | 'bake'): Decor {
  const g = new THREE.Group();
  const bot = robot(colour, 0.7);
  g.add(bot.group);
  if (job === 'paint') {
    for (let i = 0; i < 5; i++) put(g, rbox(0.14, 0.8, 0.1, 0.04), mat(i < 3 ? '#F2729B' : '#FFFFFF', 0.5), -1 + i * 0.5, 0.4, -0.7);
    put(g, rbox(2.6, 0.1, 0.06, 0.02), mat('#FFFFFF', 0.5), 0, 0.6, -0.7);
  } else if (job === 'water') {
    for (let i = 0; i < 6; i++) put(g, sphere(0.14, 10, 8), mat(['#F2729B', '#FFD84D', '#C9A7FF'][i % 3], 0.5), -0.9 + (i % 3) * 0.35, 0.2, -0.6 + Math.floor(i / 3) * 0.35);
  } else {
    put(g, rbox(1.6, 0.9, 0.8, 0.12), mat('#FFF8EC', 0.5), 0, 0.45, -0.8);
    for (let i = 0; i < 3; i++) put(g, sphere(0.16, 12, 8), mat('#D9A066', 0.5), -0.5 + i * 0.5, 1.0, -0.8);
    for (let i = 0; i < 6; i++) put(g, rbox(0.27, 0.12, 0.6, 0.04), mat(i % 2 ? '#FFD84D' : '#FFFFFF', 0.5), -0.68 + i * 0.27, 1.55, -0.65);
    for (const x of [-0.75, 0.75]) put(g, cyl(0.03, 0.03, 0.7, 6), mat('#A86B3C'), x, 1.2, -0.4);
  }
  return {
    obj: g,
    anim: (_dt, t) => {
      bot.arms[1].rotation.x = -1.2 + Math.sin(t * (job === 'paint' ? 6 : 3)) * 0.5;
      bot.body.position.y = Math.abs(Math.sin(t * 3)) * 0.04;
      bot.group.rotation.y = Math.PI + Math.sin(t * 0.5) * 0.3;
    },
  };
}
