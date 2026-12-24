/**
 * Tumbledown Tower: a climb. Floors, rooms and doors, charm picks, the roof,
 * floating home and the results.
 */
import * as THREE from 'three';
import { runTimer } from '../../core/timing';
import { addScore } from '../../core/rewards';
import { sfx, tune } from '../../core/audio';
import type { GameResult } from '../../core/game';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import { sparkleBurst } from '../../hub/props';
import { freeOwn } from '../../hub/toy';
import { glowSprite, greatLantern, mrsTeacup, prop, puffMesh, shuffle } from './models';
import { buildRoom, skyBehind, type Theme } from './room';
import { charm, climbResult, dailyScore, dailySeed, FLOORS, genFloor, offerCharms, OPPOSITE, pathToEnd, startHearts, todayKey, LITTLE_CLIMB, type CharmId, type Dir } from './rules';
import { BOSSES, startBoss } from './bosses';
import { earn, placeStar } from './stars';
import { LANTERN_STAR } from './hud';
import { toCamp } from './camp';
import { spawnBaddie, dropPickup } from './combat';
import { type Session, clock, has, helped, later, little, clone, placeCamera, bin, type Run } from './session';

// ---------------------------------------------------------------- rooms

export function clearWorld(s: Session) {
  // Used puffs, embers and stars are kept for the next room
  for (const g of [...s.shots.map((x) => x.g), ...s.pickups.map((x) => x.g), ...s.sparks.map((x) => x.g), ...(s.star ? [s.star.g] : [])]) bin(s, g);
  s.star = null;
  for (const o of [
    ...s.baddies.map((b) => b.model.group),
    ...s.helpers, ...s.friends.map((f) => f.g), s.boss?.model.group, s.stairs, s.lantern?.group,
  ]) if (o) { s.world.remove(o); freeOwn(o); }
  s.baddies = []; s.shots = []; s.pickups = []; s.sparks = []; s.helpers = []; s.friends = [];
  s.walk = null;
  s.boss = null; s.stairs = null; s.lantern = null; s.wave = [];
  s.hud.boss(null, 0);
  if (s.room) { s.world.remove(s.room.group); s.room.dispose(); s.room = null; }
}

export function setRoom(s: Session, theme: Theme, layout: number | Parameters<typeof buildRoom>[1], mirror: boolean, doors: Partial<Record<Dir, boolean>>) {
  clearWorld(s);
  s.theme = theme;
  s.room = buildRoom(theme, layout, mirror, doors);
  s.world.add(s.room.group);
  const night = theme === 'top';
  s.stage.scene.background = skyBehind();
  s.stage.sun.intensity = night ? 0.8 : 1.55;
}

export function addStairs(s: Session) {
  const st = prop('stairs', s.theme);
  st.position.set(0, 0, -1.2);
  st.scale.setScalar(0.01);
  s.world.add(st);
  s.stairs = st;
  s.effects.push((dt) => { const k = Math.min(1, st.scale.x + dt * 2.5); st.scale.setScalar(k); return k < 1; });
  s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(0, 0.6, -2), '#FFF1A8'));
}

// ---------------------------------------------------------------- the run

/** How many floors this climb has, and one of them. */
const floorsOf = (run: Pick<Run, 'little'>) => (run.little ? LITTLE_CLIMB.floors : FLOORS.length);
const floorOf = (run: Pick<Run, 'little' | 'seed'>, index: number) => genFloor(run.seed, index, run.little ? LITTLE_CLIMB.size(index) : undefined);

