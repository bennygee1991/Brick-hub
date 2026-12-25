/** Shop decorations and town-unlock models for the village. */
import * as THREE from 'three';
import { baronGloop, robot, windmill } from '../games/platformer/models';
import type { Profile } from '../core/types';
import { buildCar, character } from '../games/turbo/models';
import { turboSave } from '../games/turbo/progress';
import { buildVehicle, driverFor } from '../games/turbo/art/vehicles';
import { cachedTurboWallet } from '../games/turbo/economy/bank';
import type { CarConfig } from '../games/turbo/car';
import { balloon, bunting, tree } from './props';
import { buildShip } from '../games/comet/ship';
import { cometSave } from '../games/comet/progress';
import { cachedCometWallet } from '../games/comet/economy/bank';
import { magpie } from '../games/comet/models';
import { bramble, mrsTeacup, prop } from '../games/tower/models';
import { PAL } from '../core/palette';
import { bouncyCap, pebblingModel, warmPool } from '../games/hollow/models';
import { latestBuild } from '../games/blocks/save';
import { BLOCKS } from '../games/blocks/world';
import { windowColours } from '../games/dream/house';
import { cone, cyl, mat, put, rbox, sphere } from './toy';

/** How long the parked Turbo Town car is, whichever one they drive. */
const PARKED_LENGTH = 2.3;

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
    // From the Learning Arcade's Prize Counter
    case 'sweet-bench': {
      put(g, rbox(2, 0.14, 0.7, 0.06), mat(PAL.oak, 0.6), 0, 0.55, 0);
      for (const [x, lid] of [[-0.62, PAL.red], [0.62, PAL.blue]] as const) {
        put(g, cyl(0.26, 0.26, 0.5, 20), mat(PAL.ink), x, 0.25, 0);
        for (let i = 0; i < 9; i++) put(g, sphere(0.1, 10, 8), mat(RAINBOW[(i + (x > 0 ? 2 : 0)) % 6], 0.3), x + Math.cos(i * 2.4) * 0.13, 0.74 + Math.floor(i / 3) * 0.17, -0.2 + Math.sin(i * 2.4) * 0.09);
        put(g, cyl(0.29, 0.29, 0.62, 20), new THREE.MeshStandardMaterial({ color: PAL.glass, transparent: true, opacity: 0.35, roughness: 0.08 }), x, 0.93, -0.2, false);
        put(g, cyl(0.31, 0.31, 0.12, 20), mat(lid, 0.4), x, 1.29, -0.2);
      }
      break;
    }
    case 'penny-statue': {
      put(g, rbox(1.3, 0.5, 1, 0.1), mat(PAL.stone, 0.7), 0, 0.25, 0);
      const penny = new THREE.Group();
      penny.position.y = 1.35;
      put(penny, cyl(0.78, 0.78, 0.26, 36), mat(PAL.orange, 0.35), 0, 0, 0).rotation.x = Math.PI / 2;
      put(penny, cyl(0.7, 0.7, 0.3, 36), mat(PAL.yellow, 0.3), 0, 0, 0).rotation.x = Math.PI / 2;
      for (const k of [-1, 1]) { put(penny, sphere(0.12, 12, 10), mat(PAL.white, 0.3), k * 0.22, 0.12, 0.13).scale.z = 0.5; put(penny, sphere(0.065, 10, 8), mat(PAL.ink, 0.3), k * 0.21, 0.11, 0.19); put(penny, cyl(0.07, 0.07, 0.3, 10), mat(PAL.orange), k * 0.25, -0.75, 0); }
      put(penny, new THREE.TorusGeometry(0.2, 0.03, 8, 16, Math.PI), mat(PAL.ink), 0, -0.13, 0.16).rotation.z = Math.PI;
      put(penny, cyl(0.3, 0.3, 0.32, 20), mat(PAL.plum, 0.5), 0.06, 0.86, 0).rotation.z = -0.12;
      put(penny, cyl(0.36, 0.36, 0.07, 20), mat(PAL.butter, 0.5), 0.05, 0.7, 0.03).rotation.z = -0.12;
      g.add(penny);
      return { obj: g, anim: (_dt, t) => { penny.rotation.y = Math.sin(t * 0.5) * 0.35; } };
    }
    case 'duck-pond': {
      put(g, new THREE.TorusGeometry(1.15, 0.17, 10, 32), mat(PAL.stone, 0.8), 0, 0.1, 0).rotation.x = Math.PI / 2;
      put(g, cyl(1.15, 1.15, 0.1, 32), new THREE.MeshStandardMaterial({ color: PAL.sky, roughness: 0.08 }), 0, 0.07, 0, false);
      const ducks = [PAL.red, PAL.blue, PAL.pink].map((hat) => {
        const d = new THREE.Group();
        put(d, sphere(0.2, 14, 12), mat(PAL.yellow, 0.4), 0, 0.12, 0).scale.set(0.9, 0.75, 1.2);
        put(d, sphere(0.13, 12, 10), mat(PAL.yellow, 0.4), 0, 0.37, 0.12);
        put(d, cone(0.05, 0.12, 10), mat(PAL.orange), 0, 0.35, 0.28).rotation.x = Math.PI / 2;
        for (const k of [-1, 1]) put(d, sphere(0.022, 8, 6), mat(PAL.ink), k * 0.06, 0.41, 0.23, false);
        put(d, cyl(0.085, 0.1, 0.1, 14), mat(hat), 0, 0.51, 0.1);
        g.add(d); return d;
      });
      return { obj: g, anim: (_dt, t) => ducks.forEach((d, i) => { const a = t * 0.35 + (i / 3) * Math.PI * 2; d.position.set(Math.cos(a) * 0.68, 0.12 + Math.sin(t * 2 + i) * 0.02, Math.sin(a) * 0.68); d.rotation.y = -a; }) };
    }
    case 'bulb-arch': {
      const arc = put(g, new THREE.TorusGeometry(1.35, 0.14, 10, 36, Math.PI), mat(PAL.plum, 0.5), 0, 1.1, 0);
      arc.castShadow = true;
      for (const k of [-1, 1]) { put(g, cyl(0.14, 0.16, 1.1, 14), mat(PAL.plum, 0.5), k * 1.35, 0.55, 0); put(g, cyl(0.26, 0.3, 0.14, 18), mat(PAL.oak, 0.6), k * 1.35, 0.07, 0); }
      const lamps = Array.from({ length: 11 }, (_, i) => { const a = ((i + 0.5) / 11) * Math.PI; return put(g, sphere(0.1, 12, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? PAL.butter : PAL.yellow, emissive: PAL.yellow, emissiveIntensity: 0.4 }), Math.cos(a) * 1.35, 1.1 + Math.sin(a) * 1.35, 0.16, false); });
      return { obj: g, anim: (_dt, t) => lamps.forEach((l, i) => { (l.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 + 0.4 * Math.sin(t * 2.4 - i * 0.6); }) };
    }
    default: put(g, rbox(0.8, 0.8, 0.8, 0.2), mat('#F2729B', 0.4), 0, 0.4, 0);
  }
  return { obj: g };
}

