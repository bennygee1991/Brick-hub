/**
 * French (Ebony-Rose): numbers, greetings, colours, "how are you?" and names.
 * Each topic has Learn (picture cards, the French said by the tablet's own
 * French voice, with a say-it-like guide) and a Quiz (hear it and pick the
 * picture, or see the picture and pick the French). Answers count towards
 * today's goal like every other table.
 */
import { sfx } from '../core/audio';
import { progressFor, touchProgress, type Child, type Ticket } from '../family/family';
import { button, h, htmlEl } from '../ui/dom';
import { ACTIVITY_ICONS } from './activities';
import { countAnswer, countRound, endCard, shell, shuffled } from './practice';
import { hasFrench, speak } from './speech';

export interface FrenchItem {
  fr: string;
  en: string;
  /** Say it like this (for English readers). */
  sound: string;
  pic: string;
}
export interface FrenchTopic { id: string; name: string; fr: string; colour: string; icon: string; items: (name: string) => FrenchItem[] }

const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const face = (mouth: string, extra = '', colour = '#FFD84D') => svg(`<circle cx="32" cy="32" r="26" fill="${colour}" stroke="#C98A12" stroke-width="3"/><circle cx="23" cy="27" r="3.5" fill="#2F3B52"/><circle cx="41" cy="27" r="3.5" fill="#2F3B52"/>${mouth}${extra}`);
const dots = (n: number) => {
  let b = `<text x="32" y="30" font-size="26" font-weight="700" text-anchor="middle" fill="#3B5BDB">${n}</text>`;
  for (let k = 0; k < n; k++) b += `<circle cx="${10 + (k % 5) * 11}" cy="${42 + Math.floor(k / 5) * 11}" r="4.2" fill="#E5484D"/>`;
  return svg(b);
};
const swatch = (c: string) => svg(`<path d="M32 6c14 0 26 10 26 22 0 9-7 12-13 11-5-1-8 3-6 8 2 6-2 11-8 11C17 58 6 46 6 32 6 17 17 6 32 6z" fill="${c}" stroke="#2F3B52" stroke-width="3"/>`);
const bubble = (inner: string) => svg(`<path d="M8 10h48a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H26l-12 10v-10H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="#fff" stroke="#3B5BDB" stroke-width="3"/>${inner}`);

