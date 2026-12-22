/**
 * Turbo Town free roam (test page): drive your car round the town, into the
 * Showroom, Garage, Paint & Style, Cups Hall, Race Club and Launch Pad, and
 * out along the roads to each circuit's gate to race there.
 * Coins, cars, upgrades and paint live in your wallet on the home server
 * (economy/bank.ts): choose a free starter car, win coins racing, then buy
 * cars and upgrades. Who's playing is the Brick Town player on this tablet.
 * openTown() builds it in a container and returns a function that takes it
 * all down again. Brick Town runs it as a game (townGame.ts); the test page
 * /turbo-town.html runs it on its own (townPage.ts).
 */
import * as THREE from 'three';
import '../../../ui/styles.css';
import { createStage, setGamePaused } from '../../../core/engine';
import { input } from '../../../core/input';
import { sfx, startEngine, unlockAudio, type Engine } from '../../../core/audio';
import { button, h, iconEl, toast } from '../../../ui/dom';
import { choosePlayer } from '../../../core/profiles';
import { activePlayer, getSave } from '../../../core/state';
import type { AnimalId } from '../../../core/types';
import { peersInScene } from '../../../core/peers3d';
import { here, joinPlace, leavePlace, onEvent, sendEvent, sendPos, type Peer } from '../../../core/together';
import { avatarIcon } from '../../../ui/avatarIcon';
import { openPauseMenu, type MenuExtra } from '../../../ui/pauseMenu';
import { FINE, VEHICLES, driverFor, roadCar, type Stats } from '../art/vehicles';
import { TT, drawSignPic, type SignPic } from '../art/kit';
import { jingle, playSong, setLastLap, setMuffle } from '../audio/player';
import { gamePause } from '../../../core/engine';
import { buildTown, SIGN } from '../art/townModel';
import { cullFar } from '../art/trackModel';
import { artForCrew, artForStory } from '../art/toys';
import { TRACKS, lengths, type Layout, type TrackDef, type Weather } from '../world/tracks';
import { DRIVE_IN, PLACES, type DriveIn, type PlaceId } from '../world/town';
import { startPractice, type Practice } from './practice';
import { TownWay } from './nextPlace';
import { nextGoal, type Goal } from './nextGoal';
import { openLicence } from './licence';
import { wayArrow } from '../art/wayArrow';
import { WORLD, WorldSense, areaName, padAt, type Pad } from '../world/worldMap';
import { handlingFor } from '../race/handling';
import { Kart } from '../race/kart';
import { ChaseCam, KartView, Particles, WAVE_S } from '../race/kartView';
import { createDriveControls } from '../race/driveControls';
import { steeringRows } from '../race/driveSettings';
import { carThumb, trackThumb } from '../race/thumbs';
import { fmtTime } from '../race/raceHud';
import type { HubLink } from '../hubLink';
import { castThumb, vanThumb } from '../race/thumbs';
import { startChase, DOUGHNUT, type ChaseShow } from './chaseView';
import { startParty, type Party } from './party';
import { lightFigure, sayHello } from '../art/characters';
import { crewed, townBeat } from '../story/beats';
import { CAST, PAWS } from '../story/cast';
import { sayAs, tell } from '../story/card';
import { createTownHud } from './townHud';
import { cardLine, hush, say, speaker, type Spoken } from '../ui/say';
import { ONE_CAR, PART_PICTURE, coinPile, coinRow, roadPicture, starRow } from '../ui/pictures';
import { Bank, allDrivers, currentDriver } from '../economy/bank';
import { CAR_PRICES, CAR_STATS, CHASES, CUPS, chaseDone, chaseOpen, cupById, starsOn, medalTargets, MAX_LEVEL, PARTS, topPrize, upgradeCost, type Part } from '../economy/rules';

/** Which race to go to from a gate or the Cups Hall. */
export interface RaceParams {
  track: string; layout: Layout; car: string; mode: 'trial' | 'race' | 'cup'; cup?: string; ct?: string; weather?: Weather;
  /** A family race: the room both tablets meet in, and whether this tablet asked (it starts the lights). */
  room?: string; host?: boolean;
}
export interface TownOptions {
  /** Start outside this circuit's gate (coming back from a race there). */
  at?: string | null;
  onRace(p: RaceParams): void;
  /** Tells Brick Town about new cars (only when played from there). */
  hub?: HubLink;
  /** Leave Turbo Town. */
  onExit(): void;
  /** In Brick Town: open the game's shared pause card with these extra buttons. */
  pause?: (extras: MenuExtra[]) => void;
}

