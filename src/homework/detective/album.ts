/** Two albums: the casebook, with a sticker for every word, and Who's Who, with a card for every mystery friend. */
import { sfx } from '../../core/audio';
import { progressFor } from '../../family/family';
import { activeWords } from '../../family/wordLists';
import { button, h, htmlEl } from '../../ui/dom';
import { speak } from '../speech';
import { sayWord } from '../trickyWords';
import type { Desk } from './agency';
import * as A from './art';
import { word3 } from './bank';
import { friendPic, FRIENDS } from './friends';
import { detectiveOf } from './save';
import { HOODS, STORIES } from './stories';
import { sentenceOf } from './words';

export function openCasebook(d: Desk): void {
  const live = d.go('book'), { c, young, s } = d, save = detectiveOf(c), all = activeWords(c.key, 'tricky');
  const state = (w: string) => { const ws = progressFor(c.key).words[w.toLowerCase()]; return ws?.known ? 'solved' : ws && ws.right + ws.wrong > 0 ? 'oncase' : 'fresh'; };
  const count = (k: string) => all.filter((w) => state(w) === k).length;
  // A word tried before there was a Puzzle Lane belongs to the first neighbourhood
  const pageOf = (w: string) => (state(w) === 'fresh' ? HOODS.length : save.met[w.toLowerCase()] ?? 0);
  const pages = [...HOODS.map((x, i) => ({ name: x.name, colour: x.colour, words: all.filter((w) => pageOf(w) === i) })), { name: 'Still to find', colour: '#CBD5E1', words: all.filter((w) => pageOf(w) === HOODS.length) }].filter((p, i) => p.words.length || i === 0);
  let at = 0;
  const sticker = (w: string) => {
    const b = h('button', { class: `dt-sticker ${state(w)}${w.length > 7 ? ' long' : w.length > 5 ? ' mid' : ''}`, type: 'button', 'data-word': w }, h('b', {}, w));
    b.addEventListener('click', () => {
      sfx('tap'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      void sayWord(c, w).then(() => { if (!live()) return; const sn = sentenceOf(c, w), m = word3(w); return m && !young ? speak(`It means ${m.meaning}.`) : sn ? speak(sn, { rate: 0.85 }) : undefined; });
    });
    return b;
  };
  const page = h('div', { class: 'dt-page' }), name = h('h2', {});
  const turn = (to: number, by = 0) => {
    at = (to + pages.length) % pages.length;
    const p = pages[at];
    name.textContent = p.name; page.style.setProperty('--hood', p.colour);
    page.classList.remove('from-l', 'from-r'); void page.offsetWidth; if (by) page.classList.add(by > 0 ? 'from-r' : 'from-l');
    page.replaceChildren(...(p.words.length ? p.words.map(sticker) : [h('p', { class: 'dt-small' }, young ? 'Solve a case to get stickers!' : 'Solve a case to put stickers here.')]));
    page.scrollTop = 0;
  };
  const arrow = (by: number) => button({ icon: by < 0 ? 'back' : 'play', aria: by < 0 ? 'Page before' : 'Next page', colour: 'orange', round: true, big: true, onClick: () => { sfx('whoosh'); turn(at + by, by); void speak(pages[at].name); } });
  const tally = (k: string, n: number, label: string) => h('span', { class: `dt-tally ${k}` }, h('i'), `${n} ${label}`);
  s.main.replaceChildren(h('div', { class: 'dt-book' },
    h('div', { class: 'dt-book-head' }, htmlEl(A.CASEBOOK), name, tally('solved', count('solved'), 'solved'), tally('oncase', count('oncase'), 'on the case'), tally('fresh', count('fresh'), 'to find')),
    h('div', { class: 'dt-book-body' }, pages.length > 1 ? arrow(-1) : null, page, pages.length > 1 ? arrow(1) : null)));
  // Opens at the first page with something on it
  turn(Math.max(0, pages.findIndex((p) => p.words.length)));
  d.keys((e) => { if (pages.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const by = e.key === 'ArrowLeft' ? -1 : 1; turn(at + by, by); } });
  const line = `${count('solved')} words solved. ${count('oncase')} on the case. Tap a word to hear it.`;
  s.setAgain(() => void speak(line)); void speak(line);
  (page.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true });
}

export function openWhosWho(d: Desk): void {
  const live = d.go('who'), { c, s } = d, save = detectiveOf(c);
  const cards = HOODS.flatMap((hood) => FRIENDS.filter((f) => f.hood === hood.id).map((f) => {
    const met = save.friends.includes(f.id), story = STORIES.find((x) => x.friend === f.id && save.solved.includes(x.id)) ?? STORIES.find((x) => x.friend === f.id)!;
    const b = h('button', { class: `dt-friend${met ? '' : ' grey'}`, type: 'button', 'data-friend': f.id, 'aria-label': met ? f.name : 'Not found yet', style: `--hood:${hood.colour}` }, h('span', { html: friendPic(f.id) }), h('b', {}, met ? f.name : '?'));
    b.addEventListener('click', () => {
      sfx('tap'); b.classList.remove('dance'); void b.offsetWidth; b.classList.add('dance');
      if (!met) { void speak('Who could it be? Solve more mysteries to find out!'); tell('?', 'Solve more mysteries to find out!'); return; }
      tell(f.name, `${story.reveal} Likes ${f.likes}.`);
      void speak(`${f.name}. ${story.reveal}`).then(() => { if (live()) return speak(`Likes ${f.likes}.`); });
    });
    return b;
  }));
  const about = h('div', { class: 'dt-about', role: 'status' });
  const tell = (n: string, t: string) => about.replaceChildren(h('b', {}, n), h('span', {}, t));
  const line = `You have met ${save.friends.length} of ${FRIENDS.length} friends. Tap one!`;
  tell(`${save.friends.length} of ${FRIENDS.length}`, 'friends found. Tap one!');
  s.main.replaceChildren(h('div', { class: 'dt-whos' }, about, h('div', { class: 'dt-friends' }, ...cards)));
  s.setAgain(() => void speak(line)); void speak(line);
  cards[0].focus({ preventScroll: true });
}
