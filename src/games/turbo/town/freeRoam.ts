/**
 * Turbo Town free roam (Stage 3 test page): drive your car round the town,
 * into the Showroom, Garage, Paint & Style, Cups Hall, Race Club and Launch
 * Pad, and out along the roads to each circuit's gate to race there.
 * Open /turbo-town.html (optionally ?at=<track id> to start outside that gate).
 */
import * as THREE from 'three';
import '../../../ui/styles.css';
import { createStage, setGamePaused } from '../../../core/engine';
import { input } from '../../../core/input';
import { sfx, startEngine, unlockAudio, type Engine } from '../../../core/audio';
import { button, h, iconEl } from '../../../ui/dom';
import { openPauseMenu } from '../../../ui/pauseMenu';
import { VEHICLES, buildVehicle, type Stats } from '../art/vehicles';
import { TT } from '../art/kit';
import { buildTown } from '../art/townModel';
import { TRACKS, lengths, type Layout, type TrackDef, type Weather } from '../world/tracks';
import { PLACES, type PlaceId } from '../world/town';
import { WORLD, WorldSense, areaName, padAt, type Pad } from '../world/worldMap';
import { STARTER_TUNE } from '../race/handling';
import { Kart } from '../race/kart';
import { ChaseCam, KartView, Particles } from '../race/kartView';
import { createDriveControls, askForTilt, type Feel, type SteerMode } from '../race/driveControls';
import { carThumb, trackThumb } from '../race/thumbs';
import { fmtTime } from '../race/raceHud';
import { createTownHud } from './townHud';
import { loadRide, saveRide, type Ride } from './ride';

const q = new URLSearchParams(location.search);
const root = document.getElementById('app')!;
input.attach();
const stage = createStage(root, { sky: TT.sky, fov: 60, action: true });
const { scene, camera, sun } = stage;
camera.near = 0.3; camera.far = 1800; camera.updateProjectionMatrix();
scene.fog = new THREE.Fog(TT.sky, 160, 760);
sun.shadow.camera.left = -34; sun.shadow.camera.right = 34; sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
sun.shadow.camera.far = 180; sun.shadow.camera.updateProjectionMatrix();
scene.add(sun.target);

const town = buildTown();
scene.add(town.group);
const sense = new WorldSense();
const fx = new Particles();
scene.add(fx.group);

let ride: Ride = loadRide();
let kart!: Kart, view: KartView, cam: ChaseCam;
function makeCar() {
  const v = VEHICLES.find((x) => x.id === ride.car) ?? VEHICLES[0];
  const keep = view ? { x: kart.x, z: kart.z, h: kart.h } : null;
  if (view) scene.remove(view.root);
  kart = new Kart(v.stats, STARTER_TUNE);
  view = new KartView(buildVehicle(v.id, ride.c1, ride.c2), '#B9A27A');
  scene.add(view.root);
  if (cam) cam.setSize(view.size); else cam = new ChaseCam(camera, view.size);
  if (keep) kart.place(keep.x, keep.z, keep.h, sense);
}
makeCar();

// Start by the fountain facing north up the avenue, or outside the gate you came back from
function spawn() {
  const at = q.get('at');
  const gate = at ? WORLD.pads.find((p) => p.kind === 'gate' && p.id === at) : null;
  if (gate) {
    // Facing back towards town, a little way down the road
    kart.place(gate.x - Math.sin(gate.h) * 16, gate.z - Math.cos(gate.h) * 16, gate.h + Math.PI, sense);
  } else kart.place(0, 34, Math.PI, sense);
  cam.snap(kart);
}
spawn();

const controls = createDriveControls(root);
const hud = createTownHud(root, { onPause: () => pause() });
hud.setCoins(0);

// ---- cards
let onPad: string | null = padAt(kart.x, kart.z)?.id ?? null;
let cardOpen = false;

function card(title: string, sub: string, pic: HTMLElement | null, body: HTMLElement[], actions: HTMLElement[] = []): () => void {
  setGamePaused(true); cardOpen = true;
  const wrap = h('div', { class: 'panel tt-place', role: 'dialog', 'aria-label': title });
  const close = () => { wrap.remove(); setGamePaused(false); input.reset(); cardOpen = false; };
  const back = button({ icon: 'back', label: 'Back to driving', colour: 'green', big: true, onClick: close });
  wrap.append(h('div', { class: 'card tt-card' }, h('div', { class: 'head' }, ...(pic ? [pic] : []), h('div', {}, h('h2', {}, title), h('p', { class: 'sub' }, sub))), ...body, h('div', { class: 'actions' }, ...actions, back)));
  root.append(wrap);
  (back as HTMLElement).focus({ preventScroll: true });
  return close;
}

