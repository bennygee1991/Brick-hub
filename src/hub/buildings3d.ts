/**
 * Village buildings in the toy-box diorama style. Each one is built facing
 * +z (its door towards the street) and returns its door (to swing open), its
 * window materials (lit at night) and an optional animation.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from './toy';
import { glbBuilding } from './buildingsGlb';

export interface BuildingModel {
  group: THREE.Group;
  door: THREE.Object3D;
  windows: THREE.MeshStandardMaterial[];
  anim?: (dt: number, t: number) => void;
  /** Footprint half-sizes for walking collisions. */
  half: [number, number];
}

function windowMat(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: '#BFE6FF', roughness: 0.1, emissive: '#FFC861', emissiveIntensity: 0 });
}

/** A hinged door; rotate `.rotation.y` to open. */
function door(parent: THREE.Object3D, w: number, h: number, colour: string, x: number, z: number, round = false): THREE.Object3D {
  const pivot = new THREE.Group();
  pivot.position.set(x - w / 2, 0, z);
  const leaf = put(pivot, round ? cyl(w / 2, w / 2, 0.16, 28) : rbox(w, h, 0.16, 0.12), mat(colour, 0.35), w / 2, round ? w / 2 : h / 2, 0);
  if (round) leaf.rotation.x = Math.PI / 2;
  put(pivot, sphere(0.07, 10, 8), mat('#FFD84D', 0.2), w * 0.82, round ? w / 2 : h * 0.48, 0.1);
  parent.add(pivot);
  return pivot;
}

function win(parent: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, w = 0.9, h = 0.9, frame = '#FFF8EC') {
  put(parent, rbox(w + 0.18, h + 0.18, 0.12, 0.06), mat(frame, 0.5), x, y, z - 0.02, false);
  put(parent, rbox(w, h, 0.12, 0.05), m, x, y, z + 0.02, false);
}

function roofGable(parent: THREE.Object3D, w: number, d: number, y: number, colour: string, height = 1.6) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.3, 0); shape.lineTo(0, height); shape.lineTo(w / 2 + 0.3, 0); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  geo.translate(0, 0, -(d + 0.4) / 2);
  const roof = put(parent, geo, mat(colour, 0.5), 0, y, 0);
  return roof;
}

// ---------------------------------------------------------------- buildings

export function workshop(): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  put(g, rbox(5.4, 3.2, 4, 0.3), mat('#D9774B', 0.7), 0, 1.6, 0);
  for (let i = 0; i < 6; i++) put(g, rbox(5.42, 0.06, 4.02, 0.02), mat('#C2663D', 0.8), 0, 0.5 + i * 0.5, 0, false);
  put(g, rbox(6, 0.5, 4.6, 0.2), mat('#2F3B52', 0.45), 0, 3.4, 0);
  const d = door(g, 1.6, 2.1, '#3BA7E8', 0, 2.02);
  win(g, w, -1.8, 1.9, 2.02); win(g, w, 1.8, 1.9, 2.02);
  const chimney = put(g, rbox(0.8, 1.8, 0.8, 0.16), mat('#3BA7E8', 0.3), 1.8, 4.4, -0.9);
  const gear = new THREE.Group();
  const gshape = new THREE.Shape();
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; const r = i % 2 ? 0.75 : 1; const p = [Math.cos(a) * r, Math.sin(a) * r]; if (i) gshape.lineTo(p[0], p[1]); else gshape.moveTo(p[0], p[1]); }
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.3, 0, Math.PI * 2, true); gshape.holes.push(hole);
  const gg = new THREE.ExtrudeGeometry(gshape, { depth: 0.25, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 });
  gg.center();
  put(gear, gg, mat('#F5A524', 0.3));
  gear.position.set(-1.2, 4.6, 0.4);
  g.add(gear);
  const rings: THREE.Mesh[] = [];
  const ringMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 20), ringMat.clone()); r.rotation.x = Math.PI / 2; g.add(r); rings.push(r); }
  return {
    group: g, door: d, windows: [w], half: [2.9, 2.2],
    anim: (dt, t) => {
      gear.rotation.z += dt * 0.7;
      rings.forEach((r, i) => {
        const k = ((t * 0.4 + i / 3) % 1);
        r.position.set(chimney.position.x, 5.4 + k * 2.4, chimney.position.z);
        r.scale.setScalar(1 + k * 1.2);
        (r.material as THREE.MeshStandardMaterial).opacity = 0.8 * (1 - k);
      });
    },
  };
}

