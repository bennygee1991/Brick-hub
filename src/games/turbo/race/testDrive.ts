/**
 * Turbo Town test drive (Stage 2, development page): any of the ten cars on
 * any of the ten circuits, with the new handling, controls and race HUD.
 * Open /turbo-drive.html?car=zoomer&track=sunny&layout=standard&weather=sun&tune=starter
 * From the town (?from=town) it drives your own car with its upgrades and
 * paint, and the home server pays coins for the finished race.
 * No rivals yet: those come with racing (Stage 5).
 */
import * as THREE from 'three';
import '../../../ui/styles.css';
import { createStage, setGamePaused } from '../../../core/engine';
import { input } from '../../../core/input';
import { sfx, startEngine, unlockAudio, type Engine } from '../../../core/audio';
import { button, h, iconEl } from '../../../ui/dom';
import { openPauseMenu } from '../../../ui/pauseMenu';
import { VEHICLES, buildVehicle } from '../art/vehicles';
import { THEME3D, buildTrack, trackById } from '../art/trackModel';
import { rain, snowfall } from '../art/kit';
import { TRACKS, type Layout, type Weather } from '../world/tracks';
import { STARTER_TUNE, STOCK_TUNE, weatherGrip, type Tune } from './handling';
import { Kart, NO_INPUT } from './kart';
import { ChaseCam, KartView, Particles } from './kartView';
import { LapCounter, TrackSense } from './trackSense';
import { askForTilt, createDriveControls, type Feel, type SteerMode } from './driveControls';
import { createRaceHud, fmtTime } from './raceHud';
import { carThumb } from './thumbs';
import { loadRide } from '../town/ride';
import { Bank, currentDriver, type RaceReply } from '../economy/bank';
import { topPrize } from '../economy/rules';

const q = new URLSearchParams(location.search);
const def = trackById(q.get('track') ?? 'sunny');
const layout = (q.get('layout') as Layout) ?? 'standard';
const weather = (q.get('weather') as Weather) ?? def.weather[0];
const fromTown = q.get('from') === 'town';
const ride = loadRide();
let carId = VEHICLES.some((v) => v.id === q.get('car')) ? q.get('car')! : ride.car;
const townUrl = `/turbo-town.html?at=${def.id}`;
const TUNES: Record<string, Tune> = { starter: STARTER_TUNE, stock: STOCK_TUNE, max: { engine: 6, tyres: 6, steering: 6 } };
const driver = fromTown ? currentDriver() : null;
const bank = driver ? new Bank(driver) : null;
if (bank?.car && !VEHICLES.some((v) => v.id === q.get('car'))) carId = bank.car;
let tune = bank ? bank.tuneOf(carId) : TUNES[q.get('tune') ?? 'starter'] ?? STARTER_TUNE;

const root = document.getElementById('app')!;
input.attach();
const look = THEME3D[def.theme];
const space = def.theme === 'space';
const night = def.theme === 'city' || def.theme === 'volcano' || weather === 'night';
const wet = weather === 'rain' || weather === 'heavyrain';
const stage = createStage(root, { sky: wet ? '#8FA3BD' : look.sky, fov: 60, action: true });
const { scene, camera, sun } = stage;
camera.near = 0.3; camera.far = 1600; camera.updateProjectionMatrix();
scene.fog = space ? null : new THREE.Fog(wet ? '#8FA3BD' : weather === 'fog' ? '#C9D6E2' : look.sky, weather === 'fog' ? 30 : 140, weather === 'fog' ? 170 : 700);
if (night || space) { sun.intensity *= space ? 0.8 : 0.45; scene.environmentIntensity = space ? 0.5 : 0.35; scene.add(new THREE.HemisphereLight('#6A7BD8', '#2A2030', 0.9)); }
if (wet) { sun.intensity *= 0.55; scene.environmentIntensity = 0.7; }
if (def.theme === 'snow') scene.environmentIntensity = 0.6;
// The sun's shadow box follows the car
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.camera.far = 160; sun.shadow.camera.updateProjectionMatrix();
scene.add(sun.target);