export const FRENCH_TOPICS: FrenchTopic[] = [
  {
    id: 'numbers', name: 'Numbers', fr: 'Les nombres', colour: '#3B5BDB', icon: dots(3),
    items: () => [
      ['un', 'one', 'uh'], ['deux', 'two', 'duh'], ['trois', 'three', 'twah'], ['quatre', 'four', 'katr'], ['cinq', 'five', 'sank'],
      ['six', 'six', 'seess'], ['sept', 'seven', 'set'], ['huit', 'eight', 'weet'], ['neuf', 'nine', 'nuhf'], ['dix', 'ten', 'deess'],
    ].map(([fr, en, sound], k) => ({ fr, en, sound, pic: dots(k + 1) })),
  },
  {
    id: 'greetings', name: 'Hello and goodbye', fr: 'Bonjour !', colour: '#F28C28',
    icon: svg(`<circle cx="32" cy="32" r="14" fill="#FFD84D"/><g stroke="#F5A524" stroke-width="4" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6"/></g>`),
    items: () => [
      { fr: 'Bonjour', en: 'Hello', sound: 'bon-zhoor', pic: svg(`<circle cx="32" cy="34" r="14" fill="#FFD84D"/><g stroke="#F5A524" stroke-width="4" stroke-linecap="round"><path d="M32 8v8M8 34h8M48 34h8M15 17l6 6M43 23l6-6"/></g><path d="M4 56h56" stroke="#7BC74D" stroke-width="6"/>`) },
      { fr: 'Salut', en: 'Hi', sound: 'sa-loo', pic: svg(`<path d="M22 54V26a4 4 0 0 1 8 0v14V14a4 4 0 0 1 8 0v26V18a4 4 0 0 1 8 0v24c0 8-6 14-14 14h-2c-6 0-10-4-12-8l-6-10c-2-4 3-7 6-4l4 4" fill="#FFD7B5" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/><path d="M50 8q6 4 6 10M54 4q8 6 8 14" stroke="#3B5BDB" stroke-width="3" fill="none" stroke-linecap="round"/>`) },
      { fr: 'Au revoir', en: 'Goodbye', sound: 'oh ruh-vwah', pic: svg(`<rect x="10" y="8" width="28" height="50" rx="3" fill="#A86B3C"/><circle cx="32" cy="34" r="2.5" fill="#FFD84D"/><path d="M42 50V30a3 3 0 0 1 6 0v8V20a3 3 0 0 1 6 0v18V24a3 3 0 0 1 6 0v18" stroke="#C98A12" stroke-width="3" fill="#FFD7B5"/>`) },
      { fr: 'Bonsoir', en: 'Good evening', sound: 'bon-swah', pic: svg(`<rect x="0" y="0" width="64" height="64" rx="10" fill="#FF8A5C"/><circle cx="32" cy="46" r="14" fill="#FFD84D"/><rect x="0" y="46" width="64" height="18" fill="#5B3FA8"/>`) },
      { fr: 'Bonne nuit', en: 'Good night', sound: 'bon nwee', pic: svg(`<rect x="0" y="0" width="64" height="64" rx="10" fill="#23324A"/><path d="M40 12a16 16 0 1 0 12 26 13 13 0 0 1-12-26z" fill="#FFF3C4"/><text x="14" y="24" font-size="14" fill="#fff">z</text><text x="20" y="14" font-size="10" fill="#fff">z</text>`) },
      { fr: 'Merci', en: 'Thank you', sound: 'mair-see', pic: svg(`<path d="M32 54C10 40 6 28 12 18c5-8 16-8 20 2 4-10 15-10 20-2 6 10 2 22-20 36z" fill="#F2729B" stroke="#C94F78" stroke-width="3"/>`) },
      { fr: 'S\'il te plaît', en: 'Please', sound: 'seel tuh play', pic: svg(`<path d="M30 56V24c0-6-10-6-10 0v14l-4-6c-3-4-9-1-7 3l9 16c2 5 6 9 12 9zM34 56V24c0-6 10-6 10 0v14l4-6c3-4 9-1 7 3l-9 16c-2 5-6 9-12 9z" fill="#FFD7B5" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`) },
    ],
  },
  {
    id: 'colours', name: 'Colours', fr: 'Les couleurs', colour: '#E5484D', icon: swatch('#E5484D'),
    items: () => ([
      ['rouge', 'red', 'roozh', '#E5484D'], ['bleu', 'blue', 'bluh', '#3B5BDB'], ['vert', 'green', 'vair', '#4E9A2A'], ['jaune', 'yellow', 'zhone', '#FFD84D'],
      ['orange', 'orange', 'o-ronzh', '#F28C28'], ['rose', 'pink', 'roz', '#FF8FB8'], ['violet', 'purple', 'vee-o-lay', '#8B5CF6'], ['noir', 'black', 'nwahr', '#22232B'],
      ['blanc', 'white', 'blon', '#FFFFFF'], ['marron', 'brown', 'ma-ron', '#8A5A2B'], ['gris', 'grey', 'gree', '#94A3B8'],
    ] as const).map(([fr, en, sound, c]) => ({ fr, en, sound, pic: swatch(c) })),
  },
  {
    id: 'howareyou', name: 'How are you?', fr: 'Comment ça va ?', colour: '#7BC74D', icon: face(`<path d="M20 40q12 10 24 0" stroke="#2F3B52" stroke-width="4" fill="none" stroke-linecap="round"/>`),
    items: () => [
      { fr: 'Comment ça va ?', en: 'How are you?', sound: 'ko-mon sa va', pic: face(`<ellipse cx="32" cy="44" rx="5" ry="6" fill="#2F3B52"/>`, `<text x="50" y="18" font-size="20" font-weight="700" fill="#3B5BDB">?</text>`) },
      { fr: 'Ça va bien, merci', en: 'I\'m fine, thank you', sound: 'sa va bee-an, mair-see', pic: face(`<path d="M20 40q12 10 24 0" stroke="#2F3B52" stroke-width="4" fill="none" stroke-linecap="round"/>`) },
      { fr: 'Super !', en: 'Great!', sound: 'soo-pair', pic: face(`<path d="M18 38q14 16 28 0z" fill="#2F3B52"/>`, `<path d="M8 8l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" fill="#F28C28"/>`) },
      { fr: 'Comme ci, comme ça', en: 'So-so', sound: 'kom see, kom sa', pic: face(`<path d="M21 43h22" stroke="#2F3B52" stroke-width="4" stroke-linecap="round"/>`) },
      { fr: 'Ça ne va pas', en: 'Not good', sound: 'sa nuh va pa', pic: face(`<path d="M20 46q12-10 24 0" stroke="#2F3B52" stroke-width="4" fill="none" stroke-linecap="round"/>`, '', '#BFE6FF') },
      { fr: 'Et toi ?', en: 'And you?', sound: 'ay twah', pic: svg(`<path d="M6 36h26l-6-8 4-3 14 13-14 13-4-3 6-8H6z" fill="#7BC74D" stroke="#4E9A2A" stroke-width="2"/><circle cx="52" cy="38" r="9" fill="#FFD84D" stroke="#C98A12" stroke-width="3"/>`) },
    ],
  },
  {
    id: 'names', name: 'My name is…', fr: 'Je m\'appelle…', colour: '#8B5CF6', icon: bubble(`<rect x="14" y="20" width="36" height="14" rx="4" fill="#C9A7FF"/>`),
    items: (name) => [
      { fr: 'Comment tu t\'appelles ?', en: 'What\'s your name?', sound: 'ko-mon too ta-pell', pic: bubble(`<text x="32" y="38" font-size="24" font-weight="700" text-anchor="middle" fill="#3B5BDB">?</text>`) },
      { fr: `Je m'appelle ${name}`, en: `My name is ${name}`, sound: `zhuh ma-pell ${name}`, pic: svg(`<rect x="6" y="16" width="52" height="34" rx="6" fill="#E5484D"/><rect x="10" y="28" width="44" height="18" rx="3" fill="#fff"/><text x="32" y="26" font-size="9" font-weight="700" text-anchor="middle" fill="#fff">BONJOUR</text><path d="M16 40q6-8 10 0t10 0 10 0" stroke="#3B5BDB" stroke-width="3" fill="none"/>`) },
      { fr: 'Bonjour, je m\'appelle…', en: 'Hello, my name is…', sound: 'bon-zhoor, zhuh ma-pell', pic: bubble(`<circle cx="22" cy="28" r="6" fill="#FFD84D"/><rect x="32" y="22" width="20" height="12" rx="3" fill="#C9A7FF"/>`) },
      { fr: 'Et toi, comment tu t\'appelles ?', en: 'And what\'s your name?', sound: 'ay twah, ko-mon too ta-pell', pic: bubble(`<circle cx="22" cy="28" r="7" fill="#7BC74D"/><text x="42" y="36" font-size="20" font-weight="700" text-anchor="middle" fill="#3B5BDB">?</text>`) },
    ],
  },
];

