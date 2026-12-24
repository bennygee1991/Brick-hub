/**
 * Maths Quest: an adventure map with Rowan the map-maker and Fidget the fox.
 * Year R explores six friendly places; Year 3 explores eight regions. Each
 * region follows the shared world journey (Watch Fidget, Together, On my own)
 * and ends with a real-world Quest problem. Every region finished adds a
 * discovery to the treasure map and opens the next region.
 */
import { sfx } from '../../core/audio';
import { settingsFor, type Child, type Ticket } from '../../family/family';
import { grownupsGate } from '../../family/gate';
import { button, h, htmlEl } from '../../ui/dom';
import { avatarIcon } from '../../ui/avatarIcon';
import { ACTIVITY_ICONS } from '../activities';
import { openWorld, partsGot, trackOf, stationOpen, stationRecord, type Station, type Track, type WorldConfig, type WorldCtx } from '../worlds/world';
import { avatarFor } from '../look';
import { friendActor, mapFidget, questActor } from './actors';
import { boxLid, FIDGET, prizeSvg, regionSvg, ROWAN, treasureMapSvg } from './art';
import { HUNT_ICON, hunting, huntOf, openHunt, saveHunt } from './hunt';
import { bothDone, mapDone, openTogether, pair } from './togetherHunt';
import type { Question, Visual } from '../questions';
import { boardPic, fetchQuestions, watchQuest } from './blender';
import { REGIONS, type Region } from './regions';
import { marketStall } from './play/marketStall';
import { questEarned, questSpecials, questSticker, regionStickers } from './stickers';
import { questRound, savedQuest } from './story';
import { showStickers } from '../stickers';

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

const SPOTS: Record<Track, [number, number][]> = {
  R: [[10, 70], [26, 25], [42, 70], [58, 25], [74, 70], [90, 25]],
  '3': [[8, 70], [20, 25], [32, 70], [44, 25], [56, 70], [68, 25], [80, 70], [92, 25]],
};
const startHunt = (ctx: WorldCtx) => ctx.cover((done) => openHunt(ctx.parent, { child: ctx.child, track: ctx.track, spots: SPOTS[ctx.track], onClose: done }));

/** With every discovery found, the treasure chest takes the compass's corner of the map, and Rowan says what it is for. */
function huntOnMap(ctx: WorldCtx, area: HTMLElement): void {
  if (!mapDone(ctx.child)) return;
  area.classList.add('has-hunt');
  const go = h('button', { class: 'hunt-open', type: 'button', 'aria-label': hunting(ctx.child) ? 'Carry on with the Treasure Hunt' : 'The Great Treasure Hunt' }, htmlEl(HUNT_ICON), h('span', {}, 'Treasure Hunt'));
  go.addEventListener('click', () => { sfx('tap'); startHunt(ctx); });
  area.append(go);
  if (bothDone()) {
    const both = h('button', { class: 'hunt-open both', type: 'button', 'aria-label': 'Treasure Hunt together' }, h('i', { class: 'hunt-faces', 'aria-hidden': 'true' }, ...pair()!.map((c) => { const a = avatarFor(c); return htmlEl(avatarIcon(a.animal, a.colour)); })), h('span', {}, 'Together'));
    // Answers count for both children, so a grown-up says when they are playing together
    both.addEventListener('click', () => { sfx('tap'); ctx.say('Ask a grown-up to start the Together Hunt.'); grownupsGate(ctx.shell.box, () => ctx.cover((done) => openTogether(ctx.parent, { child: ctx.child, spots: SPOTS, onClose: done }))); });
    area.append(both);
  }
  const had = huntOf(ctx.child);
  if (had.told || had.runs) return;
  saveHunt(ctx.child, { ...had, told: true });
  const news = 'Every treasure is found! Now for the Great Treasure Hunt. Follow my clues, and Fidget will dig up the chest!';
  const close = () => { card.remove(); go.focus({ preventScroll: true }); showStickers(ctx.shell.box, ctx.child); };
  const start = button({ icon: 'play', label: 'Start the Hunt', colour: 'green', big: true, onClick: () => { sfx('tap'); card.remove(); startHunt(ctx); } });
  const rowan = questActor('rowan', { voice: true });
  const card = h('div', { class: 'hunt-news', role: 'dialog', 'data-hold-stickers': '', 'aria-label': 'The Great Treasure Hunt' }, h('div', { class: 'hunt-news-card' }, rowan.el, h('div', {}, h('b', {}, 'The Great Treasure Hunt!'), h('p', {}, news), h('div', { class: 'row' }, button({ icon: 'back', label: 'Later', colour: 'white', big: true, onClick: close }), start)), htmlEl(HUNT_ICON)));
  ctx.shell.box.append(card);
  ctx.say(news);
  rowan.act('cheer');
  start.focus({ preventScroll: true });
}