const built = buildTrack(def, layout);
scene.add(built.group);
const sense = new TrackSense(def, layout, built.samples);
const fx = new Particles();
scene.add(fx.group);
const DUST: Partial<Record<string, string>> = { desert: '#E8C98A', snow: '#FFFFFF', meadow: '#B9A27A', farm: '#B9A27A', forest: '#A88A62', jungle: '#8E7A55', volcano: '#7A6A66' };

let kart: Kart, view: KartView, cam: ChaseCam;
function makeCar(id: string) {
  const v = VEHICLES.find((x) => x.id === id) ?? VEHICLES[0];
  if (view) scene.remove(view.root);
  kart = new Kart(v.stats, tune);
  kart.weatherGrip = weatherGrip(weather);
  const r = bank ? { car: v.id, ...bank.paintOf(v.id) } : loadRide();
  view = new KartView(r.car === v.id ? buildVehicle(v.id, r.c1, r.c2) : buildVehicle(v.id), DUST[def.theme] ?? '#CFCFCF');
  scene.add(view.root);
  if (cam) cam.setSize(view.size); else cam = new ChaseCam(camera, view.size);
}
makeCar(carId);

// The wallet copy on this tablet may be out of date: check with the home server before the lights go green
let raceToken: Promise<string | null> | null = null;
if (bank) void bank.load().then(() => {
  const t2 = bank.tuneOf(carId);
  if (phase === 'lights' && JSON.stringify(t2) !== JSON.stringify(tune)) { tune = t2; makeCar(carId); reset(); }
});

const controls = createDriveControls(root);
const hud = createRaceHud(root, { onPause: () => pause(), onRescue: () => rescue() });

let rainFx: { obj: THREE.Object3D; update(dt: number): void } | null = null;
const weatherBox = new THREE.Group();
scene.add(weatherBox);
if (wet) rainFx = rain(70, weather === 'heavyrain' ? 2600 : 1600);
if (weather === 'snow') rainFx = snowfall(60);
if (rainFx) weatherBox.add(rainFx.obj);

// ---- race state
type Phase = 'lights' | 'racing' | 'done';
let phase: Phase = 'lights';
let lightsT = 0;
let raceT = 0;
let laps: LapCounter;
let best = Number(localStorage.getItem(`turbo_testbest_${def.id}_${layout}_${carId}`) ?? 0) || 0;
let stuckT = 0, offT = 0;
let engine: Engine | null = null;

function reset() {
  const slot = built.grid[0];
  kart.place(slot.pos.x, slot.pos.z, slot.heading, sense);
  laps = new LapCounter(sense, kart.spot!.along, def.laps);
  phase = 'lights'; lightsT = 0; raceT = 0; stuckT = 0; offT = 0;
  kart.meter = 1;
  cam.snap(kart);
  view.sync(kart, 0, 0);
  hud.wrongWay(false); hud.help(false);
  document.querySelector('.panel.tt-results')?.remove();
}
reset();

function rescue() {
  kart.rescue(sense);
  stuckT = 0; offT = 0; hud.help(false);
  sfx('rescue');
}

// ---- pause, with the driving settings and a car picker for testing
function pause() {
  if (document.querySelector('.pause-sheet, .tt-panel')) return;
  openPauseMenu(root, {
    title: `${def.name}: test drive`,
    extras: [
      { label: 'Start again', icon: 'again', colour: 'orange', onClick: () => reset() },
      ...(bank ? [] : [{ label: 'Try another car', icon: 'star' as const, colour: 'pink' as const, onClick: () => carPicker() }]),
      { label: 'Steering', icon: 'grownups', colour: 'white', onClick: () => settings() },
    ],
    homeLabel: fromTown ? 'Back to town' : 'Back',
    onHome: () => { location.href = fromTown ? townUrl : '/'; },
  });
}

