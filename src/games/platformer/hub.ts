/**
 * Workshop Island: the walkable hub. Five coloured paths, one for each world, with its
 * doors along them; stalls round the workshop; every rescued Tinkerbot busy at its job.
 * The gold arrow and Pip's dots always point at one thing: the next door to do.
 */
import type { GameContext } from '../../core/game';
import type { Rapier } from '../../core/physics';
import { fmtClock } from '../../core/timing';
import type { Profile } from '../../core/types';
import { PAL } from '../../core/palette';
import { avatarIcon } from '../../ui/avatarIcon';
import { button, h, htmlEl, iconEl } from '../../ui/dom';
import { BADGES, badgeIcon, createHud, gearIcon, lockIcon, robotHead, type Hud } from './hud';
import { GADGET_ICONS, openBench } from './bench';
import { newStickers, openBook } from './botbook';
import { canBuild, GADGETS, gadgetsOn, giveEasy } from './gadgets';
import { hatIcon } from './looksIcons';
import { openShop } from './shop';
import { nextJoke } from './silly';
import { JOBS, jobHat, working } from './jobs';
import { at, gearDoor, goldArrow, levelPad, path, plaza, stall, worldGate } from './hubModels';
import { ALL_LEVELS, HUB, ISLAND, LEVELS, SOON, doorNumber, levelBefore, levelById, worldLevels, worldOf, WORLDS, type LevelDef, type V3 } from './levels';
import { PRACTICE, STALLS } from './levels/hub';
import { hasModel } from './art';
import { mat, workshop } from './models';
import { bossOf } from './bosses';
import { allBadges, familyBest, gearsIn, isUnlocked, levelProgress, progress, totals, worldDone } from './progress';
import { crowd, fuse, lightRobot } from './robots';
import { createWorld, type World, type WorldOptions } from './world';
import * as THREE from 'three';
import { mesh } from '../../core/engine';
import { sfx } from '../../core/audio';
import { input } from '../../core/input';
import { speak } from '../../core/speak';
import { commit, getSave } from '../../core/state';
import { confettiBurst } from '../../ui/celebrate';

export { gearsIn };

const BOTS = new Map(ALL_LEVELS.flatMap((l) => l.tinkerbots.map((b) => [b.id, b] as const)));

/** The first open door that hasn't been finished yet. */
export function nextPad(p: Profile): { id: string; at: V3 } | null {
  return (HUB.pads ?? []).find((pad) => isUnlocked(p, pad.id) && !levelProgress(p, pad.id).done) ?? null;
}

/** What to do next: the next door, or a Bolt Bonk practice first if that door is the first boss's. */
export function nextStop(p: Profile): { id: string; at: V3 } | null {
  const pad = nextPad(p);
  return pad?.id === LEVELS.find((l) => l.boss)?.id && !progress(p).seen.bonkPractice ? { id: 'practice', at: PRACTICE } : pad;
}

/** Pip leaves this long before saying the same thing about the same place (ms). */
export const AGAIN = 8000;

/** How to do a Bolt Bonk, for the way this child is playing. */
export const bonkTip = (): string => (input.device === 'keyboard' ? 'Jump, then press Shift!' : 'Jump, then tap Bonk!');

/** Whose picture is on a locked gate: the boss at the end of the world before. */
const bossBefore = (id: string) => { const l = WORLDS.find((w) => w.id === id)?.levels[0]; const b = l && levelBefore(l.id); return b?.boss ? b : undefined; };
const isOpen = (p: Profile, world: string) => { const w = WORLDS.find((x) => x.id === world); return !!w && isUnlocked(p, w.levels[0].id); };

