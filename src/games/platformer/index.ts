/**
 * Bolt's Big Rescue: Bolt's Workshop hub island, World 1 Sunny Meadows
 * (3 levels and the Baron Gloop boss) and World 2 Cloudberry Hills (3 levels).
 */
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import type { GameContext, GameModule } from '../../core/game';
import { tapJumpOf } from '../../core/difficulty';
import { loadRapier, type Rapier } from '../../core/physics';
import { addScore } from '../../core/rewards';
import { commit, getSave } from '../../core/state';
import { fmtClock, runTimer, type RunTimer } from '../../core/timing';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { button, h, iconEl } from '../../ui/dom';
import { ACTION_ICONS, touchControls, type TouchPad } from '../../ui/touchControls';
import { createHud, gearIcon, lockIcon, robotHead, type Hud } from './hud';
import { HUB, LEVELS, doorNumber, levelBefore, levelById, type LevelDef } from './levels';
import { PAL, baronGloop, mat, robot, workshop } from './models';
import { ghostFor, isUnlocked, levelProgress, totals, worldDone } from './progress';
import { createWorld, type World } from './world';
import { mesh } from '../../core/engine';

let R: Rapier | null = null;
let world: World | null = null;
let hud: Hud | null = null;
let offTouch: TouchPad | null = null;
let timer: RunTimer | null = null;
let card: HTMLElement | null = null;
let root: HTMLElement | null = null;
let player: Profile | null = null;
let ctx: GameContext | null = null;

const BOT_COLOURS = new Map(LEVELS.flatMap((l) => l.tinkerbots.map((b) => [b.id, b] as const)));

function clear() {
  world?.dispose(); world = null;
  hud?.dispose(); hud = null;
  offTouch?.(); offTouch = null;
  timer?.dispose(); timer = null;
  card?.remove(); card = null;
}

const fmtTime = fmtClock;

function controls() {
  offTouch = touchControls(root!, [{ button: 'b', label: 'Spin', colour: 'orange', small: true, size: 76 }, { button: 'a', label: 'Jump', colour: 'green', size: 96 }],
    { tapHalf: tapJumpOf(player!) ? 'a' : undefined });
}
/** The orange button is a spin on the ground and a Bonk in the air, and shows which. */
const onAction = (bonk: boolean, now: boolean) => offTouch?.setButton('b', { icon: bonk ? ACTION_ICONS.bonk : ACTION_ICONS.spin, label: bonk ? 'Bonk' : 'Spin', glow: now });

// ---------------------------------------------------------------- hub

