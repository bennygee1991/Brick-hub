/**
 * The Sticker Book: a felt scrapbook with a page for each world. Won stickers
 * sit in their slots; empty slots show a faint picture and say how to win it.
 */
import { sfx } from '../core/audio';
import { hasEarned, earn } from '../core/rewards';
import type { Profile } from '../core/types';
import { progressFor, settingsFor, type Child } from '../family/family';
import { BISCUIT_ART, BISCUIT_STICKER } from './biscuit';
import { FLOWER_STICKER } from './flowerBox';
import { TICKET_ICON } from '../family/art';
import { backing } from '../core/spriteImage';
import { button, h, iconEl } from '../ui/dom';
import { ACTIVITIES, shownTables, type ActivityId } from './activities';
import { playSticker } from './play/play';
import { CLAW_CLEANER, plaqueArt } from './arcade/art';
import { cabinetsFor } from './arcade/cabinets';
import { prizeSticker, prizesFor } from './arcade/prizes';
import { shell } from './practice';
import { QUEST } from './quest/world';
import { ROCKET } from './rocket/world';
import { dress as dressLayers } from './spell/sprites';
import { hush, speak } from './speech';
import { award, hubArt, PLAN_STICKER, stickerEl, type StickerKind } from './stickers';
import { WORKSHOP } from './workshop/world';
import { MISSION_ICONS, MISSION_SIZE, partsGot, partName, PASS, stationsFor, trackOf, type Station, type StationRecord, type WorldConfig } from './worlds/world';

export interface Sticker {
  id: string;
  world: 'rocket' | 'workshop' | 'quest' | 'arcade' | 'hub';
  name: string;
  art: string;
  kind: StickerKind;
  /** Spoken when its slot is empty. */
  how: string;
  /** Its picture already says how it was won, so it has no corner badge. */
  plain?: boolean;
}
export interface Page { id: Sticker['world']; name: string; colour: string; art: string; columns: number; stickers: Sticker[] }

const WORLDS: { table: ActivityId; cfg: WorldConfig<Station> }[] = [
  { table: 'rocket', cfg: ROCKET as unknown as WorldConfig<Station> },
  { table: 'tables', cfg: WORKSHOP as unknown as WorldConfig<Station> },
  { table: 'maths3', cfg: QUEST as unknown as WorldConfig<Station> },
];
export const BADGE: Record<StickerKind, string> = { watch: MISSION_ICONS.watch, mission: MISSION_ICONS.own, extra: MISSION_ICONS.extra, special: '' };

/** The Learning Arcade's page: stickers from the Prize Counter, an empty claw, and a gold plaque for each cabinet. */
function arcadePage(young: boolean): Page {
  const at = (x: Omit<Sticker, 'world' | 'kind'>): Sticker => ({ ...x, world: 'arcade', kind: 'special' });
  return { id: 'arcade', name: ACTIVITIES.arcade.name, colour: ACTIVITIES.arcade.colour, art: ACTIVITIES.arcade.icon, columns: 4, stickers: [
    ...prizesFor(young).filter((p) => p.kind === 'sticker').map((p) => at({ id: prizeSticker(p.id), name: p.name, art: p.art, how: `Choose the ${p.name} at the Prize Counter in the Learning Arcade.` })),
    at({ id: 'arcade:claw', name: 'Claw Cleaner', art: CLAW_CLEANER, how: 'Get every question out of the Second-Go Claw.' }),
    ...cabinetsFor(young).filter((x) => x.id !== 'review').map((x) => at({ id: `arcade:plaque:${x.id}`, name: `${x.name} gold plaque`, art: plaqueArt('gold', x.screen), how: `Play ${x.name} lots of times to win its gold plaque.` })),
  ] };
}