/** What Pip says at a place that isn't a door. */
export function spotLine(p: Profile, spot: string): string {
  const [kind, id] = spot.split(':');
  if (kind === 'practice') return `Try a Bolt Bonk! ${bonkTip()}`;
  if (kind === 'gate') {
    const w = WORLDS.find((x) => x.id === id);
    if (!w) return 'Granny Sprocket is still building this one!';
    if (isOpen(p, id)) return worldDone(p, id) ? `${w.name}! All safe now!` : `This is ${w.name}!`;
    const b = levelBefore(w.levels[0].id)!;
    return b.boss ? `Beat ${bossOf(b)!.name} to open!` : `Finish ${b.name} to open!`;
  }
  if (kind === 'gear') {
    const n = gearsIn(p, id), bonus = WORLDS.find((x) => x.id === id)?.bonus;
    if (bonus && isUnlocked(p, bonus.id)) return `The Gear Door is open! ${bonus.name}!`;
    return n >= 3 ? 'All three Golden Gears! Granny Sprocket is oiling the hinges!' : n ? `The Gear Door! ${n} found, ${3 - n} to go!` : 'The Gear Door! It needs three Golden Gears.';
  }
  return id === 'book' ? 'The Bot Book!' : id === 'bench' ? 'Granny Sprocket\'s Gadget Bench!' : shopOpen(p) ? 'Paint and Hats!' : 'Dotty the Painter runs this shop! Look in Windmill Walk!';
}

/** Dotty the Painter keeps the shop, so it opens when Dotty is home. */
export const shopOpen = (p: Profile): boolean => totals(p).rescued.includes('painter');

/** The card at a stall: its picture and one big button. */
function stallCard(p: Profile, id: string, go: () => void): HTMLElement {
  const art = id === 'book' ? h('span', { class: 'bt-heads' }, ...LEVELS[0].tinkerbots.map((b) => pic(robotHead(b.colour, true), 72, ''))) : id === 'bench' ? h('span', { class: 'bt-heads' }, ...GADGETS.slice(0, 3).map((g) => pic(GADGET_ICONS[g.id], 72, ''))) : h('span', { class: 'bt-heads' }, ...['crown', 'propeller', 'flowers'].map((x) => pic(hatIcon(x), 72, '')));
  const badge = id === 'book' ? newStickers(p).length : id === 'bench' ? GADGETS.filter((g) => canBuild(p, g.id)).length : 0;
  if (badge) art.append(h('i', { class: 'bt-new' }, String(badge)));
  const b = button({ icon: 'play', label: 'Open', colour: 'green', big: true, onClick: go });
  setTimeout(() => b.focus(), 30);
  return h('div', { class: 'card bt-card' }, h('div', { class: 'bt-pic stall' }, art), h('div', { class: 'bt-name' }, id === 'book' ? 'Bot Book' : id === 'bench' ? 'Gadget Bench' : 'Paint and Hats'), b);
}

