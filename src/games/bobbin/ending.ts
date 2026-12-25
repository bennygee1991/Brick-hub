/**
 * The Moonscale Door: the end of Bobbin's story, told as a scene.
 *
 * Bobbin walks up to the door. With enough Dragon Coins they fly into their slots, the moon turns, the
 * door rolls aside, and there is Marmalade with her egg. With too few, the door says how many more it needs.
 */
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { createStage } from '../../core/engine';
import { input } from '../../core/input';
import { setMusic } from '../../core/music';
import { cyl, mat, mergeStatic, put, rbox, sphere } from '../../hub/toy';
import { hush, speak } from '../../homework/speech';
import { fanfare } from '../../ui/celebrate';
import { button, h } from '../../ui/dom';
import { crumpetModel, eggModel, marmaladeModel, toastModel } from './marmalade';
import { bobbinModel, wispModel, type BobbinLook } from './models';
import type { Outfit } from './outfits';
import { levelProg, totals, type BobbinProgress } from './progress';
import { npcModel } from './rooftops';
import { ENDING, ENDING_TEASE, storyCards } from './story';
import { ALL_COINS } from './worlds';

/** Dragon Coins it takes to open the door: the same for everyone. */
export const DOOR_NEEDS = 34;

export function doorState(prog: BobbinProgress): { state: 'short' | 'open'; have: number; need: number } {
  const have = totals(prog).coins, need = prog.door.opened ? 0 : Math.max(0, DOOR_NEEDS - have);
  return { state: need ? 'short' : 'open', have, need };
}

/** The door is open for good. True the first time only: that is when the presents and the news go out. */
export function openTheDoor(prog: BobbinProgress): boolean {
  const first = !prog.door.opened;
  prog.door.opened = true;
  prog.worlds[4].done = true;
  levelProg(prog, '4-f').done = true;
  if (!prog.owned.includes('dragon')) prog.owned.push('dragon');
  return first;
}

/** When each coin leaves the satchel, in seconds. Ten slow enough to count, then faster and faster. */
export function coinTimes(n: number): number[] {
  const out: number[] = [];
  for (let i = 0, t = 0; i < n; i++) { out.push(t); t += i < 9 ? 0.62 : Math.max(0.12, 0.35 - (i - 9) * 0.03); }
  return out;
}

const SLOTS_OUT = 28;
/** Where each slot sits on the door: two rings, filling from the top. */
export function slotAt(i: number, all = ALL_COINS): [number, number] {
  const outer = Math.min(SLOTS_OUT, all), n = i < outer ? outer : all - outer, k = i < outer ? i : i - outer;
  const a = Math.PI / 2 - (k / n) * Math.PI * 2, r = i < outer ? 2.62 : 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

const DOOR_Y = 3.3, R = 3.1;
const ease = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** The round stone door, facing you, with a slot for every coin and a moon in the middle. */
function stoneDoor(): { group: THREE.Group; moon: THREE.Object3D } {
  const g = new THREE.Group(), still = new THREE.Group();
  g.add(still);
  put(still, cyl(R, R + 0.05, 0.55, 56), mat('#B9AE9A', 0.9), 0, 0, 0).rotation.x = Math.PI / 2;
  put(still, new THREE.TorusGeometry(R - 0.08, 0.13, 10, 56), mat('#D9C9A8', 0.85), 0, 0, 0.28);
  put(still, new THREE.TorusGeometry(1.55, 0.06, 8, 44), mat('#D9C9A8', 0.85), 0, 0, 0.28);
  for (let i = 0; i < ALL_COINS; i++) { const [x, y] = slotAt(i); put(still, cyl(0.2, 0.2, 0.05, 16), mat('#2F3B52', 0.9), x, y, 0.27, false).rotation.x = Math.PI / 2; }
  mergeStatic(still);
  const sh = new THREE.Shape();
  sh.absarc(0, 0, 1.05, Math.PI * 0.28, Math.PI * 1.72, false);
  sh.absarc(0.42, 0, 0.82, Math.PI * 1.62, Math.PI * 0.38, true);
  const moon = put(g, new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 24 }), mat('#FFF8EC', 0.6, '#7A5233'), -0.12, 0, 0.24);
  return { group: g, moon };
}

export interface EndingHooks {
  /** Too few coins: back to the map, to look for more. */
  onShort(need: number): void;
  /** The whole story has been told, or skipped. */
  onOpen(): void;
}

export interface Ending { dispose(): void; /** For tests: jump to a part of the scene. */ skip(): void; next(): void; readonly part: string }