/** Things the games unlock in the village (see town/unlocks.ts). */
export function unlockModel(spawn: string, player?: Profile): Decor | null {
  switch (spawn) {
    case 'player_car': {
      if (!player) return null;
      // The car they drive in Turbo Town now, from the last copy of their wallet on this tablet
      const w = cachedTurboWallet(player.id), id = w?.current;
      if (w && id && w.cars[id]) {
        const own = w.cars[id], g = new THREE.Group();
        const now = buildVehicle(id, own.c1, own.c2, driverFor(player, id, own));
        now.scale.setScalar(PARKED_LENGTH / new THREE.Box3().setFromObject(now).getSize(new THREE.Vector3()).z);
        g.add(now);
        return { obj: g };
      }
      const car = buildCar(turboSave(player).car, { animal: player.animal, colour: player.colour });
      car.group.rotation.y = 0;
      return { obj: car.group, anim: (dt, t) => car.update(dt, 0, Math.sin(t * 0.7) * 0.4, false, t) };
    }
    case 'track_loop': return trackLoop();
    case 'rival_car_1': return rivalCar(0);
    case 'rival_car_2': return rivalCar(1);
    case 'rival_car_3': return rivalCar(2);
    case 'trophy_statue': {
      const g = new THREE.Group();
      put(g, rbox(1.6, 1, 1.6, 0.15), mat('#FBFBF8', 0.5), 0, 0.5, 0);
      const cup = new THREE.Group();
      const gold = new THREE.MeshStandardMaterial({ color: '#FFC93C', roughness: 0.2, metalness: 0.8 });
      put(cup, new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.5, 0.12], [0.18, 0.25], [0.14, 0.6], [0.6, 1.0], [0.7, 1.7], [0, 1.7]].map(([x, y]) => new THREE.Vector2(x, y)), 24), gold, 0, 0, 0);
      for (const sx of [-1, 1]) put(cup, new THREE.TorusGeometry(0.28, 0.07, 8, 16, Math.PI), gold, 0.68 * sx, 1.35, 0).rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      cup.position.y = 1;
      g.add(cup);
      return { obj: g, anim: (_dt, t) => { cup.rotation.y = t * 0.8; } };
    }
    case 'sky_moon_1': return skyMoon('#FF8FAB', -21, 1, 0, 2.6);
    case 'sky_moon_2': return skyMoon('#6BAA5A', 8, 3.5, -3, 2);
    case 'sky_moon_3': return skyMoon('#4CC9F0', 25, 0.5, 1, 2.8);
    case 'post_rockets': return postRockets();
    case 'player_ship': {
      if (!player) return null;
      const save = cometSave(player);
      // The ship they fly now, from the last copy of their Comet wallet on this tablet
      const w = cachedCometWallet(player.id);
      const ship = buildShip(save.ship, { animal: player.animal, colour: player.colour }, w.ships[w.active] ?? save.upgrades, w.active);
      ship.flame.visible = false;
      ship.shield.visible = false;
      const g = new THREE.Group();
      ship.group.rotation.x = -Math.PI / 2;
      ship.group.scale.setScalar(0.85);
      ship.group.position.y = 1.75;
      g.add(ship.group);
      return { obj: g, anim: (dt, t) => { ship.update(dt, t, 0, false, 0); g.position.y = Math.max(0, Math.sin(t * 0.7)) * 0.05; } };
    }
    case 'magpie_nest': return magpieNest();
    case 'doughnut_stall': return doughnutStall();
    case 'lanterns_1': return lanternStrings([-5, 5]);
    case 'lanterns_2': return lanternStrings([-18, 18]);
    case 'teacup_stall': return towerStall('teacup');
    case 'bramble_stall': return towerStall('bramble');
    case 'tower_glow': return towerGlow();
    case 'pebbling_garden': return pebblingGarden(player);
    case 'fountain_crystals': return fountainCrystals();
    case 'hillside_glow': return hillsideGlow();
    case 'harvest_festival': return harvestFestival();
    case 'bouncy_mushroom': return bouncyMushroom();
    case 'steamy_pool': return steamyPool();
    case 'hill_crystal': return hillCrystal();
    case 'quarry_build': return quarryBuild(player);
    case 'gem_heap': return gemHeap();
    case 'cottage_windows': return cottageWindows(player);
    case 'window_boxes': return windowBoxes(player);
    case 'paper_tree': return paperTree();
    case 'pond_goslings': return pondGoslings();
    case 'park_kites': return parkKites();
    case 'beehive': return beehive();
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

// ---------------------------------------------------------------- Turbo Town in the village