/** `near` is told each frame where Bolt is; `waving` holds until when each Tinkerbot waves. */
function island(p: Profile, goal: () => { id: string; at: V3 } | null, waving: Map<string, number>, near: (feet: THREE.Vector3, home: string[]) => void): NonNullable<WorldOptions['extras']> {
  return (scene, add, solid, feet) => {
    // Everything that never moves goes in here, and is joined into a few big shapes at the end
    const still = new THREE.Group();
    scene.add(still);
    const put = (o: THREE.Object3D, at: V3, turn = 0) => { o.position.set(...at); o.rotation.y = turn; still.add(o); return o; };
    const [, , mz] = ISLAND.middle;
    put(plaza(ISLAND.plaza), ISLAND.middle);
    still.add(path([0, 0, mz - 3.6], [0, 0, -10], PAL.yellow, 2.2));

    const ws = workshop();
    ws.group.scale.setScalar(1.35);
    put(ws.group, [0, 0, -13]);
    ws.gear.updateWorldMatrix(true, false);
    scene.attach(ws.gear);
    for (const x of [-2.4, 0, 2.4]) solid(x, 0, -13, 2.4, 2.4);
    if (ws.crane) { ws.crane.updateWorldMatrix(true, false); scene.attach(ws.crane); }
    add((dt, t) => { ws.gear.rotation.z += dt * 0.8; if (ws.crane) ws.crane.rotation.y = 0.5 + Math.sin(t * 0.35) * 0.45; });

    // Granny Sprocket by the door, waving
    const granny = lightRobot(PAL.oak, 1.05, { lampColour: PAL.pink, kind: 'granny' }, (g) => {
      if (hasModel('granny_sprocket')) return;
      for (const s of [-1, 1]) { const sp = mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 20), mat(PAL.navy)); sp.position.set(0.13 * s, 0.05, 0.37); g.head.add(sp); }
      const bun = mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(PAL.white, 0.6));
      bun.position.set(0, 0.25, -0.3);
      g.head.add(bun);
    });
    granny.group.position.set(-3.2, 0, -8.8);
    granny.group.rotation.y = 0.3;
    scene.add(granny.group);
    solid(-3.2, 0, -8.8, 0.4, 0.7);
    add((_dt, t) => { granny.arms[1].rotation.z = 2.2 + Math.sin(t * 4) * 0.4; granny.body.position.y = Math.abs(Math.sin(t * 2)) * 0.04; });

    // Every rescued Tinkerbot is home and busy, with what it has made round it
    const home = totals(p).rescued.filter((id) => BOTS.has(id) && JOBS[id]);
    if (home.length) {
      const tools = home.map((id) => BOTS.get(id)!.tool);
      const bots = crowd(home.map((id) => BOTS.get(id)!.colour), 0.6, tools);
      scene.add(bots.group);
      const moving: ((t: number) => void)[] = [];
      home.forEach((id) => {
        const job = JOBS[id], [x, z, turn] = job.at;
        job.make((o, dx, y, dz, ry = 0) => put(o, [x + dx, y, z + dz], ry), (o, move) => { scene.attach(o); o.userData.live = true; moving.push(move); });
        const hat = new THREE.Group();
        hat.add(at(jobHat(job.hat, job.hatColour), 0, 1.37, 0));
        hat.scale.setScalar(0.6);
        put(hat, [x, 0, z], turn);
        solid(x, 0, z, 0.3, 0.6);
      });
      add((_dt, t) => {
        const now = performance.now();
        home.forEach((id, i) => {
          const [x, z, turn] = JOBS[id].at, hello = (waving.get(id) ?? 0) > now;
          // Says hello with the hand that isn't holding anything
          bots.place(i, x, 0, z, turn, 0, [hello ? [0, -2.4 + Math.sin(t * 12) * 0.35] : [0, 0], hello ? [-0.3, 0] : working(tools[i], t + i * 0.7)]);
        });
        bots.done();
        moving.forEach((m) => m(t));
        near(feet, home);
      });
    }

    // Paths and gates
    for (const s of [...WORLDS.map((w) => ({ id: w.id, path: w.hubPath })), ...SOON.filter((s) => !WORLDS.some((w) => w.id === s.id))]) {
      const { from, to, colour } = s.path;
      const built = WORLDS.some((w) => w.id === s.id);
      const [dx, dz] = [to[0] - from[0], to[2] - from[2]], len = Math.hypot(dx, dz);
      still.add(path(from, to, colour));
      const back = 1.2, turn = Math.sign(-dx) * Math.min(1, Math.abs(dx) / len) * 0.6;
      const at: V3 = [to[0] + (dx / len) * back, 0, to[2] + (dz / len) * back];
      put(worldGate({ colour, pic: s.id, state: !built ? 'building' : isOpen(p, s.id) ? 'open' : 'locked', beat: bossBefore(s.id)?.boss }), at, turn);
      for (const k of [-1.6, 1.6]) solid(at[0] + Math.cos(turn) * k, 0, at[2] - Math.sin(turn) * k, 0.3, 1.2);
    }

    // Doors
    const next = nextPad(p);
    // The next thing to do has a bouncing arrow over it
    const arrow = goldArrow();
    scene.add(arrow);
    add((_dt, t) => {
      const g = goal();
      arrow.visible = !!g;
      if (g) arrow.position.set(g.at[0], g.at[1] + 1.4 + Math.abs(Math.sin(t * 3)) * 0.45, g.at[2] + 0.45);
      arrow.rotation.y = t * 2;
    });
    for (const pad of HUB.pads ?? []) {
      const lv = levelById(pad.id)!, lp = levelProgress(p, pad.id), open = isUnlocked(p, pad.id);
      const m = levelPad({ pic: `${open ? '' : 'shut'}${lv.boss ?? doorNumber(lv)}`, colour: worldOf(pad.id)!.hubPath.colour, open, done: lp.done, gold: allBadges(p, pad.id), stars: lv.boss ? null : lp.rescued.length, big: !!lv.boss });
      put(m.group, pad.at);
      if (next?.id !== pad.id) continue;
      // Its ring glows
      const glow = new THREE.MeshStandardMaterial({ color: PAL.yellow, emissive: PAL.orange, roughness: 0.3 });
      m.ring.material = glow;
      const top = new THREE.Group();
      top.userData.live = true;
      top.position.set(...pad.at);
      top.add(m.ring);
      scene.add(top);
      add((_dt, t) => { glow.emissiveIntensity = 0.5 + Math.sin(t * 3) * 0.4; });
    }

    // Gear Doors, and the stalls round the workshop
    for (const s of HUB.spots ?? []) if (s.id.startsWith('gear:')) {
      const bonus = WORLDS.find((w) => w.id === s.id.slice(5))?.bonus;
      put(gearDoor(gearsIn(p, s.id.slice(5)), !!bonus && isUnlocked(p, bonus.id)), [s.at[0], 0, s.at[2] - 1.2]);
      solid(s.at[0], 0, s.at[2] - 1.2, 0.9, 1.2);
    }
    for (const s of STALLS) {
      put(stall(s.id), s.at);
      for (const x of s.id === 'book' ? [0] : [-1, 0, 1]) solid(s.at[0] + x, 0, s.at[2], s.id === 'book' ? 0.4 : 0.7, 1.1);
    }
    fuse(still, [still]);
  };
}

