/**
 * Turbo Town v1: drive anywhere on the island, then drive into a ring to
 * play. Sunny Circuit and the Forest Rally against Zoom Zebra, Turbo Toad
 * and Rally Rhino; the 4-race Turbo Cup; Cop Chase with Chief Hattie to stop
 * the Sticky Paws gang; and the garage, where every old part still works.
 */
import { timeTargetsEl } from '../../core/timing';
import * as THREE from 'three';
import { sfx, startEngine, tune, type Engine } from '../../core/audio';
import { createStage, type Stage } from '../../core/engine';
import type { GameContext, GameModule, GameResult } from '../../core/game';
import { input } from '../../core/input';
import { addScore } from '../../core/rewards';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { sparkleBurst } from '../../hub/props';
import { button, h, htmlEl } from '../../ui/dom';
import { HORNS, type CarConfig } from './car';
import { aiControls, Car, ChaseCam, trackDir, trackIndex, type Controls } from './drive';
import { openGarage } from './garage';
import { createTurboHud, EVENT_ICONS, FACES, type TurboHud } from './hud';
import { buildIsland, makeTrack, TRACKS, type EventSpot, type Island, type Track, type TrackId } from './island';
import { buildCar, character, getawayVan, type Character } from './models';
import { trackRecord, turboSave, type TurboSave } from './progress';
import { createStudio, STUDIO } from './studio';

// ---------------------------------------------------------------- the cast

interface RivalDef { id: Character; name: string; cfg: CarConfig; skill: Record<TrackId, number>; colour: string }
export const RIVALS: RivalDef[] = [
  { id: 'zebra', name: 'Zoom Zebra', colour: '#1F2430', skill: { sunny: 0.97, forest: 0.9, snow: 0.85 }, cfg: { colour: '#FBFBF8', body: 'racer', spoiler: 'wing', engine: 'rocket', wheels: 'road', sticker: 'bolt', number: 1, horn: 'toot' } },
  { id: 'toad', name: 'Turbo Toad', colour: '#7BB661', skill: { sunny: 0.92, forest: 0.93, snow: 1.02 }, cfg: { colour: '#8AC926', body: 'buggy', spoiler: 'small', engine: 'zippy', wheels: 'snow', sticker: 'flower', number: 8, horn: 'quack' } },
  { id: 'rhino', name: 'Rally Rhino', colour: '#94A3B8', skill: { sunny: 0.89, forest: 0.98, snow: 0.91 }, cfg: { colour: '#94A3B8', body: 'muscle', spoiler: 'big', engine: 'turbo', wheels: 'mud', sticker: 'flame', number: 4, horn: 'honk' } },
];
const RIVAL_LINES: Record<Character, string[]> = {
  zebra: ['Watch my winning pose!', 'Nobody beats me on tarmac!', 'Ooh, you are fast!'],
  toad: ['Readyyy... steadyyy...', 'Weee, slippy!', 'Nice driving, friend.'],
  rhino: ['Mud, glorious mud!', 'The forest is my home!', 'Good race!'],
  hattie: [], raccoon: [],
};

interface Cup { round: number; points: Map<string, number> }
const CUP: { track: TrackId; reversed: boolean }[] = [
  { track: 'sunny', reversed: false }, { track: 'forest', reversed: false }, { track: 'snow', reversed: false }, { track: 'sunny', reversed: true },
];
/** Who leads the talking on each track. */
const HOST_RIVAL: Record<TrackId, number> = { sunny: 0, forest: 2, snow: 1 };
const CUP_POINTS = [10, 6, 4, 3];

// ---------------------------------------------------------------- session state

let S: Session | null = null;
let autoIdx = 0;

interface Mode { name: string; update(dt: number, t: number): void; dispose(): void; others?(): { x: number; z: number; colour: string }[]; debug?(): unknown }

interface Session {
  root: HTMLElement;
  profile: Profile;
  ctx: GameContext;
  save: TurboSave;
  stage: Stage;
  island: Island;
  player: Car;
  cam: ChaseCam;
  hud: TurboHud;
  engine: Engine;
  mode: Mode | null;
  effects: ((dt: number) => boolean)[];
  dust: Dust;
  arrow: THREE.Group;
  target: string | null;
  paused: boolean;
  t: number;
  cup: Cup | null;
  camOverride?: boolean;
  /** Set while the garage showroom is open: the sun lights it instead of the car. */
  studio?: { x: number; z: number };
  track?: Track;
}

// ---------------------------------------------------------------- dust, splashes and snow sprays

interface Dust { emit(x: number, y: number, z: number, colour: THREE.Color, n: number, up?: number): void; update(dt: number): void }

