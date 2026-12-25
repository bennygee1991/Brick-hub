/**
 * World 3 and 4's things, in felt, card and wood: washing lines and socks, rainbows, clock faces and weathervanes,
 * lanterns, the friends who talk, and the night village and golden clouds behind them. 1 unit = 1 tile.
 */
import * as THREE from 'three';
import { cone, cyl, mat, mergeStatic, put, rbox, sphere } from '../../hub/toy';
import type { LevelData, NpcKind } from './levels';
import { honkington, PAL } from './models';
import { ridePoint, type Ride } from './physics';
import { joint, paintOf, toy } from './toys';

const felt = (c: string) => mat(c, 0.95);
const NIGHT = '#23324A';
/** Shines by itself, whatever the light. */
const lit = (c: string) => { const m = mat(c, 0.6, c); m.emissiveIntensity = 0.9; return m; };
const blend = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
export const PUFF_PINK = blend('#FFFFFF', '#F2729B', 0.16);

function picture(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- washing lines and rainbows

const SOCKS: [string, string][] = [['#2EC4B6', '#FFF8EC'], ['#F2729B', '#FFD84D'], ['#C9A7FF', '#9EE6C9']];

const SOCK_FILES = ['sock_teal', 'sock_pink', 'sock_lilac'];

/** `floor(x, y)`: how far down the first solid tile under a post is. */
export function rideModel(r: Ride, floor: (x: number, y: number) => number): { group: THREE.Group; update(t: number, boing: number): void } {
  const g = new THREE.Group();
  if (r.kind === 'rainbow') {
    const N = 32, colours = ['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6'], pos: number[] = [], col: number[] = [], idx: number[] = [];
    const band = (top: number, deep: number, z0: number, z1: number, c: string) => {
      const at = pos.length / 3, k = new THREE.Color(c);
      for (let i = 0; i <= N; i++) {
        const p = ridePoint(r, i / N);
        pos.push(p.x, -p.y - top, z0, p.x, -p.y - top - deep, z1);
        col.push(k.r, k.g, k.b, k.r, k.g, k.b);
        if (i < N) { const a = at + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    };
    // The top to slide on, a cream edge, then six stripes facing you
    band(0, 0.001, -0.5, 0.5, colours[0]);
    band(0, 0.05, 0.5, 0.5, '#FFF8EC');
    colours.forEach((c, i) => band(0.05 + i * 0.13, 0.13, 0.5, 0.5, c));
    band(0.83, 0.05, 0.5, 0.5, '#FFF8EC');
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })));
    for (const x of [0, 1]) { const p = ridePoint(r, x); for (const [dx, dy, s] of [[-0.4, -0.6, 0.6], [0.4, -0.65, 0.65], [0, -0.35, 0.55]]) put(g, sphere(s, 12, 8), mat('#FFFFFF', 0.95), p.x + dx, -p.y + dy, 0.1, false).scale.set(1.2, 0.8, 0.9); }
    mergeStatic(g);
    return { group: g, update() {} };
  }
  const still = new THREE.Group();
  g.add(still);
  const wood = mat('#D9A066', 0.7), pts = Array.from({ length: 13 }, (_, i) => { const p = ridePoint(r, i / 12); return new THREE.Vector3(p.x, -p.y, 0.1); });
  put(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 6), mat('#FFF8EC', 0.8), 0, 0, 0, false);
  for (const [x, y] of [[r.x, r.y], [r.x2, r.y2]]) {
    const h = Math.max(1, floor(x, y));
    put(still, cyl(0.09, 0.11, h, 8), wood, x, -y - h / 2, -0.15);
    const top = toy('line_post');
    if (top) { top.position.set(x, -y, -0.1); g.add(top); }
    else put(still, rbox(0.9, 0.14, 0.14, 0.04, 1), wood, x, -y + 0.02, -0.1);
  }
  const len = Math.hypot(r.x2 - r.x, r.y2 - r.y);
  for (let d = 0.8; d < len - 0.4; d += 1.5) { const p = ridePoint(r, d / len); put(still, rbox(0.07, 0.24, 0.08, 0.02, 1), wood, p.x, -p.y - 0.04, 0.12, false); }
  mergeStatic(still);
  const socks = r.socks.map((s, i) => {
    const [a, b] = SOCKS[i % SOCKS.length], p = ridePoint(r, s), made = toy(SOCK_FILES[i % SOCKS.length]), k = made ?? new THREE.Group();
    if (!made) {
    for (let n = 0; n < 5; n++) put(k, cyl(0.22, 0.22, 0.17, 12), felt(n % 2 ? b : a), 0, -0.1 - n * 0.16, 0);
    put(k, sphere(0.24, 12, 8), felt(a), 0.12, -0.88, 0).scale.set(1.5, 0.85, 0.95);
    put(k, sphere(0.13, 10, 8), felt(b), 0.38, -0.9, 0).scale.set(1, 0.9, 1);
    mergeStatic(k);
    }
    k.position.set(p.x, -p.y, 0.1);
    g.add(k);
    return k;
  });
  return { group: g, update(t, boing) { socks.forEach((k, i) => { k.rotation.z = Math.sin(t * 1.6 + i * 1.3) * 0.12; k.scale.y = 1 - boing * 0.35 * Math.abs(Math.sin(boing * 9)); }); } };
}

