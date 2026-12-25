/**
 * Comet Couriers v1: fly the Little Dipper round the Sparkle System with
 * Nova. Land by flying through a planet's ring. Gran Galaxy hands out 18
 * jobs at Courier HQ on Jellybean: deliveries, ring races against Zip and
 * Zap, towing the space bus, Magpie chases with the bubble beam, and the
 * Magpie nest. Plus Asteroid Patrol, the old Star Patrol shooter rebuilt.
 */
import { timeTargetsEl } from '../../core/timing';
import { addScore } from '../../core/rewards';
import * as THREE from 'three';
import { sfx, tune } from '../../core/audio';
import { createStage, type Stage } from '../../core/engine';
import type { GameContext, GameModule, GameResult } from '../../core/game';
import { input } from '../../core/input';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import type { AnimalId, Profile } from '../../core/types';
import { peersInScene, type PeersInScene } from '../../core/peers3d';
import { here, joinPlace, leavePlace, onEvent, sendEvent, sendPos, type Peer } from '../../core/together';
import { avatarIcon } from '../../ui/avatarIcon';
import { sparkleBurst } from '../../hub/props';
import { hush, speak } from '../../core/speak';
import { button, h, htmlEl, toast } from '../../ui/dom';
import { nearestAhead, Flyer, makeTrail, SpaceCam, steerTo, Tow, type FlyControls } from './flight';
import { openHangar, shipIcon } from './hangar';
import { createCometHud, FACES, MAP_ICON, PARCEL_ICONS, STAR, type CometHud, type RadarDot } from './hud';
import { chapterMap, nextJobButton } from './chapters';
import { JOBS, jobStars, nextStoryJob, openJobs, postRound, type JobDef, type ParcelKind, type PlanetId } from './jobs';
import { loadRest, toy } from './art';
import { introLine } from './lines';
import { loadPics, WORLD_PICS } from './pics';
import { alienRacer, magpie, parcel, spaceBus } from './models';
import { patrolMode } from './patrol';
import { cometSave, legacyPatrolBest, recordJob, SENS, type CometSave } from './progress';
import { HQ_ICONS, openCompany, tripsBack } from './company';
import { BAY_ICONS, buildInterior, type BayId, type Interior } from './interior';
import { CometBank } from './economy/bank';
import { STORY_JOBS, gradeDelivery, baseLevels, bigContractsFor, contractById, regionalFor, REGIONAL_FROM, STARTERS, CARGO, contractsFor, dayKey, flyStats, REGION_REP, routeOf, shipById, STAR_CREDITS, STARTER_SHIP, STOPS, storyRep, type Contract, type RegionKey, type StopId } from './economy/rules';
import { CARGO_ICONS, crateModel, CREDIT_ICON, HEAVY_TAG, REP_ICON } from './cargo';
import { boardDay, boardJobs, boardStars, type BoardJob } from './board';
import { buildShip, defaultShip, HULLS } from './ship';
import { hullIcon, openShowroom } from './showroom';
import { buildLook, type Look } from './look';
import { buildBloom, buildCentral, FIND_COUNT, gateSign, LANES, nextHop, REGION_NAMES, sparkleRegion, type Gate, type Region, type RegionId, type Spot } from './regions';
import { buildWorld } from './worlds';
import { bakeWhenSettled, type Baker } from '../../core/bake';
import { modelReady, ownMaterial } from '../../core/models';
import type { WeatherFx, WeatherKind } from './weather';
import { BELT, buildSystem, glow, type Planet, type SystemWorld } from './system';

interface Mode { name: string; update(dt: number, t: number): void; dispose(): void; dots?(): RadarDot[] }

interface Session {
  root: HTMLElement;
  /** "Next job" is flying the ship: to a place, or to wherever the arrow points. The child's stick takes over. */
  auto?: { at: { x: number; z: number } | null; near: number } | null;
  /** When Go was last pressed and held (Little Courier boosts by itself). */
  goFrom?: number | null;
  /** The family's other tablets flying in the same world (playing together). */
  peers?: PeersInScene;
  /** Where the others can see me: a world while flying, the lobby otherwise. */
  together?: string;
  profile: Profile;
  ctx: GameContext;
  save: CometSave;
  stage: Stage;
  world: SystemWorld;
  player: Flyer;
  cam: SpaceCam;
  hud: CometHud;
  mode: Mode | null;
  target: { x: number; z: number } | null;
  trail: ReturnType<typeof makeTrail>;
  arrow: THREE.Group;
  cargo: THREE.Group;
  /** Planet the ship last landed on. */
  at: StopId;
  t: number;
  effects: ((dt: number) => boolean)[];
  camOverride: boolean;
  told: Set<string>;
  paused: boolean;
  /** Rock bumps during the current job (fragile cargo minds them). */
  bumps: number;
  fragile: boolean;
  look: Look;
  region: Region;
  regions: Partial<Record<RegionId, Region>>;
  /** Makes each area cheaper to draw (see bake.ts). */
  bakers: Map<THREE.Object3D, Baker>;
  /** Resolves once the wallet has loaded. */
  ready: Promise<void>;
  /** The weather round the ship this frame (far worlds only). */
  wx: WeatherFx | null;
  /** Where the galaxy map is taking you, if anywhere. */
  route: RegionId | null;
  /** The main place of this region (dock or landing ring) has been visited since arriving. */
  spotDone: boolean;
  /** Seconds before docking is tried again after a bounce. */
  dockCool: number;
  /** Inside Comet Central (built the first time you dock). */
  inside: Interior | null;
  /** What the sun and shadows follow, when it isn't the ship. */
  focus: { x: number; z: number } | null;
  /** A job picked at Mission Control: it starts when you reach its region. */
  pendingJob: JobDef | null;
  /** Credits and reputation (home server, or this device). */
  bank: CometBank;
  /** The cargo contract being flown, if any. */
  run: CargoRun | null;
  /** Flying alongside a family member's delivery (playing together). */
  wing?: Wing | null;
  /** Family members flying with my delivery (their tablet ids and names). */
  helpers?: Map<string, string>;
  /** My last delivery, to tell my helpers about (again as they arrive) for a couple of minutes. */
  wingDone?: { token: string; sids: string[]; until: number; told: number } | null;
  offWing?: () => void;
}
interface Wing { lead: string; name: string; to: StopId; token: string | null; arrived: boolean; since: number; card: HTMLElement | null }

interface CargoRun { c: Contract; token: string; t: number; condition: number; hops: number; bumps: number }

let S: Session | null = null;
/** Does something in a moment, unless the child has left the game by then. It waits while the game is paused. */
const later = (s: Session, ms: number, fn: () => void): void => { s.ctx.timers.after(ms / 1000, () => { if (S === s) fn(); }); };
const little = (s: Session) => s.save.flight.style === 'little';
const TEST = { autopilot: false, timeScale: 1 };

const HOST: Record<PlanetId, string> = { jellybean: 'gran', hootle: 'owl', fizz: 'whale' };
const NOVA_LINES = [
  'Did you know? A day on Jellybean is just 3 hours long. Lots of breakfasts!',
  'Why did the star go to school? To get brighter!',
  'Space is very quiet. But my jokes are very loud!',
  'Boost goes zoom! Hold the rocket button.',
  'The owls on Hootle Moon can turn their heads nearly all the way round.',
  'What do planets read? Comet books!',
  'Lost? Just follow the glowing trail. It always leads to the next job.',
  'Fizz is 9 parts sea and 1 part bubbles. And 1 part whale.',
];
const PLANET_ICON = (p: PlanetId) => {
  if (WORLD_PICS[p]) return WORLD_PICS[p]!;
  const c = { jellybean: ['#F2729B', '#F2729B'], hootle: ['#5DB143', '#5DB143'], fizz: ['#7DD3FC', '#BFE6FF'] }[p];
  return `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="34" r="22" fill="${c[0]}"/><circle cx="24" cy="28" r="6" fill="${c[1]}"/><circle cx="40" cy="42" r="4" fill="${c[1]}"/><ellipse cx="32" cy="34" rx="30" ry="7" fill="none" stroke="#F5A524" stroke-width="3" transform="rotate(-15 32 34)"/></svg>`;
};
const jobIcon = (j: JobDef) => PARCEL_ICONS[j.kind === 'race' ? 'rings' : j.kind === 'tow' ? 'bus' : j.kind === 'nest' ? 'nest' : j.kind === 'magpie' ? 'magpie' : (j.parcel ?? 'letter')];

// ---------------------------------------------------------------- flying

function playerControls(s: Session): FlyControls {
  if (TEST.autopilot && s.target) {
    const d = Math.hypot(s.target.x - s.player.x, s.target.z - s.player.z);
    return { turn: steerTo(s.player, s.target.x, s.target.z), throttle: 1, boost: d > 40 };
  }
  const flown = autoFly(s);
  if (flown) return flown;
  const dock = dockAssist(s);
  if (dock) return dock;
  let turn = THREE.MathUtils.clamp(input.move.x * SENS[s.save.flight.sens], -1, 1);
  // Helper: a gentle nudge towards the job when the stick is let go
  if (s.ctx.assist && s.target && Math.abs(turn) < 0.1) turn = steerTo(s.player, s.target.x, s.target.z) * 0.3;
  const throttle = input.held('brake') ? -1 : input.held('go') ? 1 : input.move.y;
  return { turn, throttle, boost: input.held('a') || (little(s) && longStraight(s, throttle)) };
}

/** Little Courier: Go held for two seconds with a long, clear way ahead boosts by itself. */
function longStraight(s: Session, throttle: number): boolean {
  if (throttle < 0.5) { s.goFrom = null; return false; }
  s.goFrom ??= s.t;
  if (!s.target || s.t - s.goFrom < 2) return false;
  const p = s.player, d = Math.hypot(s.target.x - p.x, s.target.z - p.z);
  if (d < 60 || !nearestAhead(p, [s.target], 0.3)) return false;
  return ![12, 24, 36].some((k) => s.region.collide({ x: p.x + p.fx * k, z: p.z + p.fz * k }, 4).hit);
}

/** "Next job" flies the ship there. Any push on the stick (or Brake) and the child is flying again. */
function autoFly(s: Session): FlyControls | null {
  const a = s.auto;
  if (!a) return null;
  const to = a.at ?? s.target, p = s.player;
  const d = to ? Math.hypot(to.x - p.x, to.z - p.z) : 0;
  // The arrow has moved on: that part of the job is done
  const moved = a.at && !a.near && (!s.target || Math.hypot(s.target.x - a.at.x, s.target.z - a.at.z) > 3);
  if (!to || d < a.near || moved || Math.hypot(input.move.x, input.move.y) > 0.3 || input.held('brake')) { s.auto = null; return null; }
  return { turn: steerTo(p, to.x, to.z), throttle: 1, boost: d > 60 };
}

let stillT = 0;
function fly(s: Session, dt: number, c: FlyControls = playerControls(s), drag = 1) {
  const p = s.player;
  const wasBoost = p.boosting;
  p.step(c, dt, drag);
  if (p.boosting && !wasBoost) sfx('whoosh');
  // Sitting still for a while: remind them how to fly (the ship no longer moves by itself)
  stillT = p.speed < 0.5 ? stillT + dt : 0;
  if (stillT > 4 && !s.told.has('hold-go')) { s.told.add('hold-go'); s.hud.say('nova', 'Hold the green Go button to fly, Captain! Let go to slow down.', 4500); }
  // Weather nudges the ship: gusts, gravity and bumpy air (never stronger than the ship)
  const wx = s.wx;
  if (wx) {
    p.x += (wx.wind.x + wx.pull.x) * dt;
    p.z += (wx.wind.z + wx.pull.z) * dt;
    if (wx.shake > 0) p.h += (Math.random() - 0.5) * wx.shake * dt * 1.6;
  }
  const hit = s.region.collide(p, p.radius);
  if (hit.hit && p.bonked <= 0) {
    p.bonk(hit.nx, hit.nz);
    sfx('boing');
    s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(p.x, 0, p.z), '#BFE6FF'));
    s.bumps++;
    if (s.fragile) s.hud.say('nova', s.bumps === 1 ? 'Oops! Gently. The cargo is fragile.' : 'Careful with the fragile cargo!', 2400);
    else if (!s.told.has('bonk')) { s.told.add('bonk'); s.hud.say('nova', 'Boing! Space rocks just bounce us away. No harm done!'); }
  }
  // The edge of the Sparkle System turns you gently round
  const r = Math.hypot(p.x, p.z);
  if (r > s.region.edge) {
    const home = Math.atan2(-p.x, -p.z);
    p.h += Math.atan2(Math.sin(home - p.h), Math.cos(home - p.h)) * Math.min(1, dt * 2);
    if (!s.told.has('edge')) { s.told.add('edge'); s.hud.say('nova', s.region.id === 'sparkle' ? "That's the edge of the Sparkle System. Let's turn round!" : `That's the edge of ${REGION_NAMES[s.region.id]}. Let's turn round!`); later(s, 15000, () => s.told.delete('edge')); }
  }
  if (s.region.id === 'sparkle') for (const l of s.world.locked) if (Math.hypot(l.x - p.x, l.z - p.z) < l.r + 30 && !s.told.has(l.id)) { s.told.add(l.id); s.hud.say('nova', `That's ${l.name}! We can't land there yet. Soon!`); }
}

/** Did the ship pass through a ring between two frames? */
function crossed(px: number, pz: number, nx: number, nz: number, ring: { x: number; z: number; dir: number }, radius: number): boolean {
  const fx = Math.sin(ring.dir), fz = Math.cos(ring.dir);
  const d0 = (px - ring.x) * fx + (pz - ring.z) * fz, d1 = (nx - ring.x) * fx + (nz - ring.z) * fz;
  if (d0 === d1 || Math.sign(d0) === Math.sign(d1)) return false;
  const k = d0 / (d0 - d1);
  return Math.hypot(px + (nx - px) * k - ring.x, pz + (nz - pz) * k - ring.z) < radius;
}
const ringR = (s: Session) => (little(s) ? 8 : s.ctx.assist ? 7 : 5.2 / Math.sqrt(s.ctx.tune.pace));

/** Flies one frame and returns the planet whose landing ring was crossed. */
function flyAndLand(s: Session, dt: number, drag = 1): Planet | null {
  const px = s.player.x, pz = s.player.z;
  fly(s, dt, playerControls(s), drag);
  if (s.region.id === 'sparkle') for (const pl of s.world.planets) if (crossed(px, pz, s.player.x, s.player.z, pl.ring, ringR(s))) return pl;
  return null;
}

function visit(s: Session, place: StopId) {
  s.at = place;
  if (STOPS[place].region !== 'sparkle') return;
  const id = place as PlanetId;
  if (s.save.visited.includes(id)) return;
  s.save.visited.push(id);
  commit();
  town.report({ game: 'comet', event: 'planet_visited', data: { planet: id } }, s.profile);
}

/** Who waits at a place, and what it is called. */
const hostOf = (id: StopId): string => STOPS[id].region === 'sparkle' ? HOST[id as PlanetId] : id === 'central' ? 'skye' : id === 'bloom' ? 'bloomling' : WORLD_INFO[STOPS[id].region]!.host;
const inRegion = (s: Session, id: StopId) => STOPS[id].region === s.region.id;
/** The ring or dock to fly through at a place in this region. */
const ringOf = (s: Session, id: StopId) => {
  if (STOPS[id].region === 'sparkle') return { ...s.world.planet(id as PlanetId).ring, r: ringR(s) };
  return s.region.spots.find((x) => x.id === id) ?? s.region.spots[0];
};
/** Where to fly for a place: its ring if it is in this region, or the Star Lane that leads there. */
function stopTarget(s: Session, id: StopId): { x: number; z: number } | null {
  if (inRegion(s, id)) { const r = ringOf(s, id); return { x: r.x, z: r.z }; }
  const hop = nextHop(s.region.id, STOPS[id].region);
  const g = s.region.gates.find((x) => x.to === hop);
  return g ? { x: g.x, z: g.z } : null;
}
/**
 * One frame of a story job on its way to a place: the place whose ring was crossed, if any.
 * The Star Lane that leads there can be flown too; the job waits and carries on at the other end.
 */
function flyTo(s: Session, dt: number, to: StopId, drag = 1): StopId | null {
  const px = s.player.x, pz = s.player.z;
  const goal = stopTarget(s, to);
  const landed = flyAndLand(s, dt, drag);
  for (const e of s.region.events.splice(0)) weatherEvent(s, e);
  if (inRegion(s, to)) {
    if (s.region.id === 'sparkle') return landed?.id ?? null;
    const r = ringOf(s, to);
    if (crossed(px, pz, s.player.x, s.player.z, r, r.r)) { s.at = to; return to; }
    return null;
  }
  const gate = s.region.gates.find((g) => g.x === goal?.x && g.z === goal.z);
  if (gate && crossed(px, pz, s.player.x, s.player.z, gate, 9)) {
    const job = s.mode!;
    s.mode = laneTrip(s, gate, () => job, job);
  }
  return null;
}

function ringTarget(s: Session, id: PlanetId) { const r = s.world.planet(id).ring; return { x: r.x, z: r.z }; }

function setCargo(s: Session, kinds: ParcelKind[]) {
  s.cargo.clear();
  kinds.forEach((k, i) => {
    const p = parcel(k);
    p.scale.setScalar(k === 'penguin' ? 1.3 : 1.1);
    p.position.set((i - (kinds.length - 1) / 2) * 1.5, -1.9, -0.4);
    s.cargo.add(p);
  });
}

function planetDots(s: Session): RadarDot[] {
  const gates = s.region.gates.map((g) => ({ x: g.x, z: g.z, colour: '#C9A7FF', size: 4, ring: true }));
  // The family's other ships, in their own colour with a white ring
  const family = (s.peers?.list() ?? []).map((p) => ({ x: p.x, z: p.z, colour: p.peer.colour, size: 5, ring: true }));
  if (s.region.id !== 'sparkle') return [...s.region.dots(), ...gates, ...family];
  return [...gates, ...family,
    ...s.world.planets.map((p) => ({ x: p.x, z: p.z, colour: p.colour, size: p.r * 0.45 })),
    ...s.world.locked.map((l) => ({ x: l.x, z: l.z, colour: '#66768D', size: 5 })),
  ];
}

// ---------------------------------------------------------------- roaming and landing

function roam(s: Session, msg?: [string, string]): Mode {
  setCargo(s, []);
  s.hud.job(null);
  s.hud.showMap(lanesOpen(s));
  let card: (() => void) | null = null;
  let novaT = 40;
  const aim = () => { s.target = roamTarget(s); };
  aim();
  const next = nextJob(s);
  if (msg) s.hud.say(msg[0], msg[1], 4200);
  else if (next && s.region.id === 'sparkle' && !s.route) later(s, 1200, () => { if (s.mode?.name === 'roam') s.hud.say('gran', 'Come back to Courier HQ for your next job, Captain!', 4000); });
  return {
    name: 'roam',
    dots: () => planetDots(s),
    update(dt) {
      if (card) { s.player.speed *= 0.9; s.player.sync(dt, s.t); return; }
      const px = s.player.x, pz = s.player.z;
      if (s.region.id === 'sparkle') {
        const landed = flyAndLand(s, dt);
        if (landed) { card = planetCard(s, landed, () => { card = null; aim(); }); return; }
      } else {
        s.dockCool = Math.max(0, s.dockCool - dt);
        fly(s, dt);
        for (const sp of s.region.spots) {
          if (!crossed(px, pz, s.player.x, s.player.z, { x: sp.x, z: sp.z, dir: sp.dir }, sp.r)) continue;
          if (sp.kind === 'dock' && (s.dockCool > 0 || !dockOk(s))) { bounceOffDock(s); continue; }
          s.spotDone = true;
          if (sp.kind === 'dock') { setMode(s, insideMode(s)); return; }
          card = placeCard(s, sp, () => { card = null; aim(); });
          return;
        }
      }
      // Star Lanes
      for (const g of s.region.gates) {
        if (!crossed(px, pz, s.player.x, s.player.z, g, 9)) continue;
        if (!lanesOpen(s)) { s.player.bonk(-Math.sin(g.dir), -Math.cos(g.dir)); sfx('boing'); s.hud.say('nova', 'This Star Lane opens after your first delivery. Gran Galaxy has a job for you!', 4000); continue; }
        if (!worldOpen(s, g.to)) { s.player.bonk(-Math.sin(g.dir), -Math.cos(g.dir)); sfx('boing'); s.hud.say('nova', lockedLine(s, g.to), 4200); continue; }
        setMode(s, laneTrip(s, g));
        return;
      }
      checkFinds(s);
      for (const e of s.region.events.splice(0)) weatherEvent(s, e);
      aim();
      novaT -= dt;
      if (novaT <= 0) { novaT = 45 + Math.random() * 20; if (s.region.id === 'sparkle') s.hud.say('nova', NOVA_LINES[Math.floor(Math.random() * NOVA_LINES.length)], 4200, true); else s.hud.say('nova', REGION_LINES[s.region.id][Math.floor(Math.random() * REGION_LINES[s.region.id].length)], 4200, true); }
    },
    dispose() { card?.(); },
  };
}

// ---------------------------------------------------------------- the galaxy: regions, Star Lanes, finds

