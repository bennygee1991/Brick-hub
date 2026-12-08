/**
 * Bobbin's world in felt, card and wood: Bobbin, Wisp, the baddies, the
 * moving platforms, collectables and scenery. 1 unit = 1 tile.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import type { Baddie } from './sim';
import type { DecoKind } from './levels';
import type { Outfit } from './outfits';

export const PAL = {
  fur: '#B08968', furDark: '#8A6A4F', cream: '#FFF1DC', pink: '#F7A8B8', nose: '#E86A8A', ink: '#2B2320',
  teal: '#2EC4B6', silver: '#C0C7D1', gold: '#FFC93C', goldDark: '#C98A12', marmalade: '#F28C28', buttercup: '#FFD23F', paper: '#FFF8EC',
  wood: '#B98552', woodDark: '#7A5233', hay: '#F2C75C', hayDark: '#C99A3A', leaf: '#6CC24A',
};

const felt = (c: string) => mat(c, 0.95);

// ---------------------------------------------------------------- Bobbin

export interface BobbinLook {
  speed: number; air: boolean; vy: number; glide: boolean; scamper: boolean; facing: 1 | -1;
  tumble: number; flash: boolean; bubble: boolean;
}

export interface BobbinModel {
  group: THREE.Group;
  setOutfit(o: Outfit): void;
  update(dt: number, t: number, s: BobbinLook): void;
}

export function bobbinModel(outfit: Outfit): BobbinModel {
  const group = new THREE.Group();
  const turn = new THREE.Group();
  group.add(turn);
  const body = new THREE.Group();
  body.position.y = 0.3;
  turn.add(body);
  // Body and tummy
  put(body, sphere(0.24, 18, 14), felt(PAL.fur), 0, 0, 0).scale.set(1, 1.05, 0.95);
  put(body, sphere(0.17, 14, 10), felt(PAL.cream), 0, -0.02, 0.1).scale.set(1, 1.05, 0.7);
  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.3, 0.02);
  body.add(head);
  put(head, sphere(0.22, 20, 16), felt(PAL.fur), 0, 0, 0).scale.set(1.05, 0.95, 1);
  put(head, sphere(0.12, 14, 10), felt(PAL.cream), 0, -0.07, 0.15).scale.set(1.2, 0.85, 0.9);
  put(head, sphere(0.045, 10, 8), mat(PAL.nose, 0.4), 0, -0.04, 0.27);
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(0.085 * s, 0.03, 0.19);
    put(e, sphere(0.045, 12, 10), mat(PAL.ink, 0.25), 0, 0, 0).scale.set(1, 1.2, 0.7);
    put(e, sphere(0.016, 8, 6), mat('#FFFFFF', 0.2), 0.014, 0.022, 0.03, false);
    head.add(e);
    eyes.push(e);
    put(head, sphere(0.035, 10, 8), mat(PAL.pink, 0.9), 0.15 * s, -0.06, 0.15, false).scale.set(1.3, 0.8, 0.5);
    // Whiskers
    for (const k of [-1, 1]) {
      const wsk = put(head, cyl(0.004, 0.004, 0.16, 4), mat('#6B5545', 0.8), 0.1 * s, -0.05 + k * 0.015, 0.22, false);
      wsk.rotation.z = Math.PI / 2 + k * 0.15 * s;
    }
  }
  // Big round ears
  const ears: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(0.17 * s, 0.17, -0.02);
    head.add(ear);
    put(ear, cyl(0.13, 0.13, 0.04, 20), felt(PAL.fur), 0, 0, 0).rotation.x = Math.PI / 2;
    put(ear, cyl(0.09, 0.09, 0.045, 20), felt(PAL.pink), 0, 0, 0.005).rotation.x = Math.PI / 2;
    ear.rotation.z = -0.3 * s;
    ears.push(ear);
  }
  // Thimble helmet
  const helmet = new THREE.Group();
  helmet.position.set(0, 0.15, 0);
  head.add(helmet);
  const thimbleMat = mat(outfit.thimble, 0.25);
  const dimpleMat = mat(outfit.dimple, 0.35);
  put(helmet, cyl(0.15, 0.18, 0.2, 22), thimbleMat, 0, 0.08, 0);
  put(helmet, sphere(0.15, 22, 10), thimbleMat, 0, 0.18, 0).scale.set(1, 0.35, 1);
  put(helmet, cyl(0.19, 0.19, 0.035, 22), thimbleMat, 0, -0.02, 0);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI - Math.PI / 2 + (r ? 0.22 : 0);
    put(helmet, sphere(0.018, 6, 5), dimpleMat, Math.sin(a) * (0.16 - r * 0.012), 0.04 + r * 0.08, Math.cos(a) * (0.16 - r * 0.012), false);
  }
  const topper = new THREE.Group();
  topper.position.y = 0.24;
  helmet.add(topper);
  // Scarf: a ring round the neck and a long tail that flutters behind
  const scarf = new THREE.Group();
  scarf.position.set(0, 0.17, 0);
  body.add(scarf);
  const scarfMats: THREE.MeshStandardMaterial[] = [];
  const scarfRing = put(scarf, new THREE.TorusGeometry(0.17, 0.05, 8, 20), felt(outfit.scarf[0]), 0, 0, 0);
  scarfRing.rotation.x = Math.PI / 2;
  const tail: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const m = put(scarf, rbox(0.11, 0.035, 0.13, 0.015, 2), felt(outfit.scarf[i % outfit.scarf.length]), 0, 0, 0);
    tail.push(m);
  }
  // Glider canopy: the scarf held up overhead
  const canopy = new THREE.Group();
  canopy.position.set(0, 0.75, 0);
  canopy.visible = false;
  body.add(canopy);
  const canopyPieces: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.24;
    const m = put(canopy, rbox(0.15, 0.03, 0.34, 0.015, 2), felt(outfit.scarf[i % outfit.scarf.length]), Math.sin(a) * 0.55, Math.cos(a) * 0.12 - 0.12, 0);
    m.rotation.z = -a;
    canopyPieces.push(m);
  }
  // Arms, legs, tail
  const limb = (x: number, y: number, r: number, len: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, 0);
    body.add(p);
    put(p, cyl(r, r * 0.9, len, 8), felt(PAL.fur), 0, -len / 2, 0);
    put(p, sphere(r * 1.25, 8, 6), felt(PAL.pink), 0, -len, 0.01);
    return p;
  };
  const arms = [limb(-0.22, 0.08, 0.04, 0.17), limb(0.22, 0.08, 0.04, 0.17)];
  const legs = [limb(-0.1, -0.17, 0.05, 0.13), limb(0.1, -0.17, 0.05, 0.13)];
  for (const l of legs) (l.children[1] as THREE.Mesh).scale.set(1.2, 0.7, 1.6);
  const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.12, -0.2), new THREE.Vector3(0, -0.1, -0.38), new THREE.Vector3(0, 0.08, -0.48), new THREE.Vector3(0, 0.2, -0.42)]);
  const tailMesh = put(body, new THREE.TubeGeometry(tailCurve, 16, 0.022, 6, false), felt(PAL.pink), 0, 0, 0, false);

  const setOutfit = (o: Outfit) => {
    thimbleMat.color.set(o.thimble);
    dimpleMat.color.set(o.dimple);
    scarfRing.material = felt(o.scarf[0]);
    tail.forEach((m, i) => { m.material = felt(o.scarf[i % o.scarf.length]); });
    canopyPieces.forEach((m, i) => { m.material = felt(o.scarf[i % o.scarf.length]); });
    topper.clear();
    if (o.topper === 'leaf') { const l = put(topper, sphere(0.07, 8, 6), felt('#4FAE3C'), 0.03, 0, 0); l.scale.set(1.4, 0.4, 0.8); }
    if (o.topper === 'stalk') put(topper, cyl(0.02, 0.03, 0.1, 6), mat('#6B4426', 0.8), 0, 0.03, 0);
    if (o.topper === 'feather') { const f = put(topper, sphere(0.05, 8, 6), felt('#3A3045'), 0, 0.06, -0.04); f.scale.set(0.5, 2, 0.5); f.rotation.x = -0.4; }
    if (o.topper === 'star') { const st = put(topper, new THREE.OctahedronGeometry(0.06), mat('#FFE14D', 0.3, '#806A00'), 0, 0.05, 0); st.scale.set(1, 1, 0.5); }
  };
  void scarfMats;
  setOutfit(outfit);
  group.scale.setScalar(1.05);

  let phase = 0, blink = 2, look = 0;
  const flutter = new Array(9).fill(0);
  return {
    group, setOutfit,
    update(dt, t, s) {
      const target = s.facing > 0 ? 0.7 : Math.PI - 0.7;
      turn.rotation.y += (target - turn.rotation.y) * Math.min(1, dt * 14);
      phase += dt * (6 + s.speed * 12) * (s.air ? 0 : 1);
      const run = Math.sin(phase);
      const going = s.speed > 0.08 && !s.air;
      // Legs and arms
      legs[0].rotation.x = going ? run * 0.9 : s.air ? -0.5 : 0;
      legs[1].rotation.x = going ? -run * 0.9 : s.air ? 0.3 : 0;
      const armUp = s.glide || s.scamper ? Math.PI * 0.95 : 0;
      arms[0].rotation.z = s.glide ? -2.7 : -0.25 - (s.air && !s.glide ? 0.8 : 0);
      arms[1].rotation.z = s.glide ? 2.7 : 0.25 + (s.air && !s.glide ? 0.8 : 0);
      arms[0].rotation.x = going ? -run * 0.8 : s.scamper ? -armUp : Math.sin(t * 2) * 0.05;
      arms[1].rotation.x = going ? run * 0.8 : s.scamper ? -armUp : -Math.sin(t * 2) * 0.05;
      // Bounce, squash and lean
      const bob = going ? Math.abs(run) * 0.06 : Math.sin(t * 2.4) * 0.012;
      body.position.y = 0.3 + bob;
      const stretch = s.air ? THREE.MathUtils.clamp(-s.vy * 0.012, -0.12, 0.15) : 0;
      body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
      body.rotation.z = 0;
      turn.rotation.x = going ? 0.12 : 0;
      // Tumbling round and round
      body.rotation.x = s.tumble > 0 ? s.tumble * Math.PI * 4 : 0;
      // Glider canopy
      canopy.visible = s.glide;
      tail.forEach((m) => { m.visible = !s.glide; });
      if (s.glide) canopy.rotation.z = Math.sin(t * 3) * 0.05;
      // Scarf tail streams out behind and flutters
      const wind = s.air ? 1 : s.speed;
      for (let i = 0; i < tail.length; i++) {
        flutter[i] += dt * (8 + i);
        const k = (i + 1) / tail.length;
        tail[i].position.set(Math.sin(flutter[i]) * 0.02 * wind, -0.02 - k * 0.12 * (1 - wind * 0.7) + Math.sin(t * 9 + i * 0.8) * 0.03 * wind, -0.15 - i * 0.075 * (0.4 + wind * 0.6));
        tail[i].rotation.x = 0.3 + (1 - wind) * 0.9;
      }
      tailMesh.rotation.y = Math.sin(t * 3) * 0.3;
      // Ears twitch, eyes blink, head looks around when standing
      blink -= dt;
      const shut = blink < 0.1;
      if (blink < 0) blink = 2 + Math.random() * 3;
      for (const e of eyes) e.scale.y = shut ? 0.15 : 1;
      ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 7 + i) * (going ? 0.15 : 0.04); });
      look += ((s.speed < 0.05 && !s.air ? Math.sin(t * 0.7) * 0.4 : 0) - look) * Math.min(1, dt * 3);
      head.rotation.y = look;
      // Bump flash
      group.visible = !s.flash || Math.floor(t * 14) % 2 === 0;
    },
  };
}

// ---------------------------------------------------------------- Wisp

export interface WispModel { group: THREE.Group; light: THREE.PointLight; update(dt: number, t: number, glow: number): void }

export function wispModel(): WispModel {
  const group = new THREE.Group();
  const lantern = new THREE.Group();
  group.add(lantern);
  put(lantern, cyl(0.07, 0.09, 0.03, 10), mat(PAL.woodDark, 0.6), 0, -0.1, 0);
  put(lantern, cyl(0.05, 0.08, 0.04, 10), mat(PAL.woodDark, 0.6), 0, 0.1, 0);
  put(lantern, new THREE.TorusGeometry(0.035, 0.008, 6, 10), mat(PAL.woodDark, 0.6), 0, 0.15, 0);
  const glass = new THREE.Mesh(cyl(0.075, 0.075, 0.17, 12, ), new THREE.MeshStandardMaterial({ color: '#FFF8D0', transparent: true, opacity: 0.35, roughness: 0.1 }));
  lantern.add(glass);
  const bug = new THREE.MeshStandardMaterial({ color: '#FFF27A', emissive: '#FFE14D', emissiveIntensity: 1.6 });
  const glow = new THREE.Mesh(sphere(0.045, 10, 8), bug);
  lantern.add(glow);
  const wings: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(sphere(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: '#E6F7FF', transparent: true, opacity: 0.6 }));
    w.scale.set(1.2, 0.3, 0.6);
    w.position.set(0.09 * s, 0.13, -0.02);
    lantern.add(w);
    wings.push(w);
  }
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.35, 24), new THREE.MeshBasicMaterial({ color: '#FFE88A', transparent: true, opacity: 0.25, depthWrite: false }));
  halo.position.z = -0.05;
  group.add(halo);
  const light = new THREE.PointLight('#FFD86B', 1.2, 4.5, 1.6);
  group.add(light);
  return {
    group, light,
    update(_dt, t, g) {
      wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.4 + Math.sin(t * 40) * 0.5); });
      bug.emissiveIntensity = 1.4 + g * 2.2 + Math.sin(t * 6) * 0.2;
      halo.scale.setScalar(1 + g * 1.4 + Math.sin(t * 5) * 0.05);
      (halo.material as THREE.MeshBasicMaterial).opacity = 0.22 + g * 0.35;
      light.intensity = 1 + g * 2.5;
      lantern.rotation.z = g > 0.2 ? Math.sin(t * 18) * 0.35 * g : Math.sin(t * 2) * 0.1;
    },
  };
}

// ---------------------------------------------------------------- baddies

export interface BaddieModel { group: THREE.Group; update(dt: number, t: number, b: Baddie): void }

function eyesOn(parent: THREE.Object3D, x: number, y: number, z: number, r: number, gap: number, sleepy = false) {
  const out: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    put(parent, sphere(r * 1.5, 10, 8), mat('#FFFFFF', 0.4), x + gap * s, y, z, false).scale.set(1, 1.1, 0.6);
    const p = put(parent, sphere(r, 10, 8), mat(PAL.ink, 0.3), x + gap * s, y - (sleepy ? r * 0.4 : 0), z + r * 0.7, false);
    if (sleepy) p.scale.y = 0.3;
    out.push(p);
  }
  return out;
}

function dizzyStars(parent: THREE.Object3D, y: number) {
  const g = new THREE.Group();
  g.position.y = y;
  for (let i = 0; i < 3; i++) {
    const s = put(g, new THREE.OctahedronGeometry(0.07), mat('#FFE14D', 0.3, '#806A00'), Math.cos((i / 3) * Math.PI * 2) * 0.3, 0, Math.sin((i / 3) * Math.PI * 2) * 0.3, false);
    s.scale.z = 0.5;
  }
  g.visible = false;
  parent.add(g);
  return g;
}

export function baddieModel(kind: Baddie['kind']): BaddieModel {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  let stars: THREE.Group | null = null;
  let spin = 0;
  switch (kind) {
    case 'beetle': {
      const shell = put(inner, sphere(0.36, 18, 12, ), mat('#FFC93C', 0.35), 0, 0.3, 0);
      shell.scale.set(1.15, 0.8, 0.95);
      for (const x of [-0.14, 0.06, 0.24]) put(inner, rbox(0.08, 0.5, 0.66, 0.03, 2), mat('#3A3045', 0.5), x, 0.32, 0, false).scale.set(1, 0.95, 1);
      put(inner, sphere(0.2, 14, 10), mat('#3A3045', 0.5), 0.34, 0.24, 0);
      eyesOn(inner, 0.42, 0.3, 0.12, 0.04, 0.09);
      for (const s of [-1, 1]) { const a = put(inner, cyl(0.012, 0.012, 0.24, 4), mat('#3A3045'), 0.44, 0.5, 0.08 * s, false); a.rotation.z = -0.6; put(inner, sphere(0.035, 6, 5), mat('#F2729B'), 0.52, 0.6, 0.08 * s, false); }
      for (const s of [-1, 1]) { const w = new THREE.Mesh(sphere(0.16, 10, 6), new THREE.MeshStandardMaterial({ color: '#E6F7FF', transparent: true, opacity: 0.55 })); w.scale.set(1.2, 0.3, 0.6); w.position.set(-0.05, 0.58, 0.18 * s); w.name = 'wing'; inner.add(w); }
      for (const x of [-0.2, 0, 0.2]) for (const s of [-1, 1]) put(inner, cyl(0.025, 0.025, 0.14, 4), mat('#3A3045'), x, 0.06, 0.25 * s, false);
      stars = dizzyStars(group, 0.8);
      break;
    }
    case 'puffball': {
      const fluff = new THREE.Group();
      inner.add(fluff);
      put(fluff, sphere(0.34, 16, 12), mat('#FFFFFF', 0.95), 0, 0.38, 0);
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, b = (i % 5) / 5 * Math.PI - Math.PI / 2;
        put(fluff, sphere(0.12, 8, 6), mat('#F4F1FF', 0.95), Math.cos(a) * Math.cos(b) * 0.33, 0.38 + Math.sin(b) * 0.33, Math.sin(a) * Math.cos(b) * 0.33, false);
      }
      eyesOn(inner, 0, 0.44, 0.31, 0.04, 0.1);
      put(inner, sphere(0.05, 8, 6), mat('#F2A0A8', 0.9), -0.17, 0.33, 0.27, false).scale.set(1, 0.6, 0.4);
      put(inner, sphere(0.05, 8, 6), mat('#F2A0A8', 0.9), 0.17, 0.33, 0.27, false).scale.set(1, 0.6, 0.4);
      break;
    }
    case 'gosling': {
      put(inner, sphere(0.3, 16, 12), felt('#FFE27A'), 0, 0.3, 0).scale.set(1.1, 1, 0.95);
      put(inner, sphere(0.2, 14, 10), felt('#FFE27A'), 0.08, 0.62, 0);
      const beak = put(inner, cone(0.08, 0.2, 8), mat('#F5A524', 0.4), 0.3, 0.58, 0);
      beak.rotation.z = -Math.PI / 2;
      beak.name = 'beak';
      eyesOn(inner, 0.2, 0.68, 0.1, 0.03, 0.08);
      // A tiny acorn-cup helmet
      put(inner, sphere(0.16, 14, 8, ), mat('#8A5A34', 0.6), 0.06, 0.76, 0).scale.set(1, 0.55, 1);
      put(inner, cyl(0.015, 0.02, 0.07, 6), mat('#5C3A20'), 0.06, 0.86, 0);
      for (const s of [-1, 1]) put(inner, sphere(0.12, 10, 8), felt('#FFD24F'), -0.05, 0.32, 0.26 * s).scale.set(1, 0.6, 0.3);
      for (const s of [-1, 1]) { const f = put(inner, rbox(0.14, 0.04, 0.1, 0.02, 2), mat('#F5A524', 0.5), 0.06, 0.02, 0.1 * s); f.name = 'foot'; }
      stars = dizzyStars(group, 1);
      break;
    }
    case 'thistlehog': {
      const ball = new THREE.Group();
      ball.position.y = 0.35;
      ball.name = 'ball';
      inner.add(ball);
      put(ball, sphere(0.3, 14, 10), mat('#8E6CC4', 0.6), 0, 0, 0);
      for (let i = 0; i < 26; i++) {
        const u = (i + 0.5) / 26, th = Math.acos(1 - 2 * u), ph = i * 2.4;
        const dir = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
        const sp = put(ball, cone(0.05, 0.2, 5), mat(i % 2 ? '#B48CF2' : '#6A4DA8', 0.5), dir.x * 0.32, dir.y * 0.32, dir.z * 0.32, false);
        sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      }
      put(ball, sphere(0.1, 10, 8), mat('#F7C9A8', 0.8), 0.27, -0.02, 0.05);
      eyesOn(ball, 0.25, 0.08, 0.14, 0.03, 0.07);
      break;
    }
    case 'crow': {
      put(inner, sphere(0.28, 14, 10), mat('#3D4A6B', 0.6), 0, 0.3, 0).scale.set(1.3, 0.9, 0.9);
      put(inner, sphere(0.17, 12, 10), mat('#3D4A6B', 0.6), 0.3, 0.42, 0);
      const bk = put(inner, cone(0.06, 0.2, 6), mat('#FFC93C', 0.4), 0.48, 0.4, 0);
      bk.rotation.z = -Math.PI / 2;
      eyesOn(inner, 0.38, 0.48, 0.1, 0.025, 0.07);
      for (const s of [-1, 1]) { const w = put(inner, rbox(0.4, 0.04, 0.26, 0.02, 2), mat('#2C3653', 0.6), -0.05, 0.4, 0.22 * s); w.name = 'wing'; }
      break;
    }
  }
  return {
    group,
    update(dt, t, b) {
      group.visible = b.state !== 'gone';
      if (!group.visible) return;
      const face = b.dir > 0 ? 0.35 : Math.PI - 0.35;
      inner.rotation.y += (face - inner.rotation.y) * Math.min(1, dt * 8);
      if (stars) { stars.visible = b.state === 'dizzy'; stars.rotation.y = t * 4; }
      const fade = b.state === 'leaving' ? Math.max(0, 1 - b.t / 2) : 1;
      group.scale.setScalar(kind === 'puffball' && b.state === 'leaving' ? 1 + b.t * 2 : 1);
      inner.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && fade < 1 && !m.userData.cloned) { (o as THREE.Mesh).material = m.clone(); ((o as THREE.Mesh).material as THREE.Material).userData.cloned = true; } });
      if (fade < 1) inner.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) { m.transparent = true; m.opacity = fade; } });
      switch (kind) {
        case 'beetle':
          inner.position.y = b.state === 'walk' ? Math.abs(Math.sin(t * 9)) * 0.04 : 0;
          inner.rotation.z = b.state === 'dizzy' ? Math.sin(t * 6) * 0.2 : 0;
          inner.children.forEach((c) => { if (c.name === 'wing') c.rotation.x = Math.sin(t * 30) * 0.3; });
          break;
        case 'puffball': {
          const squash = b.y > b.def.y + 1 - b.h - 0.05 ? 0.2 : -0.05;
          inner.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
          break;
        }
        case 'gosling':
          inner.rotation.z = b.state === 'dizzy' ? 0.6 : Math.sin(t * 10) * 0.12;
          inner.position.y = b.state === 'dizzy' ? -0.08 : 0;
          inner.children.forEach((c) => { if (c.name === 'foot') c.rotation.x = Math.sin(t * 10) * 0.3; if (c.name === 'beak') c.scale.y = 1 + Math.max(0, Math.sin(t * 5)) * 0.4; });
          break;
        case 'thistlehog':
          spin -= (b.dir * 3 * dt) / 0.35;
          inner.children.forEach((c) => { if (c.name === 'ball') c.rotation.z = spin; });
          break;
        case 'crow':
          inner.children.forEach((c) => { if (c.name === 'wing') c.rotation.x = (c.position.z > 0 ? 1 : -1) * Math.sin(t * 12) * 0.7; });
          break;
      }
    },
  };
}

export function acornModel(): THREE.Group {
  const g = new THREE.Group();
  put(g, sphere(0.13, 10, 8), mat('#B5713A', 0.5), 0, 0, 0).scale.set(0.9, 1.1, 0.9);
  put(g, sphere(0.13, 10, 6), mat('#7A4A26', 0.8), 0, 0.07, 0).scale.set(1.05, 0.55, 1.05);
  put(g, cyl(0.012, 0.012, 0.06, 4), mat('#5C3A20'), 0, 0.15, 0);
  return g;
}

// ---------------------------------------------------------------- platforms

export function snailModel(): { group: THREE.Group; update(t: number, dir: number): void } {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  // The shell's flat top is where Bobbin stands (at y = 0)
  const shell = put(inner, sphere(0.75, 20, 14), mat('#E8A37A', 0.5), 1, -0.65, 0);
  shell.scale.set(1, 0.85, 0.75);
  for (let i = 0; i < 3; i++) { const ring = put(inner, new THREE.TorusGeometry(0.62 - i * 0.18, 0.05, 6, 24), mat('#C46F4E', 0.6), 1, -0.65, 0.46 + i * 0.03); ring.scale.set(1, 0.85, 1); }
  put(inner, rbox(1.9, 0.06, 0.9, 0.03, 2), mat('#F2C29A', 0.6), 1, -0.02, 0);
  const foot = put(inner, sphere(0.5, 14, 10), mat('#B6E0A0', 0.6), 1, -1.15, 0);
  foot.scale.set(2.2, 0.4, 0.7);
  const headG = new THREE.Group();
  headG.position.set(2.1, -0.9, 0);
  inner.add(headG);
  put(headG, sphere(0.25, 12, 10), mat('#B6E0A0', 0.6), 0, 0.1, 0);
  eyesOn(headG, 0.1, 0.2, 0.18, 0.04, 0.09, true);
  for (const s of [-1, 1]) { put(headG, cyl(0.02, 0.02, 0.3, 4), mat('#8CC874'), 0.05, 0.45, 0.08 * s); put(headG, sphere(0.04, 6, 5), mat('#8CC874'), 0.05, 0.6, 0.08 * s); }
  // A sleepy "zzz" puff
  const z = put(g, sphere(0.08, 8, 6), mat('#FFFFFF', 0.6), 2.4, 0.2, 0, false);
  return {
    group: g,
    update(t, dir) {
      inner.scale.x = dir >= 0 ? 1 : -1;
      inner.position.x = dir >= 0 ? 0 : 2;
      headG.position.y = -0.9 + Math.sin(t * 1.5) * 0.03;
      z.position.set((dir >= 0 ? 2.4 : -0.4), 0.2 + ((t * 0.4) % 1) * 0.6, 0);
      z.scale.setScalar(0.6 + ((t * 0.4) % 1));
    },
  };
}

export function sailModel(): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(2, 0.18, 0.9, 0.05, 2), mat(PAL.wood, 0.6), 1, -0.09, 0);
  for (const x of [0.25, 0.75, 1.25, 1.75]) put(g, rbox(0.06, 0.2, 0.92, 0.02, 1), mat(PAL.woodDark, 0.7), x, -0.08, 0, false);
  return g;
}

export function cartModel(): { group: THREE.Group; update(t: number, moving: boolean): void } {
  const g = new THREE.Group();
  put(g, rbox(3, 0.5, 1.2, 0.08, 2), mat('#C0683D', 0.6), 1.5, -0.3, 0);
  put(g, rbox(3.1, 0.1, 1.3, 0.04, 2), mat('#8A4A2A', 0.6), 1.5, -0.02, 0);
  // Hay on top (behind Bobbin)
  put(g, sphere(0.6, 12, 8), mat(PAL.hay, 0.95), 0.9, 0.05, -0.45).scale.set(1.4, 0.5, 0.5);
  const wheels: THREE.Group[] = [];
  for (const x of [0.5, 2.5]) for (const z of [-0.62, 0.62]) {
    const w = new THREE.Group();
    w.position.set(x, -0.6, z);
    g.add(w);
    const rim = put(w, new THREE.TorusGeometry(0.35, 0.06, 8, 18), mat('#7A4A2A', 0.6), 0, 0, 0);
    rim.rotation.y = 0;
    for (let i = 0; i < 4; i++) { const sp = put(w, cyl(0.03, 0.03, 0.66, 4), mat('#9A6A42', 0.6), 0, 0, 0, false); sp.rotation.z = (i / 4) * Math.PI; }
    put(w, cyl(0.08, 0.08, 0.1, 10), mat('#5C3A20', 0.6), 0, 0, 0, false).rotation.x = Math.PI / 2;
    wheels.push(w);
  }
  return { group: g, update(t, moving) { if (moving) wheels.forEach((w) => { w.rotation.z = -t * 11; }); g.rotation.z = moving ? Math.sin(t * 13) * 0.012 : 0; } };
}

// ---------------------------------------------------------------- things to collect

export function dragonCoinModel(faded = false): THREE.Group {
  const g = new THREE.Group();
  const gold = faded ? mat('#E8E2CF', 0.4) : mat(PAL.gold, 0.18, '#6B4A00');
  const dark = faded ? mat('#CFC6AE', 0.5) : mat(PAL.goldDark, 0.25);
  put(g, cyl(0.42, 0.42, 0.1, 28), gold, 0, 0, 0).rotation.x = Math.PI / 2;
  const rim = put(g, new THREE.TorusGeometry(0.42, 0.04, 6, 28), dark, 0, 0, 0);
  void rim;
  // A friendly dragon face, raised on both sides
  for (const z of [0.06, -0.06]) {
    const face = new THREE.Group();
    face.position.z = z;
    if (z < 0) face.rotation.y = Math.PI;
    g.add(face);
    put(face, sphere(0.2, 14, 10), dark, 0, -0.02, 0).scale.set(1.1, 0.85, 0.25);
    put(face, sphere(0.1, 10, 8), dark, 0, -0.13, 0.02).scale.set(1.3, 0.7, 0.3);
    for (const s of [-1, 1]) {
      const horn = put(face, cone(0.05, 0.15, 6), dark, 0.13 * s, 0.2, 0);
      horn.rotation.z = -0.4 * s;
      put(face, sphere(0.03, 6, 5), gold, 0.07 * s, 0.03, 0.05, false);
      put(face, sphere(0.018, 5, 4), gold, 0.04 * s, -0.12, 0.06, false);
    }
  }
  return g;
}

export function pageModel(): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 96; c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = PAL.paper; x.fillRect(0, 0, 96, 128);
  x.strokeStyle = '#E0C9A0'; x.lineWidth = 6; x.strokeRect(6, 6, 84, 116);
  x.fillStyle = '#F28C28'; x.beginPath(); x.ellipse(48, 58, 26, 20, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#FFF1C9'; x.beginPath(); x.ellipse(40, 54, 6, 7, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2B2320'; x.beginPath(); x.arc(41, 55, 3, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#B9A07A'; x.lineWidth = 4;
  for (const yy of [94, 106]) { x.beginPath(); x.moveTo(20, yy); x.lineTo(76, yy); x.stroke(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82, 4, 4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide, emissive: '#FFF3C0', emissiveIntensity: 0.25 }));
  const pos = sheet.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 4) * 0.04);
  sheet.geometry.computeVertexNormals();
  g.add(sheet);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshBasicMaterial({ color: '#FFF3B0', transparent: true, opacity: 0.35, depthWrite: false }));
  halo.position.z = -0.1;
  g.add(halo);
  return g;
}

export function spoolModel(): { group: THREE.Group; set(on: boolean): void; update(t: number): void } {
  const g = new THREE.Group();
  put(g, cyl(0.04, 0.05, 1, 6), mat(PAL.woodDark, 0.7), 0, 0.5, 0);
  const sp = new THREE.Group();
  sp.position.y = 1.15;
  g.add(sp);
  put(sp, cyl(0.26, 0.26, 0.06, 18), mat(PAL.wood, 0.5), 0, 0.2, 0);
  put(sp, cyl(0.26, 0.26, 0.06, 18), mat(PAL.wood, 0.5), 0, -0.2, 0);
  const threadOff = mat('#CBD5E1', 0.9), threadOn = mat('#F2545B', 0.9);
  const thread = put(sp, cyl(0.2, 0.2, 0.34, 18), threadOff, 0, 0, 0);
  // A ribbon that unwinds when the spool is reached
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.16, 8, 1), new THREE.MeshStandardMaterial({ color: '#F2545B', roughness: 0.8, side: THREE.DoubleSide }));
  ribbon.position.set(0.5, 0.05, 0);
  ribbon.visible = false;
  sp.add(ribbon);
  const rp = ribbon.geometry.attributes.position as THREE.BufferAttribute;
  const base = Float32Array.from(rp.array as Float32Array);
  let on = false;
  return {
    group: g,
    set(v) { on = v; thread.material = v ? threadOn : threadOff; ribbon.visible = v; },
    update(t) {
      sp.rotation.y = on ? Math.sin(t * 2) * 0.2 : 0;
      if (!on) return;
      for (let i = 0; i < rp.count; i++) rp.setY(i, base[i * 3 + 1] + Math.sin(t * 6 + base[i * 3] * 5) * 0.05 * (base[i * 3] + 0.45));
      rp.needsUpdate = true;
    },
  };
}

export function bellModel(): { group: THREE.Group; ring(): void; update(dt: number): void } {
  const g = new THREE.Group();
  for (const x of [-0.45, 0.45]) put(g, rbox(0.16, 2.4, 0.16, 0.04, 2), mat(PAL.wood, 0.6), x, 1.2, 0);
  put(g, rbox(1.2, 0.14, 0.5, 0.04, 2), mat(PAL.woodDark, 0.6), 0, 2.35, 0);
  const roof = put(g, cone(0.85, 0.6, 4), mat('#E5484D', 0.5), 0, 2.75, 0);
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.6;
  put(g, sphere(0.08, 8, 6), mat(PAL.gold, 0.3), 0, 3.1, 0);
  const swing = new THREE.Group();
  swing.position.y = 2.25;
  g.add(swing);
  const bell = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.02, 0), new THREE.Vector2(0.18, -0.08), new THREE.Vector2(0.22, -0.35), new THREE.Vector2(0.32, -0.5), new THREE.Vector2(0.3, -0.54)], 18), mat('#F5B83D', 0.2, '#4A3300'));
  swing.add(bell);
  put(swing, sphere(0.06, 8, 6), mat('#8A5A00', 0.4), 0, -0.52, 0);
  // A rope to pull
  put(g, cyl(0.02, 0.02, 1.2, 5), mat('#E8D6B0', 0.9), 0.3, 1.4, 0.1);
  let ring = 0;
  return {
    group: g,
    ring() { ring = 3; },
    update(dt) { ring = Math.max(0, ring - dt); swing.rotation.z = Math.sin(ring * 9) * 0.5 * Math.min(1, ring); },
  };
}

/** Little pictures for Clue Stones (and the speech bubble). */
export function cluePicture(pic: string | undefined, size = 128): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d')!;
  const S = size / 128;
  x.scale(S, S);
  x.lineCap = 'round'; x.lineJoin = 'round';
  const mouse = (cx: number, cy: number, r = 14) => {
    x.fillStyle = PAL.fur; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(cx - r * 0.7, cy - r * 0.8, r * 0.5, 0, Math.PI * 2); x.arc(cx + r * 0.7, cy - r * 0.8, r * 0.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = PAL.silver; x.fillRect(cx - r * 0.6, cy - r * 1.5, r * 1.2, r * 0.6);
    x.fillStyle = PAL.ink; x.beginPath(); x.arc(cx + r * 0.35, cy - r * 0.1, r * 0.15, 0, Math.PI * 2); x.fill();
  };
  const arrow = (x0: number, y0: number, x1: number, y1: number, col = '#2EC4B6') => {
    x.strokeStyle = col; x.lineWidth = 9; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0);
    x.beginPath(); x.moveTo(x1, y1); x.lineTo(x1 - Math.cos(a - 0.5) * 18, y1 - Math.sin(a - 0.5) * 18); x.moveTo(x1, y1); x.lineTo(x1 - Math.cos(a + 0.5) * 18, y1 - Math.sin(a + 0.5) * 18); x.stroke();
  };
  const ground = () => { x.fillStyle = '#7CC95A'; x.fillRect(8, 104, 112, 16); };
  switch (pic) {
    case 'jump': ground(); mouse(64, 58); arrow(64, 98, 64, 30); break;
    case 'glide': ground(); x.fillStyle = PAL.teal; x.beginPath(); x.ellipse(64, 40, 40, 14, 0, Math.PI, 0); x.fill(); mouse(64, 68); arrow(20, 80, 108, 92, '#F5A524'); break;
    case 'float': x.fillStyle = PAL.teal; x.beginPath(); x.ellipse(64, 34, 36, 12, 0, Math.PI, 0); x.fill(); mouse(64, 60); arrow(64, 82, 64, 116, '#F5A524'); break;
    case 'bell': ground(); x.fillStyle = '#F5B83D'; x.beginPath(); x.moveTo(44, 80); x.quadraticCurveTo(46, 30, 64, 28); x.quadraticCurveTo(82, 30, 84, 80); x.closePath(); x.fill(); x.fillStyle = '#8A5A00'; x.beginPath(); x.arc(64, 86, 7, 0, Math.PI * 2); x.fill(); break;
    case 'bonk': ground(); x.fillStyle = '#FFC93C'; x.beginPath(); x.ellipse(64, 94, 26, 14, 0, Math.PI, 0); x.fill(); x.fillStyle = '#3A3045'; x.fillRect(56, 80, 6, 14); x.fillRect(70, 80, 6, 14); mouse(64, 38); arrow(64, 56, 64, 74, '#F2545B'); break;
    case 'sail': x.strokeStyle = PAL.woodDark; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 40, 0, Math.PI * 2); x.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; x.fillStyle = PAL.wood; x.fillRect(64 + Math.cos(a) * 40 - 14, 64 + Math.sin(a) * 40 - 5, 28, 10); } mouse(64 + Math.cos(0.4) * 40, 64 + Math.sin(0.4) * 40 - 18, 10); break;
    case 'seed': x.fillStyle = '#C98A55'; x.fillRect(8, 104, 112, 16); x.fillStyle = PAL.wood; x.fillRect(30, 24, 68, 10); x.fillStyle = PAL.gold; x.beginPath(); x.arc(64, 18, 9, 0, Math.PI * 2); x.fill(); x.fillStyle = '#6B4A2E'; x.beginPath(); x.ellipse(64, 96, 10, 7, 0, 0, Math.PI * 2); x.fill(); arrow(64, 86, 64, 44, '#7BC74D'); break;
    case 'snail': x.fillStyle = '#4CB3E8'; x.fillRect(8, 96, 112, 24); x.fillStyle = '#E8A37A'; x.beginPath(); x.arc(56, 78, 24, Math.PI, 0); x.fill(); x.fillStyle = '#B6E0A0'; x.fillRect(28, 78, 70, 12); mouse(56, 40, 11); arrow(20, 60, 108, 60, '#F5A524'); break;
    case 'leaf': x.fillStyle = '#7CC95A'; x.beginPath(); x.ellipse(64, 74, 42, 10, 0, 0, Math.PI * 2); x.fill(); mouse(64, 50); arrow(110, 50, 110, 100, '#F5A524'); arrow(30, 70, 14, 30, '#2EC4B6'); break;
    case 'gust':
      x.strokeStyle = 'rgba(46,196,182,.55)'; x.lineWidth = 6;
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(64, 96 - i * 26, 16 + i * 4, Math.PI * 0.2, Math.PI * 1.6); x.stroke(); }
      x.fillStyle = PAL.teal; x.beginPath(); x.ellipse(64, 26, 34, 11, 0, Math.PI, 0); x.fill(); mouse(64, 48, 12); arrow(100, 110, 100, 30, '#F5A524'); break;
    default: x.fillStyle = PAL.teal; x.beginPath(); x.arc(64, 64, 30, 0, Math.PI * 2); x.fill(); break;
  }
  return c;
}