function makeDust(scene: THREE.Scene): Dust {
  const MAX = 220;
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, transparent: true, opacity: 0.85 }), MAX);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  scene.add(im);
  const P = Array.from({ length: MAX }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1 }));
  const m = new THREE.Matrix4();
  let next = 0;
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX; i++) { im.setMatrixAt(i, hidden); im.setColorAt(i, new THREE.Color('#fff')); }
  return {
    emit(x, y, z, colour, n, up = 1) {
      for (let k = 0; k < n; k++) {
        const p = P[next]; next = (next + 1) % MAX;
        p.x = x + (Math.random() - 0.5) * 0.8; p.y = y + 0.2; p.z = z + (Math.random() - 0.5) * 0.8;
        p.vx = (Math.random() - 0.5) * 2; p.vy = (0.8 + Math.random() * 1.6) * up; p.vz = (Math.random() - 0.5) * 2;
        p.life = 0; p.max = 0.5 + Math.random() * 0.4;
        im.setColorAt((next - 1 + MAX) % MAX, colour);
      }
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    },
    update(dt) {
      for (let i = 0; i < MAX; i++) {
        const p = P[i];
        if (p.life >= p.max) { im.setMatrixAt(i, hidden); continue; }
        p.life += dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 3 * dt;
        const s = Math.max(0, 1 - p.life / p.max) * (0.6 + p.life * 2);
        m.makeScale(s, s, s).setPosition(p.x, Math.max(0.05, p.y), p.z);
        im.setMatrixAt(i, m);
      }
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
const DUST_COL: Record<string, THREE.Color> = { tarmac: new THREE.Color('#E2E8F0'), dirt: new THREE.Color('#C79A6B'), mud: new THREE.Color('#6B4A2B'), snow: new THREE.Color('#FFFFFF'), grass: new THREE.Color('#9BD067') };

// ---------------------------------------------------------------- reading the controls

/** Test hooks (only with ?test): drive the player's car with the computer driver, and run time faster. */
const TEST = { autopilot: false, timeScale: 1 };

function playerControls(assist: boolean): Controls {
  if (TEST.autopilot && S) {
    const tr = S.track ?? S.island.sunny;
    const idx = trackIndex(tr, S.player.x, S.player.z, autoIdx);
    autoIdx = idx;
    return aiControls(S.player, tr, idx, 0, 1);
  }
  // Pedals (or gamepad triggers) first; on Easy the car goes by itself until you brake
  const y = input.move.y;
  const throttle = input.held('brake') ? -1 : input.held('go') ? 1
    : assist ? (y < -0.45 ? -1 : 1) : y > 0.2 ? y : y < -0.2 ? y : 0;
  return { steer: input.move.x, throttle, drift: input.held('b'), nitro: input.pressed('a') };
}

function drivePlayer(s: Session, dt: number, c: Controls) {
  const p = s.player;
  const wasNitro = p.nitroT > 0;
  p.step(c, s.island, dt, s.ctx.assist);
  if (!wasNitro && p.nitroT > 0) sfx('nitro');
  if (p.bumped > 0.39) { sfx('boing'); s.cam.pos.y += 0.3; }
  if (p.landed > 0.29) { sfx('land'); s.dust.emit(p.x, 0, p.z, DUST_COL[p.surface], 10, 1.5); }
  // Dust, splashes and snow sprays behind the wheels
  const sp = p.speed;
  if (!p.air && sp > 6) {
    const rate = p.surface === 'tarmac' ? (p.drifting ? 0.6 : 0) : p.surface === 'grass' ? 0.25 : 0.7;
    if (Math.random() < rate) s.dust.emit(p.x - Math.sin(p.h) * 1.4, 0, p.z - Math.cos(p.h) * 1.4, DUST_COL[p.surface], p.surface === 'mud' ? 3 : 1, p.surface === 'mud' ? 2 : 1);
    if (p.surface === 'mud' && Math.random() < 0.05) sfx('splash');
    if (p.drifting && Math.random() < 0.08) sfx('skid');
  }
  s.engine.set(Math.min(1, sp / 30), p.nitroT > 0);
  s.hud.setNitro(p.nitro, p.nitroT > 0);
  document.querySelector('.screen.game')?.classList.toggle('turbo-rewind', p.rewinding > 0);
}

function honk(s: Session) { tune(HORNS[s.save.car.horn], { type: s.save.car.horn === 'quack' ? 'sawtooth' : 'square', step: 0.12, volume: 0.12 }); }

// ---------------------------------------------------------------- event rings

function eventRings(s: Session): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  const rings: { e: EventSpot; ring: THREE.Mesh; sign: THREE.Sprite; beam: THREE.Mesh }[] = [];
  for (const e of s.island.events) {
    const soon = e.id.startsWith('soon_');
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.35, 10, 48), new THREE.MeshStandardMaterial({ color: e.colour, emissive: e.colour, emissiveIntensity: 0.6, roughness: 0.3 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(e.x, 0.3, e.z);
    group.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 9, 32, 1, true), new THREE.MeshBasicMaterial({ color: e.colour, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.set(e.x, 4.5, e.z);
    group.add(beam);
    // Picture sign
    const c = document.createElement('canvas'); c.width = 256; c.height = 300;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sign.scale.set(6, 7, 1); sign.position.set(e.x, 11, e.z);
    group.add(sign);
    const img = new Image();
    img.onload = () => {
      const x = c.getContext('2d')!;
      x.fillStyle = '#fff'; x.strokeStyle = e.colour; x.lineWidth = 14;
      x.beginPath(); x.roundRect(10, 10, 236, 280, 36); x.fill(); x.stroke();
      x.drawImage(img, 38, 26, 180, 180);
      x.fillStyle = '#1F2430'; x.font = '700 34px Fredoka, system-ui, sans-serif'; x.textAlign = 'center';
      x.fillText(e.name, 128, 252);
      if (soon) { x.fillStyle = '#FFC93C'; x.beginPath(); x.roundRect(150, 6, 100, 44, 18); x.fill(); x.fillStyle = '#7A4E00'; x.font = '700 26px Fredoka, system-ui, sans-serif'; x.fillText('Soon!', 200, 37); }
      tex.needsUpdate = true;
    };
    img.src = `data:image/svg+xml;utf8,${encodeURIComponent((EVENT_ICONS[e.icon] ?? '').replace('class="icon"', 'width="180" height="180"'))}`;
    rings.push({ e, ring, sign, beam });
  }
  return {
    group,
    update(t) {
      const p = s.player;
      rings.forEach((r, i) => {
        r.ring.position.y = 0.3 + Math.sin(t * 2 + i) * 0.1;
        r.sign.position.y = 11 + Math.sin(t * 1.5 + i) * 0.3;
        // The light beam fades away as you drive up, so it never fogs the view
        const d = Math.hypot(r.e.x - p.x, r.e.z - p.z);
        (r.beam.material as THREE.MeshBasicMaterial).opacity = 0.18 * Math.min(1, Math.max(0, (d - 7) / 18));
        r.beam.visible = d > 7;
      });
    },
  };
}

function eventCard(s: Session, e: EventSpot, onGo: () => void, onClose: () => void) {
  const card = h('div', { class: 'card event-card', role: 'dialog', 'aria-label': e.name });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = `linear-gradient(180deg, color-mix(in srgb, ${e.colour} 28%, #FFF8EC), #FFF8EC 55%)`;
  card.append(h('div', { class: 'pic', html: EVENT_ICONS[e.icon] }), h('h2', {}, e.name));
  const close = () => { panel.remove(); onClose(); };
  if (e.id === 'sunny' || e.id === 'forest' || e.id === 'snow') {
    const rec = s.save.tracks[e.id];
    card.append(h('div', { class: 'rivals' }, ...RIVALS.map((r) => htmlEl(FACES[r.id]))));
    card.append(h('div', { class: 'best' },
      h('span', { html: EVENT_ICONS.sunny.replace(/<circle[^>]*\/>/, '') }), `${TRACKS[e.id].laps} laps`,
      rec?.bestLap ? h('span', {}, `Best lap ${rec.bestLap.toFixed(1)}s`) : null,
      rec?.wins ? h('span', {}, `Wins ${rec.wins}`) : null));
  } else if (e.id === 'cup') {
    card.append(h('div', { class: 'cup-row' }, ...CUP.map((c) => h('span', { class: c.reversed ? 'rev' : '', html: EVENT_ICONS[c.track] }))));
    card.append(h('p', { style: 'font-size:20px;margin:6px 0' }, '4 races. Most points wins the Turbo Cup!'));
    if (s.save.cupWins) card.append(h('div', { class: 'best' }, h('span', { html: EVENT_ICONS.cup }), `Cups won: ${s.save.cupWins}`));
  } else if (e.id === 'chase') {
    card.append(h('div', { class: 'rivals' }, htmlEl(FACES.hattie), htmlEl(FACES.raccoon), htmlEl(FACES.raccoon), htmlEl(FACES.raccoon)));
    card.append(h('p', { style: 'font-size:21px;margin:6px 0' }, 'Chief Hattie needs you! Bump each Sticky Paws van 3 times.'));
    if (s.save.chaseBest) card.append(h('div', { class: 'best' }, `Best: all caught in ${s.save.chaseBest.toFixed(0)}s`));
  } else {
    card.append(h('div', { class: 'soon-tag' }, 'Coming soon!'));
    const teasers: Record<string, string> = { soon_stunt: 'Stunt challenges are coming. Try the ramps and knock the giant pins!', soon_delivery: 'Deliveries are coming. Take parcels all over the island!' };
    card.append(h('p', { class: 'soon-teaser' }, teasers[e.id] ?? ''));
    card.append(h('div', { class: 'row' }, button({ icon: 'tick', label: 'OK', colour: 'green', big: true, onClick: close })));
    s.root.append(panel);
    return;
  }
  card.append(h('div', { class: 'row' },
    button({ icon: 'cross', aria: 'Not now', colour: 'grey', round: true, big: true, onClick: close }),
    button({ icon: 'play', label: 'Go!', colour: 'green', big: true, onClick: () => { panel.remove(); onGo(); } })));
  s.root.append(panel);
}

// ---------------------------------------------------------------- free roam

function suggest(s: Session): string {
  const t = s.profile.town.stats.turbo ?? {};
  if (!s.save.built) return 'garage';
  if (!t.race_finished) return 'sunny';
  if (!s.save.tracks.forest?.races) return 'forest';
  if (!t.chase_won) return 'chase';
  if (!s.save.tracks.snow?.races) return 'snow';
  return 'cup';
}

function freeRoam(s: Session, at?: { x: number; z: number; h: number }): Mode {
  const sp = at ?? s.island.spawn;
  s.player.place(sp.x, sp.z, sp.h);
  s.player.model.siren.visible = false;
  s.cam.snap(s.player);
  s.hud.race(null); s.hud.chase(null); s.hud.targets(null); s.hud.setMap(true);
  s.target = s.target ?? suggest(s);
  const rings = eventRings(s);
  s.stage.scene.add(rings.group);
  let inside: string | null = s.island.events.find((e) => Math.hypot(e.x - sp.x, e.z - sp.z) < 6)?.id ?? null;
  let cardOpen = false;
  // Rivals practising: Zoom Zebra lapping Sunny Circuit, Rally Rhino in the forest
  const practice = [RIVALS[0], RIVALS[2]].map((r, i) => {
    const tr = i === 0 ? s.island.sunny : s.island.forest;
    const car = new Car(r.cfg, buildCar(r.cfg, { character: r.id }));
    const idx = Math.floor(tr.pts.length * (0.3 + i * 0.2));
    const p = tr.pts[idx];
    car.place(p.x, p.y, trackDir(tr, idx));
    s.stage.scene.add(car.model.group);
    return { car, tr, idx, lane: 0 };
  });
  const offTalk = window.setTimeout(() => {
    const lines: Record<string, [string, string]> = {
      garage: ['hattie', 'Welcome to Turbo Town! Pop into your garage first.'],
      sunny: ['zebra', 'Race me at Sunny Circuit! Follow the arrow.'],
      forest: ['rhino', 'Come and race in my muddy forest!'],
      snow: ['toad', 'Snowy Peaks is so slippy! Snow wheels help. Race me!'],
      chase: ['hattie', 'The Sticky Paws gang took the doughnuts! Come to the police station.'],
      cup: ['toad', 'The Turbo Cup is waiting at Sunny Circuit...'],
    };
    const l = lines[suggest(s)];
    if (l) s.hud.say(l[0], l[1], 4500);
  }, 900);

  return {
    name: 'roam',
    others: () => practice.map((p) => ({ x: p.car.x, z: p.car.z, colour: p.car.cfg.colour })),
    update(dt, t) {
      rings.update(t);
      for (const pr of practice) {
        pr.idx = trackIndex(pr.tr, pr.car.x, pr.car.z, pr.idx);
        pr.car.step(aiControls(pr.car, pr.tr, pr.idx, pr.lane, 0.8), s.island, dt, true);
        if (Car.bump(s.player, pr.car)) sfx('boing');
        pr.car.sync(dt, t);
      }
      if (cardOpen) { s.player.vx *= 0.8; s.player.vz *= 0.8; drivePlayer(s, dt, { steer: 0, throttle: 0, drift: false, nitro: false }); return; }
      drivePlayer(s, dt, playerControls(s.ctx.assist));
      // Driving into a ring opens its card
      const p = s.player;
      const hit = s.island.events.find((e) => Math.hypot(e.x - p.x, e.z - p.z) < 4.2);
      if (!hit) inside = null;
      else if (hit.id !== inside) {
        inside = hit.id;
        cardOpen = true;
        sfx('pop');
        const done = () => { cardOpen = false; };
        if (hit.id === 'garage') { garage(s); return; }
        eventCard(s, hit, () => { cardOpen = false; startEvent(s, hit.id); }, done);
      }
    },
    dispose() {
      clearTimeout(offTalk);
      s.stage.scene.remove(rings.group);
      for (const pr of practice) s.stage.scene.remove(pr.car.model.group);
    },
  };
}

function startEvent(s: Session, id: string) {
  if (id === 'sunny' || id === 'forest' || id === 'snow') { s.cup = null; setMode(s, raceMode(s, makeTrack(TRACKS[id]), null)); }
  else if (id === 'cup') { s.cup = { round: 0, points: new Map() }; setMode(s, raceMode(s, makeTrack(TRACKS[CUP[0].track], CUP[0].reversed), s.cup)); }
  else if (id === 'chase') setMode(s, chaseMode(s));
}

function setMode(s: Session, m: Mode) { s.mode?.dispose(); s.mode = m; }

function backToRoam(s: Session, id: string) {
  const e = s.island.events.find((x) => x.id === id)!;
  // Pop out just beside the ring, pointing away from it
  const a = Math.atan2(-e.x, -e.z);
  setMode(s, freeRoam(s, { x: e.x + Math.sin(a) * 7, z: e.z + Math.cos(a) * 7, h: a }));
}

// ---------------------------------------------------------------- the garage

function garage(s: Session) {
  const p = s.player;
  p.place(-30, 16.5, Math.PI);
  p.vx = p.vz = 0;
  s.hud.setMap(false);
  s.root.classList.add('in-garage');
  const driver = { animal: s.profile.animal, colour: s.profile.colour };
  const studio = createStudio(s.stage.scene);
  studio.setCar(s.save.car, driver);
  let turn = 0.6, spinV = 0, idle = 0;
  const cam = s.stage.camera;
  const fog = s.stage.scene.fog;
  s.stage.scene.fog = null;
  s.studio = STUDIO;
  const orbit: Mode = {
    name: 'garage',
    update(dt, t) {
      s.camOverride = true;
      // The turntable turns slowly by itself, and spins when you drag it
      idle += dt;
      turn += spinV + (idle > 1.5 ? dt * 0.35 : 0);
      spinV *= Math.pow(0.02, dt);
      studio.turntable.rotation.y = turn;
      studio.car?.update(dt, 0, Math.sin(t * 0.8) * 0.3, false, t);
      // Keep the car in the middle of the space the panel leaves free
      const rw = s.root.clientWidth, rh = s.root.clientHeight;
      const wide = rw > rh * 1.1;
      const R = wide ? 8.2 : 10.5;
      const panelLeft = (s.root.querySelector('.g2-panel') as HTMLElement | null)?.getBoundingClientRect().left ?? rw;
      const frac = wide ? Math.max(0, Math.min(0.75, (rw - panelLeft) / rw)) : 0;
      const viewW = 2 * R * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (rw / Math.max(1, rh));
      const off = (frac / 2) * viewW;
      cam.position.set(STUDIO.x + off, 3.1, STUDIO.z + R);
      cam.lookAt(STUDIO.x + off, wide ? 0.9 : -0.6, STUDIO.z);
      p.sync(dt, t);
    },
    dispose() { s.camOverride = false; s.studio = undefined; s.stage.scene.fog = fog; studio.dispose(); s.root.classList.remove('in-garage'); },
  };
  setMode(s, orbit);
  s.hud.say('hattie', 'Build your dream car! Every part changes how it drives.', 3800);
  openGarage(s.root, s.save.car, {
    driver,
    onChange: (cfg) => { studio.setCar(cfg, driver); idle = 0; },
    onSpin: (d) => { spinV = d * 0.6; turn += d; idle = 0; },
    onDone: (cfg) => {
      rebuildCar(s, cfg);
      s.save.car = cfg;
      const first = !s.save.built;
      s.save.built = true;
      commit();
      if (first || !(s.profile.town.stats.turbo?.car_built)) town.report({ game: 'turbo', event: 'car_built', data: { ...cfg } }, s.profile);
      honk(s);
      s.target = suggest(s);
      setMode(s, freeRoam(s, { x: -30, z: 10, h: Math.PI / 2 }));
      s.cam.snap(s.player);
    },
  });
}

function rebuildCar(s: Session, cfg: CarConfig) {
  const old = s.player.model;
  const m = buildCar(cfg, { animal: s.profile.animal, colour: s.profile.colour });
  s.stage.scene.remove(old.group);
  s.stage.scene.add(m.group);
  s.player.setConfig(cfg, m);
  s.player.sync(0, s.t);
}

// ---------------------------------------------------------------- races

interface Racer { car: Car; name: string; face: string; idx: number; lap: number; half: boolean; lapStart: number; best: number; finish: number; skill: number; lane: number; rival?: RivalDef }

function raceMode(s: Session, tr: Track, cup: Cup | null): Mode {
  s.hud.setMap(true);
  s.track = tr;
  autoIdx = tr.pts.length - 8;
  const n = tr.pts.length;
  const trackId = tr.def.id;
  const laps = tr.def.laps;
  s.hud.targets(timeTargetsEl('turbo', `${trackId}-race`, s.profile));
  const assist = s.ctx.assist;
  // Grid: two by two behind the line, the player in the second row
  const grid = (row: number, col: number) => {
    const i = (n - 4 - row * 4) % n;
    const p = tr.pts[i], d = trackDir(tr, i);
    const lane = col ? 2.6 : -2.6;
    return { x: p.x + Math.cos(d) * lane, z: p.y - Math.sin(d) * lane, h: d, i };
  };
  const racers: Racer[] = [];
  const slots = [[0, 0], [0, 1], [1, 1], [1, 0]];
  RIVALS.forEach((r, k) => {
    const car = new Car(r.cfg, buildCar(r.cfg, { character: r.id }));
    const g = grid(slots[k === 2 ? 3 : k][0], slots[k === 2 ? 3 : k][1]);
    car.place(g.x, g.z, g.h);
    s.stage.scene.add(car.model.group);
    racers.push({ car, name: r.name, face: FACES[r.id], idx: g.i, lap: 0, half: true, lapStart: 0, best: Infinity, finish: 0, skill: r.skill[trackId] * (assist ? 0.86 : s.ctx.tune.rival), lane: [-1.8, 1.8, 0][k], rival: r });
  });
  const pg = grid(slots[2][0], slots[2][1]);
  s.player.place(pg.x, pg.z, pg.h);
  s.player.nitro = 1;
  const me: Racer = { car: s.player, name: s.profile.name, face: '', idx: pg.i, lap: 0, half: true, lapStart: 0, best: Infinity, finish: 0, skill: 1, lane: 0 };
  racers.push(me);
  s.cam.snap(s.player);
  let clock = -3.6;
  let shown = 4;
  let done = false;
  s.hud.say(racers[HOST_RIVAL[trackId]].rival!.id, RIVAL_LINES[racers[HOST_RIVAL[trackId]].rival!.id][0], 2600);
  if (cup) s.hud.big(`Race ${cup.round + 1}`, '#FFC93C');

  const progress = (r: Racer) => r.lap * n + ((r.idx - (n - 4) + n) % n);
  const place = (r: Racer) => 1 + racers.filter((o) => o !== r && (o.finish && (!r.finish || o.finish < r.finish) || (!o.finish && !r.finish && progress(o) > progress(r)))).length;

  const crossing = (r: Racer, prevIdx: number) => {
    if (prevIdx > n - 20 && r.idx < 20 && r.half) {
      r.lap += 1;
      r.half = false;
      if (r.lap > 1) { const lt = clock - r.lapStart; r.best = Math.min(r.best, lt); }
      r.lapStart = clock;
      if (r.lap > laps && !r.finish) r.finish = clock;
      if (r === me && r.lap > 1 && r.lap <= laps) { s.hud.big(r.lap === laps ? 'Last lap!' : `Lap ${r.lap}`, '#FFC93C'); sfx('checkpoint'); }
    }
    if (r.idx > n * 0.4 && r.idx < n * 0.6) r.half = true;
  };

  const finish = () => {
    done = true;
    const myPlace = place(me);
    const time = me.finish;
    s.hud.targets(null);
    addScore({ game: 'turbo', board: `${trackId}-race`, value: Math.round(time * 10) / 10, lowerIsBetter: true, assist }, s.profile);
    const best = me.best;
    const rec = trackRecord(s.save, trackId);
    rec.races += 1;
    if (myPlace === 1) rec.wins += 1;
    const newBestLap = isFinite(best) && (!rec.bestLap || best < rec.bestLap);
    if (newBestLap) rec.bestLap = Math.round(best * 10) / 10;
    rec.bestPlace = Math.min(rec.bestPlace ?? 9, myPlace);
    commit();
    town.report({ game: 'turbo', event: 'race_finished', data: { track: trackId, place: myPlace, lapTime: isFinite(best) ? best : null } }, s.profile);
    if (myPlace === 1) town.report({ game: 'turbo', event: 'race_won', data: { track: trackId, place: 1, lapTime: best } }, s.profile);
    const coins = [25, 18, 12, 10][myPlace - 1] + (newBestLap ? 5 : 0);
    const stars = myPlace === 1 ? 3 : myPlace === 2 ? 2 : 1;
    const ord = ['1st', '2nd', '3rd', '4th'][myPlace - 1];
    if (myPlace === 1) { sfx('cheer'); s.hud.say(racers[HOST_RIVAL[trackId]].rival!.id, RIVAL_LINES[racers[HOST_RIVAL[trackId]].rival!.id][2], 3000); }
    const fmt = (v: number) => `${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0')}`;
    // The runner saves result.score on the best-lap board and shows "New best!"
    const result: GameResult = { stars, coins, headline: myPlace === 1 ? 'You won!' : `${ord} place!`, score: isFinite(best) ? { board: `${trackId}-lap`, value: Math.round(best * 10) / 10, lowerIsBetter: true, label: `Time ${fmt(time)} · best lap ${best.toFixed(1)}s` } : undefined };
    if (cup) {
      // Points for everyone, by finishing order
      const order = [...racers].sort((a, b) => place(a) - place(b));
      order.forEach((r, i) => cup.points.set(r.name, (cup.points.get(r.name) ?? 0) + CUP_POINTS[i]));
      const table = [...cup.points.entries()].sort((a, b) => b[1] - a[1]);
      const label = table.map(([who, p]) => `${who === s.profile.name ? 'You' : who.split(' ')[1] ?? who} ${p}`).join(' · ');
      if (cup.round < CUP.length - 1) {
        setTimeout(() => s.ctx.finish({ ...result, headline: `Race ${cup.round + 1} of 4: ${ord}!`, score: { ...result.score!, label: `Cup points: ${label}` } }, {
          continueLabel: 'Next race', onContinue: () => { cup.round += 1; const c = CUP[cup.round]; setMode(s, raceMode(s, makeTrack(TRACKS[c.track], c.reversed), cup)); },
          onAgain: () => { s.cup = { round: 0, points: new Map() }; setMode(s, raceMode(s, makeTrack(TRACKS.sunny), s.cup)); },
        }), 1800);
      } else {
        const won = table[0][0] === s.profile.name;
        if (won) {
          s.save.cupWins += 1; commit();
          addScore({ game: 'turbo', board: 'cup-wins', value: s.save.cupWins, lowerIsBetter: false, assist }, s.profile);
          town.report({ game: 'turbo', event: 'cup_won', data: { points: table[0][1] } }, s.profile);
          s.hud.big('Turbo Cup!', '#FFC93C');
          s.hud.say('raccoon', 'Sorry for pinching the doughnuts! Can we be your pit crew?', 4500);
        }
        setTimeout(() => s.ctx.finish({ stars: won ? 3 : stars, coins: coins + (won ? 60 : 15), headline: won ? 'You won the Turbo Cup!' : `Cup: ${table.findIndex(([w]) => w === s.profile.name) + 1}${['st', 'nd', 'rd', 'th'][Math.min(3, table.findIndex(([w]) => w === s.profile.name))]} place!`, score: { ...result.score!, label: `Cup points: ${label}` } }, {
          continueLabel: 'Drive on', onContinue: () => backToRoam(s, 'cup'),
          onAgain: () => { s.cup = { round: 0, points: new Map() }; setMode(s, raceMode(s, makeTrack(TRACKS.sunny), s.cup)); },
        }), won ? 2600 : 1800);
      }
      return;
    }
    setTimeout(() => s.ctx.finish(result, { continueLabel: 'Drive on', onContinue: () => backToRoam(s, trackId), onAgain: () => setMode(s, raceMode(s, makeTrack(TRACKS[trackId]), null)) }), 1800);
  };

  return {
    name: cup ? 'cup' : `race-${trackId}`,
    others: () => racers.filter((r) => r !== me).map((r) => ({ x: r.car.x, z: r.car.z, colour: r.rival!.colour })),
    debug: () => ({ clock, racers: racers.map((r) => ({ name: r.name, lap: r.lap, idx: r.idx, finish: r.finish, best: r.best, surface: r.car.surface })) }),
    update(dt, t) {
      clock += dt;
      // Countdown
      if (clock < 0) {
        const k = Math.ceil(-clock);
        if (k < shown && k <= 3) { shown = k; s.hud.big(String(k), '#fff'); sfx('beep'); }
        for (const r of racers) { r.car.vx = r.car.vz = 0; r.car.sync(dt, t); }
        s.engine.set(0.15 + Math.random() * 0.05, false);
        s.hud.race({ place: place(me), of: 4, lap: 1, laps, time: 0, faces: [] });
        return;
      }
      if (shown > 0) { shown = 0; s.hud.big('GO!', '#8AC926'); sfx('go'); }
      for (const r of racers) {
        const prev = r.idx;
        r.idx = trackIndex(tr, r.car.x, r.car.z, r.idx);
        if (r === me) {
          let c = playerControls(assist);
          if (done && me.finish) c = aiControls(me.car, tr, me.idx, 0, 0.6);
          else if (assist) {
            // Auto-steer helps little drivers stay on the road
            const ai = aiControls(me.car, tr, me.idx, 0, 1);
            const free = Math.abs(c.steer) < 0.15;
            c = { ...c, steer: THREE.MathUtils.clamp(c.steer + ai.steer * (free ? 0.85 : 0.3), -1, 1) };
          }
          drivePlayer(s, dt, c);
        } else {
          // Rubber band: rivals wait a little for the player and catch up when behind
          const gap = progress(r) - progress(me);
          const band = gap > 30 ? s.ctx.tune.catchUp : gap < -40 ? 1.07 : 1;
          r.car.step(aiControls(r.car, tr, r.idx, r.lane, r.finish ? 0.6 : r.skill * band), s.island, dt, false);
        }
        crossing(r, prev);
      }
      for (let i = 0; i < racers.length; i++) for (let j = i + 1; j < racers.length; j++) {
        if (Car.bump(racers[i].car, racers[j].car) && (racers[i] === me || racers[j] === me)) sfx('boing');
      }
      for (const r of racers) if (r !== me) r.car.sync(dt, t);
      const pl = place(me);
      const faces = [...racers].sort((a, b) => place(a) - place(b)).map((r) => (r === me ? `<span class="me-dot" style="display:inline-block;width:30px;height:30px;border-radius:50%;background:${s.save.car.colour};border:3px solid #fff;box-shadow:0 0 0 2px #1F2430"></span>` : r.face));
      s.hud.race({ place: pl, of: 4, lap: Math.max(1, me.lap), laps, time: me.finish || clock, faces });
      // Wrong way? Point the arrow down the track
      s.target = `track:${(me.idx + 10) % n}`;
      if (me.finish && !done) { s.hud.big(pl === 1 ? '1st!' : `${['1st', '2nd', '3rd', '4th'][pl - 1]}`, pl === 1 ? '#FFC93C' : '#fff'); finish(); }
    },
    dispose() { for (const r of racers) if (r !== me) s.stage.scene.remove(r.car.model.group); s.target = null; },
  };
}

// ---------------------------------------------------------------- Cop Chase

interface Robber { car: Car; node: number; prev: number; hits: number; caught: boolean; cool: number; crook?: THREE.Group; hopT: number }

function chaseMode(s: Session): Mode {
  const isl = s.island;
  const assist = s.ctx.assist;
  const nodes = isl.townNodes;
  const start = isl.events.find((e) => e.id === 'chase')!;
  s.player.place(start.x + 7, start.z - 2.5, -Math.PI / 2);
  s.player.model.siren.visible = true;
  s.cam.snap(s.player);
  s.hud.setMap(true);
  const TIME = Math.round(90 * s.ctx.tune.time);
  let left = TIME;
  let over = false;
  const picks = [0, 3, 12].map((k) => k);
  const robbers: Robber[] = picks.map((ni, i) => {
    const van = getawayVan();
    const car = new Car(van.group.userData.cfg ?? { colour: '#8B5CF6', body: 'muscle', spoiler: 'none', engine: 'zippy', wheels: 'road', sticker: 'paw', number: 0, horn: 'honk' }, van);
    const n0 = nodes[ni], n1 = nodes[n0.n[i % n0.n.length]];
    car.place(n0.x, n0.z, Math.atan2(n1.x - n0.x, n1.z - n0.z));
    s.stage.scene.add(van.group);
    return { car, node: n0.n[i % n0.n.length], prev: ni, hits: 0, caught: false, cool: 0, hopT: 0 };
  });
  s.hud.say('hattie', 'Bump each purple van 3 times to stop it. Go go go!', 3800);
  tune([12, 7, 12, 7], { type: 'square', step: 0.18, volume: 0.06 });

  const end = (won: boolean) => {
    over = true;
    const caught = robbers.filter((r) => r.caught).length;
    const took = TIME - left;
    if (won) {
      s.save.chaseWins += 1;
      const pb = !s.save.chaseBest || took < s.save.chaseBest;
      if (pb) s.save.chaseBest = Math.round(took);
      commit();
      town.report({ game: 'turbo', event: 'chase_won', data: { seconds: took } }, s.profile);
      s.hud.say('hattie', 'Brilliant! The doughnuts are safe. Thank you, officer!', 4000);
    } else {
      s.hud.say('hattie', caught ? `You caught ${caught}! The others got away this time.` : 'They got away this time. Try again!', 4000);
    }
    s.player.model.siren.visible = false;
    setTimeout(() => s.ctx.finish({ stars: caught, coins: caught * 10 + (won ? 15 : 0), headline: won ? 'Gang caught!' : caught ? 'Good chasing!' : 'Good try!',
      score: won ? { board: 'chase-time', value: Math.round(took * 10) / 10, lowerIsBetter: true, label: `All caught in ${Math.round(took)}s` } : undefined },
      { continueLabel: 'Drive on', onContinue: () => backToRoam(s, 'chase'), onAgain: () => setMode(s, chaseMode(s)) }), 2200);
  };

  return {
    name: 'chase',
    others: () => robbers.filter((r) => !r.caught).map((r) => ({ x: r.car.x, z: r.car.z, colour: '#8B5CF6' })),
    update(dt, t) {
      if (!over) left -= dt;
      if (!over && left <= 0) { left = 0; end(false); }
      drivePlayer(s, dt, over ? { steer: 0, throttle: -0.3, drift: false, nitro: false } : playerControls(assist));
      const p = s.player;
      for (const r of robbers) {
        r.cool = Math.max(0, r.cool - dt);
        if (r.caught) {
          r.car.step({ steer: 0, throttle: -1, drift: false, nitro: false }, isl, dt, false);
          if (r.crook) { r.hopT += dt; r.crook.position.y = Math.abs(Math.sin(r.hopT * 5)) * 0.8 * Math.max(0, 1 - r.hopT / 4); r.crook.rotation.y += dt * 2; }
          r.car.sync(dt, t);
          continue;
        }
        const target = nodes[r.node];
        const dist = Math.hypot(target.x - r.car.x, target.z - r.car.z);
        const near = Math.hypot(p.x - r.car.x, p.z - r.car.z) < 22;
        if (dist < 6) {
          // Pick the next crossing: away from the police when chased
          const opts = target.n.filter((k) => k !== r.prev);
          const choices = opts.length ? opts : target.n;
          let next = choices[Math.floor(Math.random() * choices.length)];
          if (near) next = choices.reduce((a, b) => (Math.hypot(nodes[b].x - p.x, nodes[b].z - p.z) > Math.hypot(nodes[a].x - p.x, nodes[a].z - p.z) ? b : a));
          r.prev = r.node; r.node = next;
        }
        const tn = nodes[r.node];
        const want = Math.atan2(tn.x - r.car.x, tn.z - r.car.z);
        const diff = Math.atan2(Math.sin(want - r.car.h), Math.cos(want - r.car.h));
        const top = (near ? (assist ? 14 : 18) : (assist ? 10 : 13)) * (assist ? 1 : s.ctx.tune.pace) * (Math.abs(diff) > 0.6 ? 0.55 : 1);
        r.car.step({ steer: THREE.MathUtils.clamp(-diff * 2.5, -1, 1), throttle: r.car.fwd < top ? 1 : -0.4, drift: false, nitro: false }, isl, dt, false);
        // A bump from the police car
        const rel = Math.hypot(p.vx - r.car.vx, p.vz - r.car.vz);
        if (Car.bump(p, r.car) || (Math.hypot(p.x - r.car.x, p.z - r.car.z) < 2.5 && rel > 3)) {
          if (r.cool <= 0 && !over) {
            r.cool = 1;
            r.hits += 1;
            sfx('bonk'); sfx('boing');
            s.dust.emit(r.car.x, 1, r.car.z, new THREE.Color('#FFC93C'), 12, 2);
            r.car.h += 1.2;
            if (r.hits >= 3) {
              r.caught = true;
              sfx('rescue');
              const crook = character('raccoon');
              crook.position.set(r.car.x + 2, 0, r.car.z);
              s.stage.scene.add(crook);
              r.crook = crook;
              (r.car.model.group.userData.doughnut as THREE.Object3D | undefined)?.removeFromParent();
              s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(r.car.x, 2, r.car.z)));
              s.hud.say('raccoon', 'Sorry! Here are the doughnuts back.', 2600);
              if (robbers.every((x) => x.caught)) end(true);
            } else s.hud.big(`${r.hits}`, '#FFC93C');
          }
        }
        r.car.sync(dt, t);
      }
      s.hud.chase({ time: left, caught: robbers.map((r) => r.caught) });
      const free = robbers.filter((r) => !r.caught);
      if (free.length) {
        const nearest = free.reduce((a, b) => (Math.hypot(a.car.x - p.x, a.car.z - p.z) < Math.hypot(b.car.x - p.x, b.car.z - p.z) ? a : b));
        s.target = `xy:${nearest.car.x},${nearest.car.z}`;
      } else s.target = null;
    },
    dispose() {
      for (const r of robbers) { s.stage.scene.remove(r.car.model.group); r.crook?.removeFromParent(); }
      s.player.model.siren.visible = false;
      s.target = null;
    },
  };
}

// ---------------------------------------------------------------- guide arrow

// A flat chevron painted on the ground just ahead of the car: easy to read
// from the chase camera and never in the way of the road
function makeArrow(): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.6); shape.lineTo(1.5, 0); shape.lineTo(0.85, 0); shape.lineTo(0.85, -1.4);
  shape.lineTo(-0.85, -1.4); shape.lineTo(-0.85, 0); shape.lineTo(-1.5, 0); shape.closePath();
  const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2); geo.scale(1, 1, -1);
  const m = new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6 });
  const edge = new THREE.Mesh(geo.clone().scale(1.18, 1, 1.18), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5 }));
  edge.position.y = -0.01;
  g.add(edge, new THREE.Mesh(geo, m));
  g.renderOrder = 2;
  return g;
}