// ---------------------------------------------------------------- weathervanes and clocks

/** A weathervane: two arms turning on a pole, with a fish, a teapot or a boot on top. The platforms sit at the arms' ends. */
export function vaneModel(r: number, phase: number, look: string, drop: number): { group: THREE.Group; arms: THREE.Group } {
  const group = new THREE.Group(), steel = mat('#94A3B8', 0.4), brass = mat('#FFD84D', 0.35, '#7A5233');
  if (look !== 'cog') put(group, cyl(0.1, 0.14, drop, 8), steel, 0, -drop / 2, -0.6);
  const top = new THREE.Group(); top.position.set(0, 0.55, -0.6); group.add(top);
  if (look === 'cog') {
    // Inside the clock tower: a big wooden cog turns the arms, and a little one turns the big one
    const wood = mat('#A86B3C', 0.7), gold = mat('#F5A524', 0.4);
    top.position.set(0, 0, -1.4);
    const gear = (R: number, teeth: number, x: number, y: number, m: THREE.Material) => { put(top, cyl(R, R, 0.3, 28), m, x, y, 0).rotation.x = Math.PI / 2; for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; put(top, rbox(0.34, 0.34, 0.3, 0.05, 1), m, x + Math.cos(a) * (R + 0.1), y + Math.sin(a) * (R + 0.1), 0).rotation.z = a; } };
    gear(1.9, 14, 0, 0, wood); gear(0.9, 8, 2.6, 1.4, gold);
  } else if (look === 'teapot') {
    put(top, sphere(0.42, 14, 10), brass, 0, 0.35, 0).scale.set(1.1, 0.85, 0.5);
    put(top, cyl(0.06, 0.1, 0.5, 8), brass, 0.55, 0.42, 0).rotation.z = -0.9;
    put(top, new THREE.TorusGeometry(0.2, 0.05, 8, 14, Math.PI), brass, -0.42, 0.35, 0).rotation.z = Math.PI / 2;
    put(top, sphere(0.08, 8, 6), brass, 0, 0.75, 0);
  } else if (look === 'boot') {
    put(top, rbox(0.34, 0.75, 0.24, 0.1, 2), brass, -0.1, 0.45, 0);
    put(top, rbox(0.72, 0.3, 0.26, 0.12, 2), brass, 0.1, 0.12, 0);
  } else {
    put(top, sphere(0.36, 14, 10), brass, 0, 0.3, 0).scale.set(1.5, 0.75, 0.4);
    put(top, cone(0.26, 0.42, 4), brass, -0.62, 0.3, 0).rotation.z = -Math.PI / 2;
    put(top, sphere(0.05, 8, 6), mat(PAL.ink), 0.32, 0.36, 0.13, false);
  }
  const arms = new THREE.Group(); arms.position.z = -0.6; group.add(arms);
  put(arms, cyl(0.28, 0.28, 0.4, 14), steel, 0, 0, 0).rotation.x = Math.PI / 2;
  for (const s of [0, Math.PI]) { const h = new THREE.Group(); h.rotation.z = -phase * Math.PI * 2 + s; put(h, rbox(r, 0.12, 0.1, 0.04, 1), steel, r / 2, 0, 0); arms.add(h); }
  mergeStatic(top);
  return { group, arms };
}