export function clueStoneModel(pic: string | undefined): { group: THREE.Group; update(t: number, near: boolean): void } {
  const g = new THREE.Group();
  const stone = put(g, sphere(0.45, 14, 10), mat('#B7B2A6', 0.85), 0, 0.42, -0.05);
  stone.scale.set(0.95, 1.05, 0.45);
  put(g, sphere(0.2, 10, 8), mat('#7BAE4E', 0.95), -0.3, 0.75, 0.05).scale.set(1, 0.45, 0.6);
  const tex = new THREE.CanvasTexture(cluePicture(pic));
  tex.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, color: '#FFFFFF' }));
  plaque.position.set(0, 0.45, 0.18);
  g.add(plaque);
  put(g, new THREE.TorusGeometry(0.3, 0.035, 6, 24), mat('#8C877A', 0.8), 0, 0.45, 0.17, false);
  return { group: g, update(t, near) { plaque.scale.setScalar(near ? 1.08 + Math.sin(t * 6) * 0.03 : 1); } };
}

export function doorModel(kind: 'burrow' | 'log'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'log') {
    const log = put(g, cyl(0.62, 0.62, 1.6, 18), mat('#9A6A42', 0.8), 0.5, 0.62, -0.3);
    log.rotation.x = Math.PI / 2;
    const end = put(g, cyl(0.6, 0.6, 0.02, 18), mat('#E3C28E', 0.7), 0.5, 0.62, 0.51, false);
    end.rotation.x = Math.PI / 2;
    const hole = put(g, cyl(0.42, 0.42, 0.03, 18), mat('#2A1A10', 0.9), 0.5, 0.62, 0.52, false);
    hole.rotation.x = Math.PI / 2;
    put(g, sphere(0.12, 8, 6), mat('#6CC24A', 0.9), 0.1, 1.2, 0.2).scale.set(1.4, 0.5, 1);
  } else {
    const mound = put(g, sphere(0.75, 16, 10, ), mat('#9C6B45', 0.95), 0.5, 0, -0.2);
    mound.scale.set(1, 0.85, 0.6);
    const hole = put(g, cyl(0.36, 0.36, 0.02, 18), mat('#24160D', 0.95), 0.5, 0.33, 0.27, false);
    hole.rotation.x = Math.PI / 2;
    hole.scale.set(1, 1.15, 1);
    for (let i = 0; i < 6; i++) { const a = Math.PI * (i / 5); put(g, sphere(0.09, 6, 5), mat('#B9B1A3', 0.8), 0.5 + Math.cos(a) * 0.44, 0.33 + Math.sin(a) * 0.5, 0.3, false).scale.set(1, 0.8, 0.6); }
  }
  return g;
}

