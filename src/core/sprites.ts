/**
 * Pictures rendered from the Blender toys, for the 2D games and the Homework Hub.
 * `npm run sprites` makes them (see art/blender/SPRITES.md):
 * public/assets/sprites/<area>/<group>@2x.webp, @1x.webp and .json.
 *
 * On a canvas:
 *   const atlas = await loadAtlas('dragon', 'heroes');     // null if it did not load
 *   if (atlas) drawSprite(c, atlas, 'wren_run', t, x, y, 64);
 *
 * On a page:
 *   panel.append(spriteEl('shared', 'coin', 'coin_spin', { size: 64, fallback: icon('coin') }));
 */
import { isCalm } from './calm';
import { batterySaver } from './saver';

/** Where a frame is in the picture, and its pivot (feet, or middle) from its own corner. All in @2x pixels. */
export interface SpriteFrame { x: number; y: number; w: number; h: number; ox: number; oy: number; /** Places on the model where something else can be laid (a face, a hat): x, y, one unit right (x, y), one unit up (x, y), and how much it faces us. */ at?: Record<string, number[]> }
export interface SpriteAnim { frames: string[]; fps: number; loop: boolean }
export interface SpriteList { frames: Record<string, SpriteFrame>; anims: Record<string, SpriteAnim>; hash?: { '1x': string; '2x': string } }
export interface Atlas extends SpriteList {
  image: CanvasImageSource;
  /** 1 for the @2x picture, 0.5 for the @1x one. */
  scale: number;
}

/** One game tile (one Blender unit) in the @2x picture. */
export const TILE_PX = 128;

const base = (): string => {
  const b = import.meta.env?.BASE_URL ?? '/';
  if (b.startsWith('/')) return b.replace(/\/?$/, '/');
  try { return new URL('../', import.meta.url).href; } catch { return '/'; }
};

/** Check a list as it comes in, so a broken file means the fallback and not a crash later. */
export function parseList(json: unknown): SpriteList {
  const j = json as Partial<SpriteList> | null;
  if (!j || typeof j !== 'object' || !j.frames || !j.anims) throw new Error('not a sprite list');
  for (const [n, f] of Object.entries(j.frames)) if (![f.x, f.y, f.w, f.h, f.ox, f.oy].every(Number.isFinite) || f.w <= 0 || f.h <= 0) throw new Error(`bad sprite frame ${n}`);
  for (const [n, a] of Object.entries(j.anims)) if (!a.frames?.length || !(a.fps > 0) || a.frames.some((f) => !j.frames![f])) throw new Error(`bad sprite animation ${n}`);
  return { frames: j.frames, anims: j.anims, hash: j.hash };
}

/** The small picture is plenty in battery saver and on small screens. */
export const wantSmall = (heightPx = typeof innerHeight === 'number' ? innerHeight * (devicePixelRatio || 1) : 1000): boolean => batterySaver() || heightPx < 700;

/** After this long a game goes on with its built-in pictures. The next ask finds the sprites if they came late. */
const MAX_WAIT = 8000;
const atlases = new Map<string, Promise<Atlas | null>>();

async function fetchImage(url: string): Promise<CanvasImageSource> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const blob = await r.blob();
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
  const img = new Image();
  img.src = URL.createObjectURL(blob);
  await img.decode();
  return img;
}