function targetPoint(s: Session): THREE.Vector2 | null {
  const t = s.target;
  if (!t) return null;
  if (t.startsWith('xy:')) { const [x, z] = t.slice(3).split(',').map(Number); return new THREE.Vector2(x, z); }
  if (t.startsWith('track:')) return null;
  const e = s.island.events.find((x) => x.id === t);
  return e ? new THREE.Vector2(e.x, e.z) : null;
}

// ---------------------------------------------------------------- the module

const turbo: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'screen game-turbo', style: 'position:absolute;inset:0' });
    container.append(root);
    const stage = createStage(root, { sky: '#9ED7F5', fov: 55 , action: true });
    stage.scene.fog = new THREE.Fog('#9ED7F5', 90, 260);
    stage.camera.far = 600; stage.camera.updateProjectionMatrix();
    stage.sun.shadow.camera.left = -40; stage.sun.shadow.camera.right = 40; stage.sun.shadow.camera.top = 40; stage.sun.shadow.camera.bottom = -40;
    stage.sun.shadow.camera.far = 120; stage.sun.shadow.camera.updateProjectionMatrix();
    const island = buildIsland();
    stage.scene.add(island.group);
    const save = turboSave(profile);
    const model = buildCar(save.car, { animal: profile.animal, colour: profile.colour });
    stage.scene.add(model.group);
    const player = new Car(save.car, model, true);
    const cam = new ChaseCam(stage.camera);
    const arrow = makeArrow();
    stage.scene.add(arrow);
    const sess: Session = {
      root, profile, ctx, save, stage, island, player, cam, arrow,
      hud: null as unknown as TurboHud, engine: startEngine(), mode: null, effects: [], dust: makeDust(stage.scene), target: null, paused: false, t: 0, cup: null,
    };
    S = sess;
    sess.hud = createTurboHud(root, {
      island,
      onHome: () => ctx.menu(),
      onRewind: () => { if (sess.player.canRewind()) { sess.player.startRewind(); sfx('whoosh'); } },
      onHorn: () => honk(sess),
      onPickTarget: (id) => { if (sess.mode && 'others' in sess.mode && !sess.target?.includes(':')) { sess.target = id; sfx('pop'); } },
    });
    // A car carried over from the old garage: say so, and tell the village
    if (save.carriedOver && !(profile.town.stats.turbo?.car_built)) {
      town.report({ game: 'turbo', event: 'car_built', data: { carriedOver: true } }, profile);
      setTimeout(() => sess.hud.say('hattie', 'Your car from the old garage is here, every part!', 4500), 5200);
    }
    setMode(sess, freeRoam(sess));
    stage.onFrame((dt, t) => {
      sess.t = t;
      input.update();
      if (input.pressed('c')) sess.player.startRewind();
      if (input.pressed('pause')) ctx.menu();
      island.update(dt, t);
      for (let k = 0; k < TEST.timeScale; k++) sess.mode?.update(dt, t + k * dt);
      sess.player.sync(dt, t);
      sess.dust.update(dt);
      for (let i = sess.effects.length - 1; i >= 0; i--) if (!sess.effects[i](dt)) sess.effects.splice(i, 1);
      if (!sess.camOverride) sess.cam.update(sess.player, dt);
      // Guide arrow floats over the car
      const tp = targetPoint(sess);
      const p = sess.player;
      if (tp && Math.hypot(tp.x - p.x, tp.y - p.z) > 10 && !sess.camOverride && !p.air && (sess.mode?.name === 'roam' || sess.mode?.name === 'chase')) {
        const a = Math.atan2(tp.x - p.x, tp.y - p.z);
        const ahead = 5.5 + Math.sin(t * 5) * 0.35;
        arrow.visible = true;
        arrow.position.set(p.x + Math.sin(p.h) * ahead, p.y + 0.12, p.z + Math.cos(p.h) * ahead);
        arrow.rotation.y = a;
      } else arrow.visible = false;
      if (Math.floor(t * 10) % 2 === 0) sess.hud.drawMap(p.x, p.z, p.h, sess.mode?.others?.() ?? [], sess.target && !sess.target.includes(':') ? sess.target : null);
      const lit = sess.studio ?? p;
      stage.sun.position.set(lit.x + 30, 50, lit.z + 20);
      stage.sun.target.position.set(lit.x, 0, lit.z);
      stage.sun.target.updateMatrixWorld();
    });
    stage.start();
    if (location.search.includes('test')) {
      (window as any).__turbo = {
        state: () => ({ x: p().x, z: p().z, y: p().y, air: p().air, speed: p().speed, surface: p().surface, nitro: p().nitro, car: sess.save.car, mode: sess.mode?.name ?? null, target: sess.target, carried: sess.save.carriedOver ?? null }),
        teleport: (x: number, z: number, h = 0) => { p().place(x, z, h); sess.cam.snap(p()); },
        ramps: () => island.ramps.map((r) => ({ ...r })),
        event: (id: string) => startEvent(sess, id),
        garage: () => garage(sess),
        save: () => sess.save,
        test: TEST,
        racers: () => sess.mode?.name,
        // Step the current mode without drawing, for checking whole races quickly
        sim: (seconds: number) => { for (let i = 0; i < seconds * 30; i++) sess.mode?.update(1 / 30, i / 30); return sess.mode?.debug?.(); },
      };
      const p = () => sess.player;
    }
  },
  stop() {
    if (!S) return;
    S.mode?.dispose();
    S.engine.stop();
    S.hud.dispose();
    S.stage.dispose();
    document.querySelectorAll('.panel, .garage-panel, .garage2').forEach((x) => x.remove());
    S = null;
  },
};


export default turbo;
