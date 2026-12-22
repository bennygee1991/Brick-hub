/**
 * Turbo Town test drive (Stage 2, development page): any of the ten cars on
 * any of the ten circuits, with the new handling, controls and race HUD.
 * Open /turbo-drive.html?car=zoomer&track=sunny&layout=standard&weather=sun&tune=starter
 * From the town (?from=town) it drives your own car with its upgrades and
 * paint, and the home server pays coins for the finished race.
 * Race types (?mode=): trial (on your own against the clock), race (you and
 * five computer drivers tuned to match your car) and cup (three races in a
 * row for points and a trophy: &cup=<id>&ct=<the server's cup token>).
 */
import * as THREE from 'three';
import '../../../ui/styles.css';
import { createStage, setGamePaused } from '../../../core/engine';
import { input } from '../../../core/input';
import { sfx, startEngine, unlockAudio, type Engine } from '../../../core/audio';
import { button, h, iconEl } from '../../../ui/dom';
import { openPauseMenu, type MenuExtra } from '../../../ui/pauseMenu';
import type { RaceParams } from '../town/freeRoam';
import { FINE, VEHICLES, driverFor, roadCar, type CarPaint } from '../art/vehicles';
import { THEME3D, buildTrack, cullFar, trackById } from '../art/trackModel';
import { artForCrew } from '../art/toys';
import { rain, snowfall } from '../art/kit';
import { TRACKS, type Layout, type Weather } from '../world/tracks';
import { jingle, playSong, setLastLap, setMuffle } from '../audio/player';
import { RACE_SONG } from '../audio/songs';
import { gamePause } from '../../../core/engine';
import { STARTER_TUNE, STOCK_TUNE, weatherBrake, weatherGrip, type Tune } from './handling';
import { isWet, startWeather, weatherLook } from './weatherFx';
import { Kart, NO_INPUT } from './kart';
import { ChaseCam, KartView, Particles } from './kartView';
import { LapCounter, TrackSense } from './trackSense';
import { ChallengeWatch } from './challenge';
import { createDriveControls, loadPrefs } from './driveControls';
import { Assist } from './assist';
import { steeringRows } from './driveSettings';
import { createRaceHud, fmtTime } from './raceHud';
import { carThumb } from './thumbs';
import { COUNT, GO, LAST_LAP, finishLine, hush, readyCalls, say, sayNext, speaker, starLine } from '../ui/say';
import { starRow } from '../ui/pictures';
import { loadRide } from '../town/ride';
import { Bank, currentDriver, type RaceReply } from '../economy/bank';
import { CUP_POINTS, countStars, cupById, topPrize, type RaceMode } from '../economy/rules';
import { CHAMPIONS } from './champions';
import { castThumb } from './thumbs';
import { lightFigure, sayHello } from '../art/characters';
import { crewed, gridBeat } from '../story/beats';
import { PAWS } from '../story/cast';
import { tell } from '../story/card';
import { makeRivals, mulberry, standings, type Racer, type Rival, type RivalLevel } from './rivals';
import { activePlayer } from '../../../core/state';
import { difficultyOf } from '../../../core/difficulty';
import { here, joinPlace, leavePlace, mySid, onEvent, onPos, onRoster, sendEvent, sendPos, togetherOn, type Peer } from '../../../core/together';
import { peersInScene } from '../../../core/peers3d';
import type { Medal } from '../economy/rules';
import type { HubLink } from '../hubLink';
import { avatarIcon } from '../../../ui/avatarIcon';
import type { AnimalId } from '../../../core/types';

export interface RaceOptions {
  /** Came from Turbo Town: drive your own car and get paid; offer the way back. */
  fromTown: boolean;
  /** Tells Brick Town about finished races (only when played from there). */
  hub?: HubLink;
  /** Back to town, outside this circuit's gate. */
  onTown(at: string): void;
  /** The next race of a cup. */
  onNext(p: RaceParams): void;
  /** Leave altogether (the test page only). */
  onExit(): void;
  /** In Brick Town: open the game's shared pause card with these extra buttons. */
  pause?: (extras: MenuExtra[]) => void;
}

/**
 * Build a race in a container; returns a function that takes it all down.
 * `q` holds track, layout, weather, car, tune, mode, cup and ct.
 */