/** A big clock face behind its two hands. Each hand turns with the platform on its end. */
export function clockModel(r: number): THREE.Group {
  const g = new THREE.Group(), R = r + 0.9;
  const face = picture(512, 512, (x) => {
    x.fillStyle = '#FFF8EC'; x.beginPath(); x.arc(256, 256, 256, 0, 7); x.fill();
    x.fillStyle = '#23324A'; x.font = '700 58px Fredoka, ui-rounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; x.fillText(String(i), 256 + Math.cos(a) * 200, 260 + Math.sin(a) * 200); }
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshStandardMaterial({ map: face, roughness: 0.8, emissive: '#FFF1A8', emissiveIntensity: 0.25 }));
  disc.position.z = -1.5;
  g.add(disc);
  put(g, new THREE.TorusGeometry(R, 0.3, 10, 48), mat('#D9A066', 0.6), 0, 0, -1.45);
  return g;
}
export function handModel(r: number, long: boolean): THREE.Group {
  const g = new THREE.Group(), ink = mat(NIGHT, 0.5);
  put(g, rbox(r, long ? 0.16 : 0.26, 0.1, 0.05, 1), ink, r / 2, 0, long ? -0.9 : -1.1);
  put(g, cyl(0.3, 0.3, 0.2, 16), mat('#FFD84D', 0.35, '#7A5233'), 0, 0, -0.85).rotation.x = Math.PI / 2;
  return g;
}
/** The plank to stand on at the end of a hand, w wide: brass, so it reads as something to jump on. */
export function plankModel(w: number, colour = '#F5A524'): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(w, 0.2, 0.95, 0.07, 2), mat(colour, 0.4), w / 2, -0.1, 0);
  put(g, rbox(w - 0.24, 0.05, 0.98, 0.02, 1), mat('#FFF1A8', 0.4), w / 2, -0.1, 0.01, false);
  return g;
}

// ---------------------------------------------------------------- rides on water

/** A folded paper boat, or a big leaf, in place of the hay cart. Bobbin stands on its deck at y = 0. */
export function boatModel(look: string): { group: THREE.Group; update(t: number, moving: boolean): void } {
  const g = new THREE.Group(), inner = new THREE.Group(), made = look === 'leaf' ? null : toy(look === 'little' ? 'paper_boat_little' : 'paper_boat');
  g.add(inner);
  if (look === 'leaf') {
    put(inner, sphere(1, 20, 10), mat('#86CC63', 0.7), 1.5, -0.12, 0).scale.set(1.75, 0.14, 0.75);
    put(inner, cyl(0.03, 0.06, 1.2, 6), mat('#5DB143', 0.7), -0.5, 0.05, 0).rotation.z = 1.1;
    for (let i = 0; i < 4; i++) put(inner, rbox(0.05, 0.03, 0.9, 0.01, 1), mat('#5DB143', 0.8), 0.6 + i * 0.6, 0.02, 0, false).rotation.y = 0.5;
  } else if (made) inner.add(made);
  else {
    const hull = new THREE.Shape();
    hull.moveTo(-0.6, 0.35); hull.lineTo(0.35, -0.75); hull.lineTo(2.65, -0.75); hull.lineTo(3.6, 0.35); hull.lineTo(2.9, 0); hull.lineTo(0.1, 0); hull.closePath();
    for (const [z, c] of [[-0.55, '#FFF8EC'], [0.45, '#FFFFFF']] as const) put(inner, new THREE.ExtrudeGeometry(hull, { depth: 0.1, bevelEnabled: false }), mat(c, 0.9), 0, 0, z);
    put(inner, rbox(2.7, 0.08, 1, 0.03, 1), mat('#FFF1A8', 0.9), 1.5, -0.04, 0);
    if (look !== 'little') {
    const sail = new THREE.Shape(); sail.moveTo(-0.7, 0); sail.lineTo(0.7, 0); sail.lineTo(0, 1.3); sail.closePath();
    put(inner, new THREE.ExtrudeGeometry(sail, { depth: 0.06, bevelEnabled: false }), mat('#FFF8EC', 0.9), 1.5, 0, -0.52);
    put(inner, sphere(0.16, 10, 8), lit('#FFD84D'), 3.35, 0.62, 0).scale.y = 1.25;
    }
  }
  if (!made) mergeStatic(inner);
  return { group: g, update(t, moving) { inner.rotation.z = Math.sin(t * 2.2) * (moving ? 0.03 : 0.015); inner.position.y = Math.sin(t * 2.8) * 0.03; } };
}

