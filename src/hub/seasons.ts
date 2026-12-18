/**
 * Seasons and weather in Brick Town, from the real date (UK clock).
 *
 * Winter: snow on the ground, and some days it snows. Spring: blossom
 * drifting about, and showers. Summer: mostly sunny. Autumn: falling leaves
 * and rain. No holidays, just the weather.
 *
 * The weather is picked from the date and a three-hour slot, so both
 * tablets see the same weather at the same time with nothing sent between
 * them. One small cloud of falling bits follows the camera (a few hundred
 * points, one draw call).
 */
import * as THREE from 'three';
import { londonClock } from './daynight';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type Weather = 'clear' | 'snow' | 'rain' | 'blossom' | 'leaves';

const SEASONS: Season[] = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];

export function seasonOf(now = new Date()): Season {
  return SEASONS[londonClock(now).month];
}

/** What each season's weather can be, picked by the slot (repeats make it likelier). */
const CHOICES: Record<Season, Weather[]> = {
  winter: ['snow', 'snow', 'clear', 'snow', 'clear', 'rain'],
  spring: ['blossom', 'clear', 'blossom', 'rain', 'blossom', 'clear'],
  summer: ['clear', 'clear', 'blossom', 'clear', 'clear', 'rain'],
  autumn: ['leaves', 'rain', 'leaves', 'clear', 'leaves', 'rain'],
};

/** The weather now: the same on every tablet for each three-hour slot of the day. */
export function weatherOf(now = new Date()): Weather {
  const { hour } = londonClock(now);
  const day = Math.floor(now.getTime() / 86400000);
  let h = (Math.imul(day, 2654435761) + Math.floor(hour / 3) * 40503) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0; h = Math.imul(h, 0x5bd1e995) >>> 0; h = (h ^ (h >>> 15)) >>> 0;
  const list = CHOICES[seasonOf(now)];
  return list[h % list.length];
}

/** For testing and screenshots: ?season=winter&weather=snow */
export function townSeason(now = new Date()): { season: Season; weather: Weather } {
  const q = new URLSearchParams(location.search);
  const s = q.get('season') as Season | null, w = q.get('weather') as Weather | null;
  const season = s && SEASONS.includes(s) ? s : seasonOf(now);
  const weather = w && (['clear', 'snow', 'rain', 'blossom', 'leaves'] as string[]).includes(w) ? w : s ? CHOICES[season][0] : weatherOf(now);
  return { season, weather };
}

/** How each season paints the ground and the wild flowers. */
export const SEASON_LOOK: Record<Season, { grass: string; flowers: number; flowerColours?: string[]; hills?: string[] }> = {
  winter: { grass: '#EAF2F8', flowers: 0, hills: ['#F4F8FC', '#E3ECF5', '#FFFFFF'] },
  spring: { grass: '#7DC65E', flowers: 1 },
  summer: { grass: '#8FCB55', flowers: 0.8 },
  autumn: { grass: '#A9BC5A', flowers: 0.35, hills: ['#C9B45A', '#B98A4A', '#A8B85C'], flowerColours: ['#F28C28', '#E5484D', '#FFC93C', '#C9772E'] },
};

/** The sky goes greyer when it rains (and a little when it snows). */
export function weatherDim(w: Weather): number {
  return w === 'rain' ? 0.6 : w === 'snow' ? 0.85 : 1;
}

function sprite(kind: Exclude<Weather, 'clear'>): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  if (!x) return new THREE.Texture();
  if (kind === 'snow') {
    // A soft white flake with a faint blue rim, so it shows against snow too
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(150,175,210,0.8)'); g.addColorStop(1, 'rgba(150,175,210,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  } else if (kind === 'rain') {
    x.strokeStyle = 'rgba(200,225,255,0.9)'; x.lineWidth = 2.5; x.lineCap = 'round';
    x.beginPath(); x.moveTo(17, 2); x.lineTo(15, 30); x.stroke();
  } else if (kind === 'blossom') {
    x.fillStyle = '#FFC3D8';
    x.beginPath(); x.ellipse(16, 16, 12, 7, 0.6, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#FFE3EE'; x.beginPath(); x.ellipse(13, 14, 5, 3, 0.6, 0, Math.PI * 2); x.fill();
  } else {
    x.fillStyle = '#F28C28';
    x.beginPath(); x.moveTo(16, 2); x.quadraticCurveTo(30, 14, 16, 30); x.quadraticCurveTo(2, 14, 16, 2); x.fill();
    x.strokeStyle = '#B5581A'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(16, 4); x.lineTo(16, 29); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface WeatherFx {
  object: THREE.Points | null;
  update(dt: number, t: number, around: THREE.Vector3): void;
  dispose(): void;
}

/** The falling snow, rain, blossom or leaves round the camera (nothing for clear weather). */
export function weatherFx(w: Weather, saver: boolean): WeatherFx {
  if (w === 'clear') return { object: null, update() {}, dispose() {} };
  const n = (w === 'rain' ? 700 : w === 'snow' ? 600 : 160) * (saver ? 0.5 : 1);
  const W = 44, H = 18, D = 40;
  const pos = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * W;
    pos[i * 3 + 1] = Math.random() * H;
    pos[i * 3 + 2] = (Math.random() - 0.5) * D;
    seed[i] = Math.random() * 10;
  }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); // it follows the camera: never culled
  const tex = sprite(w);
  const size = w === 'rain' ? 0.6 : w === 'snow' ? 0.5 : 0.5;
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size, transparent: true, depthWrite: false, opacity: w === 'rain' ? 0.7 : 0.95 }));
  pts.userData.live = true; // moves every frame: never merged into the scenery
  pts.renderOrder = 2;
  const fall = w === 'rain' ? 16 : w === 'snow' ? 1.4 : w === 'blossom' ? 0.9 : 1.6;
  return {
    object: pts,
    update(dt, t, around) {
      pts.position.set(around.x, 0, around.z);
      for (let i = 0; i < n; i++) {
        const k = i * 3, s = seed[i];
        let y = pos[k + 1] - fall * dt * (0.8 + (s % 1) * 0.4);
        if (w !== 'rain') {
          // Drift and flutter
          pos[k] += Math.sin(t * 0.9 + s) * dt * (w === 'snow' ? 0.5 : 1.2) + dt * 0.35;
          pos[k + 2] += Math.cos(t * 0.7 + s * 1.3) * dt * (w === 'snow' ? 0.4 : 0.9);
          if (pos[k] > W / 2) pos[k] -= W;
        }
        if (y < 0) {
          y += H;
          pos[k] = (Math.random() - 0.5) * W;
          pos[k + 2] = (Math.random() - 0.5) * D;
        }
        pos[k + 1] = y;
      }
      attr.needsUpdate = true;
    },
    dispose() { geo.dispose(); tex.dispose(); (pts.material as THREE.Material).dispose(); pts.removeFromParent(); },
  };
}