export function newRun(s: Session, daily: boolean, littleClimb = false) {
  const seed = daily ? dailySeed() : (Math.random() * 2 ** 31) >>> 0;
  s.run = { seed, daily, little: littleClimb, floorIndex: 0, floor: floorOf({ seed, little: littleClimb }, 0), roomId: 0, visited: new Set(), cleared: new Set(), opened: new Set(), roomsCleared: 0, embers: 0, bossesBeaten: 0, lantern: false, earned: [] };
  s.held = [];
  if (s.save.upgrades.anvil > 0 && s.save.starter) s.held.push(s.save.starter);
  s.maxHearts = Math.max(1, startHearts(s.save, s.ctx.assist, little(s)) + (s.ctx.assist ? 0 : s.ctx.tune.hearts - 3)) + (has(s, 'tea') ? 1 : 0);
  s.hearts = s.maxHearts;
  s.secondWind = false; s.powerCd = 0; s.dashLeft = has(s, 'socks') ? 2 : 1;
  s.save.runs += 1;
  if (!littleClimb && s.save.bestFloor < 1) s.save.bestFloor = 1;
  commit();
  town.report({ game: 'tower', event: 'run_started', data: { daily, little: littleClimb } }, s.profile);
  clock.timer?.dispose(); clock.timer = null; clock.t = 0;
  if (!daily && !littleClimb && !little(s)) clock.timer = runTimer(s.root, 'tower', 'climb-time', s.profile);
  s.hud.showRunBits(true);
  s.hud.charms(s.held);
  refreshCharmBits(s);
  enterFloor(s, 0);
}

export function enterFloor(s: Session, index: number) {
  const run = s.run!;
  run.floorIndex = index;
  run.floor = floorOf(run, index);
  run.visited = new Set(); run.cleared = new Set(); run.opened = new Set();
  if (!run.little && index + 1 > s.save.bestFloor) {
    s.save.bestFloor = index + 1;
    commit();
    town.report({ game: 'tower', event: 'floor_reached', data: { floor: index + 1 } }, s.profile);
  }
  enterRoom(s, run.floor.start, null);
  s.hud.big(FLOORS[index].name, FLOORS[index].colour === '#D9774B' ? '#FFD84D' : FLOORS[index].colour);
  const lines = [
    'The tower moved again! Find the stairs, Wick.',
    run.little ? 'Shh! The Library. Mind Big Mop, who is only a bit cross today.' : 'Shh! The Library. Big Mop lives up here.',
    'The Greenhouse! Mind the Grumble Pots among the plants.',
    'The Clock Loft! Tick-Tock guards the top.',
  ];
  later(s, 0.8, () => s.hud.say('shuffle', lines[index], 4200));
}

