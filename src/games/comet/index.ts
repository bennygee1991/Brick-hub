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
import type { Profile } from '../../core/types';
import { sparkleBurst } from '../../hub/props';
import { button, h, htmlEl } from '../../ui/dom';
import { Flyer, makeTrail, SpaceCam, steerTo, Tow, type FlyControls } from './flight';
import { openHangar, shipIcon } from './hangar';
import { createCometHud, FACES, PARCEL_ICONS, STAR, type CometHud, type RadarDot } from './hud';
import { JOBS, jobStars, openJobs, PLANET_NAMES, type JobDef, type ParcelKind, type PlanetId } from './jobs';
import { alienRacer, magpie, parcel, spaceBus } from './models';
import { patrolMode } from './patrol';
import { cometSave, legacyPatrolBest, recordJob, type CometSave } from './progress';
import { buildShip, shipStats } from './ship';
import { BELT, buildSystem, glow, type Planet, type SystemWorld } from './system';

interface Mode { name: string; update(dt: number, t: number): void; dispose(): void; dots?(): RadarDot[] }

interface Session {
  root: HTMLElement;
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
  at: PlanetId;
  t: number;
  effects: ((dt: number) => boolean)[];
  camOverride: boolean;
  told: Set<string>;
  paused: boolean;
}

let S: Session | null = null;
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
  const c = { jellybean: ['#FF8FAB', '#FFC2D6'], hootle: ['#6BAA5A', '#3F8F4F'], fizz: ['#4CC9F0', '#BFEFFF'] }[p];
  return `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="34" r="22" fill="${c[0]}"/><circle cx="24" cy="28" r="6" fill="${c[1]}"/><circle cx="40" cy="42" r="4" fill="${c[1]}"/><ellipse cx="32" cy="34" rx="30" ry="7" fill="none" stroke="#FFB84D" stroke-width="3" transform="rotate(-15 32 34)"/></svg>`;
};
const jobIcon = (j: JobDef) => PARCEL_ICONS[j.kind === 'race' ? 'rings' : j.kind === 'tow' ? 'bus' : j.kind === 'nest' ? 'nest' : j.kind === 'magpie' ? 'magpie' : (j.parcel ?? 'letter')];

// ---------------------------------------------------------------- flying

function playerControls(s: Session): FlyControls {
  if (TEST.autopilot && s.target) {
    const d = Math.hypot(s.target.x - s.player.x, s.target.z - s.player.z);
    return { turn: steerTo(s.player, s.target.x, s.target.z), throttle: 0, boost: d > 40 };
  }
  let turn = input.move.x;
  // Helper: a gentle nudge towards the job when the stick is let go
  if (s.ctx.assist && s.target && Math.abs(turn) < 0.1) turn = steerTo(s.player, s.target.x, s.target.z) * 0.3;
  const throttle = input.held('brake') ? -1 : input.held('go') ? 1 : input.move.y;
  return { turn, throttle, boost: input.held('a') };
}

function fly(s: Session, dt: number, c: FlyControls = playerControls(s), drag = 1) {
  const p = s.player;
  const wasBoost = p.boosting;
  p.step(c, dt, drag);
  if (p.boosting && !wasBoost) sfx('whoosh');
  const hit = s.world.collide(p, p.radius);
  if (hit.hit && p.bonked <= 0) {
    p.bonk(hit.nx, hit.nz);
    sfx('boing');
    s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(p.x, 0, p.z), '#BFEFFF'));
    if (!s.told.has('bonk')) { s.told.add('bonk'); s.hud.say('nova', 'Boing! Space rocks just bounce us away. No harm done!'); }
  }
  // The edge of the Sparkle System turns you gently round
  const r = Math.hypot(p.x, p.z);
  if (r > s.world.edge) {
    const home = Math.atan2(-p.x, -p.z);
    p.h += Math.atan2(Math.sin(home - p.h), Math.cos(home - p.h)) * Math.min(1, dt * 2);
    if (!s.told.has('edge')) { s.told.add('edge'); s.hud.say('nova', "That's the edge of the Sparkle System. Let's turn round!"); setTimeout(() => s.told.delete('edge'), 15000); }
  }
  for (const l of s.world.locked) if (Math.hypot(l.x - p.x, l.z - p.z) < l.r + 30 && !s.told.has(l.id)) { s.told.add(l.id); s.hud.say('nova', `That's ${l.name}! We can't land there yet. Soon!`); }
}