const REGION_LINES: Record<RegionId, string[]> = {
  sparkle: NOVA_LINES,
  central: [
    'Comet Central is the busiest spaceport in the galaxy. So many ships!',
    'The big wheel turns slowly. That is where the pilots live.',
    'Bonk! Those floating crates are cargo that got away.',
    'Follow the chasing lights to fly into the docking bay.',
  ],
  bloom: [
    'Bloomlings grow star-fruit on their farms. Yum!',
    'Those fluffy seed pods float all the way across space.',
    'Planet Bloom is much bigger than Jellybean. Look how small we are!',
    'The little moon is called Petal. It has its own trees!',
  ],
  crystal: [
    'Crystal Cove is the coldest world in the galaxy. Brr!',
    'The penguins at the station study ice and snow.',
    'Fly through the ice arches. Whoosh!',
    'Ice storms blow us sideways, so steer into the wind.',
  ],
  redrock: [
    'Redrock is a desert world. It hardly ever rains here.',
    'Those tall flat rocks are called mesas.',
    'In a dust storm we can’t see far, but the bracket always knows the way.',
    'The miners here dig for shiny metals.',
  ],
  mining: [
    'Old Lumpy is so big it pulls ships towards it. That’s gravity!',
    'The mining rigs dig rocks and metal out of the asteroids.',
    'Bonk! Asteroids just bounce us away. No harm done.',
    'Digger Depot is where the miners rest and refuel.',
  ],
  neon: [
    'Neon Nova never sleeps. Look at all the lights!',
    'The air is bumpy low over the city. Hold on!',
    'So many ships! This is the busiest sky in the galaxy.',
    'Zip and Zap love racing round the neon towers.',
  ],
  edge: [
    'This is the edge of the galaxy. Beyond it, nobody knows!',
    'The Gravity Bubble pulls ships in. Fly round the outside.',
    'Solar storms make the radar fuzzy. Follow the bracket instead.',
    'The space jellyfish glow to talk to each other.',
  ],
};

const REGION_COLOUR: Record<RegionId, string> = { sparkle: '#F2729B', central: '#3BA7E8', bloom: '#7BC74D', crystal: '#BFE6FF', redrock: '#D9774B', neon: '#C9A7FF', mining: '#B9AE9A', edge: '#5B3FA8' };
const REGION_ICON = (id: RegionId, locked = false): string => {
  const svgIcon = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
  if (locked) return svgIcon(`<circle cx="32" cy="32" r="22" fill="${REGION_COLOUR[id]}" opacity=".45"/><rect x="22" y="30" width="20" height="16" rx="4" fill="#66768D"/><path d="M26 30v-5a6 6 0 0 1 12 0v5" stroke="#66768D" stroke-width="4" fill="none"/>`);
  if (id === 'sparkle') return PLANET_ICON('jellybean');
  if (id === 'central') return svgIcon('<ellipse cx="32" cy="42" rx="26" ry="9" fill="none" stroke="#CBD5E1" stroke-width="5"/><ellipse cx="32" cy="42" rx="26" ry="9" fill="none" stroke="#3BA7E8" stroke-width="2"/><rect x="26" y="10" width="12" height="34" rx="5" fill="#CBD5E1"/><rect x="28.5" y="22" width="7" height="6" rx="1.5" fill="#F5A524"/><circle cx="32" cy="8" r="3" fill="#E5484D"/>');
  if (id === 'crystal') return svgIcon('<circle cx="32" cy="34" r="22" fill="#FFFFFF" stroke="#BFE6FF" stroke-width="3"/><path d="M20 40l4-14 4 14zM30 42l4-18 4 18zM40 40l3-10 3 10z" fill="#7DD3FC"/><path d="M14 22l2 2M48 16l2 2M52 30l2 2" stroke="#fff" stroke-width="3" stroke-linecap="round"/>');
  if (id === 'redrock') return svgIcon('<circle cx="32" cy="34" r="22" fill="#D9774B"/><rect x="18" y="28" width="12" height="8" rx="2" fill="#B5523B"/><rect x="36" y="36" width="10" height="7" rx="2" fill="#B5523B"/><path d="M14 44q18-6 36 0" stroke="#B5523B" stroke-width="3" fill="none"/><circle cx="46" cy="22" r="4" fill="#FFF1A8"/>');
  if (id === 'mining') return svgIcon('<path d="M10 40l8-14 12 2 6 12-10 10z" fill="#B9AE9A"/><path d="M38 20l10-4 8 8-4 10-10-2z" fill="#B9AE9A"/><circle cx="24" cy="38" r="3" fill="#FFD84D"/><path d="M36 44l14 10M46 44l-4 12" stroke="#FFD84D" stroke-width="4" stroke-linecap="round"/>');
  if (id === 'neon') return svgIcon('<circle cx="32" cy="36" r="22" fill="#1C1A4A"/><rect x="20" y="22" width="6" height="22" fill="#F2729B"/><rect x="29" y="16" width="6" height="28" fill="#7DD3FC"/><rect x="38" y="26" width="6" height="18" fill="#FFD84D"/><path d="M12 44h40" stroke="#8B5CF6" stroke-width="3"/>');
  if (id === 'edge') return svgIcon('<circle cx="32" cy="32" r="24" fill="#1C1A4A"/><circle cx="28" cy="34" r="11" fill="#5B3FA8"/><ellipse cx="28" cy="34" rx="17" ry="5" fill="none" stroke="#2EC4B6" stroke-width="2.5" transform="rotate(-20 28 34)"/><circle cx="48" cy="18" r="2.5" fill="#FFF1A8"/><circle cx="14" cy="16" r="2" fill="#BFE6FF"/><circle cx="50" cy="46" r="1.8" fill="#C9A7FF"/>');
  return svgIcon('<circle cx="32" cy="34" r="22" fill="#7BC74D"/><circle cx="24" cy="28" r="5" fill="#86CC63"/><circle cx="40" cy="42" r="4" fill="#7DD3FC"/><path d="M32 12q6-8 12-6-2 8-12 6z" fill="#5DB143"/><ellipse cx="32" cy="34" rx="30" ry="7" fill="none" stroke="#86CC63" stroke-width="3" transform="rotate(-12 32 34)"/>');
};

const SKYE_FACE = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="34" r="22" fill="#8B5CF6"/><ellipse cx="32" cy="40" rx="13" ry="9" fill="#C9A7FF"/><circle cx="25" cy="31" r="5" fill="#FFFFFF"/><circle cx="39" cy="31" r="5" fill="#FFFFFF"/><circle cx="26" cy="32" r="2.6" fill="#23324A"/><circle cx="40" cy="32" r="2.6" fill="#23324A"/><path d="M27 41q5 4 10 0" stroke="#23324A" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M10 30q0-20 22-20t22 20" stroke="#2F3B52" stroke-width="4" fill="none"/><rect x="6" y="28" width="7" height="12" rx="3" fill="#2F3B52"/><path d="M10 40q2 10 14 10" stroke="#2F3B52" stroke-width="3" fill="none"/><circle cx="25" cy="50" r="2.5" fill="#E5484D"/></svg>';
const BLOOMLING_FACE = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M32 14q8-10 16-6-4 10-16 6z" fill="#5DB143"/><rect x="31" y="12" width="2.5" height="10" fill="#5DB143"/><circle cx="32" cy="38" r="20" fill="#F5A524"/><circle cx="25" cy="35" r="5" fill="#FFFFFF"/><circle cx="39" cy="35" r="5" fill="#FFFFFF"/><circle cx="26" cy="36" r="2.6" fill="#23324A"/><circle cx="40" cy="36" r="2.6" fill="#23324A"/><path d="M26 45q6 5 12 0" stroke="#23324A" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';
FACES.skye = SKYE_FACE;
FACES.bloomling = BLOOMLING_FACE;
// Dusty, who runs Redrock Outpost (a meerkat in goggles), and Digger, the mining robot
FACES.dusty = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><ellipse cx="32" cy="40" rx="17" ry="19" fill="#D9A066"/><ellipse cx="32" cy="46" rx="10" ry="9" fill="#FFF4DC"/><circle cx="17" cy="24" r="5" fill="#A86B3C"/><circle cx="47" cy="24" r="5" fill="#A86B3C"/><rect x="14" y="28" width="36" height="5" rx="2.5" fill="#A86B3C"/><circle cx="24" cy="31" r="7" fill="#3BA7E8" stroke="#2F3B52" stroke-width="3"/><circle cx="40" cy="31" r="7" fill="#3BA7E8" stroke="#2F3B52" stroke-width="3"/><ellipse cx="32" cy="42" rx="3" ry="2.2" fill="#23324A"/><path d="M28 48q4 3 8 0" stroke="#23324A" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';
FACES.digger = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><rect x="31" y="4" width="2.5" height="10" fill="#94A3B8"/><circle cx="32" cy="5" r="3" fill="#7BC74D"/><rect x="12" y="14" width="40" height="36" rx="10" fill="#FFD84D"/><rect x="18" y="22" width="28" height="14" rx="7" fill="#2F3B52"/><circle cx="25" cy="29" r="4" fill="#2EC4B6"/><circle cx="39" cy="29" r="4" fill="#2EC4B6"/><rect x="24" y="41" width="16" height="4" rx="2" fill="#A86B3C"/><rect x="6" y="26" width="6" height="12" rx="3" fill="#94A3B8"/><rect x="52" y="26" width="6" height="12" rx="3" fill="#94A3B8"/></svg>';

/** Who meets you at each far world, and what the place card says. */
const WORLD_INFO: Partial<Record<RegionId, { host: string; line: string; first: string; again: string; card: string }>> = {
  crystal: { host: 'penguin', card: '#BFE6FF', line: 'You landed at Crystal Cove Station. The penguins study ice and snow here.', first: 'Brr! Welcome to Crystal Cove, Captain! Watch out for ice storms. Fly through the ring to land.', again: 'Welcome back to Crystal Cove! Wrap up warm.' },
  redrock: { host: 'dusty', card: '#FFF4DC', line: 'You landed at Redrock Outpost. The miners here dig for shiny metals.', first: 'Howdy! Welcome to Redrock. Dust storms make it hard to see, so follow the bracket. Fly through the ring to land.', again: 'Welcome back to Redrock, partner!' },
  mining: { host: 'digger', card: '#FFF8EC', line: 'You landed at Digger Depot, in the middle of the Astro Mining Zone.', first: 'Beep boop! Welcome to the Astro Mining Zone. Old Lumpy pulls ships in, so fly round it. Fly through the ring to land.', again: 'Beep! Welcome back to the Mining Zone.' },
  neon: { host: 'zipzap', card: '#CBD5E1', line: 'You landed at Neon Spaceport. The city lights never go out!', first: 'Zip here! Welcome to Neon Nova, the city of lights. The air is bumpy low over the city. Fly through the ring to land.', again: 'Zoom! Welcome back to Neon Nova!' },
  edge: { host: 'whale', card: '#CBD5E1', line: 'You landed at Edge Outpost, the last station before the end of the galaxy.', first: 'Hello, little ship. Welcome to Galaxy Edge. Keep clear of the Gravity Bubble. Fly through the ring to land.', again: 'Welcome back to the edge of everything.' },
};

const WEATHER_ICON: Record<WeatherKind, string> = {
  ice: '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M16 26a12 12 0 0 1 22-7 9 9 0 0 1 12 9H16z" fill="#FFFFFF" stroke="#BFE6FF" stroke-width="2"/><path d="M22 36v14M17 43h10M19 39l6 8M25 39l-6 8M40 36v14M35 43h10M37 39l6 8M43 39l-6 8" stroke="#3BA7E8" stroke-width="2.4" stroke-linecap="round"/></svg>',
  dust: '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M8 22h34q8 0 8-6t-8-6M8 34h44q8 0 8 6t-8 6M8 46h26" stroke="#D9774B" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="48" cy="26" r="3" fill="#D9A066"/><circle cx="40" cy="54" r="2.5" fill="#D9A066"/></svg>',
  bumpy: '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M6 24q6-8 12 0t12 0 12 0 12 0 6 0M6 40q6-8 12 0t12 0 12 0 12 0 6 0" stroke="#7DD3FC" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M28 50l-4 8M38 50l-4 8" stroke="#BFE6FF" stroke-width="3" stroke-linecap="round"/></svg>',
  solar: '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="30" cy="32" r="12" fill="#FFD84D"/><path d="M30 8v8M30 48v8M6 32h8M46 32h8M13 15l6 6M41 43l6 6M13 49l6-6M41 21l6-6" stroke="#F5A524" stroke-width="4" stroke-linecap="round"/><path d="M46 44l8-6-2 8 8-4" stroke="#E5484D" stroke-width="3" fill="none" stroke-linejoin="round"/></svg>',
  gravity: '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="10" fill="#8B5CF6"/><circle cx="32" cy="32" r="18" fill="none" stroke="#C9A7FF" stroke-width="3" stroke-dasharray="5 5"/><circle cx="32" cy="32" r="26" fill="none" stroke="#C9A7FF" stroke-width="2" stroke-dasharray="3 6" opacity=".7"/></svg>',
};
const WEATHER_LINES: Record<WeatherKind, [string, string]> = {
  ice: ['An ice storm! The wind pushes us sideways. Steer into it!', 'The ice storm is over. Lovely and calm again.'],
  dust: ['A dust storm! We can’t see far. Follow the bracket, it always knows the way.', 'The dust is settling. We can see again!'],
  bumpy: ['A big gale over Neon Nova! It’s going to be bumpy. Hold on!', 'The gale has gone. Smooth flying again.'],
  solar: ['A solar storm! The radar has gone fuzzy. Follow the bracket instead.', 'The solar storm is over. The radar is working again.'],
  gravity: ['', ''],
};
const WEATHER_NAMES: Record<WeatherKind, string> = { ice: 'Ice storm', dust: 'Dust storm', bumpy: 'Bumpy air', solar: 'Solar storm', gravity: 'Gravity' };

/** Fog, tint, radar static and pushes from the weather where the ship is now. */
const weatherFog = new THREE.FogExp2('#ffffff', 0);
function applyWeather(s: Session) {
  const w = s.region.weather;
  const name = s.mode?.name ?? '';
  const out = !w || name === 'inside' || name === 'lane' || name === 'hangar' || name.startsWith('patrol') || s.camOverride;
  if (out) {
    if (s.wx) { s.wx = null; s.stage.scene.fog = null; s.hud.tint('transparent', 0); s.hud.radarFuzz(0); s.hud.weather(null); }
    return;
  }
  const fx = w!.fx;
  s.wx = fx;
  if (fx.fog > 0.0005) { weatherFog.color.set(fx.fogColour); weatherFog.density = fx.fog; s.stage.scene.fog = weatherFog; }
  else s.stage.scene.fog = null;
  s.hud.tint(fx.tint, fx.tintAmount);
  s.hud.radarFuzz(fx.fuzz);
  const kind: WeatherKind = w!.kind;
  if (kind === 'gravity' || (kind === 'solar' && fx.storm < 0.3)) {
    const pulled = Math.hypot(fx.pull.x, fx.pull.z) > 1;
    s.hud.weather(pulled ? WEATHER_ICON.gravity : null, WEATHER_NAMES.gravity);
  } else s.hud.weather(fx.storm > 0.3 ? WEATHER_ICON[kind] : null, WEATHER_NAMES[kind]);
}

/** Meteor showers and storms starting or ending. */
function weatherEvent(s: Session, e: string) {
  if (e === 'shower') { s.hud.say('nova', 'A meteor shower! Look at them zoom. They are far away, so we are safe.', 4500); return; }
  const w = s.region.weather;
  if (!w) return;
  if (e === 'storm-start') { sfx('whoosh'); s.hud.say('nova', WEATHER_LINES[w.kind][0], 4600); }
  if (e === 'storm-end') s.hud.say('nova', WEATHER_LINES[w.kind][1], 3200);
}

/** Can the Star Lane to this world be flown? (Far worlds open with reputation.) */
const worldOpen = (s: Session, id: RegionId) => lanesOpen(s) && s.bank.wallet.rep >= REGION_REP[id];
function lockedLine(s: Session, id: RegionId): string {
  const need = REGION_REP[id] - s.bank.wallet.rep;
  return `Collect ${need} more thank-you ${need === 1 ? 'stamp' : 'stamps'} to open ${REGION_NAMES[id]}!`;
}
/** Padlocks on the Star Lanes to worlds that are still closed. */
function showLocks(s: Session) {
  for (const g of s.region.gates) { const lock = g.group.userData.lock as THREE.Object3D | undefined; if (lock) lock.visible = lanesOpen(s) && !worldOpen(s, g.to); gateSign(g, REGION_ICON(g.to)); }
}

const lanesOpen = (s: Session) => !!s.save.done.cake;

function getRegion(s: Session, id: RegionId): Region {
  let r = s.regions[id];
  if (!r) {
    r = id === 'central' ? buildCentral() : id === 'bloom' ? buildBloom() : buildWorld(id as 'crystal');
    r.group.visible = false;
    s.stage.scene.add(r.group);
    s.regions[id] = r;
    s.bakers.set(r.group, bakeWhenSettled(r.group));
  }
  return r;
}

/** Where the bracket and trail point while roaming. */
function roamTarget(s: Session): { x: number; z: number } | null {
  if (s.route) {
    const hop = nextHop(s.region.id, s.route);
    if (!hop) s.route = null;
    else { const g = s.region.gates.find((x) => x.to === hop); if (g) return { x: g.x, z: g.z }; }
  }
  if (s.region.id === 'sparkle') return nextJob(s) ? ringTarget(s, 'jellybean') : null;
  const sp = s.region.spots[0];
  return sp && !s.spotDone ? { x: sp.x, z: sp.z } : null;
}

/** Puts the ship into another region, coming out of the Star Lane from `from`. */
function enterRegion(s: Session, to: RegionId, from: RegionId | null) {
  s.region.group.visible = false;
  s.region = to === 'sparkle' ? s.regions.sparkle! : getRegion(s, to);
  s.region.group.visible = true;
  s.look.setPalette(s.region.palette);
  s.look.showGiant(to === 'sparkle' || to === 'central' || to === 'mining');
  s.spotDone = false;
  // A fresh visit starts calm, with the first storm a little way in (and none at all in Little Courier)
  s.region.weather?.calm();
  s.region.weather?.still(little(s));
  showLocks(s);
  const g = from ? s.region.gates.find((x) => x.to === from) : null;
  if (g) s.player.place(g.x - Math.sin(g.dir) * 20, g.z - Math.cos(g.dir) * 20, g.dir + Math.PI);
  s.player.speed = Math.max(s.player.speed, s.player.cruise * 0.8);
  s.player.ux = s.player.fx * s.player.speed; s.player.uz = s.player.fz * s.player.speed;
  s.cam.snap(s.player);
  const first = !s.save.regions.includes(to);
  if (first) { s.told.add('new-' + to); s.save.regions.push(to); commit(); town.report({ game: 'comet', event: 'region_visited', data: { region: to } }, s.profile); }
  if (s.route === to) s.route = null;
}

/** `waiting` is a job that carries on afterwards: it is only put away if the child leaves on the way. */
function laneTrip(s: Session, gate: Gate, then?: () => Mode, waiting?: Mode): Mode {
  const from = s.region.id;
  sfx('whoosh');
  tune([0, 5, 9, 12, 17], { step: 0.06, volume: 0.08 });
  s.target = null;
  s.region.group.visible = false;
  // A tunnel of glowing rings rushing past
  const tunnel = new THREE.Group();
  const cols = ['#8B5CF6', '#2EC4B6', '#F2729B', '#F5A524'];
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(11, 0.5, 8, 40), new THREE.MeshBasicMaterial({ color: cols[i % 4], transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    tunnel.add(m); rings.push(m);
  }
  s.stage.scene.add(tunnel);
  const flash = h('div', { class: 'comet-flash' });
  s.root.append(flash);
  let t = 0, swapped = false;
  const DUR = 2.6;
  if (!s.told.has('lane')) { s.told.add('lane'); s.hud.say('nova', 'Wheee! Star Lanes are space tunnels between places.', 3200); }
  return {
    name: 'lane',
    update(dt) {
      t += dt;
      const p = s.player;
      p.speed = 80; p.turnRate *= 0.9;
      p.ux = p.fx * p.speed; p.uz = p.fz * p.speed; p.boosting = true;
      p.x += p.ux * dt; p.z += p.uz * dt;
      p.sync(dt, s.t);
      rings.forEach((m, i) => {
        const d = ((i * 14 - t * 140) % (26 * 14) + 26 * 14) % (26 * 14) - 30;
        m.position.set(p.x + p.fx * d, Math.sin(i * 0.7 + t * 3) * 1.2, p.z + p.fz * d);
        m.rotation.set(0, p.h, i * 0.3 + t);
      });
      flash.style.opacity = String(t > DUR - 0.5 ? Math.min(1, (t - (DUR - 0.5)) / 0.35) : 0);
      if (t >= DUR && !swapped) {
        swapped = true;
        enterRegion(s, gate.to, from);
        sfx('sparkle');
        if (then) { setMode(s, then()); return; }
        const pending = s.pendingJob && STOPS[s.pendingJob.from].region === gate.to ? s.pendingJob : null;
        if (pending || !s.route) s.pendingJob = null;
        if (pending) { const flying = !!s.auto; setMode(s, roam(s)); startJob(s, pending, flying); }
        else setMode(s, roam(s, arrivalLine(s)));
      }
    },
    dispose() {
      if (!swapped) waiting?.dispose();
      s.stage.scene.remove(tunnel);
      for (const m of rings) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
      flash.classList.add('out');
      setTimeout(() => flash.remove(), 600);
    },
  };
}

function arrivalLine(s: Session): [string, string] {
  const id = s.region.id;
  const first = s.told.has('new-' + id) && !s.told.has('arrive-' + id);
  s.told.add('arrive-' + id);
  if (id === 'central') return ['skye', first ? 'Welcome to Comet Central, the busiest spaceport in the galaxy! Follow the lights into the docking bay.' : 'Welcome back to Comet Central, Captain!'];
  if (id === 'bloom') return ['bloomling', first ? 'Hello! Welcome to Planet Bloom! Fly through the ring to land.' : 'Hooray, you came back to Planet Bloom!'];
  const info = WORLD_INFO[id];
  if (info) return [info.host, first ? info.first : info.again];
  return ['gran', 'Welcome home to the Sparkle System, Captain!'];
}

function checkFinds(s: Session) {
  const p = s.player;
  for (const f of s.region.finds) {
    const key = `${s.region.id}:${f.id}`;
    if (s.save.finds.includes(key)) continue;
    const d = Math.hypot(f.x - p.x, f.z - p.z);
    if (d < 70 && !s.told.has('near-' + key)) { s.told.add('near-' + key); s.hud.say('nova', 'Ooh! Something interesting is close by. Can you find it?', 3500); }
    if (d > 16) continue;
    s.save.finds.push(key);
    s.save.stars += 1;
    commit();
    sfx('sparkle'); sfx('coin');
    s.hud.big('Found it!', '#FFF1A8');
    s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(f.x, 1, f.z), '#FFF1A8'));
    town.report({ game: 'comet', event: 'find_found', data: { find: key } }, s.profile);
    const n = s.save.finds.filter((k) => k.startsWith(s.region.id + ':')).length;
    s.hud.say('nova', `${f.line} (+1 star. ${n} of ${FIND_COUNT[s.region.id]} found here.)`, 5000);
  }
}