/** The race track loop round the edge of the village: a rounded rectangle, u from 0 to 1. */
export function loopPoint(u: number): [number, number] {
  const hx = 43.5, z0 = -52.5, z1 = 43.5, r = 7;
  const w = hx * 2 - 2 * r, hgt = z1 - z0 - 2 * r, arc = (Math.PI / 2) * r;
  const corner = (cx: number, cz: number, a0: number) => (k: number): [number, number] => [cx + Math.cos(a0 + k / r) * r, cz + Math.sin(a0 + k / r) * r];
  const segs: [number, (k: number) => [number, number]][] = [
    [w, (k) => [-hx + r + k, z0]],
    [arc, corner(hx - r, z0 + r, -Math.PI / 2)],
    [hgt, (k) => [hx, z0 + r + k]],
    [arc, corner(hx - r, z1 - r, 0)],
    [w, (k) => [hx - r - k, z1]],
    [arc, corner(-hx + r, z1 - r, Math.PI / 2)],
    [hgt, (k) => [-hx, z1 - r - k]],
    [arc, corner(-hx + r, z0 + r, Math.PI)],
  ];
  let d = ((u % 1) + 1) % 1 * (2 * w + 2 * hgt + 4 * arc);
  for (const [len, f] of segs) { if (d <= len) return f(d); d -= len; }
  return segs[0][1](0);
}

function trackLoop(): Decor {
  const g = new THREE.Group();
  // A grass skirt round the village table for the track to sit on
  put(g, rbox(96, 2.6, 104, 1, 3), mat('#86C95E', 0.9), 0, -1.48, -4.5, false).receiveShadow = true;
  put(g, rbox(96.4, 2, 104.4, 1, 3), mat('#C98F5E', 0.9), 0, -2.0, -4.5, false);
  const n = 300;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { const [x, z] = loopPoint(i / n); pts.push(new THREE.Vector3(x, -0.12, z)); }
  const road = new THREE.MeshStandardMaterial({ color: '#3A4052', roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
  const kerbA = mat('#E8443A', 0.6), kerbB = mat('#FBFBF8', 0.6);
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const len = a.distanceTo(b), ang = Math.atan2(b.x - a.x, b.z - a.z);
    const seg = put(g, rbox(3, 0.04, len + 0.05, 0.01, 1), road, (a.x + b.x) / 2, -0.15, (a.z + b.z) / 2, false);
    seg.rotation.y = ang;
    for (const s of [-1, 1]) {
      const k = put(g, rbox(0.3, 0.08, len + 0.05, 0.02, 1), i % 2 ? kerbA : kerbB, (a.x + b.x) / 2 + Math.cos(ang) * 1.65 * s, -0.12, (a.z + b.z) / 2 - Math.sin(ang) * 1.45 * s, false);
      k.rotation.y = ang;
    }
  }
  // Chequered start line
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) put(g, rbox(0.5, 0.06, 0.5, 0.01, 1), mat((i + j) % 2 ? '#1F2430' : '#FBFBF8', 0.5), -0.25 + j * 0.5, -0.1, -52.5 - 1.25 + i * 0.5, false);
  return { obj: g };
}

const RIVALS: { cfg: CarConfig; who: 'zebra' | 'toad' | 'rhino' }[] = [
  { who: 'zebra', cfg: { colour: '#FBFBF8', body: 'racer', spoiler: 'wing', engine: 'rocket', wheels: 'road', sticker: 'bolt', number: 1, horn: 'toot' } },
  { who: 'toad', cfg: { colour: '#8AC926', body: 'buggy', spoiler: 'small', engine: 'zippy', wheels: 'snow', sticker: 'flower', number: 8, horn: 'quack' } },
  { who: 'rhino', cfg: { colour: '#94A3B8', body: 'muscle', spoiler: 'big', engine: 'turbo', wheels: 'mud', sticker: 'flame', number: 4, horn: 'honk' } },
];
export { RIVALS as VILLAGE_RIVALS };

function rivalCar(i: number): Decor {
  const r = RIVALS[i];
  const car = buildCar(r.cfg, { character: r.who });
  car.group.scale.setScalar(0.62);
  const speed = 0.018 + i * 0.003;
  let u = i / 3;
  return {
    obj: car.group,
    anim: (dt, t) => {
      u += dt * speed;
      const [x, z] = loopPoint(u), [x2, z2] = loopPoint(u + 0.002);
      car.group.position.set(x, -0.13, z);
      car.group.rotation.y = Math.atan2(x2 - x, z2 - z);
      car.update(dt, 8, 0, false, t);
    },
  };
}

function doughnutStall(): Decor {
  const g = new THREE.Group();
  put(g, rbox(2.6, 1, 1, 0.15), mat('#FFE0EC', 0.5), 0, 0.5, 0);
  for (let i = 0; i < 6; i++) put(g, rbox(0.43, 0.1, 1.2, 0.04), mat(i % 2 ? '#F2729B' : '#FBFBF8', 0.5), -1.08 + i * 0.43, 2.15, 0.15);
  for (const x of [-1.2, 1.2]) put(g, cyl(0.05, 0.05, 1.2, 6), mat('#A86B3C'), x, 1.55, 0.4);
  for (let i = 0; i < 4; i++) {
    const d = put(g, new THREE.TorusGeometry(0.16, 0.08, 8, 16), mat(['#F2729B', '#E8B26A', '#8B5CF6', '#FFC93C'][i], 0.4), -0.75 + i * 0.5, 1.08, 0.2);
    d.rotation.x = Math.PI / 2;
  }
  const crew: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) { const r = character('raccoon'); r.scale.setScalar(0.7); r.position.set(-0.8 + i * 0.8, 0.3, -0.75); g.add(r); crew.push(r); }
  return { obj: g, anim: (_dt, t) => crew.forEach((c, i) => { c.position.y = 0.3 + Math.abs(Math.sin(t * 3 + i)) * 0.15; }) };
}

/** Strings of paper lanterns along both sides of the high street, one set for each new floor of the tower. */
function lanternStrings(xs: number[]): Decor {
  const g = new THREE.Group();
  const cols = ['#F28C28', '#F2C14E', '#F2729B', '#6C9BD2', '#B48CF2'];
  const paper = cols.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, roughness: 0.8 }));
  const pole = mat('#5B3A24', 0.6);
  const cap = mat('#2B1E3F', 0.5);
  const bobs: THREE.Object3D[] = [];
  const half = 3.6;
  for (const x of xs) for (const z of [-3.9, 3.9]) {
    for (const px of [x - half, x + half]) put(g, cyl(0.06, 0.08, 3.2, 8), pole, px, 1.6, z);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x - half, 3.15, z), new THREE.Vector3(x, 2.2, z), new THREE.Vector3(x + half, 3.15, z));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.025, 4), cap));
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6;
      const at = curve.getPoint(t);
      const l = new THREE.Group(); l.position.copy(at); g.add(l);
      put(l, sphere(0.24, 14, 10), paper[(i + Math.round(x) + (z > 0 ? 2 : 0)) % paper.length], 0, -0.3, 0).scale.y = 1.25;
      put(l, cyl(0.11, 0.11, 0.07, 10), cap, 0, -0.03, 0, false);
      bobs.push(l);
    }
  }
  return { obj: g, anim: (_dt, t) => bobs.forEach((b, i) => (b.rotation.z = Math.sin(t * 1.4 + i) * 0.12)) };
}