/** Did the ship pass through a ring between two frames? */
function crossed(px: number, pz: number, nx: number, nz: number, ring: { x: number; z: number; dir: number }, radius: number): boolean {
  const fx = Math.sin(ring.dir), fz = Math.cos(ring.dir);
  const d0 = (px - ring.x) * fx + (pz - ring.z) * fz, d1 = (nx - ring.x) * fx + (nz - ring.z) * fz;
  if (d0 === d1 || Math.sign(d0) === Math.sign(d1)) return false;
  const k = d0 / (d0 - d1);
  return Math.hypot(px + (nx - px) * k - ring.x, pz + (nz - pz) * k - ring.z) < radius;
}
const ringR = (s: Session) => (s.ctx.assist ? 7 : 5.2 / Math.sqrt(s.ctx.tune.pace));

/** Flies one frame and returns the planet whose landing ring was crossed. */
function flyAndLand(s: Session, dt: number, drag = 1): Planet | null {
  const px = s.player.x, pz = s.player.z;
  fly(s, dt, playerControls(s), drag);
  for (const pl of s.world.planets) if (crossed(px, pz, s.player.x, s.player.z, pl.ring, ringR(s))) return pl;
  return null;
}

function visit(s: Session, id: PlanetId) {
  s.at = id;
  if (s.save.visited.includes(id)) return;
  s.save.visited.push(id);
  commit();
  town.report({ game: 'comet', event: 'planet_visited', data: { planet: id } }, s.profile);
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
  return [
    ...s.world.planets.map((p) => ({ x: p.x, z: p.z, colour: p.colour, size: p.r * 0.45 })),
    ...s.world.locked.map((l) => ({ x: l.x, z: l.z, colour: '#5B6B99', size: 5 })),
  ];
}

// ---------------------------------------------------------------- roaming and landing

function roam(s: Session, msg?: [string, string]): Mode {
  setCargo(s, []);
  s.hud.job(null);
  s.hud.targets(null);
  const next = openJobs(s.save.done).find((j) => !s.save.done[j.id]);
  s.target = next ? ringTarget(s, 'jellybean') : null;
  let card: (() => void) | null = null;
  let novaT = 40;
  if (msg) s.hud.say(msg[0], msg[1], 4200);
  else if (next) setTimeout(() => S === s && s.mode?.name === 'roam' && s.hud.say('gran', 'Come back to Courier HQ for your next job, Captain!', 4000), 1200);
  return {
    name: 'roam',
    dots: () => planetDots(s),
    update(dt) {
      if (card) { s.player.speed *= 0.9; s.player.sync(dt, s.t); return; }
      const landed = flyAndLand(s, dt);
      if (landed) { card = planetCard(s, landed, () => { card = null; }); }
      novaT -= dt;
      if (novaT <= 0) { novaT = 45 + Math.random() * 20; s.hud.say('nova', NOVA_LINES[Math.floor(Math.random() * NOVA_LINES.length)], 4200); }
    },
    dispose() { card?.(); },
  };
}

function planetCard(s: Session, pl: Planet, onClose: () => void): () => void {
  sfx('sparkle');
  visit(s, pl.id);
  s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(pl.ring.x, 0, pl.ring.z), '#FFE3A8'));
  const card = h('div', { class: 'card event-card comet-card', role: 'dialog', 'aria-label': pl.name });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = `linear-gradient(180deg, color-mix(in srgb, ${pl.colour} 30%, #FFF8EC), #FFF8EC 55%)`;
  const hq = pl.id === 'jellybean';
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: PLANET_ICON(pl.id) }), h('h2', {}, hq ? 'Courier HQ' : pl.name), h('span', { class: 'host', html: FACES[HOST[pl.id]] })));
  const close = () => { panel.remove(); onClose(); };
  const jobs = openJobs(s.save.done).filter((j) => hq || j.from === pl.id);
  const grid = h('div', { class: 'comet-jobs' });
  for (const j of jobs) {
    const got = s.save.done[j.id] ?? 0;
    const b = h('button', { class: `comet-job-tile${got ? '' : ' new'}`, type: 'button', 'aria-label': j.title },
      h('span', { class: 'n' }, String(j.n)), h('span', { class: 'pic', html: jobIcon(j) }),
      h('span', { class: 'got' }, ...[1, 2, 3].map((i) => h('i', { class: i <= got ? 'on' : '', html: STAR }))));
    b.addEventListener('click', () => { sfx('tap'); panel.remove(); onClose(); startJob(s, j); });
    grid.append(b);
  }
  if (jobs.length) card.append(grid);
  else card.append(h('p', { class: 'soon-teaser' }, `Hello from ${pl.name}! New jobs are waiting at Courier HQ.`));
  const row = h('div', { class: 'row' });
  if (hq) {
    const hb = button({ label: 'Hangar', aria: 'Hangar: paint and upgrades', colour: 'pink', big: true, onClick: () => { panel.remove(); hangar(s, onClose); } });
    hb.prepend(htmlEl(shipIcon(s.save.ship)));
    hb.classList.add('with-pic');
    row.append(hb);
  }
  row.append(button({ icon: 'play', label: 'Fly', aria: 'Fly on', colour: 'green', big: true, onClick: close }));
  card.append(row);
  s.root.append(panel);
  const greet = hq ? (jobs.some((j) => !s.save.done[j.id]) ? 'Welcome back, Captain! Pick a job.' : 'Every job done! You can fly any of them again.') : pl.id === 'hootle' ? 'Hoo hoo! Welcome to Hootle Moon.' : 'Splash! Welcome to Fizz.';
  s.hud.say(HOST[pl.id], greet, 3500);
  return () => panel.remove();
}