function padExtras(p: Profile) {
  return (scene: THREE.Scene, add: (u: (dt: number, t: number) => void) => void) => {
    const ws = workshop();
    ws.group.position.set(0, 0, -8);
    scene.add(ws.group);
    add((dt, t) => {
      ws.gear.rotation.z += dt * 0.8;
      ws.chimney.scale.y = 1 + Math.sin(t * 3) * 0.02;
    });

    // Granny Sprocket by the door
    const granny = robot('#E8C37A', 1.05, { lampColour: '#FFB4C8' });
    granny.group.position.set(-3.6, 0, -5.2);
    granny.group.rotation.y = 0.5;
    const specs = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 20), mat('#2F3B52'));
    for (const s of [-1, 1]) { const sp = specs.clone(); sp.position.set(0.13 * s, 0.05, 0.37); granny.head.add(sp); }
    const bun = mesh(new THREE.SphereGeometry(0.22, 16, 12), mat('#FBFBF8', 0.6));
    bun.position.set(0, 0.25, -0.3);
    granny.head.add(bun);
    scene.add(granny.group);
    add((_dt, t) => { granny.arms[1].rotation.z = 2.2 + Math.sin(t * 4) * 0.4; granny.body.position.y = Math.abs(Math.sin(t * 2)) * 0.04; });

    // Every rescued Tinkerbot is home, pottering about
    const rescued = totals(p).rescued;
    rescued.forEach((id, i) => {
      const def = BOT_COLOURS.get(id);
      if (!def) return;
      const b = robot(def.colour, 0.6);
      scene.add(b.group);
      const r = 4.5 + (i % 3) * 1.4, speed = 0.25 + (i % 4) * 0.05, off = i * 1.3;
      add((_dt, t) => {
        const a = t * speed + off;
        b.group.position.set(Math.cos(a) * r, 0, -8 + 2.5 + Math.sin(a) * r * 0.45 + 3);
        b.group.rotation.y = -a;
        const sw = Math.sin(t * 10 + i) * 0.6;
        b.legs[0].rotation.x = sw; b.legs[1].rotation.x = -sw;
        b.arms[0].rotation.x = -sw; b.arms[1].rotation.x = sw;
      });
    });

    // Level doors
    for (const pad of HUB.pads ?? []) {
      const open = isUnlocked(p, pad.id);
      const lp = levelProgress(p, pad.id);
      const lv = levelById(pad.id)!;
      const g = new THREE.Group();
      g.position.set(...pad.at);
      const base = mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.22, 40), mat(open ? '#FFF8EC' : '#CBD5E1', 0.4));
      base.position.y = 0.11;
      g.add(base);
      const ringMat = new THREE.MeshStandardMaterial({ color: open ? (lp.done ? '#FFD84D' : PAL.boltBlue) : '#94A3B8', emissive: open ? (lp.done ? '#7A5A00' : '#0E4A75') : '#000', roughness: 0.25 });
      const ring = mesh(new THREE.TorusGeometry(1.1, 0.1, 10, 48), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.24;
      g.add(ring);
      // Arch over the door
      const arch = mesh(new THREE.TorusGeometry(1.15, 0.16, 12, 32, Math.PI), mat(open ? (lv.boss ? PAL.gloop : lv.id.startsWith('w2') ? '#B28DFF' : PAL.meadow) : '#94A3B8', 0.35));
      arch.position.set(0, 0.2, -0.9);
      g.add(arch);
      // Number / crown badge
      const badge = new THREE.Group();
      badge.position.set(0, 2.1, -0.9);
      const disc = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 32), mat(open ? '#FFFFFF' : '#E2E8F0', 0.3));
      disc.rotation.x = Math.PI / 2;
      badge.add(disc);
      if (lv.boss) {
        const mini = baronGloop();
        mini.group.scale.setScalar(0.16);
        mini.group.position.set(0, -0.2, 0.06);
        badge.add(mini.group);
      } else {
        const n = doorNumber(lv);
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const x = c.getContext('2d')!;
        x.fillStyle = open ? PAL.boltBlue : '#94A3B8';
        x.font = '700 96px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(String(n), 64, 70);
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
        const num = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
        num.position.z = 0.07;
        badge.add(num);
      }
      g.add(badge);
      // Stars won
      if (!lv.boss) {
        for (let i = 0; i < 3; i++) {
          const got = i < lp.rescued.length;
          const st = mesh(new THREE.OctahedronGeometry(0.16), mat(got ? '#FFD84D' : '#E2E8F0', 0.2, got ? '#7A5A00' : undefined));
          st.scale.z = 0.4;
          st.position.set((i - 1) * 0.42, 2.75, -0.9);
          g.add(st);
        }
      }
      // The next door to play gets a big bouncing arrow
      if (nextPad(p)?.id === pad.id) {
        const gold = new THREE.MeshStandardMaterial({ color: '#FFC93C', emissive: '#FFB020', emissiveIntensity: 0.6, roughness: 0.3 });
        const arrow = new THREE.Group();
        const head = mesh(new THREE.ConeGeometry(0.5, 0.8, 24), gold); head.rotation.x = Math.PI; arrow.add(head);
        const shaft = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 16), gold); shaft.position.y = 0.7; arrow.add(shaft);
        g.add(arrow);
        add((_dt, t) => { arrow.position.set(0, 1.35 + Math.abs(Math.sin(t * 3)) * 0.45, 0.45); arrow.rotation.y = t * 2; });
      }
      scene.add(g);
      add((_dt, t) => { badge.position.y = 2.1 + Math.sin(t * 2 + pad.at[0]) * 0.08; ringMat.emissiveIntensity = open ? 0.6 + Math.sin(t * 3) * 0.4 : 0; });
    }
  };
}