export function itemModel(kind: 'seed' | 'berry' | 'puff'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'seed') {
    put(g, sphere(0.2, 12, 10), mat('#5C3A20', 0.5), 0, 0, 0).scale.set(0.75, 1.15, 0.6);
    for (const x of [-0.06, 0.06]) put(g, rbox(0.03, 0.34, 0.03, 0.01, 1), mat('#F2E3C0', 0.6), x, 0, 0.1, false);
    put(g, sphere(0.06, 8, 6), mat('#7BC74D', 0.6), 0, 0.24, 0).scale.set(1.6, 0.5, 0.8);
  } else if (kind === 'berry') {
    put(g, sphere(0.22, 14, 12), new THREE.MeshStandardMaterial({ color: '#5B8DEF', roughness: 0.1, transparent: true, opacity: 0.92 }), 0, 0, 0);
    put(g, sphere(0.06, 8, 6), mat('#FFFFFF', 0.2), 0.08, 0.08, 0.16, false);
    put(g, sphere(0.06, 8, 6), mat('#3E8E3E', 0.6), 0, 0.22, 0).scale.set(1.6, 0.4, 0.8);
  } else {
    put(g, cyl(0.015, 0.015, 0.5, 4), mat('#7BAE4E', 0.7), 0, -0.2, 0);
    put(g, sphere(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, transparent: true, opacity: 0.85 }), 0, 0.1, 0);
  }
  return g;
}