function hangar(s: Session, then: () => void) {
  s.camOverride = true;
  const p = s.player;
  p.speed = 0;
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
  s.hud.say('nova', 'Paint your ship! Stars buy upgrades.', 3500);
  openHangar(s.root, s.save, () => rebuildShip(s), () => {
    orbit.dispose();
    const first = !s.save.painted;
    s.save.painted = true; commit();
    if (first || !s.profile.town.stats.comet?.ship_painted) town.report({ game: 'comet', event: 'ship_painted', data: { ...s.save.ship } }, s.profile);
    tune([0, 7, 12], { step: 0.08, volume: 0.08 });
    s.mode = prev;
    s.cam.snap(p);
    then();
  }, (n) => s.hud.stars(n));
}

function rebuildShip(s: Session) {
  const old = s.player.model!;
  const m = buildShip(s.save.ship, { animal: s.profile.animal, colour: s.profile.colour }, s.save.upgrades);
  s.stage.scene.remove(old.group);
  s.stage.scene.add(m.group);
  s.player.model = m;
  const st = shipStats(s.save.upgrades);
  s.player.cruise = st.speed; s.player.boostSpeed = st.boost;
  s.player.sync(0, s.t);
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

function startJob(s: Session, job: JobDef) {
  const make: Record<JobDef['kind'], (s: Session, j: JobDef) => Mode> = { deliver: deliverJob, post: postJob, race: raceJob, tow: towJob, magpie: magpieJob, nest: magpieJob };
  s.hud.say(job.kind === 'race' ? 'zipzap' : job.kind === 'magpie' || job.kind === 'nest' ? 'gran' : 'gran', job.brief, 5200);
  setMode(s, make[job.kind](s, job));
}

/** Common clock and the finish for every job. */
function jobClock(s: Session, job: JobDef) {
  let t = 0, done = false;
  // Best time for this job, and the family record to beat
  s.hud.targets(timeTargetsEl('comet', `job-${job.id}`, s.profile));
  return {
    get t() { return t; },
    tick(dt: number) { if (!done) t += dt; },
    finish(thanksFace: string, place?: number, extra?: { board: string; value: number; lower: boolean; label: string }) {
      if (done) return;
      done = true;
      s.hud.targets(null);
      addScore({ game: 'comet', board: `job-${job.id}`, value: Math.round(t * 10) / 10, lowerIsBetter: true, assist: s.ctx.assist }, s.profile);
      const stars = jobStars(job, t / (s.ctx.assist ? 1 : s.ctx.tune.time), place);
      const first = !s.save.done[job.id];
      const gain = recordJob(s.save, job.id, stars);
      s.hud.stars(s.save.stars);
      const drops = job.kind === 'race' ? 0 : job.kind === 'post' ? job.drops!.length : 1;
      s.save.deliveries += drops; commit();
      town.report({ game: 'comet', event: 'job_done', data: { job: job.id, stars } }, s.profile);
      for (let i = 0; i < drops; i++) town.report({ game: 'comet', event: 'delivery_done', data: { job: job.id } }, s.profile);
      if (job.kind === 'race') town.report({ game: 'comet', event: 'ring_race_done', data: { planet: job.course, place, time: t } }, s.profile);
      if (job.kind === 'nest') town.report({ game: 'comet', event: 'magpie_nest_found' }, s.profile);
      if (first && JOBS.every((j) => s.save.done[j.id])) town.report({ game: 'comet', event: 'all_jobs_done' }, s.profile);
      s.hud.say(thanksFace, job.thanks, 4200);
      sfx('cheer');
      tune([0, 4, 7, 12, 16, 19, 24], { step: 0.07, volume: 0.09 });
      s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(s.player.x, 0, s.player.z), '#FFE680'));
      setCargo(s, []);
      const result: GameResult = {
        stars, coins: 8 + stars * 4 + (first ? 10 : 0),
        headline: job.kind === 'race' ? `${['1st', '2nd', '3rd'][(place ?? 1) - 1]} place!` : job.kind === 'nest' ? 'The Magpies are Couriers now!' : 'Delivered!',
        score: extra ? { board: extra.board, value: extra.value, lowerIsBetter: extra.lower, label: extra.label }
          : { board: 'deliveries', value: s.save.deliveries, lowerIsBetter: false, label: `${s.save.deliveries} ${s.save.deliveries === 1 ? 'delivery' : 'deliveries'}${gain ? ` · +${gain} stars` : ''}` },
      };
      setTimeout(() => { setMode(s, parked(s)); s.ctx.finish(result, {
        continueLabel: 'Fly on', onContinue: () => setMode(s, roam(s)),
        onAgain: () => startJob(s, job),
      }); }, 2200);
    },
  };
}

