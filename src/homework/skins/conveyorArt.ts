/**
 * The conveyor's Blender pictures (art/blender/homework/sprites/workshop_skin.py) as pieces of its SVG scene.
 * Null if they do not load: the scene keeps its drawings.
 */
import { loadAtlas, type Atlas } from '../../core/sprites';

/** The scene is 800 wide and its board is 1600 pixels, so one of the scene's units is two. */
const PX = 2;
/** Machines are made in a frame of their own, 292 wide, and stand 148 wide here. */
const MACHINE = 148 / 292;

export interface SkinArt {
  /** A picture with its middle at (x, y), at its own size or `k` times it. */
  put(name: string, x: number, y: number, k?: number): string;
  /** The machine standing at (x, y): how it rests, then its frames at work. */
  machine(x: number, y: number): string[];
}

const kept = new Map<string, { href: string; w: number; h: number; ox: number; oy: number }>();
function cut(atlas: Atlas, name: string) {
  const f = atlas.frames[name], s = atlas.scale;
  if (!f) return null;
  let p = kept.get(name);
  if (!p) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(f.w * s)); c.height = Math.max(1, Math.round(f.h * s));
    c.getContext('2d')?.drawImage(atlas.image, f.x * s, f.y * s, f.w * s, f.h * s, 0, 0, c.width, c.height);
    p = { href: c.toDataURL('image/webp', 0.9), w: f.w, h: f.h, ox: f.ox, oy: f.oy };
    kept.set(name, p);
  }
  return p;
}
const image = (atlas: Atlas, name: string, x: number, y: number, k: number): string => {
  const p = cut(atlas, name);
  return p ? `<image href="${p.href}" x="${x - p.ox * k}" y="${y - p.oy * k}" width="${p.w * k}" height="${p.h * k}"/>` : '';
};

/** `place`: the workshop machine the round is at. Without one (fact practice) it is the Fact Factory's stamper. */
export async function skinArt(place?: string): Promise<SkinArt | null> {
  const [kit, rest, work] = await Promise.all([loadAtlas('homework', 'workshop_skin'), place ? loadAtlas('homework', 'workshop_machines') : null, place ? loadAtlas('homework', 'workshop_machines_work') : null]);
  if (!kit?.frames.skin_board || (place && !rest?.frames[`${place}_open`])) return null;
  return {
    put: (name, x, y, k = 1) => image(kit, `skin_${name}`, x, y, k / PX),
    machine: (x, y) => {
      if (place && rest) return [image(rest, `${place}_open`, x, y, MACHINE), ...(work?.anims[`${place}_work`]?.frames ?? []).map((f) => image(work!, f, x, y, MACHINE))];
      const frames = kit.anims.stamper_work.frames.map((f) => image(kit, f, x, y, MACHINE));
      return [frames[0], ...frames];
    },
  };
}