/** Mrs Teacup's tea stall and Bramble's little forge, open once a tower boss is beaten. */
function towerStall(who: 'teacup' | 'bramble'): Decor {
  const g = new THREE.Group();
  const stripe = who === 'teacup' ? '#9ED0F0' : '#F28C28';
  put(g, rbox(2.6, 1, 1, 0.15), mat(who === 'teacup' ? '#FDF3E1' : '#8A5C3A', 0.5), 0, 0.5, 0);
  for (let i = 0; i < 6; i++) put(g, rbox(0.43, 0.1, 1.2, 0.04), mat(i % 2 ? stripe : '#FBFBF8', 0.5), -1.08 + i * 0.43, 2.15, 0.15);
  for (const x of [-1.2, 1.2]) put(g, cyl(0.05, 0.05, 1.2, 6), mat('#A86B3C'), x, 1.55, 0.4);
  let friend: THREE.Object3D;
  if (who === 'teacup') {
    for (let i = 0; i < 4; i++) put(g, cyl(0.12, 0.09, 0.16, 12), mat(['#9ED0F0', '#F2729B', '#FFC93C', '#B48CF2'][i], 0.3), -0.9 + i * 0.35, 1.08, 0.25);
    put(g, sphere(0.22, 14, 10), mat('#E5484D', 0.35), 0.8, 1.2, 0.1);
    friend = mrsTeacup(); friend.scale.setScalar(0.75); friend.position.set(0, 0.2, -0.85);
  } else {
    const anvil = prop('anvil', 'camp'); anvil.scale.setScalar(0.6); anvil.position.set(0.6, 1.0, 0.1); g.add(anvil);
    put(g, sphere(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: '#FFB347', emissive: '#FF8A3D', emissiveIntensity: 1.2 }), -0.7, 1.15, 0.1);
    friend = bramble(); friend.scale.setScalar(0.9); friend.position.set(0, 0.3, -0.75);
  }
  g.add(friend);
  const hammer = friend.getObjectByName('hammer');
  return { obj: g, anim: (_dt, t) => { friend.position.y = 0.25 + Math.abs(Math.sin(t * 2)) * 0.08; if (hammer) hammer.rotation.z = Math.max(0, Math.sin(t * 3)) * -1.2; } };
}

/** The Great Lantern relit at the top of the Crooked Tower: a warm lighthouse beam at night. */
function towerGlow(): Decor {
  const g = new THREE.Group();
  g.position.set(0.18, 10.5, 0);
  const iron = mat('#2B1E3F', 0.4);
  put(g, cyl(0.42, 0.5, 0.16, 6), iron, 0, 0, 0);
  put(g, cyl(0.36, 0.36, 0.7, 6), new THREE.MeshStandardMaterial({ color: '#FFF3C4', emissive: '#FFB347', emissiveIntensity: 1.6, roughness: 0.3 }), 0, 0.45, 0);
  put(g, cone(0.55, 0.45, 6), iron, 0, 1.0, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#FFE3A8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beams = new THREE.Group(); beams.position.y = 0.45; g.add(beams);
  for (const s of [-1, 1]) {
    const geo = new THREE.ConeGeometry(1.7, 18, 24, 1, true);
    geo.translate(0, -9, 0);
    const b = new THREE.Mesh(geo, beamMat);
    b.rotation.z = s * Math.PI / 2;
    beams.add(b);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#FFC46B', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: haloTex() }));
  halo.scale.setScalar(5); halo.position.y = 0.45; g.add(halo);
  g.userData.nightMats = [[beamMat, 0.12], [halo.material, 0.9]];
  return { obj: g, anim: (_dt, t) => { beams.rotation.y = t * 0.6; } };
}

let halo: THREE.Texture | null = null;
function haloTex(): THREE.Texture {
  if (halo) return halo;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!; const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,220,140,1)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  halo = new THREE.CanvasTexture(c);
  return halo;
}

/** A visited planet hanging in the sky, brightest at night. */
function skyMoon(colour: string, x: number, y: number, z: number, r: number): Decor {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.6 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), m);
  ball.position.set(x, y, z);
  g.add(ball);
  // A pale band and a soft halo so it reads as a toy planet
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.45, r * 0.08, 6, 40), new THREE.MeshBasicMaterial({ color: '#FFF6D5', transparent: true, opacity: 0.5 }));
  band.rotation.x = Math.PI / 2 - 0.35;
  ball.add(band);
  g.userData.skyMats = [m, band.material];
  return { obj: g, anim: (_dt, t) => { ball.position.y = y + Math.sin(t * 0.3 + x) * 0.4; ball.rotation.y = t * 0.2; } };
}