function sheet(title: string, ...body: HTMLElement[]): { wrap: HTMLElement; close: () => void } {
  setGamePaused(true);
  const wrap = h('div', { class: 'panel tt-panel', role: 'dialog', 'aria-label': title });
  const close = () => { wrap.remove(); setGamePaused(false); input.reset(); };
  const done = button({ icon: 'tick', label: 'Done', colour: 'green', big: true, onClick: close });
  wrap.append(h('div', { class: 'card pause-card' }, h('h2', {}, title), ...body, done));
  root.append(wrap);
  return { wrap, close };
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
  sheet('Steering',
    h('div', { class: 'tt-settings' },
      seg<SteerMode>('Steer with', [['wheel', 'Wheel'], ['buttons', 'Arrows'], ['tilt', 'Tilt']], p.steer, (v) => { controls.setPrefs({ steer: v }); controls.recentre(); }),
      seg<Feel>('Feel', [['gentle', 'Gentle'], ['normal', 'Normal'], ['quick', 'Quick']], p.feel, (v) => controls.setPrefs({ feel: v })),
      seg<'on' | 'off'>('Auto go', [['on', 'On'], ['off', 'Off']], p.autoGo ? 'on' : 'off', (v) => controls.setPrefs({ autoGo: v === 'on' })),
    ));
}

const thumb = (id: string) => carThumb(stage.renderer, id);

function carPicker() {
  const grid = h('div', { class: 'tt-cars' });
  const s = sheet('Pick a car', grid);
  for (const v of VEHICLES) {
    const b = h('button', { class: `btn white tt-car ${v.id === carId ? 'on' : ''}`, type: 'button', 'aria-label': v.name },
      h('img', { src: thumb(v.id), alt: '' }), h('span', {}, v.name));
    b.addEventListener('click', () => { carId = v.id; makeCar(carId); best = Number(localStorage.getItem(`turbo_testbest_${def.id}_${layout}_${carId}`) ?? 0) || 0; reset(); s.close(); });
    grid.append(b);
  }
}

function results() {
  const times = laps.lapTimes;
  const fastest = Math.min(...times);
  const isBest = !best || fastest < best;
  if (isBest) { best = fastest; localStorage.setItem(`turbo_testbest_${def.id}_${layout}_${carId}`, String(best)); }
  const rows = times.map((t, i) => h('div', { class: `tt-lapline ${t === fastest ? 'fast' : ''}` }, h('b', {}, `Lap ${i + 1}`), h('span', {}, fmtTime(t))));
  const wrap = h('div', { class: 'panel tt-results', role: 'dialog', 'aria-label': 'Finished' });
  const again = button({ icon: 'again', label: 'Drive again', colour: 'green', big: true, onClick: () => { wrap.remove(); reset(); } });
  const other = button({ icon: 'star', label: 'Another car', colour: 'pink', onClick: () => { wrap.remove(); carPicker(); } });
  const winnings = h('div', { class: 'tt-wallet tt-win' }, iconEl('coin'), h('b', {}, 'Counting your coins...'));
  if (bank) void payMe(times, times.reduce((a, b) => a + b, 0)).then((r) => {
    const b = winnings.querySelector('b')!;
    if ('error' in r) { b.textContent = r.error === 'offline' ? 'Coins need the home computer' : 'No coins this time'; return; }
    b.textContent = r.coins ? `+${r.coins} coins · ${MEDAL[r.medal]}${r.limited ? ' · that is all for today!' : ''}` : 'The bank is closed until tomorrow!';
    if (r.coins) sfx('coin');
  });
  wrap.append(h('div', { class: 'card pause-card' }, h('h2', {}, 'Finished!'), h('p', { class: 'pause-sub' }, `Total ${fmtTime(raceT)}${isBest ? ' · new best lap' : ''}`), ...(bank ? [winnings] : []), h('div', { class: 'tt-laps' }, ...rows), again, ...(bank ? [] : [other]), ...(fromTown ? [button({ icon: 'home', label: 'Back to town', colour: 'blue', onClick: () => { location.href = townUrl; } })] : [])));
  root.append(wrap);
  sfx('cheer');
}