/** A level as it looks from its start (npm run bolt-pictures). If the picture is missing, its door number stands in. */
function levelPicture(lv: LevelDef): HTMLElement {
  const w = worldOf(lv.id)!, box = h('div', { class: 'bt-pic', style: `background:${w.theme.horizon ?? w.theme.sky}` });
  const door = !doorNumber(lv) ? null : h('b', { style: `background:${w.hubPath.colour}` }, String(doorNumber(lv)));
  const im = h('img', { src: `${import.meta.env.BASE_URL}assets/bolt/${lv.id}.webp`, alt: '', draggable: 'false' });
  im.addEventListener('error', () => { im.remove(); box.classList.add('bare'); });
  box.append(im);
  if (door) box.append(door);
  return box;
}

const pic = (markup: string, size: number, label: string) => {
  const s = h('span', { html: markup, role: 'img', 'aria-label': label });
  (s.firstElementChild as HTMLElement).style.cssText = `width:${size}px;height:${size}px;display:block`;
  return s;
};

/** The card at a door. Pictures first: Ezra can use it without reading a word. */
function levelCard(player: Profile, id: string, openLevel: (id: string) => void): HTMLElement {
  const lv = levelById(id)!, lp = levelProgress(player, id);
  if (!isUnlocked(player, id)) {
    const before = levelBefore(id)!;
    const c = h('div', { class: 'card bt-card shut', 'aria-label': `Finish ${before.name} first!` }, pic(lockIcon, 84, 'locked'), levelPicture(before));
    return c;
  }
  const c = h('div', { class: 'card bt-card' }, levelPicture(lv), h('div', { class: 'bt-name' }, lv.name));
  if (lv.boss) c.append(h('p', {}, lp.done ? bossOf(lv)!.won : bossOf(lv)!.how));
  else {
    const row = h('div', { class: 'bt-row' }, ...lv.tinkerbots.map((b) => pic(robotHead(b.colour, lp.rescued.includes(b.id)), 60, `Tinkerbot${lp.rescued.includes(b.id) ? ' home' : ' to find'}`)));
    if (lv.gear) row.append(pic(gearIcon(lp.gear), 56, lp.gear ? 'Golden Gear found' : 'Golden Gear to find'));
    c.append(row);
  }
  const foot = h('div', { class: 'bt-row' });
  if (!lv.boss) for (const [k, label] of BADGES) foot.append(pic(badgeIcon(k, !!lp.badges?.[k]), 48, `${label}${k === 'speedy' && lv.pipTime ? `, quicker than ${fmtClock(lv.pipTime)}` : ''}${lp.badges?.[k] ? '' : ' (not yet)'}`));
  const best = familyBest(getSave().players, id);
  if (best) foot.append(h('span', { class: 'bt-best', 'aria-label': `Best time: ${best.who.name}, ${fmtClock(best.t)}` }, htmlEl(avatarIcon(best.who.animal, best.who.colour)), fmtClock(best.t)));
  if (foot.childNodes.length) c.append(foot);
  const play = button({ icon: 'play', label: 'Go!', colour: 'green', big: true, onClick: () => openLevel(id) });
  c.append(play);
  setTimeout(() => play.focus(), 30);
  return c;
}

