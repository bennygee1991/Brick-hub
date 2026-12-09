/**
 * Two Town Hall pages: the Town Book (every unlock as a sticker, coloured in
 * once found, a silhouette until then) and the Weekly Challenge.
 *
 * Stickers are little pictures of the real village models, drawn one per
 * frame with a small off-screen renderer so the panel opens at once.
 */
import * as THREE from 'three';
import { sfx } from '../core/audio';
import { formatScore, GAME_NAMES } from '../core/leaderboards';
import type { GameId, Profile } from '../core/types';
import { boardOf, CHALLENGES, challengeFor, timeLeftLabel, weeklyLeaders, weekStart } from '../core/weekly';
import { unlockModel } from '../hub/decor3d';
import { BUILDING_ICONS } from '../hub/signs';
import { UNLOCKS, type Unlock } from '../town/unlocks';
import { avatarIcon } from '../ui/avatarIcon';
import { h, htmlEl, iconEl, toast } from '../ui/dom';
import { icons } from '../ui/icons';

export const GAME_BUILDING: Partial<Record<GameId, string>> = {
  bolt: 'workshop', turbo: 'garage', comet: 'launchpad', hollow: 'burrow', tower: 'tower', blocks: 'quarry', dream: 'cottage', dragon: 'mountain', bobbin: 'dragongate', clickety: 'engineshed',
};
export const gameIcon = (g: GameId) => BUILDING_ICONS[GAME_BUILDING[g] ?? g] ?? BUILDING_ICONS.townhall;
const avatar = (p: Profile, size = 56) => { const a = htmlEl(avatarIcon(p.animal, p.colour)); a.style.width = a.style.height = `${size}px`; return a; };

// ---------------------------------------------------------------- sticker pictures

const cache = new Map<string, string>();
let painter: { r: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; shadow: THREE.MeshBasicMaterial } | null | false = null;

function getPainter() {
  if (painter !== null) return painter;
  try {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1);
    r.setSize(128, 128, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#FFFFFF', '#CDB892', 1.7));
    const sun = new THREE.DirectionalLight('#FFF1D6', 2.2);
    sun.position.set(4, 8, 6);
    scene.add(sun);
    painter = { r, scene, cam: new THREE.PerspectiveCamera(30, 1, 0.05, 400), shadow: new THREE.MeshBasicMaterial({ color: '#9C97B8' }) };
  } catch { painter = false; }
  return painter;
}

/** Things that live in the sky or wrap the whole town are shown from below or above. */
const VIEW: Record<string, [number, number, number]> = {
  sky_moon_1: [0, 0, 1], sky_moon_2: [0, 0, 1], sky_moon_3: [0, 0, 1], post_rockets: [0, 0.3, 1],
  track_loop: [0, 1.6, 1], lanterns_1: [0, 0.5, 1], lanterns_2: [0, 0.5, 1], hillside_glow: [0, 1, 1],
  cottage_windows: [0, 0, 1], window_boxes: [0, 0.4, 1], workshop_clock: [0, 0, 1],
};