// Docking at Comet Central: line up with the lights, then fly in gently

const DOCK_SPEED = 24;
function dockZone(s: Session): { spot: Spot; inZone: boolean; aligned: boolean } | null {
  const spot = s.region.spots.find((x) => x.kind === 'dock');
  if (!spot) return null;
  const p = s.player;
  const along = (p.z - spot.z), side = p.x - spot.x;
  const head = Math.abs(Math.atan2(Math.sin(p.h - spot.dir), Math.cos(p.h - spot.dir)));
  const inZone = along > 0 && along < 95 && Math.abs(side) < 34 && head < 1.1;
  const aligned = Math.abs(side) < 4.5 && head < 0.3;
  return { spot, inZone, aligned };
}
const dockOk = (s: Session) => { const z = dockZone(s); return !!z && z.aligned && s.player.speed <= DOCK_SPEED + 0.5; };

/** Flight Assist (or Easy) flies the last bit into the dock for you. */
function dockAssist(s: Session): FlyControls | null {
  if (s.mode?.name !== 'roam' || TEST.autopilot) return null;
  const z = dockZone(s);
  if (!z) return null;
  s.region.dockHint?.(z.inZone ? (z.aligned && s.player.speed <= DOCK_SPEED + 0.5 ? 2 : 1) : 0);
  if (!z.inZone || (s.save.flight.pilot && !s.ctx.assist && !little(s))) return null;
  if (!s.told.has('dock-assist')) { s.told.add('dock-assist'); s.hud.say('skye', 'Docking assist on! Your ship will line itself up. Lovely flying.', 3500); }
  const p = s.player;
  const aimZ = Math.max(z.spot.z, p.z - 22);
  // Creeps in at docking speed (the ship needs a little Go now it no longer cruises by itself)
  return { turn: steerTo(p, z.spot.x, aimZ), throttle: p.speed > DOCK_SPEED - 4 ? -1 : p.speed < DOCK_SPEED - 7 ? 0.3 : 0, boost: false };
}

function bounceOffDock(s: Session) {
  const z = dockZone(s);
  // Push clear of the mouth and stop, so a bounce never turns into a dock
  if (z) s.player.z = z.spot.z + 3;
  s.player.stop();
  s.player.bonk(0, 1);
  s.dockCool = 1.5;
  sfx('boing');
  s.hud.say('skye', z && !z.aligned ? 'Line up with the lights first, then fly straight in!' : 'Whoa, too fast to dock! Brake a little, then fly in gently.', 3500);
}

// Cards at Comet Central and Planet Bloom

function findsRow(s: Session, id: RegionId): HTMLElement {
  const row = h('div', { class: 'comet-finds', 'aria-label': 'Things to find here' });
  const region = id === 'sparkle' ? s.regions.sparkle! : getRegion(s, id);
  for (const f of region.finds) {
    const got = s.save.finds.includes(`${id}:${f.id}`);
    row.append(h('span', { class: `find${got ? ' got' : ''}`, title: got ? f.name : 'Not found yet' }, got ? h('span', { html: STAR }) : h('b', {}, '?')));
  }
  return row;
}

function placeCard(s: Session, sp: Spot, onClose: () => void): () => void {
  sfx('sparkle');
  s.player.stop();
  const central = s.region.id === 'central';
  const info = WORLD_INFO[s.region.id];
  const card = h('div', { class: 'card event-card comet-card', role: 'dialog', 'aria-label': sp.name });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = `linear-gradient(180deg, ${info ? info.card : central ? '#BFE6FF' : '#FFF4DC'}, #FFF8EC 55%)`;
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: REGION_ICON(s.region.id) }), h('h2', {}, sp.name), h('span', { class: 'host', html: info ? FACES[info.host] : central ? SKYE_FACE : BLOOMLING_FACE })));
  card.append(h('p', { class: 'comet-board-note' }, info ? info.line : central ? 'Docked! This is the biggest spaceport in the galaxy.' : 'You landed at Bloom Market. The Bloomlings grow star-fruit here.'));
  card.append(findsRow(s, s.region.id));
  const close = () => {
    panel.remove();
    // Leave the dock or ring flying outwards
    s.player.place(sp.x - Math.sin(sp.dir) * 16, sp.z - Math.cos(sp.dir) * 16, sp.dir + Math.PI);
    s.cam.snap(s.player);
    onClose();
  };
  const row = h('div', { class: 'row' });
  // A world's own station has cargo to send (Dispatch Office level 3)
  const stop = REGIONAL_FROM.find((id) => STOPS[id].region === s.region.id);
  if (stop) row.append(withPic(button({ label: 'Cargo here', aria: `Cargo from ${STOPS[stop].name}`, colour: 'blue', big: true, onClick: () => {
    sfx('tap');
    panel.style.display = 'none';
    regionalCard(s, stop, () => { panel.style.display = ''; }, (c, token) => { close(); startCargo(s, c, token); });
  } }), CARGO_ICONS.parcel));
  row.append(button({ icon: 'play', label: 'Fly', aria: 'Fly on', colour: 'green', big: true, onClick: close }));
  card.append(row);
  s.root.append(panel);
  if (info) s.hud.say(info.host, `Welcome to ${sp.name}, Captain!`, 3500);
  else s.hud.say(central ? 'skye' : 'bloomling', central ? 'Hello, Captain! I am Skye, the dockmaster. Welcome aboard!' : 'Hello hello! Welcome to Bloom Market!', 3500);
  return () => panel.remove();
}

// ---------------------------------------------------------------- inside Comet Central

const ROCKS_PIC = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="22" r="12" fill="#B9AE9A"/><circle cx="17" cy="19" r="3" fill="#B9AE9A"/><circle cx="46" cy="18" r="8" fill="#C9A7FF"/><circle cx="40" cy="46" r="10" fill="#B9AE9A"/></svg>';
const FIND_PIC = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="26" cy="26" r="16" fill="#BFE6FF" stroke="#3BA7E8" stroke-width="6"/><path d="M38 38l16 16" stroke="#3BA7E8" stroke-width="8" stroke-linecap="round"/><path d="M26 18l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="#FFD84D"/></svg>';
const iconOf = (id: BayId) => BAY_ICONS[id].replace('width="128" height="128"', 'class="icon"');

const CLOSED_LINES: Partial<Record<BayId, string>> = {
  race: 'The Race Desk opens soon. Zip and Zap are practising!',
  shop: 'The Pilot Shop opens soon, with helmets and suits for you.',
};

/** Driving the hover-cart round the concourse inside Comet Central. */
function insideMode(s: Session): Mode {
  if (!s.inside) {
    s.inside = buildInterior({ animal: s.profile.animal, colour: s.profile.colour }, s.save.ship.trim);
    s.bakers.set(s.inside.group, bakeWhenSettled(s.inside.group));
  }
  const im = s.inside;
  s.stage.scene.add(im.group);
  const showShip = () => {
    im.setShip(makeShip(s).group);
    const w = s.bank.wallet;
    im.setFleet(Object.keys(w.ships).filter((id) => id !== w.active && !Object.values(w.crew).some((m) => m.trip?.ship === id)).slice(0, 2).map((id) => makeShip(s, id, true).group));
  };
  showShip();
  s.region.group.visible = false;
  s.player.model!.group.visible = false;
  s.player.stop();
  s.cargo.visible = false;
  s.look.showGiant(false);
  s.camOverride = true;
  s.target = null;
  s.hud.showRadar(false, true);
  s.hud.showBeam(false);
  s.hud.showMap(false);
  s.hud.job(null);
  s.auto = null;
  s.focus = im.cart;
  im.placeAt('dock');
  im.chase(s.stage.camera, 1, true);
  sfx('sparkle');
  tune([0, 4, 7, 12], { step: 0.09, volume: 0.07 });
  let view: 'cart' | 'hangar' | 'showroom' | 'card' = 'cart';
  let closeCard: (() => void) | null = null;
  let left = false;
  const exitBtn = button({ aria: 'Back to your ship', colour: 'white', round: true, onClick: () => { sfx('tap'); leave(); } });
  exitBtn.innerHTML = shipIcon(s.save.ship);
  exitBtn.classList.add('comet-exit-btn');
  s.root.querySelector('.topbar .spacer')?.after(exitBtn);
  const first = !s.told.has('inside');
  s.told.add('inside');
  s.hud.say('skye', first ? 'Welcome inside Comet Central! Hop in the hover-cart and drive to a glowing pad.' : 'Welcome back inside, Captain!', 4800);

  const panelOpen = (on: boolean) => s.root.classList.toggle('comet-in-panel', on);
  const back = () => { closeCard = null; view = 'cart'; panelOpen(false); im.chase(s.stage.camera, 1, true); };
  const card = (open: (done: () => void) => () => void) => { view = 'card'; panelOpen(true); closeCard = open(back); };

  function leave(then?: () => void) {
    if (left) return;
    closeCard?.();
    document.querySelector('.garage-panel')?.remove();
    const sp = s.region.spots.find((x) => x.kind === 'dock')!;
    setMode(s, roam(s));
    s.player.place(sp.x - Math.sin(sp.dir) * 16, sp.z - Math.cos(sp.dir) * 16, sp.dir + Math.PI);
    s.player.stop();
    s.dockCool = 1.5;
    s.cam.snap(s.player);
    s.stage.camera.fov = 58; s.stage.camera.updateProjectionMatrix();
    then?.();
  }

  const bay = (id: BayId) => {
    s.inside!.cart.v = 0;
    if (id === 'dock') { sfx('pop'); leave(() => s.hud.say('skye', 'Safe flying, Captain! Come back soon.', 3000)); return; }
    sfx('sparkle');
    if (id === 'hangar') {
      view = 'hangar';
      panelOpen(true);
      const many = Object.keys(s.bank.wallet.ships).length > 1;
      s.hud.say('skye', many ? 'Your ships, on the turntables! Pick one to fly, or visit the Workshop.' : 'Your ship, on the turntable! Paint it, or visit the Workshop for upgrades.', 4200);
      closeCard = openHangar(s.root, { save: s.save, bank: s.bank, onChange: () => { rebuildShip(s); showShip(); s.player.model!.group.visible = false; }, onDone: () => { closeCard = null; hangarDone(s); back(); } });
      return;
    }
    if (id === 'showroom') {
      view = 'showroom';
      panelOpen(true);
      const w = s.bank.wallet;
      s.hud.say('skye', Object.keys(w.ships).length > 1 || w.credits >= 600 ? 'Welcome to the Showroom! Tap the arrows to see every ship. Drag to spin it.' : 'Welcome to the Showroom! Earn tokens at the Cargo Terminal to buy a new ship.', 5200);
      const unspin = spinDrag(s, (by) => im.spinShowroom(by));
      const shut = openShowroom(s.root, {
        bank: s.bank, paint: s.save.ship,
        show: (sid, owned) => im.setShowroomShip(makeShip(s, sid, owned).group),
        onActive: () => { rebuildShip(s); showShip(); s.player.model!.group.visible = false; },
        say: (line) => s.hud.say('skye', line, 4200),
        onDone: () => { unspin(); im.setShowroomShip(null); closeCard = null; back(); },
      });
      closeCard = () => { unspin(); shut(); };
      return;
    }
    if (id === 'mission') { card((done) => missionCard(s, done, (j, fly) => leave(() => goJob(s, j, fly)), () => leave(() => galaxyMap(s)))); return; }
    if (id === 'office') { card((done) => officeCard(s, done)); return; }
    if (id === 'cargo') { card((done) => cargoTerminalCard(s, done, (c, token) => leave(() => { startCargo(s, c, token); }))); return; }
    sfx('boing');
    s.hud.say('skye', CLOSED_LINES[id] ?? 'Opening soon!', 3600);
  };

  return {
    name: 'inside',
    update(dt, t) {
      const c = view === 'cart' ? (() => {
        const turn = THREE.MathUtils.clamp(input.move.x * SENS[s.save.flight.sens], -1, 1);
        const throttle = input.held('brake') ? -1 : input.held('go') ? 1 : input.move.y;
        return { turn, throttle, boost: input.held('a') };
      })() : null;
      const hit = im.update(dt, t, c);
      if (view === 'hangar') im.hangarCam(s.stage.camera, s.root.clientWidth > s.root.clientHeight);
      else if (view === 'showroom') im.showroomCam(s.stage.camera, s.root.clientWidth > s.root.clientHeight);
      else im.chase(s.stage.camera, dt);
      if (hit && view === 'cart') bay(hit);
      const chat = view === 'cart' ? im.chat(t) : null;
      if (chat) s.hud.say(chat[0], chat[1], 3800);
    },
    dispose() {
      left = true;
      closeCard?.();
      panelOpen(false);
      document.querySelector('.garage-panel')?.remove();
      exitBtn.remove();
      s.stage.scene.remove(im.group);
      s.region.group.visible = true;
      s.player.model!.group.visible = true;
      s.cargo.visible = true;
      s.look.showGiant(s.region.id !== 'bloom');
      s.camOverride = false;
      s.focus = null;
      s.hud.showRadar(true);
      s.hud.showBeam(true);
      s.hud.showMap(lanesOpen(s));
    },
  };
}

const LOTS = 'That’s lots of tokens today! More tomorrow.';
const FLY_US = 'I’ll fly us there! Move the stick if you want to fly.';
const nextJob = (s: Session) => nextStoryJob(s.save.done, s.bank.wallet.rep);
function missionCard(s: Session, done: () => void, pick: (j: JobDef, fly?: boolean) => void, map: () => void): () => void {
  const card = h('div', { class: 'card event-card comet-card comet-flying', role: 'dialog', 'aria-label': 'Mission Control' });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = 'linear-gradient(180deg, #BFE6FF, #FFF8EC 55%)';
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: iconOf('mission') }), h('h2', {}, 'Mission Control'), h('span', { class: 'host', html: SKYE_FACE })));
  card.append(h('p', { class: 'comet-board-note' }, 'Pick a job, or plan a trip on the galaxy map.'));
  const close = () => panel.remove();
  const row = h('div', { class: 'comet-pick', role: 'group' });
  const tile = (label: string, aria: string, pic: string, fn: () => void) => {
    const b = h('button', { class: 'comet-pick-tile', type: 'button', 'aria-label': aria }, h('span', { class: 'pic', html: pic }), h('b', {}, label));
    b.addEventListener('click', () => { sfx('tap'); close(); fn(); });
    row.append(b);
  };
  tile('Job board', 'Job board', BOX, () => boardCard(s, done, pick));
  tile('Galaxy map', 'Galaxy map', MAP_ICON, map);
  const nj = nextJob(s);
  tile('Gran’s chapters', 'Gran’s chapters: the story jobs', FACES.gran, () => storyCard(s, done, pick));
  if (little(s) && nj) card.append(nextJobButton(nj, jobIcon(nj), () => { close(); pick(nj, true); }));
  card.append(row);
  card.append(h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', aria: 'Back', colour: 'white', big: true, onClick: () => { close(); done(); } })));
  s.root.append(panel);
  s.hud.say('skye', 'This is Mission Control. Every job in the galaxy starts here!', 3600);
  return close;
}

/** Gran's Chapter Map on its own card (at Mission Control). */
function storyCard(s: Session, done: () => void, pick: (j: JobDef, fly?: boolean) => void) {
  const card = h('div', { class: 'card event-card comet-card comet-chapter-card', role: 'dialog', 'aria-label': 'Gran’s Chapters' });
  const panel = h('div', { class: 'panel' }, card);
  s.root.append(panel);
  chapterMap(card, {
    done: s.save.done, rep: s.bank.wallet.rep, ...mapPics(s),
    pick: (j) => { panel.remove(); pick(j); },
    next: (j) => { panel.remove(); pick(j, little(s)); },
    buttons: () => [button({ icon: 'back', label: 'Back', aria: 'Back', colour: 'white', big: true, onClick: () => { panel.remove(); done(); } })],
  });
}
const mapPics = (s: Session) => ({ gran: FACES.gran, stamp: REP_ICON, world: (id: RegionKey) => REGION_ICON(id), jobPic: jobIcon, say: (line: string) => s.hud.say('gran', line, 4200) });

/** Whose face is on each stamp: the people from the story jobs first, then the customers in turn. */
function stampFaces(s: Session): string[] {
  const story = s.bank.wallet.story.flatMap((id) => { const j = JOBS.find((x) => x.id === id); return j ? Array<string>(storyRep(id)).fill(j.kind === 'nest' ? 'glint' : hostOf(j.to)) : []; });
  const cargo = ['whale', 'owl', 'bloomling', 'penguin', 'gran', 'skye', 'dusty', 'zipzap', 'digger'];
  return Array.from({ length: s.bank.wallet.rep }, (_, i) => FACES[story[i] ?? cargo[(i - story.length) % cargo.length]]);
}

function officeCard(s: Session, done: () => void): () => void {
  const findsTotal = Object.values(FIND_COUNT).reduce((a, b) => a + b, 0);
  const statsTiles = () => {
    const tiles: [string, string, string][] = [
      [BOX, String(s.save.deliveries), 'Deliveries'],
      [STAR, String(s.save.stars), 'Stars'],
      [FACES.gran, `${Object.keys(s.save.done).length}/${JOBS.length}`, 'Story jobs'],
      [FIND_PIC, `${s.save.finds.length}/${findsTotal}`, 'Finds'],
      [MAP_ICON, `${new Set(['sparkle', ...s.save.regions]).size}/8`, 'Places'],
      [ROCKS_PIC, String(Math.max(s.save.patrolBest ?? 0, legacyPatrolBest(s.profile) ?? 0)), 'Patrol best'],
    ];
    return h('div', { class: 'comet-stats' }, ...tiles.map(([pic, n, label]) => h('div', { class: 'stat', 'aria-label': `${label}: ${n}` }, h('span', { class: 'pic', html: pic }), h('b', {}, n), h('span', {}, label))));
  };
  const close = openCompany(s.root, {
    bank: s.bank, name: s.profile.name, stopIcon: STOP_ICON,
    say: (line) => s.hud.say('skye', line, 4200),
    onDone: done,
    now: () => Date.now() + s.bank.skew,
    simple: little(s),
    stamps: stampFaces(s), worldIcon: REGION_ICON, worldName: (id) => REGION_NAMES[id],
  }, statsTiles);
  const back = little(s) ? [] : tripsBack(s.bank.wallet, Date.now() + s.bank.skew);
  s.hud.say('skye', back.length ? `${back.join(' and ')} ${back.length === 1 ? 'is' : 'are'} back! Collect the pay under Pilots.` : little(s) ? 'Your Courier Office! Look at everything you have done.' : 'Your Courier Office! Your card, Courier HQ and your pilots.', 4200);
  return close;
}

// ---------------------------------------------------------------- cargo contracts (the Cargo Terminal)

const STOP_ICON = (id: StopId) => STOPS[id].region === 'sparkle' ? PLANET_ICON(id as PlanetId) : REGION_ICON(STOPS[id].region);
const GRADE_WORD = { super: 'Super delivery!', great: 'Great delivery!', good: 'Delivered!' } as const;
const CLOCK_PIC = () => TAG_ICON.rush;