function deliverJob(s: Session, job: JobDef): Mode {
  const clock = jobClock(s, job);
  let phase: 'pickup' | 'carry' = s.at === job.from ? 'carry' : 'pickup';
  if (phase === 'carry') setCargo(s, [job.parcel!]);
  const aim = () => (s.target = ringTarget(s, phase === 'pickup' ? job.from : job.to));
  aim();
  const show = () => s.hud.job({ icon: phase === 'pickup' ? PLANET_ICON(job.from) : PARCEL_ICONS[job.parcel!], text: phase === 'pickup' ? PLANET_NAMES[job.from] : PLANET_NAMES[job.to], time: clock.t });
  return {
    name: `job-${job.id}`,
    dots: () => planetDots(s),
    update(dt) {
      clock.tick(dt); show();
      const landed = flyAndLand(s, dt);
      if (!landed) return;
      visit(s, landed.id);
      if (phase === 'pickup' && landed.id === job.from) {
        phase = 'carry'; setCargo(s, [job.parcel!]); aim(); sfx('pop');
        s.hud.say(job.parcel === 'penguin' ? 'penguin' : HOST[landed.id], `Here you are! Please take it to ${PLANET_NAMES[job.to]}.`, 3500);
      } else if (phase === 'carry' && landed.id === job.to) {
        s.target = null; clock.finish(job.parcel === 'penguin' ? 'penguin' : HOST[landed.id]);
      }
    },
    dispose() { setCargo(s, []); },
  };
}

