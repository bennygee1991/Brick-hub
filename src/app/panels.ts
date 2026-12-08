/**
 * The village's pop-up cards: the Town Shop, the Town Hall (boards, champion,
 * head-to-head, badges and trophies), "Coming soon" teasers and the
 * "Time for a rest" card. Big pictures first, few words.
 */
import { DIFFICULTY_NAMES, difficultyIcon, type Difficulty } from '../core/difficulty';
import { sfx } from '../core/audio';
import { BADGES, BOARDS, GAME_NAMES, championTable, familyTop, formatScore, headToHead, personalBest, trophiesOf, TROPHIES, weeklyBadges } from '../core/leaderboards';
import { commit, getSave, requirePlayer } from '../core/state';
import { addExtra, limitMinutes, secondsLeft } from '../core/timelimit';
import type { Profile, ShopItem } from '../core/types';
import { BUILDING_ICONS } from '../hub/signs';
import type { BuildingDef } from '../town/buildings';
import { SHOP, buy, freeSpots } from '../town/shop';
import { avatarIcon } from '../ui/avatarIcon';
import { gameIcon, townBook, weeklyPage } from './townbook';
import { settleWeekly, type WeeklyAward } from '../core/weekly';
import { button, confetti, h, holdButton, htmlEl, iconEl, toast } from '../ui/dom';
import { icons, type IconName } from '../ui/icons';