/** One contract on a board: cargo, route, load, pay; tap to load it (or hear why not). */
function contractTile(s: Session, c: Contract, w: { done: string[]; rep: number }, cap: number, load: () => void, deskLock: string | null = null): HTMLElement {
    const isDone = w.done.includes(c.id);
    const tooBig = c.crates > cap;
    const locked = w.rep < c.need || !!deskLock;
    const tags = [
      ...(c.rush ? [h('span', { class: 'tag rush', html: CLOCK_PIC() })] : []),
      ...(CARGO[c.kind].heavy ? [h('span', { class: 'tag', html: HEAVY_TAG })] : []),
      ...(CARGO[c.kind].fragile ? [h('span', { class: 'tag fragile', html: TAG_ICON.fragile })] : []),
      ...Array.from({ length: c.crates }, () => h('span', { class: 'tag box', html: BOX })),
    ];
    const plain = little(s);
    const b = h('button', { class: `comet-board-job${plain ? ' plain' : ''}${isDone ? ' done' : ''}${tooBig || locked ? ' locked' : ''}`, type: 'button', 'aria-label': `${CARGO[c.kind].name} to ${STOPS[c.to].name}, ${c.crates} ${c.crates === 1 ? 'crate' : 'crates'}${c.rush ? ', rush' : ''}${isDone ? ', done today' : ''}${deskLock ? ', needs a bigger Dispatch Office' : locked ? `, needs ${c.need} thank-you stamps` : tooBig ? ', needs a bigger cargo bay' : ''}` },
      h('span', { class: 'cargo', html: CARGO_ICONS[c.kind] }),
      h('span', { class: 'route' }, h('span', { class: 'pl', html: STOP_ICON(c.from) }), h('span', { class: 'to' }, '→'), h('span', { class: 'pl', html: STOP_ICON(c.to) })),
      plain ? '' : h('span', { class: 'name' }, CARGO[c.kind].name),
      plain ? '' : h('span', { class: 'tags' }, ...tags),
      locked && !isDone ? h('span', { class: 'pay credits need' }, h('span', { html: deskLock ? HQ_ICONS.office : REP_ICON }), h('b', {}, deskLock ? '' : String(c.need)))
        : h('span', { class: 'pay credits' }, isDone ? h('b', { class: 'tick' }, '✓') : h('span', { html: CREDIT_ICON }), isDone || plain ? '' : h('b', {}, String(c.pay))));
    b.addEventListener('click', () => {
      sfx('tap');
      if (isDone) { s.hud.say('skye', 'You delivered that one today. New contracts tomorrow!', 3200); return; }
      if (deskLock) { s.hud.say('skye', deskLock, 4200); return; }
      if (locked) { s.hud.say('skye', lockedLine(s, STOPS[c.need > REGION_REP[STOPS[c.to].region] ? c.from : c.to].region), 4200); return; }
      if (tooBig) { s.hud.say('skye', `That needs room for ${c.crates} crates. Upgrade your cargo bay in the Hangar!`, 3800); return; }
      load();
    });
    return b;
}

function cargoTerminalCard(s: Session, done: () => void, go: (c: Contract, token: string) => void): () => void {
  const day = dayKey();
  const w = s.bank.wallet.day === day ? s.bank.wallet : { ...s.bank.wallet, done: [] as string[] };
  const cap = stats(s).cargo;
  const card = h('div', { class: 'card event-card comet-card comet-board comet-cargo', role: 'dialog', 'aria-label': 'Cargo Terminal' });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = 'linear-gradient(180deg, #FFF4DC, #FFF8EC 55%)';
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: iconOf('cargo') }), h('h2', {}, 'Cargo Terminal'),
    h('span', { class: 'comet-wallet', 'aria-label': `${w.credits} tokens, ${w.rep} thank-you stamps` }, h('span', { html: CREDIT_ICON }), h('b', {}, String(w.credits)), h('span', { html: REP_ICON }), h('b', {}, String(w.rep)))));
  const close = () => panel.remove();
  const grid = h('div', { class: 'comet-board-jobs' });
  // Little Courier: up to three small loads that can be flown now
  const simple = little(s);
  const offered = simple ? contractsFor(day).filter((c) => c.crates === 1 && c.need <= w.rep).slice(0, 3) : contractsFor(day);
  if (simple) grid.classList.add('three');
  for (const c of offered) grid.append(contractTile(s, c, w, cap, () => { close(); loadingCard(s, c, () => cargoTerminalCard(s, done, go), go); }));
  // The Big Contracts desk: Dispatch Office level 2
  const bigLock = s.bank.wallet.hq.office < 2 ? 'Big contracts need a bigger Dispatch Office. Build it in the Courier Office!' : null;
  const big = h('div', { class: 'comet-board-jobs big' }, ...bigContractsFor(day).map((c) => contractTile(s, c, w, cap, () => { close(); loadingCard(s, c, () => cargoTerminalCard(s, done, go), go); }, bigLock)));
  if (simple) card.append(grid);
  else card.append(grid, h('h3', { class: 'comet-desk' }, h('span', { html: BOX }), h('span', { html: BOX }), 'Big contracts'), big,
    h('p', { class: 'comet-board-note' }, 'Pick some cargo, load it, then fly it there. New contracts every day.'));
  card.append(h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', aria: 'Back', colour: 'white', big: true, onClick: () => { close(); done(); } })));
  s.root.append(panel);
  s.hud.say('skye', simple && offered.every((c) => w.done.includes(c.id)) ? 'You delivered everything today! More cargo tomorrow.' : simple ? 'The Cargo Terminal! Tap a picture to pick some cargo.' : 'The Cargo Terminal! Pick a contract and we will load your ship.', 3600);
  return close;
}

/** A world's own contracts, picked up at its station. */
function regionalCard(s: Session, from: StopId, done: () => void, go: (c: Contract, token: string) => void): () => void {
  const day = dayKey();
  const w = s.bank.wallet.day === day ? s.bank.wallet : { ...s.bank.wallet, done: [] as string[] };
  const cap = stats(s).cargo;
  const card = h('div', { class: 'card event-card comet-card comet-board comet-cargo', role: 'dialog', 'aria-label': `Cargo from ${STOPS[from].name}` });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = 'linear-gradient(180deg, #BFE6FF, #FFF8EC 55%)';
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: STOP_ICON(from) }), h('h2', {}, STOPS[from].name),
    h('span', { class: 'comet-wallet', 'aria-label': `${w.credits} tokens, ${w.rep} thank-you stamps` }, h('span', { html: CREDIT_ICON }), h('b', {}, String(w.credits)), h('span', { html: REP_ICON }), h('b', {}, String(w.rep)))));
  const close = () => panel.remove();
  const lock = s.bank.wallet.hq.office < 3 ? 'Cargo from other worlds needs the biggest Dispatch Office. Build it in the Courier Office!' : null;
  card.append(h('div', { class: 'comet-board-jobs' }, ...regionalFor(day, from).map((c) => contractTile(s, c, w, cap, () => { close(); loadingCard(s, c, () => regionalCard(s, from, done, go), go); }, lock))));
  card.append(h('p', { class: 'comet-board-note' }, lock ? 'Every world has cargo to send. Grow your Dispatch Office to carry it!' : 'Cargo from this world to another. Load it here and fly it there.'));
  card.append(h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', aria: 'Back', colour: 'white', big: true, onClick: () => { close(); done(); } })));
  s.root.append(panel);
  s.hud.say('nova', lock ? 'This world has cargo to send, but we need a bigger Dispatch Office first.' : 'Cargo from this world! Pick one and we will load up here.', 3800);
  return close;
}

/** Tap each crate to load it into your ship's hold, then launch. */
function loadingCard(s: Session, c: Contract, back: () => void, go: (c: Contract, token: string) => void) {
  const cap = stats(s).cargo;
  const card = h('div', { class: 'card event-card comet-card comet-loading', role: 'dialog', 'aria-label': 'Loading cargo' });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = 'linear-gradient(180deg, #FFF4DC, #FFF8EC 55%)';
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: CARGO_ICONS[c.kind] }), h('h2', {}, 'Load the cargo'), h('span', { class: 'pic', html: STOP_ICON(c.to) })));
  const dock = h('div', { class: 'cdock', 'aria-label': 'Crates to load' });
  const hold = h('div', { class: 'hold', 'aria-label': 'Your ship’s cargo hold' }, h('span', { class: 'ship', html: shipIcon(s.save.ship) }));
  const slots = Array.from({ length: cap }, () => h('span', { class: 'slot' }));
  hold.append(...slots);
  card.append(h('div', { class: 'load-row' }, dock, h('span', { class: 'arrow', 'aria-hidden': 'true' }, '→'), hold));
  const note = h('p', { class: 'comet-board-note' }, `Tap each crate to load it. ${CARGO[c.kind].heavy ? 'Heavy cargo makes your ship slower.' : CARGO[c.kind].fragile ? 'Fragile! Fly gently and miss the rocks.' : c.rush ? 'A rush job: be quick!' : 'Fly it to ' + STOPS[c.to].name + '.'}`);
  card.append(note);
  s.hud.say('skye', note.textContent!, 4200);
  let loaded = 0;
  const launch = button({ icon: 'play', label: 'Launch', aria: 'Launch', colour: 'green', big: true, onClick: async () => {
    if (loaded < c.crates || launching) return;
    launching = true;
    sfx('tap');
    const r = await s.bank.start(c.id);
    if ('error' in r) {
      launching = false;
      s.hud.say('skye', r.error === 'offline' ? 'I can’t reach the home computer right now. Try again in a moment.' : 'That contract isn’t ready. Pick another one!', 3800);
      return;
    }
    panel.remove();
    go(c, r.token);
  } });
  let launching = false;
  launch.classList.add('waiting');
  for (let i = 0; i < c.crates; i++) {
    const b = h('button', { class: 'crate', type: 'button', 'aria-label': `Load crate ${i + 1}`, html: CARGO_ICONS[c.kind] });
    b.addEventListener('click', () => {
      if (b.classList.contains('in')) return;
      b.classList.add('in');
      slots[loaded].append(b);
      b.setAttribute('aria-label', `Crate ${i + 1} loaded`);
      loaded++;
      sfx(CARGO[c.kind].heavy ? 'boing' : 'pop');
      tune([loaded * 2], { step: 0.05, volume: 0.06 });
      if (loaded === c.crates) { launch.classList.remove('waiting'); sfx('sparkle'); note.textContent = 'All loaded! Launch when you’re ready.'; s.hud.say('skye', `Off to ${STOPS[c.to].name}! Follow the bracket.`, 3200); }
    });
    dock.append(b);
  }
  card.append(h('div', { class: 'row' },
    button({ icon: 'back', label: 'Back', aria: 'Back to the contracts', colour: 'white', big: true, onClick: () => { panel.remove(); back(); } }),
    launch));
  s.root.append(panel);
}

/** Hang the crates under the ship and start flying the contract. */
function startCargo(s: Session, c: Contract, token: string) {
  s.run = { c, token, t: 0, condition: 1, hops: 0, bumps: 0 };
  s.helpers = new Map();
  s.wingDone = null;
  s.cargo.clear();
  for (let i = 0; i < c.crates; i++) {
    const m = crateModel(c.kind);
    m.position.set((i - (c.crates - 1) / 2) * 1.35, -1.9, -0.4);
    s.cargo.add(m);
  }
  town.report({ game: 'comet', event: 'cargo_loaded', data: { kind: c.kind, crates: c.crates } }, s.profile);
  setMode(s, cargoMode(s));
}

/** Flying a contract: across Star Lanes if needed, to the landing ring or dock. */
function cargoMode(s: Session): Mode {
  const run = s.run!;
  const c = run.c, dest = STOPS[c.to];
  const kind = CARGO[c.kind];
  // Heavy cargo slows the ship; more crates, more so
  const drag = kind.heavy ? 0.86 - 0.04 * c.crates : 1;
  s.fragile = kind.fragile;
  s.hud.showMap(false);
  let lastBumps = s.bumps;
  const aim = () => {
    if (s.region.id !== dest.region) {
      const hop = nextHop(s.region.id, dest.region as RegionId);
      const g = s.region.gates.find((x) => x.to === hop);
      s.target = g ? { x: g.x, z: g.z } : null;
    } else if (dest.region === 'sparkle') s.target = ringTarget(s, c.to as PlanetId);
    else { const sp = s.region.spots[0]; s.target = { x: sp.x, z: sp.z }; }
  };
  aim();
  if (kind.heavy && !s.told.has('heavy')) { s.told.add('heavy'); s.hud.say('nova', 'Oof, heavy cargo! We will be a bit slower.', 3200); }
  const askBar = wingAskBar(s);
  return {
    name: 'cargo',
    dots: () => planetDots(s),
    update(dt) {
      run.t += dt;
      askBar.update();
      s.hud.job({ icon: CARGO_ICONS[c.kind], to: STOP_ICON(c.to), text: dest.name, time: run.t });
      s.hud.condition(run.condition);
      const px = s.player.x, pz = s.player.z;
      fly(s, dt, playerControls(s), drag);
      if (s.bumps > lastBumps) {
        run.condition = Math.max(0.1, run.condition - (kind.fragile ? 0.15 : 0.05) * (s.bumps - lastBumps));
        lastBumps = s.bumps;
        run.bumps++;
      }
      // Star Lanes
      for (const g of s.region.gates) {
        if (!crossed(px, pz, s.player.x, s.player.z, g, 9)) continue;
        run.hops++;
        setMode(s, laneTrip(s, g, () => cargoMode(s)));
        return;
      }
      // Arrived?
      if (s.region.id === dest.region) {
        if (dest.region === 'sparkle') {
          const pl = s.world.planets.find((p) => p.id === c.to)!;
          if (crossed(px, pz, s.player.x, s.player.z, pl.ring, ringR(s))) { visit(s, pl.id); deliverCargo(s); return; }
        } else {
          const sp = s.region.spots[0];
          if (crossed(px, pz, s.player.x, s.player.z, { x: sp.x, z: sp.z, dir: sp.dir }, sp.r)) { deliverCargo(s); return; }
        }
      } else if (s.region.id === 'central' && run.t > 12 && !s.told.has('cargo-dock')) {
        const sp = s.region.spots[0];
        if (Math.hypot(sp.x - s.player.x, sp.z - s.player.z) < 25) { s.told.add('cargo-dock'); s.hud.say('skye', 'Deliver your cargo first, Captain, then come back in!', 3200); }
      }
      for (const e of s.region.events.splice(0)) weatherEvent(s, e);
      aim();
    },
    dispose() { s.hud.condition(null); askBar.dispose(); },
  };
}

/** Unloading at the destination, then one card with the stars, how it went and the pay. */
function deliverCargo(s: Session) {
  const run = s.run!;
  const c = run.c;
  s.run = null;
  s.fragile = false;
  setMode(s, parked(s));
  s.player.stop();
  s.hud.job(null);
  sfx('sparkle');
  // The crates hop out along the bottom of the screen
  const strip = h('div', { class: 'comet-unload', role: 'status', 'aria-label': 'Unloading' }, h('span', { html: STOP_ICON(c.to) }));
  for (let i = 0; i < c.crates; i++) {
    strip.append(h('span', { class: 'crate out', style: `animation-delay:${i * 0.2}s`, html: CARGO_ICONS[c.kind] }));
    later(s, 150 + i * 200, () => sfx('pop'));
  }
  s.root.append(strip);
  setCargo(s, []);
  const secs = Math.round(run.t * 10) / 10;
  const reply = s.bank.end(run.token, secs, run.condition, run.hops);
  later(s, 700 + c.crates * 200, async () => {
    const got = await reply;
    if (S !== s) return;
    strip.remove();
    // The home server is away: the delivery is safe in the outbox, so show how it went and pay later
    const owed = 'error' in got && got.error === 'offline';
    const r = owed ? { ...gradeDelivery(c, { secs, condition: run.condition, hops: run.hops }), credits: 0, rep: 0, limited: false } : got;
    if ('error' in r) { setMode(s, roam(s, ['nova', 'Delivered! Thank you, Captain.'])); return; }
    // Tell anyone who flew alongside: the home server pays them a helper's share
    const helpers = [...(s.helpers ?? new Map<string, string>()).entries()];
    if (helpers.length) s.wingDone = { token: run.token, sids: helpers.map(([sid]) => sid), until: performance.now() + 150_000, told: 0 };
    s.helpers = new Map();
    sfx('coin'); sfx('cheer');
    tune([0, 4, 7, 12, 16], { step: 0.07, volume: 0.09 });
    s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(s.player.x, 0, s.player.z), '#2EC4B6'));
    s.save.deliveries += 1; commit();
    town.report({ game: 'comet', event: 'cargo_delivered', data: { kind: c.kind, to: c.to, grade: r.grade, crates: c.crates } }, s.profile);
    town.report({ game: 'comet', event: 'delivery_done', data: { job: c.id } }, s.profile);
    const plain = little(s);
    const stars = plain ? 3 : r.stars;
    if (owed) s.hud.say('nova', 'The home computer is napping. I’ll send your pay when it wakes up!', 3600);
    const total = s.bank.wallet.delivered + (owed ? 1 : 0);
    s.ctx.finish({
      stars, coins: 6 + stars * 4, headline: plain ? 'Delivered!' : GRADE_WORD[r.grade],
      extra: deliveryReport(c, run, r, { plain, owed, helpers: helpers.map(([, n]) => n) }),
      score: { board: 'cargo', value: total, lowerIsBetter: false, label: plain ? '' : `${total} ${total === 1 ? 'delivery' : 'deliveries'}` },
    }, {
      continueLabel: 'Fly on', onContinue: () => setMode(s, roam(s)),
      againLabel: 'More cargo',
      onAgain: () => { s.route = 'central'; setMode(s, roam(s, ['nova', 'Back to Comet Central for more cargo! Follow the arrow.'])); },
    });
  });
}

/** A new thank-you stamp, with the face of the person it is from. */
const stampGot = (host: string, n: number, plain: boolean): HTMLElement =>
  h('span', { class: 'comet-stamp', role: 'img', 'aria-label': `+${n} Thank-you ${n === 1 ? 'Stamp' : 'Stamps'}` }, h('span', { class: 'slot got', html: FACES[host] }), plain ? '' : h('b', {}, `+${n} ${n === 1 ? 'stamp' : 'stamps'}`));

/** How the delivery went, for the results card: clock, cargo and route, then the pay. Little Courier gets the pictures only. */
function deliveryReport(c: Contract, run: CargoRun, r: { onTime: boolean; credits: number; rep: number; limited: boolean }, o: { plain: boolean; owed: boolean; helpers: string[] }): HTMLElement {
  const pc = Math.round(run.condition * 100), best = run.hops <= routeOf(c.from, c.to).hops;
  const tick = (ok: boolean) => h('b', { class: ok ? 'ok' : 'meh' }, ok ? '✓' : '~');
  const pay = o.owed ? h('p', { class: 'comet-board-note' }, 'Your pay is on its way.')
    : h('div', { class: 'pay' }, h('span', { html: CREDIT_ICON }), o.plain ? '' : h('b', {}, `+${r.credits}`), ...(r.rep ? [stampGot(hostOf(c.to), r.rep, o.plain)] : []));
  const with_ = o.helpers.length ? h('p', { class: 'comet-board-note' }, `${o.helpers.join(' and ')} flew with you. Teamwork!`) : '';
  if (o.plain) return h('div', { class: 'comet-grade plain' }, h('div', { class: 'pay' }, h('span', { html: CARGO_ICONS[c.kind] }), h('b', { class: 'ok' }, '✓'), h('span', { html: STOP_ICON(c.to) })), with_, pay);
  return h('div', { class: 'comet-grade' },
    h('div', { class: 'g', 'aria-label': `Time ${Math.round(run.t)} seconds${r.onTime ? ', on time' : ''}` }, h('span', { class: 'pic', html: CLOCK_PIC() }), h('span', {}, `${Math.floor(run.t / 60)}:${String(Math.floor(run.t % 60)).padStart(2, '0')}`), tick(r.onTime)),
    h('div', { class: 'g', 'aria-label': `Cargo condition ${pc} percent` }, h('span', { class: 'pic', html: CARGO_ICONS[c.kind] }), h('span', { class: 'bar' }, h('i', { style: `width:${pc}%;background:${pc >= 70 ? '#7BC74D' : '#F5A524'}` })), tick(pc >= 80)),
    h('div', { class: 'g', 'aria-label': best ? 'Best route' : 'Long way round' }, h('span', { class: 'pic', html: MAP_ICON }), h('span', {}, best ? 'Best route' : 'Long way'), tick(best)),
    with_, pay,
    r.limited && !little(S!) ? h('p', { class: 'comet-board-note' }, LOTS) : '');
}

// ---------------------------------------------------------------- flying together (playing together)

const FACE = (p: Peer) => avatarIcon(p.animal as AnimalId, p.colour);

/** While flying cargo: a button to ask each family member in this world to fly along. */
function wingAskBar(s: Session): { update(): void; dispose(): void } {
  const bar = h('div', { class: 'comet-wing', role: 'group', 'aria-label': 'Fly together' });
  s.root.append(bar);
  const asked = new Set<string>();
  let shown = '';
  return {
    update() {
      const list = here().filter((p) => !asked.has(p.sid) && !s.helpers?.has(p.sid));
      const key = list.map((p) => p.sid).join(',') + '|' + [...(s.helpers?.keys() ?? [])].join(',');
      if (key === shown) return;
      shown = key;
      bar.replaceChildren(
        ...[...(s.helpers?.entries() ?? [])].map(([, n]) => h('span', { class: 'comet-wing-with' }, `${n} is flying with you`)),
        ...list.map((p) => {
          const b = h('button', { class: 'btn white comet-wing-ask', type: 'button', 'aria-label': `Ask ${p.name} to fly with you (a real player)` }, h('span', { class: 'tt-face', html: FACE(p) }), `Ask ${p.name} to fly with you`);
          b.addEventListener('click', () => {
            if (!s.run) return;
            asked.add(p.sid); shown = '';
            sendEvent('wing-ask', { to: s.run.c.to, kind: s.run.c.kind }, p.sid);
            sfx('pop');
            s.hud.say('nova', `I've asked ${p.name}!`, 2400);
          });
          return b;
        }));
    },
    dispose() { bar.remove(); },
  };
}

