/**
 * The painted-toy pictures of Dragon's Secret. Each function here returns false when its
 * pictures are not here (yet), and draw.ts then draws the old shapes instead.
 */
import { drawSprite, frameAt, loadAtlas, TILE_PX, type Atlas, type SpriteFrame } from '../../core/sprites';
import { PAL } from '../../core/palette';
import type { Theme } from './levels';
import type { HeroLook } from './draw';
import type { Boss, Enemy } from './sim';

const here = new Map<string, Atlas>();
const asked = new Set<string>();

/** Fetch a group. A group that failed can be asked for again at the next level. */
export async function load(...groups: string[]): Promise<void> {
  await Promise.all(groups.map(async (g) => {
    asked.add(g);
    const a = await loadAtlas('dragon', g);
    if (a) here.set(g, a); else setTimeout(() => asked.delete(g), 10_000);
  }));
}
/** What every level and card needs. */
export const loadShared = (): Promise<void> => load('wren', 'things', 'fx', 'props');
/** What a level needs. Waits, but no longer than `ms`: after that they swap in by themselves. */
export const loadLevel = (theme: Theme, more: string[] = [], ms = 1000): Promise<void> =>
  Promise.race([Promise.all([loadShared(), load(`tiles-${theme}`, `bg-${theme}`, bugSheet(theme), ...more)]).then(() => undefined), new Promise<void>((go) => setTimeout(go, ms))]);

/** The group, if it is here. If nobody has asked for it, ask now. */
export function sheet(group: string): Atlas | null {
  const a = here.get(group);
  if (!a && !asked.has(group) && typeof fetch === 'function' && typeof document !== 'undefined') void load(group);
  return a ?? null;
}
/** For tests. */
export const put = (group: string, a: Atlas): void => { here.set(group, a); };
export const clear = (): void => { here.clear(); asked.clear(); };

export function paint(c: CanvasRenderingContext2D, group: string, name: string, t: number, x: number, y: number, tile: number, flip = false, alpha = 1): boolean {
  const a = sheet(group);
  return !!a && drawSprite(c, a, name, t, x, y, tile, flip, alpha);
}

// ---------------------------------------------------------------- Wren and Ember

/** Which animation suits what the hero is doing. */
export function heroAnim(o: HeroLook, who: 'wren' | 'ember'): { name: string; t: number } {
  if (o.act) return { name: o.act, t: o.actT ?? o.t };
  if (o.glide) return { name: 'glide', t: o.t };
  if (o.air) {
    if ((o.vy ?? 0) >= 0) return { name: 'fall', t: o.t };
    return who === 'ember' ? { name: 'flap', t: o.airT ?? 1 } : { name: 'jump', t: o.airT ?? 1 };
  }
  if (Math.abs(o.speed) > 0.6) return { name: who === 'ember' ? 'walk' : 'run', t: o.t * Math.min(1.25, 0.45 + Math.abs(o.speed) / 10) };
  return { name: 'idle', t: o.t };
}

export function hero(c: CanvasRenderingContext2D, who: 'wren' | 'ember', x: number, y: number, S: number, o: HeroLook & { puff?: number; sleepy?: boolean; big?: number }): boolean {
  const group = o.golden ? `${who}_golden` : who, k = S * (o.big ?? 1), flip = o.facing < 0;
  let { name, t } = heroAnim(o, who);
  if (o.sleepy) { name = 'sleep'; t = o.t; } else if (o.puff) { name = 'puff'; t = 0.3 - o.puff + 0.08; }
  const a = sheet(group), f = a && frameAt(a, `${group}_${name}`, t);
  if (!a || !f) return false;
  const alpha = (o.alpha ?? 1) * (o.flash ? 0.45 : 1);
  drawSprite(c, a, `${group}_${name}`, t, x, y, k, flip, alpha);
  if (o.cap && f.at?.hat) wear(c, f, x, y, k, flip, alpha);
  if (o.puff) paint(c, 'fx', 'fx_breath_blow', 0.36 - o.puff, x + (flip ? -1 : 1) * k * 0.78, y - k * 0.86, k, flip);
  return true;
}