/** The first open door that hasn't been finished yet. */
function nextPad(p: Profile) {
  return (HUB.pads ?? []).find((pad) => isUnlocked(p, pad.id) && !levelProgress(p, pad.id).done) ?? null;
}

function showLevelCard(id: string) {
  if (!root || !player) return;
  card?.remove();
  const lv = levelById(id)!;
  const lp = levelProgress(player, id);
  const open = isUnlocked(player, id);
  const c = h('div', { class: 'card', style: 'position:absolute;right:20px;top:90px;width:min(360px,90vw);text-align:center;z-index:17;animation:pop .35s cubic-bezier(.2,1.6,.4,1)' });
  c.append(h('div', { style: 'font-size:28px;font-weight:700;color:#3BA7E8;margin-bottom:8px' }, lv.name));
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
      c.append(h('div', { style: 'font-size:18px;font-weight:600;color:#66768D' }, lp.done ? 'You beat Baron Gloop!' : 'Jump the goo waves, then Bolt Bonk!'));
    }
    if (lp.bestTime) c.append(h('div', { style: 'font-size:18px;color:#66768D;margin-top:6px' }, `Best time ${fmtTime(lp.bestTime)}`));
    const play = button({ icon: 'play', label: 'Go!', colour: 'green', big: true, onClick: () => openLevel(id) });
    play.style.marginTop = '14px'; play.style.width = '100%';
    c.append(play);
    setTimeout(() => play.focus(), 30);
  }
  root.append(c);
  card = c;
}

function openHub() {
  if (!root || !R || !player || !ctx) return;
  clear();
  const p = player;
  const tt = totals(p);
  hud = createHud(root, { bots: [], gear: false, hearts: false, onHome: () => ctx!.menu(), homeLabel: 'Back to town' });
  ctx.setMenuExtras(null);
  hud.setBolts(p.coins);
  const extra = h('div', { class: 'pill', 'aria-label': 'stars and gears' }, iconEl('star'), `${tt.stars}/${tt.maxStars}`);
  const gi = h('span', { html: gearIcon(tt.gears > 0) });
  (gi.firstElementChild as HTMLElement).style.cssText = 'width:36px;height:36px;margin-left:8px';
  extra.append(gi, `${tt.gears}/${tt.maxGears}`);
  hud.root.insertBefore(extra, hud.root.children[1]);
  const first = !levelProgress(p, LEVELS[0].id).done;
  const allDone = LEVELS.every((l) => levelProgress(p, l.id).done);
  const w2new = worldDone(p, 'w1') && !levelProgress(p, 'w2-1').done;
  world = createWorld({
    container: root, def: HUB, R, safe: true, assist: ctx.assist, tune: ctx.tune,
    say: (t, ms, p) => hud?.say(t, ms, p),
    onPad: (id) => showLevelCard(id),
    onPadLeave: () => { card?.remove(); card = null; },
    onPause: () => ctx?.menu(),
    onAction,
    extras: padExtras(p),
    guideTo: nextPad(p)?.at,
    greet: { text: first ? 'Beep-bop! Walk onto door 1 to start!' : allDone ? 'Every door done! Can you find all the Tinkerbots?' : w2new ? 'World 2 is open! Try the purple doors!' : 'Pick a door, Bolt!', ms: 3200, delay: 0.7 },
  });
  controls();
  if (location.search.includes('test')) {
    (window as any).__boltHub = { open: (id: string) => {
      if (id === 'lab' && location.search.includes('boltlab')) void import('./levels/lab').then((m) => openLevel('lab', m.LAB)); else openLevel(id);
    }, done: (ids: string[]) => { for (const id of ids) levelProgress(p, id).done = true; commit(); openHub(); } };
  }
}

// ---------------------------------------------------------------- level

