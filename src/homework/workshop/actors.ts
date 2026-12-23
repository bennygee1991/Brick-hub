/** Tilly and Cog as moving pictures (worlds/actors.ts). The drawings in art.ts stand in if they do not load. */
import { drawSprite, loadAtlas, TILE_PX } from '../../core/sprites';
import { makeActor, type ActorOptions } from '../worlds/actors';
import type { Actor } from '../worlds/world';
import { COG, TILLY } from './art';

const CAST = {
  tilly: { group: 'workshop_tilly', cls: 'nr-nova tw-actor tilly', w: 256, h: 276, x: 128, y: 259, more: true, svg: TILLY },
  cog: { group: 'workshop_cog', cls: 'nr-beep tw-actor cog', w: 224, h: 280, x: 112, y: 258, more: true, svg: COG },
} as const;
export type ActorName = keyof typeof CAST;

export const actor = (who: ActorName, o: ActorOptions = {}): Actor => makeActor(who, CAST[who], o);

/** One still picture as a data address, to put inside a scene drawn as SVG. Null if the pictures did not load. */
export async function actorPicture(who: ActorName, frame: string): Promise<{ href: string; w: number; h: number } | null> {
  const me = CAST[who], atlas = await loadAtlas('homework', me.group);
  const c = document.createElement('canvas');
  c.width = me.w; c.height = me.h;
  const g = atlas && c.getContext('2d');
  if (!g || !drawSprite(g, atlas, frame, 0, me.x, me.y, TILE_PX)) return null;
  return { href: c.toDataURL(), w: me.w, h: me.h };
}
