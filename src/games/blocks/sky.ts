/**
 * The sky over the quarry: the meadow behind it with its toy crane (or plain hills if that did not load), clouds, sun and moon, stars and fireflies, and how light it is. Made once each time
 * the game starts, however many worlds are played. Night is a soft blue-violet, never dark: every block can be seen.
 */
import * as THREE from 'three';
import { animate } from '../../core/animate';
import { isCalm } from '../../core/calm';
import type { Stage } from '../../core/engine';
import { clipsOf, cloneModel, ownMaterial } from '../../core/models';
import { PAL } from '../../core/palette';
import { C } from './colours';
import { W } from './world';

/** 0 by day, 1 at night, from how light it is (0 midnight, 1 noon). */
export const nightOf = (d: number): number => 1 - THREE.MathUtils.smoothstep(d, 0.2, 0.55);

export interface Sky {
  root: THREE.Group;
  /** 0 = midnight, 1 = noon. */
  setDaylight(d: number): void;
  /** The lamp on the child's hard hat, which lights the blocks near them once it is dark. */
  lampAt(x: number, y: number): void;
  update(dt: number, t: number, camX: number, camY: number): void;
  dispose(): void;
}

export function createSky(stage: Stage): Sky {
  const { scene } = stage, root = new THREE.Group();
  scene.add(root);
  const mine: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => { mine.push(x); return x; };
  const hemi = scene.children.find((c) => (c as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight | undefined;

  // The night sky: blue-violet above, plum along the hills
  const nightGeo = keep(new THREE.PlaneGeometry(220, 90, 1, 6)), cols: number[] = [], up = new THREE.Color(C.night), low = new THREE.Color(C.nightLow), c0 = new THREE.Color();
  for (let i = 0; i < nightGeo.attributes.position.count; i++) { c0.copy(low).lerp(up, THREE.MathUtils.clamp(nightGeo.attributes.position.getY(i) / 45 + 0.5, 0, 1)); cols.push(c0.r, c0.g, c0.b); }
  nightGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const nightMat = keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  const nightSky = new THREE.Mesh(nightGeo, nightMat);
  nightSky.renderOrder = -900; nightSky.userData.live = true; root.add(nightSky);
  // Always there, so that turning it up doesn't make the tablet rebuild every material
  const lamp = new THREE.PointLight(C.hatLamp, 0, 6, 1);
  lamp.position.z = 2; root.add(lamp);

  // The meadow: hills, the yard, and a crane that swings slowly
  const meadow = cloneModel('blocks', 'backdrop_meadow', { lod: false }), moves = meadow && animate(meadow, clipsOf('blocks', 'backdrop_meadow')), paints: THREE.MeshStandardMaterial[] = [];
  if (meadow && moves) {
    const looks = new Set<string>();
    meadow.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { looks.add((m.material as THREE.Material).name); m.castShadow = m.receiveShadow = false; } });
    for (const n of looks) paints.push(...ownMaterial(meadow, n).map(keep));
    moves.play('crane_swing'); root.add(meadow);
  }
  // Plain hills, if there is no meadow
  const hills = new THREE.Group();
  const hillMat = keep(new THREE.MeshStandardMaterial({ color: C.hills[0], roughness: 1 }));
  const hillMat2 = keep(new THREE.MeshStandardMaterial({ color: C.hills[1], roughness: 1 }));
  for (let i = 0; i < (meadow ? 0 : 12); i++) {
    const r = 9 + (i % 3) * 3;
    const m = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), i % 2 ? hillMat : hillMat2);
    m.position.set(-10 + i * 8, 10, -22 - (i % 2) * 6);
    m.scale.y = 0.6;
    hills.add(m);
  }
  root.add(hills);
  // Clouds
  const cloudMat = keep(new THREE.MeshStandardMaterial({ color: C.cloud, emissive: C.cloud, emissiveIntensity: 0.25, roughness: 1, transparent: true, opacity: 0.95 }));
  const clouds: THREE.Group[] = [], cloudGeo = [1.1, 1.6].map((r) => keep(new THREE.SphereGeometry(r, 16, 12)));
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const p = new THREE.Mesh(cloudGeo[j % 2], cloudMat);
      p.position.set(j * 1.3 - 2, (j % 2) * 0.5, 0);
      c.add(p);
    }
    c.position.set(i * 11, 31 + (i % 3) * 3, -27 - (i % 2) * 2);
    root.add(c);
    clouds.push(c);
  }
  // Sun, moon and stars
  const sun = new THREE.Mesh(keep(new THREE.SphereGeometry(2.2, 24, 16)), keep(new THREE.MeshBasicMaterial({ color: C.sun })));
  const moon = new THREE.Mesh(keep(new THREE.SphereGeometry(1.6, 24, 16)), keep(new THREE.MeshBasicMaterial({ color: C.moon })));
  root.add(sun, moon);
  const starGeo = keep(new THREE.BufferGeometry());
  const sp: number[] = [];
  for (let i = 0; i < 260; i++) sp.push(Math.random() * 140 - 40, 18 + Math.random() * 30, -30 - Math.random() * 6);
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = keep(new THREE.PointsMaterial({ color: C.cloud, size: 0.35, transparent: true, opacity: 0, depthWrite: false }));
  root.add(new THREE.Points(starGeo, starMat));
  // Fireflies at night
  const flyGeo = keep(new THREE.BufferGeometry());
  const flyPos = new Float32Array(40 * 3);
  const flySeed = Array.from({ length: 40 }, () => [Math.random() * W, 14 + Math.random() * 10, Math.random() * 6]);
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flyMat = keep(new THREE.PointsMaterial({ color: C.firefly, size: 0.25, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  root.add(new THREE.Points(flyGeo, flyMat));


  const sky = new THREE.Color();
  const DAY = new THREE.Color(C.day), DUSK = new THREE.Color(C.dusk), NIGHT = new THREE.Color(C.night);
  let daylight = 1;

  return {
    root,
    setDaylight(d) {
      daylight = d;
      if (d > 0.5) sky.copy(DUSK).lerp(DAY, Math.min(1, (d - 0.5) * 2.6)); else sky.copy(NIGHT).lerp(DUSK, d * 2);
      (scene.background as THREE.Color).copy(sky);
      scene.fog?.color.copy(sky);
      const night = nightOf(d);
      if (hemi) { hemi.intensity = 0.62 + d * 0.55; hemi.color.set(night > 0.5 ? C.nightFill : C.dayFill); }
      stage.sun.intensity = 1.2 + d * 1.2;
      scene.environmentIntensity = 0.28 + d * 0.17;
      stage.sun.color.set(night > 0.5 ? C.moonLight : C.dayLight);
      starMat.opacity = night; flyMat.opacity = night; nightMat.opacity = night; nightSky.visible = night > 0.01;
      lamp.intensity = night * 6;
      hillMat.color.set(C.hills[0]).lerp(NIGHT, night * 0.55);
      hillMat2.color.set(C.hills[1]).lerp(NIGHT, night * 0.55);
      for (const m of paints) m.color.set(PAL.white).lerp(NIGHT, night * 0.55);
      cloudMat.opacity = 0.95 - night * 0.6;
    },
    lampAt(x, y) { lamp.position.set(x, y, 2); },
    update(dt, t, camX, camY) {
      if (!isCalm()) moves?.update(dt);
      if (meadow) meadow.position.y = 3.5 + (camY - 16) * 0.7; // far away, so it moves less than the blocks do
      nightSky.position.set(camX, camY + 12, -42);
      for (const [i, c] of clouds.entries()) {
        c.position.x += dt * (0.4 + (i % 3) * 0.15);
        if (c.position.x > W + 20) c.position.x = -20;
      }
      // Sun and moon arc across the sky, following the camera
      const arc = (1 - daylight) * Math.PI;
      sun.position.set(camX + 14 - daylight * 4, 20 + daylight * 10, -32);
      sun.visible = daylight > 0.25;
      moon.position.set(camX - 12 + Math.cos(arc) * 2, 22 + (1 - daylight) * 8, -32);
      moon.visible = daylight < 0.55;
      if (flyMat.opacity > 0) {
        for (let i = 0; i < flySeed.length; i++) {
          const [fx, fy, ph] = flySeed[i];
          flyPos[i * 3] = fx + Math.sin(t * 0.6 + ph) * 1.2;
          flyPos[i * 3 + 1] = fy + Math.sin(t * 0.9 + ph * 2) * 0.8;
          flyPos[i * 3 + 2] = 1.2;
        }
        flyGeo.attributes.position.needsUpdate = true;
      }
    },
    dispose() { scene.remove(root); lamp.dispose(); mine.forEach((x) => x.dispose()); },
  };
}