/** The feather goes where the hat is in this picture, and leans with it. */
function wear(c: CanvasRenderingContext2D, f: SpriteFrame, x: number, y: number, k: number, flip: boolean, alpha: number) {
  const a = sheet('things');
  if (!a) return;
  const [hx, hy, , , ux, uy] = f.at!.hat, s = k / TILE_PX;
  c.save();
  c.translate(x, y); if (flip) c.scale(-1, 1);
  c.translate(hx * s, hy * s);
  c.rotate(Math.atan2(ux, -uy));
  drawSprite(c, a, 'feather_cap_worn', 0, -k * 0.12, 0, k * 1.15, false, alpha);
  c.restore();
}

// ---------------------------------------------------------------- the ground

const N = 1, NE = 2, E = 4, SE = 8, SO = 16, SW = 32, W = 64, NW = 128;
/** A corner only counts when the tiles on both sides of it are there: that leaves 47 shapes. */
export function blobMask(near: (dx: number, dy: number) => boolean): number {
  const n = near(0, -1), e = near(1, 0), s = near(0, 1), w = near(-1, 0);
  return (n ? N : 0) | (e ? E : 0) | (s ? SO : 0) | (w ? W : 0)
    | (n && e && near(1, -1) ? NE : 0) | (e && s && near(1, 1) ? SE : 0) | (s && w && near(-1, 1) ? SW : 0) | (w && n && near(-1, -1) ? NW : 0);
}
/** The two commonest shapes come in three versions, so a long floor is not all the same. */
const VARIED = new Set([E | SE | SO | SW | W, 255]);
export const groundFrame = (mask: number, x: number, y: number): string => {
  const v = VARIED.has(mask) ? [0, 1, 0, 2, 0][(x * 7 + y * 13) % 5] : 0;
  return `ground_${mask}${v ? `_${v}` : ''}`;
};

// ---------------------------------------------------------------- the view behind

const LAYERS: [string, number][] = [['far', 0.1], ['mid', 0.25], ['near', 0.5]];
const VEIL: Record<string, number> = { far: 0.5, mid: 0.35, near: 0.2 };
const strips = new Map<string, { cv: HTMLCanvasElement; y: number }>();
let stripSize = '';

/** Three strips that slide by at their own speed. Each is made once at the size it is shown. */
export function backdrop(c: CanvasRenderingContext2D, theme: Theme, camX: number, W: number, H: number, S: number): boolean {
  const a = sheet(`bg-${theme}`);
  if (!a) return false;
  const size = `${theme}:${H}:${a.scale}`;
  if (size !== stripSize) { strips.clear(); stripSize = size; }
  for (const [name, slow] of LAYERS) {
    const f = a.frames[`bg_${name}`];
    if (!f) continue;
    // Indoors the wall goes all the way up
    const k = (H * (theme === 'castle' ? 1 : 0.72)) / 672;
    let st = strips.get(name);
    if (!st) {
      const cv = document.createElement('canvas');
      cv.width = Math.round(f.w * k); cv.height = Math.round(f.h * k);
      const q = cv.getContext('2d')!;
      q.imageSmoothingQuality = 'high';
      q.drawImage(a.image, f.x * a.scale, f.y * a.scale, f.w * a.scale, f.h * a.scale, 0, 0, cv.width, cv.height);
      // Castle walls sit right behind the Keeper, so they are paler than their picture
      if (theme === 'castle') { q.globalCompositeOperation = 'source-atop'; q.globalAlpha = VEIL[name]; q.fillStyle = PAL.cream; q.fillRect(0, 0, cv.width, cv.height); }
      st = { cv, y: H - cv.height };
      strips.set(name, st);
    }
    const w = st.cv.width;
    for (let x = -Math.round(((camX * S * slow) % w + w) % w); x < W; x += w) c.drawImage(st.cv, x, st.y);
  }
  return true;
}

// ---------------------------------------------------------------- the Keepers