export function enterRoom(s: Session, id: number, from: Dir | null) {
  const run = s.run!;
  const f = run.floor;
  const room = f.rooms[id];
  run.roomId = id;
  run.visited.add(id);
  const doors: Partial<Record<Dir, boolean>> = {};
  for (const d of Object.keys(room.doors) as Dir[]) doors[d] = true;
  let layout: number | Parameters<typeof buildRoom>[1] = room.layout;
  if (room.kind === 'start') layout = [['rug', 0, 0.4], ['lamp', -8.4, -4.8], ['lamp', 8.4, -4.8]];
  if (room.kind === 'treasure') layout = [['rug', 0, 0.2], ['lamp', -8.4, 4.8], ['lamp', 8.4, 4.8]];
  if (room.kind === 'tea') layout = [['rug', 0, 0.8], ['kettle', -5.6, -4.4], ['lamp', 8.4, -4.8]];
  if (room.kind === 'boss') layout = [['lamp', -8.4, -4.8], ['lamp', 8.4, -4.8], ['lamp', -8.4, 4.8], ['lamp', 8.4, 4.8]];
  setRoom(s, f.id, layout, room.mirror, doors);
  // Wick steps in through the door they came from
  if (from) s.pos.copy(s.room!.doorAt(OPPOSITE[from]));
  else s.pos.set(0, 0, 3.6);
  s.vel.set(0, 0, 0);
  s.shield = has(s, 'jam');
  placeCamera(s, 0, true);
  const done = run.cleared.has(id) || room.kind === 'start' || room.kind === 'treasure' || room.kind === 'tea';
  if (room.kind === 'start' || room.kind === 'treasure' || room.kind === 'tea') run.cleared.add(id);
  s.room!.setOpen(done);
  if (done) showHint(s);
  // Say why the doors are shut, on the first floor and the first few rooms of a climb
  if (!done && room.kind !== 'boss' && (run.floorIndex === 0 || s.doorTips < 3)) {
    s.doorTips += 1;
    later(s, 1.2, () => s.hud.say('shuffle', 'The doors are shut! Puff the baddies to sleep and the doors will open.', 4200));
  }
  if (room.kind === 'start') {
    const sh = shuffle(); sh.position.set(-3.2, 1.6, -3.6); s.world.add(sh); s.helpers.push(sh);
  }
  if (room.kind === 'treasure') {
    const chest = prop('chest', s.theme); chest.position.set(0, 0, -1); s.world.add(chest); s.helpers.push(chest);
    s.room!.solids.push({ kind: 'box', x: 0, z: -1, hx: 0.7, hz: 0.48, r: 0 });
    if (run.opened.has(id)) (chest.getObjectByName('lid') as THREE.Object3D).rotation.x = -1.6;
    chest.name = 'chest';
  }
  if (room.kind === 'tea') {
    const tc = mrsTeacup(); tc.position.set(-3.6, 0, -4.2); s.world.add(tc); s.helpers.push(tc);
    s.room!.solids.push({ kind: 'circle', x: -3.6, z: -4.2, hx: 0, hz: 0, r: 1.0 });
    if (!run.opened.has(id)) later(s, 0.5, () => s.hud.say('teacup', 'Come in, dear! A warm cup of tea for you.', 3800));
  }
  if (!done) {
    if (room.kind === 'boss') startBoss(s, f.id === 'library' ? 'mop' : 'ticktock');
    else { s.wave = [...room.wave]; s.waveT = 0.7; }
  } else if ((room.kind === 'stairs' || room.kind === 'boss')) addStairs(s);
  placeStar(s);
  drawMap(s);
}

/** The little map, with each room's Lantern Star once it has been seen. */
export function drawMap(s: Session) {
  const run = s.run!;
  s.hud.map(run.floor, run.roomId, run.visited, run.cleared, s.save.lanternStars[run.floor.id]);
}

export function topRoom(s: Session) {
  const run = s.run!;
  run.floorIndex = floorsOf(run);
  s.hud.map(null, 0, new Set(), new Set());
  setRoom(s, 'top', [], false, {});
  s.pos.set(0, 0, 3.8);
  s.vel.set(0, 0, 0);
  placeCamera(s, 0, true);
  const l = greatLantern();
  l.group.position.set(0, 0, -1.6);
  l.group.scale.setScalar(run.little ? 0.8 : 1.35);
  s.world.add(l.group);
  s.lantern = l;
  s.lanternT = -1;
  s.room!.solids.push({ kind: 'circle', x: 0, z: -1.6, hx: 0, hz: 0, r: run.little ? 1.1 : 1.7 });
  s.room!.setOpen(false);
  // Stars and the sleeping town far below
  const sky = new THREE.Group();
  for (let i = 0; i < 60; i++) { const st = glowSprite('#FFF1A8', 0.5 + Math.random() * 0.5, 0.8); st.position.set((Math.random() - 0.5) * 60, -2 - Math.random() * 6, -12 - Math.random() * 20); sky.add(st); }
  s.world.add(sky); s.helpers.push(sky);
  s.hud.big('The Top!', '#FFD84D');
  later(s, 0.8, () => s.hud.say('shuffle', run.little ? 'The little lantern! Walk up and give it your flame.' : 'There it is! Walk up and give the Great Lantern your flame.', 4600));
}