const STAT_ROWS: [keyof Stats, string, string][] = [['speed', 'Speed', '#F0473D'], ['accel', 'Pull away', '#FF8A2A'], ['handling', 'Turning', '#3B8BFF'], ['grip', 'Grip', '#22C7B8'], ['offroad', 'Off-road', '#9BE04A'], ['weight', 'Weight', '#8E5CF6']];
const statBars = (s: Stats) => h('div', { class: 'tt-stats' }, ...STAT_ROWS.map(([k, label, col]) => h('div', { class: 'tt-stat', style: `--c:${col}` }, h('span', {}, label), h('i', {}, ...[1, 2, 3, 4, 5].map((n) => h('b', { class: n <= s[k] ? 'on' : '' }))))));
const img = (src: string) => h('img', { src, alt: '' });
const placePic = (id: PlaceId) => { const p = PLACES.find((x) => x.id === id)!; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.fillStyle = p.colour; x.beginPath(); x.roundRect(0, 0, 96, 96, 22); x.fill(); x.fillStyle = p.roof; x.fillRect(10, 18, 76, 14); x.fillStyle = '#FFF4D6'; x.fillRect(30, 48, 36, 34); return c; };

function openPlace(id: PlaceId) {
  const p = PLACES.find((x) => x.id === id)!;
  if (id === 'showroom') {
    card(p.name, 'Every car in Turbo Town. Win coins in races to buy them.', placePic(id), [
      h('div', { class: 'tt-shop' }, ...VEHICLES.map((v) => h('div', { class: 'tt-shopcar' }, img(carThumb(stage.renderer, v.id)), h('span', { class: 'name' }, v.name),
        h('span', { class: 'price' }, iconEl('coin'), v.price ? v.price.toLocaleString('en-GB') : 'Free starter'), statBars(v.stats)))),
    ]);
  } else if (id === 'garage') {
    const grid = h('div', { class: 'tt-cars' });
    let close = () => {};
    for (const v of VEHICLES) {
      const b = h('button', { class: `btn white tt-car ${v.id === ride.car ? 'on' : ''}`, type: 'button', 'aria-label': v.name }, img(carThumb(stage.renderer, v.id)), h('span', {}, v.name));
      b.addEventListener('click', () => { ride = { car: v.id }; saveRide(ride); makeCar(); sfx('gear'); close(); openPlace('garage'); });
      grid.append(b);
    }
    const cur = VEHICLES.find((v) => v.id === ride.car)!;
    close = card(p.name, 'Pick the car you drive. Upgrades come with your winnings.', placePic(id), [
      img(carThumb(stage.renderer, cur.id, ride.c1, ride.c2)), h('b', {}, cur.name), statBars(cur.stats), grid,
    ]);
    const big = document.querySelector('.tt-place .tt-card > img') as HTMLElement | null; if (big) big.className = 'tt-preview';
  } else if (id === 'paint') {
    const cur = VEHICLES.find((v) => v.id === ride.car)!;
    const preview = img(carThumb(stage.renderer, cur.id, ride.c1, ride.c2)); preview.className = 'tt-preview';
    const COLOURS = [TT.red, TT.orange, TT.yellow, TT.lime, TT.teal, TT.blue, TT.purple, TT.pink, '#FFFFFF', TT.ink];
    const row = (which: 'c1' | 'c2', label: string) => {
      const sw = h('div', { class: 'tt-swatches', role: 'group', 'aria-label': label });
      for (const col of COLOURS) {
        const b = h('button', { class: 'tt-swatch', type: 'button', style: `background:${col}`, 'aria-label': `${label} ${col}` });
        b.classList.toggle('on', (ride[which] ?? cur.colours[which === 'c1' ? 0 : 1]).toLowerCase() === col.toLowerCase());
        b.addEventListener('click', () => {
          ride = { ...ride, [which]: col }; saveRide(ride); makeCar(); sfx('pop');
          sw.querySelectorAll('.tt-swatch').forEach((x) => x.classList.toggle('on', x === b));
          (preview as HTMLImageElement).src = carThumb(stage.renderer, cur.id, ride.c1, ride.c2);
        });
        sw.append(b);
      }
      return h('div', { class: 'tt-settings' }, h('b', {}, label), sw);
    };
    card(p.name, `Paint your ${cur.name}. Stickers, wheels and suits come later.`, placePic(id), [preview, row('c1', 'Main colour'), row('c2', 'Stripe colour')]);
  } else if (id === 'cups') {
    const rows = TRACKS.map((t) => {
      const bests = VEHICLES.map((v) => Number(localStorage.getItem(`turbo_testbest_${t.id}_standard_${v.id}`) ?? 0)).filter((x) => x > 0);
      const best = bests.length ? Math.min(...bests) : 0;
      return h('div', { class: 'tt-best' }, trackThumb(t, 'standard', 128), h('span', {}, t.name), h('b', {}, best ? fmtTime(best) : '-'));
    });
    card(p.name, 'Your best laps on every circuit. Cups and trophies arrive with racing.', placePic(id), [h('div', { class: 'tt-bests' }, ...rows)]);
  } else if (id === 'club') {
    card(p.name, 'Race your family here, on the home computer. Family racing is being built next.', placePic(id), []);
  } else if (id === 'launchpad') {
    gateCard(TRACKS.find((t) => t.world.gate === 'launchpad')!);
  }
}