function paint(u: Unlock, got: boolean, player: Profile): string | null {
  const key = `${u.id}|${got ? player.id : 'x'}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const pt = getPainter();
  if (!pt) return null;
  const d = unlockModel(u.spawn, player);
  if (!d) return null;
  const obj = d.obj;
  obj.position.set(0, 0, 0);
  obj.rotation.set(0, 0, 0);
  obj.traverse((c) => {
    const m = (c as THREE.Mesh).material as THREE.Material | undefined;
    // Night-only glows would be invisible by day: show them a little
    if (m && (m as THREE.MeshBasicMaterial).transparent && m.opacity === 0) c.visible = false;
  });
  pt.scene.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) { pt.scene.remove(obj); return null; }
  const sph = box.getBoundingSphere(new THREE.Sphere());
  const dir = new THREE.Vector3(...(VIEW[u.spawn] ?? [0.7, 0.55, 1])).normalize();
  const dist = sph.radius / Math.sin((pt.cam.fov * Math.PI) / 360) * 1.02;
  pt.cam.position.copy(sph.center).addScaledVector(dir, dist);
  pt.cam.near = Math.max(0.05, dist - sph.radius * 2);
  pt.cam.far = dist + sph.radius * 2;
  pt.cam.updateProjectionMatrix();
  pt.cam.lookAt(sph.center);
  pt.scene.overrideMaterial = got ? null : pt.shadow;
  pt.r.render(pt.scene, pt.cam);
  pt.scene.overrideMaterial = null;
  pt.scene.remove(obj);
  const url = pt.r.domElement.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

// ---------------------------------------------------------------- Town Book

export function townBook(player: Profile): HTMLElement {
  const wrap = h('div', { class: 'townbook' });
  const list = UNLOCKS.filter((u) => u.game !== 'demo');
  const have = new Set([...player.town.unlocked, ...player.town.pending]);
  const found = list.filter((u) => have.has(u.id)).length;
  wrap.append(h('div', { class: 'book-count' }, h('span', { html: icons.star }), h('b', {}, `${found} of ${list.length}`), h('span', {}, 'stickers found')));
  const jobs: { img: HTMLElement; u: Unlock; got: boolean }[] = [];
  const games = [...new Set(list.map((u) => u.game))];
  for (const g of games) {
    const page = h('div', { class: 'book-page' }, h('div', { class: 'board-game' }, htmlEl(gameIcon(g)), h('span', {}, GAME_NAMES[g] ?? g)));
    const grid = h('div', { class: 'book-grid' });
    for (const u of list.filter((x) => x.game === g)) {
      const got = have.has(u.id);
      const img = h('span', { class: 'pic' });
      const st = h('button', { class: `sticker${got ? ' got' : ''}`, type: 'button', 'aria-label': got ? u.label : `Not found yet, from ${GAME_NAMES[g] ?? g}` }, img, h('span', { class: 'lbl' }, got ? u.label : '?'));
      st.addEventListener('click', () => {
        if (got) { sfx('sparkle'); toast(wrap.closest('.card') as HTMLElement ?? wrap, u.label, 'star', 2200); }
        else { sfx('pop'); toast(wrap.closest('.card') as HTMLElement ?? wrap, `Play ${GAME_NAMES[g] ?? 'more'} to find it!`, 'play', 2200); }
      });
      grid.append(st);
      jobs.push({ img, u, got });
    }
    page.append(grid);
    wrap.append(page);
  }
  // Draw the stickers a few at a time so the panel opens straight away
  let i = 0;
  const step = () => {
    if (!wrap.isConnected && i > 0) return;
    const until = performance.now() + 12;
    while (i < jobs.length && performance.now() < until) {
      const j = jobs[i++];
      let url: string | null = null;
      try { url = paint(j.u, j.got, player); } catch { url = null; }
      if (url) j.img.append(h('img', { src: url, alt: '' }));
      else j.img.append(htmlEl(j.got ? icons.star : icons.helper));
    }
    if (i < jobs.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return wrap;
}

// ---------------------------------------------------------------- Weekly Challenge

export function weeklyPage(players: Profile[], now = new Date()): HTMLElement {
  const wrap = h('div', { class: 'weekly' });
  const c = challengeFor(now);
  const b = boardOf(c);
  const start = weekStart(now);
  const rows = weeklyLeaders(players, c, start);
  wrap.append(h('div', { class: 'weekly-card' },
    h('div', { class: 'weekly-pic' }, htmlEl(gameIcon(c.game)), h('span', { class: 'cup', html: icons.trophy })),
    h('div', { class: 'weekly-text' }, h('h3', {}, c.title), h('span', { class: 'weekly-game' }, GAME_NAMES[c.game] ?? c.game), h('span', { class: 'weekly-left' }, iconEl('moon'), timeLeftLabel(now)))));
  const podium = h('div', { class: 'board-top weekly-top' });
  if (!rows.length) podium.append(h('span', { class: 'empty' }, 'Nobody yet. Be the first!'));
  rows.slice(0, 3).forEach((r, i) => podium.append(h('span', { class: `place p${i + 1}` }, h('b', {}, String(i + 1)), avatar(r.player, 48), h('span', {}, formatScore(b, r.entry.value)))));
  wrap.append(podium);
  // Past winners
  const wins = players.flatMap((p) => (p.weeklyWins ?? []).map((w) => ({ p, w }))).sort((x, y) => y.w.week.localeCompare(x.w.week)).slice(0, 4);
  if (wins.length) {
    wrap.append(h('h3', {}, 'Past winners'));
    const list = h('div', { class: 'weekly-past' });
    for (const { p, w } of wins) {
      const def = CHALLENGES.find((x) => x.id === w.challenge);
      list.append(h('div', { class: 'champ-row' }, h('span', { class: 'cup', html: icons.trophy }), avatar(p, 40), h('span', { class: 'n' }, p.name), h('span', { class: 'pts' }, def?.title ?? '')));
    }
    wrap.append(list);
  }
  wrap.append(h('p', { class: 'install-hint' }, 'A new challenge every Monday. The trophy is handed out on Sunday evening.'));
  return wrap;
}