// ---------------------------------------------------------------- lanterns

export function lanternModel(): { group: THREE.Group; update(t: number, on: boolean, dt: number): void } {
  const g = new THREE.Group(), made = toy('lantern');
  let swing: THREE.Object3D, paper: THREE.MeshStandardMaterial;
  if (made) {
    g.add(made);
    swing = joint(made, 'swing');
    paper = paintOf(made, 'paper')[0] ?? new THREE.MeshStandardMaterial();
    paper.emissive.set('#FFD84D'); paper.emissiveIntensity = 0;
  } else {
    put(g, cyl(0.04, 0.05, 1.5, 6), mat(PAL.woodDark, 0.7), -0.35, 0.75, -0.35);
    put(g, rbox(0.5, 0.06, 0.06, 0.02, 1), mat(PAL.woodDark, 0.7), -0.12, 1.45, -0.35);
    mergeStatic(g);
    swing = new THREE.Group();
    swing.position.set(0.08, 1.42, -0.3); g.add(swing);
    paper = new THREE.MeshStandardMaterial({ color: '#FFF8EC', roughness: 0.9, emissive: '#FFD84D', emissiveIntensity: 0 });
    put(swing, sphere(0.27, 14, 10), paper, 0, -0.45, 0).scale.y = 1.2;
    for (const y of [-0.14, -0.77]) put(swing, cyl(0.13, 0.13, 0.06, 12), mat('#E5484D', 0.6), 0, y, 0, false);
  }
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.75, 28), new THREE.MeshBasicMaterial({ color: '#FFF1A8', transparent: true, opacity: 0, depthWrite: false }));
  halo.position.set(0, -0.45, -0.1);
  swing.add(halo);
  let glow = 0;
  return {
    group: g,
    update(t, on, dt) {
      glow += ((on ? 1 : 0) - glow) * Math.min(1, dt * 4);
      paper.emissiveIntensity = glow * 1.1; paper.color.set('#FFF8EC').lerp(WARM, glow);
      (halo.material as THREE.MeshBasicMaterial).opacity = glow * (0.32 + Math.sin(t * 3) * 0.04);
      halo.visible = glow > 0.02;
      swing.rotation.z = Math.sin(t * 1.7) * (0.05 + glow * 0.06);
    },
  };
}
const WARM = new THREE.Color('#FFF1A8');

// ---------------------------------------------------------------- friends

const face = (g: THREE.Object3D, y: number, z: number, gap: number, sleepy = false) => {
  for (const s of [-1, 1]) { put(g, sphere(0.05, 10, 8), mat(PAL.ink, 0.3), gap * s, y, z, false).scale.y = sleepy ? 0.25 : 1.2; put(g, sphere(0.05, 8, 6), mat(PAL.pink, 0.9), (gap + 0.08) * s, y - 0.1, z - 0.02, false).scale.z = 0.4; }
  put(g, sphere(0.045, 8, 6), mat(PAL.nose, 0.4), 0, y - 0.07, z + 0.06, false);
};