const S = (b: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="icon">${b}</svg>`;

/** Pictures of the shop's things. */
export const SHOP_ICONS: Record<string, string> = {
  tree: S(`<rect x="28" y="38" width="8" height="20" rx="3" fill="#A86B3C"/><circle cx="32" cy="26" r="18" fill="#7BC74D"/><circle cx="24" cy="20" r="6" fill="#9BDD6E"/>`),
  flowers: S(`<ellipse cx="32" cy="52" rx="26" ry="8" fill="#A86B3C"/>${[[14, '#F2729B'], [26, '#FFD84D'], [38, '#C9A7FF'], [50, '#FF8A5B']].map(([x, c]) => `<rect x="${Number(x) - 1.5}" y="34" width="3" height="16" fill="#4E9A2A"/><circle cx="${x}" cy="30" r="7" fill="${c}"/><circle cx="${x}" cy="30" r="2.5" fill="#FFF6C8"/>`).join('')}`),
  bench: S(`<rect x="6" y="18" width="52" height="8" rx="3" fill="#D9A066"/><rect x="6" y="30" width="52" height="8" rx="3" fill="#D9A066"/><rect x="4" y="40" width="56" height="7" rx="3" fill="#C98F5E"/><rect x="10" y="44" width="5" height="14" fill="#2F3B52"/><rect x="49" y="44" width="5" height="14" fill="#2F3B52"/>`),
  balloons: S(`<path d="M10 58V30a22 22 0 0 1 44 0v28" fill="none" stroke="#F2729B" stroke-width="7"/>${[[10, 48, '#3BA7E8'], [12, 30, '#FFD84D'], [22, 14, '#7BC74D'], [32, 9, '#F2729B'], [42, 14, '#C9A7FF'], [52, 30, '#FF8A5B'], [54, 48, '#3BA7E8']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/>`).join('')}`),
  fountain: S(`<ellipse cx="32" cy="50" rx="26" ry="9" fill="#B9AE9A"/><ellipse cx="32" cy="47" rx="21" ry="6" fill="#5FB8EA"/><rect x="28" y="24" width="8" height="22" rx="3" fill="#CFC6B4"/><path d="M32 22c-8-12-18-4-20 6M32 22c8-12 18-4 20 6" fill="none" stroke="#7DD3FC" stroke-width="4" stroke-linecap="round"/>`),
  snowman: S(`<circle cx="32" cy="44" r="15" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><circle cx="32" cy="22" r="11" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><path d="M32 22l10 3-10 2z" fill="#F5A524"/><circle cx="28" cy="18" r="1.8" fill="#23324A"/><circle cx="36" cy="18" r="1.8" fill="#23324A"/><rect x="20" y="30" width="24" height="5" rx="2.5" fill="#E5484D"/><rect x="24" y="4" width="16" height="9" rx="2" fill="#23324A"/><rect x="20" y="11" width="24" height="3" rx="1.5" fill="#23324A"/>`),
  rainbow: S(`${['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6'].map((c, i) => `<path d="M${6 + i * 4} 52a${26 - i * 4} ${26 - i * 4} 0 0 1 ${52 - i * 8} 0" fill="none" stroke="${c}" stroke-width="4"/>`).join('')}<ellipse cx="10" cy="54" rx="9" ry="5" fill="#fff"/><ellipse cx="54" cy="54" rx="9" ry="5" fill="#fff"/>`),
  carousel: S(`<path d="M6 24L32 6l26 18z" fill="#F2729B"/><path d="M6 24h52" stroke="#FFD84D" stroke-width="4"/><rect x="30" y="24" width="4" height="28" fill="#FFD84D"/><rect x="12" y="24" width="3" height="28" fill="#CBD5E1"/><rect x="49" y="24" width="3" height="28" fill="#CBD5E1"/><ellipse cx="14" cy="40" rx="7" ry="4" fill="#fff"/><ellipse cx="50" cy="36" rx="7" ry="4" fill="#fff"/><ellipse cx="32" cy="56" rx="28" ry="5" fill="#C9A7FF"/>`),
  bigwheel: S(`<circle cx="32" cy="28" r="22" fill="none" stroke="#3BA7E8" stroke-width="4"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * Math.PI * 2; return `<path d="M32 28L${32 + Math.cos(a) * 22} ${28 + Math.sin(a) * 22}" stroke="#94A3B8" stroke-width="2"/><rect x="${28 + Math.cos(a) * 22}" y="${26 + Math.sin(a) * 22}" width="8" height="7" rx="2" fill="${['#F2729B', '#FFD84D', '#7BC74D', '#C9A7FF'][i % 4]}"/>`; }).join('')}<path d="M18 60l14-32 14 32" fill="none" stroke="#2F3B52" stroke-width="4"/>`),
  castle: S(`<path d="M8 58V26h8v6h6v-6h20v6h6v-6h8v32z" fill="#FFD84D"/><path d="M6 26l6-12 6 12zM46 26l6-12 6 12z" fill="#E5484D"/><rect x="25" y="40" width="14" height="18" rx="7" fill="#A86B3C"/><rect x="31" y="6" width="2" height="14" fill="#2F3B52"/><path d="M33 6l10 4-10 4z" fill="#3BA7E8"/>`),
};

function overlay(parent: HTMLElement, cls = '') {
  const card = h('div', { class: `card ${cls}`, role: 'dialog' });
  const panel = h('div', { class: 'panel' }, card);
  parent.append(panel);
  return { card, panel, close: () => panel.remove() };
}
const closeBtn = (fn: () => void) => button({ icon: 'cross', aria: 'Close', colour: 'grey', round: true, onClick: fn });
const avatar = (p: Profile, size = 56) => { const a = htmlEl(avatarIcon(p.animal, p.colour)); a.style.width = a.style.height = `${size}px`; return a; };
const coinRow = (n: number) => h('span', { class: 'price' }, iconEl('coin'), String(n));

// ---------------------------------------------------------------- Town Shop

export function shopPanel(parent: HTMLElement, done: (bought: ShopItem | null) => void): void {
  const p = requirePlayer();
  const { card, close } = overlay(parent, 'shop-card');
  const finish = (item: ShopItem | null) => { close(); done(item); };
  const coins = h('span', { class: 'pill' }, iconEl('coin'), String(p.coins));
  card.append(h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, htmlEl(BUILDING_ICONS.shop), h('h2', {}, 'Town Shop')), coins, closeBtn(() => finish(null))));
  const grid = h('div', { class: 'shop-grid' });
  const full = freeSpots(p).length === 0;
  for (const e of SHOP) {
    const afford = p.coins >= e.price && !full;
    const owned = p.shop.filter((s) => s.id === e.id).length;
    const tile = h('button', { class: `shop-tile${afford ? '' : ' cant'}`, type: 'button', 'aria-label': `${e.name}, ${e.price} coins` },
      h('span', { class: 'pic', html: SHOP_ICONS[e.id] }), h('span', { class: 'name' }, e.name), coinRow(e.price),
      owned ? h('span', { class: 'owned' }, `×${owned}`) : null);
    tile.addEventListener('click', () => {
      if (!afford) {
        sfx('oops');
        tile.classList.remove('shake'); void tile.offsetWidth; tile.classList.add('shake');
        toast(card, full ? 'Your town is full!' : 'Need more coins', 'coin', 1600);
        return;
      }
      const item = buy(p, e.id);
      if (!item) return;
      sfx('coin'); confetti(parent, 50);
      finish(item);
    });
    grid.append(tile);
  }
  card.append(grid, h('p', { class: 'install-hint' }, 'Earn coins in the games. New things appear in your town!'));
}

