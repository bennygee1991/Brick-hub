/** The Bubble Blower and what it blows. The machine and its buttons are Blender models; the pipes to them, which go where each round needs, are made here. */
import * as THREE from 'three';
import { mesh } from '../../../core/engine';
import { PAL } from '../../../core/palette';
import { piece } from '../art';
import { mat } from '../models';

export const SHAPES = ['duck', 'heart', 'robot'] as const;

/** Gloop's Bubble Blower: a purple and silver toy machine with a pipe to each of its three buttons. No face: it's a machine. */
export function bubbleBlower(buttons: readonly (readonly [number, number, number])[]) {
  const group = new THREE.Group(), made = piece('bubble_blower');
  const body = new THREE.Group(), horn = made?.part('horn') ?? new THREE.Group(), fan = made?.part('fan') ?? new THREE.Group();
  group.userData.live = true;
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, rough = 0.4) => { const o = mesh(g, mat(c, rough)); o.position.set(x, y, z); to.add(o); return o; };
  // Big and near the camera, so it keeps its roundness (see core/bake.ts)
  const drum = (a: number, b: number, h: number) => { const g = new THREE.CylinderGeometry(a, b, h, 36); (g as { parameters?: unknown }).parameters = undefined; return g; };
  if (made) body.add(made.part('tank'));
  else {
    add(body, drum(2.5, 2.7, 0.5), PAL.navy, 0, 0.25, 0);
    add(body, drum(2.1, 2.4, 2), PAL.purple, 0, 1.5, 0, 0.3);
    for (const y of [0.75, 2.35]) add(body, new THREE.TorusGeometry(y < 1 ? 2.36 : 2.16, 0.13, 10, 40), PAL.silver, 0, y, 0, 0.25).rotation.x = Math.PI / 2;
    add(body, new THREE.SphereGeometry(2.05, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), PAL.silver, 0, 2.45, 0, 0.25).scale.y = 0.55;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(body, new THREE.SphereGeometry(0.12, 10, 8), PAL.yellow, Math.sin(a) * 2.3, 1.5, Math.cos(a) * 2.3); }
    // A tank of bubble mix, a chimney and a whirling fan
    const tank = add(body, new THREE.SphereGeometry(0.75, 24, 16), PAL.lilac, -0.75, 3.75, -0.3, 0.1); tank.scale.y = 1.15;
    add(body, drum(0.4, 0.4, 0.3), PAL.orange, -0.75, 4.7, -0.3);
    add(body, drum(0.26, 0.32, 1.5), PAL.silver, 0.9, 4, -0.3, 0.25);
    add(body, new THREE.TorusGeometry(0.32, 0.1, 8, 20), PAL.orange, 0.9, 4.75, -0.3).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const b = add(fan, new THREE.BoxGeometry(0.75, 0.06, 0.26), [PAL.pink, PAL.yellow, PAL.teal][i], Math.cos((i / 3) * Math.PI * 2) * 0.4, 0, Math.sin((i / 3) * Math.PI * 2) * 0.4); b.rotation.y = (-i / 3) * Math.PI * 2; }
    fan.position.set(0.9, 5, -0.3);
    body.add(fan);
  }
  // The horn turns to where it is blowing
  const cone = made?.part('cone') ?? new THREE.Group();
  if (!made) {
    const pipe = add(horn, drum(0.42, 0.42, 1), PAL.silver, 0, 0.95, 2.3, 0.25); pipe.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.95, 2.6);
    const flare = add(cone, new THREE.CylinderGeometry(0.85, 0.4, 0.8, 32, 1, true), PAL.orange, 0, 0, 0.3); flare.rotation.x = Math.PI / 2;
    (flare.material = (flare.material as THREE.MeshStandardMaterial).clone()).side = THREE.DoubleSide;
    add(cone, new THREE.TorusGeometry(0.85, 0.09, 8, 32), PAL.yellow, 0, 0, 0.7);
    horn.add(cone);
  }
  group.add(body, horn);

  const caps = buttons.map(([x, y, z]) => {
    const a = Math.atan2(x, z), far = Math.hypot(x, z), p = add(group, drum(0.2, 0.2, far - 2.6), PAL.silver, Math.sin(a) * (far + 1.2) / 2, 0.55, Math.cos(a) * (far + 1.2) / 2, 0.25);
    p.rotation.set(Math.PI / 2, 0, -a);
    const glow = new THREE.MeshStandardMaterial({ color: PAL.yellow, emissive: PAL.orange, emissiveIntensity: 0, roughness: 0.25 }), b = piece('blower_button');
    if (b) {
      b.group.position.set(x, y, z);
      group.add(b.group);
      const cap = b.mesh('cap', 'accent'); cap.material = glow;
      // Its own height is inside the model, so the cap is what sinks
      return { sink: () => { b.part('cap').position.y = 0.08; }, material: glow };
    }
    add(group, drum(1.22, 1.22, 0.1), PAL.navy, x, y + 0.03, z);
    const cap = add(group, drum(1.02, 1.02, 0.24), PAL.yellow, x, y + 0.16, z, 0.25);
    cap.material = glow;
    return { sink: () => { cap.position.y = y + 0.08; }, material: glow };
  });
  const lit = caps.map(() => false);
  return {
    group,
    light(i: number, on: boolean) { if (lit[i] !== undefined) lit[i] = on; },
    press(i: number) { lit[i] = false; caps[i].sink(); caps[i].material.color.set(PAL.green); caps[i].material.emissiveIntensity = 0; },
    pose(o: { t: number; aim: number; wobble: number; squish: number; on: boolean; breath: number }, dt: number) {
      const w = o.wobble * o.wobble;
      body.rotation.z = Math.sin(o.t * 22) * 0.07 * w; body.rotation.x = Math.cos(o.t * 19) * 0.05 * w;
      body.scale.set(1 + o.squish * 0.05 - o.breath, 1 - o.squish * 0.07 + o.breath * 2, 1 + o.squish * 0.05 - o.breath);
      const turn = Math.atan2(Math.sin(o.aim - horn.rotation.y), Math.cos(o.aim - horn.rotation.y));
      horn.rotation.y += turn * Math.min(1, dt * 14);
      cone.scale.setScalar(1 + o.squish * 0.3);
      // Once it's off, the horn droops
      cone.rotation.x += ((o.on ? 0 : 0.7) - cone.rotation.x) * Math.min(1, dt * 2);
      if (o.on) fan.rotation.y += dt * 9;
      caps.forEach((c, i) => { if (lit[i]) c.material.emissiveIntensity = 0.6 + Math.sin(o.t * 9) * 0.5; else if (c.material.emissiveIntensity) c.material.emissiveIntensity = 0; });
    },
  };
}