/** Someone with something to say, facing you. */
export function npcModel(who: NpcKind): { group: THREE.Group; update(t: number, talking: boolean): void } {
  const g = new THREE.Group();
  if (who === 'countess') { const h = honkington(); h.group.scale.setScalar(0.75); g.add(h.group); return { group: g, update: (t) => h.update(t) }; }
  const made = toy(who === 'thimbleby' ? 'mrs_thimbleby' : who);
  if (made) {
    g.add(made);
    const part = (n: string) => joint(made, n), person = part('person'), head = part('head'), eyes = part('eyes'), mouth = part('mouth'), arm = part('arm_l'), tail = part('tail'), y0 = eyes.position.y;
    return {
      group: g,
      update(t, talking) {
        // Dozy yawns now and then, whatever else is going on
        const yawn = who === 'dozy' ? Math.max(0, Math.sin(t * 0.9) - 0.75) * 4 : 0;
        mouth.scale.set(1 + yawn * 0.6, Math.max(0.12, talking ? 0.4 + Math.abs(Math.sin(t * 9)) * 0.8 : yawn * 1.7), 1);
        head.rotation.x = -yawn * 0.35; head.rotation.z = Math.sin(t * 1.2) * 0.06;
        eyes.scale.y = Math.max(0.12, Math.sin(t * 1.3) > 0.985 ? 0.12 : 1 - yawn * 0.9); eyes.position.y = y0;
        if (who !== 'owl') arm.rotation.x = talking ? -0.5 - Math.sin(t * 5) * 0.4 : 0;
        tail.rotation.z = Math.sin(t * 1.5) * 0.08;
        person.scale.y = 1 + Math.sin(t * 2) * 0.012;
      },
    };
  }
  const body = new THREE.Group(); g.add(body);
  const head = new THREE.Group();
  if (who === 'owl') {
    put(body, sphere(0.42, 16, 12), felt('#A86B3C'), 0, 0.5, 0).scale.set(1, 1.2, 0.9);
    put(body, sphere(0.3, 14, 10), felt('#FFF1DC'), 0, 0.42, 0.2).scale.set(1, 1.1, 0.5);
    head.position.y = 0.95; body.add(head);
    for (const s of [-1, 1]) { put(head, sphere(0.14, 12, 8), mat('#FFFFFF', 0.4), 0.15 * s, 0, 0.28, false).scale.z = 0.5; put(head, sphere(0.07, 10, 8), mat(PAL.ink, 0.3), 0.15 * s, 0, 0.36, false); put(head, cone(0.09, 0.22, 4), felt('#7A5233'), 0.26 * s, 0.24, 0, false); }
    put(head, cone(0.06, 0.14, 4), mat('#F5A524', 0.4), 0, -0.1, 0.4, false).rotation.x = Math.PI;
  } else {
    const gran = who === 'thimbleby', fur = gran ? '#C8B6A6' : '#D9A066';
    put(body, sphere(0.36, 16, 12), felt(gran ? '#8B5CF6' : fur), 0, 0.38, 0).scale.set(1, 1.1, 0.9);
    put(body, sphere(0.26, 14, 10), felt(gran ? '#FFF8EC' : '#FFF1DC'), 0, 0.33, 0.16).scale.set(1, 1.1, 0.55);
    for (const s of [-1, 1]) { put(body, sphere(0.1, 10, 8), felt(fur), 0.36 * s, 0.45, 0.12).scale.set(0.8, 1.3, 0.8); put(body, sphere(0.12, 10, 8), felt(fur), 0.16 * s, 0.05, 0.12).scale.y = 0.5; }
    head.position.y = 0.92; body.add(head);
    put(head, sphere(0.32, 18, 14), felt(fur), 0, 0, 0).scale.set(1.08, 0.95, 1);
    put(head, sphere(0.17, 12, 10), felt('#FFF1DC'), 0, -0.1, 0.2).scale.set(1.2, 0.8, 0.8);
    for (const s of [-1, 1]) { put(head, sphere(gran ? 0.17 : 0.13, 12, 8), felt(fur), 0.27 * s, 0.24, -0.02).scale.z = 0.45; put(head, sphere(gran ? 0.11 : 0.08, 10, 8), felt(PAL.pink), 0.27 * s, 0.24, 0.05, false).scale.z = 0.3; }
    face(head, 0.02, 0.3, 0.13, !gran);
    if (gran) {
      // Round glasses, a bun with a pin through it, and a tape measure
      for (const s of [-1, 1]) put(head, new THREE.TorusGeometry(0.09, 0.014, 6, 18), mat('#FFD84D', 0.3), 0.13 * s, 0.02, 0.33, false);
      put(head, sphere(0.15, 12, 8), felt('#FFF8EC'), 0, 0.36, -0.05);
      put(head, cyl(0.012, 0.012, 0.46, 5), mat('#CBD5E1', 0.3), 0, 0.38, -0.05, false).rotation.z = 1;
      put(body, new THREE.TorusGeometry(0.28, 0.035, 6, 20), mat('#FFD84D', 0.6), 0, 0.66, 0.02, false).rotation.x = 1.5;
    } else {
      // A long nightcap, and the lamplighter's pole
      put(head, cone(0.27, 0.5, 14), felt('#3B5BDB'), 0.05, 0.42, -0.02).rotation.z = -0.35;
      put(head, new THREE.TorusGeometry(0.24, 0.06, 8, 18), felt('#FFF8EC'), 0, 0.22, 0).rotation.x = Math.PI / 2;
      put(head, sphere(0.09, 10, 8), felt('#FFF8EC'), 0.24, 0.62, -0.02, false);
      put(body, cyl(0.03, 0.03, 2.3, 6), mat(PAL.woodDark, 0.7), 0.44, 1.05, 0.12);
      put(body, sphere(0.1, 10, 8), lit('#FFD84D'), 0.44, 2.25, 0.12, false);
    }
  }
  const mouth = put(head, sphere(0.055, 10, 8), mat('#B5523B', 0.8), 0, who === 'owl' ? -0.24 : -0.16, who === 'owl' ? 0.3 : 0.33, false);
  mouth.name = 'mouth'; head.name = 'head';
  for (const c of [...head.children]) if (c !== mouth) (c as THREE.Mesh).userData.head = true;
  return {
    group: g,
    update(t, talking) {
      // Dozy yawns now and then, whatever else is going on
      const yawn = who === 'dozy' ? Math.max(0, Math.sin(t * 0.9) - 0.75) * 4 : 0;
      mouth.scale.set(1 + yawn * 0.6, Math.max(0.15, talking ? 0.5 + Math.abs(Math.sin(t * 9)) * 0.9 : yawn * 1.8), 0.5);
      head.rotation.x = -yawn * 0.35; head.rotation.z = Math.sin(t * 1.2) * 0.06;
      body.scale.y = 1 + Math.sin(t * 2) * 0.015;
    },
  };
}