// ---------------------------------------------------------------- Town Hall

type HallTab = 'boards' | 'champion' | 'versus' | 'badges' | 'weekly' | 'book';

export function townHallPanel(parent: HTMLElement): void {
  const save = getSave();
  const me = requirePlayer();
  const { card, close } = overlay(parent, 'hall-card');
  const body = h('div', { class: 'hall-body' });
  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  settleWeekly(save);
  commit();
  const defs: [HallTab, IconName, string][] = [['boards', 'chart', 'Boards'], ['champion', 'podium', 'Champion'], ['weekly', 'calendar', 'This week'], ['versus', 'versus', 'Head to head'], ['badges', 'trophy', 'Trophies'], ['book', 'book', 'Town Book']];
  let current: HallTab = 'boards';
  const render = () => {
    tabs.replaceChildren(...defs.map(([id, icon, label]) => {
      const b = h('button', { class: `tab${current === id ? ' on' : ''}`, type: 'button', role: 'tab', 'aria-selected': current === id ? 'true' : 'false', 'aria-label': label }, iconEl(icon), h('span', {}, label));
      b.addEventListener('click', () => { sfx('tap'); current = id; render(); });
      return b;
    }));
    body.replaceChildren(current === 'boards' ? boards(save.players, me) : current === 'champion' ? champion(save.players) : current === 'versus' ? versus(save.players, me)
      : current === 'weekly' ? weeklyPage(save.players) : current === 'book' ? townBook(me) : badges(save.players));
  };
  card.append(h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, htmlEl(BUILDING_ICONS.townhall), h('h2', {}, 'Town Hall')), closeBtn(close)), tabs, body);
  render();
}

const helperTag = () => h('span', { class: 'helper-tag', title: 'Played with helper on', 'aria-label': 'helper on' }, iconEl('helper'));
/** Easy scores get the helper badge; Hard and Expert get a coloured dial so a tough time stands out. */
const levelTag = (e?: { assist: boolean; difficulty?: Difficulty } | null) => {
  if (!e) return null;
  if (e.difficulty === 'hard' || e.difficulty === 'expert') {
    const t = h('span', { class: `diff-tag ${e.difficulty}`, title: `Played on ${DIFFICULTY_NAMES[e.difficulty]}`, 'aria-label': DIFFICULTY_NAMES[e.difficulty], html: difficultyIcon(e.difficulty) });
    return t;
  }
  return e.assist ? helperTag() : null;
};

function boards(players: Profile[], me: Profile): HTMLElement {
  const wrap = h('div', { class: 'boards' });
  const games = [...new Set(BOARDS.map((b) => b.game))];
  for (const g of games) {
    wrap.append(h('div', { class: 'board-game' }, htmlEl(gameIcon(g)), h('span', {}, GAME_NAMES[g] ?? g)));
    for (const b of BOARDS.filter((x) => x.game === g)) {
      const top = familyTop(players, b).slice(0, 3);
      const mine = personalBest(me, b);
      const row = h('div', { class: 'board' }, h('div', { class: 'board-name' }, b.format === 'time' ? iconEl('again') : iconEl('star'), b.name));
      const podium = h('div', { class: 'board-top' });
      if (!top.length) podium.append(h('span', { class: 'empty' }, 'Nobody yet. Be the first!'));
      top.forEach((r, i) => podium.append(h('span', { class: `place p${i + 1}` }, h('b', {}, String(i + 1)), avatar(r.player, 40), h('span', {}, formatScore(b, r.entry.value)), levelTag(r.entry))));
      row.append(podium, h('div', { class: 'board-mine' }, avatar(me, 32), mine ? formatScore(b, mine.value) : '–', levelTag(mine)));
      wrap.append(row);
    }
  }
  wrap.append(h('p', { class: 'install-hint' }, 'The green plus means the helper was on.'));
  return wrap;
}

