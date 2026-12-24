/**
 * Tumbledown Tower: the Lantern Book in Cellar Camp. A page for every floor
 * (its three stars, the boss and the mischief-makers met there) and the charms.
 */
import { sfx } from '../../core/audio';
import { PAL } from '../../core/palette';
import { h } from '../../ui/dom';
import { icons } from '../../ui/icons';
import { charmIcon, CHEST, FACES, LANTERN_STAR, LOCKED_CHARM, sayAs, STAIRS, STAR_OUT } from './hud';
import { panelShell } from './panels';
import { BADDIE_NAMES, CHARMS, FLOORS, floorBaddies, floorStars, type BaddieKind } from './rules';
import type { Session } from './session';

const pic = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const eye = (x: number, y: number, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${PAL.white}"/><circle cx="${x + 1}" cy="${y + 1}" r="${r * 0.55}" fill="${PAL.ink}"/>`;
const eyes = (y: number, gap = 8, x = 32) => eye(x - gap, y) + eye(x + gap, y);
/** Stickers of the mischief-makers, to match their models. */
export const BADDIE_PICS: Record<BaddieKind, string> = {
  bunny: pic(`<ellipse cx="23" cy="16" rx="6" ry="14" fill="${PAL.silver}"/><ellipse cx="41" cy="16" rx="6" ry="14" fill="${PAL.silver}"/><ellipse cx="23" cy="17" rx="3" ry="9" fill="${PAL.peach}"/><ellipse cx="41" cy="17" rx="3" ry="9" fill="${PAL.peach}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${32 + Math.cos(i * 0.785) * 16}" cy="${41 + Math.sin(i * 0.785) * 14}" r="7" fill="${PAL.silver}"/>`).join('')}<circle cx="32" cy="41" r="17" fill="${PAL.silver}"/>${eyes(38)}<circle cx="32" cy="46" r="3" fill="${PAL.pink}"/>`),
  pot: pic(`<path d="M8 28h48l-4 24q-20 10-40 0z" fill="${PAL.slate}"/><path d="M10 28q22-18 44 0z" fill="${PAL.silver}"/><circle cx="32" cy="15" r="5" fill="${PAL.yellow}"/>${eyes(38, 9)}<path d="M18 31l9 3M46 31l-9 3" stroke="${PAL.ink}" stroke-width="3" stroke-linecap="round"/><path d="M26 50q6-5 12 0" stroke="${PAL.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  sock: pic(`<path d="M22 6h20v32q0 6 8 10a9 9 0 0 1-6 14H26a10 10 0 0 1-8-12q4-6 4-16z" fill="${PAL.grass}"/><path d="M22 14h20v7H22zM22 28h20v7H21z" fill="${PAL.cream}"/><rect x="20" y="4" width="24" height="7" rx="3" fill="${PAL.red}"/>${eyes(24, 7)}<path d="M26 38q6 5 12 0" stroke="${PAL.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  book: pic(`<path d="M32 20Q18 8 4 16v30q14-8 28 4z" fill="${PAL.blue}"/><path d="M32 20Q46 8 60 16v30q-14-8-28 4z" fill="${PAL.blue}"/><path d="M32 22Q20 13 9 18v22q12-5 23 4zM32 22q12-9 23-4v22q-12-5-23 4z" fill="${PAL.cream}"/>${eyes(30, 8)}`),
  ink: pic(`<path d="M8 50q-4-8 6-10 0-20 18-20t18 20q10 2 6 10-6 8-12 3-6 7-12 0-6 7-12 0-6 5-12-3z" fill="${PAL.night}"/><ellipse cx="24" cy="26" rx="5" ry="3" fill="${PAL.sky}" opacity=".6"/>${eyes(36)}<path d="M27 45q5 4 10 0" stroke="${PAL.white}" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  gear: pic(`${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="27" y="4" width="10" height="12" rx="2" fill="${PAL.oak}" transform="rotate(${i * 45} 32 34)"/>`).join('')}<circle cx="32" cy="34" r="21" fill="${PAL.oak}"/><circle cx="32" cy="34" r="15" fill="${PAL.wood}"/>${eyes(31, 7)}<path d="M26 41q6 4 12 0" stroke="${PAL.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  cuckoo: pic(`<path d="M32 4L6 26h52z" fill="${PAL.wood}"/><rect x="12" y="24" width="40" height="34" rx="4" fill="${PAL.oak}"/><circle cx="32" cy="42" r="13" fill="${PAL.wood}"/><circle cx="32" cy="42" r="11" fill="${PAL.yellow}"/>${eyes(39, 5)}<path d="M28 45l4 6 4-6z" fill="${PAL.orange}"/>`),
  windup: pic(`<ellipse cx="32" cy="42" rx="24" ry="15" fill="${PAL.silver}"/><circle cx="18" cy="26" r="8" fill="${PAL.silver}"/><circle cx="18" cy="26" r="4" fill="${PAL.peach}"/><circle cx="34" cy="26" r="8" fill="${PAL.silver}"/><circle cx="34" cy="26" r="4" fill="${PAL.peach}"/>${eyes(39, 6, 22)}<circle cx="8" cy="44" r="4" fill="${PAL.pink}"/><path d="M50 32v-8" stroke="${PAL.oak}" stroke-width="4"/><circle cx="45" cy="18" r="5" fill="none" stroke="${PAL.oak}" stroke-width="4"/><circle cx="55" cy="18" r="5" fill="none" stroke="${PAL.oak}" stroke-width="4"/>`),
};
const UNMET = pic(`<circle cx="32" cy="32" r="24" fill="${PAL.sand}"/><text x="32" y="42" text-anchor="middle" font-size="28" font-weight="700" fill="${PAL.stone}">?</text>`);
const BOSS_FACE: Record<string, { id: string; face: string; name: string }> = { library: { id: 'big_mop', face: FACES.mop, name: 'Big Mop' }, loft: { id: 'tick_tock', face: FACES.ticktock, name: 'Tick-Tock' } };
const COUNT = ['no stars yet', 'one star', 'two stars', 'all three stars'];

export function bookPanel(s: Session) {
  const { card } = panelShell(s, 'wick', 'Lantern Book');
  card.classList.add('tower-book');
  const tabs = h('div', { class: 'tower-tabs', role: 'tablist' }), page = h('div', { class: 'tower-page' });
  let floor = Math.max(0, Math.min(FLOORS.length - 1, FLOORS.findIndex((f) => !floorStars(s.save, f.id).every(Boolean))));

  const turn = (by: number) => { sfx('rustle'); floor = (floor + by + FLOORS.length) % FLOORS.length; floors(); };
  const floors = () => {
    const f = FLOORS[floor], have = floorStars(s.save, f.id), lit = s.save.lanternStars[f.id]?.length ?? 0, boss = BOSS_FACE[f.id];
    const n = have.filter(Boolean).length, done = boss && s.save.bosses.includes(boss.id);
    const slot = (on: boolean, picture: string, label: string, more?: string) => h('div', { class: `tower-slot${on ? ' on' : ''}`, 'aria-label': `${label}${on ? ', done' : ''}` },
      h('span', { class: 'star', html: on ? LANTERN_STAR : STAR_OUT }), h('span', { class: 'what', html: picture }), more ? h('b', {}, more) : null);
    page.replaceChildren(
      h('button', { class: 'btn round blue', type: 'button', 'aria-label': 'Page before', html: icons.back, onClick: () => turn(-1) }),
      h('div', { class: 'tower-leaf', style: `--c:${f.colour}` },
        h('h3', {}, f.name),
        h('div', { class: 'tower-slots' },
          slot(have[0], boss ? boss.face : STAIRS, boss ? `Calm ${boss.name}` : 'Reach the stairs'),
          slot(have[1], CHEST, 'Open the treasure'),
          slot(have[2], lit ? LANTERN_STAR : STAR_OUT, 'Light the Lantern Stars', `${lit}/3`)),
        h('div', { class: 'tower-stickers' },
          boss ? h('span', { class: 'big', 'aria-label': done ? boss.name : 'Not calmed yet', html: done ? boss.face : UNMET }) : null,
          ...floorBaddies(floor).map((k) => { const met = s.save.stickers.includes(k); return h('span', { 'aria-label': met ? BADDIE_NAMES[k] : 'Not met yet', html: met ? BADDIE_PICS[k] : UNMET }); }))),
      h('button', { class: 'btn round blue', type: 'button', 'aria-label': 'Next page', style: 'transform:scaleX(-1)', html: icons.back, onClick: () => turn(1) }));
    sayAs('shuffle', `${f.name}, with ${COUNT[n]}.`);
  };
  const charms = () => {
    const grid = h('div', { class: 'tower-grid book' });
    for (const c of CHARMS) {
      const got = s.save.found.includes(c.id);
      const b = h('button', { class: `tower-tile charm${got ? '' : ' cant'}`, type: 'button', 'aria-label': got ? `${c.name}: ${c.says}` : 'Not found yet' },
        h('span', { class: 'pic', html: got ? charmIcon(c.id) : LOCKED_CHARM }), got ? h('b', {}, c.name) : null, got ? h('span', { class: 'says' }, c.says) : null);
      b.addEventListener('click', () => { sfx('tap'); sayAs('wick', got ? `${c.name}. ${c.says}.` : 'You have not found this one yet!'); });
      grid.append(b);
    }
    page.replaceChildren(grid);
    sayAs('shuffle', `Your charms. You have found ${s.save.found.length} of ${CHARMS.length}.`);
  };
  const pages: [string, string, () => void][] = [['Floors', LANTERN_STAR, floors], ['Charms', charmIcon('jam'), charms]];
  const show = (i: number) => { [...tabs.children].forEach((t, k) => t.setAttribute('aria-selected', String(k === i))); pages[i][2](); };
  pages.forEach(([name, icon], i) => {
    const t = h('button', { class: 'tower-tab', type: 'button', role: 'tab', html: icon }, name);
    t.addEventListener('click', () => { sfx('rustle'); show(i); });
    tabs.append(t);
  });
  card.append(tabs, page);
  show(0);
}
