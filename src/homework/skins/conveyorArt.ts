/**
 * The conveyor's Blender pictures (art/blender/homework/sprites/workshop_skin.py) as pieces of its SVG scene.
 * Null if they do not load: the scene keeps its drawings.
 */
import { cutFrame, imageTag } from '../../core/spriteImage';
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

const image = (group: string, atlas: Atlas, name: string, x: number, y: number, k: number): string => {
  const p = cutFrame(`homework/${group}`, atlas, name);
  return p ? imageTag(p.href, x - p.ox * k, y - p.oy * k, p.w * k, p.h * k) : '';
};

/** `place`: the workshop machine the round is at. Without one (fact practice) it is the Fact Factory's stamper. */
export async function skinArt(place?: string): Promise<SkinArt | null> {
  const [kit, rest, work] = await Promise.all([loadAtlas('homework', 'workshop_skin'), place ? loadAtlas('homework', 'workshop_machines') : null, place ? loadAtlas('homework', 'workshop_machines_work') : null]);
  if (!kit?.frames.skin_board || (place && !rest?.frames[`${place}_open`])) return null;
  return {
    put: (name, x, y, k = 1) => image('workshop_skin', kit, `skin_${name}`, x, y, k / PX),
    machine: (x, y) => {
      if (place && rest) return [image('workshop_machines', rest, `${place}_open`, x, y, MACHINE), ...(work?.anims[`${place}_work`]?.frames ?? []).map((f) => image('workshop_machines_work', work!, f, x, y, MACHINE))];
      const frames = kit.anims.stamper_work.frames.map((f) => image('workshop_skin', kit, f, x, y, MACHINE));
      return [frames[0], ...frames];
    },
  };
}