/** Someone asked me to fly with their delivery. */
function wingInvite(s: Session, from: Peer, to: StopId) {
  if (s.wing || s.run || !['roam', 'parked'].includes(s.mode?.name ?? '') || document.querySelector('.comet-wing-card')) { sendEvent('wing-no', {}, from.sid); return; }
  sfx('pop');
  const card = h('div', { class: 'card event-card comet-card comet-wing-card', role: 'dialog', 'aria-label': `${from.name} asks you to fly together` });
  const panel = h('div', { class: 'panel' }, card);
  const close = () => panel.remove();
  card.append(
    h('div', { class: 'comet-card-head' }, h('span', { class: 'pic tt-face big', html: FACE(from) }), h('h2', {}, `Fly with ${from.name}?`), h('span', { class: 'pic', html: STOP_ICON(to) })),
    h('p', {}, `${from.name} has a delivery for ${STOPS[to].name}. Fly there together and you both get paid! ${from.name} is a real player.`),
    h('div', { class: 'row' },
      button({ icon: 'play', label: 'Fly together', aria: `Fly with ${from.name}`, colour: 'green', big: true, onClick: () => {
        close();
        sendEvent('wing-yes', {}, from.sid);
        s.wing = { lead: from.sid, name: from.name, to, token: null, arrived: false, since: performance.now(), card: null };
        setMode(s, wingMode(s));
      } }),
      button({ icon: 'cross', label: 'Not now', aria: 'Not now', colour: 'white', onClick: () => { close(); sendEvent('wing-no', {}, from.sid); } })),
  );
  s.root.append(panel);
  // No answer in half a minute: not now
  later(s, 30_000, () => { if (panel.isConnected) { close(); sendEvent('wing-no', {}, from.sid); } });
}

/** Flying alongside: the same arrow to the same place, then waiting for the delivery. */
function wingMode(s: Session): Mode {
  const w = s.wing!;
  const dest = STOPS[w.to];
  s.hud.showMap(false);
  const aim = () => {
    if (w.arrived) { s.target = null; return; }
    if (s.region.id !== dest.region) {
      const hop = nextHop(s.region.id, dest.region as RegionId);
      const g = s.region.gates.find((x) => x.to === hop);
      s.target = g ? { x: g.x, z: g.z } : null;
    } else if (dest.region === 'sparkle') s.target = ringTarget(s, w.to as PlanetId);
    else { const sp = s.region.spots[0]; s.target = { x: sp.x, z: sp.z }; }
  };
  aim();
  const stop = button({ icon: 'cross', label: 'Stop helping', aria: 'Stop helping', colour: 'white', onClick: () => { sendEvent('wing-stop', {}, w.lead); s.wing = null; setMode(s, roam(s)); } });
  const bar = h('div', { class: 'comet-wing' }, stop);
  s.root.append(bar);
  return {
    name: 'wing',
    dots: () => planetDots(s),
    update(dt) {
      // Once the helper's card is up, the delivery is done: nothing left to stop
      bar.hidden = !!w.card;
      s.hud.job(w.card ? null : { icon: FACES.nova, text: w.arrived ? `Waiting for ${w.name}` : `With ${w.name}: ${dest.name}` });
      const px = s.player.x, pz = s.player.z;
      if (w.arrived) { s.player.speed = Math.max(0, s.player.speed - 30 * dt); s.player.x += s.player.fx * s.player.speed * dt; s.player.z += s.player.fz * s.player.speed * dt; }
      else fly(s, dt);
      if (!w.arrived) {
        for (const g of s.region.gates) {
          if (!crossed(px, pz, s.player.x, s.player.z, g, 9)) continue;
          setMode(s, laneTrip(s, g, () => wingMode(s)));
          return;
        }
        if (s.region.id === dest.region) {
          const ring = dest.region === 'sparkle' ? s.world.planets.find((p) => p.id === w.to)!.ring : (() => { const sp = s.region.spots[0]; return { x: sp.x, z: sp.z, dir: sp.dir, r: sp.r }; })();
          const r = dest.region === 'sparkle' ? ringR(s) : (ring as { r: number }).r;
          if (crossed(px, pz, s.player.x, s.player.z, ring, r)) {
            w.arrived = true; w.since = performance.now();
            sfx('sparkle');
            if (w.token) void wingClaim(s); else s.hud.say('nova', `We're here! Waiting for ${w.name} to deliver.`, 3600);
          }
        }
      }
      // Nobody came after three minutes here: carry on flying
      if (w.arrived && !w.token && performance.now() - w.since > 180_000) { s.wing = null; setMode(s, roam(s, ['nova', `${w.name} is still on the way. Let's fly on!`])); return; }
      for (const e of s.region.events.splice(0)) weatherEvent(s, e);
      aim();
    },
    dispose() { bar.remove(); s.hud.job(null); },
  };
}

/** Arrived and the delivery is done: the home server pays a helper's share. */
async function wingClaim(s: Session) {
  const w = s.wing;
  if (!w?.token || w.card) return;
  const card = h('div', { class: 'card event-card comet-card comet-report', role: 'dialog', 'aria-label': 'You helped' });
  w.card = card;
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = 'linear-gradient(180deg, #FFF4DC, #FFF8EC 55%)';
  const rows = h('div', { class: 'comet-grade' });
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: STOP_ICON(w.to) }), h('h2', {}, `You helped ${w.name}!`)), rows);
  s.root.append(panel);
  const r = await s.bank.escort(w.token);
  if ('error' in r) rows.append(h('p', { class: 'comet-board-note' }, r.error === 'offline' ? 'The home computer didn’t answer, so there are no tokens this time. Thank you for helping!' : 'Thank you for flying together!'));
  else {
    rows.append(h('div', { class: 'pay' }, h('span', { html: CREDIT_ICON }), h('b', {}, `+${r.credits}`), h('span', { html: REP_ICON }), h('b', {}, `+${r.rep}`)),
      r.limited && !little(S!) ? h('p', { class: 'comet-board-note' }, LOTS) : '');
    sfx('coin'); sfx('cheer');
    s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(s.player.x, 0, s.player.z), '#2EC4B6'));
    town.report({ game: 'comet', event: 'wing_helped', data: { to: w.to } }, s.profile);
  }
  card.append(h('div', { class: 'row' }, button({ icon: 'play', label: 'Fly on', aria: 'Fly on', colour: 'green', big: true, onClick: () => { panel.remove(); s.wing = null; setMode(s, roam(s)); } })));
}

/** The others' answers and news, for both sides of flying together. */
function wingEvents(s: Session): () => void {
  return onEvent((e) => {
    const p = here().find((x) => x.sid === e.from);
    if (!p) return;
    if (e.k === 'wing-ask' && typeof e.d.to === 'string' && e.d.to in STOPS) wingInvite(s, p, e.d.to as StopId);
    else if (e.k === 'wing-yes' && s.run) { s.helpers?.set(p.sid, p.name); s.hud.say('nova', `${p.name} is flying with you!`, 3200); sfx('cheer'); }
    else if (e.k === 'wing-no') toast(s.root, `${p.name} can't come right now.`, 'helper', 2400);
    else if (e.k === 'wing-stop') { s.helpers?.delete(p.sid); toast(s.root, `${p.name} flew off.`, 'helper', 2400); }
    else if (e.k === 'wing-done' && s.wing && s.wing.lead === e.from && typeof e.d.token === 'string' && !s.wing.token) {
      s.wing.token = e.d.token;
      if (s.wing.arrived) void wingClaim(s); else s.hud.say('nova', `${s.wing.name} has delivered! Let's get there too.`, 3200);
    }
  });
}

/** Each frame: tell my helpers my delivery is done (again when they reach this world), for a couple of minutes. */
function wingTick(s: Session) {
  const d = s.wingDone;
  if (!d) return;
  const now = performance.now();
  if (now > d.until) { s.wingDone = null; return; }
  if (now - d.told < 3000) return;
  d.told = now;
  for (const sid of d.sids) if (here().some((p) => p.sid === sid)) sendEvent('wing-done', { token: d.token }, sid);
}

// The galaxy map

const MAP_NODES: { id: RegionId; x: number; y: number }[] = [
  { id: 'sparkle', x: 14, y: 72 }, { id: 'central', x: 46, y: 60 }, { id: 'bloom', x: 74, y: 72 },
  { id: 'crystal', x: 12, y: 30 }, { id: 'neon', x: 33, y: 20 }, { id: 'mining', x: 58, y: 20 }, { id: 'redrock', x: 78, y: 36 }, { id: 'edge', x: 92, y: 20 },
];

function galaxyMap(s: Session) {
  if (document.querySelector('.comet-galaxy')) return;
  const card = h('div', { class: 'card event-card comet-card comet-galaxy', role: 'dialog', 'aria-label': 'Galaxy map' });
  const panel = h('div', { class: 'panel' }, card);
  card.append(h('h2', {}, 'Galaxy map'));
  const map = h('div', { class: 'comet-galaxy-map' });
  const pos = (id: string) => MAP_NODES.find((n) => n.id === id)!;
  map.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" class="links">${LANES.map(([a, b]) => `<line x1="${pos(a).x}" y1="${pos(a).y}" x2="${pos(b).x}" y2="${pos(b).y}" class="${worldOpen(s, a) && worldOpen(s, b) ? 'open' : 'soon'}"/>`).join('')}</svg>`;
  const close = () => panel.remove();
  for (const n of MAP_NODES) {
    const open = worldOpen(s, n.id) || n.id === s.region.id;
    const here = s.region.id === n.id;
    const going = s.route === n.id;
    const found = s.save.finds.filter((k) => k.startsWith(n.id + ':')).length;
    const b = h('button', { class: `comet-node${open ? '' : ' locked'}${here ? ' here' : ''}${going ? ' going' : ''}`, type: 'button', style: `left:${n.x}%;top:${n.y}%`, 'aria-label': `${REGION_NAMES[n.id]}${here ? ', you are here' : ''}${open ? '' : `, needs ${REGION_REP[n.id]} thank-you stamps`}` },
      h('span', { class: 'pic', html: REGION_ICON(n.id, !open) }), h('b', {}, REGION_NAMES[n.id]),
      open ? h('span', { class: 'found' }, `${found}/${FIND_COUNT[n.id]}`) : h('span', { class: 'need', html: `${REP_ICON}${REGION_REP[n.id]}` }),
      here ? h('span', { class: 'you', html: shipIcon(s.save.ship) }) : null);
    b.addEventListener('click', () => {
      sfx('tap');
      if (!open) { s.hud.say('nova', lockedLine(s, n.id), 4200); return; }
      if (here) { s.hud.say('nova', `We are in ${REGION_NAMES[n.id]} right now!`, 2600); return; }
      s.route = n.id as RegionId;
      close();
      s.hud.say('nova', `Off to ${REGION_NAMES[n.id]}! Follow the bracket to the Star Lane.`, 3600);
      if (s.mode?.name === 'roam') s.target = roamTarget(s);
    });
    map.append(b);
  }
  card.append(map);
  card.append(h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', aria: 'Back', colour: 'white', big: true, onClick: close })));
  s.root.append(panel);
}

const withPic = (b: HTMLElement, pic: string) => { b.prepend(htmlEl(pic)); b.classList.add('with-pic'); return b; };

function planetCard(s: Session, pl: Planet, onClose: () => void): () => void {
  sfx('sparkle');
  visit(s, pl.id);
  s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(pl.ring.x, 0, pl.ring.z), '#FFF1A8'));
  const hq = pl.id === 'jellybean';
  const card = h('div', { class: `card event-card comet-card${hq ? ' comet-chapter-card' : ''}`, role: 'dialog', 'aria-label': hq ? 'Courier HQ' : pl.name });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = `linear-gradient(180deg, color-mix(in srgb, ${pl.colour} 30%, #FFF8EC), #FFF8EC 55%)`;
  const close = () => { panel.remove(); onClose(); };
  const begin = (j: JobDef, fly = false) => { panel.remove(); onClose(); goJob(s, j, fly); };
  s.root.append(panel);
  if (hq) {
    chapterMap(card, {
      done: s.save.done, rep: s.bank.wallet.rep, ...mapPics(s), greet: true,
      pick: (j) => begin(j),
      next: (j) => { begin(j, little(s)); if (s.auto) later(s, 5400, () => { if (s.auto) s.hud.say('nova', FLY_US, 3600); }); },
      buttons: () => {
        const hb = withPic(button({ label: 'Hangar', aria: 'Hangar: paint and upgrades', colour: 'pink', big: true, onClick: () => { panel.remove(); hangar(s, onClose); } }), shipIcon(s.save.ship));
        return [
          ...(s.save.done.cake ? [withPic(button({ label: 'Daily jobs', aria: 'Daily jobs: the job board', colour: 'orange', big: true, onClick: () => { panel.remove(); boardCard(s, onClose); } }), BOX)] : []),
          hb,
          withPic(button({ label: 'Flying', aria: 'Flying: Little Courier or Captain', colour: 'white', big: true, onClick: () => { panel.remove(); flyingCard(s, onClose); } }), little(s) ? LITTLE_PIC : CAPTAIN_PIC),
          button({ icon: 'play', label: 'Fly', aria: 'Fly on', colour: 'blue', big: true, onClick: close }),
        ];
      },
    });
    return () => panel.remove();
  }
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: PLANET_ICON(pl.id) }), h('h2', {}, pl.name), h('span', { class: 'host', html: FACES[HOST[pl.id]] })));
  const jobs = openJobs(s.save.done, s.bank.wallet.rep).filter((j) => j.from === pl.id);
  const grid = h('div', { class: 'comet-jobs' });
  for (const j of jobs) {
    const got = s.save.done[j.id] ?? 0;
    const b = h('button', { class: `comet-job-tile${got ? '' : ' new'}`, type: 'button', 'aria-label': j.title },
      h('span', { class: 'n' }, String(j.n)), h('span', { class: 'pic', html: jobIcon(j) }),
      h('span', { class: 'got' }, ...[1, 2, 3].map((i) => h('i', { class: i <= got ? 'on' : '', html: STAR }))));
    b.addEventListener('click', () => { sfx('tap'); begin(j); });
    grid.append(b);
  }
  if (jobs.length) card.append(grid);
  else card.append(h('p', { class: 'soon-teaser' }, `Hello from ${pl.name}! New jobs are waiting at Courier HQ.`));
  const row = h('div', { class: 'row' });
  row.append(button({ icon: 'play', label: 'Fly', aria: 'Fly on', colour: 'green', big: true, onClick: close }));
  card.append(row);
  const greet = pl.id === 'hootle' ? 'Hoo hoo! Welcome to Hootle Moon.' : 'Splash! Welcome to Fizz.';
  s.hud.say(HOST[pl.id], greet, 3500);
  return () => panel.remove();
}

function hangar(s: Session, then: () => void) {
  s.camOverride = true;
  const p = s.player;
  p.stop();
  let ang = 0;
  const orbit: Mode = {
    name: 'hangar',
    update(dt, t) {
      ang += dt * 0.4;
      // Swing gently round the front of the ship; on wide screens the ship sits left of the panel
      const a = Math.sin(ang) * 0.9 + 0.5;
      const cam = s.stage.camera;
      const wide = s.root.clientWidth > s.root.clientHeight;
      const cx = p.x + Math.sin(p.h + a) * 10, cz = p.z + Math.cos(p.h + a) * 10;
      cam.position.set(cx, 3.4, cz);
      const fx = (p.x - cx) / 10, fz = (p.z - cz) / 10;
      const side = wide ? 3.6 : 0;
      cam.lookAt(p.x - fz * side, -0.2, p.z + fx * side);
      p.sync(dt, t);
    },
    dispose() { s.camOverride = false; },
  };
  const prev = s.mode;
  s.mode = orbit;
  s.hud.say('nova', 'Paint your ship! Tokens buy upgrades in the Workshop.', 3500);
  openHangar(s.root, { save: s.save, bank: s.bank, onChange: () => rebuildShip(s), onDone: () => {
    orbit.dispose();
    hangarDone(s);
    s.mode = prev;
    s.cam.snap(p);
    then();
  } });
}

/** Saves the paint job when the Hangar closes. */
function hangarDone(s: Session) {
  const first = !s.save.painted;
  s.save.painted = true; commit();
  if (first || !s.profile.town.stats.comet?.ship_painted) town.report({ game: 'comet', event: 'ship_painted', data: { ...s.save.ship } }, s.profile);
  tune([0, 7, 12], { step: 0.08, volume: 0.08 });
}

/** The ship you fly (from the wallet), with its Workshop upgrades. */
function activeShip(s: Session) {
  const w = s.bank.wallet;
  const def = shipById(w.active) ?? shipById(STARTER_SHIP)!;
  return { def, levels: w.ships[def.id] ?? baseLevels() };
}
/** How the ship you fly flies. */
function stats(s: Session) { const a = activeShip(s); return flyStats(a.def, a.levels); }

/** A ship model: yours by default; another of your ships in your paint; or a Showroom ship in its own colours. */
function makeShip(s: Session, id?: string, yours = true) {
  const w = s.bank.wallet;
  const sid = id ?? w.active;
  const lv = w.ships[sid] ?? baseLevels();
  const factory = HULLS[sid]?.factory ?? HULLS.dipper.factory;
  const cfg = yours ? s.save.ship : { colour: factory[0], trim: factory[1], sticker: 'star' as const };
  return buildShip(cfg, yours ? { animal: s.profile.animal, colour: s.profile.colour } : null, lv, sid);
}

/** Drag across the screen to spin something (the Showroom turntable). Returns a function that stops it. */
function spinDrag(s: Session, spin: (by: number) => void): () => void {
  const el = s.stage.renderer.domElement;
  let last: number | null = null;
  const down = (e: PointerEvent) => { last = e.clientX; };
  const move = (e: PointerEvent) => { if (last === null) return; spin((e.clientX - last) * 0.012); last = e.clientX; };
  const up = () => { last = null; };
  el.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
}

function rebuildShip(s: Session) {
  const old = s.player.model!;
  const m = makeShip(s);
  s.stage.scene.remove(old.group);
  s.stage.scene.add(m.group);
  m.group.visible = old.group.visible;
  s.player.model = m;
  const st = stats(s);
  s.player.cruise = st.speed; s.player.boostSpeed = st.boost;
  applyFlight(s);
  s.player.sync(0, s.t);
}

/**
 * Once, when the wallet first loads: stars not spent on upgrades become
 * credits, and the Little Dipper keeps the upgrades bought with stars. Stars
 * stay on the courier card as a score.
 */
/** Any story job finished that hasn't paid its reputation yet: older saves, and jobs finished while the home server was away. */
async function storyThanks(s: Session) {
  const owed = STORY_JOBS.filter((id) => s.save.done[id] && !s.bank.wallet.story.includes(id));
  for (const job of owed) if (await s.bank.act({ op: 'story', job }) === 'offline') return;
}

async function bringOver(s: Session) {
  const w = s.bank.wallet;
  if (!s.bank.online) return;
  await storyThanks(s);
  if (w.seeded || S !== s) return;
  const stars = s.save.stars;
  const lv = s.save.upgrades;
  const err = await s.bank.act({ op: 'seed', stars, levels: { engine: lv.engine, cargo: lv.cargo, beam: lv.beam } });
  if (err || S !== s) return;
  rebuildShip(s);
  if (stars > 0) s.hud.say('nova', `Your ${stars} stars just turned into ${stars * STAR_CREDITS} tokens! Spend them in the Showroom or the Workshop.`, 5200);
}

function setMode(s: Session, m: Mode) { s.mode?.dispose(); s.mode = m; }

/** The ship coasts to a stop while the results card is up. */
function parked(s: Session): Mode {
  s.target = null;
  return {
    name: 'parked',
    update(dt) {
      const p = s.player;
      p.speed = Math.max(0, p.speed - 30 * dt);
      p.x += p.fx * p.speed * dt; p.z += p.fz * p.speed * dt;
    },
    dispose() {},
  };
}

// ---------------------------------------------------------------- jobs

/** Starts a job here, or sets off for the region it begins in. */
function goJob(s: Session, job: JobDef, fly = false) {
  const region = STOPS[job.from].region;
  if (s.region.id === region || job.kind === 'deliver' || job.kind === 'post') { startJob(s, job, fly); return; }
  s.pendingJob = job; s.route = region;
  setMode(s, roam(s, ['nova', fly ? FLY_US : `Let's go! Follow the arrow to ${REGION_NAMES[region]} and the job starts.`]));
  if (fly) s.auto = { at: null, near: 0 };
}

function startJob(s: Session, job: JobDef, fly = false) {
  const make: Record<JobDef['kind'], (s: Session, j: JobDef) => Mode> = { deliver: deliverJob, post: postJob, race: raceJob, tow: towJob, magpie: magpieJob, nest: magpieJob };
  s.hud.say(job.kind === 'race' ? 'zipzap' : job.kind === 'magpie' || job.kind === 'nest' ? 'gran' : 'gran', job.brief, 5200);
  setMode(s, make[job.kind](s, job));
  // Jobs that begin here need no flying to; for a Magpie, stop short so the chase is the child's
  const chase = job.kind === 'magpie' || job.kind === 'nest';
  const at = chase ? magpieHome(s, job) : s.target;
  const here = s.at === job.from && inRegion(s, job.from) && !chase && job.kind !== 'race' && job.kind !== 'tow';
  s.auto = fly && at && !here ? { at: { x: at.x, z: at.z }, near: chase ? 50 : 0 } : null;
}