export function bloomModel(): { group: THREE.Group; update(t: number, squash: number): void } {
  const g = new THREE.Group();
  const spring = put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => new THREE.Vector3(Math.cos(i * 1.6) * 0.12, i * 0.03, Math.sin(i * 1.6) * 0.12))), 60, 0.025, 5), mat('#4FAE3C', 0.5), 0.5, 0, 0);
  const head = new THREE.Group();
  head.position.set(0.5, 0.65, 0);
  g.add(head);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(head, sphere(0.14, 10, 8), mat(i % 2 ? '#FF7AB6' : '#FF9FCB', 0.6), Math.cos(a) * 0.28, 0, Math.sin(a) * 0.22, false).scale.set(1, 0.35, 1); }
  put(head, cyl(0.16, 0.16, 0.1, 16), mat('#FFD23F', 0.4), 0, 0.03, 0);
  return { group: g, update(t, sq) { const s = 1 - sq * 0.5 + Math.sin(t * 3) * 0.02; spring.scale.y = s; head.position.y = 0.65 * s; } };
}

// ---------------------------------------------------------------- scenery

export function treeModel(s = 1, leaf = '#6CC24A'): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.12, 0.18, 1.6, 8), mat('#8A5A34', 0.8), 0, 0.8, 0);
  put(g, sphere(0.95, 14, 10), mat(leaf, 0.85), 0, 2.1, 0).scale.set(1, 0.95, 0.7);
  put(g, sphere(0.6, 12, 8), mat(leaf, 0.85), -0.7, 1.7, 0.1).scale.set(1, 0.9, 0.7);
  put(g, sphere(0.55, 12, 8), mat(leaf, 0.85), 0.75, 1.8, 0.05).scale.set(1, 0.9, 0.7);
  for (let i = 0; i < 5; i++) put(g, sphere(0.09, 6, 5), mat(i % 2 ? '#F2545B' : '#FFD23F', 0.5), Math.cos(i * 2.3) * 0.7, 2 + Math.sin(i * 1.7) * 0.5, 0.6, false);
  g.scale.setScalar(s);
  return g;
}