export function crookedTower(): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  const stone = ['#B9A8E8', '#A895DE', '#C4B5FD', '#9F8BD6'];
  let y = 0, x = 0;
  for (let i = 0; i < 5; i++) {
    const h = 1.6;
    const s = 3.4 - i * 0.28;
    const tier = put(g, rbox(s, h, s, 0.3), mat(stone[i % 4], 0.7), x, y + h / 2, 0);
    tier.rotation.y = (i % 2 ? 1 : -1) * 0.12;
    tier.rotation.z = (i - 2) * 0.03;
    if (i > 0) win(g, w, x, y + 0.9, s / 2 + 0.02, 0.55, 0.7, '#6D5BB0');
    y += h; x += (i % 2 ? -1 : 1) * 0.18;
  }
  const roof = put(g, cone(1.7, 2.4, 6), mat('#5B3FA8', 0.5), x, y + 1.1, 0);
  roof.rotation.z = 0.14;
  put(g, sphere(0.18), mat('#FFD84D', 0.2), x + 0.2, y + 2.4, 0);
  const candle = new THREE.MeshStandardMaterial({ color: '#FFE5A8', emissive: '#FFB347', emissiveIntensity: 1.2, roughness: 0.3 });
  put(g, rbox(0.6, 0.8, 0.1, 0.1), candle, x, y - 0.75, 1.3, false);
  const d = door(g, 1.2, 1.7, '#5B3FA8', 0, 1.72);
  return { group: g, door: d, windows: [w], half: [1.9, 1.9], anim: (_dt, t) => { candle.emissiveIntensity = 1 + Math.sin(t * 7) * 0.25 + Math.sin(t * 13) * 0.15; } };
}

export function shop(): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  put(g, rbox(5, 3, 3.6, 0.3), mat('#FFF1E0', 0.6), 0, 1.5, 0);
  roofGable(g, 5, 3.6, 3, '#F2729B', 1.4);
  const d = door(g, 1.3, 2, '#7BC74D', -1.3, 1.82);
  // Big shop window full of goodies
  put(g, rbox(2.4, 1.5, 0.14, 0.1), w, 1.0, 1.3, 1.82, false);
  const goodies = ['#FFD84D', '#3BA7E8', '#F2729B', '#7BC74D', '#C9A7FF', '#F5A524'];
  goodies.forEach((c, i) => put(g, i % 2 ? sphere(0.18) : rbox(0.32, 0.32, 0.32, 0.08), mat(c, 0.3), 0.25 + (i % 3) * 0.6, 0.85 + Math.floor(i / 3) * 0.5, 1.95));
  // Striped awning
  for (let i = 0; i < 8; i++) {
    const s = put(g, rbox(0.62, 0.12, 1.2, 0.05), mat(i % 2 ? '#FFFFFF' : '#F2729B', 0.5), -2.2 + i * 0.63, 2.45, 2.25);
    s.rotation.x = 0.35;
  }
  return { group: g, door: d, windows: [w], half: [2.7, 2] };
}

export function townHall(playerColours: string[]): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  put(g, rbox(9, 0.4, 6, 0.15), mat('#E8E1D3', 0.7), 0, 0.2, 0);
  put(g, rbox(8, 3.6, 5, 0.3), mat('#FFF4DC', 0.6), 0, 2.2, -0.2);
  put(g, rbox(8.6, 0.5, 5.6, 0.2), mat('#C2410C', 0.5), 0, 4.2, -0.2);
  for (let i = 0; i < 4; i++) put(g, cyl(0.25, 0.28, 3.4, 16), mat('#FFFFFF', 0.4), -3 + i * 2, 2.1, 2.6);
  put(g, rbox(8.4, 0.4, 1.2, 0.12), mat('#FFFFFF', 0.4), 0, 4, 2.6);
  const d = door(g, 1.8, 2.4, '#A86B3C', 0, 2.32);
  for (const x of [-2.8, 2.8]) win(g, w, x, 2.3, 2.32, 1, 1.2);
  // Clock tower
  put(g, rbox(2.6, 4.4, 2.6, 0.25), mat('#FFF4DC', 0.6), 0, 6.6, -0.6);
  put(g, cone(2.1, 2.2, 4), mat('#C2410C', 0.5), 0, 9.9, -0.6).rotation.y = Math.PI / 4;
  const face = put(g, cyl(0.95, 0.95, 0.12, 36), mat('#FFFFFF', 0.3), 0, 7.4, 0.72, false);
  face.rotation.x = Math.PI / 2;
  const hands = new THREE.Group();
  hands.position.set(0, 7.4, 0.82);
  const hour = put(hands, rbox(0.1, 0.5, 0.04, 0.02), mat('#23324A'), 0, 0.22, 0, false);
  const minute = put(hands, rbox(0.07, 0.75, 0.04, 0.02), mat('#23324A'), 0, 0.34, 0.03, false);
  const hp = new THREE.Group(); hp.add(hour); hands.add(hp);
  const mp = new THREE.Group(); mp.add(minute); hands.add(mp);
  g.add(hands);
  // Flags of every player's colour
  const flags: THREE.Mesh[] = [];
  const cols = playerColours.length ? playerColours : ['#3BA7E8'];
  cols.forEach((c, i) => {
    const x = (i - (cols.length - 1) / 2) * 1.3;
    put(g, cyl(0.04, 0.04, 1.6, 8), mat('#FFFFFF'), x, 5.2, 1.2);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45, 6, 2), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6 }));
    f.position.set(x + 0.36, 5.75, 1.2);
    g.add(f);
    flags.push(f);
  });
  return {
    group: g, door: d, windows: [w], half: [4.5, 3.2],
    anim: (_dt, t) => {
      const now = new Date();
      mp.rotation.z = -(now.getMinutes() / 60) * Math.PI * 2;
      hp.rotation.z = -((now.getHours() % 12) / 12 + now.getMinutes() / 720) * Math.PI * 2;
      flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i) * 0.25; });
    },
  };
}

function checkerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 64; c.height = 16;
  const x = c.getContext('2d')!;
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#23324A' : '#FFFFFF'; x.fillRect(i * 4, j * 4, 4, 4); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function garage(): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  put(g, rbox(5.6, 3, 4, 0.3), mat('#F4F1EA', 0.6), 0, 1.5, 0);
  put(g, rbox(6, 0.5, 4.4, 0.2), mat('#E5484D', 0.4), 0, 3.2, 0);
  // Roller door with stripes, which slides up instead of swinging
  const roller = new THREE.Group();
  roller.position.set(0, 0, 2.02);
  for (let i = 0; i < 6; i++) put(roller, rbox(2.8, 0.36, 0.12, 0.05), mat(i % 2 ? '#94A3B8' : '#CBD5E1', 0.4), 0, 0.22 + i * 0.38, 0, false);
  g.add(roller);
  win(g, w, 2.1, 1.9, 2.02, 0.7, 0.7);
  // Chequered arch
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.22, 12, 40, Math.PI), new THREE.MeshStandardMaterial({ map: checkerTexture(), roughness: 0.5 }));
  arch.position.set(0, 0, 3.2);
  arch.castShadow = true;
  g.add(arch);
  // Petrol pump
  put(g, rbox(0.7, 1.4, 0.5, 0.15), mat('#E5484D', 0.35), -3.4, 0.7, 2.6);
  put(g, rbox(0.45, 0.35, 0.05, 0.05), mat('#BFE6FF', 0.1), -3.4, 1.1, 2.86, false);
  put(g, sphere(0.16), mat('#FFFFFF', 0.3), -3.4, 1.55, 2.6);
  // The rotation trick: treat the roller as the "door"; opening it lifts it
  const pivot = new THREE.Group();
  g.add(pivot);
  return { group: g, door: Object.assign(pivot, { userData: { roller } }), windows: [w], half: [3, 2.2] };
}

/** A little house; `colour` is its owner's colour (door, chimney and fence tips). */
export function cottage(colour = '#F2729B'): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  put(g, rbox(4.4, 2.6, 3.4, 0.3), mat('#FFF8EC', 0.6), 0, 1.3, 0);
  roofGable(g, 4.4, 3.4, 2.6, colour === '#F2729B' ? '#D9A066' : colour, 1.8);
  put(g, rbox(0.6, 1.2, 0.6, 0.1), mat('#D9774B', 0.6), 1.2, 4.2, -0.5);
  const d = door(g, 1.1, 1.9, colour, 0, 1.72);
  win(g, w, -1.4, 1.5, 1.72, 0.8, 0.8); win(g, w, 1.4, 1.5, 1.72, 0.8, 0.8);
  // Garden
  for (let i = 0; i < 7; i++) {
    put(g, sphere(0.2), mat(['#F2729B', '#FFD84D', '#C9A7FF', '#FFFFFF'][i % 4], 0.5), -2.4 + i * 0.8, 0.25, 2.7);
    put(g, rbox(0.12, 0.6, 0.12, 0.04), mat('#FFFFFF', 0.5), -2.6 + i * 0.85, 0.3, 3.3);
  }
  put(g, rbox(5.6, 0.08, 0.06, 0.02), mat('#FFFFFF', 0.5), 0, 0.45, 3.3, false);
  return { group: g, door: d, windows: [w], half: [2.4, 2] };
}

export function burrow(): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  const hill = put(g, new THREE.SphereGeometry(3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#8AC926', 0.8), 0, 0, -0.6);
  hill.scale.y = 0.75;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI - Math.PI; put(g, sphere(0.6), mat('#5DB143', 0.7), Math.cos(a) * 2.6, 2 + Math.sin(i) * 0.2, -0.6 + Math.sin(a) * -1.2 + 0.4); }
  put(g, new THREE.TorusGeometry(0.95, 0.18, 12, 32), mat('#A86B3C', 0.6), 0, 1.05, 2.56);
  const d = door(g, 1.7, 1.7, '#7BC74D', 0, 2.62, true);
  win(g, w, -1.8, 1.3, 2.3, 0.55, 0.55, '#A86B3C');
  // Lantern
  put(g, cyl(0.04, 0.04, 1.4, 8), mat('#2F3B52'), 1.7, 0.7, 2.8);
  const lantern = new THREE.MeshStandardMaterial({ color: '#FFE5A8', emissive: '#FFB347', emissiveIntensity: 0.4, roughness: 0.3 });
  put(g, rbox(0.3, 0.4, 0.3, 0.08), lantern, 1.7, 1.55, 2.8);
  return { group: g, door: d, windows: [w, lantern], half: [3.2, 2.8] };
}

