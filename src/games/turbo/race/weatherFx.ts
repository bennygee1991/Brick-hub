/**
 * The weather on a circuit, kept light for tablets:
 *  - the sky, fog and sunlight for each weather (weatherLook);
 *  - clouds; a wet, shiny road with puddles that splash; spray behind cars;
 *  - wind gusts that push the car a little, with leaves blowing across;
 *  - a soft rain or wind sound.
 * Grip and braking in the wet are in handling.ts (weatherGrip, weatherBrake).
 */
import * as THREE from 'three';
import { audioContext, isMuted } from '../../../core/audio';
import { gamePause } from '../../../core/engine';
import { cloud } from '../art/kit';
import type { Sample, Weather } from '../world/tracks';
import type { Kart } from './kart';
import type { Particles } from './kartView';

export interface WeatherLook { sky: string; fog: string; fogNear: number; fogFar: number; sun: number; sunColour?: string; env?: number; hemi?: [string, string, number] }

/** How the sky and light look in this weather (the theme's own sky when it's fine). */
export function weatherLook(w: Weather, themeSky: string): WeatherLook {
  switch (w) {
    case 'cloudy': return { sky: '#CBD5E1', fog: '#CBD5E1', fogNear: 120, fogFar: 600, sun: 0.65, env: 0.75 };
    case 'rain': return { sky: '#94A3B8', fog: '#94A3B8', fogNear: 110, fogFar: 560, sun: 0.55, env: 0.7 };
    case 'heavyrain': return { sky: '#66768D', fog: '#94A3B8', fogNear: 70, fogFar: 380, sun: 0.42, env: 0.6 };
    case 'fog': return { sky: '#CBD5E1', fog: '#CBD5E1', fogNear: 30, fogFar: 170, sun: 0.75 };
    case 'evening': return { sky: '#FFC2A1', fog: '#FFC2A1', fogNear: 140, fogFar: 650, sun: 0.6, sunColour: '#FFC2A1', env: 0.45, hemi: ['#D9A066', '#5B3FA8', 0.6] };
    case 'wind': return { sky: themeSky, fog: themeSky, fogNear: 140, fogFar: 700, sun: 1 };
    default: return { sky: themeSky, fog: themeSky, fogNear: 140, fogFar: 700, sun: 1 };
  }
}

export const isWet = (w: Weather) => w === 'rain' || w === 'heavyrain';

export interface Puddle { x: number; z: number; r: number }

export interface WeatherFx {
  puddles: Puddle[];
  /** Wind push for the player's car right now (m/s² sideways). */
  gust(t: number): number;
  /** Each frame: spray, splashes and leaves. Returns true when the player hit a puddle this frame. */
  update(dt: number, t: number, me: Kart, others: Kart[]): boolean;
  dispose(): void;
}

/** A tiny repeatable random number maker, so puddles sit in the same places each race. */
function seeded(seed: number) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