function champion(players: Profile[]): HTMLElement {
  const rows = championTable(players);
  const wrap = h('div', { class: 'champion' });
  const podium = h('div', { class: 'podium' });
  const order = [1, 0, 2];
  for (const i of order) {
    const r = rows[i];
    if (!r) continue;
    podium.append(h('div', { class: `step s${i + 1}` }, i === 0 ? h('span', { class: 'crown', html: icons.trophy }) : null, avatar(r.player, i === 0 ? 96 : 72), h('div', { class: 'block' }, h('b', {}, String(i + 1)), h('span', {}, `${r.points}`))));
  }
  wrap.append(h('h3', {}, rows[0] && rows[0].points > 0 ? `Town Champion: ${rows[0].player.name}!` : 'Play to become Town Champion!'), podium);
  const list = h('div', { class: 'champ-list' });
  rows.forEach((r, i) => list.append(h('div', { class: 'champ-row' }, h('b', {}, String(i + 1)), avatar(r.player, 40), h('span', { class: 'n' }, r.player.name), h('span', { class: 'pts' }, iconEl('star'), String(r.points)))));
  wrap.append(list, h('p', { class: 'install-hint' }, 'Points for top places on every board, trophies and Weekly Challenge wins. Never for how long you play.'));
  return wrap;
}

function versus(players: Profile[], me: Profile): HTMLElement {
  const wrap = h('div', { class: 'versus' });
  if (players.length < 2) { wrap.append(h('p', { class: 'empty' }, 'Add another player to go head to head!')); return wrap; }
  let a = me, b = players.find((p) => p.id !== me.id)!;
  const pickers = h('div', { class: 'vs-pick' });
  const table = h('div', { class: 'vs-table' });
  const picker = (sel: Profile, other: Profile, set: (p: Profile) => void) => {
    const box = h('div', { class: 'vs-side' });
    for (const p of players) {
      if (p.id === other.id) continue;
      const t = h('button', { class: `choice${p.id === sel.id ? ' on' : ''}`, type: 'button', 'aria-label': p.name }, avatar(p, 52));
      t.addEventListener('click', () => { sfx('tap'); set(p); render(); });
      box.append(t);
    }
    return box;
  };
  const render = () => {
    pickers.replaceChildren(picker(a, b, (p) => (a = p)), h('span', { class: 'vs', html: icons.versus }), picker(b, a, (p) => (b = p)));
    const rows = headToHead(a, b);
    let wa = 0, wb = 0;
    table.replaceChildren(h('div', { class: 'vs-row head' }, h('span', {}, avatar(a, 48)), h('span', {}), h('span', {}, avatar(b, 48))));
    for (const r of rows) {
      if (r.winner === 'a') wa++; if (r.winner === 'b') wb++;
      table.append(h('div', { class: 'vs-row' },
        h('span', { class: r.winner === 'a' ? 'win' : '' }, r.a ? formatScore(r.board, r.a.value) : '–', r.winner === 'a' ? iconEl('star') : null),
        h('span', { class: 'mid' }, r.board.name),
        h('span', { class: r.winner === 'b' ? 'win' : '' }, r.winner === 'b' ? iconEl('star') : null, r.b ? formatScore(r.board, r.b.value) : '–')));
    }
    table.append(h('div', { class: 'vs-row total' }, h('span', {}, String(wa)), h('span', { class: 'mid' }, 'Wins'), h('span', {}, String(wb))));
  };
  render();
  wrap.append(pickers, table);
  return wrap;
}