export function launchPad(): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  put(g, cyl(2.6, 2.8, 0.4, 40), mat('#CBD5E1', 0.5), 0.8, 0.2, -0.4);
  put(g, new THREE.TorusGeometry(2.2, 0.08, 8, 40), mat('#FFD84D', 0.3, '#7A5A00'), 0.8, 0.42, -0.4).rotation.x = Math.PI / 2;
  const rocket = new THREE.Group();
  rocket.name = 'pad_rocket';
  rocket.position.set(0.8, 0.4, -0.4);
  put(rocket, cyl(0.6, 0.7, 2.6, 24), mat('#FFFFFF', 0.3), 0, 1.7, 0);
  put(rocket, cone(0.6, 1.2, 24), mat('#8B5CF6', 0.3), 0, 3.6, 0);
  put(rocket, cyl(0.28, 0.28, 0.1, 20), mat('#7DD3FC', 0.1), 0, 2.2, 0.62).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) { const f = put(rocket, rbox(0.12, 0.9, 0.7, 0.05), mat('#8B5CF6', 0.35), 0, 0.6, 0); f.position.set(Math.cos((i / 3) * Math.PI * 2) * 0.62, 0.6, Math.sin((i / 3) * Math.PI * 2) * 0.62); f.rotation.y = -(i / 3) * Math.PI * 2; }
  g.add(rocket);
  // Parcel depot
  put(g, rbox(2.4, 2, 2, 0.2), mat('#C9A7FF', 0.6), -2.4, 1, 0.6);
  put(g, rbox(2.7, 0.3, 2.3, 0.1), mat('#5B3FA8', 0.5), -2.4, 2.1, 0.6);
  const d = door(g, 1, 1.5, '#5B3FA8', -2.4, 1.62);
  win(g, w, -2.4, 1.6, 1.65, 0.5, 0.3);
  for (let i = 0; i < 3; i++) put(g, rbox(0.45, 0.45, 0.45, 0.06), mat('#D9A066', 0.7), -1 + i * 0.25, 0.22 + (i === 1 ? 0.45 : 0), 2);
  return { group: g, door: d, windows: [w], half: [3.6, 2.8], anim: (_dt, t) => { rocket.position.y = 0.4 + Math.max(0, Math.sin(t * 0.7)) * 0.05; } };
}

export function quarry(): BuildingModel {
  const g = new THREE.Group();
  const stones = ['#B9AE9A', '#CFC6B4', '#A39882'];
  for (let i = 0; i < 9; i++) put(g, rbox(1.1, 1, 1.1, 0.12), mat(stones[i % 3], 0.8), -2.4 + (i % 3) * 1.15, 0.5 + Math.floor(i / 3) * 1.0 * (i % 3 === 1 ? 1 : 0.6), -0.8 + (i % 2) * 0.2);
  // Crane
  put(g, rbox(0.3, 4.6, 0.3, 0.06), mat('#F5A524', 0.4), 1.8, 2.3, -1);
  const arm = new THREE.Group();
  arm.position.set(1.8, 4.6, -1);
  put(arm, rbox(4, 0.26, 0.26, 0.06), mat('#F5A524', 0.4), -1.2, 0, 0);
  put(arm, cyl(0.02, 0.02, 1.6, 6), mat('#2F3B52'), -2.8, -0.8, 0);
  put(arm, rbox(0.6, 0.5, 0.6, 0.1), mat('#B9AE9A', 0.8), -2.8, -1.8, 0);
  g.add(arm);
  // Rails and a mine cart
  for (const x of [-0.35, 0.35]) put(g, rbox(0.08, 0.06, 4.4, 0.02), mat('#66768D', 0.4), 3 + x, 0.05, 0.6, false);
  const cart = new THREE.Group();
  put(cart, rbox(1, 0.6, 1.2, 0.1), mat('#A86B3C', 0.6), 0, 0.5, 0);
  for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) put(cart, cyl(0.15, 0.15, 0.1, 12), mat('#2F3B52'), x, 0.15, z).rotation.z = Math.PI / 2;
  put(cart, sphere(0.25), mat('#94A3B8', 0.7), 0.15, 0.85, 0.1);
  cart.position.set(3, 0, 0.6);
  g.add(cart);
  // A shed with the door
  put(g, rbox(2, 2, 1.6, 0.2), mat('#D9A066', 0.7), -0.6, 1, 1.4);
  roofGable(g, 2, 1.6, 2, '#66768D', 0.8).position.set(-0.6, 2, 1.4);
  const d = door(g, 0.9, 1.5, '#66768D', -0.6, 2.22);
  return { group: g, door: d, windows: [], half: [3.6, 2.4], anim: (_dt, t) => { arm.rotation.y = Math.sin(t * 0.3) * 0.5; cart.position.z = 0.6 + Math.sin(t * 0.5) * 1.4; } };
}