/** Load a group (once). Resolves to null if it cannot be loaded: draw the old way instead. */
export function loadAtlas(area: string, group: string): Promise<Atlas | null> {
  const key = `${area}/${group}`;
  let p = atlases.get(key);
  if (!p) {
    const small = wantSmall(), url = `${base()}assets/sprites/${key}`;
    const size = small ? '1x' : '2x';
    const load = fetch(`${url}.json`).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}.json`); return r.json(); }).then(parseList)
      .then(async (list) => ({ ...list, image: await fetchImage(`${url}@${size}.webp${list.hash ? `?v=${list.hash[size]}` : ''}`), scale: small ? 0.5 : 1 }));
    p = Promise.race([load, new Promise<never>((_, no) => setTimeout(() => no(new Error('too slow')), MAX_WAIT))])
      .catch((e) => {
        console.warn(`Sprites ${key} did not load, using the built-in pictures`, e);
        atlases.delete(key); // the next ask tries again
        return null;
      });
    atlases.set(key, p);
  }
  return p;
}

const pictureLists = new Map<string, Promise<Record<string, { hash: string; at?: Record<string, number[]> }>>>();
/** The address of a whole picture (a room, a sheet of things, a face), or null if this area has none of that name. */
export function pictureUrl(area: string, name: string): Promise<string | null> {
  let p = pictureLists.get(area);
  if (!p) {
    const folder = `${base()}assets/sprites/${area}/`;
    p = fetch(`${folder}pictures.json`).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); }).catch(() => { pictureLists.delete(area); return {}; });
    pictureLists.set(area, p!);
  }
  return p!.then((l) => (l[name] ? `${base()}assets/sprites/${area}/${name}.webp?v=${l[name].hash}` : null));
}

/** Fetch several groups ahead of time. */
export const preload = (area: string, groups: string[]): Promise<void> => Promise.all(groups.map((g) => loadAtlas(area, g))).then(() => undefined);

/** The frame to show `t` seconds into an animation (or the one frame of a still), or null. */
export function frameAt(list: SpriteList, name: string, t: number): SpriteFrame | null {
  const a = list.anims[name];
  if (!a) return list.frames[name] ?? null;
  const i = Math.max(0, Math.floor(t * a.fps + 1e-6));
  return list.frames[a.frames[a.loop ? i % a.frames.length : Math.min(i, a.frames.length - 1)]];
}

/** Draw with the pivot at (x, y). `tile` is how many pixels one unit is on this canvas. */
export function drawSprite(c: CanvasRenderingContext2D, atlas: Atlas, name: string, t: number, x: number, y: number, tile: number, flipX = false, alpha = 1): boolean {
  const f = frameAt(atlas, name, t);
  if (!f) return false;
  const k = tile / TILE_PX, s = atlas.scale;
  const put = (dx: number, dy: number) => c.drawImage(atlas.image, f.x * s, f.y * s, f.w * s, f.h * s, dx, dy, f.w * k, f.h * k);
  if (!flipX && alpha === 1) { put(x - f.ox * k, y - f.oy * k); return true; }
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  if (flipX) c.scale(-1, 1);
  put(-f.ox * k, -f.oy * k);
  c.restore();
  return true;
}

/** The smallest box, measured from the pivot, that holds every frame: so nothing jumps about. */
export function boundsOf(list: SpriteList, name: string, others: string[] = []): { x: number; y: number; w: number; h: number } | null {
  const fs = [name, ...others].flatMap((a) => list.anims[a]?.frames ?? [a]).map((n) => list.frames[n]).filter(Boolean);
  if (!fs.length) return null;
  const x = Math.min(...fs.map((f) => -f.ox)), y = Math.min(...fs.map((f) => -f.oy));
  return { x, y, w: Math.max(...fs.map((f) => f.w - f.ox)) - x, h: Math.max(...fs.map((f) => f.h - f.oy)) - y };
}

// ---------------------------------------------------------------- on a page

export interface SpriteElOptions {
  /** The longest side, in CSS pixels. */
  size: number;
  /** Other animations of the same character this one takes turns with: they all get one size and one place, so nothing jumps. */
  with?: string[];
  /** An SVG (as text) to show if the sprites do not load. */
  fallback?: string;
  /** What a screen reader says. Left out, the picture is decoration. */
  label?: string;
  /** Called once, when an animation that does not repeat has finished. */
  onEnd?: () => void;
}

interface Live { el: HTMLCanvasElement; seen: boolean; wasIn: boolean; t: number; draw(t: number): void; ends: number; onEnd?: () => void }
const live = new Set<Live>();
let raf = 0, last = 0;

const still = (el: Element): boolean => !!el.closest('.calm') || isCalm();

/** One clock for every sprite on the page. It stops when there is nothing to move. */
function tick(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const s of [...live]) {
    if (s.el.isConnected) s.wasIn = true; else { if (s.wasIn) live.delete(s); continue; }
    if (!s.seen) continue;
    // Calm: straight to the end of a one-off, and the first picture of a repeating one
    if (still(s.el)) { if (s.ends < Infinity) s.t = s.ends; else { s.draw(0); continue; } } else s.t += dt;
    s.draw(s.t);
    if (s.t >= s.ends) { live.delete(s); s.onEnd?.(); }
  }
  raf = live.size ? requestAnimationFrame(tick) : 0;
}
function start(s: Live): void {
  live.add(s);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}
const watcher = typeof IntersectionObserver === 'function'
  ? new IntersectionObserver((es) => { for (const e of es) for (const s of live) if (s.el === e.target) s.seen = e.isIntersecting; })
  : null;

/**
 * A sprite as an element for menus, cards and the Homework Hub. It plays by itself, rests
 * when it is off the screen, holds still in calm mode, and goes away with its panel.
 */
export function spriteEl(area: string, group: string, name: string, o: SpriteElOptions): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.className = 'sprite';
  const size = (w: number, h: number) => {
    const k = o.size / Math.max(w, h), dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    el.width = Math.max(1, Math.round(w * k * dpr));
    el.height = Math.max(1, Math.round(h * k * dpr));
    el.style.width = `${Math.round(w * k)}px`;
    el.style.height = `${Math.round(h * k)}px`;
    return k * dpr;
  };
  size(1, 1);
  if (o.label) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', o.label); } else el.setAttribute('aria-hidden', 'true');
  el.dataset.sprite = 'loading';

  void loadAtlas(area, group).then((atlas) => {
    const box = atlas && boundsOf(atlas, name, o.with);
    if (!atlas || !box) { el.dataset.sprite = 'fallback'; if (o.fallback) drawSvg(el, o.fallback); o.onEnd?.(); return; }
    const k = size(box.w, box.h), c = el.getContext('2d');
    let shown: SpriteFrame | null = null;
    const draw = (t: number) => {
      const f = frameAt(atlas, name, t);
      if (!c || !f || f === shown) return;
      shown = f;
      c.clearRect(0, 0, el.width, el.height);
      drawSprite(c, atlas, name, t, -box.x * k, -box.y * k, TILE_PX * k);
    };
    draw(0);
    el.dataset.sprite = 'ready';
    const a = atlas.anims[name];
    if (!a || (a.loop && a.frames.length < 2)) return;
    start({ el, seen: true, wasIn: false, t: 0, draw, ends: a.loop ? Infinity : a.frames.length / a.fps, onEnd: o.onEnd });
    watcher?.observe(el);
  });
  return el;
}

function drawSvg(el: HTMLCanvasElement, svg: string): void {
  const c = el.getContext('2d');
  if (!c) return;
  // An SVG used as a picture must say what it is and how big
  const doc = new DOMParser().parseFromString(svg.trim(), 'text/html').querySelector('svg');
  if (!doc) return;
  doc.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  doc.setAttribute('width', String(el.width));
  doc.setAttribute('height', String(el.height));
  const img = new Image();
  img.onload = () => c.drawImage(img, 0, 0, el.width, el.height);
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(doc))}`;
}