const QUIZ = 8;
export const frenchBest = (c: Child, topic: string) => progressFor(c.key).bests[`fr-${topic}`] ?? 0;

export function openFrench(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const r = o.rng ?? Math.random;
  const name = c.displayName;
  let ticket: Ticket | null = null;
  let closed = false;
  let offQuiz: (() => void) | null = null;
  const s = shell(parent, { title: 'French', icon: ACTIVITY_ICONS.french, colour: '#3B5BDB', cls: 'french', onClose: () => leave() });
  const leave = () => { if (closed) return; closed = true; offQuiz?.(); window.removeEventListener('keydown', onKey); s.close(); o.onClose({ ticket }); };
  const fr = (t: string) => speak(t.replace(/…/g, ''), { lang: 'fr' });

  // ---------------------------------------------------------------- topics
  function topics() {
    offQuiz?.(); offQuiz = null;
    const btns = FRENCH_TOPICS.map((t) => {
      const best = frenchBest(c, t.id);
      const b = h('button', { class: 'fr-topic', type: 'button', 'data-topic': t.id, style: `--c:${t.colour}` }, htmlEl(t.icon), h('b', {}, t.name), h('i', {}, t.fr), h('span', { class: 'fr-stars', 'aria-label': `${best} out of ${QUIZ} in the quiz` }, ...[1, 2, 3].map((k) => h('em', { class: best >= [4, 6, 8][k - 1] ? 'on' : '' }))));
      b.addEventListener('click', () => { sfx('tap'); topic(t); });
      return b;
    });
    const note = hasFrench() ? null : h('p', { class: 'fr-note' }, 'This tablet has no French voice yet, so the words are shown with a "say it like" guide.');
    s.main.replaceChildren(h('div', { class: 'fr-topics' }, h('div', { class: 'hw-asked' }, 'Pick a topic'), h('div', { class: 'fr-grid' }, ...btns), note));
    s.setAgain(() => void fr('Bonjour !'));
    btns[0].focus();
  }

  function topic(t: FrenchTopic) {
    const learn = h('button', { class: 'spell-mode', type: 'button', 'data-mode': 'learn' }, htmlEl(t.icon), h('span', {}, 'Learn'));
    const quiz = h('button', { class: 'spell-mode', type: 'button', 'data-mode': 'quiz' }, htmlEl(ACTIVITY_ICONS.french), h('span', {}, 'Quiz'));
    learn.addEventListener('click', () => { sfx('tap'); learnCards(t, 0); });
    quiz.addEventListener('click', () => { sfx('tap'); runQuiz(t); });
    s.main.replaceChildren(h('div', { class: 'spell-games' }, h('div', { class: 'hw-asked' }, `${t.name} – ${t.fr}`), h('div', { class: 'spell-mode-grid' }, learn, quiz), h('div', { class: 'row' }, button({ icon: 'back', label: 'Topics', colour: 'white', onClick: topics }))));
    void fr(t.fr);
    learn.focus();
  }

  // ---------------------------------------------------------------- learn
  function learnCards(t: FrenchTopic, k: number) {
    const items = t.items(name);
    const it = items[k];
    const hear = button({ icon: 'soundOn', aria: `Say ${it.fr}`, colour: 'blue', big: true, onClick: () => void fr(it.fr) });
    const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => learnCards(t, k - 1) });
    const next = k < items.length - 1
      ? button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => learnCards(t, k + 1) })
      : button({ icon: 'star', label: 'Quiz!', colour: 'green', big: true, onClick: () => runQuiz(t) });
    if (k === 0) prev.setAttribute('disabled', '');
    s.main.replaceChildren(h('div', { class: 'fr-card', style: `--c:${t.colour}` },
      h('div', { class: 'fr-pic', html: it.pic }),
      h('div', { class: 'fr-word', lang: 'fr' }, it.fr),
      h('div', { class: 'fr-en' }, it.en),
      h('div', { class: 'fr-sound' }, `Say it like: ${it.sound}`),
      h('div', { class: 'fr-count' }, `${k + 1} of ${items.length}`),
      h('div', { class: 'row' }, prev, hear, next)));
    s.setAgain(() => void fr(it.fr));
    void fr(it.fr);
    next.focus();
  }

  // ---------------------------------------------------------------- quiz
  function runQuiz(t: FrenchTopic) {
    const items = t.items(name);
    // Small topics borrow wrong answers from the others
    const others = FRENCH_TOPICS.filter((x) => x.id !== t.id).flatMap((x) => x.items(name));
    const plan = Array.from({ length: QUIZ }, (_, k) => shuffled(items, r)[k % items.length]);
    let i = 0, right = 0, tries = 0, locked = false, shownAt = 0;
    const pips = h('div', { class: 'hw-pips', 'aria-hidden': 'true' });
    for (let k = 0; k < QUIZ; k++) pips.append(h('i'));
    s.head.querySelector('.hw-pips')?.remove();
    s.head.insertBefore(pips, s.head.lastElementChild);
    const askEl = h('div', { class: 'hw-asked' });
    const prompt = h('div', { class: 'fr-prompt' });
    const choices = h('div', { class: 'fr-choices' });
    s.main.replaceChildren(h('div', { class: 'fr-quiz' }, askEl, prompt, choices));

    function show() {
      locked = false; tries = 0; shownAt = performance.now();
      [...pips.children].forEach((p, k) => p.classList.toggle('now', k === i));
      const it = plan[i];
      const wrong = shuffled([...items, ...others].filter((x) => x.fr !== it.fr && x.en !== it.en), r);
      const sameTopic = wrong.filter((x) => items.includes(x));
      const pickFrom = [...sameTopic, ...wrong.filter((x) => !items.includes(x))].slice(0, 3);
      const opts = shuffled([it, ...pickFrom], r);
      const hearIt = i % 2 === 0;
      if (hearIt) {
        // Hear the French (and see it): pick the picture
        askEl.textContent = 'Listen. Which picture is it?';
        prompt.replaceChildren(button({ icon: 'soundOn', aria: `Say it again`, colour: 'blue', big: true, onClick: () => void fr(it.fr) }), h('b', { lang: 'fr' }, it.fr));
        choices.replaceChildren(...opts.map((x, k) => { const b = h('button', { class: 'fr-choice pic', type: 'button', 'data-key': String(k + 1), 'data-right': String(x === it), 'aria-label': x.en }, h('span', { html: x.pic }), h('small', {}, x.en)); b.addEventListener('click', () => answer(b, x === it)); return b; }));
        void fr(it.fr);
        s.setAgain(() => void fr(it.fr));
      } else {
        // See the picture: pick the French
        askEl.textContent = 'How do you say this in French?';
        prompt.replaceChildren(h('span', { class: 'fr-pic small', html: it.pic }), h('b', {}, it.en));
        choices.replaceChildren(...opts.map((x, k) => { const b = h('button', { class: 'fr-choice', type: 'button', 'data-key': String(k + 1), 'data-right': String(x === it), lang: 'fr' }, x.fr); b.addEventListener('click', () => answer(b, x === it)); return b; }));
        void speak(`How do you say ${it.en} in French?`);
        s.setAgain(() => void speak(`How do you say ${it.en} in French?`));
      }
    }

    function answer(b: HTMLElement, ok: boolean) {
      if (locked) return;
      const it = plan[i];
      const secs = (performance.now() - shownAt) / 1000;
      if (ok) {
        locked = true;
        b.classList.add('good'); sfx('coin');
        if (tries === 0) right++;
        const tk = countAnswer(c, tries === 0, secs);
        if (tk) { ticket = tk; s.toast('You earned a train ticket!'); sfx('cheer'); }
        pips.children[i]?.classList.add(tries === 0 ? 'star' : 'done');
        void fr(it.fr).then(() => setTimeout(nextQ, 300));
        return;
      }
      tries++;
      sfx('oops');
      b.classList.add('bad'); b.setAttribute('disabled', '');
      if (tries >= 2) {
        // Show the right one and move on
        locked = true;
        const tk = countAnswer(c, false, secs);
        if (tk) ticket = tk;
        choices.querySelector('[data-right="true"]')?.classList.add('glow');
        pips.children[i]?.classList.add('done');
        void fr(it.fr).then(() => setTimeout(nextQ, 900));
      } else void speak('Not quite. Try again!');
    }

    function nextQ() {
      i++;
      if (i < QUIZ) { show(); return; }
      offQuiz?.(); offQuiz = null;
      s.head.querySelector('.hw-pips')?.remove();
      const p = progressFor(c.key);
      if (right > (p.bests[`fr-${t.id}`] ?? 0)) { p.bests[`fr-${t.id}`] = right; touchProgress(c.key); }
      const tk = countRound(c);
      if (tk) ticket = tk;
      endCard(s, { right, total: QUIZ, ticket, onBack: () => topic(t), onAgain: () => runQuiz(t) });
    }

    const qKey = (e: KeyboardEvent) => { if (/^[1-4]$/.test(e.key)) choices.querySelector<HTMLButtonElement>(`[data-key="${e.key}"]`)?.click(); };
    window.addEventListener('keydown', qKey);
    offQuiz = () => window.removeEventListener('keydown', qKey);
    show();
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    if (s.main.querySelector('.fr-topics')) leave(); else topics();
  };
  window.addEventListener('keydown', onKey);
  if (location.search.includes('test')) (window as any).__french = { topic: (id: string) => topic(FRENCH_TOPICS.find((x) => x.id === id)!), learn: (id: string, k = 0) => learnCards(FRENCH_TOPICS.find((x) => x.id === id)!, k), quiz: (id: string) => runQuiz(FRENCH_TOPICS.find((x) => x.id === id)!) };
  void fr('Bonjour !');
  topics();
  return leave;
}