/** Little post rockets looping over the village. */
function postRockets(): Decor {
  const g = new THREE.Group();
  const rockets: THREE.Group[] = [];
  const cols = ['#E8443A', '#FFB84D', '#5EE0C8'];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Group();
    const body = new THREE.Group();
    put(body, cyl(0.35, 0.4, 1.4, 16), mat('#FBFBF8', 0.35), 0, 0, 0);
    put(body, cone(0.35, 0.6, 16), mat(cols[i], 0.35), 0, 1, 0);
    put(body, rbox(0.5, 0.36, 0.06, 0.04), mat('#D9A066', 0.6), 0, 0.1, 0.38);
    for (let k = 0; k < 3; k++) { const f = put(body, rbox(0.08, 0.5, 0.4, 0.03), mat(cols[i], 0.4), 0, -0.6, 0); const a = (k / 3) * Math.PI * 2; f.position.set(Math.cos(a) * 0.38, -0.6, Math.sin(a) * 0.38); f.rotation.y = -a; }
    const flame = put(body, cone(0.22, 0.6, 12), new THREE.MeshBasicMaterial({ color: '#FFB84D' }), 0, -1.05, 0, false);
    flame.rotation.x = Math.PI;
    body.rotation.z = -Math.PI / 2; // nose along +x, the way it flies
    r.add(body);
    g.add(r);
    rockets.push(r);
  }
  return {
    obj: g,
    anim: (_dt, t) => rockets.forEach((r, i) => {
      const a = t * 0.25 + (i * Math.PI * 2) / 3;
      const R = 34 + i * 4;
      r.position.set(Math.cos(a) * R * 0.8, Math.sin(t * 0.8 + i) * 1.2, 25 + Math.sin(a) * R * 0.5);
      r.rotation.y = -a - Math.PI / 2;
      (r.children[0].children[r.children[0].children.length - 1] as THREE.Mesh).scale.y = 1 + Math.sin(t * 20 + i) * 0.25;
    }),
  };
}

/** Captain Glint's gang, nesting on the Town Hall roof. */
function magpieNest(): Decor {
  const g = new THREE.Group();
  const twig = mat('#8A5A34', 0.9);
  put(g, new THREE.TorusGeometry(0.95, 0.32, 10, 24), twig, 0, 0.3, 0).rotation.x = Math.PI / 2;
  put(g, cyl(0.9, 0.7, 0.3, 20), mat('#A86B3C', 0.9), 0, 0.15, 0);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const s = put(g, cyl(0.04, 0.04, 1.1, 5), twig, Math.cos(a) * 1.05, 0.4, Math.sin(a) * 1.05, false); s.rotation.set(0.6, a, 1.1); }
  // Shiny treasures they collected
  put(g, sphere(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: '#FFC93C', roughness: 0.15, metalness: 0.9 }), 0.3, 0.5, 0.2);
  put(g, sphere(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.1, metalness: 0.9 }), -0.25, 0.48, 0.3);
  const birds = [magpie(true), magpie(), magpie()];
  const seats: [number, number, number][] = [[0, 0.75, 0], [1.25, 0.6, 0.4], [-1.25, 0.6, 0.4]];
  birds.forEach((b, i) => { b.scale.setScalar(0.7); b.position.set(...seats[i]); b.rotation.y = i === 0 ? 0 : i === 1 ? 0.6 : -0.6; g.add(b); });
  return {
    obj: g,
    anim: (_dt, t) => birds.forEach((b, i) => {
      // Every few seconds one of them has a little flap
      const k = (t * 0.5 + i * 0.7) % 3;
      if (k < 0.4) (b.userData.flap as (t: number) => void)(t); else b.children.forEach((c) => { if (c instanceof THREE.Group && c !== b.children[2]) c.rotation.z *= 0.9; });
      b.position.y = seats[i][1] + (k < 0.4 ? Math.sin(k / 0.4 * Math.PI) * 0.25 : 0);
    }),
  };
}

// ---------------------------------------------------------------- Pebble Hollow

const HATS = ['#7BAE4E', '#E6A0C4', '#C9A86A', '#E8A33D', '#6C9BD2', '#B48CF2'];
/** Pebblings potter about the garden by the Burrow Door: one for every five in the Hollow. */
function pebblingGarden(player?: Profile): Decor {
  const g = new THREE.Group();
  const raw = player?.games.hollow as { pebblings?: { hat?: string }[] } | undefined;
  const size = raw?.pebblings?.length ?? 5;
  const n = Math.max(1, Math.min(6, Math.floor(size / 5)));
  // A little vegetable patch and a fence
  put(g, rbox(3.2, 0.12, 1.6, 0.05), mat('#8C5A3C', 0.95), 0, 0.06, -0.3);
  for (let i = 0; i < 6; i++) put(g, sphere(0.2, 10, 8), mat(i % 2 ? '#5DB143' : '#7BAE4E', 0.9), -1.2 + i * 0.48, 0.25, -0.5);
  for (let i = 0; i < 5; i++) put(g, rbox(0.1, 0.5, 0.1, 0.03), mat('#B98552', 0.85), -1.6 + i * 0.8, 0.25, -1.2);
  put(g, rbox(3.3, 0.08, 0.06, 0.02), mat('#B98552', 0.85), 0, 0.4, -1.2);
  const pebs = Array.from({ length: n }, (_, i) => {
    const m = pebblingModel(raw?.pebblings?.[i]?.hat ?? HATS[i % HATS.length], 1.2);
    m.group.position.set(-1.2 + i * 0.5, 0, 0.5 + (i % 2) * 0.4);
    g.add(m.group);
    return m;
  });
  return {
    obj: g,
    anim: (dt, t) => pebs.forEach((m, i) => {
      const walking = Math.sin(t * 0.5 + i * 1.7) > 0.3;
      if (walking) m.group.position.x = -1.2 + i * 0.5 + Math.sin(t * 0.4 + i) * 0.3;
      m.update(dt, t, { walking, working: !walking && i % 2 === 0, asleep: false, feeling: 'happy', face: Math.cos(t * 0.4 + i) > 0 ? 1 : -1 });
    }),
  };
}

/** Purple crystals from the Crystal Caves, glinting in the fountain bowl. */
function fountainCrystals(): Decor {
  const outer = new THREE.Group();
  const g = new THREE.Group();
  g.scale.setScalar(1.4); // the village fountain is drawn 1.4 times its model size
  outer.add(g);
  const m = new THREE.MeshStandardMaterial({ color: '#C9A7FF', emissive: '#8E5BD0', emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.1 });
  const bits: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const c = put(g, new THREE.OctahedronGeometry(0.22 + (i % 3) * 0.06, 0), m, Math.cos(a) * 1.55, 0.75, Math.sin(a) * 1.55);
    c.scale.y = 1.8;
    c.rotation.z = Math.cos(a) * 0.3;
    bits.push(c);
  }
  return { obj: outer, anim: (_dt, t) => { m.emissiveIntensity = 0.5 + Math.sin(t * 2) * 0.25; bits.forEach((b, i) => (b.rotation.y = t * 0.5 + i)); } };
}