/** One bouncy cloud, as one shape. */
let puff: THREE.BufferGeometry | null = null;
export function puffGeo(): THREE.BufferGeometry {
  if (puff) return puff;
  const g = new THREE.Group(), m = mat('#FFFFFF', 0.95);
  for (const [x, y, s] of [[-0.27, 0.2, 0.36], [0.27, 0.22, 0.38], [0, 0.3, 0.4], [-0.1, 0.02, 0.36], [0.18, 0, 0.34]]) put(g, sphere(s, 12, 8), m, x, y, 0).scale.set(1.05, 0.72, 1.6);
  mergeStatic(g);
  puff = (g.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh).geometry;
  puff.userData.shared = true;
  return puff;
}

// ---------------------------------------------------------------- behind the page

export interface Backdrop { group: THREE.Group; update(t: number): void }

/** Rows of houses with lit windows under a big moon, and strings of little lanterns between them. */
export function villageBackdrop(d: LevelData, groundTop: number): Backdrop {
  const g = new THREE.Group(), w0 = -30, w1 = d.grid.w + 30;
  const windows: THREE.Matrix4[] = [], m4 = new THREE.Matrix4();
  const row = (z: number, base: number, colour: string, wide: number, tall: number, seed: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(w0, -d.grid.h - 20); sh.lineTo(w0, base);
    let x = w0, n = seed;
    while (x < w1) {
      n = (n * 16807) % 2147483647;
      const w = wide * (0.8 + ((n >> 4) % 50) / 100), h = tall * (0.6 + ((n >> 9) % 70) / 100), roof = w * (0.35 + ((n >> 13) % 30) / 100);
      sh.lineTo(x, base + h); sh.lineTo(x + w / 2, base + h + roof); sh.lineTo(x + w, base + h); sh.lineTo(x + w, base);
      const cols = Math.max(1, Math.floor(w / 1.6));
      for (let r = 0; r * 1.7 + 1.1 < h + 2; r++) for (let c = 0; c < cols; c++) if (((n >> (r + c)) & 3) !== 0) windows.push(m4.clone().makeTranslation(x + (w / (cols + 1)) * (c + 1), base + h - 0.9 - r * 1.7, z + 0.03));
      x += w + ((n >> 6) % 3) * 0.25;
    }
    sh.lineTo(w1, -d.grid.h - 20);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat(colour, 1));
    m.position.z = z;
    g.add(m);
  };
  row(-26, groundTop + 3.5, '#C9A7FF', 7, 5, 11);
  row(-16, groundTop + 1.8, '#8B5CF6', 6, 4.5, 23);
  row(-8.5, groundTop - 0.5, '#5B3FA8', 5, 4, 37);
  const on = new THREE.Color('#FFF1A8'), off = new THREE.Color('#8B5CF6').lerp(new THREE.Color('#23324A'), 0.35);
  const panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.6, 0.75), new THREE.MeshBasicMaterial({ color: '#FFFFFF', fog: false }), windows.length);
  windows.forEach((m, i) => { panes.setMatrixAt(i, m); panes.setColorAt(i, i % 6 ? on : off); });
  panes.frustumCulled = false;
  g.add(panes);
  // The moon and its lilac halo travel with the page
  const mx = Math.min(d.grid.w * 0.25, 30), my = groundTop + 13;
  for (const [r, c, z, op] of [[4.1, '#C9A7FF', -40.2, 0.35], [2.9, '#FFF1A8', -40, 1]] as const) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: op < 1, opacity: op }));
    m.position.set(mx, my, z); m.name = 'moon'; g.add(m);
  }
  // Stars
  const stars = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 6), new THREE.MeshBasicMaterial({ color: '#FFF8EC', fog: false }), 90);
  for (let i = 0; i < 90; i++) { const s = 0.6 + (i % 4) * 0.35; stars.setMatrixAt(i, m4.makeScale(s, s, 1).setPosition(w0 + ((i * 47.3) % (w1 - w0)), groundTop + 7 + ((i * 7.7) % 16), -41)); }
  g.add(stars);
  // Strings of little lanterns
  const bulbs: { x: number; y: number; c: string }[] = [], cords: THREE.BufferGeometry[] = [];
  for (let x = -6; x < d.grid.w + 6; x += 13) {
    const y = groundTop + 6.3 + ((x * 3) % 4) * 0.4, pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(x + i * 1.5, y - Math.sin((i / 8) * Math.PI) * 1.2, -6.8));
    cords.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.025, 4));
    for (let i = 1; i < 8; i++) bulbs.push({ x: pts[i].x, y: pts[i].y - 0.2, c: i % 2 ? '#F5A524' : '#F2729B' });
  }
  const strings = new THREE.Group();
  for (const c of cords) put(strings, c, mat('#FFF8EC', 0.8), 0, 0, 0, false);
  mergeStatic(strings);
  g.add(strings);
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), bulbs.length);
  bulbs.forEach((b, i) => { lamps.setMatrixAt(i, m4.makeScale(1, 1.25, 1).setPosition(b.x, b.y, -6.8)); lamps.setColorAt(i, new THREE.Color(b.c)); });
  lamps.frustumCulled = false;
  g.add(lamps);
  let next = 3;
  return {
    group: g,
    update(t) {
      if (t < next || !windows.length) return;
      next = t + 3;
      const i = Math.floor((t * 7919) % windows.length), c = new THREE.Color();
      panes.getColorAt(i, c);
      panes.setColorAt(i, c.g > 0.7 ? off : on);
      panes.instanceColor!.needsUpdate = true;
    },
  };
}