export function openRace(container: HTMLElement, q: URLSearchParams, o: RaceOptions): () => void {
const def = trackById(q.get('track') ?? 'sunny');
const layout = (q.get('layout') as Layout) ?? 'standard';
// The weather chosen at the gate, or (in a cup) a surprise from this circuit's own
// (a family cup: the same surprise on every tablet, from the room)
const seeded = (txt: string) => { let n = 7; for (const ch of txt) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return n; };
const weather: Weather = def.weather.includes(q.get('weather') as Weather) ? q.get('weather') as Weather
  : q.get('room') ? def.weather[seeded(q.get('room')! + def.id) % def.weather.length]
  : def.weather[Math.floor(Math.random() * def.weather.length)];
const fromTown = o.fromTown;
const ride = loadRide();
let carId = VEHICLES.some((v) => v.id === q.get('car')) ? q.get('car')! : ride.car;
const TUNES: Record<string, Tune> = { starter: STARTER_TUNE, stock: STOCK_TUNE, max: { engine: 6, tyres: 6, steering: 6 } };
const driver = fromTown ? currentDriver() : null;
const bank = driver ? new Bank(driver) : null;
if (bank?.car && !VEHICLES.some((v) => v.id === q.get('car'))) carId = bank.car;
let tune = bank ? bank.tuneOf(carId) : TUNES[q.get('tune') ?? 'starter'] ?? STARTER_TUNE;
const qm = q.get('mode');
const cupToken = q.get('ct') ?? '';
const cup = qm === 'cup' && cupToken ? cupById(q.get('cup') ?? '') ?? null : null;
const mode: RaceMode = cup ? 'cup' : qm === 'race' || qm === 'cup' || q.get('room') ? 'race' : 'trial';
/**
 * A family race (playing together): the two tablets meet in a room on the
 * home server. The one that asked starts the lights once the other is ready
 * and runs the computer drivers that fill the grid (the others see them by
 * its word); the server counts who crossed the line first. A family cup is
 * three of these in a row, each child with their own cup entry.
 */
const room = q.get('room') && /^[a-z0-9]{1,12}$/.test(q.get('room')!) && togetherOn() ? q.get('room')! : null;
const host = q.get('host') === '1';
let family = !!room;
const roomPlace = room ? `turbo:race:${room}` : '';
const cupRound = cup ? cup.tracks.indexOf(def.id) : -1;
const level: RivalLevel = (() => { const p = activePlayer(); return p ? difficultyOf(p) : 'normal'; })();
/** A cup's line-up and points, kept on this tablet between its three races. */
interface CupSheet { cars: string[]; points: Record<string, number>; me: number }
const sheetKey = `turbo_cup_${cupToken}`;
const loadSheet = (): CupSheet | null => { try { return JSON.parse(sessionStorage.getItem(sheetKey) ?? 'null'); } catch { return null; } };
const saveSheet = (c: CupSheet) => { try { sessionStorage.setItem(sheetKey, JSON.stringify(c)); } catch { /* private mode */ } };

const root = h('div', { class: 'tt-scene', style: 'position:absolute;inset:0' });
container.append(root);
const look = THEME3D[def.theme];
const space = def.theme === 'space';
const night = def.theme === 'city' || def.theme === 'volcano' || weather === 'night';
const wet = isWet(weather);
const wl = weatherLook(weather, THEME3D[def.theme].sky);
/** This circuit's song: by its look, and the night-time song at night. */
const raceSong = weather === 'night' ? 'neon' : RACE_SONG[def.theme] ?? 'greenlight';
const stage = createStage(root, { sky: space || night ? look.sky : wl.sky, fov: 60, action: true, saverFps: 30, bake: false });
const { scene, camera, sun } = stage;
camera.near = 0.3; camera.far = 1600; camera.updateProjectionMatrix();
scene.fog = space ? null : new THREE.Fog(night ? look.sky : wl.fog, wl.fogNear, wl.fogFar);
sun.intensity *= wl.sun;
if (wl.sunColour) sun.color.set(wl.sunColour);
if (wl.env !== undefined) scene.environmentIntensity = wl.env;
if (wl.hemi) scene.add(new THREE.HemisphereLight(wl.hemi[0], wl.hemi[1], wl.hemi[2]));
if (night || space) { sun.intensity *= space ? 0.8 : 0.45; scene.environmentIntensity = space ? 0.5 : 0.35; scene.add(new THREE.HemisphereLight('#3BA7E8', '#2B2F6B', 0.9)); }
if (def.theme === 'snow') scene.environmentIntensity = 0.6;
// The sun's shadow box follows the car
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.camera.far = 160; sun.shadow.camera.updateProjectionMatrix();
scene.add(sun.target);

const built = buildTrack(def, layout);
scene.add(built.group);
const sense = new TrackSense(def, layout, built.samples);
const fx = new Particles(wet || weather === 'wind' ? 220 : 90);
scene.add(fx.group);
const DUST: Partial<Record<string, string>> = { desert: '#D9A066', snow: '#FFFFFF', meadow: '#B9AE9A', farm: '#B9AE9A', forest: '#D9A066', jungle: '#A86B3C', volcano: '#B9AE9A' };

let kart: Kart, view: KartView, cam: ChaseCam;
function makeCar(id: string) {
  const v = VEHICLES.find((x) => x.id === id) ?? VEHICLES[0];
  if (view) { scene.remove(view.root); view.dispose(); }
  kart = new Kart(v.stats, tune);
  kart.weatherGrip = weatherGrip(weather);
  kart.weatherBrake = weatherBrake(weather);
  const r = bank ? { car: v.id, ...bank.paintOf(v.id) } : loadRide();
  const own: CarPaint = r.car === v.id ? r : {}, me = activePlayer();
  view = new KartView(roadCar(v.id, own.c1, own.c2, me ? driverFor(me, v.id, own, true) : undefined, FINE.mine()), DUST[def.theme] ?? '#CBD5E1');
  scene.add(view.root);
  if (cam) cam.setSize(view.size); else cam = new ChaseCam(camera, view.size);
}
makeCar(carId);

// ---- the computer drivers
let rivals: Rival[] = [];
const rivalViews = new Map<Rival, KartView>();
const rivalOff = new Map<Rival, number>();
const stuck = new Map<Rival, number>();
/** A little name label over each computer car, with a robot face so it's clear it's the computer. */
function nameTag(name: string): THREE.Sprite {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72;
  const x = c.getContext('2d')!;
  x.font = '700 34px system-ui, sans-serif';
  // A champion's name is longer
  const fit = Math.min(1, 172 / x.measureText(name).width);
  x.fillStyle = 'rgba(255,255,255,0.92)'; x.beginPath(); x.roundRect(4, 6, 248, 60, 30); x.fill();
  x.fillStyle = '#94A3B8'; x.beginPath(); x.roundRect(18, 18, 40, 34, 8); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(30, 34, 5, 0, 7); x.arc(46, 34, 5, 0, 7); x.fill();
  x.fillStyle = '#94A3B8'; x.fillRect(36, 8, 4, 10);
  x.fillStyle = '#23324A'; x.font = `700 ${Math.floor(34 * fit)}px system-ui, sans-serif`; x.textBaseline = 'middle'; x.fillText(name, 70, 38);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(2.8, 0.8, 1);
  return sp;
}
/** A computer driver's car: a champion's own, or the car as it comes. (Found by name, so the other tablet in a family race shows them too.) */
const championOf = (name: string) => Object.values(CHAMPIONS).find((c) => c.name === name);
function computerCar(car: string, name: string): THREE.Group {
  const c = championOf(name);
  return c ? roadCar(car, c.c1, c.c2, { ...VEHICLES.find((x) => x.id === car)!.driver, cast: c.id, waves: true }, FINE.others()) : roadCar(car, undefined, undefined, undefined, FINE.others());
}
/** In a family race the computer drivers are made when the lights start (by the tablet that asked), once it knows who came. */
let fieldNow = false;
function makeField() {
  for (const v of rivalViews.values()) { scene.remove(v.root); v.dispose(); }
  rivalViews.clear(); rivals = [];
  if (mode === 'trial' || (family && !(host && fieldNow))) return;
  const sheet = cup ? loadSheet() : null;
  // Six cars on the grid: the family first, then computer drivers
  const count = family ? Math.max(0, 5 - famRacers.size) : 5;
  rivals = makeRivals(carId, tune, level, mulberry(Date.now() & 0xffff), count, sheet?.cars, loadPrefs().littleDriver, cup?.champions);
  if (cup && !sheet) saveSheet({ cars: rivals.map((r) => r.car), points: {}, me: 0 });
  for (const r of rivals) {
    r.kart.weatherGrip = weatherGrip(weather);
    r.kart.weatherBrake = weatherBrake(weather);
    const v = new KartView(computerCar(r.car, r.name), DUST[def.theme] ?? '#CBD5E1');
    const tag = nameTag(r.name); tag.position.y = v.size.y + 1.1; v.root.add(tag);
    rivalViews.set(r, v); scene.add(v.root);
  }
}
makeField();

// The wallet copy on this tablet may be out of date: check with the home server before the lights go green
let raceToken: Promise<string | null> | null = null;
if (bank) void bank.load().then(() => {
  const t2 = bank.tuneOf(carId);
  if ((phase === 'lights' || phase === 'wait') && JSON.stringify(t2) !== JSON.stringify(tune)) { tune = t2; makeCar(carId); makeField(); reset(); }
});

const controls = createDriveControls(root);
const hud = createRaceHud(root, { onPause: () => pause(), onRescue: () => rescue() });

let rainFx: { obj: THREE.Object3D; update(dt: number): void } | null = null;
const weatherBox = new THREE.Group();
scene.add(weatherBox);
if (wet) rainFx = rain(70, weather === 'heavyrain' ? 2600 : 1600);
if (weather === 'snow') rainFx = snowfall(60);
if (rainFx) weatherBox.add(rainFx.obj);
// Clouds, a wet road, puddles, spray, wind and the weather's sound
const centre = built.samples.reduce((a, p) => a.add(new THREE.Vector3(p.x, 0, p.z)), new THREE.Vector3()).multiplyScalar(1 / built.samples.length);
const wx = startWeather({ scene, group: built.group, samples: built.samples, width: def.width, weather, fx, centre, trackSeed: def.id.length * 977 + layout.length });

// ---- race state
type Phase = 'wait' | 'lights' | 'racing' | 'done';
let phase: Phase = family ? 'wait' : 'lights';
let lightsT = 0;
let raceT = 0;
let laps: LapCounter;
let best = Number(localStorage.getItem(`turbo_testbest_${def.id}_${layout}_${carId}`) ?? 0) || 0;
let stuckT = 0, offT = 0, waitT = 0;
/** This circuit's third-star challenge: what has been seen so far, how far ahead you finished, and whether it has been called out. */
let watch: ChallengeWatch, lead = 0, called = false;
/** My place in a family race, as the home server counted it (0 until it says). */
let myPlace = 0;
let engine: Engine | null = null;

/** You, as a racer alongside the computer drivers. */
const me: Racer = { name: driver?.name ?? 'You', car: carId, get kart() { return kart; }, get laps() { return laps; }, finish: null, computer: false };
const racers = (): Racer[] => [...rivals, me];

function reset() {
  // On your own you start on pole; in a race, from the third row
  const slot = built.grid[mode === 'trial' ? 0 : family ? (host ? 0 : 1) : 5];
  kart.place(slot.pos.x, slot.pos.z, slot.heading, sense);
  laps = new LapCounter(sense, kart.spot!.along, def.laps);
  watch = new ChallengeWatch(sense, weather, layout === 'long'); lead = 0; called = false;
  me.finish = null; me.car = carId;
  placeRivals();
  rivalOff.clear(); stuck.clear();
  phase = family ? 'wait' : 'lights'; waitT = 0; myPlace = 0; lightsT = 0; raceT = 0; stuckT = 0; offT = 0;
  setLastLap(false); playSong(raceSong);
  kart.meter = 1;
  cam.snap(kart);
  view.sync(kart, 0, 0);
  hud.wrongWay(false); hud.help(false);
  document.querySelector('.panel.tt-results')?.remove();
}
function placeRivals() {
  // In a family race the family take the front of the grid
  const off = family ? 1 + famRacers.size : 0;
  rivals.forEach((r, i) => { const g = built.grid[Math.min(built.grid.length - 1, i + off)]; r.start(sense, g.pos.x, g.pos.z, g.heading, def.laps); r.finish = null; r.kart.meter = 1; rivalViews.get(r)?.sync(r.kart, 0, 0); });
}
// ---- a family race: the other car, getting ready, and the places
interface FamRacer { peer: Peer; car: string; best: number; finish: number | null; place: number }
const famRacers = new Map<string, FamRacer>();
const famModels = new Map<string, THREE.Group>();
const waitNote = h('div', { class: 'tt-waiting', role: 'status' });
function famRacer(p: Peer): FamRacer {
  let r = famRacers.get(p.sid);
  if (!r) { r = { peer: p, car: 'zoomer', best: -1e9, finish: null, place: 0 }; famRacers.set(p.sid, r); }
  return r;
}
/** Their own car, once their tablet says which. */
function dress(sid: string) {
  const g = famModels.get(sid), r = famRacers.get(sid);
  if (!g || !r) return;
  g.clear();
  const c = r.peer.colour;
  g.add(roadCar(r.car, c, '#FFFFFF', driverFor({ animal: r.peer.animal as AnimalId, colour: c }, r.car, { c1: c, c2: '#FFFFFF' }), FINE.others()));
}
const famView = room ? peersInScene(scene, {
  tagY: 2.8,
  tagScale: 1.3,
  build: (p) => { const g = new THREE.Group(); famModels.set(p.sid, g); famRacer(p); dress(p.sid); return { group: g }; },
  onLeave: (p) => {
    famModels.delete(p.sid);
    const r = famRacers.get(p.sid);
    if (r && r.finish === null) { famRacers.delete(p.sid); if (phase === 'racing') hud.big(`${p.name} had to go`, '#fff'); }
  },
}) : null;
// Their progress round the track comes with their position
const offPos = room ? onPos((sid, q) => { const r = famRacers.get(sid); if (r && typeof q.p === 'number') r.best = q.p; }) : null;
const sayReady = () => { if (phase === 'wait') sendEvent('ready', { car: carId }); };
const offRoster = room ? onRoster(() => {
  for (const p of here()) famRacer(p);
  waitNote.textContent = here().length ? `Getting ready with ${here().map((p) => p.name).join(' and ')}...` : 'Waiting for the others...';
  sayReady();
}) : null;
const offEv = room ? onEvent((e) => {
  const p = here().find((x) => x.sid === e.from);
  if (e.k === 'fin') {
    const bot = typeof e.d.bot === 'number' ? e.d.bot : -1;
    if (bot >= 0) {
      // A computer driver crossed the line (run by the tablet that asked)
      if (e.from === mySid()) hostBotPlace.set(bot, Number(e.d.place) || 0);
      else if (bots[bot]) { bots[bot].finish = Number(e.d.t) || 0; bots[bot].place = Number(e.d.place) || 0; }
    } else if (e.from === mySid()) myPlace = Number(e.d.place) || 0;
    else if (p) { const r = famRacer(p); r.finish = Number(e.d.t) || 0; r.place = Number(e.d.place) || 0; }
    return;
  }
  if (e.k === 'bot' && !host) {
    const b = Number(e.d.b) || 0;
    for (let k = 0; k < 2; k++) {
      const x = bots[b + k];
      if (!x || typeof e.d[`x${k}`] !== 'number') continue;
      x.to.set(Number(e.d[`x${k}`]), Number(e.d[`y${k}`]) || 0, Number(e.d[`z${k}`]));
      x.toH = Number(e.d[`h${k}`]) || 0; x.best = Number(e.d[`p${k}`]) || 0;
      if (!x.seen) { x.seen = true; x.at.copy(x.to); x.h = x.toH; x.g.visible = true; }
    }
    return;
  }
  if (!p) return;
  if (e.k === 'ready') {
    const r = famRacer(p);
    if (typeof e.d.car === 'string' && VEHICLES.some((v) => v.id === e.d.car) && r.car !== e.d.car) { r.car = e.d.car; dress(p.sid); }
    // The tablet that asked starts the lights for everyone
    if (host && phase === 'wait') hostGo();
    else sayReady();
  }
  if (e.k === 'go' && !host && phase === 'wait') { showBots(e.d); startLights(); }
}) : null;
/** The tablet that asked: make the computer drivers, tell the others who they are, and start. */
function hostGo() {
  fieldNow = true;
  makeField(); placeRivals();
  const d: Record<string, string> = {};
  rivals.forEach((r, i) => { d[`c${i}`] = r.car; d[`n${i}`] = r.name; });
  sendEvent('go', d);
  startLights();
}
// The computer drivers on the other tablets: shown where the tablet that asked says they are
interface BotShow { name: string; car: string; g: THREE.Object3D; at: THREE.Vector3; to: THREE.Vector3; h: number; toH: number; best: number; place: number; finish: number | null; seen: boolean }
const bots: BotShow[] = [];
const hostBotPlace = new Map<number, number>();
let botT = 0;
function showBots(d: Record<string, unknown>) {
  for (const b of bots) scene.remove(b.g);
  bots.length = 0;
  for (let i = 0; i < 6; i++) {
    const car = d[`c${i}`], name = d[`n${i}`];
    if (typeof car !== 'string' || !VEHICLES.some((v) => v.id === car)) break;
    const g = new THREE.Group();
    const body = computerCar(car, typeof name === 'string' ? name : ''); g.add(body);
    const tag = nameTag(typeof name === 'string' ? name : 'Computer');
    tag.position.y = new THREE.Box3().setFromObject(body).max.y + 1.1; g.add(tag);
    g.visible = false;
    scene.add(g);
    bots.push({ name: typeof name === 'string' ? name : 'Computer', car, g, at: new THREE.Vector3(), to: new THREE.Vector3(), h: 0, toH: 0, best: -1e9, place: 0, finish: null, seen: false });
  }
}
/** Everyone else in a family race (family and computer drivers), for the places. */
interface Other { name: string; car: string; peer: Peer | null; best: number; finished: boolean; place: number; t: number | null }
function familyOthers(): Other[] {
  const out: Other[] = [...famRacers.values()].map((r) => ({ name: r.peer.name, car: r.car, peer: r.peer, best: r.best, finished: r.finish !== null, place: r.place, t: r.finish }));
  if (host) rivals.forEach((r, i) => out.push({ name: r.name, car: r.car, peer: null, best: r.laps.best, finished: r.finish !== null, place: hostBotPlace.get(i) ?? 0, t: r.finish }));
  else for (const b of bots) out.push({ name: b.name, car: b.car, peer: null, best: b.best, finished: b.finish !== null, place: b.place, t: b.finish });
  return out;
}
function startLights() {
  if (phase !== 'wait') return;
  phase = 'lights'; lightsT = 0;
  waitNote.remove();
}
function raceAlone() {
  family = false;
  const names = [...famRacers.values()].map((r) => r.peer.name);
  leavePlace(roomPlace);
  famView?.dispose(); famRacers.clear();
  for (const b of bots) scene.remove(b.g);
  bots.length = 0;
  waitNote.remove();
  makeField(); reset();
  hud.big(names.length ? `${names[0]} couldn't come` : 'Racing the computer', '#fff');
}
/** My place now: everyone who has finished ahead of me, or is further round. */
function familyPlace(): number {
  if (me.finish !== null && myPlace) return myPlace;
  let ahead = 0;
  for (const r of familyOthers()) {
    if (r.finished) { if (me.finish === null || (myPlace && r.place && r.place < myPlace)) ahead++; }
    else if (me.finish === null && r.best > laps.best) ahead++;
  }
  return ahead + 1;
}
/** The finishing order: finished cars by the server's places, then everyone still racing by how far round they are. */
function familyRows() {
  const total = laps.lapTimes.reduce((a, b) => a + b, 0);
  const rows = [
    { key: 'me', name: me.name, car: carId, me: true, peer: null as Peer | null, t: me.finish !== null ? total : null as number | null, finished: me.finish !== null, place: familyPlace(), best: laps.best },
    ...familyOthers().map((r) => ({ key: `${r.peer ? 'fam' : 'cpu'}:${r.name}`, name: r.name, car: r.car, me: false, peer: r.peer, t: r.t, finished: r.finished, place: r.place || 50, best: r.best })),
  ];
  return rows.sort((a, b) => (a.finished !== b.finished ? (a.finished ? -1 : 1) : a.finished ? a.place - b.place : b.best - a.best));
}
const whoCell = (r: { peer: Peer | null; name: string }) => h('span', { class: 'who' },
  r.peer ? h('span', { class: 'tt-face', title: 'Real player', html: avatarIcon(r.peer.animal as AnimalId, r.peer.colour) }) : r.name === me.name ? null : h('i', { class: 'cpu', title: 'Computer driver', 'aria-label': 'Computer driver' }), r.name);
function familyOrder(): HTMLElement {
  return h('div', { class: 'tt-order' }, ...familyRows().map((r, i) => h('div', { class: `tt-orderline ${r.me ? 'me' : ''}` },
    h('b', { class: 'pos' }, String(i + 1)), h('img', { src: thumb(r.car, r.name), alt: '' }), whoCell(r),
    h('span', { class: 't' }, r.t !== null ? fmtTime(r.t) : 'still racing'))));
}
if (room) {
  const p = activePlayer();
  if (p) joinPlace(roomPlace, p);
  waitNote.textContent = 'Waiting for the others...';
  root.append(waitNote);
}

reset();
sayReady();

// ---- Cup Week: the champion says hello on the first grid of their cup, and the pit crew waves once the Sticky Paws have joined
/** The lights wait while a champion is talking. */
let hello = !cup || family || !bank ? null : gridBeat(bank.wallet, cup.id);
let helloCard: (() => void) | null = null;
if (hello) {
  const b = hello, done = () => { hello = null; helloCard = null; input.reset(); void bank!.act({ op: 'story', car: carId, beat: b.id }); };
  helloCard = tell({ root, lines: b.lines, portrait: (who) => castThumb(stage.renderer, who), little: loadPrefs().littleDriver, onDone: done });
}
let crew: { f: THREE.Group; at: { x: number; y: number; z: number; h: number } }[] = [], left = false;
if (bank && crewed(bank.wallet)) void artForCrew().then(() => { if (!left) crew = PAWS.map((id, i) => {
  const f = lightFigure(id, true), at = built.crew[i];
  f.position.set(at.x, at.y, at.z); f.rotation.y = at.h; f.scale.setScalar(1.7); scene.add(f);
  return { f, at };
}); });

function rescue() {
  kart.rescue(sense);
  stuckT = 0; offT = 0; hud.help(false);
  sfx('rescue');
}

// ---- pause, with the driving settings and a car picker for testing
function pause() {
  if (document.querySelector('.pause-sheet, .tt-panel')) return;
  const extras: MenuExtra[] = [
    ...(family ? [] : [{ label: 'Start again', icon: 'again' as const, colour: 'orange' as const, onClick: () => reset() }]),
    ...(bank ? [] : [{ label: 'Try another car', icon: 'star' as const, colour: 'pink' as const, onClick: () => carPicker() }]),
    { label: 'Steering', icon: 'grownups', colour: 'white', onClick: () => settings() },
  ];
  // In Brick Town the card's own home button leaves the game, so going back to town is an extra
  if (o.pause) { o.pause(fromTown ? [{ label: 'Back to town', icon: 'back', colour: 'blue', onClick: () => o.onTown(def.id) }, ...extras] : extras); return; }
  openPauseMenu(root, {
    title: `${def.name}`,
    extras,
    homeLabel: fromTown ? 'Back to town' : 'Back',
    onHome: () => { if (fromTown) o.onTown(def.id); else o.onExit(); },
  });
}

const assist = new Assist();
/** How many start lights have been called out. */
let counted = 0;
readyCalls();

function sheet(title: string, ...body: HTMLElement[]): { wrap: HTMLElement; close: () => void } {
  setGamePaused(true);
  const wrap = h('div', { class: 'panel tt-panel', role: 'dialog', 'aria-label': title });
  const close = () => { wrap.remove(); hush(); setGamePaused(false); input.reset(); };
  const done = button({ icon: 'tick', label: 'Done', colour: 'green', big: true, onClick: close });
  wrap.append(h('div', { class: 'card pause-card' }, h('div', { class: 'tt-sheethead' }, h('h2', {}, title), speaker(title)), ...body, done));
  root.append(wrap);
  if (controls.prefs.littleDriver) say(title);
  return { wrap, close };
}

function settings() {
  sheet('Steering', steeringRows(controls));
}

const thumb = (id: string, who = '') => { const c = championOf(who); return c?.car === id ? carThumb(stage.renderer, id, c.c1, c.c2) : carThumb(stage.renderer, id); };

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
  view.wave();
  const times = laps.lapTimes;
  const fastest = Math.min(...times);
  const isBest = !best || fastest < best;
  if (isBest) { best = fastest; localStorage.setItem(`turbo_testbest_${def.id}_${layout}_${carId}`, String(best)); }
  const wrap = h('div', { class: 'panel tt-results', role: 'dialog', 'aria-label': 'Finished' });
  const order = standings(racers());
  const place = family ? familyPlace() : order.indexOf(me) + 1;
  setLastLap(false);
  // A fanfare for the finish (first, podium, or well done), then the town song while you look at the results
  jingle(mode === 'trial' ? 'finish' : place === 1 ? 'win' : place <= 3 ? 'podium' : 'finish', 'cruise');
  const total = times.reduce((a, b) => a + b, 0);
  const little = controls.prefs.littleDriver, call = finishLine(mode === 'trial' ? undefined : place);
  say(call);
  const body: HTMLElement[] = [];
  let title = 'Finished!';
  if (mode === 'trial') {
    if (!little) body.push(h('div', { class: 'tt-laps' }, ...times.map((t, i) => h('div', { class: `tt-lapline ${t === fastest ? 'fast' : ''}` }, h('b', {}, `Lap ${i + 1}`), h('span', {}, fmtTime(t))))));
  } else {
    title = place === 1 ? 'You won!' : `${ORD[place - 1]} place!`;
    // The finishing order (computer cars still driving are placed by how far round they are)
    if (family && !cup) body.push(familyOrder());
    else if (!cup) body.push(h('div', { class: 'tt-order' }, ...order.map((r, i) => h('div', { class: `tt-orderline ${r === me ? 'me' : ''}` },
      h('b', { class: 'pos' }, String(i + 1)), h('img', { src: thumb(r.car, r.name), alt: '' }),
      h('span', { class: 'who' }, r.computer ? h('i', { class: 'cpu', title: 'Computer driver', 'aria-label': 'Computer driver' }) : null, r.name),
      little ? null : h('span', { class: 't' }, r.finish !== null ? fmtTime(r === me ? total : r.finish) : 'still racing')))));
    if (cup && family) {
      // A family cup: points for everyone, kept on this tablet (the server keeps each child's own)
      const sheet = loadSheet() ?? { cars: [], points: {}, me: 0 };
      const rows = familyRows();
      const add = new Map<string, number>();
      rows.forEach((r, i) => { add.set(r.key, CUP_POINTS[i] ?? 0); if (r.me) sheet.me += CUP_POINTS[i] ?? 0; else sheet.points[r.key] = (sheet.points[r.key] ?? 0) + (CUP_POINTS[i] ?? 0); });
      saveSheet(sheet);
      const table = rows.map((r) => ({ ...r, pts: r.me ? sheet.me : sheet.points[r.key] ?? 0, add: add.get(r.key) ?? 0 })).sort((a, b) => b.pts - a.pts);
      body.push(h('b', { class: 'tt-cuphead' }, `Family ${cup.name}: race ${cupRound + 1} of 3`),
        h('div', { class: 'tt-order tt-points' }, ...table.map((r, i) => h('div', { class: `tt-orderline ${r.me ? 'me' : ''}` }, h('b', { class: 'pos' }, String(i + 1)), h('img', { src: thumb(r.car, r.name), alt: '' }),
          whoCell(r), h('span', { class: 't' }, h('small', { class: 'add' }, `+${r.add}`), ` ${r.pts} pts`)))));
    } else if (cup) {
      // Cup points so far, kept on this tablet (the server keeps your own)
      const sheet = loadSheet() ?? { cars: rivals.map((r) => r.car), points: {}, me: 0 };
      const gained = new Map<Racer, number>();
      order.forEach((r, i) => { gained.set(r, CUP_POINTS[i]); if (r === me) sheet.me += CUP_POINTS[i]; else sheet.points[r.car] = (sheet.points[r.car] ?? 0) + CUP_POINTS[i]; });
      saveSheet(sheet);
      // One table for cups, so the Next race button stays on screen: this race's points and the running total
      const table = [...rivals.map((r) => ({ name: r.name, car: r.car, pts: sheet.points[r.car] ?? 0, add: gained.get(r) ?? 0, cpu: true })), { name: me.name, car: carId, pts: sheet.me, add: gained.get(me) ?? 0, cpu: false }].sort((a, b) => b.pts - a.pts);
      body.push(h('b', { class: 'tt-cuphead' }, `${cup.name}: race ${cupRound + 1} of 3`),
        h('div', { class: 'tt-order tt-points' }, ...table.map((r, i) => h('div', { class: `tt-orderline ${r.cpu ? '' : 'me'}` }, h('b', { class: 'pos' }, String(i + 1)), h('img', { src: thumb(r.car, r.name), alt: '' }),
          h('span', { class: 'who' }, r.cpu ? h('i', { class: 'cpu', title: 'Computer driver', 'aria-label': 'Computer driver' }) : null, r.name), h('span', { class: 't' }, h('small', { class: 'add' }, `+${r.add}`), ` ${r.pts} pts`)))));
    }
  }
  const winnings = h('div', { class: 'tt-wallet tt-win' }, iconEl('coin'), h('b', {}, 'Counting your coins...'));
  const trophyLine = h('div', { class: 'tt-wallet tt-win tt-trophy' }, iconEl('trophy'), h('b', {}, ''));
  trophyLine.hidden = true;
  const starLineEl = h('div', { class: 'tt-wonstars' });
  // Brick Town hears once: a race by its place, a time trial by its medal (or just as finished, with no bank to ask)
  const tell = (r: { medal?: Medal } = {}) => o.hub?.raceFinished({ track: def.id, layout, lap: fastest, ...(mode === 'trial' ? { medal: r.medal } : { place }) });
  if (mode !== 'trial' || !bank) tell();
  if (bank) void payMe(times, total, mode === 'trial' ? undefined : place).then((r) => {
    if (mode === 'trial') tell('error' in r ? {} : r);
    if (!('error' in r) && r.cup?.done && r.cup.trophy && cup) o.hub?.cupWon(cup.id, r.cup.trophy);
    const b = winnings.querySelector('b')!;
    if ('error' in r) { b.textContent = r.error === 'offline' ? 'Lost touch with the home computer' : 'No coins this time'; return; }
    const why = mode === 'trial' ? MEDAL[r.medal] : place === 1 ? 'first place' : `${ORD[place - 1].toLowerCase()} place`;
    b.textContent = r.coins ? `+${r.coins} coins · ${why}${r.limited ? ' · that is all for today!' : ''}` : 'The bank is closed until tomorrow!';
    if (r.coins) sfx('coin');
    starLineEl.append(starRow(r.stars, r.newStars));
    if (r.newStars) { sfx('sparkle'); if (little) sayNext(starLine(countStars(r.newStars))); }
    if (r.cup?.done && r.cup.trophy) {
      trophyLine.hidden = false;
      trophyLine.classList.add(r.cup.trophy);
      trophyLine.querySelector('b')!.textContent = `${TROPHY[r.cup.trophy]} trophy! ${r.cup.points} points${r.cup.bonus ? ` · +${r.cup.bonus} coins` : ''}`;
      jingle('trophy', 'cruise');
    }
  });
  const again = button({ icon: 'again', label: mode === 'trial' ? 'Drive again' : 'Race again', colour: 'green', big: true, onClick: () => { wrap.remove(); hush(); reset(); } });
  const other = button({ icon: 'star', label: 'Another car', colour: 'pink', onClick: () => { wrap.remove(); carPicker(); } });
  const actions: HTMLElement[] = [];
  if (cup && cupRound < cup.tracks.length - 1) {
    const next = cup.tracks[cupRound + 1];
    actions.push(button({ icon: 'play', label: `Next race: ${trackById(next).name}`, colour: 'orange', big: true, onClick: () => {
      o.onNext({ track: next, layout: 'standard', car: carId, mode: 'cup', cup: cup.id, ct: cupToken, ...(room && family ? { room, host } : {}) });
    } }));
  } else if (!cup && !family) actions.push(again);
  if (!bank && mode === 'trial') actions.push(other);
  if (fromTown) actions.push(button({ icon: 'home', label: 'Back to town', colour: 'blue', onClick: () => o.onTown(def.id) }));
  wrap.append(h('div', { class: 'card pause-card tt-resultcard' }, h('div', { class: 'tt-sheethead' }, h('h2', {}, title), speaker(call)), ...(little ? [] : [h('p', { class: 'pause-sub' }, `Time ${fmtTime(total)}${isBest ? ' · new best lap' : ''}`)]), ...(bank ? [h('div', { class: 'tt-winrow' }, starLineEl, winnings), trophyLine] : []), ...body, h('div', { class: 'tt-resactions' }, ...actions)));
  root.append(wrap);
  sfx('cheer');
}

