/**
 * The Galaxy Adventures look: a painted nebula sky, a giant ringed planet
 * far away for a sense of scale, space dust that streams past (and
 * stretches into streaks on boost), and a glowing engine trail.
 */
import * as THREE from 'three';
import { PAL } from '../../core/palette';
import { joint, toy } from './art';
import { nebulaOf } from './palette';

function nebulaTexture(cols?: string[]): THREE.CanvasTexture {
  const W = 1024, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1C1A4A'); bg.addColorStop(0.5, '#2B2F6B'); bg.addColorStop(1, '#1C1A4A');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  let seed = 9;
  const R = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  x.globalCompositeOperation = 'lighter';
  const base = cols ?? nebulaOf('sparkle');
  const alpha = [0.22, 0.2, 0.24, 0.18, 0.1];
  const clouds: [string, number][] = base.map((c, i) => [c, alpha[i % 5]]);
  for (let i = 0; i < 70; i++) {
    const [col, a] = clouds[i % clouds.length];
    // Clouds gather in two broad bands, so the sky has shape
    const band = i % 2 ? 0.38 : 0.62;
    const cx = R() * W, cy = H * (band + (R() - 0.5) * 0.35), r = 40 + R() * 150;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g;
    for (const dx of [-W, 0, W]) { x.save(); x.translate(dx, 0); x.beginPath(); x.ellipse(cx, cy, r * 1.6, r, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  }
  x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 900; i++) {
    const a = 0.3 + R() * 0.7;
    x.fillStyle = `rgba(255,255,255,${a})`;
    x.fillRect(R() * W, R() * H, R() < 0.1 ? 2 : 1, R() < 0.1 ? 2 : 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function bandTexture(cols: string[]): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256;
  const x = c.getContext('2d')!;
  let y = 0, i = 0;
  while (y < 256) { const hgt = 10 + ((i * 37) % 23); x.fillStyle = cols[i % cols.length]; x.fillRect(0, y, 8, hgt); y += hgt; i++; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface Look {
  /** Repaints the nebula sky in a region's colours. */
  setPalette(cols: string[]): void;
  /** The far ringed giant (hidden where a region has its own big planet). */
  showGiant(on: boolean): void;
  update(dt: number, ship: { x: number; z: number; h: number; ux: number; uz: number; boosting: boolean; tail: THREE.Vector3 | null }, cam: THREE.Camera, flying: boolean): void;
  dispose(): void;
}

export function buildLook(scene: THREE.Scene, trailColour = '#F5A524'): Look {
  const disposables: { dispose(): void }[] = [];
  // Nebula sky: a big inside-out sphere that travels with the camera
  const skyTex = nebulaTexture();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -10;
  scene.add(sky);
  disposables.push(skyTex, sky.geometry, sky.material as THREE.Material);

  // A giant ringed planet, far away and low, for scale; it moves a little slower than you
  const giant = new THREE.Group();
  const made = toy('giant_ringed');
  if (made) {
    // Softly lit all over, as if through haze
    const haze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: PAL.plum, emissiveIntensity: 0.35, transparent: true, opacity: 0.88 });
    made.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = haze; });
    joint(made, 'ring').rotation.x = 0.38;
    made.scale.setScalar(100);
    giant.add(made);
    disposables.push(haze);
  } else {
  const gTex = bandTexture(['#FFC2A1', '#D9A066', '#FFF4DC', '#D9774B', '#D9A066', '#FFC2A1']);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 32), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.9, emissive: '#5B3FA8', emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }));
  giant.add(ball);
  const ringGeo = new THREE.RingGeometry(220, 330, 96);
  const rc = document.createElement('canvas'); rc.width = 256; rc.height = 4;
  const rx = rc.getContext('2d')!;
  for (let i = 0; i < 256; i++) { const a = 0.25 + 0.55 * Math.abs(Math.sin(i * 0.19) * Math.cos(i * 0.05)); rx.fillStyle = `rgba(${200 + (i % 40)},${190 + (i % 30)},255,${a})`; rx.fillRect(i, 0, 1, 4); }
  const rTex = new THREE.CanvasTexture(rc); rTex.colorSpace = THREE.SRGBColorSpace;
  // Map the strip across the ring's width
  const uv = ringGeo.attributes.uv as THREE.BufferAttribute, pos = ringGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) { const r = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (r - 220) / 110, 0.5); }
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: rTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2 + 0.38;
  giant.add(ring);
  disposables.push(gTex, ball.geometry, ball.material as THREE.Material, ringGeo, rTex, ring.material as THREE.Material);
  }
  giant.rotation.z = 0.2;
  scene.add(giant);
  // Far off and low, half sunk below the flying plane, so it reads as scenery, not a place to land
  const GIANT = new THREE.Vector3(-1150, -520, -1250);
  giant.scale.setScalar(2.2);

  // Space dust: short lines in a box round the ship, wrapping round as you fly
  const N = 240, BOX = 140, HALF = BOX / 2;
  const dust = new Float32Array(N * 3);
  let seed = 5;
  const R = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < N; i++) dust.set([(R() - 0.5) * BOX, -14 + R() * 22, (R() - 0.5) * BOX], i * 3);
  const segPos = new Float32Array(N * 6), segCol = new Float32Array(N * 6);
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(segPos, 3));
  dGeo.setAttribute('color', new THREE.BufferAttribute(segCol, 3));
  const dMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const dustLines = new THREE.LineSegments(dGeo, dMat);
  dustLines.frustumCulled = false;
  scene.add(dustLines);
  disposables.push(dGeo, dMat);
  const tint = [new THREE.Color('#BFE6FF'), new THREE.Color('#F2729B'), new THREE.Color('#FFF1A8')];

  // Engine trail: a ribbon that tapers and fades behind the ship
  const T = 36;
  const hist: THREE.Vector3[] = [];
  const tPos = new Float32Array(T * 2 * 3), tCol = new Float32Array(T * 2 * 3);
  const idx: number[] = [];
  for (let i = 0; i < T - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  tGeo.setIndex(idx);
  const tMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const trail = new THREE.Mesh(tGeo, tMat);
  trail.frustumCulled = false;
  scene.add(trail);
  disposables.push(tGeo, tMat);
  const cTrail = new THREE.Color(trailColour), cBoost = new THREE.Color('#2EC4B6'), cNow = new THREE.Color();
  let boostMix = 0;

  const skies = new Map<string, THREE.CanvasTexture>([['', skyTex]]);
  return {
    showGiant(on) { giant.visible = on; },
    setPalette(cols) {
      const key = cols.join('|');
      let t = skies.get(key);
      if (!t) { t = nebulaTexture(cols); skies.set(key, t); disposables.push(t); }
      (sky.material as THREE.MeshBasicMaterial).map = t;
    },
    update(dt, ship, cam, flying) {
      sky.position.copy(cam.position);
      giant.position.set(GIANT.x + ship.x * 0.9, GIANT.y, GIANT.z + ship.z * 0.9);
      giant.rotation.y += dt * 0.01;
      dustLines.visible = flying; trail.visible = flying && !!ship.tail;
      if (!flying) { hist.length = 0; return; }
      // Dust
      const sp = Math.hypot(ship.ux, ship.uz);
      const len = ship.boosting ? 0.16 : 0.05;
      for (let i = 0; i < N; i++) {
        let x = dust[i * 3], z = dust[i * 3 + 2];
        const y = dust[i * 3 + 1];
        // Wrap into the box round the ship
        x = ((x - ship.x + HALF) % BOX + BOX) % BOX - HALF + ship.x;
        z = ((z - ship.z + HALF) % BOX + BOX) % BOX - HALF + ship.z;
        dust[i * 3] = x; dust[i * 3 + 2] = z;
        const o = i * 6;
        segPos[o] = x; segPos[o + 1] = y; segPos[o + 2] = z;
        segPos[o + 3] = x - ship.ux * len - 0.15; segPos[o + 4] = y; segPos[o + 5] = z - ship.uz * len;
        const c = tint[i % 3];
        // Dust fades in with speed, so it shows you are moving
        const k = Math.min(1, 0.25 + sp / 40);
        segCol[o] = c.r * k; segCol[o + 1] = c.g * k; segCol[o + 2] = c.b * k;
        segCol[o + 3] = 0; segCol[o + 4] = 0; segCol[o + 5] = 0;
      }
      dGeo.attributes.position.needsUpdate = true;
      dGeo.attributes.color.needsUpdate = true;
      // Trail
      if (!ship.tail) return;
      // A big jump (a new job, a teleport) starts the trail afresh
      if (hist.length && hist[0].distanceTo(ship.tail) > 12) hist.length = 0;
      hist.unshift(ship.tail.clone());
      if (hist.length > T) hist.length = T;
      boostMix += ((ship.boosting ? 1 : 0) - boostMix) * Math.min(1, dt * 5);
      cNow.copy(cTrail).lerp(cBoost, boostMix);
      const width = 0.32 + boostMix * 0.18;
      let sx = Math.cos(ship.h), sz = -Math.sin(ship.h);
      for (let i = 0; i < T; i++) {
        const p = hist[Math.min(i, hist.length - 1)] ?? ship.tail;
        // Side-on to this bit of the path, so the ribbon follows curves without twisting
        const q = hist[Math.min(i + 1, hist.length - 1)];
        if (q) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d > 0.05) { sx = dz / d; sz = -dx / d; } }
        const f = 1 - i / (T - 1);
        const w = width * f;
        const o = i * 6;
        tPos[o] = p.x + sx * w; tPos[o + 1] = p.y; tPos[o + 2] = p.z + sz * w;
        tPos[o + 3] = p.x - sx * w; tPos[o + 4] = p.y; tPos[o + 5] = p.z - sz * w;
        const a = f * f * (0.3 + Math.min(1, sp / 30) * 0.3);
        for (const q of [0, 3]) { tCol[o + q] = cNow.r * a; tCol[o + q + 1] = cNow.g * a; tCol[o + q + 2] = cNow.b * a; }
      }
      tGeo.attributes.position.needsUpdate = true;
      tGeo.attributes.color.needsUpdate = true;
    },
    dispose() {
      for (const o of [sky, giant, dustLines, trail]) scene.remove(o);
      for (const d of disposables) d.dispose();
    },
  };
}