/** The Deep Glow: the burrow's hill sparkles with glowworm light at night. */
function hillsideGlow(): Decor {
  const g = new THREE.Group();
  const pts: number[] = [];
  // On the skin of the burrow's grassy hill (radius 3.6, squashed to 0.75 high)
  for (let i = 0; i < 80; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.9);
    pts.push(Math.sin(ph) * Math.cos(th) * 3.75, Math.cos(ph) * 3.6 * 0.75 + 0.15, Math.sin(ph) * Math.sin(th) * 3.75 - 0.6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const pm = new THREE.PointsMaterial({ color: '#C8FFB0', size: 0.34, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: haloTex() });
  const p = new THREE.Points(geo, pm);
  g.add(p);
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#9FE8FF', emissive: '#4CC9F0', emissiveIntensity: 0.9, roughness: 0.25 });
  put(g, new THREE.DodecahedronGeometry(0.35, 1), stoneMat, 2.6, 0.35, 2.2).scale.y = 1.2;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#7FDBFF', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, map: haloTex() }));
  halo.scale.setScalar(8); halo.position.set(0, 3.2, -0.6);
  g.add(halo);
  g.userData.nightMats = [[pm, 1], [halo.material, 0.45]];
  return { obj: g, anim: (_dt, t) => { pm.size = 0.46 + Math.sin(t * 3) * 0.1; } };
}

/** The Harvest Festival: a snack table, bunting and paper lanterns by the burrow. */
function harvestFestival(): Decor {
  const g = new THREE.Group();
  put(g, rbox(2.4, 0.12, 1.1, 0.05), mat('#B98552', 0.85), 0, 0.8, 0);
  for (const x of [-1, 1]) for (const z of [-0.4, 0.4]) put(g, cyl(0.05, 0.05, 0.8, 8), mat('#7A5233', 0.85), x, 0.4, z);
  put(g, rbox(2.5, 0.04, 1.2, 0.02), mat('#FAF6EC', 0.9), 0, 0.88, 0);
  const snacks = ['#E5484D', '#8E5BD0', '#E8A33D', '#7BAE4E', '#E6A0C4'];
  for (let i = 0; i < 8; i++) put(g, sphere(0.13, 10, 8), mat(snacks[i % snacks.length], 0.5), -0.9 + i * 0.26, 0.98, (i % 2) * 0.3 - 0.15);
  put(g, cyl(0.28, 0.2, 0.3, 14), mat('#E8A33D', 0.7), 0.7, 1.05, -0.2);
  for (const x of [-1.4, 1.4]) put(g, cyl(0.05, 0.05, 2.2, 8), mat('#7A5233', 0.85), x, 1.1, -0.6);
  const flags = bunting(2.8);
  flags.position.set(0, 2.1, -0.6);
  g.add(flags);
  const lamps: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.MeshStandardMaterial({ color: ['#F2C14E', '#E6A0C4', '#7BAE4E'][i], emissive: ['#E8A33D', '#F2729B', '#5DB143'][i], emissiveIntensity: 0.6, roughness: 0.4 });
    lamps.push(m);
    put(g, sphere(0.17, 12, 10), m, -0.8 + i * 0.8, 1.75, -0.6).scale.y = 1.2;
  }
  return { obj: g, anim: (_dt, t) => lamps.forEach((m, i) => (m.emissiveIntensity = 0.5 + Math.sin(t * 2 + i) * 0.3)) };
}

/** A giant bouncy cap by the burrow, with a small friend. It wobbles now and then. */
function bouncyMushroom(): Decor {
  const g = new THREE.Group();
  const big = bouncyCap(), small = bouncyCap(PAL.orange);
  big.scale.setScalar(2.6);
  small.scale.setScalar(1.2); small.position.set(1.25, 0, 0.7);
  g.add(big, small);
  return { obj: g, anim: (_dt, t) => { for (const [m, off] of [[big, 0], [small, 1.6]] as const) { const j = (t + off) % 5, k = j < 1 ? 1 - Math.sin(j * Math.PI * 3) * 0.14 * (1 - j) : 1; (m.userData.cap as THREE.Object3D).scale.set(1 + (1 - k) * 0.5, k, 1 + (1 - k) * 0.5); } } };
}

/** Lumen's light: a big golden crystal on top of the burrow hill, brighter at night. */
function hillCrystal(): Decor {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: PAL.butter, emissive: PAL.orange, emissiveIntensity: 0.35, roughness: 0.2, flatShading: true });
  for (const [x, z, h, r, tilt] of [[0, 0, 1.5, 0.42, 0], [-0.55, 0.1, 0.8, 0.24, 0.35], [0.55, 0.05, 0.95, 0.26, -0.32], [0.1, 0.5, 0.55, 0.2, 0.1]]) {
    const c = new THREE.Group();
    put(c, new THREE.CylinderGeometry(r, r * 0.8, h, 6), m, 0, h / 2, 0); put(c, new THREE.ConeGeometry(r, r * 1.6, 6), m, 0, h + r * 0.8, 0);
    c.position.set(x - 1.5, 1.75, z + 1.1); c.rotation.z = tilt; g.add(c);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: PAL.butter, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: haloTex() }));
  halo.scale.setScalar(6); halo.position.set(-1.5, 2.8, 1);
  g.add(halo);
  g.userData.nightMats = [[halo.material, 0.55]];
  return { obj: g, anim: (_dt, t) => { m.emissiveIntensity = 0.4 + Math.sin(t * 1.6) * 0.15; } };
}

