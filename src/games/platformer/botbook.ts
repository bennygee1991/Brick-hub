/**
 * The Bot Book: a page of stickers for each world. A friend who is home is a colour sticker with
 * a name and something to say. One still to find is a silver outline, beside a picture of its level.
 */
import { sfx } from '../../core/audio';
import { hush, speak } from '../../core/speak';
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import { h } from '../../ui/dom';
import { bossOf } from './bosses';
import { gearIcon, robotHead } from './hud';
import { JOBS } from './jobs';
import { doorNumber, WORLDS, type LevelDef, type WorldDef } from './levels';
import { isUnlocked, levelProgress, progress } from './progress';
import { PRANKS } from './silly';
import { SILLY_ICONS } from './looksIcons';
import { openSheet } from './sheet';

const base = import.meta.env.BASE_URL;
/** The picture of a level, from its start (npm run bolt-pictures). */
export const levelImage = (lv: LevelDef): HTMLElement => {
  const im = h('img', { src: `${base}assets/bolt/${lv.id}.webp`, alt: '', draggable: 'false' });
  im.addEventListener('error', () => im.remove());
  return im;
};
const botImage = (id: string, colour: string): HTMLElement => {
  const im = h('img', { src: `${base}assets/bolt/bot-${id}.webp`, alt: '', draggable: 'false' });
  im.addEventListener('error', () => im.replaceWith(h('span', { html: robotHead(colour, true) })));
  return im;
};

/** The levels with friends in them. */
const pageLevels = (w: WorldDef): LevelDef[] => [...w.levels, ...(w.bonus ? [w.bonus] : [])];

/** Home, and not yet stuck in the book. */
export const newStickers = (p: Profile): string[] => {
  const { stickers } = progress(p);
  return WORLDS.flatMap((w) => pageLevels(w).flatMap((l) => levelProgress(p, l.id).rescued)).filter((id) => JOBS[id] && !stickers.includes(id));
};
/** Everyone in this world is home, and its boss is beaten. */
export const pageFull = (p: Profile, w: WorldDef): boolean => pageLevels(w).every((l) => l.tinkerbots.every((b) => levelProgress(p, l.id).rescued.includes(b.id))) && (!w.boss || levelProgress(p, w.boss.id).done);