/** A coming-soon plot: scaffolding, half-built walls and a little builder bot. */
export function comingSoon(colour: string): BuildingModel {
  const g = new THREE.Group();
  put(g, rbox(4.6, 0.25, 3.6, 0.1), mat('#D9C9A8', 0.8), 0, 0.12, 0);
  put(g, rbox(4, 1.2, 3, 0.2), mat(colour, 0.6), 0, 0.85, -0.2);
  put(g, rbox(2.4, 0.8, 3, 0.2), mat(colour, 0.6), -0.8, 1.85, -0.2);
  const pole = mat('#F5A524', 0.4);
  for (const x of [-2.2, 0, 2.2]) for (const z of [-1.8, 1.4]) put(g, cyl(0.06, 0.06, 3.6, 8), pole, x, 1.8, z);
  for (const y of [1.2, 2.4, 3.4]) {
    put(g, rbox(4.6, 0.08, 0.08, 0.02), pole, 0, y, 1.4);
    put(g, rbox(4.5, 0.08, 0.6, 0.02), mat('#A86B3C', 0.7), 0, y + 0.06, 1.75, false);
  }
  // Stacked bricks
  for (let i = 0; i < 4; i++) put(g, rbox(0.5, 0.25, 0.3, 0.05), mat('#D9774B', 0.7), 1.7 + (i % 2) * 0.1, 0.38 + i * 0.26, 2.2);
  // Builder Tinkerbot with a hammer
  const bot = new THREE.Group();
  put(bot, rbox(0.5, 0.4, 0.38, 0.12), mat('#FFD84D', 0.3), 0, 0.45, 0);
  put(bot, rbox(0.6, 0.48, 0.48, 0.18), mat('#FFD84D', 0.3), 0, 0.95, 0);
  put(bot, rbox(0.46, 0.3, 0.06, 0.1), mat('#17324D', 0.15), 0, 0.97, 0.24, false);
  for (const s of [-1, 1]) put(bot, sphere(0.05, 8, 6), mat('#7DF9FF', 0.2, '#2BC6D9'), 0.1 * s, 1.0, 0.28, false);
  put(bot, sphere(0.08), mat('#FFD84D', 0.2, '#B8860B'), 0, 1.38, 0);
  for (const s of [-1, 1]) put(bot, rbox(0.12, 0.3, 0.14, 0.05), mat('#2F3B52'), 0.13 * s, 0.13, 0);
  const arm = new THREE.Group();
  arm.position.set(0.34, 0.6, 0);
  put(arm, rbox(0.12, 0.3, 0.12, 0.05), mat('#FFD84D'), 0, -0.1, 0);
  put(arm, cyl(0.025, 0.025, 0.4, 6), mat('#A86B3C'), 0, -0.25, 0.15).rotation.x = Math.PI / 2;
  put(arm, rbox(0.18, 0.1, 0.1, 0.03), mat('#94A3B8'), 0, -0.25, 0.36);
  bot.add(arm);
  bot.position.set(-1.6, 0.25, 2.4);
  bot.scale.setScalar(1.3);
  g.add(bot);
  // "Coming soon!" board
  const board = put(g, rbox(2.6, 0.9, 0.12, 0.12), mat('#FFFFFF', 0.4), 1, 1.6, 2.9);
  board.name = 'soon-board';
  const pivot = new THREE.Group();
  g.add(pivot);
  return {
    group: g, door: pivot, windows: [], half: [2.5, 2],
    anim: (_dt, t) => { arm.rotation.x = -Math.abs(Math.sin(t * 5)) * 1.4; bot.rotation.y = Math.sin(t * 0.8) * 0.4; },
  };
}

