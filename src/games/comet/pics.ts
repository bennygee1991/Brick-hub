/**
 * The little pictures on Comet's cards and in its speech bubbles, taken of the same Blender toys that fly in the
 * game (art/blender/comet/sprites/pics.py). Until they are in, or without them, the drawn ones stay.
 */
import { loadAtlas } from '../../core/sprites';
import { CARGO_ICONS, moneyPictures } from './cargo';
import type { CargoKind } from './economy/rules';
import { FACES, PARCEL_ICONS } from './hud';
import type { ParcelKind, PlanetId } from './jobs';

/** Pictures of the three home worlds, once they are in. */
export const WORLD_PICS: Partial<Record<PlanetId, string>> = {};

const FACE = ['nova', 'gran', 'glint', 'magpie', 'zipzap', 'owl', 'penguin', 'whale', 'bus'];

/** One frame of the atlas, wrapped as a drawing so every place that takes an icon can take it. */
function cut(img: CanvasImageSource, f: { x: number; y: number; w: number; h: number }, k: number): string | null {
  const side = Math.max(f.w, f.h) * k, c = document.createElement('canvas');
  c.width = c.height = Math.round(side);
  const x = c.getContext('2d');
  if (!x) return null;
  x.drawImage(img, f.x * k, f.y * k, f.w * k, f.h * k, (side - f.w * k) / 2, (side - f.h * k) / 2, f.w * k, f.h * k);
  return `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><image href="${c.toDataURL('image/webp', 0.9)}" width="64" height="64"/></svg>`;
}

let asked: Promise<void> | null = null;
export function loadPics(): Promise<void> {
  return asked ??= loadAtlas('comet', 'pics').then((a) => {
    if (!a) { asked = null; return; }
    const pic = (n: string) => { const f = a.frames[`${n}_pic`]; return f ? cut(a.image, f, a.scale) : null; };
    for (const n of FACE) { const p = pic(n); if (p) FACES[n] = p; }
    for (const k of Object.keys(PARCEL_ICONS) as (keyof typeof PARCEL_ICONS)[]) { const p = pic(k in { bus: 1, magpie: 1, nest: 1 } ? k : `parcel_${k as ParcelKind}`); if (p) PARCEL_ICONS[k] = p; }
    for (const k of Object.keys(CARGO_ICONS) as CargoKind[]) { const p = pic(`crate_${k}`); if (p) CARGO_ICONS[k] = p; }
    moneyPictures(pic('token'), pic('stamp'));
    for (const id of ['jellybean', 'hootle', 'fizz'] as PlanetId[]) { const p = pic(`world_${id}`); if (p) WORLD_PICS[id] = p; }
  });
}
