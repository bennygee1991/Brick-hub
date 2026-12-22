/** Ready-made portraits of the Cup Week friends (public/assets/sprites/turbo/portrait_*): talking, or happy. Someone without one is drawn by race/thumbs.ts. */
import { loadAtlas, type Atlas } from '../../../core/sprites';
import { CAST, type CastId } from './cast';

const WITH: CastId[] = ['hattie', 'dot', 'nibbles', 'crumb', 'sprinkles'];
const got = new Map<CastId, Atlas>(), pics = new Map<string, string>();

export async function loadPortraits(): Promise<void> {
  if (typeof location !== 'undefined' && /[?&]nomodels\b/.test(location.search)) return;
  await Promise.all(WITH.map(async (id) => { const a = got.get(id) ?? await loadAtlas('turbo', `portrait_${id}`); if (a) got.set(id, a); }));
}

/** Their picture on their own colour, or null if there is none (yet). */
export function portrait(id: CastId, mood: 'talk' | 'happy' = 'talk'): string | null {
  const a = got.get(id), f = a?.frames[`${id}_${mood}`];
  if (!a || !f) return null;
  const key = `${id}|${mood}`;
  let url = pics.get(key);
  if (!url) {
    const cv = document.createElement('canvas'), S = cv.width = cv.height = 256, c = cv.getContext('2d');
    if (!c) return null;
    c.fillStyle = CAST[id].bg; c.fillRect(0, 0, S, S);
    // Standing on the bottom edge, as big as fits
    const k = Math.min((S * 0.98) / f.w, (S * 0.94) / f.h), s = a.scale;
    c.imageSmoothingQuality = 'high';
    c.drawImage(a.image, f.x * s, f.y * s, f.w * s, f.h * s, (S - f.w * k) / 2, S - f.h * k, f.w * k, f.h * k);
    url = cv.toDataURL('image/png');
    pics.set(key, url);
  }
  return url;
}