export const QUEST: WorldConfig<Region> = {
  retell,
  id: 'quest',
  title: 'Maths Quest',
  icon: ACTIVITY_ICONS.maths3,
  colour: '#8B5CF6',
  theme: 'mq-land',
  roundCls: 'mq-round',
  skin: 'board',
  games: [marketStall],
  stickerArt: questSticker,
  stationStickers: regionStickers,
  pageName: (track) => `Maths Quest (${track === 'R' ? 'Explorer' : 'Map-maker'})`,
  specials: (track, _c, have) => questSpecials(track, have),
  earned: questEarned,
  activity: 'maths3',
  stations: REGIONS,
  spots: SPOTS,
  onMap: huntOnMap,
  art: (rg, locked) => regionSvg(rg, locked),
  // On its own page a place opens out into its whole board. The island stands there until it is in
  picture: (rg, locked, big) => {
    const island = htmlEl(regionSvg(rg, locked));
    if (!big) return island;
    const box = h('div', { class: 'mq-spread' }, island);
    boardPic(box, rg.id);
    return box;
  },
  colourOf: (rg) => rg.look[1],
  guide: ROWAN,
  helper: FIDGET,
  helperName: 'Fidget',
  actors: {
    // On the map, Rowan opens the map to see where to go next
    guide: (screen, voice) => { const r = questActor('rowan', { voice }); return screen === 'map' ? { el: r.el, act: (n) => r.act(n === 'think' ? 'unroll_map' : n) } : r; },
    helper: (screen, voice) => (screen === 'map' ? mapFidget(voice) : questActor('fidget', { voice })),
  },
  reward: treasureMapSvg,
  rewardPicture(parts, won, child) {
    const track = trackOf(child.yearGroup), map = htmlEl(treasureMapSvg(parts, won || undefined, REGIONS.filter((rg) => rg[track])));
    return won ? h('div', { class: 'mq-won' }, htmlEl(prizeSvg(won, track)), map) : map;
  },
  extra: { name: 'Quest', note: 'A story puzzle in steps', intro: '' },
  extraRound: (c, rg, track) => questRound(c, rg, track, { colour: rg.look[1], icon: ACTIVITY_ICONS.maths3, cls: 'mq-round' }),
  greet(ctx) {
    const q = savedQuest(ctx.child, ctx.track);
    if (q) return `${ctx.young ? '' : `You left a Quest half-way in ${REGIONS.find((x) => x.id === q.template.region)!.name}. `}Shall we carry on with our Quest?`;
    return mapDone(ctx.child) && hunting(ctx.child) ? `${ctx.young ? '' : 'The treasure is still out there! '}Shall we carry on with the Treasure Hunt?` : mapDone(ctx.child) && !huntOf(ctx.child).runs ? 'Tap the treasure chest for the Great Treasure Hunt!' : null;
  },
  mapArt: boxLid,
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
    const s = savedQuest(ctx.child, ctx.track);
    if (!s) return [go];
    const on = h('button', { class: 'nr-fly mq-dock mq-carry', type: 'button', 'aria-label': 'Carry on with the Quest' }, friendActor(s.template.friend, { still: true }).el, h('span', {}, 'Carry on'));
    on.addEventListener('click', () => { sfx('tap'); ctx.mission(s.template.region, 'extra'); });
    return [on, go];
  },
};
const Q = QUEST as unknown as WorldConfig<Station>;

export const regionRecord = (c: Child, track: Track, id: string) => stationRecord(c, 'quest', track, id);
export const regionOpen = (c: Child, track: Track, i: number) => stationOpen(Q, c, track, i);
export const discoveries = (c: Child, track: Track) => partsGot(Q, c, track);

export function openMathsQuest(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  // Everything of Maths Quest's is shown inside `parent`: the map, the rounds and the Hunts
  fetchQuestions(trackOf(o.child.yearGroup) === 'R');
  const still = watchQuest(parent), shut = openWorld(QUEST, parent, { ...o, onClose(sum) { still(); o.onClose(sum); } });
  return () => { still(); shut(); };
}
