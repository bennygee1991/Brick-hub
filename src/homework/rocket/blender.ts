/**
 * Number Rocket's Blender pictures (art/blender/rocket/sprites/), each laid over the drawing it takes the place of.
 * The drawing stays until its picture is in, or for good if it never is. `watchRocket` swaps them.
 */
import { dressed, layered } from '../spell/sprites';

export { watch as watchRocket } from '../spell/sprites';

/** A planet's ball is 1 round in Blender, at 110 dots; its drawing is 44 round with its middle at (60, 60). */
export const planetPic = (id: string, asleep: boolean, drawing: string): string => layered('rocket/planets', `p_${id}${asleep ? ':asleep' : ''}`, 60, 60, 0.4, drawing);
export const friendPic = (id: string, drawing: string): string => layered('rocket/friends', `f_${id}`, 60, 60, 50 / 110, drawing);
/** The rocket's body, its flame, or a part: mended, or a paper template. All are taken by one camera, looking at (80, 103). */
export const shipPic = (part: string, mended: boolean, drawing: string): string => layered('rocket/ship', `${mended ? 'part' : 'paper'}_${part}`, 80, 103, 50 * (3.4 / 480), drawing);
/** The rocket's flame alone. (x, y) is the middle of the rocket, `k` how big the rocket is beside its drawing. */
export const flamePic = (x: number, y: number, k: number, drawing: string): string => layered('rocket/ship', 'part_flame', x, y, k * 50 * (3.4 / 480), drawing);

/** All of it but the bits that stick out, for something small. */
export const wholePic = (x: number, y: number, k: number, drawing: string): string => layered('rocket/ship', ['flame', 'fins', 'boosters', 'engine', 'base', 'nose', 'window', 'seats'].map((p) => `part_${p}`).join(' '), x, y, k * 50 * (3.4 / 480), drawing);

/** How many dots 1 is, for each thing in the sky (rocket_sky.py). */
const DOTS = { star: 320 / 2.2, small: 30, moon: 260 / 2.2, cloud_1: 460 / 3, cloud_2: 320 / 2.4, bar: 1400 / 12.2, pad: 150, can: 260 / 2.4, gauge: 200, ring: 400 / 2.7, shine: 400 / 2.7, went: 400 / 2.7, land: 1800 / 9.2, streamer_1: 62.5, streamer_2: 62.5, streamer_3: 62.5, streamer_4: 62.5 } as const;
export type SkyThing = keyof typeof DOTS;
/** Something from the sky, standing at (x, y), with 1 of Blender's shown as `size` of the drawing's. */
export const skyPic = (name: SkyThing, x: number, y: number, size: number, drawing: string): string => layered('rocket/sky', `s_${name}`, x, y, size / DOTS[name], drawing);

/** A drawing for a canvas: at once as it is, and then again with the pictures in, as plain dots so that it is quick to draw. */
export function canvasPic(svg: string, w: number, h: number): HTMLImageElement {
  const im = new Image(), url = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.replace(/^\s*<svg /, `<svg width="${w}" height="${h}" `))}`;
  im.src = url(svg);
  if (svg.includes('data-ww')) void dressed(svg).then((s) => {
    if (!s) return;
    const full = new Image();
    full.onload = () => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d')?.drawImage(full, 0, 0, w, h);
      try { im.src = c.toDataURL('image/webp', 0.92); } catch { im.src = full.src; }
      im.dataset.made = '1';
    };
    full.src = url(s);
  });
  return im;
}
/** Whether its Blender picture is in, and ready to draw. */
export const isMade = (im: HTMLImageElement): boolean => !!im.dataset.made && im.complete && im.naturalWidth > 0;