/** A steamy pool with two Pebblings having a soak. */
function steamyPool(): Decor {
  const g = new THREE.Group();
  const pool = warmPool();
  pool.scale.setScalar(1.7); pool.position.x = -0.85;
  g.add(pool);
  for (const [x, hat] of [[-0.7, PAL.sky], [0.6, PAL.pink]] as const) { const p = pebblingModel(hat, 1.5); p.group.position.set(x, 0.22, 0.15); g.add(p.group); }
  const steam = pool.userData.steam as THREE.Mesh[];
  return { obj: g, anim: (_dt, t) => steam.forEach((m, i) => { const j = (t * 0.25 + i * 0.27) % 1; m.position.y = 0.3 + j * 0.7; (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(j * Math.PI) * 0.45; }) };
}

// ---------------------------------------------------------------- Block Builder and Dream House

/** A tiny copy of the child's latest Block Builder snap, on a plinth in the quarry yard. */
function quarryBuild(player?: Profile): Decor {
  const g = new THREE.Group();
  const snap = latestBuild(player);
  // Big enough to see from the village camera, never wider than the plinth
  const S = snap ? Math.min(0.34, 3.0 / snap.w) : 0.2;
  put(g, rbox(3.2, 0.24, 0.9, 0.08), mat('#66768D', 0.5), 0, 0.12, 0);
  if (snap) {
    const n = snap.cells.replace(/\./g, '').length;
    const im = new THREE.InstancedMesh(rbox(S * 0.94, S * 0.94, S * 0.94, 0.025, 2), new THREE.MeshStandardMaterial({ roughness: 0.4 }), Math.max(1, n));
    const dummy = new THREE.Object3D();
    let i = 0;
    for (let y = 0; y < snap.h; y++) for (let x = 0; x < snap.w; x++) {
      const ch = snap.cells[y * snap.w + x];
      if (!ch || ch === '.') continue;
      const def = BLOCKS[ch.charCodeAt(0) - 65];
      if (!def) continue;
      dummy.position.set((x - (snap.w - 1) / 2) * S, 0.24 + S / 2 + y * S, 0);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, new THREE.Color(def.colour));
      i++;
    }
    im.count = i;
    im.castShadow = true;
    g.add(im);
  }
  // On the yard side the village camera looks at (the quarry's back faces the camera)
  g.position.set(-1.0, 0, -2.7);
  g.rotation.y = Math.PI;
  return { obj: g };
}

function gemHeap(): Decor {
  const g = new THREE.Group();
  const gem = new THREE.OctahedronGeometry(0.16);
  const cols = ['#FF6FB5', '#7DD3FC', '#C9A7FF', '#FFD84D'];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 0.1 + (i % 5) * 0.09;
    const m = put(g, gem, mat(cols[i % 4], 0.1, cols[i % 4]), Math.cos(a) * r, 0.14 + (i < 5 ? 0.2 : 0) + (i < 2 ? 0.18 : 0), Math.sin(a) * r * 0.7);
    m.rotation.set(i, i * 0.7, 0);
  }
  g.position.set(1.4, 0, -2.6);
  return { obj: g, anim: (_dt, t) => { g.children.forEach((c, i) => (c.rotation.y = t * 0.6 + i)); } };
}

const COTTAGE_PANES: [number, number, number, number][] = [[0, 3.25, 1.96, 0.34], [1.4, 1.5, 1.81, 0.78], [-1.4, 1.5, 1.81, 0.78]];

/** The Dream Cottage's windows tinted with the rooms' wall colours (bedroom upstairs, kitchen, living room). */
function cottageWindows(player?: Profile): Decor {
  const g = new THREE.Group();
  const cols = windowColours(player);
  const night: [THREE.Material, number][] = [];
  COTTAGE_PANES.forEach(([x, y, z, s], i) => {
    // Pastel paints would vanish on a cream cottage: show them a little brighter
    const c = '#' + new THREE.Color(cols[i]).offsetHSL(0, 0.2, -0.12).getHexString();
    const pane = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.15 });
    if (i === 0) {
      put(g, new THREE.TorusGeometry(s, 0.06, 8, 24), mat('#FFF8EC', 0.5), x, y, z - 0.02, false);
      put(g, cyl(s, s, 0.06, 24), pane, x, y, z, false).rotation.x = Math.PI / 2;
    } else put(g, rbox(s, s, 0.06, 0.04), pane, x, y, z, false);
    put(g, rbox(0.05, s, 0.03, 0.01), mat('#FFF8EC', 0.5), x, y, z + 0.04, false);
    put(g, rbox(s, 0.05, 0.03, 0.01), mat('#FFF8EC', 0.5), x, y, z + 0.04, false);
    const glow = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    put(g, new THREE.CircleGeometry(s * 1.3, 24), glow, x, y, z + 0.06, false);
    night.push([glow, 0.55]);
  });
  g.userData.nightMats = night;
  return { obj: g };
}

function windowBoxes(player?: Profile): Decor {
  const g = new THREE.Group();
  const cols = windowColours(player);
  for (const [i, x] of [[1, 1.4], [2, -1.4]] as const) {
    put(g, rbox(1.0, 0.26, 0.3, 0.06), mat('#A86B3C', 0.6), x, 0.98, 1.95);
    for (let k = 0; k < 4; k++) put(g, sphere(0.1, 10, 8), mat(k % 2 ? cols[i] : '#FFFFFF', 0.5), x - 0.33 + k * 0.22, 1.18, 1.95);
  }
  return { obj: g };
}

/** A pop-up-book tree from Bobbin's world: flat card layers that sway. */
function paperTree(): Decor {
  const g = new THREE.Group();
  const card = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide });
  put(g, rbox(0.3, 1.6, 0.1, 0.03), mat('#8A5A3B', 0.9), 0, 0.8, 0);
  const crowns: THREE.Mesh[] = [];
  for (const [i, c] of ['#46A83E', '#6FC04A', '#9AD65C'].entries()) {
    for (const rot of [0, Math.PI / 2]) {
      const m = put(g, new THREE.CircleGeometry(1.1 - i * 0.25, 7), card(c), 0, 2.1 + i * 0.45, 0);
      m.rotation.y = rot;
      crowns.push(m);
    }
  }
  for (let i = 0; i < 5; i++) put(g, sphere(0.09, 8, 6), mat('#F2729B', 0.5), Math.cos(i * 1.3) * 0.7, 2.0 + (i % 3) * 0.35, Math.sin(i * 1.3) * 0.7);
  return { obj: g, anim: (_dt, t) => crowns.forEach((m, i) => (m.rotation.z = Math.sin(t * 1.4 + i) * 0.05)) };
}

