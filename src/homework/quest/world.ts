/**
 * Maths Quest: an adventure map with Rowan the map-maker and Fidget the fox.
 * Year R explores six friendly places; Year 3 explores eight regions. Each
 * region follows the shared world journey (Watch Fidget, Together, On my own)
 * and ends with a real-world Quest problem. Every region finished adds a
 * discovery to the treasure map and opens the next region.
 */
import { sfx } from '../../core/audio';
import { settingsFor, type Child, type Ticket } from '../../family/family';
import { h, htmlEl } from '../../ui/dom';
import { ACTIVITY_ICONS } from '../activities';
import { openWorld, partsGot, stationOpen, stationRecord, type Station, type Track, type WorldConfig } from '../worlds/world';
import { FIDGET, regionSvg, ROWAN, treasureMapSvg } from './art';
import type { Question, Visual } from '../questions';
import { REGIONS, type Region } from './regions';

const EXPLORE = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="#FFF8EC" stroke="#23324A" stroke-width="4"/><path d="M32 12l7 20-7 20-7-20z" fill="#E5484D" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/><path d="M32 32l7 0-7 20-7-20z" fill="#23324A"/><circle cx="32" cy="32" r="4" fill="#FFD84D"/></svg>`;

/** Number Rocket and workshop questions told the Maths Quest way: acorns, not moon rocks. */
const SWAPS: [RegExp, string][] = [
  [/Beep found some moon rocks\. How many rocks\?/g, 'Fidget found some acorns. How many acorns?'],
  [/Beep's box holds 10 rocks, but some are lost/g, "Fidget's basket holds 10 acorns, but some are lost"],
  [/One more lands!/g, 'One more falls from the tree!'],
  [/floats away/g, 'rolls away'],
  [/float away/g, 'roll away'],
  [/space station/g, 'treehouse'],
  [/energy crystals/g, 'lanterns'],
  [/aliens/g, 'squirrels'],
  [/alien/g, 'squirrel'],
  [/moon rocks?/g, 'acorns'],
  [/\brocks\b/g, 'acorns'],
  [/\brock\b/g, 'acorn'],
  [/\bBeep\b/g, 'Fidget'],
  [/\brocket\b/g, 'tower'],
];
export function retell(q: Question): Question {
  const say = (t: string | undefined) => t && SWAPS.reduce((acc, [re, to]) => acc.replace(re, to), t);
  const pic = (x: Visual | undefined): Visual | undefined => !x ? x
    : x.kind === 'rocks' || x.kind === 'groups' ? { ...x, item: x.item ?? 'acorn' }
      : x.kind === 'thing' && x.item === 'rocket' ? { ...x, item: 'tower' } : x;
  return {
    ...q, say: say(q.say)!, ask: say(q.ask), text: say(q.text)!, clue: say(q.clue), hint: say(q.hint), answer: say(q.answer)!,
    visual: pic(q.visual), ...(q.choices ? { choices: q.choices.map((c) => say(c)!) } : {}), ...(q.choiceVisuals ? { choiceVisuals: q.choiceVisuals.map((x) => pic(x)!) } : {}),
  };
}

export const QUEST: WorldConfig<Region> = {
  retell,
  id: 'quest',
  title: 'Maths Quest',
  icon: ACTIVITY_ICONS.maths3,
  colour: '#8B5CF6',
  theme: 'mq-land',
  roundCls: 'mq-round',
  skin: 'confetti-jar',
  activity: 'maths3',
  stations: REGIONS,
  spots: {
    R: [[11, 62], [27, 28], [42, 62], [58, 28], [74, 62], [88, 28]],
    '3': [[9, 64], [21, 27], [33, 64], [45, 27], [57, 64], [69, 27], [80, 64], [91, 27]],
  },
  art: (rg, locked) => regionSvg(rg, locked),
  colourOf: (rg) => rg.look[1],
  guide: ROWAN,
  helper: FIDGET,
  helperName: 'Fidget',
  reward: treasureMapSvg,
  extra: { name: 'Quest', note: 'A real-world problem to solve', intro: 'A quest! Real problems from around the map. Take your time.' },
  backdrop(box) {
    // Soft waves and a compass rose painted on the map (decoration only)
    box.prepend(htmlEl(`<svg class="mq-backdrop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[[70, 24], [30, 72]].map(([x, y]) => `<path d="M${x} ${y}q4 -3 8 0t8 0t8 0" fill="none" stroke="#7DD3FC" stroke-width=".6" vector-effect="non-scaling-stroke" style="stroke-width:3px"/>`).join('')}</svg>`));
  },
  allOpen: (c) => !!settingsFor(c.key).questOpen,
  words: {
    welcome: (young, first) => (young ? `Hello! I'm Rowan, and this is Fidget the fox. Let's explore the map! Tap ${first.short} to start.` : `I'm Rowan, the map-maker, and this is Fidget. Every region holds a discovery for our treasure map. Our quest begins in ${first.name}!`),
    next: (young, st, left) => (young ? `Off we go to ${st.name}!` : `Next on the map: ${st.name}. ${left} ${left === 1 ? 'discovery' : 'discoveries'} still to find!`),
    allDone: (young) => (young ? 'We found every treasure! Explore any place again.' : 'The treasure map is complete! Revisit any region, or try a Quest problem.'),
    locked: (young, prev) => (young ? `We can't go there yet. Let's finish ${prev.name} first!` : `Not on the map yet! Finish "On my own" in ${prev.name} to find the way.`),
    got: 'found',
    ready: 'The treasure map is complete! What an explorer!',
    ownIntro: 'Your turn, explorer! Get most of them right to find the discovery.',
  },
  dock(ctx) {
    const go = h('button', { class: 'nr-fly mq-dock', type: 'button', 'aria-label': 'Explore: a mix from every open region' }, htmlEl(EXPLORE), h('span', {}, 'Explore'));
    go.addEventListener('click', () => { sfx('tap'); ctx.round({ activity: 'maths3', source: ctx.mixSource(8, 'Explore', 'A mix from every place on the map so far!') }); });
    return [go];
  },
};
const Q = QUEST as unknown as WorldConfig<Station>;

export const regionRecord = (c: Child, track: Track, id: string) => stationRecord(c, 'quest', track, id);
export const regionOpen = (c: Child, track: Track, i: number) => stationOpen(Q, c, track, i);
export const discoveries = (c: Child, track: Track) => partsGot(Q, c, track);

export function openMathsQuest(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  return openWorld(QUEST, parent, o);
}
