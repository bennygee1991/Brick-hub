/** The three badges on the results card: ones just won stamp in, the rest wait in silver. */
import { fmtClock } from '../../core/timing';
import { h } from '../../ui/dom';
import { BADGES, badgeIcon } from './hud';
import type { LevelDef } from './levels';
import type { Badge } from './progress';

export function badgeRow(lv: LevelDef, won: Badge[], fresh: Badge[], had: Partial<Record<Badge, boolean>>, easy: boolean): HTMLElement {
  let n = 0;
  return h('div', { class: 'bt-badges' }, ...BADGES.map(([k, label]) => {
    const on = won.includes(k) || !!had[k], isNew = fresh.includes(k);
    const words = on ? label : k === 'nobump' && easy ? 'Try on Normal' : k === 'speedy' && lv.pipTime ? `Beat ${fmtClock(lv.pipTime).replace(/\.0$/, '')}` : label;
    const b = h('div', { class: `bt-badge${on ? ' on' : ''}${isNew ? ' new' : ''}`, 'aria-label': `${label}${on ? '' : ' (not yet)'}` }, h('span', { html: badgeIcon(k, on) }), h('small', {}, words));
    if (isNew) b.style.animationDelay = `${0.9 + n++ * 0.35}s`;
    return b;
  }));
}