function postJob(s: Session, job: JobDef): Mode {
  const clock = jobClock(s, job);
  const cap = shipStats(s.save.upgrades).cargo;
  const left = [...job.drops!];
  let hold: PlanetId[] = [];
  const load = () => { hold = left.slice(0, cap); setCargo(s, hold.map(() => 'letter')); sfx('pop'); };
  if (s.at === 'jellybean') load();
  const aim = () => {
    if (!hold.length) { s.target = ringTarget(s, 'jellybean'); return; }
    const near = [...hold].sort((a, b) => Math.hypot(s.world.planet(a).x - s.player.x, s.world.planet(a).z - s.player.z) - Math.hypot(s.world.planet(b).x - s.player.x, s.world.planet(b).z - s.player.z))[0];
    s.target = ringTarget(s, near);
  };
  aim();
  return {
    name: `job-${job.id}`,
    dots: () => planetDots(s),
    update(dt) {
      clock.tick(dt);
      s.hud.job({ icon: PARCEL_ICONS.letter, text: `${job.drops!.length - left.length}/${job.drops!.length}`, time: clock.t });
      const landed = flyAndLand(s, dt);
      if (!landed) return;
      visit(s, landed.id);
      if (landed.id === 'jellybean' && !hold.length && left.length) {
        load(); aim();
        if (left.length > hold.length) s.hud.say('nova', 'Our cargo bay only fits one letter. Bigger bays carry more!', 3800);
      } else if (hold.includes(landed.id)) {
        hold.splice(hold.indexOf(landed.id), 1); left.splice(left.indexOf(landed.id), 1);
        setCargo(s, hold.map(() => 'letter'));
        sfx('coin');
        if (!left.length) { s.target = null; clock.finish(HOST[landed.id]); return; }
        s.hud.say(HOST[landed.id], hold.length ? 'Thank you! Now the next letter.' : 'Thank you! Back to HQ for the next letter.', 3200);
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
    const m = new THREE.Mesh(new THREE.TorusGeometry(5, 0.45, 10, 40), new THREE.MeshStandardMaterial({ color: '#5EE0C8', emissive: '#5EE0C8', emissiveIntensity: 0.4, roughness: 0.3, transparent: true, opacity: 0.6 }));
    m.position.set(c.x, 0, c.z); m.rotation.y = c.dir;
    group.add(m);
    return m;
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
    (r.material as THREE.MeshStandardMaterial).color.set(on ? '#FFB84D' : '#5EE0C8');
    (r.material as THREE.MeshStandardMaterial).emissive.set(on ? '#FFB84D' : '#5EE0C8');
    (r.material as THREE.MeshStandardMaterial).opacity = on ? 1 : 0.45;
    r.scale.setScalar(on ? 1.15 : 1);
  });
  highlight();
  return {
    name: `job-${job.id}`,
    dots: () => [...planetDots(s), ...racers.map((r) => ({ x: r.f.x, z: r.f.z, colour: r.who === 'zip' ? '#5EE0C8' : '#FFB84D', size: 4, ring: true }))],
    update(dt, t) {
      for (const r of racers) { r.f.sync(dt, t); r.f.model!.group.position.y = Math.sin(t * 3 + (r.who === 'zip' ? 0 : 2)) * 0.3; r.f.model!.group.rotation.z = -r.f.turnRate * 0.2; }
      if (phase === 'goto') {
        s.hud.job({ icon: PARCEL_ICONS.rings, text: pl.name });
        fly(s, dt);
        if (Math.hypot(s.player.x - grid.x, s.player.z - grid.z) < 14) {
          phase = 'count';
          s.player.place(grid.x, grid.z, startAt.dir);
          s.player.speed = 0;
          s.cam.snap(s.player);
          s.hud.say('zipzap', 'Ready? Fly through every ring, twice round!', 3000);
          highlight();
        }
        return;
      }
      if (phase === 'count') {
        const before = Math.ceil(countT);
        countT -= dt;
        s.player.speed = 0; s.player.sync(dt, t);
        if (Math.ceil(countT) !== before && countT > 0) { s.hud.big(String(Math.ceil(countT)), '#fff'); sfx('beep'); }
        if (countT <= 0) { phase = 'race'; s.hud.big('Go!', '#5EE0C8'); sfx('go'); }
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
          s.effects.push(sparkleBurst(s.stage.scene, rings[(gate - 1) % course.length].position.clone(), '#FFE3A8'));
          if (gate === course.length) s.hud.big('Lap 2!', '#FFB84D');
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
        s.hud.big(place === 1 ? '1st!' : ['1st', '2nd', '3rd'][place - 1], place === 1 ? '#FFC93C' : '#fff');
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
  const from = s.world.planet(job.from);
  const at = job.id === 'bus' ? { x: 55, z: -48 }
    : job.from === 'hootle' ? { x: from.x - 34, z: from.z + 22 } // dozing just off Hootle Moon
    : { x: Math.cos(a) * d, z: Math.sin(a) * d };
  const bus = spaceBus();
  bus.position.set(at.x, 0, at.z);
  s.stage.scene.add(bus);
  const tow = new Tow(at.x, at.z, 10);
  const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#FFE3A8' }));
  rope.visible = false;
  s.stage.scene.add(rope);
  const beacon = glow('#FF5A5F', 12, 0.8); beacon.position.set(at.x, 3, at.z); s.stage.scene.add(beacon);
  let hooked = false;
  s.target = at;
  return {
    name: `job-${job.id}`,
    dots: () => [...planetDots(s), { x: tow.x, z: tow.z, colour: '#FFC93C', size: 4, ring: true }],
    update(dt, t) {
      clock.tick(dt);
      s.hud.job({ icon: PARCEL_ICONS.bus, text: hooked ? PLANET_NAMES[job.to] : 'Space bus', time: clock.t });
      if (!hooked) {
        fly(s, dt);
        bus.rotation.z = Math.sin(t * 2) * 0.15; bus.position.y = Math.sin(t * 1.5) * 0.4;
        (beacon.material as THREE.SpriteMaterial).opacity = 0.4 + Math.sin(t * 6) * 0.4;
        if (Math.hypot(s.player.x - tow.x, s.player.z - tow.z) < 9) {
          hooked = true; rope.visible = true; beacon.visible = false;
          sfx('pop'); tune([7, 12], { step: 0.08, volume: 0.08 });
          s.hud.say('bus', 'Ding ding! Hooked on! Tow us gently, Captain.', 3200);
          s.target = ringTarget(s, job.to);
        }
        return;
      }
      const landed = flyAndLand(s, dt, 0.72);
      const hk = s.player.model!.hook.getWorldPosition(new THREE.Vector3());
      tow.step(hk.x, hk.z, dt);
      const hit = s.world.collide(tow, 3);
      if (hit.hit) { tow.vx += hit.nx * 6; tow.vz += hit.nz * 6; }
      bus.position.set(tow.x, Math.sin(t * 1.5) * 0.3, tow.z);
      bus.rotation.set(0, tow.h, Math.sin(t * 2) * 0.05);
      const front = new THREE.Vector3(tow.x + Math.sin(tow.h) * 3, 0.4, tow.z + Math.cos(tow.h) * 3);
      (rope.geometry as THREE.BufferGeometry).setFromPoints([hk, front]);
      if (landed) { visit(s, landed.id); if (landed.id === job.to) { s.target = null; clock.finish('bus'); } }
    },
    dispose() { s.stage.scene.remove(bus, rope, beacon); },
  };
}

interface Bird { f: Flyer; home: { x: number; z: number }; state: 'free' | 'bubbled' | 'gone'; bubble?: THREE.Mesh; t: number; drop?: THREE.Group; got: boolean; captain: boolean }

function magpieJob(s: Session, job: JobDef): Mode {
  const clock = jobClock(s, job);
  const nest = job.kind === 'nest';
  const centre = nest ? s.world.nestAt : (() => { const p = s.world.planet(job.from); return { x: p.x, z: p.z }; })();
  if (nest) s.world.nest.visible = true;
  const st = shipStats(s.save.upgrades);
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
  const beamMat = new THREE.MeshPhysicalMaterial({ color: '#BFEFFF', transparent: true, opacity: 0.45, roughness: 0, clearcoat: 1, depthWrite: false });
  const fire = () => {
    const p = s.player;
    const o = new THREE.Mesh(beamGeo, beamMat);
    o.scale.setScalar(st.beamRadius * 0.6);
    group.add(o);
    bubbles.push({ obj: o, x: p.x + p.fx * 3, z: p.z + p.fz * 3, h: p.h, life: 1.3 });
    reload = st.beamReload;
    sfx('pop');
  };
  const free = () => birds.filter((b) => b.state === 'free');
  const aim = () => {
    if (phase === 'carry') { s.target = ringTarget(s, job.to); return; }
    const drop = birds.find((b) => b.drop && !b.got);
    if (drop) { s.target = { x: drop.drop!.position.x, z: drop.drop!.position.z }; return; }
    const fb = free().sort((a, b) => Math.hypot(a.f.x - s.player.x, a.f.z - s.player.z) - Math.hypot(b.f.x - s.player.x, b.f.z - s.player.z))[0];
    s.target = fb ? { x: fb.f.x, z: fb.f.z } : centre;
  };
  aim();
  return {
    name: `job-${job.id}`,
    dots: () => [...planetDots(s), ...free().map((b) => ({ x: b.f.x, z: b.f.z, colour: '#1B1B24', size: 4, ring: true }))],
    update(dt, t) {
      clock.tick(dt);
      const caught = birds.filter((b) => b.got).length;
      s.hud.job({ icon: phase === 'carry' ? PARCEL_ICONS[job.parcel!] : PARCEL_ICONS.magpie, text: phase === 'carry' ? PLANET_NAMES[job.to] : `${caught}/${birds.length}`, time: clock.t });
      reload = Math.max(0, reload - dt);
      s.hud.setBeam(reload <= 0 ? 1 : 0);
      // Bubble beam: B button (or auto-fire with the test autopilot)
      const p = s.player;
      const fb = free()[0];
      const autoFire = TEST.autopilot && fb && Math.hypot(fb.f.x - p.x, fb.f.z - p.z) < 26 && Math.abs(Math.atan2(Math.sin(Math.atan2(fb.f.x - p.x, fb.f.z - p.z) - p.h), Math.cos(Math.atan2(fb.f.x - p.x, fb.f.z - p.z) - p.h))) < 0.3;
      if (phase === 'chase' && reload <= 0 && (input.pressed('b') || autoFire)) fire();
      const landed = flyAndLand(s, dt);
      if (landed) visit(s, landed.id);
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
          s.world.collide(m.f, 2);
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
            shiny.add(glow('#FFE680', 6, 0.7));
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
        else s.hud.say('nova', `Got them all! Now to ${PLANET_NAMES[job.to]}.`, 3200);
      }
      aim();
      if (phase === 'carry' && landed?.id === job.to) { s.target = null; clock.finish(nest ? 'glint' : job.id === 'spoon' ? 'gran' : HOST[job.to]); }
    },
    dispose() { s.stage.scene.remove(group); if (nest) s.world.nest.visible = !!s.save.done.nest; },
  };
}

// ---------------------------------------------------------------- first flight

function intro(s: Session) {
  const hq = s.world.planet('jellybean');
  s.player.place(hq.ring.x, hq.ring.z + 14, Math.PI);
  s.player.speed = 0;
  s.cam.snap(s.player);
  visit(s, 'jellybean');
  s.hud.say('gran', 'Welcome to Comet Couriers, Captain! Here are the keys to your very own ship, the Little Dipper.', 5200);
  const idle: Mode = { name: 'intro', dots: () => planetDots(s), update(dt) { s.player.speed = 0; s.player.sync(dt, s.t); }, dispose() {} };
  s.mode = idle;
  setTimeout(() => {
    if (S !== s) return;
    hangar(s, () => { s.mode = null; startJob(s, JOBS[0]); });
  }, 2600);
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
    onScore: (sc, combo, time) => s.hud.job({ icon: PARCEL_ICONS.rings.replace('#FFB84D', '#FFC93C'), text: `${sc}${combo >= 1.5 ? ` x${Math.floor(combo)}` : ''}`, time }),
    onSay: (f, t) => s.hud.say(f, t, 3200),
    onBig: (t, c) => s.hud.big(t, c),
    onEnd: (score) => {
      const prev = s.save.patrolBest ?? 0;
      s.save.patrolBest = Math.max(prev, score); commit();
      town.report({ game: 'comet', event: 'patrol_played', data: { score } }, s.profile);
      sfx('cheer');
      const stars = score >= 9000 ? 3 : score >= 4500 ? 2 : 1;
      const beatOld = old !== null && score > old && (prev <= old);
      setTimeout(() => s.ctx.finish({
        stars, coins: 5 + Math.floor(score / 250), headline: beatOld ? 'You beat your old Star Patrol score!' : 'Patrol complete!',
        score: { board: 'patrol', value: score, lowerIsBetter: false, label: `${score} points` },
      }, { continueLabel: 'Couriers', onContinue: () => backToCouriers(s), onAgain: () => patrol(s) }), 1200);
    },
  }, { autopilot: () => TEST.autopilot, timeScale: () => TEST.timeScale, pace: s.ctx.assist ? 1 : s.ctx.tune.pace });
  s.mode = { name: 'patrol', update: (dt, t) => pm.update(dt, t), dispose: () => { pm.dispose(); } };
  if (best) setTimeout(() => S === s && s.hud.say('nova', `Your best is ${best} points. Can you beat it?`, 3500), 3600);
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
  if (!s.save.painted && !s.save.done.cake) { intro(s); return; }
  const hq = s.world.planet('jellybean');
  s.player.place(hq.ring.x, hq.ring.z + 30, Math.PI);
  s.at = 'jellybean';
  s.cam.snap(s.player);
  setMode(s, roam(s));
}

function chooser(s: Session) {
  s.hud.showRadar(false);
  const card = h('div', { class: 'card event-card comet-card', role: 'dialog', 'aria-label': 'Comet Couriers' });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = 'linear-gradient(180deg, #DCD0FF, #FFF8EC 60%)';
  card.append(h('h2', {}, 'Comet Couriers'));
  const old = legacyPatrolBest(s.profile);
  const best = Math.max(s.save.patrolBest ?? 0, old ?? 0);
  const tile = (label: string, pic: string, sub: string | null, fn: () => void) => {
    const b = h('button', { class: 'comet-mode-tile', type: 'button', 'aria-label': label }, h('span', { class: 'pic', html: pic }), h('b', {}, label), sub ? h('span', { class: 'sub' }, sub) : null);
    b.addEventListener('click', () => { sfx('tap'); panel.remove(); fn(); });
    return b;
  };
  const rocks = `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="11" fill="#A39882"/><circle cx="17" cy="17" r="3" fill="#8E8572"/><circle cx="46" cy="16" r="7" fill="#B48CF2"/><path d="M32 58c-6-6-8-16-2-26h4c6 10 4 20-2 26z" fill="#E8443A"/><circle cx="32" cy="40" r="3" fill="#BFEFFF"/><path d="M32 26l2 6h6l-5 3 2 6-5-4-5 4 2-6-5-3h6z" fill="#FFE680" transform="translate(12 -14) scale(.7)"/></svg>`;
  const done = Object.keys(s.save.done).length;
  card.append(h('div', { class: 'comet-modes' },
    tile('Couriers', shipIcon(s.save.ship) + PARCEL_ICONS.cake, done ? `${done} of ${JOBS.length} jobs` : null, () => couriers(s)),
    tile('Asteroid Patrol', rocks, best ? `Best ${best}` : null, () => patrol(s))));
  s.root.append(panel);
}

// ---------------------------------------------------------------- the module

function arrowModel(): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 2.2); shape.lineTo(2, 0); shape.lineTo(1.1, 0); shape.lineTo(1.1, -1.8); shape.lineTo(-1.1, -1.8); shape.lineTo(-1.1, 0); shape.lineTo(-2, 0); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2); geo.scale(1, 1, -1);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#FFB84D', emissive: '#FFB84D', emissiveIntensity: 0.7, roughness: 0.3 }));
  // Tilted up towards the chase camera so it reads as a big arrow, not a flat plank
  m.rotation.x = -0.75;
  m.scale.setScalar(1.3);
  g.add(m);
  g.add(glow('#FFE3A8', 8, 0.5));
  return g;
}

