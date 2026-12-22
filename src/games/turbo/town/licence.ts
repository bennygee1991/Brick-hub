/**
 * The Turbo Licence: a book of everything won so far. A cover, a page for each
 * circuit (three track lengths, three stars each, best laps), and the trophies.
 * Turn the pages with the big arrows, a swipe or the arrow keys. More pages can
 * be added to the list as new things to collect arrive.
 */
import { button, h, iconEl } from '../../../ui/dom';
import { getSave } from '../../../core/state';
import { BOARDS, familyTop } from '../../../core/leaderboards';
import { sfx } from '../../../core/audio';
import { trackThumb } from '../race/thumbs';
import { fmtTime } from '../race/raceHud';
import { CHASES, CUPS, chaseDone, countStars, starTotal, starsOn, type Wallet } from '../economy/rules';
import { TRACKS, type Layout, type TrackDef } from '../world/tracks';
import { roadPicture, starRow } from '../ui/pictures';
import { say, type Spoken } from '../ui/say';
import { CAST, PAWS, type CastId } from '../story/cast';

const LAYOUTS: Layout[] = ['short', 'standard', 'long'];
const WORD: Record<Layout, string> = { short: 'Short', standard: 'Normal', long: 'Long' };
export const ALL = TRACKS.length * LAYOUTS.length * 3;

export interface Page { title: string; say: string; draw(): HTMLElement }
export interface LicenceOptions {
  card(title: string, sub: string, pic: HTMLElement | null, body: HTMLElement[], actions?: HTMLElement[], withBack?: boolean, spoken?: Spoken): () => void;
  wallet: Wallet; driver: string; little: boolean; carPic: HTMLElement;
  /** A picture of someone from Cup Week, for their sticker. */
  portrait(who: CastId): string;
}

const many = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;
const circuitStars = (w: Wallet, t: TrackDef) => LAYOUTS.reduce((n, l) => n + countStars(starsOn(w, t.id, l)), 0);

export function licencePages(o: Pick<LicenceOptions, 'wallet' | 'driver' | 'little' | 'carPic' | 'portrait'>): Page[] {
  const w = o.wallet, total = starTotal(w);
  const cover: Page = {
    title: o.driver || 'Turbo driver', say: `This is your Turbo Licence! You have ${many(total, 'star')}.`,
    draw: () => h('div', { class: 'tt-cover' }, o.carPic, h('span', { class: 'total', 'aria-label': `${total} of ${ALL} stars` }, iconEl('star'), o.little ? String(total) : `${total} of ${ALL}`),
      h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width:${(total / ALL) * 100}%` }))),
  };
  const circuit = (t: TrackDef): Page => ({
    title: t.name, say: `${t.name}! ${many(circuitStars(w, t), 'star')} out of nine.`,
    draw: () => {
      const board = BOARDS.find((b) => b.board === `turbo-${t.id}-lap`), top = board && familyTop(getSave().players, board)[0];
      const rows = LAYOUTS.map((l) => {
        const lap = w.best[`${t.id}:${l}`];
        return h('div', { class: 'row', role: 'group', 'aria-label': `${WORD[l]} track` }, h('span', { html: roadPicture(l) }), starRow(starsOn(w, t.id, l)), ...(o.little ? [] : [h('span', { 'aria-label': lap ? `Best lap ${fmtTime(lap)}` : 'No lap yet' }, lap ? fmtTime(lap) : '-')]));
      });
      return h('div', {}, h('div', { class: 'tt-circuit' }, trackThumb(t, 'standard', 192), h('div', { class: 'rows' }, ...rows)),
        ...(o.little ? [] : [h('p', { class: 'facts' }, `Star challenge: ${t.challenge.toLowerCase()}`), ...(top ? [h('p', { class: 'facts' }, `Family best: ${fmtTime(top.entry.value)} by ${top.player.name}`)] : [])]));
    },
  });
  const cups = CUPS.filter((c) => w.cups?.[c.id]).length;
  const trophies: Page = {
    title: 'Trophies', say: cups ? `Your trophies! You have won ${cups} of the four cups.` : 'This is where your trophies go. Win a cup to get one!',
    draw: () => h('div', { class: 'tt-shelf' }, ...CUPS.map((c) => { const got = w.cups?.[c.id]; return h('span', { class: got ?? 'none', 'aria-label': `${c.name}: ${got ? `${got} trophy` : 'not won yet'}` }, iconEl('trophy'), c.name); })),
  };
  const caught = CHASES.filter((c) => chaseDone(w, c.n)).length;
  const stickers: Page = {
    title: 'Chase stickers', say: caught ? `You have ${many(caught, 'chase sticker')}! ${caught < 3 ? 'There are three to collect.' : 'You have them all!'}` : 'This is where your chase stickers go. Catch the Sticky Paws to win one!',
    draw: () => h('div', { class: 'tt-shelf tt-stickers' }, ...CHASES.map((c, i) => { const got = chaseDone(w, c.n), t = w.chases?.[String(c.n)]; return h('span', { class: got ? '' : 'none', 'aria-label': `${CAST[PAWS[i]].name}: ${got ? 'sticker won' : 'not won yet'}` }, h('img', { src: o.portrait(PAWS[i]), alt: '' }), CAST[PAWS[i]].name, ...(t && !o.little ? [h('small', {}, fmtTime(t))] : [])); })),
  };
  return [cover, ...TRACKS.map(circuit), trophies, stickers];
}

export function openLicence(o: LicenceOptions): void {
  const pages = licencePages(o);
  let at = 0;
  const title = h('h3', {}, ''), body = h('div', {}), page = h('div', { class: 'tt-page', 'aria-live': 'polite' }, title, body);
  const back = button({ icon: 'back', aria: 'Page before', colour: 'orange', onClick: () => turn(-1) });
  const next = button({ icon: 'play', aria: 'Next page', colour: 'orange', onClick: () => turn(1) });
  for (const b of [back, next]) b.classList.add('tt-turn');
  const show = () => {
    title.textContent = pages[at].title; body.replaceChildren(pages[at].draw());
    (back as HTMLButtonElement).disabled = at === 0; (next as HTMLButtonElement).disabled = at === pages.length - 1;
  };
  const turn = (by: number) => {
    const to = Math.max(0, Math.min(pages.length - 1, at + by));
    if (to === at) return;
    at = to; sfx('whoosh'); show();
    if (o.little) say(pages[at].say);
  };
  const book = h('div', { class: 'tt-book' }, back, page, next);
  let from: number | null = null;
  page.addEventListener('pointerdown', (e) => { from = e.clientX; });
  page.addEventListener('pointerup', (e) => { if (from !== null && Math.abs(e.clientX - from) > 50) turn(e.clientX < from ? 1 : -1); from = null; });
  page.addEventListener('pointercancel', () => { from = null; });
  show();
  o.card('Turbo Licence', 'Every star and trophy you have won.', null, [book], [], true, () => pages[at].say);
  // The focus starts on the card's own button, so listen on the whole card
  book.closest('.tt-place')?.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); turn(k === 'ArrowRight' ? 1 : -1); }
  });
}