/** Coins, stars and gears along the top. No hearts: nothing on the island can hurt. */
export function hubHud(root: HTMLElement, p: Profile, onHome: () => void): Hud {
  const hud = createHud(root, { mode: 'hub', bots: [], gear: false, hearts: false, onHome, homeLabel: 'Back to town' });
  hud.setBolts(p.coins);
  const tt = totals(p);
  const extra = h('div', { class: 'pill', 'aria-label': 'stars and gears' }, iconEl('star'), `${tt.stars}/${tt.maxStars}`);
  const gi = h('span', { html: gearIcon(tt.gears > 0) });
  (gi.firstElementChild as HTMLElement).style.cssText = 'width:36px;height:36px;margin-left:8px';
  extra.append(gi, `${tt.gears}/${tt.maxGears}`);
  hud.root.insertBefore(extra, hud.root.children[1]);
  return hud;
}

function greeting(p: Profile): string {
  if (!levelProgress(p, LEVELS[0].id).done) return 'Beep-bop! Walk onto door 1 to start!';
  if (LEVELS.every((l) => levelProgress(p, l.id).done)) return 'Every door done! Can you find all the Tinkerbots?';
  // A world has just opened: nothing in it is done yet
  const i = WORLDS.findIndex((w, k) => k > 0 && isOpen(p, w.id) && !worldLevels(w).some((l) => levelProgress(p, l.id).done));
  if (nextStop(p)?.id === 'practice') return 'Baron Gloop is next! Practise a Bolt Bonk first!';
  return i > 0 ? `World ${i + 1} is open! Follow the arrow!` : 'Follow the arrow, Bolt!';
}