/** Clickety Junction's Engine Shed: a brick shed with an arched door, rails and a little tank engine peeping out. */
export function engineShed(): BuildingModel {
  const g = new THREE.Group();
  put(g, rbox(5.2, 0.25, 4.4, 0.1), mat('#D9C9A8', 0.8), 0, 0.12, 0);
  const brick = mat('#B5523B', 0.75);
  put(g, rbox(4.6, 2.6, 3.4, 0.2), brick, 0, 1.55, -0.3);
  // Pitched roof with a smoke vent
  const roof = mat('#6E3A2A', 0.6);
  for (const s of [-1, 1]) { const r = put(g, rbox(2.75, 0.18, 3.9, 0.06), roof, s * 1.2, 3.35, -0.3); r.rotation.z = -s * 0.5; }
  put(g, rbox(0.9, 0.5, 2.6, 0.08), mat('#2F3B52', 0.6), 0, 4.0, -0.3);
  // Dark arched doorway
  put(g, rbox(2.2, 1.9, 0.1, 0.1), mat('#23324A', 0.9), 0, 1.2, 1.42, false);
  put(g, cyl(1.1, 1.1, 0.1, 24), mat('#23324A', 0.9), 0, 2.15, 1.40, false).rotation.x = Math.PI / 2;
  // Rails out of the door
  for (const x of [-0.45, 0.45]) put(g, rbox(0.1, 0.08, 2.4, 0.02), mat('#94A3B8', 0.3), x, 0.3, 2.0, false);
  for (let i = 0; i < 5; i++) put(g, rbox(1.4, 0.07, 0.22, 0.02), mat('#7A5A3A', 0.8), 0, 0.27, 1.0 + i * 0.5, false);
  // A little red tank engine nosing out (no face)
  const eng = new THREE.Group();
  put(eng, rbox(1.1, 0.75, 1.5, 0.15), mat('#E5484D', 0.35), 0, 0.85, 0);
  put(eng, cyl(0.16, 0.16, 0.45, 12), mat('#2F3B52', 0.4), 0, 1.4, 0.45);
  for (const x of [-0.5, 0.5]) for (const z of [-0.4, 0.4]) put(eng, cyl(0.22, 0.22, 0.12, 14), mat('#2F3B52', 0.4), x, 0.5, z).rotation.z = Math.PI / 2;
  put(eng, sphere(0.1, 10, 8), mat('#FFD84D', 0.2, '#FFB800'), 0, 0.95, 0.77, false);
  eng.position.set(0, 0, 1.6);
  g.add(eng);
  const windows: THREE.MeshStandardMaterial[] = [];
  for (const x of [-1.7, 1.7]) { const w = windowMat(); windows.push(w); win(g, w, x, 1.9, 1.42, 0.6, 0.8); }
  const pivot = new THREE.Group();
  g.add(pivot);
  return {
    group: g, door: pivot, windows, half: [2.5, 2],
    anim: (_dt, t) => { eng.position.z = 1.6 + Math.sin(t * 0.6) * 0.15; },
  };
}

/** Brick Town Station: a little red-brick station with a clock, a platform and the Brainwave Express. */
export function station(): BuildingModel {
  const g = new THREE.Group();
  const windows: THREE.MeshStandardMaterial[] = [];
  // Platform and track (behind the building, along x)
  put(g, rbox(9, 0.4, 2.2, 0.1), mat('#D9C9A8', 0.8), 0, 0.2, -2.6);
  put(g, rbox(10, 0.08, 1.6, 0.02), mat('#A08F78', 0.9), 0, 0.04, -4.4, false);
  for (const z of [-4.0, -4.8]) put(g, rbox(10, 0.08, 0.12, 0.02), mat('#94A3B8', 0.3), 0, 0.12, z, false);
  for (let i = 0; i < 12; i++) put(g, rbox(0.25, 0.06, 1.5, 0.02), mat('#8A5A33', 0.8), -4.6 + i * 0.84, 0.07, -4.4, false);
  // Building
  put(g, rbox(5, 2.8, 3, 0.12), mat('#D9774B', 0.75), 0, 1.4, 0);
  for (let i = 0; i < 5; i++) put(g, rbox(5.04, 0.06, 3.04, 0.02), mat('#C2643C', 0.8), 0, 0.45 + i * 0.52, 0, false);
  roofGable(g, 5, 3.4, 2.8, '#2F3B52', 1.3);
  // Canopy over the door
  put(g, rbox(4.2, 0.18, 1.4, 0.06), mat('#E5484D', 0.5), 0, 2.55, 1.9);
  for (const x of [-1.9, 1.9]) put(g, cyl(0.07, 0.07, 2.5, 8), mat('#FFFFFF', 0.4), x, 1.25, 2.5);
  const w1 = windowMat(), w2 = windowMat(); windows.push(w1, w2);
  win(g, w1, -1.6, 1.5, 1.52); win(g, w2, 1.6, 1.5, 1.52);
  const d = door(g, 1.2, 2, '#3BA7E8', 0, 1.55);
  // Clock face over the door
  put(g, cyl(0.55, 0.55, 0.12, 28), mat('#FFFFFF', 0.3), 0, 3.35, 1.55).rotation.x = Math.PI / 2;
  const hands = new THREE.Group();
  hands.position.set(0, 3.35, 1.63);
  put(hands, rbox(0.06, 0.4, 0.04, 0.02), mat('#2F3B52'), 0, 0.16, 0, false);
  const minute = new THREE.Group();
  put(minute, rbox(0.05, 0.48, 0.04, 0.02), mat('#E5484D'), 0, 0.2, 0, false);
  hands.add(minute);
  g.add(hands);
  // The Brainwave Express waiting at the platform
  const train = new THREE.Group();
  put(train, rbox(2.2, 1.3, 1.3, 0.2), mat('#E5484D', 0.4), 0, 0.95, 0);
  put(train, cyl(0.6, 0.6, 2, 20), mat('#7BC74D', 0.4), 1.9, 0.95, 0).rotation.z = Math.PI / 2;
  put(train, cyl(0.2, 0.26, 0.7, 12), mat('#2F3B52'), 2.4, 1.85, 0);
  put(train, rbox(2.5, 0.16, 1.5, 0.06), mat('#2F3B52'), 0, 1.68, 0);
  for (const x of [-0.6, 0.6, 1.6, 2.5]) for (const z of [-0.62, 0.62]) put(train, cyl(0.32, 0.32, 0.14, 16), mat('#2F3B52'), x, 0.32, z).rotation.x = Math.PI / 2;
  const car = new THREE.Group();
  put(car, rbox(2.4, 1.2, 1.3, 0.2), mat('#3BA7E8', 0.4), 0, 0.9, 0);
  for (const x of [-0.6, 0.6]) put(car, rbox(0.6, 0.5, 1.34, 0.08), mat('#DFF3FF', 0.2), x, 1.1, 0, false);
  for (const x of [-0.7, 0.7]) for (const z of [-0.62, 0.62]) put(car, cyl(0.3, 0.3, 0.14, 16), mat('#2F3B52'), x, 0.3, z).rotation.x = Math.PI / 2;
  car.position.x = -2.8;
  train.add(car);
  train.position.set(0.6, 0.1, -4.4);
  g.add(train);
  const puff = put(g, sphere(0.3, 12, 10), mat('#FFFFFF', 0.9), 3, 2.6, -4.4, false);
  return {
    group: g, door: d, windows, half: [2.6, 1.6],
    anim: (_dt, t) => {
      minute.rotation.z = -t * 0.5;
      const k = (t * 0.6) % 1;
      puff.position.set(3 + k * 0.6, 2.4 + k * 1.6, -4.4);
      puff.scale.setScalar(0.6 + k * 1.2);
      train.position.y = 0.1 + Math.abs(Math.sin(t * 6)) * 0.02;
    },
  };
}

