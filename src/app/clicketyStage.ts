/**
 * The grown-ups' page: each child's driving stage in Clickety Junction, and
 * the only place it can be changed. Also shows the names on their engines.
 */
import { PAL } from '../core/palette';
import { commit } from '../core/state';
import type { Profile } from '../core/types';
import { PLATE_NAMES } from '../games/clickety-junction/core/names';
import { nextStage, prevStage, type CjProgress } from '../games/clickety-junction/core/progress';
import { avatarIcon } from '../ui/avatarIcon';
import { button, h, htmlEl } from '../ui/dom';

const S = (b: string) => `<svg viewBox="0 0 76 44" width="76" height="44" aria-hidden="true">${b}</svg>`;
const LEVER = `<rect x="6" y="2" width="16" height="40" rx="5" fill="${PAL.silver}"/><rect x="4" y="14" width="20" height="9" rx="4" fill="${PAL.leaf}"/>`;
const STAGES: Record<number, { name: string; pic: string }> = {
  1: { name: '1: Go and Stop', pic: S(`<circle cx="20" cy="22" r="17" fill="${PAL.leaf}"/><path d="M15 13l14 9-14 9z" fill="${PAL.white}"/><circle cx="57" cy="22" r="17" fill="${PAL.red}"/><rect x="50" y="15" width="14" height="14" rx="2" fill="${PAL.white}"/>`) },
  2: { name: '2: Lever', pic: S(`${LEVER}<circle cx="50" cy="22" r="17" fill="${PAL.red}"/><rect x="43" y="15" width="14" height="14" rx="2" fill="${PAL.white}"/>`) },
  3: { name: '3: Full cab', pic: S(`${LEVER}<circle cx="38" cy="13" r="9" fill="${PAL.red}"/><circle cx="60" cy="13" r="9" fill="${PAL.blue}"/><circle cx="38" cy="33" r="9" fill="${PAL.orange}"/><circle cx="60" cy="33" r="9" fill="${PAL.purple}"/>`) },
};

/** One row for each child who has played. Null when nobody has. */
export function clicketyRows(players: Profile[]): HTMLElement | null {
  const box = h('div', { class: 'cj-stages' });
  const draw = () => {
    const rows = players.flatMap((p) => {
      const g = p.games.clickety as CjProgress | undefined;
      if (!g || typeof g.stage !== 'number') return [];
      const change = (fn: (x: CjProgress) => boolean) => () => { if (fn(g)) { commit(); draw(); } };
      const names = Object.values(g.looks ?? {}).map((l) => l.name).filter((n): n is string => !!n && !(PLATE_NAMES as readonly string[]).includes(n));
      const face = htmlEl(avatarIcon(p.animal, p.colour)); face.style.width = '44px'; face.style.height = '44px';
      const up = button({ label: 'Move up', aria: `Move ${p.name} up a stage`, colour: g.stageReady ? 'green' : 'grey', onClick: change(nextStage) });
      up.disabled = !g.stageReady || g.stage >= 3;
      const down = button({ label: 'Move down', aria: `Move ${p.name} down a stage`, colour: 'white', onClick: change(prevStage) });
      down.disabled = g.stage <= 1;
      return [h('div', { class: 'setting', 'data-stage': String(g.stage) },
        h('span', { style: 'display:flex;align-items:center;gap:10px' }, face, p.name, htmlEl(STAGES[g.stage].pic), h('span', {}, STAGES[g.stage].name),
          g.stageReady && g.stage < 3 ? h('span', { class: 'cj-ready', style: `background:${PAL.yellow};color:${PAL.ink};border-radius:12px;padding:3px 10px;font-weight:700` }, 'Ready to move up') : null),
        names.length ? h('span', { class: 'cj-names' }, `Engine names: ${names.join(', ')}`) : null,
        h('span', { class: 'seg' }, down, up))];
    });
    box.replaceChildren(...rows);
    return rows.length;
  };
  return draw() ? box : null;
}