export function hubWorld(o: { root: HTMLElement; R: Rapier; ctx: GameContext; p: Profile; say: NonNullable<WorldOptions['say']>; onAction: WorldOptions['onAction']; openLevel: (id: string) => void; /** The coins have changed. */ onCoins: () => void }): World {
  const { p } = o;
  let card: HTMLElement | null = null;
  const shut = () => { card?.remove(); card = null; };
  let goal = nextStop(p);
  let shutSheet: (() => void) | null = null;
  const openStall = (id: string) => {
    shut(); sfx('whoosh');
    world.hold(true);
    const done = () => { shutSheet = null; world.hold(false); };
    if (id === 'bench') shutSheet = openBench(o.root, p, (changed) => { done(); if (changed) world.setGadgets(gadgetsOn(p)); });
    else if (id === 'book') shutSheet = openBook(o.root, p, done);
    else shutSheet = openShop(o.root, p, () => { done(); world.wear({ ...progress(p).looks }); o.onCoins(); });
  };
  // Jumping about on a spot doesn't make Pip say it again and again
  let said = '', hush = 0;
  const heard = new Set<string>();
  const waving = new Map<string, number>(), met = new Set<string>();
  const hello = (id: string) => {
    waving.set(id, performance.now() + 2200);
    sfx('chirp');
    o.say(JOBS[id].line, 2400, 'now', BOTS.get(id)!.colour);
  };
  /** A tap on (or right by) a Tinkerbot. */
  const tap = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest?.('button, .card')) return;
    const { camera } = world.stage, box = o.root.getBoundingClientRect(), v = new THREE.Vector3();
    let best = '', least = 52;
    for (const id of totals(p).rescued) {
      if (!JOBS[id]) continue;
      v.set(JOBS[id].at[0], 0.7, JOBS[id].at[1]).project(camera);
      const d = Math.hypot(((v.x + 1) / 2) * box.width + box.left - e.clientX, ((1 - v.y) / 2) * box.height + box.top - e.clientY);
      if (v.z < 1 && d < least) { least = d; best = id; }
    }
    if (best) hello(best);
  };
  o.root.addEventListener('pointerdown', tap, true);
  const made = o.ctx.assist ? giveEasy(p) : [];
  const world = createWorld({
    container: o.root, def: HUB, R: o.R, safe: true, assist: o.ctx.assist, tune: o.ctx.tune,
    say: o.say,
    look: { ...progress(p).looks }, gadgets: gadgetsOn(p),
    onPad: (id) => {
      shut();
      if (id.startsWith('stall:') && (id !== 'stall:paint' || shopOpen(p))) { const st = id.slice(6); o.root.append((card = stallCard(p, st, () => openStall(st)))); if (!heard.has(id)) { heard.add(id); void speak(spotLine(p, id), { voice: 'small', key: id }); } return; }
      // An open Gear Door leads to the bonus level
      const bonus = id.startsWith('gear:') ? WORLDS.find((w) => w.id === id.slice(5))?.bonus : null;
      if (bonus && isUnlocked(p, bonus.id)) id = bonus.id;
      const lv = levelById(id);
      if (lv) {
        o.root.append((card = levelCard(p, id, o.openLevel)));
        // Its name, the first time you stop at it
        if (!heard.has(id)) { heard.add(id); void speak(isUnlocked(p, id) ? lv.name : `Finish ${levelBefore(id)!.name} first!`, { voice: 'small', key: id }); }
      }
      else if (id !== said || performance.now() > hush) { o.say(spotLine(p, id), 2600); said = id; hush = performance.now() + AGAIN; }
    },
    onIdle: () => { if (!card && !shutSheet) o.say(nextJoke(p), 7000, 'chatter'); },
    onPadLeave: shut,
    onPause: () => o.ctx.menu(),
    onAction: o.onAction,
    extras: island(p, () => goal, waving, (feet, home) => {
      for (const id of home) {
        const [x, z] = JOBS[id].at, d = Math.hypot(feet.x - x, feet.z - z);
        // Says hello as you come by, then not again until you've been away
        if (d < 1.9 && !met.has(id)) { met.add(id); hello(id); } else if (d > 3.4) met.delete(id);
      }
    }),
    guideTo: () => goal?.at,
    onButton: () => {
      said = 'practice'; hush = performance.now() + AGAIN;
      confettiBurst(o.root, { amount: 60 });
      sfx('kazoo');
      const first = !progress(p).seen.bonkPractice;
      if (first) { progress(p).seen.bonkPractice = true; commit(); goal = nextStop(p); }
      o.say(first && goal ? 'Bolt Bonk! Ta-da! Now follow the arrow!' : 'Bolt Bonk! Ta-da!', 2400);
    },
    greet: { text: made.length ? `Granny Sprocket made you a ${made[made.length - 1].name}!` : greeting(p), ms: 3200, delay: 0.7 },
  });
  return { ...world, dispose() { o.root.removeEventListener('pointerdown', tap, true); shut(); shutSheet?.(); world.dispose(); } };
}