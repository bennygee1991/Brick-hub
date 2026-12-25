/**
 * Grown-ups: what a child is learning at every planet, machine and place in the
 * three maths worlds. The goals in plain words, how far the child has got, the
 * stickers they have, and where the skills sit in the curriculum. No grades.
 */
import { CURRICULUM, YEAR_NAMES, type Year } from '../homework/curriculum';
import { QUEST } from '../homework/quest/world';
import { ROCKET } from '../homework/rocket/world';
import { smallStars } from '../homework/stars';
import { WORKSHOP } from '../homework/workshop/world';
import { partName, sideOf, stationsFor, trackOf, type Mission, type Station, type StationRecord, type WorldConfig } from '../homework/worlds/world';
import { h } from '../ui/dom';
import { progressFor, type Child } from './family';

export const GOAL_WORLDS = [ROCKET, WORKSHOP, QUEST] as unknown as WorldConfig<Station>[];
const MISSIONS: [Mission, string][] = [['together', 'Together'], ['own', 'On my own'], ['extra', 'Extra']];

export interface StationGoals {
  id: string; name: string; goals: string[]; links: string[];
  watched: boolean; missions: { name: string; stars: number }[];
  won: string | null; stickers: number;
}
/** Every station a child can visit in one world, with its goals and what they have done there. */
export function goalsFor(c: Child, cfg: WorldConfig<Station>): StationGoals[] {
  const track = trackOf(c.yearGroup), p = progressFor(c.key);
  const done = ((p as unknown as Record<string, Record<string, StationRecord> | undefined>)[cfg.id]) ?? {};
  return stationsFor(cfg, track).map((s) => {
    const side = sideOf(s, track), r = done[`${track}:${s.id}`] ?? {};
    const links = new Map<Year, string[]>();
    for (const id of new Set([...side.skills, ...side.extra])) {
      const tag = CURRICULUM[id];
      if (tag && !links.get(tag.year)?.includes(tag.statement)) links.set(tag.year, [...(links.get(tag.year) ?? []), tag.statement]);
    }
    return {
      id: s.id, name: s.name, goals: side.goals,
      links: [...links].map(([y, all]) => `${YEAR_NAMES[y]}: ${all.join('; ')}`),
      watched: !!r.watched, missions: MISSIONS.map(([k, name]) => ({ name: k === 'extra' ? cfg.extra?.name ?? name : name, stars: r.stars?.[k] ?? 0 })),
      won: r.part ? partName(cfg, c, s) : null,
      stickers: Object.keys(p.stickers ?? {}).filter((id) => id.startsWith(`${cfg.id}:${s.id}:`)).length,
    };
  });
}

export function goalsPanel(c: Child): HTMLElement {
  return h('div', { class: 'goals-panel' },
    h('div', { class: 'label', style: 'margin-top:16px' }, `What ${c.displayName} is learning`),
    ...GOAL_WORLDS.map((cfg) => {
      const all = goalsFor(c, cfg), won = all.filter((s) => s.won).length;
      return h('details', { class: 'goals-world', 'data-world': cfg.id },
        h('summary', {}, h('b', {}, cfg.title), h('span', {}, `${won} of ${all.length} finished`)),
        ...all.map((s) => h('section', { class: `goals-station${s.won ? ' won' : ''}`, 'data-station': s.id },
          h('h4', {}, s.name),
          h('ul', {}, ...s.goals.map((g) => h('li', {}, g))),
          h('div', { class: 'goals-done' },
            h('span', {}, s.watched ? 'Watched the lesson' : 'Lesson not watched yet'),
            ...s.missions.map((m) => h('span', { 'aria-label': `${m.name}: ${m.stars} of 3 stars` }, `${m.name} `, smallStars(m.stars))),
            s.won ? h('span', {}, `Won ${s.won}`) : null,
            h('span', {}, `${s.stickers} ${s.stickers === 1 ? 'sticker' : 'stickers'}`)),
          s.links.length ? h('p', {}, ...s.links.flatMap((l, i) => (i ? [h('br'), l] : [l]))) : null)));
    }),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:6px 0 8px' }, 'Stars show the best try, and only ever go up. Curriculum links are put in our own words.'));
}