export function showHint(s: Session) {
  const run = s.run!;
  // The glowing path: always on Easy and in Little Flame, and for everyone until they have reached floor 2
  if (!(helped(s) || s.save.bestFloor <= 1) || !s.room) { s.room?.setHint(null); return; }
  const room = run.floor.rooms[run.roomId];
  if (room.kind === 'stairs' || room.kind === 'boss') { s.room.setHint(null); return; }
  s.room.setHint(pathToEnd(run.floor, run.roomId));
}

export function go(s: Session, d: Dir) {
  const run = s.run!;
  const to = run.floor.rooms[run.roomId].doors[d];
  if (to === undefined) return;
  s.state = 'busy';
  s.hud.fade(true);
  sfx('whoosh');
  later(s, 0.28, () => { enterRoom(s, to, d); s.hud.fade(false); s.state = 'room'; });
}

export function climb(s: Session) {
  const run = s.run!;
  s.state = 'busy';
  s.hud.fade(true);
  tune([0, 4, 7, 12], { step: 0.09, volume: 0.08 });
  later(s, 0.4, () => {
    if (run.floorIndex >= floorsOf(run) - 1) topRoom(s); else enterFloor(s, run.floorIndex + 1);
    s.hud.fade(false); s.state = 'room';
  });
}

export function clearRoom(s: Session) {
  const run = s.run!;
  const room = run.floor.rooms[run.roomId];
  if (run.cleared.has(room.id)) return;
  run.cleared.add(room.id);
  run.roomsCleared += 1;
  s.room!.setOpen(true);
  sfx('cheer');
  tune([0, 4, 7, 12], { step: 0.07, volume: 0.08 });
  s.hud.big('Clear!', '#FFD84D');
  if (run.floorIndex === 0) later(s, 1.4, () => s.hud.say('shuffle', room.kind === 'stairs' ? 'The stairs are here! Walk onto them to go up.' : 'The doors are open! Find the room with the stairs.', 3800));
  if (has(s, 'scarf') && s.hearts < s.maxHearts) s.hearts += 1;
  // Little Flame: nobody goes on with only one heart
  if (little(s) && s.hearts === 1) dropPickup(s, 'heart', s.pos);
  town.report({ game: 'tower', event: 'room_cleared', data: { floor: run.floorIndex + 1 } }, s.profile);
  commit();
  if (room.kind === 'stairs' || room.kind === 'boss') addStairs(s);
  showHint(s);
  drawMap(s);
  if (room.id === run.floor.end) earn(s, run.floor.id, 0);
  later(s, 0.9, () => offerPick(s, room.id));
}

export function offerPick(s: Session, key: number) {
  const run = s.run!;
  const ids = offerCharms(run.seed, run.floorIndex * 100 + key, s.held);
  if (!ids.length || s.state === 'over') return;
  s.state = 'pick';
  s.hud.pick(ids, little(s), (id) => { takeCharm(s, id); if (s.state === 'pick') s.state = 'room'; });
}

export function takeCharm(s: Session, id: CharmId) {
  s.held.push(id);
  const first = !s.save.found.includes(id);
  if (first) { s.save.found.push(id); town.report({ game: 'tower', event: 'charm_found', data: { charm: id } }, s.profile); }
  commit();
  if (id === 'tea') { s.maxHearts += 1; s.hearts = Math.min(s.maxHearts, s.hearts + 1); }
  if (id === 'socks') s.dashLeft = 2;
  if (id === 'jam') s.shield = true;
  s.hud.charms(s.held);
  s.hud.say('wick', `${charm(id).name}! ${charm(id).says}.`, 2600);
  s.effects.push(sparkleBurst(s.stage.scene, s.pos.clone().setY(1.2), charm(id).colour));
  refreshCharmBits(s);
}