export function openBook(parent: HTMLElement, p: Profile, onClose: () => void): () => void {
  const s = openSheet(parent, { cls: 'bt-book', title: 'Bot Book', onClose });
  const fresh = newStickers(p);
  // Opens where there is something new to stick in, or at the last world reached
  let page = Math.max(0, WORLDS.findIndex((w) => (fresh.length ? pageLevels(w).some((l) => l.tinkerbots.some((b) => fresh.includes(b.id))) : false)));
  if (!fresh.length) WORLDS.forEach((w, i) => { if (w.levels.some((l) => levelProgress(p, l.id).rescued.length)) page = i; });
  const tabs = h('div', { class: 'bt-tabs' }), left = h('div', { class: 'bt-leaf' }), right = h('div', { class: 'bt-leaf who' });
  s.corner.append(tabs);
  s.body.append(h('div', { class: 'bt-spread' }, left, right));
  const say = (t: string) => { hush(); void speak(t); };

  const show = (id: string, colour: string) => {
    const j = JOBS[id];
    right.replaceChildren(h('span', { class: 'bt-big' }, botImage(id, colour)), h('b', {}, j.name), h('p', {}, `“${j.line}”`));
  };
  const bossTile = (lv: LevelDef) => {
    const beat = levelProgress(p, lv.id).done;
    const b = h('button', { type: 'button', class: `bt-boss${beat ? ' got' : ''}`, 'aria-label': beat ? bossOf(lv)!.name : 'Still to come' }, beat ? levelImage(lv) : '?');
    b.addEventListener('click', () => { sfx(beat ? 'chirp' : 'land'); if (!beat) return; right.replaceChildren(h('span', { class: 'bt-big at' }, levelImage(lv)), h('b', {}, bossOf(lv)!.name), h('p', {}, bossOf(lv)!.won)); say(`${bossOf(lv)!.name}. ${bossOf(lv)!.won}`); });
    return b;
  };
  /** The Silly Switch in each level: what it does, once it has been found. */
  const sillyTile = (lv: LevelDef) => {
    const k = lv.kit?.find((x) => x.type === 'silly');
    if (!k || k.type !== 'silly') return null;
    const got = !!levelProgress(p, lv.id).silly;
    const b = h('button', { type: 'button', class: `bt-silly${got ? ' got' : ''}`, 'aria-label': got ? PRANKS[k.prank].name : 'A Silly Switch, still to find', html: got ? SILLY_ICONS[k.prank] : SILLY_ICONS.none });
    b.addEventListener('click', () => {
      sfx(got ? 'kazoo' : 'land');
      right.replaceChildren(h('span', { class: 'bt-big', html: got ? SILLY_ICONS[k.prank] : SILLY_ICONS.none }), h('b', {}, got ? PRANKS[k.prank].name : 'Silly Switch'), h('p', {}, got ? PRANKS[k.prank].line : `Hiding in ${lv.name}!`));
      say(got ? PRANKS[k.prank].line : `A Silly Switch is hiding in ${lv.name}! Give it a Bonk!`);
    });
    return b;
  };
  const draw = (peel: boolean) => {
    const w = WORLDS[page];
    tabs.replaceChildren(...WORLDS.map((x, i) => {
      const b = h('button', { type: 'button', class: `bt-tab${i === page ? ' on' : ''}`, style: `background:${x.hubPath.colour}`, 'aria-label': x.name, 'aria-pressed': String(i === page) }, String(i + 1));
      b.addEventListener('click', () => { page = i; sfx('whoosh'); draw(true); });
      return b;
    }));
    const full = pageFull(p, w);
    for (const l of [left, right]) l.classList.toggle('full', full);
    let n = 0;
    const stuck: string[] = [];
    left.replaceChildren(h('h3', {}, w.name), ...pageLevels(w).map((lv) => h('div', { class: 'bt-slots' },
      h('span', { class: 'bt-where' }, levelImage(lv), h('i', { style: `background:${doorNumber(lv) ? w.hubPath.colour : '#FFD84D'}` }, ...(doorNumber(lv) ? [String(doorNumber(lv))] : [h('span', { html: gearIcon(true) })]))),
      ...lv.tinkerbots.map((b) => {
        const home = levelProgress(p, lv.id).rescued.includes(b.id);
        if (!home) {
          const q = h('button', { type: 'button', class: 'bt-slot', 'aria-label': `Still to find, in ${lv.name}` }, '?');
          q.addEventListener('click', () => { sfx('land'); right.replaceChildren(h('span', { class: 'bt-big at' }, levelImage(lv)), h('b', {}, 'Who is it?'), h('p', {}, lv === w.bonus ? 'Look behind the Gear Door!' : `Look in ${lv.name}!`)); say(lv === w.bonus && !isUnlocked(p, lv.id) ? 'Someone is behind the Gear Door! Find three Golden Gears!' : `Someone is stuck in ${lv.name}! Can you find them?`); });
          return q;
        }
        const isNew = peel && fresh.includes(b.id);
        const st = h('button', { type: 'button', class: `bt-slot got${isNew ? ' new' : ''}`, 'aria-label': JOBS[b.id].name }, botImage(b.id, b.colour));
        if (isNew) { st.style.animationDelay = `${0.35 + n++ * 0.28}s`; stuck.push(b.id); }
        st.addEventListener('click', () => { sfx('chirp'); show(b.id, b.colour); say(`${JOBS[b.id].name}. ${JOBS[b.id].line}`); });
        return st;
      }), lv === w.bonus && w.boss ? bossTile(w.boss) : null, sillyTile(lv))));
    // The first friend who is home (or the newest) has the other page to start with
    const star = pageLevels(w).flatMap((l) => l.tinkerbots).filter((b) => levelProgress(p, worldLevelOf(w, b.id)).rescued.includes(b.id));
    const first = star.find((b) => stuck.includes(b.id)) ?? star[0];
    if (first) show(first.id, first.colour); else right.replaceChildren(h('span', { class: 'bt-big at' }, levelImage(w.levels[0])), h('b', {}, 'Who will you find?'));
    if (w.boss && !w.bonus) left.append(bossTile(w.boss));
    if (stuck.length) {
      progress(p).stickers.push(...stuck);
      for (const id of stuck) fresh.splice(fresh.indexOf(id), 1);
      commit();
      sfx('pop');
    }
    return stuck;
  };
  const stuck = draw(true);
  say(stuck.length ? `${stuck.length === 1 ? 'A new sticker' : `${stuck.length} new stickers`} for the Bot Book!` : 'The Bot Book! Tap a sticker to say hello!');
  return s.close;
}
const worldLevelOf = (w: WorldDef, bot: string): string => pageLevels(w).find((l) => l.tinkerbots.some((b) => b.id === bot))!.id;