const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const TROPHY = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
const MEDAL = { gold: 'gold medal', silver: 'silver medal', bronze: 'bronze medal' } as const;
async function payMe(times: number[], total: number, place?: number): Promise<RaceReply | { error: string }> {
  const token = raceToken ? await raceToken : null;
  raceToken = null;
  if (!token) return { error: bank!.online ? 'no race' : 'offline' };
  return bank!.raceEnd(token, total, times, place, { challenge: watch.done({ place, lead }), little: controls.prefs.littleDriver });
}

/** The computer cars drive (and are put back on the track if they get lost). */
function driveRivals(dt: number) {
  const all = racers();
  for (const r of rivals) {
    if (r.finish !== null) { r.kart.step({ ...NO_INPUT, brake: 0.3 }, dt, sense); continue; }
    const lead = r.laps.best - laps.best;
    r.kart.step(r.drive(sense, dt, all.filter((o) => o !== r).map((o) => o.kart), lead), dt, sense);
    if (r.laps.update(r.kart.spot!.along, raceT) === 'lap' && r.laps.finished) {
      r.finish = raceT;
      if (family) sendEvent('fin', { t: Math.round(raceT * 1000) / 1000, bot: rivals.indexOf(r) });
    }
    const off = r.kart.surface === 'runoff' ? (rivalOff.get(r) ?? 0) + dt : 0;
    rivalOff.set(r, off);
    // Stopped against something for a few seconds, or lost on the grass: back on the track
    const still = r.kart.speed < 0.8 ? (stuck.get(r) ?? 0) + dt : 0;
    stuck.set(r, still);
    if (off > 5 || still > 3) { r.kart.rescue(sense); rivalOff.set(r, 0); stuck.set(r, 0); }
  }
}

