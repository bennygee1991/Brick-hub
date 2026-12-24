/** A place's three stamps in a row: bronze ink, silver ink, gold sticker. Ones not won yet are dashed rings, never padlocks. */
import type { Child } from '../../family/family';
import { h } from '../../ui/dom';
import * as A from './art';
import { STAMPS, hasStamp, type StampKind } from './save';
import type { Place } from './words';

const INK: Record<StampKind, string> = { bronze: '#D9774B', silver: '#94A3B8', gold: '#F5A524' };

export function stampRow(c: Child, place: Place, o: { big?: boolean; fresh?: StampKind | null } = {}): HTMLElement {
  const got = STAMPS.filter((k) => hasStamp(c, place.id, k));
  return h('span', { class: `ft-circles${o.big ? ' big' : ''}`, role: 'img', 'aria-label': got.length ? `Stamps: ${got.join(', ')}` : 'No stamps yet' },
    ...STAMPS.map((k) => h('span', { class: `ft-circle ${k}${got.includes(k) ? ' got' : ''}${o.fresh === k ? ' new' : ''}`, html: got.includes(k) ? A.stampSvg(place.sign, INK[k], k === 'gold') : A.ringSvg(INK[k]) })));
}