export function windmillModel(): { group: THREE.Group; sails: THREE.Group } {
  const g = new THREE.Group();
  const tower = put(g, cyl(0.9, 1.4, 6, 10), mat('#F6EFE2', 0.7), 0, 3, -1.8);
  void tower;
  put(g, cone(1.2, 1.4, 10), mat('#E5484D', 0.5), 0, 6.7, -1.8);
  put(g, rbox(0.8, 1.2, 0.2, 0.08, 2), mat(PAL.woodDark, 0.6), 0, 0.6, -0.5);
  for (const y of [2.6, 4.2]) put(g, cyl(0.25, 0.25, 0.1, 12), mat('#7FC6F2', 0.2), 0.4, y, -0.95).rotation.x = Math.PI / 2;
  const sails = new THREE.Group();
  sails.position.set(0, 5.5, -0.8);
  g.add(sails);
  put(sails, cyl(0.22, 0.22, 0.4, 12), mat(PAL.woodDark, 0.6), 0, 0, 0).rotation.x = Math.PI / 2;
  return { group: g, sails };
}

export function decoModel(kind: DecoKind, s: number): { group: THREE.Group; update?(t: number): void } {
  const g = new THREE.Group();
  switch (kind) {
    case 'tree': return { group: treeModel(s) };
    case 'windmill': {
      // Background windmill: turning sails, nothing to stand on
      const w = windmillModel();
      for (let i = 0; i < 4; i++) { const arm = put(w.sails, rbox(0.3, 3.6, 0.08, 0.04, 1), mat('#F6EFE2', 0.8), 0, 1.9, 0); const holder = new THREE.Group(); holder.add(arm); holder.rotation.z = (i / 4) * Math.PI * 2; w.sails.add(holder); }
      w.group.scale.setScalar(s);
      w.group.position.z = -2.5;
      return { group: w.group, update(t) { w.sails.rotation.z = t * 0.6; } };
    }
    case 'sunflower': {
      // s is the height in tiles: the head is a ledge at the top
      put(g, cyl(0.07, 0.09, s, 8), mat('#4FAE3C', 0.7), 0, s / 2, -0.35);
      for (let i = 1; i < s; i += 2) { const lf = put(g, sphere(0.25, 8, 6), mat('#5FBF48', 0.8), (i % 4 === 1 ? 0.3 : -0.3), i, -0.35, false); lf.scale.set(1.4, 0.35, 0.7); }
      const head = new THREE.Group();
      head.position.set(0, s + 0.08, -0.35);
      g.add(head);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const p = put(head, sphere(0.18, 8, 6), mat('#FFD23F', 0.6), Math.cos(a) * 0.85, 0, Math.sin(a) * 0.55, false); p.scale.set(1.4, 0.25, 0.7); p.rotation.y = -a; }
      put(head, cyl(0.62, 0.62, 0.16, 20), mat('#7A4A26', 0.8), 0, 0, 0).scale.z = 0.7;
      return { group: g };
    }
    case 'fence':
      for (let i = 0; i < 4; i++) put(g, rbox(0.14, 0.9, 0.1, 0.04, 2), mat('#F6EFE2', 0.7), i * 0.8, 0.45, -0.6);
      for (const y of [0.35, 0.7]) put(g, rbox(2.6, 0.1, 0.08, 0.03, 1), mat('#F6EFE2', 0.7), 1.2, y, -0.62);
      return { group: g };
    case 'flowers':
      for (let i = 0; i < 6; i++) {
        const x = i * 0.35 - 0.9, h = 0.3 + (i % 3) * 0.12;
        put(g, cyl(0.015, 0.015, h, 4), mat('#4FAE3C', 0.7), x, h / 2, 0.6 + (i % 2) * 0.2, false);
        put(g, sphere(0.08, 8, 6), mat(['#FF7AB6', '#FFFFFF', '#FFD23F', '#B58CFF', '#FF9F5A', '#7FD1FF'][i], 0.6), x, h, 0.6 + (i % 2) * 0.2, false);
      }
      return { group: g };
    case 'mushroom': {
      put(g, cyl(0.1, 0.13, 0.4, 8), mat('#FFF1DC', 0.7), 0, 0.2, 0.3);
      const cap = put(g, sphere(0.32, 12, 8), mat('#7FE8D8', 0.4, '#2BB3A0'), 0, 0.42, 0.3);
      cap.scale.set(1, 0.55, 1);
      return { group: g };
    }
    case 'lantern': {
      put(g, cyl(0.01, 0.01, 0.6, 4), mat('#6B4A2E'), 0, 0.3, 0);
      put(g, sphere(0.16, 10, 8), mat('#FFC861', 0.3, '#FF9F1C'), 0, -0.05, 0).scale.set(1, 1.3, 1);
      return { group: g };
    }
    case 'haystack':
      put(g, sphere(1.1, 14, 10), mat(PAL.hay, 0.95), 0, 0.3, -1.2).scale.set(1.2, 1, 0.8);
      return { group: g };
    case 'sign':
      put(g, rbox(0.1, 1.1, 0.1, 0.03, 1), mat(PAL.woodDark, 0.7), 0, 0.55, -0.4);
      put(g, rbox(0.9, 0.5, 0.08, 0.04, 2), mat(PAL.wood, 0.6), 0, 1, -0.36);
      return { group: g };
    case 'cottage':
      put(g, rbox(2.4, 1.8, 1.6, 0.08, 2), mat('#FFF1DC', 0.7), 0, 0.9, -1.6);
      put(g, rbox(2.8, 0.25, 1.9, 0.08, 2), mat(PAL.hay, 0.9), 0, 2.15, -1.6).rotation.z = 0;
      put(g, cone(1.8, 1.4, 4), mat(PAL.hay, 0.9), 0, 2.8, -1.6).rotation.y = Math.PI / 4;
      put(g, rbox(0.6, 1.1, 0.1, 0.05, 2), mat('#2EC4B6', 0.5), 0, 0.55, -0.78);
      put(g, rbox(0.5, 0.5, 0.1, 0.04, 2), mat('#7FC6F2', 0.2), -0.75, 1.2, -0.78);
      return { group: g };
    case 'reeds':
      for (let i = 0; i < 5; i++) { put(g, cyl(0.025, 0.03, 1 + (i % 3) * 0.3, 4), mat('#5E9F3A', 0.7), i * 0.18 - 0.36, 0.5 + (i % 3) * 0.15, 0.5, false); put(g, cyl(0.05, 0.05, 0.25, 6), mat('#7A4A26', 0.8), i * 0.18 - 0.36, 1 + (i % 3) * 0.3, 0.5, false); }
      return { group: g };
    case 'hayPile':
      put(g, sphere(1.3, 14, 10), mat(PAL.hay, 0.95), 0, 0.1, 0.2).scale.set(1.1, 0.8, 0.7);
      return { group: g };
    case 'goosegate': {
      for (const x of [-1.2, 1.2]) put(g, rbox(0.5, 3.4, 0.5, 0.08, 2), mat('#E8E1D3', 0.7), x, 1.7, -0.8);
      const arch = put(g, new THREE.TorusGeometry(1.2, 0.25, 8, 18, Math.PI), mat('#E8E1D3', 0.7), 0, 3.4, -0.8);
      void arch;
      put(g, sphere(0.3, 10, 8), mat('#FFFFFF', 0.6), 0, 4.8, -0.8);
      put(g, cone(0.1, 0.3, 6), mat('#F5A524', 0.4), 0.3, 4.85, -0.8).rotation.z = -Math.PI / 2;
      return { group: g };
    }
    case 'honkington': return honkington();
    case 'trunk': {
      // A giant Whistlewood tree behind the play layer; s is its height in tiles
      const bark = mat('#7A5233', 0.9);
      put(g, cyl(0.9, 1.25, s, 14), bark, 0, s / 2, -2.4);
      for (const [x, z, r] of [[-1.1, -2.2, 0.5], [1.1, -2.3, 0.45]] as const) put(g, sphere(r, 10, 8), bark, x, 0.2, z).scale.set(1.6, 0.6, 1);
      for (const [x, y, r] of [[0, s + 0.9, 2.6], [-1.8, s + 0.1, 1.8], [1.9, s + 0.3, 1.9], [0.6, s + 2.4, 1.7]] as const) put(g, sphere(r, 14, 10), mat('#3F8F47', 0.85), x, y, -2.8, false).scale.z = 0.55;
      // A knot hole and a ring of bark: dark, so nothing looks like a Button
      put(g, sphere(0.35, 12, 8), mat('#4A2F1D', 0.9), 0.15, s * 0.45, -1.4, false).scale.set(0.8, 1.1, 0.4);
      put(g, new THREE.TorusGeometry(0.5, 0.08, 6, 18), mat('#5E3E26', 0.9), -0.2, s * 0.2, -1.3, false);
      return { group: g };
    }
    case 'owl': {
      // A friendly owl holding a lantern, on a little branch
      put(g, rbox(1.2, 0.14, 0.2, 0.05, 1), mat(PAL.woodDark, 0.7), 0, 0, -0.5);
      const body = put(g, sphere(0.34, 14, 10), mat('#B98552', 0.7), 0, 0.38, -0.5); body.scale.set(1, 1.15, 0.85);
      put(g, sphere(0.22, 12, 8), mat('#F3E2C4', 0.8), 0, 0.3, -0.24).scale.set(1, 1.1, 0.4);
      for (const x of [-0.13, 0.13]) {
        put(g, sphere(0.1, 10, 8), mat('#FFFFFF', 0.4), x, 0.55, -0.22, false);
        put(g, sphere(0.05, 8, 6), mat('#2B2320', 0.4), x, 0.55, -0.14, false);
        put(g, cone(0.07, 0.16, 4), mat('#8A5A33', 0.7), x * 1.6, 0.78, -0.5, false);
      }
      put(g, cone(0.04, 0.1, 4), mat('#F5A524', 0.5), 0, 0.46, -0.16, false).rotation.x = Math.PI;
      put(g, cyl(0.01, 0.01, 0.3, 4), mat('#6B4A2E'), 0.45, -0.15, -0.45, false);
      put(g, sphere(0.13, 10, 8), mat('#FFC861', 0.3, '#FF9F1C'), 0.45, -0.38, -0.45, false).scale.set(1, 1.25, 1);
      return { group: g };
    }
    case 'fern':
      for (let i = 0; i < 5; i++) {
        const f = put(g, sphere(0.35, 8, 6), mat(i % 2 ? '#4FA65A' : '#5FBF66', 0.85), 0, 0.3, 0.55, false);
        f.scale.set(0.35, 1.3, 0.12); f.rotation.z = (i - 2) * 0.45; f.position.x = (i - 2) * 0.18;
      }
      return { group: g };
  }
  return { group: g };
}