// ---- the frame loop
const onFirst = () => { unlockAudio(); if (!engine) engine = startEngine(0.04); };
window.addEventListener('pointerdown', onFirst, { once: true });
window.addEventListener('keydown', onFirst, { once: true });
if (o.pause) onFirst();

const muffleTimer = window.setInterval(() => setMuffle(gamePause.on), 200);

stage.onFrame((dt, t) => {
  cullFar(built.group, camera); built.tick(t);
  input.update();
  if (input.pressed('pause')) { pause(); return; }
  if (input.pressed('c')) rescue();
  const ctl = controls.read();

  if (phase === 'wait') {
    kart.step(NO_INPUT, dt, sense);
    waitT += dt;
    // The other tablet never came: race the computer drivers instead
    if (waitT > 25) raceAlone();
  } else if (phase === 'lights') {
    // (the cup's champion can't help striking a pose)
    if (hello) { if (Math.floor(t / 2.2) !== Math.floor((t - dt) / 2.2)) for (const r of rivals) if (r.champion) rivalViews.get(r)?.wave(); }
    else if (!lightsT) { view.wave(); for (const r of rivals) if (r.champion) rivalViews.get(r)?.wave(); counted = 0; }
    if (!hello) lightsT += dt;
    const n = Math.min(3, Math.floor(lightsT / 0.8) + 1);
    if (hello) { hud.lights(0); built.lights(0); }
    else if (lightsT < 2.4) { hud.lights(n); built.lights(n); if (n !== counted) { counted = n; sfx('beep'); say(COUNT[n - 1]); } }
    else {
      phase = 'racing'; hud.lights(0, true); built.lights(0, true); hud.big('GO!', '#7BC74D'); sfx('go'); say(GO); counted = 0; setTimeout(() => hud.lights(0), 900);
      // The home server starts its clock for this race, to check the finish later
      if (bank) raceToken = bank.raceStart(def.id, layout, carId, mode, cup ? cupToken : undefined);
    }
    kart.step(NO_INPUT, dt, sense);
    for (const r of rivals) r.kart.step(NO_INPUT, dt, sense);
  } else if (phase === 'racing') {
    raceT += dt;
    const little = controls.prefs.littleDriver;
    kart.bumpers = little;
    kart.step(little ? { ...ctl, steer: assist.steer(ctl.steer, kart, sense, dt) } : ctl, dt, sense);
    watch.step(kart, dt);
    driveRivals(dt);
    const ev = laps.update(kart.spot!.along, raceT);
    if (bank && !little && !called && watch.sure) { called = true; hud.big('Star challenge done!', '#FFD84D'); sfx('sparkle'); }
    if (ev === 'lap') {
      watch.lap();
      if (laps.finished) lead = ChallengeWatch.lead(laps.best, [...rivals.map((r) => r.laps.best), ...[...famRacers.values()].map((r) => r.best)], raceT);
      if (laps.finished && family) {
        me.finish = raceT; phase = 'done';
        const total = laps.lapTimes.reduce((a, b) => a + b, 0);
        sendEvent('fin', { t: Math.round(total * 1000) / 1000 });
        hud.big('Finish!', '#FFD84D');
        // Wait (a moment at most) for the home server to say which place that was
        const ask = performance.now();
        const wait = () => { if (myPlace || performance.now() - ask > 2500) results(); else setTimeout(wait, 100); };
        wait();
      } else if (laps.finished) { me.finish = raceT; phase = 'done'; hud.big(mode === 'trial' ? 'Finish!' : standings(racers()).indexOf(me) === 0 ? 'You won!' : 'Finish!', '#FFD84D'); results(); }
      else {
        hud.big(laps.lap === def.laps ? 'Final lap!' : `Lap ${laps.lap}`, laps.lap === def.laps ? '#FFD84D' : '#fff'); sfx('checkpoint');
        // Last lap: a quick call, then the song comes back up a key
        if (laps.lap === def.laps && def.laps > 1) { setLastLap(true); jingle('lastlap', raceSong); say(LAST_LAP); }
      }
    }
    // Stuck, lost or facing the wrong way: offer the "back on track" button
    stuckT = ctl.go > 0 && kart.speed < 1.2 ? stuckT + dt : Math.max(0, stuckT - dt);
    offT = kart.surface === 'runoff' ? offT + dt : 0;
    // (a Little Driver is just put back, with a cheery word)
    if (little) { hud.help(false); if (stuckT > 2 || kart.wrongT > 2) { rescue(); hud.big('Back on track!', '#7BC74D'); say('Back on track!'); } }
    else hud.help(stuckT > 2.5 || offT > 6 || kart.wrongT > 4);
  } else {
    raceT += dt;
    kart.step({ ...NO_INPUT, brake: 0.4 }, dt, sense);
    driveRivals(dt);
  }
  // Cars bump each other
  const all = racers();
  // (in a family race only the tablet that asked runs the computer drivers, so they pass through your car, as the family's do)
  for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) { if (family && (all[a] === me || all[b] === me)) continue; const hit = Kart.bump(all[a].kart, all[b].kart); if (hit > 4 && (all[a] === me || all[b] === me)) sfx('boing'); }
  for (const r of rivals) rivalViews.get(r)!.sync(r.kart, dt, t, fx);
  // The crew hops and waves when you are near
  crew.forEach((c, i) => { const near = Math.hypot(kart.x - c.at.x, kart.z - c.at.z) < 70; c.f.visible = near || Math.hypot(camera.position.x - c.at.x, camera.position.z - c.at.z) < 160; if (c.f.visible) { sayHello(c.f, t + i, near); c.f.position.y = c.at.y + (near ? Math.abs(Math.sin(t * 5 + i)) * 0.4 : 0); } });
  const ev = kart.events;
  if (ev.bump > 4 || ev.cushion) sfx('boing');
  if (ev.boostStart) sfx('nitro');
  if (ev.bump > 4 || ev.boostStart) controls.buzz();
  if (ev.driftLevel) sfx('whoosh');
  hud.wrongWay(kart.wrongT > 1.2 && phase === 'racing' && !kart.bumpers);
  hud.show({ little: controls.prefs.littleDriver, lap: laps.lap, laps: def.laps, time: phase === 'lights' || phase === 'wait' ? 0 : me.finish ?? raceT, best: best || undefined, ...(mode === 'trial' ? {} : family ? { place: familyPlace(), of: familyOthers().length + 1 } : { place: standings(racers()).indexOf(me) + 1, of: rivals.length + 1 }) });
  if (family) {
    sendPos({ x: kart.x, y: kart.y, z: kart.z, h: kart.h, s: Math.min(1, Math.abs(kart.vf) / kart.hd.top), p: Math.round(laps.best) });
    famView?.update(dt, t);
    // The tablet that asked tells the others where the computer drivers are, ten times a second
    botT += dt;
    if (host && rivals.length && botT > 0.1) {
      botT = 0;
      for (let b = 0; b < rivals.length; b += 2) {
        const d: Record<string, number> = { b };
        for (let k = 0; k < 2 && b + k < rivals.length; k++) { const r = rivals[b + k]; d[`x${k}`] = r.kart.x; d[`y${k}`] = r.kart.y; d[`z${k}`] = r.kart.z; d[`h${k}`] = r.kart.h; d[`p${k}`] = Math.round(r.laps.best); }
        sendEvent('bot', d);
      }
    }
    const kb = Math.min(1, dt * 10);
    for (const b of bots) {
      if (!b.seen) continue;
      b.at.lerp(b.to, kb);
      let dh = b.toH - b.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); b.h += dh * kb;
      b.g.position.copy(b.at); b.g.rotation.y = b.h;
    }
  }
  controls.setMeter(kart.meter, kart.boosting);
  engine?.set(Math.min(1, Math.abs(kart.vf) / kart.hd.top), kart.boosting);

  view.sync(kart, dt, t, fx);
  fx.update(dt);
  cam.update(kart, dt);
  sun.position.set(kart.x + 40, kart.y + 80, kart.z + 30); sun.target.position.set(kart.x, kart.y, kart.z);
  weatherBox.position.set(kart.x, kart.y, kart.z);
  rainFx?.update(dt);
  kart.wind = phase === 'racing' ? wx.gust(t) : 0;
  if (wx.update(dt, t, kart, rivals.map((r) => r.kart)) ) { sfx('splash'); watch.puddle(); }
});

