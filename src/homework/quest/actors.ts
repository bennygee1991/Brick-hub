/**
 * Rowan, Fidget and the friends as moving pictures (worlds/actors.ts). The drawings in art.ts and friends.ts
 * stand in if the pictures do not load, and for the friends who have no pictures yet.
 */
import { sfx, tune } from '../../core/audio';
import { htmlEl } from '../../ui/dom';
import { play } from '../skins/skin';
import { sillyWhenIdle, tickle, type Moment } from '../workshop/silly';
import { makeActor, type ActorOptions, type CastMember } from '../worlds/actors';
import type { Actor } from '../worlds/world';
import { FIDGET, ROWAN } from './art';
import { friendSvg, type FriendId } from './friends';

/** `px`: how wide one picture is. */
const friend = (id: FriendId, px: number): CastMember => ({ group: `quest_${id}`, cls: `tw-actor mq-friend ${id}`, w: px, h: Math.round((px * 2) / 1.94), x: px / 2, y: (px * 1.82) / 1.94, svg: friendSvg(id) });
const CAST = {
  rowan: { group: 'quest_rowan', cls: 'nr-nova tw-actor rowan', w: 256, h: 300, x: 128, y: 284, more: true, svg: ROWAN },
  fidget: { group: 'quest_fidget', cls: 'nr-beep tw-actor fidget', w: 224, h: 253, x: 107.5, y: 230, more: true, svg: FIDGET, instead: { count_point: 'hop' } },
  bustle: friend('bustle', 320),
  tock: friend('tock', 208),
} satisfies Record<string, CastMember>;
export type QuestActor = keyof typeof CAST;

export const questActor = (who: QuestActor, o: ActorOptions = {}): Actor => makeActor(who, CAST[who], o);

/** A friend, moving if they have been made. `act('react')` is a happy hop for all of them. */
export function friendActor(id: FriendId, o: ActorOptions = {}): Actor {
  if (id === 'bustle' || id === 'tock') return questActor(id, o);
  const el = htmlEl(friendSvg(id));
  return { el, act(name) { if (name === 'react') play(el, [0, -16, 0, -10, 0].map((y) => ({ transform: `translateY(${y}px)` })), 800); } };
}

const later = (ms: number, fn: () => void) => { window.setTimeout(fn, ms); };
const notes = (n: number[], step: number) => tune(n, { step, type: 'sine', volume: 0.05 });
/** Fidget cannot keep still for long. */
const MOMENTS: Moment[] = [
  { act: 'sneeze_leaf', sound: () => later(550, () => sfx('pop')) },
  { act: 'butterfly_chase', sound: () => notes([12, 16, 19, 16, 12, 7], 0.16) },
  { act: 'scratch', sound: () => {} },
  { act: 'tail_chase', sound: () => notes([0, 4, 7, 12, 7, 4, 0], 0.13) },
  { act: 'sniff', sound: () => {} },
  { act: 'sleep', sound: () => {} },
];
export function mapFidget(voice: boolean): Actor {
  const f = questActor('fidget', { voice });
  tickle(f, MOMENTS); sillyWhenIdle(f, MOMENTS);
  return f;
}
export const FIDGET_ACTS = MOMENTS.map((m) => m.act);