/** A big drifting leaf to stand on: Bobbin stands on its top at y = 0. */
export function leafModel(w: number): { group: THREE.Group; update(t: number, sink: number): void } {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  const leafMat = mat('#7CC95A', 0.6);
  const blade = put(inner, sphere(0.5, 20, 10), leafMat, w / 2, -0.08, 0);
  blade.scale.set(w * 1.15, 0.22, 1.9);
  put(inner, rbox(w * 1.1, 0.05, 0.08, 0.02, 1), mat('#4E9A3C', 0.7), w / 2, 0.02, 0.0, false);
  for (let i = 1; i < 4; i++) for (const sgn of [-1, 1]) {
    const v = put(inner, rbox(0.5, 0.04, 0.05, 0.02, 1), mat('#4E9A3C', 0.7), w / 2 + (i - 2) * w * 0.28, 0.02, sgn * 0.22, false);
    v.rotation.y = sgn * 0.7;
  }
  put(inner, cyl(0.03, 0.05, 0.5, 6), mat('#6B4A2E', 0.7), w + 0.15, -0.05, 0, false).rotation.z = Math.PI / 2;
  return {
    group: g,
    update(t, sink) { inner.rotation.z = Math.sin(t * 1.6) * (sink > 0.05 ? 0.06 : 0.025); inner.rotation.x = Math.sin(t * 1.1) * 0.04; },
  };
}

