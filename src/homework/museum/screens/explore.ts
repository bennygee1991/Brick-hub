/** Explore: the picture cards, the real photos, then something to try at home. */
import { sfx } from '../../../core/audio';
import { photosFor } from '../../../discovery/photos';
import type { CardText, DiscoveryPack } from '../../../discovery/types';
import { button, h, iconEl } from '../../../ui/dom';
import type { MuseumApp } from '../app';

const sayCard = (t: CardText) => `${t.title}. ${t.text.map((x) => x.replace(/\*\*/g, '')).join(' ')} Wow! ${t.wow}`;

/** Key words can be tapped to see what they mean. `guess`: the word stays hidden until then. */
function richText(app: MuseumApp, line: string, words: Record<string, string> | undefined, meaning: HTMLElement, guess: boolean): HTMLElement {
  const p = h('p', {});
  line.split(/(\*\*.+?\*\*)/).forEach((bit) => {
    const m = bit.match(/^\*\*(.+)\*\*$/);
    if (!m) { if (bit) p.append(bit); return; }
    const w = m[1];
    const b = h('button', { class: `disc-key ${guess ? 'guess' : ''}`, type: 'button', 'aria-label': guess ? 'Hidden key word. Can you guess it? Tap to see.' : `What does ${w} mean?` }, guess ? '• • •' : w);
    b.addEventListener('click', () => {
      sfx('tap');
      b.textContent = w; b.classList.remove('guess'); b.setAttribute('aria-label', `What does ${w} mean?`);
      meaning.replaceChildren(h('b', {}, w), `: ${words?.[w] ?? ''}`);
      meaning.classList.add('on');
      void app.say(`${w} means ${words?.[w] ?? ''}`);
    });
    p.append(b);
  });
  return p;
}

const arrows = (app: MuseumApp, prev: HTMLElement, next: HTMLElement) => { app.onArrow = (dir) => (dir > 0 ? next : prev).click(); };

export function card(app: MuseumApp, p: DiscoveryPack, k: number): void {
  const { s } = app;
  app.up = () => app.go('exhibit', p);
  const plan = app.plan(), easy = plan.easy;
  const cd = p.cards[k];
  const t = easy ? cd.young : cd.older;
  const total = p.cards.length + photosFor(p.id).length + 1;
  const meaning = h('div', { class: 'disc-meaning', role: 'status' });
  const body = easy ? t.text.map((x) => h('p', {}, x)) : t.text.map((x) => richText(app, x, cd.words, meaning, plan.challenge));
  const hear = button({ icon: 'soundOn', aria: 'Read it to me', colour: 'blue', big: true, onClick: () => void app.say(sayCard(t)) });
  const prev = button({ icon: 'back', aria: k === 0 ? 'Back to the exhibit' : 'Back one', colour: 'white', round: true, onClick: () => (k === 0 ? app.go('exhibit', p) : app.go('card', p, k - 1)) });
  const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => (k < p.cards.length - 1 ? app.go('card', p, k + 1) : photosFor(p.id).length ? app.go('photos', p) : app.go('tryIt', p)) });
  s.main.replaceChildren(h('div', { class: `disc-card ${easy ? 'young' : ''}`, style: `--c:${p.colour}` },
    h('div', { class: 'disc-pic', html: cd.pic }),
    h('div', { class: 'disc-words' },
      h('h2', {}, t.title),
      ...body,
      meaning,
      h('div', { class: 'disc-wow' }, iconEl('star'), h('b', {}, 'Wow! '), t.wow),
      h('div', { class: 'fr-count' }, `${k + 1} of ${total}`),
      h('div', { class: 'row' }, prev, hear, next))));
  arrows(app, prev, next);
  // Ezra hears every card; Ebony-Rose reads, with the speaker there if she wants it
  app.tell(sayCard(t), easy ? undefined : t.title);
  next.focus();
}

/** Real photos, after the cards. */
export function photos(app: MuseumApp, p: DiscoveryPack, k = 0): void {
  const { s } = app;
  app.up = () => app.go('exhibit', p);
  const easy = app.plan().easy;
  const list = photosFor(p.id);
  const ph = list[k];
  const words = easy ? ph.young : ph.caption;
  const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => (k === 0 ? app.go('card', p, p.cards.length - 1) : app.go('photos', p, k - 1)) });
  const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => (k < list.length - 1 ? app.go('photos', p, k + 1) : app.go('tryIt', p)) });
  s.main.replaceChildren(h('div', { class: `disc-card mu-photo-card ${easy ? 'young' : ''}`, style: `--c:${p.colour}` },
    h('figure', { class: 'mu-photo big' }, h('img', { src: ph.src, alt: ph.alt })),
    h('div', { class: 'disc-words' },
      h('h2', {}, easy ? 'A real photo!' : 'Real photo'),
      h('p', {}, words),
      easy ? null : h('p', { class: 'mu-credit' }, `Photo: ${ph.credit}. ${ph.licence}.`),
      h('div', { class: 'fr-count' }, `Photo ${k + 1} of ${list.length}`),
      h('div', { class: 'row' }, prev, button({ icon: 'soundOn', aria: 'Read it to me', colour: 'blue', big: true, onClick: () => void app.say(words) }), next))));
  arrows(app, prev, next);
  app.tell(words, easy ? undefined : 'Here is a real photo.');
  next.focus();
}

export function tryIt(app: MuseumApp, p: DiscoveryPack): void {
  const { s } = app;
  app.up = () => app.go('exhibit', p);
  const easy = app.plan().easy;
  const t = p.tryAtHome;
  const text = easy ? t.young : t.older;
  const sources = easy ? null : h('div', { class: 'disc-sources' }, h('b', {}, 'Where we found this'),
    h('ul', {}, ...p.sources.map((x) => h('li', {}, `${x.site}: ${x.title}`))));
  const nPhotos = photosFor(p.id).length;
  const last = p.cards.length + nPhotos + 1;
  const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => (nPhotos ? app.go('photos', p, nPhotos - 1) : app.go('card', p, p.cards.length - 1)) });
  const go = button({ icon: 'tick', label: 'Done', colour: 'green', big: true, onClick: () => app.stageThen(p, 'explore') });
  s.main.replaceChildren(h('div', { class: `disc-card ${easy ? 'young' : ''}`, style: `--c:${p.colour}` },
    h('div', { class: 'disc-pic', html: t.pic }),
    h('div', { class: 'disc-words' },
      h('h2', {}, 'Try it at home'),
      h('p', {}, text),
      t.grownUp ? h('p', { class: 'disc-grownup' }, h('b', {}, 'For grown-ups: '), t.grownUp) : null,
      sources,
      h('div', { class: 'fr-count' }, `${last} of ${last}`),
      h('div', { class: 'row' }, prev, button({ icon: 'soundOn', aria: 'Read it to me', colour: 'blue', big: true, onClick: () => void app.say(`Try it at home. ${text}`) }), go))));
  arrows(app, prev, go);
  app.tell(`Try it at home. ${text}`, easy ? `Try it at home! ${text}` : 'Try it at home!');
  go.focus();
}