function badges(players: Profile[]): HTMLElement {
  const wrap = h('div', { class: 'badges' });
  const held = weeklyBadges(players);
  wrap.append(h('h3', {}, 'This week'));
  const grid = h('div', { class: 'badge-grid' });
  for (const b of BADGES) {
    const holder = held.find((x) => x.badge.id === b.id)?.holder;
    grid.append(h('div', { class: `badge-tile${holder ? '' : ' none'}` }, h('span', { class: 'medal', html: icons.medal }), h('b', {}, b.title), holder ? avatar(holder, 44) : h('span', { class: 'soon' }, 'Up for grabs!')));
  }
  wrap.append(grid, h('h3', {}, 'Trophies'));
  const shelf = h('div', { class: 'shelf' });
  for (const p of players) {
    const got = new Set(trophiesOf(p).map((t) => t.id));
    const row = h('div', { class: 'shelf-row' }, avatar(p, 48));
    for (const t of TROPHIES) row.append(h('span', { class: `trophy${got.has(t.id) ? ' got' : ''}`, title: t.name, 'aria-label': `${t.name}${got.has(t.id) ? '' : ' (not yet)'}`, html: icons.trophy }));
    shelf.append(row);
  }
  wrap.append(shelf, h('p', { class: 'install-hint' }, TROPHIES.map((t) => t.name).join(' · ')));
  return wrap;
}

// ---------------------------------------------------------------- Weekly Challenge winner

/** Hands out any Weekly Challenge trophies that are due and shows who won. */
export function weeklyWinners(parent: HTMLElement): WeeklyAward[] {
  const won = settleWeekly(getSave());
  commit();
  if (!won.length) return won;
  const latest = won[won.length - 1];
  const { card, close } = overlay(parent, 'weekly-win');
  card.append(
    h('div', { class: 'rest-pic', html: icons.trophy }),
    h('h2', {}, `${latest.player.name} won the Weekly Challenge!`),
    avatar(latest.player, 110),
    h('p', { style: 'font-size:22px;margin:8px 0 0' }, latest.challenge.title),
    h('div', { class: 'row' }, button({ icon: 'tick', label: 'Hooray!', colour: 'green', big: true, onClick: close })),
  );
  confetti(parent, 80);
  sfx('cheer');
  return won;
}

// ---------------------------------------------------------------- Coming soon

export function soonCard(parent: HTMLElement, b: BuildingDef): void {
  const { card, close } = overlay(parent, 'soon-card');
  const pic = h('div', { class: 'soon-pic', html: BUILDING_ICONS[b.kind === 'soon' ? b.id : b.model === 'crooked_tower' ? 'tower' : b.model] ?? '' });
  card.style.background = `linear-gradient(180deg, color-mix(in srgb, ${b.colour} 30%, #FFF8EC), #FFF8EC 60%)`;
  card.append(
    h('div', { class: 'soon-builders' }, pic, h('span', { class: 'hammer', html: S(`<rect x="28" y="22" width="8" height="38" rx="3" fill="#A86B3C"/><rect x="12" y="8" width="40" height="16" rx="5" fill="#94A3B8"/>`) })),
    h('h2', {}, b.name),
    h('div', { class: 'soon-tag' }, 'Coming soon!'),
    h('p', { class: 'soon-teaser' }, b.teaser),
    h('div', { class: 'row' }, button({ icon: 'tick', label: 'OK', colour: 'green', big: true, onClick: close })),
  );
  sfx('pop');
}

// ---------------------------------------------------------------- Time for a rest

export function restCard(parent: HTMLElement, onMore: () => void, onDone: () => void): void {
  const p = requirePlayer();
  const { card, close } = overlay(parent, 'rest-card');
  const more = holdButton({ icon: 'plus', label: '15 more minutes', colour: 'orange', onHold: () => { addExtra(p, 15); sfx('sparkle'); close(); onMore(); } });
  card.append(
    h('div', { class: 'rest-pic', html: icons.moon }),
    h('h2', {}, 'Time for a rest!'),
    avatar(p, 110),
    h('p', { style: 'font-size:22px;margin:8px 0 0' }, 'Great playing today. Your town will be here tomorrow.'),
    h('div', { class: 'row' }, button({ icon: 'home', label: 'OK', colour: 'green', big: true, onClick: () => { close(); onDone(); } })),
    h('div', { class: 'grown-up-more' }, h('span', {}, 'Grown-ups: hold for 3 seconds'), more),
  );
  sfx('pop');
}

export function minutesLeftLabel(p: Profile): string | null {
  const s = secondsLeft(p);
  if (!limitMinutes() || !isFinite(s)) return null;
  return `${Math.max(0, Math.ceil(s / 60))} min left`;
}
export { commit };