export function startWeather(o: { scene: THREE.Scene; group: THREE.Group; samples: Sample[]; width: number; weather: Weather; fx: Particles; centre: THREE.Vector3; trackSeed: number }): WeatherFx {
  const { scene, weather, fx } = o;
  const wet = isWet(weather);
  const added: THREE.Object3D[] = [];
  const rnd = seeded(o.trackSeed);

  // Clouds high over the circuit (grey ones in the rain)
  if (weather === 'cloudy' || wet || weather === 'wind' || weather === 'evening') {
    const n = weather === 'heavyrain' ? 16 : weather === 'cloudy' || weather === 'rain' ? 12 : 7;
    const tint = weather === 'heavyrain' ? '#94A3B8' : wet ? '#CBD5E1' : weather === 'evening' ? '#FFC2A1' : '#FFFFFF';
    for (let i = 0; i < n; i++) {
      const c = cloud();
      c.traverse((m) => { const mesh = m as THREE.Mesh; if (mesh.isMesh) { const mt = (mesh.material as THREE.MeshStandardMaterial).clone(); mt.color.set(tint); mt.emissive.set(tint); mesh.material = mt; } });
      const a = rnd() * Math.PI * 2, d = 60 + rnd() * 220;
      c.position.set(o.centre.x + Math.cos(a) * d, 70 + rnd() * 45, o.centre.z + Math.sin(a) * d);
      c.scale.setScalar(4 + rnd() * 4);
      scene.add(c); added.push(c);
    }
  }

  // A wet road: darker and shiny (its own copy of the material, so other circuits stay dry)
  if (wet) {
    o.group.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh || mesh.name !== 'road') return;
      const c = (mesh.material as THREE.MeshStandardMaterial).clone();
      c.color.lerp(new THREE.Color('#2F3B52'), 0.45); c.roughness = 0.22; c.metalness = 0.15;
      mesh.material = c;
    });
  }

  // Puddles along the road, away from the start
  const puddles: Puddle[] = [];
  if (wet) {
    const sm = o.samples, n = weather === 'heavyrain' ? 16 : 10;
    const mat = new THREE.MeshStandardMaterial({ color: '#66768D', roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.8 });
    for (let i = 0; i < n; i++) {
      const s = sm[Math.floor(sm.length * (0.12 + 0.8 * (i + rnd() * 0.6) / n)) % sm.length];
      const nx = sm[(sm.indexOf(s) + 1) % sm.length];
      const tx = nx.x - s.x, tz = nx.z - s.z, tl = Math.hypot(tx, tz) || 1;
      const side = (rnd() * 2 - 1) * o.width * 0.28;
      const x = s.x + (-tz / tl) * side, z = s.z + (tx / tl) * side, r = 1.4 + rnd() * 1.2;
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), mat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(tx, tz);
      m.scale.set(1.6, 1, 1);
      m.position.set(x, 0.04, z);
      m.renderOrder = 1;
      scene.add(m); added.push(m);
      puddles.push({ x, z, r: r * 1.3 });
    }
  }

  // A soft sound for the weather: rain hiss or the wind
  let sound: { src: AudioBufferSourceNode; gain: GainNode; level: number } | null = null;
  const ac = audioContext();
  if (ac && (wet || weather === 'wind' || weather === 'snow')) {
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ac.createBiquadFilter();
    f.type = wet ? 'highpass' : 'bandpass'; f.frequency.value = wet ? 2500 : 500; f.Q.value = wet ? 0.5 : 0.8;
    const gain = ac.createGain(); gain.gain.value = 0;
    src.connect(f).connect(gain).connect(ac.destination);
    src.start();
    sound = { src, gain, level: weather === 'heavyrain' ? 0.05 : wet ? 0.03 : weather === 'snow' ? 0.012 : 0.03 };
  }

  const splashT = new WeakMap<Kart, number>();
  let leafT = 0, sprayT = 0;
  const gust = (t: number) => (weather === 'wind' ? 1.3 * Math.sin(t * 0.45) + 0.7 * Math.sin(t * 1.3 + 1) : 0);

  return {
    puddles,
    gust,
    update(dt, t, me, others) {
      let hitMe = false;
      if (sound && ac) {
        const wind = weather === 'wind' ? 0.6 + 0.4 * Math.abs(Math.sin(t * 0.45)) : 1;
        sound.gain.gain.setTargetAtTime(isMuted() || gamePause.on ? 0 : sound.level * wind, ac.currentTime, 0.2);
      }
      if (wet) {
        sprayT += dt;
        const spray = sprayT > 0.05; if (spray) sprayT = 0;
        for (const k of [me, ...others]) {
          const sp = Math.abs(k.vf);
          const back = -1.4, hx = Math.sin(k.h), hz = Math.cos(k.h);
          // Spray kicked up behind the wheels
          if (spray && sp > 8) fx.emit(k.x + hx * back, k.y + 0.4, k.z + hz * back, '#FFFFFF', { size: 0.3 + sp * 0.012, life: 0.32, vy: 1.4, vx: -hx * 2, vz: -hz * 2, additive: false, grow: 1.3 });
          // Splash through a puddle
          const last = splashT.get(k) ?? -9;
          if (sp > 5 && t - last > 0.6) for (const p of puddles) {
            if ((k.x - p.x) ** 2 + (k.z - p.z) ** 2 > p.r * p.r) continue;
            splashT.set(k, t);
            for (let i = 0; i < 8; i++) fx.emit(k.x + (Math.random() - 0.5) * 1.5, k.y + 0.3, k.z + (Math.random() - 0.5) * 1.5, i % 2 ? '#BFE6FF' : '#FFFFFF', { size: 0.4, life: 0.5, vy: 3 + Math.random() * 2, vx: (Math.random() - 0.5) * 4, vz: (Math.random() - 0.5) * 4, additive: false, grow: 0.8 });
            if (k === me) { hitMe = true; k.vf *= 0.95; }
            break;
          }
        }
      }
      if (weather === 'wind') {
        leafT += dt;
        if (leafT > 0.08) {
          leafT = 0;
          const g = gust(t), a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 18;
          fx.emit(me.x + Math.cos(a) * d, me.y + 0.5 + Math.random() * 2.5, me.z + Math.sin(a) * d, ['#7BC74D', '#F5A524', '#E5484D'][Math.floor(Math.random() * 3)], { size: 0.5, life: 2.2, vx: 4 + g * 3, vy: 0.2, vz: 1.5, additive: false });
        }
      }
      return hitMe;
    },
    dispose() {
      for (const a of added) scene.remove(a);
      if (sound) { try { sound.src.stop(); } catch { /* already stopped */ } sound.gain.disconnect(); }
    },
  };
}