/** Common clock and the finish for every job. */
function jobClock(s: Session, job: JobDef) {
  let t = 0, done = false;
  const board = (job as Partial<BoardJob>).board ? job as BoardJob : null;
  s.bumps = 0;
  s.fragile = board?.tag === 'fragile';
  return {
    get t() { return t; },
    tick(dt: number) { if (!done) t += dt; },
    finish(thanksFace: string, place?: number, extra?: { board: string; value: number; lower: boolean; label: string }) {
      if (done) return;
      done = true;
      s.fragile = false;
      if (board) { finishBoard(s, board, t); return; }
      addScore({ game: 'comet', board: `job-${job.id}`, value: Math.round(t * 10) / 10, lowerIsBetter: true, assist: s.ctx.assist }, s.profile);
      const stars = jobStars(job, t / (s.ctx.assist ? 1 : s.ctx.tune.time), place, little(s));
      const first = !s.save.done[job.id];
      const gain = recordJob(s.save, job.id, stars);
      const drops = job.kind === 'race' ? 0 : job.kind === 'post' ? job.drops!.length : 1;
      s.save.deliveries += drops; commit();
      town.report({ game: 'comet', event: 'job_done', data: { job: job.id, stars } }, s.profile);
      for (let i = 0; i < drops; i++) town.report({ game: 'comet', event: 'delivery_done', data: { job: job.id } }, s.profile);
      if (job.kind === 'race') town.report({ game: 'comet', event: 'ring_race_done', data: { planet: job.course, place, time: t } }, s.profile);
      if (job.kind === 'nest') town.report({ game: 'comet', event: 'magpie_nest_found' }, s.profile);
      const thanked = s.bank.wallet.story.includes(job.id);
      if (!thanked) void s.bank.act({ op: 'story', job: job.id });
      if (first && JOBS.every((j) => s.save.done[j.id])) town.report({ game: 'comet', event: 'all_jobs_done' }, s.profile);
      s.hud.say(thanksFace, job.thanks, 4200);
      sfx('cheer');
      tune([0, 4, 7, 12, 16, 19, 24], { step: 0.07, volume: 0.09 });
      s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(s.player.x, 0, s.player.z), '#FFF1A8'));
      setCargo(s, []);
      const best = little(s) ? null : timeTargetsEl('comet', `job-${job.id}`, s.profile);
      const result: GameResult = {
        extra: thanked ? best ?? undefined : h('div', {}, h('div', { class: 'comet-grade' }, h('div', { class: 'pay' }, stampGot(job.kind === 'nest' ? 'glint' : hostOf(job.to), storyRep(job.id), little(s)))), best ?? ''),
        stars, coins: 8 + stars * 4 + (first ? 10 : 0),
        headline: job.kind === 'race' ? `${['1st', '2nd', '3rd'][(place ?? 1) - 1]} place!` : job.kind === 'nest' ? 'The Magpies are Couriers now!' : 'Delivered!',
        score: extra ? { board: extra.board, value: extra.value, lowerIsBetter: extra.lower, label: extra.label }
          : { board: 'deliveries', value: s.save.deliveries, lowerIsBetter: false, label: `${s.save.deliveries} ${s.save.deliveries === 1 ? 'delivery' : 'deliveries'}${gain ? ` · +${gain} stars` : ''}` },
      };
      later(s, 2200, () => { setMode(s, parked(s)); s.ctx.finish(result, {
        continueLabel: 'Fly on', onContinue: () => setMode(s, roam(s)),
        onAgain: () => goJob(s, job),
      }); });
    },
  };
}

// ---------------------------------------------------------------- the job board

function todaysBoard(s: Session): BoardJob[] {
  const day = boardDay();
  if (s.save.board.day !== day) { s.save.board = { day, done: [] }; commit(); }
  return boardJobs(day, s.world.planets.map((p) => ({ id: p.id, x: p.ring.x, z: p.ring.z })), s.player.cruise);
}

function finishBoard(s: Session, job: BoardJob, t: number) {
  const stars = boardStars(job, t / (s.ctx.assist ? 1 : s.ctx.tune.time), s.bumps, little(s));
  todaysBoard(s);
  const paid = !s.save.board.done.includes(job.id);
  if (paid) { s.save.stars += stars; s.save.board.done.push(job.id); }
  s.save.deliveries += 1; commit();
  town.report({ game: 'comet', event: 'delivery_done', data: { job: 'board', tag: job.tag } }, s.profile);
  s.hud.say(hostOf(job.to), job.thanks, 4200);
  sfx('cheer');
  tune([0, 4, 7, 12, 16], { step: 0.07, volume: 0.09 });
  s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(s.player.x, 0, s.player.z), '#FFF1A8'));
  setCargo(s, []);
  const headline = job.tag === 'fragile' ? (s.bumps ? 'Delivered, with a few bumps!' : 'Not a scratch on it!') : job.tag === 'rush' && stars > 3 ? 'Rush job, right on time!' : 'Delivered!';
  const result: GameResult = {
    stars: Math.min(3, stars), coins: paid ? 4 + stars * 2 : 2, headline,
    score: { board: 'deliveries', value: s.save.deliveries, lowerIsBetter: false, label: paid ? `+${stars} stars` : 'Paid already today' },
  };
  later(s, 2200, () => { setMode(s, parked(s)); s.ctx.finish(result, {
    continueLabel: 'Fly on', onContinue: () => setMode(s, roam(s)),
    onAgain: () => startJob(s, job),
  }); });
}

const TAG_ICON = {
  rush: '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="34" cy="36" r="20" fill="#fff" stroke="#E5484D" stroke-width="6"/><path d="M34 24v13l9 6" stroke="#2F3B52" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M4 26h10M2 36h10M4 46h10" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/></svg>',
  fragile: '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M18 8h28l-3 22c-1 8-7 12-11 12s-10-4-11-12z" fill="#BFE6FF" stroke="#3BA7E8" stroke-width="4"/><path d="M32 42v12M20 56h24" stroke="#3BA7E8" stroke-width="5" stroke-linecap="round"/><path d="M30 12l-4 8 6 3-4 8" stroke="#E5484D" stroke-width="3" fill="none"/></svg>',
  standard: '',
};
const ROCKS_ICON = `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="11" fill="#B9AE9A"/><circle cx="17" cy="17" r="3" fill="#B9AE9A"/><circle cx="46" cy="16" r="7" fill="#C9A7FF"/><path d="M32 58c-6-6-8-16-2-26h4c6 10 4 20-2 26z" fill="#E5484D"/><circle cx="32" cy="40" r="3" fill="#BFE6FF"/><path d="M32 26l2 6h6l-5 3 2 6-5-4-5 4 2-6-5-3h6z" fill="#FFF1A8" transform="translate(12 -14) scale(.7)"/></svg>`;
const BOX = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="16" width="44" height="36" rx="5" fill="#D9A066" stroke="#A86B3C" stroke-width="3"/><path d="M10 28h44M32 16v12" stroke="#A86B3C" stroke-width="3"/></svg>';

function boardCard(s: Session, onClose: () => void, pick: (j: BoardJob) => void = (j) => { onClose(); startJob(s, j); }, back = onClose) {
  const jobs = todaysBoard(s);
  const cap = stats(s).cargo;
  const card = h('div', { class: 'card event-card comet-card comet-board', role: 'dialog', 'aria-label': 'Job board' });
  const panel = h('div', { class: 'panel' }, card);
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: BOX }), h('h2', {}, 'Job board'), h('span', { class: 'host', html: FACES.gran })));
  const grid = h('div', { class: 'comet-board-jobs' });
  for (const j of jobs) {
    const done = s.save.board.done.includes(j.id);
    const tooBig = j.size > cap;
    const b = h('button', { class: `comet-board-job${done ? ' done' : ''}${tooBig ? ' locked' : ''}`, type: 'button', 'aria-label': `${j.title}${j.tag !== 'standard' ? `, ${j.tag}` : ''}${done ? ', done today' : ''}${tooBig ? ', needs a bigger cargo bay' : ''}` },
      h('span', { class: 'cargo', html: PARCEL_ICONS[j.parcel!] }),
      h('span', { class: 'route' }, h('span', { class: 'pl', html: STOP_ICON(j.from) }), h('span', { class: 'to' }, '→'), h('span', { class: 'pl', html: STOP_ICON(j.to) })),
      h('span', { class: 'name' }, j.cargo),
      h('span', { class: 'tags' }, ...(j.tag !== 'standard' ? [h('span', { class: `tag ${j.tag}`, html: TAG_ICON[j.tag] })] : []), ...Array.from({ length: j.size }, () => h('span', { class: 'tag box', html: BOX }))),
      h('span', { class: 'pay' }, done ? h('b', { class: 'tick' }, '✓') : h('span', { html: STAR }), done ? '' : h('b', {}, j.tag === 'rush' ? '4' : '3')));
    b.addEventListener('click', () => {
      sfx('tap');
      if (tooBig) { s.hud.say('nova', 'That needs a cargo bay for 2 boxes. Upgrade it in the Hangar!', 3600); return; }
      panel.remove(); pick(j);
    });
    grid.append(b);
  }
  card.append(grid, h('p', { class: 'comet-board-note' }, 'New jobs every day. Each pays stars once a day.'));
  const patrolBtn = h('button', { class: 'btn purple big comet-patrol-btn', type: 'button', 'aria-label': 'Asteroid Patrol' }, h('span', { html: ROCKS_ICON }), 'Asteroid Patrol');
  patrolBtn.addEventListener('click', () => { sfx('tap'); panel.remove(); onClose(); patrol(s); });
  card.append(h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', aria: 'Back', colour: 'white', big: true, onClick: () => { panel.remove(); back(); } }), patrolBtn));
  s.root.append(panel);
  s.hud.say('gran', "Today's jobs! Pick one, Captain.", 3000);
}

// ---------------------------------------------------------------- flying settings

const ASSIST_PIC = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M32 6c8 7 11 17 10 28H22C21 23 24 13 32 6z" fill="#E5484D"/><circle cx="32" cy="22" r="5" fill="#BFE6FF"/><path d="M22 34l-8 9 9-2M42 34l8 9-9-2" fill="#F5A524"/><path d="M14 54q18-14 36 0" stroke="#2EC4B6" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 8"/><path d="M48 50l4 6-7 1" fill="#2EC4B6"/></svg>';
const PILOT_PIC = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(35 32 30)"><path d="M32 6c8 7 11 17 10 28H22C21 23 24 13 32 6z" fill="#3BA7E8"/><circle cx="32" cy="22" r="5" fill="#BFE6FF"/><path d="M22 34l-8 9 9-2M42 34l8 9-9-2" fill="#F5A524"/></g><path d="M6 52q14 6 26-2" stroke="#C9A7FF" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M8 44q10 4 18-1" stroke="#C9A7FF" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/></svg>';
const SENS_PIC = (n: number) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="24" fill="#CBD5E1"/><circle cx="${32 + n * 10}" cy="32" r="11" fill="#fff" stroke="#94A3B8" stroke-width="3"/>${n > 0 ? `<path d="M${46 + n * 4} 22l6 10-6 10" stroke="#3BA7E8" stroke-width="4" fill="none" stroke-linecap="round"/>` : ''}</svg>`;

const TALK_PIC = (on: boolean) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M10 25h11l15-13v40L21 39H10z" fill="${on ? '#3BA7E8' : '#94A3B8'}" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/>${on ? '<path d="M43 24q6 8 0 16M50 18q11 14 0 28" stroke="#F5A524" stroke-width="4.5" fill="none" stroke-linecap="round"/>' : '<path d="M44 25l14 14M58 25L44 39" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/>'}</svg>`;

const LITTLE_PIC = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M32 5c11 8 15 20 13 34H19C17 25 21 13 32 5z" fill="#F2729B" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/><path d="M19 32l-9 12 10-1M45 32l9 12-10-1" fill="#FFD84D" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="24" r="10" fill="#BFE6FF" stroke="#2F3B52" stroke-width="3"/><circle cx="27" cy="19" r="3" fill="#A86B3C"/><circle cx="37" cy="19" r="3" fill="#A86B3C"/><circle cx="32" cy="25" r="6.5" fill="#D9A066"/><circle cx="29.5" cy="24" r="1.3" fill="#23324A"/><circle cx="34.5" cy="24" r="1.3" fill="#23324A"/><ellipse cx="32" cy="27.5" rx="2" ry="1.4" fill="#23324A"/><path d="M26 43q6 16 12 0" fill="#F5A524"/></svg>';
const CAPTAIN_PIC = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M10 26c0-12 44-12 44 0l-4 12H14z" fill="#3BA7E8" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/><path d="M14 37h36l3 8q-21 9-42 0z" fill="#2F3B52"/><path d="M14 38q18 6 36 0" stroke="#FFD84D" stroke-width="4" fill="none"/><path d="M32 18l2.8 5.6 6.2.9-4.500 4.400 1.100 6.100L32 32.100l-5.600 2.900 1.100-6.100-4.500-4.400 6.200-.9z" fill="#FFD84D" stroke="#2F3B52" stroke-width="1.500" stroke-linejoin="round"/></svg>';

/** The play style has changed: the buttons, the steering and the weather follow at once. */
function restyle(s: Session) {
  s.hud.restyle();
  s.region.weather?.still(little(s));
  applyFlight(s);
}

function flyingCard(s: Session, onClose: () => void) {
  const card = h('div', { class: 'card event-card comet-card comet-flying', role: 'dialog', 'aria-label': 'Flying' });
  const panel = h('div', { class: 'panel' }, card);
  card.append(h('h2', {}, 'Flying'));
  const f = s.save.flight;
  const pick = (cls: string, items: { label: string; pic: string; on: boolean; fn: () => void }[]) => {
    const row = h('div', { class: `comet-pick ${cls}`, role: 'group' });
    for (const it of items) {
      const b = h('button', { class: `comet-pick-tile${it.on ? ' on' : ''}`, type: 'button', 'aria-label': it.label, 'aria-pressed': String(it.on) }, h('span', { class: 'pic', html: it.pic }), h('b', {}, it.label));
      b.addEventListener('click', () => { sfx('tap'); it.fn(); commit(); applyFlight(s); panel.remove(); flyingCard(s, onClose); });
      row.append(b);
    }
    return row;
  };
  card.append(pick('styles', [
    { label: 'Little Courier', pic: LITTLE_PIC, on: little(s), fn: () => { f.style = 'little'; restyle(s); s.hud.say('nova', 'Little Courier! Just the stick and one big Go button.', 3600); } },
    { label: 'Captain', pic: CAPTAIN_PIC, on: !little(s), fn: () => { f.style = 'captain'; restyle(s); s.hud.say('nova', 'Captain! All the buttons, clocks and space weather.', 3600); } },
  ]));
  if (!little(s)) card.append(pick('modes', [
    { label: 'Flight Assist', pic: ASSIST_PIC, on: !f.pilot, fn: () => (f.pilot = false) },
    { label: 'Pilot', pic: PILOT_PIC, on: f.pilot, fn: () => (f.pilot = true) },
  ]));
  if (!little(s)) card.append(h('p', { class: 'comet-board-note' }, f.pilot ? 'Hold Go to speed up. Your ship keeps sliding until you brake!' : 'Hold Go to fly forward. Let go and your ship slows to a stop.'));
  if (!little(s)) card.append(pick('sens', [
    { label: 'Gentle', pic: SENS_PIC(0), on: f.sens === 'gentle', fn: () => (f.sens = 'gentle') },
    { label: 'Normal', pic: SENS_PIC(0.5), on: f.sens === 'normal', fn: () => (f.sens = 'normal') },
    { label: 'Quick', pic: SENS_PIC(1), on: f.sens === 'quick', fn: () => (f.sens = 'quick') },
  ]));
  card.append(pick('talk', [
    { label: 'Talking', pic: TALK_PIC(true), on: f.talk, fn: () => (f.talk = true) },
    { label: 'Quiet', pic: TALK_PIC(false), on: !f.talk, fn: () => { f.talk = false; hush(); } },
  ]));
  card.append(h('div', { class: 'row' }, button({ icon: 'play', label: 'Fly', aria: 'Done', colour: 'green', big: true, onClick: () => { panel.remove(); onClose(); } })));
  s.root.append(panel);
}

/** Puts the saved flying mode and the ship's handling on the player's ship. */
function applyFlight(s: Session) {
  s.player.pilot = s.save.flight.pilot && !little(s);
  s.player.holdToGo = true;
  const st = stats(s);
  s.player.handling = { accel: st.accel, turn: st.turn, grip: st.grip };
}

function deliverJob(s: Session, job: JobDef): Mode {
  const clock = jobClock(s, job);
  let phase: 'pickup' | 'carry' = s.at === job.from && inRegion(s, job.from) ? 'carry' : 'pickup';
  if (phase === 'carry') setCargo(s, [job.parcel!]);
  const aim = () => (s.target = stopTarget(s, phase === 'pickup' ? job.from : job.to));
  aim();
  const show = () => s.hud.job({ icon: PARCEL_ICONS[job.parcel!], to: STOP_ICON(phase === 'pickup' ? job.from : job.to), text: STOPS[phase === 'pickup' ? job.from : job.to].name, time: clock.t });
  return {
    name: `job-${job.id}`,
    dots: () => planetDots(s),
    update(dt) {
      clock.tick(dt); show();
      const landed = flyTo(s, dt, phase === 'pickup' ? job.from : job.to);
      aim();
      if (!landed) return;
      visit(s, landed);
      if (phase === 'pickup' && landed === job.from) {
        phase = 'carry'; setCargo(s, [job.parcel!]); aim(); sfx('pop');
        s.hud.say(job.parcel === 'penguin' ? 'penguin' : hostOf(landed), `Here you are! Please take it to ${STOPS[job.to].name}.`, 3500);
      } else if (phase === 'carry' && landed === job.to) {
        s.target = null; clock.finish(job.parcel === 'penguin' ? 'penguin' : hostOf(landed));
      }
    },
    dispose() { setCargo(s, []); },
  };
}

function postJob(s: Session, job: JobDef): Mode {
  const clock = jobClock(s, job);
  const cap = stats(s).cargo;
  const round = postRound(job.drops!, cap), { hold, left } = round;
  const load = () => { round.load(); setCargo(s, hold.map(() => 'letter')); sfx('pop'); };
  const base = job.from;
  if (s.at === base && inRegion(s, base)) load();
  /** The nearest letter's place, or back for more. */
  const goal = (): StopId => {
    if (!hold.length) return base;
    const far = (id: StopId) => inRegion(s, id) ? Math.hypot(ringOf(s, id).x - s.player.x, ringOf(s, id).z - s.player.z) : 9999;
    return [...hold].sort((a, b) => far(a) - far(b))[0];
  };
  const aim = () => { s.target = stopTarget(s, goal()); };
  aim();
  return {
    name: `job-${job.id}`,
    dots: () => planetDots(s),
    update(dt) {
      clock.tick(dt);
      s.hud.job({ icon: PARCEL_ICONS.letter, to: STOP_ICON(goal()), text: `${job.drops!.length - left.length}/${job.drops!.length}`, time: clock.t });
      const landed = flyTo(s, dt, goal());
      if (s.mode?.name === 'lane') return;
      aim();
      if (!landed) return;
      visit(s, landed);
      if (landed === base && !hold.length && left.length) {
        load(); aim();
        if (left.length > hold.length) s.hud.say('nova', 'Our cargo bay only fits one letter. Bigger bays carry more!', 3800);
      } else if (hold.includes(landed)) {
        const n = round.drop(landed);
        setCargo(s, hold.map(() => 'letter'));
        for (let k = 0; k < n; k++) later(s, k * 120, () => sfx('coin'));
        if (!left.length) { s.target = null; clock.finish(hostOf(landed)); return; }
        const next = hold.length ? 'Now the next letter.' : 'Back to HQ for the next letter.';
        if (n > 1) s.hud.say('nova', `${['', '', 'Two', 'Three', 'Four', 'Five'][n] ?? n} letters for you! ${next}`, 3200);
        else s.hud.say(hostOf(landed), `Thank you! ${next}`, 3200);
        aim();
      }
    },
    dispose() { setCargo(s, []); },
  };
}