/** A straw hive on a little stand, with three round toy bees buzzing about it. */
function beehive(): Decor {
  const g = new THREE.Group();
  put(g, cyl(0.72, 0.8, 0.4, 24), mat('#A86B3C', 0.7), 0, 0.2, 0);
  for (let i = 0; i < 5; i++) put(g, new THREE.TorusGeometry(0.56 - i * i * 0.028, 0.17, 10, 28), mat(i % 2 ? '#FFD84D' : '#D9A066', 0.7), 0, 0.54 + i * 0.25, 0).rotation.x = Math.PI / 2;
  put(g, cyl(0.5, 0.56, 1, 24), mat('#D9A066', 0.8), 0, 0.9, 0); put(g, sphere(0.24, 16, 12), mat('#FFD84D', 0.7), 0, 1.72, 0);
  put(g, sphere(0.2, 16, 12), mat('#2F3B52', 0.8), 0, 0.72, 0.64).scale.z = 0.4;
  const bees = [0, 1, 2].map(() => {
    const b = new THREE.Group();
    put(b, sphere(0.13, 14, 10), mat('#FFD84D', 0.4), 0, 0, 0).scale.z = 1.25; put(b, cyl(0.128, 0.128, 0.05, 16), mat('#2F3B52', 0.4), 0, 0, -0.03).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { put(b, sphere(0.09, 10, 8), mat('#BFE6FF', 0.2), s * 0.09, 0.13, -0.02).scale.set(1, 0.3, 0.6); put(b, sphere(0.028, 8, 6), mat('#23324A', 0.3), s * 0.055, 0.04, 0.15); }
    g.add(b);
    return b;
  });
  const anim = (_dt: number, t: number) => bees.forEach((b, i) => { const a = t * (0.8 + i * 0.17) + i * 2.1; b.position.set(Math.cos(a) * (1 + i * 0.12), 1.2 + i * 0.3 + Math.sin(a * 2.3) * 0.18, Math.sin(a) * (1 + i * 0.12)); b.rotation.y = -a; });
  anim(0, 0);
  return { obj: g, anim };
}

/** Three kites from Cloudberry Hills, tugging at their strings high over the park. */
function parkKites(): Decor {
  const g = new THREE.Group();
  const post = put(g, cyl(0.09, 0.12, 0.7, 10), mat('#A86B3C', 0.6), 0, 0.35, 0);
  post.castShadow = true;
  put(g, sphere(0.14, 12, 8), mat('#FFF8EC', 0.5), 0, 0.72, 0);
  const cloth = new THREE.BufferGeometry();
  // Two halves, folded back a little along the middle
  cloth.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, 0, -1.3, 0, -0.8, 0.15, -0.22, 0, 1, 0, 0.8, 0.15, -0.22, 0, -1.3, 0], 3));
  cloth.computeVertexNormals();
  const kites = ([['#E5484D', '#FFD84D', -1.5, 3, 0.2], ['#3BA7E8', '#FFF8EC', 0.1, 4, -0.6], ['#C9A7FF', '#F2729B', 1.5, 2.8, 0]] as const).map(([c, c2, x, y, z], i) => {
    const k = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide });
    k.add(new THREE.Mesh(cloth, m));
    put(k, rbox(0.06, 2.3, 0.05, 0.02), mat(c2, 0.5), 0, -0.15, 0.03, false);
    put(k, rbox(1.5, 0.06, 0.05, 0.02), mat(c2, 0.5), 0, 0.15, -0.06, false);
    const bows = [0, 1, 2].map((j) => put(k, rbox(0.34, 0.16, 0.05, 0.03), mat(j % 2 ? c : c2, 0.5), 0, -1.65 - j * 0.42, 0, false));
    k.scale.setScalar(0.62);
    g.add(k);
    const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(27), 3)), new THREE.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.8 }));
    line.frustumCulled = false;
    g.add(line);
    return { k, bows, line, x, y, z, i };
  });
  const anim = (_dt: number, t: number) => {
    for (const { k, bows, line, x, y, z, i } of kites) {
      const a = t * 0.7 + i * 2.1;
      k.position.set(x + Math.sin(a) * 0.35, y + Math.sin(a * 1.7) * 0.2, z);
      k.rotation.set(-0.25, 0.15 * Math.sin(a), Math.cos(a) * 0.22);
      bows.forEach((b, j) => { b.position.x = Math.sin(t * 3 + i - j * 0.8) * 0.1 * (j + 1); });
      const at = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let p = 0; p < 9; p++) { const u = p / 8; at.setXYZ(p, k.position.x * u, 0.7 + (k.position.y - 0.7) * u - Math.sin(u * Math.PI) * 0.6, k.position.z * u); }
      at.needsUpdate = true;
    }
  };
  anim(0, 0);
  return { obj: g, anim };
}

/** Countess Honkington's goslings, paddling round the duck pond in a line. */
function pondGoslings(): Decor {
  const g = new THREE.Group();
  const kids: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const k = new THREE.Group();
    const s = i === 0 ? 1.3 : 0.8;
    put(k, sphere(0.3), mat(i === 0 ? '#FBFBF8' : '#FFE27A', 0.5), 0, 0.18, 0).scale.set(1, 0.7, 1.3);
    put(k, sphere(0.18), mat(i === 0 ? '#FBFBF8' : '#FFE27A', 0.5), 0, 0.45, 0.28);
    put(k, rbox(0.12, 0.05, 0.16, 0.02), mat('#F28C28'), 0, 0.43, 0.48);
    for (const sx of [-1, 1]) put(k, sphere(0.03, 6, 5), mat('#23324A'), 0.08 * sx, 0.5, 0.4, false);
    k.scale.setScalar(s);
    g.add(k); kids.push(k);
  }
  return {
    obj: g,
    anim: (_dt, t) => kids.forEach((k, i) => {
      const a = -t * 0.35 - i * 0.42;
      k.position.set(Math.cos(a) * 2.2, Math.sin(t * 4 + i) * 0.03, Math.sin(a) * 2.2);
      k.rotation.y = -a;
    }),
  };
}