/** Countess Honkington: a grand white goose with a pearl necklace and a crown. */
export function honkington(): { group: THREE.Group; update(t: number): void; flyAway?: number } {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  put(inner, sphere(0.6, 16, 12), mat('#FFFFFF', 0.7), 0, 0.7, 0).scale.set(1.3, 0.95, 0.9);
  const neck = put(inner, cyl(0.15, 0.2, 0.9, 10), mat('#FFFFFF', 0.7), 0.45, 1.35, 0);
  neck.rotation.z = -0.3;
  const head = new THREE.Group();
  head.position.set(0.62, 1.85, 0);
  inner.add(head);
  put(head, sphere(0.26, 14, 10), mat('#FFFFFF', 0.7), 0, 0, 0);
  const beak = put(head, cone(0.1, 0.32, 8), mat('#F5A524', 0.4), 0.3, -0.04, 0);
  beak.rotation.z = -Math.PI / 2;
  eyesOn(head, 0.15, 0.06, 0.15, 0.035, 0.09);
  // Crown and pearls
  const crown = new THREE.Group();
  crown.position.y = 0.24;
  head.add(crown);
  put(crown, cyl(0.15, 0.17, 0.12, 10), mat(PAL.gold, 0.25, '#5A3D00'), 0, 0, 0);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(crown, cone(0.04, 0.12, 4), mat(PAL.gold, 0.25), Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14, false); }
  put(crown, sphere(0.04, 6, 5), mat('#F2545B', 0.2), 0, 0.03, 0.17, false);
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI - Math.PI / 2; put(inner, sphere(0.045, 8, 6), mat('#FFF8F0', 0.15), 0.4 + Math.sin(a) * 0.05, 1.05 + Math.cos(a) * 0.05 - 0.1, Math.sin(a) * 0.2, false); }
  const wings = [-1, 1].map((s) => { const w = put(inner, sphere(0.45, 12, 8), mat('#F2F2F2', 0.7), -0.1, 0.8, 0.45 * s); w.scale.set(1.3, 0.5, 0.25); return w; });
  for (const s of [-1, 1]) put(inner, rbox(0.25, 0.06, 0.18, 0.03, 2), mat('#F5A524', 0.5), 0.1, 0.03, 0.2 * s);
  const out = {
    group: g,
    flyAway: undefined as number | undefined,
    update(t: number) {
      const f = out.flyAway;
      if (f === undefined) { inner.rotation.z = Math.sin(t * 2) * 0.03; head.rotation.z = Math.sin(t * 1.3) * 0.1; wings.forEach((w) => { w.rotation.x = 0; }); return; }
      const k = t - f;
      wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * Math.sin(k * 14) * 0.8; });
      inner.position.set(k * 3, k * 2.2 + Math.sin(k * 6) * 0.2, 0);
      inner.rotation.z = 0.3;
      g.visible = k < 6;
    },
  };
  return out;
}

