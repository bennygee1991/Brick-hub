/** Captain Nova and Beep as moving pictures (worlds/actors.ts). The drawings in art.ts stand in if they do not load. */
import { sfx, tune } from '../../core/audio';
import { drawSprite, loadAtlas, TILE_PX } from '../../core/sprites';
import { sillyWhenIdle, tickle, type Moment } from '../workshop/silly';
import { makeActor, type ActorOptions, type CastMember } from '../worlds/actors';
import type { Actor } from '../worlds/world';
import { BEEP, NOVA } from './art';

export const CREW = {
  nova: { area: 'rocket', group: 'nova', cls: 'nr-nova tw-actor nova', w: 256, h: 261, x: 128, y: 245, more: true, svg: NOVA },
  beep: { area: 'rocket', group: 'beep', cls: 'nr-beep tw-actor beep', w: 224, h: 264, x: 112, y: 243, more: true, svg: BEEP },
} satisfies Record<string, CastMember>;
export type CrewName = keyof typeof CREW;
export const crew = (who: CrewName, o: ActorOptions = {}): Actor => makeActor(who, CREW[who], o);

const later = (ms: number, fn: () => void) => { window.setTimeout(fn, ms); };
const notes = (n: number[], step: number) => tune(n, { step, type: 'sine', volume: 0.05 });
/** Beep's silly moments. */
const MOMENTS: Moment[] = [
  { act: 'pom_propeller', sound: () => notes([0, 4, 7, 12, 16, 19, 16, 12, 7, 0], 0.13) },
  { act: 'sneeze_star', sound: () => later(480, () => sfx('pop')) },
  { act: 'hiccup', sound: () => sfx('pop') },
  { act: 'scratch_head', sound: () => {} },
  { act: 'sleep', sound: () => {} },
];
export const BEEP_ACTS = MOMENTS.map((m) => m.act);
export function mapBeep(o: ActorOptions, onMap: boolean): Actor {
  const b = crew('beep', o);
  tickle(b, MOMENTS);
  if (onMap) sillyWhenIdle(b, MOMENTS);
  return b;
}

/** One still picture as a data address, for a scene drawn on a canvas. Null if the pictures did not load. */
export async function crewPicture(who: CrewName, frame: string): Promise<{ href: string; w: number; h: number } | null> {
  const me = CREW[who], atlas = await loadAtlas(me.area, me.group), c = document.createElement('canvas');
  c.width = me.w; c.height = me.h;
  const g = atlas && c.getContext('2d');
  if (!g || !drawSprite(g, atlas, frame, 0, me.x, me.y, TILE_PX)) return null;
  return { href: c.toDataURL(), w: me.w, h: me.h };
}