/** Friends that follow Wick: the firefly and the moths. */
export function refreshCharmBits(s: Session) {
  s.wick.setBlue(has(s, 'blue'));
  const ensure = (name: string, on: boolean, make: () => THREE.Object3D) => {
    const old = s.stage.scene.getObjectByName(name);
    if (on && !old) { const o = make(); o.name = name; s.stage.scene.add(o); }
    if (!on && old) s.stage.scene.remove(old);
  };
  ensure('firefly', has(s, 'firefly'), () => { const g = new THREE.Group(); g.add(clone('ff', () => puffMesh(false, 0.6))); g.add(glowSprite('#FFF1A8', 1.4, 0.8)); return g; });
  ensure('moths', has(s, 'moths'), () => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Group();
      const wing = new THREE.MeshStandardMaterial({ color: '#C9A7FF', emissive: '#C9A7FF', emissiveIntensity: 0.4, roughness: 0.6, side: THREE.DoubleSide });
      for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), wing); w.position.x = sd * 0.16; w.rotation.x = -Math.PI / 2; w.name = 'wing'; m.add(w); }
      g.add(m);
    }
    return g;
  });
}

export function puffOut(s: Session) {
  s.state = 'over';
  s.hearts = 0;
  // The boss gets a little sleepier each time, until it is calmed
  if (s.boss && s.boss.dying <= 0) { const id = BOSSES[s.boss.kind].save; s.save.bossTries[id] = Math.min(9, (s.save.bossTries[id] ?? 0) + 1); commit(); }
  sfx('oops');
  s.hud.say('shuffle', 'Puff! Off home to Cellar Camp. You keep every ember!', 4200);
  let k = 0;
  s.effects.push((dt) => {
    k += dt;
    s.wick.flame.scale.setScalar(Math.max(0.01, 1 - k * 2));
    s.wick.group.position.y = Math.max(0, k - 0.6) * 2.2;
    s.wick.group.rotation.y += dt * 2;
    return k < 2.6;
  });
  later(s, 2.4, () => endRun(s, false));
}

export function endRun(s: Session, won: boolean) {
  clock.timer?.dispose(); clock.timer = null;
  const run = s.run!;
  const floor = run.floorIndex + 1;
  const { reached, stars } = climbResult(floor, won, floorsOf(run));
  const score = dailyScore(Math.min(FLOORS.length, floor), run.roomsCleared, run.embers, won);
  if (run.daily) {
    const today = todayKey();
    if (s.save.daily.date !== today) s.save.daily = { date: today, best: 0 };
    s.save.daily.best = Math.max(s.save.daily.best, score);
  }
  commit();
  town.report({ game: 'tower', event: 'run_finished', data: { floor: reached, rooms: run.roomsCleared, embers: run.embers, daily: run.daily, little: run.little, won } }, s.profile);
  const where = won ? 'Relit the Great Lantern' : `Reached ${FLOORS[Math.min(FLOORS.length - 1, run.floorIndex)].name}`;
  const result: GameResult = {
    stars,
    coins: Math.min(run.little ? 45 : 90, 5 + run.roomsCleared * 2 + run.floorIndex * 8 + run.bossesBeaten * 10 + (won ? 25 : 0)),
    headline: won ? (run.little ? 'The little lantern is lit!' : 'The Great Lantern is lit!') : run.floorIndex > 0 ? 'What a climb!' : 'Brave little flame!',
    badges: run.earned.length ? [{ icon: LANTERN_STAR, text: `+${run.earned.length} floor star${run.earned.length === 1 ? '' : 's'}: ${[...new Set(run.earned.map((e) => FLOORS.find((f) => f.id === e.floor)!.name.replace('The ', '')))].join(', ')}` }] : undefined,
    score: run.little
      ? (won ? { board: 'little-climb', value: s.save.littleClimbs, lowerIsBetter: false, label: `Little Climbs: ${s.save.littleClimbs}` } : undefined)
      : run.daily
      ? { board: 'daily', value: score, lowerIsBetter: false, label: `Daily Tower: ${score}` }
      : { board: 'highest-floor', value: reached, lowerIsBetter: false, label: where },
  };
  s.ctx.finish(result, {
    continueLabel: 'Cellar Camp',
    onContinue: () => toCamp(s),
    onAgain: () => { toCamp(s, true); newRun(s, run.daily, run.little); s.state = 'room'; },
  });
}

