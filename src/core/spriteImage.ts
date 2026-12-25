/**
 * Blender pictures inside SVG drawings. A drawing says which picture may take its place:
 *
 *   <g data-pic="homework/workshop_wall/bulb_known" data-fit="20 20 30">…the drawing…</g>
 *
 * and `dress(root)` swaps in each picture as it loads, fitted in a square `size` wide with its middle at
 * (x, y). Whatever does not load keeps its drawing.
 */
import { loadAtlas, type Atlas } from './sprites';

interface Cut { href: string; w: number; h: number; ox: number; oy: number }
const kept = new Map<string, Cut>();

/** One frame as a picture an SVG can show. Its size and pivot are in @2x pixels, whichever size was loaded. */
export function cutFrame(key: string, atlas: Atlas, name: string): Cut | null {
  const f = atlas.frames[name], s = atlas.scale, id = `${key}/${name}`;
  if (!f) return null;
  let p = kept.get(id);
  if (!p) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(f.w * s)); c.height = Math.max(1, Math.round(f.h * s));
    c.getContext('2d')?.drawImage(atlas.image, f.x * s, f.y * s, f.w * s, f.h * s, 0, 0, c.width, c.height);
    p = { href: c.toDataURL('image/webp', 0.9), w: f.w, h: f.h, ox: f.ox, oy: f.oy };
    kept.set(id, p);
  }
  return p;
}

export const imageTag = (href: string, x: number, y: number, w: number, h: number): string => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;

/** One frame as an element that fills its box, stretching to it, behind what is already there. The box gets the class `dressed`. */
export async function backing(box: HTMLElement, area: string, group: string, name: string, cls = 'backing'): Promise<void> {
  const atlas = await loadAtlas(area, group), f = atlas?.frames[name], c = document.createElement('canvas');
  if (!atlas || !f) return;
  const s = atlas.scale;
  c.className = cls; c.setAttribute('aria-hidden', 'true');
  c.width = Math.round(f.w * s); c.height = Math.round(f.h * s);
  c.getContext('2d')?.drawImage(atlas.image, f.x * s, f.y * s, f.w * s, f.h * s, 0, 0, c.width, c.height);
  box.prepend(c);
  box.classList.add('dressed');
}

/**
 * Pictures of one group for things made in a hurry (confetti, sparkles): ask by name and get an address, or
 * nothing while they are still on their way. The first ask fetches them.
 */
export function soon(area: string, group: string): (name: string) => string | undefined {
  let atlas: Atlas | null = null, asked = false;
  return (name) => {
    if (!asked) { asked = true; void loadAtlas(area, group).then((a) => { atlas = a; asked = !!a; }); }
    return (atlas && cutFrame(`${area}/${group}`, atlas, name)?.href) ?? undefined;
  };
}

/** Lets a picture take the place of an icon already on the page. */
export function dressIcon<E extends Element>(icon: E, pic: string, size = 62): E {
  if (icon.namespaceURI?.endsWith('svg')) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.dataset.pic = pic; g.dataset.fit = `32 32 ${size}`;
    g.append(...icon.childNodes); icon.append(g);
    void dress(icon);
  }
  return icon;
}

/** Marks a drawing that a picture can replace. `pic` is area/group/frame. With `foot`, (x, y) is the middle of its bottom edge, so things of different heights stand level. */
export const picture = (pic: string, x: number, y: number, size: number, drawing: string, foot = false): string => `<g data-pic="${pic}" data-fit="${x} ${y} ${size}${foot ? ' 1' : ''}">${drawing}</g>`;

/** Swaps in the pictures for every marked drawing inside `root`. */
export async function dress(root: Element): Promise<void> {
  const all = [...root.querySelectorAll<SVGGElement>('[data-pic]')], groups = new Map<string, SVGGElement[]>();
  for (const g of all) { const key = g.dataset.pic!.split('/').slice(0, 2).join('/'); groups.set(key, [...(groups.get(key) ?? []), g]); }
  await Promise.all([...groups].map(async ([key, gs]) => {
    const [area, group] = key.split('/'), atlas = await loadAtlas(area, group);
    if (atlas) for (const g of gs) {
      if (!g.dataset.pic) continue; // done already, by another call that was waiting too
      const p = cutFrame(key, atlas, g.dataset.pic!.slice(key.length + 1)), [x, y, size, foot] = g.dataset.fit!.split(' ').map(Number);
      if (!p) continue;
      const k = size / Math.max(p.w, p.h);
      g.innerHTML = imageTag(p.href, x - (p.w * k) / 2, y - (p.h * k) / (foot ? 1 : 2), p.w * k, p.h * k);
      g.removeAttribute('data-pic');
    }
  }));
}
