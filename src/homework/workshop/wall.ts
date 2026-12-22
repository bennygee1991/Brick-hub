/**
 * The Light-up Wall: a row of round bulbs for every times table, one bulb for
 * each fact. A known fact glows, one being practised is a soft orange, and a
 * new one is cream. Tap a row to light it up. No numbers about how it's going:
 * those are for grown-ups.
 */
import { sfx, tune } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { PAL } from '../../core/palette';
import { dress, picture } from '../../core/spriteImage';
import { progressFor, settingsFor, touchProgress, type Child } from '../../family/family';
import { h, htmlEl } from '../../ui/dom';
import { fanfare } from '../celebrate';
import { smallStars } from '../stars';
import { award, showStickers } from '../stickers';
import { TABLE_PICS } from '../tablePics';
import { actor } from './actors';
import { COG } from './art';
import { rowLit, rowStates, shownTables, starsOfTable, suggestTable, upToOf, type FactState } from './facts';
import { robotFace, robotName, robotParts } from './robot';
import { tickle } from './silly';
import { robotFigure } from './robotArt';
import { tableSticker, WALL_STICKER } from './stickers';
import { trackOf } from '../worlds/world';

export const BULB_ICON = `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g stroke="${PAL.orange}" stroke-width="4" stroke-linecap="round"><path d="M32 3v5M8 27H3M61 27h-5M13 9l4 4M51 9l-4 4"/></g><path d="M32 13a17 17 0 0 0-9 31v5h18v-5a17 17 0 0 0-9-31z" fill="${PAL.butter}" stroke="${PAL.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M25 55h14" stroke="${PAL.ink}" stroke-width="5" stroke-linecap="round"/></svg>`;

const made = (state: FactState, x: number, drawing: string) => picture(`homework/workshop_wall/bulb_${state}`, x, 20, 32, drawing);
const BULB: Record<FactState, (x: number) => string> = {
  known: (x) => `<circle cx="${x}" cy="20" r="19" fill="${PAL.yellow}" opacity=".35"/>${made('known', x, `<circle cx="${x}" cy="20" r="14" fill="${PAL.butter}" stroke="${PAL.orange}" stroke-width="3"/>`)}`,
  practising: (x) => made('practising', x, `<circle cx="${x}" cy="20" r="14" fill="${PAL.orange}" fill-opacity=".4" stroke="${PAL.ink}" stroke-width="2.5"/>`),
  new: (x) => made('new', x, `<circle cx="${x}" cy="20" r="14" fill="${PAL.cream}" stroke="${PAL.ink}" stroke-width="2.5"/>`),
};
const bulbs = (states: FactState[]) => `<svg class="tw-bulbs" viewBox="0 0 ${states.length * 40} 40" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${states.map((s, i) => `<g class="bulb ${s}" style="--i:${i}">${BULB[s](20 + i * 40)}</g>`).join('')}</svg>`;

export interface WallOpts { child: Child; young: boolean; picked: Set<number>; box: HTMLElement; say(text: string): void; tap(t: number): void }

/** The wall as it is now, with an arrow at the row to do next. */
export function drawWall(o: WallOpts): HTMLElement {
  const c = o.child, p = progressFor(c.key), upTo = upToOf(c), school = settingsFor(c.key).schoolTables, next = suggestTable(c);
  const full = shownTables(c).every((t) => rowLit(p, t, upTo));
  const wall = h('div', { class: 'tw-wall', role: 'group', 'aria-label': 'The Light-up Wall' });
  for (const t of shownTables(c)) {
    const states = rowStates(p, t, upTo), on = states.filter((s) => s === 'known').length, stars = starsOfTable(p, t);
    const row = h('button', { class: `tw-lights${o.picked.has(t) ? ' on' : ''}${school.includes(t) ? ' school' : ''}`, type: 'button', 'data-t': String(t), 'aria-pressed': String(o.picked.has(t)), 'aria-label': `The ${t} times table${school.includes(t) ? ', doing this at school' : ''}. ${on} of ${upTo} lights on, ${stars ? `${stars} star${stars === 1 ? '' : 's'}` : 'no stars yet'}` },
      h('span', { class: 'tw-row-pic', html: TABLE_PICS[t] }), h('b', {}, String(t)), htmlEl(bulbs(states)), smallStars(stars),
      t === next && !full ? h('span', { class: 'tw-arrow', html: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M38 14H20V4L3 20l17 16V26h18z" fill="${PAL.green}" stroke="${PAL.ink}" stroke-width="3" stroke-linejoin="round"/></svg>` }) : null);
    row.addEventListener('click', () => { sfx('tap'); o.tap(t); });
    wall.append(row);
  }
  void dress(wall);
  return wall;
}

/** Tilly and Cog beside the wall, with what she says. */
export function wallGuide(): { el: HTMLElement; tell(words: string): void; cheer(): void } {
  const tilly = actor('tilly', { voice: true }), cog = actor('cog'), bubble = h('div', { class: 'nr-bubble', 'aria-live': 'polite' });
  tickle(cog);
  return { el: h('div', { class: 'nr-crew small tw-wall-crew' }, tilly.el, cog.el, bubble), tell(words) { bubble.textContent = words; }, cheer() { tilly.act('cheer'); cog.act('cheer'); } };
}

/**
 * Celebrates each row the first time it is all lit, and the whole wall the
 * first time that is. What has been celebrated is kept for good, so a bulb that
 * needs more practice later never makes it happen twice. Returns what to say,
 * or null if there's nothing new.
 */
export function celebrateWall(o: Pick<WallOpts, 'child' | 'box'>, wall: HTMLElement): string | null {
  const c = o.child, p = progressFor(c.key), upTo = upToOf(c), rows = shownTables(c), seen = (p.trophies ??= {});
  const lit = rows.filter((t) => rowLit(p, t, upTo)), fresh = lit.filter((t) => !seen[`wall:${t}`]);
  const all = rows.length > 0 && lit.length === rows.length && !seen['wall:all'];
  if (!fresh.length && !all) return null;
  for (const t of fresh) {
    seen[`wall:${t}`] = 'celebrated';
    const s = tableSticker(t);
    award(c, s.id, { art: s.art, kind: 'special' });
    wall.querySelector(`[data-t="${t}"]`)?.classList.add('wave');
  }
  if (all) { seen['wall:all'] = 'celebrated'; award(c, WALL_STICKER.id, { art: WALL_STICKER.art, kind: 'special' }); }
  touchProgress(c.key);
  fanfare('part');
  window.setTimeout(() => showStickers(o.box, c), all ? 5200 : 1800);
  if (!all) return fresh.length === 1 ? `You lit up the whole ${fresh[0]} times table!` : `You lit up ${fresh.length} whole rows!`;
  // Every bulb: a light show, with their own robot dancing in front
  const parts = robotParts(c, trackOf(c.yearGroup)), bot = parts.has('body') ? robotFigure({ parts, face: robotFace(robotName(c)) }) : null;
  const dancer = h('div', { class: `tw-dancer${isCalm() ? ' calm' : ''}`, 'aria-hidden': 'true' }, bot?.el ?? htmlEl(COG));
  bot?.act('dance_2', Infinity);
  wall.classList.add('show');
  o.box.append(dancer);
  tune([0, 4, 7, 12, 7, 12, 16, 19], { step: 0.22, volume: 0.08 });
  window.setTimeout(() => { dancer.remove(); wall.classList.remove('show'); }, 5000);
  return `The whole wall is lit! ${robotName(c) ?? 'Everyone'} is dancing for you!`;
}