function raceJob(s: Session, job: JobDef): Mode {
  const clock = jobClock(s, job);
  const pl = s.world.planet(job.course!);
  const course = pl.course;
  const LAPS = 2, GATES = course.length * LAPS;
  const group = new THREE.Group();
  s.stage.scene.add(group);
  const rings = course.map((c) => {
    const made = toy('race_ring');
    const paint = made ? ownMaterial(made, 'accent')[0] : new THREE.MeshStandardMaterial({ roughness: 0.3, transparent: true });
    paint.emissiveIntensity = 0.4;
    const ring = made ?? new THREE.Mesh(new THREE.TorusGeometry(5, 0.45, 10, 40), paint);
    ring.position.set(c.x, 0, c.z); ring.rotation.y = c.dir;
    group.add(ring);
    return { ring, paint };
  });
  const startAt = course[0];
  const grid = { x: startAt.x - Math.sin(startAt.dir) * 22, z: startAt.z - Math.cos(startAt.dir) * 22 };
  let phase: 'goto' | 'count' | 'race' | 'done' = 'goto';
  let countT = 3.5, raceT = 0;
  const racers = (['zip', 'zap'] as const).map((w, i) => {
    const f = new Flyer({ group: alienRacer(w), body: new THREE.Group(), update() {} } as never, 26 * (s.ctx.assist ? [0.88, 0.93][i] : [0.95, 1.0][i] * s.ctx.tune.rival), 40, 2.4);
    group.add(f.model!.group);
    f.place(grid.x + (i ? 7 : -7) * Math.cos(startAt.dir), grid.z - (i ? 7 : -7) * Math.sin(startAt.dir), startAt.dir);
    return { f, gate: 0, finish: 0, who: w };
  });
  let gate = 0, finishT = 0;
  const progress = (g: number, x: number, z: number) => g - Math.min(0.99, Math.hypot(course[g % course.length].x - x, course[g % course.length].z - z) / 60);
  s.target = grid;
  const highlight = () => rings.forEach((r, i) => {
    const on = i === gate % course.length && phase !== 'goto';
    r.paint.color.set(on ? '#F5A524' : '#2EC4B6');
    r.paint.emissive.set(on ? '#F5A524' : '#2EC4B6');
    if (r.paint.transparent) r.paint.opacity = on ? 1 : 0.45;
    r.ring.scale.setScalar(on ? 1.15 : 1);
  });
  highlight();
  return {
    name: `job-${job.id}`,
    dots: () => [...planetDots(s), ...racers.map((r) => ({ x: r.f.x, z: r.f.z, colour: r.who === 'zip' ? '#2EC4B6' : '#F5A524', size: 4, ring: true }))],
    update(dt, t) {
      for (const r of racers) { r.f.sync(dt, t); r.f.model!.group.position.y = Math.sin(t * 3 + (r.who === 'zip' ? 0 : 2)) * 0.3; r.f.model!.group.rotation.z = -r.f.turnRate * 0.2; }
      if (phase === 'goto') {
        s.hud.job({ icon: PARCEL_ICONS.rings, text: pl.name });
        fly(s, dt);
        if (Math.hypot(s.player.x - grid.x, s.player.z - grid.z) < 14) {
          phase = 'count';
          s.player.place(grid.x, grid.z, startAt.dir);
          s.player.stop();
          s.cam.snap(s.player);
          s.hud.say('zipzap', 'Ready? Fly through every ring, twice round!', 3000);
          highlight();
        }
        return;
      }
      if (phase === 'count') {
        const before = Math.ceil(countT);
        countT -= dt;
        s.player.stop(); s.player.sync(dt, t);
        if (Math.ceil(countT) !== before && countT > 0) { s.hud.big(String(Math.ceil(countT)), '#fff'); sfx('beep'); }
        if (countT <= 0) { phase = 'race'; s.hud.big('Go!', '#2EC4B6'); sfx('go'); }
        return;
      }
      raceT += dt;
      clock.tick(phase === 'race' ? dt : 0);
      const px = s.player.x, pz = s.player.z;
      if (phase === 'race') {
        s.target = course[gate % course.length];
        fly(s, dt);
        if (crossed(px, pz, s.player.x, s.player.z, course[gate % course.length], ringR(s) + 0.6)) {
          gate += 1; sfx('checkpoint');
          s.effects.push(sparkleBurst(s.stage.scene, rings[(gate - 1) % course.length].ring.position.clone(), '#FFF1A8'));
          if (gate === course.length) s.hud.big('Lap 2!', '#F5A524');
          if (gate >= GATES) { phase = 'done'; finishT = raceT; }
          highlight();
        }
      } else fly(s, dt, { turn: 0, throttle: -0.6, boost: false });
      // Zip and Zap
      const myP = progress(gate, s.player.x, s.player.z);
      for (const r of racers) {
        const tgt = course[r.gate % course.length];
        const behind = progress(r.gate, r.f.x, r.f.z) < myP - 1;
        const rx = r.f.x, rz = r.f.z;
        if (r.finish) r.f.step({ turn: 0, throttle: -0.5, boost: false }, dt);
        else r.f.step({ turn: steerTo(r.f, tgt.x, tgt.z), throttle: behind ? 0.6 : 0, boost: false }, dt);
        if (!r.finish && (crossed(rx, rz, r.f.x, r.f.z, tgt, 7) || Math.hypot(r.f.x - tgt.x, r.f.z - tgt.z) < 3)) { r.gate += 1; if (r.gate >= GATES) r.finish = raceT; }
      }
      const order = [{ p: phase === 'done' ? 1e6 - finishT : myP, me: true }, ...racers.map((r) => ({ p: r.finish ? 1e6 - r.finish : progress(r.gate, r.f.x, r.f.z), me: false }))].sort((a, b) => b.p - a.p);
      const place = order.findIndex((o) => o.me) + 1;
      s.hud.job({ icon: PARCEL_ICONS.rings, text: `${['1st', '2nd', '3rd'][place - 1]} · ${Math.min(gate + 1, GATES)}/${GATES}`, time: clock.t });
      if (phase === 'done' && finishT === raceT) {
        s.target = null;
        s.hud.big(place === 1 ? '1st!' : ['1st', '2nd', '3rd'][place - 1], place === 1 ? '#FFD84D' : '#fff');
        clock.finish('zipzap', place, { board: `${job.course}-rings`, value: Math.round(finishT * 10) / 10, lower: true, label: `${pl.name} rings in ${finishT.toFixed(1)}s` });
      }
    },
    dispose() { s.stage.scene.remove(group); },
  };
}

function towJob(s: Session, job: JobDef): Mode {
  const clock = jobClock(s, job);
  // The bus waits near Jellybean, or stuck in the belt on the way to Fizz
  const fz = s.world.planet('fizz');
  const a = Math.atan2(fz.z, fz.x), d = (BELT.inner + BELT.outer) / 2;
  const from = STOPS[job.from].region === 'sparkle' ? s.world.planet(job.from as PlanetId) : ringOf(s, job.from);
  const start = s.region.id;
  let region = start;
  const at = job.id === 'bus' ? { x: 55, z: -48 }
    : job.from !== 'fizz' ? { x: from.x - 34, z: from.z + 22 } // dozing just off Hootle Moon (or wherever it starts)
    : { x: Math.cos(a) * d, z: Math.sin(a) * d };
  const bus = spaceBus();
  bus.position.set(at.x, 0, at.z);
  s.stage.scene.add(bus);
  const tow = new Tow(at.x, at.z, 10);
  const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#FFF1A8' }));
  rope.visible = false;
  s.stage.scene.add(rope);
  const beacon = glow('#E5484D', 12, 0.8); beacon.position.set(at.x, 3, at.z); s.stage.scene.add(beacon);
  let hooked = false;
  s.target = at;
  return {
    name: `job-${job.id}`,
    dots: () => [...planetDots(s), { x: tow.x, z: tow.z, colour: '#FFD84D', size: 4, ring: true }],
    update(dt, t) {
      clock.tick(dt);
      s.hud.job({ icon: PARCEL_ICONS.bus, to: hooked ? STOP_ICON(job.to) : undefined, text: hooked ? STOPS[job.to].name : 'Space bus', time: clock.t });
      if (!hooked) {
        fly(s, dt);
        bus.rotation.z = Math.sin(t * 2) * 0.15; bus.position.y = Math.sin(t * 1.5) * 0.4;
        (beacon.material as THREE.SpriteMaterial).opacity = 0.4 + Math.sin(t * 6) * 0.4;
        if (Math.hypot(s.player.x - tow.x, s.player.z - tow.z) < 9) {
          hooked = true; rope.visible = true; beacon.visible = false;
          sfx('pop'); tune([7, 12], { step: 0.08, volume: 0.08 });
          s.hud.say('bus', 'Ding ding! Hooked on! Tow us gently, Captain.', 3200);
          s.target = stopTarget(s, job.to);
        }
        return;
      }
      const landed = flyTo(s, dt, job.to, 0.72);
      if (s.mode?.name === 'lane') { bus.visible = rope.visible = false; return; }
      if (region !== s.region.id) { // out of a Star Lane: the bus comes out right behind
        region = s.region.id;
        tow.x = s.player.x - s.player.fx * 12; tow.z = s.player.z - s.player.fz * 12; tow.vx = tow.vz = 0;
        bus.visible = rope.visible = true;
      }
      s.target = stopTarget(s, job.to);
      const hk = s.player.model!.hook.getWorldPosition(new THREE.Vector3());
      tow.step(hk.x, hk.z, dt);
      const hit = s.region.collide(tow, 3);
      if (hit.hit) { tow.vx += hit.nx * 6; tow.vz += hit.nz * 6; }
      bus.position.set(tow.x, Math.sin(t * 1.5) * 0.3, tow.z);
      bus.rotation.set(0, tow.h, Math.sin(t * 2) * 0.05);
      const front = new THREE.Vector3(tow.x + Math.sin(tow.h) * 3, 0.4, tow.z + Math.cos(tow.h) * 3);
      (rope.geometry as THREE.BufferGeometry).setFromPoints([hk, front]);
      if (landed) { visit(s, landed); if (landed === job.to) { s.target = null; clock.finish('bus'); } }
    },
    dispose() { s.stage.scene.remove(bus, rope, beacon); },
  };
}

interface Bird { f: Flyer; home: { x: number; z: number }; state: 'free' | 'bubbled' | 'gone'; bubble?: THREE.Mesh; t: number; drop?: THREE.Group; got: boolean; captain: boolean }

const magpieHome = (s: Session, job: JobDef) => { const p = job.kind === 'nest' ? s.world.nestAt : STOPS[job.from].region === 'sparkle' ? s.world.planet(job.from as PlanetId) : ringOf(s, job.from); return { x: p.x, z: p.z }; };

function magpieJob(s: Session, job: JobDef): Mode {
  const clock = jobClock(s, job);
  const nest = job.kind === 'nest';
  const centre = magpieHome(s, job);
  if (nest) s.world.nest.visible = true;
  const st = stats(s);
  const group = new THREE.Group();
  s.stage.scene.add(group);
  const birds: Bird[] = Array.from({ length: job.magpies! }, (_, i) => {
    const captain = i === 0 && (nest || job.id === 'spoon');
    const m = magpie(captain);
    m.scale.setScalar(2.2);
    const holder = new THREE.Group(); holder.add(m);
    const sh = parcel(job.parcel!); sh.scale.setScalar(0.9); sh.position.set(0, -2.2, 0); holder.add(sh);
    group.add(holder);
    const a = (i / job.magpies!) * Math.PI * 2;
    const f = new Flyer({ group: holder, body: m, update() {} } as never, 26 * (s.ctx.assist ? 0.62 : 0.78 * s.ctx.tune.pace), 30, 2.2);
    f.place(centre.x + Math.cos(a) * 34, centre.z + Math.sin(a) * 34, a);
    return { f, home: { x: centre.x, z: centre.z }, state: 'free', t: 0, got: false, captain };
  });
  const bubbles: { obj: THREE.Object3D; x: number; z: number; h: number; life: number }[] = [];
  let reload = 0;
  let phase: 'chase' | 'carry' = 'chase';
  const told = { first: false };
  const beamGeo = new THREE.SphereGeometry(1, 18, 12);
  const beamMat = new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.45, roughness: 0, clearcoat: 1, depthWrite: false });
  s.hud.magpies(true);
  const fire = (at?: { x: number; z: number } | null) => {
    const p = s.player;
    const o = new THREE.Mesh(beamGeo, beamMat);
    o.scale.setScalar(st.beamRadius * 0.6);
    group.add(o);
    bubbles.push({ obj: o, x: p.x + p.fx * 3, z: p.z + p.fz * 3, h: at ? Math.atan2(at.x - p.x, at.z - p.z) : p.h, life: 1.3 });
    reload = st.beamReload;
    sfx('pop');
  };
  const free = () => birds.filter((b) => b.state === 'free');
  const aim = () => {
    if (phase === 'carry') { s.target = stopTarget(s, job.to); return; }
    const drop = birds.find((b) => b.drop && !b.got);
    if (drop) { s.target = { x: drop.drop!.position.x, z: drop.drop!.position.z }; return; }
    const fb = free().sort((a, b) => Math.hypot(a.f.x - s.player.x, a.f.z - s.player.z) - Math.hypot(b.f.x - s.player.x, b.f.z - s.player.z))[0];
    s.target = fb ? { x: fb.f.x, z: fb.f.z } : centre;
  };
  aim();
  return {
    name: `job-${job.id}`,
    dots: () => [...planetDots(s), ...free().map((b) => ({ x: b.f.x, z: b.f.z, colour: '#23324A', size: 4, ring: true }))],
    update(dt, t) {
      clock.tick(dt);
      const caught = birds.filter((b) => b.got).length;
      s.hud.job({ icon: phase === 'carry' ? PARCEL_ICONS[job.parcel!] : PARCEL_ICONS.magpie, to: phase === 'carry' ? STOP_ICON(job.to) : undefined, text: phase === 'carry' ? STOPS[job.to].name : `${caught}/${birds.length}`, time: clock.t });
      reload = Math.max(0, reload - dt);
      s.hud.setBeam(reload <= 0 ? 1 : 0);
      // Bubble beam: B button (or auto-fire with the test autopilot)
      const p = s.player;
      const fb = free()[0];
      const autoFire = TEST.autopilot && fb && Math.hypot(fb.f.x - p.x, fb.f.z - p.z) < 26 && Math.abs(Math.atan2(Math.sin(Math.atan2(fb.f.x - p.x, fb.f.z - p.z) - p.h), Math.cos(Math.atan2(fb.f.x - p.x, fb.f.z - p.z) - p.h))) < 0.3;
      // Little Courier: it aims itself, and goes off by itself while Go is held
      const bird = little(s) ? nearestAhead(p, free().map((b) => b.f), Math.PI / 4, 45) : null;
      const going = input.held('go') || input.move.y > 0.3;
      if (phase === 'chase' && reload <= 0 && (input.pressed('b') || autoFire || (bird && going))) fire(bird);
      const landed = flyTo(s, dt, phase === 'carry' ? job.to : job.from);
      if (s.mode?.name === 'lane') { group.visible = false; return; }
      if (landed) visit(s, landed);
      for (const b of [...bubbles]) {
        b.life -= dt;
        b.x += Math.sin(b.h) * 62 * dt; b.z += Math.cos(b.h) * 62 * dt;
        b.obj.position.set(b.x, 0, b.z);
        let used = b.life <= 0;
        for (const m of free()) if (!used && Math.hypot(m.f.x - b.x, m.f.z - b.z) < st.beamRadius + 1.6) {
          used = true; m.state = 'bubbled'; m.t = 0;
          const bub = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 14), beamMat);
          m.f.model!.group.add(bub); m.bubble = bub;
          sfx('pop'); tune([12, 16, 19, 24], { step: 0.06, volume: 0.08 });
          s.hud.say(m.captain ? 'glint' : 'magpie', m.captain ? 'Oh! A bubble! I only wanted the shiny things...' : 'Squawk! Sorry! It was just so shiny!', 3200);
        }
        if (used) { group.remove(b.obj); bubbles.splice(bubbles.indexOf(b), 1); }
      }
      for (const m of birds) {
        const holder = m.f.model!.group;
        const body = m.f.model!.body;
        if (m.state === 'free') {
          const dx = m.f.x - p.x, dz = m.f.z - p.z, d = Math.hypot(dx, dz);
          let tx = m.home.x + Math.cos(t * 0.4 + m.f.cruise) * 30, tz = m.home.z + Math.sin(t * 0.4 + m.f.cruise) * 30;
          if (d < 34) { tx = m.f.x + (dx / d) * 30 + Math.sin(t * 2) * 10; tz = m.f.z + (dz / d) * 30 + Math.cos(t * 2) * 10; }
          if (Math.hypot(tx - m.home.x, tz - m.home.z) > 70) { tx = m.home.x; tz = m.home.z; }
          m.f.step({ turn: steerTo(m.f, tx, tz), throttle: d < 34 ? 0.4 : 0, boost: false }, dt);
          s.region.collide(m.f, 2);
          holder.position.set(m.f.x, 1 + Math.sin(t * 3) * 0.5, m.f.z);
          holder.rotation.y = m.f.h;
          (body.userData.flap as (t: number) => void)(t);
        } else if (m.state === 'bubbled') {
          m.t += dt;
          holder.position.y = 1 + Math.sin(m.t * 3) * 0.4;
          holder.rotation.y += dt;
          if (m.t > 1.6 && !m.drop) {
            // Lets go of the parcel, which floats there to be picked up
            const shiny = holder.children[1] as THREE.Group;
            holder.remove(shiny);
            shiny.position.set(m.f.x, -0.5, m.f.z);
            shiny.add(glow('#FFF1A8', 6, 0.7));
            group.add(shiny);
            m.drop = shiny;
            if (!told.first) { told.first = true; s.hud.say('nova', 'Grab the parcel! Fly right into it.', 3000); }
          }
          if (m.t > 3) {
            if (nest) { m.state = 'gone'; holder.remove(m.bubble!); } // stays, becomes a courier and follows you
            else { m.state = 'gone'; }
          }
        } else {
          // Gone: off home (or, at the nest, follow the Little Dipper)
          if (nest) {
            const i = birds.indexOf(m);
            const fx = p.x - p.fx * (10 + i * 4) + Math.cos(p.h) * (i - 1) * 5, fzz = p.z - p.fz * (10 + i * 4) - Math.sin(p.h) * (i - 1) * 5;
            holder.position.lerp(new THREE.Vector3(fx, 2, fzz), Math.min(1, dt * 3));
            holder.rotation.y = p.h;
            (body.userData.flap as (t: number) => void)(t);
          } else { holder.position.y += dt * 6; holder.scale.multiplyScalar(1 - dt * 0.5); if (holder.scale.x < 0.05) holder.visible = false; }
        }
        if (m.drop && !m.got) {
          m.drop.rotation.y += dt * 2;
          m.drop.position.y = -0.5 + Math.sin(t * 3) * 0.3;
          if (Math.hypot(m.drop.position.x - p.x, m.drop.position.z - p.z) < 5.5) {
            m.got = true; group.remove(m.drop); sfx('coin');
            setCargo(s, birds.filter((b) => b.got).map(() => job.parcel!));
          }
        }
      }
      if (phase === 'chase' && birds.every((b) => b.got)) {
        phase = 'carry';
        if (nest) s.hud.say('glint', 'We just love shiny things... Could we be Couriers too? We would sort ALL the parcels!', 5200);
        else s.hud.say('nova', `Got them all! Now to ${STOPS[job.to].name}.`, 3200);
      }
      aim();
      if (phase === 'carry' && landed === job.to) { s.target = null; clock.finish(nest ? 'glint' : job.id === 'spoon' ? 'gran' : hostOf(job.to)); }
    },
    dispose() { s.hud.magpies(false); s.stage.scene.remove(group); if (nest) s.world.nest.visible = !!s.save.done.nest; },
  };
}

// ---------------------------------------------------------------- first flight

function intro(s: Session) {
  const hq = s.world.planet('jellybean');
  s.player.place(hq.ring.x, hq.ring.z + 14, Math.PI);
  s.player.stop();
  s.cam.snap(s.player);
  visit(s, 'jellybean');
  s.hud.say('gran', introLine(), 5600);
  const idle: Mode = { name: 'intro', dots: () => planetDots(s), update(dt) { s.player.stop(); s.player.sync(dt, s.t); }, dispose() {} };
  s.mode = idle;
  later(s, 1800, () => { if (s.mode === idle) { s.mode = null; startJob(s, JOBS[0]); } });
}

/** Opening the game: a new courier picks a free first ship, then the tutorial job; everyone else flies straight from Courier HQ. */
async function startUp(s: Session) {
  s.hud.showRadar(false);
  await s.ready;
  if (S !== s) return;
  if (s.save.done.cake) { couriers(s); return; }
  if (s.bank.wallet.picked || s.bank.wallet.delivered > 0) { couriers(s); return; }
  pickStarter(s, () => couriers(s));
}

const pips = (n: number, of = 3) => h('span', { class: 'pips', 'aria-hidden': 'true' }, ...Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
const SPEED_PIC = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M36 6L14 36h16l-4 22 24-32H34z" fill="#FFD84D" stroke="#F5A524" stroke-width="3" stroke-linejoin="round"/></svg>';
const TURN_PIC = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M14 44a20 20 0 1 1 26 8" stroke="#3BA7E8" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M34 44l8 9-11 3z" fill="#3BA7E8"/></svg>';

/** The free first ship: three to choose from, picked once. */
function pickStarter(s: Session, then: () => void) {
  const card = h('div', { class: 'card event-card comet-card comet-starter', role: 'dialog', 'aria-label': 'Pick your first ship' });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = 'linear-gradient(180deg, #CBD5E1, #FFF8EC 60%)';
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'host', html: FACES.gran }), h('h2', {}, 'Pick your first ship')));
  const row = h('div', { class: 'comet-starters' });
  let busy = false;
  for (const id of STARTERS) {
    const sh = shipById(id)!;
    const speed = sh.speed >= 30 ? 3 : sh.speed >= 26 ? 2 : 1;
    const turn = sh.turn >= 1.1 ? 3 : sh.turn >= 1 ? 2 : 1;
    const b = h('button', { class: 'comet-starter-tile', type: 'button', 'aria-label': `${sh.name}: ${sh.blurb}` },
      h('span', { class: 'pic', html: hullIcon(id) }),
      h('b', {}, sh.name),
      h('span', { class: 'stat' }, h('span', { html: SPEED_PIC }), pips(speed)),
      h('span', { class: 'stat' }, h('span', { html: TURN_PIC }), pips(turn)),
      h('span', { class: 'stat boxes' }, ...Array.from({ length: sh.cargo }, () => h('span', { html: BOX }))));
    b.addEventListener('click', async () => {
      if (busy) return;
      busy = true; sfx('tap');
      const err = await s.bank.act({ op: 'starter', ship: id });
      if (S !== s) return;
      if (err && err !== 'Already picked') { busy = false; s.hud.say('gran', 'Oops, the hangar is busy. Try again in a moment!', 3200); return; }
      rebuildShip(s);
      panel.remove();
      sfx('cheer');
      then();
    });
    row.append(b);
  }
  card.append(row, h('p', { class: 'comet-board-note' }, 'It’s free! You can buy more ships in the Showroom later.'));
  s.root.append(panel);
  s.hud.say('gran', 'Welcome to Comet Couriers, Captain! Every courier needs a ship. Pick one, it’s free!', 5200);
}