stage.start();
// For the browser tests
const w = window as unknown as { __ready?: boolean; __drive?: unknown };
requestAnimationFrame(() => requestAnimationFrame(() => { w.__ready = true; }));
w.__drive = { scene, bank, crew: built.crew, get watch() { return watch; }, mode, track: def.id, weather, puddles: wx.puddles, get rivals() { return rivals; }, get place() { return family ? familyPlace() : standings(racers()).indexOf(me) + 1; }, get family() { return family ? { phase, others: [...famRacers.values()].map((r) => ({ name: r.peer.name, car: r.car, best: r.best, finish: r.finish, place: r.place })), bots: host ? rivals.map((r) => r.name) : bots.map((b) => ({ name: b.name, seen: b.seen, place: b.place })), myPlace } : null; }, prize: topPrize(def.id, layout), get kart() { return kart; }, get laps() { return laps; }, get phase() { return phase; }, sense, controls, tracks: TRACKS.map((x) => x.id) };

return () => {
  window.removeEventListener('pointerdown', onFirst);
  window.removeEventListener('keydown', onFirst);
  engine?.stop();
  wx.dispose();
  clearInterval(muffleTimer); setMuffle(false);
  setGamePaused(false);
  controls.dispose();
  helloCard?.(); left = true;
  famView?.dispose(); offPos?.(); offRoster?.(); offEv?.();
  if (room) leavePlace(roomPlace);
  stage.dispose();
  root.remove();
  w.__ready = false;
  delete w.__drive;
};
}
