/**
 * Space weather for the far worlds. Storms come and go (a calm spell, a few
 * seconds building up, a storm, then it eases off). Each world has its own:
 *
 * - ice storms (Crystal Cove): snow and gusts that push you sideways;
 * - dust storms (Redrock): thick dust that cuts how far you can see;
 * - bumpy air (Neon Nova): wobbles low over the city, more in a gale;
 * - solar storms (Galaxy Edge): the radar goes fuzzy;
 * - gravity (Astro Mining Zone, Galaxy Edge): big things pull you towards them.
 *
 * Weather only ever nudges: every push is weaker than the slowest ship's
 * cruising speed, and nothing in a storm can hurt the ship or the cargo.
 */
import * as THREE from 'three';

export type WeatherKind = 'ice' | 'dust' | 'bumpy' | 'solar' | 'gravity';

export interface WeatherFx {
  /** 0 calm .. 1 full storm. */
  storm: number;
  /** Fog density (0 = none) and colour. */
  fog: number;
  fogColour: string;
  /** A screen tint (CSS colour) and how strong (0..1). */
  tint: string;
  tintAmount: number;
  /** Pushes on the ship (units/s). */
  wind: { x: number; z: number };
  pull: { x: number; z: number };
  /** Camera and steering wobble (0..1). */
  shake: number;
  /** Radar static (0..1). */
  fuzz: number;
}

export interface Well { x: number; z: number; range: number; strength: number }

export interface WeatherOpts {
  kind: WeatherKind;
  seed: number;
  /** Seconds of calm before the first storm. */
  firstCalm?: number;
  /** Has storms at all (gravity on its own has none). */
  storms?: boolean;
  fogColour?: string;
  fogMax?: number;
  tint?: string;
  tintMax?: number;
  windMax?: number;
  shakeMax?: number;
  fuzzMax?: number;
  particles?: { colour: string; count: number; size: number; fall: number };
  wells?: Well[];
  /** Always a little bumpy inside this circle (low over a city). */
  bumpy?: { x: number; z: number; r: number };
}

export interface Weather {
  kind: WeatherKind;
  /** Snow or dust round the ship; add it to the region's group. */
  group: THREE.Group;
  fx: WeatherFx;
  /** Moves the weather on; returns 'start' or 'end' when a storm begins or ends. */
  update(dt: number, t: number, at: { x: number; z: number }): 'start' | 'end' | null;
  /** Starts a storm now (tests and the first visit). */
  storm(): void;
  /** No storm at all from now until the next calm spell ends. */
  calm(): void;
  /** Little Courier: no storms or bumps at all while this is on. */
  still(on: boolean): void;
  dispose(): void;
}

/** The longest any weather pushes the ship (units/s); the slowest ship cruises at 22. */
export const MAX_PUSH = 9;

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