/** Mrs Thimbleby's attic: a plank wall, a moonlit skylight, and shelves of jars and reels. */
export function atticBackdrop(d: LevelData): Backdrop {
  const g = new THREE.Group(), W = d.grid.w + 40, H = d.grid.h + 24;
  const planks = picture(256, 256, (x) => {
    x.fillStyle = '#7A5233'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; x.fillRect(0, i * 64, 256, 62); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, i * 64 + 61, 256, 3); }
  });
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(W / 6, H / 6);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: planks, roughness: 1 }));
  wall.position.set(d.grid.w / 2, -d.grid.h / 2, -5);
  g.add(wall);
  const still = new THREE.Group(); g.add(still);
  for (let x = 6; x < d.grid.w; x += 24) {
    // A round skylight, its moonbeam falling across the boards
    const y = -3.6;
    const sky = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), new THREE.MeshBasicMaterial({ color: '#2B2F6B' })); sky.position.set(x + 8, y, -4.9); g.add(sky);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshBasicMaterial({ color: '#FFF1A8' })); moon.position.set(x + 8.4, y + 0.3, -4.88); g.add(moon);
    put(still, new THREE.TorusGeometry(1.75, 0.16, 8, 32), mat('#D9A066', 0.7), x + 8, y, -4.8);
    put(still, rbox(3.4, 0.12, 0.12, 0.03, 1), mat('#D9A066', 0.7), x + 8, y, -4.8); put(still, rbox(0.12, 3.4, 0.12, 0.03, 1), mat('#D9A066', 0.7), x + 8, y, -4.8);
    const sh = new THREE.Shape(); sh.moveTo(-1.5, 0); sh.lineTo(1.5, 0); sh.lineTo(5.5, -11); sh.lineTo(0.5, -11); sh.closePath();
    const beam = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: '#FFF1A8', transparent: true, opacity: 0.1, depthWrite: false })); beam.position.set(x + 8, y, -4); g.add(beam);
    // A shelf of reels and button jars
    put(still, rbox(8, 0.18, 0.7, 0.04, 1), mat('#A86B3C', 0.8), x - 1, -7.4, -4.5);
    for (let i = 0; i < 6; i++) {
      const c = ['#E5484D', '#2EC4B6', '#FFD84D', '#C9A7FF', '#3BA7E8', '#F2729B'][i];
      if (i % 2) { put(still, cyl(0.32, 0.32, 0.6, 12), mat(c, 0.7), x - 4.2 + i * 1.3, -6.95, -4.5); for (const e of [-0.36, 0.36]) put(still, cyl(0.42, 0.42, 0.1, 12), mat('#D9A066', 0.7), x - 4.2 + i * 1.3, -6.95 + e, -4.5); }
      else { put(still, cyl(0.4, 0.4, 0.85, 12), mat('#BFE6FF', 0.3), x - 4.2 + i * 1.3, -6.88, -4.5); put(still, cyl(0.3, 0.3, 0.16, 12), mat('#E5484D', 0.6), x - 4.2 + i * 1.3, -6.38, -4.5); for (let k = 0; k < 4; k++) put(still, sphere(0.11, 8, 6), mat(['#F2729B', '#FFD84D', '#2EC4B6', '#8B5CF6'][k], 0.5), x - 4.4 + i * 1.3 + (k % 2) * 0.3, -7.1 + (k >> 1) * 0.25, -4.15, false); }
    }
  }
  mergeStatic(still);
  return { group: g, update() {} };
}