const comet: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'screen game-comet', style: 'position:absolute;inset:0' });
    container.append(root);
    const stage = createStage(root, { sky: '#17154A', fov: 58 , action: true });
    stage.camera.far = 1500; stage.camera.updateProjectionMatrix();
    stage.sun.intensity = 2.2;
    stage.sun.shadow.camera.left = -40; stage.sun.shadow.camera.right = 40; stage.sun.shadow.camera.top = 40; stage.sun.shadow.camera.bottom = -40;
    stage.sun.shadow.camera.far = 160; stage.sun.shadow.camera.updateProjectionMatrix();
    stage.scene.fog = null;
    const world = buildSystem();
    stage.scene.add(world.group);
    const save = cometSave(profile);
    commit();
    const model = buildShip(save.ship, { animal: profile.animal, colour: profile.colour }, save.upgrades);
    stage.scene.add(model.group);
    const st = shipStats(save.upgrades);
    const player = new Flyer(model, st.speed, st.boost, 2.2);
    const cam = new SpaceCam(stage.camera);
    const arrow = arrowModel();
    stage.scene.add(arrow);
    const cargo = new THREE.Group();
    stage.scene.add(cargo);
    const dot = glow('#FFE3A8', 1).material.map!;
    const sess: Session = {
      root, profile, ctx, save, stage, world, player, cam, arrow, cargo,
      hud: null as unknown as CometHud, mode: null, target: null, trail: makeTrail(stage.scene, dot), at: 'jellybean',
      t: 0, effects: [], camOverride: false, told: new Set(), paused: false,
    };
    S = sess;
    sess.hud = createCometHud(root, { onHome: () => ctx.exit(), beam: true });
    sess.hud.stars(save.stars);
    if (save.done.nest) world.nest.visible = true;
    // A soft fill light so the night side of the planets isn't black
    const fill = new THREE.HemisphereLight('#B48CF2', '#101A3D', 0.9);
    stage.scene.add(fill);
    const hq = world.planet('jellybean');
    player.place(hq.ring.x, hq.ring.z + 30, Math.PI);
    cam.snap(player);
    chooser(sess);

    stage.onFrame((dt, t) => {
      sess.t = t;
      input.update();
      if (input.pressed('pause')) ctx.exit();
      world.update(dt, t);
      for (let k = 0; k < TEST.timeScale; k++) sess.mode?.update(dt, t + k * dt);
      if (!sess.mode) player.sync(dt, t);
      else if (!sess.mode.name.startsWith('patrol') && sess.mode.name !== 'hangar' && sess.mode.name !== 'intro') player.sync(dt, t);
      for (let i = sess.effects.length - 1; i >= 0; i--) if (!sess.effects[i](dt)) sess.effects.splice(i, 1);
      if (!sess.camOverride) cam.update(player, dt);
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
      stage.sun.position.set(player.x + 40, 60, player.z + 30);
      stage.sun.target.position.set(player.x, 0, player.z);
      stage.sun.target.updateMatrixWorld();
    });
    stage.start();

    if (new URLSearchParams(location.search).has('test')) {
      const p = () => sess.player;
      (window as unknown as { __comet: unknown }).__comet = {
        state: () => ({ x: p().x, z: p().z, h: p().h, speed: p().speed, mode: sess.mode?.name ?? null, target: sess.target, at: sess.at, stars: sess.save.stars, done: { ...sess.save.done }, visited: [...sess.save.visited], deliveries: sess.save.deliveries, upgrades: { ...sess.save.upgrades } }),
        teleport: (x: number, z: number, h = 0) => { p().place(x, z, h); sess.cam.snap(p()); },
        job: (id: string) => { document.querySelectorAll('.panel').forEach((x) => x.remove()); startJob(sess, JOBS.find((j) => j.id === id)!); },
        couriers: () => { document.querySelectorAll('.panel').forEach((x) => x.remove()); couriers(sess); },
        patrol: () => { document.querySelectorAll('.panel').forEach((x) => x.remove()); patrol(sess); },
        hangar: () => hangar(sess, () => {}),
        giveStars: (n: number) => { sess.save.stars += n; sess.hud.stars(sess.save.stars); commit(); },
        world: () => ({ planets: world.planets.map((pl) => ({ id: pl.id, ring: { x: pl.ring.x, z: pl.ring.z, dir: pl.ring.dir } })), nest: world.nestAt }),
        test: TEST,
      };
    }
  },
  stop() {
    if (!S) return;
    S.mode?.dispose();
    S.trail.dispose();
    S.hud.dispose();
    S.stage.dispose();
    document.querySelectorAll('.panel, .garage-panel').forEach((x) => x.remove());
    TEST.autopilot = false; TEST.timeScale = 1;
    S = null;
  },
};

export default comet;