/** Dragon Mountain: a snowy peak with a round door and a sleepy dragon curled on a ledge. */
export function dragonMountain(): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  const rock = mat('#8E7AA6', 0.85);
  put(g, cone(3.4, 5.2, 7), rock, 0, 2.6, -0.6);
  put(g, cone(2.2, 3.6, 7), mat('#A795BD', 0.85), -2.2, 1.8, -1.2);
  put(g, cone(1.9, 3, 7), mat('#7C6A96', 0.85), 2.4, 1.5, -1.3);
  put(g, cone(1.15, 1.7, 7), mat('#F2EAF6', 0.6), 0, 4.35, -0.6);
  // Round door in the rock, with gold rim and six coin slots
  put(g, new THREE.TorusGeometry(0.95, 0.16, 12, 32), mat('#FFD84D', 0.3, '#7A5A00'), 0, 1.05, 2.42);
  const d = door(g, 1.7, 1.7, '#B9461F', 0, 2.5, true);
  for (let i = 0; i < 6; i++) { const a = Math.PI * (0.15 + (i / 5) * 0.7); put(g, cyl(0.13, 0.13, 0.08, 14), mat('#FFD84D', 0.3, '#7A5A00'), Math.cos(a) * 1.35, 1.05 + Math.sin(a) * 1.35, 2.3).rotation.x = Math.PI / 2; }
  win(g, w, -1.6, 2.3, 1.7, 0.45, 0.45, '#5B3FA8');
  // Ember, asleep on a ledge
  const ember = new THREE.Group();
  const orange = mat('#F28C28', 0.5);
  const body = put(ember, sphere(0.55, 16, 12), orange, 0, 0, 0); body.scale.set(1.3, 0.8, 1);
  put(ember, sphere(0.34, 14, 10), orange, 0.7, 0.05, 0.2);
  put(ember, cone(0.09, 0.3, 8), mat('#FFF1C9', 0.5), 0.6, 0.38, 0.2);
  put(ember, cone(0.09, 0.3, 8), mat('#FFF1C9', 0.5), 0.82, 0.36, 0.2);
  const wing = put(ember, rbox(0.7, 0.08, 0.5, 0.04), mat('#FFB347', 0.5), -0.1, 0.42, 0); wing.rotation.z = 0.4;
  put(ember, cyl(0.12, 0.04, 0.8, 8), orange, -0.75, -0.2, 0.3).rotation.z = 1.3;
  ember.position.set(1.7, 2.75, 0.6);
  put(g, cyl(1, 1.1, 0.3, 16), rock, 1.7, 2.2, 0.5);
  g.add(ember);
  const zzz = put(g, sphere(0.12, 8, 6), mat('#FFFFFF', 0.9), 2.4, 3.3, 0.8, false);
  return {
    group: g, door: d, windows: [w], half: [3.4, 2.6],
    anim: (_dt, t) => {
      ember.scale.y = 1 + Math.sin(t * 1.6) * 0.04;
      const k = (t * 0.4) % 1;
      zzz.position.set(2.4 + k * 0.5, 3.3 + k * 1.3, 0.8); zzz.scale.setScalar(0.5 + k * 1.2);
    },
  };
}