const MEDAL = { gold: 'gold medal', silver: 'silver medal', bronze: 'bronze medal' } as const;
async function payMe(times: number[], total: number): Promise<RaceReply | { error: string }> {
  const token = raceToken ? await raceToken : null;
  raceToken = null;
  if (!token) return { error: bank!.online ? 'no race' : 'offline' };
  return bank!.raceEnd(token, total, times);
}

// ---- the frame loop
const onFirst = () => { unlockAudio(); if (!engine) engine = startEngine(0.04); };
window.addEventListener('pointerdown', onFirst, { once: true });
window.addEventListener('keydown', onFirst, { once: true });

stage.onFrame((dt, t) => {
  input.update();
  if (input.pressed('pause')) { pause(); return; }
  if (input.pressed('c')) rescue();
  const ctl = controls.read();

  if (phase === 'lights') {
    lightsT += dt;
    const n = Math.min(3, Math.floor(lightsT / 0.8) + 1);
    if (lightsT < 2.4) { hud.lights(n); if (Math.floor((lightsT - dt) / 0.8) !== Math.floor(lightsT / 0.8)) sfx('beep'); }
    else {
      phase = 'racing'; hud.lights(0, true); hud.big('GO!', '#5BE05A'); sfx('go'); setTimeout(() => hud.lights(0), 900);
      // The home server starts its clock for this race, to check the finish later
      if (bank) raceToken = bank.raceStart(def.id, layout, carId);
    }
    kart.step(NO_INPUT, dt, sense);
  } else if (phase === 'racing') {
    raceT += dt;
    kart.step(ctl, dt, sense);
    const ev = laps.update(kart.spot!.along, raceT);
    if (ev === 'lap') {
      if (laps.finished) { phase = 'done'; hud.big('Finish!', '#FFD23F'); results(); }
      else { hud.big(laps.lap === def.laps ? 'Final lap!' : `Lap ${laps.lap}`, laps.lap === def.laps ? '#FFD23F' : '#fff'); sfx('checkpoint'); }
    }
    // Stuck, lost or facing the wrong way: offer the "back on track" button
    stuckT = ctl.go > 0 && kart.speed < 1.2 ? stuckT + dt : Math.max(0, stuckT - dt);
    offT = kart.surface === 'runoff' ? offT + dt : 0;
    hud.help(stuckT > 2.5 || offT > 6 || kart.wrongT > 4);
  } else {
    kart.step({ ...NO_INPUT, brake: 0.4 }, dt, sense);
  }
  const ev = kart.events;
  if (ev.bump > 4) sfx('boing');
  if (ev.boostStart) sfx('nitro');
  if (ev.driftLevel) sfx('whoosh');
  hud.wrongWay(kart.wrongT > 1.2 && phase === 'racing');
  hud.show({ lap: laps.lap, laps: def.laps, time: phase === 'lights' ? 0 : raceT, best: best || undefined });
  controls.setMeter(kart.meter, kart.boosting);
  engine?.set(Math.min(1, Math.abs(kart.vf) / kart.hd.top), kart.boosting);

  view.sync(kart, dt, t, fx);
  fx.update(dt);
  cam.update(kart, dt);
  sun.position.set(kart.x + 40, kart.y + 80, kart.z + 30); sun.target.position.set(kart.x, kart.y, kart.z);
  weatherBox.position.set(kart.x, kart.y, kart.z);
  rainFx?.update(dt);
});

stage.start();
// For the browser tests
const w = window as unknown as { __ready?: boolean; __drive?: unknown };
requestAnimationFrame(() => requestAnimationFrame(() => { w.__ready = true; }));
w.__drive = { scene, bank, prize: topPrize(def.id, layout), get kart() { return kart; }, get laps() { return laps; }, get phase() { return phase; }, sense, controls, tracks: TRACKS.map((x) => x.id) };