/** The stickers this child can win, a page for each world they can see (or already have stickers from). */
export function pagesFor(c: Child): Page[] {
  const track = trackOf(c.yearGroup), seen = shownTables(c), have = progressFor(c.key).stickers ?? {};
  const pages = WORLDS.flatMap(({ table, cfg }): (Page & { table: ActivityId })[] => {
    const ST = stationsFor(cfg, track), extra = cfg.extra?.name ?? 'Extra';
    const row = (kind: 'watch' | 'mission' | 'extra', name: (s: Station) => string, how: (s: Station) => string): Sticker[] =>
      ST.map((s) => ({ id: `${cfg.id}:${s.id}:${kind}`, world: cfg.id, name: name(s), art: cfg.stickerArt?.(s, kind, track) ?? cfg.art(s, false), kind, plain: !!cfg.stickerArt, how: how(s) }));
    const more: Sticker[] = [
      ...(cfg.games ?? []).map((g): Sticker => ({ id: playSticker(cfg.id, g.id), world: cfg.id, name: `Playing ${g.name}`, art: g.icon, kind: 'special', how: `Play ${g.name} to the end.` })),
      ...(cfg.specials?.(track, c, have) ?? []).map((x): Sticker => ({ ...x, world: cfg.id, kind: 'special' })),
    ];
    const own = cfg.stationStickers && ST.map((s) => cfg.stationStickers!(s, track));
    const first = {
      id: cfg.id, name: cfg.pageName?.(track) ?? cfg.title, colour: cfg.colour, art: cfg.icon, columns: ST.length, table,
      stickers: own ? own[0].flatMap((_, k) => own.map((mine): Sticker => ({ ...mine[k], world: cfg.id, kind: 'mission', plain: true }))) : [
        ...row('watch', (s) => `Watching ${cfg.helperName} at ${s.name}`, (s) => `Finish Watch ${cfg.helperName} at ${s.name}.`),
        ...row('mission', (s) => `${s.name}, all on your own`, (s) => `Play On my own at ${s.name}, and win ${partName(cfg, c, s)}.`),
        ...row('extra', (s) => `${extra} at ${s.name}`, (s) => `Win ${partName(cfg, c, s)} at ${s.name}, then play ${extra}.`),
      ],
    };
    // A few extra go underneath; a lot of them get a page of their own, so none are too small to tap
    if (more.length <= 2 && !own) return [{ ...first, stickers: [...first.stickers, ...more] }];
    // Eight places across is too small for the youngest: half of them to a page
    const half = Math.ceil(ST.length / 2), split = track === 'R' && ST.length > 6;
    const halves = split ? [0, 1].map((k) => ({ ...first, columns: half, stickers: first.stickers.filter((_, i) => Math.floor((i % ST.length) / half) === k) })) : [first];
    return [...halves, { ...first, name: `${cfg.title} adventures`, columns: more.length > 4 ? 4 : more.length, stickers: more }];
  });
  const shown: Page[] = pages.filter((p) => seen.includes(p.table) || pages.some((q) => q.table === p.table && q.stickers.some((s) => have[s.id])));
  const arcade = arcadePage(track === 'R');
  if (seen.includes('arcade') || arcade.stickers.some((s) => have[s.id])) shown.push(arcade);
  shown.push({ id: 'hub', name: 'My classroom', colour: '#E5484D', art: hubArt('ticket', TICKET_ICON), columns: 2, stickers: [
    { id: 'hub:ticket', world: 'hub', name: 'Your first train ticket', art: hubArt('ticket', TICKET_ICON), kind: 'special', how: 'Fill up the stars on the whiteboard to win a train ticket.' },
    { id: PLAN_STICKER.id, world: 'hub', name: "Finishing Today's Plan", art: PLAN_STICKER.art, kind: 'special', how: 'Do all three cards on the whiteboard in one day.' },
    { id: BISCUIT_STICKER, world: 'hub', name: 'Feeding Biscuit', art: hubArt('biscuit', BISCUIT_ART), kind: 'special', how: 'Win a train ticket, then give Biscuit the carrot.' },
    { id: FLOWER_STICKER.id, world: 'hub', name: 'A big flower bed', art: hubArt('flowers', FLOWER_STICKER.art), kind: 'special', how: 'Practise on thirty different days to fill the window box with flowers.' },
  ] });
  return shown;
}

/** Coins for a page with every sticker. */
export const PAGE_COINS = 50;
/**
 * Finished pages bring coins in Brick Town, once for each page. Each page is known by its first
 * sticker, so pages with the same name are not mixed up. Returns the coins really paid.
 */
export function payPages(c: Child, player: Profile | undefined): number {
  if (!player || settingsFor(c.key).learningCoins === false) return 0;
  const have = progressFor(c.key).stickers ?? {};
  return pagesFor(c).filter((p) => p.stickers.length && p.stickers.every((s) => have[s.id])).map((p) => ({ id: `learn:${p.stickers[0].id}`, amount: PAGE_COINS, source: 'learn' }))
    .reduce((n, pay) => n + (hasEarned(player, pay.id) ? 0 : earn(player, pay)), 0);
}