/** The funny shapes it blows, in bubble. */
export function bubbleShape(kind: (typeof SHAPES)[number]): THREE.Group {
  const g = new THREE.Group();
  const film = new THREE.MeshStandardMaterial({ color: kind === 'duck' ? PAL.butter : kind === 'heart' ? PAL.pink : PAL.sky, roughness: 0.05, transparent: true, opacity: 0.72 });
  const solid = new THREE.MeshStandardMaterial({ color: PAL.ink, roughness: 0.3 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  if (kind === 'duck') {
    add(new THREE.SphereGeometry(1, 24, 16), film, 0, 0, 0).scale.set(1.25, 0.8, 0.9);
    add(new THREE.SphereGeometry(0.62, 20, 14), film, 0.75, 0.95, 0);
    add(new THREE.ConeGeometry(0.24, 0.5, 16), new THREE.MeshStandardMaterial({ color: PAL.orange }), 1.5, 0.9, 0).rotation.z = -Math.PI / 2;
    add(new THREE.ConeGeometry(0.35, 0.8, 16), film, -1.25, 0.35, 0).rotation.z = 0.9;
    add(new THREE.SphereGeometry(0.09, 10, 8), solid, 0.95, 1.12, 0.52);
  } else if (kind === 'heart') {
    const s = new THREE.Shape(); s.moveTo(0, -1.2); s.bezierCurveTo(-2, 0.1, -1.2, 1.5, 0, 0.6); s.bezierCurveTo(1.2, 1.5, 2, 0.1, 0, -1.2);
    add(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, curveSegments: 20 }), film, 0, 0, -0.25);
  } else {
    add(new THREE.BoxGeometry(1.9, 1.5, 1.2), film, 0, 0, 0);
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), film, 0, 1, 0); add(new THREE.SphereGeometry(0.2, 14, 10), film, 0, 1.35, 0);
    for (const x of [-0.42, 0.42]) add(new THREE.SphereGeometry(0.17, 12, 8), solid, x, 0.15, 0.62);
    add(new THREE.TorusGeometry(0.36, 0.06, 8, 20, Math.PI), solid, 0, -0.2, 0.62).rotation.z = Math.PI;
    for (const x of [-1.08, 1.08]) add(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 16), film, x, 0, 0).rotation.z = Math.PI / 2;
  }
  return g;
}