export function playEnding(root: HTMLElement, prog: BobbinProgress, outfit: Outfit, hooks: EndingHooks): Ending {
  const door = doorState(prog), calm = isCalm(), times = coinTimes(door.have);
  const holder = h('div', { class: 'bb-stage' });
  root.append(holder);
  const stage = createStage(holder, { sky: '#FFC2A1', fov: 38 });
  const { scene, camera } = stage;
  scene.fog = new THREE.Fog('#FFC2A1', 40, 90);
  stage.sun.position.set(-7, 12, 14);
  setMusic('cloudpeak');

  // ------------------------------------------------ the peak
  const still = new THREE.Group();
  scene.add(still);
  const peak = (w: number, top: number, z: number, c: string, hole: boolean) => {
    const sh = new THREE.Shape();
    sh.moveTo(-w, -4); sh.quadraticCurveTo(-w * 0.45, top * 0.75, 0, top); sh.quadraticCurveTo(w * 0.45, top * 0.75, w, -4); sh.closePath();
    if (hole) { const p = new THREE.Path(); p.absarc(0, DOOR_Y, R - 0.12, 0, Math.PI * 2, true); sh.holes.push(p); }
    put(still, new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: false, curveSegments: 40 }), mat(c, 0.95), 0, 0, z);
  };
  peak(10.5, 8.6, -1.4, '#D9C9A8', true);
  peak(7, 7, -9, '#C9A7FF', false);
  put(still, rbox(60, 1, 14, 0.2), mat('#9EE6C9', 0.95), 0, -0.52, 4);
  put(still, rbox(3.6, 0.06, 13, 0.02), mat('#FFF4DC', 0.95), 0, 0.02, 5);
  for (let i = 0; i < 10; i++) put(still, cyl(0.42, 0.46, 0.08, 14), mat(i % 2 ? '#D9C9A8' : '#B9AE9A', 0.95), i % 2 ? 0.55 : -0.55, 0.06, 0.6 + i * 1.05);
  for (let i = 0; i < 26; i++) { const x = (i * 5.3) % 26 - 13, z = 1 + ((i * 3.7) % 6); if (Math.abs(x) > 3.4) { put(still, cyl(0.02, 0.02, 0.4, 5), mat('#5DB143', 0.9), x, 0.2, z, false); put(still, sphere(0.1, 8, 6), mat(['#F2729B', '#FFD84D', '#FFFFFF', '#8B5CF6'][i % 4], 0.8), x, 0.44, z, false); } }
  // The room behind the door: planks, a rug, a lamp and a kettle's worth of warm light
  const room = new THREE.Group();
  room.visible = false;
  scene.add(room);
  put(room, new THREE.BoxGeometry(11, 7.5, 0.3), mat('#D9774B', 0.95), 0, 3.4, -6.3, false);
  put(room, new THREE.BoxGeometry(11, 0.2, 5.4), mat('#D9A066', 0.9), 0, 0.15, -3.8, false);
  for (const s of [-1, 1]) put(room, new THREE.BoxGeometry(0.3, 7.5, 5), mat('#B5523B', 0.95), 4.9 * s, 3.4, -4, false);
  put(room, cyl(3.4, 3.4, 0.06, 40), mat('#2EC4B6', 0.95), 0, 0.28, -3.6, false).scale.z = 0.62;
  put(room, cyl(2.9, 2.9, 0.07, 40), mat('#FFF8EC', 0.95), 0, 0.29, -3.6, false).scale.z = 0.6;
  for (const [x, y, w, c] of [[-1.9, 5, 0.9, '#7DD3FC'], [1.7, 5.1, 1.1, '#FFD84D']] as const) { put(room, rbox(w + 0.2, 1.1, 0.08, 0.04), mat('#A86B3C', 0.8), x, y, -6.05, false); put(room, rbox(w, 0.9, 0.1, 0.03), mat(c, 0.9), x, y, -6.03, false); }
  for (let i = 0; i < 9; i++) put(room, new THREE.ConeGeometry(0.2, 0.36, 3), mat(['#F2729B', '#FFD84D', '#2EC4B6'][i % 3], 0.9), -3.2 + i * 0.8, 6.15 - Math.sin((i / 8) * Math.PI) * 0.45, -5.6, false).rotation.x = Math.PI;
  mergeStatic(room);
  mergeStatic(still);
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), mat('#FFFFFF', 1), 44), m4 = new THREE.Matrix4();
  for (let i = 0; i < 44; i++) { const s = 1.4 + ((i * 7) % 5) * 0.35; m4.makeScale(s * 1.4, s * 0.8, s).setPosition(-26 + ((i * 11.3) % 52), i % 3 ? -0.6 + (i % 4) * 0.5 : 2.5 + ((i * 5) % 9), i % 3 ? -11 - (i % 2) : -20); puffs.setMatrixAt(i, m4); }
  puffs.frustumCulled = false;
  scene.add(puffs);
  const lamp = new THREE.PointLight('#FFC2A1', 0, 14, 1.2);
  lamp.position.set(0, 4.6, -2.8);
  scene.add(lamp);

  // ------------------------------------------------ the door and the coins
  const big = stoneDoor(), roll = new THREE.Group();
  roll.position.set(0, DOOR_Y, -0.35);
  roll.add(big.group);
  scene.add(roll);
  const coinGeo = cyl(0.21, 0.21, 0.09, 18); coinGeo.rotateX(Math.PI / 2);
  const coins = new THREE.InstancedMesh(coinGeo, mat('#FFD84D', 0.3, '#7A5233'), Math.max(1, door.have));
  coins.frustumCulled = false;
  roll.add(coins);

  // ------------------------------------------------ everyone
  const bob = bobbinModel(outfit), wisp = wispModel(), countess = npcModel('countess'), marm = marmaladeModel(), egg = eggModel(), crumpet = crumpetModel();
  bob.group.scale.setScalar(1.7); countess.group.scale.setScalar(1.15); countess.group.rotation.y = Math.PI;
  marm.group.position.set(0, 0.3, -3.7); egg.group.position.set(0, 0.35, -3.25); crumpet.group.position.set(0, 1.1, -3.1);
  marm.group.visible = egg.group.visible = crumpet.group.visible = countess.group.visible = false;
  scene.add(bob.group, wisp.group, countess.group, marm.group, egg.group, crumpet.group);
  const plates = [[-1.6, 0.05, 1.1], [0.3, 0.05, 1.2], [2, 0.05, 0.9], [1.7, 0.35, -1.6]].map(([x, y, z]) => { const p = toastModel(); p.position.set(x, y, z); p.scale.setScalar(1.3); p.visible = false; scene.add(p); return p; });

  // Sparkles: coins landing, dust from the door, the egg popping, one very small sneeze
  const spark = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), 120);
  spark.frustumCulled = false; spark.count = 0;
  scene.add(spark);
  const bits: { p: THREE.Vector3; v: THREE.Vector3; life: number; s: number; c: THREE.Color }[] = [];
  const burst = (x: number, y: number, z: number, n: number, c: string, speed = 3, s = 1) => { for (let i = 0; i < (calm ? Math.ceil(n / 4) : n) && bits.length < 120; i++) { const a = Math.random() * 6.28; bits.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(Math.cos(a) * speed * Math.random(), Math.sin(a) * speed * Math.random() + 1, Math.random() * speed * 0.5), life: 1, s, c: new THREE.Color(c) }); } };

  // ------------------------------------------------ words on the screen
  const count = h('div', { class: 'pill bb-count', 'aria-hidden': 'true' });
  count.style.display = 'none';
  const skipBtn = button({ icon: 'play', label: 'Skip', colour: 'white', onClick: () => skip() });
  skipBtn.classList.add('bb-skip');
  const words = h('p', { 'aria-live': 'polite' });
  let card = 0, part: 'walk' | 'short' | 'coins' | 'open' | 'cards' | 'tease' | 'done' = 'walk', t = 0, now = 0, landed = 0;
  const again = button({ icon: 'soundOn', aria: 'Say it again', colour: 'white', round: true, onClick: () => speak(words.textContent ?? '') });
  const nextBtn = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => next() });
  const bar = h('div', { class: 'bb-tell', role: 'dialog', 'aria-label': 'Story' }, again, words, nextBtn);
  bar.style.display = 'none';
  root.append(count, skipBtn, bar);
  const tell = (text: string) => { words.textContent = text; bar.style.display = ''; speak(text); nextBtn.focus({ preventScroll: true }); };

  const go = (p: typeof part) => {
    part = p; t = 0;
    if (p === 'short') tell(`We need ${door.need} more Dragon Coin${door.need === 1 ? '' : 's'}!`);
    if (p === 'coins') { if (!door.have) return go('open'); count.style.display = ''; }
    if (p === 'open') { count.style.display = 'none'; sfx('whoosh'); marm.group.visible = egg.group.visible = countess.group.visible = true; countess.group.position.set(12, 0, 1.6); }
    if (p === 'cards') { card = 0; showCard(); }
    if (p === 'tease') {
      bar.style.display = 'none'; skipBtn.style.display = 'none';
      closeTease = storyCards(root, ENDING_TEASE, () => finish());
    }
  };
  let closeTease: (() => void) | null = null;
  const showCard = () => {
    t = 0;
    tell(ENDING[card].text);
    if (card === 1) sfx('quack');
    if (card === 3) sfx('cheer');
    if (card === 4) { plates.forEach((p) => { p.visible = true; }); sfx('sparkle'); }
  };
  const next = () => {
    if (part === 'short') { part = 'done'; hooks.onShort(door.need); return; }
    if (part !== 'cards') return;
    // Leaving the hatching card early still hatches the egg
    if (card === 2) hatch();
    if (++card >= ENDING.length) go('tease'); else showCard();
  };
  const finish = () => { if (part === 'done') return; part = 'done'; hooks.onOpen(); };
  const skip = () => { if (part === 'short') next(); else finish(); };
  let hatched = false;
  const hatch = () => {
    if (hatched) return;
    hatched = true;
    egg.crack(4); crumpet.group.visible = true;
    burst(0, 1.8, -2.8, 30, '#FFF4DC', 4); sfx('pop'); fanfare('part');
  };

  const look: BobbinLook = { speed: 1, air: false, vy: 0, glide: false, scamper: false, facing: 1, tumble: 0, flash: false, bubble: false };
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(0, 3, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const frame = (dt: number) => {
    now += dt; t += dt;
    // Bobbin walks up the path, and in a while a step nearer to the warm
    const near = part === 'cards' || part === 'tease' || part === 'done';
    const bx = near ? -2.3 : part === 'walk' ? -5.5 * (1 - ease(t / 2.6)) - 1.9 : -1.9, bz = part === 'walk' ? 5.4 - ease(t / 2.6) * 2.2 : 3.2 - (near ? 1.2 : 0);
    bob.group.position.x += (bx - bob.group.position.x) * (part === 'walk' ? 1 : Math.min(1, dt * 3)); bob.group.position.z += (bz - bob.group.position.z) * (part === 'walk' ? 1 : Math.min(1, dt * 3));
    look.speed = part === 'walk' && t < 2.6 ? 1 : 0;
    bob.update(dt, now, look);
    bob.group.rotation.y = part === 'walk' && t < 2.6 ? 0.3 : near ? -0.5 : Math.PI * 0.75;
    bob.group.position.y = 0.02 + (part === 'cards' && card >= 3 ? Math.abs(Math.sin(now * 5)) * 0.25 : 0);
    wisp.group.position.set(bob.group.position.x - 1, 2 + Math.sin(now * 2) * 0.15, bob.group.position.z + 0.2);
    wisp.update(dt, now, 0.6);
    if (part === 'walk' && t > 3) go(door.state === 'open' ? 'coins' : 'short');

    // Coins: with too few they are in their slots already; otherwise out of the satchel and in
    let n = 0;
    for (let i = 0; i < door.have; i++) {
      const [x, y] = slotAt(i), k = part === 'walk' && door.state === 'open' ? 0 : part === 'coins' ? Math.min(1, (t - times[i]) / 0.55) : 1;
      if (k <= 0) continue;
      const e = ease(k), px = bob.group.position.x, sx = px + (x - px) * e - Math.sin(k * Math.PI) * 0.9, sy = (1 - DOOR_Y) + (y - (1 - DOOR_Y)) * e + Math.sin(k * Math.PI) * 0.8;
      coins.setMatrixAt(n++, m4.compose(v.set(sx, sy, 0.32 + (1 - e) * 3.2), q.setFromAxisAngle(aim.clone().set(0, 1, 0), (1 - e) * 9), sc.setScalar(1 + Math.sin(k * Math.PI) * 0.7)));
      if (part === 'coins' && k >= 1 && i >= landed) {
        landed = i + 1;
        sfx('sparkle', Math.min(24, Math.round((i / door.have) * 24)));
        burst(x, y + DOOR_Y, 0.4, 5, '#FFF1A8', 2, 0.7);
        count.textContent = `${landed}!`;
        if (landed <= 10) speak(String(landed)); else if (landed === 11) speak('And more!');
      }
    }
    coins.count = n;
    coins.instanceMatrix.needsUpdate = true;
    if (part === 'coins' && t > times[times.length - 1] + 1.5) go('open');

    // The moon turns a quarter, and the whole door rolls aside
    const opened = part === 'open' ? t : ['cards', 'tease', 'done'].includes(part) && door.state === 'open' ? 9 : 0;
    big.moon.rotation.z = -ease(opened / 0.9) * Math.PI / 2;
    const rolled = ease((opened - 1.1) / 1.5);
    roll.position.x = rolled * 6.6; roll.position.z = -0.35 + Math.min(1, rolled * 6) * 0.75; roll.rotation.z = -rolled * (6.6 / R);
    lamp.intensity = rolled * 40;
    room.visible = rolled > 0.02;
    if (part === 'open') {
      if (t > 1.1 && t < 2.6 && Math.random() < dt * 30) burst(roll.position.x + (Math.random() - 0.5) * 3, 0.3, 0.8, 3, '#FFF8EC', 2);
      if (t > 1.1 && t - dt <= 1.1) fanfare('world');
      if (t > 3.6) go('cards');
    }

    // Behind it
    if (part === 'cards') {
      if (card === 0) marm.wake = Math.max(marm.wake, ease((t - 0.8) / 1.6));
      if (card === 2) {
        const c = Math.min(3, Math.floor(t / 0.9));
        if (!hatched) { egg.crack(c); if (Math.floor((t - dt) / 0.9) !== Math.floor(t / 0.9) && c < 4 && t < 3.6) sfx('clink'); if (t > 3.6) hatch(); }
      }
      if (hatched && card === 2 && t > 5 && t - dt <= 5) { burst(0.3, 2, -2.4, 12, '#FFC2A1', 2.2); sfx('sparkle'); }
    } else if (part === 'done' || part === 'tease') marm.wake = 1;
    marm.update(now);
    egg.update(now, part === 'cards' && card === 2 && !hatched ? 1 : 0);
    // Out of the shell, then over to Bobbin
    const out = part === 'cards' && card >= 3 ? ease(card > 3 ? 1 : t / 1.4) : 0;
    crumpet.group.position.set(-1 * out, 1.1 * (1 - out) + Math.sin(out * Math.PI) * 1.2, -3.1 + out * 5.2);
    crumpet.group.scale.setScalar(1.25);
    crumpet.update(now, out > 0 ? 1 : 0.3);
    // The Countess hurries in, and bows her head to say sorry
    const cx = part === 'cards' && card >= 1 ? 2.9 : part === 'cards' ? 5.4 : 12;
    countess.group.position.x += (cx - countess.group.position.x) * Math.min(1, dt * 2.2);
    countess.group.rotation.z = part === 'cards' && card === 1 ? Math.abs(Math.sin(Math.min(Math.PI * 2, t * 2.4))) * 0.28 : 0;
    countess.update(now, false);

    spark.count = 0;
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt * 1.1; if (b.life <= 0) { bits.splice(i, 1); continue; } b.p.addScaledVector(b.v, dt); b.v.y -= dt * 3; }
    bits.forEach((b) => { spark.setMatrixAt(spark.count, m4.makeScale(b.s * b.life, b.s * b.life, b.s * b.life).setPosition(b.p)); spark.setColorAt(spark.count++, b.c); });
    spark.instanceMatrix.needsUpdate = true; if (spark.instanceColor) spark.instanceColor.needsUpdate = true;

    // Camera: the whole door, then in close to the warm
    const wide = Math.max(1, 1.35 / camera.aspect), inside = part === 'cards' || part === 'tease' || part === 'done' ? 1 : 0;
    const to = v.set(inside ? 0.3 : 0, inside ? 3.4 : 3.9, (inside ? 9.6 : 14.6) * wide);
    if (now <= dt) eye.copy(to); else eye.lerp(to, calm ? 1 : Math.min(1, dt * 1.6));
    camera.position.copy(eye);
    camera.lookAt(0.2 * inside, inside ? 1.55 : 3, 0);
  };
  stage.onFrame((raw) => {
    const dt = Math.max(0, Math.min(0.05, raw));
    input.update();
    if (input.pressed('pause') && part !== 'tease') { skip(); if (part === 'done') return; }
    frame(dt);
  });
  stage.start();

  return {
    dispose() { part = 'done'; closeTease?.(); hush(); stage.dispose(); holder.remove(); count.remove(); skipBtn.remove(); bar.remove(); },
    skip, next,
    get part() { return part === 'cards' ? `card${card}` : part; },
  };
}