const WEATHER_ICON: Record<Weather, string> = {
  sun: '<circle cx="32" cy="32" r="12" fill="#FFD23F"/><g stroke="#FFB020" stroke-width="5" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6"/></g>',
  cloudy: '<path d="M18 46a10 10 0 0 1 2-20 14 14 0 0 1 27 4 8 8 0 0 1-1 16z" fill="#C9D6E2"/>',
  rain: '<path d="M18 36a10 10 0 0 1 2-20 14 14 0 0 1 27 4 8 8 0 0 1-1 16z" fill="#9FB3C8"/><path d="M22 44l-3 8M34 44l-3 8M46 44l-3 8" stroke="#3B8BFF" stroke-width="4" stroke-linecap="round"/>',
  heavyrain: '<path d="M18 34a10 10 0 0 1 2-20 14 14 0 0 1 27 4 8 8 0 0 1-1 16z" fill="#7F93A8"/><path d="M18 40l-4 12M28 40l-4 12M38 40l-4 12M48 40l-4 12" stroke="#3B8BFF" stroke-width="4" stroke-linecap="round"/>',
  fog: '<path d="M10 22h44M6 32h52M12 42h40" stroke="#B8C4D2" stroke-width="6" stroke-linecap="round"/>',
  wind: '<path d="M8 24h30a7 7 0 1 0-7-7M8 34h42a7 7 0 1 1-7 7M8 44h22" fill="none" stroke="#7FB8E8" stroke-width="5" stroke-linecap="round"/>',
  snow: '<g stroke="#7FB8E8" stroke-width="4" stroke-linecap="round"><path d="M32 10v44M13 21l38 22M51 21L13 43"/></g>',
  night: '<path d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z" fill="#FFD23F"/>',
  space: '<circle cx="30" cy="34" r="14" fill="#B067FF"/><ellipse cx="30" cy="34" rx="24" ry="6" fill="none" stroke="#FFD23F" stroke-width="3"/><circle cx="52" cy="12" r="3" fill="#fff"/><circle cx="10" cy="14" r="2" fill="#fff"/>',
};

function gateCard(t: TrackDef) {
  let layout: Layout = 'standard';
  const len = lengths(t);
  const pic = trackThumb(t, layout, 192);
  const picEl = pic; picEl.style.cssText = 'width:96px;height:96px;border-radius:22px';
  const opts = h('div', { class: 'tt-layouts', role: 'group', 'aria-label': 'Track length' });
  const names: [Layout, string][] = [['short', 'Short'], ['standard', 'Normal'], ['long', 'Long']];
  for (const [l, word] of names) {
    const b = button({ label: word, colour: 'white' });
    b.append(h('small', {}, `${Math.round(len[l])} m`));
    b.classList.toggle('on', l === layout); b.setAttribute('aria-pressed', String(l === layout));
    b.addEventListener('click', () => {
      layout = l;
      opts.querySelectorAll('.btn').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      const nc = trackThumb(t, layout, 192); picEl.getContext('2d')!.clearRect(0, 0, 192, 192); picEl.getContext('2d')!.drawImage(nc, 0, 0);
    });
    opts.append(b);
  }
  const facts = h('div', { class: 'tt-facts' },
    h('span', { html: `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><rect x="12" y="8" width="4" height="50" rx="2" fill="#2F3B52"/><rect x="16" y="10" width="34" height="22" fill="#1F2430"/><rect x="16" y="10" width="8.5" height="11" fill="#fff"/><rect x="33" y="10" width="8.5" height="11" fill="#fff"/><rect x="24.5" y="21" width="8.5" height="11" fill="#fff"/><rect x="41.5" y="21" width="8.5" height="11" fill="#fff"/></svg>${t.laps} laps` }),
    h('span', {}, ...[1, 2, 3].map((n) => h('span', { html: `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M32 6l8 17 18 2-13 12 4 18-17-9-17 9 4-18L6 25l18-2z" fill="${n <= t.difficulty ? '#FFD23F' : '#E2E8F0'}" stroke="#C98A12" stroke-width="2"/></svg>` }))),
    ...t.weather.map((w) => h('span', { title: w, html: `<svg viewBox="0 0 64 64" class="icon" role="img" aria-label="${w}">${WEATHER_ICON[w]}</svg>` })),
  );
  const go = button({ icon: 'play', label: 'Race', colour: 'orange', big: true, onClick: () => {
    sfx('go');
    location.href = `/turbo-drive.html?track=${t.id}&layout=${layout}&car=${ride.car}&from=town`;
  } });
  card(t.name, t.blurb, picEl, [facts, opts], [go]);
}