export function makeWeather(o: WeatherOpts): Weather {
  const R = rng(o.seed);
  const storms = o.storms !== false;
  const group = new THREE.Group();
  // Particles in a box that follows the ship
  const BOX = 150, H = 50;
  const wrap = (d: number) => (((d + BOX / 2) % BOX) + BOX) % BOX - BOX / 2;
  let pts: THREE.Points | null = null;
  let pos: Float32Array | null = null;
  if (o.particles) {
    pos = new Float32Array(o.particles.count * 3);
    for (let i = 0; i < o.particles.count; i++) { pos[i * 3] = (R() - 0.5) * BOX; pos[i * 3 + 1] = 6 + (R() - 0.5) * H; pos[i * 3 + 2] = (R() - 0.5) * BOX; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: o.particles.colour, size: o.particles.size, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, fog: false }));
    pts.frustumCulled = false;
    group.add(pts);
  }
  const fx: WeatherFx = { storm: 0, fog: 0, fogColour: o.fogColour ?? '#000000', tint: o.tint ?? 'transparent', tintAmount: 0, wind: { x: 0, z: 0 }, pull: { x: 0, z: 0 }, shake: 0, fuzz: 0 };
  // The storm cycle
  let phase: 'calm' | 'storm' = 'calm';
  let left = o.firstCalm ?? 20 + R() * 15;
  let level = 0;
  let windDir = R() * Math.PI * 2;
  let stilled = false;
  const startStorm = () => { phase = 'storm'; left = 20 + R() * 8; windDir = R() * Math.PI * 2; };

  return {
    kind: o.kind, group, fx,
    storm() { if (storms && !stilled) startStorm(); },
    still(on) { stilled = on; if (on) this.calm(); },
    calm() { phase = 'calm'; left = 40; level = 0; fx.storm = 0; fx.fog = 0; fx.tintAmount = 0; fx.wind.x = fx.wind.z = 0; fx.shake = 0; fx.fuzz = 0; if (pts) (pts.material as THREE.PointsMaterial).opacity = 0; },
    update(dt, t, at) {
      let ev: 'start' | 'end' | null = null;
      if (storms && !stilled) {
        left -= dt;
        if (left <= 0) {
          if (phase === 'calm') { startStorm(); ev = 'start'; }
          else { phase = 'calm'; left = 35 + R() * 20; ev = 'end'; }
        }
        level += ((phase === 'storm' ? 1 : 0) - level) * Math.min(1, dt / 2.5);
      }
      const L = level < 0.01 ? 0 : level;
      fx.storm = L;
      fx.fog = (o.fogMax ?? 0) * L;
      fx.tintAmount = (o.tintMax ?? 0) * L;
      // Gusts swing round slowly and come and go
      windDir += dt * 0.15;
      const gust = (o.windMax ?? 0) * L * (0.65 + 0.35 * Math.sin(t * 1.3));
      fx.wind.x = Math.cos(windDir) * gust; fx.wind.z = Math.sin(windDir) * gust;
      let shake = (o.shakeMax ?? 0) * L;
      if (o.bumpy && !stilled && Math.hypot(at.x - o.bumpy.x, at.z - o.bumpy.z) < o.bumpy.r) shake = Math.max(shake, 0.35);
      fx.shake = shake;
      fx.fuzz = (o.fuzzMax ?? 0) * L;
      // Gravity: stronger the closer you are, never more than the strongest push
      let px = 0, pz = 0;
      for (const w of o.wells ?? []) {
        const dx = w.x - at.x, dz = w.z - at.z, d = Math.hypot(dx, dz);
        if (d >= w.range || d < 1) continue;
        const k = w.strength * (1 - d / w.range);
        px += (dx / d) * k; pz += (dz / d) * k;
      }
      const m = Math.hypot(fx.wind.x + px, fx.wind.z + pz);
      if (m > MAX_PUSH) { const k = MAX_PUSH / m; fx.wind.x *= k; fx.wind.z *= k; px *= k; pz *= k; }
      fx.pull.x = px; fx.pull.z = pz;
      // Snow and dust blow past the ship
      if (pts && pos && o.particles) {
        const mat = pts.material as THREE.PointsMaterial;
        mat.opacity = Math.min(0.9, L * 1.1);
        pts.visible = L > 0.02;
        if (pts.visible) {
          const wx = fx.wind.x * 3 * dt, wz = fx.wind.z * 3 * dt, fall = o.particles.fall * dt;
          for (let i = 0, k = 0; i < pos.length; i += 3, k++) {
            pos[i] += wx; pos[i + 2] += wz;
            pos[i + 1] -= fall * (0.6 + (k % 5) * 0.1);
            if (pos[i + 1] < 6 - H / 2) pos[i + 1] += H;
            // Each flake wraps round the ship, so there is always snow (or dust) all around
            pos[i] = at.x + wrap(pos[i] - at.x);
            pos[i + 2] = at.z + wrap(pos[i + 2] - at.z);
          }
          (pts.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
        }
      }
      return ev;
    },
    dispose() {
      if (pts) { pts.geometry.dispose(); (pts.material as THREE.Material).dispose(); }
    },
  };
}
