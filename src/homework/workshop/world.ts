/**
 * Times Tables: the Invention Workshop. Tilly the inventor and Cog, her
 * mechanical helper, build a robot one part at a time. Each machine follows
 * the shared world journey (Watch Cog, Together, On my own, Extra).
 *
 * Year R builds the foundations (pairs, equal groups, doubling, sharing,
 * counting in 2s, 5s and 10s) without memorising. Year 3 links groups,
 * adding, multiplying and dividing for the 2, 3, 4, 5, 8 and 10 tables.
 *
 * Beside the robot: the Play games, and the Light-up Wall (Fact practice).
 */
import { sfx } from '../../core/audio';
import { settingsFor, type Child, type Ticket } from '../../family/family';
import { h, htmlEl } from '../../ui/dom';
import { ACTIVITY_ICONS } from '../activities';
import { openFactPractice } from '../timesTables';
import { openWorld, stationOpen, stationRecord, type Station, type Track, type WorldConfig } from '../worlds/world';
import { COG, machineSvg, robotSvg, TILLY } from './art';
import { MACHINES, type Machine } from './machines';
import { crateSort } from './play/crateSort';
import { called, nameCard, robotButton, robotFace, robotName, robotParade, robotPart, robotParts } from './robot';
import { actor } from './actors';
import { machineEl } from './machineArt';
import { robotFigure } from './robotArt';
import { sillyWhenIdle, tickle } from './silly';
import { machineSticker, workshopEarned, workshopSpecials } from './stickers';
import { BULB_ICON } from './wall';


export { factState, FOCUS_TABLES, suggestTable, tableMood, tableTrend, type FactState, type TableMood } from './facts';

export const WORKSHOP: WorldConfig<Machine> = {
  id: 'workshop',
  title: 'Times Tables Workshop',
  icon: ACTIVITY_ICONS.tables,
  colour: '#7BC74D',
  theme: 'tw-shop',
  roundCls: 'tw-round',
  skin: 'conveyor',
  activity: 'tables',
  games: [crateSort],
  stickerArt: machineSticker,
  specials: workshopSpecials,
  earned: workshopEarned,
  stations: MACHINES,
  spots: [[8, 64], [20, 30], [33, 64], [46, 30], [58, 64], [70, 30], [82, 64], [93, 30]],
  art: (m, locked) => machineSvg(m, locked),
  picture: machineEl,
  actors: {
    guide: (_, voice) => actor('tilly', { voice }),
    helper: (screen, voice) => { const cog = actor('cog', { voice }); tickle(cog); if (screen === 'map') sillyWhenIdle(cog); return cog; },
  },
  colourOf: (m) => m.look[0],
  guide: TILLY,
  helper: COG,
  helperName: 'Cog',
  reward: (parts, glow, _all, c) => robotSvg(parts, glow, robotFace(robotName(c))),
  rewardPicture: (parts, won, c) => { const bot = robotFigure({ parts, face: robotFace(robotName(c)), glow: won }); bot.act('happy_shake', 6); return bot.el; },
  rewardBox: robotButton,
  partName: robotPart,
  before: nameCard,
  parade: robotParade,
  backdrop(box) {
    // Big slow gears on the wall (decoration only)
    const wall = h('div', { class: 'tw-gears', 'aria-hidden': 'true' });
    for (const [x, y, s] of [[6, 12, 120], [88, 70, 160], [70, 4, 90], [30, 86, 110]]) {
      const g = htmlEl(`<svg viewBox="0 0 100 100"><g fill="currentColor">${Array.from({ length: 10 }, (_, k) => `<rect x="44" y="2" width="12" height="16" rx="2" transform="rotate(${k * 36} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="38"/></g><circle cx="50" cy="50" r="14" fill="#23324A"/></svg>`);
      g.style.cssText = `left:${x}%;top:${y}%;width:${s}px;height:${s}px`;
      wall.append(g);
    }
    box.prepend(wall);
  },
  allOpen: (c) => !!settingsFor(c.key).workshopOpen,
  words: {
    welcome: (young, first) => (young ? `Hello! I'm Tilly, and this is Cog. Let's build a robot! Tap ${first.short} to start.` : `Welcome to my workshop! I'm Tilly, and this is Cog. We're building a robot, one part from each machine. Start at ${first.name}!`),
    next: (young, st, left) => (young ? `Next, ${st.name}!` : `Next machine: ${st.name}. ${left} part${left === 1 ? '' : 's'} to go!`),
    allDone: (young, c) => (young ? `${called(c, 'Our robot')} is built! Play any machine again, or practise your tables.` : `${called(c, 'The robot')} is built! Replay any machine, try Extra missions, or practise your facts.`),
    locked: (young, prev) => (young ? 'That machine is locked. Finish the one before it first!' : `Locked! Finish "On my own" at ${prev.name} to switch it on.`),
    got: 'built',
    ready: (c) => `${called(c, 'The robot')} is finished! Brilliant inventing!`,
    ownIntro: 'Your turn, inventor! Get most of them right to build the next part.',
  },
  dock(ctx) {
    const wall = h('button', { class: 'nr-fly tw-dock', type: 'button', 'aria-label': 'The Light-up Wall: learn and practise your times tables' }, htmlEl(BULB_ICON), h('span', {}, ctx.young ? 'Lights' : 'Light-up Wall'));
    wall.addEventListener('click', () => { sfx('tap'); ctx.cover((done) => openFactPractice(ctx.parent, { child: ctx.child, onClose: done })); });
    return [wall];
  },
};
const W = WORKSHOP as unknown as WorldConfig<Station>;

export const machineRecord = (c: Child, track: Track, id: string) => stationRecord(c, 'workshop', track, id);
export const machineOpen = (c: Child, track: Track, i: number) => stationOpen(W, c, track, i);
export const partsBuilt = robotParts;

export function openTimesTables(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  return openWorld(WORKSHOP, parent, o);
}