// ---------------------------------------------------------------- room logic each frame

export function updateRoom(s: Session, dt: number, exit: Dir | null) {
  const run = s.run!;
  const room = run.floor.rooms[run.roomId];
  // Waves arrive a few at a time
  if (s.wave.length) {
    s.waveT -= dt;
    const alive = s.baddies.length;
    if (s.waveT <= 0 && alive < 4) { spawnBaddie(s, s.wave.shift()!); s.waveT = 0.45; }
  } else if (!run.cleared.has(room.id) && !s.boss && s.baddies.length === 0 && room.kind !== 'boss') clearRoom(s);
  // Treasure chest
  if (room.kind === 'treasure' && !run.opened.has(room.id) && Math.hypot(s.pos.x, s.pos.z + 1) < 1.6) {
    run.opened.add(room.id);
    const lid = s.world.getObjectByName('chest')?.getObjectByName('lid');
    let k = 0;
    if (lid) s.effects.push((d) => { k += d * 3; lid.rotation.x = -1.6 * Math.min(1, k); return k < 1; });
    sfx('rescue');
    // Until there are Lost Friends to find, the treasure is the second star
    earn(s, run.floor.id, 1);
    for (let i = 0; i < 8; i++) dropPickup(s, 'ember', new THREE.Vector3(0, 0, 0.2));
    later(s, 0.6, () => offerPick(s, 50 + room.id));
  }
  // Mrs Teacup's tea
  if (room.kind === 'tea' && !run.opened.has(room.id) && Math.hypot(s.pos.x + 3.6, s.pos.z + 4.2) < 2.2) {
    run.opened.add(room.id);
    s.hearts = s.maxHearts;
    sfx('sparkle');
    s.hud.say('teacup', 'There we are. All warm and bright again!', 3200);
    s.effects.push(sparkleBurst(s.stage.scene, s.pos.clone().setY(1), '#7DD3FC'));
  }
  // Stairs
  if (s.stairs && s.stairs.scale.x > 0.9 && Math.hypot(s.pos.x, s.pos.z + 1.6) < 1.5) climb(s);
  if (exit) go(s, exit);
}

export function updateTop(s: Session, dt: number) {
  const l = s.lantern;
  if (!l) return;
  if (s.lanternT < 0 && Math.hypot(s.pos.x, s.pos.z + 1.6) < 2.7) {
    s.lanternT = 0;
    s.state = 'over';
    const run = s.run!;
    run.lantern = true;
    clock.timer?.stop(clock.t);
    if (run.little) s.save.littleClimbs += 1;
    else {
      if (!run.daily) addScore({ game: 'tower', board: 'climb-time', value: Math.round(clock.t * 10) / 10, lowerIsBetter: true, assist: helped(s) }, s.profile);
      s.save.lanternLit = true;
      town.report({ game: 'tower', event: 'great_lantern_lit' }, s.profile);
    }
    commit();
    tune([0, 4, 7, 12, 16, 19, 24, 28], { step: 0.12, volume: 0.1 });
    s.hud.say('shuffle', run.little ? 'You did it! The little lantern shines, all because of you!' : 'You did it! The Great Lantern shines over the whole town!', 5200);
    later(s, 4.2, () => endRun(s, true));
  }
  if (s.lanternT >= 0) {
    s.lanternT += dt;
    l.light(Math.min(1, s.lanternT / 2));
    if (Math.random() < dt * 6) s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3((Math.random() - 0.5) * 6, 2 + Math.random() * 3, -1.6 + (Math.random() - 0.5) * 3), '#FFF1A8'));
  }
}
