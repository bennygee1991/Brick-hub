/**
 * Workshop Island: the walkable hub. Five coloured paths, one for each world, with its
 * doors along them; stalls round the workshop; every rescued Tinkerbot out for a stroll.
 * The gold arrow and Pip's dots always point at one thing: the next door to do.
 */
import type { GameContext } from '../../core/game';
import type { Rapier } from '../../core/physics';
import { fmtClock } from '../../core/timing';
import type { Profile } from '../../core/types';
import { PAL } from '../../core/palette';
import { button, h, iconEl } from '../../ui/dom';
import { createHud, gearIcon, lockIcon, robotHead, type Hud } from './hud';
import { gearDoor, goldArrow, levelPad, path, plaza, stall, worldGate } from './hubModels';
import { HUB, ISLAND, LEVELS, SOON, doorNumber, levelBefore, levelById, worldLevels, worldOf, WORLDS, type V3 } from './levels';
import { PRACTICE, STALLS } from './levels/hub';
import { mat, workshop } from './models';
import { isUnlocked, levelProgress, progress, totals, worldDone } from './progress';
import { crowd, fuse, lightRobot } from './robots';
import { createWorld, type World, type WorldOptions } from './world';
import * as THREE from 'three';
import { mesh } from '../../core/engine';
import { sfx } from '../../core/audio';
import { input } from '../../core/input';
import { commit } from '../../core/state';
import { confettiBurst } from '../../ui/celebrate';

const BOT_COLOURS = new Map(LEVELS.flatMap((l) => l.tinkerbots.map((b) => [b.id, b.colour] as const)));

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

/** Golden Gears found in one world. */
export const gearsIn = (p: Profile, world: string): number => {
  const w = WORLDS.find((x) => x.id === world);
  return w ? w.levels.filter((l) => levelProgress(p, l.id).gear).length : 0;
};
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
    return b.boss ? 'Beat Baron Gloop to open!' : `Finish ${b.name} to open!`;
  }
  if (kind === 'gear') {
    const n = gearsIn(p, id);
    return n >= 3 ? 'All three Golden Gears! Granny Sprocket is oiling the hinges!' : n ? `The Gear Door! ${n} found, ${3 - n} to go!` : 'The Gear Door! It needs three Golden Gears.';
  }
  return id === 'book' ? 'The Bot Book! Granny Sprocket is still sticking the pages in.' : id === 'bench' ? 'The Gadget Bench! Granny Sprocket is getting her tools ready.' : 'Paint and Hats! The shop is opening soon.';
}