/** Clue props: birds that look up, a rabbit, wind chimes, a wobbly bush. */
export function clueProp(kind: string): { group: THREE.Group; update(t: number, near: number, dt: number): void } | null {
  const g = new THREE.Group();
  if (kind === 'birds') {
    put(g, rbox(2.4, 0.1, 0.1, 0.03, 1), mat('#F6EFE2', 0.7), 0, 0.8, -0.3);
    for (const x of [-0.9, 0.9]) put(g, rbox(0.12, 0.85, 0.12, 0.03, 1), mat('#F6EFE2', 0.7), x, 0.42, -0.3);
    const birds: THREE.Group[] = [];
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Group();
      b.position.set(-0.7 + i * 0.7, 0.95, -0.3);
      g.add(b);
      put(b, sphere(0.14, 10, 8), mat(['#5B8DEF', '#F2545B', '#FFC93C'][i], 0.6), 0, 0, 0).scale.set(1.2, 1, 0.9);
      const hd = new THREE.Group(); hd.position.set(0.1, 0.14, 0); b.add(hd);
      put(hd, sphere(0.09, 8, 6), mat(['#5B8DEF', '#F2545B', '#FFC93C'][i], 0.6), 0, 0, 0);
      const bk = put(hd, cone(0.03, 0.1, 5), mat('#F5A524', 0.4), 0.09, 0, 0, false); bk.rotation.z = -Math.PI / 2;
      put(hd, sphere(0.02, 5, 4), mat(PAL.ink), 0.05, 0.03, 0.07, false);
      hd.rotation.z = 1.1; // all looking up
      birds.push(b);
    }
    return { group: g, update(t) { birds.forEach((b, i) => { b.position.y = 0.95 + Math.abs(Math.sin(t * 3 + i * 2)) * 0.04; }); } };
  }
  if (kind === 'rabbit') {
    const r = new THREE.Group();
    g.add(r);
    put(r, sphere(0.25, 12, 10), felt('#F6EFE2'), 0, 0.25, 0).scale.set(1.2, 1, 0.9);
    put(r, sphere(0.17, 10, 8), felt('#F6EFE2'), 0.22, 0.48, 0);
    for (const s of [-1, 1]) { const e = put(r, sphere(0.06, 8, 6), felt('#F6EFE2'), 0.18, 0.75, 0.06 * s); e.scale.set(0.7, 3, 0.5); }
    put(r, sphere(0.09, 8, 6), felt('#FFFFFF'), -0.3, 0.3, 0);
    put(r, sphere(0.025, 5, 4), mat(PAL.ink), 0.34, 0.52, 0.08, false);
    let gone = 0;
    // When Bobbin comes near, the rabbit hops to the burrow and in, and never comes out
    return {
      group: g,
      update(t, near, dt) {
        if (near > 0.5 || gone > 0) gone += dt;
        const k = Math.min(1, gone / 1.2);
        r.position.x = k * 4;
        r.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.5 * (1 - k) - (k > 0.92 ? (k - 0.92) * 6 : 0);
        r.visible = k < 1;
        if (!gone) r.position.y = Math.abs(Math.sin(t * 2)) * 0.05;
      },
    };
  }
  if (kind === 'chimes') {
    put(g, rbox(0.8, 0.06, 0.06, 0.02, 1), mat(PAL.woodDark, 0.6), 0, 1.4, 0);
    const tubes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) { const tb = put(g, cyl(0.04, 0.04, 0.4 + i * 0.1, 8), mat(['#7FD1FF', '#B58CFF', '#FF9FCB', '#FFD23F'][i], 0.2), -0.3 + i * 0.2, 1.1 - i * 0.05, 0, false); tubes.push(tb); }
    return { group: g, update(t, near) { tubes.forEach((tb, i) => { tb.rotation.z = Math.sin(t * (3 + i) + i) * (0.1 + near * 0.35); }); } };
  }
  if (kind === 'wobble') {
    const bush = new THREE.Group();
    g.add(bush);
    for (const [x, y, r] of [[0, 0.4, 0.5], [-0.4, 0.3, 0.35], [0.45, 0.3, 0.35]] as const) put(bush, sphere(r, 12, 8), mat('#4FAE3C', 0.9), x, y, 0.35).scale.z = 0.7;
    for (let i = 0; i < 4; i++) put(bush, sphere(0.06, 6, 5), mat('#FF7AB6', 0.6), -0.3 + i * 0.2, 0.55 + (i % 2) * 0.15, 0.62, false);
    return { group: g, update(t, near) { bush.rotation.z = Math.sin(t * 9) * 0.06 * (0.4 + near); } };
  }
  return null;
}