/** Dragon Gate: a round stone door in a grassy hill, fifteen moon-slots round it, a stone dragon asleep on top. */
export function dragonGate(): BuildingModel {
  const g = new THREE.Group();
  const w = windowMat();
  const hill = put(g, new THREE.SphereGeometry(3.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#86CC63', 0.9), 0, 0, -0.4);
  hill.scale.set(1.05, 0.95, 0.8);
  const stone = mat('#B8B0A2', 0.85);
  // The round door's stone ring and its fifteen moon slots
  put(g, cyl(1.55, 1.55, 0.5, 40), stone, 0, 1.55, 2.05).rotation.x = Math.PI / 2;
  put(g, new THREE.TorusGeometry(1.25, 0.09, 10, 40), mat('#FFD84D', 0.3, '#7A5A00'), 0, 1.55, 2.33);
  const d = door(g, 1.7, 1.7, '#2EC4B6', 0, 2.36, true);
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (-0.12 + (i / 14) * 1.24);
    put(g, cyl(0.1, 0.1, 0.06, 12), mat('#E9F1FF', 0.3, '#3A4A6A'), Math.cos(a) * 1.4, 1.55 + Math.sin(a) * 1.4, 2.32).rotation.x = Math.PI / 2;
  }
  // The back of the hill (what the village sees across the river): a stone moon ring and flowers
  put(g, new THREE.TorusGeometry(1.2, 0.22, 10, 36), stone, 0, 1.5, -2.75).rotation.x = 0.35;
  put(g, sphere(0.55, 18, 12), mat('#FFF3B0', 0.4, '#8A7A20'), 0, 1.5, -2.8).scale.set(1, 1, 0.35);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39, r = 2.2 + (i % 3) * 0.35;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8 - 0.4;
    const y = Math.sqrt(Math.max(0, 1 - (x * x) / (3.47 * 3.47) - ((z + 0.4) * (z + 0.4)) / (2.64 * 2.64))) * 3.1;
    put(g, sphere(0.13, 8, 6), mat(['#FFD23F', '#F2729B', '#FFFFFF'][i % 3], 0.5), x, y + 0.08, z);
  }
  // Steps and a little lamp
  put(g, rbox(2.2, 0.16, 0.7, 0.05), stone, 0, 0.08, 2.6);
  put(g, cyl(0.06, 0.06, 1.3, 8), mat('#5A4A3A'), 1.9, 0.65, 2.3);
  win(g, w, 1.9, 1.4, 2.3, 0.3, 0.3, '#FFD84D');
  // The sleeping stone dragon, curled along the top of the hill
  const dragon = new THREE.Group();
  const grey = mat('#9AA39A', 0.9);
  const body = put(dragon, sphere(0.7, 16, 12), grey, 0, 0, 0); body.scale.set(1.5, 0.7, 0.9);
  const head = put(dragon, sphere(0.38, 14, 10), grey, 1.05, 0.05, 0.25); head.scale.set(1.3, 0.85, 1);
  for (const sx of [-1, 1]) put(dragon, cone(0.08, 0.3, 6), grey, 0.95, 0.38, 0.25 + sx * 0.14).rotation.z = -0.5;
  put(dragon, rbox(0.26, 0.03, 0.03, 0.01), mat('#4A4A4A'), 1.3, 0.1, 0.5, false);
  for (let i = 0; i < 4; i++) put(dragon, cone(0.12, 0.28, 5), mat('#7F8A80', 0.9), -0.6 + i * 0.4, 0.5, 0);
  const tail = put(dragon, cyl(0.16, 0.05, 1.3, 8), grey, -1.2, -0.2, 0.5); tail.rotation.set(1.2, 0, 1.2);
  dragon.position.set(0, 3.0, -0.2);
  g.add(dragon);
  const zzz = put(g, sphere(0.12, 8, 6), mat('#FFFFFF', 0.9), 1.4, 3.5, 0.2, false);
  return {
    group: g, door: d, windows: [w], half: [3.4, 2.6],
    anim: (_dt, t) => {
      dragon.scale.y = 1 + Math.sin(t * 1.2) * 0.03;
      const k = (t * 0.35) % 1;
      zzz.position.set(1.4 + k * 0.5, 3.5 + k * 1.2, 0.2); zzz.scale.setScalar(0.5 + k * 1.2);
    },
  };
}

export function buildingModel(model: string, colour: string, playerColours: string[]): BuildingModel {
  // The Blender-made model if it has loaded, else the code-made one below
  const made = glbBuilding(model, colour, playerColours);
  if (made) return made;
  return codeBuilding(model, colour, playerColours);
}

/** The original code-made buildings (the fallback). */
export function codeBuilding(model: string, colour: string, playerColours: string[]): BuildingModel {
  switch (model) {
    case 'station': return station();
    case 'workshop': return workshop();
    case 'crooked_tower': return crookedTower();
    case 'shop': case 'boutique': return shop();
    case 'townhall': return townHall(playerColours);
    case 'garage': return garage();
    case 'cottage': return cottage(colour);
    case 'burrow': return burrow();
    case 'launchpad': return launchPad();
    case 'quarry': return quarry();
    case 'mountain': return dragonMountain();
    case 'dragongate': return dragonGate();
    case 'engineshed': return engineShed();
    default: return comingSoon(colour);
  }
}