export function openTown(container: HTMLElement, o: TownOptions): () => void {
const root = h('div', { class: 'tt-scene', style: 'position:absolute;inset:0' });
container.append(root);
const stage = createStage(root, { sky: TT.sky, fov: 60, action: true, saverFps: 30, bake: false });
const { scene, camera, sun } = stage;
camera.near = 0.3; camera.far = 1800; camera.updateProjectionMatrix();
scene.fog = new THREE.Fog(TT.sky, 160, 760);
sun.shadow.camera.left = -34; sun.shadow.camera.right = 34; sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
sun.shadow.camera.far = 180; sun.shadow.camera.updateProjectionMatrix();
scene.add(sun.target);

const town = buildTown();
void artForStory();
scene.add(town.group);
const sense = new WorldSense();
const fx = new Particles();
scene.add(fx.group);

// Who's playing, and their wallet (a stand-in until one is chosen)
let bank = new Bank(currentDriver() ?? { id: 'nobody', name: '' });
/** The car on screen: yours, or a Zoomer to look round in before you choose. */
const carNow = () => bank.car ?? 'zoomer';
let kart!: Kart, view: KartView, cam: ChaseCam;
let shown = '';
function makeCar() {
  const v = VEHICLES.find((x) => x.id === carNow()) ?? VEHICLES[0];
  const paint = bank.paintOf(v.id), tune = bank.tuneOf(v.id);
  const me = activePlayer();
  const key = JSON.stringify([v.id, paint, tune, me?.animal]);
  if (key === shown) return;
  shown = key;
  const keep = view ? { x: kart.x, z: kart.z, h: kart.h } : null;
  if (view) { scene.remove(view.root); view.dispose(); }
  kart = new Kart(v.stats, tune);
  view = new KartView(roadCar(v.id, paint.c1, paint.c2, me ? driverFor(me, v.id, paint, true) : undefined, FINE.mine()), '#B9AE9A');
  scene.add(view.root);
  if (cam) cam.setSize(view.size); else cam = new ChaseCam(camera, view.size);
  if (keep) kart.place(keep.x, keep.z, keep.h, sense);
}
makeCar();

// Start by the fountain facing north up the avenue, or outside the gate you came back from
function spawn() {
  const at = o.at;
  const gate = at ? WORLD.pads.find((p) => p.kind === 'gate' && p.id === at) : null;
  if (gate) {
    // Facing back towards town, a little way down the road
    kart.place(gate.x - Math.sin(gate.h) * 16, gate.z - Math.cos(gate.h) * 16, gate.h + Math.PI, sense);
  } else kart.place(0, 34, Math.PI, sense);
  cam.snap(kart);
}
spawn();

const controls = createDriveControls(root);
const hud = createTownHud(root, { onPause: () => pause(), onBook: () => licence(), onGoal: () => { if (!cardOpen && goal) { sfx('pop'); say(goal.say); toast(root, goal.words, 'star', 2200); } } });

// Playing together: the family's other cars driving round town with you
const peers = peersInScene(scene, {
  tagY: 2.8,
  tagScale: 1.3,
  build: (p) => {
    const g = roadCar('zoomer', p.colour, '#FFFFFF', driverFor({ animal: p.animal as AnimalId, colour: p.colour }, 'zoomer', { c1: p.colour, c2: '#FFFFFF' }), FINE.others());
    return { group: g };
  },
  onArrive: (p) => { sfx('pop'); toast(root, `${p.name} is driving in Turbo Town!`, 'helper', 2600); },
});
let seenAs = '';
function beSeen() {
  const me = activePlayer();
  if (!me) return;
  const key = me.id + me.name + me.animal + me.colour;
  if (key !== seenAs) { seenAs = key; joinPlace('turbo:town', me); }
}
hud.setCoins(bank.wallet.coins);

// ---- cards
let onPad: string | null = padAt(kart.x, kart.z)?.id ?? null;
let cardOpen = false;

/** A Little Driver plays by pictures and sound: every card speaks, and shows no small print. */
const little = () => controls.prefs.littleDriver;
/** Set while a card is only being drawn again, so it doesn't introduce itself twice. */
let quietly = false;
/** A small message; a Little Driver hears it too (after any card it closes). */
function note(text: string, icon: Parameters<typeof toast>[2], ms: number) {
  toast(root, text, icon, ms);
  if (little()) setTimeout(() => say(text), 0);
}

function card(title: string, sub: string, pic: HTMLElement | null, body: HTMLElement[], actions: HTMLElement[] = [], withBack = true, spoken: Spoken = cardLine(title, sub)): () => void {
  setGamePaused(true); cardOpen = true;
  const wrap = h('div', { class: 'panel tt-place', role: 'dialog', 'aria-label': title });
  const close = () => { wrap.remove(); hush(); setGamePaused(false); input.reset(); cardOpen = false; };
  const back = button({ icon: 'back', label: 'Back to driving', colour: actions.length ? 'blue' : 'green', big: actions.length === 0, onClick: close });
  wrap.append(h('div', { class: `card tt-card ${little() ? 'little' : ''}` }, h('div', { class: 'head' }, ...(pic ? [pic] : []), h('div', { class: 'words' }, h('h2', {}, title), h('p', { class: 'sub' }, sub)), speaker(spoken)), ...body, ...(actions.length || withBack ? [h('div', { class: 'actions' }, ...actions, ...(withBack ? [back] : []))] : [])));
  root.append(wrap);
  if (withBack) (back as HTMLElement).focus({ preventScroll: true });
  if (little() && !quietly) say(typeof spoken === 'function' ? spoken() : spoken);
  return close;
}

const STAT_ROWS: [keyof Stats, string, string][] = [['speed', 'Speed', '#E5484D'], ['accel', 'Pull away', '#F5A524'], ['handling', 'Turning', '#3BA7E8'], ['grip', 'Grip', '#2EC4B6'], ['offroad', 'Off-road', '#7BC74D'], ['weight', 'Weight', '#8B5CF6']];
const statBars = (s: Stats) => h('div', { class: 'tt-stats' }, ...STAT_ROWS.map(([k, label, col]) => h('div', { class: 'tt-stat', style: `--c:${col}` }, h('span', {}, label), h('i', {}, ...[1, 2, 3, 4, 5].map((n) => h('b', { class: n <= s[k] ? 'on' : '' }))))));
const img = (src: string) => h('img', { src, alt: '' });
const placePic = (id: PlaceId) => {
  // The same picture as the building's sign, on the building's colour
  const p = PLACES.find((x) => x.id === id)!; const sign = SIGN[id];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  x.fillStyle = sign?.bg ?? p.colour; x.beginPath(); x.roundRect(0, 0, 128, 128, 28); x.fill();
  if (sign) drawSignPic(x, sign.pic); else { x.fillStyle = p.roof; x.fillRect(14, 24, 100, 18); x.fillStyle = '#FFF4DC'; x.fillRect(40, 64, 48, 46); }
  return c;
};

const coinLine = () => h('div', { class: 'tt-wallet' }, iconEl('coin'), h('b', {}, bank.wallet.coins.toLocaleString('en-GB')), h('span', {}, 'coins to spend'));

/** Ask the home server to do something with the wallet; says why not if it can't. */
async function doAct(o: Parameters<Bank['act']>[0], done?: string): Promise<boolean> {
  const err = await bank.act(o);
  if (err === 'offline') { sfx('bonk'); note('Lost touch with the home computer. Try again in a moment.', 'grownups', 2600); return false; }
  if (err) { sfx('bonk'); note(err, 'cross', 2200); return false; }
  if (done) { sfx('coin'); note(done, 'star', 1800); }
  return true;
}

/** Start a cup with the home server, then off to its first circuit. */
async function startCup(id: string) {
  if (!bank.wallet.starter) { document.querySelector('.tt-place')?.remove(); setGamePaused(false); cardOpen = false; starterCard(); return; }
  const tok = await bank.cupStart(id);
  if (!tok) { sfx('bonk'); note(bank.online ? 'That cup cannot start right now.' : 'Lost touch with the home computer. Try again in a moment.', 'grownups', 2600); return; }
  const c = CUPS.find((x) => x.id === id)!;
  sfx('go');
  o.onRace({ track: c.tracks[0], layout: 'standard', car: carNow(), mode: 'cup', cup: c.id, ct: tok });
}

/** First visit: choose any car to keep, free, with a small engine to start. */
function starterCard() {
  if (cardOpen) return;
  let pick = 'zoomer';
  const preview = img(carThumb(stage.renderer, pick)); preview.className = 'tt-preview';
  const name = h('b', {}, '');
  const bars = h('div', { class: 'tt-starterstats' });
  const show = () => {
    const v = VEHICLES.find((x) => x.id === pick)!;
    (preview as HTMLImageElement).src = carThumb(stage.renderer, v.id);
    name.textContent = `${v.name}: ${v.blurb}`;
    if (!little()) bars.replaceChildren(statBars(v.stats));
    grid.querySelectorAll('.tt-car').forEach((x) => { const on = x.getAttribute('data-car') === pick; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    yes.lastChild!.textContent = `Choose ${v.name}`; yes.setAttribute('aria-label', `Choose ${v.name}`);
  };
  const grid = h('div', { class: 'tt-cars' });
  for (const v of VEHICLES) {
    const b = h('button', { class: 'btn white tt-car', type: 'button', 'aria-label': v.name, 'data-car': v.id }, img(carThumb(stage.renderer, v.id)), h('span', {}, v.name));
    b.addEventListener('click', () => { pick = v.id; sfx('pop'); show(); if (little()) say(`${v.name}. ${v.blurb}`); });
    grid.append(b);
  }
  const yes = button({ icon: 'tick', label: 'Choose', colour: 'orange', big: true, onClick: () => {
    void doAct({ op: 'starter', car: pick }, 'Your first car! Win races to upgrade it.').then((ok) => { if (ok) { o.hub?.carChosen(); close(); makeCar(); } });
  } });
  const top = h('div', { class: 'tt-starter' }, preview, h('div', {}, name, bars, yes));
  const close = card('Choose your first car', 'Any car you like, free! It starts with a small engine. Win races for coins and upgrade it in the Garage.', null, [top, grid], [], false,
    little() ? 'Choose your first car! Tap a car to hear about it. Then press the orange button.' : undefined);
  show();
}

// ---- the next good thing to do, and the Licence book
let goal: Goal | null = null;
/** What to do next, as a picture: the circuit with a star, or the place with its own badge. */
function showGoal() {
  goal = bank.wallet.starter ? nextGoal(bank.wallet) : null;
  if (!goal) { hud.setGoal(null); return; }
  const g = goal, t = TRACKS.find((x) => x.id === g.track);
  const pic = t ? trackThumb(t, g.layout ?? 'standard', 96) : g.car ? img(carThumb(stage.renderer, g.car)) : g.kind === 'chase' ? img(vanThumb(stage.renderer)) : placePic(g.pad as PlaceId);
  hud.setGoal(h('span', { class: 'pic' }, pic, iconEl(g.kind === 'race' ? 'play' : g.kind === 'star' ? 'star' : g.kind === 'cup' ? 'trophy' : 'coin')), g.words);
}
function licence() {
  if (cardOpen || document.querySelector('.pause-sheet, .panel')) return;
  openLicence({ card, wallet: bank.wallet, driver: bank.driver.name, little: little(), carPic: img(carThumb(stage.renderer, carNow())), portrait: (who) => castThumb(stage.renderer, who) });
}

/** Open a place's card again after something in it changed, without the welcome. */
function redraw(id: DriveIn) { quietly = true; openPlace(id); quietly = false; }
function openPlace(id: DriveIn) {
  const p = PLACES.find((x) => x.id === id)!;
  if (!bank.wallet.starter && (id === 'showroom' || id === 'garage' || id === 'paint' || id === 'practice' || id === 'police')) { starterCard(); return; }
  if (id === 'showroom') {
    let close = () => {};
    const tiles = VEHICLES.map((v) => {
      const owned = bank.owns(v.id), price = CAR_PRICES[v.id], afford = bank.wallet.coins >= price;
      const buy = owned ? h('span', { class: 'tt-owned' }, iconEl('tick'), 'Yours')
        : button({ icon: 'coin', label: `Buy ${price.toLocaleString('en-GB')}`, colour: afford ? 'orange' : 'white', onClick: () => {
          if (!afford) { sfx('bonk'); note(`${(price - bank.wallet.coins).toLocaleString('en-GB')} more coins to go. Win races to earn them!`, 'coin', 2400); return; }
          void doAct({ op: 'buy', car: v.id }, `The ${v.name} is yours!`).then((ok) => { if (ok) { o.hub?.carChosen(); close(); redraw('showroom'); } });
        } });
      if (little()) {
        // Tap the car to hear about it; the row of coins shows how close it is
        const face = h('button', { class: 'tt-hearcar', type: 'button', 'aria-label': `Hear about ${v.name}` }, img(carThumb(stage.renderer, v.id)), h('span', { class: 'name' }, v.name));
        face.addEventListener('click', () => { sfx('pop'); say(`${v.name}. ${v.blurb}`); });
        if (!owned) { buy.lastChild!.remove(); buy.prepend(coinPile(price)); buy.setAttribute('aria-label', `Buy ${v.name}`); }
        return h('div', { class: `tt-shopcar ${owned ? 'mine' : ''}` }, face, ...(owned || afford ? [buy] : [h('span', { class: 'tt-saving' }, coinPile(price), coinRow(bank.wallet.coins, price))]));
      }
      if (!owned && !afford) buy.classList.add('dim');
      return h('div', { class: `tt-shopcar ${owned ? 'mine' : ''}` }, img(carThumb(stage.renderer, v.id)), h('span', { class: 'name' }, v.name), statBars(v.stats), buy);
    });
    close = card(p.name, 'Every car in Turbo Town. New cars come with their stock engine, tyres and steering.', placePic(id), [
      ...(little() ? [] : [coinLine()]), h('div', { class: 'tt-shop' }, ...tiles),
    ], [], true, little() ? 'Here are all the cars! Tap a car to hear about it. Win races to fill up the coins.' : undefined);
  } else if (id === 'garage') {
    let close = () => {};
    const cur = VEHICLES.find((v) => v.id === carNow())!;
    const tune = bank.tuneOf(cur.id);
    const PART_TEXT: Record<Part, [string, string, string]> = {
      engine: ['Engine', 'Faster top speed and pull away', '#E5484D'],
      tyres: ['Tyres', 'More grip in the corners', '#2EC4B6'],
      steering: ['Steering', 'Turns more sharply', '#3BA7E8'],
    };
    const rows = PARTS.map((part) => {
      const lv = tune[part], cost = upgradeCost(lv);
      const [label, help, col] = PART_TEXT[part];
      const pips = h('i', { class: 'tt-pips', 'aria-label': `${label} level ${lv} of ${MAX_LEVEL}` }, ...Array.from({ length: MAX_LEVEL }, (_, n) => h('b', { class: n < lv ? 'on' : '' })));
      const act = cost === null ? h('span', { class: 'tt-owned' }, iconEl('star'), 'Top level')
        : button({ icon: 'plus', label: `${cost}`, colour: bank.wallet.coins >= cost ? 'green' : 'white', onClick: () => {
          if (bank.wallet.coins < cost) { sfx('bonk'); note(`${cost - bank.wallet.coins} more coins to go. Win races to earn them!`, 'coin', 2400); return; }
          void doAct({ op: 'upgrade', car: cur.id, part }, `${label} upgraded!`).then((ok) => { if (ok) { close(); redraw('garage'); } });
        } });
      if (cost !== null) act.setAttribute('aria-label', `Upgrade ${label} for ${cost} coins`);
      if (little()) {
        const hear = h('button', { class: 'tt-hearpart', type: 'button', 'aria-label': `Hear about the ${label.toLowerCase()}`, html: PART_PICTURE[part] });
        hear.addEventListener('click', () => { sfx('pop'); say(`${label}. ${help}.`); });
        const ready = cost !== null && bank.wallet.coins >= cost;
        if (ready) { act.lastChild!.remove(); act.append(coinPile(cost)); }
        return h('div', { class: 'tt-part', style: `--c:${col}` }, hear, pips, cost === null || ready ? act : coinRow(bank.wallet.coins, cost, 5));
      }
      return h('div', { class: 'tt-part', style: `--c:${col}` }, h('div', {}, h('b', {}, label), h('small', {}, help)), pips, act);
    });
    const hd = handlingFor(cur.stats, tune);
    const mine = VEHICLES.filter((v) => bank.owns(v.id));
    const grid = h('div', { class: 'tt-cars' });
    for (const v of mine) {
      const b = h('button', { class: `btn white tt-car ${v.id === cur.id ? 'on' : ''}`, type: 'button', 'aria-label': `Drive the ${v.name}`, 'aria-pressed': String(v.id === cur.id) }, img(carThumb(stage.renderer, v.id, bank.paintOf(v.id).c1, bank.paintOf(v.id).c2)), h('span', {}, v.name));
      b.addEventListener('click', () => { if (v.id === cur.id) return; void doAct({ op: 'drive', car: v.id }).then((ok) => { if (ok) { sfx('gear'); close(); redraw('garage'); if (little()) say(`${v.name}!`); } }); });
      grid.append(b);
    }
    const preview = img(carThumb(stage.renderer, cur.id, bank.paintOf(cur.id).c1, bank.paintOf(cur.id).c2)); preview.className = 'tt-preview';
    close = card(p.name, 'Upgrade your car with your winnings.', placePic(id), [
      ...(little() ? [preview] : [coinLine(), preview, h('b', {}, `${cur.name}: top speed ${Math.round(hd.top * 3.6)} km/h`)]), h('div', { class: 'tt-parts' }, ...rows),
      ...(mine.length > 1 ? [h('b', {}, 'Your cars'), grid] : [h('p', { class: 'sub' }, 'Buy more cars in the Showroom.')]),
    ], [], true, little() ? `This is the Garage. Make your ${cur.name} even better! A green button means you have enough coins.` : undefined);
  } else if (id === 'paint') {
    const cur = VEHICLES.find((v) => v.id === carNow())!;
    const paint = { ...bank.paintOf(cur.id) };
    const preview = img(carThumb(stage.renderer, cur.id, paint.c1, paint.c2)); preview.className = 'tt-preview';
    const COLOURS: [string, string][] = [['red', TT.red], ['orange', TT.orange], ['yellow', TT.yellow], ['green', TT.lime], ['teal', TT.teal], ['sky blue', TT.sky], ['blue', TT.blue], ['purple', TT.purple], ['pink', TT.pink], ['white', '#FFFFFF'], ['navy', '#2F3B52'], ['mint', '#9EE6C9']];
    // A car keeps the exact paint it was given, even from before these twelve: the nearest one shows as chosen
    const nearest = (hex: string) => { const n = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), a = n(hex), far = (x: string) => n(x).reduce((t, v, i) => t + (v - a[i]) ** 2, 0); return COLOURS.reduce((b, c) => (far(c[1]) < far(b[1]) ? c : b))[1]; };
    const row = (which: 'c1' | 'c2', label: string) => {
      const sw = h('div', { class: 'tt-swatches', role: 'group', 'aria-label': label });
      const chosen = nearest(paint[which] ?? cur.colours[which === 'c1' ? 0 : 1]);
      for (const [name, col] of COLOURS) {
        const b = h('button', { class: 'tt-swatch', type: 'button', style: `background:${col}`, 'aria-label': `${label} ${name}` });
        b.classList.toggle('on', col === chosen);
        b.addEventListener('click', () => {
          paint[which] = col; sfx('pop'); if (little()) say(`${name}!`);
          sw.querySelectorAll('.tt-swatch').forEach((x) => x.classList.toggle('on', x === b));
          (preview as HTMLImageElement).src = carThumb(stage.renderer, cur.id, paint.c1, paint.c2);
          void doAct({ op: 'paint', car: cur.id, [which]: col });
        });
        sw.append(b);
      }
      return h('div', { class: 'tt-settings' }, h('b', {}, label), sw);
    };
    card(p.name, `Paint your ${cur.name}. Painting is free!`, placePic(id), [preview, row('c1', 'Main colour'), row('c2', 'Stripe colour')]);
  } else if (id === 'cups') {
    const rows = TRACKS.map((t) => {
      const bests = (['short', 'standard', 'long'] as const).map((l) => bank.wallet.best[`${t.id}:${l}`] ?? 0).filter((x) => x > 0);
      const best = bests.length ? Math.min(...bests) : 0;
      return h('div', { class: 'tt-best' }, trackThumb(t, 'standard', 128), h('span', {}, t.name), h('b', {}, best ? fmtTime(best) : '-'));
    });
    const cups = CUPS.map((c) => {
      const got = bank.wallet.cups?.[c.id];
      const b = button({ icon: 'trophy', label: `${c.name}`, colour: 'orange', onClick: () => void startCup(c.id) });
      b.setAttribute('aria-label', `Start the ${c.name}`);
      return h('div', { class: `tt-cup ${got ?? ''}` },
        h('div', { class: 'pics' }, ...c.tracks.map((tid) => trackThumb(TRACKS.find((x) => x.id === tid)!, 'standard', 96))),
        ...(got || !little() ? [h('span', { class: 'won' }, got ? `${got[0].toUpperCase()}${got.slice(1)} trophy` : `Up to ${c.prize} coins`)] : []), b, ...familyCupButtons(c.id));
    });
    card(p.name, `Cups are three races in a row against five computer drivers: 10 points for a win. ${bank.wallet.wins ?? 0} win${bank.wallet.wins === 1 ? '' : 's'} so far.`, placePic(id), [
      h('div', { class: 'tt-cups' }, ...cups), ...(little() ? [] : [h('b', {}, 'Your best laps'), h('div', { class: 'tt-bests' }, ...rows)])],
    [button({ icon: 'book', label: 'Licence book', colour: 'white', onClick: () => { closeCards(); licence(); } })], true, little() ? 'This is the Cups Hall! Pick a cup, and race three times to win a trophy.' : undefined);
  } else if (id === 'club') {
    // The family's place: race a cup together with whoever is driving in town
    const fam = here();
    const cups = CUPS.map((c) => h('div', { class: 'tt-cup' },
      h('div', { class: 'pics' }, ...c.tracks.map((tid) => trackThumb(TRACKS.find((x) => x.id === tid)!, 'standard', 96))),
      h('span', { class: 'won' }, c.name), ...familyCupButtons(c.id)));
    card(p.name, fam.length
      ? `Race a cup with ${fam.map((x) => x.name).join(' and ')}: three races in a row, with computer drivers to fill the grid. For one race, drive to any circuit gate.`
      : 'Nobody else is driving in town right now.', placePic(id), fam.length ? [h('div', { class: 'tt-cups' }, ...cups)] : aloneAtTheClub(),
    fam.length ? [] : [button({ icon: 'play', label: 'Race the computer drivers', colour: 'green', big: true, onClick: () => { setGamePaused(false); o.onRace({ track: CUPS[0].tracks[0], layout: 'standard', car: carNow(), mode: 'race' }); } })]);
  } else if (id === 'launchpad') {
    gateCard(TRACKS.find((t) => t.world.gate === 'launchpad')!);
  } else if (id === 'practice') {
    const best = bank.wallet.best.practice, timed = !controls.prefs.littleDriver;
    const close = card(p.name, 'Weave past the cones, one side and then the other. Aim for the glowing spots!', placePic(id),
      timed && best ? [h('div', { class: 'tt-wallet' }, iconEl('medal'), h('b', {}, `Your best: ${fmtTime(best)}`))] : [],
      [button({ icon: 'play', label: timed ? 'Time trial on the cones' : 'Drive round the cones', colour: 'green', big: true, onClick: () => { close(); slalom(); } })]);
  } else if (id === 'police') {
    const done = CHASES.filter((c) => chaseDone(bank.wallet, c.n)).length, open = CHASES.some((c) => chaseOpen(bank.wallet, c.n));
    const tiles = CHASES.map((c, i) => {
      const won = chaseDone(bank.wallet, c.n), ready = chaseOpen(bank.wallet, c.n), best = bank.wallet.chases?.[String(c.n)], cup = c.after ? cupById(c.after) : null;
      const b = ready ? button({ icon: won ? 'again' : 'play', label: won ? 'Again!' : 'Chase!', colour: won ? 'blue' : 'orange', onClick: () => { close(); chase(c.n); } })
        : h('span', { class: 'tt-owned' }, iconEl(cup ? 'trophy' : 'play'), cup ? little() ? cup.name : `After the ${cup.name}` : 'After your first race');
      if (ready) b.setAttribute('aria-label', `${won ? 'Play' : 'Start'} chase ${c.n}${won ? ' again' : ''}`);
      return h('div', { class: `tt-cup tt-chasecard ${won ? 'gold' : ''} ${ready ? '' : 'wait'}` }, img(won ? castThumb(stage.renderer, PAWS[i], 'happy') : vanThumb(stage.renderer)),
        ...(little() ? [] : [h('span', { class: 'won' }, won ? (best ? `Best ${fmtTime(best)}` : `${CAST[PAWS[i]].name} said sorry`) : `${c.prize} coins`)]), b);
    });
    const close = card(p.name, done === 3 ? 'All the doughnuts are safe, and the Sticky Paws are your pit crew now.' : 'The Sticky Paws have taken the doughnuts! Bump their van to win them back.', img(castThumb(stage.renderer, 'hattie')),
      [h('div', { class: 'tt-cups tt-chases' }, ...tiles)], [], true, done === 3 ? 'All the doughnuts are safe! You can chase again, just for fun.' : open ? 'The Sticky Paws have taken the doughnuts! Press an orange button to chase their van.' : 'Hello! I am Chief Hattie. Go and have a race, then come back and help me!');
  } else if (id === 'dots') {
    const back = CHASES.filter((c) => chaseDone(bank.wallet, c.n)).length, chasing = CHASES.some((c) => chaseOpen(bank.wallet, c.n) && !chaseDone(bank.wallet, c.n));
    const words = back === 3 ? 'All my doughnuts are back. Thank you! Have a warm one.' : !bank.wallet.races ? 'Hello! I am baking doughnuts for Cup Week.' : back ? 'You found some of my doughnuts! There are more to find.' : 'My shelves are empty! The Sticky Paws took my doughnuts.';
    // Three trays: one comes back with each chase
    const full = bank.wallet.races ? back : 3;
    const close = card(p.name, words, img(castThumb(stage.renderer, 'dot')), [h('div', { class: 'tt-trays', role: 'img', 'aria-label': `${full} of 3 trays full` }, ...[0, 1, 2].map((n) => h('span', { class: n < full ? 'full' : '' }, ...[0, 1, 2].map(() => h('i', { html: DOUGHNUT })))))],
      chasing ? [button({ icon: 'play', label: 'Help find them', colour: 'orange', big: true, onClick: () => { close(); chase(CHASES.find((c) => chaseOpen(bank.wallet, c.n) && !chaseDone(bank.wallet, c.n))!.n); } })] : [], true, words);
  } else {
    // Every drive-in place has its card above (this line stops the build if one is missing)
    const missing: never = id;
    return missing;
  }
}

/** The family who could race here, faded until they are driving too. */
function aloneAtTheClub(): HTMLElement[] {
  const me = activePlayer(), others = getSave().players.filter((q) => q.id !== me?.id);
  if (!others.length) return [];
  const names = others.map((q) => q.name);
  return [h('div', { class: 'tt-away' }, ...others.map((q) => h('span', {}, h('span', { class: 'tt-face', html: avatarIcon(q.animal, q.colour) }), q.name))),
    h('p', { class: 'sub' }, `When ${names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : names[0]} is driving too, you can race here.`)];
}

// ---- Cup Week: the story, the Sticky Paws chase, the pit crew and the Finale Party
/** Told already this visit, in case the home server could not be asked to remember. */
const told = new Set<string>();
let storyT = 0, telling: (() => void) | null = null, running: ChaseShow | null = null, party: Party | null = null;
/** Tells the next bit of the story, once nothing else is going on. */
function story(dt: number) {
  storyT += dt;
  if (storyT < 1.2 || cardOpen || arriving || practice || running || asking || invite || !bank.wallet.starter || document.querySelector('.pause-sheet, .panel')) return;
  storyT = 0;
  const b = townBeat({ ...bank.wallet, story: [...(bank.wallet.story ?? []), ...told] });
  if (!b) return;
  // Time to drive about before the next bit, for someone who has several waiting
  storyT = -20;
  told.add(b.id);
  setGamePaused(true); cardOpen = true;
  const done = () => {
    telling = null; setGamePaused(false); input.reset(); cardOpen = false;
    void bank.act({ op: 'story', car: carNow(), beat: b.id });
    if (b.then === 'party') { party ??= startParty(scene, sun, fx); kart.place(0, 27, Math.PI, sense); cam.snap(kart); jingle('win', 'cruise'); }
    // The how-to guide comes after the very first hello
    if (b.id === 'welcome' && !localStorage.getItem(guideKey())) guide();
  };
  const n = typeof b.then === 'object' && !chaseDone(bank.wallet, b.then.chase) ? b.then.chase : 0;
  if (b.id === 'crew') void showCrew();
  telling = tell({ root, lines: b.lines, portrait: (who) => castThumb(stage.renderer, who), little: little(), onDone: done, ...(n ? { extra: { label: 'Chase them!', icon: 'play' as const, onClick: () => { done(); chase(n); } } } : {}) });
}
function chase(n: number) {
  running?.stop(); practice?.stop(); practice = null;
  arriving = null; arrow.root.visible = false;
  sfx('go');
  running = startChase({ n, scene, root, sense, fx, little: little(), kart: () => kart, onDone: (time) => {
    running = null; onPad = padAt(kart.x, kart.z)?.id ?? null;
    storyT = -Infinity; // (the story waits for the result card)
    const c = CHASES.find((x) => x.n === n)!, first = !chaseDone(bank.wallet, n), timed = !little(), was = bank.wallet.chases?.[String(n)] ?? 0;
    void bank.act({ op: 'chase', car: carNow(), chase: n, ...(timed ? { time } : {}) }).then((err) => {
      storyT = 0;
      if (err) { note(err === 'offline' ? 'Lost touch with the home computer. Try again in a moment.' : err, 'grownups', 2600); return; }
      if (first) o.hub?.chaseWon(timed ? time : undefined);
      else if (timed) o.hub?.chaseTime(time);
      jingle('win', 'cruise');
      const paw = PAWS[n - 1], pic = img(castThumb(stage.renderer, paw, 'happy')); pic.className = 'tt-sticker';
      const best = timed && (!was || time < was);
      const close = card('You caught them!', first ? `The doughnuts are safe. ${CAST[paw].name} is a sticker in your Licence book.` : 'The doughnuts are safe again!', null, [h('div', { class: 'tt-chasewon' }, pic, h('div', {},
        ...(first ? [h('div', { class: 'tt-wallet' }, iconEl('coin'), h('b', {}, `+${c.prize}`))] : []),
        ...(timed ? [h('div', { class: 'tt-wallet' }, iconEl('medal'), h('b', {}, `Time ${fmtTime(time)}`), h('span', {}, best && was ? 'New best!' : `Best ${fmtTime(best ? time : was)}`))] : [])))],
      [button({ icon: 'again', label: 'Again!', colour: 'orange', onClick: () => { close(); chase(n); } })], true, first ? 'You caught them! The doughnuts are safe, and you won a sticker!' : 'You caught them again! Hooray!');
    });
  } });
  cam.snap(kart); input.reset();
  onPad = padAt(kart.x, kart.z)?.id ?? null;
  if (little()) sayAs('hattie', 'Follow that van! Bump it to get the doughnuts back.');
  else toast(root, 'Bump the purple van!', 'star', 2400);
}
function stopChase() { running?.stop(); running = null; input.reset(); }
/** Your pit crew waits outside the Garage and waves when you come by. */
let crew: THREE.Group[] = [], calling = false;
async function showCrew() {
  if (crew.length || calling) return;
  calling = true;
  await artForCrew();
  if (gone) return;
  const door = WORLD.pads.find((x) => x.id === 'garage')!;
  crew = PAWS.map((who, i) => { const f = lightFigure(who, true); f.position.set(door.x - 9.5 - i * 1.9, 0, door.z - 1); f.rotation.y = 0.5; f.scale.setScalar(1.2); scene.add(f); return f; });
}

let practice: Practice | null = null;
function slalom() {
  practice?.stop();
  const timed = !controls.prefs.littleDriver;
  practice = startPractice({ scene, root, sense, timed, kart: () => kart, onDone: (r) => {
    practice = null;
    const was = bank.wallet.best.practice, isBest = timed && (!was || r.time < was);
    if (timed) void bank.act({ op: 'practice', car: carNow(), time: r.time });
    view.wave(); sfx('checkpoint'); jingle(isBest && was ? 'win' : 'finish', 'cruise');
    const close = card(isBest && was ? 'A new best!' : 'You did it!', timed ? (r.misses ? `${r.misses} ${r.misses === 1 ? 'cone' : 'cones'} on the wrong side: 2 seconds added for each.` : 'Every cone on the right side!') : 'What brilliant driving!', placePic('practice'),
      timed ? [h('div', { class: 'tt-wallet' }, iconEl('medal'), h('b', {}, `Time ${fmtTime(r.time)}`), h('span', {}, `Best ${fmtTime(isBest ? r.time : was)}`))] : [],
      [button({ icon: 'again', label: 'Again!', colour: 'green', big: true, onClick: () => { close(); slalom(); } })]);
  } });
  cam.snap(kart); input.reset();
  onPad = padAt(kart.x, kart.z)?.id ?? null;
}

/** Weather names for the weather buttons. */
const WEATHER_WORD: Record<Weather, string> = { sun: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', heavyrain: 'Storm', fog: 'Fog', wind: 'Windy', snow: 'Snow', night: 'Night', evening: 'Evening', space: 'Space' };

const WEATHER_ICON: Record<Weather, string> = {
  sun: '<circle cx="32" cy="32" r="12" fill="#FFD84D"/><g stroke="#F5A524" stroke-width="5" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6"/></g>',
  cloudy: '<path d="M18 46a10 10 0 0 1 2-20 14 14 0 0 1 27 4 8 8 0 0 1-1 16z" fill="#CBD5E1"/>',
  rain: '<path d="M18 36a10 10 0 0 1 2-20 14 14 0 0 1 27 4 8 8 0 0 1-1 16z" fill="#94A3B8"/><path d="M22 44l-3 8M34 44l-3 8M46 44l-3 8" stroke="#3BA7E8" stroke-width="4" stroke-linecap="round"/>',
  heavyrain: '<path d="M18 34a10 10 0 0 1 2-20 14 14 0 0 1 27 4 8 8 0 0 1-1 16z" fill="#94A3B8"/><path d="M18 40l-4 12M28 40l-4 12M38 40l-4 12M48 40l-4 12" stroke="#3BA7E8" stroke-width="4" stroke-linecap="round"/>',
  fog: '<path d="M10 22h44M6 32h52M12 42h40" stroke="#CBD5E1" stroke-width="6" stroke-linecap="round"/>',
  wind: '<path d="M8 24h30a7 7 0 1 0-7-7M8 34h42a7 7 0 1 1-7 7M8 44h22" fill="none" stroke="#7DD3FC" stroke-width="5" stroke-linecap="round"/>',
  snow: '<g stroke="#7DD3FC" stroke-width="4" stroke-linecap="round"><path d="M32 10v44M13 21l38 22M51 21L13 43"/></g>',
  night: '<path d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z" fill="#FFD84D"/>',
  evening: '<path d="M8 44h48" stroke="#F5A524" stroke-width="5" stroke-linecap="round"/><path d="M16 42a16 16 0 0 1 32 0z" fill="#F5A524"/><path d="M32 12v8M14 22l5 5M50 22l-5 5" stroke="#F5A524" stroke-width="4" stroke-linecap="round"/><path d="M14 52h36" stroke="#F2729B" stroke-width="4" stroke-linecap="round"/>',
  space: '<circle cx="30" cy="34" r="14" fill="#8B5CF6"/><ellipse cx="30" cy="34" rx="24" ry="6" fill="none" stroke="#FFD84D" stroke-width="3"/><circle cx="52" cy="12" r="3" fill="#fff"/><circle cx="10" cy="14" r="2" fill="#fff"/>',
};

/** The gate for a Little Driver: a picture of the track, one big button, and no numbers. */
function littleGate(t: TrackDef) {
  let layout: Layout = 'standard', weather: Weather = t.weather[0];
  const pic = trackThumb(t, layout, 256); pic.className = 'tt-bigtrack';
  const won = h('div', { class: 'tt-trackcol' }, pic, starRow(starsOn(bank.wallet, t.id, layout)));
  const pick = <T extends string>(label: string, all: readonly T[], first: T, picture: (x: T) => string, name: (x: T) => string, on: (x: T) => void) => {
    const row = h('div', { class: 'tt-picks', role: 'group', 'aria-label': label });
    for (const x of all) {
      const b = h('button', { class: `btn white tt-pick ${x === first ? 'on' : ''}`, type: 'button', 'aria-label': name(x), 'aria-pressed': String(x === first), html: picture(x) });
      b.addEventListener('click', () => {
        on(x); sfx('pop'); say(name(x));
        row.querySelectorAll('.btn').forEach((y) => { y.classList.toggle('on', y === b); y.setAttribute('aria-pressed', String(y === b)); });
      });
      row.append(b);
    }
    return row;
  };
  const roads = pick('Track length', ['short', 'standard', 'long'] as const, layout, roadPicture, (l) => ({ short: 'A short road', standard: 'A middle road', long: 'A long road' })[l], (l) => {
    layout = l; const x = pic.getContext('2d')!; x.clearRect(0, 0, 256, 256); x.drawImage(trackThumb(t, l, 256), 0, 0);
    won.lastChild!.replaceWith(starRow(starsOn(bank.wallet, t.id, l)));
  });
  const skies = pick('Weather', t.weather, weather, (w) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true">${WEATHER_ICON[w]}</svg>`, (w) => WEATHER_WORD[w], (w) => { weather = w; });
  const start = (mode: 'race' | 'trial') => {
    if (bank.online && !bank.wallet.starter) { close(); starterCard(); return; }
    sfx('go'); hush();
    o.onRace({ track: t.id, layout, car: carNow(), mode, weather });
  };
  const race = button({ icon: 'play', label: 'Race!', colour: 'orange', big: true, onClick: () => start('race') });
  race.classList.add('tt-racebig');
  const alone = button({ label: 'On my own', colour: 'pink', onClick: () => start('trial') });
  alone.prepend(h('span', { class: 'wx', html: ONE_CAR })); alone.setAttribute('aria-label', 'Practise on my own');
  const family = here().map((p) => {
    const b = button({ label: `Race ${p.name}`, colour: 'green', onClick: () => { close(); askToRace(p, t, layout, weather); } });
    b.prepend(h('span', { class: 'tt-face', html: avatarIcon(p.animal as AnimalId, p.colour) }));
    b.setAttribute('aria-label', `Race ${p.name} (a real player)`);
    return b;
  });
  const close = card(t.name, t.blurb, null, [h('div', { class: 'tt-littlegate' }, won, h('div', { class: 'side' }, race, roads, ...(t.weather.length > 1 ? [skies] : [])))], [...family, alone], true,
    `${t.name}! Press the big orange button to race.`);
}

function gateCard(t: TrackDef) {
  if (cardOpen) return;
  if (little()) { littleGate(t); return; }
  let layout: Layout = 'standard';
  const len = lengths(t);
  const pic = trackThumb(t, layout, 192);
  const picEl = pic; picEl.style.cssText = 'width:96px;height:96px;border-radius:22px';
  const opts = h('div', { class: 'tt-layouts', role: 'group', 'aria-label': 'Track length' });
  const names: [Layout, string][] = [['short', 'Short'], ['standard', 'Normal'], ['long', 'Long']];
  for (const [l, word] of names) {
    const b = button({ label: word, colour: 'white' });
    b.append(h('small', {}, `${Math.round(len[l])} m`), starRow(starsOn(bank.wallet, t.id, l)));
    b.classList.toggle('on', l === layout); b.setAttribute('aria-pressed', String(l === layout));
    b.addEventListener('click', () => {
      layout = l;
      opts.querySelectorAll('.btn').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      prize.lastChild!.textContent = prizeText(); showTimes();
      const nc = trackThumb(t, layout, 192); picEl.getContext('2d')!.clearRect(0, 0, 192, 192); picEl.getContext('2d')!.drawImage(nc, 0, 0);
    });
    opts.append(b);
  }
  // Pick the weather: each circuit has its own few
  let weather: Weather = t.weather[0];
  const skies = h('div', { class: 'tt-layouts tt-weathers', role: 'group', 'aria-label': 'Weather' });
  for (const wth of t.weather) {
    const b = button({ label: WEATHER_WORD[wth], colour: 'white' });
    b.prepend(h('span', { class: 'wx', html: `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true">${WEATHER_ICON[wth]}</svg>` }));
    b.classList.toggle('on', wth === weather); b.setAttribute('aria-pressed', String(wth === weather));
    b.addEventListener('click', () => {
      weather = wth; sfx('pop');
      skies.querySelectorAll('.btn').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    });
    skies.append(b);
  }
  const prizeText = () => bank.online ? `Win up to ${topPrize(t.id, layout)} coins` : 'Coins are taking a break';
  const prize = h('div', { class: 'tt-wallet' }, iconEl('coin'), h('b', {}, prizeText()));
  // The times to beat for each medal, in the car you are driving
  const times = h('div', { class: 'tt-medals', role: 'group', 'aria-label': 'Time trial medals for your car' });
  const showTimes = () => {
    const { gold, silver } = medalTargets(t.id, layout, CAR_STATS[carNow()], bank.tuneOf(carNow()));
    times.replaceChildren(...([['gold', 'Gold', fmtTime(gold)], ['silver', 'Silver', fmtTime(silver)], ['bronze', 'Bronze', 'Finish']] as const).map(([m, word, text]) =>
      h('span', { class: m, 'aria-label': `${word}: ${m === 'bronze' ? 'finish the race' : text}` }, iconEl('medal'), text)));
  };
  showTimes();
  const facts = h('div', { class: 'tt-facts' },
    h('span', { html: `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><rect x="12" y="8" width="4" height="50" rx="2" fill="#2F3B52"/><rect x="16" y="10" width="34" height="22" fill="#23324A"/><rect x="16" y="10" width="8.5" height="11" fill="#fff"/><rect x="33" y="10" width="8.5" height="11" fill="#fff"/><rect x="24.5" y="21" width="8.5" height="11" fill="#fff"/><rect x="41.5" y="21" width="8.5" height="11" fill="#fff"/></svg>${t.laps} laps` }),
// How tricky the road is, in cones (stars are for winning)
    h('span', { role: 'img', 'aria-label': ['', 'Easy', 'Medium', 'Tricky'][t.difficulty] }, ...[1, 2, 3].map((n) => h('span', { html: `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M27 8h10l13 42H14z" fill="${n <= t.difficulty ? '#F5A524' : '#CBD5E1'}"/><path d="M23 22h18l4 12H19z" fill="#fff"/><rect x="8" y="48" width="48" height="8" rx="4" fill="${n <= t.difficulty ? '#C9800E' : '#94A3B8'}"/></svg>` }))),
  );
  const start = (mode: 'race' | 'trial') => {
    if (bank.online && !bank.wallet.starter) { closeGate(); starterCard(); return; }
    sfx('go');
    o.onRace({ track: t.id, layout, car: carNow(), mode, weather });
  };
  const go = button({ icon: 'play', label: 'Race', colour: 'orange', big: true, onClick: () => start('race') });
  go.setAttribute('aria-label', 'Race five computer drivers');
  const trial = button({ icon: 'medal', label: 'Time trial', colour: 'pink', onClick: () => start('trial') });
  trial.setAttribute('aria-label', 'Time trial on your own');
  // Someone from the family driving in town too: race them instead
  const family = here().map((p) => {
    const b = button({ label: `Race ${p.name}`, colour: 'green', onClick: () => { closeGate(); askToRace(p, t, layout, weather); } });
    b.prepend(h('span', { class: 'tt-face', html: avatarIcon(p.animal as AnimalId, p.colour) }));
    b.setAttribute('aria-label', `Race ${p.name} (a real player)`);
    return b;
  });
  const closeGate = card(t.name, `Star challenge: ${t.challenge.toLowerCase()}.`, picEl, [h('div', { class: 'tt-gate' }, facts, opts, ...(t.weather.length > 1 ? [skies] : []), times, prize)], [...family, go, trial]);
}

// ---- racing the family: ask, wait for a yes, then both tablets go to the same race
const RID = () => Math.random().toString(36).slice(2, 8);
let asking: { room: string; to: string; t: TrackDef; layout: Layout; weather: Weather; cup?: { id: string; ct: string }; close: () => void; timer: number } | null = null;
function askToRace(p: Peer, t: TrackDef, layout: Layout, weather: Weather) {
  if (bank.online && !bank.wallet.starter) { starterCard(); return; }
  const room = RID();
  sendEvent('race-ask', { r: room, track: t.id, layout, weather }, p.sid);
  waitForYes(p, { room, t, layout, weather }, `To race at ${t.name}.`);
}
/** A cup together: three races in a row, each child with their own cup entry on the home server. */
async function askToCup(p: Peer, cupId: string) {
  const c = CUPS.find((x) => x.id === cupId);
  if (!c) return;
  if (!bank.wallet.starter) { closeCards(); starterCard(); return; }
  const ct = await bank.cupStart(cupId);
  if (!ct) { sfx('bonk'); note(bank.online ? 'That cup cannot start right now.' : 'Lost touch with the home computer. Try again in a moment.', 'grownups', 2600); return; }
  closeCards();
  const room = RID();
  const t = TRACKS.find((x) => x.id === c.tracks[0])!;
  sendEvent('race-ask', { r: room, cup: cupId }, p.sid);
  waitForYes(p, { room, t, layout: 'standard', weather: t.weather[0], cup: { id: cupId, ct } }, `To race the ${c.name} together.`);
}
function closeCards() { document.querySelector('.tt-place')?.remove(); hush(); setGamePaused(false); cardOpen = false; }
function waitForYes(p: Peer, a: { room: string; t: TrackDef; layout: Layout; weather: Weather; cup?: { id: string; ct: string } }, what: string) {
  sfx('pop');
  const cancel = button({ icon: 'cross', label: 'Stop asking', colour: 'white', onClick: () => stopAsking(true) });
  const close = card(`Asking ${p.name}...`, `${what} Waiting for ${p.name} to say yes.`, h('span', { class: 'tt-face big', html: avatarIcon(p.animal as AnimalId, p.colour) }), [], [cancel], false);
  asking = { ...a, to: p.sid, close, timer: window.setTimeout(() => { stopAsking(true); note(`${p.name} can't race right now.`, 'helper', 2600); }, 30_000) };
}
/** "Race [name]" and "Cup with [name]" buttons for each family member driving in town. */
function familyCupButtons(cupId: string): HTMLElement[] {
  return here().map((p) => {
    const b = button({ label: `With ${p.name}`, colour: 'green', onClick: () => void askToCup(p, cupId) });
    b.prepend(h('span', { class: 'tt-face', html: avatarIcon(p.animal as AnimalId, p.colour) }));
    b.setAttribute('aria-label', `Race this cup with ${p.name} (a real player)`);
    return b;
  });
}
function stopAsking(tell: boolean) {
  if (!asking) return;
  clearTimeout(asking.timer);
  if (tell) sendEvent('race-stop', { r: asking.room }, asking.to);
  asking.close();
  asking = null;
}
let invite: { room: string; from: string; close: () => void } | null = null;
/** Asked to race a cup together: say yes, get my own cup entry, and go. */
function cupInvite(who: Peer, room: string, cupId: string) {
  const c = CUPS.find((x) => x.id === cupId);
  if (!c || asking || invite || (bank.online && !bank.wallet.starter)) { sendEvent('race-no', { r: room }, who.sid); return; }
  if (cardOpen) closeCards();
  sfx('pop');
  const yes = button({ icon: 'trophy', label: 'Race the cup!', colour: 'orange', big: true, onClick: async () => {
    const ct = await bank.cupStart(cupId);
    invite?.close(); invite = null;
    if (!ct) { sendEvent('race-no', { r: room }, who.sid); sfx('bonk'); note(bank.online ? 'That cup cannot start right now.' : 'Lost touch with the home computer. Try again in a moment.', 'grownups', 2600); return; }
    sendEvent('race-yes', { r: room }, who.sid);
    sfx('go');
    o.onRace({ track: c.tracks[0], layout: 'standard', car: carNow(), mode: 'cup', cup: cupId, ct, room });
  } });
  const no = button({ icon: 'cross', label: 'Not now', colour: 'white', onClick: () => { invite?.close(); invite = null; sendEvent('race-no', { r: room }, who.sid); } });
  const pics = h('div', { class: 'pics tt-cuppics' }, ...c.tracks.map((tid) => trackThumb(TRACKS.find((x) => x.id === tid)!, 'standard', 96)));
  invite = { room, from: who.sid, close: card(`${who.name} wants to race a cup with you!`, `The ${c.name}: three races in a row with computer drivers too. ${who.name} is a real player.`, h('span', { class: 'tt-face big', html: avatarIcon(who.animal as AnimalId, who.colour) }), [pics], [yes, no], false) };
  (yes as HTMLElement).focus({ preventScroll: true });
}
const offEvents = onEvent((e) => {
  const who = here().find((p) => p.sid === e.from);
  if (!who) return;
  if (e.k === 'race-ask' && typeof e.d.r === 'string' && typeof e.d.cup === 'string') { cupInvite(who, e.d.r, e.d.cup); return; }
  if (e.k === 'race-ask' && typeof e.d.r === 'string') {
    const t = TRACKS.find((x) => x.id === e.d.track);
    const layout = (['short', 'standard', 'long'] as Layout[]).find((l) => l === e.d.layout) ?? 'standard';
    const weather = t?.weather.find((x) => x === e.d.weather) ?? t?.weather[0];
    // Busy asking someone else, or no car yet: say not now
    if (!t || !weather || asking || invite || (bank.online && !bank.wallet.starter)) { sendEvent('race-no', { r: e.d.r }, e.from); return; }
    // Whatever card is open gives way to the invitation
    if (cardOpen) { document.querySelector('.tt-place')?.remove(); setGamePaused(false); cardOpen = false; }
    const room = e.d.r;
    sfx('pop');
    const yes = button({ icon: 'play', label: 'Race!', colour: 'orange', big: true, onClick: () => {
      invite?.close(); invite = null;
      sendEvent('race-yes', { r: room }, who.sid);
      sfx('go');
      o.onRace({ track: t.id, layout, car: carNow(), mode: 'race', weather, room });
    } });
    const no = button({ icon: 'cross', label: 'Not now', colour: 'white', onClick: () => { invite?.close(); invite = null; sendEvent('race-no', { r: room }, who.sid); } });
    const pic = trackThumb(t, layout, 192); pic.style.cssText = 'width:96px;height:96px;border-radius:22px';
    invite = { room, from: who.sid, close: card(`${who.name} wants to race you!`, `At ${t.name}. ${who.name} is a real player.`, pic, [h('div', { class: 'tt-wallet' }, h('span', { class: 'tt-face', html: avatarIcon(who.animal as AnimalId, who.colour) }), h('b', {}, who.name))], [yes, no], false) };
    (yes as HTMLElement).focus({ preventScroll: true });
    return;
  }
  if (e.k === 'race-stop' && invite && invite.room === e.d.r) { invite.close(); invite = null; note(`${who.name} stopped asking.`, 'helper', 2200); return; }
  if (!asking || asking.to !== e.from || asking.room !== e.d.r) return;
  if (e.k === 'race-no') { stopAsking(false); sfx('bonk'); note(`${who.name} can't race right now.`, 'helper', 2600); }
  if (e.k === 'race-yes') {
    const a = asking; stopAsking(false);
    sfx('go');
    if (a.cup) o.onRace({ track: a.t.id, layout: 'standard', car: carNow(), mode: 'cup', cup: a.cup.id, ct: a.cup.ct, room: a.room, host: true });
    else o.onRace({ track: a.t.id, layout: a.layout, car: carNow(), mode: 'race', weather: a.weather, room: a.room, host: true });
  }
});

/** The pad the car has just stopped on: the driver waves, then its card opens. */
let arriving: { pad: Pad; t: number } | null = null;
function onEnterPad(p: Pad) {
  if (p.kind === 'place' && !DRIVE_IN.includes(p.id as DriveIn)) return; // nothing to open here: drive on
  kart.vf = 0; kart.vl = 0;
  sfx('checkpoint');
  view.wave();
  arriving = { pad: p, t: WAVE_S };
}
function openPad(p: Pad) {
  if (p.kind === 'gate') gateCard(TRACKS.find((t) => t.id === p.id)!);
  else openPlace(p.id as DriveIn);
}

// ---- the welcome guide: what Turbo Town is about, one picture at a time
const TOUCH = matchMedia('(pointer: coarse)').matches;
/** How to turn, for the steering this player has. (A wheel is dragged sideways.) */
const HOW_TO_STEER = { wheel: ['Slide the steering wheel to turn.', 'Drag the steering wheel to steer.'], buttons: ['Press the blue arrows to turn.', 'Press the blue arrows to steer.'], tilt: ['Tip the tablet to turn.', 'Tilt the tablet to steer.'] } as const;
const GUIDE: { pic: SignPic; bg: string; title: string; text: string }[] = [
  { pic: 'car', bg: TT.pink, title: 'Drive around Turbo Town', text: TOUCH ? '{steer} Hold the green Go pedal to drive and the red Brake pedal to slow down.' : 'The left and right arrows steer. Hold the up arrow to go and the down arrow to brake.' },
  { pic: 'helmet', bg: TT.purple, title: 'Drift and boost', text: TOUCH ? 'Hold the purple button round corners to drift. The orange button gives you a boost.' : 'Hold Space round corners to drift. Shift gives you a boost.' },
  { pic: 'flag', bg: TT.red, title: 'Race for coins', text: 'Drive onto a race gate. Race the computer drivers or try a time trial. Faster means more coins!' },
  { pic: 'wrench', bg: TT.orange, title: 'Upgrade in the Garage', text: 'Spend your coins on a stronger engine, grippier tyres and better steering.' },
  { pic: 'car', bg: TT.teal, title: 'Buy new cars', text: 'Save up and buy more cars in the Showroom. Each one drives differently.' },
  { pic: 'brush', bg: TT.blue, title: 'Paint your car', text: 'Pick your colours at Paint & Style. It is free!' },
  { pic: 'cup', bg: TT.orange, title: 'Win cups', text: 'In the Cups Hall, race three times in a row to win a trophy and bonus coins.' },
];
/** The same for a Little Driver: four pictures, and the voice does the telling. */
const LITTLE_GUIDE: typeof GUIDE = [
  { pic: 'car', bg: TT.pink, title: 'Drive', text: 'Your car drives by itself! {steer} Press the red button to stop.' },
  { pic: 'flag', bg: TT.red, title: 'Race', text: 'Drive onto a glowing gate to race!' },
  { pic: 'wrench', bg: TT.orange, title: 'Garage', text: 'Win coins, and make your car even better in the Garage.' },
  { pic: 'brush', bg: TT.blue, title: 'Have fun', text: 'Paint your car any colour you like. Off you go!' },
];
const guideKey = () => `turbo_guide_${bank.driver.id}`;
function guide() {
  if (cardOpen) return;
  try { localStorage.setItem(guideKey(), '1'); } catch { /* private mode */ }
  let i = 0;
  const pages = little() ? LITTLE_GUIDE : GUIDE;
  const words = (g: (typeof GUIDE)[number]) => g.text.replace('{steer}', HOW_TO_STEER[controls.prefs.steer][little() ? 0 : 1]);
  const pic = document.createElement('canvas'); pic.width = pic.height = 128; pic.className = 'tt-guidepic';
  const title = h('h3', {}, ''), text = h('p', {}, '');
  const dots = h('div', { class: 'tt-dots', 'aria-hidden': 'true' }, ...pages.map(() => h('i')));
  const show = () => {
    const g = pages[i]; const x = pic.getContext('2d')!;
    x.clearRect(0, 0, 128, 128); x.fillStyle = g.bg; x.beginPath(); x.roundRect(0, 0, 128, 128, 28); x.fill(); drawSignPic(x, g.pic);
    title.textContent = g.title; text.textContent = words(g);
    dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('on', n === i));
    prev.hidden = i === 0;
    next.lastChild!.textContent = i === pages.length - 1 ? "Let's go!" : 'Next';
    next.setAttribute('aria-label', i === pages.length - 1 ? "Let's go!" : 'Next');
  };
  const turned = () => { hush(); if (little()) say(`${pages[i].title}. ${words(pages[i])}`); };
  const prev = button({ icon: 'back', label: 'Back', colour: 'white', onClick: () => { i = Math.max(0, i - 1); sfx('pop'); show(); turned(); } });
  const next = button({ icon: 'play', label: 'Next', colour: 'orange', big: true, onClick: () => { if (i === pages.length - 1) { sfx('go'); close(); return; } i++; sfx('pop'); show(); turned(); } });
  const close = card('How Turbo Town works', 'A few quick things, then off you go!', null, [h('div', { class: 'tt-guide', 'aria-live': 'polite' }, pic, title, text), dots], [prev, next], true, () => `${pages[i].title}. ${words(pages[i])}`);
  show();
  (next as HTMLElement).focus({ preventScroll: true });
}

// ---- pause: the shared card, with steering settings
function pause() {
  if (document.querySelector('.pause-sheet, .panel')) return;
  const extras: MenuExtra[] = [
    ...(running ? [{ label: 'Stop the chase', icon: 'cross' as const, colour: 'orange' as const, onClick: () => stopChase() }] : []),
    { label: 'Back to the square', icon: 'home', colour: 'orange', onClick: () => { stopChase(); kart.place(0, 34, Math.PI, sense); cam.snap(kart); onPad = null; } },
    { label: 'Licence book', icon: 'star', colour: 'white', onClick: () => licence() },
    { label: 'How Turbo Town works', icon: 'book', colour: 'white', onClick: () => guide() },
    { label: 'Steering', icon: 'grownups', colour: 'white', onClick: () => settings() },
  ];
  if (o.pause) { o.pause(extras); return; }
  openPauseMenu(root, { title: 'Turbo Town', extras, homeLabel: 'Back', onHome: () => o.onExit() });
}
function settings() {
  card('Steering', bank.driver.name ? `How ${bank.driver.name} drives on this tablet.` : 'How the car is steered on this tablet.', null, [steeringRows(controls)]);
}

// ---- frame loop
/** For screenshots: hold the camera where a test put it. */
let camHold = false;
let engine: Engine | null = null;
const onFirst = () => { unlockAudio(); if (!engine) engine = startEngine(0.04); };
window.addEventListener('pointerdown', onFirst, { once: true });
window.addEventListener('keydown', onFirst, { once: true });
// Brick Town's runner has already unlocked sound when this opens as a game
if (o.pause) onFirst();

// Music: the town song, sounding muffled from inside a shop or while paused
setLastLap(false);
playSong('cruise');

// (checked on a timer: frames stop while a card or the pause card is open)
const muffleTimer = window.setInterval(() => setMuffle(cardOpen || gamePause.on), 200);

// ---- a Little Driver's arrow: which way to the next good thing to do
const arrow = wayArrow();
arrow.root.visible = false; scene.add(arrow.root);
let way: TownWay | null = null, wayT = 0, wayTo: { x: number; z: number } | null = null, wayFor: unknown = null, arrowTo = 0;
function pointTheWay(dt: number, t: number) {
  if (!little() || cardOpen || practice || running || !bank.wallet.starter) { arrow.root.visible = false; return; }
  wayT -= dt;
  if (wayT <= 0) {
    wayT = 0.4;
    way ??= new TownWay(sense);
    if (wayFor !== bank.wallet) { wayFor = bank.wallet; way.aim((goal ?? nextGoal(bank.wallet)).pad); }
    wayTo = way.from(kart.x, kart.z);
  }
  // (not through the big cup, while the party is on in the square)
  arrow.root.visible = !!wayTo && !(party && Math.hypot(kart.x, kart.z) < 40);
  if (!wayTo) return;
  // It hops along the road just ahead of the car, pointing where to go
  const dx = wayTo.x - kart.x, dz = wayTo.z - kart.z, turn = Math.atan2(dx, dz) - kart.h - arrowTo;
  arrowTo += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6);
  arrow.root.rotation.y = kart.h; arrow.aim.rotation.z = -arrowTo;
  arrow.root.position.set(kart.x + Math.sin(kart.h) * 9, 2.1 + Math.abs(Math.sin(t * 3.2)) * 0.9, kart.z + Math.cos(kart.h) * 9);
}

stage.onFrame((dt, t) => {
  cullFar(town.group, camera);
  input.update();
  if (input.pressed('pause')) { pause(); return; }
  const ctl = controls.read();
  kart.bumpers = little();
  if (!cardOpen) kart.step(running && little() ? { ...ctl, steer: running.chase.help(kart, ctl.steer, dt) } : ctl, dt, sense);
  running?.update(dt, t);
  party?.update(dt, t, kart);
  crew.forEach((f, i) => { const near = Math.hypot(kart.x - f.position.x, kart.z - f.position.z) < 45; sayHello(f, t + i, near); f.position.y = near ? Math.abs(Math.sin(t * 5 + i)) * 0.3 : 0; });
  story(dt);
  pointTheWay(dt, t);
  if (kart.events.bump > 4) sfx('boing');
  if (kart.events.boostStart) sfx('nitro');
  if (kart.events.bump > 4 || kart.events.boostStart) controls.buzz();
  if (practice && !practice.update(dt, t)) practice = null;
  // Driving onto a pad opens it (once, until you drive off again), but not in the middle of the slalom
  const pad = practice || running ? null : padAt(kart.x, kart.z);
  if (pad && pad.id !== onPad && !cardOpen) { onPad = pad.id; onEnterPad(pad); }
  if (!pad) onPad = null;
  if (arriving) {
    kart.vf = 0; kart.vl = 0;
    arriving.t -= dt;
    if (arriving.t <= 0) { const p = arriving.pad; arriving = null; if (!cardOpen) openPad(p); }
  }
  controls.setMeter(kart.meter, kart.boosting);
  engine?.set(Math.min(1, Math.abs(kart.vf) / kart.hd.top), kart.boosting);
  hud.setArea(areaName(kart.x, kart.z));
  beSeen();
  sendPos({ x: kart.x, y: kart.y, z: kart.z, h: kart.h, s: Math.min(1, Math.abs(kart.vf) / kart.hd.top) });
  peers.update(dt, t);
  hud.drawMap(kart.x, kart.z, kart.h, [...peers.list().map((q) => ({ x: q.x, z: q.z, colour: q.peer.colour })), ...(running?.dots() ?? [])]);
  view.sync(kart, dt, t, fx);

  fx.update(dt);
  if (!camHold) cam.update(kart, dt);
  sun.position.set(kart.x + 40, 80, kart.z + 30); sun.target.position.set(kart.x, 0, kart.z);
  // The drive-in pads pulse
  const glow = 0.55 + 0.35 * Math.sin(t * 4);
  for (const m of town.pads) ((m.material as THREE.MeshStandardMaterial).emissiveIntensity = glow);
});

// ---- who's playing, then their wallet from the home server
function whoCard() {
  const people = allDrivers();
  const list = h('div', { class: 'tt-cars' });
  let close = () => {};
  for (const d of people) {
    const b = button({ label: d.name, colour: 'white', big: true, onClick: () => { choosePlayer(d.id); close(); void startWallet(); } });
    list.append(b);
  }
  close = card("Who's driving?", people.length ? 'Choose who is playing.' : 'Make a player in Brick Town first, then come back.', null, people.length ? [list] : []);
}
async function startWallet() {
  const d = currentDriver();
  if (!d) { whoCard(); return; }
  bank = new Bank(d);
  bank.onChange((wl) => { hud.setCoins(wl.coins); makeCar(); showGoal(); });
  hud.setCoins(bank.wallet.coins); makeCar(); showGoal();
  // The home server if it answers, otherwise a wallet on this device: either way you can play
  await bank.load();
  if (bank.wallet.starter) o.hub?.alreadyHasCar();
  if (crewed(bank.wallet)) void showCrew();
  if (!bank.wallet.starter) starterCard();
  else if (!localStorage.getItem(guideKey()) && bank.wallet.story?.includes('welcome')) guide();
}
void startWallet();

stage.start();
const w = window as unknown as { __ready?: boolean; __town?: unknown };
requestAnimationFrame(() => requestAnimationFrame(() => { w.__ready = true; }));
let gone = false;
w.__town = { peers: () => peers.list().map((q) => ({ name: q.peer.name, x: q.x, z: q.z })), scene, camera, holdCam(on: boolean) { camHold = on; }, get kart() { return kart; }, sense, controls, world: WORLD, chase, get chasing() { return running; }, get party() { return party; }, licence, openPlace, get bank() { return bank; }, gateCard: (id: string) => gateCard(TRACKS.find((t) => t.id === id)!), askToCup: (sid: string, cup: string) => { const p = here().find((x) => x.sid === sid); if (p) void askToCup(p, cup); }, askToRace: (sid: string, track: string) => { const p = here().find((x) => x.sid === sid); if (p) askToRace(p, TRACKS.find((t) => t.id === track)!, 'short', TRACKS.find((t) => t.id === track)!.weather[0]); } };

return () => {
  if (gone) return;
  gone = true;
  clearInterval(muffleTimer); setMuffle(false);
  window.removeEventListener('pointerdown', onFirst);
  window.removeEventListener('keydown', onFirst);
  engine?.stop();
  telling?.(); running?.stop(); party?.dispose();
  peers.dispose();
  offEvents();
  if (asking) clearTimeout(asking.timer);
  leavePlace('turbo:town');
  seenAs = '';
  setGamePaused(false);
  controls.dispose();
  stage.dispose();
  root.remove();
  w.__ready = false;
  delete w.__town;
};
}