/** `made` is a level that isn't in any world (the test Lab). */
function openLevel(id: string, made?: LevelDef) {
  if (!root || !R || !player || !ctx) return;
  clear();
  const p = player;
  const lv = made ?? levelById(id) as LevelDef;
  const lp = levelProgress(p, id);
  hud = createHud(root, { bots: lv.tinkerbots.map((b) => ({ id: b.id, colour: b.colour })), gear: !!lv.gear, hearts: true, onHome: () => ctx!.menu(), homeLabel: 'Back to the workshop' });
  ctx.setMenuExtras([
    { label: 'Start again', icon: 'again', colour: 'orange', onClick: () => openLevel(id) },
    { label: 'Workshop', icon: 'back', colour: 'blue', onClick: () => openHub() },
  ]);
  hud.setRescued([]);
  hud.setGear(false);
  sfx('whoosh');
  const ghost = ghostFor(p, getSave().players, id);
  timer?.dispose();
  timer = runTimer(root, 'bolt', `${id}-time`, p);
  world = createWorld({
    container: root, def: lv, R, assist: ctx.assist, tune: ctx.tune,
    ghost: ghost ?? undefined,
    greet: { text: ghost?.who ? `${lv.intro} Race ${ghost.who}'s ghost!` : lv.intro, ms: 3200, delay: 0.6 },
    onTime: (t) => timer?.set(t),
    alreadyRescued: lp.rescued, gearAlready: lp.gear,
    say: (t, ms, p) => hud?.say(t, ms, p),
    onBolt: (n) => hud?.setBolts(n),
    onHearts: (n, m) => hud?.setHearts(n, m, ctx!.assist),
    onPause: () => ctx?.menu(),
    onAction,
    onRescue: (bid, first, run) => {
      hud?.setRescued(run);
      if (first) {
        lp.rescued.push(bid);
        commit();
        town.report({ game: 'bolt', event: 'tinkerbot_rescued', data: { id: bid, level: id } }, p);
      }
    },
    onGear: (first) => {
      hud?.setGear(true);
      if (first) { lp.gear = true; commit(); town.report({ game: 'bolt', event: 'golden_gear', data: { level: id } }, p); }
    },
    onComplete: (s) => {
      const firstClear = !lp.done;
      lp.done = true;
      const stars = lv.boss ? (ctx!.assist ? 3 : Math.max(1, 3 - s.heartsLost)) : s.rescued.length;
      lp.bestStars = Math.max(lp.bestStars, stars);
      const t = Math.round(s.time * 10) / 10;
      timer?.stop(t);
      // Keep the run as this player's ghost when it's their fastest
      if (s.ghost && (!lp.ghost || t < lp.ghost.t)) lp.ghost = { t, d: s.ghost.d };
      lp.bestTime = lp.bestTime === null ? t : Math.min(lp.bestTime, t);
      commit();
      town.report({ game: 'bolt', event: 'level_finished', data: { level: id, stars, time: t } }, p);
      if (lv.boss && firstClear) {
        town.report({ game: 'bolt', event: 'boss_beaten', data: { world: 1 } }, p);
        town.report({ game: 'bolt', event: 'world_finished', data: { world: 1 } }, p);
      }
      if (!lv.boss) addScore({ game: 'bolt', board: `${id}-stars`, value: stars, assist: ctx!.assist }, p);
      const bonus = lv.boss ? 25 : stars * 5;
      ctx!.finish({
        stars,
        coins: s.bolts + bonus,
        headline: lv.boss ? 'You beat Baron Gloop!' : stars === 3 ? 'All Tinkerbots home!' : stars > 0 ? 'Brilliant!' : 'You made it!',
        score: { board: `${id}-time`, value: t, lowerIsBetter: true, label: `Time ${fmtTime(t)}${!lv.boss && stars < 3 ? ` · ${3 - stars} Tinkerbot${3 - stars === 1 ? '' : 's'} still stuck` : ''}` },
      }, { continueLabel: 'Workshop', onContinue: () => openHub(), onAgain: () => openLevel(id) });
    },
  });
  controls();
}

// ---------------------------------------------------------------- module

const game: GameModule = {
  async start(container, profile, c) {
    root = container; player = profile; ctx = c;
    const loading = h('div', { class: 'pill', style: 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:28px;padding:14px 28px' }, 'Beep-bop, let\'s go!');
    container.style.background = '#AEE0FF';
    container.append(loading);
    R = await loadRapier();
    loading.remove();
    if (root !== container) return; // stopped while loading
    openHub();
  },
  stop() {
    clear();
    root = null; player = null; ctx = null;
  },
};

export default game;