function onEnterPad(p: Pad) {
  // Stop on the pad, then open its card
  kart.vf = 0; kart.vl = 0;
  sfx('checkpoint');
  if (p.kind === 'gate') gateCard(TRACKS.find((t) => t.id === p.id)!);
  else openPlace(p.id as PlaceId);
}

// ---- pause: the shared card, with steering settings
function pause() {
  if (document.querySelector('.pause-sheet, .panel')) return;
  openPauseMenu(root, {
    title: 'Turbo Town',
    extras: [
      { label: 'Back to the square', icon: 'home', colour: 'orange', onClick: () => { kart.place(0, 34, Math.PI, sense); cam.snap(kart); onPad = null; } },
      { label: 'Steering', icon: 'grownups', colour: 'white', onClick: () => settings() },
    ],
    homeLabel: 'Back',
    onHome: () => { location.href = '/'; },
  });
}
function settings() {
  const p = controls.prefs;
  const seg = <T extends string>(label: string, opts: [T, string][], cur: T, set: (v: T) => void) => {
    const row = h('div', { class: 'row' }, h('b', {}, label));
    for (const [v, text] of opts) {
      const b = button({ label: text, colour: 'white' });
      b.classList.toggle('on', v === cur); b.setAttribute('aria-pressed', String(v === cur));
      b.addEventListener('click', async () => {
        if (v === 'tilt' && !(await askForTilt())) { b.textContent = 'No tilt here'; return; }
        set(v); row.querySelectorAll('.btn').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      });
      row.append(b);
    }
    return row;
  };
  card('Steering', 'How the car is steered on this device.', null, [h('div', { class: 'tt-settings' },
    seg<SteerMode>('Steer with', [['wheel', 'Wheel'], ['buttons', 'Arrows'], ['tilt', 'Tilt']], p.steer, (v) => { controls.setPrefs({ steer: v }); controls.recentre(); }),
    seg<Feel>('Feel', [['gentle', 'Gentle'], ['normal', 'Normal'], ['quick', 'Quick']], p.feel, (v) => controls.setPrefs({ feel: v })),
    seg<'on' | 'off'>('Auto go', [['on', 'On'], ['off', 'Off']], p.autoGo ? 'on' : 'off', (v) => controls.setPrefs({ autoGo: v === 'on' })),
  )]);
}

// ---- frame loop
/** For screenshots: hold the camera where a test put it. */
let camHold = false;
let engine: Engine | null = null;
const onFirst = () => { unlockAudio(); if (!engine) engine = startEngine(0.04); };
window.addEventListener('pointerdown', onFirst, { once: true });
window.addEventListener('keydown', onFirst, { once: true });

stage.onFrame((dt, t) => {
  input.update();
  if (input.pressed('pause')) { pause(); return; }
  const ctl = controls.read();
  if (!cardOpen) kart.step(ctl, dt, sense);
  if (kart.events.bump > 4) sfx('boing');
  if (kart.events.boostStart) sfx('nitro');
  // Driving onto a pad opens it (once, until you drive off again)
  const pad = padAt(kart.x, kart.z);
  if (pad && pad.id !== onPad && !cardOpen) { onPad = pad.id; onEnterPad(pad); }
  if (!pad) onPad = null;
  controls.setMeter(kart.meter, kart.boosting);
  engine?.set(Math.min(1, Math.abs(kart.vf) / kart.hd.top), kart.boosting);
  hud.setArea(areaName(kart.x, kart.z));
  hud.drawMap(kart.x, kart.z, kart.h);
  view.sync(kart, dt, t, fx);
  fx.update(dt);
  if (!camHold) cam.update(kart, dt);
  sun.position.set(kart.x + 40, 80, kart.z + 30); sun.target.position.set(kart.x, 0, kart.z);
  // The drive-in pads pulse
  const glow = 0.55 + 0.35 * Math.sin(t * 4);
  for (const m of town.pads) ((m.material as THREE.MeshStandardMaterial).emissiveIntensity = glow);
});

stage.start();
const w = window as unknown as { __ready?: boolean; __town?: unknown };
requestAnimationFrame(() => requestAnimationFrame(() => { w.__ready = true; }));
w.__town = { scene, camera, holdCam(on: boolean) { camHold = on; }, get kart() { return kart; }, sense, controls, world: WORLD, openPlace, gateCard: (id: string) => gateCard(TRACKS.find((t) => t.id === id)!) };