function island(p: Profile, goal: () => { id: string; at: V3 } | null): NonNullable<WorldOptions['extras']> {
  return (scene, add, solid) => {
    // Everything that never moves goes in here, and is joined into a few big shapes at the end
    const still = new THREE.Group();
    scene.add(still);
    const put = (o: THREE.Object3D, at: V3, turn = 0) => { o.position.set(...at); o.rotation.y = turn; still.add(o); return o; };
    const [mx, , mz] = ISLAND.middle;
    put(plaza(ISLAND.plaza), ISLAND.middle);
    still.add(path([0, 0, mz - 3.6], [0, 0, -10], PAL.yellow, 2.2));

    const ws = workshop();
    ws.group.scale.setScalar(1.35);
    put(ws.group, [0, 0, -13]);
    ws.gear.updateWorldMatrix(true, false);
    scene.attach(ws.gear);
    for (const x of [-2.4, 0, 2.4]) solid(x, 0, -13, 2.4, 2.4);
    add((dt) => { ws.gear.rotation.z += dt * 0.8; });

    // Granny Sprocket by the door, waving
    const granny = lightRobot(PAL.oak, 1.05, { lampColour: PAL.pink }, (g) => {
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

    // Every rescued Tinkerbot is home, out for a stroll round the middle
    const home = totals(p).rescued.filter((id) => BOT_COLOURS.has(id));
    if (home.length) {
      const bots = crowd(home.map((id) => BOT_COLOURS.get(id)!), 0.6);
      scene.add(bots.group);
      add((_dt, t) => {
        home.forEach((_, i) => {
          const r = 4.9 + (i % 3) * 0.75, a = t * (0.16 + (i % 3) * 0.03) + (i / home.length) * Math.PI * 2;
          bots.place(i, mx + Math.cos(a) * r, 0.06, mz + Math.sin(a) * r, -a, Math.sin(t * 9 + i) * 0.55);
        });
        bots.done();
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
      put(worldGate({ colour, pic: s.id, state: !built ? 'building' : isOpen(p, s.id) ? 'open' : 'locked', beat: bossBefore(s.id) ? 'gloop' : undefined }), at, turn);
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
      const m = levelPad({ pic: `${open ? '' : 'shut'}${lv.boss ? 'gloop' : doorNumber(lv)}`, colour: worldOf(pad.id)!.hubPath.colour, open, done: lp.done, stars: lv.boss ? null : lp.rescued.length, big: !!lv.boss });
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
      put(gearDoor(gearsIn(p, s.id.slice(5))), [s.at[0], 0, s.at[2] - 1.2]);
      solid(s.at[0], 0, s.at[2] - 1.2, 0.9, 1.2);
    }
    for (const s of STALLS) {
      put(stall(s.id), s.at);
      for (const x of s.id === 'book' ? [0] : [-1, 0, 1]) solid(s.at[0] + x, 0, s.at[2], s.id === 'book' ? 0.4 : 0.7, 1.1);
    }
    fuse(still, [still]);
  };
}

function levelCard(player: Profile, id: string, openLevel: (id: string) => void): HTMLElement {
  const lv = levelById(id)!;
  const lp = levelProgress(player, id);
  const open = isUnlocked(player, id);
  const c = h('div', { class: 'card', style: 'position:absolute;right:20px;top:90px;width:min(360px,90vw);text-align:center;z-index:17;animation:pop .35s cubic-bezier(.2,1.6,.4,1)' });
  c.append(h('div', { style: 'font-size:28px;font-weight:700;color:var(--c-blue);margin-bottom:8px' }, lv.name));
  if (!open) {
    const lock = h('div', { html: lockIcon });
    (lock.firstElementChild as HTMLElement).style.cssText = 'width:80px;height:80px;margin:0 auto';
    const prev = levelBefore(id)!;
    c.append(lock, h('div', { style: 'font-size:20px;font-weight:600;margin-top:8px' }, `Finish ${prev.name} first!`));
  } else {
    if (!lv.boss) {
      const row = h('div', { style: 'display:flex;justify-content:center;gap:6px;align-items:center' });
      for (const b of lv.tinkerbots) {
        const s = h('span', { html: robotHead(b.colour, lp.rescued.includes(b.id)) });
        (s.firstElementChild as HTMLElement).style.cssText = 'width:56px;height:56px';
        row.append(s);
      }
      if (lv.gear) {
        const gi = h('span', { html: gearIcon(lp.gear) });
        (gi.firstElementChild as HTMLElement).style.cssText = 'width:52px;height:52px;margin-left:8px';
        row.append(gi);
      }
      c.append(row);
    } else {
      c.append(h('div', { style: 'font-size:18px;font-weight:600;color:var(--c-slate)' }, lp.done ? 'You beat Baron Gloop!' : 'Jump the goo waves, then Bolt Bonk!'));
    }
    if (lp.bestTime) c.append(h('div', { style: 'font-size:18px;color:var(--c-slate);margin-top:6px' }, `Best time ${fmtClock(lp.bestTime)}`));
    const play = button({ icon: 'play', label: 'Go!', colour: 'green', big: true, onClick: () => openLevel(id) });
    play.style.marginTop = '14px'; play.style.width = '100%';
    c.append(play);
    setTimeout(() => play.focus(), 30);
  }
  return c;
}

/** Coins, stars and gears along the top. No hearts: nothing on the island can hurt. */
export function hubHud(root: HTMLElement, p: Profile, onHome: () => void): Hud {
  const hud = createHud(root, { bots: [], gear: false, hearts: false, onHome, homeLabel: 'Back to town' });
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

export function hubWorld(o: { root: HTMLElement; R: Rapier; ctx: GameContext; p: Profile; say: NonNullable<WorldOptions['say']>; onAction: WorldOptions['onAction']; openLevel: (id: string) => void }): World {
  const { p } = o;
  let card: HTMLElement | null = null;
  const shut = () => { card?.remove(); card = null; };
  let goal = nextStop(p);
  // Jumping about on a spot doesn't make Pip say it again and again
  let said = '', hush = 0;
  const world = createWorld({
    container: o.root, def: HUB, R: o.R, safe: true, assist: o.ctx.assist, tune: o.ctx.tune,
    say: o.say,
    onPad: (id) => {
      shut();
      if (levelById(id)) o.root.append((card = levelCard(p, id, o.openLevel)));
      else if (id !== said || performance.now() > hush) { o.say(spotLine(p, id), 2600); said = id; hush = performance.now() + AGAIN; }
    },
    onPadLeave: shut,
    onPause: () => o.ctx.menu(),
    onAction: o.onAction,
    extras: island(p, () => goal),
    guideTo: () => goal?.at,
    onButton: () => {
      said = 'practice'; hush = performance.now() + AGAIN;
      confettiBurst(o.root, { amount: 60 });
      sfx('kazoo');
      const first = !progress(p).seen.bonkPractice;
      if (first) { progress(p).seen.bonkPractice = true; commit(); goal = nextStop(p); }
      o.say(first && goal ? 'Bolt Bonk! Ta-da! Now follow the arrow!' : 'Bolt Bonk! Ta-da!', 2400);
    },
    greet: { text: greeting(p), ms: 3200, delay: 0.7 },
  });
  return { ...world, dispose() { shut(); world.dispose(); } };
}