// ---------------------------------------------------------------- Asteroid Patrol

function patrol(s: Session) {
  setMode(s, { name: 'patrol-wait', update() {}, dispose() {} });
  s.world.group.visible = false;
  s.cargo.visible = false;
  s.hud.showRadar(false);
  s.camOverride = true;
  s.target = null;
  const old = legacyPatrolBest(s.profile);
  const best = Math.max(s.save.patrolBest ?? 0, old ?? 0);
  const pm = patrolMode(s.stage, s.player.model!, s.ctx.assist, {
    onScore: (sc, combo, time) => s.hud.job({ icon: PARCEL_ICONS.rings.replace('#F5A524', '#FFD84D'), text: `${sc}${combo >= 1.5 ? ` x${Math.floor(combo)}` : ''}`, time }),
    onSay: (f, t) => s.hud.say(f, t, 3200),
    onBig: (t, c) => s.hud.big(t, c),
    onEnd: (score) => {
      const prev = s.save.patrolBest ?? 0;
      s.save.patrolBest = Math.max(prev, score); commit();
      town.report({ game: 'comet', event: 'patrol_played', data: { score } }, s.profile);
      sfx('cheer');
      const stars = score >= 9000 ? 3 : score >= 4500 ? 2 : 1;
      const beatOld = old !== null && score > old && (prev <= old);
      later(s, 1200, () => s.ctx.finish({
        stars, coins: 5 + Math.floor(score / 250), headline: beatOld ? 'You beat your old Star Patrol score!' : 'Patrol complete!',
        score: { board: 'patrol', value: score, lowerIsBetter: false, label: `${score} points` },
      }, { continueLabel: 'Couriers', onContinue: () => backToCouriers(s), onAgain: () => patrol(s) }));
    },
  }, { autopilot: () => TEST.autopilot, timeScale: () => TEST.timeScale, pace: s.ctx.assist ? 1 : s.ctx.tune.pace });
  s.mode = { name: 'patrol', update: (dt, t) => pm.update(dt, t), dispose: () => { pm.dispose(); } };
  if (best) later(s, 3600, () => s.hud.say('nova', `Your best is ${best} points. Can you beat it?`, 3500));
}

function backToCouriers(s: Session) {
  s.mode?.dispose();
  s.mode = null;
  s.world.group.visible = true;
  s.cargo.visible = true;
  s.hud.showRadar(true);
  s.camOverride = false;
  s.stage.camera.fov = 58; s.stage.camera.updateProjectionMatrix();
  couriers(s);
}

function couriers(s: Session) {
  s.hud.showRadar(true);
  s.run = null; s.fragile = false;
  setCargo(s, []);
  if (s.region.id !== 'sparkle') enterRegion(s, 'sparkle', null);
  s.route = null;
  if (!s.save.done.cake) { intro(s); return; }
  const hq = s.world.planet('jellybean');
  s.player.place(hq.ring.x, hq.ring.z + 30, Math.PI);
  s.at = 'jellybean';
  s.cam.snap(s.player);
  setMode(s, roam(s));
}

// ---------------------------------------------------------------- the module

function arrowModel(): THREE.Group {
  const g = new THREE.Group();
  const made = toy('guide_arrow');
  if (made) {
    // Flat on its back, tip forwards, then tilted up towards the chase camera
    made.rotation.set(Math.PI / 2 - 0.75, 0, 0);
    made.scale.set(1.3, 1.3, -1.3);
    g.add(made, glow('#FFF1A8', 8, 0.5));
    return g;
  }
  const shape = new THREE.Shape();
  shape.moveTo(0, 2.2); shape.lineTo(2, 0); shape.lineTo(1.1, 0); shape.lineTo(1.1, -1.8); shape.lineTo(-1.1, -1.8); shape.lineTo(-1.1, 0); shape.lineTo(-2, 0); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2); geo.scale(1, 1, -1);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 0.7, roughness: 0.3 }));
  // Tilted up towards the chase camera so it reads as a big arrow, not a flat plank
  m.rotation.x = -0.75;
  m.scale.setScalar(1.3);
  g.add(m);
  g.add(glow('#FFF1A8', 8, 0.5));
  return g;
}

const comet: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'screen game-comet', style: 'position:absolute;inset:0' });
    container.append(root);
    const stage = createStage(root, { sky: '#1C1A4A', fov: 58, action: true, shadows: false, saverFps: 30, bake: false });
    stage.camera.far = 3000; stage.camera.updateProjectionMatrix();
    stage.sun.intensity = 2.2;
    stage.sun.shadow.camera.left = -40; stage.sun.shadow.camera.right = 40; stage.sun.shadow.camera.top = 40; stage.sun.shadow.camera.bottom = -40;
    stage.sun.shadow.camera.far = 160; stage.sun.shadow.camera.updateProjectionMatrix();
    stage.scene.fog = null;
    const world = buildSystem();
    stage.scene.add(world.group);
    const save = cometSave(profile);
    commit();
    const bank = new CometBank(profile.id);
    const def = shipById(bank.wallet.active) ?? shipById(STARTER_SHIP)!;
    const lv = bank.wallet.ships[def.id] ?? baseLevels();
    const model = buildShip(save.ship, { animal: profile.animal, colour: profile.colour }, lv, def.id);
    stage.scene.add(model.group);
    const st = flyStats(def, lv);
    const player = new Flyer(model, st.speed, st.boost, 2.2);
    const cam = new SpaceCam(stage.camera);
    const arrow = arrowModel();
    stage.scene.add(arrow);
    const cargo = new THREE.Group();
    stage.scene.add(cargo);
    const dot = glow('#FFF1A8', 1).material.map!;
    const tailV = new THREE.Vector3(), projV = new THREE.Vector3();
    const sess: Session = {
      root, profile, ctx, save, stage, world, player, cam, arrow, cargo,
      hud: null as unknown as CometHud, mode: null, target: null, trail: makeTrail(stage.scene, dot), at: 'jellybean',
      t: 0, effects: [], camOverride: false, told: new Set(), paused: false, bumps: 0, fragile: false, look: buildLook(stage.scene, save.ship.trim),
      region: null as unknown as Region, regions: {}, wx: null, bakers: new Map(), ready: Promise.resolve(), route: null, spotDone: false, dockCool: 0, inside: null, focus: null, pendingJob: null,
      bank, run: null,
    };
    S = sess;
    sess.hud = createCometHud(root, { onHome: () => ctx.menu(), beam: true, onMap: () => galaxyMap(sess), talk: () => save.flight.talk, little: () => little(sess) });
    sess.region = sparkleRegion(world);
    sess.regions.sparkle = sess.region;
    sess.bakers.set(sess.region.group, bakeWhenSettled(sess.region.group));
    const showCredits = () => { const w = sess.bank.wallet; sess.hud.credits(w.credits || w.delivered ? w.credits : null, CREDIT_ICON); };
    showCredits();
    sess.bank.onChange(showCredits);
    sess.bank.onPaid = (r) => {
      if (S !== sess) return;
      sfx('coin');
      toast(root, `Your pay arrived! +${r.credits}`, 'coin', 4200);
      void speak(`Your pay arrived! ${r.credits} tokens.`, { priority: 'next' });
    };
    const askAgain = () => later(sess, 60_000, () => { if (sess.bank.waiting) void sess.bank.sendWaiting(); askAgain(); });
    askAgain();
    sess.ready = sess.bank.load().then(() => bringOver(sess)).catch(() => {});
    save.flight.style ??= ctx.assist ? 'little' : 'captain';
    sess.hud.restyle();
    applyFlight(sess);
    if (save.done.nest) world.nest.visible = true;
    // The other ships, the cargo and Comet Central come in quietly; the child's ship changes over when it can
    const had = modelReady('comet', `ship_${bank.wallet.active}`);
    void loadPics().then(() => { if (S === sess) showCredits(); });
    void loadRest().then(() => { if (S === sess && !had && modelReady('comet', `ship_${sess.bank.wallet.active}`)) rebuildShip(sess); });
    // A soft fill light so the night side of the planets isn't black
    const fill = new THREE.HemisphereLight('#C9A7FF', '#1C1A4A', 0.9);
    stage.scene.add(fill);
    const hq = world.planet('jellybean');
    player.place(hq.ring.x, hq.ring.z + 30, Math.PI);
    cam.snap(player);
    void startUp(sess);

    // Playing together: the family's other ships, in the same world as you
    sess.peers = peersInScene(stage.scene, {
      tagY: 3.6,
      tagScale: 2,
      build: (p) => {
        const m = buildShip(defaultShip(p.colour), { animal: p.animal as AnimalId, colour: p.colour });
        return { group: m.group, update: (dt, t, sp) => m.update(dt, t, 0, false, sp) };
      },
      onArrive: (p) => { sfx('pop'); toast(root, `${p.name} is flying here too!`, 'helper', 2600); },
    });
    sess.offWing = wingEvents(sess);

    stage.onFrame((dt, t) => {
      sess.t = t;
      input.update();
      // Seen by the others while flying in a world; inside the buildings, only in the lobby
      const mn = sess.mode?.name ?? '';
      const where = mn === 'roam' || mn === 'cargo' || mn === 'parked' || mn === 'wing' ? `comet:${sess.region.id}` : 'comet';
      if (where !== sess.together) { sess.together = where; joinPlace(where, profile); }
      if (where !== 'comet') sendPos({ x: player.x, y: 0, z: player.z, h: player.h, s: Math.min(1, player.speed / Math.max(1, player.cruise)) });
      sess.peers?.update(dt, t);
      wingTick(sess);
      if (input.pressed('pause')) ctx.menu();
      sess.region.update(dt, t, player);
      applyWeather(sess);
      // Merge still scenery once it has settled, and skip small things far away
      const inside = sess.mode?.name === 'inside' && sess.inside;
      const shownRoot = inside ? sess.inside!.group : sess.region.group.visible ? sess.region.group : null;
      if (shownRoot) sess.bakers.get(shownRoot)?.update(dt, stage.camera);
      for (let k = 0; k < TEST.timeScale; k++) sess.mode?.update(dt, t + k * dt);
      // The wallet has its own corner while roaming or carrying cargo, not in story jobs (and not in Little Courier's sky)
      sess.hud.showWallet(!mn.startsWith('job-') && !mn.startsWith('patrol') && (mn === 'inside' || !little(sess)));
      if (!sess.mode) player.sync(dt, t);
      else if (!sess.mode.name.startsWith('patrol') && sess.mode.name !== 'hangar' && sess.mode.name !== 'intro' && sess.mode.name !== 'lane' && sess.mode.name !== 'inside') player.sync(dt, t);
      for (let i = sess.effects.length - 1; i >= 0; i--) if (!sess.effects[i](dt)) sess.effects.splice(i, 1);
      if (!sess.camOverride) cam.update(player, dt);
      // Bumpy air wobbles the camera a little
      if (!sess.camOverride && sess.wx && sess.wx.shake > 0.02) {
        const k = sess.wx.shake * 0.35;
        stage.camera.position.x += Math.sin(t * 23) * k;
        stage.camera.position.y += Math.sin(t * 31 + 1) * k * 0.7;
      }
      // Parcels hang under the ship
      cargo.position.set(player.x, 0, player.z);
      cargo.rotation.y = player.h;
      cargo.children.forEach((c, i) => { c.position.y = -1.9 + Math.sin(t * 3 + i) * 0.15; c.rotation.y = Math.sin(t + i) * 0.3; });
      // The big arrow and the glowing trail always lead to the job
      const tp = sess.target;
      const showGuide = !!tp && !sess.camOverride && !!sess.mode && !sess.mode.name.startsWith('patrol');
      const dist = tp ? Math.hypot(tp.x - player.x, tp.z - player.z) : 0;
      if (showGuide && dist > 12) {
        const a = Math.atan2(tp!.x - player.x, tp!.z - player.z);
        arrow.visible = true;
        const ahead = 15 + Math.sin(t * 5) * 0.6;
        arrow.position.set(player.x + player.fx * ahead, -0.6, player.z + player.fz * ahead);
        arrow.rotation.y = a;
        sess.trail.set(new THREE.Vector2(player.x, player.z), new THREE.Vector2(tp!.x, tp!.z), t);
      } else { arrow.visible = false; sess.trail.set(null, null, t); }
      if (Math.floor(t * 10) % 2 === 0 && sess.mode && !sess.mode.name.startsWith('patrol')) sess.hud.radar(player.x, player.z, player.h, sess.mode.dots?.() ?? planetDots(sess), tp, t);
      // The new look: sky, far giant, dust and engine trail
      const flying = !sess.camOverride && world.group.visible;
      tailV.set(player.x - player.fx * 2.7, player.model!.body.position.y, player.z - player.fz * 2.7);
      sess.look.update(dt, { x: player.x, z: player.z, h: player.h, ux: player.ux, uz: player.uz, boosting: player.boosting, tail: flying ? tailV : null }, stage.camera, flying);
      // Glowing bracket round the target, with the distance
      if (showGuide) {
        projV.set(tp!.x, 0, tp!.z).project(stage.camera);
        const W = root.clientWidth, H = root.clientHeight;
        let sx = (projV.x * 0.5 + 0.5) * W, sy = (-projV.y * 0.5 + 0.5) * H;
        const behind = projV.z > 1;
        if (behind) { sx = W - sx; sy = H - sy; }
        // Keep clear of the top bar and the stick and buttons at the bottom
        const m = 48, top = 110, bottom = H - Math.min(160, H * 0.4);
        const edge = behind || sx < m || sx > W - m || sy < top || sy > bottom;
        if (edge) {
          // Pin to the edge of the screen in the direction of the target
          const cx = W / 2, cy = H / 2;
          let dx = sx - cx, dy = sy - cy;
          if (behind && Math.abs(dy) < 1) dy = 1;
          const kx = dx ? (dx > 0 ? (W - m - cx) / dx : (m - cx) / dx) : Infinity;
          const ky = dy ? (dy > 0 ? (bottom - cy) / dy : (top - cy) / dy) : Infinity;
          const k = Math.min(kx, ky, 1);
          sx = cx + dx * k; sy = cy + dy * k;
        }
        const near = sess.region.id === 'sparkle' ? sess.world.planets.find((pl) => Math.hypot(pl.ring.x - tp!.x, pl.ring.z - tp!.z) < 3) : undefined;
        const gate = sess.region.gates.find((g) => Math.hypot(g.x - tp!.x, g.z - tp!.z) < 3);
        const icon = near ? PLANET_ICON(near.id) : gate ? REGION_ICON(gate.to) : sess.region.id !== 'sparkle' ? REGION_ICON(sess.region.id) : undefined;
        sess.hud.bracket({ x: sx, y: sy, edge, close: dist < 40, metres: dist * 10, icon });
      } else sess.hud.bracket(null);
      const fc = sess.focus ?? player;
      stage.sun.position.set(fc.x + 40, 60, fc.z + 30);
      stage.sun.target.position.set(fc.x, 0, fc.z);
      stage.sun.target.updateMatrixWorld();
    });
    stage.start();

    if (new URLSearchParams(location.search).has('test')) {
      const p = () => sess.player;
      (window as unknown as { __comet: unknown }).__comet = {
        state: () => ({ x: p().x, z: p().z, h: p().h, speed: p().speed, mode: sess.mode?.name ?? null, target: sess.target, at: sess.at, stars: sess.save.stars, done: { ...sess.save.done }, visited: [...sess.save.visited], deliveries: sess.save.deliveries, upgrades: { ...sess.save.upgrades } }),
        teleport: (x: number, z: number, h = 0) => { p().place(x, z, h); sess.cam.snap(p()); },
        /** Any job at all, set off for as the chapter map would (to try far worlds). */
        tryJob: (j: JobDef) => { document.querySelectorAll('.panel').forEach((x) => x.remove()); goJob(sess, j); },
        job: (id: string) => { document.querySelectorAll('.panel').forEach((x) => x.remove()); startJob(sess, JOBS.find((j) => j.id === id) ?? todaysBoard(sess).find((j) => j.id === id)!); },
        couriers: () => { document.querySelectorAll('.panel').forEach((x) => x.remove()); couriers(sess); },
        patrol: () => { document.querySelectorAll('.panel').forEach((x) => x.remove()); patrol(sess); },
        hangar: () => hangar(sess, () => {}),
        giveStars: (n: number) => { sess.save.stars += n; commit(); },
        world: () => ({ planets: world.planets.map((pl) => ({ id: pl.id, ring: { x: pl.ring.x, z: pl.ring.z, dir: pl.ring.dir } })), nest: world.nestAt }),
        board: () => todaysBoard(sess).map((j) => ({ id: j.id, from: j.from, to: j.to, tag: j.tag, size: j.size, par: j.par })),
        boardDone: () => [...sess.save.board.done],
        setFlight: (pilot: boolean, sens = 'normal') => { sess.save.flight = { ...sess.save.flight, pilot, sens: sens as 'normal' }; applyFlight(sess); },
        openBoard: () => boardCard(sess, () => {}),
        openFlying: () => flyingCard(sess, () => {}),
        region: () => ({ id: sess.region.id, route: sess.route, finds: [...sess.save.finds], regions: [...sess.save.regions], gates: sess.region.gates.map((g) => ({ to: g.to, x: g.x, z: g.z, dir: g.dir })), spots: sess.region.spots.map((x) => ({ ...x })), findAt: sess.region.finds.map((f) => ({ id: f.id, x: f.x, z: f.z })) }),
        goRegion: (id: RegionId) => { document.querySelectorAll('.panel').forEach((x) => x.remove()); enterRegion(sess, id, LANES.find(([x, y]) => x === id || y === id)!.find((x) => x !== id)!); setMode(sess, roam(sess)); },
        weather: () => sess.wx && { ...sess.wx, kind: sess.region.weather?.kind },
        storm: () => sess.region.weather?.storm(),
        calm: () => sess.region.weather?.calm(),
        gates: () => sess.region.gates.map((g) => ({ to: g.to, x: g.x, z: g.z, locked: !worldOpen(sess, g.to) })),
        map: () => galaxyMap(sess),
        inside: () => { document.querySelectorAll('.panel').forEach((x) => x.remove()); setMode(sess, parked(sess)); if (sess.region.id !== 'central') enterRegion(sess, 'central', 'sparkle'); setMode(sess, insideMode(sess)); },
        cart: () => sess.inside ? { ...sess.inside.cart, bays: sess.inside.bays.map((b) => ({ id: b.id, x: b.x, z: b.z })) } : null,
        pending: () => sess.pendingJob?.id ?? null,
        cartNear: (id: BayId) => { const im = sess.inside; if (!im) return; const b = im.bays.find((x) => x.id === id)!; const k = (Math.hypot(b.x, b.z) - 5) / Math.hypot(b.x, b.z); im.cart.x = b.x * k; im.cart.z = b.z * k; im.cart.h = Math.atan2(b.x, b.z); im.cart.v = 0; },
        wallet: () => ({ ...sess.bank.wallet, where: sess.bank.where }),
        homeWallet: () => { sess.bank.where = null; return sess.bank.load(); },
        contracts: () => contractsFor(dayKey()),
        big: () => bigContractsFor(dayKey()),
        regional: (from: StopId) => regionalFor(dayKey(), from),
        company: (o: Parameters<CometBank['company']>[0]) => sess.bank.company(o),
        office: () => { document.querySelectorAll('.panel').forEach((x) => x.remove()); officeCard(sess, () => {}); },
        terminal: () => { document.querySelectorAll('.panel').forEach((x) => x.remove()); cargoTerminalCard(sess, () => {}, (c, token) => startCargo(sess, c, token)); },
        cargo: async (id: string) => { document.querySelectorAll('.panel').forEach((x) => x.remove()); const c = contractById(id, dayKey())!; const r = await sess.bank.start(id); if ('error' in r) return r.error; if (sess.region.id !== 'central') { setMode(sess, parked(sess)); enterRegion(sess, 'central', 'sparkle'); } else setMode(sess, parked(sess)); const sp = sess.region.spots[0]; sess.player.place(sp.x, sp.z + 16, 0); sess.cam.snap(sess.player); startCargo(sess, c, r.token); return null; },
        run: () => sess.run ? { id: sess.run.c.id, to: sess.run.c.to, t: sess.run.t, condition: sess.run.condition, hops: sess.run.hops } : null,
        test: TEST,
        scene: () => sess.stage.scene,
        peers: () => sess.peers?.list().map((p) => ({ name: p.peer.name, x: p.x, z: p.z })) ?? [],
        together: () => sess.together,
        wing: () => sess.wing ? { lead: sess.wing.name, to: sess.wing.to, arrived: sess.wing.arrived, token: !!sess.wing.token } : null,
        helpers: () => [...(sess.helpers?.values() ?? [])],
        baked: () => [...sess.bakers.entries()].map(([g, b]) => ({ region: Object.entries(sess.regions).find(([, r]) => r?.group === g)?.[0] ?? 'inside', ...b.stats() })),
      };
    }
  },
  stop() {
    if (!S) return;
    S.ctx.timers.clear();
    S.mode?.dispose();
    S.peers?.dispose();
    S.offWing?.();
    leavePlace();
    S.trail.dispose();
    S.look.dispose();
    S.inside?.dispose();
    S.hud.dispose();
    S.stage.dispose();
    document.querySelectorAll('.panel, .garage-panel').forEach((x) => x.remove());
    TEST.autopilot = false; TEST.timeScale = 1;
    S = null;
  },
};

/** For the tests: a job's clock on a made-up session. */
export const forTests = { jobClock, visit: (s: unknown) => { S = s as Session; return S; } };

export default comet;