/** Everything done before there were stickers gets its sticker, quietly. */
export function catchUp(c: Child): void {
  const p = progressFor(c.key), track = trackOf(c.yearGroup), today = new Date().toISOString().slice(0, 10);
  for (const { cfg } of WORLDS) for (const st of stationsFor(cfg, track)) {
    const rec = (p as unknown as Record<string, Record<string, StationRecord> | undefined>)[cfg.id]?.[`${track}:${st.id}`];
    if (!rec) continue;
    if (rec.watched && !cfg.stationStickers) award(c, `${cfg.id}:${st.id}:watch`, null, today);
    if (rec.part) award(c, `${cfg.id}:${st.id}:mission`, null, rec.part);
    if ((rec.extra ?? 0) >= PASS(MISSION_SIZE.extra)) award(c, `${cfg.id}:${st.id}:extra`, null, today);
  }
  for (const { cfg } of WORLDS) for (const x of cfg.earned?.(p, track) ?? []) award(c, x.id, null, today);
  const first = Object.keys(p.days).filter((d) => p.days[d].ticket).sort()[0];
  if (first) award(c, 'hub:ticket', null, first);
}

export function openStickerBook(parent: HTMLElement, c: Child, onClose: () => void): () => void {
  catchUp(c);
  const young = trackOf(c.yearGroup) === 'R';
  const pages = pagesFor(c);
  const s = shell(parent, { title: 'Sticker Book', icon: `<span class="icon">${iconEl('book').innerHTML}</span>`, colour: '#F2729B', cls: 'sticker-book', young, onClose: () => leave() });
  let at = 0;
  const say = (t: string) => { s.setAgain(() => void speak(t)); void speak(t); };
  const leave = () => { removeEventListener('keydown', onKey); hush(); s.close(); onClose(); };
  const turn = (d: number) => { const n = Math.max(0, Math.min(pages.length - 1, at + d)); if (n === at) return; at = n; sfx('page'); draw(d); };

  function draw(d = 0) {
    const pg = pages[at], have = progressFor(c.key).stickers ?? {};
    const won = pg.stickers.filter((x) => have[x.id]).length;
    const world = WORLDS.find((w) => w.cfg.id === pg.id)?.cfg;
    const slots = pg.stickers.map((x) => {
      const got = !!have[x.id];
      const b = h('button', { class: `sticker-slot${got ? ' got' : ''}`, type: 'button', 'data-sticker': x.id, 'aria-label': got ? x.name : `Empty. ${x.how}` }, stickerEl(x.art, x.kind, x.plain ? '' : BADGE[x.kind]));
      b.addEventListener('click', () => { sfx('tap'); say(got ? `${x.name}!` : x.how); });
      return b;
    });
    const track = trackOf(c.yearGroup);
    const left = h('div', { class: 'sb-page left' },
      world?.rewardPicture ? h('div', { class: 'sb-world' }, world.rewardPicture(partsGot(world, c, track), '', c)) : h('div', { class: 'sb-world', html: world ? world.reward(partsGot(world, c, track), undefined, stationsFor(world, track), c) : pg.art }),
      h('b', { class: 'sb-name' }, pg.name), h('span', { class: 'sb-count' }, `${won} / ${pg.stickers.length}`));
    const right = h('div', { class: `sb-page right${pg.stickers.length === pg.columns ? ' one' : ''}`, style: `--cols:${pg.columns};--rows:${Math.ceil(pg.stickers.length / pg.columns)}` }, ...slots);
    const arrow = (dir: -1 | 1) => { const b = button({ icon: dir < 0 ? 'back' : 'play', aria: dir < 0 ? 'Page before' : 'Next page', colour: 'white', round: true, onClick: () => turn(dir) }); b.classList.add('sb-arrow'); b.disabled = !pages[at + dir]; return b; };
    const spread = h('div', { class: `sb-spread${d ? (d > 0 ? ' next' : ' prev') : ''}`, style: `--act:${pg.colour}` }, left, right);
    dressLayers(left);
    void backing(spread, 'classroom', 'book', 'book_spread', 'sb-felt');
    s.main.replaceChildren(arrow(-1), spread, arrow(1));
    say(won === pg.stickers.length ? `${pg.name}. You have every sticker!` : won ? `${pg.name}. You have ${won} sticker${won === 1 ? '' : 's'}!` : `${pg.name}. Tap a sticker to find out how to win it.`);
  }
  // Swiping turns the page too
  let from: number | null = null;
  s.main.addEventListener('pointerdown', (e) => { from = e.clientX; });
  s.main.addEventListener('pointerup', (e) => { if (from !== null && Math.abs(e.clientX - from) > 60) turn(e.clientX < from ? 1 : -1); from = null; });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); else if (e.key === 'Escape') leave(); else return;
    e.preventDefault();
  };
  addEventListener('keydown', onKey);
  draw();
  return leave;
}