/** What each Keeper is doing, as a film: [film, when it started]. */
export function keeperAnim(b: Pick<Boss, 'id' | 'state' | 't' | 'hurtT' | 'vy' | 'onGround' | 'fired'>, t: number): { name: string; t: number } {
  if (b.state === 'giveup') return { name: 'give_up', t: b.t };
  if (b.hurtT > 0.5) return { name: 'hit', t: 0.9 - b.hurtT };
  if (b.state === 'intro') return { name: 'talk', t };
  const by: Record<string, Record<string, string>> = {
    bristle: { a: 'walk', curl: 'curl', roll: 'roll', dizzy: 'dizzy' },
    pinchy: { a: 'scuttle', claws: 'claws_up', bubbles: 'blow', rest: 'rest' },
    brrr: { a: 'crouch', leap: 'leap', pant: 'pant' },
    croak: { a: 'hop', aim: 'aim', tongue: 'lick', tired: 'tired' },
    spore: { a: 'vanish', appear: 'appear', sleepy: 'sleepy' },
    bluster: { a: 'float', gust: 'gust', land: 'puffed' },
  };
  let name = by[b.id][b.state] ?? 'idle';
  if (b.id === 'brrr' && b.state === 'a' && b.t < 0.3) name = 'land';
  if (b.id === 'croak' && b.state === 'a' && b.onGround && b.t > 0.25) name = 'idle';
  if (b.id === 'spore' && b.state === 'appear' && b.t > 0.5) return b.t < 1 ? { name: 'toss', t: b.t - 0.5 } : { name: 'idle', t };
  if (b.id === 'bluster' && b.state === 'land' && b.t < 0.5) name = 'land';
  return { name, t: LOOPS.has(name) ? t : b.t };
}
const LOOPS = new Set(['walk', 'roll', 'dizzy', 'scuttle', 'rest', 'leap', 'pant', 'tired', 'sleepy', 'float', 'gust', 'puffed', 'idle', 'talk']);

/** (cx, by): the middle of the feet. */
export function keeper(c: CanvasRenderingContext2D, b: Boss, cx: number, by: number, S: number, t: number): boolean {
  const g = `keeper-${b.id}`, k = keeperAnim(b, t), flip = b.dir < 0;
  const tile = (S * TILE_PX) / 104;
  const alpha = b.id === 'spore' && b.state === 'a' ? Math.min(1, b.extra * 2) : b.hurtT > 0 && Math.floor(b.hurtT * 12) % 2 === 0 ? 0.6 : 1;
  if (!paint(c, g, `keeper_${b.id}_${k.name}`, k.t, cx, by, tile, flip, alpha)) return false;
  if (b.id === 'croak' && b.state === 'tongue' && b.extra > 0) {
    // From his mouth to as far as it has gone, on the line the bump box uses
    const y = by - S * 0.92, x0 = cx + b.dir * S * 0.45, x1 = cx + b.dir * (b.w / 2 + b.extra) * S, n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / (S * 0.45)));
    const step = (x1 - x0) / n;
    for (let i = 0; i < n; i++) paint(c, 'shots', 'croak_tongue_mid', 0, x0 + step * i, y, S, flip);
    paint(c, 'shots', 'croak_tongue_tip', 0, x1 - b.dir * S * 0.2, y, S, flip);
  }
  return true;
}

// ---------------------------------------------------------------- the creatures

/** Ember Mountain borrows the meadow's creatures. */
export const bugSheet = (theme: Theme): string => `bugs-${theme === 'peak' ? 'meadow' : theme}`;

export function bugAnim(e: Pick<Enemy, 'kind' | 't' | 'onGround' | 'sx'>, t: number): { name: string; t: number } {
  const own = t + (e.sx % 7) * 0.23;     // so two side by side are not in step
  switch (e.kind) {
    case 'hopper': return e.onGround ? { name: 'bug_hopper_rest', t: e.t < 1 ? 0 : (e.t - 1) * 1.2 } : { name: 'bug_hopper_hop', t: e.t };
    case 'bubbler': return e.t < 0.5 ? { name: 'bug_bubbler_blow', t: e.t } : { name: 'bug_bubbler_rest', t: own };
    default: return { name: `bug_${e.kind}_go`, t: own };
  }
}

export function bug(c: CanvasRenderingContext2D, e: Enemy, theme: Theme, cx: number, by: number, S: number, t: number): boolean {
  const k = bugAnim(e, t);
  return paint(c, bugSheet(theme), k.name, k.t, cx, by, S * 1.08, e.dir < 0);
}