/** Above the clouds at golden hour. */
export function cloudBackdrop(d: LevelData, groundTop: number): Backdrop {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 10, 6), rows: [number, number, string, number][] = [[-30, 5, '#C9A7FF', 4.2], [-20, 2, '#FFC2A1', 3.4], [-10, -1.5, '#FFF1A8', 2.6]];
  const m4 = new THREE.Matrix4(), banks: THREE.InstancedMesh[] = [];
  for (const [z, y, c, r] of rows) {
    const n = Math.ceil((d.grid.w + 70) / (r * 0.8)), im = new THREE.InstancedMesh(geo, mat(c, 1), n * 2);
    for (let i = 0; i < n * 2; i++) { const s = r * (0.7 + ((i * 37) % 10) / 16); m4.makeScale(s * 1.25, s * 0.85, s * 0.5).setPosition(-35 + (i % n) * r * 0.8, groundTop + y + Math.sin(i * 1.9) * r * 0.35 - (i >= n ? r * 1.4 : 0), z); im.setMatrixAt(i, m4); }
    im.frustumCulled = false;
    g.add(im); banks.push(im);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(d.grid.w + 90, 60), mat('#FFF1A8', 1)); floor.position.set(d.grid.w / 2, groundTop - 33, -10.5); g.add(floor);
  for (const [r, c, z] of [[5.4, '#FFF1A8', -44.1], [3.6, '#FFD84D', -44]] as const) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: r > 5 ? 0.45 : 1 })); m.position.set(22, groundTop + 10, z); g.add(m); }
  return { group: g, update(t) { banks.forEach((b, i) => { b.position.x = Math.sin(t * 0.05 + i) * 1.2; }); } };
}
